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
    return c ? c.label + " \u00b7 Playoffs" : "";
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
    var gl = c.createRadialGradient(W / 2, 1450, 40, W / 2, 1450, 1250);
    gl.addColorStop(0, "rgba(50,170,115,.34)"); gl.addColorStop(1, "rgba(40,150,105,0)");
    c.fillStyle = gl; c.fillRect(0, 0, W, H);
    var vg = c.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1700);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)");
    c.fillStyle = vg; c.fillRect(0, 0, W, H);

    // cloth texture
    var nz = document.createElement("canvas"); nz.width = nz.height = 200;
    var nc = nz.getContext("2d"), id = nc.createImageData(200, 200), q;
    for (q = 0; q < id.data.length; q += 4) {
      var v = Math.random() < .5 ? 255 : 0;
      id.data[q] = id.data[q + 1] = id.data[q + 2] = v; id.data[q + 3] = Math.random() * 15;
    }
    nc.putImageData(id, 0, 0);
    c.fillStyle = c.createPattern(nz, "repeat"); c.fillRect(0, 0, W, H);

    // wooden rails, cushion, pockets and rail diamonds
    var inset = 44;
    var wg = c.createLinearGradient(0, 0, W, 0);
    wg.addColorStop(0, "#2a190d"); wg.addColorStop(.15, "#6e4729"); wg.addColorStop(.5, "#4b2e19"); wg.addColorStop(.85, "#6e4729"); wg.addColorStop(1, "#2a190d");
    c.lineWidth = 44; c.strokeStyle = wg; rrect(c, inset, inset, W - 2 * inset, H - 2 * inset, 54); c.stroke();
    c.lineWidth = 2; c.strokeStyle = "rgba(255,220,170,.30)"; rrect(c, inset - 21, inset - 21, W - 2 * inset + 42, H - 2 * inset + 42, 75); c.stroke();
    c.lineWidth = 12; c.strokeStyle = "#08281b"; rrect(c, inset + 28, inset + 28, W - 2 * inset - 56, H - 2 * inset - 56, 26); c.stroke();
    c.lineWidth = 2; c.strokeStyle = "rgba(90,200,150,.28)"; rrect(c, inset + 34, inset + 34, W - 2 * inset - 68, H - 2 * inset - 68, 20); c.stroke();
    [H / 2].forEach(function (py) {
      [58, W - 58].forEach(function (px) {
        var pg = c.createRadialGradient(px, py, 4, px, py, 38);
        pg.addColorStop(0, "#000"); pg.addColorStop(.8, "#050505"); pg.addColorStop(1, "#1a1008");
        c.fillStyle = pg; c.beginPath(); c.arc(px, py, 38, 0, 7); c.fill();
        c.lineWidth = 3; c.strokeStyle = "rgba(201,162,74,.6)"; c.beginPath(); c.arc(px, py, 38, 0, 7); c.stroke();
      });
    });
    function pearl(x, y) { diamond(c, x + 1.5, y + 2, 10, "rgba(0,0,0,.45)"); diamond(c, x, y, 10, "#f1e8d0"); }
    [.12, .22, .32, .68, .78, .88].forEach(function (f) { pearl(inset, H * f); pearl(W - inset, H * f); });
    [.25, .5, .75].forEach(function (f) { pearl(W * f, inset); pearl(W * f, H - inset); });

    // billiard ball helper
    function ball(x, y, r, col, num) {
      c.fillStyle = "rgba(0,0,0,.4)"; c.beginPath(); c.arc(x + 3, y + 5, r, 0, 7); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      var sh = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
      sh.addColorStop(0, "rgba(255,255,255,.55)"); sh.addColorStop(.45, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(0,0,0,.5)");
      c.fillStyle = sh; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      if (num) {
        c.fillStyle = "#f7f3e8"; c.beginPath(); c.arc(x, y, r * .5, 0, 7); c.fill();
        txt(c, String(num), x, y + r * .26, { font: "700 " + Math.round(r * .72) + "px " + OS, color: "#111", align: "center" });
      }
      c.fillStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.ellipse(x - r * .38, y - r * .45, r * .2, r * .12, -.6, 0, 7); c.fill();
    }
    // pool cue used as the divider under the team name
    function cue(y, x1, x2) {
      var cg = c.createLinearGradient(x1, 0, x2, 0);
      cg.addColorStop(0, "#f1ead6"); cg.addColorStop(.035, "#f1ead6"); cg.addColorStop(.04, "#d9b57a"); cg.addColorStop(.55, "#e6c48a");
      cg.addColorStop(.6, "#c9a24a"); cg.addColorStop(.62, "#3a2315"); cg.addColorStop(1, "#24140a");
      c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.moveTo(x1, y - 1); c.lineTo(x2, y - 5); c.lineTo(x2, y + 11); c.lineTo(x1, y + 7); c.fill();
      c.fillStyle = cg; c.beginPath(); c.moveTo(x1, y - 4); c.lineTo(x2, y - 8); c.lineTo(x2, y + 8); c.lineTo(x1, y + 4); c.closePath(); c.fill();
      c.fillStyle = "#2f74c0"; c.fillRect(x1 - 8, y - 4, 8, 8);
      c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(x1, y - 3, x2 - x1, 1.5);
    }
    var BALLS = ["#f0b800", "#1f58b5", "#c9302c", "#5a2d86", "#e8731a", "#1c7a45", "#7a1f1f"];

    var weeks = mine(no);

    // safe zone: clock + widgets cover the top ~1000px, flashlight/camera the bottom ~450px.
    // iPhone also zooms wallpapers ~13% around the middle, so everything stays in the middle 870px.
    var top = 1010, bottom = 2060;
    var lines = [];
    if (I.venue) lines.push({ t: I.venue + (I.matchMinutes ? "  \u00b7  " + I.matchMinutes + " min matches" : ""), c: GOLD_HI });
    (I.late || []).forEach(function (l) { lines.push({ t: l.min + " min late = " + l.text, c: "#fff" }); });
    if (D.championship) lines.push({ t: "Playoffs  \u00b7  " + D.championship.label, c: "rgba(255,255,255,.8)" });
    var lineH = 38, footH = 20 + lines.length * lineH;
    var head = 100, hdrH = 48, rowH = 52, gap = 22;
    var avail = bottom - top - head - footH - 10;
    var fixed = weeks.length * hdrH, flex = 0;
    weeks.forEach(function (w) { flex += w.rows.length * rowH + gap; });
    var k = Math.min(1, (avail - fixed) / flex);

    var y = top + 44;
    var nw = txt(c, nm(no), W / 2, y, { font: "600 60px " + OS, color: "#fff", align: "center", spacing: 3, upper: true, maxW: 860 });
    if (nw < 720) { ball(W / 2 - nw / 2 - 50, y - 20, 24, "#141414", 8); ball(W / 2 + nw / 2 + 50, y - 20, 24, "#f4f1e6", 0); }
    y += 26;
    cue(y, 170, W - 170);
    y += 26;

    var ix = 150, ex = W - 150;
    weeks.forEach(function (w) {
      var rh = rowH * k;
      ball(ix + 17, y + 20, 17, BALLS[(w.n - 1) % BALLS.length], w.n);
      txt(c, "Week " + w.n, ix + 48, y + 28, { font: "600 30px " + OS, color: GOLD_HI, spacing: 5, upper: true });
      txt(c, w.dow + ", " + w.label, ex, y + 28, { font: "500 27px " + OS, color: "rgba(255,255,255,.82)", align: "right", spacing: 3, upper: true });
      c.fillStyle = "rgba(201,162,74,.5)"; c.fillRect(ix, y + hdrH - 8, ex - ix, 2);
      w.rows.forEach(function (r, i) {
        var base = y + hdrH + i * rh + rh / 2 + 11;
        txt(c, r.slot, ix, base, { font: "600 36px " + OS, color: "#fff", spacing: 1 });
        txt(c, "vs. " + nm(r.opp), 345, base - 1, { font: "500 31px " + BA, color: "rgba(255,255,255,.92)", maxW: 470 });
        txt(c, "Table " + r.table, ex, base - 2, { font: "500 22px " + OS, color: GOLD_HI, align: "right", spacing: 3, upper: true });
      });
      y += hdrH + w.rows.length * rh + gap * k;
    });

    // info lines, anchored at the bottom of the safe zone
    var py2 = bottom - footH;
    rule(c, py2, 220, W - 220);
    var iy = py2 + 20 + 28;
    lines.forEach(function (l) {
      txt(c, l.t, W / 2, iy, { font: "500 27px " + OS, color: l.c, align: "center", spacing: 3, upper: true, maxW: 860 });
      iy += lineH;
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

  var savedTimer;
  function savedMsg() {
    var m = $("my-saved"), ask = $("my-save-ask"); if (!m || !ask) return;
    ask.hidden = true; m.hidden = false; clearTimeout(savedTimer);
    savedTimer = setTimeout(function () { m.hidden = true; ask.hidden = false; }, 3000);
  }

  $("my-save-photo").addEventListener("click", function () {
    if (!current) return;
    makeBlob(function (blob) {
      if (!blob) return;
      var f;
      try { f = new File([blob], fileName(), { type: "image/png" }); } catch (e) { f = null; }
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f] }).then(savedMsg).catch(function () {});   // iPhone: choose "Save Image"
      } else {
        download(blob); savedMsg();
      }
    });
  });
})();
