// The place library. Each place draws a full set in world units; actors stand on its floor line.
// draw(g, T, o, cam): T = film time, o = the shot's place options, cam = [cx, cy, zoom, rot] (for parallax).
// look: the grade the stage applies after drawing (tint colour, amount, vignette), unless the shot overrides it.
const PLACES = {};

// a quiet dark backdrop: one wall, one floor, nothing on them
function plainRoom(g, F) { const s = g.createLinearGradient(0, F - 900, 0, F); s.addColorStop(0, '#0a0c1a'); s.addColorStop(1, '#1a1e38'); g.fillStyle = s; g.fillRect(-800, F - 1500, 3400, 1500); g.fillStyle = '#0a0b16'; g.fillRect(-800, F, 3400, 900); }
PLACES.bedroom = {
  floor: 600, desc: 'Kit\'s bedroom: bed (x 60-620), nightstand + alarm (650-770), round window (1040), desk + lamp (1360-1880), DREAMS shelf. Options: dawn 0-1, curtains 0-1, lamp, dust 0-1, wilt 0-1, rain 0-1, inBed (Kit under the blanket), phoneGlow, clock "1:50", alarm "6:30", bare: 1 (a plain dark wall with only the bed, and back-layer actors stand behind the bed: for Shorts).',
  look: { tint: '#3a4a8a', a: .08, vign: .8 },
  draw: (g, T, o) => { if (o.bare) { plainRoom(g, BR.floor); return; } bedroom(g, T, { ...o, rainA: o.rain, kitInBed: o.inBed, clock: o.clock, alarm: o.alarm }); },
  front: (g, T, o) => { if (o.bare) bedSet(g, BR.floor, { ...o, kitInBed: o.inBed }); },
};

PLACES.void = {
  floor: FF, desc: 'The red void where the villain lives: dark storm sky, floating rocks, cracked glowing ground, embers. Options: heat 0-1.4 (fury), peace 0-1 (turns it calm gold after the win).',
  look: { tint: '#ff2a1a', a: .1, vign: .85 },
  draw: (g, T, o) => voidBG(g, T, o.heat ?? 1, o.peace ?? 0),
};

PLACES.street = {
  floor: 590, desc: 'A night street: long wall, lamps every 460px, wet pavement, distant skyline. Any x works; the set repeats. Options: rain 0-1 (default 1), lamps 0-1.',
  look: { tint: '#2a3a80', a: .15, vign: .85 },
  draw: (g, T, o, cam) => {
    const F = 590, cx = cam[0], L = cx - 1600, R = cx + 1600;
    g.save(); g.translate(cx * .7, 0); g.fillStyle = '#060818'; g.fillRect(-1600 + cx * .3 - 1000, -400, 5000, 1000); skyline(g, T, 260, 0, 60, 200, '#0b0d22', .25, 91, cx * .3 - 2000, cx * .3 + 2000); g.restore();
    g.fillStyle = '#16131e'; g.fillRect(L, 200, R - L, 380);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; for (let y = 210; y < 580; y += 22) { g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); }
    const on = o.lamps ?? 1, l0 = Math.floor(L / 460) * 460;
    for (let x = l0; x < R; x += 460) glow(g, x + 44, F - 170, 330, '255,200,140', .42 * on);
    PLACES.street._lamps = [l0, R];
  },
  front: (g, T, o, cam) => {   // lamps, kerb and rain draw in front of the actors' shadows but behind... see stage order
    const F = 590, [l0, R] = PLACES.street._lamps, L = cam[0] - 1600;
    for (let x = l0; x < R; x += 460) streetlamp(g, x, F, o.lamps ?? 1);
    g.fillStyle = '#1e1c28'; g.fillRect(L, F - 6, 3200, 16); g.fillStyle = '#0b0b14'; g.fillRect(L, F + 10, 3200, 300);
    for (let x = l0; x < R; x += 460) { const gr = g.createLinearGradient(0, F + 10, 0, F + 140); gr.addColorStop(0, 'rgba(255,214,150,.18)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.fillRect(x + 20, F + 10, 50, 130); }
  },
  weather: (g, T, o, cam) => { if ((o.rain ?? 1) > 0) rain(g, T, cam[0] - 1000, -100, 2000, 800, 380, .32 * (o.rain ?? 1), .2, 1100); },
};

PLACES.classroom = {
  floor: 600, desc: 'Classroom: green board (240-1040) with writing from props.test.board, two bright windows (1110, 1260), Kit\'s desk at x 540-780 with a chair at 440-530. Options: board (override text).',
  look: { tint: '#6a8a8a', a: .12, vign: .85 },
  draw: (g, T, o) => {
    g.fillStyle = '#20282a'; g.fillRect(-400, -300, 2200, 1100); g.fillStyle = '#161c1e'; g.fillRect(-400, 600, 2200, 400);
    g.fillStyle = '#1d3a2e'; g.fillRect(240, 130, 800, 240); g.strokeStyle = '#5a4630'; g.lineWidth = 10; g.strokeRect(240, 130, 800, 240);
    g.fillStyle = 'rgba(230,235,230,.55)'; g.font = '700 32px Gaegu'; g.textAlign = 'left'; g.fillText(o.board ?? STORY.test.board, 280, 180); g.font = '700 26px Gaegu'; g.fillText('3x + 6 = 21     x = ?', 300, 240); g.fillText('area = π r²', 640, 300);
    for (const wx of [1110, 1260]) { g.fillStyle = '#5a6a70'; g.fillRect(wx - 50, 140, 100, 200); beam(g, [[wx - 50, 340], [wx + 50, 340], [wx - 60, 600], [wx - 260, 600]], '200,215,230', .12, .02, [wx, 340], [wx - 120, 600]); }
  },
  front: (g) => {
    g.fillStyle = '#4a3a2e'; g.fillRect(540, 470, 240, 14); g.fillRect(560, 484, 12, 116); g.fillRect(748, 484, 12, 116);
    g.fillStyle = '#3a2e26'; g.beginPath(); g.roundRect(440, 500, 90, 12, 4); g.fill(); g.fillRect(450, 512, 10, 88);
  },
};

PLACES.bathroom = {
  floor: 820, desc: 'Bathroom mirror wall: tiles, a lit mirror (410-870 x, 110-490 y) and sink. Kit is usually drawn from behind in the foreground (x ~470, y 820, scale 1.65, back: true). Options: flicker (the bulb stutters), reflection "hero" | "villain" | blend 0-1 via reflect.',
  look: { tint: '#4a7a8a', a: .06, vign: .85 },
  draw: (g, T, o) => {
    g.fillStyle = '#132024'; g.fillRect(-400, -300, 2200, 1300);
    g.strokeStyle = '#0c1518'; g.lineWidth = 3; for (let x = -400; x < 1800; x += 70) { g.beginPath(); g.moveTo(x, -300); g.lineTo(x, 1000); g.stroke(); } for (let y = -300; y < 1000; y += 70) { g.beginPath(); g.moveTo(-400, y); g.lineTo(1800, y); g.stroke(); }
    const bulb = .8 + .2 * Math.sin(T * 30) * (o.flicker ? 1 : 0);
    g.fillStyle = `rgba(255,230,180,${bulb})`; g.fillRect(470, 92, 340, 10); glow(g, 640, 100, 380, '255,220,170', .3 * bulb);
    g.fillStyle = '#2a3236'; g.beginPath(); g.roundRect(410, 110, 460, 380, 20); g.fill();
    g.save(); g.beginPath(); g.roundRect(426, 126, 428, 348, 14); g.clip();
    g.fillStyle = '#0d171a'; g.fillRect(400, 100, 500, 400); g.strokeStyle = '#091013'; for (let x = 400; x < 900; x += 50) { g.beginPath(); g.moveTo(x, 100); g.lineTo(x, 500); g.stroke(); }
    const k = o.reflect ?? 0, E = { ...EXPR.hollow, gx: 0, gy: .1 };
    const refl = (V, EE, a) => { if (a <= 0) return; g.globalAlpha = a; g.fillStyle = V.hood; g.beginPath(); g.ellipse(640, 470, 130, 90, 0, 0, 7); g.fill(); at(g, 640, 300, 1.35, 1, () => head(g, V, EE, { fx: 0 })); g.globalAlpha = 1; };
    if (o.reflection !== 'none') { refl(KIT, E, 1 - k); if (k > 0) { refl(SHADOW, { ...EXPR.neutral, lid: .38, tilt: .35, bi: 6, bo: -3, gx: 0, gy: 0, mc: .9, mo: 0, eh: 1 }, k); glow(g, 640, 300, 120, VGLOW, .3 * k); } }
    g.fillStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(460, 130); g.lineTo(540, 130); g.lineTo(450, 470); g.lineTo(430, 470); g.fill();
    g.restore();
    g.strokeStyle = '#6a7a80'; g.lineWidth = 6; g.beginPath(); g.roundRect(410, 110, 460, 380, 20); g.stroke();
    g.fillStyle = '#d8dde0'; g.beginPath(); g.roundRect(380, 510, 520, 40, 10); g.fill(); g.fillStyle = '#b0b8bc'; g.beginPath(); g.ellipse(640, 520, 120, 14, 0, 0, 7); g.fill();
    g.fillStyle = '#8a9498'; g.fillRect(630, 488, 20, 26); g.fillStyle = '#5a8a9a'; g.beginPath(); g.roundRect(780, 470, 34, 44, 6); g.fill();
  },
};

PLACES.rooftop = {
  floor: 600, desc: 'Night city from a rooftop: moon, drifting clouds, two skyline layers with lit windows, a roof ledge to stand on. Options: rain 0-1, moon (default true).',
  look: { tint: '#2a3a80', a: .12, vign: .8 },
  draw: (g, T, o) => {
    const sky = g.createLinearGradient(0, -300, 0, 720); sky.addColorStop(0, '#05071a'); sky.addColorStop(1, '#1c2050'); g.fillStyle = sky; g.fillRect(-600, -500, 2500, 1500);
    if (o.moon !== false) { glow(g, 1060, 150, 260, '200,210,255', .25); g.fillStyle = '#e6e8fa'; g.beginPath(); g.arc(1060, 150, 34, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(20,24,52,.85)'; for (let i = 0; i < 6; i++) { const cx = ((i * 330 + T * 14) % 1900) - 300; g.beginPath(); g.ellipse(cx, 130 + i % 3 * 40, 220, 34, 0, 0, 7); g.fill(); }
    skyline(g, T, 560, 0, 120, 260, '#0d1030', .35, 11, -600, 1900);
    skyline(g, T, 640, 0, 60, 180, '#080a20', .5, 47, -600, 1900);
    g.fillStyle = '#0c0d1c'; g.fillRect(-600, 600, 2500, 400); g.fillStyle = '#1a1c34'; g.fillRect(-600, 596, 2500, 10);
  },
  weather: (g, T, o) => { if (o.rain) rain(g, T, -400, -200, 2100, 1100, 420, .3 * o.rain); },
};

PLACES.darkroom = {
  floor: 562, desc: 'Rock bottom: pure black with one cold beam of light from above onto a pool on the floor at x 640. Good for lonely, quiet moments. Options: beamX (default 640), warm (0-1: the beam turns gold), motes: false (no dust).',
  look: { tint: '#3a4a7a', a: .2, vign: .95 },
  draw: (g, T, o) => {
    const bx = o.beamX ?? 640, top = VERTICAL ? -620 : -200, col = o.warm ? '255,210,150' : '200,210,255';
    g.fillStyle = '#010103'; g.fillRect(-600, -400, 2500, 1500);
    beam(g, [[bx - 40, top], [bx + 40, top], [bx + 220, 562], [bx - 220, 562]], col, .14, .05, [bx, top], [bx, 562]);
    g.fillStyle = `rgba(${col},.1)`; g.beginPath(); g.ellipse(bx, 564, 230, 30, 0, 0, 7); g.fill();
    if (o.motes !== false) motes(g, T, bx - 190, 0, 380, 560, 40, col, .35, 3);
  },
};

PLACES.road = {
  floor: 580, desc: 'Dawn road for running and training: pink-gold sky, rising sun, two parallax skylines, lane marks. Any x works; the set follows the camera. Options: speedlines (default true), sunX (how far right of the camera the sun sits, default 380; about 170 for vertical), sunY (its height, default 470), skyline: false (only sky, sun and road).',
  look: { tint: '#ffb070', a: .1, vign: .65 },
  draw: (g, T, o, cam) => {
    const cx = cam[0], F = 580, sx = cx + (o.sunX ?? 380), sy = o.sunY ?? 470;
    dawnSky(g, -400, 620); glow(g, sx, sy, 300, '255,200,120', .5); g.fillStyle = '#ffe2a0'; g.beginPath(); g.arc(sx, sy, 46, 0, 7); g.fill();
    if (o.skyline !== false) { g.save(); g.translate(cx * .8, 0); skyline(g, T, 560, 0, 80, 240, '#5a4060', 0, 3, cx * .2 - 1600, cx * .2 + 1600); g.restore();
    g.save(); g.translate(cx * .5, 0); skyline(g, T, 590, 0, 60, 160, '#3a2a44', 0, 17, cx * .5 - 1600, cx * .5 + 1600); g.restore(); }
    g.fillStyle = '#2a2030'; g.fillRect(cx - 1600, F, 3200, 400); g.fillStyle = '#ffd08a'; for (let x = Math.floor((cx - 1000) / 120) * 120; x < cx + 1200; x += 120) g.fillRect(x, F + 40, 60, 6);
  },
};

PLACES.hill = {
  floor: 472, desc: 'The hilltop at sunrise: a big sun low on the horizon, city far below, birds. The summit is at x 560 (floor 472); keep actors within 470-650. Options: sun 0-1 (how far it has risen).',
  look: { tint: '#ffb070', a: .1, vign: .6 },
  draw: (g, T, o) => {
    const sky = g.createLinearGradient(0, -400, 0, 560); sky.addColorStop(0, '#2a2a6a'); sky.addColorStop(.45, '#b05a7a'); sky.addColorStop(.8, '#ff9a5a'); sky.addColorStop(1, '#ffd27a'); g.fillStyle = sky; g.fillRect(-800, -700, 2900, 1400);
    const sy = lerp(560, 430, o.sun ?? .5), sx = 860;
    glow(g, sx, sy, 520, '255,210,140', .7); g.fillStyle = '#fff1c8'; g.beginPath(); g.arc(sx, sy, 60, 0, 7); g.fill();
    beam(g, [[sx - 20, sy], [sx + 20, sy], [sx - 700, -300], [sx - 900, -300]], '255,220,160', .08, 0, [sx, sy], [sx - 800, -300]);
    skyline(g, T, 600, 0, 40, 140, '#4a2a4a', .3, 23, -800, 2100);
    g.fillStyle = '#3a2440'; g.beginPath(); g.moveTo(-800, 640); g.quadraticCurveTo(200, 520, 1200, 610); g.lineTo(2100, 650); g.lineTo(2100, 900); g.lineTo(-800, 900); g.fill();
    g.fillStyle = '#1e1428'; g.beginPath(); g.moveTo(-800, 760); g.quadraticCurveTo(300, 470, 560, 470); g.quadraticCurveTo(820, 470, 1400, 800); g.lineTo(-800, 900); g.fill();
    for (let i = 0; i < 5; i++) { const bx = 300 + i * 90 + (T % 60) * 30 % 900, by = 230 + Math.sin(i * 2) * 30; g.strokeStyle = '#2a1830'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(bx - 10, by + Math.sin(T * 6 + i) * 3); g.lineTo(bx, by); g.lineTo(bx + 10, by + Math.sin(T * 6 + i) * 3); g.stroke(); }
  },
};

PLACES.stadium = {
  floor: 590, desc: 'A race finish: daytime sky, packed cheering stands, banner (props.finish.banner), orange track, a finish arch (props.finish.arch) at x = archX (default 2260). Options: archX, cheer 0-2 (crowd energy).',
  look: { tint: '#ffd090', a: .1, vign: .55 },
  draw: (g, T, o, cam) => {
    const cx = cam[0], L = cx - 1600, fx = o.archX ?? 2260, ch = o.cheer ?? 1;
    const sky = g.createLinearGradient(0, -200, 0, 400); sky.addColorStop(0, '#6aa0d8'); sky.addColorStop(1, '#ffd9a0'); g.fillStyle = sky; g.fillRect(L, -500, 3200, 1000);
    for (let r = 0; r < 4; r++) { const y = 330 + r * 40; g.fillStyle = mix('#3a3a56', '#5a5a76', r / 4); g.fillRect(L, y, 3200, 44);
      for (let i = 0; i < 72; i++) { const x = Math.floor(L / 46) * 46 + i * 46 + (r % 2) * 23, j = Math.abs(Math.sin(T * 6 + i * 1.7 + r)) * 8 * ch; const V = FOLK[(i + r) % 5]; g.fillStyle = V.hood; g.fillRect(x - 12, y + 10 - j, 24, 30); g.fillStyle = V.skin; g.beginPath(); g.arc(x, y + 2 - j, 11, 0, 7); g.fill(); } }
    g.fillStyle = '#2a4a6a'; g.fillRect(L, 500, 3200, 34); g.fillStyle = '#fff'; g.font = '700 22px Gaegu'; g.textAlign = 'left'; for (let x = Math.floor(L / 400) * 400; x < L + 3200; x += 400) g.fillText(STORY.finish.banner, x, 524);
    g.fillStyle = '#c8603a'; g.fillRect(L, 534, 3200, 100); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; for (const y of [560, 590, 620]) { g.beginPath(); g.moveTo(L, y); g.lineTo(L + 3200, y); g.stroke(); }
    g.fillStyle = '#e8e4ec'; g.fillRect(fx - 6, 534, 12, 100);
    g.fillStyle = '#3a3a4a'; g.fillRect(fx - 160, 250, 16, 340); g.fillRect(fx + 144, 250, 16, 340); g.fillStyle = '#d6382a'; g.fillRect(fx - 170, 230, 340, 64); g.fillStyle = '#fff'; g.font = '700 46px Gaegu'; g.textAlign = 'center'; g.fillText(STORY.finish.arch, fx, 276);
  },
};

PLACES.blank = {
  floor: 600, desc: 'An empty graded backdrop for title cards, inserts or symbolic moments. Options: top, bottom (hex colours), floorColor, motes (0-1), embers (0-1).',
  look: { tint: '#000000', a: 0, vign: .9 },
  draw: (g, T, o) => {
    const s = g.createLinearGradient(0, -200, 0, 700); s.addColorStop(0, o.top || '#07060c'); s.addColorStop(1, o.bottom || '#0d0b16'); g.fillStyle = s; g.fillRect(-800, -600, 2900, 1600);
    if (o.floorColor) { g.fillStyle = o.floorColor; g.fillRect(-800, 600, 2900, 500); }
    if (o.motes) motes(g, T, -200, 0, 1700, 720, 60, '200,200,230', .2 * o.motes, 4);
    if (o.embers) embers(g, T, 640, 640, 1300, 40, .5 * o.embers, 30);
  },
};
