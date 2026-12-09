// Fees page (the building's bills): while the treasurer types, work out what each apartment pays,
// fill in the table under the form, and drop an envelope with that amount in each apartment's mailbox.
// The "Add a bill" chips show a bill card that is hidden until the building has that bill.
// Charges page: ask before deleting a charge.

const billsForm = document.getElementById("bills-form");
if (billsForm) {
  const data = JSON.parse(document.getElementById("bills-data").textContent);
  const T = data.text;
  const table = document.getElementById("bills-table");
  const boxes = document.querySelectorAll(".mb-box[data-unit]");
  const mailTotal = document.getElementById("mb-total");
  const addBar = billsForm.querySelector(".bl-add");
  let timer = null;

  billsForm.classList.add("js");          // cards marked data-off are hidden from here on
  addBar.hidden = false;

  // "12.5" -> 1250 cents; empty or invalid -> 0
  function cents(value) {
    const n = parseFloat(String(value || "").replace(/,/g, ""));
    return isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
  }
  function usd(c) { return "$" + (c / 100).toFixed(2); }
  function val(name) { const el = billsForm.elements[name]; return el ? el.value : ""; }

  function livedUnits() {
    const on = new Set(Array.from(billsForm.querySelectorAll('[name="lived"]:checked')).map(function (el) { return Number(el.value); }));
    return data.units.filter(function (u) { return on.has(u.id); });
  }

  // Every bill as it is typed now: {name, kind, amount (cents) or prices {amps: cents}}
  function currentBills() {
    const bills = [];
    const prices = {};
    billsForm.querySelectorAll('input[name^="gen_"]').forEach(function (el) {
      const c = cents(el.value);
      if (c) prices[Number(el.name.slice(4))] = c;
    });
    const newAmp = parseInt(val("new_amp"), 10);
    if (newAmp > 0 && cents(val("new_amp_price"))) prices[newAmp] = cents(val("new_amp_price"));
    if (Object.keys(prices).length) bills.push({ name: T["cat.generator"], kind: "tier", prices: prices });

    billsForm.querySelectorAll(".bl-card[data-bill]").forEach(function (card) {
      const key = card.dataset.bill;
      if (key === "generator" || card.hasAttribute("data-off")) return;
      const amountInput = card.querySelector(".bl-money input");
      const c = cents(amountInput && amountInput.value);
      if (!c) return;
      const nameInput = card.querySelector(".bl-name");
      const name = (nameInput && nameInput.value.trim()) || card.querySelector(".bl-nm b").textContent;
      bills.push({ name: name, kind: "equal", amount: c, card: card });
    });
    data.older.forEach(function (f) { bills.push({ name: f.name, kind: f.split, amount: cents(f.amount) }); });
    return bills;
  }

  // {unit id: cents} for one bill, only for the apartments that are lived in
  function shares(bill, units) {
    const out = {};
    if (bill.kind === "tier") {
      units.forEach(function (u) { if (u.amps > 0 && bill.prices[u.amps]) out[u.id] = bill.prices[u.amps]; });
    } else if (bill.kind === "fixed") {
      units.forEach(function (u) { out[u.id] = bill.amount; });
    } else if (bill.kind === "ampere") {
      units.forEach(function (u) { if (u.amps > 0) out[u.id] = bill.amount * u.amps; });
    } else if (units.length) {
      const base = Math.floor(bill.amount / units.length);
      let extra = bill.amount - base * units.length;      // leftover cents go to the first apartments
      units.forEach(function (u) { out[u.id] = base + (extra-- > 0 ? 1 : 0); });
    }
    return out;
  }

  function cell(tag, text, cls) {
    const el = document.createElement(tag);
    el.textContent = text;                 // textContent: never inject HTML
    if (cls) el.className = cls;
    return el;
  }

  function update() {
    const units = livedUnits();
    const livedIds = new Set(units.map(function (u) { return u.id; }));
    const bills = currentBills();
    const per = bills.map(function (b) { return shares(b, units); });
    const totals = {};
    data.units.forEach(function (u) {
      totals[u.id] = per.reduce(function (sum, s) { return sum + (s[u.id] || 0); }, 0);
    });
    const grand = Object.values(totals).reduce(function (a, c) { return a + c; }, 0);

    // the line under each bill: "$100.00 ÷ 4 apartments = $25.00 each"
    billsForm.querySelectorAll(".bl-card [data-eq]").forEach(function (line) { line.textContent = ""; });
    bills.forEach(function (b, i) {
      if (!b.card) return;
      const line = b.card.querySelector("[data-eq]");
      const one = Object.values(per[i])[0];
      if (!units.length) line.textContent = T.no_one;
      else line.textContent = (units.length === 1 ? T.split_one : T.split_many)
        .replace("{total}", usd(b.amount)).replace("{n}", units.length).replace("{each}", usd(one));
    });

    // the table
    const headRow = document.createElement("tr");
    headRow.appendChild(cell("th", T.apartment));
    bills.forEach(function (b) { headRow.appendChild(cell("th", b.name, "num")); });
    headRow.appendChild(cell("th", T.total, "num"));
    headRow.querySelectorAll("th").forEach(function (th) { th.scope = "col"; });
    table.tHead.replaceChildren(headRow);
    const rows = data.units.map(function (u) {
      const tr = document.createElement("tr");
      const th = cell("th", u.label + " ");
      th.scope = "row";
      const amps = cell("small", u.amps + "A");
      amps.dir = "ltr";
      th.appendChild(amps);
      tr.appendChild(th);
      if (!livedIds.has(u.id)) {
        tr.className = "off";
        const td = cell("td", T.empty, "num em");
        td.colSpan = Math.max(bills.length, 1);
        tr.appendChild(td);
      } else {
        if (!bills.length) tr.appendChild(cell("td", "–", "num"));
        per.forEach(function (s) { const td = cell("td", s[u.id] ? usd(s[u.id]) : "–", "num"); td.dir = "ltr"; tr.appendChild(td); });
      }
      const tot = cell("td", usd(totals[u.id]), "num tot");
      tot.dir = "ltr";
      tr.appendChild(tot);
      return tr;
    });
    table.tBodies[0].replaceChildren.apply(table.tBodies[0], rows);
    const footRow = document.createElement("tr");
    const label = cell("th", T.total);
    label.scope = "row";
    label.colSpan = Math.max(bills.length, 1) + 1;
    footRow.appendChild(label);
    const sum = cell("td", usd(grand), "num tot");
    sum.dir = "ltr";
    footRow.appendChild(sum);
    table.tFoot.replaceChildren(footRow);

    // the mailboxes
    boxes.forEach(function (box, i) {
      const id = Number(box.dataset.unit);
      const amt = totals[id] || 0;
      box.querySelector("[data-amt]").textContent = amt ? usd(amt) : "";
      box.style.setProperty("--d", (i * 40) + "ms");
      box.classList.toggle("mail", amt > 0);
      box.classList.toggle("empty", !livedIds.has(id));
    });
    if (mailTotal) mailTotal.textContent = grand ? mailTotal.dataset.sum.replace("{amount}", usd(grand)) : mailTotal.dataset.idle;

    // only offer the bills that aren't on the page yet
    addBar.querySelectorAll("[data-add]").forEach(function (chip) {
      const card = billsForm.querySelector('.bl-card[data-bill="' + chip.dataset.add + '"]');
      chip.hidden = !card || !card.hasAttribute("data-off");
    });
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(update, 150);       // wait until the user stops typing
  }

  addBar.addEventListener("click", function (event) {
    const chip = event.target.closest("[data-add]");
    if (!chip) return;
    const card = billsForm.querySelector('.bl-card[data-bill="' + chip.dataset.add + '"]');
    card.removeAttribute("data-off");
    card.dataset.new = "1";
    update();
    const first = card.querySelector(".bl-name") || card.querySelector(".bl-money input");
    if (first) first.focus();
  });

  // "Remove" on a bill that was only just added (never saved): just hide it again, nothing to save.
  billsForm.addEventListener("click", function (event) {
    const button = event.target.closest(".bl-x");
    if (!button) return;
    const card = button.closest(".bl-card");
    if (!card.dataset.new) return;
    event.preventDefault();
    card.querySelectorAll("input").forEach(function (el) { el.value = ""; });
    card.setAttribute("data-off", "");
    delete card.dataset.new;
    update();
    const chip = addBar.querySelector('[data-add="' + card.dataset.bill + '"]');
    if (chip) chip.focus();
  });

  billsForm.addEventListener("input", schedule);
  billsForm.addEventListener("change", update);
  update();
}

document.querySelectorAll("form.js-confirm").forEach(function (form) {
  form.addEventListener("submit", function (event) {
    if (!window.confirm(form.dataset.confirm)) event.preventDefault();
  });
});
