(() => {
  const STORAGE_KEY = "niyaniya-pat-count";
  const FRAME_COUNT = 5;
  const PAT_FRAME_MS = 54;
  const RUB_START_THRESHOLD = 12;
  const RUB_FRAME_STEP_PX = 24;
  const RUB_STROKE_DISTANCE = 68;
  const RUB_COOLDOWN_MS = 155;

  // Classic 5-frame petpet squish synced to petpet-hand.png frames 0..4
  const PAT_SQUISH_FRAMES = [
    "translateY(0%) scale(1, 1)",
    "translateY(3.5%) scale(1.09, 0.88)",
    "translateY(5.5%) scale(1.14, 0.83)",
    "translateY(2.5%) scale(1.06, 0.93)",
    "translateY(-0.5%) scale(0.98, 1.02)"
  ];

  const patBtn = document.getElementById("pat-btn");
  const plushieBody = document.getElementById("plushie-body");
  const patHand = document.getElementById("pat-hand");
  const patHandSprite = document.getElementById("pat-hand-sprite");
  const countEl = document.getElementById("pat-count");

  const numberFormatter = new Intl.NumberFormat();
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prefersReducedMotion = reducedMotionQuery.matches;

  reducedMotionQuery.addEventListener("change", (event) => {
    prefersReducedMotion = event.matches;
  });

  // Real sound engine: Web Audio API (zero-latency, overlapping) + HTMLAudio fallback
  const AudioCtx = window.AudioContext || window.webkitAudioContext || null;
  let audioCtx = null;
  let audioPreloadStarted = false;
  const decodedBuffers = { pat: null, squeak: null };
  const soundUrls = { pat: "assets/pat.mp3", squeak: "assets/squeak.mp3" };

  function ensureAudioReady() {
    if (!AudioCtx) return;
    if (!audioCtx) {
      try {
        audioCtx = new AudioCtx();
      } catch {
        audioCtx = null;
        return;
      }
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    if (!audioPreloadStarted) {
      audioPreloadStarted = true;
      for (const [key, url] of Object.entries(soundUrls)) {
        fetch(url)
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .then((buf) => (buf && audioCtx ? audioCtx.decodeAudioData(buf) : null))
          .then((decoded) => {
            if (decoded) decodedBuffers[key] = decoded;
          })
          .catch(() => {});
      }
    }
  }

  function playSound(key, { volume = 0.65, rate = 1 } = {}) {
    ensureAudioReady();

    const buffer = decodedBuffers[key];
    if (audioCtx && buffer) {
      try {
        const source = audioCtx.createBufferSource();
        const gain = audioCtx.createGain();
        source.buffer = buffer;
        source.playbackRate.value = rate;
        gain.gain.value = volume;
        source.connect(gain);
        gain.connect(audioCtx.destination);
        source.start(0);
        return;
      } catch {
        // Fall through to HTMLAudio fallback
      }
    }

    try {
      const audio = new Audio(soundUrls[key]);
      audio.volume = Math.min(1, Math.max(0, volume));
      audio.playbackRate = rate;
      audio.play().catch(() => {});
    } catch {
      // Ignore audio playback errors
    }
  }

  let count = loadCount();
  let countAnim = null;
  let patTimer = null;
  let hideHandTimer = null;
  let activePointerId = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let smoothDx = 0;
  let rubDistance = 0;
  let rubAnimDistance = 0;
  let lastRubTick = 0;
  let rubCountInGesture = 0;
  let isRubbing = false;
  let suppressNextClick = false;
  let suppressTimer = null;

  renderCount();
  setHandFrame(0);

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function loadCount() {
    try {
      const saved = Number.parseInt(window.localStorage.getItem(STORAGE_KEY) || "0", 10);
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  }

  function saveCount(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // Ignore storage errors in private browsing
    }
  }

  function renderCount() {
    countEl.textContent = numberFormatter.format(count);
  }

  function setHandFrame(frameIndex) {
    const idx = ((frameIndex % FRAME_COUNT) + FRAME_COUNT) % FRAME_COUNT;
    patHandSprite.style.transform = `translateX(${-idx * 20}%)`;
  }

  function stopPatSequence() {
    if (patTimer !== null) {
      clearTimeout(patTimer);
      patTimer = null;
    }
    if (hideHandTimer !== null) {
      clearTimeout(hideHandTimer);
      hideHandTimer = null;
    }
    patBtn.classList.remove("is-patting");
  }

  function animateCounterPop(scale = 1.12) {
    if (prefersReducedMotion) return;
    if (countAnim) countAnim.cancel();
    countAnim = countEl.animate(
      [
        { transform: "scale(1)" },
        { transform: `scale(${scale})`, offset: 0.35 },
        { transform: "scale(1)" }
      ],
      {
        duration: 180,
        easing: "cubic-bezier(0.34, 1.56, 0.64, 1)"
      }
    );
  }

  function pulseHaptic(ms) {
    try {
      if (typeof navigator.vibrate === "function") {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore unsupported haptics
    }
  }

  function playNormalPatSequence() {
    stopPatSequence();

    if (prefersReducedMotion) {
      setHandFrame(2);
      patHand.style.transform = "translate3d(0, 0, 0)";
      patHand.classList.add("is-visible");
      hideHandTimer = window.setTimeout(() => {
        patHand.classList.remove("is-visible");
      }, 180);
      return;
    }

    patBtn.classList.add("is-patting");
    patHand.style.transform = "translate3d(0, 0, 0)";
    patHand.classList.add("is-visible");

    let step = 0;
    const tick = () => {
      if (isRubbing) return;
      if (step < FRAME_COUNT) {
        setHandFrame(step);
        plushieBody.style.transform = PAT_SQUISH_FRAMES[step];
        step += 1;
        patTimer = window.setTimeout(tick, PAT_FRAME_MS);
      } else {
        patTimer = null;
        patBtn.classList.remove("is-patting");
        plushieBody.style.transform = "";
        hideHandTimer = window.setTimeout(() => {
          if (!isRubbing) {
            patHand.classList.remove("is-visible");
          }
          hideHandTimer = null;
        }, 70);
      }
    };

    tick();
  }

  function pat() {
    count += 1;
    renderCount();
    saveCount(count);
    animateCounterPop(1.12);
    playNormalPatSequence();

    const rate = 0.96 + Math.random() * 0.1;
    playSound("pat", { volume: 0.68, rate });
    if (count % 25 === 0) {
      playSound("squeak", { volume: 0.28, rate: 0.98 + Math.random() * 0.06 });
    }
    pulseHaptic(8);
  }

  function startRubbing() {
    stopPatSequence();
    isRubbing = true;
    rubCountInGesture = 0;
    rubAnimDistance = 0;
    suppressNextClick = true;
    patBtn.classList.remove("is-pressed");
    patBtn.classList.add("is-rubbing");
    patHand.classList.add("is-visible");

    // Soft plushie squeak when you start rubbing her head
    playSound("squeak", { volume: 0.24, rate: 0.96 + Math.random() * 0.08 });
  }

  function updateRubPose(clientX, clientY, dx, dy) {
    const rect = patBtn.getBoundingClientRect();
    const nx = clamp((clientX - (rect.left + rect.width / 2)) / (rect.width * 0.42), -1, 1);
    const ny = clamp((clientY - (rect.top + rect.height * 0.28)) / (rect.height * 0.42), -0.4, 0.55);

    smoothDx = smoothDx * 0.65 + dx * 0.35;
    rubAnimDistance += Math.hypot(dx, dy);

    if (!prefersReducedMotion) {
      // Advance real petpet 5-frame sprite smoothly as you stroke back and forth
      const frameIdx = Math.floor(rubAnimDistance / RUB_FRAME_STEP_PX) % FRAME_COUNT;
      setHandFrame(frameIdx);

      const handShiftX = nx * 16;
      const handShiftY = Math.abs(nx) * 5 + ny * 6;
      const handRot = nx * 7 + clamp(smoothDx * 0.35, -6, 6);
      patHand.style.transform =
        `translate3d(${handShiftX.toFixed(1)}%, ${handShiftY.toFixed(1)}%, 0) rotate(${handRot.toFixed(1)}deg)`;

      // Soft plushie squish & head-lean following the rub
      const speed = Math.min(Math.abs(smoothDx), 18);
      const bob = Math.sin((rubAnimDistance / RUB_FRAME_STEP_PX) * 1.25) * 0.025;
      const scaleX = 1.08 + speed * 0.002 + Math.max(0, bob);
      const scaleY = 0.89 - speed * 0.0018 - Math.max(0, bob);
      const bodyRot = nx * 4 + clamp(smoothDx * 0.22, -3.5, 3.5);
      const bodySkewX = clamp(-smoothDx * 0.18, -3, 3);
      const shiftY = 3.5 + Math.max(0, bob * 50);

      plushieBody.style.transform =
        `translateY(${shiftY.toFixed(2)}%) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)}) ` +
        `rotate(${bodyRot.toFixed(2)}deg) skewX(${bodySkewX.toFixed(2)}deg)`;
    } else {
      setHandFrame(2);
      patHand.style.transform = "translate3d(0, 0, 0)";
    }
  }

  function recordRubStroke() {
    rubCountInGesture += 1;
    count += 1;
    renderCount();
    saveCount(count);
    animateCounterPop(1.08);
    playSound("pat", { volume: 0.42, rate: 0.88 + Math.random() * 0.1 });
    pulseHaptic(5);
  }

  function finishRubbing() {
    const wasRubbing = isRubbing;
    const hadStrokes = rubCountInGesture > 0;
    isRubbing = false;
    activePointerId = null;
    smoothDx = 0;
    rubDistance = 0;
    rubAnimDistance = 0;
    rubCountInGesture = 0;

    patBtn.classList.remove("is-pressed", "is-rubbing");

    if (!wasRubbing) return;

    if (!hadStrokes) {
      recordRubStroke();
    }

    plushieBody.style.transform = "";
    patHand.classList.remove("is-visible");

    clearTimeout(suppressTimer);
    suppressTimer = window.setTimeout(() => {
      suppressNextClick = false;
    }, 100);
  }

  patBtn.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;

    ensureAudioReady();
    activePointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    lastX = event.clientX;
    lastY = event.clientY;
    smoothDx = 0;
    rubDistance = 0;
    isRubbing = false;
    suppressNextClick = false;
    clearTimeout(suppressTimer);

    patBtn.classList.add("is-pressed");

    try {
      patBtn.setPointerCapture(event.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
  });

  patBtn.addEventListener("pointermove", (event) => {
    if (event.pointerId !== activePointerId) return;

    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;

    if (!isRubbing) {
      const movedFromStart = Math.hypot(event.clientX - startX, event.clientY - startY);
      if (movedFromStart >= RUB_START_THRESHOLD) {
        startRubbing();
        rubDistance = RUB_STROKE_DISTANCE * 0.45;
      } else {
        return;
      }
    }

    updateRubPose(event.clientX, event.clientY, dx, dy);
    rubDistance += Math.hypot(dx, dy);

    const now = performance.now();
    if (rubDistance >= RUB_STROKE_DISTANCE && now - lastRubTick >= RUB_COOLDOWN_MS) {
      rubDistance = 0;
      lastRubTick = now;
      recordRubStroke();
    }
  });

  const handlePointerEnd = (event) => {
    if (event.pointerId !== activePointerId) return;

    try {
      if (patBtn.hasPointerCapture(event.pointerId)) {
        patBtn.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    finishRubbing();
  };

  patBtn.addEventListener("pointerup", handlePointerEnd);
  patBtn.addEventListener("pointercancel", handlePointerEnd);
  patBtn.addEventListener("lostpointercapture", handlePointerEnd);

  patBtn.addEventListener("click", () => {
    if (suppressNextClick) {
      suppressNextClick = false;
      clearTimeout(suppressTimer);
      return;
    }
    pat();
  });
})();
