(() => {
  const STORAGE_KEY = "niyaniya-pat-count";
  const MAX_PARTICLES = 18;
  const RUB_START_THRESHOLD = 14;
  const RUB_STROKE_DISTANCE = 72;
  const RUB_COOLDOWN_MS = 170;

  const patBtn = document.getElementById("pat-btn");
  const plushieBody = document.getElementById("plushie-body");
  const patHand = document.getElementById("pat-hand");
  const particlesEl = document.getElementById("particles");
  const countEl = document.getElementById("pat-count");
  const labelEl = document.getElementById("pat-label");

  const numberFormatter = new Intl.NumberFormat();
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prefersReducedMotion = reducedMotionQuery.matches;

  reducedMotionQuery.addEventListener("change", (event) => {
    prefersReducedMotion = event.matches;
  });

  let count = loadCount();
  let tiltDirection = 1;
  let bodyAnim = null;
  let handAnim = null;
  let countAnim = null;

  // Pointer gesture state (distinguishes normal tap/pat vs continuous head rub)
  let activePointerId = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let smoothDx = 0;
  let rubDistance = 0;
  let lastRubTick = 0;
  let rubCountInGesture = 0;
  let isRubbing = false;
  let suppressNextClick = false;
  let suppressTimer = null;
  let lastHandTransform = "translate(-50%, 2%) rotate(0deg)";

  renderCount();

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
      // Ignore storage failures (e.g. private browsing restrictions)
    }
  }

  function renderCount() {
    countEl.textContent = numberFormatter.format(count);
    if (isRubbing) {
      labelEl.textContent = "rubbing... :3";
    } else if (count === 0) {
      labelEl.textContent = "tap to pat · drag to rub :3";
    } else if (count === 1) {
      labelEl.textContent = "pat";
    } else {
      labelEl.textContent = "pats";
    }
  }

  function animateCounterPop(scale = 1.14) {
    if (prefersReducedMotion) return;
    if (countAnim) countAnim.cancel();
    countAnim = countEl.animate(
      [
        { transform: "scale(1)" },
        { transform: `scale(${scale})`, offset: 0.35 },
        { transform: "scale(1)" }
      ],
      {
        duration: 210,
        easing: "cubic-bezier(0.34, 1.56, 0.64, 1)"
      }
    );
  }

  function animateNormalPat() {
    if (prefersReducedMotion) return;

    tiltDirection = -tiltDirection;
    const tilt = tiltDirection * 2.8;

    if (bodyAnim) bodyAnim.cancel();
    bodyAnim = plushieBody.animate(
      [
        { transform: "translateY(6%) scale(1.13, 0.84) rotate(0deg)" },
        { transform: `translateY(-4%) scale(0.95, 1.07) rotate(${tilt}deg)`, offset: 0.36 },
        { transform: `translateY(1.5%) scale(1.03, 0.97) rotate(${-tilt * 0.45}deg)`, offset: 0.68 },
        { transform: "translateY(0%) scale(1, 1) rotate(0deg)" }
      ],
      {
        duration: 420,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)"
      }
    );

    if (handAnim) handAnim.cancel();
    patHand.style.opacity = "";
    patHand.style.transform = "";
    handAnim = patHand.animate(
      [
        { opacity: 0, transform: "translate(-34%, -36%) rotate(-18deg) scale(0.94)" },
        { opacity: 1, transform: "translate(-42%, 4%) rotate(-4deg) scale(1)", offset: 0.28 },
        { opacity: 1, transform: "translate(-36%, 9%) rotate(4deg) scale(0.98)", offset: 0.56 },
        { opacity: 0, transform: "translate(-32%, -26%) rotate(-14deg) scale(0.92)" }
      ],
      {
        duration: 360,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)"
      }
    );

    animateCounterPop(1.14);
  }

  function spawnParticle(burstIndex = 0, options = {}) {
    if (prefersReducedMotion) return;

    while (particlesEl.childElementCount >= MAX_PARTICLES) {
      particlesEl.firstElementChild?.remove();
    }

    const { originX = null, mode = "pat" } = options;
    const roll = Math.random();
    let symbol = "♥";
    let kind = "particle--heart";

    if (mode === "rub") {
      if (roll > 0.78) {
        symbol = "~";
        kind = "particle--face";
      } else if (roll > 0.6) {
        symbol = ":3";
        kind = "particle--face";
      } else if (roll > 0.38) {
        symbol = "✦";
        kind = "particle--sparkle";
      }
    } else if (roll > 0.78) {
      symbol = ":3";
      kind = "particle--face";
    } else if (roll > 0.45) {
      symbol = "✦";
      kind = "particle--sparkle";
    }

    const el = document.createElement("span");
    el.className = `particle ${kind}`;
    el.textContent = symbol;

    const startX =
      originX !== null
        ? clamp(originX + (Math.random() - 0.5) * 14, 22, 78)
        : 32 + Math.random() * 36;
    const startY = 8 + Math.random() * 14;
    const driftX = (Math.random() - 0.5) * 68 + burstIndex * 16;
    const riseY = -(52 + Math.random() * 44);
    const rot = (Math.random() - 0.5) * 28;
    const fontSize =
      symbol === ":3" || symbol === "~" ? 15 + Math.random() * 4 : 14 + Math.random() * 8;

    el.style.left = `${startX}%`;
    el.style.top = `${startY}%`;
    el.style.fontSize = `${fontSize}px`;

    particlesEl.appendChild(el);

    const anim = el.animate(
      [
        { opacity: 0, transform: "translate(-50%, 0) scale(0.5) rotate(0deg)" },
        {
          opacity: 1,
          transform: `translate(calc(-50% + ${driftX * 0.35}px), ${riseY * 0.35}px) scale(1.05) rotate(${rot * 0.5}deg)`,
          offset: 0.25
        },
        {
          opacity: 0,
          transform: `translate(calc(-50% + ${driftX}px), ${riseY}px) scale(0.75) rotate(${rot}deg)`
        }
      ],
      {
        duration: 680 + Math.random() * 220,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        fill: "forwards"
      }
    );

    anim.onfinish = () => el.remove();
    anim.oncancel = () => el.remove();
  }

  function pulseHaptic(ms) {
    try {
      if (typeof navigator.vibrate === "function") {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore unsupported haptic calls
    }
  }

  function incrementCount(mode, originX = null) {
    count += 1;
    renderCount();
    saveCount(count);

    const isMilestone = count === 10 || count === 50 || (count >= 100 && count % 100 === 0);
    if (isMilestone) {
      spawnParticle(-1, { originX, mode });
      spawnParticle(0, { originX, mode });
      spawnParticle(1, { originX, mode });
    } else {
      spawnParticle(0, { originX, mode });
    }
  }

  function pat() {
    incrementCount("pat");
    animateNormalPat();
    pulseHaptic(8);
  }

  function startRubbing() {
    isRubbing = true;
    rubCountInGesture = 0;
    suppressNextClick = true;
    patBtn.classList.remove("is-pressed");
    patBtn.classList.add("is-rubbing");

    if (bodyAnim) {
      bodyAnim.cancel();
      bodyAnim = null;
    }
    if (handAnim) {
      handAnim.cancel();
      handAnim = null;
    }

    renderCount();
  }

  function updateRubPose(clientX, clientY, dx) {
    const rect = patBtn.getBoundingClientRect();
    const nx = clamp((clientX - (rect.left + rect.width / 2)) / (rect.width * 0.42), -1, 1);
    const ny = clamp((clientY - (rect.top + rect.height * 0.3)) / (rect.height * 0.42), -0.45, 0.65);

    smoothDx = smoothDx * 0.65 + dx * 0.35;

    if (!prefersReducedMotion) {
      // Hand glides symmetrically along the rounded curve of Niyaniya's head
      const handX = -50 + nx * 56;
      const handY = 2 + Math.abs(nx) * 14 + ny * 10;
      const handRot = nx * 13 + clamp(smoothDx * 0.65, -10, 10);
      lastHandTransform = `translate(${handX.toFixed(1)}%, ${handY.toFixed(1)}%) rotate(${handRot.toFixed(1)}deg)`;

      patHand.style.opacity = "1";
      patHand.style.transform = lastHandTransform;

      // Plushie squishes gently and leans into the direction of the rub
      const speed = Math.min(Math.abs(smoothDx), 18);
      const scaleX = 1.07 + speed * 0.0022;
      const scaleY = 0.91 - speed * 0.002;
      const bodyRot = nx * 4.2 + clamp(smoothDx * 0.24, -3.5, 3.5);
      const bodySkewX = clamp(-smoothDx * 0.2, -3.2, 3.2);
      const shiftY = 3.2 + speed * 0.08;

      plushieBody.style.transform =
        `translateY(${shiftY.toFixed(2)}%) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)}) ` +
        `rotate(${bodyRot.toFixed(2)}deg) skewX(${bodySkewX.toFixed(2)}deg)`;
    }

    return nx;
  }

  function finishRubbing(lastNx = 0) {
    const wasRubbing = isRubbing;
    const hadStrokes = rubCountInGesture > 0;
    isRubbing = false;
    activePointerId = null;
    smoothDx = 0;
    rubDistance = 0;
    rubCountInGesture = 0;

    patBtn.classList.remove("is-pressed", "is-rubbing");

    if (!wasRubbing) return;

    // Reward even a short intentional rub with one gentle rub count
    if (!hadStrokes) {
      incrementCount("rub", 50 + lastNx * 24);
      animateCounterPop(1.09);
      pulseHaptic(5);
    }

    // Release plushie smoothly back upright via CSS physics spring
    plushieBody.style.transform = "";
    renderCount();

    if (!prefersReducedMotion) {
      const fromTransform = lastHandTransform;
      patHand.style.opacity = "";
      patHand.style.transform = "";

      if (handAnim) handAnim.cancel();
      handAnim = patHand.animate(
        [
          { opacity: 1, transform: fromTransform },
          { opacity: 0, transform: "translate(-34%, -32%) rotate(-16deg) scale(0.92)" }
        ],
        {
          duration: 240,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)"
        }
      );
    } else {
      patHand.style.opacity = "";
      patHand.style.transform = "";
    }

    // Clear click suppression shortly after pointerup in case no synthetic click fires
    clearTimeout(suppressTimer);
    suppressTimer = window.setTimeout(() => {
      suppressNextClick = false;
    }, 100);
  }

  patBtn.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;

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
        // Award first stroke smoothly once rub starts after small movement
        rubDistance = RUB_STROKE_DISTANCE * 0.45;
      } else {
        return;
      }
    }

    const nx = updateRubPose(event.clientX, event.clientY, dx);
    rubDistance += Math.hypot(dx, dy);

    const now = performance.now();
    if (rubDistance >= RUB_STROKE_DISTANCE && now - lastRubTick >= RUB_COOLDOWN_MS) {
      rubDistance = 0;
      lastRubTick = now;
      rubCountInGesture += 1;
      incrementCount("rub", 50 + nx * 24);
      animateCounterPop(1.09);
      pulseHaptic(5);
    }
  });

  const handlePointerEnd = (event) => {
    if (event.pointerId !== activePointerId) return;

    const rect = patBtn.getBoundingClientRect();
    const nx = clamp((event.clientX - (rect.left + rect.width / 2)) / (rect.width * 0.42), -1, 1);

    try {
      if (patBtn.hasPointerCapture(event.pointerId)) {
        patBtn.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    finishRubbing(nx);
  };

  patBtn.addEventListener("pointerup", handlePointerEnd);
  patBtn.addEventListener("pointercancel", handlePointerEnd);
  patBtn.addEventListener("lostpointercapture", handlePointerEnd);

  // Unified click handler covers normal tap/click and keyboard (Enter/Space)
  patBtn.addEventListener("click", () => {
    if (suppressNextClick) {
      suppressNextClick = false;
      clearTimeout(suppressTimer);
      return;
    }
    pat();
  });
})();
