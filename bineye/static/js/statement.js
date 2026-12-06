// Building statement: load the month's numbers from /api/statement with fetch
// and fill the page. Changing the month reloads the numbers without a page refresh.

const statementForm = document.getElementById("statement-form");
if (statementForm) {
  const labels = JSON.parse(document.getElementById("statement-labels").textContent);
  const period = statementForm.elements["period"];
  const status = document.getElementById("statement-status");
  const csvLink = document.getElementById("csv-link");

  function cell(tag, text, className) {
    const el = document.createElement(tag);
    el.textContent = text;                 // textContent, never innerHTML
    if (className) el.className = className;
    return el;
  }

  function show(data) {
    document.querySelectorAll("#stats [data-key]").forEach(function (el) {
      const value = data[el.dataset.key];
      if (el.dataset.key === "collection_rate") {
        el.textContent = value === null ? labels.none : value + "%";
      } else if (["charged", "collected", "outstanding"].includes(el.dataset.key)) {
        el.textContent = "$" + value;
      } else {
        el.textContent = value;
      }
    });
    document.getElementById("rate-bar").style.width = Math.min(data.collection_rate || 0, 100) + "%";

    const methods = document.getElementById("methods-body");
    methods.replaceChildren();
    data.by_method.forEach(function (row) {
      const tr = document.createElement("tr");
      tr.append(cell("th", labels.methods[row.method]), cell("td", row.usd, "num"));
      methods.appendChild(tr);
    });

    const units = document.getElementById("units-body");
    if (units && data.units) {
      units.replaceChildren();
      data.units.forEach(function (row) {
        const tr = document.createElement("tr");
        const owes = Number(row.balance) > 0;
        tr.append(cell("th", row.unit), cell("td", row.charged, "num"), cell("td", row.paid, "num"),
                  cell("td", row.balance, owes ? "num owes" : "num"));
        units.appendChild(tr);
      });
      document.getElementById("units-panel").hidden = false;
    }
    document.getElementById("stats").hidden = false;
    document.getElementById("methods-panel").hidden = false;
    status.hidden = true;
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

  period.addEventListener("change", load);
  statementForm.addEventListener("submit", function (event) { event.preventDefault(); load(); });
  load();
}
