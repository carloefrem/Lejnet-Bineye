/* binaCom. — the walk along the street (home page only).

   Why it stays smooth: the street, the hills, our building and the leaves are tens of thousands of SVG shapes
   with paint filters. Moving them as SVG makes the browser repaint all of it on every frame (that was the lag).
   So each still picture is painted ONCE into a bitmap (<canvas>), and while you scroll only those bitmaps move,
   which the graphics card does almost for free. Only the small things that really move (clouds, curtains,
   plants, the village lights) stay live SVG. Heavy painting is done while you are not scrolling. */
(() => {
'use strict';
const BC = window.BC, hero = document.getElementById('hero');
if (!BC || !hero) return;

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const RTL = document.documentElement.dir === 'rtl';
const TEXT = JSON.parse($('#home-text').textContent);
const stackQ = matchMedia('(max-width:640px),(max-width:1000px) and (max-aspect-ratio:1/1)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const LOWMEM = (navigator.deviceMemory && navigator.deviceMemory <= 4) || matchMedia('(pointer:coarse)').matches;
const MAXDIM = 8192, MAXPX = LOWMEM ? 7e6 : 14e6;          /* largest bitmap we allow ourselves */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(() => r()));
const wait = ms => sleep(calm.matches ? 0 : ms);

/* the five openings: centre and half-size of each, in painting units */
const SPOTS = [[1070, 838], [1070, 700], [1260, 575], [1155, 462], [1160, 212]], ZR = [[92, 74], [150, 64], [72, 62], [190, 60], [190, 58]];
const BX = 1070, BW = 600; /* the building's centre line and width, wall to wall with its balconies */
const sc = $('#scene1'), cam = $('#cam');
const LY = {}; $$('.layer', hero).forEach(el => { LY[el.dataset.k] = el; });
const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/* ---------- the pictures ---------- */
const hM = BC.house('a', 0);
let hD, lifeDusk, hillsDusk;
const dusk = () => hD || (hD = BC.house('b', 1));
const lifeD = () => lifeDusk || (lifeDusk = BC.life('b', 1, dusk().wins, dusk().fore));
const hillsD = () => hillsDusk || (hillsDusk = BC.hills('b', 1));
const SRC = {
  hills: () => BC.hills('a', 0), street: () => BC.street('a', 0), house: () => hM.svg, fg: () => BC.fg('a', 0),
  hillsD: () => hillsD().svg, streetD: () => BC.street('b', 1), houseD: () => dusk().svg, lifeDs: () => lifeD().stat, fgD: () => BC.fg('b', 1)
};
/* how far each layer is zoomed at most, so its bitmap is painted sharp enough: hills, camera, foreground */
const KIND = { hills: 'h', hillsD: 'h', street: 'c', streetD: 'c', house: 'c', houseD: 'c', lifeDs: 'c', fg: 'f', fgD: 'f' };
const DAY = ['hills', 'street', 'house', 'fg'], DUSK = ['hillsD', 'streetD', 'houseD', 'lifeDs', 'fgD'];
const NIGHT_LAYERS = ['skyD', 'hillsD', 'hillsL', 'streetD', 'houseD', 'lifeDs', 'lifeD', 'fgD'];

/* live layers: the sky (drifting clouds, swallows) and the day's life layer (curtains, plants, hotspot glows) */
let still = false;
function live(el, markup) { el.innerHTML = markup; const s = el.firstElementChild; setVB(s); if (still) try { s.pauseAnimations(); } catch (_) {} return s; }

/* ---------- fit the painting to the screen ---------- */
let V = { s: 1, vx: 0, vy: 0, W: 1, H: 1, zmax: 1, st: false, vb: '0 0 1600 1000' };
function setVB(svg) { if (svg && svg.tagName.toLowerCase() === 'svg') svg.setAttribute('viewBox', V.vb); }
let refitT = 0;
function fit() {
  const W = sc.clientWidth, H = sc.clientHeight; if (!W || !H) return;
  const st = stackQ.matches; let s, vx, vy;
  if (st) { s = Math.min(H * .52 / 900, W / 640); vx = BX - W * .5 / s; vy = 900 - (H - 34) / s; }
  else { s = Math.min(Math.max(H / 1000, W / 2100), H / 940); vx = BX - W * (RTL ? .39 : .61) / s; vy = 1000 - H / s; }
  const share = st ? .9 : .46, zmax = Math.max(1, W * share / (BW * s));
  V = { s, vx, vy, W, H, zmax, st, vb: `${vx.toFixed(1)} ${vy.toFixed(1)} ${(W / s).toFixed(1)} ${(H / s).toFixed(1)}` };
  $$('.layer>svg', hero).forEach(setVB);
  /* how far the camera may lean in and still show the whole building, centred */
  if (!st) {
    const bw = BW * s * Math.min(zmax, 1.5), colx = Math.max(W * .04, 16), colw = Math.max(240, Math.min(440, (W - bw) / 2 - colx - 28));
    hero.style.setProperty('--colx', colx + 'px'); hero.style.setProperty('--colw', colw + 'px');
  }
  /* keep the bitmaps we have in place right away; repaint them sharper only once the size has settled */
  for (const k in DRAWN) place(DRAWN[k]);
  placeSpots(); placeEnd(); render(cur);
  clearTimeout(refitT);
  refitT = setTimeout(() => { for (const k in DRAWN) if (stale(DRAWN[k])) want(k, true, true); }, 350);
}

/* ---------- painting a layer once into a bitmap ---------- */
const BLEED = 24;   /* a little extra all round, so the gentle mouse parallax never shows an edge */
const DRAWN = {};
function zoomFor(kind) { const z = Math.min(V.zmax, 1.56); return kind === 'h' ? 1 + (z - 1) * .3 : kind === 'f' ? 1 + (z - 1) * 1.35 : z; }
function cap(pw, ph) { return Math.min(1, MAXDIM / pw, MAXDIM / ph, Math.sqrt(MAXPX / (pw * ph))); }
function plan(kind) {
  const b = BLEED / V.s, R = { x: V.vx - b, y: V.vy - b, w: V.W / V.s + 2 * b, h: V.H / V.s + 2 * b };
  let res = V.s * zoomFor(kind) * DPR; res *= cap(R.w * res, R.h * res);
  return { R, res, pw: Math.max(1, Math.round(R.w * res)), ph: Math.max(1, Math.round(R.h * res)) };
}
/* SVG text -> image -> canvas. The SVG is shown at exactly the region and size we need. */
function raster(markup, vb, pw, ph) {
  return new Promise((ok, fail) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="${vb.map(n => +n.toFixed(2)).join(' ')}" preserveAspectRatio="none"` + markup.slice(markup.indexOf('>'));
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => {
      try {
        const c = document.createElement('canvas'); c.width = pw; c.height = ph;
        c.getContext('2d').drawImage(img, 0, 0, pw, ph); URL.revokeObjectURL(url); ok(c);
      } catch (e) { URL.revokeObjectURL(url); fail(e); }
    });
    img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('svg image')); };
    img.src = url;
  });
}
function place(e) {
  const s = V.s, st = e.c.style;
  st.left = ((e.R.x - V.vx) * s).toFixed(2) + 'px'; st.top = ((e.R.y - V.vy) * s).toFixed(2) + 'px';
  st.width = (e.R.w * s).toFixed(2) + 'px'; st.height = (e.R.h * s).toFixed(2) + 'px';
}
function stale(e) {
  const P = plan(e.kind), m = 2 / V.s;
  const covers = e.R.x <= V.vx - m && e.R.y <= V.vy - m && e.R.x + e.R.w >= V.vx + V.W / V.s + m && e.R.y + e.R.h >= V.vy + V.H / V.s + m;
  return !covers || e.res < P.res * .85 || e.res > P.res * 1.7;
}
async function bakeLayer(k) {
  const kind = KIND[k], P = plan(kind), markup = SRC[k](), el = LY[k];
  let c = null;
  try { c = await raster(markup, [P.R.x, P.R.y, P.R.w, P.R.h], P.pw, P.ph); } catch (_) {}
  if (!c) { if (!el.querySelector('svg')) { el.insertAdjacentHTML('beforeend', markup); setVB(el.lastElementChild); } ready(k); return; }
  c.className = 'bk'; c.setAttribute('aria-hidden', 'true');
  const old = DRAWN[k];
  DRAWN[k] = { c, R: P.R, res: P.res, kind }; place(DRAWN[k]);
  el.appendChild(c);
  if (old) { old.c.remove(); old.c.width = old.c.height = 0; }   /* give the old bitmap's memory back at once */
  ready(k);
}
const done = new Set();
let dayDone, dayPromise = new Promise(r => { dayDone = r; });
const reveal = el => { el.classList.remove('wait'); el.classList.add('in'); setTimeout(() => el.classList.remove('in'), 2400); };
function ready(k) {
  if (done.has(k)) return; done.add(k);
  reveal(LY[k]);
  if (k === 'house') reveal(LY.life);
  if (k === 'hillsD') live(LY.hillsL, hillsD().lights);
  if (k === 'lifeDs') live(LY.lifeD, lifeD().anim);
  if (DAY.every(x => done.has(x))) dayDone();
  if (DUSK.includes(k)) { lastD = -1; render(cur); }   /* the day can stop drawing once the whole evening is ready */
}

/* ---------- a small queue: the day first, then dusk and the rooms while nobody is scrolling ---------- */
const queue = []; let pumping = false, baking = '', lastInput = 0, moving = false;
function want(k, urgent, again) {
  if (!again && (done.has(k) || baking === k)) return;
  const j = queue.find(q => q.k === k);
  if (j) j.urgent = j.urgent || urgent; else queue.push({ k, urgent });
  queue.sort((a, b) => b.urgent - a.urgent);
  pump();
}
async function pump() {
  if (pumping) return; pumping = true;
  while (queue.length) {
    const j = queue[0];
    if (!j.urgent && (performance.now() - lastInput < 600 || moving || document.hidden)) { await sleep(250); continue; }
    queue.shift(); baking = j.k;
    if (j.k.startsWith('room')) await bakeRoom(+j.k.slice(4)); else await bakeLayer(j.k);
    baking = '';
    await frame();
  }
  pumping = false;
}
const touched = () => { lastInput = performance.now(); };
['wheel', 'touchmove', 'keydown', 'pointermove'].forEach(t => addEventListener(t, touched, { passive: true }));

/* ---------- the camera along the walk: (progress, focus height, zoom, centring) ---------- */
const K = [[0, 560, 1, 0], [.07, 566, 1.03, 0], [.16, 706, 1.5, 1], [.27, 694, 1.56, 1], [.33, 580, 1.5, 1], [.43, 570, 1.56, 1], [.49, 466, 1.5, 1], [.59, 458, 1.56, 1], [.65, 254, 1.45, 1], [.74, 246, 1.5, 1], [.83, 560, 1.02, 0], [1, 566, 1, 0]];
/* the camera eases like a weighted dolly: cubic-bezier(.22,1,.36,1) */
const bz = (x1, y1, x2, y2) => t => { if (t <= 0) return 0; if (t >= 1) return 1; let u = t; for (let k = 0; k < 8; k++) { const cx = 3 * x1 * u * (1 - u) * (1 - u) + 3 * x2 * u * u * (1 - u) + u * u * u - t, dx = 3 * x1 * (1 - u) * (1 - u) + 6 * (x2 - x1) * u * (1 - u) + 3 * (1 - x2) * u * u; if (Math.abs(cx) < 1e-5 || !dx) break; u -= cx / dx; u = Math.max(0, Math.min(1, u)); } return 3 * y1 * u * (1 - u) * (1 - u) + 3 * y2 * u * u * (1 - u) + u * u * u; }, dolly = bz(.22, 1, .36, 1);
function camAt(p) { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = dolly((p - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]; }
let cur = 0, tgt = 0, raf = 0, px = 0, py = 0, mx = 0, my = 0, camT = [0, 0, 1];
const caps = $$('.cap'), copy = $('#copy'), spotsEl = $('.spots'), hint = $('#scroll-hint'), capEnd = $('.cap.end'), bar = $('.top');
/* place a layer so the focus point lands on the target, the building stays whole and the ground never lifts off the bottom */
function xf(z, Y, c, off, clamp) {
  const nx = (BX - V.vx) * V.s, ny = (Y - V.vy) * V.s, T = [V.W * .5, V.st ? V.H * .64 : V.H * .5];
  const qx = nx + (T[0] - nx) * c, qy = ny + (T[1] - ny) * c; let tx = qx - z * nx, ty = qy - z * ny;
  if (clamp) { const nb = (1000 - V.vy) * V.s; ty = Math.max(ty, V.H - z * nb); }
  tx += off[0]; ty += off[1];
  return [`translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${z.toFixed(4)})`, tx, ty, z];
}
const GROUPS = { sky: ['sky', 'skyD'], hills: ['hills', 'hillsD', 'hillsL'], street: ['street', 'streetD'], fg: ['fg', 'fgD'] };
const setT = (names, t) => { for (const n of names) LY[n].style.transform = t; };
let lastD = -1, duskAsked = false;
function render(p) {
  const [Y, z0, c] = camAt(p), zz = Math.min(z0, V.zmax);
  const m = xf(zz, Y, c, [-mx * 10, -my * 6], 1);
  cam.style.transform = m[0]; camT = [m[1], m[2], m[3]];
  /* depth: sky, hills, the row of neighbours, our building, then leaves closest to the eye */
  setT(GROUPS.sky, xf(1 + (zz - 1) * .08, Y, c * .15, [-mx * 2, -my * 2], 0)[0]);
  setT(GROUPS.hills, xf(1 + (zz - 1) * .3, Y, c * .45, [-mx * 5, -my * 3], 0)[0]);
  /* the street moves with our building, so cables strung between them stay attached */
  setT(GROUPS.street, m[0]);
  setT(GROUPS.fg, xf(1 + (zz - 1) * 1.35, Y, c, [-mx * 26, -my * 12], 1)[0]);
  if (p > .45 && !duskAsked) { duskAsked = true; DUSK.forEach(k => want(k, true)); }
  const d = sm((p - .76) / .12);
  if (d !== lastD) {
    lastD = d;
    for (const n of NIGHT_LAYERS) LY[n].style.opacity = d;
    LY.life.style.opacity = 1 - d;
    /* a layer nobody can see is not drawn at all (and its clouds or plants stop repainting) */
    const dv = d <= 0 ? 'hidden' : '', nv = d >= 1 && DUSK.every(k => done.has(k)) ? 'hidden' : '';
    for (const n of NIGHT_LAYERS) LY[n].style.visibility = dv;
    for (const n of ['sky', 'hills', 'street', 'house', 'life', 'fg']) LY[n].style.visibility = nv;
    hero.classList.toggle('lit', d > .6); document.body.classList.toggle('night', d > .5);
  }
  const o = 1 - sm(p / .06);
  copy.style.opacity = o; copy.style.visibility = o < .01 ? 'hidden' : ''; copy.style.translate = `0 ${(-(1 - o) * 28).toFixed(1)}px`;
  caps.forEach(cp => {
    const a = +cp.dataset.a, b = +cp.dataset.b, i = sm((p - a) / .06), u = 1 - sm((p - b + .06) / .06), v = Math.min(i, u);
    cp.style.opacity = v;
    if (cp === capEnd) cp.style.translate = `0 ${((1 - i) * 26).toFixed(1)}px`;
    else { cp.style.translate = `0 ${((1 - v) * 10).toFixed(1)}px`; cp.classList.toggle('in', v > .3); zones[+cp.dataset.z]?.classList.toggle('ch', v > .3); }
    cp.style.visibility = v < .01 ? 'hidden' : 'visible';
  });
  spotsEl.classList.toggle('off', p > .04); if (p > .04) untip();
  hint.style.opacity = 1 - sm(p / .03);
}
function loop() {
  cur += (tgt - cur) * (calm.matches ? 1 : .1); mx += (px - mx) * .06; my += (py - my) * .06; render(cur);
  raf = (Math.abs(tgt - cur) > .0003 || Math.abs(px - mx) > .001 || Math.abs(py - my) > .001) ? requestAnimationFrame(loop) : 0;
}
const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
const journey = $('.journey');
function readScroll() {
  if (inside > -1) return;
  lastInput = performance.now();
  const r = journey.getBoundingClientRect();
  tgt = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))); kick();
  if (tgt > .74) placeEnd();
}
addEventListener('scroll', readScroll, { passive: true });
/* the footer slides the sticky scene up at the very end while the top bar stays put:
   keep the closing words between the top bar and whatever is visible of the scene, centred on laptops, just under the bar on phones */
function placeEnd() {
  const h = hero.getBoundingClientRect(), under = bar.getBoundingClientRect().bottom + 14, seen = Math.min(innerHeight, h.bottom), ch = capEnd.offsetHeight;
  const y = stackQ.matches ? under : under + Math.max(0, (seen - under - ch) / 2);
  capEnd.style.setProperty('--capTop', Math.round(y - h.top) + 'px');
}
addEventListener('resize', placeEnd);
hero.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || calm.matches || still) return; px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; kick(); });

/* ---------- the openings: hover warms them from inside and a small label follows the cursor; click steps in ---------- */
const spots = $$('.spot'), tip = $('#tip'), tipT = $('span', tip);
let zones = [], hov = -1;
function placeSpots() { spots.forEach((b, i) => { const w = Math.max(48, ZR[i][0] * 1.5 * V.s), h = Math.max(44, ZR[i][1] * 1.3 * V.s); Object.assign(b.style, { left: ((SPOTS[i][0] - V.vx) * V.s).toFixed(1) + 'px', top: ((SPOTS[i][1] - V.vy) * V.s).toFixed(1) + 'px', width: w.toFixed(0) + 'px', height: h.toFixed(0) + 'px', margin: `${(-h / 2).toFixed(0)}px 0 0 ${(-w / 2).toFixed(0)}px` }); }); }
function warm(i) { if (hov === i) return; cool(); hov = i; zones[i]?.classList.add('on'); tipT.textContent = TEXT.tips[i]; tip.classList.add('on'); }
function cool() { if (hov < 0) return; zones[hov]?.classList.remove('on'); hov = -1; }
function untip() { tip.classList.remove('on'); cool(); }
const moveTip = (x, y) => { tip.style.left = x + 'px'; tip.style.top = y + 'px'; };
spots.forEach((b, i) => {
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { warm(i); moveTip(e.clientX, e.clientY); } });
  b.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') moveTip(e.clientX, e.clientY); });
  b.addEventListener('pointerleave', untip);
  b.addEventListener('focus', () => { const r = b.getBoundingClientRect(); warm(i); moveTip(r.left + r.width / 2, r.top + r.height * .3); });
  b.addEventListener('blur', untip);
  b.addEventListener('click', () => dive(i, b));
});
$$('[data-dive]').forEach(b => b.addEventListener('click', () => dive(+b.dataset.dive, b)));
/* "The building" in the top bar: back to the morning, and the first opening says hello */
$$('a[href="#explore"]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  setTimeout(() => spots[0].focus({ preventScroll: true }), calm.matches ? 0 : Math.min(900, 200 + scrollY / 6));
}));

/* invitation: one opening at a time warms softly, like a light coming on */
let pk = 0; const unpeek = () => zones.forEach(z => z.classList.remove('peek'));
setInterval(() => { unpeek(); if (cur > .04 || hov > -1 || inside > -1 || still || document.hidden) return; zones[pk++ % SPOTS.length]?.classList.add('peek'); }, 2600);

/* motion follows the visitor's reduced-motion setting */
function setStill(v) { still = v; document.body.classList.toggle('still', v); $$('svg', hero.parentNode).concat($$('#inside svg')).forEach(s => { try { v ? s.pauseAnimations() : s.unpauseAnimations(); } catch (_) {} }); }

/* ---------- stepping inside ---------- */
const ins = $('#inside'), rooms = $$('.room', ins), fl = $$('.floors button', ins);
let inside = -1, from = null, keepY = 0;
const ROOM = [], ROOMP = [], ART = [];
const art = i => ART[i] || (ART[i] = BC.rooms[i]('r' + i));
const roomVB = () => stackQ.matches ? [260, 0, 1600, 1000] : [0, 0, 1600, 1000];
const roomSig = () => [ins.clientWidth || innerWidth, ins.clientHeight || innerHeight, stackQ.matches].join();
/* in Arabic the rooms are mirrored so the words never cover the scene; the few painted numbers are turned back the right way */
const unmirror = s => s.replace(/<text x="(-?[\d.]+)"/g, (m, x) => `<text transform="matrix(-1 0 0 1 ${2 * x} 0)" x="${x}"`);
function bakeRoom(i) {
  const sig = roomSig(); if (ROOM[i] === sig) return ROOMP[i];   /* already painted for this size, or being painted */
  ROOM[i] = sig;
  return (ROOMP[i] = paintRoom(i, sig));
}
async function paintRoom(i, sig) {
  const a = art(i), box = $('.art', rooms[i]), [W, H] = sig.split(',').map(Number), vb = roomVB();
  const k = Math.max(W / vb[2], H / vb[3]), w = W / k, h = H / k, x0 = vb[0] + (vb[2] - w) / 2, y0 = vb[1] + (vb[3] - h) / 2;
  let pw = W * DPR, ph = H * DPR; const kk = cap(pw, ph); pw = Math.round(pw * kk); ph = Math.round(ph * kk);
  const stat = RTL ? unmirror(a.stat) : a.stat;
  let c = null;
  try { c = await raster(stat, [x0, y0, w, h], pw, ph); } catch (_) {}
  if (c) { c.className = 'bk'; c.setAttribute('aria-hidden', 'true'); const old = $('canvas', box); box.prepend(c); if (old) { old.remove(); old.width = old.height = 0; } }
  else if (!$('svg.st', box)) { box.insertAdjacentHTML('afterbegin', stat); box.firstElementChild.classList.add('st'); }
  if (!$('svg.an', box)) { box.insertAdjacentHTML('beforeend', a.anim); const s = box.lastElementChild; s.classList.add('an'); if (still) try { s.pauseAnimations(); } catch (_) {} }
  $$('svg', box).forEach(s => s.setAttribute('viewBox', vb.join(' ')));
}
function ensureRoom(i) {
  const q = queue.findIndex(j => j.k === 'room' + i); if (q > -1) queue.splice(q, 1);
  return bakeRoom(i);
}
function mark(i) { fl.forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false')); rooms.forEach((r, j) => r.setAttribute('aria-hidden', j === i ? 'false' : 'true')); }
/* where an opening sits on screen right now */
function spotOnScreen(i) { const [tx, ty, z] = camT; return [tx + z * (SPOTS[i][0] - V.vx) * V.s, ty + z * (SPOTS[i][1] - V.vy) * V.s]; }
async function dive(i, trigger) {
  if (moving || inside > -1) return; moving = true; from = trigger || document.activeElement; untip(); window.binacom?.closeChat();
  keepY = scrollY; const [ox, oy] = spotOnScreen(i);
  sc.style.transformOrigin = `${ox.toFixed(0)}px ${oy.toFixed(0)}px`;
  hero.classList.add('diving'); void sc.offsetWidth;
  sc.style.transform = 'scale(9)'; sc.style.filter = 'brightness(1.15) saturate(1.05)';
  const t0 = performance.now();
  await ensureRoom(i);                       /* painted while the street rushes towards us */
  await wait(Math.max(0, 560 - (performance.now() - t0)));
  mark(i); rooms.forEach(r => r.classList.remove('cur', 'ready', 'leaving', 'up-out', 'down-out', 'up-in', 'down-in'));
  ins.classList.add('on'); ins.setAttribute('aria-hidden', 'false'); document.body.classList.add('indoors');
  requestAnimationFrame(() => rooms[i].classList.add('cur'));
  inside = i; await wait(700); rooms[i].classList.add('ready');
  $('h2', rooms[i]).focus({ preventScroll: true }); moving = false;
  rooms.forEach((_, j) => { if (j !== i) want('room' + j, false); });
}
async function goFloor(j) {
  if (moving || inside < 0 || j === inside) return; moving = true;
  await ensureRoom(j);
  const a = rooms[inside], b = rooms[j], up = j > inside;
  b.classList.remove('ready', 'leaving', 'up-out', 'down-out'); b.classList.add(up ? 'up-in' : 'down-in'); void b.offsetWidth;
  a.classList.remove('ready'); a.classList.add(up ? 'up-out' : 'down-out'); a.classList.remove('cur');
  b.classList.remove('up-in', 'down-in'); b.classList.add('cur'); mark(j); inside = j;
  await wait(900); a.classList.remove('up-out', 'down-out'); b.classList.add('ready'); $('h2', b).focus({ preventScroll: true }); moving = false;
}
async function leave() {
  if (moving || inside < 0) return; moving = true; const r = rooms[inside];
  r.classList.remove('ready'); r.classList.add('leaving'); ins.classList.remove('on');
  sc.style.transform = ''; sc.style.filter = '';
  await wait(700); r.classList.remove('cur', 'leaving'); ins.setAttribute('aria-hidden', 'true'); document.body.classList.remove('indoors');
  inside = -1; scrollTo(0, keepY); await wait(600); hero.classList.remove('diving');
  from?.focus?.({ preventScroll: true }); moving = false;
}
fl.forEach((b, j) => b.addEventListener('click', () => goFloor(j)));
$('#out').addEventListener('click', leave);
ins.addEventListener('keydown', e => {
  if (e.key === 'ArrowUp' && inside < 4) { e.preventDefault(); goFloor(inside + 1); }
  if (e.key === 'ArrowDown' && inside > 0) { e.preventDefault(); goFloor(inside - 1); }
  if (e.key === 'Tab') { const f = $$('button,[href],[tabindex="0"]', ins).filter(x => x.offsetParent !== null && !x.closest('[aria-hidden=true]')); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
});
let swY = null;
ins.addEventListener('wheel', e => { if (moving || Math.abs(e.deltaY) < 30) return; goFloor(Math.max(0, Math.min(4, inside + (e.deltaY < 0 ? 1 : -1)))); }, { passive: true });
ins.addEventListener('touchstart', e => { swY = e.touches[0].clientY; }, { passive: true });
ins.addEventListener('touchend', e => { if (swY == null || e.target.closest('.rcopy')) return; const dy = e.changedTouches[0].clientY - swY; swY = null; if (Math.abs(dy) > 70) goFloor(Math.max(0, Math.min(4, inside + (dy > 0 ? 1 : -1)))); }, { passive: true });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { untip(); if (inside > -1) leave(); } });

/* ---------- start ---------- */
live(LY.sky, BC.sky('a', 0)); live(LY.skyD, BC.sky('b', 1));
live(LY.life, BC.life('a', 0, hM.wins)); zones = $$('.zone', LY.life);
if (calm.matches) setStill(true);
calm.addEventListener('change', () => setStill(calm.matches));
fit(); readScroll();
hero.classList.add('play');
DAY.forEach(k => want(k, true));                   /* the morning first, painted back to front */
DUSK.forEach(k => want(k, false));                 /* then the evening, while the visitor reads */
[0, 1, 2, 3, 4].forEach(i => want('room' + i, false));
/* if the shutters were closed on the way here, open them once the street is painted (or after 1.6 s at most) */
Promise.race([dayPromise, sleep(1600)]).then(() => window.binacom?.openShutters());
const ro = new ResizeObserver(() => requestAnimationFrame(() => {
  fit();
  if (inside > -1) { clearTimeout(ro.t); ro.t = setTimeout(() => bakeRoom(inside), 300); }
}));
ro.observe(sc);
stackQ.addEventListener('change', fit);
})();
