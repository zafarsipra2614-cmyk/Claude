// Shared character system: 4 design variations, a 3/4-view head with expressions, a profile body on the pose rig.
// Used by scene.src.html (the film) and characters.html (the sheet).

const CHARS = {
  sam:  { name: 'Sam',  tag: 'grey hoodie, messy hair',    skin: '#b37b55', hair: '#1c1512', hairStyle: 'messy',    top: '#6d717c', topStyle: 'hoodie',  pants: '#262a34', shoes: '#e6e1d8', iris: '#3d2516' },
  maya: { name: 'Maya', tag: 'maroon sweater, ponytail',   skin: '#dba57f', hair: '#2b1a13', hairStyle: 'ponytail', top: '#7d2f3c', topStyle: 'sweater', pants: '#1e2330', shoes: '#2c2c2e', iris: '#4b2f1b', lashes: true },
  leo:  { name: 'Leo',  tag: 'glasses, curls, navy tee',   skin: '#6f4631', hair: '#120d0b', hairStyle: 'curly',    top: '#2d3b5c', topStyle: 'tee',     pants: '#3c4048', shoes: '#cbc4b8', iris: '#25170e', glasses: true },
  omar: { name: 'Omar', tag: 'beard, buzz cut, field jacket', skin: '#c58e65', hair: '#17110f', hairStyle: 'buzz',  top: '#4e5b3b', topStyle: 'jacket',  pants: '#23262c', shoes: '#3b2b21', iris: '#2f1e13', beard: true },
};

// lid/low: upper/lower lid closure 0..1 | bin/bout: inner/outer brow offset (neg = raised)
// px/py: gaze -1..1 | mw: mouth width | mc: smile(+)/frown(-) | mo: mouth open | bags | tear | blush
const EXPR = {
  neutral:    { lid: .22, low: .08, bin: 0,   bout: 0,  px: .3,  py: .1,  mw: 1,   mc: 0,    mo: 0,   bags: .1, tear: 0, blush: 0, pupil: 1 },
  zoned:      { lid: .5,  low: .14, bin: 2,   bout: 1,  px: .55, py: .6,  mw: .8,  mc: -.08, mo: 0,   bags: .35, tear: 0, blush: 0, pupil: .9 },
  guilty:     { lid: .38, low: .12, bin: -9,  bout: 4,  px: -.6, py: .55, mw: .7,  mc: -.3,  mo: 0,   bags: .2, tear: 0, blush: .3, pupil: 1 },
  exhausted:  { lid: .62, low: .16, bin: -3,  bout: 5,  px: .35, py: .6,  mw: .8,  mc: -.38, mo: .05, bags: .95, tear: 0, blush: 0, pupil: .9 },
  realize:    { lid: 0,   low: 0,   bin: -13, bout: -8, px: .9,  py: -.15, mw: .62, mc: 0,   mo: .5,  bags: .45, tear: 0, blush: 0, pupil: .7 },
  regret:     { lid: .32, low: .22, bin: -12, bout: 6,  px: .25, py: .62, mw: .82, mc: -.62, mo: 0,   bags: .45, tear: 1, blush: .25, pupil: 1 },
  determined: { lid: .24, low: .28, bin: 8,   bout: -3, px: .95, py: 0,   mw: .9,  mc: -.06, mo: 0,   bags: .25, tear: 0, blush: 0, pupil: 1 },
  hopeful:    { lid: .12, low: .32, bin: -5,  bout: -2, px: .85, py: -.2, mw: 1.12, mc: .62, mo: .1,  bags: .15, tear: 0, blush: .3, pupil: 1.05 },
};
const EXPR_LABELS = { zoned: 'Zoned out', guilty: 'Guilty', exhausted: 'Exhausted', realize: 'Realization', regret: 'Regret', determined: 'Determined', hopeful: 'Hopeful' };
const lerpExpr = (a, b, k) => { const o = {}; for (const key in a) o[key] = a[key] + (b[key] - a[key]) * Math.max(0, Math.min(1, k)); return o; };

// ---------- lighting ----------
// L = { amb:[r,g,b] multipliers, add:[r,g,b] additive light } ; k darkens (far limbs, shadows)
const _hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function shade(L, hexOrRgb, k = 1, a = 1) {
  const c = typeof hexOrRgb === 'string' ? _hx(hexOrRgb) : hexOrRgb;
  const o = c.map((v, i) => Math.min(255, v * L.amb[i] * k + L.add[i] * k));
  return `rgba(${o[0] | 0},${o[1] | 0},${o[2] | 0},${a})`;
}
const darker = (hex, k) => _hx(hex).map(v => v * k);

// ---------- head (unit space: skull radius ~90, facing right in 3/4 view) ----------
function drawHead(g, c, e, L) {
  const skin = c.skin, skinD = darker(c.skin, .78), hair = c.hair;
  g.lineCap = g.lineJoin = 'round';
  // back hair: ponytail
  if (c.hairStyle === 'ponytail') {
    g.fillStyle = shade(L, hair, .85);
    g.beginPath(); g.moveTo(-62, -74); g.bezierCurveTo(-150, -66, -168, 40, -128, 118); g.bezierCurveTo(-120, 52, -112, -6, -54, -38); g.closePath(); g.fill();
  }
  if (c.hairStyle === 'curly') { g.fillStyle = shade(L, hair, .85); for (const [x, y, r] of [[-70, 10, 26], [-82, -20, 28], [-76, -52, 28]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  // skull + jaw
  // skull is drawn anticlockwise so it winds the same way as the jaw; with opposite windings the
  // nonzero fill cancels where they overlap and punches a hole in the face
  const headPath = () => {
    g.beginPath(); g.ellipse(0, -12, 88, 90, 0, 0, Math.PI * 2, true);
    g.moveTo(-70, 20); g.bezierCurveTo(-60, 76, 0, 103, 44, 101); g.quadraticCurveTo(77, 97, 85, 62); g.lineTo(89, -10); g.lineTo(60, -40); g.closePath();
  };
  g.fillStyle = shade(L, skin); headPath(); g.fill();
  const sg = g.createLinearGradient(-95, 0, 20, 0); sg.addColorStop(0, 'rgba(0,0,0,.28)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sg; headPath(); g.fill();
  // nose
  g.fillStyle = shade(L, skin); g.beginPath(); g.moveTo(83, -10); g.quadraticCurveTo(99, 14, 106, 26); g.quadraticCurveTo(100, 36, 84, 33); g.closePath(); g.fill();
  g.strokeStyle = shade(L, skinD, .9); g.lineWidth = 3; g.beginPath(); g.arc(91, 30, 5, Math.PI * .9, Math.PI * 1.9); g.stroke();
  // ear
  g.fillStyle = shade(L, skin, .95); g.beginPath(); g.ellipse(-36, 10, 13, 19, -.15, 0, 7); g.fill();
  g.strokeStyle = shade(L, skinD, .85); g.lineWidth = 3; g.beginPath(); g.arc(-35, 10, 7, -1.3, 1.6); g.stroke();
  // blush
  if (e.blush > 0) { g.fillStyle = `rgba(220,90,90,${.22 * e.blush})`; for (const [x, w] of [[20, 20], [74, 12]]) { g.beginPath(); g.ellipse(x, 28, w, 10, 0, 0, 7); g.fill(); } }
  // beard under everything else on the face
  if (c.beard) {
    g.fillStyle = shade(L, hair, 1, .92);
    g.beginPath(); g.moveTo(-58, 22); g.bezierCurveTo(-52, 80, 0, 107, 46, 105); g.quadraticCurveTo(81, 100, 87, 60); g.quadraticCurveTo(72, 74, 58, 76);
    g.quadraticCurveTo(32, 76, 22, 62); g.quadraticCurveTo(-8, 50, -36, 14); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(30, 47); g.quadraticCurveTo(58, 36, 84, 45); g.quadraticCurveTo(60, 47, 30, 53); g.closePath(); g.fill();
  }
  // eyes (near = left/bigger, far = right/narrower)
  eye(g, c, e, L, 20, -8, 17, 15, false);
  eye(g, c, e, L, 70, -8, 11, 14, true);
  // under-eye bags
  if (e.bags > 0) { g.strokeStyle = `rgba(70,30,60,${.45 * e.bags})`; g.lineWidth = 3.5; for (const [x, w] of [[20, 14], [70, 9]]) { g.beginPath(); g.moveTo(x - w, 12); g.quadraticCurveTo(x, 19, x + w, 12); g.stroke(); } }
  // brows
  g.strokeStyle = shade(L, hair, 1); g.lineWidth = c.lashes ? 6 : 8;
  const brow = (ix, ox, y) => { const iy = y + e.bin, oy = y + 2 + e.bout; g.beginPath(); g.moveTo(ix, iy); g.quadraticCurveTo((ix + ox) / 2, Math.min(iy, oy) - 6, ox, oy); g.stroke(); };
  brow(38, 0, -36); brow(60, 84, -36);
  // mouth
  mouth(g, c, e, L);
  // tear
  if (e.tear > 0) {
    const ty = 16 + 30 * Math.min(1, e.tear);
    g.fillStyle = `rgba(170,215,255,${.85 * Math.min(1, e.tear * 1.5)})`; g.beginPath(); g.moveTo(10, ty - 12); g.quadraticCurveTo(17, ty, 10, ty + 6); g.quadraticCurveTo(3, ty, 10, ty - 12); g.fill();
  }
  // front hair
  g.fillStyle = shade(L, hair);
  if (c.hairStyle === 'messy') {
    g.beginPath(); g.moveTo(-92, 12); g.bezierCurveTo(-112, -62, -60, -126, 10, -120); g.bezierCurveTo(72, -116, 104, -80, 96, -40);
    for (const [x, y] of [[74, -40], [80, -60], [54, -48], [54, -70], [28, -54], [16, -74], [-6, -60]]) g.lineTo(x, y);
    g.quadraticCurveTo(-50, -44, -56, -2); g.lineTo(-62, 26); g.lineTo(-90, 14); g.closePath(); g.fill();
    g.strokeStyle = shade(L, darker(hair, 2.2)); g.lineWidth = 2.5; g.beginPath(); g.moveTo(-40, -96); g.quadraticCurveTo(10, -110, 50, -92); g.stroke();
  } else if (c.hairStyle === 'ponytail') {
    g.beginPath(); g.moveTo(-90, 14); g.bezierCurveTo(-106, -70, -42, -120, 20, -114); g.bezierCurveTo(72, -110, 98, -72, 94, -30);
    g.quadraticCurveTo(66, -72, 16, -62); g.quadraticCurveTo(-28, -52, -52, -6); g.lineTo(-56, 52); g.lineTo(-92, 40); g.closePath(); g.fill();
    g.fillStyle = shade(L, '#b8a24a'); g.beginPath(); g.arc(-78, -66, 7, 0, 7); g.fill();
  } else if (c.hairStyle === 'curly') {
    for (let i = 0; i <= 9; i++) { const a = Math.PI * (1.02 + i * .085), r = 24 + (i % 3) * 3; g.beginPath(); g.arc(Math.cos(a) * 82, -18 + Math.sin(a) * 84, r, 0, 7); g.fill(); }
    for (const [x, y, r] of [[-30, -92, 30], [10, -100, 30], [48, -86, 26], [72, -62, 18], [54, -68, 16], [-58, -62, 26]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  } else if (c.hairStyle === 'buzz') {
    g.fillStyle = shade(L, hair, 1, .9);
    g.beginPath(); g.moveTo(-86, 6); g.bezierCurveTo(-98, -70, -40, -108, 20, -104); g.bezierCurveTo(64, -100, 88, -76, 86, -50);
    g.quadraticCurveTo(54, -64, 20, -62); g.quadraticCurveTo(-22, -58, -50, -22); g.lineTo(-56, 12); g.closePath(); g.fill();
  }
  // glasses
  if (c.glasses) {
    g.strokeStyle = shade(L, '#141414'); g.lineWidth = 4.5; g.fillStyle = 'rgba(255,255,255,.08)';
    g.beginPath(); g.roundRect(-6, -28, 52, 40, 12); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(56, -28, 30, 38, 10); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(46, -12); g.quadraticCurveTo(51, -18, 56, -12); g.moveTo(-6, -16); g.lineTo(-32, -2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(4, -20); g.lineTo(14, -24); g.stroke();
  }
}
function eye(g, c, e, L, cx, cy, w, h, far) {
  const almond = () => { g.beginPath(); g.moveTo(cx - w, cy); g.quadraticCurveTo(cx, cy - h * 1.25, cx + w, cy); g.quadraticCurveTo(cx, cy + h, cx - w, cy); };
  g.save(); almond(); g.clip();
  g.fillStyle = shade(L, '#f2efe9'); g.fillRect(cx - w - 2, cy - h * 2, w * 2 + 4, h * 4);
  const ix = cx + e.px * w * .42, iy = cy + e.py * h * .3, r = h * .62 * (far ? .92 : 1);
  g.fillStyle = shade(L, c.iris); g.beginPath(); g.arc(ix, iy, r, 0, 7); g.fill();
  g.fillStyle = '#060606'; g.beginPath(); g.arc(ix, iy, r * .5 * e.pupil, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(ix - r * .35, iy - r * .4, r * .28, 0, 7); g.fill();
  const Lc = cy - h * 1.25 + e.lid * h * 2.3, Lb = cy + h - e.low * h * 1.5;
  g.fillStyle = shade(L, c.skin, .92);
  g.beginPath(); g.moveTo(cx - w - 3, cy - h * 2); g.lineTo(cx + w + 3, cy - h * 2); g.lineTo(cx + w + 3, cy); g.lineTo(cx + w, cy); g.quadraticCurveTo(cx, Lc, cx - w, cy); g.lineTo(cx - w - 3, cy); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(cx - w - 3, cy + h * 2); g.lineTo(cx + w + 3, cy + h * 2); g.lineTo(cx + w + 3, cy); g.lineTo(cx + w, cy); g.quadraticCurveTo(cx, Lb, cx - w, cy); g.lineTo(cx - w - 3, cy); g.closePath(); g.fill();
  g.restore();
  g.strokeStyle = shade(L, '#1a1210'); g.lineWidth = c.lashes ? 4.5 : 3.4;
  g.beginPath(); g.moveTo(cx - w, cy); g.quadraticCurveTo(cx, Lc, cx + w, cy); g.stroke();
  if (c.lashes) { g.beginPath(); g.moveTo(cx + w, cy); g.lineTo(cx + w + 6, cy - 5); g.stroke(); }
  g.strokeStyle = shade(L, darker(c.skin, .7), 1, .5); g.lineWidth = 2; g.beginPath(); g.moveTo(cx - w, cy); g.quadraticCurveTo(cx, Lb, cx + w, cy); g.stroke();
}
function mouth(g, c, e, L) {
  const mx = 55, my = 58, lx = mx - 22 * e.mw, rx = mx + 14 * e.mw, cyy = my - e.mc * 12, mid = my + e.mc * 7;
  const lip = shade(L, darker(c.skin, .62));
  if (e.mo > .02) {
    g.fillStyle = shade(L, '#3b1519'); g.beginPath(); g.moveTo(lx, cyy); g.quadraticCurveTo(mx, mid - 2, rx, cyy); g.quadraticCurveTo(mx, mid + e.mo * 34, lx, cyy); g.fill();
    if (e.mc > .3) { g.fillStyle = shade(L, '#ece6dc'); g.beginPath(); g.moveTo(lx + 4, cyy + 1); g.quadraticCurveTo(mx, mid + 2, rx - 3, cyy + 1); g.quadraticCurveTo(mx, mid + 6, lx + 4, cyy + 1); g.fill(); }
  }
  g.strokeStyle = lip; g.lineWidth = 4; g.beginPath(); g.moveTo(lx, cyy); g.quadraticCurveTo(mx, mid, rx, cyy); g.stroke();
  g.strokeStyle = shade(L, darker(c.skin, .75), 1, .5); g.lineWidth = 2.5; g.beginPath(); g.moveTo(mx - 8, my + 15 + e.mo * 22); g.quadraticCurveTo(mx, my + 19 + e.mo * 22, mx + 7, my + 15 + e.mo * 22); g.stroke();
}

// ---------- body (profile, faces right) on the pose rig ----------
function rigJoints(p, FLOOR) {
  const up = (a, L) => [Math.sin(a) * L, -Math.cos(a) * L], dn = (a, L) => [Math.sin(a) * L, Math.cos(a) * L];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const hip = [p.x, p.y], sh = add(hip, up(p.t, 118)), nk = add(sh, up(p.h * .5 + p.t * .5, 16)), hd = add(nk, up(p.h, 30));
  const J = { hip, sh, nk, hd, h: p.h, t: p.t };
  for (const s of ['n', 'f']) {
    J[s + 'el'] = add(sh, dn(p[s + 'ua'], 60)); J[s + 'ha'] = add(J[s + 'el'], dn(p[s + 'fa'], 56));
    J[s + 'kn'] = add(hip, dn(p[s + 'th'], 82));
    let shin = p[s + 'sh'];
    if (p.ground) { const dy = FLOOR - 10 - J[s + 'kn'][1]; if (dy < 80) shin = Math.min(-Math.acos(Math.max(-1, Math.min(1, dy / 80))) * (s === 'f' ? 1.05 : 1), p[s + 'sh']); }
    J[s + 'ft'] = add(J[s + 'kn'], dn(shin, 80));
  }
  return J;
}
function _limb(g, pts, w, col) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) g.lineTo(...q); g.stroke(); }
function _torso(g, J, w, fill) {
  const a = Math.atan2(J.sh[0] - J.hip[0], -(J.sh[1] - J.hip[1]));
  g.save(); g.translate(...J.hip); g.rotate(a); g.fillStyle = fill; g.beginPath(); g.roundRect(-w / 2, -126, w, 142, [24, 28, 18, 18]); g.fill(); g.restore();
  return a;
}
// silhouette pass used for rim light
function drawRim(g, c, J, col, grow, ox, oy) {
  g.save(); g.translate(ox, oy); g.lineCap = g.lineJoin = 'round';
  _limb(g, [J.hip, J.fkn, J.fft], 34 + grow, col); _limb(g, [J.sh, J.fel, J.fha], 26 + grow, col);
  _torso(g, J, 66 + grow, col); _limb(g, [J.sh, J.nk], 20 + grow, col);
  g.fillStyle = col; g.beginPath(); g.arc(J.hd[0], J.hd[1] - 3, 30 + grow / 2, 0, 7); g.fill();
  _limb(g, [J.hip, J.nkn, J.nft], 34 + grow, col); _limb(g, [J.sh, J.nel, J.nha], 26 + grow, col);
  g.restore();
}
function drawBody(g, c, J, e, L, opts = {}) {
  g.lineCap = g.lineJoin = 'round';
  const tee = c.topStyle === 'tee';
  const shoe = (ft, kn, k) => { const a = Math.atan2(ft[1] - kn[1], ft[0] - kn[0]) - Math.PI / 2; g.save(); g.translate(...ft); g.rotate(a * .3); g.fillStyle = shade(L, c.shoes, k); g.beginPath(); g.roundRect(-14, -8, 38, 16, [8, 10, 5, 5]); g.fill(); g.fillStyle = shade(L, '#f4f1ea', k * .8); g.fillRect(-14, 4, 38, 4); g.restore(); };
  const arm = (s, k) => {
    _limb(g, [J.sh, J[s + 'el']], 26, shade(L, c.top, k));
    _limb(g, [J[s + 'el'], J[s + 'ha']], tee ? 19 : 23, shade(L, tee ? c.skin : c.top, k));
    if (!tee) { g.fillStyle = shade(L, darker(c.top, .8), k); g.beginPath(); g.arc(...J[s + 'ha'].map((v, i) => v - (J[s + 'ha'][i] - J[s + 'el'][i]) * .12), 12.5, 0, 7); g.fill(); }
    g.fillStyle = shade(L, c.skin, k); g.beginPath(); g.arc(...J[s + 'ha'], 10.5, 0, 7); g.fill();
  };
  // far side
  if (!opts.noLegs) { _limb(g, [J.hip, J.fkn, J.fft], 32, shade(L, c.pants, .72)); shoe(J.fft, J.fkn, .72); }
  arm('f', .72);
  // torso + clothing details
  const a = _torso(g, J, 66, shade(L, c.top));
  g.save(); g.translate(...J.hip); g.rotate(a);
  const det = shade(L, darker(c.top, .72));
  if (c.topStyle === 'hoodie') {
    g.fillStyle = det; g.beginPath(); g.roundRect(2, -52, 30, 34, 8); g.fill();
    g.strokeStyle = shade(L, '#ddd8cf'); g.lineWidth = 2.5; g.beginPath(); g.moveTo(24, -116); g.lineTo(26, -86); g.stroke();
    g.fillStyle = shade(L, darker(c.top, .85)); g.beginPath(); g.ellipse(-16, -122, 28, 17, -.3, 0, 7); g.fill();
  } else if (c.topStyle === 'sweater') {
    g.strokeStyle = det; g.lineWidth = 3; for (let x = -26; x <= 26; x += 7) { g.beginPath(); g.moveTo(x, 2); g.lineTo(x, 14); g.stroke(); }
    g.fillStyle = det; g.beginPath(); g.ellipse(4, -124, 22, 9, 0, 0, 7); g.fill();
  } else if (c.topStyle === 'tee') {
    g.fillStyle = shade(L, '#c9a227'); g.beginPath(); g.arc(14, -78, 8, 0, 7); g.fill();
  } else if (c.topStyle === 'jacket') {
    g.fillStyle = shade(L, '#d9d4c8'); g.fillRect(20, -122, 12, 70);
    g.strokeStyle = det; g.lineWidth = 3; g.beginPath(); g.moveTo(20, -118); g.lineTo(20, 10); g.stroke();
    g.fillStyle = det; g.beginPath(); g.moveTo(-6, -128); g.lineTo(30, -126); g.lineTo(18, -104); g.closePath(); g.fill();
    g.fillRect(-2, -40, 22, 4);
  }
  g.restore();
  // neck + head
  _limb(g, [J.sh, J.nk], 19, shade(L, c.skin, .85));
  g.save(); g.translate(...J.hd); g.rotate(J.h * .9); g.scale(.33, .33); drawHead(g, c, e, L); g.restore();
  // near side
  if (!opts.noLegs) { _limb(g, [J.hip, J.nkn], 34, shade(L, c.pants)); _limb(g, [J.nkn, J.nft], 30, shade(L, c.pants)); shoe(J.nft, J.nkn, 1); }
  if (!opts.noNearArm) arm('n', 1);
}
function drawCharacter(g, c, pose, e, L, FLOOR, opts = {}) {
  const J = rigJoints(pose, FLOOR);
  if (L.rims) for (const r of L.rims) drawRim(g, c, J, r.col, 3, r.ox, r.oy);
  drawBody(g, c, J, e, L, opts);
  return J;
}
