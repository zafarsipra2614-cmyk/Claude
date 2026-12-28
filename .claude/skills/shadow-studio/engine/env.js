// Environments and props. All drawn in world units.

// ---------- particles & light ----------
function rain(g, t, x0, y0, w, h, n = 220, a = .35, slant = .18, speed = 900) {
  g.save(); g.strokeStyle = `rgba(180,195,240,${a})`; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i < n; i++) {
    const L = 14 + hash(i * 3.1) * 16, sp = speed * (.8 + hash(i * 7.7) * .5);
    const y = y0 + ((hash(i) * h + t * sp) % h), x = x0 + ((hash(i * 1.7) * w + y * slant) % w);
    g.moveTo(x, y); g.lineTo(x + L * slant, y + L);
  }
  g.stroke(); g.restore();
}
function motes(g, t, x0, y0, w, h, n, col, a, rise = 6) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x = x0 + ((hash(i * 2.3) * w + Math.sin(t * .4 + i) * 14 + t * 4 * (hash(i) - .5)) % w + w) % w;
    const y = y0 + ((hash(i * 5.1) * h - t * rise * (.5 + hash(i * 9.3)) ) % h + h) % h;
    g.fillStyle = `rgba(${col},${a * (.4 + .6 * Math.abs(Math.sin(t * .9 + i)))})`; g.beginPath(); g.arc(x, y, .8 + hash(i * 4.4) * 1.8, 0, 7); g.fill();
  }
  g.restore();
}
function embers(g, t, cx, cy, spread, n, a = 1, up = 40) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const life = (t * (.15 + hash(i) * .2) + hash(i * 3.3)) % 1;
    const x = cx + (hash(i * 1.9) - .5) * spread + Math.sin(t * 1.3 + i) * 18, y = cy - life * up * 8 + hash(i * 2.7) * 60;
    const al = a * Math.sin(life * Math.PI);
    g.fillStyle = `rgba(255,${150 + (hash(i * 6.1) * 80) | 0},70,${al})`; g.beginPath(); g.arc(x, y, 1.2 + hash(i * 8.8) * 2.2, 0, 7); g.fill();
  }
  g.restore();
}
function beam(g, pts, col, a0, a1, from, to) {
  g.save(); g.globalCompositeOperation = 'lighter';
  const gr = g.createLinearGradient(...from, ...to); gr.addColorStop(0, `rgba(${col},${a0})`); gr.addColorStop(1, `rgba(${col},${a1})`);
  g.fillStyle = gr; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); g.fill(); g.restore();
}
function vign(g, a = .75, cx = W / 2, cy = H / 2) { const v = g.createRadialGradient(cx, cy, H * .25, cx, cy, H * .95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,6,${a})`); g.fillStyle = v; g.fillRect(-W, -H, W * 3, H * 3); }
function tint(g, col, a, mode = 'source-over') { g.save(); g.globalCompositeOperation = mode; g.fillStyle = col; g.globalAlpha = a; g.fillRect(-W, -H, W * 3, H * 3); g.restore(); }
// seven-segment digits for the alarm clock
function seg7(g, txt, x, y, s, col) {
  const S = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  const seg = { a: [[0, 0], [1, 0]], b: [[1, 0], [1, 1]], c: [[1, 1], [1, 2]], d: [[0, 2], [1, 2]], e: [[0, 1], [0, 2]], f: [[0, 0], [0, 1]], g: [[0, 1], [1, 1]] };
  g.save(); g.strokeStyle = col; g.lineWidth = s * .22; g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = s * .6;
  let cx = x;
  for (const ch of txt) {
    if (ch === ':') { g.fillStyle = col; g.beginPath(); g.arc(cx + s * .15, y + s * .55, s * .1, 0, 7); g.arc(cx + s * .15, y + s * 1.45, s * .1, 0, 7); g.fill(); cx += s * .45; continue; }
    for (const k of S[ch] || '') { const [p, q] = seg[k]; g.beginPath(); g.moveTo(cx + p[0] * s, y + p[1] * s); g.lineTo(cx + q[0] * s, y + q[1] * s); g.stroke(); }
    cx += s * 1.5;
  }
  g.restore();
}
function hand2(g, x, y, s, skin = KIT.skin, sleeve = KIT.hood, ang = 0) {   // a big close-up hand with sleeve, pointing along ang
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  g.fillStyle = rgba(sleeve, 1.1); g.strokeStyle = rgba(sleeve, .35); g.lineWidth = 3; g.beginPath(); g.roundRect(-620, -26, 590, 52, 18); g.fill(); g.stroke();   // the sleeve always runs out of frame
  g.strokeStyle = rgba(sleeve, .6); g.beginPath(); g.moveTo(-40, -24); g.lineTo(-40, 24); g.stroke();
  g.fillStyle = skin; g.strokeStyle = rgba(skin, .42); g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 36, 28, 0, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(18, -24, 12, 9, -.5, 0, 7); g.fill(); g.stroke();
  g.restore();
}

// ---------- the bedroom (wide set, x 0..2200, floor y 600) ----------
// o: { dawn 0..1, curtains 0..1 open, lamp, dust 0..1, wilt 0..1, rainA, kitInBed (lump), phoneGlow, clock '1:50' }
const BR = { floor: 600, win: [1040, 250, 112], desk: [1360, 1880], shelfY: 236, stand: [650, 770] };
function bedSet(g, F, o) {
  g.fillStyle = '#1a1d30'; g.strokeStyle = '#4e5375'; g.lineWidth = 3;
  g.beginPath(); g.roundRect(60, F - 230, 28, 230, 9); g.fill(); g.stroke();
  g.fillStyle = '#23274a'; g.beginPath(); g.roundRect(60, F - 110, 560, 66, 14); g.fill(); g.stroke();
  g.fillStyle = '#323860'; g.beginPath(); g.roundRect(78, F - 132, 532, 30, 12); g.fill(); g.stroke();
  g.fillStyle = '#b4b1c8'; g.strokeStyle = '#86849f'; g.beginPath(); g.roundRect(96, F - 162, 140, 40, 18); g.fill(); g.stroke();
  g.fillStyle = '#1a1d30'; g.fillRect(70, F - 44, 16, 44); g.fillRect(596, F - 44, 16, 44);
  const lump = o.kitInBed ? 1 : 0, top = lump ? [[150, F - 120], [200, F - 176], [300, F - 186], [420, F - 168], [520, F - 150], [612, F - 138]] : [[180, F - 120], [200, F - 142], [400, F - 146], [612, F - 136]];
  const bg2 = g.createLinearGradient(0, F - 200, 0, F - 70); bg2.addColorStop(0, '#4b5394'); bg2.addColorStop(1, '#2a305c');
  g.fillStyle = bg2; g.beginPath(); g.moveTo(top[0][0], F - 70); g.lineTo(...top[0]); for (let i = 1; i < top.length - 1; i++) g.quadraticCurveTo(...top[i], (top[i][0] + top[i + 1][0]) / 2, (top[i][1] + top[i + 1][1]) / 2); g.lineTo(...top[top.length - 1]); g.lineTo(616, F - 70); g.closePath(); g.fill();
  g.strokeStyle = '#6a70a2'; g.lineWidth = 3; g.stroke();
  if (lump) { g.save(); g.translate(168, F - 150); head(g, KIT, EXPR.zoned, { back: true }); g.restore(); }
  if (o.phoneGlow) glow(g, 230, F - 190, 160, '150,205,255', .5 * o.phoneGlow);
}
function bedroom(g, t, o = {}) {
  const dawn = o.dawn || 0, F = BR.floor;
  const wallTop = mix('#0e1020', '#3a2c34', dawn), wallBot = mix('#171a2e', '#4a3a3e', dawn);
  const wg = g.createLinearGradient(0, 0, 0, F); wg.addColorStop(0, wallTop); wg.addColorStop(1, wallBot);
  g.fillStyle = wg; g.fillRect(-400, -400, 3000, F + 400);
  g.fillStyle = 'rgba(255,255,255,.018)'; for (let x = -400; x < 2600; x += 46) g.fillRect(x, -400, 18, F + 400);
  g.fillStyle = mix('#0c0d18', '#2c2226', dawn); g.fillRect(-400, F, 3000, 400);
  g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 2; for (let x = -400; x < 2600; x += 170) { g.beginPath(); g.moveTo(x, F + 4); g.lineTo(x - 90, F + 300); g.stroke(); }
  g.fillStyle = mix('#090a14', '#22191c', dawn); g.fillRect(-400, F - 16, 3000, 16);
  // faded mountain poster above the bed: the dream he forgot
  g.save(); g.translate(330, 190); g.fillStyle = mix('#1d2036', '#4a3c40', dawn); g.fillRect(-90, -64, 180, 128); g.strokeStyle = mix('#3a3e5c', '#7a6a66', dawn); g.lineWidth = 4; g.strokeRect(-90, -64, 180, 128);
  g.fillStyle = mix('#2a3050', '#7a6070', dawn); g.beginPath(); g.moveTo(-80, 54); g.lineTo(-20, -30); g.lineTo(10, 10); g.lineTo(40, -14); g.lineTo(80, 54); g.fill();
  g.fillStyle = mix('#5a6080', '#e8d0b0', dawn); g.beginPath(); g.moveTo(-20, -30); g.lineTo(-30, -16); g.lineTo(-10, -16); g.fill();
  g.strokeStyle = mix('#8a6a3a', '#ffb547', dawn); g.lineWidth = 2; g.beginPath(); g.moveTo(-20, -30); g.lineTo(-20, -48); g.stroke(); g.fillStyle = mix('#8a3a2a', '#e8503a', dawn); g.fillRect(-20, -48, 14, 8);
  g.restore();
  // window with curtains
  const [wx, wy, R] = BR.win;
  const sky = g.createLinearGradient(0, wy - R, 0, wy + R); sky.addColorStop(0, mix('#0b1030', '#7d6aa8', dawn)); sky.addColorStop(1, mix('#1a2050', '#ffb070', dawn));
  g.fillStyle = sky; g.beginPath(); g.arc(wx, wy, R, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(wx, wy, R, 0, 7); g.clip();
  if (dawn > .05) { glow(g, wx + 20, wy + R * .6, 160, '255,190,110', .55 * dawn); g.fillStyle = `rgba(255,226,170,${dawn})`; g.beginPath(); g.arc(wx + 20, wy + R * .55, 26, 0, 7); g.fill(); }
  else { g.fillStyle = 'rgba(230,232,250,.9)'; g.beginPath(); g.arc(wx + 44, wy - 46, 18, 0, 7); g.fill(); g.fillStyle = mix('#0b1030', '#7d6aa8', dawn); g.beginPath(); g.arc(wx + 52, wy - 51, 15, 0, 7); g.fill(); }
  g.fillStyle = mix('#070912', '#3a2a40', dawn); for (let i = 0; i < 9; i++) { const bx = wx - R + i * 28, bh = 26 + hash(i * 3) * 70; g.fillRect(bx, wy + R - bh, 24, bh); if (dawn < .5) { g.fillStyle = 'rgba(255,210,120,.6)'; if (hash(i) > .5) g.fillRect(bx + 8, wy + R - bh + 10, 4, 4); g.fillStyle = mix('#070912', '#3a2a40', dawn); } }
  if ((o.rainA || 0) > 0) { rain(g, t, wx - R, wy - R, R * 2, R * 2, 60, o.rainA * .5, .25, 500); for (let i = 0; i < 14; i++) { const dy = (t * (20 + hash(i) * 40) + hash(i * 3) * 200) % (R * 2); g.fillStyle = `rgba(200,215,255,${.35 * o.rainA})`; g.beginPath(); g.arc(wx - R + hash(i * 5) * R * 2, wy - R + dy, 2.5, 0, 7); g.fill(); } }
  g.restore();
  g.strokeStyle = mix('#5e6385', '#b09080', dawn); g.lineWidth = 7; g.beginPath(); g.arc(wx, wy, R, 0, 7); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(wx - R, wy); g.lineTo(wx + R, wy); g.moveTo(wx, wy - R); g.lineTo(wx, wy + R); g.stroke();
  const open = o.curtains ?? 0, cw = lerp(R * 1.05, R * .35, open);
  g.fillStyle = mix('#3a2440', '#7a3a44', dawn); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
  for (const sd of [-1, 1]) { g.beginPath(); const x0 = wx + sd * (R + 40), x1 = wx + sd * (R + 40) - sd * cw * 1.25; g.moveTo(x0, wy - R - 40); g.lineTo(x1, wy - R - 40); g.quadraticCurveTo(x1 + sd * 12, wy, x1 + sd * 24 * open, wy + R + 60); g.lineTo(x0, wy + R + 60); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.18)'; for (let k = 1; k < 4; k++) { const xx = lerp(x0, x1, k / 4); g.beginPath(); g.moveTo(xx, wy - R - 36); g.lineTo(xx + sd * 6, wy + R + 56); g.stroke(); } g.strokeStyle = 'rgba(0,0,0,.35)'; }
  g.fillStyle = '#2a2a3a'; g.fillRect(wx - R - 70, wy - R - 48, 2 * R + 140, 8);
  // light through the window
  const bcol = dawn > .3 ? '255,196,130' : '160,175,255', ba = (dawn > .3 ? .16 * dawn : .045) * (.4 + .6 * Math.max(open, dawn > .3 ? 0 : 1));
  beam(g, [[wx - R * .8, wy + R * .5], [wx + R * .8, wy + R * .5], [wx - R * 1.4, F], [wx - R * 4, F]], bcol, ba * 1.6, ba * .3, [wx, wy], [wx - R * 2.5, F]);
  if (dawn > .3) motes(g, t, wx - R * 3.6, wy, R * 3.4, F - wy, 50, '255,210,150', .5 * dawn);
  // wall clock
  const ck = [820, 150], CR = 34; g.fillStyle = '#1c1f33'; g.beginPath(); g.arc(...ck, CR, 0, 7); g.fill(); g.strokeStyle = '#8a8fb0'; g.lineWidth = 4; g.stroke();
  g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r0 = i % 3 ? CR - 9 : CR - 12; g.lineWidth = i % 3 ? 1.6 : 2.8; g.beginPath(); g.moveTo(ck[0] + Math.cos(a) * r0, ck[1] + Math.sin(a) * r0); g.lineTo(ck[0] + Math.cos(a) * (CR - 5), ck[1] + Math.sin(a) * (CR - 5)); g.stroke(); }
  const [hh, mm] = (o.clock || STORY.times.night).split(':').map(Number), ma = mm / 60 * 6.2832 - 1.5708, ha = ((hh % 12) + mm / 60) / 12 * 6.2832 - 1.5708;
  g.strokeStyle = '#e4e1ee'; g.lineWidth = 4.6; g.beginPath(); g.moveTo(...ck); g.lineTo(ck[0] + Math.cos(ha) * 16, ck[1] + Math.sin(ha) * 16); g.stroke();
  g.lineWidth = 2.8; g.beginPath(); g.moveTo(...ck); g.lineTo(ck[0] + Math.cos(ma) * 26, ck[1] + Math.sin(ma) * 26); g.stroke(); g.fillStyle = '#ffb547'; g.beginPath(); g.arc(...ck, 3.6, 0, 7); g.fill();
  bedSet(g, F, o);
  // nightstand + alarm clock
  const [s0, s1] = BR.stand; g.fillStyle = '#1a1d30'; g.strokeStyle = '#4e5375'; g.beginPath(); g.roundRect(s0, F - 120, s1 - s0, 120, 6); g.fill(); g.stroke();
  g.strokeStyle = '#2e3250'; g.beginPath(); g.moveTo(s0 + 8, F - 60); g.lineTo(s1 - 8, F - 60); g.stroke(); g.fillStyle = '#6a6f92'; g.fillRect((s0 + s1) / 2 - 8, F - 92, 16, 5); g.fillRect((s0 + s1) / 2 - 8, F - 34, 16, 5);
  g.fillStyle = '#0a0b12'; g.beginPath(); g.roundRect(s0 + 18, F - 162, 84, 42, 8); g.fill(); g.strokeStyle = '#3a3e5c'; g.stroke();
  seg7(g, o.alarm || STORY.times.night, s0 + 30, F - 154, 12, o.alarmOn === false ? 'rgba(255,60,50,.25)' : '#ff4a3a');
  // desk, lamp, books, laptop, plant, chair
  const [d0, d1] = BR.desk; g.fillStyle = '#2a2236'; g.strokeStyle = '#54486a'; g.lineWidth = 3;
  g.beginPath(); g.roundRect(d0, F - 190, d1 - d0, 18, 4); g.fill(); g.stroke(); g.fillRect(d0 + 20, F - 172, 16, 172); g.fillRect(d1 - 36, F - 172, 16, 172);
  const lampOn = o.lamp ? 1 : 0;
  g.strokeStyle = '#6a6488'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(d1 - 110, F - 190); g.lineTo(d1 - 130, F - 270); g.lineTo(d1 - 80, F - 310); g.stroke();
  g.fillStyle = lampOn ? '#e8c37a' : '#4a4466'; g.beginPath(); g.moveTo(d1 - 98, F - 322); g.lineTo(d1 - 50, F - 296); g.lineTo(d1 - 70, F - 278); g.closePath(); g.fill();
  if (lampOn) { beam(g, [[d1 - 72, F - 290], [d1 - 56, F - 300], [d1 + 20, F - 190], [d1 - 260, F - 190]], '255,210,140', .28, .05, [d1 - 60, F - 296], [d1 - 120, F - 190]); glow(g, d1 - 64, F - 292, 240, '255,190,110', .45); }
  const dust = o.dust || 0, books = [['#7a3a44', 70], ['#3a5a7a', 54], ['#8a7a3a', 62], ['#3a6a5a', 48]];
  let by = F - 190; books.forEach(([c, w], i) => { const h = 14; g.fillStyle = c; g.fillRect(d0 + 80 + i * 3, by - h, 120 - w * .3, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(d0 + 84 + i * 3, by - h + 3, 100 - w * .3, 2); by -= h; });
  if (dust > 0) { g.fillStyle = `rgba(160,155,170,${.5 * dust})`; g.fillRect(d0 + 86, by - 3, 112, 3); }
  g.fillStyle = '#3a3a4e'; g.beginPath(); g.roundRect(d0 + 230, F - 200, 150, 10, 3); g.fill(); g.fillStyle = '#4a4a62'; g.fillRect(d0 + 236, F - 204, 138, 4);
  if (dust > 0) { g.fillStyle = `rgba(160,155,170,${.45 * dust})`; g.fillRect(d0 + 236, F - 206, 138, 2); }
  const wilt = o.wilt || 0; g.fillStyle = '#5a3e3a'; g.beginPath(); g.moveTo(d0 + 420, F - 190); g.lineTo(d0 + 456, F - 190); g.lineTo(d0 + 462, F - 226); g.lineTo(d0 + 414, F - 226); g.fill();
  g.strokeStyle = mix('#4a8a5a', '#6a6a3a', wilt); g.lineWidth = 4; for (let k = 0; k < 5; k++) { const a = -1.57 + (k - 2) * .45 + wilt * (k - 2) * .35; g.beginPath(); g.moveTo(d0 + 438, F - 226); g.quadraticCurveTo(d0 + 438 + Math.cos(a) * 20, F - 226 + Math.sin(a) * 30 + wilt * 22, d0 + 438 + Math.cos(a) * 36, F - 226 + Math.sin(a) * 34 + wilt * 44); g.stroke(); }
  g.fillStyle = '#1e1a2a'; g.strokeStyle = '#3e3656'; g.beginPath(); g.roundRect(d0 - 140, F - 250, 16, 150, 6); g.fill(); g.stroke(); g.beginPath(); g.roundRect(d0 - 140, F - 110, 100, 16, 5); g.fill(); g.stroke(); g.fillRect(d0 - 96, F - 94, 12, 94);   // chair pulled out, clear of the desk
  // shelf with the DREAMS notebook
  const sy = BR.shelfY; g.fillStyle = '#2a2236'; g.fillRect(d0 + 40, sy, 360, 12);
  const spines = [['#5a3a5a', 18, 70], ['#3a4a6a', 22, 80], ['#6a5a3a', 16, 64], ['dreams', 30, 86], ['#3a5a4a', 20, 72], ['#5a3a3a', 18, 76], ['#4a4a6a', 24, 68]];
  let sx = d0 + 60; for (const [c, w, h] of spines) {
    if (c === 'dreams') { if (!o.noNotebook) { g.fillStyle = '#7a3a2a'; g.fillRect(sx, sy - h, w, h); g.fillStyle = '#ffcf6a'; g.save(); g.translate(sx + w / 2 + 5, sy - h / 2); g.rotate(-Math.PI / 2); g.font = '700 15px Gaegu'; g.textAlign = 'center'; g.fillText(STORY.dreams.spine, 0, 0); g.restore(); } BR.notebook = [sx, sy - h, w, h]; }
    else { g.fillStyle = c; g.fillRect(sx, sy - h, w, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(sx + 3, sy - h + 8, w - 6, 3); }
    sx += w + 3;
  }
  if (dust > 0) { g.fillStyle = `rgba(160,155,170,${.4 * dust})`; g.fillRect(d0 + 60, sy - 90, 220, 2); }
}

// ---------- city skyline & buildings ----------
function skyline(g, t, y, n, h0, h1, col, winA, seed, x0 = -200, x1 = 1600, winCol = '255,206,120') {
  g.fillStyle = col; let x = x0, i = 0;
  while (x < x1) {
    const w = 50 + hash(seed + i) * 90, h = h0 + hash(seed + i * 3.3) * (h1 - h0);
    g.fillRect(x, y - h, w, h + 400);
    if (winA > 0) { for (let wy = y - h + 12; wy < y - 8; wy += 16) for (let wx = x + 8; wx < x + w - 8; wx += 14) if (hash(seed + wx * .37 + wy * .91) > .72) { g.fillStyle = `rgba(${winCol},${winA * (.4 + hash(wx + wy) * .6)})`; g.fillRect(wx, wy, 6, 8); } g.fillStyle = col; }
    x += w + 4; i++;
  }
}
function streetlamp(g, x, y, on = 1) {
  g.strokeStyle = '#2a2c40'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 300); g.quadraticCurveTo(x, y - 330, x + 40, y - 330); g.stroke();
  g.fillStyle = '#3a3c50'; g.beginPath(); g.moveTo(x + 22, y - 336); g.lineTo(x + 66, y - 336); g.lineTo(x + 58, y - 322); g.lineTo(x + 30, y - 322); g.fill();
  if (on) { beam(g, [[x + 32, y - 322], [x + 56, y - 322], [x + 170, y], [x - 82, y]], '255,214,150', .2 * on, .03, [x + 44, y - 322], [x + 44, y]); glow(g, x + 44, y - 324, 70, '255,214,150', .6 * on); g.fillStyle = `rgba(255,214,150,${.08 * on})`; g.beginPath(); g.ellipse(x + 44, y + 6, 130, 14, 0, 0, 7); g.fill(); }
}
// a classmate / crowd member: a Kit-shaped bean in another colour
const FOLK = [{ skin: '#dfc6b0', hood: '#5a6a8a', pants: '#2a2e3c' }, { skin: '#9a6a4f', hood: '#7a4a5a', pants: '#262a36' }, { skin: '#e7d6c6', hood: '#4f7a6a', pants: '#2c3044' }, { skin: '#c79a7a', hood: '#6a5a8a', pants: '#283041' }, { skin: '#f0e0d6', hood: '#8a6a4a', pants: '#2b2f3a' }];

// ---------- paper, clocks and the kitchen timer ----------
// a pile of loose pages from base y up to height h; the same seed always gives the same pile, so it can grow in shot
function paperPile(g, x, y, w, h, o = {}) {
  const T = o.layer ?? 9, n = Math.floor(h / T), seed = o.seed ?? 1, lit = o.lit ?? .5, warm = o.warm ?? 0;
  const m3 = (a, b, c) => { const A = hx(a), B = hx(b), D = hx(c); return `rgb(${[0, 1, 2].map(i => lerp(lerp(A[i], B[i], lit), D[i], warm * .75) | 0).join(',')})`; };   // shade, then gold
  const plain = STORY.clean;   // clean episodes: plain white paper, no shading laid over it
  const top = plain ? m3('#c9c5bd', '#f7f3ea', '#ffe3ab') : m3('#5c5a66', '#efe9da', '#ffdf9e'), low = plain ? m3('#bbb7b0', '#e6e1d6', '#f3cd8c') : m3('#3a3944', '#b9b2a4', '#d79a4e');
  for (let i = 0; i < n; i++) {
    const r = hash(seed * 7.3 + i), dx = (hash(seed + i * 3.1) - .5) * w * .1 + Math.sin(i * .21 + seed) * w * .035, ww = w * (.93 + r * .1), yy = y - (i + 1) * T;
    g.fillStyle = r > .45 ? top : low; g.fillRect(x - ww / 2 + dx, yy, ww, T - .8);
    g.fillStyle = plain ? 'rgba(60,54,70,.2)' : 'rgba(10,8,24,.32)'; g.fillRect(x - ww / 2 + dx, yy + T - 2.2, ww, 2.2);
    if (hash(seed * 3 + i * 5.7) > .9 && !o.neat) { const sd = hash(i * 9.1 + seed) > .5 ? 1 : -1; g.save(); g.translate(x + sd * ww * .48 + dx, yy + 3); g.rotate(sd * (.12 + r * .3)); g.fillStyle = top; g.fillRect(-w * .12, 0, w * .24, 3); g.restore(); }   // a loose corner sticking out
  }
  if (n > 0 && !plain) { const sh = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); sh.addColorStop(0, 'rgba(8,6,22,.42)'); sh.addColorStop(.45, 'rgba(8,6,22,0)'); sh.addColorStop(1, 'rgba(8,6,22,.3)'); g.fillStyle = sh; g.fillRect(x - w * .5, y - n * T, w, n * T); }
}
// a kitchen timer: a coloured wedge shows the minutes left and the digits spell them out. left: seconds; ringing shakes it
function kitchenTimer(g, x, y, s, left, T, ringing, held) {
  g.save(); g.translate(x + (ringing ? Math.sin(T * 70) * 2.4 * s : 0), y); if (ringing) g.rotate(Math.sin(T * 55) * .05); g.scale(s, s);
  if (!held) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(4, 70, 66, 9, 0, 0, 7); g.fill(); }
  g.fillStyle = '#b8472f'; for (const d of [-1, 1]) { g.beginPath(); g.roundRect(d * 34 - 9, 56, 18, 15, 5); g.fill(); }
  g.fillStyle = '#d9583b'; g.strokeStyle = '#7c2a1b'; g.lineWidth = 4; g.beginPath(); g.roundRect(-64, -64, 128, 128, 34); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect(-54, -58, 108, 16, 8); g.fill();
  g.fillStyle = '#fbf6ea'; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fill(); g.strokeStyle = '#7c2a1b'; g.lineWidth = 3; g.stroke();
  const k = clamp(left / 300), a0 = -Math.PI / 2;
  if (k > .001) { g.fillStyle = '#ffb547'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 45, a0, a0 + k * Math.PI * 2 - .0001); g.closePath(); g.fill(); }
  g.strokeStyle = '#4a3a34'; g.lineCap = 'round'; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, r = i % 4 ? 43 : 39; g.lineWidth = i % 4 ? 1.6 : 3; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * 47, Math.sin(a) * 47); g.stroke(); }
  g.save(); g.rotate(k * Math.PI * 2); g.fillStyle = '#4a2018'; g.beginPath(); g.roundRect(-4, -40, 8, 26, 4); g.fill(); g.restore();
  g.fillStyle = '#fbf6ea'; g.strokeStyle = '#7c2a1b'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(-31, -16, 62, 32, 12); g.fill(); g.stroke();
  const sec = Math.ceil(left - 1e-6); g.fillStyle = '#2a1c1a'; g.font = '400 29px "Patrick Hand"'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, 0, 10);
  g.restore();
}
// the friends' photo: three friends on a hilltop at sunrise with a space in the middle, or (full) with Kit in it
function friendsPhoto(g, x, y, s, rot, full) {
  g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-104, -80, 216, 176); g.fillStyle = '#f6f1e6'; g.fillRect(-108, -84, 216, 176);
  g.beginPath(); g.rect(-98, -74, 196, 132); g.clip();
  const sky = g.createLinearGradient(0, -74, 0, 40); sky.addColorStop(0, '#7a5a9a'); sky.addColorStop(.6, '#ff9a6a'); sky.addColorStop(1, '#ffd98a'); g.fillStyle = sky; g.fillRect(-98, -74, 196, 132);
  g.fillStyle = '#fff1c8'; g.beginPath(); g.arc(58, 4, 15, 0, 7); g.fill(); glow(g, 58, 4, 70, '255,215,140', .5);
  g.fillStyle = '#4a2a4a'; g.beginPath(); g.moveTo(-98, 34); g.quadraticCurveTo(-50, 14, 0, 28); g.quadraticCurveTo(50, 12, 98, 32); g.lineTo(98, 60); g.lineTo(-98, 60); g.fill();
  g.fillStyle = '#241630'; g.beginPath(); g.moveTo(-98, 52); g.quadraticCurveTo(0, 30, 98, 52); g.lineTo(98, 60); g.lineTo(-98, 60); g.fill();
  const up = { ...POSE.stand(0), hands: [[84, -196], [-42, -86]] }, joy = { ...EXPR.joy, gx: 0, gy: 0 };
  const who = [[FOLK[1], -74, 1, up], [FOLK[2], -38, 1, POSE.stand(0)], [FOLK[3], 48, -1, POSE.stand(0)]]; if (full) who.push([KIT, 4, 1, GESTURE_J('armsUp')]);
  for (const [V, px, d, J] of who) at(g, px, 47, .3, d, () => kit(g, V, joy, J));
  g.restore();
}
function GESTURE_J(n) { return withGesture(POSE.stand(0), n, 0); }
