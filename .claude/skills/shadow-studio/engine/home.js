// Kit's hallway, the shoe box, phone screens, and the other things built for Ep. 3 (Day One, Again). Loaded after stage.js.

const bk = (a, b) => STORY.black ? b : a;   // "black": true swaps every night blue for a neutral black
// ---------- the hallway (floor y 600): window x 215-385, table x 470-650 (top y 478), mat x 740-900, front door x 940-1100 ----------
const HALL = { F: 600, win: [215, 215, 170, 230], table: [470, 650, 478], door: [940, 250, 160] };
function seasonView(g, T, o) {   // what the hallway window looks out on
  const [x, y, w, h] = HALL.win, d = o.day ?? 0, gr = o.grey ?? 0, s = o.season || 'winter'; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const sky = g.createLinearGradient(0, y, 0, y + h), top = mix('#0d1236', '#8fb0d8', d), bot = mix('#27306a', { winter: '#ffd9a8', spring: '#ffd6d0', summer: '#fff0b8', autumn: '#ffc98a' }[s] || '#ffd9a8', d);
  sky.addColorStop(0, top); sky.addColorStop(1, bot); g.fillStyle = sky; g.fillRect(x, y, w, h);
  if (gr > 0) { g.fillStyle = `rgba(74,88,106,${.92 * gr})`; g.fillRect(x, y, w, h); }
  if (s !== 'none') {   // one tree, dressed for the season
    const bark = mix('#0a0c1c', '#5a4038', Math.max(d, gr * .5)); g.strokeStyle = bark; g.lineCap = 'round';
    for (const [a, b, c, e, lw] of [[x + 118, y + h + 6, x + 112, y + 110, 11], [x + 113, y + 140, x + 70, y + 84, 6], [x + 112, y + 122, x + 148, y + 66, 6], [x + 88, y + 108, x + 52, y + 104, 4], [x + 132, y + 92, x + 164, y + 92, 4]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(a, b); g.lineTo(c, e); g.stroke(); }
    const leaf = { spring: '#f0a8bc', summer: '#5f9a58', autumn: '#d9772f' }[s];
    if (leaf) { g.fillStyle = mix('#141830', leaf, Math.max(.15, d)); for (let i = 0; i < 26; i++) { const a = hash(i * 3.3) * 6.28, r = hash(i * 7.1) * 58; g.beginPath(); g.arc(x + 108 + Math.cos(a) * r * 1.1, y + 78 + Math.sin(a) * r * .7, 13 + hash(i) * 7, 0, 7); g.fill(); }
      if (s === 'autumn') for (let i = 0; i < 5; i++) { const u = (T * .16 + hash(i * 9)) % 1; g.beginPath(); g.ellipse(x + 30 + hash(i) * 120 + Math.sin(T + i) * 10, y + 90 + u * 150, 5, 3, T + i, 0, 7); g.fill(); } }
    else if (d > .3 || gr > .3) { g.fillStyle = 'rgba(244,246,255,.85)'; g.fillRect(x, y + h - 18, w, 18); }
  }
  if (o.rain) rain(g, T, x, y, w, h, 70, .5 * o.rain, .2, 520); g.restore();
}
PLACES.hallway = {
  floor: 600, desc: 'Kit home, by the front door: window (centre 300, 330), a small table (x 470-650, top y 478), mat (x 740-900), front door (x 940-1100). Options: day 0-1 (night to warm morning), grey 0-1 (a rainy day), season winter | spring | summer | autumn, rain 0-1 (outside the window), lamp 0-1, door 0-1 (how far it is open), dawn 0-1 (what is outside the door: night to sunrise), table: false, window: false. All numbers can be keyed.',
  look: { tint: '#4a4a8a', a: .06, vign: .6 },
  draw: (g, T, o) => {
    const F = 600, d = o.day ?? 0, gr = o.grey ?? 0, L = o.lamp ?? 0, tone = (n, w, c) => { const A = hx(n), B = hx(w), C = hx(c); return `rgb(${[0, 1, 2].map(i => lerp(lerp(A[i], B[i], d), C[i], gr) | 0).join(',')})`; };
    const wl = g.createLinearGradient(0, 0, 0, F); wl.addColorStop(0, tone(bk('#0c1022', '#010101'), '#a8826a', '#39424f')); wl.addColorStop(1, tone(bk('#191f3a', '#080706'), '#d9ae84', '#525c69')); g.fillStyle = wl; g.fillRect(-900, -700, 3200, F + 700);
    g.fillStyle = tone(bk('#0a0c18', '#040303'), '#6e4c3c', '#2a3038'); g.fillRect(-900, F, 3200, 500); g.fillStyle = tone(bk('#070912', '#0d0b0a'), '#583a30', '#20252c'); g.fillRect(-900, F - 14, 3200, 14);
    if (L > 0) { glow(g, 700, 150, 520, '255,190,110', .4 * L); g.strokeStyle = '#2a2433'; g.lineWidth = 4; g.beginPath(); g.moveTo(700, -200); g.lineTo(700, 118); g.stroke(); g.fillStyle = '#e8b56a'; g.beginPath(); g.moveTo(676, 118); g.lineTo(724, 118); g.lineTo(744, 152); g.lineTo(656, 152); g.closePath(); g.fill(); glow(g, 700, 156, 70, '255,225,170', .7 * L); }
    if (o.window !== false) seasonView(g, T, o);
    if (d > .3 && !gr) { const [x, y, w, h] = HALL.win; beam(g, [[x + 10, y + h * .4], [x + w - 10, y + h * .4], [x + w + 330, F + 120], [x + 130, F + 120]], '255,214,150', .26 * d, .04 * d, [x + 80, y + 90], [x + 330, F + 120]); }
    // the front door, hinged on its right side
    const [dx, dy, dw] = HALL.door, k = o.door ?? 0, dn = o.dawn ?? 0, fr = tone(bk('#2a3152', '#1c1917'), '#f0dcc0', '#66717e');
    g.fillStyle = fr; g.fillRect(dx - 14, dy - 14, dw + 28, F - dy + 14);
    const out = g.createLinearGradient(0, dy, 0, F); out.addColorStop(0, mix('#101640', '#ffb27a', dn)); out.addColorStop(1, mix('#2a3470', '#ffe9b8', dn)); g.fillStyle = out; g.fillRect(dx, dy, dw, F - dy);
    if (k > .02) { glow(g, dx + dw / 2, 430, 330, dn > .4 ? '255,214,140' : '120,150,255', (.15 + .6 * dn) * k); beam(g, [[dx, 420], [dx + dw, 420], [dx + dw + 40, F + 160], [dx - 420 * k, F + 160]], dn > .4 ? '255,216,150' : '140,160,255', (.1 + .4 * dn) * k, .02, [dx + 60, 420], [dx - 160, F + 160]); }
    const lw = lerp(dw, 26, k), lx = dx + dw - lw; g.fillStyle = tone(bk('#3b2b45', '#2a1613'), '#8f4a3c', '#4a4550'); g.fillRect(lx, dy, lw, F - dy);
    if (lw > 60) { g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 4; g.strokeRect(lx + lw * .16, dy + 26, lw * .68, 120); g.strokeRect(lx + lw * .16, dy + 172, lw * .68, 146); }
    g.fillStyle = '#e0b25a'; g.beginPath(); g.arc(lx + Math.min(16, lw * .3), 440, 7, 0, 7); g.fill();
    g.fillStyle = tone(bk('#1c2038', '#1d1917'), '#7d5a48', '#3a424c'); g.beginPath(); g.moveTo(748, F + 4); g.lineTo(900, F + 4); g.lineTo(918, F + 26); g.lineTo(730, F + 26); g.closePath(); g.fill();   // the mat
    if (o.table !== false) { const [a, b, t] = HALL.table; g.fillStyle = tone(bk('#262a46', '#1f1712'), '#8a5a40', '#474c56'); g.fillRect(a + 12, t, 12, F - t); g.fillRect(b - 24, t, 12, F - t); g.fillStyle = tone(bk('#343a5e', '#2c211a'), '#a87250', '#5a606a'); g.beginPath(); g.roundRect(a, t, b - a, 16, 5); g.fill(); }
  },
  front: (g, T, o) => { if (o.window === false) return; const [x, y, w, h] = HALL.win, d = o.day ?? 0, gr = o.grey ?? 0; g.strokeStyle = gr > .5 ? '#7a8592' : mix('#3a4270', '#f3e2c8', d); g.lineWidth = 11; g.strokeRect(x, y, w, h); g.lineWidth = 6; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h * .46); g.lineTo(x + w, y + h * .46); g.stroke(); g.fillStyle = g.strokeStyle; g.fillRect(x - 16, y + h + 4, w + 32, 11); },
};

// ---------- a running shoe in profile, toe to the right, sole on y 0 ----------
function trainer(g, o = {}) {
  const k = o.dust ?? 0, m = o.mud ?? 0, up = mix(o.col || '#e8503a', '#7d7680', k * .8), ink = '#1c1826'; g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  const body = () => { g.beginPath(); g.moveTo(-34, -44); g.quadraticCurveTo(-22, -34, -8, -44); g.quadraticCurveTo(6, -28, 26, -25); g.quadraticCurveTo(40, -21, 40, -9); g.lineTo(-36, -9); g.quadraticCurveTo(-41, -28, -34, -44); g.closePath(); };
  g.fillStyle = up; body(); g.fill(); g.save(); body(); g.clip(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(-22, -9); g.quadraticCurveTo(0, -30, 14, -9); g.lineTo(6, -9); g.quadraticCurveTo(-2, -20, -14, -9); g.fill();
  if (k > 0) { g.fillStyle = `rgba(214,208,220,${.5 * k})`; g.fillRect(-50, -50, 100, 13); for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(-34 + hash(i) * 72, -40 + hash(i * 3) * 28, 1.6, 0, 7); g.fill(); } }
  if (m > 0) { g.fillStyle = `rgba(86,58,40,${.9 * m})`; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-34 + i * 9, -9 - hash(i * 5) * 9, 5 + hash(i * 2) * 4, 0, 7); g.fill(); } }
  g.restore(); g.strokeStyle = ink; g.lineWidth = 2.6; body(); g.stroke();
  g.fillStyle = m > .4 ? '#a89684' : mix('#f6f2fa', '#a7a3b0', k); g.beginPath(); g.roundRect(-41, -10, 85, 10, 5); g.fill(); g.stroke();
  g.strokeStyle = mix('#fbf8ff', '#b3afba', k); g.lineWidth = 2.8; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(1 + i * 7, -37 + i * 4); g.lineTo(-4 + i * 7, -30 + i * 4); g.stroke(); }
  if (!o.untied) { g.lineWidth = 2.4; g.beginPath(); g.ellipse(-9, -46, 7, 3.6, .5, 0, 7); g.stroke(); g.beginPath(); g.ellipse(5, -43, 7, 3.6, -.3, 0, 7); g.stroke(); }
  g.restore();
}
// ---------- the phone ----------
const PH = { w: 330, h: 520 };
function bubble(g, T, m, y, k) {   // one message; returns its height
  const mum = m.from !== 'kit', rows = (m.text || '').split('\n'), size = m.size || 33; g.font = `400 ${size}px "Patrick Hand"`;
  const tw = m.photo ? 214 : Math.max(...rows.map(r => g.measureText(r).width)), w = tw + 34, h = m.photo ? 150 : rows.length * (size + 5) + 20, x = mum ? -PH.w / 2 + 24 : PH.w / 2 - 24 - w;
  g.save(); g.globalAlpha *= clamp(k * 1.6); const s = eback(k); g.translate(mum ? x : x + w, y + h); g.scale(s, s); g.translate(-(mum ? x : x + w), -(y + h));
  g.fillStyle = mum ? bk('#343d66', '#2b2927') : '#ffb547'; g.beginPath(); g.roundRect(x, y, w, h, 18); g.fill();
  if (m.photo) { g.save(); g.beginPath(); g.roundRect(x + 8, y + 8, w - 16, h - 16, 12); g.clip(); const sk = g.createLinearGradient(0, y, 0, y + h); sk.addColorStop(0, '#f0a08a'); sk.addColorStop(1, '#ffe0a0'); g.fillStyle = sk; g.fillRect(x, y, w, h);
    if (m.photo === 'run') { g.translate(x + w / 2 + 6, y + 92); g.scale(1.12, 1.12); g.fillStyle = KIT.hood; g.beginPath(); g.ellipse(0, 62, 62, 28, 0, 0, 7); g.fill(); head(g, KIT, EXPR.joy, {}); g.fillStyle = 'rgba(235,90,80,.4)'; for (const c of [-22, 34]) { g.beginPath(); g.ellipse(c, 14, 13, 9, 0, 0, 7); g.fill(); } }
    else { g.fillStyle = '#6a5a48'; g.fillRect(x, y + h - 46, w, 60); g.translate(x + 82, y + h - 30); g.scale(1.25, 1.25); trainer(g, { col: '#2f8f8a', mud: 1 }); g.translate(62, 8); trainer(g, { col: '#2f8f8a', mud: 1 }); }
    g.restore(); }
  else { g.fillStyle = mum ? '#f6f3fb' : '#2a1e10'; g.textAlign = 'left'; rows.forEach((r, i) => g.fillText(r, x + 17, y + size + 5 + i * (size + 5))); }
  g.restore(); return h;
}
function heart(g, x, y, s, a = 1) { g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha *= a; g.fillStyle = '#ff6a5e'; g.beginPath(); g.moveTo(0, 9); g.bezierCurveTo(-16, -3, -9, -14, 0, -6); g.bezierCurveTo(9, -14, 16, -3, 0, 9); g.fill(); g.restore(); }
const HOME_PROPS = {
  // a phone filling the frame. app: chat (default) | run | call. x, y, s, on 0-1 (screen light, keyed)
  // chat: msgs [{from: mum|kit, text (\n for lines), t, photo: run|shoes, hearts: t}], typing [[t0, t1]] (Mum's three dots), draft {text, t, d, send} (Kit's typing), thumb: true
  // run: title, big, small. call: rings until "end"
  mobile: (g, p, lt, T) => {
    const on = kNum(p.on ?? 1, lt), w = PH.w, h = PH.h, app = p.app || 'chat', shake = app === 'call' && lt < (p.end ?? 99) && (lt % 1.6) < .7 ? Math.sin(lt * 70) * 1.6 : 0;
    g.save(); g.translate((p.x ?? 640) + shake, p.y ?? 360); g.rotate(p.rot ?? 0); g.scale(p.s ?? 1, p.s ?? 1); g.lineJoin = 'round';
    glow(g, 0, 0, 430, bk('130,170,255', '255,214,165'), bk(.34, .13) * on); g.fillStyle = bk('#07080f', '#050505'); g.strokeStyle = bk('#4a5274', '#403c39'); g.lineWidth = 5; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 36); g.fill(); g.stroke();
    g.save(); g.beginPath(); g.roundRect(-w / 2 + 11, -h / 2 + 11, w - 22, h - 22, 27); g.clip(); g.globalAlpha *= on;
    const bg = g.createLinearGradient(0, -h / 2, 0, h / 2); bg.addColorStop(0, bk('#1c2340', '#141312')); bg.addColorStop(1, bk('#141930', '#0a0a0a')); g.fillStyle = bg; g.fillRect(-w / 2, -h / 2, w, h);
    const face0 = (x, y, r) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#7fb0a8'; g.fill(); g.clip(); g.translate(x, y + r * .22); g.scale(r / 62, r / 62); g.fillStyle = MUM.hood; g.beginPath(); g.ellipse(0, 70, 60, 28, 0, 0, 7); g.fill(); head(g, MUM, EXPR.joy, { fx: 0 }); g.restore(); };
    if (app === 'chat') {
      let y = -h / 2 + 92;
      const msgs = (p.msgs || []).filter(m => lt >= (m.t ?? -9));
      const typing = (p.typing || []).some(([a, b]) => lt >= a && lt < b), H = m => m.photo ? 150 : (m.text || '').split('\n').length * ((m.size || 33) + 5) + 20;
      const room = h - 92 - 76, need = msgs.reduce((s, m) => s + (H(m) + 12) * eio(clamp((lt - (m.t ?? -9)) / .35)), 0) + (typing ? 56 : 0); if (need > room) y -= need - room;
      for (const m of msgs) { const k = clamp((lt - (m.t ?? -9)) / .35), bh = bubble(g, T, m, y, k); if (m.hearts !== undefined) for (let i = 0; i < 3; i++) { const u = (lt - m.hearts - i * .22) / .35; if (u > 0) heart(g, w / 2 - 128 + i * 30, y + bh + 4, 1.35 * eback(clamp(u))); } y += (bh + 12) * eio(k); }
      if (typing) { g.fillStyle = bk('#343d66', '#2b2927'); g.beginPath(); g.roundRect(-w / 2 + 24, y, 92, 46, 20); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(246,243,251,${.45 + .5 * Math.max(0, Math.sin(lt * 5 - i * .9))})`; g.beginPath(); g.arc(-w / 2 + 48 + i * 22, y + 23 - Math.max(0, Math.sin(lt * 5 - i * .9)) * 5, 6, 0, 7); g.fill(); } }
      g.fillStyle = bk('#262e52', '#1c1a19'); g.fillRect(-w / 2, -h / 2, w, 82); face0(-w / 2 + 52, -h / 2 + 46, 24); g.fillStyle = '#f6f3fb'; g.textAlign = 'left'; g.font = '400 36px "Patrick Hand"'; g.fillText('Mum', -w / 2 + 88, -h / 2 + 58);
      const D = p.draft, typed = D && lt >= D.t && lt < (D.send ?? 99), rows = typed ? D.text.split('\n').length : 1, bh2 = 42 + (rows - 1) * 38; g.fillStyle = bk('#262e52', '#1c1a19'); g.fillRect(-w / 2, h / 2 - 30 - bh2, w, bh2 + 30); g.fillStyle = bk('#10142a', '#0b0a0a'); g.beginPath(); g.roundRect(-w / 2 + 22, h / 2 - 18 - bh2, w - 100, bh2, 21); g.fill();
      g.font = `400 ${D && D.size || 31}px "Patrick Hand"`; if (typed) { const n = Math.ceil(D.text.length * clamp((lt - D.t) / (D.d ?? 1))), L = D.text.slice(0, n).split('\n'); g.fillStyle = '#ffe2b0'; L.forEach((s, i) => g.fillText(s, -w / 2 + 38, h / 2 - 18 - bh2 + 31 + i * 38)); if ((lt * 2 | 0) % 2) g.fillRect(-w / 2 + 42 + g.measureText(L[L.length - 1]).width, h / 2 - 18 - bh2 + 7 + (L.length - 1) * 38, 3, 29); }
      const press = D && D.send !== undefined ? clamp(1 - Math.abs(lt - D.send) / .16) : 0; g.fillStyle = typed ? '#ffb547' : bk('#4a5274', '#403c39'); g.beginPath(); g.arc(w / 2 - 48, h / 2 - 39, 21 - press * 4, 0, 7); g.fill(); g.fillStyle = bk('#141930', '#0a0a0a'); g.beginPath(); g.moveTo(w / 2 - 55, h / 2 - 49); g.lineTo(w / 2 - 37, h / 2 - 39); g.lineTo(w / 2 - 55, h / 2 - 29); g.closePath(); g.fill();
    } else if (app === 'run') {
      g.textAlign = 'center'; g.fillStyle = bk('#9aa6d6', '#aaa49d'); g.font = '400 34px "Patrick Hand"'; g.fillText(p.title ?? 'Last run', 0, -120); g.fillStyle = '#f6f3fb'; g.font = '400 58px "Patrick Hand"'; g.fillText(p.big ?? '', 0, -48);
      g.save(); g.translate(0, 44); g.scale(1.25, 1.25); trainer(g, { dust: 1 }); g.restore(); g.globalAlpha *= ss(p.t2 ?? 0, (p.t2 ?? 0) + .5, lt); g.fillStyle = '#ffb547'; g.font = '400 46px "Patrick Hand"'; g.fillText(p.small ?? '', 0, 142);
    } else { const live = lt < (p.end ?? 99);
      for (let i = 0; i < 3; i++) { const u = ((lt * .55 + i / 3) % 1); if (live) { g.strokeStyle = `rgba(160,190,255,${.5 * (1 - u)})`; g.lineWidth = 4; g.beginPath(); g.arc(0, -70, 68 + u * 74, 0, 7); g.stroke(); } }
      face0(0, -70, 66); g.textAlign = 'center'; g.fillStyle = '#f6f3fb'; g.font = '400 56px "Patrick Hand"'; g.fillText('Mum', 0, 60); g.fillStyle = bk('#9aa6d6', '#aaa49d'); g.font = '400 32px "Patrick Hand"'; g.fillText(live ? 'calling...' : 'missed call', 0, 100);
      for (const [x, c, r] of [[-70, '#e2453a', 2.35], [70, '#4fae6a', 0]]) { g.fillStyle = c; g.beginPath(); g.arc(x, 180, 33, 0, 7); g.fill(); g.save(); g.translate(x, 180); g.rotate(r); g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(8, -8, 17, 1.5, 3.3); g.stroke(); g.restore(); } }
    g.restore();
    if (p.thumb) { const D = p.draft || {}, near = D.send !== undefined ? ss(D.send - .7, D.send - .15, lt) * (1 - ss(D.send + .3, D.send + .9, lt)) : 0, tapping = D.t !== undefined && lt > D.t && lt < D.t + (D.d ?? 1) ? Math.abs(Math.sin(lt * 9)) * 8 : 0; hand2(g, lerp(210, w / 2 - 30, near), lerp(236, h / 2 - 18, near) - tapping, 1.05, KIT.skin, KIT.hood, -2.5); }
    g.restore();
  },
  // running shoes side by side on the floor: x, y, s, dust 0-1, mud 0-1, col, gap, alpha (keyed), untied
  pair: (g, p, lt) => { const a = kNum(p.alpha ?? 1, lt); if (a <= 0) return; const s = p.s ?? 1; g.save(); g.globalAlpha *= a; g.translate(p.x, p.y); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(18, 6, 78, 8, 0, 0, 7); g.fill(); g.translate(p.gap ?? 34, -7); g.save(); g.scale(.96, .96); trainer(g, { ...p, dust: kNum(p.dust ?? 0, lt) }); g.restore(); g.translate(-(p.gap ?? 34), 11); trainer(g, { ...p, dust: kNum(p.dust ?? 0, lt) }); g.restore(); },
  // the shoe box: x (middle), y (its base), s, lid 0-1 (keyed: shut to open), shoes: keyed 0-1 (they sit in it), alone: true (only the lid, leaning, its note facing us)
  shoebox: (g, p, lt) => { const s = p.s ?? 1, k = kNum(p.lid ?? 0, lt), sh = kNum(p.shoes ?? 0, lt); g.save(); g.translate(p.x, p.y); g.scale(s, s); g.lineJoin = 'round'; g.strokeStyle = '#1c2236'; g.lineWidth = 3;
    if (k > 0) { g.save(); g.translate(0, -54); g.transform(1, 0, 0, lerp(.1, 1, k), 0, 0); g.fillStyle = '#e6cda0'; g.beginPath(); g.roundRect(-64, -92 * k - 2, 128, 92 * k + 2, 5); g.fill(); g.stroke(); if (k > .5) { g.fillStyle = `rgba(60,48,66,${(k - .5) * 2})`; g.textAlign = 'center'; g.font = '700 22px Gaegu'; g.fillText('For day one.', 0, -64); g.font = '700 15px Gaegu'; g.fillText('Love, Mum', 0, -44); } g.restore(); }
    if (sh > 0) { g.save(); g.globalAlpha *= sh; g.translate(-12, -30 - 8); g.scale(.9, .9); trainer(g, {}); g.translate(30, 3); trainer(g, {}); g.restore(); }
    g.fillStyle = '#41638f'; g.beginPath(); g.roundRect(-62, -52, 124, 52, 4); g.fill(); g.stroke(); g.fillStyle = '#ffb547'; g.fillRect(-7, -51, 14, 50);
    if (k <= 0) { g.fillStyle = '#4f75a6'; g.beginPath(); g.roundRect(-67, -62, 134, 18, 4); g.fill(); g.stroke(); g.fillStyle = '#ffb547'; g.fillRect(-7, -61, 14, 16); }
    g.restore(); },
  // inside the lid, filling the frame: Mum's note. x, y, s, lit 0-1 (keyed), col (the light on it), flicker: true (firework light), lean: rotate
  lidnote: (g, p, lt) => { const L = kNum(p.lit ?? 1, lt), s = p.s ?? 1; g.save(); g.translate(p.x ?? 640, p.y ?? 360); g.rotate(p.rot ?? -.02); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-352, -182, 720, 390);
    g.fillStyle = '#4f75a6'; g.beginPath(); g.roundRect(-370, -200, 740, 400, 12); g.fill(); g.fillStyle = mix('#3a3446', '#efd7ab', L); g.beginPath(); g.roundRect(-344, -174, 688, 348, 6); g.fill();
    g.save(); g.beginPath(); g.roundRect(-344, -174, 688, 348, 6); g.clip(); for (const f of p.flashes || []) { const u = lt - f.t; if (u > 0) glow(g, f.x ?? 0, f.y ?? -80, 520, f.col || '255,181,71', .55 * Math.min(1, u / .15) * Math.exp(-u * 1.1)); } g.restore();
    g.fillStyle = mix('#201a2c', '#3c3042', L); g.textAlign = 'center'; g.font = '700 118px Gaegu'; g.fillText('For day one.', 0, 10); g.font = '700 62px Gaegu'; g.fillText('Love, Mum', 60, 100); heart(g, 232, 84, 1.9, .5 + .5 * L); g.restore(); },
  // close on the laces: two shoes, tied one after the other. ties [[t0, t1], [t0, t1]]
  lacing: (g, p, lt) => { g.save(); g.translate(p.x ?? 640, p.y ?? 520); const S = p.s ?? 5; const at2 = [[-150, 0], [210, 26]];
    at2.forEach(([X, Y], i) => { const [a, b] = p.ties[i], k = clamp((lt - a) / (b - a)); g.save(); g.translate(X, Y); g.save(); g.scale(S, S); trainer(g, { untied: true, dust: p.dust ?? 0 }); g.restore();
      const bx = -5 * S, by = -43 * S, lace = '#fbf8ff', pull = eio(clamp(k * 1.25)); g.strokeStyle = lace; g.lineCap = 'round'; g.lineWidth = 9;
      if (k <= 0) { for (const q of [-1, 1]) { g.beginPath(); g.moveTo(bx, by); g.bezierCurveTo(bx + q * 60, by + 6, bx + q * 74, by + 60, bx + q * 58, by + 118); g.stroke(); } }
      else { const r = 78 - 26 * pull; for (const q of [-1, 1]) { g.save(); g.translate(bx, by); g.rotate(q * -.25); g.beginPath(); g.ellipse(q * r * .92 * pull, -14, Math.max(4, r * pull), 26 * pull + 3, 0, 0, 7); g.stroke(); g.restore(); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + q * 34, by + 34, bx + q * 44, by + 72); g.stroke(); } g.fillStyle = lace; g.beginPath(); g.ellipse(bx, by, 15, 12, 0, 0, 7); g.fill(); }
      g.restore(); });
    const j = lt < (p.ties[0][1] + p.ties[1][0]) / 2 ? 0 : 1, mv = ss(p.ties[0][1] + .2, p.ties[1][0] - .1, lt), [a, b] = p.ties[j], k = clamp((lt - a) / (b - a)), out = 1 - ss(p.ties[1][1] + .1, p.ties[1][1] + .9, lt);
    const cx = lerp(at2[0][0], at2[1][0], mv) - 5 * S, cy = lerp(at2[0][1], at2[1][1], mv) - 43 * S, sp = 46 + 74 * eio(k) + (1 - out) * 60, up = (1 - out) * 420;
    hand2(g, cx - sp, cy - 20 - up, 1.05, KIT.skin, KIT.hood, .93); hand2(g, cx + sp, cy - 20 - up, 1.05, KIT.skin, KIT.hood, 2.21); g.restore(); },
  // a firework on the pavement: x, y (its foot), tries [t, ...] (each one sparks, then dies in smoke), go (the one that flies), top (how high)
  rocket: (g, p, lt, T) => { const { x, y } = p, go = p.go ?? 99, fly = clamp((lt - go - .7) / .8); g.fillStyle = '#8f8496'; g.fillRect(x - 15, y - 8, 30, 8); 
    if (fly < .05) { g.fillStyle = '#d6483c'; g.strokeStyle = '#2a1a22'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - 9, y - 52, 18, 44, 3); g.fill(); g.stroke(); g.fillStyle = '#ffb547'; g.beginPath(); g.moveTo(x - 11, y - 52); g.lineTo(x, y - 70); g.lineTo(x + 11, y - 52); g.closePath(); g.fill(); g.stroke(); }
    const spark = (u, d) => { if (u < 0 || u > d) return; glow(g, x + 12, y - 12, 60, '255,200,110', .6); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const a = hash(i + Math.floor(T * 24)) * 6.28, r = 6 + hash(i * 3 + Math.floor(T * 24)) * 22; g.strokeStyle = 'rgba(255,220,140,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 12, y - 12); g.lineTo(x + 12 + Math.cos(a) * r, y - 12 + Math.sin(a) * r * .8); g.stroke(); } g.restore(); };
    for (const t of p.tries || []) { const u = lt - t; spark(u, .9); if (u > .8 && u < 3.4) for (let i = 0; i < 5; i++) { const v = clamp((u - .8 - i * .12) / 2.2); if (v > 0 && v < 1) { g.fillStyle = `rgba(190,190,210,${.34 * (1 - v)})`; g.beginPath(); g.arc(x + 10 + Math.sin(i * 2 + v * 4) * 12, y - 20 - v * 90, 9 + v * 22, 0, 7); g.fill(); } } }
    spark(lt - go, .8); if (fly > 0 && fly < 1) { const Y = lerp(y - 40, y - (p.top ?? 360), eout(fly)); g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, Y, 0, Y + 130); gr.addColorStop(0, 'rgba(255,230,170,1)'); gr.addColorStop(1, 'rgba(255,160,70,0)'); g.fillStyle = gr; g.fillRect(x - 3, Y, 6, 130); g.restore(); glow(g, x, Y, 50, '255,220,150', .8); } },
  // Mum's garden gate, standing open: x (the post), y
  gate: (g, p) => { const { x, y } = p, c = p.col || '#f1e3d0', ln = 'rgba(90,60,60,.5)'; g.strokeStyle = ln; g.lineWidth = 2.5; const pale = (X, w, h) => { g.fillStyle = c; g.beginPath(); g.moveTo(X, y); g.lineTo(X, y - h); g.lineTo(X + w / 2, y - h - 11); g.lineTo(X + w, y - h); g.lineTo(X + w, y); g.closePath(); g.fill(); g.stroke(); };
    for (const Y of [74, 34]) { g.fillStyle = c; g.fillRect(x + 20, y - Y, p.len ?? 420, 10); g.strokeRect(x + 20, y - Y, p.len ?? 420, 10); } for (let i = 0; i < (p.len ?? 420) / 34; i++) pale(x + 28 + i * 34, 20, 92); pale(x, 26, 128); pale(x - 150, 26, 128);
    g.save(); g.translate(x - 124, y); g.transform(.42, -.16, 0, 1, 0, 0); for (const Y of [74, 34]) { g.fillStyle = c; g.fillRect(0, -Y, 120, 10); } for (let i = 0; i < 4; i++) { g.fillStyle = c; g.beginPath(); g.roundRect(6 + i * 30, -100, 20, 100, 4); g.fill(); g.stroke(); } g.restore(); },
  // soft snow: a (keyed), n
  snow: (g, p, lt, T, cam) => { const a = kNum(p.a ?? .8, lt); g.fillStyle = `rgba(240,244,255,${a})`; for (let i = 0; i < (p.n ?? 90); i++) { const v = 26 + hash(i) * 34, x = cam[0] - 760 + ((hash(i * 1.7) * 1520 + Math.sin(T * .7 + i) * 22 + T * -9) % 1520 + 1520) % 1520, y = 60 + ((hash(i * 3.1) * 600 + T * v) % 600); g.beginPath(); g.arc(x, y, 1.6 + hash(i * 5) * 2.6, 0, 7); g.fill(); } },
};
Object.assign(PROPS, HOME_PROPS);
