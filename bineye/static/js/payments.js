// Payments: show the exchange-rate field only for LBP, pick the currency that matches cash methods,
// and preview the USD value while typing. The receipt book on the left fills in as you type.
// Picking a home shows what it still owes, charge by charge. "Receipt" in Recent payments opens
// that saved receipt on the book (the link still opens the full receipt page without JavaScript).

const paymentForm = document.getElementById("payment-form");
if (paymentForm) {
  const raw = document.getElementById("payments-data");
  const P = raw ? JSON.parse(raw.textContent) : { dues: {}, receipts: {}, methods: {} };
  const amount = paymentForm.elements["amount"];
  const rate = paymentForm.elements["rate_lbp"];
  const date = paymentForm.elements["paid_on"];
  const ref = paymentForm.elements["reference"];
  const note = paymentForm.elements["note"];
  const preview = document.getElementById("usd-preview");
  const lbpOnly = paymentForm.querySelectorAll(".js-lbp-only");
  const page = document.getElementById("pb-page");
  const stamp = document.getElementById("pb-stamp");
  const due = document.getElementById("pb-due");
  let viewing = null;          // id of the saved receipt shown on the book, or null

  function radios(name) { return Array.from(paymentForm.querySelectorAll('input[name="' + name + '"]')); }
  function value(name) { const r = radios(name).find(function (x) { return x.checked; }); return r ? r.value : ""; }
  function setValue(name, v) { radios(name).forEach(function (r) { r.checked = r.value === v; }); }
  function toNumber(text) { return Number(String(text).replace(/,/g, "")); }
  function money(n) { return "$" + Number(n).toFixed(2); }
  function fill(key, text) {
    if (!page) return;
    page.querySelectorAll('[data-r="' + key + '"]').forEach(function (el) { el.textContent = text; });
  }
  function niceDate(iso) {
    if (!iso) return "";
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    try { return d.toLocaleDateString(P.lang === "ar" ? "ar-LB" : "en-GB", { day: "numeric", month: "long", year: "numeric" }); }
    catch (e) { return iso; }
  }

  function unitRadio() { return radios("unit_id").find(function (x) { return x.checked; }); }

  function drawReceipt() {
    if (!page || viewing) return;
    const isLbp = value("currency") === "LBP";
    const a = toNumber(amount.value), r = toNumber(rate.value);
    const usd = isLbp ? (r > 0 ? a / r : 0) : a;
    const unit = unitRadio();
    fill("no", P.next_no);
    fill("unit", unit ? unit.dataset.label : "–");
    fill("from", unit ? unit.dataset.label : "–");
    fill("usd", usd > 0 ? money(usd) : "");
    fill("sum", a > 0 ? (isLbp ? a.toLocaleString("en-US") + " LBP" : money(a)) : "");
    fill("value", usd > 0 ? money(usd) + (isLbp && r > 0 ? " @ " + r.toLocaleString("en-US") : "") : "");
    fill("method", P.methods[value("method")] || "");
    fill("date", niceDate(date.value));
    fill("ref", ref.value.trim() || "–");
    fill("note", note.value.trim() || "–");
    fill("by", P.me);
    if (stamp) stamp.hidden = true;
  }

  function drawDue() {
    if (!due) return;
    const unit = unitRadio();
    if (!unit) { due.hidden = true; return; }
    const d = P.dues[unit.value] || { charges: [], credit: "0.00" };
    const open = d.charges.filter(function (c) { return Number(c.left) > 0; });
    const left = open.reduce(function (s, c) { return s + Number(c.left); }, 0);
    const label = unit.dataset.label;
    due.querySelector('[data-d="title"]').textContent = left > 0 ? P.still_owes.replace("{unit}", label) : P.owes_nothing.replace("{unit}", label);
    due.querySelector('[data-d="total"]').textContent = left > 0 ? money(left) : (Number(d.credit) > 0 ? P.credit.replace("{amount}", money(d.credit)) : "$0.00");
    due.classList.toggle("owe", left > 0);
    const rows = due.querySelector('[data-d="rows"]');
    rows.replaceChildren();
    // Unpaid charges first, then the latest paid ones, so the list stays short.
    const list = open.concat(d.charges.filter(function (c) { return Number(c.left) <= 0; }).slice(-3).reverse());
    if (!list.length) {
      const p = document.createElement("p");
      p.className = "none";
      p.textContent = P.no_charges;
      rows.appendChild(p);
    }
    list.forEach(function (c) {
      const row = document.createElement("div");
      row.className = "line";
      const what = document.createElement("span");
      const b = document.createElement("b");
      b.textContent = c.label;
      const small = document.createElement("small");
      let detail = P.charged.replace("{date}", c.due).replace("{amount}", money(c.amount));
      detail += " · " + (Number(c.paid) > 0 ? P.paid_by.replace("{amount}", money(c.paid)).replace("{receipts}", c.receipts.join(", ")) : P.nothing_yet);
      small.textContent = detail;
      what.append(b, small);
      const bar = document.createElement("span");
      bar.className = "rm-bar" + (Number(c.left) > 0 ? " part" : "");
      const barFill = document.createElement("span");
      barFill.style.width = c.pct + "%";
      bar.appendChild(barFill);
      const chip = document.createElement("span");
      chip.className = "rm-chip " + (Number(c.left) > 0 ? "due" : "ok");
      chip.textContent = Number(c.left) > 0 ? P.unpaid.replace("{amount}", money(c.left)) : P.paid_ok;
      row.append(what, bar, chip);
      rows.appendChild(row);
    });
    due.hidden = false;
  }

  function update() {
    const isLbp = value("currency") === "LBP";
    lbpOnly.forEach(function (el) { el.hidden = !isLbp; });
    rate.required = isLbp;
    const a = toNumber(amount.value);
    const r = toNumber(rate.value);
    preview.textContent = isLbp && a > 0 && r > 0 ? "≈ $" + (a / r).toFixed(2) : "";
    drawReceipt();
  }

  radios("method").forEach(function (r) {
    r.addEventListener("change", function () {
      if (r.value === "cash_usd") setValue("currency", "USD");
      if (r.value === "cash_lbp") setValue("currency", "LBP");
      update();
    });
  });
  radios("currency").forEach(function (r) {
    r.addEventListener("change", function () {
      const m = value("method");
      if (r.value === "LBP" && m === "cash_usd") setValue("method", "cash_lbp");
      if (r.value === "USD" && m === "cash_lbp") setValue("method", "cash_usd");
      update();
    });
  });
  radios("unit_id").forEach(function (r) { r.addEventListener("change", function () { drawDue(); drawReceipt(); }); });
  [amount, rate, date, ref, note].forEach(function (el) { el.addEventListener("input", update); });
  update();
  drawDue();

  // ---------- Recent payments: show them instead of the form, and open a receipt on the book ----------
  const toggle = document.getElementById("pb-toggle");
  const formWrap = document.getElementById("pb-form-wrap");
  const recentWrap = document.getElementById("pb-recent");
  const viewNote = document.getElementById("pb-view-note");
  function showRecent(on) {
    formWrap.hidden = on;
    recentWrap.hidden = !on;
    toggle.textContent = on ? toggle.dataset.hide : toggle.dataset.show;
    if (!on) closeReceipt();
  }
  function closeReceipt() {
    viewing = null;
    document.querySelectorAll("tr[data-receipt]").forEach(function (tr) { tr.classList.remove("on"); });
    document.querySelectorAll("[data-open-receipt]").forEach(function (a) { a.removeAttribute("aria-current"); });
    if (viewNote) viewNote.textContent = viewNote.dataset.idle;
    update();
  }
  function openReceipt(id) {
    const r = P.receipts[id];
    if (!r || !page) return false;
    if (viewing === id) { closeReceipt(); return true; }
    viewing = id;
    fill("no", r.no); fill("unit", r.unit); fill("from", r.unit); fill("usd", money(r.usd));
    fill("sum", r.sum); fill("value", money(r.usd) + (r.rate ? " @ " + r.rate : ""));
    fill("method", r.method); fill("date", niceDate(r.date)); fill("ref", r.ref || "–"); fill("note", r.note || "–"); fill("by", r.by);
    if (stamp) { stamp.hidden = false; stamp.style.animation = "none"; void stamp.offsetWidth; stamp.style.animation = ""; }
    document.querySelectorAll("tr[data-receipt]").forEach(function (tr) { tr.classList.toggle("on", tr.dataset.receipt === id); });
    document.querySelectorAll("[data-open-receipt]").forEach(function (a) {
      if (a.dataset.openReceipt === id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    if (viewNote) viewNote.textContent = viewNote.dataset.open.replace("{no}", r.no).replace("{unit}", r.unit);
    return true;
  }
  if (toggle && formWrap && recentWrap) {
    toggle.hidden = false;
    if (viewNote) { viewNote.hidden = false; viewNote.textContent = viewNote.dataset.idle; }
    showRecent(false);
    toggle.addEventListener("click", function () { showRecent(recentWrap.hidden); });
    document.querySelectorAll("[data-open-receipt]").forEach(function (a) {
      a.addEventListener("click", function (event) {
        // Ctrl/Cmd-click still opens the full receipt page in a new tab.
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (openReceipt(a.dataset.openReceipt)) event.preventDefault();
      });
    });
  }
}

document.querySelectorAll(".js-print").forEach(function (button) {
  button.addEventListener("click", function () { window.print(); });
});
