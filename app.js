(() => {
  const STORAGE_KEY = "niyaniya-pat-count";
  const MAX_PARTICLES = 18;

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

  renderCount();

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
    if (count === 0) {
      labelEl.textContent = "tap to pat :3";
    } else if (count === 1) {
      labelEl.textContent = "pat";
    } else {
      labelEl.textContent = "pats";
    }
  }

  function animatePat() {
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

    if (countAnim) countAnim.cancel();
    countAnim = countEl.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.14)", offset: 0.35 },
        { transform: "scale(1)" }
      ],
      {
        duration: 210,
        easing: "cubic-bezier(0.34, 1.56, 0.64, 1)"
      }
    );
  }

  function spawnParticle(burstIndex = 0) {
    if (prefersReducedMotion) return;

    while (particlesEl.childElementCount >= MAX_PARTICLES) {
      particlesEl.firstElementChild?.remove();
    }

    const roll = Math.random();
    let symbol = "♥";
    let kind = "particle--heart";
    if (roll > 0.78) {
      symbol = ":3";
      kind = "particle--face";
    } else if (roll > 0.45) {
      symbol = "✦";
      kind = "particle--sparkle";
    }

    const el = document.createElement("span");
    el.className = `particle ${kind}`;
    el.textContent = symbol;

    const startX = 32 + Math.random() * 36;
    const startY = 8 + Math.random() * 14;
    const driftX = (Math.random() - 0.5) * 68 + burstIndex * 16;
    const riseY = -(52 + Math.random() * 44);
    const rot = (Math.random() - 0.5) * 28;
    const fontSize = symbol === ":3" ? 15 + Math.random() * 4 : 14 + Math.random() * 8;

    el.style.left = `${startX}%`;
    el.style.top = `${startY}%`;
    el.style.fontSize = `${fontSize}px`;

    particlesEl.appendChild(el);

    const anim = el.animate(
      [
        { opacity: 0, transform: "translate(-50%, 0) scale(0.5) rotate(0deg)" },
        { opacity: 1, transform: `translate(calc(-50% + ${driftX * 0.35}px), ${riseY * 0.35}px) scale(1.05) rotate(${rot * 0.5}deg)`, offset: 0.25 },
        { opacity: 0, transform: `translate(calc(-50% + ${driftX}px), ${riseY}px) scale(0.75) rotate(${rot}deg)` }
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

  function pat() {
    count += 1;
    renderCount();
    saveCount(count);
    animatePat();

    // Extra little celebration burst on round milestones (10, 50, 100, ...)
    const isMilestone = count === 10 || count === 50 || (count >= 100 && count % 100 === 0);
    if (isMilestone) {
      spawnParticle(-1);
      spawnParticle(0);
      spawnParticle(1);
    } else {
      spawnParticle(0);
    }

    try {
      if (typeof navigator.vibrate === "function") {
        navigator.vibrate(8);
      }
    } catch {
      // Ignore unsupported haptic calls
    }
  }

  // Instant press squish feedback
  patBtn.addEventListener("pointerdown", () => {
    patBtn.classList.add("is-pressed");
  });

  const releasePress = () => {
    patBtn.classList.remove("is-pressed");
  };

  patBtn.addEventListener("pointerup", releasePress);
  patBtn.addEventListener("pointercancel", releasePress);
  patBtn.addEventListener("pointerleave", releasePress);

  // Unified click handler covers mouse, touch, and keyboard (Enter/Space) without double counting
  patBtn.addEventListener("click", pat);
})();
