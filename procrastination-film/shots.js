// The shots. Each takes (g, lt, T): lt = seconds since the shot started (may run a little outside the shot
// during transitions), T = film time. All drawing is in world units (1280x720); the visible frame inside the
// letterbox is roughly y 88..632.
const SHOTS = {};
const at = (g, x, y, s, dir, fn) => { g.save(); g.translate(x, y); g.scale(s * dir, s); const r = fn(); g.restore(); return r; };
const blinkLid = (E, lt, every = 3.7, off = 1.1) => { const p = (lt + off) % every; if (p < .14) E.lid = 1; return E; };

// ---------------- ACT I ----------------
SHOTS.cold = (g, lt) => {
  g.fillStyle = '#020205'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {
    const x = hash(i) * W, sp = 18 + hash(i * 3) * 60, y = (hash(i * 7) * H + lt * sp) % H, r = 2 + hash(i * 5) * 4.5;
    g.fillStyle = `rgba(110,130,200,${.1 + hash(i * 9) * .12})`; g.beginPath(); g.ellipse(x, y, r * .8, r, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(200,215,255,.22)'; g.beginPath(); g.arc(x - r * .3, y - r * .3, r * .3, 0, 7); g.fill();
  }
  const open = ss(1.4, 3.0, lt) * (1 - ss(7.0, 7.6, lt)), z = lerp(2.3, 2.8, lt / 9);
  const E = { ...EXPR.neutral, lid: 1 - open * .62, tilt: .3, bi: 5, bo: -2, gx: 0, gy: 0, mc: ss(2.6, 3.4, lt) * .5, mo: 0, eh: 1 };
  glow(g, W / 2, H / 2 - 10, 260 * open, '220,40,30', .22 * open);
  at(g, W / 2, H / 2 + 6, z, 1, () => head(g, SHADOW, E, { fx: 0 }));
  const fl = Math.max(0, 1 - Math.abs(lt - 8.45) * 9) + Math.max(0, 1 - Math.abs(lt - 8.7) * 12) * .6;
  if (fl > 0) { g.fillStyle = `rgba(200,210,255,${.75 * fl})`; g.fillRect(0, 0, W, H); at(g, W / 2, 600, 1.3, -1, () => later(g, POSE.stand(lt), { smile: .9, lid: .4 })); }
  vign(g, .9);
};
SHOTS.city = (g, lt, T) => {
  const tgt = [688, 497];
  g.save(); applyCam(g, camAt(lt, [[0, 640, 380, 1, 0], [3, 650, 400, 1.15, 0], [12.4, tgt[0], tgt[1], 3.6, .02]]));
  const sky = g.createLinearGradient(0, -200, 0, 720); sky.addColorStop(0, '#05071a'); sky.addColorStop(1, '#1c2050'); g.fillStyle = sky; g.fillRect(-400, -400, 2100, 1400);
  glow(g, 1060, 150, 260, '200,210,255', .25); g.fillStyle = '#e6e8fa'; g.beginPath(); g.arc(1060, 150, 34, 0, 7); g.fill();
  g.fillStyle = 'rgba(20,24,52,.85)'; for (let i = 0; i < 6; i++) { const cx = ((i * 330 + lt * 14) % 1900) - 300; g.beginPath(); g.ellipse(cx, 130 + i % 3 * 40, 220, 34, 0, 0, 7); g.fill(); }
  skyline(g, T, 560, 0, 120, 260, '#0d1030', .35, 11, -400, 1700);
  skyline(g, T, 640, 0, 60, 180, '#080a20', .5, 47, -400, 1700);
  g.fillStyle = '#10122a'; g.fillRect(420, 110, 460, 700); g.strokeStyle = '#1e2144'; g.lineWidth = 4; g.strokeRect(420, 110, 460, 700);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) {
    const x = 470 + c * 66, y = 150 + r * 80, isT = c === 3 && r === 4, lit = isT || hash(r * 7 + c * 13) > .8;
    g.fillStyle = isT ? `rgba(140,190,255,${.75 + .2 * Math.sin(T * 9)})` : lit ? 'rgba(255,200,120,.7)' : '#070815'; g.fillRect(x - 20, y - 27, 40, 54);
    g.strokeStyle = '#1e2144'; g.lineWidth = 3; g.strokeRect(x - 20, y - 27, 40, 54);
    if (isT) { glow(g, x, y, 70, '140,190,255', .4); g.fillStyle = 'rgba(10,12,30,.9)'; g.beginPath(); g.ellipse(x - 4, y + 18, 16, 9, 0, 0, 7); g.fill(); }
  }
  rain(g, T, -300, -200, 1900, 1100, 420, .3);
  g.restore(); vign(g, .8);
};
SHOTS.overhead = (g, lt, T) => {
  g.save(); applyCam(g, camAt(lt, [[0, 640, 300, 1.12, -.22], [12, 652, 268, 1.62, .04]]));
  g.fillStyle = '#0b0c16'; g.fillRect(-300, -300, 1900, 1400);
  for (let x = -300; x < 1600; x += 60) { g.fillStyle = hash(x) > .5 ? '#0e0f1b' : '#0c0d18'; g.fillRect(x, -300, 58, 1400); }
  g.fillStyle = '#151a32'; g.beginPath(); g.ellipse(640, 420, 520, 300, 0, 0, 7); g.fill();
  g.fillStyle = '#1a1d30'; g.strokeStyle = '#3e4366'; g.lineWidth = 4; g.beginPath(); g.roundRect(390, 90, 500, 600, 16); g.fill(); g.stroke();
  g.fillStyle = '#2a2f52'; g.beginPath(); g.roundRect(404, 104, 472, 572, 12); g.fill();
  g.fillStyle = '#9a98b0'; g.beginPath(); g.roundRect(470, 140, 340, 110, 40); g.fill();
  g.fillStyle = '#0a0b12'; g.beginPath(); g.roundRect(920, 160, 110, 110, 10); g.fill(); seg7(g, '1:50', 936, 196, 13, '#ff4a3a');
  const E = blinkLid({ ...ex('tired', 'zoned', ss(2, 8, lt)), gx: .3, gy: -.25 }, lt, 3.4);
  at(g, 640, 210, 1.12, 1, () => head(g, KIT, E, { fx: 0, reflect: .6 }));
  const bg2 = g.createLinearGradient(0, 290, 0, 690); bg2.addColorStop(0, '#4b5394'); bg2.addColorStop(1, '#2c3260');
  g.fillStyle = bg2; g.beginPath(); g.moveTo(404, 300); g.quadraticCurveTo(520, 270, 640, 284); g.quadraticCurveTo(780, 270, 876, 300); g.lineTo(876, 676); g.lineTo(404, 676); g.closePath(); g.fill();
  g.strokeStyle = '#c9c6da'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(410, 300); g.quadraticCurveTo(520, 272, 640, 286); g.quadraticCurveTo(780, 272, 870, 300); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 3; for (const y of [400, 470, 560]) { g.beginPath(); g.moveTo(430, y); g.quadraticCurveTo(640, y - 20 + Math.sin(T * .6) * 3, 850, y + 10); g.stroke(); }
  const th = Math.max(0, Math.sin(lt * 3.1)) ** 8 * 4;
  tube(g, [[720, 300], [760, 250], [742, 210 - th]], 19, rgba(KIT.hood, 1.1), rgba(KIT.hood, .3));
  g.fillStyle = KIT.skin; g.beginPath(); g.arc(742, 208 - th, 13, 0, 7); g.fill();
  g.save(); g.translate(728, 196 - th); g.rotate(-.35); g.fillStyle = '#16182a'; g.beginPath(); g.roundRect(-20, -34, 40, 68, 7); g.fill(); g.strokeStyle = 'rgba(160,210,255,.6)'; g.lineWidth = 2; g.stroke(); g.restore();
  glow(g, 690, 210, 230, '140,195,255', .5 + .08 * Math.sin(T * 7));
  g.restore(); vign(g, .85);
};
SHOTS.eyes = (g, lt, T) => {
  g.fillStyle = '#05060c'; g.fillRect(0, 0, W, H);
  const E = { ...EXPR.zoned, gx: .1, gy: .5 }; if (lt > 4.1 && lt < 4.5) E.lid = 1;
  const z = lerp(8.6, 9.6, lt / 6);
  at(g, 640 + Math.sin(lt * .5) * 8, 330, z, 1, () => head(g, KIT, E, { fx: 0, reflect: .9 }));
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${190 + 25 * Math.sin(T * 5) | 0},${212 + 15 * Math.sin(T * 3) | 0},255)`; g.fillRect(0, 0, W, H); g.restore();
  glow(g, 640, 560, 520, '120,180,255', .18 + .06 * Math.sin(T * 9));
  vign(g, .95);
};
SHOTS.snooze = (g, lt, T) => {
  const hits = [1.9, 4.7], ring = (lt > .3 && lt < 1.9) || (lt > 3.6 && lt < 4.7);
  let shake = ring ? 2 : 0; for (const h of hits) if (lt > h) shake += 16 * Math.exp(-(lt - h) * 7);
  g.save(); applyCam(g, camAt(lt, [[0, 704, 452, 3.1, -.05], [6, 714, 456, 3.6, -.02]]), shake, T);
  bedroom(g, T, { dawn: .12, alarm: lt < 3.3 ? '7:00' : '7:09', alarmOn: !ring || Math.floor(T * 6) % 2 === 0, kitInBed: true });
  if (ring) { g.strokeStyle = 'rgba(255,80,60,.6)'; g.lineWidth = 2; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(710 + s * 52, 438, 10 + k * 7, s < 0 ? 2.4 : -.7, s < 0 ? 3.9 : .7); g.stroke(); } }
  for (const h of hits) { const k = clamp((lt - (h - .28)) / .28), back = clamp((lt - (h + .5)) / .4), p = k * (1 - back); if (p > 0) hand2(g, lerp(880, 726, eout(p)), lerp(250, 418, eout(p)), .46, KIT.skin, KIT.hood, 2.35); }
  g.restore(); vign(g, .8);
};
SHOTS.calendar = (g, lt, T) => {
  g.save(); applyCam(g, camAt(lt, [[0, 600, 360, 1.05, 0], [7, 700, 360, 1.16, .01]]));
  const flick = Math.sin(lt * 14) > 0 ? 1 : 0;
  g.fillStyle = mix('#1c1a2e', '#3a3040', flick * .6); g.fillRect(-200, -200, 1700, 1100);
  g.fillStyle = 'rgba(255,255,255,.02)'; for (let x = -200; x < 1500; x += 46) g.fillRect(x, -200, 18, 1100);
  const days = Math.floor(lt * (2 + lt * 1.6)), base = new Date(2026, 2, 3), d = new Date(base); d.setDate(base.getDate() + days);
  const flip = (lt * (2 + lt * 1.6)) % 1;
  const page = (dd, sy) => { g.save(); g.translate(380, 150); g.scale(1, sy); g.fillStyle = '#e8e2d4'; g.fillRect(0, 0, 340, 400); g.fillStyle = '#b8402e'; g.fillRect(0, 0, 340, 84);
    g.fillStyle = '#f4ede0'; g.font = '700 42px Gaegu'; g.textAlign = 'center'; g.fillText(dd.toLocaleString('en', { month: 'long' }).toUpperCase(), 170, 58);
    g.fillStyle = '#1e1c26'; g.font = '500 210px "Cormorant"'; g.fillText(dd.getDate(), 170, 320); g.restore(); };
  g.fillStyle = '#0a0a12'; g.fillRect(546, 120, 8, 30);
  page(d, 1); const prev = new Date(d); prev.setDate(d.getDate() - 1); if (flip < .3) page(prev, 1 - flip / .3);
  const note = (x, y, r, col, txt, s = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-96, -66, 200, 140); g.fillStyle = col; g.fillRect(-100, -70, 200, 140); g.fillStyle = '#26222e'; g.font = '700 34px Gaegu'; g.textAlign = 'center'; txt.split('\n').forEach((l, i) => g.fillText(l, 0, -8 + i * 38)); g.restore(); };
  note(900, 250, -.06, '#f4d35e', 'START\nMONDAY');
  const strike = ss(2.2, 2.9, lt); if (strike > 0) { g.strokeStyle = '#d6382a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(820, 260); g.lineTo(820 + 170 * strike, 240 + 30 * strike); g.stroke(); }
  if (lt > 4.4) note(940, 430, .05, '#f29bb0', 'START\nTOMORROW', lerp(1.3, 1, eout((lt - 4.4) / .2)));
  if (lt > 5.9) note(1110, 330, -.12, '#9ad1d4', 'NEXT\nWEEK', lerp(1.3, 1, eout((lt - 5.9) / .2)));
  g.restore();
  tint(g, flick ? 'rgba(255,200,140,1)' : 'rgba(30,40,90,1)', .08, 'soft-light'); vign(g, .8);
};
SHOTS.desk = (g, lt, T) => {
  g.save(); applyCam(g, camAt(lt, [[0, 1560, 400, 1.5, 0], [8, 1520, 410, 1.82, 0]]));
  bedroom(g, T, { dawn: .04, dust: .4 + lt * .07, wilt: .5 + lt * .06, clock: '3:20' });
  const web = ss(0, 8, lt), cx = BR.desk[1] - 20, cy = BR.floor - 172;
  g.strokeStyle = `rgba(200,200,220,${.3 * web})`; g.lineWidth = 1; for (let k = 0; k < 6; k++) { const a = Math.PI + k * .3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 60 * web, cy + Math.sin(a) * 60 * web); g.stroke(); }
  for (let r = 1; r < 4; r++) { g.beginPath(); g.arc(cx, cy, r * 16 * web, Math.PI, Math.PI * 1.5); g.stroke(); }
  motes(g, T, 1380, 200, 500, 380, 40, '200,200,230', .35, -6);
  const eyesA = ss(1.6, 2.6, lt) * (1 - ss(6.4, 7.4, lt));
  if (eyesA > 0) { g.globalAlpha = eyesA; at(g, 1870, 300, .55, -1, () => head(g, SHADOW, { ...EXPR.neutral, lid: .4, tilt: .3, bi: 5, mc: .5, gx: .5 }, { fx: 6 })); g.globalAlpha = 1; glow(g, 1860, 300, 60, '220,40,30', .3 * eyesA); }
  g.restore(); vign(g, .85);
};
SHOTS.mirror = (g, lt, T) => {
  const startle = ss(9.4, 9.7, lt);
  g.save(); applyCam(g, camAt(lt, [[0, 640, 340, 1, 0], [9.4, 640, 300, 1.32, 0], [12, 640, 300, 1.34, .02]]), 10 * Math.max(0, 1 - Math.abs(lt - 9.6) * 3), T);
  g.fillStyle = '#132024'; g.fillRect(-200, -200, 1700, 1100);
  g.strokeStyle = '#0c1518'; g.lineWidth = 3; for (let x = -200; x < 1500; x += 70) { g.beginPath(); g.moveTo(x, -200); g.lineTo(x, 900); g.stroke(); } for (let y = -200; y < 900; y += 70) { g.beginPath(); g.moveTo(-200, y); g.lineTo(1500, y); g.stroke(); }
  const bulb = .8 + .2 * Math.sin(T * 30) * (lt > 5.6 && lt < 6.6 ? 1 : 0);
  g.fillStyle = `rgba(255,230,180,${bulb})`; g.fillRect(470, 92, 340, 10); glow(g, 640, 100, 380, '255,220,170', .3 * bulb);
  g.fillStyle = '#2a3236'; g.beginPath(); g.roundRect(410, 110, 460, 380, 20); g.fill();
  g.save(); g.beginPath(); g.roundRect(426, 126, 428, 348, 14); g.clip();
  g.fillStyle = '#0d171a'; g.fillRect(400, 100, 500, 400); g.strokeStyle = '#091013'; for (let x = 400; x < 900; x += 50) { g.beginPath(); g.moveTo(x, 100); g.lineTo(x, 500); g.stroke(); }
  const k = ss(4.0, 6.2, lt), E = { ...EXPR.hollow, gx: 0, gy: .1 };
  const refl = (V, EE, a) => { g.globalAlpha = a; g.fillStyle = V.hood; g.beginPath(); g.ellipse(640, 470, 130, 90, 0, 0, 7); g.fill(); at(g, 640, 300, 1.35, 1, () => head(g, V, EE, { fx: 0 })); g.globalAlpha = 1; };
  refl(KIT, E, 1 - k);
  if (k > 0) { refl(SHADOW, { ...EXPR.neutral, lid: .38, tilt: .35, bi: 6, bo: -3, gx: 0, gy: 0, mc: .9, mo: ss(5, 6, lt) * .25, eh: 1 }, k); glow(g, 640, 300, 120, '230,40,30', .3 * k); }
  g.fillStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(460, 130); g.lineTo(540, 130); g.lineTo(450, 470); g.lineTo(430, 470); g.fill();
  g.restore();
  g.strokeStyle = '#6a7a80'; g.lineWidth = 6; g.beginPath(); g.roundRect(410, 110, 460, 380, 20); g.stroke();
  g.fillStyle = '#d8dde0'; g.beginPath(); g.roundRect(380, 510, 520, 40, 10); g.fill(); g.fillStyle = '#b0b8bc'; g.beginPath(); g.ellipse(640, 520, 120, 14, 0, 0, 7); g.fill();
  g.fillStyle = '#8a9498'; g.fillRect(630, 488, 20, 26); g.fillStyle = '#5a8a9a'; g.beginPath(); g.roundRect(780, 470, 34, 44, 6); g.fill();
  at(g, 470 - startle * 60, 820 + startle * 20, 1.65, 1, () => kit(g, KIT, EXPR.hollow, { ...POSE.stand(lt), back: true }));
  g.restore(); vign(g, .85);
};

// ---------------- chapter cards & ACT II ----------------
SHOTS.ch2 = SHOTS.ch3 = SHOTS.ch4 = SHOTS.ch5 = (g, lt, T) => { g.fillStyle = '#030306'; g.fillRect(0, 0, W, H); motes(g, T, 0, 0, W, H, 60, '200,200,230', .2, 4); vign(g, .9); };
SHOTS.class = (g, lt, T) => {
  const insert = lt > 5 && lt < 9.2;
  if (insert) {
    g.save(); applyCam(g, camAt(lt - 5, [[0, 640, 360, 1.05, -.06], [4.2, 640, 370, 1.22, -.03]]));
    g.fillStyle = '#4a3428'; g.fillRect(-200, -200, 1700, 1100); g.fillStyle = 'rgba(0,0,0,.15)'; for (let y = -200; y < 900; y += 34) g.fillRect(-200, y, 1700, 3);
    g.save(); g.translate(640, 370); g.rotate(-.05); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-268, -232, 540, 470); g.fillStyle = '#f2eee4'; g.fillRect(-270, -236, 540, 470);
    g.fillStyle = '#2a2a36'; g.font = '700 34px Gaegu'; g.textAlign = 'left'; g.fillText('MATH TEST', -240, -190); g.font = '700 26px Gaegu'; g.fillText('name: Kit', 120, -190);
    g.strokeStyle = '#c8c4b8'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-240, -140 + i * 44); g.lineTo(150, -140 + i * 44); g.stroke(); g.fillStyle = '#4a4a5a'; g.fillText(`${i + 1}.  ${['3x + 6 = 21', '7 x 8 = 54', '12 / 4 = 2', 'x = ?', 'area = ?', '45 + 39 =', '2^5 ='][i]}`, -236, -146 + i * 44); }
    g.strokeStyle = '#d6382a'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 1; i < 7; i++) { const y = -158 + i * 44; g.beginPath(); g.moveTo(170, y - 10); g.lineTo(190, y + 10); g.moveTo(190, y - 10); g.lineTo(170, y + 10); g.stroke(); }
    const fk = ss(.4, 1.0, lt - 5); g.fillStyle = '#d6382a'; g.font = '700 200px Gaegu'; g.textAlign = 'center'; g.globalAlpha = fk; g.fillText('F', 160, 120); g.globalAlpha = 1;
    g.lineWidth = 7; g.beginPath(); g.ellipse(160, 52, 92 * fk, 100 * fk, -.2, 0, Math.PI * 2 * fk); g.stroke();
    g.font = '700 30px Gaegu'; g.fillText('see me', 160, 200); g.restore();
    hand2(g, 300 + Math.sin(T * 30) * 1.5, 620, .9, KIT.skin, KIT.hood, -.6);
    g.restore(); vign(g, .85); return;
  }
  g.save(); applyCam(g, camAt(lt, [[0, 640, 330, 1.05, .03], [5, 600, 340, 1.18, .035], [9.2, 600, 330, 1.12, .02], [13, 620, 320, 1.22, .02]]));
  g.fillStyle = '#20282a'; g.fillRect(-200, -200, 1700, 1100); g.fillStyle = '#161c1e'; g.fillRect(-200, 600, 1700, 400);
  g.fillStyle = '#1d3a2e'; g.fillRect(240, 130, 800, 240); g.strokeStyle = '#5a4630'; g.lineWidth = 10; g.strokeRect(240, 130, 800, 240);
  g.fillStyle = 'rgba(230,235,230,.55)'; g.font = '700 32px Gaegu'; g.textAlign = 'left'; g.fillText('TEST TODAY', 280, 180); g.font = '700 26px Gaegu'; g.fillText('3x + 6 = 21     x = ?', 300, 240); g.fillText('area = π r²', 640, 300);
  for (const wx of [1110, 1260]) { g.fillStyle = '#5a6a70'; g.fillRect(wx - 50, 140, 100, 200); beam(g, [[wx - 50, 340], [wx + 50, 340], [wx - 60, 600], [wx - 260, 600]], '200,215,230', .12, .02, [wx, 340], [wx - 120, 600]); }
  const leave = clamp(lt / 6);
  FOLK.forEach((V, i) => { const sx = 760 + i * 90 + leave * (500 + i * 40); if (sx < 1500) at(g, sx, 600, .82, 1, () => kit(g, V, EXPR.neutral, POSE.walk(lt + i, .8))); });
  g.fillStyle = '#4a3a2e'; g.fillRect(540, 470, 240, 14); g.fillRect(560, 484, 12, 116); g.fillRect(748, 484, 12, 116);
  g.fillStyle = '#f2eee4'; g.save(); g.translate(640, 466); g.rotate(-.05); g.fillRect(-40, -4, 80, 6); g.restore();
  const sh = ss(9.4, 10.6, lt);
  if (sh > 0) { g.globalAlpha = sh * .9; at(g, 470, 600, 1.75, 1, () => later(g, POSE.stand(lt), { smile: .8, lid: .45 })); g.globalAlpha = 1; glow(g, 470, 210, 90, '230,40,30', .25 * sh); }
  at(g, 470, 600, 1.0, 1, () => kit(g, KIT, ex('sad', 'hollow', ss(9, 12, lt)), POSE.sitDesk(lt)));
  g.fillStyle = '#3a2e26'; g.beginPath(); g.roundRect(440, 500, 90, 12, 4); g.fill(); g.fillRect(450, 512, 10, 88);
  g.restore(); tint(g, '#6a8a8a', .12, 'soft-light'); vign(g, .85);
};
SHOTS.street = (g, lt, T) => {
  const kx = 300 + lt * 70, F = 590;
  g.save(); applyCam(g, camAt(lt, [[0, kx + 60, 380, 1.12, 0], [16, kx + 60, 380, 1.2, 0]].map(k => [k[0], kx + 60, k[2], k[3], k[4]])));
  g.save(); g.translate(kx * .7, 0); g.fillStyle = '#060818'; g.fillRect(-1200, -300, 3600, 900); skyline(g, T, 260, 0, 60, 200, '#0b0d22', .25, 91, -1200, 2400); g.restore();
  g.fillStyle = '#16131e'; g.fillRect(kx - 1200, 200, 2600, 380);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; for (let y = 210; y < 580; y += 22) { g.beginPath(); g.moveTo(kx - 1200, y); g.lineTo(kx + 1400, y); g.stroke(); }
  const lamp0 = Math.floor((kx - 900) / 460) * 460;
  for (let x = lamp0; x < kx + 1400; x += 460) glow(g, x + 60, F - 170, 300, '255,200,140', .22);   // lamps light the wall so the shadow reads
  // the shadow on the wall: thrown by the lamp behind him, and bigger at every lamp
  const lampX = Math.floor((kx - 44) / 460) * 460 + 44, dist = kx - lampX, grow = lerp(1.3, 3.3, lt / 16) + dist / 400;
  const sa = clamp(1 - dist / 470) * .9;
  g.globalAlpha = sa; at(g, kx + 40 + dist * .5, F, grow, 1, () => later(g, POSE.trudge(lt), { smile: lt > 6 ? .8 : 0, lid: .45, gx: .6 })); g.globalAlpha = 1;
  if (lt > 6) glow(g, kx + 40 + dist * .5 + 8 * grow, F - 222 * grow, 40 * grow, '230,40,30', .3 * sa);
  for (let x = lamp0; x < kx + 1400; x += 460) streetlamp(g, x, F);
  g.fillStyle = '#1e1c28'; g.fillRect(kx - 1200, F - 6, 2600, 16); g.fillStyle = '#0b0b14'; g.fillRect(kx - 1200, F + 10, 2600, 300);
  for (let x = lamp0; x < kx + 1400; x += 460) { const gr = g.createLinearGradient(0, F + 10, 0, F + 140); gr.addColorStop(0, 'rgba(255,214,150,.18)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.fillRect(x + 20, F + 10, 50, 130); }
  at(g, kx, F, .95, 1, () => kit(g, KIT, ex('hollow', 'sad', ss(4, 12, lt)), POSE.trudge(lt)));
  rain(g, T, kx - 900, -100, 1900, 800, 380, .32, .2, 1100);
  g.restore(); tint(g, '#2a3a80', .15, 'soft-light'); vign(g, .85);
};
SHOTS.floor = (g, lt, T) => {
  g.save(); applyCam(g, camAt(lt, [[0, 640, 380, 1.0, 0], [14, 640, 430, 1.45, 0]]));
  g.fillStyle = '#010103'; g.fillRect(-200, -200, 1700, 1100);
  beam(g, [[600, -100], [680, -100], [860, 560], [420, 560]], '200,210,255', .14, .05, [640, -100], [640, 560]);
  g.fillStyle = 'rgba(200,210,255,.1)'; g.beginPath(); g.ellipse(640, 562, 230, 30, 0, 0, 7); g.fill();
  motes(g, T, 450, 0, 380, 560, 40, '210,215,255', .35, 3);
  const lean = lerp(.15, .38, ss(7.8, 9.4, lt)), Ls = 1.5, Lx = 720;
  const kitSh = [[650, 466], [620, 470]];
  at(g, Lx, 562, Ls, -1, () => later(g, { hipY: -62, lean, feet: [[12, -6], [-12, -6]], hands: kitSh.map(([x, y]) => [-(x - Lx) / Ls, (y - 562) / Ls]), elbow: [1, 1], tilt: .3 }, { smile: .7, lid: .55, gx: .6 }));
  glow(g, Lx - 30, 562 - 222 * Ls, 70, '230,40,30', .22);
  at(g, 640, 562, 1.12, 1, () => kit(g, KIT, ex('sad', 'hollow', ss(6, 12, lt)), POSE.sitFloor(lt)));
  g.restore(); tint(g, '#3a4a7a', .2, 'soft-light'); vign(g, .95);
};

// ---------------- ACT III ----------------
SHOTS.notebook = (g, lt, T) => {
  if (lt > 7.4 && lt < 12.4) {           // insert: the open notebook
    g.save(); applyCam(g, camAt(lt - 7.4, [[0, 640, 370, 1.0, -.03], [5, 640, 360, 1.12, -.01]]));
    g.fillStyle = '#1a1420'; g.fillRect(-200, -200, 1700, 1100);
    g.fillStyle = '#efe6d2'; g.fillRect(160, 120, 470, 500); g.fillStyle = '#f4ecda'; g.fillRect(650, 120, 470, 500); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(626, 120, 28, 500);
    g.strokeStyle = 'rgba(80,120,200,.25)'; g.lineWidth = 1.5; for (let y = 170; y < 610; y += 34) { g.beginPath(); g.moveTo(180, y); g.lineTo(610, y); g.moveTo(670, y); g.lineTo(1100, y); g.stroke(); }
    const ink = '#2c4a9a', dr = ss(.2, 2.2, lt - 7.4);
    g.strokeStyle = ink; g.lineWidth = 4; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(200, 470); g.lineTo(300, 300); g.lineTo(350, 370); g.lineTo(420, 250); g.lineTo(560, 470); g.stroke();
    g.beginPath(); g.moveTo(420, 250); g.lineTo(420, 200); g.stroke(); g.fillStyle = '#d6382a'; g.fillRect(420, 200, 34, 20);
    g.beginPath(); g.arc(420, 238, 6, 0, 7); g.stroke();
    g.fillStyle = ink; g.font = '700 38px Gaegu'; g.textAlign = 'center'; g.fillText('CLIMB A MOUNTAIN', 390, 540);
    g.textAlign = 'left'; g.font = '700 34px Gaegu';
    ['RUN A MARATHON  ★', 'BUILD MY OWN GAME', 'LEARN GUITAR', 'BE SOMEONE', "I'M PROUD OF"].forEach((s, i) => { g.globalAlpha = ss(i * .35, i * .35 + .4, lt - 7.6); g.fillText(s, 700, 200 + i * 68); });
    g.globalAlpha = 1; g.strokeStyle = '#d6382a'; g.lineWidth = 4; g.beginPath(); g.moveTo(700, 488); g.lineTo(700 + 240 * dr, 486); g.stroke();
    g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.ellipse(1000, 560, 60, 22, 0, 0, 7); g.moveTo(950, 556); g.lineTo(1050, 556); g.stroke();
    g.restore(); glow(g, 380, 200, 600, '255,200,130', .18); vign(g, .8); return;
  }
  if (lt >= 12.4) {                         // Kit's face, lit warm by the light on the page
    g.fillStyle = '#120e18'; g.fillRect(0, 0, W, H);
    glow(g, 760, 520, 600, '255,190,120', .3);
    at(g, 640, 360, lerp(3.0, 3.3, (lt - 12.4) / 3), 1, () => head(g, KIT, ex('hollow', 'wonder', ss(12.6, 14, lt)), { fx: 4, reflect: 0 }));
    tint(g, '#ffb070', .12, 'soft-light'); vign(g, .85); return;
  }
  g.save(); applyCam(g, camAt(lt, [[0, 1500, 210, 2.9, 0], [7.4, 1490, 214, 3.3, .01]]));
  const pull = ss(5.2, 7.2, lt);
  bedroom(g, T, { dawn: .22, curtains: .1, clock: '4:58', noNotebook: pull > 0 });
  const ray = ss(0, 2.6, lt); beam(g, [[1150, 90], [1220, 90], [1530, 240], [1460, 260]], '255,206,140', .34 * ray, .12 * ray, [1180, 90], [1500, 250]);
  motes(g, T, 1250, 100, 300, 180, 30, '255,215,160', .55 * ray, 2);
  const [nx, ny, nw, nh] = BR.notebook;
  if (pull > 0) { g.save(); g.translate(nx + nw / 2 - pull * 70, ny + nh / 2 + pull * 30); g.rotate(-pull * .5); g.fillStyle = '#7a3a2a'; g.fillRect(-nw / 2, -nh / 2, nw, nh); g.restore(); }
  const reach = ss(3.8, 5.2, lt); if (reach > 0) hand2(g, lerp(1380, nx + nw / 2 - pull * 70, eout(reach)), lerp(380, ny + nh / 2 + 10 + pull * 30, eout(reach)), .32, KIT.skin, KIT.hood, -.4);
  glow(g, nx + nw / 2, ny + nh / 2, 90, '255,200,120', .5 * ray);
  g.restore(); vign(g, .8);
};
SHOTS.phoneoff = (g, lt, T) => {
  g.save(); applyCam(g, camAt(lt, [[0, 640, 380, 1.0, .05], [4, 640, 370, 1.06, .04], [10, 640, 350, 1.3, .02]]));
  g.fillStyle = '#0c0b14'; g.fillRect(-200, -200, 1700, 1100); glow(g, 300, 200, 500, '255,190,130', .08);
  const off = ss(4.0, 4.35, lt), sx = lerp(1, .02, ss(4.0, 4.18, lt)), sy = lerp(1, .006, ss(4.0, 4.12, lt));
  g.save(); g.translate(640, 380); g.rotate(.08);
  g.fillStyle = '#121320'; g.beginPath(); g.roundRect(-160, -290, 320, 580, 34); g.fill(); g.strokeStyle = '#3a3c54'; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#2a2c40'; g.fillRect(160, -120, 6, 60);
  g.save(); g.beginPath(); g.roundRect(-146, -274, 292, 548, 24); g.clip();
  g.fillStyle = '#05060a'; g.fillRect(-150, -280, 300, 560);
  if (off < 1) {
    g.save(); g.scale(sx, sy);
    g.fillStyle = '#e8ecf6'; g.fillRect(-146, -274, 292, 548);
    const sc = (lt * 160) % 140; for (let i = -2; i < 6; i++) { const y = -274 + i * 140 - sc; g.fillStyle = ['#e98a6a', '#7aa8e8', '#c48ae8', '#6ac8a0', '#e8c46a'][(i + 10 + Math.floor(lt * 160 / 140)) % 5]; g.beginPath(); g.roundRect(-130, y + 10, 260, 96, 12); g.fill(); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(-130, y + 112, 160, 10); g.fillStyle = '#e8506a'; g.beginPath(); g.arc(110, y + 117, 7, 0, 7); g.fill(); }
    g.restore();
    if (lt > 4.0) { g.fillStyle = `rgba(255,255,255,${1 - off})`; g.beginPath(); g.arc(0, 0, 4 * (1 - off), 0, 7); g.fill(); }
  }
  const rf = ss(4.6, 6.4, lt); if (rf > 0) { g.globalAlpha = .4 * rf; at(g, 0, -20, 2.1, 1, () => head(g, KIT, EXPR.determined, { fx: 0 })); g.globalAlpha = 1; }
  g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(-146, -274); g.lineTo(-40, -274); g.lineTo(-146, 60); g.fill();
  g.restore(); g.restore();
  if (off < 1) glow(g, 640, 380, 520, '190,220,255', .3 * (1 - off));
  const tp = ss(3.4, 3.9, lt); hand2(g, lerp(930, 830, tp), lerp(560, 320, tp), .9, KIT.skin, KIT.hood, -2.6 + tp * .3);
  hand2(g, 330, 620, 1.0, KIT.skin, KIT.hood, -.7);
  g.restore(); vign(g, .85);
};
SHOTS.shoes = (g, lt, T) => {
  g.save(); applyCam(g, camAt(lt, [[0, 640, 420, 1.0, -.03], [4.5, 640, 420, 1.1, -.02], [6, 640, 330, 1.05, 0]]));
  g.fillStyle = '#2a1e1e'; g.fillRect(-200, -200, 1700, 1100); g.fillStyle = '#3a2a26'; g.fillRect(-200, 520, 1700, 600);
  for (let x = -200; x < 1500; x += 140) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 520, 4, 600); }
  beam(g, [[-200, 100], [-100, 60], [900, 520], [500, 560]], '255,200,140', .16, .04, [-150, 80], [700, 540]);
  const lift = ss(4.8, 6, lt) * 40;
  g.save(); g.translate(640, 470 - lift); g.scale(3, 3);
  g.fillStyle = '#f2f0f5'; g.strokeStyle = '#8e8aa0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-70, 10); g.quadraticCurveTo(-70, -30, -30, -36); g.lineTo(10, -40); g.quadraticCurveTo(50, -30, 70, 0); g.quadraticCurveTo(76, 14, 60, 18); g.lineTo(-64, 18); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#c94f3a'; g.fillRect(-66, 14, 128, 6); g.fillStyle = '#d8d4e0'; g.beginPath(); g.moveTo(40, -24); g.quadraticCurveTo(66, -14, 70, 2); g.quadraticCurveTo(60, -4, 40, -8); g.fill();
  g.fillStyle = '#e6e2ec'; g.beginPath(); g.ellipse(-50, -6, 14, 18, 0, 0, 7); g.fill(); g.strokeStyle = '#8e8aa0'; g.stroke();
  g.fillStyle = KIT.pants; g.beginPath(); g.roundRect(-44, -110, 46, 80, 10); g.fill(); g.fillStyle = '#c9c4d6'; g.beginPath(); g.ellipse(-21, -34, 26, 8, 0, 0, 7); g.fill();
  g.fillStyle = '#e8e4ee'; g.beginPath(); g.moveTo(-6, -36); g.lineTo(18, -52); g.lineTo(26, -40); g.lineTo(4, -30); g.fill(); g.stroke();
  const tight = ss(1.7, 2.1, lt) + ss(3.8, 4.2, lt);
  g.strokeStyle = '#3a3a52'; g.lineWidth = 2.4; for (let i = 0; i < 4; i++) { const x = -20 + i * 14; g.beginPath(); g.moveTo(x, -34 + i * 2); g.lineTo(x + 14, -30 + i * 2); g.moveTo(x + 14, -34 + i * 2); g.lineTo(x, -30 + i * 2); g.stroke(); }
  const loop = 10 - tight * 3.5; g.beginPath(); g.ellipse(26, -44, loop, loop * .6, -.4, 0, 7); g.ellipse(46, -40, loop, loop * .6, .4, 0, 7); g.stroke();
  g.restore();
  const pullA = Math.max(ss(1.6, 2.0, lt) * (1 - ss(2.3, 2.6, lt)), ss(3.7, 4.1, lt) * (1 - ss(4.4, 4.8, lt)));
  const leave = ss(4.6, 5.4, lt);
  hand2(g, 600 - pullA * 120 - leave * 300, 300 - leave * 200, .7, KIT.skin, KIT.hood, -2.4);
  hand2(g, 800 + pullA * 120 + leave * 300, 300 - leave * 200, .7, KIT.skin, KIT.hood, -.7);
  g.restore(); tint(g, '#ffb070', .08, 'soft-light'); vign(g, .8);
};
SHOTS.window = (g, lt, T) => {
  const drop = 4.0, punch = ss(drop - .1, drop + .25, lt);
  g.save(); applyCam(g, camAt(lt, [[0, 990, 330, 1.45, .045], [3.9, 975, 340, 1.72, .03], [4.25, 950, 300, 2.5, 0], [6.5, 945, 296, 2.62, 0]]), 6 * Math.max(0, 1 - Math.abs(lt - drop) * 3), T);
  const open = ss(.3, 1.4, lt);
  bedroom(g, T, { dawn: lerp(.35, 1, open), curtains: open, clock: '6:00', alarm: '6:00' });
  at(g, 905, BR.floor, 1.25, 1, () => kit(g, KIT, ex('neutral', 'determined', ss(1.2, 4, lt)), open < .9 ? { ...POSE.stand(lt), hands: [[46 + open * 40, -200 + open * 30], [-20, -150]], elbow: [1, 1] } : POSE.stand(lt)));
  beam(g, [[930, 150], [1150, 150], [1100, 600], [700, 600]], '255,210,150', .22 * open, .05, [1040, 150], [900, 600]);
  g.restore();
  glow(g, 900, 250, 700, '255,200,130', .25 * open + .15 * punch); tint(g, '#ffb070', .12 * open, 'soft-light'); vign(g, .7);
};

// ---------------- ACT IV: montage ----------------
function dawnSky(g, y0, y1) { const s = g.createLinearGradient(0, y0, 0, y1); s.addColorStop(0, '#3a3a7a'); s.addColorStop(.5, '#d07a7a'); s.addColorStop(1, '#ffc27a'); g.fillStyle = s; g.fillRect(-2000, y0, 8000, y1 - y0); }
SHOTS.run = (g, lt, T) => {
  const kx = 200 + lt * 380, F = 580;
  g.save(); applyCam(g, [kx + 120, 360, 1.05, -.02]);
  dawnSky(g, -300, 620); glow(g, kx + 500, 470, 300, '255,200,120', .5); g.fillStyle = '#ffe2a0'; g.beginPath(); g.arc(kx + 500, 470, 46, 0, 7); g.fill();
  g.save(); g.translate(kx * .8, 0); skyline(g, T, 560, 0, 80, 240, '#5a4060', 0, 3, -1500, 2500); g.restore();
  g.save(); g.translate(kx * .5, 0); skyline(g, T, 590, 0, 60, 160, '#3a2a44', 0, 17, -1500, 3000); g.restore();
  g.fillStyle = '#2a2030'; g.fillRect(kx - 1500, F, 3000, 400); g.fillStyle = '#ffd08a'; for (let x = Math.floor((kx - 900) / 120) * 120; x < kx + 1200; x += 120) g.fillRect(x, F + 40, 60, 6);
  g.strokeStyle = 'rgba(255,230,190,.35)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { const y = 200 + hash(i) * 380, x = kx - 600 + ((hash(i * 3) * 1600 - lt * 900) % 1600 + 1600) % 1600; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 80 + hash(i * 5) * 120, y); g.stroke(); }
  const lx = kx - 230 - lt * 60;
  at(g, lx, F, 1.0, 1, () => later(g, { ...POSE.run(lt * .8), hands: [[90, -150], [60, -140]], elbow: [1, 1] }, { smile: .2, lid: .3, gx: .7 }));
  at(g, kx, F, 1.05, 1, () => kit(g, KIT, EXPR.determined, POSE.run(lt)));
  g.restore(); tint(g, '#ffb070', .1, 'soft-light'); vign(g, .65);
};
SHOTS.study = (g, lt, T) => {
  g.save(); applyCam(g, camAt(lt, [[0, 660, 380, 1.15, 0], [4.5, 680, 380, 1.28, 0]]));
  g.fillStyle = '#141226'; g.fillRect(-200, -200, 1700, 1100); g.fillStyle = '#0c0b18'; g.fillRect(-200, 600, 1700, 400);
  g.fillStyle = '#1a2050'; g.beginPath(); g.arc(1000, 220, 80, 0, 7); g.fill(); g.strokeStyle = '#4e5375'; g.lineWidth = 5; g.stroke();
  const ck = [300, 170]; g.fillStyle = '#1c1f33'; g.beginPath(); g.arc(...ck, 30, 0, 7); g.fill(); g.strokeStyle = '#8a8fb0'; g.lineWidth = 3; g.stroke();
  g.strokeStyle = '#e4e1ee'; g.lineWidth = 3; g.beginPath(); g.moveTo(...ck); g.lineTo(ck[0] + Math.cos(lt * 6) * 22, ck[1] + Math.sin(lt * 6) * 22); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(...ck); g.lineTo(ck[0] + Math.cos(lt * .5) * 14, ck[1] + Math.sin(lt * .5) * 14); g.stroke();
  g.fillStyle = '#3a2e40'; g.fillRect(600, 452, 420, 14); g.fillRect(620, 466, 12, 134); g.fillRect(990, 466, 12, 134);
  g.fillStyle = '#efe6d2'; g.save(); g.translate(720, 446); g.rotate(-.04); g.fillRect(-60, -6, 120, 8); g.restore();
  const n = Math.min(8, 2 + Math.floor(lt * 1.5)); for (let i = 0; i < n; i++) { g.fillStyle = ['#7a3a44', '#3a5a7a', '#8a7a3a', '#3a6a5a'][i % 4]; g.fillRect(880 - (i % 2) * 4, 438 - i * 13, 90, 12); }
  g.strokeStyle = '#6a6488'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(960, 452); g.lineTo(940, 380); g.lineTo(880, 350); g.stroke(); g.fillStyle = '#e8c37a'; g.beginPath(); g.moveTo(870, 336); g.lineTo(830, 366); g.lineTo(856, 378); g.fill();
  beam(g, [[850, 360], [866, 372], [960, 452], [640, 452]], '255,210,140', .3, .06, [856, 366], [760, 452]);
  const reach = ss(.6, 2.2, lt) * (1 - ss(2.6, 3.4, lt));
  at(g, 330, 600, 1.2, 1, () => later(g, { ...POSE.stand(lt), lean: .25 * reach, hands: [[60 + reach * 230, -170 + reach * 30], [-30, -90]], elbow: [1, -1] }, { smile: .6, lid: .45, gx: .7 }));
  at(g, 560, 600, 1.0, 1, () => kit(g, KIT, EXPR.determined, POSE.sitDesk(lt, true)));
  g.fillStyle = '#2a2236'; g.beginPath(); g.roundRect(530, 500, 90, 12, 4); g.fill(); g.fillRect(540, 512, 10, 88);
  glow(g, 850, 380, 360, '255,190,110', .35);
  g.restore(); vign(g, .8);
};
SHOTS.pushups = (g, lt, T) => {
  g.save(); applyCam(g, camAt(lt, [[0, 600, 450, 1.35, .03], [4.5, 620, 460, 1.5, .02]]));
  g.fillStyle = '#2a2430'; g.fillRect(-200, -200, 1700, 1100); g.fillStyle = '#1c1822'; g.fillRect(-200, 590, 1700, 400);
  g.fillStyle = '#3a6a8a'; g.beginPath(); g.roundRect(380, 586, 460, 14, 6); g.fill();
  beam(g, [[100, 0], [260, 0], [900, 590], [500, 590]], '255,210,150', .14, .04, [180, 0], [700, 590]);
  const J = pushupPose(lt), k = (Math.sin(lt * 3.2) + 1) / 2;
  const press = ss(.8, 1.6, lt) * (1 - ss(3.4, 4.2, lt));
  at(g, 760, 592, 1.25, -1, () => later(g, { ...POSE.stand(lt), lean: .3 * press, hands: [[40 + press * 60, -120 + press * 40], [-30, -90]], elbow: [1, -1] }, { smile: -.1 + .3 * (1 - press), lid: .35, gx: .5 }));
  at(g, 520, 592, 1.15, 1, () => kit(g, KIT, EXPR.strain, J));
  for (let i = 0; i < 4; i++) { const p = (lt * 1.3 + i * .25) % 1; g.fillStyle = `rgba(170,215,255,${.8 * (1 - p)})`; g.beginPath(); g.ellipse(600 + i * 10 + p * 40, 470 + p * 90, 3, 5, 0, 0, 7); g.fill(); }
  g.restore(); tint(g, '#ffb070', .06, 'soft-light'); vign(g, .75);
};
SHOTS.checklist = (g, lt, T) => {
  g.save(); applyCam(g, camAt(lt, [[0, 640, 300, 1.05, -.03], [4.5, 650, 296, 1.12, -.02]]));
  g.fillStyle = '#2a1e24'; g.fillRect(-200, -200, 1700, 1100);
  g.fillStyle = '#f4ecda'; g.fillRect(170, 110, 560, 520); g.fillStyle = '#2a2a36'; g.font = '700 46px Gaegu'; g.textAlign = 'left'; g.fillText('EVERY DAY', 210, 180);
  ['wake up at 6', 'study 2 hours', 'run 3 km', 'no phone till noon', 'read 20 pages'].forEach((s, i) => {
    const y = 250 + i * 76; g.strokeStyle = '#3a3a4a'; g.lineWidth = 3; g.strokeRect(210, y - 30, 36, 36); g.fillStyle = '#2a2a36'; g.font = '700 36px Gaegu'; g.fillText(s, 268, y);
    const k = ss(.3 + i * .6, .6 + i * .6, lt); if (k > 0) { g.strokeStyle = '#2e9a5a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(214, y - 14); g.lineTo(214 + 12 * Math.min(1, k * 2), y - 14 + 12 * Math.min(1, k * 2)); if (k > .5) g.lineTo(226 + 24 * (k - .5) * 2, y - 2 - 34 * (k - .5) * 2); g.stroke(); }
  });
  g.fillStyle = '#efe6d2'; g.fillRect(780, 140, 360, 460); g.fillStyle = '#b8402e'; g.fillRect(780, 140, 360, 50); g.fillStyle = '#fff'; g.font = '700 30px Gaegu'; g.textAlign = 'center'; g.fillText('30 DAYS', 960, 176);
  const nx = Math.floor(ss(0, 4.2, lt) * 30); for (let i = 0; i < 30; i++) { const x = 800 + (i % 6) * 56, y = 210 + Math.floor(i / 6) * 76; g.strokeStyle = '#c8c0b0'; g.lineWidth = 2; g.strokeRect(x, y, 48, 60); g.fillStyle = '#8a8478'; g.font = '700 18px Gaegu'; g.fillText(i + 1, x + 12, y + 18); if (i < nx) { g.strokeStyle = '#d6382a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 8, y + 22); g.lineTo(x + 40, y + 54); g.moveTo(x + 40, y + 22); g.lineTo(x + 8, y + 54); g.stroke(); } }
  const pi = Math.min(4, Math.floor(lt / .6)), py = 250 + pi * 76; g.save(); g.translate(250 + Math.sin(lt * 14) * 6, py - 30); g.rotate(.7); g.fillStyle = '#2a2a36'; g.fillRect(-6, -110, 12, 110); g.fillStyle = '#e8c37a'; g.fillRect(-6, -110, 12, 20); g.restore();
  g.restore(); glow(g, 400, 200, 500, '255,210,150', .12); vign(g, .8);
};

// ---------------- the fight ----------------
const SHARDS = [], CRACKS = [];
for (let i = 0; i < 170; i++) {
  const r = hash(i * 3.7), part = r < .3 ? 'head' : r < .85 ? 'body' : 'legs';
  let x, y; if (part === 'head') { const a = hash(i * 1.3) * 6.28, d = Math.sqrt(hash(i * 2.1)) * 50; x = Math.cos(a) * d; y = -222 + Math.sin(a) * d; } else if (part === 'body') { x = (hash(i * 4.1) - .5) * 96; y = -170 + hash(i * 5.3) * 110; } else { x = (hash(i * 6.1) - .5) * 44; y = -60 + hash(i * 7.9) * 54; }
  const vx = x / 40 + (hash(i * 8.3) - .5) * 3, vy = (y + 120) / 60 - 1.5 + (hash(i * 9.1) - .5) * 2.4;
  SHARDS.push({ x, y, s: 8 + hash(i * 2.9) * 10, r: hash(i) * 6, vx, vy, w: (hash(i * 4.7) - .5) * 6 });
}
for (let i = 0; i < 26; i++) { let x = (hash(i * 11.1) - .5) * 80, y = -200 + hash(i * 12.7) * 150; const pts = [[x, y]]; for (let k = 0; k < 4; k++) { x += (hash(i * 13 + k) - .5) * 40; y += (hash(i * 17 + k) - .5) * 40; pts.push([x, y]); } CRACKS.push(pts); }
SHOTS.arena = (g, lt, T) => {
  const IMP = [15.4, 17.1, 18.9, 20.6], BLAST = 25.0, F = 600;
  let shake = lt > 5 && lt < 6.8 ? 12 * (1 - (lt - 5) / 1.8) : 0, flash = 0;
  for (const ti of IMP) if (lt > ti) { shake += 15 * Math.exp(-(lt - ti) * 6); flash += .45 * Math.exp(-(lt - ti) * 10); }
  if (lt > BLAST) { shake += 26 * Math.exp(-(lt - BLAST) * 3); flash += Math.exp(-(lt - BLAST) * 2.2); }
  const peace = ss(BLAST, BLAST + 3, lt);
  const cam = camAt(lt, [[0, 640, 300, .62, 0], [5.4, 640, 300, .66, 0], [5.6, 430, 430, 1.25, -.05], [8, 420, 420, 1.35, -.04], [10.8, 410, 430, 1.7, -.02], [11.2, 560, 360, .85, 0], [14.4, 720, 280, .7, 0], [21.4, 760, 262, .68, 0], [21.6, 660, 420, 1.0, 0], [24.9, 650, 430, 1.25, 0], [25.2, 760, 340, .74, 0], [28, 760, 330, .7, 0]]);
  g.save(); applyCam(g, cam, shake, T);
  const sky = g.createLinearGradient(0, -600, 0, F); sky.addColorStop(0, mix('#140406', '#3a3440', peace)); sky.addColorStop(1, mix('#4a0c0c', '#c8a070', peace)); g.fillStyle = sky; g.fillRect(-1500, -1200, 4300, 2000);
  g.fillStyle = `rgba(0,0,0,${.35 * (1 - peace)})`; for (let i = 0; i < 7; i++) { const a = T * .05 + i; g.beginPath(); g.ellipse(640 + Math.cos(a) * 700, -100 + Math.sin(a * 1.3) * 200, 420, 70, a * .2, 0, 7); g.fill(); }
  for (let i = 0; i < 9; i++) { const x = -300 + i * 230 + Math.sin(T * .3 + i) * 20, y = -80 + hash(i) * 400 + Math.sin(T * .7 + i * 2) * 14, s = 20 + hash(i * 3) * 40; g.fillStyle = mix('#1a0808', '#5a4a48', peace); g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * .3, y - s * .7); g.lineTo(x + s, y - s * .2); g.lineTo(x + s * .4, y + s * .6); g.closePath(); g.fill(); }
  g.fillStyle = mix('#120606', '#4a4038', peace); g.fillRect(-1500, F, 4300, 700);
  g.strokeStyle = `rgba(255,${80 + 120 * peace | 0},40,${.55 * (1 - peace * .6)})`; g.lineWidth = 3; for (let i = 0; i < 14; i++) { let x = -400 + i * 170, y = F + 10; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += 40 + hash(i * 7 + k) * 60; y += 20 + hash(i * 3 + k) * 40; g.lineTo(x, y); } g.stroke(); }
  embers(g, T, 640, F, 2200, 70, .8 * (1 - peace) + .4, 60);
  // Later
  const rise = ss(0, 4.2, lt), S = lerp(.8, 3.1, rise), Lx = 900;
  let lean = 0; for (const ti of IMP) if (lt > ti) lean -= .2 * Math.exp(-(lt - ti) * 4);
  if (lt > 21.6 && lt < BLAST) lean += .3 * ss(21.6, 24.6, lt);
  const swipe = (t0) => Math.sin(clamp((lt - t0) / .6) * Math.PI);
  const sw = Math.max(swipe(16.1), swipe(19.6));
  const crackLvl = IMP.filter(ti => lt > ti).length + (lt > 23 ? 1 : 0);
  if (lt < BLAST) {
    g.save(); g.beginPath(); g.rect(-2000, -2000, 5000, 2000 + F); g.clip();
    g.translate(Lx, F + (1 - rise) * 260 * S); g.scale(-S, S);
    later(g, { hipY: -62, lean: lean + .05, feet: [[16, -6], [-16, -6]], hands: [[60 + sw * 120, -150 + sw * 80], lt > 21.6 ? [80, -150] : [-40, -100]], elbow: [1, -1], tilt: lean * .5 }, { smile: lt < 5 ? .3 + rise * .6 : lt < 15 ? 1 : .6 - crackLvl * .25, lid: ss(3.6, 4.4, lt) > 0 ? .3 : 1, mo: lt > 5 && lt < 6.6 ? .7 : 0, scared: crackLvl >= 3, gx: .6 });
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    CRACKS.slice(0, crackLvl * 6).forEach(c => { g.strokeStyle = 'rgba(255,170,80,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(...c[0]); for (const p of c.slice(1)) g.lineTo(...p); g.stroke(); g.strokeStyle = 'rgba(255,240,200,.9)'; g.lineWidth = 1.2; g.stroke(); });
    g.restore(); g.restore();
    glow(g, Lx - 12 * S, F - 222 * S, 80 * S, '230,40,30', .35 * ss(3.6, 4.4, lt));
  } else {
    const k = lt - BLAST, d = Math.pow(k, .7) * 70;
    g.save(); g.translate(Lx, F); g.scale(-S, S);
    for (const s of SHARDS) { const a = clamp(1 - k / 3); if (a <= 0) continue; g.save(); g.translate(s.x + s.vx * d * .4, s.y + s.vy * d * .4 + k * k * 4); g.rotate(s.r + s.w * k); g.fillStyle = `rgba(6,5,10,${a})`; g.strokeStyle = `rgba(255,150,60,${a})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-s.s / 2, s.s / 2); g.lineTo(s.s / 2, s.s / 3); g.lineTo(0, -s.s / 2); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    g.restore();
    embers(g, T, Lx, F - 300, 700, 120, clamp(1.4 - k / 2.5), 30);
  }
  // Kit
  let kx = 380, ky = F, pose = POSE.ready(lt), E = EXPR.determined, glowK = ss(8, 10.8, lt);
  if (lt < 5.6) E = ex('shocked', 'determined', ss(4, 5.4, lt));
  if (lt > 8) E = EXPR.fierce;
  if (lt > 11 && lt < 14.5) { kx = lerp(380, 700, eio((lt - 11) / 3.4)); pose = POSE.run(lt); }
  if (lt >= 14.5 && lt < 21.4) {
    kx = 700; let jump = 0, pk = 0;
    for (const ti of IMP) { const a = ti - .7, b = ti + .55; if (lt > a && lt < b) { const u = (lt - a) / (b - a); jump = Math.sin(u * Math.PI) * 330; pk = clamp((lt - (ti - .2)) / .4); kx = 700 + Math.sin(u * Math.PI) * 30; } }
    ky = F - jump; pose = pk > 0 ? POSE.punch(lt, pk) : POSE.ready(lt);
    for (const t0 of [16.1, 19.6]) if (lt > t0 && lt < t0 + .6) { ky = F - Math.sin((lt - t0) / .6 * Math.PI) * 90; kx = 680; }
  }
  if (lt >= 21.4) { kx = lerp(700, 640, ss(21.4, 22, lt)); pose = lt < BLAST ? { ...POSE.ready(lt), hands: [[30, -140], [12, -136]] } : lt < BLAST + .6 ? POSE.punch(lt, 1) : POSE.stand(lt); glowK = lt < BLAST ? 1 + ss(21.6, 24.8, lt) * 1.2 : Math.max(0, 2.2 - (lt - BLAST) * 1.2); E = lt < BLAST + 1.5 ? EXPR.fierce : EXPR.calm; }
  if (glowK > 1) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const a = i * 2.4 + lt, r = (1 - ((lt * .8 + hash(i)) % 1)) * 260; g.fillStyle = `rgba(255,220,150,${.6 * (1 - r / 260)})`; g.beginPath(); g.arc(kx + 10 + Math.cos(a) * r, ky - 120 + Math.sin(a) * r, 2.5, 0, 7); g.fill(); } g.restore(); }
  if (glowK > 0) { const n = 12; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + lt * .3; g.strokeStyle = `rgba(255,210,130,${.12 * Math.min(glowK, 1.5)})`; g.lineWidth = 10; g.beginPath(); g.moveTo(kx + 10, ky - 120); g.lineTo(kx + 10 + Math.cos(a) * 340 * Math.min(glowK, 1.6), ky - 120 + Math.sin(a) * 340 * Math.min(glowK, 1.6)); g.stroke(); } g.restore(); }
  at(g, kx, ky, 1.1, 1, () => kit(g, KIT, E, { ...pose, glow: Math.min(1.6, glowK) }));
  for (const ti of IMP) if (lt > ti && lt < ti + .7) { const u = (lt - ti) / .7; g.strokeStyle = `rgba(255,230,180,${1 - u})`; g.lineWidth = 8 * (1 - u) + 1; g.beginPath(); g.arc(kx + 90, ky - 150, 40 + u * 320, 0, 7); g.stroke(); }
  if (lt > BLAST - .05 && lt < BLAST + .9) { const u = (lt - BLAST) / .9; beam(g, [[kx + 60, ky - 150], [kx + 60, ky - 110], [Lx, F - 300], [Lx, F - 420]], '255,240,210', .9 * (1 - u), .6 * (1 - u), [kx, ky - 130], [Lx, F - 360]); }
  g.restore();
  if (flash > 0) { g.fillStyle = `rgba(255,248,235,${clamp(flash)})`; g.fillRect(0, 0, W, H); }
  tint(g, mix('#ff2a1a', '#ffc070', peace), .14, 'soft-light'); vign(g, .8);
};
SHOTS.aftermath = (g, lt, T) => {
  const F = 600;
  g.save(); applyCam(g, camAt(lt, [[0, 640, 380, .92, .02], [8, 640, 400, 1.22, -.015]]));
  const sky = g.createLinearGradient(0, -200, 0, F); sky.addColorStop(0, '#4a4458'); sky.addColorStop(1, '#e8b880'); g.fillStyle = sky; g.fillRect(-600, -600, 2600, 1400);
  glow(g, 640, 120, 600, '255,220,160', .35);
  g.fillStyle = '#5a4c44'; g.fillRect(-600, F, 2600, 600); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(860, F + 8, 180, 18, 0, 0, 7); g.fill();
  embers(g, T, 640, F, 1600, 60, .55, 20); motes(g, T, -200, 0, 1700, F, 60, '255,230,190', .4, 5);
  const sp = ss(.8, 1.4, lt) * (1 - ss(2.2, 3.2, lt)); if (sp > 0) { for (const ox of [-6, 6]) { g.fillStyle = `rgba(230,40,30,${sp})`; g.beginPath(); g.ellipse(860 + ox, F - 4, 2.5, 3.5 * (1 - ss(1.8, 3, lt) * .8), 0, 0, 7); g.fill(); } glow(g, 860, F - 4, 30, '230,40,30', .4 * sp); }
  at(g, 600, F, 1.15, 1, () => kit(g, KIT, ex('calm', 'determined', ss(3, 6, lt)), { ...POSE.stand(lt), glow: Math.max(0, .5 - lt * .1) }));
  g.restore(); tint(g, '#ffc070', .1, 'soft-light'); vign(g, .7);
};

// ---------------- ACT V ----------------
SHOTS.finish = (g, lt, T) => {
  const TAPE = 7.0, slow = lt > 6.2 && lt < 8.2;
  const tl = lt < 6.2 ? lt : lt < 8.2 ? 6.2 + (lt - 6.2) * .3 : 6.8 + (lt - 8.2);
  // finish line placed where Kit reaches it at the tape beat; after the line he coasts to a stop
  const fx = 2260, kRun = 200 + tl * 320, kx = kRun < fx + 120 ? kRun : fx + 120 + (kRun - fx - 120) * .15, F = 590;
  const off = lt < 6 ? 100 : lt < 8.4 ? lerp(100, 40, ss(6, 8.4, lt)) : lerp(40, 0, ss(8.4, 11, lt));
  const cam = camAt(lt, [[0, 0, 370, 1.05, 0], [6, 0, 380, 1.45, .03], [8.4, 0, 380, 1.5, .03], [11, 0, 360, 1.1, 0]]); cam[0] = kx + off;
  g.save(); applyCam(g, cam);
  const sky = g.createLinearGradient(0, -200, 0, 400); sky.addColorStop(0, '#6aa0d8'); sky.addColorStop(1, '#ffd9a0'); g.fillStyle = sky; g.fillRect(kx - 1200, -400, 2800, 900);
  for (let r = 0; r < 4; r++) { const y = 330 + r * 40; g.fillStyle = mix('#3a3a56', '#5a5a76', r / 4); g.fillRect(kx - 1200, y, 2800, 44);
    for (let i = 0; i < 40; i++) { const x = Math.floor((kx - 1200) / 46) * 46 + i * 46 + (r % 2) * 23, j = Math.abs(Math.sin(T * 6 + i * 1.7 + r)) * 8 * (lt > TAPE ? 1.8 : 1); const V = FOLK[(i + r) % 5]; g.fillStyle = V.hood; g.fillRect(x - 12, y + 10 - j, 24, 30); g.fillStyle = V.skin; g.beginPath(); g.arc(x, y + 2 - j, 11, 0, 7); g.fill(); if ((i + r) % 3 === 0) { g.strokeStyle = V.skin; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 10, y + 14 - j); g.lineTo(x + 16, y - 10 - j); g.stroke(); } } }
  g.fillStyle = '#2a4a6a'; g.fillRect(kx - 1200, 500, 2800, 34); g.fillStyle = '#fff'; g.font = '700 22px Gaegu'; for (let x = Math.floor((kx - 1200) / 400) * 400; x < kx + 1600; x += 400) g.fillText('CITY RUN 10K', x, 524);
  g.fillStyle = '#c8603a'; g.fillRect(kx - 1200, 534, 2800, 100); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; for (const y of [560, 590, 620]) { g.beginPath(); g.moveTo(kx - 1200, y); g.lineTo(kx + 1600, y); g.stroke(); }
  g.fillStyle = '#e8e4ec'; g.fillRect(fx - 6, 534, 12, 100);
  g.fillStyle = '#3a3a4a'; g.fillRect(fx - 160, 250, 16, 340); g.fillRect(fx + 144, 250, 16, 340); g.fillStyle = '#d6382a'; g.fillRect(fx - 170, 230, 340, 64); g.fillStyle = '#fff'; g.font = '700 46px Gaegu'; g.textAlign = 'center'; g.fillText('FINISH', fx, 276);
  const tapeK = clamp((tl - TAPE * .91) * 2);
  if (kx < fx) { g.strokeStyle = '#f4d35e'; g.lineWidth = 6; g.beginPath(); g.moveTo(fx - 150, 470); g.quadraticCurveTo(Math.min(fx, kx + 40), 480, fx + 150, 470); g.stroke(); }
  else { const u = clamp((lt - TAPE) / 1.4); g.strokeStyle = '#f4d35e'; g.lineWidth = 6; g.beginPath(); g.moveTo(fx - 150, 470); g.quadraticCurveTo(fx - 120, 520 + u * 30, fx - 70 - u * 30, 560 + u * 20); g.moveTo(fx + 150, 470); g.quadraticCurveTo(fx + 120, 520 + u * 30, fx + 70 + u * 30, 560 + u * 20); g.stroke(); }
  if (lt > TAPE) { for (let i = 0; i < 120; i++) { const u = lt - TAPE, x = fx + (hash(i) - .5) * 900 + Math.sin(u * 2 + i) * 30, y = 200 - 200 * Math.exp(-u * 3) * hash(i * 2) + u * (60 + hash(i * 3) * 80); g.save(); g.translate(x, y); g.rotate(u * 4 + i); g.fillStyle = ['#e85a5a', '#f4d35e', '#5ab0e8', '#7ad08a', '#e88ad0'][i % 5]; g.fillRect(-5, -3, 10, 6); g.restore(); } }
  const runT = lt < 6.2 ? lt : lt < 8.2 ? 6.2 + (lt - 6.2) * .3 : lt;
  at(g, kx, F, 1.1, 1, () => kit(g, KIT, lt > TAPE + .2 ? EXPR.joy : EXPR.fierce, lt > 9.2 ? POSE.victory(lt) : POSE.run(runT)));
  g.restore(); tint(g, '#ffd090', .1, 'soft-light'); vign(g, .55);
};
SHOTS.hill = (g, lt, T) => {
  g.save(); applyCam(g, camAt(lt, [[0, 560, 360, 1.7, .025], [9, 640, 340, .95, 0]]));
  const sky = g.createLinearGradient(0, -400, 0, 560); sky.addColorStop(0, '#2a2a6a'); sky.addColorStop(.45, '#b05a7a'); sky.addColorStop(.8, '#ff9a5a'); sky.addColorStop(1, '#ffd27a'); g.fillStyle = sky; g.fillRect(-800, -700, 2900, 1400);
  const sy = lerp(560, 430, lt / 9), sx = 860;
  glow(g, sx, sy, 520, '255,210,140', .7); g.fillStyle = '#fff1c8'; g.beginPath(); g.arc(sx, sy, 60, 0, 7); g.fill();
  beam(g, [[sx - 20, sy], [sx + 20, sy], [sx - 700, -300], [sx - 900, -300]], '255,220,160', .08, 0, [sx, sy], [sx - 800, -300]);
  beam(g, [[sx - 20, sy], [sx + 20, sy], [sx + 500, -400], [sx + 300, -400]], '255,220,160', .07, 0, [sx, sy], [sx + 400, -400]);
  skyline(g, T, 600, 0, 40, 140, '#4a2a4a', clamp(1 - lt / 6) * .6, 23, -800, 2100);
  g.fillStyle = '#3a2440'; g.beginPath(); g.moveTo(-800, 640); g.quadraticCurveTo(200, 520, 1200, 610); g.lineTo(2100, 650); g.lineTo(2100, 900); g.lineTo(-800, 900); g.fill();
  g.fillStyle = '#1e1428'; g.beginPath(); g.moveTo(-800, 760); g.quadraticCurveTo(300, 470, 560, 470); g.quadraticCurveTo(820, 470, 1400, 800); g.lineTo(-800, 900); g.fill();
  for (let i = 0; i < 5; i++) { const bx = 300 + i * 90 + lt * 30, by = 230 + Math.sin(i * 2) * 30; g.strokeStyle = '#2a1830'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(bx - 10, by + Math.sin(T * 6 + i) * 3); g.lineTo(bx, by); g.lineTo(bx + 10, by + Math.sin(T * 6 + i) * 3); g.stroke(); }
  const up = ss(2.4, 3.4, lt);
  at(g, 560, 472, .9, 1, () => { const J = up > 0 ? { ...POSE.victory(lt), hands: POSE.victory(lt).hands.map((h, i) => [lerp([30, -30][i], h[0], up), lerp(-86, h[1], up)]) } : POSE.stand(lt); return kit(g, KIT, up > .5 ? EXPR.joy : EXPR.calm, J); });
  g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,230,180,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(560 + 8, 472 - 200, 120, -1.2, .3); g.stroke(); g.restore();
  g.restore();
  for (let i = 1; i <= 4; i++) { const p = [lerp(860, 640, i / 4.5), lerp(400, 360, i / 4.5)]; glow(g, p[0], p[1], 20 + i * 6, '255,220,170', .25 / i); }
  tint(g, '#ffb070', .1, 'soft-light'); vign(g, .6);
};
SHOTS.title = (g, lt, T) => { g.fillStyle = '#07060c'; g.fillRect(0, 0, W, H); embers(g, T, 640, 640, 1300, 40, .5, 30); vign(g, .9); };
