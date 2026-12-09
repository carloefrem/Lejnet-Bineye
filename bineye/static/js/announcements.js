// Announcements: live character counter for the message, and confirm before deleting.
// The lift on the left: each notice is a floor. Pressing a floor (the brass panel, the arrows,
// the arrow keys or a notice in the list) folds the gate shut, the lift travels, and the gate
// opens on that notice. While writing a new notice, the draft shows inside the lift.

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

// Delete: ask right under the notice ("Delete this announcement?  Delete · Keep").
document.querySelectorAll("form.js-confirm").forEach(function (form) {
  form.addEventListener("submit", function (event) {
    if (form.dataset.sure === "1") return;
    event.preventDefault();
    const wrap = form.closest(".announcement-wrap");
    if (!wrap || !form.dataset.keep) {
      if (window.confirm(form.dataset.confirm)) { form.dataset.sure = "1"; form.submit(); }
      return;
    }
    if (wrap.querySelector(".an-ask")) return;
    const ask = document.createElement("div");
    ask.className = "an-ask";
    ask.setAttribute("role", "alertdialog");
    const text = document.createElement("span");
    text.textContent = form.dataset.confirm;
    const yes = document.createElement("button");
    yes.type = "button"; yes.className = "yes"; yes.textContent = form.dataset.delete;
    const no = document.createElement("button");
    no.type = "button"; no.className = "no"; no.textContent = form.dataset.keep;
    yes.addEventListener("click", function () { form.dataset.sure = "1"; form.submit(); });
    no.addEventListener("click", function () { ask.remove(); });
    ask.append(text, yes, no);
    wrap.appendChild(ask);
    no.focus();
  });
});

(function () {
  "use strict";
  const lift = document.getElementById("lift");
  const raw = document.getElementById("lift-data");
  if (!lift || !raw) return;
  const D = JSON.parse(raw.textContent);
  const n = D.items.length;
  const note = document.getElementById("lf-note");
  const display = document.getElementById("lf-display");
  const status = document.getElementById("lf-status");
  const ticks = lift.querySelectorAll(".tick");
  const buttons = lift.querySelectorAll(".lf-btn");
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let at = 0;            // the floor the lift is on
  let target = 0;        // where it is going
  let timer = null;
  let drafting = false;

  function angle(i) { return n > 1 ? -70 + i * (140 / (n - 1)) : 0; }
  ticks.forEach(function (tick, i) { tick.style.transform = "rotate(" + angle(i) + "deg)"; });

  function put(key, text) { const el = note.querySelector('[data-n="' + key + '"]'); if (el) el.textContent = text; }
  function showNotice(i) {
    put("kick", D.pinned[i] ? D.pinned_label : "");
    put("title", D.items[i]);
    put("body", D.bodies[i]);
    put("by", "— " + D.by[i] + ", " + D.dates[i]);
    note.querySelector(".pin").hidden = !D.pinned[i];
    note.classList.remove("draft");
  }
  function mark(i) {
    ticks.forEach(function (tick, k) { tick.classList.toggle("on", k === i); });
    buttons.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
    lift.style.setProperty("--needle", angle(i) + "deg");
    document.querySelectorAll(".an-item").forEach(function (item) { item.classList.toggle("on", Number(item.dataset.i) === i); });
  }
  function say(text) { if (status) status.textContent = text; }

  function ride(i) {
    if (!n) return;
    i = Math.max(0, Math.min(n - 1, i));
    if (i === target && !lift.classList.contains("moving") && !drafting) return;
    clearTimeout(timer);
    drafting = false;
    const down = i > at;
    target = i;
    mark(i);
    if (reduce) {
      at = i; showNotice(i); display.textContent = String(i + 1);
      say(D.status.replace("{n}", i + 1).replace("{of}", n));
      return;
    }
    lift.classList.add("moving");
    lift.classList.toggle("going-down", down);
    lift.classList.toggle("going-up", !down);
    display.textContent = down ? "▼" : "▲";
    say(D.going.replace("{n}", i + 1));
    timer = setTimeout(function () {
      at = i;
      showNotice(i);
      display.textContent = String(i + 1);
      lift.classList.remove("moving", "going-down", "going-up");
      say(D.status.replace("{n}", i + 1).replace("{of}", n));
    }, 1900);
  }

  buttons.forEach(function (b) { b.addEventListener("click", function () { ride(Number(b.dataset.go)); }); });
  lift.querySelectorAll("[data-move]").forEach(function (b) {
    b.addEventListener("click", function () { ride(target + Number(b.dataset.move)); });
  });
  document.querySelectorAll(".an-open").forEach(function (b) {
    b.addEventListener("click", function () { ride(Number(b.dataset.go)); });
  });
  document.addEventListener("keydown", function (event) {
    const tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowDown") { event.preventDefault(); ride(target + 1); }
    if (event.key === "ArrowUp") { event.preventDefault(); ride(target - 1); }
  });
  if (n) mark(0);

  // ---------- writing a new notice: the composer opens from the button, and the draft shows in the lift ----------
  const compose = document.getElementById("an-compose");
  const box = document.getElementById("new-ann");
  const title = document.getElementById("title");
  if (compose && box) {
    compose.hidden = false;
    function setOpen(open) {
      box.hidden = !open;
      compose.setAttribute("aria-expanded", open ? "true" : "false");
      compose.textContent = open ? compose.dataset.close : compose.dataset.open;
      compose.classList.toggle("open", open);
      if (open) { setTimeout(function () { title && title.focus(); }, 50); } else { endDraft(); }
    }
    function draft() {
      const t = title ? title.value.trim() : "", b = body ? body.value.trim() : "";
      if (!t && !b) { endDraft(); return; }
      clearTimeout(timer);
      lift.classList.remove("moving", "going-down", "going-up");
      drafting = true;
      note.classList.add("draft");
      note.querySelector(".pin").hidden = true;
      put("kick", D.draft);
      put("title", t || D.draft_title);
      put("body", b || D.draft_body);
      put("by", "— " + D.me + ", " + D.today);
      display.textContent = "✎";
      say(D.draft_status);
    }
    function endDraft() {
      if (!drafting) return;
      drafting = false;
      if (n) { showNotice(at); display.textContent = String(at + 1); say(D.status.replace("{n}", at + 1).replace("{of}", n)); }
      else { note.classList.remove("draft"); }
    }
    setOpen(box.hasAttribute("data-open"));
    compose.addEventListener("click", function () { setOpen(box.hidden); });
    [title, body].forEach(function (el) { if (el) el.addEventListener("input", draft); });
  }

  // ---------- the list: All / Pinned / Not pinned, and a search ----------
  const tools = document.getElementById("an-tools");
  if (tools) {
    tools.hidden = false;
    const q = document.getElementById("an-q");
    let f = "all";
    function filter() {
      const words = (q.value || "").trim().toLowerCase();
      document.querySelectorAll(".an-item").forEach(function (item) {
        const pinned = item.dataset.pinned === "1";
        const okF = f === "all" || (f === "pinned" ? pinned : !pinned);
        const okQ = !words || item.textContent.toLowerCase().indexOf(words) >= 0;
        item.hidden = !(okF && okQ);
      });
    }
    tools.querySelectorAll("[data-f]").forEach(function (b) {
      b.addEventListener("click", function () {
        f = b.dataset.f;
        tools.querySelectorAll("[data-f]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        filter();
      });
    });
    q.addEventListener("input", filter);
  }
})();
