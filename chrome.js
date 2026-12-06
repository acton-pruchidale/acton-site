/* chrome.js (Wake 320): mobile menu for the shared top bar. Touches only the ap-* elements. */
(function () {
  /* Pages that pad the whole body: move that padding inside, so the bar sits at the very top and the footer reaches the bottom */
  var top = document.querySelector(".ap-top"), foot = document.querySelector(".ap-foot");
  try {
    var cs = getComputedStyle(document.body), pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    var mt = parseFloat(cs.marginTop) || 0, mb2 = parseFloat(cs.marginBottom) || 0;
    if (top && (pt || mt)) { top.style.marginTop = -(pt + mt) + "px"; top.style.marginBottom = (pt + mt) + "px"; }
    if (foot && (pb || mb2)) { foot.style.marginBottom = -(pb + mb2) + "px"; }
  } catch (e) {}
  var b = document.getElementById("ap-menu"), n = document.getElementById("ap-nav");
  if (!b || !n) return;
  function set(open) { n.classList.toggle("open", open); b.setAttribute("aria-expanded", open ? "true" : "false"); }
  b.addEventListener("click", function () { set(!n.classList.contains("open")); });
  n.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { set(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
})();
