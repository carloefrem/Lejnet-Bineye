/* Add a building: "every building starts as a sketch". The drawing beside the form is built from the ground
   up as the form is filled in: the name goes over the door, the address on the street sign, the roles in the
   title block. Create building puts the roof on, lights the windows and stamps it "approved", then submits.
   Also: your own roles as chips. Without JavaScript the form works as a plain form. */
(function () {
  "use strict";
  const data = (() => { try { return JSON.parse(document.getElementById("bn-data").textContent); } catch (e) { return null; } })();
  const form = document.getElementById("new-building");
  const sheet = document.querySelector(".bn-sheet");
  if (!data || !form || !sheet) return;
  const box = form.querySelector(".nr-c");
  const own = form.querySelector("#nrn");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = q => sheet.querySelector(q);
  const cap = document.querySelector(".bn-cap");
  const nameIn = form.querySelector("[name=name]"), addrIn = form.querySelector("[name=address]");
  const locale = data.lang === "ar" ? "ar-LB" : "en-GB";
  const today = () => new Date().toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* your own roles: typed, then added as a chip (a ticked checkbox named custom_role) */
  const addOwn = () => {
    const n = own.value.trim(); if (!n) return;
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox"; input.name = "custom_role"; input.value = n; input.checked = true;
    label.append(input, n);
    box.appendChild(label);
    own.value = ""; own.focus(); update();
  };
  form.querySelector("[data-add-own]").addEventListener("click", addOwn);
  own.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); addOwn(); } });

  if (data.me) $(".bp-tb-me").textContent = data.me;
  const fit = (el, txt, max, maxW) => {
    el.textContent = txt; let fs = max; el.setAttribute("font-size", fs);
    try { while (fs > 8 && el.getComputedTextLength() > maxW) { fs -= .5; el.setAttribute("font-size", fs); } } catch (e) { /* not drawn yet */ }
  };
  const roleNames = () => [...box.querySelectorAll("input:checked")].map(i => i.closest("label").childNodes[1]?.textContent.trim() || i.value);

  function update() {
    if (sheet.classList.contains("done")) return;
    const n = nameIn.value.trim(), a = addrIn ? addrIn.value.trim() : "";
    const all = [data.admin, ...roleNames().filter(r => r !== data.admin)];
    const stage = !n ? 0 : !a ? 1 : all.length < 2 ? 2 : 3;
    const p = [.22, .55, .78, 1][stage];
    $(".bp-rise").style.transform = `translateY(${((1 - p) * 466).toFixed(1)}px)`;
    $(".bp-edge").style.transform = `translateY(${(616 - p * 466 - 150).toFixed(1)}px)`;
    $(".bp-edge").style.display = p >= 1 ? "none" : "";
    const nm = $(".bp-name"); fit(nm, n || data.your_building, 14, 150); nm.classList.toggle("bp-empty", !n);
    const ad = $(".bp-addr"); fit(ad, a || data.your_street, 10.5, 134); ad.classList.toggle("bp-empty", !a);
    fit($(".bp-tb-name"), n || "—", 12, 144); fit($(".bp-tb-addr"), a || "—", 11, 144);
    /* the roles, on at most two lines of the title block */
    const tr = $(".bp-tb-roles"), W = 142; tr.textContent = "";
    const line = (txt, dy) => { const t = document.createElementNS("http://www.w3.org/2000/svg", "tspan"); t.setAttribute("x", 510); t.setAttribute("dy", dy); t.textContent = txt; tr.appendChild(t); return t; };
    try {
      const rows = [[]]; let i = 0;
      for (; i < all.length; i++) {
        const row = rows[rows.length - 1], probe = line([...row, all[i]].join(" · "), 0), w = probe.getComputedTextLength(); probe.remove();
        if (w <= W || !row.length) row.push(all[i]);
        else if (rows.length < 2) rows.push([all[i]]);
        else break;
      }
      if (i < all.length) {
        const last = rows[rows.length - 1]; let more = data.more.replace("{n}", all.length - i);
        while (last.length > 1) { const probe = line([...last, more].join(" · "), 0), w = probe.getComputedTextLength(); probe.remove(); if (w <= W) break; last.pop(); i--; more = data.more.replace("{n}", all.length - i); }
        last.push(more);
      }
      rows.forEach((r, k) => line(r.join(" · "), k ? 11 : 0));
    } catch (e) { line(all.join(" · "), 0); }
    $(".bp-tb-date").textContent = today();
    const bells = $(".bp-bells"); bells.querySelectorAll(".tag").forEach(t => t.remove());
    bells.insertAdjacentHTML("beforeend", `<text class="tag" x="474" y="640" font-size="9" letter-spacing="1.2" opacity=".85">DOORBELLS · ${all.length}</text>`);
    const [t1, t2, t3] = data.stages[stage];
    cap.querySelector(".tx").innerHTML = `<b>${esc(t1)}.</b> ${esc(t2)}`;
    cap.querySelector(".ar").textContent = t3;
    cap.querySelectorAll(".dots i").forEach((d, k) => d.classList.toggle("on", k <= stage));
  }
  form.addEventListener("input", update); form.addEventListener("change", update);
  requestAnimationFrame(update);

  /* Create building: roof on, windows lit, stamped, then really submit */
  form.addEventListener("submit", e => {
    if (form.dataset.built || !nameIn.value.trim() || calm) return;
    e.preventDefault();
    $(".bp-rise").style.transform = "translateY(0)"; $(".bp-edge").style.display = "none";
    $(".bp-stamp-d").textContent = today().toUpperCase();
    sheet.classList.add("done");
    cap.querySelector(".tx").innerHTML = `<b>${esc(data.approved)}.</b> ${esc(data.opening.replace("{name}", nameIn.value.trim()))}`;
    cap.querySelector(".ar").textContent = "مبروك";
    cap.querySelectorAll(".dots i").forEach(d => d.classList.add("on"));
    const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
    setTimeout(() => { form.dataset.built = "1"; btn.disabled = false; form.requestSubmit ? form.requestSubmit() : form.submit(); }, 1900);
  });
})();
