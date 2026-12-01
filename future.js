/* v272: "Stay in the Loop!" interest list (shown under the Registrations Closed card) */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var L = window.LEAGUE || {};
  var form = $("future-form");
  if (!form) return;
  var sending = false;

  function showErr(m) { var e = $("future-error"); e.textContent = m || ""; e.hidden = !m; }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (sending) return;
    var name = $("future-name").value.trim();
    var phone = $("future-phone").value.trim();
    var comments = $("future-comments").value.trim();
    if (!name) { showErr("Enter your name."); $("future-name").focus(); return; }
    if (phone.replace(/\D/g, "").length < 7) { showErr("Enter a valid phone number."); $("future-phone").focus(); return; }
    showErr("");

    var data = {
      access_key: L.web3formsKey,
      subject: "Next Series Interest: " + name,
      from_name: "League Registration",
      botcheck: $("future-bot").checked,
      "Name": name,
      "Phone": phone,
      "Comments": comments || "(none)"
    };
    var btn = $("future-send");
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
        sending = false; form.reset(); form.hidden = true;
        $("future-h").hidden = true;
        var m = document.querySelector("#future .future-msg"); if (m) m.hidden = true;
        var d = $("future-done");
        d.textContent = "";
        var st = document.createElement("strong");
        st.textContent = "Thank you, " + name + "!";
        d.appendChild(st);
        d.appendChild(document.createTextNode("We\u2019ll be in touch when details for the next series become available."));
        $("future-thanks").hidden = false;
        try { $("future-thanks").scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {}
      })
      .catch(function () {
        clearTimeout(timer);
        sending = false; btn.disabled = false; btn.textContent = "Submit";
        showErr("Your request did NOT go through. Check your connection and tap Submit again.");
      });
  });
})();
