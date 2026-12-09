// Reveal on scroll, gentle parallax, count-up numbers, local time.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  requestAnimationFrame(function () { document.body.classList.add("ready"); });

  // ---- count-up: <b data-count="300" data-prefix="$" data-suffix="M">
  function countUp(el) {
    var end = parseFloat(el.dataset.count);
    var pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    if (reduce) { el.textContent = pre + end + suf; return; }
    var t0 = null, dur = 1600;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + Math.round(end * e) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // ---- reveal
  var targets = document.querySelectorAll(".r, .entry, [data-count]");
  function show(el) {
    el.classList.add("in");
    if (el.dataset.count && !el.dataset.done) { el.dataset.done = 1; countUp(el); }
  }
  if (reduce || !("IntersectionObserver" in window)) {
    targets.forEach(show);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    targets.forEach(function (el) { io.observe(el); });
  }

  // ---- parallax: data-speed="0.08" moves the element against the scroll
  var layers = [].slice.call(document.querySelectorAll("[data-speed]"));
  if (!reduce && layers.length) {
    var ticking = false;
    function update() {
      var vh = window.innerHeight;
      layers.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var offset = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.speed);
        el.style.transform = "translate3d(0," + offset.toFixed(1) + "px,0)";
      });
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }


  // ---- campaign video: plays muted while on screen, sound on request
  document.querySelectorAll("video[data-reel]").forEach(function (v) {
    var fig = v.closest(".reel");
    var btn = fig && fig.querySelector(".reel-sound");
    var src = v.querySelector("source");
    function noVideo() { fig.classList.add("no-video"); fig.hidden = true; }
    if (src) src.addEventListener("error", noVideo);
    window.addEventListener("load", function () { if (v.networkState === 3) noVideo(); });
    if (btn) btn.addEventListener("click", function () {
      v.muted = !v.muted;
      btn.textContent = v.muted ? "Sound off" : "Sound on";
      btn.setAttribute("aria-pressed", String(!v.muted));
      if (!v.muted) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    });
    if (reduce) { v.setAttribute("controls", ""); return; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
          else v.pause();
        });
      }, { threshold: 0.35 }).observe(v);
    }
  });


  // ---- media protection: no right-click save or drag on images and video
  function isMedia(t) {
    return t && t.closest && t.closest("img, video, .frame, .cw-img, .hero-photo, .bleed, .key, .banner, .map");
  }
  document.addEventListener("contextmenu", function (e) { if (isMedia(e.target)) e.preventDefault(); });
  document.addEventListener("dragstart", function (e) { if (isMedia(e.target)) e.preventDefault(); });

  // ---- clock
  var clock = document.querySelector("[data-clock]");
  if (clock) {
    var fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw", timeZoneName: "short"
    });
    var tick = function () { clock.textContent = "Poland, " + fmt.format(new Date()); };
    tick();
    setInterval(tick, 30000);
  }

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
})();
