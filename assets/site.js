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


  // ---- chat widget: scripted conversation, quick replies, message to email
  var chat = document.querySelector("[data-chat]");
  if (chat) {
    var EMAIL = "casper.poplawski@gmail.com";
    var log = chat.querySelector(".chat-log");
    var chips = chat.querySelector(".chat-chips");
    var form = chat.querySelector(".chat-form");
    var input = chat.querySelector(".chat-in");
    var honey = chat.querySelector(".chat-hp");
    var launch = chat.querySelector(".chat-launch");
    var peek = chat.querySelector(".chat-peek");
    var closeBtn = chat.querySelector(".chat-x");
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var MAIL = '<a href="mailto:' + EMAIL + '">Email</a>';
    var IN = '<a href="https://linkedin.com/in/casper-poplawski" target="_blank" rel="noopener">LinkedIn ↗</a>';
    var GH = '<a href="https://github.com/CasperCrypto" target="_blank" rel="noopener">GitHub ↗</a>';
    var esc = function (s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };

    var intro = [
      "Hey, thanks for stopping by.",
      "I'm Head of Marketing &amp; Product at Shopping.io, former CPO of Memecoin.io, and I build open-source tools for AI agents.",
      "What brings you here?"
    ];
    var topics = [
      { q: "I'm hiring", a: [
        "Nice. I'm open to roles in product, marketing, e-commerce, sales and operations. Remote, full-time or B2B, and I can start right away.",
        "LinkedIn or email works best, or leave a message right here.",
        '<span class="links">' + MAIL + IN + "</span>"
      ] },
      { q: "Show me your work", a: [
        "Short version: a crypto shop grown to a 70k community, an iGaming platform taken from zero to beta in three months, and a parts catalogue sold across Europe.",
        '<a href="#work" data-close>See the work ↓</a>'
      ] },
      { q: "What do you bring?", a: [
        "Product, marketing and operations in one person. I find what the business needs, build it with the developers and take it to market.",
        "Then I improve it with real numbers: sales, conversion, retention.",
        '<a href="#about" data-close>More about me ↓</a>'
      ] },
      { q: "How do I reach you?", a: ['<span class="links">' + MAIL + IN + GH + "</span>"] },
      { q: "Leave a message", flow: "message" }
    ];
    var used = {};
    var busy = false;
    var started = false;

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
        var wait = Math.min(1200, 420 + line.replace(/<[^>]+>/g, "").length * 8);
        setTimeout(function () { t.remove(); add(line); setTimeout(next, 240); }, wait);
      };
      next();
    };

    var showChips = function () {
      chips.innerHTML = "";
      var left = topics.filter(function (t) { return !used[t.q]; });
      if (!left.length) { say(["That's the short version. The full story is on the page."]); return; }
      left.forEach(function (t, n) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "chip";
        b.textContent = t.q;
        b.style.animationDelay = n * 50 + "ms";
        b.addEventListener("click", function () {
          if (busy) return;
          busy = true;
          used[t.q] = 1;
          chips.innerHTML = "";
          add(esc(t.q), true);
          setTimeout(function () {
            if (t.flow === "message") startMessage();
            else say(t.a, function () { busy = false; showChips(); });
          }, still ? 0 : 320);
        });
        chips.appendChild(b);
      });
    };

    // leave-a-message flow: message, then reply address, then send
    var step = null, draft = "";
    var ask = function (type, placeholder) {
      input.type = type;
      input.value = "";
      input.placeholder = placeholder;
      input.autocomplete = type === "email" ? "email" : "off";
      form.hidden = false;
      input.focus({ preventScroll: true });
    };
    var startMessage = function () {
      step = "text";
      say(["Sure. Write your message and I'll get it by email."], function () { ask("text", "Your message…"); });
    };
    var finish = function () { step = null; busy = false; form.hidden = true; showChips(); };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!v) return;
      if (step === "text") {
        draft = v;
        add(esc(v), true);
        form.hidden = true;
        step = "email";
        say(["Thanks. Which email should I reply to?"], function () { ask("email", "you@company.com"); });
      } else if (step === "email") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { input.setCustomValidity("Please enter a valid email"); input.reportValidity(); input.setCustomValidity(""); return; }
        add(esc(v), true);
        form.hidden = true;
        step = "sending";
        if (honey.value) { finish(); return; }
        var mailto = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Hello from your portfolio") + "&body=" + encodeURIComponent(draft);
        var fail = function () {
          say(["Hmm, that didn't go through.", '<a href="' + mailto + '">Send it by email instead ↗</a>'], finish);
        };
        var t = add("<i></i><i></i><i></i>");
        t.classList.add("typing");
        fetch("https://formsubmit.co/ajax/" + EMAIL, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ email: v, message: draft, _subject: "Portfolio chat: new message", _template: "box", _captcha: "false" })
        }).then(function (r) { return r.json(); }).then(function (d) {
          t.remove();
          if (d && String(d.success) === "true") say(["Got it. I'll get back to you at " + esc(v) + "."], finish);
          else fail();
        }).catch(function () { t.remove(); fail(); });
      }
    });

    var start = function () {
      if (started) return;
      started = true;
      busy = true;
      say(intro, function () { busy = false; showChips(); });
    };
    var open = function () {
      chat.classList.add("open");
      launch.setAttribute("aria-expanded", "true");
      peek.hidden = true;
      start();
    };
    var close = function () {
      chat.classList.remove("open");
      launch.setAttribute("aria-expanded", "false");
      try { sessionStorage.setItem("chat-closed", "1"); } catch (e) {}
    };
    launch.addEventListener("click", function () { chat.classList.contains("open") ? close() : open(); });
    peek.addEventListener("click", open);
    closeBtn.addEventListener("click", close);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && chat.classList.contains("open")) close(); });
    log.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]") && window.innerWidth < 900) close();
    });

    // first visit: a peek bubble, and on larger screens the chat opens on its own
    var closedBefore = false;
    try { closedBefore = sessionStorage.getItem("chat-closed") === "1"; } catch (e) {}
    if (!closedBefore) {
      setTimeout(function () {
        if (!chat.classList.contains("open")) { peek.textContent = "Hey, thanks for stopping by."; peek.hidden = false; }
      }, still ? 400 : 1800);
      // on larger screens, open it once the visitor scrolls past the hero
      var hero = document.querySelector(".hero");
      if (hero && window.innerWidth >= 900 && "IntersectionObserver" in window) {
        var ho = new IntersectionObserver(function (es) {
          if (!es[0].isIntersecting) { ho.disconnect(); if (!started) open(); }
        }, { threshold: 0.35 });
        ho.observe(hero);
      }
    }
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
