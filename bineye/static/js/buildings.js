// Building page: filter the units table as you type, and make the unit
// field required only for roles that belong to a unit (owner, tenant).

document.querySelectorAll("[data-filter-table]").forEach(function (input) {
  const table = document.getElementById(input.dataset.filterTable);
  if (!table) return;
  input.addEventListener("input", function () {
    const needle = input.value.trim().toLowerCase();
    table.querySelectorAll("tbody tr").forEach(function (row) {
      row.hidden = needle !== "" && !row.textContent.toLowerCase().includes(needle);
    });
  });
});

const roleSelect = document.querySelector("[data-unit-roles]");
if (roleSelect) {
  const unitSelect = document.getElementById("unit_id");
  const unitRoles = roleSelect.dataset.unitRoles.split(" ");
  function syncUnit() {
    unitSelect.required = unitRoles.includes(roleSelect.value);
  }
  roleSelect.addEventListener("change", syncUnit);
  syncUnit();
}
