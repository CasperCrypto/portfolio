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


  // ---- hero chat: a short scripted conversation with quick replies
  var chat = document.querySelector("[data-chat]");
  if (chat) {
    var log = chat.querySelector(".chat-log");
    var chips = chat.querySelector(".chat-chips");
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var MAIL = '<a href="mailto:casper.poplawski@gmail.com">Email</a>';
    var IN = '<a href="https://linkedin.com/in/casper-poplawski" target="_blank" rel="noopener">LinkedIn ↗</a>';
    var GH = '<a href="https://github.com/CasperCrypto" target="_blank" rel="noopener">GitHub ↗</a>';
    var intro = [
      "Hey, thanks for stopping by.",
      "I'm Head of Marketing &amp; Product at Shopping.io, former CPO of Memecoin.io, and I build open-source tools for AI agents.",
      "What brings you here?"
    ];
    var topics = [
      { q: "I'm hiring", a: [
        "Nice. I'm open to remote roles in product, marketing or operations.",
        "The fastest way to reach me:",
        '<span class="links">' + MAIL + IN + "</span>"
      ] },
      { q: "Show me your work", a: [
        "Short version: a crypto shop grown to a 70k community, an iGaming platform taken from zero to beta in three months, and a parts catalogue sold across Europe.",
        '<a href="#work">See the work ↓</a>'
      ] },
      { q: "What drives you?", a: [
        "Getting the first version out. Then letting the numbers decide what comes next.",
        '<a href="#about">More about me ↓</a>'
      ] },
      { q: "How do I reach you?", a: ['<span class="links">' + MAIL + IN + GH + "</span>"] }
    ];
    var used = {};
    var busy = false;

    var scrollDown = function () { log.scrollTop = log.scrollHeight; };
    var add = function (html, me) {
      var m = document.createElement("div");
      m.className = "msg" + (me ? " me" : "");
      m.innerHTML = html;
      log.appendChild(m);
      scrollDown();
      return m;
    };
    var say = function (lines, done) {
      var i = 0;
      var next = function () {
        if (i >= lines.length) { done && done(); return; }
        var line = lines[i++];
        if (still) { add(line); next(); return; }
        var t = add("<i></i><i></i><i></i>");
        t.classList.add("typing");
        var wait = Math.min(1300, 450 + line.replace(/<[^>]+>/g, "").length * 9);
        setTimeout(function () { t.remove(); add(line); setTimeout(next, 260); }, wait);
      };
      next();
    };
    var showChips = function () {
      chips.innerHTML = "";
      var left = topics.filter(function (t) { return !used[t.q]; });
      if (!left.length) {
        say(["That's the short version. The full story is below ↓"]);
        return;
      }
      left.forEach(function (t, n) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "chip";
        b.textContent = t.q;
        b.style.animationDelay = n * 60 + "ms";
        b.addEventListener("click", function () {
          if (busy) return;
          busy = true;
          used[t.q] = 1;
          chips.innerHTML = "";
          add(t.q.replace(/&/g, "&amp;").replace(/</g, "&lt;"), true);
          setTimeout(function () { say(t.a, function () { busy = false; showChips(); }); }, still ? 0 : 350);
        });
        chips.appendChild(b);
      });
    };

    var started = false;
    var start = function () {
      if (started) return;
      started = true;
      say(intro, showChips);
    };
    setTimeout(start, still ? 0 : 1300);
  }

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
