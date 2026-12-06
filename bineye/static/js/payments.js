// Payments: show the exchange-rate field only for LBP, pick the currency that
// matches cash methods, and preview the USD value while typing.

const paymentForm = document.getElementById("payment-form");
if (paymentForm) {
  const currency = paymentForm.elements["currency"];
  const method = paymentForm.elements["method"];
  const amount = paymentForm.elements["amount"];
  const rate = paymentForm.elements["rate_lbp"];
  const preview = document.getElementById("usd-preview");
  const lbpOnly = paymentForm.querySelectorAll(".js-lbp-only");

  function toNumber(text) {
    return Number(String(text).replace(/,/g, ""));
  }

  function update() {
    const isLbp = currency.value === "LBP";
    lbpOnly.forEach(function (el) { el.hidden = !isLbp; });
    rate.required = isLbp;
    const a = toNumber(amount.value);
    const r = toNumber(rate.value);
    preview.textContent = isLbp && a > 0 && r > 0 ? "≈ $" + (a / r).toFixed(2) : "";
  }

  method.addEventListener("change", function () {
    if (method.value === "cash_usd") currency.value = "USD";
    if (method.value === "cash_lbp") currency.value = "LBP";
    update();
  });
  [currency, amount, rate].forEach(function (el) { el.addEventListener("input", update); });
  update();
}

document.querySelectorAll(".js-print").forEach(function (button) {
  button.addEventListener("click", function () { window.print(); });
});
