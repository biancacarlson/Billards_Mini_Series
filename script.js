(function () {
  var L = window.LEAGUE;
  var perPlayer = Math.round(L.feePerPerson * (1 + L.processingFeePct / 100) * 100) / 100;
  var total = Math.round(perPlayer * 2 * 100) / 100;
  function money(n) { return "$" + n.toFixed(2); }
  var $ = function (id) { return document.getElementById(id); };

  document.title = L.name;
  $("fee-each").textContent = money(perPlayer);
  $("fee-total").textContent = money(total);
  var payLabel = "Pay " + money(total) + " on Venmo";
  $("venmo-btn").textContent = payLabel;
  $("venmo-btn-2").textContent = payLabel;
  $("venmo-btn-3").textContent = payLabel;

  function venmoLink(team) {
    var note = "Billiards League - " + (team || "Team Entry");
    return "https://venmo.com/" + encodeURIComponent(L.venmoUsername) +
      "?txn=pay&amount=" + total.toFixed(2) + "&note=" + encodeURIComponent(note);
  }

  var signedUp = false;

  // Sign-up closes automatically at L.registerDeadline. The private link ending in #<lateKey> keeps it open.
  var lateOK = false;
  // The late link ends in #<secret code>. Only SHA-256 fingerprints of valid codes live in config.js,
  // so the code can't be read out of the page source.
  function verifyLate(done) {
    var code = decodeURIComponent(location.hash.slice(1));
    var list = L.lateKeyHashes || [];
    if (lateOK || !code || !list.length || !window.crypto || !crypto.subtle) { done(); return; }
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(code)).then(function (buf) {
      var hex = Array.prototype.map.call(new Uint8Array(buf), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      if (list.indexOf(hex) >= 0) lateOK = true;
      done();
    }, done);
  }
  function pastDeadline() {
    var dl = L.registerDeadline ? new Date(L.registerDeadline).getTime() : 0;
    return !!dl && Date.now() > dl;
  }
  function isClosed() { return pastDeadline() && !lateOK; }
  var form = $("signup");
  var teamInput = form.elements["Team Name"];

  // Remember things on this phone (safe if the browser blocks storage).
  var KEY_DRAFT = "bms-draft", KEY_DONE = "bms-registered";
  function keep(k, v) {
    try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function recall(k) {
    try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; }
  }
  // Short confirmation code, shown to the team and emailed to the organizer.
  function newRef() {
    var chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", out = "", i, buf = null;
    try { buf = new Uint8Array(5); crypto.getRandomValues(buf); } catch (e) { buf = null; }
    for (i = 0; i < 5; i++) out += chars.charAt((buf ? buf[i] : Math.floor(Math.random() * 256)) % chars.length);
    return "BMS-" + out;
  }
  var pendingRef = null;

  // Keep what people typed, so leaving for the Venmo app (and the browser reloading the page) does not wipe the form.
  function saveDraft() {
    var d = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.name === "botcheck") return;
      d[el.name] = el.type === "checkbox" ? el.checked : el.value;
    });
    d._ref = pendingRef;
    keep(KEY_DRAFT, d);
  }
  function restoreDraft() {
    var d = recall(KEY_DRAFT);
    if (!d) return;
    Object.keys(d).forEach(function (name) {
      var el = form.elements[name];
      if (!el || name === "botcheck" || el.type === undefined) return;
      if (el.type === "checkbox") el.checked = !!d[name]; else el.value = d[name];
    });
    pendingRef = d._ref || null;
  }
  form.addEventListener("input", saveDraft);
  form.addEventListener("change", saveDraft);

  function showDone(team, ref) {
    signedUp = true;
    $("done-team").textContent = team;
    $("done-code").textContent = ref ? "Confirmation " + ref : "";
    $("done-ref").hidden = !team && !ref;
    $("venmo-btn-2").href = venmoLink(team);
    form.hidden = true;
    $("done").hidden = false;
  }
  var saved = recall(KEY_DONE);
  if (saved && saved.team) showDone(saved.team, saved.ref); else restoreDraft();

  function refreshLinks() { $("venmo-btn").href = venmoLink(teamInput.value.trim()); }
  teamInput.addEventListener("input", refreshLinks);
  teamInput.addEventListener("change", refreshLinks);
  refreshLinks();

  // The note on the payment is the team name, so it has to be there before they pay.
  $("venmo-btn").addEventListener("click", function (ev) {
    var team = teamInput.value.trim();
    if (!team) {
      ev.preventDefault();
      teamInput.classList.add("bad");
      showError("Enter your team name first so we can match your payment.");
      teamInput.focus();
      return;
    }
    teamInput.classList.remove("bad");
    showError("");
    this.href = venmoLink(team);
    saveDraft();
  });

  $("another").addEventListener("click", function () {
    keep(KEY_DONE, null); keep(KEY_DRAFT, null);
    signedUp = false; pendingRef = null;
    form.reset();
    Array.prototype.forEach.call(form.elements, function (el) { if (el.classList) el.classList.remove("bad"); });
    refreshLinks(); showError("");
    $("submit").disabled = false; $("submit").textContent = "Register Team";
    showTab("signup", false);
    window.scrollTo(0, 0);
  });

  // pay-only section (for teams that signed up but have not paid)
  var payTeam = $("pay-team");
  Array.prototype.forEach.call(document.querySelectorAll(".pay-each"), function (e) { e.textContent = money(perPlayer); });
  Array.prototype.forEach.call(document.querySelectorAll(".pay-total"), function (e) { e.textContent = money(total); });
  function refreshPay() {
    $("venmo-btn-3").href = venmoLink(payTeam.value.trim());
    if (payTeam.value.trim()) $("pay-error").hidden = true;
  }
  payTeam.addEventListener("input", refreshPay);
  refreshPay();
  $("venmo-btn-3").addEventListener("click", function (ev) {
    if (!payTeam.value.trim()) {
      ev.preventDefault();
      $("pay-error").hidden = false;
      payTeam.classList.add("bad");
      payTeam.focus();
    } else {
      payTeam.classList.remove("bad");
    }
  });
  function showError(msg) {
    var e = $("error");
    e.textContent = msg;
    e.hidden = !msg;
  }

  var submitting = false;
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (submitting) return;
    showError("");

    var firstBad = null;
    Array.prototype.forEach.call(form.querySelectorAll("input[required]"), function (el) {
      var bad = el.type === "checkbox" ? !el.checked : !el.value.trim();
      el.classList.toggle("bad", bad);
      if (bad && !firstBad) firstBad = el;
    });
    if (firstBad) {
      showError(firstBad.type === "checkbox"
        ? "Send your payment, then check the box."
        : "Complete all fields.");
      firstBad.focus();
      return;
    }

    var phones = ["Player 1 Phone", "Player 2 Phone"];
    for (var i = 0; i < phones.length; i++) {
      var f = form.elements[phones[i]];
      if (f.value.replace(/\D/g, "").length < 10) {
        f.classList.add("bad");
        showError("Enter a 10-digit phone number.");
        f.focus();
        return;
      }
    }

    // Same code on every retry of this registration, so a repeat can be spotted in the emails.
    if (!pendingRef) pendingRef = newRef();
    var ref = pendingRef, team = teamInput.value.trim();
    saveDraft();

    var data = {
      access_key: L.web3formsKey,
      subject: "New Team Registration: " + team + " (" + ref + ")",
      from_name: "League Registration",
      botcheck: form.elements["botcheck"].checked,
      "Confirmation Code": ref
    };
    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.name && el.name !== "botcheck" && el.type !== "checkbox") data[el.name] = el.value.trim();
    });
    data["Payment Sent"] = "Yes (team says they paid " + money(total) + " - verify in Venmo)";

    var btn = $("submit");
    submitting = true;
    btn.disabled = true;
    btn.textContent = "Submitting...";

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
        if (!res || res.success !== true) throw new Error((res && res.message) || "Failed");
        submitting = false;
        pendingRef = null;
        keep(KEY_DONE, { team: team, ref: ref });
        keep(KEY_DRAFT, null);
        showDone(team, ref);
        window.scrollTo(0, 0);
      })
      .catch(function () {
        clearTimeout(timer);
        submitting = false;
        showError("Your registration did NOT go through. Check your connection and tap Register Team again.");
        btn.disabled = false;
        btn.textContent = "Register Team";
        try { $("error").scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {}
      });
  });

  // tabs
  var tabs = document.querySelectorAll(".tab");
  function showTab(name, push) {
    // Hidden backup: the pay-only card shows only at the private link ending in #pay.
    var payMode = name === "pay";
    if (["info", "schedule", "bracket", "rules"].indexOf(name) < 0) name = "signup";
    Array.prototype.forEach.call(tabs, function (t) {
      var on = t.getAttribute("data-tab") === name;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    var closed = isClosed();
    $("tab-signup").hidden = name !== "signup";
    $("pay-only").hidden = !payMode;
    form.hidden = payMode || signedUp || closed;
    $("closed").hidden = payMode || signedUp || !closed;
    $("done").hidden = payMode || !signedUp;
    // "Register By" lines go away once the deadline has passed (for everyone, including the late link)
    Array.prototype.forEach.call(document.querySelectorAll(".deadline:not(.apa)"), function (d) { d.hidden = payMode || pastDeadline(); });
    $("tab-info").hidden = name !== "info";
    $("tab-schedule").hidden = name !== "schedule";
    $("tab-bracket").hidden = name !== "bracket";
    $("tab-rules").hidden = name !== "rules";
    if (push) { history.replaceState(null, "", "#" + name); window.scrollTo(0, 0); }
  }
  Array.prototype.forEach.call(tabs, function (t) {
    t.addEventListener("click", function () { showTab(t.getAttribute("data-tab"), true); });
  });
  window.addEventListener("hashchange", function () { showTab(location.hash.slice(1), false); verifyLate(function () { showTab(location.hash.slice(1), false); }); });
  showTab(location.hash.slice(1), false);
  verifyLate(function () { showTab(location.hash.slice(1), false); });

  // Info + Rules: if a bullet's last line is only a couple of words, nudge the right edge in a little so the
  // words spread evenly (same number of lines, no stranded words, only a small gap on the right)
  function polishBullets() {
    var info = $("tab-info"), rules = $("tab-rules");
    var hi = info.hidden, hr = rules.hidden;
    info.hidden = false; rules.hidden = false;
    // lines set by hand (.fit): shrink the text just enough that each line stays on one line
    Array.prototype.forEach.call(document.querySelectorAll("li.fit"), function (f) {
      f.style.fontSize = "";
      var sz = parseFloat(getComputedStyle(f).fontSize);
      // keep ~10px of breathing room before the card edge so hand-set lines never touch the border
      var fits = function () {
        var rg = document.createRange(), far = 0;
        rg.selectNodeContents(f);
        Array.prototype.forEach.call(rg.getClientRects(), function (q) { if (q.width > 0) far = Math.max(far, q.right); });
        return far <= f.getBoundingClientRect().right - 10 + 0.5;
      };
      while (!fits() && sz > 10) { sz -= 0.25; f.style.fontSize = sz + "px"; }
    });
    // lists marked .uniform: every hand-set line in the list ends up the same size (the smallest one needed)
    Array.prototype.forEach.call(document.querySelectorAll("ul.uniform"), function (ul) {
      var items = ul.querySelectorAll("li.fit"), min = 99;
      Array.prototype.forEach.call(items, function (f) { min = Math.min(min, parseFloat(getComputedStyle(f).fontSize)); });
      Array.prototype.forEach.call(items, function (f) { f.style.fontSize = min + "px"; });
    });
    // Info tab: every bullet (and the intro line) ends up the same size - the smallest one the hand-set lines need
    var infoFit = document.querySelectorAll("#tab-info li.fit"), infoMin = 99;
    Array.prototype.forEach.call(infoFit, function (f) { infoMin = Math.min(infoMin, parseFloat(getComputedStyle(f).fontSize)); });
    if (infoMin < 99) Array.prototype.forEach.call(document.querySelectorAll("#tab-info .pts li, #tab-info .rule-intro"), function (f) { f.style.fontSize = infoMin + "px"; });
    // Info tab: every bullet (and the intro line) ends up the same size - the smallest one any hand-set line needs
    (function () {
      var items = document.querySelectorAll("#tab-info li.fit"), min = 99;
      Array.prototype.forEach.call(items, function (f) { min = Math.min(min, parseFloat(getComputedStyle(f).fontSize)); });
      Array.prototype.forEach.call(document.querySelectorAll("#tab-info .pts li, #tab-info .rule-intro"), function (f) { f.style.fontSize = min + "px"; });
    })();
    var els = document.querySelectorAll("#tab-info .pts li, #tab-rules .pts li");
    var i, li;
    function measure(el, avail) {
      var rg = document.createRange(), lines = {}, ks;
      rg.selectNodeContents(el);
      Array.prototype.forEach.call(rg.getClientRects(), function (q) {
        if (q.width < 1) return;
        var k = Math.round(q.top / 6);
        var o = lines[k] || (lines[k] = { l: q.left, r: q.right });
        o.l = Math.min(o.l, q.left); o.r = Math.max(o.r, q.right);
      });
      ks = Object.keys(lines).map(Number).sort(function (a, b) { return a - b; });
      var last = lines[ks[ks.length - 1]];
      // count the words that sit on the last line
      var words = 0, w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), node;
      while ((node = w.nextNode())) {
        var re = /\S+/g, mt, t = node.nodeValue;
        while ((mt = re.exec(t))) {
          var r2 = document.createRange();
          r2.setStart(node, mt.index); r2.setEnd(node, mt.index + 1);
          var q2 = r2.getClientRects()[0];
          if (q2 && Math.round(q2.top / 6) === ks[ks.length - 1]) words++;
        }
      }
      return { n: ks.length, frac: (last.r - last.l) / avail, words: words };
    }
    function good(m) { return m.words >= 3 && m.frac >= 0.3; }
    for (i = 0; i < els.length; i++) els[i].style.paddingRight = "";
    for (i = 0; i < els.length; i++) {
      li = els[i];
      if (li.hasAttribute("data-keep")) continue;
      var cs = getComputedStyle(li);
      var W = li.clientWidth - parseFloat(cs.paddingLeft);
      var base = measure(li, W);
      if (base.n < 2 || good(base)) continue;
      var pr, found = false;
      for (pr = 4; pr <= W * 0.3; pr += 3) {
        li.style.paddingRight = pr + "px";
        var m = measure(li, W - pr);
        if (m.n === base.n && good(m)) { found = true; break; }
        if (m.n > base.n) break;
      }
      if (!found) li.style.paddingRight = "";
    }
    info.hidden = hi; rules.hidden = hr;
  }
  var polishTimer;
  function polishSoon() { clearTimeout(polishTimer); polishTimer = setTimeout(polishBullets, 80); }
  window.addEventListener("resize", polishSoon);
  window.addEventListener("orientationchange", polishSoon);
  window.addEventListener("load", polishBullets);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(polishBullets);
  polishBullets();
})();
