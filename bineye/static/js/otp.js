// binaCom. – confirming a phone number with a 6-digit code (sent by WhatsApp or SMS, see bineye/phone.py).
//   bcOtp({ purpose: "signup", phone })  before an account is created (register page, door.js)
//   bcOtp({ purpose: "verify" })          an existing account confirms its number once ("Confirm your number" card)
// Resolves true when the number is confirmed, false when the window is closed, "error" when no code could be sent.
"use strict";

(function () {
  const S = (() => { try { return JSON.parse(document.getElementById("otp-data").textContent); } catch (e) { return {}; } })();
  const ICON = {
    wa: '<path d="M10 2.5a7.5 7.5 0 0 0-6.4 11.4L2.6 17.4l3.6-.9A7.5 7.5 0 1 0 10 2.5Z"/><path d="M7.4 6.8c.2-.4.5-.4.7-.4h.5c.2 0 .4.1.5.4l.6 1.5c0 .2 0 .4-.1.5l-.5.6c.6 1.1 1.4 1.9 2.5 2.5l.6-.6c.2-.1.4-.2.6-.1l1.4.7c.2.1.3.3.3.5v.5c0 .3-.2.6-.5.8-.6.3-1.5.4-2.8-.2a8 8 0 0 1-3.7-3.6c-.6-1.3-.4-2.2-.1-2.6Z" fill="currentColor" stroke="none"/>',
    check: '<path d="m4.5 10.5 3.5 3.5 7.5-8"/>',
    x: '<path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/>',
  };
  const ic = (n, sz) => `<svg aria-hidden="true" width="${sz}" height="${sz}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  async function post(url, body) {
    try {
      const r = await fetch(url, {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": S.csrf || "" },
        body: JSON.stringify(body),
      });
      const j = await r.json().catch(() => ({}));
      return Object.assign({ ok: r.ok }, j);
    } catch (e) {
      return { ok: false, error: S.failed };
    }
  }

  window.bcOtp = function (opts) {
    const purpose = opts.purpose || "signup";
    const ask = { purpose: purpose, phone: opts.phone || "" };
    return new Promise(async resolve => {
      const first = await post("/phone/send", ask);
      if (!first.ok && !first.wait) { resolve("error"); return; }
      let tick, sentAt = Date.now(), wait = first.wait || 30;
      const wrap = document.createElement("div");
      wrap.className = "bc-otp";
      wrap.setAttribute("role", "dialog");
      wrap.setAttribute("aria-modal", "true");
      wrap.setAttribute("aria-labelledby", "otp-t");
      wrap.innerHTML = `<div class="oc"><button class="ox" type="button" aria-label="${esc(S.close)}">${ic("x", 16)}</button>
<div class="op">${ic("wa", 26)}</div><h2 id="otp-t">${esc(S.title)}</h2>
<p>${esc(S.sent).replace("{phone}", `<b dir="ltr">${esc(first.phone || "")}</b>`)}</p>
<div class="ob" dir="ltr">${[0, 1, 2, 3, 4, 5].map(i => `<input inputmode="numeric" autocomplete="${i ? "off" : "one-time-code"}" maxlength="6" aria-label="${esc(S.digit.replace("{n}", i + 1))}">`).join("")}</div>
<p class="om" role="status">${first.ok ? "" : esc(first.error || "")}</p>
<div class="or"><button type="button" data-re disabled>${esc(S.again)}</button><button type="button" data-ch>${esc(S.wrong_number)}</button></div>
<span class="od" hidden>${esc(S.dev)} <b dir="ltr"></b></span></div>`;
      document.body.appendChild(wrap);
      const boxes = [...wrap.querySelectorAll(".ob input")], msg = wrap.querySelector(".om"), re = wrap.querySelector("[data-re]");
      const dev = code => { const d = wrap.querySelector(".od"); d.hidden = !code; d.querySelector("b").textContent = code || ""; };
      dev(first.dev_code);
      const timer = () => {
        clearInterval(tick);
        tick = setInterval(() => {
          const left = wait - Math.floor((Date.now() - sentAt) / 1000);
          if (left <= 0) { re.disabled = false; re.textContent = S.again; clearInterval(tick); }
          else { re.disabled = true; re.textContent = S.again_in.replace("{s}", left); }
        }, 250);
      };
      let done = false;
      const close = ok => {
        if (done) return;
        done = true; clearInterval(tick); wrap.remove();
        document.removeEventListener("keydown", onKey);
        resolve(ok);
      };
      const onKey = e => { if (e.key === "Escape") close(false); };
      document.addEventListener("keydown", onKey);
      let checking = false;
      const check = async () => {
        const v = boxes.map(b => b.value).join("");
        if (v.length < 6 || checking) return;
        checking = true;
        const r = await post("/phone/check", Object.assign({ code: v }, ask));
        checking = false;
        if (r.ok) {
          clearInterval(tick);
          const card = wrap.querySelector(".oc");
          card.classList.add("odn");
          card.innerHTML = `<div class="op">${ic("check", 26)}</div><h2>${esc(S.done)}</h2><p>${esc(S.done_text).replace("{phone}", `<b dir="ltr">${esc(first.phone || "")}</b>`)}</p>`;
          setTimeout(() => close(true), 1100);
          return;
        }
        const bx = wrap.querySelector(".ob");
        bx.classList.remove("bad"); void bx.offsetWidth; bx.classList.add("bad");
        boxes.forEach(b => { b.value = ""; });
        boxes[0].focus();
        msg.className = "om";
        msg.textContent = r.error || S.failed;
        if (r.left === 0) { re.disabled = false; re.textContent = S.again; clearInterval(tick); }
      };
      boxes.forEach((b, i) => {
        b.addEventListener("input", () => {
          const d = b.value.replace(/\D/g, "");
          if (d.length > 1) {   // pasted or auto-filled: spread it over the boxes
            d.slice(0, 6 - i).split("").forEach((c, k) => { boxes[i + k].value = c; });
            boxes[Math.min(5, i + d.length - 1)].focus();
          } else {
            b.value = d;
            if (d && i < 5) boxes[i + 1].focus();
          }
          msg.textContent = "";
          check();
        });
        b.addEventListener("keydown", e => {
          if (e.key === "Backspace" && !b.value && i) { boxes[i - 1].focus(); boxes[i - 1].value = ""; }
        });
      });
      re.addEventListener("click", async () => {
        re.disabled = true;
        const r = await post("/phone/send", ask);
        if (r.ok) {
          sentAt = Date.now(); wait = r.wait || 30; dev(r.dev_code); timer();
          boxes.forEach(b => { b.value = ""; }); boxes[0].focus();
          msg.className = "om ok"; msg.textContent = S.new_sent;
          setTimeout(() => { msg.className = "om"; }, 2500);
        } else {
          if (r.wait) { sentAt = Date.now(); wait = r.wait; timer(); } else re.disabled = false;
          msg.className = "om"; msg.textContent = r.error || S.failed;
        }
      });
      wrap.querySelector("[data-ch]").addEventListener("click", () => close(false));
      wrap.querySelector(".ox").addEventListener("click", () => close(false));
      timer();
      setTimeout(() => boxes[0].focus(), 60);
    });
  };

  // "Confirm your number" card (layout, _cards.html)
  document.querySelectorAll("[data-verify]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const ok = await window.bcOtp({ purpose: "verify" });
      if (ok === true) {
        const card = btn.closest(".in");
        card.innerHTML = `<span class="pic ok">${ic("check", 20)}</span><span class="t"><b>${esc(S.done)}</b></span>`;
        setTimeout(() => location.reload(), 1200);    // the invite inbox can show now
      }
    });
  });

})();
