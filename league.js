// Renders Standings, Schedule and Bracket from league-data.js
(function () {
  var D = window.LEAGUE_DATA;
  if (!D) return;
  var $ = function (id) { return document.getElementById(id); };
  var teams = D.teams;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function nm(n) {
    var t = teams[n - 1];
    return t && t.name ? t.name : "Team " + n;
  }

  /* ---------- standings ---------- */
  function standings() {
    var rows = teams.map(function (t, i) {
      return { no: i + 1, name: nm(i + 1), w: 0, l: 0, diff: 0, beat: {} };
    });
    var played = 0, total = 0;
    D.weeks.forEach(function (wk) {
      wk.matches.forEach(function (m) {
        total++;
        if (m.win === "both") {            // double forfeit: an L for both teams, no Diff change
          played++;
          rows[m.a - 1].l++; rows[m.b - 1].l++;
        } else if (m.win) {
          played++;
          var loser = m.win === m.a ? m.b : m.a;
          rows[m.win - 1].w++;
          rows[loser - 1].l++;
          rows[m.win - 1].beat[loser] = (rows[m.win - 1].beat[loser] || 0) + 1;
          var left = Number(m.left);
          if (m.left !== null && m.left !== undefined && m.left !== "" && !isNaN(left)) {
            rows[m.win - 1].diff += left;
            rows[loser - 1].diff -= left;
          }
        }
      });
    });
    // Tie-breakers: 1) game wins, then fewer losses (only matters mid-season, before every team has played the same number of games), 2) balls-left differential (balls the other team left on the table in your wins, minus balls you left in your losses), 3) head-to-head, then team number.
    var out = rows.slice().sort(function (x, y) {
      return (y.w - x.w) || (x.l - y.l) || (y.diff - x.diff) ||
        ((y.beat[x.no] || 0) - (x.beat[y.no] || 0)) || (x.no - y.no);
    });
    return { rows: out, played: played, total: total };
  }

  var S = standings();
  var ready = S.played > 0;
  var seeds = S.rows.slice(0, 8).map(function (r) { return r.no; });
  // The bracket (Bracket tab + Finals on the Schedule tab) stays "#1 Seed", "#2 Seed"... until EVERY regular-season game has a result.
  var seeded = S.total > 0 && S.played === S.total;

  function renderStandings() {
    // Before any games are played, ranks are meaningless: hide them, the cutoff and the top-8 shading.
    var cols = ready ? 5 : 4;
    var h = '<table class="stand"><thead><tr>' + (ready ? "<th>Rank</th>" : "") + '<th class="l">Team</th><th>W</th><th>L</th><th>Diff</th></tr></thead><tbody>';
    // Teams with the exact same W, L and Diff share one rank, shown as "T 7" (list order is unchanged: head-to-head, then team number, still decide seeding).
    var same = function (x, y) { return x && y && x.w === y.w && x.l === y.l && x.diff === y.diff; };
    var rankNo = [];
    S.rows.forEach(function (r, i) { rankNo[i] = same(r, S.rows[i - 1]) ? rankNo[i - 1] : i + 1; });
    S.rows.forEach(function (r, i) {
      var tied = same(r, S.rows[i - 1]) || same(r, S.rows[i + 1]);
      // Once every game is in, teams below the top 8 are greyed out.
      var out = seeded && i >= 8;
      h += (out ? '<tr class="out">' : '<tr>') + (ready ? '<td class="rk">' + (tied ? "T&nbsp;" : "") + rankNo[i] + "</td>" : "") + '<td class="l tn">' + esc(r.name) +
        '</td><td class="sw">' + r.w + '</td><td class="sl">' + r.l + '</td><td class="sd">' + (r.diff > 0 ? "+" + r.diff : r.diff < 0 ? "\u2212" + Math.abs(r.diff) : "0") + '</td></tr>';
    });
    h += "</tbody></table>";
    $("standings").innerHTML = h;
  }

  /* ---------- bracket model ---------- */
  function seedTeam(s) {
    return { no: seeded ? seeds[s - 1] : null, seed: s, name: seeded ? nm(seeds[s - 1]) : null };
  }
  function pick(res, a, b) {
    if (!res || !res.win || !a || !b) return { w: null, l: null };
    if (a.no === res.win) return { w: a, l: b };
    if (b.no === res.win) return { w: b, l: a };
    return { w: null, l: null };
  }
  function bracket() {
    var P = D.playoffs;
    var pairs = [[1, 8], [4, 5], [2, 7], [3, 6]];
    var m = [];
    pairs.forEach(function (p, i) {
      var a = seedTeam(p[0]), b = seedTeam(p[1]);
      m.push({ n: i + 1, round: "Quarterfinal", a: a, b: b, res: P.qf[i], out: pick(P.qf[i], a, b) });
    });
    [[0, 1], [2, 3]].forEach(function (p, i) {
      var a = m[p[0]].out.w, b = m[p[1]].out.w;
      m.push({
        n: 5 + i, round: "Semifinal", a: a, b: b, res: P.sf[i], out: pick(P.sf[i], a, b),
        aPh: "Winner M" + (p[0] + 1), bPh: "Winner M" + (p[1] + 1)
      });
    });
    var ta = m[4].out.l, tb = m[5].out.l;
    var third = { n: 7, round: "3rd-Place Match", a: ta, b: tb, res: P.third, out: pick(P.third, ta, tb), aPh: "Loser M5", bPh: "Loser M6" };
    var fa = m[4].out.w, fb = m[5].out.w;
    var fin = { n: 8, round: "Championship", a: fa, b: fb, res: P.final, out: pick(P.final, fa, fb), aPh: "Winner M5", bPh: "Winner M6" };
    return { m: m, third: third, fin: fin };
  }
  var B = bracket();
  // Each playoff team's first Week 5 game, for "My Team Schedule" (null until the bracket is set).
  window.LEAGUE_QF = null;
  if (seeded) {
    window.LEAGUE_QF = {};
    B.m.slice(0, 4).forEach(function (x, i) {
      var slot = i < 2 ? "6:00 PM" : "6:30 PM", table = (i % 2) + 1;
      window.LEAGUE_QF[x.a.no] = { opp: x.b.no, slot: slot, table: table };
      window.LEAGUE_QF[x.b.no] = { opp: x.a.no, slot: slot, table: table };
    });
  }

  function side(t, ph, win) {
    if (!t) return '<div class="side ph"><span class="seed">?</span><span class="tn">' + esc(ph || "TBD") + "</span></div>";
    var cls = win ? (win === t.no ? "win" : "lose") : "";
    var name = t.name === null ? "TBD" : esc(t.name);
    return '<div class="side ' + cls + (t.name === null ? " ph" : "") + '"><span class="seed">' + t.seed + '</span><span class="tn" title="' + name + '">' + name + "</span>" +
      (win && win === t.no ? '<span class="ck">&#10003;</span>' : "") + "</div>";
  }
  // Week 5 time and table for each match number.
  var WHEN = { 1: ["6:00", 1], 2: ["6:00", 2], 3: ["6:30", 1], 4: ["6:30", 2], 5: ["7:00", 1], 6: ["7:00", 2], 7: ["8:00", 2], 8: ["8:00", 1] };
  function card(x, label, cls) {
    var w = WHEN[x.n], when = w ? '<span class="when">' + w[0] + ' PM<i class="whentbl">Table ' + w[1] + "</i></span>" : "";
    var win = x.res && x.res.win;
    return '<div class="bm ' + (cls || "") + '"><div class="bh"><b>' + (label || "Match " + x.n) + "</b>" +
      (x.res && x.res.score ? "<span>" + esc(x.res.score) + "</span>" : when) + "</div>" +
      side(x.a, x.aPh, win) + side(x.b, x.bPh, win) + "</div>";
  }
  function slot(inner) { return '<div class="bslot">' + inner + "</div>"; }
  function col(title, cls, inner) {
    return '<div class="rcol ' + cls + '"><div class="rh">' + title + '</div><div class="rbody">' + inner + "</div></div>";
  }
  function renderBracket() {
    var m = B.m;
    var third = '<div class="third"><div class="rh">3rd Place<small>1 game</small></div>' + card(B.third) + "</div>";
    var h = '<div class="brk-frame"><div class="brk-wrap"><div class="brk">' +
      col("Quarterfinals<small>1 game</small>", "c1", slot(card(m[0])) + slot(card(m[1])) + slot(card(m[2])) + slot(card(m[3]))) +
      col("Semifinals<small>Best of 3</small>", "c2", slot(card(m[4])) + slot(card(m[5]))) +
      col("Championship<small>Best of 3</small>", "c3", slot(card(B.fin, "", "fin")) + third) +
      '</div></div></div><div class="brk-dots" role="tablist" aria-label="Rounds">' +
      '<button type="button" class="brk-dot" data-i="0" aria-label="Quarterfinals"></button>' +
      '<button type="button" class="brk-dot" data-i="1" aria-label="Semifinals"></button>' +
      '<button type="button" class="brk-dot" data-i="2" aria-label="Championship"></button></div>';
    $("bracket").innerHTML = h;
    bindBracket();
  }
  // Bracket swiping: edge fades show where there is more, dots show/jump to the round
  function bindBracket() {
    var frame = document.querySelector("#bracket .brk-frame");
    if (!frame) return;
    var wrap = frame.querySelector(".brk-wrap");
    var cols = wrap.querySelectorAll(".rcol");
    var dots = document.querySelectorAll("#bracket .brk-dot");
    var ticking = false;
    function update() {
      ticking = false;
      var max = wrap.scrollWidth - wrap.clientWidth, x = wrap.scrollLeft;
      frame.classList.toggle("can-l", x > 4);
      frame.classList.toggle("can-r", x < max - 4);
      var best = 0, bd = 1e9, i;
      for (i = 0; i < cols.length; i++) {
        var d = Math.abs(cols[i].offsetLeft - 14 - x);
        if (d < bd) { bd = d; best = i; }
      }
      if (max > 0 && x >= max - 4) best = cols.length - 1;
      for (i = 0; i < dots.length; i++) dots[i].classList.toggle("on", i === best);
    }
    wrap.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    Array.prototype.forEach.call(dots, function (d, i) {
      d.addEventListener("click", function () {
        wrap.scrollTo({ left: Math.max(0, cols[i].offsetLeft - 14), behavior: "smooth" });
      });
    });
    update();
  }

  /* ---------- final standings (after the championship) ---------- */
  // 1st-4th come from the finals, quarterfinal losers tie for 5th, teams that missed the playoffs keep their season order.
  function finalPlaces() {
    if (!B.fin.out.w || !B.third.out.w) return null;
    var list = [
      { no: B.fin.out.w.no, rank: 1 }, { no: B.fin.out.l.no, rank: 2 },
      { no: B.third.out.w.no, rank: 3 }, { no: B.third.out.l.no, rank: 4 }
    ];
    B.m.slice(0, 4).map(function (x) { return x.out.l; })
      .sort(function (a, b) { return a.seed - b.seed; })
      .forEach(function (t) { list.push({ no: t.no, rank: 5, tied: true }); });
    S.rows.slice(8).forEach(function (r, i) { list.push({ no: r.no, rank: 9 + i }); });
    return list;
  }
  function placeText(p) {
    var n = p.rank, end = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
    return (p.tied ? "T\u00a0" : "") + n + end;
  }
  var F = finalPlaces();
  window.LEAGUE_PLACE = null;
  if (F) {
    window.LEAGUE_PLACE = {};
    F.forEach(function (p) { window.LEAGUE_PLACE[p.no] = placeText(p) + " Place"; });
  }
  function renderFinal() {
    var box = $("final-standings");
    if (!F || !box) return;
    var h = '<table class="stand"><thead><tr><th>Place</th><th class="l">Team</th></tr></thead><tbody>';
    F.forEach(function (p) {
      h += '<tr><td class="rk">' + placeText(p) + '</td><td class="l tn">' + esc(nm(p.no)) + "</td></tr>";
    });
    box.innerHTML = h + "</tbody></table>";
    var sw = $("stand-switch"), btns = sw.querySelectorAll("button");
    function show(id) {
      Array.prototype.forEach.call(btns, function (b) {
        var view = b.getAttribute("data-view"), on = view === id;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        $(view).hidden = !on;
      });
    }
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener("click", function () { show(b.getAttribute("data-view")); });
    });
    sw.hidden = false;
    show("final-standings");
  }

  /* ---------- schedule ---------- */
  function resPanel(an, bn, aNo, bNo, win, score) {
    var body;
    if (win) {
      var wn = win === aNo ? an : bn, ln = win === aNo ? bn : an;
      body = '<div class="rline w"><b>Winner</b><span>' + wn + "</span>" +
        (score ? '<em class="sc">' + esc(score) + "</em>" : "") + "</div>";
    } else {
      body = '<div class="rline n">Not played</div>';
    }
    return '<div class="mres">' + body + "</div>";
  }
  function teamLine(no, win) {
    var cls = win ? (win === no ? "win" : "lose") : "";
    return '<div class="tl ' + cls + '"><span class="tn">' + esc(nm(no)) + (win && win === no ? '&nbsp;<span class="ck">&#10003;</span>' : "") + "</span></div>";
  }
  function regularWeek(wk) {
    var slots = [], map = {};
    wk.matches.forEach(function (m) {
      if (!map[m.slot]) { map[m.slot] = { t: m.slot, items: [] }; slots.push(map[m.slot]); }
      map[m.slot].items.push(m);
    });
    return slots.map(function (s) {
      return '<div class="slot"><h3 class="time">' + s.t + "</h3>" + s.items.map(function (m) {
        return '<div class="mrow t' + m.table + '"><span class="sr">Table ' + m.table + "</span><div class=\"vs\">" +
          teamLine(m.a, m.win) + '<div class="vsl">vs.</div>' + teamLine(m.b, m.win) + "</div></div>";
      }).join("") + "</div>";
    }).join("");
  }
  function champRow(x, table, label) {
    var win = x.res && x.res.win;
    function line(t, ph) {
      if (!t) return '<div class="tl ph"><span class="tn">' + esc(ph) + "</span></div>";
      var cls = win ? (win === t.no ? "win" : "lose") : "";
      var nameTxt = t.name === null ? "#" + t.seed + " Seed" : esc(t.name);
      return '<div class="tl ' + cls + '"><span class="tn">' + nameTxt + (win && win === t.no ? '&nbsp;<span class="ck">&#10003;</span>' : "") + "</span></div>";
    }
    function tname(t, ph) { return !t ? esc(ph) : (t.name === null ? "#" + t.seed + " Seed" : esc(t.name)); }
    return '<div class="mrow t' + table + '"><span class="sr">Table ' + table + '</span><div class="vs">' + (label ? '<div class="lbl">' + label + "</div>" : "") +
      line(x.a, x.aPh) + '<div class="vsl">vs.</div>' + line(x.b, x.bPh) + "</div></div>";
  }
  function withPh(x, a, b) { var o = {}; for (var k in x) o[k] = x[k]; o.aPh = a; o.bPh = b; return o; }
  function champWeek() {
    var m = B.m;
    var sf1 = withPh(m[4], "Winner 1/8", "Winner 4/5");
    var sf2 = withPh(m[5], "Winner 2/7", "Winner 3/6");
    var fin = withPh(B.fin, "SF1 winner", "SF2 winner");
    var third = withPh(B.third, "SF1 loser", "SF2 loser");
    var slots = [
      { t: "6:00 PM", rd: "Quarterfinals &middot; 1 game", rows: [[m[0], 1, ""], [m[1], 2, ""]] },
      { t: "6:30 PM", rd: "Quarterfinals &middot; 1 game", rows: [[m[2], 1, ""], [m[3], 2, ""]] },
      { t: "7:00 PM", rd: "Semifinals &middot; Best of 3", rows: [[sf1, 1, ""], [sf2, 2, ""]] },
      { t: "8:00 PM", rd: "Finals", rows: [[fin, 1, "Championship &middot; Best of 3"], [third, 2, "3rd place &middot; 1 game"]] }
    ];
    return slots.map(function (s) {
      return '<div class="slot"><h3 class="time">' + s.t + '<span class="rd">' + s.rd + "</span></h3>" + s.rows.map(function (r) { return champRow(r[0], r[1], r[2]); }).join("") + "</div>";
    }).join("");
  }

  var chipWeeks = D.weeks.map(function (w) { return { date: w.date, label: w.label }; });
  chipWeeks.push({ date: D.championship.date, label: D.championship.label });

  function defaultWeek() {
    var now = new Date(); now.setHours(0, 0, 0, 0);
    for (var i = 0; i < chipWeeks.length; i++) {
      var p = chipWeeks[i].date.split("-");
      if (new Date(+p[0], +p[1] - 1, +p[2]) >= now) return i;
    }
    return chipWeeks.length - 1;
  }
  var cur = defaultWeek();

  function renderSchedule() {
    var chips = chipWeeks.map(function (w, i) {
      return '<button type="button" class="chip' + (i === cur ? " on" : "") + '" data-w="' + i + '"><b>' + (i === chipWeeks.length - 1 ? "Finals" : "Week " + (i + 1)) + "</b><span>" + w.label + "</span></button>";
    }).join("");
    $("week-chips").innerHTML = chips;
    $("week-title").textContent = "Championship Night";
    $("week-title").hidden = cur !== chipWeeks.length - 1;
    $("week-body").innerHTML = cur === chipWeeks.length - 1 ? champWeek() : regularWeek(D.weeks[cur]);
    bindRows();
  }
  function toggleRow(row) {
    var open = row.classList.toggle("open");
    row.setAttribute("aria-expanded", open ? "true" : "false");
  }
  function bindRows() {
    var rows = $("week-body").querySelectorAll(".mrow.tap");
    Array.prototype.forEach.call(rows, function (row) {
      row.addEventListener("click", function () { toggleRow(row); });
      row.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleRow(row); }
      });
    });
  }
  $("week-chips").addEventListener("click", function (e) {
    var b = e.target.closest(".chip");
    if (!b) return;
    cur = +b.getAttribute("data-w");
    renderSchedule();
  });

  renderStandings();
  renderFinal();
  renderBracket();
  renderSchedule();
})();
