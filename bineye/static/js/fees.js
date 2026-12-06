// Fees page: change the amount label with the split method, and show a live
// preview of what each unit will pay (fetched from /fees/preview as JSON).
// Charges page: ask before deleting a charge.

const feeForm = document.getElementById("fee-form");
if (feeForm) {
  const split = feeForm.elements["split"];
  const amount = feeForm.elements["amount_usd"];
  const label = document.getElementById("amount-label");
  const preview = document.getElementById("fee-preview");
  const body = preview.querySelector("tbody");
  const total = preview.querySelector("tfoot td");
  let timer = null;

  function updateLabel() {
    label.textContent = label.dataset[split.value];
  }

  async function updatePreview() {
    const value = amount.value.trim();
    if (!value) {
      preview.hidden = true;
      return;
    }
    const params = new URLSearchParams({ split: split.value, amount: value });
    try {
      const data = await getJSON(feeForm.dataset.previewUrl + "?" + params);
      body.replaceChildren();
      data.rows.forEach(function (row) {
        const tr = document.createElement("tr");
        [row.unit, row.amperes + "A", row.amount].forEach(function (text, i) {
          const cell = document.createElement(i === 0 ? "th" : "td");
          cell.textContent = text;            // textContent: never inject HTML
          if (i === 2) cell.className = "num";
          tr.appendChild(cell);
        });
        body.appendChild(tr);
      });
      total.textContent = "$" + data.total;
      preview.hidden = false;
    } catch (error) {
      preview.hidden = true;                // invalid amount: the server says 400
    }
  }

  function schedulePreview() {
    clearTimeout(timer);
    timer = setTimeout(updatePreview, 300);  // wait until the user stops typing
  }

  split.addEventListener("change", function () { updateLabel(); updatePreview(); });
  amount.addEventListener("input", schedulePreview);
  updateLabel();
  updatePreview();
}

document.querySelectorAll("form.js-confirm").forEach(function (form) {
  form.addEventListener("submit", function (event) {
    if (!window.confirm(form.dataset.confirm)) event.preventDefault();
  });
});
