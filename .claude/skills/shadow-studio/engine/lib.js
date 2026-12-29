// Shared drawing library for the film: helpers, camera, Kit and Later.
// World space is a 1280x720 stage; the engine scales it to 1920x1080. A vertical episode ("format": "vertical", for Shorts)
// looks at the same world through a 720x1280 window, scaled to 1080x1920.
const VERTICAL = typeof STORY !== 'undefined' && !!STORY && STORY.format === 'vertical';
const W = VERTICAL ? 720 : 1280, H = VERTICAL ? 1280 : 720;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const eio = k => (k = clamp(k), k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const eout = k => 1 - Math.pow(1 - clamp(k), 3);
const eback = k => { k = clamp(k) - 1; return 1 + 2.2 * k * k * k + 1.2 * k * k; };   // eases in, overshoots a touch, settles
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgba = (h, k = 1, a = 1) => { const c = hx(h); return `rgba(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0},${a})`; };
const mix = (a, b, k) => { const A = hx(a), B = hx(b); return `rgb(${lerp(A[0], B[0], k) | 0},${lerp(A[1], B[1], k) | 0},${lerp(A[2], B[2], k) | 0})`; };

function smooth(g, pts) {
  const n = pts.length; g.beginPath(); g.moveTo(...pts[0]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  g.closePath();
}
function tube(g, pts, w, fill, line) {
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = line; g.lineWidth = w + 4.5; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke();
  g.strokeStyle = fill; g.lineWidth = w; g.stroke();
}
// an arm: tapers smoothly from shoulder (18.5) to wrist (14.5), with a soft ribbed cuff at the wrist
function arm(g, S, E, Hd, fill, line, cuff, short) {
  g.lineCap = g.lineJoin = 'round';
  const dx = Hd[0] - E[0], dy = Hd[1] - E[1], d = Math.hypot(dx, dy) || 1, C = [Hd[0] - dx / d * 8, Hd[1] - dy / d * 8];
  const pts = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(i <= 4 ? [lerp(S[0], E[0], k * 2), lerp(S[1], E[1], k * 2)] : [lerp(E[0], C[0], k * 2 - 1), lerp(E[1], C[1], k * 2 - 1)]); }
  const wid = i => lerp(18.5, 14.5, i / 8);
  if (short) {   // bare arm, then a short sleeve over the top of the upper arm
    const [skin, sline] = short, M = [lerp(S[0], E[0], .55), lerp(S[1], E[1], .55)];
    for (const [col, extra] of [[sline, 4.2], [skin, 0]]) { g.strokeStyle = col; for (let i = 0; i < 8; i++) { g.lineWidth = wid(i + .5) - 2.5 + extra; g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke(); } }
    g.strokeStyle = line; g.lineWidth = 25.5; g.beginPath(); g.moveTo(...S); g.lineTo(...M); g.stroke();
    g.strokeStyle = fill; g.lineWidth = 21; g.beginPath(); g.moveTo(...S); g.lineTo(...M); g.stroke();
    return;
  }
  for (const [col, extra] of [[line, 4.5], [fill, 0]]) {
    g.strokeStyle = col;
    for (let i = 0; i < 8; i++) { g.lineWidth = wid(i + .5) + extra; g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke(); }
  }
  if (cuff) {   // cuff: a slightly darker end of the sleeve with one rib line
    const B = [C[0] - dx / d * 6, C[1] - dy / d * 6], nx = -dy / d, ny = dx / d;
    g.strokeStyle = cuff; g.lineWidth = 14; g.lineCap = 'butt'; g.beginPath(); g.moveTo(...B); g.lineTo(...C); g.stroke(); g.lineCap = 'round';
    g.strokeStyle = line; g.lineWidth = 1.3; g.beginPath(); g.moveTo(B[0] + nx * 6.5, B[1] + ny * 6.5); g.lineTo(B[0] - nx * 6.5, B[1] - ny * 6.5); g.stroke();
  }
}
// The shadow's near arm: arm and hand are one silhouette. Only the outer contour gets the faint rim, so it reads as a
// limb against the same-black body (no ring around the hand, no line where the hand meets the wrist). The arm tapers
// from a soft shoulder to the wrist, and the hand is a slightly flattened mitten pointing along the forearm.
function shadowArm(g, S, E, Hd, fill) {
  // one closed outline (shoulder to elbow to wrist, rounded mitten at the end, rounded shoulder) filled once, so it stays
  // a single clean shape even when Vil is drawn see-through (separate strokes would overlap into beads)
  const outline = (w) => {
    const pts = [S, E, Hd], wd = [21 + w, 18 + w, 15 + w].map(x => x / 2), L = [], R = [];
    for (let i = 0; i < 3; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(2, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
      L.push([pts[i][0] + nx * wd[i], pts[i][1] + ny * wd[i]]); R.push([pts[i][0] - nx * wd[i], pts[i][1] - ny * wd[i]]);
    }
    const a = Math.atan2(Hd[1] - E[1], Hd[0] - E[0]), hr = 12.5 + w / 2, a0 = Math.atan2(E[1] - S[1], E[0] - S[0]);
    g.beginPath(); g.moveTo(...L[0]); g.lineTo(...L[1]); g.lineTo(...L[2]);
    g.ellipse(Hd[0] + Math.cos(a) * 3, Hd[1] + Math.sin(a) * 3, hr, hr * .84, a, Math.PI / 2, -Math.PI / 2, true);   // the mitten hand
    g.lineTo(...R[2]); g.lineTo(...R[1]); g.lineTo(...R[0]);
    g.arc(S[0], S[1], wd[0], a0 - Math.PI / 2, a0 - Math.PI * 1.5, true);   // rounded shoulder
    g.closePath(); g.fill('nonzero');
  };
  g.fillStyle = 'rgba(160,165,235,.34)'; outline(3.5);
  g.fillStyle = '#17131f'; outline(0);   // a touch lighter than his body, so the arm and hand read as solid shapes
}
function glow(g, x, y, R, col, a) {
  if (a <= 0) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(.4, `rgba(${col},${a * .3})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); g.restore();
}
// camera keys: [[t, cx, cy, zoom, rot], ...] eased per segment
function camAt(t, keys) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0]) { const k = eio((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); }
  }
  return keys[keys.length - 1].slice(1);
}
function applyCam(g, c, shake = 0, t = 0) {
  const sx = shake * (hash(Math.floor(t * 30)) - .5) * 2, sy = shake * (hash(Math.floor(t * 30) + 9) - .5) * 2;
  g.translate(W / 2 + sx, H / 2 + sy); g.rotate(c[3] || 0); g.scale(c[2], c[2]); g.translate(-c[0], -c[1]);
}

// ===================== faces =====================
const EXPR = {
  neutral:    { lid: .03, tilt: 0,    bi: 0,   bo: 0,  gx: .4,  gy: .1,  mc: 0,    mo: 0,   bags: .15 },
  tired:      { lid: .5,  tilt: -.1,  bi: -2,  bo: 1,  gx: .6,  gy: .45, mc: -.3,  mw: .9, bags: 1 },
  zoned:      { lid: .62, tilt: 0,    bi: 0,   bo: 0,  gx: .5,  gy: .55, mc: -.05, mo: .1,  eh: .9, mw: .8, bags: .9 },
  guilty:     { lid: .32, tilt: -.4,  bi: -8,  bo: 2,  bc: .2, gx: -.7, gy: .55, mc: -.3, skew: .3, bags: .5, sweat: 1, blush: .4 },
  shocked:    { lid: 0,   tilt: 0,    bi: -12, bo: -10, bc: .8, gx: 0, gy: 0,   mc: 0,    mo: .7,  mw: .8, eh: 1.28, bags: .3 },
  sad:        { lid: .36, tilt: -.65, bi: -11, bo: 4,  bc: .2, gx: .1, gy: .65, mc: -.7, wob: .5, bags: .7, tear: 1, blush: .2 },
  hollow:     { lid: .45, tilt: -.3,  bi: -5,  bo: 2,  gx: 0,   gy: .7,  mc: -.4,  mw: .85, eh: .95, bags: 1 },
  wonder:     { lid: .02, tilt: -.2,  bi: -8,  bo: -5, bc: .6, gx: .7, gy: -.2, mc: .15, mo: .2, mw: .8, eh: 1.15, bags: .3, blush: .2 },
  determined: { lid: .22, tilt: .35,  bi: 6,   bo: -3, bc: -.5, gx: .6, gy: 0,  mc: -.15, mw: .8, bags: .2 },
  fierce:     { lid: .12, tilt: .55,  bi: 9,   bo: -5, bc: -.7, gx: .8, gy: -.05, mc: -.25, mo: .35, mw: 1.1, teeth: .8, eh: 1.08, sweat: 1 },
  strain:     { lid: .4,  tilt: .5,   bi: 8,   bo: -4, bc: -.4, gx: .3, gy: .2, mc: -.35, mw: 1.2, teeth: 1, squint: .5, sweat: 1, blush: .4 },
  joy:        { lid: 0,   tilt: 0,    bi: -6,  bo: -4, bc: .6, gx: .3, gy: -.2, mc: .9,  mo: .55, mw: 1.35, blush: .5, happy: 1 },
  calm:       { lid: .18, tilt: 0,    bi: -2,  bo: -1, gx: .6,  gy: -.15, mc: .45, mw: 1.05, squint: .3, blush: .25 },
  scared:     { lid: 0,   tilt: -.2,  bi: -12, bo: -6, bc: .5, gx: -.6, gy: .1, mc: -.4, mo: .25, mw: .8, eh: 1.2, wob: .6, sweat: 1 },
  angry:      { lid: .15, tilt: .75,  bi: 11,  bo: -6, bc: -.8, gx: .7, gy: 0,  mc: -.5, mo: .4, mw: 1.15, teeth: .9, blush: .35 },
  crying:     { lid: .4,  tilt: -.7,  bi: -13, bo: 5,  bc: .3, gx: 0, gy: .5,   mc: -.8, mo: .45, mw: 1.2, squint: .4, cry: 1, tear: 1, blush: .5 },
  smirk:      { lid: .32, tilt: .15,  bi: 2,   bo: -4, gx: .7, gy: 0,   mc: .35, skew: .6, mw: .9 },
  doubt:      { lid: .25, tilt: -.15, bi: -7,  bo: 3,  bc: .3, gx: -.6, gy: -.35, mc: -.2, skew: -.5, mw: .8 },
  relief:     { lid: .55, tilt: -.25, bi: -5,  bo: 0,  gx: .3, gy: .2,  mc: .5,  squint: .2, blush: .2 },
  hopeful:    { lid: 0,   tilt: -.1,  bi: -8,  bo: -5, bc: .5, gx: .5, gy: -.6, mc: .3, mo: .12, mw: .9, eh: 1.1, blush: .3 },
  proud:      { lid: .3,  tilt: .1,   bi: -3,  bo: -3, gx: .6, gy: -.2, mc: .75, mw: 1.2, squint: .45, blush: .3 },
};
const FACE0 = { eh: 1, mw: 1 };
const ex = (a, b, k) => { const A = typeof a === 'string' ? EXPR[a] : a, B = typeof b === 'string' ? EXPR[b] : b, o = {};
  for (const key of new Set([...Object.keys(A), ...Object.keys(B)])) o[key] = lerp(A[key] ?? FACE0[key] ?? 0, B[key] ?? FACE0[key] ?? 0, clamp(k));
  o.happy = clamp(k) < .5 ? A.happy : B.happy; return o; };

// the cast and prop text come from the episode merged over defaults.json (STORY is injected by studio.py build)
const HERO = STORY.hero, VIL = STORY.villain, VGLOW = VIL.glow;
const KIT = { skin: HERO.skin, hood: HERO.hoodie, pants: HERO.pants, shoes: HERO.shoes, hair: HERO.hair, hairCol: HERO.hair_color, glasses: HERO.glasses, outfit: HERO.outfit || 'hoodie' };
// Kit's mum: her own colours, her hair in a bun, a long knitted cardigan and a scarf. Never a hoodie (the user's rule).
const MUM = { skin: '#f3e4d6', hood: '#8d4a63', pants: '#3c3a52', shoes: '#2f8f8a', hair: 'bun', hairCol: '#6f5a56', glasses: true, outfit: 'cardigan' };
const SHADOW = { skin: '#06050a', hood: '#06050a', pants: '#06050a', shadow: true };

// Face parameters (all optional, 0 when missing):
//  lid upper lid 0..1, tilt lid slant (+ angry, - sad), bi/bo inner/outer brow height, bc brow arch,
//  gx gy gaze, eh eye height (wide eyes for shock and fear; the eyes stay black), squint lower lid rising (smiles, pain),
//  mc mouth curve (+ smile), mo mouth open, mw mouth width (1 = normal), skew lopsided mouth (smirk, doubt),
//  teeth 0..1 (gritted teeth), wob trembling mouth, bags, tear, cry (streams), sweat, blush
function face(g, V, E, o = {}) {
  const v = k => E[k] || 0, SH = !!V.shadow, exs = [-19, 19], ey = -1, gx = v('gx') * 3.2, gy = v('gy') * 2.6;
  const ink = SH ? '#25212f' : '#2f2a3c';
  g.lineCap = g.lineJoin = 'round';
  if (!SH && v('bags') > .02) { g.strokeStyle = rgba(V.skin, .62, .6 * v('bags')); g.lineWidth = 2; for (const x of exs) { g.beginPath(); g.moveTo(x - 9, ey + 18); g.quadraticCurveTo(x, ey + 22, x + 9, ey + 18); g.stroke(); } }
  for (const [i, x] of exs.entries()) {
    const inner = i === 0 ? 1 : -1, rx = 8.5, ry = 12 * (E.eh ?? 1), cx = x + gx, cy = ey + gy;
    if (E.happy && !SH) {   // closed happy eyes: upturned arcs
      g.strokeStyle = '#16141f'; g.lineWidth = 3.6; g.beginPath(); g.arc(x, ey + 5, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    } else {
      // the visible eye: between the upper lid line and the lower lid curve, so no dark shows under the lids
      const lid = clamp(v('lid')), base = cy - ry + lid * 2 * ry, tl = v('tilt') * 6.5, yIn = base + tl, yOut = base - tl;
      const sq = clamp(v('squint')), yLow = cy + ry - sq * ry * 1.1;
      g.save(); g.beginPath();
      g.moveTo(cx - inner * (rx + 3), yOut); g.lineTo(cx + inner * (rx + 3), yIn);
      g.lineTo(cx + inner * (rx + 3), cy + ry + 3); g.lineTo(cx - inner * (rx + 3), cy + ry + 3); g.closePath(); g.clip();
      if (sq > .01) { g.beginPath(); g.rect(cx - rx - 4, cy - ry - 4, 2 * rx + 8, 2 * ry + 8); g.moveTo(cx - rx - 4, cy + ry + 4); g.quadraticCurveTo(cx, yLow - 7 * sq, cx + rx + 4, cy + ry + 4); g.closePath(); }
      g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.save(); g.clip();
      if (sq > .01) { g.beginPath(); g.moveTo(cx - rx - 4, yLow + 2); g.quadraticCurveTo(cx, yLow - 8 * sq, cx + rx + 4, yLow + 2); g.lineTo(cx + rx + 4, cy - ry - 4); g.lineTo(cx - rx - 4, cy - ry - 4); g.closePath(); g.clip(); }
      g.fillStyle = SH ? VIL.eyes : '#16141f'; g.fillRect(cx - rx - 2, cy - ry - 2, 2 * rx + 4, 2 * ry + 4);
      g.fillStyle = SH ? 'rgba(255,190,180,.6)' : '#fff'; g.beginPath(); g.arc(cx - 2.7, cy - ry * .45, 2.9, 0, 7); g.fill(); g.beginPath(); g.arc(cx + 2.6, cy + ry * .12, 1.3, 0, 7); g.fill();
      if (o.reflect) { g.fillStyle = `rgba(190,226,255,${o.reflect})`; g.fillRect(cx + 1, cy - 3, 3, 5); }
      g.restore(); g.restore();
      // lash line along the upper lid, and a soft lower lid when squinting
      if (!SH && (lid > .04 || Math.abs(v('tilt')) > .06)) {
        const c = y => clamp(y, cy - ry, cy + ry); g.strokeStyle = '#16141f'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(cx - inner * (rx + 1), c(yOut)); g.lineTo(cx + inner * (rx + 1), c(yIn)); g.stroke();
      }
      if (!SH && sq > .05) { g.strokeStyle = rgba(V.skin, .55); g.lineWidth = 2.2; g.beginPath(); g.moveTo(cx - rx, yLow + 3); g.quadraticCurveTo(cx, yLow - 7 * sq, cx + rx, yLow + 3); g.stroke(); }
    }
    // brow: a tapered curve; bc arches it
    const bx0 = x + inner * 3, by0 = ey - 24 + v('bi'), bx1 = x - inner * 11, by1 = ey - 22 + v('bo'), arch = 3 + v('bc') * 4;
    g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(bx0, by0); g.quadraticCurveTo((bx0 + bx1) / 2, (by0 + by1) / 2 - arch, bx1, by1); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(bx1, by1); g.lineTo(bx1 - inner * 2, by1 + 1.5); g.stroke();
  }
  if (!SH && v('blush') > .02) { g.fillStyle = `rgba(240,120,130,${.4 * v('blush')})`; for (const x of [-32, 32]) { g.beginPath(); g.ellipse(x, ey + 20, 9, 5, 0, 0, 7); g.fill(); } }
  // mouth
  const my = ey + 29, mw = 11 * (E.mw ?? 1), mc = v('mc'), mo = clamp(v('mo')), sk = v('skew') * 5;
  const L = [-mw, my - mc * 5 + sk], R = [mw, my - mc * 5 - sk], mid = my + mc * 5;
  if (mo > .05) {
    const open = mo * 19, top = mid - 2 - mo * 2;
    g.save(); g.beginPath(); g.moveTo(...L); g.quadraticCurveTo(0, top, ...R); g.quadraticCurveTo(0, mid + open, ...L); g.closePath();
    g.fillStyle = SH ? '#3a0c0a' : '#3b1f2a'; g.fill(); g.clip();
    if (!SH) {
      if (v('teeth') > .05) { g.fillStyle = '#f4f2f8'; g.fillRect(-mw, top - 6, 2 * mw, 6 + 5 * v('teeth')); }
      if (mo > .3) { g.fillStyle = '#d9707e'; g.beginPath(); g.ellipse(0, mid + open * .62, mw * .55, open * .3, 0, 0, 7); g.fill(); }
    }
    g.restore();
    g.strokeStyle = SH ? '#5a1c18' : '#2a2433'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(...L); g.quadraticCurveTo(0, top, ...R); g.quadraticCurveTo(0, mid + open, ...L); g.closePath(); g.stroke();
  } else if (v('teeth') > .3 && !SH) {   // gritted teeth, mouth closed
    const h = 7 * v('teeth'); g.fillStyle = '#f4f2f8'; g.strokeStyle = '#2a2433'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(L[0], L[1] - h / 2); g.quadraticCurveTo(0, mid - h / 2 - 2, R[0], R[1] - h / 2); g.lineTo(R[0], R[1] + h / 2); g.quadraticCurveTo(0, mid + h / 2 + 2, L[0], L[1] + h / 2); g.closePath(); g.fill(); g.stroke();
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(L[0] + 1, (L[1] + R[1]) / 2); g.quadraticCurveTo(0, mid, R[0] - 1, (L[1] + R[1]) / 2); for (const x of [-mw * .5, 0, mw * .5]) { g.moveTo(x, mid - h / 2 - 1); g.lineTo(x, mid + h / 2 + 1); } g.stroke();
  } else {
    g.strokeStyle = SH ? '#5a1c18' : '#2a2433'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(...L);
    if (v('wob') > .02) { for (let k = 1; k <= 12; k++) { const u = k / 12, x = lerp(L[0], R[0], u), y = lerp(L[1], R[1], u) + (mid - my + mc * 5) * 4 * u * (1 - u) + Math.sin(u * Math.PI * 4) * 1.6 * v('wob'); g.lineTo(x, y); } }
    else g.quadraticCurveTo(0, mid, ...R);
    g.stroke();
    if (!SH && Math.abs(mc) > .5) { g.lineWidth = 1.8; g.strokeStyle = 'rgba(42,36,51,.6)'; for (const P of [L, R]) { const d = P[0] > 0 ? 1 : -1; g.beginPath(); g.moveTo(P[0] + d * 1, P[1] - 3 * Math.sign(mc)); g.lineTo(P[0] + d * 2.5, P[1] + 1.5 * Math.sign(mc)); g.stroke(); } }
  }
  if (!SH && v('tear') > .02) { g.fillStyle = `rgba(160,205,255,${.9 * clamp(v('tear'))})`; g.beginPath(); g.moveTo(-26, ey + 14); g.quadraticCurveTo(-20, ey + 26, -26, ey + 30); g.quadraticCurveTo(-32, ey + 26, -26, ey + 14); g.fill(); }
  if (!SH && v('cry') > .02) { g.strokeStyle = `rgba(160,205,255,${.75 * clamp(v('cry'))})`; g.lineWidth = 4; for (const x of [-21, 17]) { g.beginPath(); g.moveTo(x, ey + 11); g.quadraticCurveTo(x - 2, ey + 26, x + 1, ey + 40); g.stroke(); } }
  if (!SH && v('sweat') > .02) { g.fillStyle = `rgba(170,215,255,${.85 * v('sweat')})`; g.beginPath(); g.moveTo(-42, -36); g.quadraticCurveTo(-49, -22, -42, -18); g.quadraticCurveTo(-35, -22, -42, -36); g.fill(); }
}
// a head on its own (close-ups, overhead shot); faces +x
function head(g, V, E, o = {}) {
  const SH = !!V.shadow;
  if (!SH && V.hair === 'bob') { g.fillStyle = V.hairCol; g.beginPath(); g.ellipse(0, 4, 58, 52, 0, 0, 7); g.fill(); }
  g.fillStyle = V.skin; g.beginPath(); g.ellipse(0, 0, 52, 50, 0, 0, 7); g.fill();
  if (!SH) { const hg = g.createLinearGradient(-52, 0, 52, 0); hg.addColorStop(0, 'rgba(30,20,50,.22)'); hg.addColorStop(.42, 'rgba(0,0,0,0)'); g.fillStyle = hg; g.beginPath(); g.ellipse(0, 0, 52, 50, 0, 0, 7); g.fill(); }
  if (!o.noRim) { g.strokeStyle = SH ? 'rgba(150,160,230,.16)' : rgba(V.skin, .42); g.lineWidth = 2.6; g.beginPath(); g.ellipse(0, 0, 52, 50, 0, 0, 7); g.stroke(); }
  if (!SH) hair(g, V);
  if (!o.back) { g.save(); g.translate(o.fx ?? 6, 0); face(g, V, E, o); if (!SH && V.glasses) glasses(g); g.restore(); }
}
// hero hair styles: none, curl, bob, curly, beanie
function hair(g, V) {
  if (!V.hair || V.hair === 'none') return;
  g.fillStyle = V.hairCol; g.strokeStyle = V.hairCol; g.lineCap = 'round';
  if (V.hair === 'curl') { g.lineWidth = 5; g.beginPath(); g.moveTo(-2, -49); g.bezierCurveTo(-8, -70, 14, -76, 12, -62); g.bezierCurveTo(10, -54, 0, -58, 4, -64); g.stroke(); }
  if (V.hair === 'bob') { g.beginPath(); g.moveTo(-54, 10); g.bezierCurveTo(-62, -44, -20, -60, 6, -56); g.bezierCurveTo(40, -54, 60, -30, 54, 8); g.quadraticCurveTo(40, -24, 6, -30); g.quadraticCurveTo(-30, -30, -54, 10); g.fill(); }
  if (V.hair === 'curly') { for (let i = 0; i < 9; i++) { const a = Math.PI * (1.08 + i * .105); g.beginPath(); g.arc(Math.cos(a) * 46, Math.sin(a) * 44 - 4, 15, 0, 7); g.fill(); } }
  if (V.hair === 'bun') { g.beginPath(); g.arc(-26, -56, 21, 0, 7); g.fill(); g.strokeStyle = rgba(V.hairCol, .7); g.lineWidth = 2.5; g.beginPath(); g.arc(-26, -56, 12, .4, 4.4); g.stroke(); g.fillStyle = V.hairCol; g.beginPath(); g.moveTo(-53, 6); g.bezierCurveTo(-60, -42, -26, -60, 4, -56); g.bezierCurveTo(36, -54, 54, -34, 52, -10); g.quadraticCurveTo(30, -18, 14, -36); g.quadraticCurveTo(-12, -22, -40, -18); g.quadraticCurveTo(-48, -8, -53, 6); g.fill(); }
  if (V.hair === 'beanie') {
    g.beginPath(); g.moveTo(-52, -12); g.bezierCurveTo(-54, -64, 54, -64, 52, -12); g.closePath(); g.fill();
    g.fillStyle = rgba(V.hairCol, .75); g.beginPath(); g.roundRect(-54, -22, 108, 16, 7); g.fill();
    g.fillStyle = rgba(V.hairCol, 1.4); g.beginPath(); g.arc(0, -60, 9, 0, 7); g.fill();
  }
}
function glasses(g) { g.strokeStyle = '#1e1b28'; g.lineWidth = 2.6; for (const x of [-18, 18]) { g.beginPath(); g.roundRect(x - 13, -13, 26, 24, 9); g.stroke(); } g.beginPath(); g.moveTo(-5, -3); g.lineTo(5, -3); g.stroke(); }

// ===================== wardrobe =====================
// Kit's outfits: only the clothes change; head, face and proportions never do. top/pants/shoes null = the cast colours.
//  style: hoodie | tee | jacket | pajamas | shirt | sport | coat; sleeves: long | short; legs: long | shorts; hood: up | down
const OUTFIT = {
  hoodie:  { style: 'hoodie', top: null,      pants: null,      shoes: null, sleeves: 'long', legs: 'long', hood: 'down', desc: 'the everyday hoodie (his signature look)' },
  hoodup:  { style: 'hoodie', top: null,      pants: null,      shoes: null, sleeves: 'long', legs: 'long', hood: 'up',   desc: 'hood pulled up: hiding, rain, low days' },
  tee:     { style: 'tee',    top: '#4e7f72', pants: '#3c5683', shoes: null, sleeves: 'short', legs: 'long', accent: '#c9c5d4', desc: 'plain t-shirt and jeans: home, summer, a fresh start' },
  jacket:  { style: 'jacket', top: '#56643c', pants: '#2b3147', shoes: null, sleeves: 'long', legs: 'long', inner: '#e9e7ef', desc: 'olive jacket open over a tee: going out, a new chapter' },
  pajamas: { style: 'pajamas', top: '#9fbbe3', pants: '#9fbbe3', shoes: '#dfe6f2', sleeves: 'long', legs: 'long', accent: '#7f9fd1', desc: 'striped pajamas and slippers: bedroom, late nights, mornings' },
  shirt:   { style: 'shirt',  top: '#c9d8ee', pants: '#4a4f63', shoes: '#2c2a35', sleeves: 'long', legs: 'long', accent: '#2b3a6b', desc: 'white shirt and tie: school, interview, office' },
  sport:   { style: 'sport',  top: '#d4493c', pants: '#22232e', shoes: null, sleeves: 'short', legs: 'shorts', accent: '#f4f2f8', desc: 'running tee, shorts and race bib: training, the race' },
  cardigan: { style: 'cardigan', top: null,   pants: null,      shoes: null, sleeves: 'long', legs: 'long', inner: '#f1e6d8', accent: '#2f8f8a', desc: 'a long knitted cardigan and a scarf: Mum' },
  coat:    { style: 'coat',   top: '#3d3a4c', pants: '#2b3147', shoes: '#2c2a35', sleeves: 'long', legs: 'long', accent: '#c23b30', desc: 'long winter coat and red scarf: cold streets, walking alone' },
};
function outfitOf(V) {
  const O = OUTFIT[V.outfit] || OUTFIT.hoodie;
  return { ...O, top: O.top || V.hood, pants: O.pants || V.pants, shoes: O.shoes || V.shoes };
}

// ===================== the rig =====================
// J: { hipY, lean (torso, radians, + leans forward toward +x), feet:[near,far], hands:[near,far], knee:[sign,sign], elbow:[sign,sign],
//      tilt (head), fx (face offset), phone (0..1 screen light), glow (0..1 chest light), back (seen from behind) }
function ik(S, Hd, L1, L2, sgn, lock = 0) {   // lock: a limb this close to full reach (fraction) eases to dead straight
  const dx = Hd[0] - S[0], dy = Hd[1] - S[1], d = Math.min(Math.hypot(dx, dy), L1 + L2 - .01), th = Math.atan2(dy, dx);
  let a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  if (lock) a *= ss(1, 1 - lock, d / (L1 + L2));
  return [S[0] + Math.cos(th + sgn * a) * L1, S[1] + Math.sin(th + sgn * a) * L1];
}
// clothing details for every style but the hoodie (drawn in the torso's frame; by shifts with the hip)
function topDetails(g, style, OF, V, by, body, J) {
  const ac = OF.accent, ln = rgba(V.hood, .55);
  g.save(); smooth(g, body); g.clip();
  if (style === 'pajamas') { g.strokeStyle = ac; g.lineWidth = 4; g.beginPath(); for (let x = -46; x <= 50; x += 13) { g.moveTo(x, -180 + by); g.lineTo(x, -40 + by); } g.stroke(); }
  if (style === 'sport') { g.fillStyle = rgba(V.hood, .8); g.fillRect(-60, -70 + by, 120, 20); }
  if (style === 'coat') { g.fillStyle = rgba(V.hood, .85); g.fillRect(-60, -100 + by, 120, 7); }   // belt line
  g.restore();
  if (J.back) return;
  g.lineCap = 'round';
  if (style === 'tee' || style === 'sport') {   // ribbed crew neck
    g.strokeStyle = rgba(V.hood, .7); g.lineWidth = 4; g.beginPath(); g.ellipse(8, -170 + by, 24, 8, 0, .1, Math.PI - .1); g.stroke();
    if (style === 'sport') {   // race bib
      g.fillStyle = ac; g.strokeStyle = '#b9b4c6'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(-6, -136 + by, 38, 28, 3); g.fill(); g.stroke();
      g.fillStyle = '#c94f3a'; g.fillRect(-6, -136 + by, 38, 6);
      g.fillStyle = '#2a2433'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('24', 13, -113 + by);
      for (const x of [-3, 29]) { g.fillStyle = '#9a96a8'; g.beginPath(); g.arc(x, -127 + by, 1.6, 0, 7); g.fill(); }
    } else { g.strokeStyle = rgba(V.hood, .8); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-30, -100 + by); g.quadraticCurveTo(-10, -92 + by, 4, -98 + by); g.stroke(); }   // a soft fold
  }
  if (style === 'jacket') {   // open front over a tee, collar, zip edges, pocket flaps
    g.fillStyle = OF.inner; g.beginPath(); g.moveTo(-2, -170 + by); g.lineTo(20, -170 + by); g.lineTo(24, -60 + by); g.lineTo(-6, -60 + by); g.closePath(); g.fill();
    g.strokeStyle = rgba(V.hood, .6); g.lineWidth = 3; g.beginPath(); g.moveTo(-2, -168 + by); g.lineTo(-6, -60 + by); g.moveTo(20, -168 + by); g.lineTo(24, -60 + by); g.stroke();
    g.fillStyle = rgba(V.hood, 1.15); for (const [x0, x1] of [[-2, -18], [20, 36]]) { g.beginPath(); g.moveTo(x0, -172 + by); g.lineTo(x1, -176 + by); g.lineTo(x0 + (x1 - x0) * .3, -148 + by); g.closePath(); g.fill(); }
    g.strokeStyle = rgba(V.hood, .62); g.lineWidth = 2.2; g.beginPath(); g.moveTo(-36, -96 + by); g.lineTo(-14, -96 + by); g.moveTo(30, -96 + by); g.lineTo(44, -96 + by); g.stroke();
    g.fillStyle = rgba(V.hood, .8); g.fillRect(-52, -70 + by, 104, 9);
  }
  if (style === 'pajamas' || style === 'shirt') {   // collar and buttons
    g.fillStyle = rgba(V.hood, 1.1); g.strokeStyle = ln; g.lineWidth = 1.6;
    for (const [x0, x1] of [[6, -14], [10, 30]]) { g.beginPath(); g.moveTo(x0, -170 + by); g.lineTo(x1, -174 + by); g.lineTo(x0 + (x1 - x0) * .35, -154 + by); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = '#f4f2f8'; for (let y = -146; y <= -82; y += 16) { g.beginPath(); g.arc(9, y + by, 2.2, 0, 7); g.fill(); }
    if (style === 'shirt') {   // tie
      g.fillStyle = ac; g.beginPath(); g.moveTo(6, -166 + by); g.lineTo(14, -166 + by); g.lineTo(12, -158 + by); g.lineTo(17, -112 + by); g.lineTo(10, -102 + by); g.lineTo(3, -112 + by); g.lineTo(8, -158 + by); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-50, -70 + by); g.lineTo(50, -70 + by); g.stroke();
    }
  }
  if (style === 'cardigan') {   // open knit over a cream top, ribbed edges, two pockets, then the scarf
    g.save(); smooth(g, body); g.clip(); g.fillStyle = OF.inner; g.beginPath(); g.moveTo(0, -174 + by); g.lineTo(22, -174 + by); g.lineTo(30, -30 + by); g.lineTo(-4, -30 + by); g.closePath(); g.fill();
    g.strokeStyle = rgba(V.hood, .8); g.lineWidth = 1.6; for (let x = -44; x < 50; x += 9) { if (x > -10 && x < 32) continue; g.beginPath(); g.moveTo(x, -170 + by); g.lineTo(x, -30 + by); g.stroke(); }
    g.strokeStyle = rgba(V.hood, 1.25); g.lineWidth = 7; g.beginPath(); g.moveTo(-2, -172 + by); g.lineTo(-6, -36 + by); g.moveTo(24, -172 + by); g.lineTo(33, -36 + by); g.stroke(); g.restore();
    g.fillStyle = rgba(V.hood, .82); g.beginPath(); g.roundRect(-40, -92 + by, 24, 22, 3); g.fill();
    g.fillStyle = ac; g.strokeStyle = rgba(ac, .6); g.lineWidth = 2; g.beginPath(); g.ellipse(6, -168 + by, 40, 15, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-14, -164 + by, 17, 62, 5); g.fill(); g.stroke();
    g.strokeStyle = rgba(ac, 1.35); g.lineWidth = 3; for (const y of [-120, -112]) { g.beginPath(); g.moveTo(-13, y + by); g.lineTo(2, y + by); g.stroke(); }
  }
  if (style === 'coat') {   // lapels, double row of buttons, then the scarf
    g.strokeStyle = rgba(V.hood, .6); g.lineWidth = 2.4; g.beginPath(); g.moveTo(10, -170 + by); g.lineTo(-4, -130 + by); g.lineTo(10, -40 + by); g.stroke();
    g.fillStyle = rgba(V.hood, 1.5); for (let y = -120; y <= -60; y += 20) for (const x of [16, 32]) { g.beginPath(); g.arc(x, y + by, 2.6, 0, 7); g.fill(); }
    g.fillStyle = ac; g.beginPath(); g.ellipse(8, -168 + by, 34, 12, 0, 0, 7); g.fill();
    g.beginPath(); g.roundRect(18, -168 + by, 13, 50, 4); g.fill();
    g.strokeStyle = rgba(ac, .7); g.lineWidth = 1.6; g.beginPath(); for (let y = -126; y <= -120; y += 3) { g.moveTo(19, y + by); g.lineTo(30, y + by); } g.stroke();
    g.strokeStyle = rgba(ac, .75); g.lineWidth = 1.8; g.beginPath(); g.moveTo(-20, -170 + by); g.quadraticCurveTo(8, -162 + by, 36, -170 + by); g.stroke();
  }
}
function kit(g, V, E, J, o = {}) {
  const OF = V.shadow ? null : outfitOf(V); if (OF) V = { ...V, hood: OF.top, pants: OF.pants, shoes: OF.shoes };
  const SH = !!V.shadow, hipY = J.hipY ?? -62, lean = J.lean ?? 0, rim = 'rgba(150,160,230,.18)';
  const skinLine = SH ? rim : rgba(V.skin, .42), bodyLine = SH ? rim : rgba(V.hood, .45), armLine = SH ? rim : rgba(V.hood, .3);
  const sleeve = SH ? V.hood : rgba(V.hood, 1.12), sleeveFar = SH ? V.hood : rgba(V.hood, .7);
  const shortS = k => OF && OF.sleeves === 'short' ? [rgba(V.skin, k), rgba(V.skin, .42)] : null;
  const rot = (p) => { const c = Math.cos(lean), s = Math.sin(lean), x = p[0], y = p[1] - hipY; return [x * c - y * s, hipY + x * s + y * c]; };
  // shoulders at the sides of the chest, so arms hang beside the body, not down its middle
  let shN = rot([32, hipY - 96]), shF = rot([-28, hipY - 98]); const headC = rot([J.hx ?? 0, hipY - 160]);
  const hipN = [6, hipY], hipF = [-8, hipY];
  let feet = J.feet || [[8, -6], [-10, -6]], hands = J.hands || [[16, hipY - 22], [-14, hipY - 22]];
  const reach = (A, P, L) => { const dx = P[0] - A[0], dy = P[1] - A[1], d = Math.hypot(dx, dy); return d > L - .5 ? [A[0] + dx / d * (L - .5), A[1] + dy / d * (L - .5)] : P; };   // limbs never stretch past their length
  // Legs are 70 long. Upright poses (hip near -62) lift the whole body by up to 14 so the legs stand straight;
  // sitting and low crouches (hip at -40 or lower) and desk sitting (hip above -90) get no lift.
  const lift = (hipY < -90 ? 0 : clamp((-hipY - 40) / 22) * 14) - (SH && hipY > -90 ? (J.soft ?? 0) : 0);   // Vil stands straight on his legs, like Kit; `soft` bends his knees
  feet = feet.map(f => [f[0], f[1] + lift]);
  // heel-toe roll: a positive footRot lifts the heel around the toe, a negative one lifts the toe around the heel; the ankle follows
  const fr = J.footRot || [0, 0];
  const pivotOf = (f, r) => r > 0 ? [f[0] + 18, f[1] + 8] : [f[0] - 10, f[1] + 8];
  const spin = (P, C, r) => { const c = Math.cos(r), s = Math.sin(r), x = P[0] - C[0], y = P[1] - C[1]; return [C[0] + x * c - y * s, C[1] + x * s + y * c]; };
  const footRaw = feet.map(f => f.slice());
  feet = feet.map((f, i) => fr[i] ? spin(f, pivotOf(f, fr[i]), fr[i]) : f);
  // a raised hand lifts its shoulder a little (up to 7) and pulls it toward the hand
  const shrug = (S, P) => { const k = clamp((S[1] - P[1]) / 70); return [S[0] + k * 3, S[1] - k * 7]; };
  shN = shrug(shN, hands[0]); shF = shrug(shF, hands[1]);
  // arms never lock: a soft elbow at full stretch reads relaxed instead of a rod (J.armLock straightens a punch or a point)
  const AR = J.armLock ? 70.5 : 70;   // upper arm 37 + forearm 34: the hands hang to the bottom of the hoodie
  hands = [reach(shN, hands[0], AR), reach(shF, hands[1], AR)]; feet = [reach(hipN, feet[0], 70), reach(hipF, feet[1], 70)];
  const kneeN = ik(hipN, feet[0], 34, 36, (J.knee || [-1, -1])[0], .05), kneeF = ik(hipF, feet[1], 34, 36, (J.knee || [-1, -1])[1], .05);
  const elN = ik(shN, hands[0], 37, 34, (J.elbow || [1, 1])[0]), elF = ik(shF, hands[1], 37, 34, (J.elbow || [1, 1])[1]);
  const hand = (p, k) => { g.fillStyle = SH ? V.skin : rgba(V.skin, k); g.beginPath(); g.arc(...p, 11.5, 0, 7); g.fill(); g.strokeStyle = skinLine; g.lineWidth = 2.6; g.stroke(); };
  const shoe = (f, k, i) => {
    if (fr[i]) { const C = pivotOf(footRaw[i], fr[i]); g.save(); g.translate(...C); g.rotate(fr[i]); g.translate(-C[0], -C[1]); shoeAt(footRaw[i], k); g.restore(); return; }
    shoeAt(f, k);
  };
  const shoeAt = (f, k) => {
    if (SH) { g.fillStyle = V.pants; g.beginPath(); g.ellipse(f[0] + 4, f[1] + 2, 13, 7, 0, 0, 7); g.fill(); return; }
    const x = f[0], y = f[1], red = V.kicks === 'red' || V.kicks === 'muddy', up = rgba(red ? '#e8503a' : V.shoes || '#f2f0f5', k < 1 ? .9 : 1);
    if (V.kicks === 'socks') { g.fillStyle = rgba('#d9d5e2', k < 1 ? .85 : 1); g.strokeStyle = '#8e8aa0'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 10, y + 8); g.lineTo(x - 9, y - 5); g.lineTo(x + 5, y - 5); g.quadraticCurveTo(x + 19, y, x + 18, y + 8); g.closePath(); g.fill(); g.stroke(); return; }
    g.fillStyle = up; g.strokeStyle = '#8e8aa0'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x - 10, y + 6); g.lineTo(x - 10, y - 3); g.quadraticCurveTo(x - 9, y - 6, x - 3, y - 6); g.lineTo(x + 4, y - 5);
    g.quadraticCurveTo(x + 19, y - 2, x + 20, y + 6); g.closePath(); g.fill(); g.stroke();          // upper with a rounded toe
    if (OF && OF.style !== 'hoodie' && OF.style !== 'tee' && OF.style !== 'jacket' && OF.style !== 'sport') {   // slippers and dress shoes: a plain sole, no laces
      g.fillStyle = OF.style === 'pajamas' ? '#b9c3d6' : '#16141f'; g.beginPath(); g.roundRect(x - 11, y + 5, 31, 4, 2); g.fill(); return;
    }
    g.fillStyle = red ? '#f6f2fa' : V.kicks === 'plain' || OF && OF.style === 'cardigan' ? '#f0e9e0' : '#c94f3a'; g.beginPath(); g.roundRect(x - 12, y + 4, 33, 5, 2.5); g.fill();         // red sole (white on the running shoes Mum gave him)
    g.strokeStyle = '#a8a3b8'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + 1, y - 4); g.lineTo(x + 4, y); g.moveTo(x + 5, y - 4); g.lineTo(x + 8, y); g.stroke();   // laces
    g.strokeStyle = '#8e8aa0'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + 11, y + 4); g.quadraticCurveTo(x + 14, y - 1, x + 19, y + 3); g.stroke();                    // toe cap
    g.fillStyle = '#c94f3a'; g.fillRect(x - 11, y - 4, 3, 7);                                          // heel tab
  };
  g.save(); g.translate(0, (J.bob || 0) - lift);
  // a skipping rope: one loop between the hands; behind the body on the way over, in front on the way under
  const rope = (front) => { if (J.rope === undefined) return; const th = J.rope * 2 * Math.PI, inFront = Math.sin(th) > 0; if (inFront !== front) return;
    const A = hands[1], B = hands[0], R = 150, cy = -90 + Math.cos(th) * R;
    g.strokeStyle = SH ? V.skin : (J.ropeColor || '#f2ede4'); g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(...A); g.bezierCurveTo(A[0] - 18, cy, B[0] + 18, cy, B[0], B[1]); g.stroke(); };
  const dumbbell = (p, k) => { if (J.hold !== 'dumbbell') return; g.save(); g.translate(...p); g.rotate(-.2); g.fillStyle = rgba('#5a5868', k); g.fillRect(-20, -4, 40, 8); g.fillStyle = rgba('#24222e', k);
    g.beginPath(); g.roundRect(-30, -16, 12, 32, 4); g.roundRect(18, -16, 12, 32, 4); g.fill(); g.restore(); };
  rope(false);
  // far arm, far leg (behind the body)
  if (!J.back) { arm(g, shF, elF, hands[1], sleeveFar, armLine, SH ? 0 : rgba(V.hood, .6), shortS(.82)); dumbbell(hands[1], .82); hand(hands[1], .82); }
  const hem = (K, F, k) => { if (SH) return; const dx = F[0] - K[0], dy = F[1] - K[1], d = Math.hypot(dx, dy) || 1;   // turned-up hem above the shoe
    g.strokeStyle = rgba(V.pants, k); g.lineWidth = 19; g.lineCap = 'butt'; g.beginPath(); g.moveTo(F[0] - dx / d * 9, F[1] - dy / d * 9); g.lineTo(F[0] - dx / d * 3, F[1] - dy / d * 3); g.stroke(); g.lineCap = 'round'; };
  const leg = (H, K, F, k) => {
    if (OF && OF.legs === 'shorts') {   // bare legs, white socks, shorts to just above the knee
      tube(g, [H, K, F], 16, rgba(V.skin, k), skinLine);
      const dx = F[0] - K[0], dy = F[1] - K[1], d = Math.hypot(dx, dy) || 1;
      g.strokeStyle = rgba('#f4f2f8', k); g.lineWidth = 16; g.lineCap = 'butt'; g.beginPath(); g.moveTo(F[0] - dx / d * 13, F[1] - dy / d * 13); g.lineTo(F[0] - dx / d * 3, F[1] - dy / d * 3); g.stroke(); g.lineCap = 'round';
      const M = [lerp(H[0], K[0], .78), lerp(H[1], K[1], .78)]; tube(g, [H, M], 25, rgba(V.pants, k), rgba(V.pants, .5));
      return;
    }
    tube(g, [H, K, F], 20, SH ? V.pants : rgba(V.pants, k), SH ? rim : rgba(V.pants, .5)); hem(K, F, k * .78);
  };
  leg(hipF, kneeF, feet[1], .8); shoe(feet[1], .8, 1);
  leg(hipN, kneeN, feet[0], 1);
  shoe(feet[0], 1, 0);
  // torso (rotated about the hip)
  g.save(); g.translate(0, hipY); g.rotate(lean); g.translate(0, -hipY);
  const by = hipY + 62, long = OF && OF.style === 'coat' ? 20 : OF && OF.style === 'cardigan' ? 26 : 0;
  const body = [[-34, -172 + by], [34, -172 + by], [45, -150 + by], [50, -96 + by], [48 + long * .1, -62 + by + long], [0, -56 + by + long], [-48 - long * .1, -62 + by + long], [-50, -96 + by], [-45, -150 + by]];
  const style = OF ? OF.style : 'hoodie';
  if (!SH && style === 'hoodie' && OF.hood !== 'up') { g.fillStyle = rgba(V.hood, .8); g.beginPath(); g.ellipse(J.back ? 0 : -6, -172 + by, 46, 20, 0, 0, 7); g.fill(); }
  g.fillStyle = V.hood; smooth(g, body); g.fill();
  if (!SH) {
    const bg = g.createLinearGradient(-50, 0, 50, 0); bg.addColorStop(0, 'rgba(20,10,30,.25)'); bg.addColorStop(.4, 'rgba(0,0,0,0)'); g.fillStyle = bg; smooth(g, body); g.fill();
    if (style === 'hoodie') {
    // ribbed hem band and side seam, clipped to the hoodie
    g.save(); smooth(g, body); g.clip();
    g.fillStyle = rgba(V.hood, .8); g.fillRect(-60, -74 + by, 120, 24);
    g.strokeStyle = rgba(V.hood, .66); g.lineWidth = 1.4; g.beginPath();
    for (let x = -44; x <= 44; x += 6) { g.moveTo(x, -72 + by); g.lineTo(x, -58 + by); } g.stroke();
    g.strokeStyle = rgba(V.hood, .62); g.lineWidth = 2; g.beginPath(); g.moveTo(-50, -74 + by); g.lineTo(50, -74 + by); g.stroke();
    g.restore();
    if (!J.back) {
      // kangaroo pocket: wide trapezoid with curved hand openings
      g.fillStyle = rgba(V.hood, .93);
      g.beginPath(); g.moveTo(-14, -112 + by); g.lineTo(26, -112 + by); g.quadraticCurveTo(30, -96 + by, 38, -82 + by); g.lineTo(-26, -82 + by); g.quadraticCurveTo(-18, -96 + by, -14, -112 + by); g.closePath(); g.fill();
      g.strokeStyle = rgba(V.hood, .72); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-14, -112 + by); g.lineTo(26, -112 + by); g.stroke();
      g.strokeStyle = rgba(V.hood, .55); g.lineWidth = 2.4; g.beginPath(); g.moveTo(-14, -112 + by); g.quadraticCurveTo(-22, -100 + by, -26, -82 + by); g.moveTo(26, -112 + by); g.quadraticCurveTo(34, -100 + by, 38, -82 + by); g.stroke();
      // hood opening: a darker collar under the chin
      g.fillStyle = rgba(V.hood, .62); g.beginPath(); g.ellipse(8, -170 + by, 30, 9, 0, 0, Math.PI); g.fill();
      // drawstrings with aglets
      g.strokeStyle = '#efeaf4'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(2, -166 + by); g.quadraticCurveTo(0, -152 + by, 3, -140 + by); g.moveTo(16, -166 + by); g.quadraticCurveTo(19, -152 + by, 17, -142 + by); g.stroke();
      g.strokeStyle = '#b9b4c6'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(3, -142 + by); g.lineTo(3.3, -137 + by); g.moveTo(17, -144 + by); g.lineTo(16.8, -139 + by); g.stroke();
    } else { g.fillStyle = rgba(V.hood, .78); g.beginPath(); g.ellipse(0, -150 + by, 34, 26, 0, 0, Math.PI); g.fill(); g.strokeStyle = rgba(V.hood, .6); g.lineWidth = 2; g.beginPath(); g.moveTo(0, -126 + by); g.lineTo(0, -150 + by); g.stroke(); }
      } else topDetails(g, style, OF, V, by, body, J);
  }
  g.strokeStyle = bodyLine; g.lineWidth = 2.6; smooth(g, body); g.stroke();
  if (J.glow > 0) { glow(g, 8, -120 + by, 120, '255,200,110', .55 * J.glow); glow(g, 8, -120 + by, 40, '255,240,200', .8 * J.glow); }
  g.restore();
  // head
  const hoodUp = OF && OF.style === 'hoodie' && OF.hood === 'up';
  g.save(); g.translate(...headC); g.rotate((J.tilt || 0) + lean * .4);
  if (hoodUp) { g.fillStyle = rgba(V.hood, .82); g.beginPath(); g.ellipse(-4, 4, 62, 60, 0, 0, 7); g.fill(); g.strokeStyle = bodyLine; g.lineWidth = 2.6; g.stroke(); }
  head(g, V, E, { fx: J.fx ?? 6, back: J.back, reflect: o.reflect });
  if (hoodUp) {
    if (J.back) { g.fillStyle = V.hood; g.beginPath(); g.ellipse(0, 0, 58, 56, 0, 0, 7); g.fill(); }
    else {   // the rim of the hood around the face
      g.strokeStyle = rgba(V.hood, .9); g.lineWidth = 17; g.beginPath(); g.arc(4, 4, 52, Math.PI * .78, Math.PI * 2.22); g.stroke();
      g.strokeStyle = rgba(V.hood, .6); g.lineWidth = 2; g.beginPath(); g.arc(4, 4, 44, Math.PI * .8, Math.PI * 2.2); g.stroke();
    }
  }
  g.restore();
  // near arm in front, with a contact shadow so it never melts into the hoodie
  if (!J.back) {
    if (!SH) { g.save(); g.translate(3, 4); g.strokeStyle = 'rgba(10,6,20,.28)'; g.lineWidth = 25; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...shN); g.lineTo(...elN); g.lineTo(...hands[0]); g.stroke(); g.restore(); }
    if (SH) shadowArm(g, shN, elN, hands[0], V.skin);
    else { arm(g, shN, elN, hands[0], sleeve, armLine, rgba(V.hood, .92), shortS(1)); dumbbell(hands[0], 1); hand(hands[0], 1); }
    rope(true);
    if (J.paper > 0) {   // the marked test, pinched at its bottom-left corner: the sheet in front of his fingers, his thumb over it
      const p = hands[0]; g.save(); g.translate(p[0] - 6, p[1] + 6); g.rotate(-.08);
      g.fillStyle = '#f4f1ea'; g.strokeStyle = 'rgba(40,30,50,.35)'; g.lineWidth = 2; g.beginPath(); g.rect(0, -92, 70, 92); g.fill(); g.stroke();
      g.strokeStyle = '#b9c4d8'; g.lineWidth = 1.6; for (let y = -62; y < -6; y += 10) { g.beginPath(); g.moveTo(6, y); g.lineTo(64, y); g.stroke(); }
      g.fillStyle = '#3a3448'; g.font = '700 11px Gaegu'; g.textAlign = 'left'; g.fillText(J.paperText ?? 'MATHS TEST', 6, -78);
      const k = J.paperGrade ?? 1; if (k > 0) { g.save(); g.translate(44, -40); g.scale(lerp(1.8, 1, k), lerp(1.8, 1, k)); g.globalAlpha *= k; g.fillStyle = '#e2342b'; g.font = '700 40px "Patrick Hand"'; g.textAlign = 'center'; g.fillText('F', 0, 14); g.strokeStyle = '#e2342b'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.stroke(); g.restore(); }
      g.restore();
      g.fillStyle = V.skin; g.beginPath(); g.arc(p[0] + 2, p[1] - 4, 6.5, 0, 7); g.fill(); g.strokeStyle = skinLine; g.lineWidth = 2; g.stroke();
    }
    if (J.pen) { const p = hands[0]; g.strokeStyle = '#2b3a6b'; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0] + 9, p[1] + 10); g.lineTo(p[0] - 5, p[1] - 22); g.stroke();
      g.fillStyle = V.skin; g.beginPath(); g.arc(p[0] + 4, p[1] + 1, 6, 0, 7); g.fill(); g.strokeStyle = skinLine; g.lineWidth = 2; g.stroke(); }
    if (J.phone > 0) {
      const p = hands[0]; g.save(); g.translate(p[0] + 6, p[1] - 10); g.rotate(J.phoneRot ?? .25);
      g.fillStyle = '#16182a'; g.beginPath(); g.roundRect(-10, -16, 20, 32, 4); g.fill();
      g.fillStyle = `rgba(190,226,255,${.92 * J.phone})`; g.beginPath(); g.roundRect(-8, -13, 16, 26, 3); g.fill(); g.restore();
      g.fillStyle = V.skin; g.beginPath(); g.arc(p[0] + 3, p[1] - 4, 6, 0, 7); g.fill(); g.strokeStyle = skinLine; g.lineWidth = 2; g.stroke();
    }
  } else { arm(g, shN, elN, hands[0], sleeveFar, armLine, SH ? 0 : rgba(V.hood, .62), shortS(.85)); hand(hands[0], .85); }
  g.restore();
  const up = p => [p[0], p[1] - lift];   // callers add bob themselves
  return { head: up(headC), hand: up(hands[0]), chest: up(rot([8, hipY - 58])) };
}

// ===================== gait =====================
// One leg's walk cycle. ph: 0..1. Stance (0..duty): the foot is planted and slides back at exactly the ground speed,
// heel strike rolls onto the sole, then the heel peels up for push-off. Swing: the foot lifts, passes and reaches forward.
// L = stance travel = speed * duty / freq, so a planted foot never slides against the floor.
function gaitFoot(ph, L, duty, lift, x0) {
  ph = ((ph % 1) + 1) % 1;
  if (ph < duty) {
    const s = ph / duty, rot = s < .14 ? -.24 * (1 - s / .14) : s > .68 ? .4 * ((s - .68) / .32) ** 1.4 : 0;
    return { p: [x0 + L / 2 - L * s, -6], rot, k: 1 - s };
  }
  const s = (ph - duty) / (1 - duty), e = s * s * (3 - 2 * s);
  const rot = s < .35 ? .4 * (1 - s / .35) ** 1.5 : s > .7 ? -.24 * ((s - .7) / .3) : 0;
  return { p: [x0 - L / 2 + L * e, -6 - lift * Math.sin(Math.PI * Math.min(1, s * 1.08))], rot, k: -1 };
}
// a whole body walk from a phase. ph: cycles (0..1 is one full stride, left and right step); v: ground speed in
// local px/s (world speed / scale). The planted foot slides back at exactly v, so it never skates on the floor.
// o: duty (share of the cycle a foot is planted; under .5 gives a flight phase, i.e. running), lift, bob, arm swing, lean
function gaitPh(ph, v, f, o) {
  const L = v * o.duty / Math.max(1e-3, f);
  const N = gaitFoot(ph, L, o.duty, o.lift, o.x0 ?? 2), F = gaitFoot(ph + .5, L, o.duty, o.lift, (o.x0 ?? 2) - 6);
  // the body is highest as the planted leg passes under the hip, lowest at heel strike (a runner is highest in flight)
  const mid = o.duty / 2, w = .5 + .5 * Math.cos(4 * Math.PI * (ph - mid)), bob = -o.bob * (o.duty < .5 ? 1 - w : w);
  // arms swing against their own side's leg, a beat behind (follow-through); the forward hand rises a little
  const sw = x => Math.sin(2 * Math.PI * (x - .06)), aN = -sw(ph + .25) * o.arm, aF = -sw(ph + .75) * o.arm;
  const hand = (a, x0) => [x0 + a, o.handY - Math.max(0, a) * (o.rise ?? .35)];
  return { hipY: o.hipY ?? -62, lean: o.lean, tilt: (o.tilt || 0) + Math.cos(4 * Math.PI * (ph - mid)) * .015, bob,
    feet: [N.p, F.p], footRot: [N.rot, F.rot], hands: [hand(aN, o.hx ?? 14), hand(aF, (o.hx ?? 14) - 30)], elbow: o.elbow || [1, -1] };
}
// The travelling cycles. v0: natural ground speed (px/s at scale 1), f0: strides per second at v0, maxL: the longest
// planted-foot travel the legs allow. Faster or slower than v0, the cadence changes with the square root of the speed (a runner's
// cadence barely changes: k .25) and the step length takes the rest, the way people actually speed up; past maxL the cadence rises instead. So any speed a
// shot asks for gives feet that stay planted and steps that look natural.
const GAIT = {
  walk:   { v0: 70,   f0: .8,  maxL: 82, duty: .6,  lift: 10,  bob: 3.2, arm: 26, handY: -96, hx: 30, lean: .05 },
  trudge: { v0: 28.5, f0: .51, maxL: 46, duty: .68, lift: 3.5, bob: 1.4, arm: 4,  handY: -96, hx: 18, lean: .2, tilt: .3 },   // heavy: short low steps
  run:    { v0: 263,  f0: 1.45, k: .25, maxL: 110, duty: .36, lift: 30, bob: 7, arm: 44, handY: -112, hx: 26, rise: .7, lean: .28, elbow: [1, 1] },   // elbows bent, hands pump from behind the hip to chest height
};
function gaitRate(name, v) { const G = GAIT[name]; if (!G || v <= 0) return 0; return Math.max(G.f0 * (v / G.v0) ** (G.k ?? .5), v * G.duty / G.maxL); }
function travelPose(name, ph, v) { const G = GAIT[name]; return gaitPh(ph, v, gaitRate(name, v) || G.f0, G); }
// time-based versions for the signature scenes: at the natural speed
function gait(t, o) { return gaitPh(t * o.f, o.speed, o.f, o); }

// ===================== poses (all face +x) =====================
const POSE = {
  stand: (t) => { const s = Math.sin(t * 1.3) * 1.5; return { feet: [[10, -6], [-10, -6]], hands: [[44 + s, -84], [-42 - s, -86]], elbow: [-1, 1] }; },   // arms hang at his sides
  slump: (t) => ({ hipY: -62, lean: .18, tilt: .25, feet: [[10, -6], [-10, -6]], hands: [[44, -84], [-42, -86]], elbow: [-1, 1] }),
  scroll: (t) => { const th = Math.max(0, Math.sin(t * 3.1)) ** 8 * 3; return { tilt: .18, feet: [[10, -6], [-10, -6]], hands: [[46 + th * .3, -150 - th], [-30, -86]], elbow: [1, -1], phone: 1, phoneRot: .35 }; },
  walk: (t, sp = 1) => travelPose('walk', t * sp * GAIT.walk.f0, GAIT.walk.v0),
  trudge: (t) => travelPose('trudge', t * GAIT.trudge.f0, GAIT.trudge.v0),   // heavy: short low steps, feet barely clear the floor
  run: (t) => { const ph = t * 9, s = Math.sin(ph), c = Math.cos(ph); return { lean: .28, bob: -Math.abs(c) * 9, feet: [[s * 46 + 8, -6 - Math.max(0, c) * 26], [-s * 46 + 8, -6 - Math.max(0, -c) * 26]], hands: [[-s * 34 + 30, -120 + c * 10], [s * 34 + 10, -118 - c * 10]], elbow: [1, 1] }; },
  sitFloor: (t) => { const b = Math.sin(t * 1.4) * 1.5; return { hipY: -26, lean: .32, tilt: .5, feet: [[52, -6], [40, -6]], hands: [[44, -86 + b], [30, -84 + b]], knee: [-1, -1], elbow: [-1, -1] }; },
  sitDesk: (t, write) => { const w = write ? Math.sin(t * 9) * 3 : 0; return { hipY: -100, lean: .22, tilt: .32, feet: [[40, -6], [30, -6]], hands: [[86 + w, -150 + Math.abs(w) * .4], [70, -146]], knee: [-1, -1], elbow: [1, 1] }; },
  crouchTie: (t) => { const p = Math.sin(t * 6) * 4; return { hipY: -52, lean: .95, tilt: .4, feet: [[40, -6], [-10, -6]], hands: [[44 + p, -16], [30 - p, -14]], knee: [-1, -1], elbow: [1, 1] }; },
  ready: (t) => { const b = Math.sin(t * 4) * 2; return { hipY: -58, lean: .12, feet: [[24, -6], [-22, -6]], hands: [[46, -150 + b], [24, -140 - b]], elbow: [1, 1] }; },
  punch: (t, k) => { const e = Math.sin(clamp(k) * Math.PI); return { hipY: -58, lean: .12 + e * .25, feet: [[30 + e * 10, -6], [-26, -6]], hands: [[46 + e * 70, -150 - e * 6], [20, -138]], elbow: [1, 1], armLock: e > .6 }; },
  victory: (t) => { const b = Math.sin(t * 5) * 4; return { tilt: -.15, feet: [[14, -6], [-14, -6]], hands: [[94, -192 + b], [-44, -88]], elbow: [-1, 1] }; },   // one fist punched up and out past the head, the other arm down
};
function pushupPose(t) {   // body nearly horizontal; feet stay on the floor at the back, hands on the floor under the shoulders
  const k = (Math.sin(t * 3.2) + 1) / 2;
  // a straight plank: legs reach the feet, hands sit under the shoulders, the body lowers as one line
  return { hipY: lerp(-40, -30, k), lean: lerp(1.3, 1.42, k), tilt: -.1, feet: [[-44, -6], [-52, -6]], hands: [[97, -6], [86, -6]], knee: [1, 1], elbow: [-1, -1] };
}
function lerpJ(a, b, k) {
  const L = (x, y) => Array.isArray(x) ? x.map((v, i) => L(v, y[i])) : typeof x === 'number' ? lerp(x, y, k) : (k < .5 ? x : y);
  const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = (key in a && key in b) ? L(a[key], b[key]) : (a[key] ?? b[key]); return o;
}
// Later: the same rig in plain black. st: { smile, lid, scared }
function later(g, J, st, o = {}) {
  const E = { lid: st.lid ?? .45, tilt: st.scared ? -.45 : .3, bi: st.scared ? -9 : 5, bo: st.scared ? 3 : -2, gx: st.gx ?? .5, gy: st.gy ?? .1, mc: (st.smile ?? .8) * .55, mo: st.mo ?? 0, eh: st.scared ? 1.25 : 1, bags: 0, tear: 0, sweat: 0, blush: 0 };
  return kit(g, SHADOW, E, J, o);
}

// ===================== library: extra poses, gestures, villain moods =====================
// All in the actor's own frame (faces +x, floor at y 0). A gesture overrides the hands of whatever pose is under it.
POSE.pushup = (t) => pushupPose(t);
POSE.crouch = (t) => POSE.crouchTie(t);
POSE.fight = (t) => POSE.ready(t);
// ---- the work: upright training moves (Kit never kneels or lies down) ----
// jumprope: small hops, one turn of the rope per hop
POSE.jumprope = (t) => { const ph = t * 2.1, h = Math.abs(Math.sin(Math.PI * ph)), w = Math.sin(2 * Math.PI * ph) * 5;
  return { bob: -h * 16, lean: .02, feet: [[8, -6 - h * 3], [-6, -6 - h * 3]], footRot: [h * .25, h * .25], hands: [[52 + w * .4, -100 + w], [-56 - w * .4, -100 - w]], elbow: [-1, 1], rope: (ph + .5) % 1 }; };
// curl: alternating dumbbell curls, slow and controlled
POSE.curl = (t) => { const c = k => .5 - .5 * Math.cos(k), a = c(t * 2.2), b = c(t * 2.2 + Math.PI);
  return { lean: -.03, feet: [[14, -6], [-14, -6]], hands: [[44 - a * 6, -96 - a * 64], [-50 + b * 4, -96 - b * 64]], elbow: [-1, 1], hold: 'dumbbell' }; };
// shadowbox: guard up, quick jab-cross combinations with a breath between
POSE.shadowbox = (t) => { const c = (t * .8) % 1, j = c < .24 ? Math.sin(c / .24 * Math.PI) : 0, x = c > .3 && c < .56 ? Math.sin((c - .3) / .26 * Math.PI) : 0, b = Math.sin(t * 6) * 2;
  return { hipY: -58, lean: .1 + x * .12, bob: b * .5, feet: [[26, -6], [-22, -6]], hands: [[46 + j * 50, -150 - j * 4 + b], [24 + x * 70, -142 - x * 6 - b]], elbow: [1, 1], armLock: j > .7 || x > .7 }; };
// jacks: jumping jacks, arms sweeping out and up as the feet jump apart
POSE.jacks = (t) => { const ph = t * 1.05, k = .5 - .5 * Math.cos(2 * Math.PI * ph), a = lerp(1.35, -.72, k), h = Math.abs(Math.sin(2 * Math.PI * ph)), c = Math.cos(a) * 68, s = Math.sin(a) * 68;
  return { bob: -h * 13, feet: [[lerp(9, 34, k), -6], [lerp(-9, -34, k), -6]], footRot: [h * .22, h * .22], hands: [[32 + c, -158 + s], [-28 - c, -160 + s]], elbow: [-1, 1], knee: [-1, 1] }; };
// ---- sitting upright at a table (seat about 40 up, tabletop about 94 up, both times the actor's scale) ----
POSE.sit = (t) => { const b = Math.sin(t * 1.1) * .8; return { hipY: -40, lean: .03, tilt: .1, bob: b * .4, feet: [[46, -6], [34, -6]], hands: [[70, -106], [54, -106]], knee: [-1, -1], elbow: [1, 1] }; };
POSE.write = (t) => { const w = Math.sin(t * 8.5), d = Math.sin(t * .9); return { ...POSE.sit(t), lean: .07, tilt: .2, hands: [[70 + w * 2.4 + d * 5, -108 + Math.abs(w) * 1.6], [50, -106]], pen: 1 }; };
// stretch: arms overhead, a slow reach and breathe
POSE.stretch = (t) => { const k = .5 + .5 * Math.sin(t * 1.1); return { lean: -.04 - k * .05, tilt: -.1 * k, feet: [[16, -6], [-16, -6]], hands: [[58 + k * 4, -196 - k * 8], [-52 - k * 4, -200 - k * 8]], elbow: [-1, 1] }; };   // arms wide and high, breathing in
POSE.cower = (t) => ({ hipY: -48, lean: .35, tilt: .5, feet: [[20, -6], [-18, -6]], hands: [[22, -196], [6, -190]], knee: [-1, -1], elbow: [1, 1] });
POSE.jump = (t) => ({ hipY: -70, lean: .1, bob: -40, feet: [[24, -20], [-14, -12]], hands: [[60, -200], [-40, -196]], knee: [-1, -1], elbow: [1, -1] });
const GESTURE = {
  point:   (t) => ({ hands: [[70, -168]], elbow: [1], armLock: true }),
  beckon:  (t) => ({ hands: [[58, -170 + Math.max(0, Math.sin(t * 2.4)) * 10]], elbow: [1] }),
  offer:   (t) => ({ hands: [[64, -130 + Math.sin(t * 2) * 3]], elbow: [1] }),
  reach:   (t) => ({ hands: [[58, -206]], elbow: [1] }),
  wave:    (t) => ({ hands: [[34 + Math.sin(t * 7) * 12, -214]], elbow: [1] }),
  fist:    (t) => ({ hands: [[46, -170], [22, -142]], elbow: [1, 1] }),
  cross:   (t) => ({ hands: [[-12, -128], [26, -124]], elbow: [1, 1] }),
  think:   (t) => ({ hands: [[24, -186]], elbow: [1], tilt: .12 }),
  head:    (t) => ({ hands: [[26, -204], [6, -198]], elbow: [1, 1], tilt: .4 }),      // head in hands
  shrug:   (t) => ({ hands: [[46, -142], [-40, -142]], elbow: [-1, 1] }),
  victory: (t) => ({ hands: POSE.victory(t).hands, elbow: [-1, 1], tilt: -.15 }),
  armsUp:  (t) => { const b = Math.sin(t * 2.4) * 3; return { hands: [[86, -200 + b], [-84, -202 - b]], elbow: [-1, 1], tilt: -.18 }; },   // both fists up and out in a wide V, well clear of the head: the win
  wipe:    (t) => ({ hands: [[46 + Math.sin(t * 5) * 6, -226]], elbow: [1], tilt: .16 }),   // drags the back of his hand across his brow   // wipes his brow
  breathe: (t) => { const b = Math.sin(t * 3) * 3; return { hands: [[44, -98 + b], [-48, -98 + b]], elbow: [-1, 1], akimbo: 1, tilt: .1 + Math.sin(t * 3) * .03, bob: b * .5 }; },   // hands on hips, catching his breath
  phone:   (t) => ({ hands: [[46, -150]], elbow: [1], phone: 1, phoneRot: .35, tilt: .18 }),
  // holds his marked test up by its corner, looking down at it; the red F stamps on at 2.5 s into the shot
  holdUp:  (t) => ({ hands: [[70, -168]], elbow: [1], tilt: .1 }),   // holds something up in front of him by its string or laces (put the prop at his hand)
  holdTest: (t) => ({ hands: [[58, -112]], elbow: [1], paper: 1, paperGrade: ss(2.5, 2.75, t), tilt: .22 }),
  // holds a clean page up by its corner and looks down at it
  holdPage: (t) => ({ hands: [[58, -112]], elbow: [1], paper: 1, paperGrade: 0, paperText: 'page 1', tilt: .2 }),
  holdLast: (t) => ({ ...GESTURE.holdPage(t), paperText: 'page 30' }),
  // a clear hello: the arm out and up, well away from the face
  hello:   (t) => ({ hands: [[80 + Math.sin(t * 6) * 7, -204 + Math.cos(t * 6) * 2]], elbow: [-1] }),
  // an open hand held out low in front, waiting for something to land on it
  receive: (t) => ({ hands: [[62, -118 + Math.sin(t * 1.5) * 1.5]], elbow: [1], tilt: -.12 }),
  // grabs the curtain's edge high up and pulls it open, then lets go at 3.4 s (pair with curtains keyed by pullOpenK)
  pullOpen: (t) => { const k = pullOpenK(t); return { hands: [[lerp(92, 40, k), lerp(-176, -142, k)]], elbow: [-1] }; },
};
// how far the curtain is pulled at time t, for pullOpen; key the bedroom's "curtains" option to match
function pullOpenK(t) { return ss(.4, 3, t); }
function withGesture(J, name, t) {
  if (!name || !GESTURE[name]) return J;
  const G = GESTURE[name](t), o = { ...J, ...G };
  o.hands = [G.hands[0] ?? J.hands?.[0], G.hands[1] ?? (J.hands ? J.hands[1] : [-30, -86])];
  o.elbow = [(G.elbow || [])[0] ?? (J.elbow || [1, -1])[0], (G.elbow || [])[1] ?? (J.elbow || [1, -1])[1]];
  return o;
}
// ===================== feels: an emotion acted with the whole body =====================
// face + pose + gesture + body overrides (tilt = head down/up, lean = torso forward/back) + an idle motion of its own
// (breathing, sighs, trembling) so a held emotion never freezes. hands are in the actor frame like POSE.
const FEEL = {
  neutral:    { face: 'neutral', pose: 'stand', idle: (t, J) => ({ bob: Math.sin(t * 1.6) * .8 }) },
  tired:      { face: 'tired', pose: 'slump', J: { tilt: .3, lean: .16, hands: [[44, -84], [-42, -86]], elbow: [-1, 1] }, idle: t => ({ bob: Math.sin(t * .9) * 1.4, tilt: .3 + Math.sin(t * .9) * .03 }) },
  zoned:      { face: 'zoned', pose: 'stand', J: { tilt: .18, lean: .06, hands: [[44, -84], [-42, -86]], elbow: [-1, 1] }, idle: t => ({ bob: Math.sin(t * .8) * .6 }) },
  guilty:     { face: 'guilty', pose: 'stand', J: { tilt: .4, lean: .12, hands: [[26, -108], [18, -104]], elbow: [1, 1] }, idle: t => ({ tilt: .4 + Math.sin(t * 1.3) * .03 }) },
  shocked:    { face: 'shocked', pose: 'stand', J: { tilt: -.14, lean: -.12, hands: [[44, -168], [30, -162]], elbow: [1, 1] }, idle: t => ({ bob: -Math.abs(Math.sin(t * 9)) * .8 }) },
  sad:        { face: 'sad', pose: 'slump', J: { tilt: .45, lean: .22, hands: [[42, -84], [-40, -86]], elbow: [-1, 1] }, idle: t => { const s = Math.max(0, Math.sin(t * .7)) ** 6; return { bob: s * 2.5, tilt: .45 + s * .06 }; } },   // a slow sigh
  hollow:     { face: 'hollow', pose: 'slump', J: { tilt: .32, lean: .16, hands: [[42, -84], [-40, -86]], elbow: [-1, 1] }, idle: t => ({ bob: Math.sin(t * .6) * .6 }) },
  wonder:     { face: 'wonder', pose: 'stand', J: { tilt: -.22, lean: -.05, hands: [[42, -124], [-28, -120]], elbow: [1, -1] }, idle: t => ({ tilt: -.22 + Math.sin(t * .8) * .03 }) },
  determined: { face: 'determined', pose: 'stand', J: { tilt: .06, lean: .06, feet: [[18, -6], [-16, -6]], hands: [[46, -84], [-44, -86]], elbow: [-1, 1] }, idle: t => ({ bob: Math.sin(t * 1.4) * 1 }) },
  fierce:     { face: 'fierce', pose: 'ready', idle: t => ({ bob: Math.sin(t * 4) * 1.5 }) },
  strain:     { face: 'strain', pose: 'ready', J: { lean: .26, tilt: .12, hipY: -56 }, idle: t => ({ bob: Math.sin(t * 13) * .9 }) },   // shaking with effort
  joy:        { face: 'joy', pose: 'stand', J: { tilt: -.12, lean: -.06, hands: [[64, -128], [-48, -132]], elbow: [-1, 1] }, idle: t => ({ bob: -Math.abs(Math.sin(t * 5)) * 5 }) },   // a little bounce
  calm:       { face: 'calm', pose: 'stand', J: { tilt: -.04, hands: [[44, -84], [-42, -86]], elbow: [-1, 1] }, idle: t => ({ bob: Math.sin(t * 1.1) * 1.2 }) },   // slow breathing
  scared:     { face: 'scared', pose: 'stand', J: { hipY: -56, tilt: .12, lean: -.14, feet: [[4, -6], [-20, -6]], hands: [[40, -190], [26, -182]], elbow: [1, 1] }, idle: t => ({ bob: Math.sin(t * 26) * .7, fx: 6 + Math.sin(t * 23) * .4 }) },   // trembling
  angry:      { face: 'angry', pose: 'stand', J: { tilt: .12, lean: .18, feet: [[20, -6], [-16, -6]], hands: [[4, -110], [-26, -108]], elbow: [-1, -1] }, idle: t => ({ bob: Math.sin(t * 3.2) * 2 }) },   // heaving
  crying:     { face: 'crying', pose: 'slump', gesture: 'head', J: { hipY: -58, lean: .3, tilt: .5 }, idle: t => { const s = Math.max(0, Math.sin(t * 5)); return { bob: s * 2.2, tilt: .5 + s * .05 }; } },   // sobs
  smirk:      { face: 'smirk', pose: 'stand', gesture: 'cross', J: { tilt: -.08, lean: -.05 }, idle: t => ({ bob: Math.sin(t * 1.2) * .8 }) },
  doubt:      { face: 'doubt', pose: 'stand', gesture: 'think', J: { tilt: .22 }, idle: t => ({ tilt: .22 + Math.sin(t * .9) * .04 }) },
  relief:     { face: 'relief', pose: 'stand', J: { tilt: -.14, lean: -.04, hands: [[26, -148], [-16, -100]], elbow: [1, -1] }, idle: t => { const s = Math.max(0, Math.sin(t * .8)) ** 3; return { bob: s * 3 }; } },   // a long exhale
  hopeful:    { face: 'hopeful', pose: 'stand', J: { tilt: -.24, lean: -.03, hands: [[34, -148], [24, -144]], elbow: [1, 1] }, idle: t => ({ tilt: -.24 + Math.sin(t * 1) * .02 }) },
  proud:      { face: 'proud', pose: 'stand', J: { tilt: -.12, lean: -.08, feet: [[16, -6], [-14, -6]], hands: [[46, -84], [-44, -86]], elbow: [-1, 1] }, idle: t => ({ bob: Math.sin(t * 1.2) * 1 }) },   // stands tall: chest out, chin up
};
// the body of a feel at time t: base pose, its gesture, its overrides, then its idle motion
function feelBody(name, t) {
  const F = FEEL[name] || FEEL.neutral;
  let J = (POSE[F.pose] || POSE.stand)(t);
  if (F.gesture) J = withGesture(J, F.gesture, t);
  J = { ...J, ...(F.J || {}) };
  if (F.idle) { const I = F.idle(t, J); J = { ...J, ...I, bob: (J.bob || 0) + (I.bob || 0) }; }
  return J;
}

// villain moods for later(): how the shadow carries its face
const VMOOD = {
  smug:   { smile: .8, lid: .45 },
  grin:   { smile: 1, lid: .38, mo: .25 },
  calm:   { smile: .5, lid: .42 },
  watch:  { smile: .2, lid: .3 },
  angry:  { smile: -.5, lid: .2, mo: .3 },
  roar:   { smile: -.4, lid: .05, mo: .95 },
  scared: { smile: -.3, lid: .1, mo: .3, scared: 1 },
  tense:  { smile: -.1, lid: .24 },            // something is going wrong for him
  sneer:  { smile: .35, lid: .32, mo: .1 },    // contempt, a lie he's enjoying
  hurt:   { smile: -.4, lid: .3, mo: .15 },    // stung: Kit just refused him
};
// the travelling poses (their cycles follow the actor's real ground speed, see GAIT)
const STRIDE = { walk: 70, trudge: 28.5, run: 263 };
