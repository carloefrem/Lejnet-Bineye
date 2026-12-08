// Building pages: copy buttons, the "+ Add a unit" tile, Save shown only once something changed,
// the unit filter, the Manage menu, and the edit / delete dialogs. Every form also works without JavaScript.
(function () {
  "use strict";

  // Copy the building code (or an invite link)
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const text = btn.dataset.copy;
      const done = function () {
        const was = btn.innerHTML;
        btn.textContent = "✓ " + (btn.dataset.copied || "Copied");
        setTimeout(function () { btn.innerHTML = was; }, 1400);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); else done();
    });
  });

  // Close a box (the "you're set up" card)
  document.querySelectorAll("[data-dismiss]").forEach(function (btn) {
    btn.addEventListener("click", function () { btn.closest("[data-dismiss-box]").remove(); });
  });

  // Save only shows once the value changed
  document.querySelectorAll("form[data-save-on-change]").forEach(function (form) {
    const field = form.querySelector("select, input:not([type=hidden])");
    const btn = form.querySelector("button[type=submit]");
    if (!field || !btn) return;
    const was = field.value;
    btn.hidden = true;
    field.addEventListener("change", function () { btn.hidden = field.value === was; });
  });

  // Submit as soon as a choice is made (move someone, give a role)
  document.querySelectorAll("form[data-auto-submit] select").forEach(function (sel) {
    const btn = sel.form.querySelector("button[type=submit]");
    if (btn) btn.hidden = true;
    sel.addEventListener("change", function () {
      if (!sel.value) return;
      const ask = sel.selectedOptions[0] && sel.selectedOptions[0].dataset.confirm;
      if (ask && !confirm(ask)) { sel.value = sel.dataset.was || ""; return; }
      sel.form.submit();
    });
    sel.dataset.was = sel.value;
  });

  // Ask before a form does something big
  document.querySelectorAll("form[data-confirm]").forEach(function (form) {
    form.addEventListener("submit", function (e) { if (!confirm(form.dataset.confirm)) e.preventDefault(); });
  });

  // "+ Add a unit": the form opens in place
  const addBtn = document.querySelector("[data-open-add]");
  const addForm = document.querySelector("form[data-add-unit]");
  if (addBtn && addForm && !addForm.querySelector(".field-error")) {
    addBtn.hidden = false;
    addForm.hidden = true;
    addBtn.addEventListener("click", function () {
      addForm.hidden = false;
      addBtn.hidden = true;
      const first = addForm.querySelector("input[name=label]");
      if (first) first.focus();
    });
  }

  // Find a unit
  const filter = document.querySelector("[data-filter-units]");
  if (filter) {
    filter.addEventListener("input", function () {
      const q = filter.value.trim().toLowerCase();
      document.querySelectorAll(".ug-u").forEach(function (tile) {
        tile.hidden = q !== "" && !tile.dataset.u.includes(q);
      });
      document.querySelectorAll(".ug-floor").forEach(function (fl) {
        fl.hidden = !fl.querySelector(".ug-u:not([hidden])");
      });
    });
  }

  // Manage menu on My buildings
  document.querySelectorAll(".bm-menu").forEach(function (menu) {
    const btn = menu.querySelector("button");
    const list = menu.querySelector(".bm-list");
    const show = function (on) {
      list.hidden = !on;
      btn.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) list.querySelector("button").focus();
    };
    btn.addEventListener("click", function (e) { e.stopPropagation(); show(list.hidden); });
    document.addEventListener("click", function () { show(false); });
    menu.addEventListener("keydown", function (e) { if (e.key === "Escape") { show(false); btn.focus(); } });
  });

  // Dialogs: edit details, delete building
  const open = function (id) {
    const d = document.getElementById(id);
    if (!d || !d.showModal) return;
    d.showModal();
    const first = d.querySelector("input:not([type=hidden])");
    if (first) setTimeout(function () { first.focus(); if (first.select) first.select(); }, 50);
  };
  document.querySelectorAll("[data-dialog]").forEach(function (btn) {
    btn.addEventListener("click", function () { open(btn.dataset.dialog); });
  });
  document.querySelectorAll("dialog.bm-dlg").forEach(function (d) {
    d.querySelectorAll("[data-close]").forEach(function (b) { b.addEventListener("click", function () { d.close(); }); });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    d.querySelectorAll("[data-swap]").forEach(function (b) {
      b.addEventListener("click", function () { d.close(); open(b.dataset.swap); });
    });
  });

  // Delete: the button wakes up once the building code is typed right
  document.querySelectorAll("form[data-code-check]").forEach(function (form) {
    const want = form.dataset.codeCheck;
    const input = form.querySelector("[name=code]");
    const del = form.querySelector(".del");
    del.disabled = true;
    input.addEventListener("input", function () {
      let v = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (v.length > 3) v = v.slice(0, 3) + "-" + v.slice(3, 6);
      input.value = v;
      const ok = v === want;
      del.disabled = !ok;
      input.classList.toggle("ok", ok);
    });
  });
})();
