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
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function parts(iso) { var p = iso.split("-"); return { y: +p[0], m: +p[1] - 1, d: +p[2] }; }
  function dayNum(iso) { var p = parts(iso); return new Date(p.y, p.m, p.d).getTime(); }
  function startMin(slot) {                       // "6:25 PM" -> minutes after midnight
    var m = /(\d+):(\d+)\s*(AM|PM)/i.exec(slot || ""); if (!m) return 0;
    return ((+m[1] % 12) + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + +m[2];
  }
  function dayStart(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }

  var current = 0;
  function render(no) {
    current = no;
    if (!no) { $("my-out").hidden = true; return; }
    var weeks = mine(no), now = new Date(), today = dayStart(now), nowMin = now.getHours() * 60 + now.getMinutes();
    var nextIdx = -1, total = 0;
    weeks.forEach(function (w, i) {
      var t = dayNum(D.weeks[i].date); w.t = t; total += w.rows.length;
      w.state = t < today ? "past" : t === today ? "tonight" : "";
      // tonight counts as finished once its last game's 25 minutes are over
      if (w.state === "tonight" && w.rows.length && nowMin > startMin(w.rows[w.rows.length - 1].slot) + 25) w.state = "past";
      if (nextIdx < 0 && w.state !== "past" && w.rows.length) nextIdx = i;
    });
    if (nextIdx >= 0 && !weeks[nextIdx].state) weeks[nextIdx].state = "next";

    var hero = "", nw = nextIdx >= 0 ? weeks[nextIdx] : null;
    if (nw) {
      var nr = nw.rows[0];
      if (nw.state === "tonight") nw.rows.some(function (r) { if (nowMin <= startMin(r.slot) + 25) { nr = r; return true; } });
      hero = '<div class="my-next"><small>' + (nw.state === "tonight" ? "Tonight" : "Next game") + "</small><span>" +
        (nw.state === "tonight" ? "" : nw.dow + ", " + esc(nw.label) + " \u00b7 ") + "<b>" + esc(nr.slot) + "</b> vs. " + esc(nm(nr.opp)) +
        " \u00b7 Table " + nr.table + "</span></div>";
    } else {
      var c = D.championship, qf = window.LEAGUE_QF, g = qf && qf[no];
      if (!c || today > dayNum(c.date) || (D.playoffs.final && D.playoffs.final.win)) {
        hero = '<div class="my-next"><small>' + (window.LEAGUE_PLACE ? "Final finish" : "Series") + '</small><span>' + (window.LEAGUE_PLACE ? esc(window.LEAGUE_PLACE[no]) : "Complete") + '</span></div>';
      } else if (g) {
        hero = '<div class="my-next"><small>Week 5 \u00b7 Playoffs</small><span>' + weekday(c.date) + ", " + esc(c.label) + " \u00b7 <b>" + g.slot +
          "</b> vs. " + esc(nm(g.opp)) + " \u00b7 Table " + g.table + "</span></div>";
      } else if (qf) {
        hero = '<div class="my-next"><small>Week 5 \u00b7 ' + esc(c.label) + "</small><span>You\u2019re not scheduled to play, but we\u2019d love to see you there!</span></div>";
      } else {
        hero = '<div class="my-next"><small>Week 5</small><span>' + esc(finalsLine()) + "</span></div>";
      }
    }
    var banner = '<div class="my-hero"><span class="my-ball" aria-hidden="true"></span><div class="my-hero-t"><small>Your team</small><strong>' +
      esc(nm(no)) + "</strong></div></div>" + hero;

    $("my-list").innerHTML = banner + weeks.map(function (w, i) {
      var p = parts(D.weeks[i].date);
      var tag = w.state === "tonight" ? "Tonight" : w.state === "next" ? "Next up" : w.state === "past" ? "Done" : "";
      return '<div class="my-wk' + (w.state ? " is-" + w.state : "") + '">' +
        '<div class="my-date" aria-hidden="true"><small>' + w.dow + "</small><strong>" + p.d + "</strong><small>" + MONTHS[p.m] + "</small></div>" +
        '<div class="my-games"><h3>Week ' + w.n + (tag ? '<span class="my-tag">' + tag + "</span>" : "") + "</h3>" +
        (w.rows.length ? w.rows.map(function (r) {
          return '<div class="my-row t' + r.table + '"><b>' + esc(r.slot) + '</b><span class="my-opp"><small>vs.</small> ' + esc(nm(r.opp)) +
            '</span><em>Table ' + r.table + "</em></div>";
        }).join("") : '<p class="my-bye">No games this week</p>') + "</div></div>";
    }).join("") + (finalsLine() && nw ? '<p class="my-fin">' + esc(finalsLine()) + "</p>" : "");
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
    render(+sel.value || 0);
  });
  // always start on "Choose your team…": nothing is pre-selected, and any team remembered by older versions is forgotten
  try { localStorage.removeItem("myTeam"); } catch (e) {}

  /* ---------- wallpaper (iPhone lock-screen size) ---------- */
  var W = 1170, H = 2532, SCALE = 2;          // SCALE = output pixels per design pixel

  function txt(c, s, x, y, o) {
    o = o || {};
    c.font = o.font; c.fillStyle = o.color || "#fff"; c.textBaseline = "alphabetic";
    c.shadowColor = o.shadow || "rgba(0,0,0,.45)"; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 2;
    var sp = o.spacing || 0, str = o.upper ? s.toUpperCase() : s;
    var fitScale = 1;
    function width(sz) {
      return sp ? str.split("").reduce(function (a, ch) { return a + c.measureText(ch).width + sp; }, -sp) : c.measureText(str).width;
    }
    var w = width();
    if (o.maxW && w > o.maxW) { fitScale = o.maxW / w; var m = o.font.match(/(\d+)px/); c.font = o.font.replace(m[1] + "px", Math.floor(m[1] * fitScale) + "px"); w = width(); }
    var sx = o.align === "center" ? x - w / 2 : o.align === "right" ? x - w : x;
    c.textAlign = "left";
    y = Math.round(y * SCALE) / SCALE;
    if (!sp) c.fillText(str, Math.round(sx * SCALE) / SCALE, y);
    else str.split("").forEach(function (ch) { c.fillText(ch, Math.round(sx * SCALE) / SCALE, y); sx += c.measureText(ch).width + sp; });
    c.shadowColor = "transparent"; c.shadowOffsetY = 0;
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
    y = Math.round(y * SCALE) / SCALE;
    var g = c.createLinearGradient(x1, 0, x2, 0);
    g.addColorStop(0, "rgba(201,162,74,0)"); g.addColorStop(.5, "rgba(201,162,74,.85)"); g.addColorStop(1, "rgba(201,162,74,0)");
    c.fillStyle = g; c.fillRect(x1, y, x2 - x1, 3);
  }

  function draw(no) {
    var cv = document.createElement("canvas");
    var S = SCALE;                                    // extra pixels so iPhone zooming stays sharp
    cv.width = Math.round(W * S); cv.height = Math.round(H * S);
    var c = cv.getContext("2d");
    c.scale(S, S);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
    var SLAB = '"Alfa Slab One","Rockwell",Georgia,serif', OS = '"Oswald","Arial Narrow",Arial,sans-serif', BA = '"Barlow","Helvetica Neue",Arial,sans-serif';

    // felt background
    var bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#14684a"); bg.addColorStop(.38, "#0b3d2c"); bg.addColorStop(1, "#072a1e");   // site felt-hi / felt / felt-deep
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    var gl = c.createRadialGradient(W / 2, 1450, 40, W / 2, 1450, 1250);
    gl.addColorStop(0, "rgba(20,104,74,.5)"); gl.addColorStop(1, "rgba(20,104,74,0)");
    c.fillStyle = gl; c.fillRect(0, 0, W, H);
    var vg = c.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1700);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.4)");
    c.fillStyle = vg; c.fillRect(0, 0, W, H);

    // fine felt grain
    var nz = document.createElement("canvas"); nz.width = nz.height = 256;
    var nc = nz.getContext("2d"), id = nc.createImageData(256, 256), q;
    for (q = 0; q < id.data.length; q += 4) {
      var v = Math.random() < .5 ? 255 : 0;
      id.data[q] = id.data[q + 1] = id.data[q + 2] = v; id.data[q + 3] = Math.random() * 6;
    }
    nc.putImageData(id, 0, 0);
    c.fillStyle = c.createPattern(nz, "repeat"); c.fillRect(0, 0, W, H);

    // top-down pool table frame: dark rail out to the screen edge, thin rim, white sights,
    // lighter cushion band and chrome pocket jaws (modelled on the reference photo)
    var RAIL = 74;                                    // rail thickness
    var CUSH = 46;                                    // cushion band thickness
    function frame(inset, lw, rad, style) {           // stroke a rounded rect so its INNER edge sits at `inset`
      var h = lw / 2;
      c.lineWidth = lw; c.strokeStyle = style;
      rrect(c, inset - h, inset - h, W - 2 * (inset - h), H - 2 * (inset - h), rad + h); c.stroke();
    }
    var wg = c.createLinearGradient(0, 0, W, 0);
    wg.addColorStop(0, "#1f1209"); wg.addColorStop(.12, "#3a2415"); wg.addColorStop(.5, "#2b1a0f"); wg.addColorStop(.88, "#3a2415"); wg.addColorStop(1, "#1f1209");   // site walnut
    frame(RAIL, 220, 44, wg);                                              // rail
    frame(RAIL + 14, 4, 30, "rgba(201,162,74,.28)");                      // rail inner bevel
    frame(RAIL + 6, 12, 40, "rgba(0,0,0,.55)");                            // shadow where rail meets cushion
    frame(RAIL + CUSH, CUSH - 6, 40, "rgba(20,104,74,.55)");              // lighter cushion band
    frame(RAIL + CUSH, 4, 40, "rgba(0,0,0,.45)");                          // cushion / cloth edge
    frame(RAIL + CUSH + 4, 2, 40, "rgba(201,162,74,.35)");   // brass hairline, like the site cards

    // white sight dots on the rail
    function sight(x, y) { c.fillStyle = "rgba(0,0,0,.45)"; c.beginPath(); c.arc(x + 1, y + 2, 6, 0, 7); c.fill();
      c.fillStyle = "rgba(240,210,122,.75)"; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
    [.25, .75].forEach(function (f) { sight(RAIL / 2 + 2, H * f); sight(W - RAIL / 2 - 2, H * f); });
    sight(W / 2, RAIL / 2 + 2); sight(W / 2, H - RAIL / 2 - 2);

    // six pockets, each with a chrome jaw on the table side
    function pocket(x, y, r, a0, a1) {
      var pg = c.createRadialGradient(x, y, 4, x, y, r);
      pg.addColorStop(0, "#000"); pg.addColorStop(.85, "#030201"); pg.addColorStop(1, "#1f1209");
      c.fillStyle = pg; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      var jg = c.createLinearGradient(x - r, y - r, x + r, y + r);
      jg.addColorStop(0, "#f0d27a"); jg.addColorStop(.5, "#a07d2a"); jg.addColorStop(1, "#c9a24a");
      c.lineCap = "round"; c.lineWidth = 11; c.strokeStyle = jg;
      c.beginPath(); c.arc(x, y, r + 10, a0, a1); c.stroke();
      c.lineWidth = 2; c.strokeStyle = "rgba(0,0,0,.4)";
      c.beginPath(); c.arc(x, y, r + 16, a0, a1); c.stroke();
      c.lineCap = "butt";
    }
    var PI = Math.PI, pr = 48, pc = RAIL + 6;
    pocket(pc, pc, pr, .05, PI / 2 - .05);
    pocket(W - pc, pc, pr, PI / 2 + .05, PI - .05);
    pocket(W - pc, H - pc, pr, PI + .05, 1.5 * PI - .05);
    pocket(pc, H - pc, pr, 1.5 * PI + .05, 2 * PI - .05);
    pocket(RAIL - 6, H / 2, 44, -1.0, 1.0);
    pocket(W - RAIL + 6, H / 2, 44, PI - 1.0, PI + 1.0);

    // dark fade across the very top so the iPhone status bar (carrier, Wi-Fi, battery) stays readable
    var sc = c.createLinearGradient(0, 0, 0, 240);
    sc.addColorStop(0, "rgba(4,22,15,.94)"); sc.addColorStop(.55, "rgba(4,22,15,.82)"); sc.addColorStop(1, "rgba(4,22,15,0)");
    c.fillStyle = sc; c.fillRect(0, 0, W, 240);

    // billiard ball helper
    function ball(x, y, r, col, num) {
      c.save(); c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 16; c.shadowOffsetY = 7; c.fillStyle = "#000"; c.beginPath(); c.arc(x, y, r * .96, 0, 7); c.fill(); c.restore();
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
    var top = 985, bottom = 2005;
    var lines = [];
    if (I.venue) lines.push({ t: I.venue + (I.matchMinutes ? "  \u00b7  " + I.matchMinutes + " min matches" : ""), c: GOLD_HI });
    (I.late || []).forEach(function (l) { lines.push({ t: l.min + " min late = " + l.text, c: "#fff" }); });
    var over = D.playoffs.final && D.playoffs.final.win;
    if (D.championship && !over) {
      var qf = window.LEAGUE_QF, g = qf && qf[no], when = D.championship.label;
      lines.push({ t: g ? "Playoffs  \u00b7  " + when + "  \u00b7  " + g.slot + "  \u00b7  Table " + g.table : qf ? "Week 5  \u00b7  " + when + "  \u00b7  Come hang out!" : "Playoffs  \u00b7  " + when, c: "rgba(255,255,255,.8)" });
      if (g) lines.push({ t: "vs. " + nm(g.opp), c: "rgba(255,255,255,.8)" });
    }
    var lineH = 38, footH = 20 + lines.length * lineH;
    var head = 100, hdrH = 48, rowH = 52, gap = 22;
    var avail = bottom - top - head - footH - 10;
    var fixed = weeks.length * hdrH, flex = 0;
    weeks.forEach(function (w) { flex += w.rows.length * rowH + gap; });
    var k = Math.min(1, (avail - fixed) / flex);

    var y = top + 44;
    txt(c, nm(no), W / 2, y, { font: "400 56px " + SLAB, color: "#fff", align: "center", spacing: 1.2, upper: true, maxW: 860, shadow: "#000" });   // same Alfa Slab One as the site title
    y += 24;
    rule(c, y, 220, W - 220);
    y += 22;

    var ix = 150, ex = W - 150;
    weeks.forEach(function (w) {
      var rh = rowH * k;
      txt(c, "Week " + w.n, ix, y + 28, { font: "400 28px " + SLAB, color: GOLD_HI, spacing: 3, upper: true });
      txt(c, w.dow + ", " + w.label, ex, y + 28, { font: "600 27px " + BA, color: "rgba(255,255,255,.88)", align: "right", spacing: 2.5, upper: true });
      c.fillStyle = "rgba(201,162,74,.5)"; c.fillRect(ix, Math.round((y + hdrH - 8) * SCALE) / SCALE, ex - ix, 2);
      w.rows.forEach(function (r, i) {
        var base = y + hdrH + i * rh + rh / 2 + 11;
        txt(c, r.slot, ix, base, { font: "600 38px " + BA, color: "#fff", spacing: .5 });
        txt(c, "vs. " + nm(r.opp), 345, base - 1, { font: "500 34px " + BA, color: "rgba(255,255,255,.94)", maxW: 480 });
        txt(c, "Table " + r.table, ex, base - 2, { font: "600 24px " + BA, color: GOLD_HI, align: "right", spacing: 2.5, upper: true });
      });
      y += hdrH + w.rows.length * rh + gap * k;
    });

    // A cue laid on the table. Balls are ~7% of the table width (like the reference photo); a real cue is ~26 ball
    // diameters, far longer than the table is wide, so it rests on the right rail and runs off the screen edge.
    // Thickness follows real proportions: tip ~1/4 of a ball, tapering to ~1/2 of a ball further along.
    function longCue(L) {
      var t0 = 14, t1 = 27;
      function th(x) { return t0 + (t1 - t0) * x / L; }
      c.save(); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 14; c.shadowOffsetY = 8; c.fillStyle = "#000";
      c.beginPath(); c.moveTo(0, -t0 / 2); c.lineTo(L, -th(L) / 2); c.lineTo(L, th(L) / 2); c.lineTo(0, t0 / 2); c.closePath(); c.fill(); c.restore();
      var g = c.createLinearGradient(0, 0, L, 0), j = 825 / L;                 // 825px = the joint, about mid-cue
      g.addColorStop(0, "#f4eedc"); g.addColorStop(28 / L, "#f4eedc"); g.addColorStop(30 / L, "#e8cd96");
      g.addColorStop(j - .004, "#d9b57a"); g.addColorStop(j, "#c9a24a"); g.addColorStop(j + 14 / L, "#c9a24a");
      g.addColorStop(j + 16 / L, "#4a2c19"); g.addColorStop(1, "#2a170b");
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -t0 / 2); c.lineTo(L, -th(L) / 2); c.lineTo(L, th(L) / 2); c.lineTo(0, t0 / 2); c.closePath(); c.fill();
      c.fillStyle = "rgba(255,255,255,.28)"; c.beginPath(); c.moveTo(0, -t0 / 2 + 2); c.lineTo(L, -th(L) / 2 + 3); c.lineTo(L, -th(L) / 2 + 5); c.lineTo(0, -t0 / 2 + 4); c.fill();
      c.fillStyle = "#2f74c0"; rrect(c, -9, -t0 / 2, 9, t0, 3); c.fill();      // chalked tip
    }
    var BR = 30;
    c.save(); c.translate(290, 2178); c.rotate(Math.atan2(-75, 880)); longCue(1000); c.restore();
    ball(380, 2096, BR, "#f4f1e6", 0);                       // cue ball, off to the left

    // three balls up top, on the date row where the sides of the lock screen are empty
    ball(212, 232, BR, "#141414", 8); ball(296, 262, BR, "#f0b800", 1); ball(958, 240, BR, "#c9302c", 3);

    // info lines, anchored at the bottom of the safe zone
    var py2 = bottom - footH;
    rule(c, py2, 220, W - 220);
    var iy = py2 + 20 + 28;
    lines.forEach(function (l) {
      txt(c, l.t, W / 2, iy, { font: "600 28px " + BA, color: l.c, align: "center", spacing: 2.2, upper: true, maxW: 860 });
      iy += lineH;
    });
    return cv;
  }

  function ready() {
    var fonts = ['400 40px "Alfa Slab One"', '600 40px "Oswald"', '500 40px "Oswald"', '500 40px "Barlow"', '600 40px "Barlow"'];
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

  /* ---------- quick access: floating "My Team" button on every tab + #myteam link ---------- */
  var card = $("my-sched"), fab = document.createElement("button");
  fab.type = "button"; fab.id = "my-fab"; fab.className = "my-fab";
  fab.setAttribute("aria-label", "Go to My Team Schedule");
  fab.innerHTML = 'My Team';
  // the floating button is not added to the page

  function goMine() {
    var onSched = !$("tab-schedule").hidden;
    function jump() {
      card.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      card.classList.remove("ping"); void card.offsetWidth; card.classList.add("ping");
      if (!sel.value) { try { sel.focus({ preventScroll: true }); } catch (e) {} }
      setTimeout(fabCheck, 400);
    }
    if (onSched) { jump(); return; }
    if (location.hash !== "#schedule") location.hash = "#schedule";          // script.js shows the tab on hashchange
    setTimeout(jump, 60);
  }
  fab.addEventListener("click", goMine);

  var busy = false, typing = false;
  function fabCheck() {
    busy = false;
    var onSched = !$("tab-schedule").hidden, r = card.getBoundingClientRect();
    var seen = onSched && r.top < window.innerHeight * 0.7 && r.bottom > 80;   // the picker is already on screen
    fab.classList.toggle("off", seen || typing);
  }
  function queue() { if (!busy) { busy = true; requestAnimationFrame(fabCheck); } }
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  window.addEventListener("hashchange", function () { setTimeout(queue, 30); });
  document.addEventListener("click", function () { setTimeout(queue, 30); });
  // hide while typing so it never covers a field or the keyboard
  document.addEventListener("focusin", function (e) { typing = /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== "checkbox"; queue(); });
  document.addEventListener("focusout", function () { typing = false; setTimeout(queue, 50); });
  fabCheck();

  // private shortcut: your site link + #myteam opens straight onto the picker
  function deepLink() { if (location.hash === "#myteam") { history.replaceState(null, "", "#schedule"); window.dispatchEvent(new HashChangeEvent("hashchange")); setTimeout(goMine, 80); } }
  deepLink();
  window.addEventListener("hashchange", deepLink);
})();
