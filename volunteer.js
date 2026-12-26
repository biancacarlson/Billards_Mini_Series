// One-Player Teams: volunteer sign-up for Soft Touch (Info tab). Sends the same kind of email as team registration.
(function () {
  var D = window.LEAGUE_DATA, L = window.LEAGUE;
  if (!D || !D.softTouch || !L) return;
  var S = D.softTouch;
  var $ = function (id) { return document.getElementById(id); };
  var list = $("op-list"), form = $("op-form");
  if (!list || !form) return;
  var chosen = null, sending = false;

  function teamName(n) { var t = D.teams[n - 1]; return t && t.name ? t.name : "Team " + n; }
  function weekDate(i) {
    var w = D.weeks[i];
    return w ? w.label : (D.championship ? D.championship.label : "");
  }
  // True if this team is scheduled to play Soft Touch in week index i (weeks 1-4). Week 5 (playoffs) has no fixed opponents yet.
  function playsSoftTouch(teamNo, i) {
    var w = D.weeks[i];
    if (!w) return (S.playoffOpponents || []).indexOf(teamNo) >= 0;
    return w.matches.some(function (m) {
      return (m.a === S.team && m.b === teamNo) || (m.b === S.team && m.a === teamNo);
    });
  }

  function renderList() {
    list.innerHTML = "";
    S.weeks.forEach(function (w, i) {
      var li = document.createElement("li");
      var wk = document.createElement("span");
      wk.className = "wk";
      wk.appendChild(document.createTextNode("Week " + (i + 1)));
      var sm = document.createElement("small");
      sm.textContent = weekDate(i);
      wk.appendChild(sm);
      li.appendChild(wk);
      var right;
      if (w.name) {
        right = document.createElement("span"); right.className = "nm"; right.textContent = w.name;
      } else if (w.locked) {
        right = document.createElement("span"); right.className = "lock"; right.textContent = "Locked";
      } else {
        right = document.createElement("button");
        right.type = "button"; right.className = "su" + (chosen === i ? " on" : "");
        right.textContent = "Sign Up";
        right.setAttribute("aria-label", "Sign up to partner with Soft Touch in Week " + (i + 1));
        right.addEventListener("click", function () { openForm(i); });
      }
      li.appendChild(right);
      list.appendChild(li);
    });
  }

  function showErr(msg) { var e = $("op-err"); e.textContent = msg || ""; e.hidden = !msg; }

  function fillTeams() {
    var sel = $("op-team");
    sel.innerHTML = "";
    var first = document.createElement("option");
    first.value = ""; first.textContent = "Choose one";
    sel.appendChild(first);
    var none = document.createElement("option");
    none.value = "none"; none.textContent = "I\u2019m not on a team";
    sel.appendChild(none);
    D.teams.forEach(function (t, i) {
      if (i + 1 === S.team) return; // Soft Touch itself can't volunteer
      var o = document.createElement("option");
      o.value = String(i + 1); o.textContent = teamName(i + 1);
      sel.appendChild(o);
    });
  }

  function openForm(i) {
    chosen = i;
    $("op-thanks").hidden = true;
    $("op-pick").textContent = "Week " + (i + 1) + " (" + weekDate(i) + ")";
    showErr("");
    $("op-team").classList.remove("bad");
    form.hidden = false;
    renderList();
    try { form.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {}
  }

  function conflict() {
    var v = $("op-team").value;
    if (!v || v === "none" || chosen === null) return false;
    return playsSoftTouch(Number(v), chosen);
  }
  function conflictMsg() {
    return "Your team plays Soft Touch in Week " + (chosen + 1) + ", so you can\u2019t partner with them that week. Pick another week.";
  }
  $("op-team").addEventListener("change", function () {
    this.classList.remove("bad");
    showErr(conflict() ? conflictMsg() : "");
  });

  $("op-cancel").addEventListener("click", function () {
    chosen = null; form.hidden = true; showErr(""); renderList();
  });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (sending || chosen === null) return;
    var w = S.weeks[chosen];
    if (!w || w.name || w.locked) { showErr("That week isn\u2019t open for sign-up."); return; }
    var name = $("op-name").value.trim(), teamVal = $("op-team").value, teamNo = Number(teamVal);
    if (!name) { showErr("Enter your name."); $("op-name").focus(); return; }
    if (!teamVal) { $("op-team").classList.add("bad"); showErr("Choose your team, or \u201cI\u2019m not on a team.\u201d"); return; }
    if (conflict()) { $("op-team").classList.add("bad"); showErr(conflictMsg()); return; }

    var weekTxt = "Week " + (chosen + 1) + " (" + weekDate(chosen) + ")";
    var data = {
      access_key: L.web3formsKey,
      subject: "Soft Touch Volunteer: " + name + " - " + weekTxt,
      from_name: "League Registration",
      botcheck: $("op-bot").checked,
      "Volunteer Name": name,
      "Selected Week": weekTxt,
      "Volunteer's Team": teamVal === "none" ? "Not on a team (outside volunteer)" : teamName(teamNo)
    };
    if (chosen === S.weeks.length - 1) data["Note"] = "Playoff week: if Soft Touch advances, check this volunteer's team isn't their next opponent.";

    var btn = $("op-send");
    sending = true; btn.disabled = true; btn.textContent = "Sending...";
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data),
      signal: ctl ? ctl.signal : undefined
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        clearTimeout(timer);
        if (!res || res.success !== true) throw new Error("Failed");
        sending = false; btn.disabled = false; btn.textContent = "Sign Me Up";
        form.hidden = true; form.reset(); chosen = null; renderList();
        var d = $("op-done");
        d.textContent = "";
        var st = document.createElement("strong");
        st.textContent = "Thank you, " + name + "!";
        d.appendChild(st);
        d.appendChild(document.createTextNode("You\u2019re signed up as player two for " + weekTxt + "."));
        d.appendChild(document.createElement("br"));
        d.appendChild(document.createTextNode("This list will update shortly."));
        $("op-thanks").hidden = false;
        try { $("op-thanks").scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {}
      })
      .catch(function () {
        clearTimeout(timer);
        sending = false; btn.disabled = false; btn.textContent = "Sign Me Up";
        showErr("Your sign-up did NOT go through. Check your connection and tap Sign Me Up again.");
      });
  });

  $("op-donate-btn").href = "https://venmo.com/" + encodeURIComponent(L.venmoUsername) +
    "?txn=pay&note=" + encodeURIComponent("Billiards League - Prize Pool Contribution");

  fillTeams();
  renderList();
})();
