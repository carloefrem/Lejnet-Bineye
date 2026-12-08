// binaCom. – shared browser code (loaded on every page).
"use strict";

// Helper used by later steps: fetch JSON and throw on HTTP errors
// (fetch does NOT reject on 404/500 by itself).
async function getJSON(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  return await response.json();
}

(function () {
  const $ = (q, r = document) => r.querySelector(q);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- Messages: they slide in, and leave on their own (or when clicked) ----------
  document.querySelectorAll(".flash").forEach(function (flash, i) {
    const go = () => { flash.classList.add("gone"); setTimeout(() => flash.remove(), 600); };
    const timer = setTimeout(go, 6000 + i * 600);
    flash.addEventListener("click", () => { clearTimeout(timer); go(); });
  });

  // ---------- Page change: green shutters close, the next page opens behind them ----------
  const shut = $("#shut"), root = document.documentElement;
  let leaving = false;
  function openShutters() {
    if (!root.classList.contains("shut-in")) return;
    shut.classList.add("on", "closed");          // stay closed while the instant-close rule is lifted
    root.classList.remove("shut-in");
    void shut.offsetWidth;
    requestAnimationFrame(() => {
      shut.classList.remove("closed");           // the two leaves swing open
      setTimeout(() => shut.classList.remove("on"), 560);
    });
  }
  function goThrough(href) {
    if (leaving) return;
    leaving = true;
    closeChat();
    shut.classList.add("on");
    void shut.offsetWidth;
    shut.classList.add("closed");
    setTimeout(() => {          // leave as soon as the leaves meet
      try { sessionStorage.setItem("bc-shut", "1"); } catch (e) { /* private mode: no shutters on arrival */ }
      location.href = href;
    }, 470);
  }
  // Draw the leaves once, invisibly, when the page is idle: the first swing then runs at full frame rate.
  function warm() {
    if (leaving || shut.classList.contains("on") || root.classList.contains("shut-in")) return setTimeout(warm, 900);
    shut.classList.add("warm", "closed");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!leaving) shut.classList.remove("closed");
      requestAnimationFrame(() => shut.classList.remove("warm"));
    }));
  }
  if (!calm.matches) (window.requestIdleCallback || (f => setTimeout(f, 600)))(() => setTimeout(warm, 300));
  document.addEventListener("click", function (e) {
    const a = e.target.closest("a[data-go]");
    if (!a || calm.matches || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== "_self") return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
    e.preventDefault();
    goThrough(url.href);
  });
  // Coming back with the Back button: the old page may be restored as it was left, shutters closed.
  addEventListener("pageshow", function (e) {
    if (e.persisted) { shut.classList.remove("on", "closed"); root.classList.remove("shut-in"); leaving = false; }
  });
  // The home page opens them itself once its street is painted; every other page as soon as it is here.
  if (!document.getElementById("hero")) openShutters();
  setTimeout(openShutters, 2500);   // never leave anyone behind closed shutters

  // ---------- Ask binaCom: prepared answers, matched by keywords ----------
  const chat = $("#chat"), ask = $("#ask"), log = $("#log"), form = $("#chatf"), input = $("#q");
  const data = JSON.parse($("#chat-data").textContent);
  const asked = new Set();
  function closeChat() { chat.classList.remove("on"); ask.setAttribute("aria-expanded", "false"); }
  function scrollDown() { log.scrollTop = log.scrollHeight; }
  function say(text, me) {
    const p = document.createElement("p");
    p.className = "msg" + (me ? " me" : "");
    p.textContent = text;
    log.appendChild(p);
    scrollDown();
    return p;
  }
  function suggest() {
    log.querySelectorAll(".sugg").forEach(s => s.remove());
    const left = data.items.map((it, i) => i).filter(i => !asked.has(i)).slice(0, 3);
    if (!left.length) return;
    const box = document.createElement("div");
    box.className = "sugg";
    left.forEach(i => {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.q = i; b.textContent = data.items[i].q;
      box.appendChild(b);
    });
    log.appendChild(box);
    scrollDown();
  }
  const clean = s => s.toLowerCase().replace(/[؟?!.,،:;"'’()]/g, " ").replace(/\s+/g, " ").trim();
  function match(question) {
    const q = clean(question);
    let best = -1, score = 0;
    data.items.forEach((it, i) => {
      if (clean(it.q) === q) { best = i; score = 99; return; }
      const s = it.k.split(",").reduce((n, k) => n + (k.trim() && q.includes(clean(k)) ? 1 : 0), 0);
      if (s > score) { score = s; best = i; }
    });
    return best;
  }
  function answer(question, i) {
    say(question, true);
    log.querySelectorAll(".sugg").forEach(s => s.remove());
    const dots = document.createElement("p");
    dots.className = "msg dots";
    dots.setAttribute("aria-hidden", "true");
    dots.innerHTML = "<i></i><i></i><i></i>";
    log.appendChild(dots);
    scrollDown();
    setTimeout(() => {
      dots.remove();
      if (i < 0) { say(data.fallback); suggest(); return; }
      asked.add(i);
      const item = data.items[i], p = say(item.a);
      if (item.href) {
        const a = document.createElement("a");
        a.href = item.href; a.textContent = item.go + " →"; a.setAttribute("data-go", "");
        p.appendChild(document.createElement("br"));
        p.appendChild(a);
      }
      suggest();
    }, calm.matches ? 0 : 650);
  }
  ask.addEventListener("click", () => {
    const on = !chat.classList.contains("on");
    chat.classList.toggle("on", on);
    ask.setAttribute("aria-expanded", on);
    if (on) setTimeout(() => input.focus({ preventScroll: true }), 300);
  });
  $("#chatx").addEventListener("click", () => { closeChat(); ask.focus(); });
  log.addEventListener("click", e => {
    const b = e.target.closest(".sugg button");
    if (b) answer(b.textContent, +b.dataset.q);
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    input.value = "";
    answer(q, match(q));
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && chat.classList.contains("on")) { closeChat(); ask.focus(); }
  });

  window.binacom = { openShutters, closeChat };
})();
