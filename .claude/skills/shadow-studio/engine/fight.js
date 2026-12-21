// Act IV-B, "The lure": nine beats drawn with the same Kit / Later rig, lighting and props as the rest of the film.
const FF = 600;   // arena floor
const DARKV = { skin: '#1a1218', hood: '#1a1218', pants: '#1a1218' };
// the red void, shared by every fight beat; heat 0..1.4, peace 0..1 turns it gold
function voidBG(g, T, heat = 1, peace = 0) {
  const sky = g.createLinearGradient(0, -700, 0, FF); sky.addColorStop(0, mix('#140406', '#3a3440', peace)); sky.addColorStop(1, mix(heat > 1 ? '#6a0e0c' : '#4a0c0c', '#c8a070', peace));
  g.fillStyle = sky; g.fillRect(-1600, -1400, 4500, 2200);
  g.fillStyle = `rgba(0,0,0,${.35 * (1 - peace)})`; for (let i = 0; i < 7; i++) { const a = T * .05 * heat + i; g.beginPath(); g.ellipse(640 + Math.cos(a) * 700, -100 + Math.sin(a * 1.3) * 200, 420, 70, a * .2, 0, 7); g.fill(); }
  for (let i = 0; i < 9; i++) { const x = -300 + i * 230 + Math.sin(T * .3 + i) * 20, y = -80 + hash(i) * 400 + Math.sin(T * .7 + i * 2) * 14, s = 20 + hash(i * 3) * 40; g.fillStyle = mix('#1a0808', '#5a4a48', peace); g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * .3, y - s * .7); g.lineTo(x + s, y - s * .2); g.lineTo(x + s * .4, y + s * .6); g.closePath(); g.fill(); }
  g.fillStyle = mix('#120606', '#4a4038', peace); g.fillRect(-1600, FF, 4500, 800);
  g.strokeStyle = `rgba(255,${80 + 120 * peace | 0},40,${.55 * heat * (1 - peace * .6)})`; g.lineWidth = 3;
  for (let i = 0; i < 16; i++) { let x = -600 + i * 170, y = FF + 10; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += 40 + hash(i * 7 + k) * 60; y += 20 + hash(i * 3 + k) * 40; g.lineTo(x, y); } g.stroke(); }
  embers(g, T, 640, FF, 2400, 70, .8 * heat * (1 - peace) + .3, 60);
}
const giant = (g, x, S, J, st, o = {}) => at(g, x, FF + (o.sink || 0), S, -1, () => later(g, J, st));
const shakeOf = (lt, hits, amp = 15, d = 6) => hits.reduce((s, h) => s + (lt > h ? amp * Math.exp(-(lt - h) * d) : 0), 0);
function kitAt(g, x, y, s, E, J, dir = 1) { return at(g, x, y, s, dir, () => kit(g, KIT, E, J)); }
function cracksOn(g, x, S, lvl) {   // glowing cracks on the giant, in its mirrored frame
  g.save(); g.translate(x, FF); g.scale(-S, S); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  CRACKS.slice(0, Math.floor(lvl * 5)).forEach(c => { g.strokeStyle = 'rgba(255,170,80,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(...c[0]); for (const p of c.slice(1)) g.lineTo(...p); g.stroke(); g.strokeStyle = 'rgba(255,240,200,.95)'; g.lineWidth = 1.2; g.stroke(); });
  g.restore();
}

// 17. the void opens: high wide on a tiny Kit, then over his shoulder as Later towers
SHOTS.voidopen = (g, lt, T) => {
  const ph = lt < 2.6 ? 0 : lt < 4.4 ? 1 : 2, ots = ph === 2, rise = ss(.4, 3.2, lt), S = lerp(.6, 3.1, rise);
  g.save();
  applyCam(g, ph === 2 ? camAt(lt - 4.4, [[0, 700, 250, .74, .02], [1.6, 720, 240, .8, .01]]) : ph === 1 ? camAt(lt - 2.6, [[0, 608, 384, 2.9, 0], [1.8, 608, 380, 3.1, 0]]) : camAt(lt, [[0, 640, 200, .55, 0], [2.6, 640, 230, .6, 0]]), lt > 2.4 && lt < 3.0 ? 6 : 0, T);
  voidBG(g, T, .9);
  g.save(); g.beginPath(); g.rect(-2000, -2000, 5000, 2000 + FF); g.clip();
  giant(g, 860, S, { ...POSE.stand(lt), tilt: .1 }, { smile: .4 + rise * .5, lid: ss(2.4, 3, lt) > 0 ? .35 : 1 }, { sink: (1 - rise) * 250 * S });
  g.restore();
  glow(g, 860 - 12 * S, FF - 222 * S, 70 * S, VGLOW, .3 * ss(2.4, 3, lt));
  if (ots) kitAt(g, 470, 800, 2.6, EXPR.neutral, { ...POSE.ready(lt), back: true });
  else if (ph === 1) { kitAt(g, 600, FF, 1, { ...ex('shocked', 'determined', ss(3.3, 4.2, lt)), gx: .75, gy: -.5 }, POSE.ready(lt)); glow(g, 700, 360, 190, VGLOW, .32); }   // his face: shock turning to resolve, lit red by what towers over him
  else kitAt(g, 600, FF, 1, ex('neutral', 'shocked', ss(1.2, 2.2, lt)), POSE.ready(lt));
  g.restore(); tint(g, '#ff2a1a', .12, 'soft-light'); vign(g, .82);
};

// 18. lure 1: the bed. A warm vision; Later is the blanket. Kit drifts, then snaps out and the vision tears.
function bedVision(g, lt, T, kitE, kx, withKit = true) {
  const sky = g.createLinearGradient(0, -200, 0, 720); sky.addColorStop(0, '#5a3a2a'); sky.addColorStop(1, '#d09060'); g.fillStyle = sky; g.fillRect(-600, -600, 2500, 1500);
  for (let i = 0; i < 18; i++) { const x = (hash(i) * 1600 - 200 + Math.sin(T * .3 + i) * 20), y = hash(i * 3) * 600, r = 20 + hash(i * 5) * 50; glow(g, x, y, r, '255,220,160', .18); }
  g.fillStyle = '#3a2620'; g.fillRect(-600, FF, 2500, 400);
  g.fillStyle = '#4a2e28'; g.strokeStyle = '#7a5040'; g.lineWidth = 3; g.beginPath(); g.roundRect(600, FF - 240, 26, 240, 9); g.fill(); g.stroke();
  g.fillStyle = '#5a3a40'; g.beginPath(); g.roundRect(600, FF - 120, 520, 70, 14); g.fill(); g.stroke();
  g.fillStyle = '#f0e0c8'; g.beginPath(); g.roundRect(640, FF - 170, 150, 44, 20); g.fill();
  // the blanket turned down, waiting
  const bl = g.createLinearGradient(0, FF - 150, 0, FF - 60); bl.addColorStop(0, '#6a5a90'); bl.addColorStop(1, '#3e3460'); g.fillStyle = bl;
  g.beginPath(); g.moveTo(820, FF - 64); g.lineTo(820, FF - 130); g.quadraticCurveTo(960, FF - 146, 1112, FF - 128); g.lineTo(1112, FF - 64); g.closePath(); g.fill();
  g.fillStyle = '#e8d8c0'; g.beginPath(); g.moveTo(820, FF - 130); g.lineTo(880, FF - 136); g.lineTo(850, FF - 100); g.closePath(); g.fill();
  // Later stands on the far side of the bed, facing Kit, pointing down at the turned-back blanket: lie down here
  const beck = Math.max(0, Math.sin(T * 2.4)) * 8;
  at(g, 1185, FF, 1.1, -1, () => later(g, { ...POSE.stand(lt), lean: .12, tilt: .1, hands: [[48, -120 + beck], [-26, -92]], elbow: [1, -1] }, { smile: .75, lid: .45, gx: .7 }));
  glow(g, 760, FF - 160, 300, '255,210,150', .25);
  if (withKit) kitAt(g, kx, FF, 1.1, kitE, POSE.stand(lt));
}
SHOTS.lurebed = (g, lt, T) => {
  const snap = 7.0, kx = lerp(380, 440, ss(3.8, 6.2, lt));
  const kitE = lt < snap ? { ...ex('neutral', 'tired', ss(1, 5, lt)), lid: lerp(.2, .82, ss(1, 6.2, lt)), gx: .7 } : EXPR.determined;
  const scene = (withKit = true) => { g.save(); applyCam(g, lt < snap ? camAt(lt, [[0, 790, 380, 1.0, -.07], [7, 770, 390, 1.12, -.05]]) : [770, 390, 1.12, 0]); bedVision(g, lt, T, kitE, kx, withKit); g.restore(); };
  const tk = ss(snap + .3, snap + 1.6, lt);
  if (tk <= 0) { scene(); g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,200,140,.35)'; g.fillRect(0, 0, W, H); g.restore(); if (lt > snap - .1 && lt < snap + .25) { g.fillStyle = `rgba(255,255,255,${.5 * (1 - Math.abs(lt - snap) * 5)})`; g.fillRect(0, 0, W, H); } vign(g, .7); return; }
  // the tear: the vision splits along a jagged seam, revealing the red void behind it
  g.save(); applyCam(g, [640, 330, .7, 0]); voidBG(g, T, 1); g.restore();
  const jag = []; for (let y = -20; y <= 740; y += 40) jag.push([640 + (hash(y) - .5) * 60, y]);
  for (const sd of [-1, 1]) {
    g.save(); g.beginPath(); g.moveTo(sd < 0 ? -50 : 1330, -20); for (const p of jag) g.lineTo(...p); g.lineTo(sd < 0 ? -50 : 1330, 740); g.closePath(); g.clip();
    g.translate(sd * tk * 520, tk * 60); g.rotate(sd * tk * .12); scene(false); g.restore();   // Kit stays whole in the middle, not in the torn halves
  }
  g.save(); g.globalCompositeOperation = 'lighter'; for (const sd of [-1, 1]) { g.strokeStyle = `rgba(255,190,110,${1 - tk})`; g.lineWidth = 6; g.beginPath(); jag.forEach((p, i) => i ? g.lineTo(p[0] + sd * tk * 520, p[1] + tk * 60) : g.moveTo(p[0] + sd * tk * 520, p[1] + tk * 60)); g.stroke(); } g.restore();
  kitAt(g, 640, FF * .7 + 180, .77, EXPR.determined, POSE.ready(lt));
  vign(g, .8);
};

// 19. lure 2: the feed. Phones orbit him; his reaching hand becomes a fist; every screen cracks.
function phone(g, x, y, s, k, i, T, crack) {
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = .55 + .45 * k;
  g.fillStyle = '#121320'; g.beginPath(); g.roundRect(-34, -62, 68, 124, 10); g.fill(); g.strokeStyle = '#3a3c54'; g.lineWidth = 2; g.stroke();
  const cols = ['#e98a6a', '#7aa8e8', '#c48ae8', '#6ac8a0', '#e8c46a'];
  g.fillStyle = '#e8ecf6'; g.fillRect(-29, -56, 58, 112);
  for (let r = 0; r < 3; r++) { g.fillStyle = cols[(i + r + Math.floor(T * 2)) % 5]; g.beginPath(); g.roundRect(-25, -52 + r * 36, 50, 30, 5); g.fill(); }
  g.fillStyle = '#e8506a'; g.beginPath(); g.arc(18, 44, 6, 0, 7); g.fill();
  if (crack > 0) { g.strokeStyle = `rgba(255,255,255,${.9 * crack})`; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -10); for (let j = 0; j < 6; j++) { const a = j * 1.05 + i; g.moveTo(-6, -10); g.lineTo(-6 + Math.cos(a) * 40, -10 + Math.sin(a) * 60); } g.stroke(); g.fillStyle = `rgba(0,0,0,${.55 * crack})`; g.fillRect(-29, -56, 58, 112); }
  g.restore();
  if (crack < .5) glow(g, x, y, 90 * s, '170,210,255', .2 * k);
}
SHOTS.lurefeed = (g, lt, T) => {
  const fist = 6.6, crackT = 7.4, crack = ss(crackT, crackT + .3, lt), kx = 640;
  const cam = camAt(lt, [[0, 640, 380, 1.0, 0], [6.5, 640, 390, 1.12, 0], [6.62, 706, 410, 2.5, 0], [7.35, 706, 410, 2.7, 0], [7.5, 640, 380, 1.02, 0], [10, 640, 380, 1.08, 0]]);
  g.save(); applyCam(g, cam, crack > 0 && lt < crackT + .6 ? 8 : 0, T);
  g.fillStyle = '#0a0d1e'; g.fillRect(-600, -600, 2500, 1500); glow(g, 640, 520, 700, '120,150,255', .12);
  g.fillStyle = '#080a16'; g.fillRect(-600, FF, 2500, 400); g.fillStyle = 'rgba(140,170,255,.08)'; g.beginPath(); g.ellipse(640, FF + 10, 420, 40, 0, 0, 7); g.fill();
  g.globalAlpha = .55; giant(g, 980, 2.6, POSE.stand(lt), { smile: .8, lid: .45 }); g.globalAlpha = 1;
  const ring = [...Array(16).keys()].map(i => { const a = i / 16 * 6.283 + lt * .55, d = Math.sin(a); return { i, x: kx + Math.cos(a) * 360, y: 420 + d * 70 - 40 * Math.cos(a * 2), d, s: .75 + .35 * (d + 1) / 2 }; });
  const fall = ss(crackT + .5, crackT + 2.2, lt);
  ring.filter(p => p.d < 0).forEach(p => phone(g, p.x, p.y + fall * 160, p.s * (1 - fall * .3), (p.d + 1) / 2, p.i, T, crack));
  const reach = ss(2.8, 6.4, lt), J = lt < fist ? { ...POSE.stand(lt), hands: [[30 + reach * 60, -86 - reach * 70], [-30, -86]], elbow: [1, -1] } : { ...POSE.ready(lt), hands: [[60, -170], [24, -140]] };
  kitAt(g, kx, FF, 1.1, lt < fist ? { ...ex('zoned', 'tired', reach), gx: .8, gy: .1 } : EXPR.fierce, J);
  if (lt > fist) glow(g, kx + 66, FF - 187, 90, '255,210,130', .55 * (1 - ss(fist + 1, fist + 3, lt)) + .2);
  ring.filter(p => p.d >= 0).forEach(p => phone(g, p.x, p.y + fall * 160, p.s * (1 - fall * .3), (p.d + 1) / 2, p.i, T, crack));
  g.restore(); tint(g, '#5070ff', .1, 'soft-light'); vign(g, .82);
};

// 20. lure 3: the doubt. Failed tests storm around him, silhouettes laugh; he doubles over on his feet, head in his hands, straightens, the papers burn.
const BOWED = { hipY: -60, lean: .3, tilt: .5, feet: [[14, -6], [-14, -6]], hands: [[30, -178], [12, -172]], elbow: [1, 1], knee: [-1, -1] };
SHOTS.luredoubt = (g, lt, T) => {
  const up = ss(4.6, 6.8, lt), burn = ss(7.0, 8.2, lt), kx = 600;
  const cam = camAt(lt, [[0, 640, 250, .82, .05], [4.6, 630, 280, .9, .05], [6.8, 610, 470, 1.45, -.04], [10, 610, 460, 1.5, -.035]]);
  g.save(); applyCam(g, cam);
  voidBG(g, T, .8);
  giant(g, 1000, 2.4, { ...POSE.stand(lt), tilt: .25, lean: .15 }, { smile: 1 - burn * .6, lid: .4, mo: .25 * (1 - burn) });
  glow(g, 990, FF - 222 * 2.4, 100, VGLOW, .25);
  for (let i = 0; i < 9; i++) {
    const x = 120 + i * 130, bob = Math.abs(Math.sin(T * 7 + i)) * 6 * (1 - burn), r = at(g, x, FF, .85, i % 2 ? -1 : 1, () => kit(g, DARKV, { ...EXPR.neutral, mc: .9, mo: .6, lid: .5 }, { ...POSE.stand(T + i), bob: -bob }));
    const hxw = x + r.head[0] * .85 * (i % 2 ? -1 : 1), hy = FF + (r.head[1] - bob) * .85;
    g.strokeStyle = `rgba(255,70,55,${.85 * (1 - burn)})`; g.lineWidth = 4; g.beginPath(); g.arc(hxw + (i % 2 ? -5 : 5), hy + 12, 11, .15 * Math.PI, .85 * Math.PI); g.stroke();
  }
  const pose = lerpJ(BOWED, POSE.stand(lt), up);
  kitAt(g, kx, FF, 1.15, up < .5 ? ex('sad', 'hollow', ss(0, 3, lt)) : ex('determined', 'fierce', burn), pose);
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39 + lt * (1.2 + hash(i) * .8), R = 140 + hash(i * 3) * 380, x = kx + Math.cos(a) * R, y = 330 + Math.sin(a * 1.3) * (90 + hash(i * 5) * 120) - lt * 4;
    const al = 1 - ss(.4, 1, burn + hash(i) * .3);
    if (al <= 0) continue;
    g.save(); g.translate(x, y); g.rotate(a * 1.7); g.globalAlpha = al;
    g.fillStyle = mix('#efe9dc', '#ff8a3a', clamp(burn * 2 - hash(i) * .4)); g.fillRect(-16, -20, 32, 40);
    g.fillStyle = '#d6382a'; g.font = '700 26px Gaegu'; g.textAlign = 'center'; g.fillText(STORY.test.grade, 0, 9); g.restore();
  }
  if (burn > 0) embers(g, T, kx, 420, 900, 120, burn, 30);
  g.restore(); tint(g, '#ff2a1a', .1, 'soft-light'); vign(g, .85);
};

// 21. lure 4: the mirror. Later at Kit's size, face to face, offering its hand.
SHOTS.luremirror = (g, lt, T) => {
  const kx = lerp(530, 488, ss(6.6, 7.6, lt)), lx = 750, s = 1.15, hy = FF - 222 * s;
  const cam = camAt(lt, [[0, 640, 400, 1.18, 0], [3.0, 640, 400, 1.24, 0], [3.2, lx - 10, hy, 3.0, 0], [5.0, lx - 10, hy, 3.15, 0], [5.2, kx + 12, hy, 3.0, 0], [6.6, kx + 12, hy, 3.15, 0], [6.8, 630, 400, 1.18, 0]]);
  g.save(); applyCam(g, cam);
  g.fillStyle = '#060509'; g.fillRect(-600, -600, 2500, 1500); g.fillStyle = '#0b0a10'; g.fillRect(-600, FF, 2500, 400);
  beam(g, [[600, -200], [680, -200], [900, FF], [380, FF]], '190,200,255', .13, .05, [640, -200], [640, FF]);
  g.fillStyle = 'rgba(190,200,255,.1)'; g.beginPath(); g.ellipse(640, FF + 4, 260, 26, 0, 0, 7); g.fill();
  at(g, lx, FF, s, -1, () => later(g, { ...POSE.stand(lt), hands: [[48 + Math.sin(T * 2) * 3, -122], [-28, -88]], elbow: [1, -1] }, { smile: .5, lid: .42, gx: .7 }));
  glow(g, lx - 14, hy, 40, VGLOW, .25);
  kitAt(g, kx, FF, s, ex('hollow', 'determined', ss(4.8, 6, lt)), POSE.stand(lt));
  g.restore(); vign(g, .9);
};

// 22. the rage: crash out to the giant, the swipe and roll, tendrils from above, the slam, the leap across rocks
SHOTS.rage = (g, lt, T) => {
  const S = lerp(1, 3.2, eout(lt / .8)), LX = 900;
  if (lt >= 4 && lt < 7) {                       // top-down through the tendrils
    const u = lt - 4, path0 = [[180, 600], [380, 380], [600, 520], [820, 300], [1080, 420]], sg0 = clamp(u / 3) * 4, si0 = Math.min(3, Math.floor(sg0)), kp0 = [lerp(path0[si0][0], path0[si0 + 1][0], eio(sg0 - si0)), lerp(path0[si0][1], path0[si0 + 1][1], eio(sg0 - si0))];
    g.save(); applyCam(g, [lerp(640, kp0[0], .7), lerp(360, kp0[1], .7), 1.6, .03]);   // tight top-down that follows him through the tendrils
    g.fillStyle = '#1a0606'; g.fillRect(-300, -300, 1900, 1400);
    g.strokeStyle = 'rgba(255,90,40,.45)'; g.lineWidth = 3; for (let i = 0; i < 18; i++) { let x = hash(i) * 1300, y = hash(i * 2) * 720; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (hash(i * 9 + k) - .5) * 160; y += (hash(i * 5 + k) - .5) * 160; g.lineTo(x, y); } g.stroke(); }
    const path = [[180, 600], [380, 380], [600, 520], [820, 300], [1080, 420]], seg = clamp(u / 3) * (path.length - 1), si = Math.min(path.length - 2, Math.floor(seg)), sk = eio(seg - si);
    const kp = [lerp(path[si][0], path[si + 1][0], sk), lerp(path[si][1], path[si + 1][1], sk)];
    [[300, 520, 0], [480, 280, .4], [720, 440, .9], [900, 200, 1.4], [980, 560, 1.9], [560, 640, 2.3]].forEach(([x, y, t0]) => {
      const k = ss(t0, t0 + .35, u); if (k <= 0) return;
      glow(g, x, y, 90 * k, VGLOW, .35); g.fillStyle = '#06050a'; g.beginPath(); g.arc(x, y, 46 * k, 0, 7); g.fill();
      g.strokeStyle = '#06050a'; g.lineWidth = 16; g.lineCap = 'round'; for (let j = 0; j < 5; j++) { const a = j * 1.26 + t0; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .6) * 60 * k, y + Math.sin(a + .6) * 60 * k, x + Math.cos(a) * 110 * k, y + Math.sin(a) * 110 * k); g.stroke(); }
    });
    g.save(); g.translate(...kp); const dirA = Math.atan2(path[si + 1][1] - path[si][1], path[si + 1][0] - path[si][0]); g.rotate(dirA + Math.PI / 2);
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(6, 8, 50, 40, 0, 0, 7); g.fill();
    g.fillStyle = rgba(KIT.hood, .9); g.beginPath(); g.ellipse(0, 6, 54, 30, 0, 0, 7); g.fill(); g.strokeStyle = rgba(KIT.hood, .4); g.lineWidth = 3; g.stroke();
    const sw = Math.sin(u * 12) * 14; g.fillStyle = KIT.skin; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * 54, 6 - sw * sd, 12, 0, 7); g.fill(); }
    g.fillStyle = KIT.skin; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.strokeStyle = rgba(KIT.skin, .42); g.stroke(); g.restore();
    g.restore(); vign(g, .85); return;
  }
  const hits = [.6, 7.6];
  g.save();
  const cam = lt < 1.6 ? camAt(lt, [[0, 900, 260, 2.1, 0], [.9, 700, 280, .64, 0], [1.6, 690, 280, .64, 0]])
    : lt < 4 ? camAt(lt - 1.6, [[0, 520, 440, 1.05, .05], [2.4, 560, 440, 1.1, .05]])
    : lt < 9.5 ? camAt(lt - 7, [[0, 680, 270, .66, 0], [2.5, 680, 280, .7, 0]])
    : camAt(lt - 9.5, [[0, 520, 380, .9, -.02], [2.5, 980, 340, .9, -.02]]);
  applyCam(g, cam, shakeOf(lt, hits, 16, 4) + (lt < 1.6 && lt > .5 ? 6 : 0), T);
  voidBG(g, T, 1.35);
  let J = { ...POSE.stand(lt), lean: .1 }, kx = 380, ky = FF, kE = EXPR.fierce, kJ = POSE.ready(lt), roll = 0;
  if (lt >= 1.6 && lt < 4) { const sw = ss(1.8, 3.0, lt); J = { ...J, lean: lerp(.05, .75, sw), hands: [[lerp(20, 60, sw), lerp(-210, -110, sw)], [-30, -90]], elbow: [1, -1] }; const r = ss(2.2, 3.0, lt); kx = lerp(400, 560, r); roll = r; }
  if (lt >= 7 && lt < 9.5) { const sl = ss(7.2, 7.6, lt) * (1 - ss(8.4, 9.2, lt)); J = { ...J, lean: 1.05 * sl + .1, hands: [[lerp(50, 110, sl), lerp(-150, -40, sl)], [-30, -90]], elbow: [1, 1] }; kx = lerp(600, 420, ss(7.6, 8.1, lt)); kJ = lt > 7.6 && lt < 8.4 ? { ...POSE.ready(lt), hipY: -40, lean: .5 } : POSE.ready(lt); }
  if (lt >= 9.5) {
    const rocks = [[420, 520], [640, 450], [860, 400], [1080, 460]], u = clamp((lt - 9.5) / 2.3) * 3, i = Math.min(2, Math.floor(u)), k = u - i;
    rocks.forEach(([x, y]) => { g.fillStyle = '#2a1010'; g.beginPath(); g.moveTo(x - 110, y); g.lineTo(x + 110, y); g.lineTo(x + 70, y + 80); g.lineTo(x - 50, y + 95); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,90,40,.5)'; g.lineWidth = 2; g.stroke(); });
    kx = lerp(rocks[i][0], rocks[i + 1][0], k); ky = lerp(rocks[i][1], rocks[i + 1][1], k) - Math.sin(k * Math.PI) * 120; kJ = k > .15 && k < .85 ? POSE.run(lt) : POSE.ready(lt);
  }
  giant(g, LX, S, J, { smile: .9, lid: .3, mo: lt > .4 && lt < 1.8 ? .7 : 0, gx: .6 });
  glow(g, LX - 12 * S, FF - 222 * S, 80 * S, VGLOW, .35);
  if (lt >= 7.6 && lt < 8.6) { const u = (lt - 7.6) / 1; g.strokeStyle = `rgba(255,200,140,${1 - u})`; g.lineWidth = 10 * (1 - u) + 2; g.beginPath(); g.ellipse(560, FF + 6, 60 + u * 700, 12 + u * 60, 0, 0, 7); g.stroke(); embers(g, T, 560, FF, 600, 60, 1 - u, 20); }
  if (roll > 0 && roll < 1) { g.save(); g.translate(kx, FF - 60); g.rotate(roll * 6.283); g.translate(0, 60); at(g, 0, 0, .9, 1, () => kit(g, KIT, kE, { ...POSE.ready(lt), hipY: -40, lean: .9 })); g.restore(); }
  else kitAt(g, kx, ky, 1.0, kE, kJ);
  g.restore(); tint(g, '#ff2a1a', .16, 'soft-light'); vign(g, .82);
};

// 23. gathering: he lands; the light pulls into one fist; Later lunges toward us; his eyes
SHOTS.gather = (g, lt, T) => {
  const pulse = 1 + .03 * Math.sin(T * 6);
  if (lt < 1.2) {
    g.save(); applyCam(g, [640, 330, .78, 0], lt > .5 && lt < .9 ? 8 : 0, T); voidBG(g, T, 1.1);
    giant(g, 920, 3.2, { ...POSE.stand(lt), lean: .15 }, { smile: .9, lid: .35 });
    const k = ss(0, .55, lt); kitAt(g, 560, lerp(380, FF, k), 1.05, EXPR.fierce, k < 1 ? POSE.run(lt) : { ...POSE.ready(lt), hipY: -46 });
    g.restore(); vign(g, .8); return;
  }
  if (lt < 4.2) {                                // macro: the fist gathering light
    const u = lt - 1.2, k = ss(0, 3, u);
    g.fillStyle = '#120406'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) glow(g, hash(i) * W, hash(i * 3) * H, 40 + hash(i * 5) * 60, '230,60,40', .12);
    glow(g, 700, 380, 520 * k * pulse, '255,200,120', .55 * k);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) { const a = i * 2.4, r = (1 - ((u * .6 + hash(i)) % 1)) * 520; g.strokeStyle = `rgba(255,220,150,${.7 * (1 - r / 520)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(700 + Math.cos(a) * r, 380 + Math.sin(a) * r); g.lineTo(700 + Math.cos(a) * (r + 24), 380 + Math.sin(a) * (r + 24)); g.stroke(); }
    g.restore();
    g.save(); g.translate(640, 390); g.scale(1.9 + u * .04, 1.9 + u * .04);
    g.fillStyle = rgba(KIT.hood, 1.1); g.strokeStyle = rgba(KIT.hood, .35); g.lineWidth = 3; g.beginPath(); g.roundRect(-260, -40, 210, 80, 26); g.fill(); g.stroke();
    g.strokeStyle = rgba(KIT.hood, .6); g.beginPath(); g.moveTo(-70, -38); g.lineTo(-70, 38); g.stroke();
    g.fillStyle = mix(KIT.skin, '#fff3d0', k); g.strokeStyle = rgba(KIT.skin, .42); g.beginPath(); g.ellipse(14, 0, 66, 56, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = rgba(KIT.skin, .5); g.lineWidth = 3; for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(40, -30 + j * 22); g.lineTo(76, -26 + j * 22); g.stroke(); }
    g.restore();
    vign(g, .85); return;
  }
  if (lt < 7) {                                  // POV from behind Kit: Later lunges at us
    const u = lt - 4.2, k = eio(u / 2.8);
    g.save(); applyCam(g, [640, 330, 1, 0]); voidBG(g, T, 1.2); g.restore();
    at(g, 700, 900 + lerp(260, 0, k), lerp(3.6, 5.2, k), -1, () => later(g, { hipY: -62, lean: .35, feet: [[16, -6], [-16, -6]], hands: [[54, -148], [40, -114]], elbow: [1, 1], tilt: .2 }, { smile: .2, lid: .2, mo: .5, gx: .3 }));
    glow(g, 660, 900 + lerp(260, 0, k) - 222 * lerp(3.6, 5.2, k), 160, VGLOW, .35);
    glow(g, 360, 600, 380 * pulse, '255,200,120', .45);
    kitAt(g, 360, 900, 2.8, EXPR.fierce, { ...POSE.ready(lt), back: true, glow: 1.4 });
    vign(g, .82); return;
  }
  const u = lt - 7;                              // extreme close-up: his eyes
  g.fillStyle = '#100406'; g.fillRect(0, 0, W, H);
  glow(g, 640, 600, 600, '255,190,110', .35 * pulse);
  at(g, 640 + Math.sin(u) * 4, 330, lerp(8.8, 9.8, u / 3), 1, () => head(g, KIT, { ...EXPR.fierce, mo: 0, sweat: 0, gx: .1, gy: 0 }, { fx: 0 }));
  tint(g, '#ff9a40', .14, 'soft-light'); vign(g, .9);
};

// 24. one blow, one continuous motion: Kit loads the punch (sinks, fist cocked back, light gathering in it), springs,
// tucks in the air with the fist still cocked, and unloads it into Later's chest at the top of the leap.
// An inverted freeze frame holds the contact, then the impact. One camera move follows the whole thing.
const BLOW = { load: .85, push: 1.0, hit: 1.5, freeze: .35, end: 3.2 };
const BLOW_K = [   // [time, Kit's pose in his own frame]
  [0,    { hipY: -58, lean: .12, tilt: .05, feet: [[24, -6], [-22, -6]], hands: [[46, -150], [24, -140]], elbow: [1, 1], knee: [-1, -1] }],
  [.85,  { hipY: -44, lean: .5, tilt: .15, feet: [[34, -6], [-34, -6]], hands: [[-30, -112], [46, -146]], elbow: [-1, 1], knee: [-1, -1] }],   // loaded: low, fist cocked back
  [1.0,  { hipY: -66, lean: .42, tilt: .1, feet: [[12, -6], [-44, -26]], hands: [[-36, -128], [42, -158]], elbow: [-1, 1], knee: [-1, -1] }],  // push-off: legs drive, back foot leaves
  [1.3,  { hipY: -62, lean: .3, tilt: .05, feet: [[26, -48], [-6, -34]], hands: [[-34, -150], [34, -152]], elbow: [-1, 1], knee: [-1, -1] }],  // tucked in the air, fist still cocked
  [1.5,  { hipY: -62, lean: .2, tilt: 0, feet: [[-14, -22], [-42, -10]], hands: [[122, -170], [-28, -128]], elbow: [1, -1], knee: [-1, -1], armLock: true }],  // the punch lands
];
const BLOW_LAND = { hipY: -46, lean: .35, tilt: .2, feet: [[30, -6], [-30, -6]], hands: [[52, -128], [-10, -116]], elbow: [1, 1], knee: [-1, -1] };
const BLOW_UP = { hipY: -60, lean: .1, tilt: .05, feet: [[22, -6], [-22, -6]], hands: [[30, -112], [-12, -106]], elbow: [1, 1], knee: [-1, -1] };
function blowPose(lt) {
  const fall = BLOW.hit + BLOW.freeze + .25;   // after the impact he drops, lands in a crouch and rises
  if (lt > fall) { const k = clamp((lt - fall) / .42), u = clamp((lt - fall - .42) / .6);
    return u > 0 ? lerpJ(BLOW_LAND, BLOW_UP, eio(u)) : lerpJ(BLOW_K[BLOW_K.length - 1][1], { ...BLOW_LAND, feet: [[20, -14], [-20, -10]] }, eio(k)); }
  if (lt >= BLOW_K[BLOW_K.length - 1][0]) return BLOW_K[BLOW_K.length - 1][1];
  for (let i = 0; i < BLOW_K.length - 1; i++) {
    const [t0, A] = BLOW_K[i], [t1, B] = BLOW_K[i + 1];
    if (lt <= t1) { const k = (lt - t0) / (t1 - t0); return lerpJ(A, B, i === BLOW_K.length - 2 ? eout(k) : eio(k)); }   // the strike snaps out
  }
}
SHOTS.blow = (g, lt, T) => {
  const { load, push, hit, freeze } = BLOW, boom = hit + freeze, after = lt > boom;
  const KS = 1.1, X0 = 360, CX = 712, CY = 437, fall = boom + .25;                  // contact: Kit's body here puts the fist on Later's chest
  const v = clamp((lt - push) / (hit - push));
  const fk = clamp((lt - fall) / .42);                            // the drop back to the floor: gravity, then the landing
  const kx = lt < push ? X0 - 14 * ss(0, load, lt) : lerp(X0 - 14, CX, eout(v)) - (after ? 16 * ss(boom, fall, lt) + 70 * eout(fk) : 0);
  const ky = lt < push ? FF : lt > fall ? lerp(CY, FF, fk * fk) : lerp(FF, CY, v) - Math.sin(v * Math.PI) * 130;
  const cam = camAt(Math.min(lt, hit), [[0, 520, 330, .86, 0], [hit, 690, 292, .72, 0]]);
  const draw = () => {
    g.save(); applyCam(g, cam, after ? shakeOf(lt, [boom], 26, 3) : 0, T); voidBG(g, T, 1.3);
    // Later looms with its arms low and open, reaching for him; it flinches as the punch comes, then is thrown back
    const fear = ss(push, hit, lt), thrown = ss(boom, boom + .5, lt);
    const LJ = lerpJ(lerpJ({ hipY: -62, lean: .28, tilt: .15, feet: [[16, -6], [-16, -6]], hands: [[64, -122], [40, -112]], elbow: [1, 1] },
                           { hipY: -62, lean: .05, tilt: -.1, feet: [[16, -6], [-16, -6]], hands: [[40, -190], [24, -176]], elbow: [1, 1] }, fear),
                     { hipY: -62, lean: -.25, tilt: -.35, feet: [[10, -6], [-24, -6]], hands: [[-30, -186], [-44, -170]], elbow: [-1, -1] }, thrown);
    giant(g, 930, 2.6, LJ, { smile: lerp(.6, -.4, fear), lid: after ? 0 : lerp(.35, .1, fear), mo: lerp(.1, .5, fear), scared: fear > .5 });
    if (after) cracksOn(g, 930, 2.6, 2 + (lt - boom) * 3);
    // speed lines behind him while he flies
    if (lt > push && lt < hit) { g.strokeStyle = `rgba(255,230,180,${.4 * (1 - v * .4)})`; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const y = ky - 70 - i * 22; g.beginPath(); g.moveTo(kx - 220 - hash(i) * 140, y + 30 * v); g.lineTo(kx - 50, y); g.stroke(); } }
    const J = blowPose(lt), E = lt < load * .4 ? EXPR.determined : EXPR.fierce;
    const r = kitAt(g, kx, ky, KS, E, { ...J, glow: lerp(.6, 1.6, ss(0, hit, lt)) });
    // the fist gathers light while it is loaded and blazes on the strike
    const fx = kx + r.hand[0] * KS, fy = ky + r.hand[1] * KS, charge = ss(.1, load, lt);
    glow(g, fx, fy, 50 + 110 * charge, '255,210,140', .25 + .55 * charge);
    if (lt < hit) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const a = i * 2.4 + T * 3, rr = (1 - ((lt * 1.6 + hash(i)) % 1)) * 120 * charge; g.strokeStyle = `rgba(255,220,150,${.6 * charge})`; g.lineWidth = 2; g.beginPath(); g.moveTo(fx + Math.cos(a) * rr, fy + Math.sin(a) * rr); g.lineTo(fx + Math.cos(a) * (rr + 14), fy + Math.sin(a) * (rr + 14)); g.stroke(); } g.restore(); }
    if (after) { const u = (lt - boom) / .9; for (let q = 0; q < 3; q++) { g.strokeStyle = `rgba(255,236,200,${clamp(1 - u - q * .2)})`; g.lineWidth = 10 * (1 - u) + 2; g.beginPath(); g.arc(fx + 10, fy, 40 + (u + q * .25) * 420, 0, 7); g.stroke(); } }
    g.restore();
  };
  draw();
  if (lt > hit && lt < boom) { g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.restore(); g.save(); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#888'; g.fillRect(0, 0, W, H); g.restore(); }
  if (after) { g.fillStyle = `rgba(255,248,235,${Math.exp(-(lt - boom) * 4)})`; g.fillRect(0, 0, W, H); }
  vign(g, .8);
};

// 25. shatter: light cracks race across him, the eyes go out, he bursts into shards and embers
SHOTS.shatter = (g, lt, T) => {
  const burst = 1.2, peace = ss(burst, burst + 2.6, lt), S = 3.2, LX = 920;
  g.save(); applyCam(g, camAt(lt, [[0, 720, 300, .72, 0], [4, 720, 310, .8, 0]]), lt > burst ? 22 * Math.exp(-(lt - burst) * 3) : 3, T);
  voidBG(g, T, 1.1 - peace, peace);
  if (lt < burst) {
    giant(g, LX, S, { ...POSE.stand(lt), lean: -.1, tilt: -.15 }, { smile: -.5, lid: Math.floor(T * 14) % 3 === 0 ? 1 : 0, scared: true });
    cracksOn(g, LX, S, 2 + lt / burst * 3.2);
    glow(g, LX - 12 * S, FF - 222 * S, 70 * S, VGLOW, .3 * (Math.floor(T * 14) % 3 ? 1 : .2));
  } else {
    const k = lt - burst, d = Math.pow(k, .7) * 70;
    g.save(); g.translate(LX, FF); g.scale(-S, S);
    for (const s of SHARDS) { const a = clamp(1 - k / 2.8); if (a <= 0) continue; g.save(); g.translate(s.x + s.vx * d * .4, s.y + s.vy * d * .4 + k * k * 4); g.rotate(s.r + s.w * k); g.fillStyle = `rgba(6,5,10,${a})`; g.strokeStyle = `rgba(255,150,60,${a})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-s.s / 2, s.s / 2); g.lineTo(s.s / 2, s.s / 3); g.lineTo(0, -s.s / 2); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    g.restore();
    embers(g, T, LX, FF - 320, 800, 130, clamp(1.4 - k / 2.4), 30);
  }
  kitAt(g, 640, FF, 1.1, lt < burst + 1 ? EXPR.fierce : EXPR.calm, { ...(lt < burst + .6 ? POSE.punch(lt, 1) : POSE.stand(lt)), glow: Math.max(0, 1.6 - lt * .5) });
  g.restore();
  if (lt > burst && lt < burst + .5) { g.fillStyle = `rgba(255,248,235,${1 - (lt - burst) / .5})`; g.fillRect(0, 0, W, H); }
  tint(g, mix('#ff2a1a', '#ffc070', peace), .14, 'soft-light'); vign(g, .8);
};
