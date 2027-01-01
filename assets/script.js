(function () {
  "use strict";

  const formWrap = document.getElementById("agent-form-wrap");
  const form = document.getElementById("agent-form");
  const wishesOverlay = document.getElementById("wishes-overlay");
  const wishesCard = document.getElementById("wishes-card");
  const wishesFromText = document.getElementById("wishes-from-text");
  const btnOpenWishes = document.getElementById("btn-open-wishes");
  const countdownNum = document.getElementById("countdown-num");
  const stage = document.getElementById("stage");
  const btnReplay = document.getElementById("btn-replay");
  const agentBar = document.getElementById("agent-bar");
  const toast = document.getElementById("toast");

  const posterInput = document.getElementById("f-poster");
  const posterProgress = document.getElementById("poster-progress");
  const posterPercent = document.getElementById("poster-percent");
  const posterBar = document.getElementById("poster-bar");
  const posterPreviewWrap = document.getElementById("poster-preview-wrap");
  const posterPreviewImg = document.getElementById("poster-preview-img");
  const btnRemovePoster = document.getElementById("btn-remove-poster");

  const thumbInput = document.getElementById("f-thumb");
  const thumbProgress = document.getElementById("thumb-progress");
  const thumbPercent = document.getElementById("thumb-percent");
  const thumbBar = document.getElementById("thumb-bar");
  const thumbPreviewWrap = document.getElementById("thumb-preview-wrap");
  const thumbPreviewImg = document.getElementById("thumb-preview-img");
  const btnRemoveThumb = document.getElementById("btn-remove-thumb");

  const uploadedPosterDisplay = document.getElementById(
    "uploaded-poster-display",
  );
  const defaultPoster = document.getElementById("default-poster");
  const posterRecipient = document.getElementById("poster-recipient");
  const posterMessage = document.getElementById("poster-message");
  const posterFrom = document.getElementById("poster-from");

  const canvas = document.getElementById("particle-canvas");
  const ctx = canvas.getContext("2d");

  // Muted executive paper-blast colors
  const PAPER_COLORS = ["#0f766e", "#14b8a6", "#64748b", "#cbd5e1", "#d97706"];

  let uploadedPosterUrl = "";
  let uploadedThumbUrl = "";
  let countdownTimers = [];
  let particles = [];
  let papers = [];
  let particleRaf = 0;

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove("show"), 2400);
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  // Responsive Canvas Setup
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  // Single subtle paper blast from both bottom corners
  function triggerPaperBlast() {
    const scale = Math.sqrt(window.innerHeight / 800);
    [0, 1].forEach((side) => {
      for (let i = 0; i < 35; i++) {
        papers.push({
          x: side ? canvas.width : 0,
          y: canvas.height,
          vx: (side ? -1 : 1) * rand(3, 12) * scale,
          vy: -rand(10, 24) * scale,
          w: rand(6, 11),
          h: rand(3, 5),
          c: PAPER_COLORS[rand(0, PAPER_COLORS.length) | 0],
          a: rand(0, Math.PI * 2),
          va: rand(-0.18, 0.18),
        });
      }
    });
  }

  // Subtle Floating Light Particles + Optional Single Paper Blast
  function startParticles() {
    particles = Array.from({ length: 28 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.5 + Math.random() * 2.5,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.25 - Math.random() * 0.35,
      alpha: 0.15 + Math.random() * 0.35,
    }));

    if (particleRaf) cancelAnimationFrame(particleRaf);

    function loop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Ambient floating light dots
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = canvas.height + 10;
          p.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(15, 118, 110, ${p.alpha})`;
        ctx.fill();
      });

      // Subtle paper rectangles (fades out once they fall off screen)
      papers = papers.filter((p) => p.y < canvas.height + 40);
      papers.forEach((p) => {
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.28;
        p.x += p.vx;
        p.y += p.vy;
        p.a += p.va;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });

      particleRaf = requestAnimationFrame(loop);
    }
    loop();
  }

  function stopParticles() {
    if (particleRaf) {
      cancelAnimationFrame(particleRaf);
      particleRaf = 0;
    }
    particles = [];
    papers = [];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  // Upload Progress Animation Helper (10% -> 35% -> 75% -> 100%)
  function runUploadProgress({
    file,
    progressWrap,
    barEl,
    percentEl,
    previewWrap,
    previewImg,
    setUrl,
    getUrl,
  }) {
    if (!file || !file.type.startsWith("image/")) return;

    previewWrap.classList.remove("show");
    if (progressWrap._timer) {
      clearTimeout(progressWrap._timer);
      progressWrap._timer = null;
    }

    progressWrap.classList.add("show");
    barEl.style.width = "0%";
    percentEl.textContent = "0%";

    const steps = [
      { pct: 10, delay: 140 },
      { pct: 35, delay: 220 },
      { pct: 75, delay: 260 },
      { pct: 100, delay: 220 },
    ];

    let i = 0;
    function nextStep() {
      if (i < steps.length) {
        const { pct, delay } = steps[i++];
        barEl.style.width = `${pct}%`;
        percentEl.textContent = `${pct}%`;
        progressWrap._timer = setTimeout(nextStep, delay);
      } else {
        const prev = getUrl();
        if (prev) URL.revokeObjectURL(prev);
        const url = URL.createObjectURL(file);
        setUrl(url);
        previewImg.src = url;
        progressWrap.classList.remove("show");
        previewWrap.classList.add("show");
      }
    }
    nextStep();
  }

  // File Upload Previews
  posterInput.addEventListener("change", (e) => {
    runUploadProgress({
      file: e.target.files[0],
      progressWrap: posterProgress,
      barEl: posterBar,
      percentEl: posterPercent,
      previewWrap: posterPreviewWrap,
      previewImg: posterPreviewImg,
      getUrl: () => uploadedPosterUrl,
      setUrl: (u) => {
        uploadedPosterUrl = u;
      },
    });
  });

  btnRemovePoster.addEventListener("click", () => {
    if (posterProgress._timer) clearTimeout(posterProgress._timer);
    posterProgress.classList.remove("show");
    posterBar.style.width = "0%";
    posterPercent.textContent = "0%";
    if (uploadedPosterUrl) URL.revokeObjectURL(uploadedPosterUrl);
    uploadedPosterUrl = "";
    posterInput.value = "";
    posterPreviewWrap.classList.remove("show");
    posterPreviewImg.removeAttribute("src");
  });

  thumbInput.addEventListener("change", (e) => {
    runUploadProgress({
      file: e.target.files[0],
      progressWrap: thumbProgress,
      barEl: thumbBar,
      percentEl: thumbPercent,
      previewWrap: thumbPreviewWrap,
      previewImg: thumbPreviewImg,
      getUrl: () => uploadedThumbUrl,
      setUrl: (u) => {
        uploadedThumbUrl = u;
      },
    });
  });

  btnRemoveThumb.addEventListener("click", () => {
    if (thumbProgress._timer) clearTimeout(thumbProgress._timer);
    thumbProgress.classList.remove("show");
    thumbBar.style.width = "0%";
    thumbPercent.textContent = "0%";
    if (uploadedThumbUrl) URL.revokeObjectURL(uploadedThumbUrl);
    uploadedThumbUrl = "";
    thumbInput.value = "";
    thumbPreviewWrap.classList.remove("show");
    thumbPreviewImg.removeAttribute("src");
  });

  function clearTimers() {
    countdownTimers.forEach(clearTimeout);
    countdownTimers = [];
  }

  function resetStage() {
    clearTimers();
    stopParticles();
    stage.classList.remove("curtains-open");
    wishesOverlay.classList.remove("fade-out");
    wishesCard.classList.remove("counting");
  }

  function runReveal() {
    resetStage();
    wishesCard.classList.add("counting");
    let n = 3;

    function tick() {
      if (n > 0) {
        countdownNum.textContent = String(n);
        countdownNum.style.animation = "none";
        void countdownNum.offsetWidth;
        countdownNum.style.animation = "countFade 1s ease";
        n -= 1;
        countdownTimers.push(setTimeout(tick, 950));
      } else {
        wishesOverlay.classList.add("fade-out");
        stage.classList.add("curtains-open");
        startParticles();
        countdownTimers.push(setTimeout(triggerPaperBlast, 700));
      }
    }
    tick();
  }

  // Form Submit -> Step 2
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const agent = document.getElementById("f-agent").value.trim() || "Our Team";
    const prefix = document.getElementById("f-prefix").value;
    const rawName = document.getElementById("f-name").value.trim();
    const fullName = rawName ? (prefix ? `${prefix} ${rawName}` : rawName) : "";
    const message =
      document.getElementById("f-msg").value.trim() ||
      "Wishing you a speedy recovery and good health!";

    wishesFromText.textContent = `From ${agent}`;
    posterFrom.textContent = `From ${agent}`;
    posterMessage.textContent = message;
    posterRecipient.textContent = fullName ? `Dear ${fullName},` : "";
    posterRecipient.style.display = fullName ? "block" : "none";

    if (uploadedPosterUrl) {
      uploadedPosterDisplay.src = uploadedPosterUrl;
      uploadedPosterDisplay.style.display = "block";
      defaultPoster.style.display = "none";
    } else {
      uploadedPosterDisplay.style.display = "none";
      defaultPoster.style.display = "flex";
    }

    formWrap.classList.add("hidden");
    wishesOverlay.classList.remove("hidden");
    agentBar.classList.add("show");
    resetStage();
  });

  btnOpenWishes.addEventListener("click", runReveal);
  btnReplay.addEventListener("click", runReveal);

  document.getElementById("btn-edit").addEventListener("click", () => {
    resetStage();
    wishesOverlay.classList.add("hidden");
    agentBar.classList.remove("show");
    formWrap.classList.remove("hidden");
  });

  // Clipboard copy
  document.getElementById("btn-copy").addEventListener("click", () => {
    const fakeShareLink = "https://getwillsoonanimation.vercel.app/";
    const ta = document.createElement("textarea");
    ta.value = fakeShareLink;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand("copy");
      showToast("Share link copied to clipboard");
    } catch {
      showToast("Could not copy link");
    } finally {
      document.body.removeChild(ta);
    }
  });

  document.getElementById("btn-wa").addEventListener("click", () => {
    const agent = document.getElementById("f-agent").value.trim() || "Our Team";
    const phone = document.getElementById("f-phone").value.replace(/\D/g, "");
    const text = `Warm Get Well Soon wishes from ${agent}.\n\nView your card: https://getwillsoonanimation.vercel.app/`;
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  });
})();
