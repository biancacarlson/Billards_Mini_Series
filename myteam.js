// "My Team Schedule": pick a team, see only its matches, save them as a phone wallpaper.
(function () {
  var D = window.LEAGUE_DATA;
  if (!D) return;
  var $ = function (id) { return document.getElementById(id); };
  var sel = $("my-team");
  if (!sel) return;
  var I = D.info || {};
  var GOLD = "#c9a24a", GOLD_HI = "#f0d27a";

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function nm(n) { var t = D.teams[n - 1]; return t && t.name ? t.name : "Team " + n; }

  /* ---------- data ---------- */
  function weekday(iso) {
    var p = iso.split("-");
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(+p[0], +p[1] - 1, +p[2]).getDay()];
  }
  function mine(no) {
    return D.weeks.map(function (wk, i) {
      var rows = [];
      wk.matches.forEach(function (m) {
        if (m.a === no || m.b === no) rows.push({ slot: m.slot, table: m.table, opp: m.a === no ? m.b : m.a });
      });
      return { n: i + 1, label: wk.label, dow: weekday(wk.date), rows: rows };
    });
  }
  function infoLines() {
    var out = [];
    if (I.venue) out.push(["Where", I.venue]);
    if (I.matchMinutes) out.push(["Match length", I.matchMinutes + " minutes"]);
    (I.late || []).forEach(function (l) { out.push([l.min + " min late", l.text]); });
    if (I.notify) out.push(["Running late?", "Notify " + I.notify + " ASAP"]);
    return out;
  }
  function finalsLine() {
    var c = D.championship;
    return c ? c.label + " \u00b7 Playoffs, if you advance" : "";
  }

  /* ---------- on-screen list ---------- */
  var current = 0;
  function render(no) {
    current = no;
    if (!no) { $("my-out").hidden = true; return; }
    var weeks = mine(no);
    $("my-list").innerHTML = weeks.map(function (w) {
      return '<div class="my-wk"><h3>Week ' + w.n + ' <span>' + w.dow + ", " + esc(w.label) + "</span></h3>" +
        w.rows.map(function (r) {
          return '<div class="my-row t' + r.table + '"><b>' + esc(r.slot) + "</b><span class=\"my-opp\">vs. " + esc(nm(r.opp)) +
            '</span><em>Table ' + r.table + "</em></div>";
        }).join("") + "</div>";
    }).join("") + (finalsLine() ? '<p class="my-fin">' + esc(finalsLine()) + "</p>" : "");
    $("my-info").innerHTML = infoLines().map(function (l) {
      return "<li><b>" + esc(l[0]) + "</b><span>" + esc(l[1]) + "</span></li>";
    }).join("");
    $("my-out").hidden = false;
  }

  var order = D.teams.map(function (t, i) { return i + 1; }).sort(function (a, b) {
    return nm(a).toLowerCase() < nm(b).toLowerCase() ? -1 : 1;
  });
  sel.innerHTML = '<option value="">Choose your team\u2026</option>' + order.map(function (n) {
    return '<option value="' + n + '">' + esc(nm(n)) + "</option>";
  }).join("");
  sel.addEventListener("change", function () {
    var v = +sel.value || 0;
    try { if (v) localStorage.setItem("myTeam", String(v)); else localStorage.removeItem("myTeam"); } catch (e) {}
    render(v);
  });
  try {
    var saved = +localStorage.getItem("myTeam") || 0;
    if (saved && D.teams[saved - 1]) { sel.value = String(saved); render(saved); }
  } catch (e) {}

  /* ---------- wallpaper (iPhone lock-screen size) ---------- */
  var W = 1170, H = 2532;

  function txt(c, s, x, y, o) {
    o = o || {};
    c.font = o.font; c.fillStyle = o.color || "#fff"; c.textBaseline = "alphabetic";
    var sp = o.spacing || 0, str = o.upper ? s.toUpperCase() : s;
    var fitScale = 1;
    function width(sz) {
      return sp ? str.split("").reduce(function (a, ch) { return a + c.measureText(ch).width + sp; }, -sp) : c.measureText(str).width;
    }
    var w = width();
    if (o.maxW && w > o.maxW) { fitScale = o.maxW / w; var m = o.font.match(/(\d+)px/); c.font = o.font.replace(m[1] + "px", Math.floor(m[1] * fitScale) + "px"); w = width(); }
    var sx = o.align === "center" ? x - w / 2 : o.align === "right" ? x - w : x;
    if (!sp) { c.textAlign = "left"; c.fillText(str, sx, y); return w; }
    c.textAlign = "left";
    str.split("").forEach(function (ch) { c.fillText(ch, sx, y); sx += c.measureText(ch).width + sp; });
    return w;
  }
  function rrect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function diamond(c, x, y, r, color) {
    c.fillStyle = color; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill();
  }
  function rule(c, y, x1, x2) {
    var g = c.createLinearGradient(x1, 0, x2, 0);
    g.addColorStop(0, "rgba(201,162,74,0)"); g.addColorStop(.5, "rgba(201,162,74,.85)"); g.addColorStop(1, "rgba(201,162,74,0)");
    c.fillStyle = g; c.fillRect(x1, y, x2 - x1, 3);
  }

  function draw(no) {
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var c = cv.getContext("2d");
    var OS = '"Oswald","Arial Narrow",Arial,sans-serif', BA = '"Barlow","Helvetica Neue",Arial,sans-serif';

    // felt background
    var bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0e5a40"); bg.addColorStop(.45, "#0b3d2c"); bg.addColorStop(1, "#051c14");
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    var gl = c.createRadialGradient(W / 2, 520, 40, W / 2, 520, 1100);
    gl.addColorStop(0, "rgba(40,150,105,.38)"); gl.addColorStop(1, "rgba(40,150,105,0)");
    c.fillStyle = gl; c.fillRect(0, 0, W, H);
    var vg = c.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1700);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)");
    c.fillStyle = vg; c.fillRect(0, 0, W, H);

    // gold frame
    c.lineWidth = 4; c.strokeStyle = "rgba(201,162,74,.75)"; rrect(c, 40, 40, W - 80, H - 80, 64); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = "rgba(201,162,74,.35)"; rrect(c, 62, 62, W - 124, H - 124, 48); c.stroke();

    var weeks = mine(no);
    var infos = infoLines();
    var fin = finalsLine();

    // layout: keep the top ~560px clear for the lock-screen clock, bottom ~250px for the controls
    var top = 570, bottom = H - 250;
    var footH = 104 + infos.length * 52;              // match-night panel
    var head = 120 + 54 + 70;                         // brand + team name + rule
    var avail = bottom - top - head - footH - 40;
    var need = 0;
    weeks.forEach(function (w) { need += 84 + w.rows.length * 92 + 26; });
    if (fin) need += 70;
    var k = Math.min(1, avail / need);

    var y = top;
    // brand
    diamond(c, W / 2 - 330, y - 8, 9, GOLD); diamond(c, W / 2 + 330, y - 8, 9, GOLD);
    txt(c, "Billiards Mini Series", W / 2, y, { font: "500 38px " + OS, color: GOLD, align: "center", spacing: 9, upper: true, maxW: 560 });
    y += 120;
    txt(c, nm(no), W / 2, y, { font: "600 96px " + OS, color: "#fff", align: "center", spacing: 3, upper: true, maxW: W - 220 });
    y += 54;
    rule(c, y, 220, W - 220);
    y += 70;

    // weeks
    weeks.forEach(function (w) {
      txt(c, "Week " + w.n, 130, y, { font: "600 44px " + OS, color: GOLD_HI, spacing: 5, upper: true });
      txt(c, w.dow + ", " + w.label, W - 130, y, { font: "500 40px " + OS, color: "rgba(255,255,255,.8)", align: "right", spacing: 3, upper: true });
      y += 22 * k + 14;
      c.fillStyle = "rgba(201,162,74,.4)"; c.fillRect(130, y, W - 260, 2);
      y += 66 * k;
      w.rows.forEach(function (r) {
        txt(c, r.slot, 130, y, { font: "600 54px " + OS, color: "#fff", spacing: 1 });
        txt(c, "vs. " + nm(r.opp), 395, y - 2, { font: "500 44px " + BA, color: "rgba(255,255,255,.92)", maxW: 455 });
        // table pill
        var pw = 150, ph = 54, px = W - 130 - pw, py = y - 42;
        c.fillStyle = "rgba(0,0,0,.35)"; rrect(c, px, py, pw, ph, 27); c.fill();
        c.lineWidth = 2.5; c.strokeStyle = GOLD; rrect(c, px, py, pw, ph, 27); c.stroke();
        txt(c, "Table " + r.table, px + pw / 2, y - 3, { font: "500 30px " + OS, color: GOLD_HI, align: "center", spacing: 2, upper: true });
        y += 92 * k;
      });
      y += 26 * k;
    });
    if (fin) {
      diamond(c, 130, y - 10, 8, GOLD);
      txt(c, fin, 160, y, { font: "500 36px " + OS, color: "rgba(255,255,255,.75)", spacing: 3, upper: true, maxW: W - 300 });
      y += 70;
    }

    // match-night panel, anchored near the bottom
    var py2 = bottom - footH, px2 = 110, pw2 = W - 220;
    c.fillStyle = "rgba(0,0,0,.34)"; rrect(c, px2, py2, pw2, footH, 36); c.fill();
    c.lineWidth = 2.5; c.strokeStyle = "rgba(201,162,74,.65)"; rrect(c, px2, py2, pw2, footH, 36); c.stroke();
    txt(c, "Match Night", W / 2, py2 + 70, { font: "600 38px " + OS, color: GOLD, align: "center", spacing: 8, upper: true });
    var iy = py2 + 70 + 56;
    infos.forEach(function (l) {
      txt(c, l[0], px2 + 50, iy, { font: "500 32px " + OS, color: GOLD_HI, spacing: 3, upper: true });
      txt(c, l[1], px2 + pw2 - 50, iy, { font: "500 34px " + BA, color: "#fff", align: "right", maxW: pw2 - 420 });
      iy += 52;
    });
    return cv;
  }

  function ready() {
    var fonts = ['600 40px "Oswald"', '500 40px "Oswald"', '500 40px "Barlow"'];
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(fonts.map(function (f) { return document.fonts.load(f); })).catch(function () {});
  }
  function fileName() {
    return "billiards-" + nm(current).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-schedule.png";
  }
  function makeBlob(cb) {
    ready().then(function () { draw(current).toBlob(cb, "image/png"); });
  }
  function download(blob) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = fileName();
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  $("my-save-photo").addEventListener("click", function () {
    if (!current) return;
    makeBlob(function (blob) {
      if (!blob) return;
      var f;
      try { f = new File([blob], fileName(), { type: "image/png" }); } catch (e) { f = null; }
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f] }).catch(function () {});   // iPhone: choose "Save Image"
      } else {
        download(blob);
      }
    });
  });
  $("my-save-file").addEventListener("click", function () {
    if (!current) return;
    makeBlob(function (blob) { if (blob) download(blob); });
  });
})();
