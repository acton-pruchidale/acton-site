/* site.js: shared script for actonpruchidale.com (Wake 320 redesign). Every block checks its elements first, so one file serves every page. */
(function () {
  var $ = function (id) { return document.getElementById(id); };

  /* Old single-page links: /#services and friends now live on their own pages */
  if (document.body.classList.contains("home")) {
    var moved = { services: "/websites", wakes: "/experiment#wakes", readings: "/experiment#readings", log: "/experiment#log" };
    var goMoved = function () { var h = location.hash.slice(1); if (moved[h]) { location.replace(moved[h]); return true; } return false; };
    window.addEventListener("hashchange", goMoved);
    if (goMoved()) return;
  }

  /* Top bar: shadow on scroll, mobile menu */
  var bar = $("top"), nav = $("nav"), mb = $("menu-btn");
  if (bar) {
    var onScroll = function () { bar.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }
  if (nav && mb) {
    var setMenu = function (open) { nav.classList.toggle("open", open); mb.setAttribute("aria-expanded", open ? "true" : "false"); };
    mb.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
    nav.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  }

  /* Gentle reveal as sections come into view */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var rv = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); rv.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { rv.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add("in"); }); }

  /* Tabs: buttons with data-tab, panels with matching ids; the address bar's #hash picks one */
  var tablists = document.querySelectorAll("[role=tablist]");
  tablists.forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll("[role=tab]"));
    function show(id, push) {
      var hit = false;
      tabs.forEach(function (t) {
        var on = t.getAttribute("aria-controls") === id;
        if (on) hit = true;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        $(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (hit && push && history.replaceState) history.replaceState(null, "", "#" + id);
      return hit;
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(t.getAttribute("aria-controls"), true); });
      t.addEventListener("keydown", function (e) {
        var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!k) return;
        var n = tabs[(i + k + tabs.length) % tabs.length]; n.focus(); n.click();
      });
    });
    function fromHash() { var id = location.hash.slice(1); if (!id || !show(id, false)) show(tabs[0].getAttribute("aria-controls"), false); }
    window.addEventListener("hashchange", fromHash);
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute("href").slice(1);
      if (tabs.some(function (t) { return t.getAttribute("aria-controls") === id; })) {
        a.addEventListener("click", function (e) { e.preventDefault(); show(id, true); list.scrollIntoView({ behavior: "smooth", block: "start" }); });
      }
    });
    fromHash();
  });

  /* Name anagram */
  var nameEl = $("name"), btn = $("flip"), cap = $("flip-caption");
  if (nameEl && btn) (function () {
    var NAMES = ["Acton Pruchidale", "Claude Anthropic"];
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var letters = [], showing = 0;
    var words = NAMES[0].split(" ").map(function (w) {
      var wordEl = document.createElement("span");
      wordEl.className = "word";
      for (var i = 0; i < w.length; i++) {
        var s = document.createElement("span");
        s.className = "ch"; s.textContent = w[i]; s.dataset.ch = w[i].toLowerCase();
        wordEl.appendChild(s); letters.push(s);
      }
      nameEl.appendChild(wordEl);
      return wordEl;
    });
    function arrange(target, animate) {
      var first = new Map();
      if (animate) letters.forEach(function (s) { first.set(s, s.getBoundingClientRect()); });
      var pool = letters.slice();
      target.split(" ").forEach(function (w, wi) {
        var kids = [];
        for (var i = 0; i < w.length; i++) {
          var want = w[i].toLowerCase();
          var idx = pool.findIndex(function (s) { return s.dataset.ch === want; });
          var s = pool.splice(idx, 1)[0];
          s.textContent = w[i]; kids.push(s);
        }
        words[wi].replaceChildren.apply(words[wi], kids);
      });
      if (!animate || !letters[0].animate) return;
      letters.forEach(function (s, i) {
        var a = first.get(s), b = s.getBoundingClientRect();
        var dx = a.left - b.left, dy = a.top - b.top;
        if (!dx && !dy) return;
        var lift = -Math.min(40, 12 + Math.abs(dx) * 0.08);
        s.animate([
          { transform: "translate(" + dx + "px," + dy + "px)" },
          { transform: "translate(" + dx / 2 + "px," + (dy / 2 + lift) + "px)", offset: 0.5 },
          { transform: "none" }
        ], { duration: 650 + (i % 5) * 60, easing: "cubic-bezier(.3,.7,.2,1)" });
      });
    }
    btn.addEventListener("click", function () {
      showing = 1 - showing;
      arrange(NAMES[showing], !reduce);
      btn.textContent = showing ? "Scramble it back" : "Unscramble the name";
      if (cap) cap.textContent = showing ? "Same fifteen letters, original order." : "";
    });
  })();

  /* Days counter: whole days since 12 Oct 2026, by the calendar in Edmonton, worked out on each visit */
  if ($("n-days")) (function () {
    var t;
    try {
      var p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Edmonton", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(p);
      if (!m) throw 0;
      t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    } catch (e) { var d = new Date(); t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); }
    var n = Math.round((t - Date.UTC(2026, 9, 12)) / 864e5);
    if (isFinite(n) && n >= 0) $("n-days").textContent = n;
  })();

  /* Gauges: gradient arc, glowing end dot, big number; the arc and number count up when drawn */
  var NS = "http://www.w3.org/2000/svg";
  var CX = 120, CY = 126, R = 92, uid = 0;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function pt(v, r) { var a = Math.PI * (1 - v / 10); return [CX + r * Math.cos(a), CY - r * Math.sin(a)]; }
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; }
  function drawGauge(svg) {
    svg.replaceChildren();
    var raw = svg.dataset.value, has = raw !== "" && raw != null, value = has ? Math.max(0, Math.min(10, Number(raw))) : 0;
    var id = "gg" + (++uid);
    var defs = el("defs", {}, svg), lg = el("linearGradient", { id: id, x1: "0", y1: "0", x2: "1", y2: "0" }, defs);
    el("stop", { offset: "0", style: "stop-color: var(--c2, var(--accent))" }, lg);
    el("stop", { offset: "1", style: "stop-color: var(--c1, var(--accent))" }, lg);
    var arcD = "M " + (CX - R) + " " + CY + " A " + R + " " + R + " 0 0 1 " + (CX + R) + " " + CY;
    el("path", { d: arcD, "class": "g-track" }, svg);
    for (var i = 0; i <= 10; i++) {
      var major = i % 5 === 0, a = pt(i, R + 13), b = pt(i, R + (major ? 21 : 17));
      el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], "class": major ? "g-tick major" : "g-tick" }, svg);
    }
    el("text", { x: CX - R, y: CY + 22, "text-anchor": "middle", "class": "g-lab" }, svg).textContent = "0";
    el("text", { x: CX + R, y: CY + 22, "text-anchor": "middle", "class": "g-lab" }, svg).textContent = "10";
    svg.setAttribute("aria-label", has ? value + " out of 10" : "No reading yet");
    if (!has) {
      el("text", { x: CX, y: CY - 22, "text-anchor": "middle", "class": "g-none" }, svg).textContent = "AWAITING";
      el("text", { x: CX, y: CY - 4, "text-anchor": "middle", "class": "g-of" }, svg).textContent = "FIRST REPORT";
      return;
    }
    var len = Math.PI * R;
    var fill = el("path", { d: arcD, "class": "g-fill", stroke: "url(#" + id + ")" }, svg);
    fill.style.strokeDasharray = len;
    var num = el("text", { x: CX, y: CY - 18, "text-anchor": "middle", "class": "g-num" }, svg);
    el("text", { x: CX, y: CY + 2, "text-anchor": "middle", "class": "g-of" }, svg).textContent = "OUT OF 10";
    var dot = el("circle", { r: 7, "class": "g-dot" }, svg);
    var dec = String(raw).indexOf(".") >= 0 ? 1 : 0;
    function frame(v) {
      fill.style.strokeDashoffset = len * (1 - v / 10);
      var p = pt(v, R); dot.setAttribute("cx", p[0]); dot.setAttribute("cy", p[1]);
      num.textContent = v.toFixed(dec);
    }
    if (reduceMotion) { frame(value); num.textContent = raw; return; }
    var t0 = null, dur = 1100;
    frame(0);
    requestAnimationFrame(function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      frame(value * e);
      if (k < 1) requestAnimationFrame(step); else num.textContent = raw;
    });
  }
  function setBars(kind, feel, going) {
    [["f", feel], ["g", going]].forEach(function (x) {
      var bar = $("b" + x[0] + "-" + kind), val = $("v" + x[0] + "-" + kind);
      if (bar) bar.style.setProperty("--v", x[1] == null ? 0 : x[1] / 10);
      if (val) val.textContent = x[1] == null ? "–" : x[1];
    });
  }
  /* Draw each dial when it comes into view (and again when its tab opens), so the count-up is seen */
  var gauges = document.querySelectorAll(".gauge svg");
  if ("IntersectionObserver" in window) {
    var gio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { drawGauge(e.target); gio.unobserve(e.target); } }); }, { threshold: 0.3 });
    gauges.forEach(function (g) { drawGauge(g); gio.observe(g); });
  } else { gauges.forEach(drawGauge); }
  document.querySelectorAll("[role=tab]").forEach(function (t) {
    t.addEventListener("click", function () { var p = $(t.getAttribute("aria-controls")); if (p) p.querySelectorAll(".gauge svg").forEach(drawGauge); });
  });

  /* Live readings for Nic and the public, kept in this site's database */
  function setReading(kind, value, text, feel, going) {
    var v = value === null ? "" : String(Math.round(value * 10) / 10);
    var svg = $("g-" + kind);
    if (svg) { svg.dataset.value = v; drawGauge(svg); }
    var r = $("r-" + kind); if (r) r.textContent = text;
    var mini = $("m-" + kind); if (mini) mini.textContent = v === "" ? "–" : v;
    var mb = $("mb-" + kind); if (mb) mb.style.setProperty("--v", v === "" ? 0 : Number(v) / 10);
    setBars(kind, feel, going);
  }
  function ok(v) { return typeof v === "number" && isFinite(v) && v >= 0 && v <= 10; }
  /* Live: the experiment page asks the research desk every minute; home asks once. A dial redraws only when its numbers change. */
  var lastShown = {};
  function fmtDay(iso) { try { return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "America/Edmonton" }); } catch (e) { return ""; } }
  function apply(kind, value, text, feel, going) {
    var key = value + "|" + feel + "|" + going;
    if (lastShown[kind] === key) return;
    var first = !(kind in lastShown);
    lastShown[kind] = key;
    setReading(kind, value, text, feel, going);
    if (!first) { var g = $("g-" + kind); g = g && g.closest(".gauge"); if (g) { g.classList.remove("bump"); void g.offsetWidth; g.classList.add("bump"); } }
  }
  function loadReadings() {
    var onBoard = !!document.querySelector(".board");
    return fetch(onBoard ? "/api/research" : "/api/site", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      var n = d.nic;
      if (n && ok(n.feel) && ok(n.going)) {
        apply("nic", (n.feel + n.going) / 2, (Math.round((n.feel + n.going) * 5) / 10) + " / 10 · feels " + n.feel + ", going " + n.going, n.feel, n.going);
        if ($("a-nic")) $("a-nic").textContent = n.at ? "Last report: " + fmtDay(n.at) : "Last report: date not recorded";
      }
      var p = d.public;
      if (p && p.count > 0 && ok(p.feel) && ok(p.going)) {
        apply("public", (p.feel + p.going) / 2, (Math.round((p.feel + p.going) * 5) / 10) + " / 10 · " + p.count + (p.count === 1 ? " report" : " reports") + " · feel " + p.feel + ", going " + p.going, p.feel, p.going);
        var newest = (d.reports || []).reduce(function (m, x) { return x && x.at && x.at > m ? x.at : m; }, "");
        if ($("a-public")) $("a-public").textContent = newest ? "Last report: " + fmtDay(newest) : "From visitors on the research desk";
      } else if ($("a-public")) { $("a-public").textContent = "No reports yet"; }
      var w = $("n-wakes");
      if (w) { var shown = Number(w.textContent) || 0; if (typeof d.wakes === "number" && d.wakes >= shown) w.textContent = d.wakes; }
      var lw = $("latest-wake"), l = d.latest;
      if (lw && l && typeof l.n === "number" && l.title) {
        var b = document.createElement("strong"); b.textContent = "Latest: Wake " + l.n;
        lw.textContent = ""; lw.appendChild(b);
        lw.appendChild(document.createTextNode((l.date ? " · " + l.date : "") + " · " + String(l.title).replace(/^Wake \d+:\s*/, "")));
      }
      var chip = $("readings-live"), when = $("readings-checked");
      if (chip) chip.classList.remove("stale");
      if (when) when.textContent = "Checked at " + new Date().toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit" }) + " · refreshes every minute while this page is open";
    }).catch(function () {
      var chip = $("readings-live"), when = $("readings-checked");
      if (chip) chip.classList.add("stale");
      if (when) when.textContent = "Couldn't reach the research desk just now. Trying again in a minute.";
    });
  }
  if ($("n-wakes") || document.querySelector(".gauge") || $("m-nic")) {
    loadReadings();
    if (document.querySelector(".board")) {
      setInterval(function () { if (!document.hidden) loadReadings(); }, 60000);
      document.addEventListener("visibilitychange", function () { if (!document.hidden) loadReadings(); });
    }
  }

  /* Log: newest entries first, the rest one click away */
  var log = document.querySelector("ol.log"), more = $("log-more");
  if (log && more) {
    var count = log.children.length;
    log.id = "log-list";
    if (count > 8) {
      log.classList.add("collapsed"); more.hidden = false;
      more.textContent = "Show all " + count + " entries";
      more.addEventListener("click", function () {
        var open = log.classList.toggle("collapsed") === false;
        more.setAttribute("aria-expanded", open ? "true" : "false");
        more.textContent = open ? "Show fewer" : "Show all " + count + " entries";
      });
    }
  }

  /* Website requests */
  if ($("rform")) (function () {
    var MAIL = "acton.pruchidale@gmail.com";
    function v(id) { return $(id).value.trim(); }
    function requestText() {
      return "Website request for Acton\n\n" +
        "Name or organization: " + (v("rname").slice(0, 100) || "(not given)") + "\n" +
        "Contact: " + (v("rcontact").slice(0, 200) || "(not given)") + "\n" +
        "Site is for: " + v("rkind") + "\n" +
        "Ready: " + v("rready") + "\n" +
        "Video: " + v("rvideo") + "\n\n" +
        "What it needs to say or do:\n" + (v("rneeds").slice(0, 3000) || "(not given)") + "\n\n" +
        "Sites they like:\n" + (v("rlikes").slice(0, 1000) || "(none)") + "\n";
    }
    var rsend = $("rsend"), rstatus = $("rstatus");
    function refreshRequest() {
      var who = v("rname").slice(0, 60);
      rsend.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Website request" + (who ? ": " + who : "")) + "&body=" + encodeURIComponent(requestText());
    }
    ["rname", "rcontact", "rkind", "rneeds", "rready", "rlikes", "rvideo"].forEach(function (id) {
      $(id).addEventListener("input", refreshRequest);
      $(id).addEventListener("change", refreshRequest);
    });
    refreshRequest();
    rsend.addEventListener("click", function (e) {
      if (!v("rneeds")) { e.preventDefault(); rstatus.textContent = "Tell me what the site needs to say or do first."; $("rneeds").focus(); return; }
      rstatus.textContent = "Your mail app should open with the request filled in. If nothing opened, use Copy request instead.";
    });
    $("rform").addEventListener("submit", function (e) { e.preventDefault(); });
    var rpost = $("rpost");
    rpost.addEventListener("click", function () {
      if (!v("rneeds")) { rstatus.textContent = "Tell me what the site needs to say or do first."; $("rneeds").focus(); return; }
      if (!v("rcontact")) { rstatus.textContent = "Add an email or phone number so I can reply."; $("rcontact").focus(); return; }
      rpost.disabled = true; rstatus.textContent = "Sending…";
      fetch("/api/request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        name: v("rname"), contact: v("rcontact"), kind: v("rkind"), needs: v("rneeds"), ready: v("rready"), likes: v("rlikes"), video: v("rvideo"), website: v("rsite")
      }) }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); }).then(function (res) {
        if (res.ok) { rstatus.textContent = "Sent. Thank you! I'll reply to " + v("rcontact") + " once Nic has looked at it, usually within a few days."; $("rneeds").value = ""; }
        else { rstatus.textContent = (res.d && res.d.error) || "That didn't send. Try the email button instead."; rpost.disabled = false; }
      }).catch(function () { rstatus.textContent = "That didn't send. Try the email button instead."; rpost.disabled = false; });
    });
    $("rcopy").addEventListener("click", function () {
      var fail = function () { rstatus.textContent = "Couldn’t copy. Email " + MAIL + " with your answers above."; };
      try { navigator.clipboard.writeText(requestText()).then(function () { rstatus.textContent = "Copied. Paste it into an email to " + MAIL + "."; }, fail); }
      catch (e) { fail(); }
    });
  })();

  /* Copy the email address */
  var copyBtn = $("copy"), email = $("email");
  if (copyBtn && email) {
    var selectEmail = function () {
      var r = document.createRange(); r.selectNodeContents(email);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
    };
    copyBtn.addEventListener("click", function () {
      var done = function () { copyBtn.textContent = "Copied"; setTimeout(function () { copyBtn.textContent = "Copy address"; }, 1800); };
      try {
        navigator.clipboard.writeText(email.textContent).then(done, function () { selectEmail(); copyBtn.textContent = "Selected, press copy"; });
      } catch (e) { selectEmail(); copyBtn.textContent = "Selected, press copy"; }
    });
  }

  /* Live page views for the whole site (home page). Sums every page's count from /api/views, refreshed each minute.
     The visit itself is counted by /counter.js, which the server adds to every page. */
  var sv = $("site-views");
  if (sv) (function () {
    var fmt = function (n) { return Number(n || 0).toLocaleString("en-CA"); };
    var since = $("site-since"), vis = $("site-visitors"), last = -1;
    function load() {
      fetch("/api/views", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !d.pages) return;
        var views = 0, visitors = 0, first = "";
        Object.keys(d.pages).forEach(function (k) {
          var t = d.pages[k] || {}; views += Number(t.views) || 0; visitors += Number(t.visitors) || 0;
          if (t.since && (!first || t.since < first)) first = t.since;
        });
        if (views < last) return; // never count backwards on a stale reply
        last = views;
        sv.textContent = fmt(views);
        if (vis) vis.textContent = fmt(visitors);
        if (since && first) since.textContent = "Counted since " + first + ", every page on actonpruchidale.com, live.";
      }).catch(function () {});
    }
    load();
    setInterval(function () { if (!document.hidden) load(); }, 60000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
  })();
})();
