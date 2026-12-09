// Building statement: load the month's numbers from /api/statement with fetch and fill the page.
// Changing the month (the arrows or the month field) reloads the numbers without a page refresh.
// The building's front on the left gets one sign per apartment: tap a window or a table row to
// highlight that apartment; committee members who record payments then get a button to its unpaid bills.

const statementForm = document.getElementById("statement-form");
if (statementForm) {
  const labels = JSON.parse(document.getElementById("statement-labels").textContent);
  const unitLabels = JSON.parse(document.getElementById("statement-units").textContent);
  const unitIds = JSON.parse(document.getElementById("statement-unit-ids").textContent);
  const idOf = {};
  unitLabels.forEach(function (label, i) { idOf[label] = unitIds[i]; });
  const period = statementForm.elements["period"];
  const status = document.getElementById("statement-status");
  const csvLink = document.getElementById("csv-link");
  const unitsBody = document.getElementById("units-body");
  const windows = document.querySelectorAll(".fc-win[data-unit]");
  const monthPlate = document.getElementById("fc-month");
  let selected = null;
  let lastUnits = [];

  function cell(tag, text, className) {
    const el = document.createElement(tag);
    el.textContent = text;                 // textContent, never innerHTML
    if (className) el.className = className;
    return el;
  }

  function monthName(value) {
    const parts = value.split("-");
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    try { return d.toLocaleDateString(labels.lang === "ar" ? "ar-LB" : "en-GB", { month: "long", year: "numeric" }); }
    catch (e) { return value; }
  }

  function select(unit) {
    selected = selected === unit ? null : unit;
    windows.forEach(function (w) { w.setAttribute("aria-pressed", w.dataset.unit === selected ? "true" : "false"); });
    if (unitsBody) {
      unitsBody.querySelectorAll("tr").forEach(function (tr) {
        const on = tr.dataset.unit === selected;
        tr.classList.toggle("on", on);
        const go = tr.querySelector(".st-go");
        if (go) go.hidden = !on;
      });
    }
  }
  windows.forEach(function (w) { w.addEventListener("click", function () { select(w.dataset.unit); }); });

  function showUnits(units, hasData) {
    lastUnits = units || [];
    const byLabel = {};
    lastUnits.forEach(function (row) { byLabel[row.unit] = row; });
    windows.forEach(function (w) {
      const row = byLabel[w.dataset.unit];
      const say = w.querySelector("[data-say]");
      const owes = row && Number(row.balance) > 0;
      w.classList.toggle("owes", Boolean(hasData && owes));
      w.classList.toggle("lit", Boolean(hasData && row && !owes));
      w.classList.toggle("quiet", !hasData);
      say.textContent = !row ? "" : !hasData ? labels.no_charges
        : owes ? labels.owes.replace("{amount}", "$" + row.balance) : labels.settled;
    });
    if (!unitsBody) return;
    unitsBody.replaceChildren();
    lastUnits.forEach(function (row) {
      const tr = document.createElement("tr");
      tr.dataset.unit = row.unit;
      tr.tabIndex = 0;
      const owes = Number(row.balance) > 0;
      const charged = Number(row.charged), paid = Number(row.paid);
      const pct = charged > 0 ? Math.min(100, Math.round(paid / charged * 100)) : (paid > 0 ? 100 : 0);
      const bar = document.createElement("span");
      bar.className = "rm-bar" + (charged > 0 && paid < charged ? " part" : "");
      const fill = document.createElement("span");
      fill.style.width = "0%";
      bar.appendChild(fill);
      requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = pct + "%"; }); });
      const barCell = document.createElement("td");
      barCell.className = "st-barcol";
      barCell.appendChild(bar);
      const last = document.createElement("td");
      last.className = "num st-bal";
      if (labels.pay_url && idOf[row.unit]) {
        const go = document.createElement("a");
        go.className = "st-go";
        go.href = labels.pay_url + "?unit=" + encodeURIComponent(idOf[row.unit]);
        go.textContent = owes ? labels.see_unpaid : labels.see_payments;
        go.hidden = row.unit !== selected;
        last.appendChild(go);
      }
      last.appendChild(cell("span", owes ? labels.due.replace("{amount}", row.balance) : labels.ok, "rm-chip " + (owes ? "due" : "ok")));
      tr.append(cell("th", row.unit, "st-unit"), cell("td", row.charged, "num"), cell("td", row.paid, "num rm-pay"), barCell, last);
      if (row.unit === selected) tr.classList.add("on");
      tr.addEventListener("click", function (event) { if (!event.target.closest("a")) select(row.unit); });
      tr.addEventListener("keydown", function (event) { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(row.unit); } });
      unitsBody.appendChild(tr);
    });
  }

  function show(data) {
    const hasData = Number(data.charged) > 0 || Number(data.collected) > 0;
    document.querySelectorAll("[data-key]").forEach(function (el) {
      const key = el.dataset.key;
      const value = data[key.replace(/_n$/, "")];
      if (key === "collection_rate") {
        el.textContent = value === null ? labels.none : value + "%";
      } else if (/_n$/.test(key)) {
        el.textContent = value;
      } else if (["charged", "collected", "outstanding"].includes(key)) {
        el.textContent = "$" + value;
      } else {
        el.textContent = value;
      }
    });
    document.getElementById("rate-bar").style.width = Math.min(data.collection_rate || 0, 100) + "%";

    const methods = document.getElementById("methods-body");
    methods.replaceChildren();
    data.by_method.forEach(function (row) {
      const li = document.createElement("li");
      li.append(document.createTextNode(labels.methods[row.method] + " "), cell("b", "$" + row.usd));
      methods.appendChild(li);
    });

    showUnits(data.units, hasData);
    if (monthPlate) monthPlate.textContent = monthName(period.value).toUpperCase();
    const panel = document.getElementById("units-panel");
    if (panel) panel.hidden = !hasData || !data.units;
    document.getElementById("stats").hidden = !hasData;
    document.getElementById("methods-panel").hidden = !hasData;
    if (hasData) {
      status.hidden = true;
    } else {
      status.textContent = labels.empty.replace("{month}", monthName(period.value));
      status.hidden = false;
    }
  }

  async function load() {
    if (!period.value) return;
    try {
      const data = await getJSON(statementForm.dataset.url + "?period=" + encodeURIComponent(period.value));
      show(data);
      if (csvLink) csvLink.href = csvLink.dataset.base + "?period=" + encodeURIComponent(period.value);
      history.replaceState(null, "", "?period=" + encodeURIComponent(period.value));
    } catch (error) {
      status.textContent = labels.error;
      status.hidden = false;
    }
  }

  statementForm.querySelectorAll("[data-step]").forEach(function (button) {
    button.addEventListener("click", function () {
      const parts = (period.value || "").split("-");
      if (parts.length !== 2) return;
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1 + Number(button.dataset.step), 1);
      period.value = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
      load();
    });
  });
  period.addEventListener("change", load);
  statementForm.addEventListener("submit", function (event) { event.preventDefault(); load(); });
  load();
}
