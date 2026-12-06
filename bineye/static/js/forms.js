// Forms: show/hide password, and quick checks before sending.
// The server checks everything again; this only saves a round trip.

document.querySelectorAll(".js-toggle-password").forEach(function (button) {
  const input = document.getElementById(button.getAttribute("aria-controls"));
  button.addEventListener("click", function () {
    const hidden = input.type === "password";
    input.type = hidden ? "text" : "password";
    button.textContent = hidden ? button.dataset.hide : button.dataset.show;
  });
});

const RULES = {
  phone: /^(?:\+961|00961|961)?0?[1-9]\d{6,7}$/,
  password: /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/,
};

document.querySelectorAll("form.js-validate").forEach(function (form) {
  form.addEventListener("submit", function (event) {
    let firstBad = null;
    form.querySelectorAll("input").forEach(function (input) {
      let ok = input.checkValidity();
      const rule = RULES[input.dataset.rule];
      if (ok && rule) {
        ok = rule.test(input.value.replace(/[\s\-().]/g, ""));
      }
      if (ok && input.dataset.match) {
        ok = input.value === form.elements[input.dataset.match].value;
      }
      input.setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok && !firstBad) firstBad = input;
    });
    if (firstBad) {
      event.preventDefault();
      firstBad.focus();
    }
  });
});
