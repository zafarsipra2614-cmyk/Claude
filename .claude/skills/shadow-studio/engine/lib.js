// Shared drawing library for the film: helpers, camera, Kit and Later.
// World space is a 1280x720 stage; the engine scales it to 1920x1080.
const W = 1280, H = 720;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const eio = k => (k = clamp(k), k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const eout = k => 1 - Math.pow(1 - clamp(k), 3);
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
  neutral:    { lid: .2,  tilt: 0,    bi: 0,   bo: 0,  gx: .4,  gy: .1,  mc: 0,    mo: 0,   eh: 1,    bags: .2, tear: 0, sweat: 0, blush: 0 },
  tired:      { lid: .5,  tilt: -.1,  bi: -2,  bo: 1,  gx: .6,  gy: .45, mc: -.3,  mo: 0,   eh: 1,    bags: 1,  tear: 0, sweat: 0, blush: 0 },
  zoned:      { lid: .62, tilt: 0,    bi: 0,   bo: 0,  gx: .5,  gy: .55, mc: -.05, mo: .1,  eh: .9,   bags: .9, tear: 0, sweat: 0, blush: 0 },
  guilty:     { lid: .32, tilt: -.4,  bi: -8,  bo: 2,  gx: -.7, gy: .55, mc: -.3,  mo: 0,   eh: 1,    bags: .5, tear: 0, sweat: 1, blush: .4 },
  shocked:    { lid: 0,   tilt: 0,    bi: -11, bo: -9, gx: 0,   gy: 0,   mc: 0,    mo: .85, eh: 1.25, bags: .4, tear: 0, sweat: 0, blush: 0 },
  sad:        { lid: .36, tilt: -.65, bi: -11, bo: 4,  gx: .1,  gy: .65, mc: -.65, mo: 0,   eh: 1,    bags: .7, tear: 1, sweat: 0, blush: .2 },
  hollow:     { lid: .45, tilt: -.3,  bi: -5,  bo: 2,  gx: 0,   gy: .7,  mc: -.4,  mo: 0,   eh: .95,  bags: 1,  tear: 0, sweat: 0, blush: 0 },
  wonder:     { lid: .05, tilt: -.2,  bi: -7,  bo: -4, gx: .7,  gy: -.1, mc: .15,  mo: .15, eh: 1.15, bags: .4, tear: 0, sweat: 0, blush: .2 },
  determined: { lid: .22, tilt: .35,  bi: 6,   bo: -3, gx: .6,  gy: 0,   mc: -.05, mo: 0,   eh: 1,    bags: .3, tear: 0, sweat: 0, blush: 0 },
  fierce:     { lid: .12, tilt: .55,  bi: 9,   bo: -5, gx: .8,  gy: -.05, mc: -.2, mo: .55, eh: 1.08, bags: .1, tear: 0, sweat: 1, blush: 0 },
  strain:     { lid: .5,  tilt: .5,   bi: 8,   bo: -4, gx: .3,  gy: .2,  mc: -.4,  mo: .2,  eh: 1,    bags: .2, tear: 0, sweat: 1, blush: .3 },
  joy:        { lid: 0,   tilt: 0,    bi: -6,  bo: -3, gx: .3,  gy: -.2, mc: .9,   mo: .45, eh: 1,    bags: 0,  tear: 0, sweat: 0, blush: .5, happy: 1 },
  calm:       { lid: .18, tilt: 0,    bi: -2,  bo: -1, gx: .6,  gy: -.15, mc: .3,  mo: 0,   eh: 1,    bags: 0,  tear: 0, sweat: 0, blush: .25 },
};
const ex = (a, b, k) => { const A = typeof a === 'string' ? EXPR[a] : a, B = typeof b === 'string' ? EXPR[b] : b, o = {}; for (const key in A) o[key] = lerp(A[key], B[key] ?? A[key], clamp(k)); return o; };

// the cast and prop text come from the episode merged over defaults.json (STORY is injected by studio.py build)
const HERO = STORY.hero, VIL = STORY.villain, VGLOW = VIL.glow;
const KIT = { skin: HERO.skin, hood: HERO.hoodie, pants: HERO.pants, shoes: HERO.shoes, hair: HERO.hair, hairCol: HERO.hair_color, glasses: HERO.glasses };
const SHADOW = { skin: '#06050a', hood: '#06050a', pants: '#06050a', shadow: true };

function face(g, V, E, o = {}) {
  const exs = [-18, 18], ey = 0, gx = E.gx * 3, gy = E.gy * 2.5, SH = !!V.shadow;
  g.lineCap = 'round';
  if (!SH && E.bags > .02) { g.strokeStyle = rgba(V.skin, .6, .7 * E.bags); g.lineWidth = 2.2; for (const x of exs) { g.beginPath(); g.moveTo(x - 9, ey + 16); g.quadraticCurveTo(x, ey + 20, x + 9, ey + 16); g.stroke(); } }
  for (const [i, x] of exs.entries()) {
    const rx = 7.5, ry = 10.5 * E.eh, inner = i === 0 ? 1 : -1, cx = x + gx, cy = ey + gy;
    if (E.happy && !SH) { g.strokeStyle = '#16141f'; g.lineWidth = 3.4; g.beginPath(); g.arc(x, ey + 4, 8, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
    else {
      g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.clip();
      g.fillStyle = SH ? VIL.eyes : '#16141f'; g.fillRect(cx - rx, cy - ry, 2 * rx, 2 * ry);
      g.fillStyle = SH ? 'rgba(255,190,180,.6)' : '#fff'; g.beginPath(); g.arc(cx - 2.5, cy - ry * .45, 2.6, 0, 7); g.fill(); g.beginPath(); g.arc(cx + 2.4, cy + ry * .1, 1.2, 0, 7); g.fill();
      if (o.reflect) { g.fillStyle = `rgba(190,226,255,${o.reflect})`; g.fillRect(cx + 1, cy - 3, 3, 5); }
      const base = cy - ry + E.lid * 2 * ry, tl = E.tilt * 6, yIn = base + tl, yOut = base - tl;
      g.fillStyle = V.skin; g.beginPath(); g.moveTo(cx - inner * (rx + 2), cy - ry - 2); g.lineTo(cx + inner * (rx + 2), cy - ry - 2); g.lineTo(cx + inner * (rx + 2), yIn); g.lineTo(cx - inner * (rx + 2), yOut); g.closePath(); g.fill();
      g.restore();
      if (!SH && (E.lid > .04 || Math.abs(E.tilt) > .06)) { const c = y => clamp(y, cy - ry, cy + ry); g.strokeStyle = rgba(V.skin, .45); g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx - inner * rx, c(yOut)); g.lineTo(cx + inner * rx, c(yIn)); g.stroke(); }
    }
    g.strokeStyle = SH ? '#25212f' : '#3a3648'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x + inner * 2, ey - 20 + E.bi); g.lineTo(x - inner * 9, ey - 19 + E.bo); g.stroke();
  }
  if (!SH && E.blush > .02) { g.fillStyle = `rgba(240,120,130,${.38 * E.blush})`; for (const x of [-30, 30]) { g.beginPath(); g.ellipse(x, ey + 18, 8, 4.5, 0, 0, 7); g.fill(); } }
  const my = 24, mw = 9 * (E.mo > .5 ? .8 : 1), cyy = my - E.mc * 5, mid = my + E.mc * 4;
  if (E.mo > .05) { g.fillStyle = SH ? '#3a0c0a' : '#3b1f2a'; g.beginPath(); g.moveTo(-mw, cyy); g.quadraticCurveTo(0, mid - 3, mw, cyy); g.quadraticCurveTo(0, mid + E.mo * 15, -mw, cyy); g.fill(); }
  else { g.strokeStyle = SH ? '#5a1c18' : '#2a2433'; g.lineWidth = 2.8; g.beginPath(); g.moveTo(-mw, cyy); g.quadraticCurveTo(0, mid, mw, cyy); g.stroke(); }
  if (!SH && E.tear > .02) { g.fillStyle = `rgba(160,205,255,${.9 * E.tear})`; g.beginPath(); g.moveTo(-24, ey + 12); g.quadraticCurveTo(-18, ey + 24, -24, ey + 28); g.quadraticCurveTo(-30, ey + 24, -24, ey + 12); g.fill(); }
  if (!SH && E.sweat > .02) { g.fillStyle = `rgba(170,215,255,${.85 * E.sweat})`; g.beginPath(); g.moveTo(-40, -34); g.quadraticCurveTo(-47, -20, -40, -16); g.quadraticCurveTo(-33, -20, -40, -34); g.fill(); }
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
  if (V.hair === 'beanie') {
    g.beginPath(); g.moveTo(-52, -12); g.bezierCurveTo(-54, -64, 54, -64, 52, -12); g.closePath(); g.fill();
    g.fillStyle = rgba(V.hairCol, .75); g.beginPath(); g.roundRect(-54, -22, 108, 16, 7); g.fill();
    g.fillStyle = rgba(V.hairCol, 1.4); g.beginPath(); g.arc(0, -60, 9, 0, 7); g.fill();
  }
}
function glasses(g) { g.strokeStyle = '#1e1b28'; g.lineWidth = 2.6; for (const x of [-18, 18]) { g.beginPath(); g.roundRect(x - 13, -13, 26, 24, 9); g.stroke(); } g.beginPath(); g.moveTo(-5, -3); g.lineTo(5, -3); g.stroke(); }

// ===================== the rig =====================
// J: { hipY, lean (torso, radians, + leans forward toward +x), feet:[near,far], hands:[near,far], knee:[sign,sign], elbow:[sign,sign],
//      tilt (head), fx (face offset), phone (0..1 screen light), glow (0..1 chest light), back (seen from behind) }
function ik(S, Hd, L1, L2, sgn, lock = 0) {   // lock: a limb this close to full reach (fraction) eases to dead straight
  const dx = Hd[0] - S[0], dy = Hd[1] - S[1], d = Math.min(Math.hypot(dx, dy), L1 + L2 - .01), th = Math.atan2(dy, dx);
  let a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  if (lock) a *= ss(1, 1 - lock, d / (L1 + L2));
  return [S[0] + Math.cos(th + sgn * a) * L1, S[1] + Math.sin(th + sgn * a) * L1];
}
function kit(g, V, E, J, o = {}) {
  const SH = !!V.shadow, hipY = J.hipY ?? -62, lean = J.lean ?? 0, rim = 'rgba(150,160,230,.18)';
  const skinLine = SH ? rim : rgba(V.skin, .42), bodyLine = SH ? rim : rgba(V.hood, .45), armLine = SH ? rim : rgba(V.hood, .3);
  const sleeve = SH ? V.hood : rgba(V.hood, 1.12), sleeveFar = SH ? V.hood : rgba(V.hood, .7);
  const rot = (p) => { const c = Math.cos(lean), s = Math.sin(lean), x = p[0], y = p[1] - hipY; return [x * c - y * s, hipY + x * s + y * c]; };
  const shN = rot([10, hipY - 98]), shF = rot([-6, hipY - 100]), headC = rot([J.hx ?? 0, hipY - 160]);
  const hipN = [6, hipY], hipF = [-8, hipY];
  let feet = J.feet || [[8, -6], [-10, -6]], hands = J.hands || [[16, hipY - 22], [-14, hipY - 22]];
  const reach = (A, P, L) => { const dx = P[0] - A[0], dy = P[1] - A[1], d = Math.hypot(dx, dy); return d > L - .5 ? [A[0] + dx / d * (L - .5), A[1] + dy / d * (L - .5)] : P; };   // limbs never stretch past their length
  // Legs are 70 long. Upright poses (hip near -62) lift the whole body by up to 14 so the legs stand straight;
  // sitting, kneeling and low crouches (hip at -40 or lower) and desk sitting (hip above -90) get no lift.
  const lift = hipY < -90 ? 0 : clamp((-hipY - 40) / 22) * 14;
  feet = feet.map(f => [f[0], f[1] + lift]);
  hands = [reach(shN, hands[0], 62), reach(shF, hands[1], 62)]; feet = [reach(hipN, feet[0], 70), reach(hipF, feet[1], 70)];
  const kneeN = ik(hipN, feet[0], 34, 36, (J.knee || [-1, -1])[0], .05), kneeF = ik(hipF, feet[1], 34, 36, (J.knee || [-1, -1])[1], .05);
  const elN = ik(shN, hands[0], 32, 30, (J.elbow || [1, 1])[0]), elF = ik(shF, hands[1], 32, 30, (J.elbow || [1, 1])[1]);
  const hand = (p, k) => { g.fillStyle = SH ? V.skin : rgba(V.skin, k); g.beginPath(); g.arc(...p, 11.5, 0, 7); g.fill(); g.strokeStyle = skinLine; g.lineWidth = 2.6; g.stroke(); };
  const shoe = (f, k, i) => {
    if (SH) { g.fillStyle = V.pants; g.beginPath(); g.ellipse(f[0] + 4, f[1] + 2, 13, 7, 0, 0, 7); g.fill(); return; }
    g.fillStyle = rgba(V.shoes || '#f2f0f5', k < 1 ? .9 : 1); g.beginPath(); g.roundRect(f[0] - 10, f[1] - 4, 28, 12, [6, 8, 3, 3]); g.fill(); g.strokeStyle = '#8e8aa0'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#c94f3a'; g.fillRect(f[0] - 10, f[1] + 5, 28, 3);
  };
  g.save(); g.translate(0, (J.bob || 0) - lift);
  // far arm, far leg (behind the body)
  if (!J.back) { tube(g, [shF, elF, hands[1]], 17, sleeveFar, armLine); hand(hands[1], .82); }
  tube(g, [hipF, kneeF, feet[1]], 20, SH ? V.pants : rgba(V.pants, .8), SH ? rim : rgba(V.pants, .5)); shoe(feet[1], .8);
  tube(g, [hipN, kneeN, feet[0]], 20, V.pants, SH ? rim : rgba(V.pants, .5)); shoe(feet[0], 1);
  // torso (rotated about the hip)
  g.save(); g.translate(0, hipY); g.rotate(lean); g.translate(0, -hipY);
  const by = hipY + 62, body = [[-34, -172 + by], [34, -172 + by], [45, -150 + by], [50, -96 + by], [48, -62 + by], [0, -56 + by], [-48, -62 + by], [-50, -96 + by], [-45, -150 + by]];
  if (!SH) { g.fillStyle = rgba(V.hood, .8); g.beginPath(); g.ellipse(J.back ? 0 : -6, -172 + by, 46, 20, 0, 0, 7); g.fill(); }
  g.fillStyle = V.hood; smooth(g, body); g.fill();
  if (!SH) {
    const bg = g.createLinearGradient(-50, 0, 50, 0); bg.addColorStop(0, 'rgba(20,10,30,.25)'); bg.addColorStop(.4, 'rgba(0,0,0,0)'); g.fillStyle = bg; smooth(g, body); g.fill();
    if (!J.back) {
      g.fillStyle = rgba(V.hood, .84); g.beginPath(); g.roundRect(-18, -110 + by, 44, 26, 9); g.fill();
      g.strokeStyle = '#efeaf4'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, -168 + by); g.lineTo(3, -146 + by); g.moveTo(18, -168 + by); g.lineTo(19, -146 + by); g.stroke();
    } else { g.fillStyle = rgba(V.hood, .78); g.beginPath(); g.ellipse(0, -150 + by, 34, 26, 0, 0, Math.PI); g.fill(); }
  }
  g.strokeStyle = bodyLine; g.lineWidth = 2.6; smooth(g, body); g.stroke();
  if (J.glow > 0) { glow(g, 8, -120 + by, 120, '255,200,110', .55 * J.glow); glow(g, 8, -120 + by, 40, '255,240,200', .8 * J.glow); }
  g.restore();
  // head
  g.save(); g.translate(...headC); g.rotate((J.tilt || 0) + lean * .4); head(g, V, E, { fx: J.fx ?? 6, back: J.back, reflect: o.reflect }); g.restore();
  // near arm in front, with a contact shadow so it never melts into the hoodie
  if (!J.back) {
    if (!SH) { g.save(); g.translate(3, 4); g.strokeStyle = 'rgba(10,6,20,.28)'; g.lineWidth = 25; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...shN); g.lineTo(...elN); g.lineTo(...hands[0]); g.stroke(); g.restore(); }
    tube(g, [shN, elN, hands[0]], 17, sleeve, armLine); hand(hands[0], 1);
    if (J.phone > 0) {
      const p = hands[0]; g.save(); g.translate(p[0] + 6, p[1] - 10); g.rotate(J.phoneRot ?? .25);
      g.fillStyle = '#16182a'; g.beginPath(); g.roundRect(-10, -16, 20, 32, 4); g.fill();
      g.fillStyle = `rgba(190,226,255,${.92 * J.phone})`; g.beginPath(); g.roundRect(-8, -13, 16, 26, 3); g.fill(); g.restore();
      g.fillStyle = V.skin; g.beginPath(); g.arc(p[0] + 3, p[1] - 4, 6, 0, 7); g.fill(); g.strokeStyle = skinLine; g.lineWidth = 2; g.stroke();
    }
  } else { tube(g, [shN, elN, hands[0]], 17, sleeveFar, armLine); hand(hands[0], .85); }
  g.restore();
  const up = p => [p[0], p[1] - lift];   // callers add bob themselves
  return { head: up(headC), hand: up(hands[0]), chest: up(rot([8, hipY - 58])) };
}

// ===================== poses (all face +x) =====================
const POSE = {
  stand: (t) => { const s = Math.sin(t * 1.3) * 2; return { feet: [[10, -6], [-10, -6]], hands: [[30 + s, -86], [-30 - s, -86]], elbow: [1, -1] }; },
  slump: (t) => ({ hipY: -62, lean: .18, tilt: .25, feet: [[10, -6], [-10, -6]], hands: [[26, -82], [-20, -84]], elbow: [1, -1] }),
  scroll: (t) => { const th = Math.max(0, Math.sin(t * 3.1)) ** 8 * 3; return { tilt: .18, feet: [[10, -6], [-10, -6]], hands: [[46 + th * .3, -150 - th], [-30, -86]], elbow: [1, -1], phone: 1, phoneRot: .35 }; },
  walk: (t, sp = 1) => { const ph = t * 5 * sp, s = Math.sin(ph), c = Math.cos(ph); return { bob: -Math.abs(c) * 4, feet: [[s * 22, -6 - Math.max(0, c) * 9], [-s * 22, -6 - Math.max(0, -c) * 9]], hands: [[-s * 20 + 6, -88], [s * 20 - 6, -88]], elbow: [1, -1] }; },
  trudge: (t) => { const ph = t * 3.2, s = Math.sin(ph), c = Math.cos(ph); return { hipY: -62, lean: .2, tilt: .3, bob: -Math.abs(c) * 2, feet: [[s * 14, -6 - Math.max(0, c) * 4], [-s * 14, -6 - Math.max(0, -c) * 4]], hands: [[-s * 6 + 18, -84], [s * 6 - 10, -86]], elbow: [1, -1] }; },
  run: (t) => { const ph = t * 9, s = Math.sin(ph), c = Math.cos(ph); return { lean: .28, bob: -Math.abs(c) * 9, feet: [[s * 46 + 8, -6 - Math.max(0, c) * 26], [-s * 46 + 8, -6 - Math.max(0, -c) * 26]], hands: [[-s * 34 + 30, -120 + c * 10], [s * 34 + 10, -118 - c * 10]], elbow: [1, 1] }; },
  sitFloor: (t) => { const b = Math.sin(t * 1.4) * 1.5; return { hipY: -26, lean: .32, tilt: .5, feet: [[52, -6], [40, -6]], hands: [[44, -86 + b], [30, -84 + b]], knee: [-1, -1], elbow: [-1, -1] }; },
  sitDesk: (t, write) => { const w = write ? Math.sin(t * 9) * 3 : 0; return { hipY: -100, lean: .22, tilt: .32, feet: [[40, -6], [30, -6]], hands: [[86 + w, -150 + Math.abs(w) * .4], [70, -146]], knee: [-1, -1], elbow: [1, 1] }; },
  crouchTie: (t) => { const p = Math.sin(t * 6) * 4; return { hipY: -52, lean: .95, tilt: .4, feet: [[40, -6], [-10, -6]], hands: [[44 + p, -16], [30 - p, -14]], knee: [-1, -1], elbow: [1, 1] }; },
  ready: (t) => { const b = Math.sin(t * 4) * 2; return { hipY: -58, lean: .12, feet: [[24, -6], [-22, -6]], hands: [[46, -150 + b], [24, -140 - b]], elbow: [1, 1] }; },
  punch: (t, k) => { const e = Math.sin(clamp(k) * Math.PI); return { hipY: -58, lean: .12 + e * .25, feet: [[30 + e * 10, -6], [-26, -6]], hands: [[46 + e * 70, -150 - e * 6], [20, -138]], elbow: [1, 1] }; },
  victory: (t) => { const b = Math.sin(t * 5) * 4; return { tilt: -.15, feet: [[14, -6], [-14, -6]], hands: [[66, -180 + b], [-60, -214 - b]], elbow: [1, -1] }; },   // fist pump: arms clear of the face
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
  const E = { lid: st.lid ?? .45, tilt: st.scared ? -.45 : .3, bi: st.scared ? -9 : 5, bo: st.scared ? 3 : -2, gx: st.gx ?? .5, gy: .1, mc: (st.smile ?? .8) * .55, mo: st.mo ?? 0, eh: st.scared ? 1.25 : 1, bags: 0, tear: 0, sweat: 0, blush: 0 };
  return kit(g, SHADOW, E, J, o);
}

// ===================== library: extra poses, gestures, villain moods =====================
// All in the actor's own frame (faces +x, floor at y 0). A gesture overrides the hands of whatever pose is under it.
POSE.kneel = (t) => ({ hipY: -34, lean: .42, tilt: .55, feet: [[38, -6], [-36, -6]], hands: [[46, -46], [12, -58]], knee: [-1, 1], elbow: [1, 1] });
POSE.pushup = (t) => pushupPose(t);
POSE.crouch = (t) => POSE.crouchTie(t);
POSE.fight = (t) => POSE.ready(t);
POSE.cower = (t) => ({ hipY: -48, lean: .35, tilt: .5, feet: [[20, -6], [-18, -6]], hands: [[22, -196], [6, -190]], knee: [-1, -1], elbow: [1, 1] });
POSE.jump = (t) => ({ hipY: -70, lean: .1, bob: -40, feet: [[24, -20], [-14, -12]], hands: [[60, -200], [-40, -196]], knee: [-1, -1], elbow: [1, -1] });
const GESTURE = {
  point:   (t) => ({ hands: [[70, -168]], elbow: [1] }),
  beckon:  (t) => ({ hands: [[58, -170 + Math.max(0, Math.sin(t * 2.4)) * 10]], elbow: [1] }),
  offer:   (t) => ({ hands: [[64, -130 + Math.sin(t * 2) * 3]], elbow: [1] }),
  reach:   (t) => ({ hands: [[58, -206]], elbow: [1] }),
  wave:    (t) => ({ hands: [[34 + Math.sin(t * 7) * 12, -214]], elbow: [1] }),
  fist:    (t) => ({ hands: [[46, -170], [22, -142]], elbow: [1, 1] }),
  cross:   (t) => ({ hands: [[-12, -128], [26, -124]], elbow: [1, 1] }),
  think:   (t) => ({ hands: [[24, -186]], elbow: [1], tilt: .12 }),
  head:    (t) => ({ hands: [[26, -204], [6, -198]], elbow: [1, 1], tilt: .4 }),      // head in hands
  shrug:   (t) => ({ hands: [[46, -142], [-40, -142]], elbow: [-1, 1] }),
  victory: (t) => ({ hands: POSE.victory(t).hands, elbow: [1, -1], tilt: -.15 }),
  phone:   (t) => ({ hands: [[46, -150]], elbow: [1], phone: 1, phoneRot: .35, tilt: .18 }),
};
function withGesture(J, name, t) {
  if (!name || !GESTURE[name]) return J;
  const G = GESTURE[name](t), o = { ...J, ...G };
  o.hands = [G.hands[0] ?? J.hands?.[0], G.hands[1] ?? (J.hands ? J.hands[1] : [-30, -86])];
  o.elbow = [(G.elbow || [])[0] ?? (J.elbow || [1, -1])[0], (G.elbow || [])[1] ?? (J.elbow || [1, -1])[1]];
  return o;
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
};
// ground speed (world px per pose-second at scale 1) for the travelling cycles, so feet never slide
const STRIDE = { walk: 70, trudge: 28.5, run: 263 };
