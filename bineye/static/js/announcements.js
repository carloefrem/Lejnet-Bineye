// Announcements: live character counter for the message, and confirm before deleting.

const body = document.getElementById("body");
const counter = document.getElementById("body-count");
if (body && counter) {
  const max = Number(counter.dataset.max);
  function updateCount() {
    counter.textContent = body.value.length + " / " + max;
  }
  body.addEventListener("input", updateCount);
  updateCount();
}

document.querySelectorAll("form.js-confirm").forEach(function (form) {
  form.addEventListener("submit", function (event) {
    if (!window.confirm(form.dataset.confirm)) event.preventDefault();
  });
});
