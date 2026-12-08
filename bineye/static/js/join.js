// Find your building: the code is looked up as you type it (ABC-123), the code card on the lobby board lights up,
// and your apartment and role are picked from the building's own list. Without JavaScript the same steps work
// as plain forms (GET /join?code=…, then POST /join).
(function () {
  "use strict";
  const D = JSON.parse(document.getElementById("join-data").textContent);
  const scene = document.querySelector(".j-scene");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // the note pinned on the board (request sent, or welcome) and the code card
  const note = document.querySelector("[data-note]");
  if (note && scene) {
    const [a, b, c, code] = note.dataset.note.split("|");
    scene.querySelector("#jreq1").textContent = a;
    scene.querySelector("#jreq2").textContent = b;
    scene.querySelector("#jreq3").textContent = c;
    if (code) scene.querySelector("#jcode").textContent = code;
  }

  const input = document.getElementById("jc");
  const res = document.querySelector(".j-res");
  if (!input || !res) return;
  const lookupForm = input.form;
  lookupForm.addEventListener("submit", e => e.preventDefault());
  const check = svg => `<svg class="ic" aria-hidden="true" width="${svg}" height="${svg}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 10.5 3.5 3.5 7.5-8"/></svg>`;
  const bell = '<svg class="ic" aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14V9a5 5 0 0 1 10 0v5l1.5 1.5h-13Z"/><path d="M8.5 17.5a1.6 1.6 0 0 0 3 0"/></svg>';
  const pic = '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect x="6" y="4" width="18" height="24" rx="1.5" fill="#e4cfb3" stroke="#9a5636" stroke-width="1.4"/><rect x="9.5" y="7.5" width="4" height="3.5" fill="#6f8fa3"/><rect x="16.5" y="7.5" width="4" height="3.5" fill="#6f8fa3"/><rect x="9.5" y="13.5" width="4" height="3.5" fill="#6f8fa3"/><rect x="16.5" y="13.5" width="4" height="3.5" fill="#6f8fa3"/><rect x="9.5" y="19.5" width="4" height="3.5" fill="#6f8fa3"/><rect x="16.5" y="19.5" width="4" height="3.5" fill="#6f8fa3"/><path d="M13 28v-5h4v5" fill="#304c40"/></svg>';
  let last = "", pending = null;

  function show(b) {
    scene.classList.add("st-found");
    scene.querySelector("#jcode").textContent = b.code;
    const units = b.units.length
      ? `<div class="j-chips" role="radiogroup" aria-labelledby="ja">${b.units.map(u => `<label><input type="radio" name="unit_id" value="${u.id}" required>${esc(u.label)}${u.shop ? `<small>${esc(D.shop)}</small>` : ""}</label>`).join("")}</div>`
      : `<div class="j-code"><input name="unit_label" placeholder="${esc(D.apt_eg)}" maxlength="20" aria-labelledby="ja" required style="font-size:18px;letter-spacing:.04em"></div><p class="j-hint">${esc(D.no_list)}</p>`;
    const small = [b.address, b.units.length ? D.units_n.replace("{n}", b.units.length) : "", b.admin ? D.admin.replace("{name}", b.admin) : ""].filter(Boolean).map(esc).join(" · ");
    res.innerHTML = `<div class="j-found"><div class="j-bld"><span class="pic">${pic}</span><span><b>${esc(b.name)}</b><small>${small}</small></span><span class="ok">${check(22)}</span></div>
<form method="post" action="${D.send}"><input type="hidden" name="csrf_token" value="${esc(D.csrf)}"><input type="hidden" name="code" value="${esc(b.code)}">
<span class="j-lbl" id="ja">${esc(D.which)}</span>${units}
<span class="j-lbl" id="jr">${esc(D.you_are)}</span><div class="j-seg" role="radiogroup" aria-labelledby="jr">${b.roles.map((r, i) => `<label><input type="radio" name="role" value="${esc(r.key)}"${i ? "" : " checked"}>${esc(r.name)}</label>`).join("")}</div>
<button class="button j-go" type="submit" disabled>${bell} ${esc(D.ring)}</button><p class="j-note">${esc(D.check_note)}</p></form></div>`;
    const form = res.querySelector("form"), go = form.querySelector(".j-go");
    const ready = () => { go.disabled = !(form.querySelector("[name=unit_id]:checked") || (form.querySelector("[name=unit_label]") || {}).value); };
    form.addEventListener("change", ready); form.addEventListener("input", ready);
    setTimeout(() => res.querySelector(".j-found")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
  }

  function miss(msg) {
    scene.classList.remove("st-found");
    res.innerHTML = `<p class="j-miss">${esc(msg)}</p>`;
  }

  input.addEventListener("input", () => {
    let v = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (v.length > 3) v = v.slice(0, 3) + "-" + v.slice(3, 6);
    input.value = v;
    if (v.length < 7) { if (v !== last) { res.innerHTML = ""; scene.classList.remove("st-found"); } last = v; return; }
    if (v === last) return;
    last = v;
    if (pending) pending.abort();
    pending = new AbortController();
    fetch(D.lookup + "?code=" + encodeURIComponent(v), { credentials: "same-origin", signal: pending.signal })
      .then(r => r.json())
      .then(j => { if (input.value === v) { j.ok ? show(j) : miss(j.error); } })
      .catch(e => { if (e.name !== "AbortError") miss(D.failed); });
  });
  // the server-rendered result (no-JS path, or ?code= in the link): keep the button logic too
  if (input.value.length === 7) last = input.value;
  if (!res.querySelector(".j-found") && !input.value) input.focus();
})();
