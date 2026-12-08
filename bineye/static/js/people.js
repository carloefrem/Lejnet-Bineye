// Neighbours & roles: what the chosen role can do, who already lives in the chosen apartment,
// and the "joining by code" switch. The forms themselves are plain forms (see buildings/people.py).
(function () {
  "use strict";
  const raw = document.getElementById("people-data");
  if (!raw) return;
  const P = JSON.parse(raw.textContent);
  const D = P.data;
  const role = document.getElementById("iR");
  const apt = document.getElementById("iA");
  const info = document.getElementById("iD");
  const hint = document.querySelector(".iW");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const lives = key => P.household.includes(key);
  const roleName = key => (D.roles.find(r => r.key === key) || { name: key }).name;

  function describe() {
    if (!role) return;
    info.textContent = D.info[role.value] || "";
    apt.required = lives(role.value);
    if (lives(role.value) && !apt.value && apt.options.length > 1 && !apt.dataset.touched) apt.selectedIndex = 1;
    warn();
  }
  function warn() {
    if (!hint) return;
    const unit = +apt.value;
    if (!unit || !lives(role.value)) { hint.innerHTML = ""; return; }
    const label = apt.selectedOptions[0].textContent;
    const there = D.people.filter(p => p.unit === unit && p.roles.some(lives));
    const msg = there.length
      ? P.joins.replace("{apt}", "<b>" + esc(label) + "</b>").replace("{who}", there.map(p => esc(p.name.split(" ")[0]) + " (" + p.roles.filter(lives).map(r => esc(roleName(r).toLowerCase())).join("/") + ")").join(", ")) + " " + esc(P.household_bills)
      : P.first.replace("{apt}", "<b>" + esc(label) + "</b>");
    hint.innerHTML = `<p class="clash info"><span>${msg}</span></p>`;
  }
  if (role && apt) {
    role.addEventListener("change", describe);
    apt.addEventListener("change", () => { apt.dataset.touched = "1"; warn(); });
    describe();
  }

  // "Joining by code is on/off": the switch submits its form
  document.querySelectorAll("[data-submit-on-change]").forEach(box => {
    box.addEventListener("change", () => box.form.submit());
  });

  // Coming from an empty apartment tile: straight to the phone field
  if (location.hash === "#p-new" && apt && apt.value) setTimeout(() => document.getElementById("iP").focus(), 300);
})();
