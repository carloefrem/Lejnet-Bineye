// Fees page: change the amount label with the split method, and show a live
// preview of what each unit will pay (fetched from /fees/preview as JSON):
// an envelope drops into each apartment's mailbox, and the table under the form fills in.
// Charges page: ask before deleting a charge.

const feeForm = document.getElementById("fee-form");
if (feeForm) {
  const splitInputs = Array.from(feeForm.querySelectorAll('[name="split"]'));
  const amount = feeForm.elements["amount_usd"];
  const label = document.getElementById("amount-label");
  const preview = document.getElementById("fee-preview");
  const body = preview.querySelector("tbody");
  const total = preview.querySelector("tfoot td");
  const boxes = document.querySelectorAll(".mb-box[data-unit]");
  const mailTotal = document.getElementById("mb-total");
  let timer = null;

  function splitValue() {
    const picked = splitInputs.find(function (el) { return el.type !== "radio" || el.checked; });
    return picked ? picked.value : "equal";
  }

  function updateLabel() {
    label.textContent = label.dataset[splitValue()];
  }

  function clearMail() {
    boxes.forEach(function (box) { box.classList.remove("mail"); box.querySelector("[data-amt]").textContent = ""; });
    if (mailTotal) mailTotal.textContent = mailTotal.dataset.idle;
  }

  async function updatePreview() {
    const value = amount.value.trim();
    if (!value) {
      preview.hidden = true;
      clearMail();
      return;
    }
    const params = new URLSearchParams({ split: splitValue(), amount: value });
    try {
      const data = await getJSON(feeForm.dataset.previewUrl + "?" + params);
      body.replaceChildren();
      const byUnit = {};
      data.rows.forEach(function (row) {
        byUnit[row.unit] = row.amount;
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
      boxes.forEach(function (box, i) {
        const amt = byUnit[box.dataset.unit];
        const has = amt !== undefined && Number(amt) > 0;
        box.querySelector("[data-amt]").textContent = has ? "$" + amt : "";
        box.style.setProperty("--d", (i * 40) + "ms");
        box.classList.toggle("mail", has);
      });
      if (mailTotal) mailTotal.textContent = mailTotal.dataset.sum.replace("{amount}", "$" + data.total);
    } catch (error) {
      preview.hidden = true;                // invalid amount: the server says 400
      clearMail();
    }
  }

  function schedulePreview() {
    clearTimeout(timer);
    timer = setTimeout(updatePreview, 300);  // wait until the user stops typing
  }

  splitInputs.forEach(function (el) {
    el.addEventListener("change", function () { updateLabel(); updatePreview(); });
  });
  amount.addEventListener("input", schedulePreview);
  updateLabel();
  updatePreview();
}

document.querySelectorAll("form.js-confirm").forEach(function (form) {
  form.addEventListener("submit", function (event) {
    if (!window.confirm(form.dataset.confirm)) event.preventDefault();
  });
});
