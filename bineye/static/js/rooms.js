// binaCom. — the building's illustrated pages ("rooms"). Every part below only runs when its page is open.
// Text always goes in with textContent, never innerHTML.
(function () {
  "use strict";

  // ---------- each illustration is drawn on a 540 × 720 stage: scale it to fit its frame ----------
  function fit(scene) {
    const stage = scene.querySelector(".rm-stage");
    if (!stage) return;
    const w = scene.clientWidth, h = scene.clientHeight;
    if (w && h) stage.style.setProperty("--fit", Math.min(w / 540, h / 720).toFixed(4));
  }
  const scenes = document.querySelectorAll(".rm-scene");
  scenes.forEach(fit);
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(entries => entries.forEach(e => fit(e.target)));
    scenes.forEach(s => ro.observe(s));
  } else {
    window.addEventListener("resize", () => scenes.forEach(fit));
  }
})();

// Neighbours: show one group of sections at a time (Ringing the bell, Apartments, Residents, Add, Code, Roles).
// Links to #p-new, #p-roles, #person-12 … open the tab that holds them.
(function () {
  "use strict";
  const nav = document.getElementById("nb-tabs");
  if (!nav) return;
  const tabs = Array.from(nav.querySelectorAll("[data-tab]")).filter(function (b) {
    const ids = b.dataset.sections.split(" ");
    const ok = ids.some(function (id) { return document.getElementById(id); });
    if (!ok) b.remove();
    return ok;
  });
  if (tabs.length < 2) return;
  const all = [];
  tabs.forEach(function (b) {
    b.setAttribute("aria-pressed", "false");
    b.dataset.sections.split(" ").forEach(function (id) { const el = document.getElementById(id); if (el) all.push(el); });
  });
  function open(tab, focus) {
    const button = tabs.find(function (b) { return b.dataset.tab === tab; }) || tabs[0];
    const ids = button.dataset.sections.split(" ");
    all.forEach(function (el) { el.hidden = ids.indexOf(el.id) < 0; });
    tabs.forEach(function (b) { b.setAttribute("aria-pressed", b === button ? "true" : "false"); });
    // a column with nothing to show takes no room
    document.querySelectorAll(".nb-col").forEach(function (col) {
      col.hidden = !Array.from(col.children).some(function (el) { return el.matches(".nb-p") && !el.hidden; });
    });
    if (focus) button.focus();
  }
  function tabFor(el) {
    const section = el && el.closest(".nb-p");
    if (!section) return null;
    const b = tabs.find(function (x) { return x.dataset.sections.split(" ").indexOf(section.id) >= 0; });
    return b ? b.dataset.tab : null;
  }
  function fromHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    const tab = tabFor(el);
    if (!tab) return false;
    open(tab);
    setTimeout(function () { el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 30);
    return true;
  }
  tabs.forEach(function (b, i) {
    b.addEventListener("click", function () { open(b.dataset.tab); });
    b.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const rtl = document.documentElement.dir === "rtl";
      const step = (e.key === "ArrowRight") !== rtl ? 1 : -1;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      open(next.dataset.tab, true);
    });
  });
  // Links inside the page (e.g. from the intercom or "add someone to 3B") switch tabs too.
  document.addEventListener("click", function (e) {
    const a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || a.pathname !== location.pathname) return;
    const el = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    const tab = tabFor(el);
    if (tab) { open(tab); }
  });
  window.addEventListener("hashchange", fromHash);
  nav.hidden = false;
  if (!fromHash()) open(nav.dataset.start);
})();
