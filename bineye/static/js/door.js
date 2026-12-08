/* binaCom. – the front door (sign-up), your own door on the landing (log in), and the closed door on
   "My buildings" when you're not in a building yet. Drawn with scene-art.js (window.BC).
   The page's text comes from the templates (auth/register.html, auth/login.html); this only draws and animates.
   Without JavaScript, or with "reduce motion", the forms work as plain forms. */
(function () {
  "use strict";
  const data = (() => { try { return JSON.parse(document.getElementById('door-data').textContent); } catch (e) { return null; } })();
  const page = data ? data.page : null;
  const wantsArt = !!document.querySelector('.mb-find .art');
  if ((!page && !wantsArt) || !window.BC) return;
  const invite = page === 'register' && data.invite;
  const { rr, pick, f, reseed, rnd } = BC; const C = BC.C;

  /* ---------- a small plant kit: real leaf shapes, veins, light from the upper right, proper flowers ---------- */
  const PK = (() => {
    let uid = 0;
    const greens = { dk: ['#2f4a2a', '#365530', '#3c5c34'], md: ['#4a7038', '#557d40', '#4d7a3e'], lt: ['#6a9a4c', '#78a855', '#86b160'] };
    /* a pointed leaf along its own axis, with a midrib and a lit edge */
    const leaf = (x, y, len, wid, ang, fill, vein = .45) =>
      `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})"><path d="M0 0C${f(len * .25)} ${f(-wid)} ${f(len * .7)} ${f(-wid * .9)} ${f(len)} 0C${f(len * .7)} ${f(wid * .9)} ${f(len * .25)} ${f(wid)} 0 0Z" fill="${fill}"/>`
      + `<path d="M${f(len * .08)} 0Q${f(len * .5)} ${f(-wid * .12)} ${f(len * .92)} 0" stroke="#c9e0a8" stroke-width="${f(Math.max(.5, wid * .12))}" fill="none" opacity="${vein}"/>`
      + `<path d="M${f(len * .2)} ${f(-wid * .55)}C${f(len * .45)} ${f(-wid * .95)} ${f(len * .7)} ${f(-wid * .8)} ${f(len * .9)} ${f(-wid * .2)}" stroke="#d8ecb8" stroke-width="${f(Math.max(.4, wid * .1))}" fill="none" opacity=".35"/></g>`;
    const shade = (y, top, bot) => { const t = (y - top) / Math.max(1, bot - top); return t < .33 ? 'lt' : t < .7 ? 'md' : 'dk'; };
    /* terracotta pot: tapered, shaded round, a thick rim and dark soil */
    const pot = (x, yb, w, h) => {
      const id = 'pk' + (uid++), top = yb - h, bw = w * .76, rim = Math.max(6, h * .16);
      return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f4c33"/><stop offset=".3" stop-color="#c47a58"/><stop offset=".55" stop-color="#d79373"/><stop offset="1" stop-color="#9c5538"/></linearGradient></defs>`
        + `<ellipse cx="${f(x + 6)}" cy="${f(yb)}" rx="${f(w * .5)}" ry="${f(w * .07)}" fill="#3a2a1c" opacity=".2"/>`
        + `<path d="M${f(x - w / 2 + 3)} ${f(top + rim)}L${f(x - bw / 2)} ${f(yb)}Q${f(x)} ${f(yb + w * .05)} ${f(x + bw / 2)} ${f(yb)}L${f(x + w / 2 - 3)} ${f(top + rim)}Z" fill="url(#${id})"/>`
        + `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(rim)}" rx="2" fill="url(#${id})"/><rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(rim * .3)}" rx="1.5" fill="#e7a98a" opacity=".55"/>`
        + `<rect x="${f(x - w / 2 + 3)}" y="${f(top + rim)}" width="${f(w - 6)}" height="${f(rim * .5)}" fill="#5d2f1c" opacity=".25"/>`
        + `<path d="M${f(x - w * .3)} ${f(top + rim + 4)}l${f(-w * .04)} ${f(h * .5)}" stroke="#f0b493" stroke-width="2" opacity=".3"/>`;
    };
    /* five-petal star flower */
    const star = (x, y, r, col, eye, rot = 0) => { let s = ''; for (let i = 0; i < 5; i++) { const a = rot + i * 72; s += `<ellipse cx="${f(x + Math.cos(a * Math.PI / 180) * r * .55)}" cy="${f(y + Math.sin(a * Math.PI / 180) * r * .55)}" rx="${f(r * .55)}" ry="${f(r * .3)}" transform="rotate(${f(a)} ${f(x + Math.cos(a * Math.PI / 180) * r * .55)} ${f(y + Math.sin(a * Math.PI / 180) * r * .55)})" fill="${col}"/>`; } return s + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .18)}" fill="${eye}"/>`; };

    /* jasmine: arching stems, paired glossy leaves, white stars and pink-tipped buds */
    const jasmine = (x, top, k) => {
      reseed(301); let back = '', front = '', fl = '';
      for (let i = 0; i < 30; i++) {
        const sx = x + rr(-26, 26) * k, ang = rr(-2.6, -.5), L = rr(70, 150) * k, ex = sx + Math.cos(ang) * L * 1.1, ey = top + Math.sin(ang) * L, cx = (sx + ex) / 2 + rr(-20, 20), cy = Math.min(top, ey) - rr(10, 40) * k;
        const stem = `<path d="M${f(sx)} ${f(top + 4)}Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}" stroke="#4c6a34" stroke-width="${f(1.6 * k)}" fill="none"/>`; let lv = '';
        for (let t = .25; t < 1; t += rr(.12, .18)) { const px = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * ex, py = (1 - t) * (1 - t) * (top + 4) + 2 * (1 - t) * t * cy + t * t * ey, dir = Math.atan2(ey - cy, ex - cx) * 57.3, tone = pick(greens[shade(py, top - 150 * k, top)]);
          lv += leaf(px, py, rr(10, 15) * k, rr(3.4, 4.6) * k, dir - rr(35, 60), tone) + leaf(px, py, rr(10, 15) * k, rr(3.4, 4.6) * k, dir + rr(35, 60), pick(greens[shade(py, top - 150 * k, top)])); }
        if (i % 3 === 0) back += stem + lv; else front += stem + lv;
        const n = Math.round(rr(2, 5)); for (let j = 0; j < n; j++) { const fx = ex + rr(-12, 12) * k, fy = ey + rr(-10, 8) * k; fl += rnd() < .25 ? `<ellipse cx="${f(fx)}" cy="${f(fy)}" rx="${f(1.6 * k)}" ry="${f(3.6 * k)}" transform="rotate(${f(rr(-40, 40))} ${f(fx)} ${f(fy)})" fill="#f2c6cf"/>` : star(fx, fy, rr(4.6, 6) * k, pick(['#fffdf6', '#fbf6ea', '#ffffff']), '#e9c56a', rr(0, 72)); }
      }
      return `<g>${back}</g><g>${front}</g><g>${fl}</g>`;
    };

    /* zonal geranium: scalloped round leaves with a darker ring, red umbels on tall stalks */
    const gLeaf = (x, y, R, tone) => { let d = ''; for (let i = 0; i <= 56; i++) { const a = i / 56 * Math.PI * 2, r = R * (1 + .09 * Math.cos(a * 7)); d += (i ? 'L' : 'M') + f(x + Math.cos(a) * r) + ' ' + f(y + Math.sin(a) * r * .82); }
      let v = ''; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; v += `M${f(x)} ${f(y)}L${f(x + Math.cos(a) * R * .85)} ${f(y + Math.sin(a) * R * .7)}`; }
      return `<path d="${d}Z" fill="${tone}"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(R * .58)}" ry="${f(R * .48)}" fill="none" stroke="#3f5a2c" stroke-width="${f(R * .16)}" opacity=".35"/><path d="${v}" stroke="#a9c98a" stroke-width=".8" opacity=".45"/><path d="M${f(x - R * .6)} ${f(y - R * .5)}q${f(R * .5)} ${f(-R * .35)} ${f(R * 1.1)} ${f(-R * .1)}" stroke="#bfe0a0" stroke-width="1.2" fill="none" opacity=".4"/>`; };
    const geranium = (x, top, k) => {
      reseed(77); let s = '';
      const L = [[-26, 2, 15, 'dk'], [24, 0, 14, 'dk'], [-12, -8, 16, 'md'], [12, -10, 15, 'md'], [-30, -10, 12, 'md'], [30, -12, 12, 'lt'], [0, -2, 15, 'lt'], [-16, 6, 13, 'lt'], [18, 6, 13, 'md']];
      for (const [dx, dy, R, t] of L) s += gLeaf(x + dx * k, top + dy * k, R * k, pick(greens[t]));
      for (const [dx, h] of [[-14, 62], [6, 74], [24, 56]]) { const hx = x + dx * k + rr(-4, 4), hy = top - h * k; s += `<path d="M${f(x + dx * k * .4)} ${f(top)}Q${f(hx - 4)} ${f((top + hy) / 2)} ${f(hx)} ${f(hy)}" stroke="#5a7a3c" stroke-width="${f(1.8 * k)}" fill="none"/>`;
        for (let i = 0; i < 16; i++) { const a = rr(0, 6.28), d = rr(0, 13) * k; const fx = hx + Math.cos(a) * d, fy = hy + Math.sin(a) * d * .75; s += star(fx, fy, rr(4.4, 5.6) * k, pick(['#d63b4a', '#e2525c', '#c92f42', '#ea6a6e']), '#8e1f2c', rr(0, 72)); }
        s += `<circle cx="${f(hx - 3 * k)}" cy="${f(hy - 5 * k)}" r="${f(5 * k)}" fill="#ff9a92" opacity=".25"/>`; }
      return s;
    };

    /* basil: upright stems with glossy cupped leaves in pairs, small tips */
    const basil = (x, top, k) => {
      reseed(55); let s = '';
      for (let i = 0; i < 6; i++) { const sx = x + rr(-12, 12) * k, h = rr(40, 66) * k, ex = sx + rr(-10, 10) * k, ey = top - h;
        s += `<path d="M${f(sx)} ${f(top + 3)}Q${f(sx)} ${f(top - h * .5)} ${f(ex)} ${f(ey)}" stroke="#5f8a3c" stroke-width="${f(1.6 * k)}" fill="none"/>`;
        for (let t = .3; t <= 1.001; t += .23) { const px = sx + (ex - sx) * t, py = top + 3 - (h + 3) * t, sz = (1.25 - t * .55) * k, tone = pick(t > .8 ? greens.lt : greens.md);
          s += leaf(px, py, 15 * sz, 6.5 * sz, rr(195, 225), tone, .55) + leaf(px, py, 15 * sz, 6.5 * sz, rr(-45, -15), tone, .55); }
        s += leaf(ex, ey, 7 * k, 3 * k, -100, greens.lt[2]) + leaf(ex, ey, 7 * k, 3 * k, -80, greens.lt[1]); }
      return s;
    };

    /* bougainvillea: a woody vine, heart leaves, and clusters of papery three-bract flowers */
    const bract = (x, y, r, col, rot) => { let s = ''; for (let i = 0; i < 3; i++) { const a = rot + i * 120; s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 0C${f(r * .2)} ${f(-r * .7)} ${f(r * .9)} ${f(-r * .9)} ${f(r * 1.1)} ${f(-r * .1)}C${f(r * 1)} ${f(r * .5)} ${f(r * .4)} ${f(r * .5)} 0 0Z" fill="${col}"/><path d="M${f(r * .1)} ${f(-r * .05)}L${f(r * .9)} ${f(-r * .25)}" stroke="#7d1648" stroke-width=".7" opacity=".35"/></g>`; } return s + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .16)}" fill="#fbeee0"/>`; };
    const bougainvillea = () => {
      reseed(911); let s = `<path d="M70 960C90 700 60 500 110 300S250 140 340 150" stroke="#5e4b3b" stroke-width="8" fill="none"/><path d="M70 960C90 700 60 500 110 300S250 140 340 150" stroke="#8a735c" stroke-width="2.5" fill="none" opacity=".6" transform="translate(-2 0)"/><path d="M110 300C70 250 60 200 40 120M180 190C200 240 230 260 260 250M90 520C60 480 50 440 70 400" stroke="#5e4b3b" stroke-width="4" fill="none"/>`;
      const C2 = [[130, 140, 70, 34], [210, 120, 60, 28], [280, 170, 54, 22], [160, 250, 60, 26], [90, 330, 50, 20], [330, 130, 40, 14], [60, 200, 60, 24], [240, 250, 36, 14], [110, 430, 36, 12], [80, 560, 30, 8]];
      let lv = '', fl = '';
      for (const [cx, cy, r, n] of C2) {
        for (let i = 0; i < n * .9; i++) { const a = rr(0, 6.28), d = rr(0, r); lv += leaf(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .8, rr(12, 18), rr(5, 7), rr(0, 360), pick([...greens.md, ...greens.dk]), .4); }
        for (let i = 0; i < n; i++) { const a = rr(0, 6.28), d = rr(0, r * .9); fl += bract(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .8, rr(6, 9), pick(['#c2307a', '#d1448a', '#b52a6e', '#de5a9a', '#e57fb0']), rr(0, 120)); }
      }
      return s + lv + fl;
    };
    return { pot, jasmine, geranium, basil, bougainvillea };
  })();

  /* the same front door, closed, for other pages: both painted leaves sit in the doorway, the house number is a question */
  window.bcDoorArt = () => {
    const svg = door().replace('viewBox="-250 0 1600 1000"', 'viewBox="-150 140 1300 870"').replace('>5</text>', '>?</text>');
    const leaf = (side, x) => leafSVG(side).replace('<svg ', `<svg x="${x}" y="414" width="161.3" height="466" `);
    const end = svg.lastIndexOf('</svg>');
    return svg.slice(0, end) + leaf('L', 340) + leaf('R', 498.7) + `<rect x="420" y="868" width="160" height="16" rx="3" fill="#b88a5c"/><text x="500" y="881" text-anchor="middle" font-family="Amiri,serif" font-size="13" fill="#6e4524">أهلا</text>` + svg.slice(end);
  };
  if (!page) { document.querySelectorAll('.mb-find .art').forEach(a => { a.innerHTML = window.bcDoorArt(); }); return; }

  function door() {
    reseed(37);
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-250 0 1600 1000" preserveAspectRatio="xMidYMax slice"><defs>
<linearGradient id="dIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9e3b4"/><stop offset="1" stop-color="#e9b77e"/></linearGradient>
<radialGradient id="dGlow" cx="500" cy="700" r="380" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".75"/><stop offset="1" stop-color="#ffe2a6" stop-opacity="0"/></radialGradient>
<radialGradient id="dLamp" cx="0" cy="0" r="1"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></radialGradient>
<linearGradient id="dFan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf1d8"/><stop offset="1" stop-color="#efd9a8"/></linearGradient>
<linearGradient id="dSun" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6e0" stop-opacity=".55"/><stop offset="1" stop-color="#fff6e0" stop-opacity="0"/></linearGradient>
<clipPath id="dArch"><path d="M340 880V400A160 160 0 0 1 660 400V880Z"/></clipPath></defs>`;
    /* limestone wall */
    s += `<rect x="-600" y="-200" width="2200" height="1160" fill="${C.st}"/>`;
    let bl = ''; for (let y = -200, r = 0; y < 900; y += 44, r++) { for (let x = -600 + (r % 2 ? -40 : 0); x < 1600;) { const w = rr(70, 135); bl += `<rect x="${f(x + 2)}" y="${y + 2}" width="${f(w - 4)}" height="40" rx="3" fill="${pick(['#e8d5bb', '#e0c9aa', '#ead9c0', '#dcc3a2', '#e4cfb3'])}"/>`; x += w; } }
    s += `<g>${bl}</g><path d="M-600 -200L900 -200L-200 1000H-600Z" fill="url(#dSun)"/>`;
    /* arch, fanlight, doors */
    s += `<path d="M290 884V400A210 210 0 0 1 710 400V884Z" fill="#5b4430" opacity=".12" transform="translate(10 8)"/><path d="M292 880V400A208 208 0 0 1 708 400V880Z" fill="${C.stL}"/>`;
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 + i / 12); s += `<path d="M${f(500 + Math.cos(a) * 162)} ${f(400 + Math.sin(a) * 162)}L${f(500 + Math.cos(a) * 208)} ${f(400 + Math.sin(a) * 208)}" stroke="#c9b08e" stroke-width="2"/>`; }
    for (let y = 430; y < 880; y += 46) s += `<path d="M292 ${y}H340M660 ${y}H708" stroke="#c9b08e" stroke-width="2"/>`;
    s += `<rect x="470" y="178" width="60" height="50" rx="6" fill="#efe6d4"/><rect x="476" y="184" width="48" height="38" rx="4" fill="#6f8fa3"/><text x="500" y="211" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-size="24" fill="#fbf7ee">5</text>`;
    /* the entrance hall behind the doors: ceiling, side walls, a far arch, cement tiles, a runner, a pendant lamp, the banister */
    s += `<g clip-path="url(#dArch)"><rect x="340" y="230" width="320" height="660" fill="url(#dIn)"/>`;
    s += `<path d="M340 414L448 560V770L340 880Z" fill="#e2b47c"/><path d="M660 414L552 560V770L660 880Z" fill="#d9a56c"/><path d="M340 414H660L552 560H448Z" fill="#f0d29e"/>`;
    s += `<rect x="448" y="560" width="104" height="210" fill="#f7e1b6"/><path d="M478 770V668a22 22 0 0 1 44 0V770Z" fill="#c98a52"/><path d="M484 770V672a16 16 0 0 1 32 0V770Z" fill="#a86a3a" opacity=".6"/>`;
    s += `<path d="M340 880L448 770H552L660 880Z" fill="#e8cfa8"/>`;
    let tg = ''; for (let i = 0; i <= 8; i++) { const xb = 340 + i * 40, xt = 448 + i * 13; tg += `M${xb} 880L${f(xt)} 770`; } for (const t of [.12, .27, .45, .66, .88]) { const y = 770 + 110 * t, xl = 448 - 108 * t, xr = 552 + 108 * t; tg += `M${f(xl)} ${f(y)}H${f(xr)}`; }
    s += `<path d="${tg}" stroke="#b98a5c" stroke-width="1.4" opacity=".45"/><path d="M462 880L486 770H514L538 880Z" fill="#a9603f" opacity=".75"/><path d="M468 880L489 776M532 880L511 776" stroke="#e0b06a" stroke-width="1.2" opacity=".6"/>`;
    s += `<path d="M640 862L566 618" stroke="#2e3431" stroke-width="4"/>`; for (let i = 0; i < 9; i++) { const t = i / 8, x = 640 - 74 * t, y = 862 - 244 * t; s += `<path d="M${f(x)} ${f(y)}V${f(y + 44 - 14 * t)}" stroke="#2e3431" stroke-width="1.6" opacity=".7"/>`; }
    s += `<path d="M500 414V500" stroke="#3a2a1c" stroke-width="1.5"/><circle cx="500" cy="530" r="70" fill="#fff1c8" opacity=".55"/><path d="M484 500h32l8 18h-48z" fill="#8f523b"/><ellipse cx="500" cy="520" rx="10" ry="5" fill="#fff6dc"/>`;
    s += PK.basil(372, 846, .55) + PK.pot(372, 872, 34, 28);
    s += `<rect x="340" y="414" width="320" height="466" fill="#3a2414" opacity=".08"/>`;
    s += `<rect x="340" y="414" width="12" height="466" fill="#cdb48f"/><rect x="648" y="414" width="12" height="466" fill="#c4a983"/><rect x="340" y="240" width="320" height="160" fill="url(#dFan)"/>`;
    for (let i = 1; i < 12; i++) { const a = Math.PI * (1 + i / 12); s += `<path d="M500 400L${f(500 + Math.cos(a) * 170)} ${f(400 + Math.sin(a) * 170)}" stroke="#2e3431" stroke-width="2.4"/>`; }
    s += `<path d="M440 400A60 60 0 0 1 560 400M380 400A120 120 0 0 1 620 400" fill="none" stroke="#2e3431" stroke-width="2.6"/><circle cx="500" cy="400" r="22" fill="#2e3431"/><rect x="340" y="398" width="320" height="16" fill="#3f5a4c"/>`;
    s += `</g><path d="M292 880V400A208 208 0 0 1 708 400V880" fill="none" stroke="#fbf3e4" stroke-width="2" opacity=".6"/>`;
    s += `<rect x="330" y="874" width="340" height="9" rx="2" fill="#efe6d6"/><rect x="330" y="874" width="340" height="2" fill="#fffaf0"/>`;
    /* lantern */
    s += `<g transform="translate(780 330)"><path d="M0 0h-30v8" stroke="#2e3431" stroke-width="4" fill="none"/><circle id="dlampg" cx="0" cy="40" r="110" fill="url(#dLamp)" opacity="0"/><path d="M-12 14h24l6 10-6 40h-24l-6-40z" fill="#2e3431"/><path d="M-8 24h16l-3 36h-10z" fill="#ffe2a6" id="dlamp" opacity=".55"/><path d="M-16 14L0 0 16 14" fill="#2e3431"/></g>`;
    /* mailboxes */
    const names = ['Haddad', 'Khoury', 'Nassar', 'Saab', 'Abi Nader'];
    s += `<rect x="104" y="514" width="178" height="214" rx="8" fill="#3f5a4c"/><rect x="104" y="514" width="178" height="5" rx="2" fill="#a7c2ad" opacity=".5"/><rect x="112" y="728" width="162" height="8" fill="#5b4430" opacity=".14"/>`;
    for (let i = 0; i < 6; i++) { const cx = 114 + (i % 2) * 84, cy = 524 + Math.floor(i / 2) * 66;
      s += `<rect x="${cx}" y="${cy}" width="78" height="60" rx="4" fill="#4f6e5d"/><path d="M${cx + 12} ${cy + 44}H${cx + 66}" stroke="#2a3a33" stroke-width="3" stroke-linecap="round"/>`;
      if (i < 5) s += `<rect x="${cx + 8}" y="${cy + 9}" width="62" height="20" rx="2" fill="#d8b66d"/><text x="${cx + 39}" y="${cy + 23}" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-size="11" fill="#5a3d1c">${names[i]}</text>`;
      else s += `<rect x="${cx + 5}" y="${cy + 6}" width="68" height="26" rx="3" fill="#fbf1d8" stroke="#f0c54a" stroke-width="2"/><text id="np" x="${cx + 39}" y="${cy + 24}" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-style="italic" font-size="12" fill="#a9603f">your name</text><rect id="npring" x="${cx - 3}" y="${cy - 3}" width="84" height="66" rx="7" fill="none" stroke="#f0c54a" stroke-width="3"/>`; }
    /* doorbell panel */
    s += `<rect x="732" y="560" width="64" height="150" rx="8" fill="#c9a25a"/><rect x="736" y="564" width="56" height="142" rx="6" fill="none" stroke="#e6c97f" stroke-width="1.5"/><circle cx="764" cy="590" r="10" fill="#8a6a2e"/>`;
    for (let i = 0; i < 4; i++) s += `<rect x="744" y="${614 + i * 22}" width="22" height="14" rx="2" fill="#fbf1d8"/><circle ${i === 3 ? 'id="bell"' : ''} cx="780" cy="${621 + i * 22}" r="5" fill="${i === 3 ? '#e6dcc6' : '#f3e8cf'}" stroke="#8a6a2e" stroke-width="1"/>`;
    /* steps, mat, floor */
    s += `<rect x="250" y="880" width="500" height="34" fill="${C.stL}"/><rect x="250" y="880" width="500" height="3" fill="#fbf3e4"/><rect x="210" y="914" width="580" height="34" fill="#e7d6bb"/><rect x="210" y="914" width="580" height="3" fill="#fbf3e4"/><rect x="250" y="908" width="500" height="6" fill="#7a624b" opacity=".18"/>`;
    s += `<rect x="420" y="868" width="160" height="16" rx="3" fill="#b88a5c"/><text x="500" y="881" text-anchor="middle" font-family="Amiri,serif" font-size="13" fill="#6e4524">أهلا</text>`;
    s += `<path id="dspill" d="M340 880H660L760 1000H240Z" fill="#ffe2a6" opacity="0"/><rect x="-600" y="948" width="2200" height="80" fill="#d9c09e"/>`;
    for (let x = -600; x < 1600; x += 40) s += `<path d="M${x} 948l20 26 20-26M${x} 1000l20-26 20 26" stroke="#c4a47f" stroke-width="1.4" fill="none"/>`;
    /* plants */
    s += PK.jasmine(205, 872, 1.15) + PK.pot(205, 948, 96, 80);
    s += PK.geranium(800, 896, 1.3) + PK.pot(800, 948, 66, 54) + PK.basil(860, 910, .8) + PK.pot(860, 948, 50, 40);
    s += '<g transform="translate(1010 0) scale(-1 1)">' + PK.bougainvillea() + '</g>';
    /* cat */
    s += `<g transform="translate(670 914)"><ellipse cx="0" cy="-12" rx="30" ry="13" fill="#c98f3e"/><path d="M-18-16q8-5 16 0M2-18q8-5 16 0" stroke="#a8722c" stroke-width="2.4" fill="none" opacity=".7"/><circle cx="26" cy="-17" r="11" fill="#c98f3e"/><path d="M19-25l3-10 6 7zM29-26l5-9 3 9z" fill="#c98f3e"/><path d="M22-16q3 2 6 0M29-16q3 2 6 0" stroke="#5a3d1c" stroke-width="1.2" fill="none"/><path d="M-28-6q-14 2-10 10 3 4 14 2" stroke="#c98f3e" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;
    s += `<rect id="dglow" x="0" y="300" width="1000" height="700" fill="url(#dGlow)" opacity="0"/>`;
    return s + '</svg>';
  }

  /* one leaf of the front door: painted panelled wood, a glazed top with a wrought-iron grille, brass fittings, wear */
  function leafSVG(side) {
    const P = 'lf' + side, R = side === 'R', free = R ? 6 : 154, hinge = R ? 156 : 0;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 466" preserveAspectRatio="none"><defs>
<linearGradient id="${P}p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5f8572"/><stop offset=".55" stop-color="#4c6e5c"/><stop offset="1" stop-color="#3f5f4e"/></linearGradient>
<linearGradient id="${P}bv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6e9682"/><stop offset=".5" stop-color="#557a67"/><stop offset="1" stop-color="#43624f"/></linearGradient>
<linearGradient id="${P}gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dcae"/><stop offset="1" stop-color="#d9a66c"/></linearGradient>
<radialGradient id="${P}br" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#f6dc96"/><stop offset=".55" stop-color="#c39645"/><stop offset="1" stop-color="#7a5a22"/></radialGradient>
<filter id="${P}gr" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".02 .45" numOctaves="3" seed="${R ? 4 : 8}"/><feColorMatrix values="0 0 0 0 .12 0 0 0 0 .18 0 0 0 0 .14 0 0 0 .9 -.32"/></filter></defs>`;
    s += `<rect width="160" height="466" fill="url(#${P}p)"/>`;
    /* glazed top with an iron grille */
    s += `<rect x="16" y="20" width="128" height="182" rx="2" fill="#3a5546"/><rect x="16" y="20" width="128" height="3" fill="#86a896" opacity=".7"/><rect x="16" y="20" width="3" height="182" fill="#86a896" opacity=".5"/>`;
    s += `<rect x="24" y="28" width="112" height="166" fill="url(#${P}gl)"/><path d="M24 28h60L24 120Z" fill="#fff" opacity=".22"/><path d="M90 28h22L40 194H24Z" fill="#fff" opacity=".12"/>`;
    let g = ''; for (let x = 38; x < 136; x += 14) g += `M${x} 28V194`; g += 'M24 62H136M24 160H136';
    s += `<path d="${g}" stroke="#262b28" stroke-width="2.4"/>`;
    for (let x = 31; x < 130; x += 28) s += `<path d="M${x} 62c0-10 14-10 14 0s14 10 14 0" stroke="#262b28" stroke-width="2" fill="none"/><path d="M${x} 160c0 10 14 10 14 0s14-10 14 0" stroke="#262b28" stroke-width="2" fill="none"/>`;
    s += `<circle cx="80" cy="111" r="16" fill="none" stroke="#262b28" stroke-width="2.4"/><circle cx="80" cy="111" r="5" fill="#262b28"/><path d="M24 194H136" stroke="#2f4a3c" stroke-width="3"/>`;
    /* rail with a letter slot or a knocker */
    if (!R) s += `<rect x="46" y="216" width="68" height="12" rx="2" fill="url(#${P}br)"/><rect x="52" y="220" width="56" height="4" rx="1" fill="#2a1d10"/>`;
    else s += `<circle cx="80" cy="222" r="7" fill="url(#${P}br)"/><circle cx="80" cy="240" r="13" fill="none" stroke="url(#${P}br)" stroke-width="4.2"/><path d="M80 228v-4" stroke="#7a5a22" stroke-width="2"/>`;
    /* two raised panels */
    for (const [y, h] of [[262, 92], [366, 82]]) {
      s += `<rect x="18" y="${y}" width="124" height="${h}" rx="2" fill="#3c5a4a"/><rect x="18" y="${y}" width="124" height="2.5" fill="#2e4639"/><rect x="18" y="${y + h - 2.5}" width="124" height="2.5" fill="#7ba08c" opacity=".7"/>`;
      const x0 = 26, x1 = 134, y0 = y + 8, y1 = y + h - 8, b = 12;
      s += `<path d="M${x0} ${y0}H${x1}L${x1 - b} ${y0 + b}H${x0 + b}Z" fill="#6f9582"/><path d="M${x0} ${y0}L${x0 + b} ${y0 + b}V${y1 - b}L${x0} ${y1}Z" fill="#628a76"/>`;
      s += `<path d="M${x1} ${y0}V${y1}L${x1 - b} ${y1 - b}V${y0 + b}Z" fill="#45675a"/><path d="M${x0} ${y1}H${x1}L${x1 - b} ${y1 - b}H${x0 + b}Z" fill="#3e5e4f"/>`;
      s += `<rect x="${x0 + b}" y="${y0 + b}" width="${x1 - x0 - 2 * b}" height="${y1 - y0 - 2 * b}" fill="#557a67"/><path d="M${x0 + b} ${y0 + b}H${x1 - b}" stroke="#86ab97" stroke-width="1.2" opacity=".7"/>`;
    }
    s += `<rect y="452" width="160" height="14" fill="#3a5546"/><path d="M8 458h30M60 460h18M110 457h26" stroke="#a7c2ad" stroke-width="1" opacity=".35"/>`;
    /* hinges, the meeting edge, wear */
    for (const y of [44, 232, 412]) s += `<rect x="${R ? 148 : 0}" y="${y}" width="12" height="26" rx="2" fill="#2b2f2c"/><circle cx="${R ? 154 : 6}" cy="${y + 6}" r="1.6" fill="#555"/><circle cx="${R ? 154 : 6}" cy="${y + 20}" r="1.6" fill="#555"/>`;
    s += R ? `<rect x="0" width="7" height="466" fill="#3f5f4e"/><rect x="0" width="2" height="466" fill="#86a896" opacity=".6"/>` : `<rect x="157" width="3" height="466" fill="#253a2f"/>`;
    s += `<rect x="${hinge}" width="4" height="466" fill="#1f3128" opacity=".5"/>`;
    for (let i = 0; i < 7; i++) { const x = 10 + (i * 37) % 140, y = 30 + (i * 83) % 420; s += `<path d="M${x} ${y}l${6 + i % 3 * 3} ${-1 - i % 2}" stroke="#b9cfc2" stroke-width=".9" opacity=".35"/>`; }
    /* brass knob, and on the right leaf the lock and key */
    s += `<ellipse cx="${free + (R ? 5 : -5)}" cy="304" rx="7" ry="7" fill="#2a1d10" opacity=".3"/><circle cx="${free + (R ? 4 : -4)}" cy="300" r="7" fill="url(#${P}br)"/>`;
    if (R) s += `<rect x="9" y="318" width="14" height="34" rx="6" fill="url(#${P}br)"/><circle cx="16" cy="330" r="2.8" fill="#1d140a"/><path d="M16 331v9" stroke="#1d140a" stroke-width="2.4"/>
<g id="dkey"><path d="M16 333H50" stroke="#d8b66d" stroke-width="4.5" stroke-linecap="round"/><path d="M24 333v6M30 333v5" stroke="#d8b66d" stroke-width="3"/><circle cx="60" cy="333" r="11" fill="none" stroke="#d8b66d" stroke-width="5"/><circle cx="60" cy="333" r="11" fill="none" stroke="#fff3c6" stroke-width="1" opacity=".6"/><path d="M60 344q4 22-8 34" stroke="#BC7658" stroke-width="1.8" fill="none"/><rect x="42" y="372" width="18" height="22" rx="4" fill="#BC7658" transform="rotate(-12 51 383)"/></g>`;
    s += `<rect width="160" height="466" filter="url(#${P}gr)" style="mix-blend-mode:multiply" opacity=".55"/>`;
    return s + '</svg>';
  }

  /* ---------- walking through a door: shared by sign-up and log-in ---------- */

  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* post the form in the background; a redirect means the server accepted it (and set the session cookie).
     Where it redirects to is kept by the server and /continue goes there, so the walk always ends on the right page. */
  async function send(form) {
    try {
      const r = await fetch(form.getAttribute('action') || location.pathname + location.search, { method: 'POST', body: new FormData(form), redirect: 'manual', credentials: 'same-origin' });
      return { ok: r.type === 'opaqueredirect' || (r.status >= 300 && r.status < 400), r };
    } catch (err) { return { ok: false, r: null }; }
  }
  /* dolly through the doorway: zoom on a log scale (so the speed feels even), drift the doorway to the middle of the
     screen, a soft step rhythm, and the warm light from inside taking over; then go to the next page */
  function walkThrough(scene, doorEl, url) {
    const html = document.documentElement, vw = innerWidth, vh = innerHeight;
    const sr = scene.getBoundingClientRect(), dr = doorEl.getBoundingClientRect();
    const dx = dr.left + dr.width / 2, dy = dr.top + dr.height * .6;
    scene.style.transformOrigin = `${dx - sr.left}px ${dy - sr.top}px`;
    scene.style.willChange = 'transform';
    const light = document.createElement('div'); light.className = 'walk-light'; html.appendChild(light);
    html.classList.add('walking');
    const S = Math.max(7, 2.8 * vh / dr.height), N = 60, kf = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, e = (1 - Math.cos(Math.PI * t)) / 2, s = Math.pow(S, e);
      const bob = -2.2 * (1 - Math.cos(t * Math.PI * 8)) / 2 * (1 - t);
      kf.push({ transform: `translate(${((vw / 2 - dx) * e).toFixed(2)}px,${((vh * .5 - dy) * e + bob).toFixed(2)}px) scale(${s.toFixed(4)})` });
    }
    const go = () => { try { sessionStorage.setItem('bc-door', '1'); } catch (err) { /* private mode */ } location.href = url; };
    /* two frames so the scene is on its own layer before it starts moving: no stutter on the first step */
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const a = scene.animate(kf, { duration: 2300, delay: 200, easing: 'linear', fill: 'forwards' });
      light.animate([{ opacity: 0 }, { opacity: 0, offset: .42 }, { opacity: .6, offset: .74 }, { opacity: 1, offset: .88 }, { opacity: 1 }], { duration: 2300, delay: 200, easing: 'ease-in', fill: 'forwards' });
      /* start loading the next page as soon as the light is full, so there is no wait at the end */
      let went = false; const once = () => { if (!went) { went = true; go(); } };
      setTimeout(once, 200 + 2300 * .9); a.finished.then(once, once);
    }));
  }
  /* the back button should show the page at rest again, not frozen mid-walk */
  addEventListener('pageshow', ev => { if (ev.persisted && document.documentElement.classList.contains('walking')) location.reload(); });


  if (page === 'login') return loginPage();

  const main = document.getElementById('main'), card = main.querySelector('.form-card');
  const sc = document.createElement('div'); sc.className = 'reg-scene'; sc.setAttribute('aria-hidden', 'true');
  sc.innerHTML = `<div class="sky">${BC.sky('a', 0)}</div><div class="door">${door()}</div>`;
  /* lay the two 3D leaves exactly over the doorway of the painted arch */
  const doorBox = sc.querySelector('.door'), ov = document.createElement('div'); ov.className = 'dov';
  ov.innerHTML = `<div class="lf l">${leafSVG('L')}<i class="sh"></i></div><div class="lf r">${leafSVG('R')}<i class="sh"></i></div>`;
  doorBox.appendChild(ov);
  const place = () => {
    const svg = doorBox.querySelector('svg'), m = svg.getScreenCTM(); if (!m) return;
    const pt = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(m); };
    const a = pt(340, 414), b = pt(660, 880), r = svg.getBoundingClientRect();
    Object.assign(ov.style, { left: (a.x - r.left) + 'px', top: (a.y - r.top) + 'px', width: (b.x - a.x) + 'px', height: (b.y - a.y) + 'px' });
    ov.style.setProperty('--p', Math.round((b.y - a.y) * 2.6) + 'px');
  };
  new ResizeObserver(place).observe(doorBox); doorBox.addEventListener('animationend', place); requestAnimationFrame(place);
  const side = document.createElement('div'); side.className = 'reg-side';
  main.prepend(sc); main.appendChild(side); side.appendChild(card);
  const say = document.querySelector('.reg-say'); if (say) main.appendChild(say);
  const icons = { name: '<path d="M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6.5 7.5c.6-3.2 3.2-5 6.5-5s5.9 1.8 6.5 5"/>', phone: '<rect x="5.5" y="2" width="9" height="16" rx="2"/><path d="M8.5 15h3"/>', email: '<rect x="2.5" y="4.5" width="15" height="11" rx="2"/><path d="m3 5.5 7 5.5 7-5.5"/>', password: '<rect x="4" y="9" width="12" height="8.5" rx="2"/><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9"/>', confirm: '<rect x="4" y="9" width="12" height="8.5" rx="2"/><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9M7.5 13.3l1.8 1.7 3.2-3.3"/>' };
  for (const [id, pth] of Object.entries(icons)) { const inp = card.querySelector('#' + id); if (!inp) continue; const w = document.createElement('div'); w.className = 'ic'; inp.before(w); w.appendChild(inp); w.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${pth}</svg>`); }
  const $ = id => document.getElementById(id), np = $('np'), note = document.querySelector('.reg-say .note b'), noteBase = note.textContent;
  const fit = () => { np.removeAttribute('textLength'); np.removeAttribute('lengthAdjust'); if (np.getComputedTextLength() > 60) { np.setAttribute('textLength', '60'); np.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } };
  const upd = () => {
    const n = $('name').value.trim(), ph = $('phone').value.replace(/\D/g, ''), pw = $('password').value, cf = $('confirm').value;
    const ok = [n.length > 1, ph.length >= 7, pw.length >= 8 && /[a-z]/i.test(pw) && /\d/.test(pw), false]; ok[3] = ok[2] && cf === pw;
    np.textContent = ok[0] ? n : data.your_name; np.setAttribute('font-style', ok[0] ? 'normal' : 'italic'); np.setAttribute('fill', ok[0] ? '#5a3d1c' : '#a9603f'); fit();
    sc.classList.toggle('st-name', ok[0]); sc.classList.toggle('st-bell', ok[1]); sc.classList.toggle('st-key', ok[2]); sc.classList.toggle('st-open', ok[3]);
    ok.forEach((v, i) => card.querySelectorAll('.reg-progress i')[i].classList.toggle('on', v));
    [['name', ok[0]], ['phone', ok[1]], ['password', ok[2]], ['confirm', ok[3]]].forEach(([id, v]) => $(id).parentElement.classList.toggle('ok', v));
    note.textContent = ok[3] ? (ok[0] ? data.ready_name.replace('{name}', n.split(/\s+/)[0]) : data.ready) : noteBase;
  };
  ['name', 'phone', 'password', 'confirm'].forEach(id => $(id).addEventListener('input', upd)); upd();
  /* "Create account": first the phone code (otp.js), then the account is created quietly in the background;
     only when the server says yes do we walk through the open door. */
  const form = card.querySelector('form'); let busy = false;
  form.addEventListener('submit', async e => {
    if (busy || e.defaultPrevented) return;
    if (!sc.classList.contains('st-open')) return;               /* not ready: the page's own checks show what's missing */
    e.preventDefault(); busy = true;
    if (form.dataset.needCode === '1' && !form.dataset.verified) {
      const ok = await window.bcOtp({ purpose: 'signup', phone: $('phone').value });
      if (ok === 'error') { HTMLFormElement.prototype.submit.call(form); return; }   /* e.g. number already used: the server explains */
      if (!ok) { busy = false; $('phone').focus(); return; }
      form.dataset.verified = '1';
    }
    if (reduced()) { HTMLFormElement.prototype.submit.call(form); return; }
    card.classList.add('sending');
    const res = await send(form);
    if (!res.ok) { busy = false; card.classList.remove('sending'); HTMLFormElement.prototype.submit.call(form); return; } /* the server found a problem: show its page with the messages */
    walkThrough(sc, ov, data.next);
  });

  /* =====================================================================================================
     LOG IN – "welcome back": not the building's front door this time, but your own door on the landing.
     Type who you are and the stairwell light clicks on; type your password and your key goes in the lock;
     the right key turns and you walk into your flat. The wrong one: the door rattles and stays shut.
     ===================================================================================================== */
  function landing() {
    reseed(91);
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-250 0 1600 1000" preserveAspectRatio="xMidYMax slice"><defs>
<linearGradient id="lIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe6bd"/><stop offset="1" stop-color="#eec38a"/></linearGradient>
<linearGradient id="lSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9dbccb"/><stop offset=".55" stop-color="#f1c9a0"/><stop offset="1" stop-color="#f8ddb0"/></linearGradient>
<radialGradient id="lGlow" cx="690" cy="360" r="440" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".85"/><stop offset=".5" stop-color="#ffe7b0" stop-opacity=".25"/><stop offset="1" stop-color="#ffe7b0" stop-opacity="0"/></radialGradient>
<radialGradient id="lLamp" cx="548" cy="650" r="70" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff1c8" stop-opacity=".9"/><stop offset="1" stop-color="#fff1c8" stop-opacity="0"/></radialGradient>
<linearGradient id="lShaft" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".5"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></linearGradient>
<clipPath id="lDoor"><rect x="410" y="420" width="180" height="460"/></clipPath>
<clipPath id="lWin"><path d="M836 600V392A84 84 0 0 1 1004 392V600Z"/></clipPath></defs>`;
    /* two-tone stairwell paint: plaster above, a warm dado below, a little wear */
    s += `<rect x="-600" y="-200" width="2200" height="840" fill="#efe2c9"/>`;
    for (let i = 0; i < 46; i++) s += `<ellipse cx="${f(rr(-600, 1600))}" cy="${f(rr(-150, 620))}" rx="${f(rr(60, 180))}" ry="${f(rr(30, 90))}" fill="${pick(['#e8d8ba', '#f4e9d4', '#ead9bd'])}" opacity=".5"/>`;
    s += `<rect x="-600" y="636" width="2200" height="250" fill="#d6a97f"/>`;
    for (let i = 0; i < 60; i++) { const x = rr(-600, 1600), y = rr(660, 870); s += `<path d="M${f(x)} ${f(y)}h${f(rr(8, 30))}" stroke="${pick(['#c89870', '#e2bb94'])}" stroke-width="1.2" opacity=".5"/>`; }
    s += `<rect x="-600" y="630" width="2200" height="10" fill="#b8865c"/><rect x="-600" y="630" width="2200" height="2.5" fill="#e9c49c"/>`;
    /* the stairwell window: evening sky, Beirut rooftops (water tanks, a solar heater), an iron grille, herbs on the sill */
    s += `<path d="M836 600V392A84 84 0 0 1 1004 392V600Z" fill="#5b4430" opacity=".14" transform="translate(8 8)"/>`;
    s += `<g clip-path="url(#lWin)"><rect x="830" y="300" width="180" height="310" fill="url(#lSky)"/><circle cx="968" cy="500" r="24" fill="#fff0c8" opacity=".9"/>`;
    for (const [x, w, y, c] of [[830, 50, 520, '#cfae90'], [876, 40, 548, '#c39f82'], [912, 56, 506, '#d9bb9c'], [962, 48, 534, '#c7a487']]) {
      s += `<rect x="${x}" y="${y}" width="${w}" height="${610 - y}" fill="${c}"/>`;
      for (let wy = y + 14; wy < 600; wy += 24) for (let wx = x + 7; wx < x + w - 8; wx += 14) s += `<rect x="${wx}" y="${wy}" width="6" height="10" fill="${rnd() < .35 ? '#ffd98e' : '#8a6e58'}" opacity=".8"/>`;
    }
    s += `<rect x="922" y="488" width="18" height="18" rx="3" fill="#8d9aa1"/><rect x="920" y="486" width="22" height="5" rx="2" fill="#a9b6bc"/><path d="M846 520l26-14v14z" fill="#4b6b86"/><path d="M846 520l26-14" stroke="#c8d6de" stroke-width="1"/><path d="M990 534v-24M984 514h12" stroke="#5a4636" stroke-width="1.4"/></g>`;
    let gr = ''; for (let x = 856; x < 1000; x += 22) gr += `M${x} 320V600`; gr += 'M836 470H1004';
    s += `<path d="${gr}" stroke="#2e3431" stroke-width="2.2" clip-path="url(#lWin)"/><path d="M836 600V392A84 84 0 0 1 1004 392V600" fill="none" stroke="#f3ebdc" stroke-width="12"/><path d="M836 600V392A84 84 0 0 1 1004 392V600" fill="none" stroke="#2e3431" stroke-width="2.4"/>`;
    s += `<path d="M836 470A84 84 0 0 1 1004 470" fill="none" stroke="#2e3431" stroke-width="2" opacity=".0"/>`;
    s += `<path d="M836 600L700 880H560L836 470Z" fill="url(#lShaft)" opacity=".5"/>`;
    s += PK.geranium(880, 588, .62) + PK.pot(880, 606, 40, 30) + PK.basil(962, 590, .55) + PK.pot(962, 606, 34, 26);
    s += `<rect x="820" y="600" width="200" height="14" rx="2" fill="#f1e9da"/><rect x="820" y="600" width="200" height="3" fill="#fffaf0"/><rect x="826" y="614" width="188" height="5" fill="#5b4430" opacity=".12"/>`;
    /* stairs rising to the next floor, against the wall, with an iron banister and a wooden handrail */
    let prof = 'M300 880'; for (let i = 0; i < 14; i++) { const x = 300 - i * 56, y = 880 - i * 32; prof += `V${y - 32}H${x - 56}`; }
    s += `<path d="${prof}V622L-33 880Z" fill="#e6d6ba"/>`;
    for (let i = 0; i < 14; i++) { const x = 300 - i * 56, y = 880 - (i + 1) * 32; s += `<rect x="${x - 56}" y="${y}" width="56" height="4" fill="#fbf3e4"/><rect x="${x - 2}" y="${y}" width="2" height="32" fill="#c8b08c" opacity=".7"/>`; }
    s += `<path d="M-484 622L-33 880" stroke="#c8b08c" stroke-width="3"/>`;
    for (let i = 0; i < 14; i++) { const x = 300 - i * 56 - 28, y = 880 - (i + 1) * 32; s += `<path d="M${x} ${y}V${y - 150}" stroke="#2e3431" stroke-width="2.2"/>${i % 2 ? '' : `<circle cx="${x}" cy="${y - 70}" r="7" fill="none" stroke="#2e3431" stroke-width="1.8"/>`}`; }
    s += `<rect x="286" y="690" width="14" height="190" rx="2" fill="#5e3f2a"/><circle cx="293" cy="686" r="10" fill="#6b4a33"/><path d="M293 688L-456 270" stroke="#5e3f2a" stroke-width="9" stroke-linecap="round"/><path d="M293 684L-456 266" stroke="#9b7556" stroke-width="2.5" opacity=".7"/>`;
    /* apartment number tile, the timer light switch, the wall lamp */
    s += `<rect x="474" y="344" width="52" height="44" rx="6" fill="#efe6d4"/><rect x="479" y="349" width="42" height="34" rx="4" fill="#6f8fa3"/><text x="500" y="374" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-size="21" fill="#fbf7ee">7</text>`;
    s += `<rect x="638" y="548" width="28" height="44" rx="5" fill="#f6efe2" stroke="#d8ccb6" stroke-width="1.5"/><circle id="ltimer" cx="652" cy="570" r="7.5" fill="#e3a35c" stroke="#b97a35" stroke-width="1.2"/>`;
    s += `<rect id="lglow" x="-600" y="-200" width="2200" height="1200" fill="url(#lGlow)"/>`;
    s += `<g transform="translate(690 330)"><path d="M0 0v-14h-12" stroke="#2e3431" stroke-width="3" fill="none"/><rect x="-8" y="-2" width="16" height="8" rx="2" fill="#2e3431"/><circle id="lbulb" cx="0" cy="24" r="18" fill="#fff3d6"/><circle cx="0" cy="24" r="18" fill="none" stroke="#e8d6b4" stroke-width="2"/><path d="M-8 16a10 10 0 0 1 8-6" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/></g>`;
    /* your flat, seen through the doorway: hall walls, a window at sunset, the sofa, a lamp, a rug on the wood floor */
    s += `<g clip-path="url(#lDoor)"><rect x="410" y="420" width="180" height="460" fill="url(#lIn)"/>`;
    s += `<path d="M410 420H590L560 470H440Z" fill="#f5dcaa"/><path d="M410 420L440 470V800L410 880Z" fill="#e9bf86"/><path d="M590 420L560 470V800L590 880Z" fill="#e2b277"/><rect x="440" y="470" width="120" height="330" fill="#f8e4ba"/>`;
    s += `<rect x="464" y="500" width="72" height="130" fill="url(#lSky)"/><path d="M464 600h14v-22h12v30h16v-40h14v26h16v36h-72z" fill="#d2b394" opacity=".9"/><circle cx="518" cy="590" r="9" fill="#fff0c8" opacity=".9"/><path d="M500 500V630M464 560H536" stroke="#8a6a48" stroke-width="2.5"/><rect x="462" y="498" width="76" height="134" fill="none" stroke="#efe2c9" stroke-width="4"/>`;
    s += `<path d="M452 494q4 70-2 146h16q-6-70-2-146z" fill="#c47a58"/><path d="M548 494q-4 70 2 146h-16q6-70 2-146z" fill="#b86d4c"/>`;
    s += `<path d="M418 520l16 10v40l-16-6z" fill="#6f8fa3" opacity=".8"/><path d="M418 520l16 10v40l-16-6z" fill="none" stroke="#c9a25a" stroke-width="2"/>`;
    s += `<path d="M410 880L440 800H560L590 880Z" fill="#c99560"/>`;
    let pl = ''; for (let i = 0; i <= 6; i++) pl += `M${410 + i * 30} 880L${440 + i * 20} 800`; s += `<path d="${pl}" stroke="#a8743f" stroke-width="1.2" opacity=".5"/>`;
    s += `<path d="M446 866L460 812H540L554 866Z" fill="#a9603f" opacity=".85"/><path d="M452 860L464 818H536L548 860Z" fill="none" stroke="#e0b06a" stroke-width="1.4" opacity=".7"/>`;
    s += `<rect x="452" y="716" width="96" height="44" rx="9" fill="#3f5a4c"/><rect x="452" y="700" width="96" height="26" rx="9" fill="#4f6e5d"/><rect x="462" y="706" width="24" height="20" rx="5" fill="#c9a25a"/><rect x="514" y="706" width="24" height="20" rx="5" fill="#e8cfa8"/><path d="M460 760v8M540 760v8" stroke="#3a2a1c" stroke-width="3"/>`;
    s += `<circle cx="548" cy="650" r="70" fill="url(#lLamp)"/><path d="M548 790V650" stroke="#3a2a1c" stroke-width="2"/><path d="M538 636h20l6 16h-32z" fill="#e8cfa8"/>`;
    s += PK.basil(426, 850, .45) + PK.pot(426, 872, 26, 22);
    s += `<rect x="410" y="420" width="180" height="460" fill="#3a2414" opacity=".06"/></g>`;
    s += `<path id="lspill" d="M410 880H590L650 1000H350Z" fill="#ffe2a6" opacity="0"/>`;
    /* marble door frame and threshold */
    s += `<path d="M386 884V400H614V884H590V420H410V884Z" fill="#f1e9da"/><path d="M386 400H614V420H386Z" fill="#e8dcc6"/><path d="M392 430q8 120-2 260M606 470q-8 140 2 300" stroke="#cbbfa8" stroke-width="1.2" fill="none" opacity=".7"/><path d="M386 884V400H614V884" fill="none" stroke="#5b4430" stroke-width="1.5" opacity=".18"/>`;
    s += `<rect x="400" y="876" width="200" height="10" rx="2" fill="#efe6d6"/><rect x="400" y="876" width="200" height="2.5" fill="#fffaf0"/>`;
    /* the landing floor: speckled granito tiles */
    s += `<rect x="-600" y="884" width="2200" height="140" fill="#e2d3b8"/>`;
    let sp = ''; for (let i = 0; i < 420; i++) sp += `<circle cx="${f(rr(-600, 1600))}" cy="${f(rr(888, 1000))}" r="${f(rr(.8, 2.4))}" fill="${pick(['#b9a487', '#c98f6a', '#8f9a8a', '#f7efe0', '#a58a6a'])}"/>`;
    s += sp; let tl = ''; for (let x = -600; x < 1600; x += 90) tl += `M${x} 884L${x - 30} 1000`; tl += 'M-600 940H1600'; s += `<path d="${tl}" stroke="#cdb894" stroke-width="1.4"/>`;
    s += `<rect x="-600" y="884" width="2200" height="6" fill="#5b4430" opacity=".1"/>`;
    /* doormat, shoes left at the door, a snake plant */
    s += `<rect x="428" y="888" width="144" height="20" rx="3" fill="#b88a5c"/><rect x="428" y="888" width="144" height="20" rx="3" fill="none" stroke="#9a6d42" stroke-width="2"/><text x="500" y="903" text-anchor="middle" font-family="Amiri,serif" font-size="13" fill="#6e4524">أهلين</text>`;
    s += `<g transform="translate(598 902)"><path d="M0 14q2-12 16-12h16q10 0 10 9v5z" fill="#6b4630"/><path d="M2 14h40" stroke="#3a2a1c" stroke-width="2.4"/><path d="M8 6q8-4 16 0" stroke="#8a6248" stroke-width="2" fill="none"/></g>`;
    s += `<g transform="translate(622 916)"><path d="M0 14q2-12 16-12h16q10 0 10 9v5z" fill="#5e3d2a"/><path d="M2 14h40" stroke="#3a2a1c" stroke-width="2.4"/><path d="M8 6q8-4 16 0" stroke="#7d573f" stroke-width="2" fill="none"/></g>`;
    s += snake(760, 898, 1) + PK.pot(760, 960, 82, 66);
    s += `<rect id="ldim" x="-600" y="-200" width="2200" height="1240" fill="#28303a" opacity=".16"/>`;
    return s + '</svg>';
  }
  /* sansevieria: stiff upright blades, banded, with yellow margins */
  function snake(x, top, k) {
    reseed(19); let s = '';
    const blades = []; for (let i = 0; i < 14; i++) blades.push([rr(-26, 26) * k, rr(130, 250) * k, rr(-40, 40) * k, rr(22, 32) * k, pick(['#2f4a2a', '#365530', '#3f6236', '#2b4427'])]);
    blades.sort((a, b) => b[1] - a[1]);
    for (const [ox, h, lean, w, col] of blades) {
      const bx = x + ox, tx = bx + lean, ty = top - h;
      s += `<path d="M${f(bx - w / 2)} ${f(top)}Q${f(bx - w / 2 + lean * .3)} ${f(top - h * .55)} ${f(tx)} ${f(ty)}Q${f(bx + w / 2 + lean * .3)} ${f(top - h * .55)} ${f(bx + w / 2)} ${f(top)}Z" fill="${col}" stroke="#cdbb55" stroke-width="${f(1.6 * k)}"/>`;
      for (let j = 1; j < 7; j++) { const t = j / 7.5, cx = bx + lean * t * t * .9 + lean * .3 * t * (1 - t) * 2, cy = top - h * t, ww = w * (1 - t * .8);
        s += `<path d="M${f(cx - ww / 2 + 1)} ${f(cy)}q${f(ww / 4)} ${f(-3 * k)} ${f(ww / 2)} 0t${f(ww / 2 - 2)} 0" stroke="#8fb06e" stroke-width="${f(1.8 * k)}" fill="none" opacity=".45"/>`; }
      s += `<path d="M${f(bx - w * .15)} ${f(top - 4)}Q${f(bx - w * .15 + lean * .3)} ${f(top - h * .5)} ${f(tx - 1)} ${f(ty + 10)}" stroke="#bcd89a" stroke-width="1" fill="none" opacity=".35"/>`;
    }
    return s;
  }
  /* your own front door: stained walnut, four bevelled panels, peephole, brass lever, lock and a brass kick plate */
  function aptLeaf() {
    const P = 'al';
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 460" preserveAspectRatio="none"><defs>
<linearGradient id="${P}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5f40"/><stop offset=".5" stop-color="#734d33"/><stop offset="1" stop-color="#5e3d28"/></linearGradient>
<radialGradient id="${P}br" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#f6dc96"/><stop offset=".55" stop-color="#c39645"/><stop offset="1" stop-color="#7a5a22"/></radialGradient>
<linearGradient id="${P}kp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9c97a"/><stop offset="1" stop-color="#a47a32"/></linearGradient>
<filter id="${P}gr" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".012 .32" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .2 0 0 0 0 .12 0 0 0 0 .06 0 0 0 .9 -.3"/></filter></defs>`;
    s += `<rect width="180" height="460" fill="url(#${P}w)"/>`;
    for (const [x0, x1] of [[16, 80], [92, 154]]) for (const [y0, y1] of [[26, 206], [236, 420]]) {
      const b = 10;
      s += `<rect x="${x0 - 3}" y="${y0 - 3}" width="${x1 - x0 + 6}" height="${y1 - y0 + 6}" rx="1" fill="#4a2f1e"/>`;
      s += `<path d="M${x0} ${y0}H${x1}L${x1 - b} ${y0 + b}H${x0 + b}Z" fill="#9a6d4c"/><path d="M${x0} ${y0}L${x0 + b} ${y0 + b}V${y1 - b}L${x0} ${y1}Z" fill="#8a603f"/>`;
      s += `<path d="M${x1} ${y0}V${y1}L${x1 - b} ${y1 - b}V${y0 + b}Z" fill="#5a3a26"/><path d="M${x0} ${y1}H${x1}L${x1 - b} ${y1 - b}H${x0 + b}Z" fill="#4f3221"/>`;
      s += `<rect x="${x0 + b}" y="${y0 + b}" width="${x1 - x0 - 2 * b}" height="${y1 - y0 - 2 * b}" fill="#76503a"/><path d="M${x0 + b} ${y0 + b}H${x1 - b}" stroke="#b08566" stroke-width="1" opacity=".7"/>`;
    }
    s += `<circle cx="86" cy="128" r="6" fill="url(#${P}br)"/><circle cx="86" cy="128" r="2.4" fill="#1d140a"/>`;
    s += `<rect x="60" y="214" width="52" height="15" rx="2" fill="url(#${P}br)"/><text x="86" y="225.5" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-size="10" fill="#4a3210">٧ · 7</text>`;
    s += `<rect y="430" width="180" height="30" fill="url(#${P}kp)" opacity=".9"/><path d="M0 431h180" stroke="#fff3c6" stroke-width="1" opacity=".6"/><path d="M14 444h40M90 450h30" stroke="#fff3c6" stroke-width=".8" opacity=".35"/>`;
    for (const y of [40, 220, 396]) s += `<rect x="0" y="${y}" width="9" height="28" rx="2" fill="url(#${P}br)"/><circle cx="4.5" cy="${y + 7}" r="1.4" fill="#5a4220"/><circle cx="4.5" cy="${y + 21}" r="1.4" fill="#5a4220"/>`;
    s += `<rect x="173" width="7" height="460" fill="#4a2f1e"/><rect x="173" width="1.5" height="460" fill="#b08566" opacity=".6"/><rect x="0" width="4" height="460" fill="#2a1a10" opacity=".45"/>`;
    /* lever handle and lock */
    s += `<ellipse cx="166" cy="256" rx="6" ry="13" fill="url(#${P}br)"/><path d="M166 250H136" stroke="url(#${P}br)" stroke-width="6.5" stroke-linecap="round"/><path d="M164 248H138" stroke="#fff3c6" stroke-width="1.2" opacity=".6"/>`;
    s += `<rect x="160" y="278" width="13" height="26" rx="5" fill="url(#${P}br)"/><circle cx="166.5" cy="288" r="2.6" fill="#1d140a"/><path d="M166.5 289v7" stroke="#1d140a" stroke-width="2.2"/>`;
    s += `<g id="lkey"><path d="M166.5 291H134" stroke="#d8b66d" stroke-width="4.5" stroke-linecap="round"/><path d="M158 291v6M152 291v5" stroke="#d8b66d" stroke-width="3"/><circle cx="124" cy="291" r="10" fill="none" stroke="#d8b66d" stroke-width="5"/><circle cx="124" cy="291" r="10" fill="none" stroke="#fff3c6" stroke-width="1" opacity=".6"/><path d="M124 301q-3 20 6 32" stroke="#3f5a4c" stroke-width="1.8" fill="none"/><path d="M122 330l9-2 6 14-9 4z" fill="#BC7658"/><circle cx="128" cy="334" r="1.6" fill="#f3d9c9"/></g>`;
    s += `<rect width="180" height="460" filter="url(#${P}gr)" style="mix-blend-mode:multiply" opacity=".6"/>`;
    return s + '</svg>';
  }

  function loginPage() {
    const main = document.getElementById('main'), card = main.querySelector('.form-card'), $ = id => document.getElementById(id);
    const sc = document.createElement('div'); sc.className = 'reg-scene lg'; sc.setAttribute('aria-hidden', 'true');
    sc.innerHTML = `<div class="door">${landing()}</div>`;
    const doorBox = sc.querySelector('.door'), ov = document.createElement('div'); ov.className = 'dov';
    ov.innerHTML = `<div class="lf l">${aptLeaf()}<i class="sh"></i></div>`; doorBox.appendChild(ov);
    const place = () => {
      const svg = doorBox.querySelector('svg'), m = svg.getScreenCTM(); if (!m) return;
      const pt = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(m); };
      const a = pt(410, 420), b = pt(590, 880), r = svg.getBoundingClientRect();
      Object.assign(ov.style, { left: (a.x - r.left) + 'px', top: (a.y - r.top) + 'px', width: (b.x - a.x) + 'px', height: (b.y - a.y) + 'px' });
      ov.style.setProperty('--p', Math.round((b.y - a.y) * 2.6) + 'px');
    };
    new ResizeObserver(place).observe(doorBox); doorBox.addEventListener('animationend', place); requestAnimationFrame(place);
    const side = document.createElement('div'); side.className = 'reg-side';
    main.prepend(sc); main.appendChild(side); side.appendChild(card);
    const say = document.querySelector('.reg-say'); if (say) main.appendChild(say);
    const note = document.querySelector('.reg-say .note b');

    const icons = { identifier: '<rect x="5.5" y="2" width="9" height="16" rx="2"/><path d="M8.5 15h3"/>', password: '<path d="M12.5 3.5a4 4 0 1 1-3.1 6.5L3.5 16v-2.5H6V11h2.5"/><circle cx="13" cy="7" r="1"/>' };
    for (const [id, pth] of Object.entries(icons)) { const inp = $(id); if (!inp) continue; const w = document.createElement('div'); w.className = 'ic'; inp.before(w); w.appendChild(inp); w.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${pth}</svg>`); }

    const idf = $('identifier'), pw = $('password');
    const upd = () => {
      const a = idf.value.trim().length >= 3, b = a && pw.value.length > 0;
      sc.classList.toggle('st-light', a); sc.classList.toggle('st-key', b);
      if (!sc.classList.contains('st-open')) note.textContent = b ? data.key : a ? data.light : data.base;
    };
    idf.addEventListener('input', upd); pw.addEventListener('input', upd); upd();

    /* after logging in: /continue goes wherever the server decided (?next=, an invite, or your building) */
    const dest = data.next;
    const form = card.querySelector('form'); let busy = false;
    const showErr = msg => { card.querySelector('.lg-err')?.remove(); form.insertAdjacentHTML('beforebegin', `<p class="lg-err" role="alert"></p>`); card.querySelector('.lg-err').textContent = msg; };
    form.addEventListener('submit', async e => {
      if (busy || e.defaultPrevented || reduced()) return;
      e.preventDefault(); busy = true; card.classList.add('sending'); sc.classList.add('st-light', 'st-key');
      const res = await send(form);
      if (res.ok) {
        card.querySelector('.lg-err')?.remove();
        sc.classList.add('st-open'); note.textContent = data.open;
        setTimeout(() => walkThrough(sc, ov, dest), 1350);
        return;
      }
      if (res.r && res.r.status === 401) {
        /* wrong key: it jiggles, the door rattles, and stays shut */
        const doc = new DOMParser().parseFromString(await res.r.text(), 'text/html');
        const tok = doc.querySelector('input[name=csrf_token]'); if (tok) form.querySelector('input[name=csrf_token]').value = tok.value;
        const msg = doc.querySelector('.flash-error, .flash')?.textContent.trim() || data.wrong_msg;
        sc.classList.remove('st-locked'); void sc.offsetWidth; sc.classList.add('st-locked');
        setTimeout(() => sc.classList.remove('st-locked'), 900);
        showErr(msg); note.textContent = data.wrong;
        busy = false; card.classList.remove('sending'); pw.select();
        return;
      }
      busy = false; card.classList.remove('sending'); HTMLFormElement.prototype.submit.call(form); /* anything unexpected: let the page handle it normally */
    });
    /* a server-side failed attempt (no JS path) lands here with a flash message: show it in the card instead */
    const fl = document.querySelector('.flashes .flash-error'); if (fl) { showErr(fl.textContent.trim()); fl.closest('.flashes').style.display = 'none'; }
  }
})();
