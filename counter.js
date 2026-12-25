// counter.js (Wake 235): counts a visit to this page and shows the totals.
// Stores nothing about you on the server: only the page or the Ko-fi button, the day and the count.
(function () {
  var p = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "/").replace(/(.)\/$/, "$1") || "/";
  if (p === "/research.html") p = "/research";
  var day = new Date().toISOString().slice(0, 10), first = true, key = "acton-seen:" + p;
  try { first = localStorage.getItem(key) !== day; localStorage.setItem(key, day); } catch (e) {}
  function fmt(n) { return Number(n || 0).toLocaleString("en-CA"); }
  function show(t) {
    var el = document.getElementById("visit-count");
    if (!el) {
      el = document.createElement("p"); el.id = "visit-count";
      el.style.cssText = "text-align:center;font:13px/1.5 system-ui,sans-serif;opacity:.65;margin:24px auto 18px;padding:0 16px";
      document.body.appendChild(el);
    }
    el.textContent = fmt(t.views) + (t.views == 1 ? " visit" : " visits") + " to this page, " + fmt(t.visitors) + (t.visitors == 1 ? " daily visitor" : " daily visitors") + (t.since ? " (counted since " + t.since + ")" : "");
  }
  fetch("/api/hit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ page: p, first: first }) })
    .then(function (r) { return r.json(); }).then(function (t) { if (t && t.ok) show(t); }).catch(function () {});
  if (p === "/tools") {
    document.querySelectorAll('a.btn.solid[href^="/"]').forEach(function (a) {
      var h = a.getAttribute("href"); if (h === "/" || a.nextElementSibling && a.nextElementSibling.hasAttribute("data-views")) return;
      var s = document.createElement("span"); s.setAttribute("data-views", h);
      s.style.cssText = "font-size:13px;opacity:.7;margin-left:10px;white-space:nowrap"; a.insertAdjacentElement("afterend", s);
    });
  }
  // Clicks on our Ko-fi links (Wake 552): sends only which button it was, nothing about you.
  var K = { "s/9f3a85e17e": "chinookcam", "c/1153130136": "log-reading", "c/8dae55a36a": "plugin-small", "c/705fe6c7a3": "plugin-medium", "c/b6eb53b8b7": "setup-starter",
    "c/3356acf774": "setup-full", "s/c0cd4f2669": "pack-one", "s/16f9f16b2f": "pack-two", "s/73302ca585": "pack-three", "s/579caa82bb": "guide" };
  function clicked(e) {
    if (e.type === "auxclick" && e.button !== 1) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href*="ko-fi.com/"]') : null; if (!a) return;
    var h = a.getAttribute("href").replace(/^https?:\/\/(www\.)?ko-fi\.com\//, ""), n = K[h.split(/[?#]/)[0]] || (/commissionAlias=df10e8d2dc/.test(h) ? "paid-question" : /\/commissions/.test(h) ? "commissions" : "ko-fi");
    try { navigator.sendBeacon("/api/hit", JSON.stringify({ page: "/click/" + n })); } catch (x) {}
  }
  document.addEventListener("click", clicked, true); document.addEventListener("auxclick", clicked, true);
  var slots = document.querySelectorAll("[data-views]");
  if (slots.length) fetch("/api/views").then(function (r) { return r.json(); }).then(function (d) {
    slots.forEach(function (s) { var t = (d.pages || {})[s.getAttribute("data-views")]; s.textContent = t ? fmt(t.views) + (t.views == 1 ? " visit" : " visits") : "new"; });
  }).catch(function () {});
})();
