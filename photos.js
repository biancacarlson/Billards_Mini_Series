/* Photos tab: every shot is the original file, shown with its full frame. */
(function () {
  var sizes = [[1100,1533],[1100,943],[1100,1446],[1100,1438],[1100,1467],[1100,1467],[1100,1973],[1100,1527],[1100,1623],[1100,1703],[1100,1049],[1100,869],[1100,876],[1100,1467],[1100,1520],[1100,1170],[1100,1467],[1100,1009],[1100,945],[1100,1675],[1100,1376],[1100,825],[1100,1602],[1100,1090],[1100,1571],[1100,1453],[2015,1711],[1100,1456],[1100,825],[1100,1434],[1100,1156],[1100,1480],[1100,1469]];
  var files = ["01","02","03","04","05","06","07","08","09","10","12","13","14","15","16","17","18","19","20","32","33","21","23","24","25","26","27b","28","29","30","31","34","35"];   // gallery order
  var grid = document.getElementById("photo-grid"), box = document.getElementById("viewer");
  if (!grid || !box) return;
  var img = box.querySelector("img"), count = box.querySelector(".v-count");
  var at = 0, opener = null, x0 = null;

  // Rows read left to right, then down, in album order. The two shots in a row share one
  // height, with widths set by their shapes, so nothing is cropped.
  var row = null;
  sizes.forEach(function (s, i) {
    var b = document.createElement("button"), m = document.createElement("img");
    b.type = "button";
    b.setAttribute("aria-label", "Open photo " + (i + 1) + " of " + sizes.length);
    b.style.flexGrow = s[0] / s[1];
    m.loading = "lazy"; m.decoding = "async"; m.alt = "";
    m.width = s[0]; m.height = s[1];
    m.src = "pic-" + files[i] + ".jpg";
    b.appendChild(m);
    b.addEventListener("click", function () { open(i); });
    if (!row || row.children.length === 2) {
      row = document.createElement("div"); row.className = "ph-row"; grid.appendChild(row);
    }
    row.appendChild(b);
  });
  if (row && row.children.length === 1) row.firstChild.style.flexGrow = 1;   // a lone last shot fills the row

  function show(i) {
    at = (i + sizes.length) % sizes.length;
    img.src = "pic-" + files[at] + ".jpg";
    img.alt = "Photo " + (at + 1) + " of " + sizes.length;
    count.textContent = (at + 1) + " / " + sizes.length;
  }
  function open(i) {
    opener = document.activeElement;
    show(i);
    box.hidden = false;
    document.documentElement.style.overflow = "hidden";
    history.pushState({ viewer: true }, "");   // so the phone's Back gesture closes the photo
    box.querySelector(".v-close").focus({ preventScroll: true });
  }
  function shut() {
    box.hidden = true;
    img.removeAttribute("src");
    document.documentElement.style.overflow = "";
    if (opener) opener.focus({ preventScroll: true });
  }
  function close() { if (history.state && history.state.viewer) history.back(); else shut(); }
  window.addEventListener("popstate", function () { if (!box.hidden) shut(); });
  box.querySelector(".v-close").addEventListener("click", close);
  box.querySelector(".v-prev").addEventListener("click", function () { show(at - 1); });
  box.querySelector(".v-next").addEventListener("click", function () { show(at + 1); });
  box.addEventListener("click", function (e) { if (e.target === box) close(); });
  box.addEventListener("touchstart", function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  box.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var d = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1));
  }, { passive: true });
  document.addEventListener("keydown", function (e) {
    if (box.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(at - 1);
    if (e.key === "ArrowRight") show(at + 1);
  });
})();
