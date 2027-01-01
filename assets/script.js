(function () {
  "use strict";

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  // =========================================================
  // 1. CURTAIN COUNTDOWN & CONFETTI ANIMATION
  // =========================================================
  const body = document.body;
  const bgEl = document.getElementById("bg");
  const numEl = document.getElementById("num");
  const goBtn = document.getElementById("go");
  const againBtn = document.getElementById("again");
  const canvas = document.querySelector("canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  const COLORS = ["#e5484d", "#0b7fa0", "#2ec4b6", "#16a34a", "#7cc3cf"];
  let particles = [];
  let timers = [];
  let confettiActive = false;
  let rafId = 0;

  function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function addParticle(px, py, vx, vy, isFloatingIcon) {
    const isPortrait = window.matchMedia("(orientation: portrait)").matches;
    const isLaptop = !isPortrait && window.innerWidth >= 900;
    const iconSize = isLaptop ? rand(30, 50) : rand(26, 42);

    particles.push({
      x: px,
      y: py,
      vx,
      vy,
      h: Boolean(isFloatingIcon),
      s: isFloatingIcon ? iconSize : rand(7, 13),
      c: COLORS[rand(0, COLORS.length) | 0],
      a: rand(0, 6),
      va: rand(-0.2, 0.2),
    });
  }

  function ensureFrameLoop() {
    if (!rafId && ctx && canvas) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function burst() {
    if (reducedMotion || !canvas) return;
    const scale = Math.sqrt(window.innerHeight / 800);
    [0, 1].forEach((side) => {
      for (let i = 0; i < 80; i++) {
        addParticle(
          side ? window.innerWidth : 0,
          window.innerHeight,
          (side ? -1 : 1) * rand(3, 14) * scale,
          -rand(10, 28) * scale,
          false,
        );
      }
    });
    ensureFrameLoop();
  }

  function renderFrame() {
    rafId = 0;
    if (!ctx || !canvas) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (confettiActive && !reducedMotion && Math.random() < 0.06) {
      const isPortrait = window.matchMedia("(orientation: portrait)").matches;
      const floatSpeed = isPortrait ? -rand(3, 6) : -rand(1, 2.5);

      addParticle(
        rand(0, window.innerWidth),
        window.innerHeight + 30,
        rand(-0.5, 0.5),
        floatSpeed,
        true,
      );
    }

    particles = particles.filter((p) =>
      p.h ? p.y > -40 : p.y < window.innerHeight + 40,
    );

    particles.forEach((p) => {
      if (!p.h) {
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.32;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.a += p.va;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.c;

      if (p.h) {
        ctx.font = `${p.s}px sans-serif`;
        ctx.fillText(p.a < 3 ? "♥" : "✚", Math.sin(p.a / 4) * 12, 0);
      } else {
        ctx.rotate(p.a);
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(-p.s, -p.s / 3, p.s * 2, p.s * 0.66, p.s / 3);
        } else {
          ctx.rect(-p.s, -p.s / 3, p.s * 2, p.s * 0.66);
        }
        ctx.fill();
      }
      ctx.restore();
    });

    if (confettiActive || particles.length > 0) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function later(fn, delay) {
    timers.push(setTimeout(fn, delay));
  }

  function resetAnimation() {
    timers.forEach(clearTimeout);
    timers = [];
    confettiActive = false;
    particles = [];
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    body.classList.remove("run", "open");
    if (numEl) numEl.hidden = true;
  }

  function startAnimation() {
    resetAnimation();
    body.classList.add("run");
    let count = 5;

    function tick() {
      if (count > 0) {
        if (numEl) {
          numEl.hidden = false;
          numEl.textContent = String(count--);
        } else {
          count--;
        }
        later(tick, 1000);
      } else {
        if (numEl) numEl.hidden = true;
        body.classList.add("run", "open");
        confettiActive = true;
        ensureFrameLoop();
        [800, 1400, 2200, 3200, 4400].forEach((t) => later(burst, t));
      }
    }

    tick();
  }

  if (goBtn) goBtn.addEventListener("click", startAnimation);
  if (againBtn) againBtn.addEventListener("click", startAnimation);

  if (bgEl && !reducedMotion) {
    window.addEventListener("mousemove", (e) => {
      if (window.matchMedia("(orientation: portrait)").matches) return;
      const xOffset = (0.5 - e.clientX / window.innerWidth) * 24;
      const yOffset = (0.5 - e.clientY / window.innerHeight) * 14;
      bgEl.style.transform = `scale(1.04) translate(${xOffset}px, ${yOffset}px)`;
    });
  }

  // =========================================================
  // 2. AGENT FORM, IMGBB UPLOAD & SHARING
  // =========================================================
  const IMGBB_API_KEY = "dff014f9960f92cbe434154717ebdadb";
  const posterImg = document.getElementById("poster");
  if (!posterImg) return;

  const DEFAULT_POSTER_SRC = posterImg.getAttribute("src") || "";
  const DEFAULT_MSG = "Wishing you a speedy recovery and good health!";
  const DEFAULT_AGENT = "Sudhakar Kumbhar";

  const viewportMeta =
    document.getElementById("viewport-meta") ||
    document.querySelector('meta[name="viewport"]');

  let viewportResizeTimer = 0;

  function syncViewportLayout() {
    window.scrollTo(0, 0);
    resizeCanvas();
    requestAnimationFrame(resizeCanvas);
    clearTimeout(viewportResizeTimer);
    viewportResizeTimer = setTimeout(resizeCanvas, 150);
  }

  function setDesktopViewport() {
    document.documentElement.classList.add("desktop-view");
    if (viewportMeta) {
      viewportMeta.setAttribute("content", "width=1200");
    }
    syncViewportLayout();
  }

  function setMobileViewport() {
    document.documentElement.classList.remove("desktop-view");
    if (viewportMeta) {
      viewportMeta.setAttribute(
        "content",
        "width=device-width, initial-scale=1.0",
      );
    }
    syncViewportLayout();
  }

  const formWrap = document.getElementById("agent-form-wrap");
  const form = document.getElementById("agent-form");
  const submitBtn = document.getElementById("btn-preview-submit");
  const agentBar = document.getElementById("agent-bar");
  const toast = document.getElementById("toast");

  const fileInput = document.getElementById("f-poster-file");
  const statusEl = document.getElementById("upload-status");
  const previewWrap = document.getElementById("upload-preview-wrap");
  const previewImg = document.getElementById("upload-preview-img");
  const removePosterBtn = document.getElementById("btn-remove-poster");

  const thumbFileInput = document.getElementById("f-thumb-file");
  const thumbStatusEl = document.getElementById("thumb-upload-status");
  const thumbPreviewWrap = document.getElementById("thumb-preview-wrap");
  const thumbPreviewImg = document.getElementById("thumb-upload-preview-img");
  const removeThumbBtn = document.getElementById("btn-remove-thumb");

  let hostedPosterUrl = "";
  let localPreviewUrl = "";
  let localThumbPreviewUrl = "";
  let hostedThumbUrl = "";
  let shortShareUrl = "";
  let activeUploads = 0;

  let currentData = {
    name: "",
    msg: DEFAULT_MSG,
    agent: DEFAULT_AGENT,
    phone: "",
    poster: "",
    thumb: "",
  };

  const expandImgBB = (val) =>
    val ? (val.startsWith("http") ? val : `https://i.ibb.co/${val}`) : "";
  const compactImgBB = (url) =>
    url ? url.replace("https://i.ibb.co/", "") : "";

  function revokeUrl(url) {
    if (url && url.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  }

  function showToast(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => toast.classList.remove("show"), 2500);
  }

  function setStatus(el, text, type = "") {
    if (!el) return;
    el.textContent = text;
    el.className = type ? `upload-status show ${type}` : "upload-status show";
  }

  async function uploadToImgBB(file, el, onSuccess) {
    const uploadBox = el ? el.previousElementSibling : null;

    if (!IMGBB_API_KEY || IMGBB_API_KEY === "YOUR_IMGBB_API_KEY_HERE") {
      setStatus(el, "Add your free IMGBB_API_KEY in the code first.", "err");
      return;
    }

    setStatus(el, "Uploading original HD image...", "loading");
    if (uploadBox && uploadBox.classList.contains("upload-box")) {
      uploadBox.classList.add("uploading");
    }
    activeUploads += 1;
    if (submitBtn) submitBtn.disabled = true;

    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(
        `https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`,
        {
          method: "POST",
          body: fd,
        },
      );
      const json = await res.json();

      if (json.success && json.data && json.data.url) {
        onSuccess(json.data.url);
        setStatus(el, "✓ Uploaded at 100% original quality!", "ok");
      } else {
        setStatus(el, "Upload failed. Check your IMGBB_API_KEY.", "err");
      }
    } catch {
      setStatus(el, "Network error while uploading image.", "err");
    } finally {
      if (uploadBox && uploadBox.classList.contains("upload-box")) {
        uploadBox.classList.remove("uploading");
      }
      activeUploads = Math.max(0, activeUploads - 1);
      if (submitBtn) submitBtn.disabled = activeUploads > 0;
    }
  }

  if (fileInput) {
    fileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        showToast("Please select a valid image file.");
        fileInput.value = "";
        return;
      }
      revokeUrl(localPreviewUrl);
      localPreviewUrl = URL.createObjectURL(file);
      if (previewImg) previewImg.src = localPreviewUrl;
      if (previewWrap) previewWrap.classList.add("show");
      hostedPosterUrl = "";
      uploadToImgBB(file, statusEl, (url) => {
        hostedPosterUrl = url;
      });
    });
  }

  if (removePosterBtn) {
    removePosterBtn.addEventListener("click", () => {
      revokeUrl(localPreviewUrl);
      hostedPosterUrl = "";
      localPreviewUrl = "";
      if (fileInput) fileInput.value = "";
      if (previewImg) previewImg.removeAttribute("src");
      if (previewWrap) previewWrap.classList.remove("show");
      if (statusEl) statusEl.className = "upload-status";
    });
  }

  function compressThumbnail(
    file,
    maxWidth = 1200,
    maxHeight = 630,
    quality = 0.8,
  ) {
    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvasEl = document.createElement("canvas");
        canvasEl.width = width;
        canvasEl.height = height;
        const canvasCtx = canvasEl.getContext("2d");
        if (!canvasCtx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }
        canvasCtx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(objectUrl);

        canvasEl.toBlob((blob) => resolve(blob || file), "image/jpeg", quality);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });
  }

  if (thumbFileInput) {
    thumbFileInput.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        showToast("Please select a valid image file.");
        thumbFileInput.value = "";
        return;
      }
      revokeUrl(localThumbPreviewUrl);
      localThumbPreviewUrl = URL.createObjectURL(file);
      if (thumbPreviewImg) thumbPreviewImg.src = localThumbPreviewUrl;
      if (thumbPreviewWrap) thumbPreviewWrap.classList.add("show");
      hostedThumbUrl = "";
      setStatus(thumbStatusEl, "Optimizing thumbnail...", "loading");
      const fastThumb = await compressThumbnail(file);
      uploadToImgBB(fastThumb, thumbStatusEl, (url) => {
        hostedThumbUrl = url;
      });
    });
  }

  if (removeThumbBtn) {
    removeThumbBtn.addEventListener("click", () => {
      revokeUrl(localThumbPreviewUrl);
      localThumbPreviewUrl = "";
      hostedThumbUrl = "";
      if (thumbFileInput) thumbFileInput.value = "";
      if (thumbPreviewImg) thumbPreviewImg.removeAttribute("src");
      if (thumbPreviewWrap) thumbPreviewWrap.classList.remove("show");
      if (thumbStatusEl) thumbStatusEl.className = "upload-status";
    });
  }

  function applyDetails(data) {
    currentData = data;
    document.title = data.name
      ? `Dear, ${data.name}, Get Well Soon From ${data.agent}`
      : `Get Well Soon From ${data.agent}`;

    const agentCreditEl = document.getElementById("agent-credit");
    if (agentCreditEl) {
      agentCreditEl.textContent = data.agent ? `— From ${data.agent}` : "";
    }

    posterImg.src = data.poster || localPreviewUrl || DEFAULT_POSTER_SRC;
  }

  function buildShareUrl(data) {
    const url = window.location.protocol.startsWith("http")
      ? new URL("/api/card", window.location.origin)
      : new URL(window.location.href.split("?")[0]);

    if (data.name) url.searchParams.set("n", data.name);
    if (data.msg && data.msg !== DEFAULT_MSG)
      url.searchParams.set("m", data.msg);
    if (data.agent && data.agent !== DEFAULT_AGENT)
      url.searchParams.set("a", data.agent);
    if (data.poster) url.searchParams.set("p", compactImgBB(data.poster));
    if (data.thumb) url.searchParams.set("t", compactImgBB(data.thumb));
    return url.toString();
  }

  const params = new URLSearchParams(window.location.search);
  const isSharedCard =
    params.has("name") ||
    params.has("n") ||
    params.has("agent") ||
    params.has("a") ||
    params.has("poster") ||
    params.has("p");

  if (isSharedCard) {
    applyDetails({
      name: params.get("n") || params.get("name") || "",
      msg: params.get("m") || params.get("msg") || DEFAULT_MSG,
      agent: params.get("a") || params.get("agent") || DEFAULT_AGENT,
      phone: "",
      poster: expandImgBB(params.get("p") || params.get("poster") || ""),
      thumb: expandImgBB(params.get("t") || params.get("thumb") || ""),
    });
    if (formWrap) formWrap.classList.add("hidden");
    if (agentBar) agentBar.classList.remove("show");
    setDesktopViewport();
  } else {
    setDesktopViewport(); // <-- was setMobileViewport()
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const rawPhone = document
        .getElementById("f-phone")
        .value.replace(/\D/g, "");
      const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
      const prefix = document.getElementById("f-prefix").value;
      const rawName = document.getElementById("f-name").value.trim();
      const fullName = prefix ? `${prefix} ${rawName}` : rawName;

      const payload = {
        name: fullName,
        msg: document.getElementById("f-msg").value.trim(),
        agent: document.getElementById("f-agent").value.trim(),
        phone,
        poster: hostedPosterUrl,
        thumb: hostedThumbUrl,
      };

      applyDetails(payload);
      setDesktopViewport();
      if (formWrap) formWrap.classList.add("hidden");
      if (agentBar) agentBar.classList.add("show");
      shortShareUrl = "";

      const copyBtn = document.getElementById("btn-copy");
      const waBtn = document.getElementById("btn-wa");
      if (copyBtn) copyBtn.disabled = true;
      if (waBtn) waBtn.disabled = true;
      showToast("Creating short link...");

      try {
        const res = await fetch("/api/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const isJson = (res.headers.get("content-type") || "").includes(
          "application/json",
        );
        const data = isJson ? await res.json() : {};
        if (res.ok && data.id) {
          shortShareUrl = `${window.location.origin}/c/${data.id}`;
          showToast("Short link ready!");
        } else {
          showToast("Short link failed: " + (data.error || res.status));
        }
      } catch {
        showToast("Short link error — check Console (F12)");
      } finally {
        if (copyBtn) copyBtn.disabled = false;
        if (waBtn) waBtn.disabled = false;
      }
    });
  }

  const editBtn = document.getElementById("btn-edit");
  if (editBtn) {
    editBtn.addEventListener("click", () => {
      resetAnimation();
      setDesktopViewport(); // <-- was setMobileViewport()
      if (agentBar) agentBar.classList.remove("show");
      if (formWrap) {
        formWrap.classList.remove("hidden");
        formWrap.scrollTop = 0;
      }
    });
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      const ok = document.execCommand("copy");
      return ok ? Promise.resolve() : Promise.reject();
    } catch (err) {
      return Promise.reject(err);
    } finally {
      document.body.removeChild(ta);
    }
  }

  const copyBtnEl = document.getElementById("btn-copy");
  if (copyBtnEl) {
    copyBtnEl.addEventListener("click", () => {
      const link = shortShareUrl || buildShareUrl(currentData);
      const copyPromise =
        navigator.clipboard && window.isSecureContext
          ? navigator.clipboard.writeText(link).catch(() => fallbackCopy(link))
          : fallbackCopy(link);

      copyPromise
        .then(() =>
          showToast(
            shortShareUrl
              ? "Short link copied!"
              : "Long link copied (fallback)",
          ),
        )
        .catch(() => prompt("Copy this link:", link));
    });
  }

  const waBtnEl = document.getElementById("btn-wa");
  if (waBtnEl) {
    waBtnEl.addEventListener("click", () => {
      const link = shortShareUrl || buildShareUrl(currentData);
      const heading = currentData.name
        ? `🌸 *${currentData.name}, Get Well Soon* 🌸`
        : `🌸 *Get Well Soon* 🌸`;
      const text = [
        heading,
        ``,
        `Here’s A Special Get-Well-Soon Card From *${currentData.agent}*, Sent With Warm Wishes And Heartfelt Regards.`,
        ``,
        `💌 *View Your Special Card:*`,
        `${link}`,
        ``,
        `Take Care And Get Well Soon! ❤️`,
      ].join("\n");

      const waUrl = currentData.phone
        ? `https://wa.me/${currentData.phone}?text=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`;

      const win = window.open(waUrl, "_blank", "noopener,noreferrer");
      if (!win) {
        window.location.href = waUrl;
      }
    });
  }
})();
