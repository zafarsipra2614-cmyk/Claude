// The stage: one generic scene that composes a shot from the library, described entirely in the episode file.
//   { "scene": "stage", "place": "street", "opts": {...}, "actors": [...], "camera": [...], "props": [...], "fx": {...} }
// Any value marked "keyed" is either a constant or a list of [time, value] keys (time = seconds into the shot).
// Numbers ease between keys; names (pose, face, gesture, mood) cross-blend over 0.4 s from their key time.

const BLEND = .4;
function kNum(v, t) {
  if (!Array.isArray(v)) return v;
  if (!Array.isArray(v[0])) return v;   // a plain array value (e.g. a colour pair) is not keyed
  if (t <= v[0][0]) return v[0][1];
  for (let i = 0; i < v.length - 1; i++) { const a = v[i], b = v[i + 1]; if (t <= b[0]) { const k = eio((t - a[0]) / Math.max(1e-3, b[0] - a[0])); return lerp(a[1], b[1], k); } }
  return v[v.length - 1][1];
}
// a keyed name: returns [previous, current, blend 0..1, time since this key]
function kName(v, t, def) {
  if (v === undefined || v === null) return [def, def, 1, t];
  if (!Array.isArray(v)) return [v, v, 1, t];
  let i = 0; while (i + 1 < v.length && t >= v[i + 1][0]) i++;
  const cur = v[i], prev = i > 0 ? v[i - 1][1] : cur[1];
  return [prev, cur[1], clamp((t - cur[0]) / BLEND), t - cur[0]];
}
function kStep(v, t, def) { const r = kName(v, t, def); return r[1]; }

// how far an actor has travelled along x by time t (so walk/run cycles match the ground speed)
function travelled(xk, t) { if (!Array.isArray(xk) || !Array.isArray(xk[0])) return 0; let d = 0, p = kNum(xk, 0); for (let u = .05; u <= t + 1e-6; u += .05) { const q = kNum(xk, u); d += Math.abs(q - p); p = q; } return d; }

function poseOf(name, pt, lt, since = 1) {
  if (name === 'punch') return POSE.punch(lt, Math.min(.5, since / .3));   // the arm snaps out and stays out
  const f = POSE[name] || POSE.stand; return f(name in STRIDE ? pt : lt);
}
function actorState(a, lt, floor) {
  const x = kNum(a.x ?? 640, lt), y = kNum(a.y ?? floor, lt), s = kNum(a.s ?? 1, lt), alpha = kNum(a.alpha ?? 1, lt);
  const dir = kStep(a.dir ?? 1, lt, 1);
  const [p0, p1, pk, since] = kName(a.pose, lt, 'stand');
  const pt = (travelled(a.x, lt) / (Math.max(.2, s) * (STRIDE[p1] || 70))) + (a.phase || 0);
  let J = poseOf(p1, pt, lt, since); if (pk < 1 && p0 !== p1 && p1 !== 'punch') J = lerpJ(poseOf(p0, pt, lt), J, eio(pk));
  if (a.feel && !a.pose) {   // a feel acts the emotion with the whole body (a pose or gesture on the shot wins)
    const [e0, e1, ek] = kName(a.feel, lt, 'neutral');
    J = ek < 1 && e0 !== e1 ? lerpJ(feelBody(e0, lt), feelBody(e1, lt), eback(ek)) : feelBody(e1, lt);
  }
  const [g0, g1, gk] = kName(a.gesture, lt, null);
  const Jg0 = withGesture(J, g0, lt), Jg1 = withGesture(J, g1, lt);
  J = gk < 1 && g0 !== g1 ? lerpJ(Jg0, Jg1, eio(gk)) : Jg1;
  if (a.back) J = { ...J, back: kStep(a.back, lt, false) };
  if (a.tilt !== undefined) J = { ...J, tilt: kNum(a.tilt, lt) };
  if (a.lean !== undefined) J = { ...J, lean: kNum(a.lean, lt) };
  if (a.glow !== undefined) J = { ...J, glow: kNum(a.glow, lt) };
  if (a.phone) J = { ...J, phone: kNum(a.phone, lt) };
  return { x, y, s, dir, alpha, J };
}
function faceOf(a, lt) {
  const fsrc = a.face ?? (a.feel ? (Array.isArray(a.feel) ? a.feel.map(([t, n]) => [t, (FEEL[n] || FEEL.neutral).face]) : (FEEL[a.feel] || FEEL.neutral).face) : undefined);
  const [f0, f1, fk] = kName(fsrc, lt, 'neutral');
  const E = blinkLid(fk < 1 && f0 !== f1 ? ex(f0, f1, eio(fk)) : { ...(EXPR[f1] || EXPR.neutral) }, lt + (a.phase || 0) * 1.7, 3.6 + (a.phase || 0) * .4);
  if (fk < 1 && f0 !== f1) { const b = Math.sin(Math.PI * clamp(fk / .7)) ** 2; E.lid = lerp(E.lid ?? 0, 1, b); E.happy = b > .5 ? 0 : E.happy; }   // a face change is acted: the eyes blink through it
  if (a.look) { E.gx = kNum(a.look[0], lt); E.gy = kNum(a.look[1], lt); }
  return E;
}
function moodOf(a, lt) {
  const [m0, m1, mk] = kName(a.mood, lt, 'smug'), A = VMOOD[m0] || VMOOD.smug, B = VMOOD[m1] || VMOOD.smug, k = mk < 1 ? eio(mk) : 1;
  const st = {}; for (const key of new Set([...Object.keys(A), ...Object.keys(B)])) st[key] = lerp(A[key] ?? 0, B[key] ?? 0, k);
  st.scared = (k > .5 ? B : A).scared; if (a.look) st.gx = kNum(a.look[0], lt);
  return st;
}
// draw one actor; returns its head position in world space (for glows and camera framing)
function drawActor(g, a, lt, floor, T) {
  const S = actorState(a, lt, floor); if (S.alpha <= 0) return null;
  g.save(); g.globalAlpha = clamp(S.alpha);
  let r;
  if (a.who === 'villain') r = at(g, S.x, S.y, S.s, S.dir, () => later(g, S.J, moodOf(a, lt)));
  else if (a.who === 'folk') { const V = FOLK[(a.look_id ?? a.n ?? 0) % FOLK.length]; r = at(g, S.x, S.y, S.s, S.dir, () => kit(g, V, faceOf(a, lt), S.J)); }
  else if (a.who === 'dark') { const lau = a.laugh ? Math.abs(Math.sin(T * 7 + (a.n || 0))) * 6 : 0; r = at(g, S.x, S.y, S.s, S.dir, () => kit(g, DARKV, { ...EXPR.neutral, mc: .9, mo: a.laugh ? .6 : 0, lid: .5 }, { ...S.J, bob: -lau }));
    if (a.laugh) { const hx = S.x + r.head[0] * S.s * S.dir, hy = S.y + (r.head[1] - lau) * S.s; g.strokeStyle = 'rgba(255,70,55,.85)'; g.lineWidth = 4; g.beginPath(); g.arc(hx + 5 * S.dir, hy + 12, 11, .15 * Math.PI, .85 * Math.PI); g.stroke(); } }
  else { const V = { ...KIT, outfit: a.outfit !== undefined ? kStep(a.outfit, lt, KIT.outfit) : KIT.outfit }; r = at(g, S.x, S.y, S.s, S.dir, () => kit(g, V, faceOf(a, lt), S.J)); }
  g.restore();
  const head = [S.x + r.head[0] * S.s * S.dir, S.y + r.head[1] * S.s];
  if (a.who === 'villain' && a.eyeglow !== false) glow(g, head[0] + 6 * S.s * S.dir, head[1], 40 * S.s, VGLOW, .25 * clamp(S.alpha));
  return { head, x: S.x, y: S.y, s: S.s };
}

// ---------- camera framing presets ----------
// visible height of the letterboxed frame is ~544 world units at zoom 1
const FRAME = { full: [235, 1.55, 122], medium: [170, 1.5, 186], close: [115, 1.45, 222], face: [62, 1.35, 234], wide: null };   // [height to fit, margin, centre above the floor]; Kit's head top is ~286 up
function resolveCam(sh, lt, floor) {
  const keys = (sh.camera || [[0, 'wide']]).map(k => {
    if (Array.isArray(k) && typeof k[1] === 'number') return k;
    const o = Array.isArray(k) ? { t: k[0], shot: k[1], on: k[2] } : k, t = o.t ?? 0;
    if (!o.shot || o.shot === 'wide') return [t, o.cx ?? 640, o.cy ?? 360, o.z ?? 1, o.rot ?? 0];
    const act = (who) => { const list = sh.actors || []; const i = typeof who === 'number' ? who : list.findIndex(a => (a.who === 'villain' ? 'villain' : a.who === 'folk' || a.who === 'dark' ? a.who : 'hero') === (who || 'hero')); return list[Math.max(0, i)]; };
    if (o.shot === 'two') {
      const A = actorState(act(o.on?.[0] ?? 'hero'), t, floor), B = actorState(act(o.on?.[1] ?? 'villain'), t, floor);
      const w = Math.abs(A.x - B.x) + 420 * Math.max(A.s, B.s), z = clamp(1280 / w, .6, 3);
      const hmax = Math.max(A.s, B.s) * 230;
      return [t, (A.x + B.x) / 2 + (o.dx || 0), Math.max(A.y, B.y) - hmax * .5 + (o.dy || 0), o.z ?? z, o.rot ?? 0];
    }
    const A = actorState(act(o.on), t, floor), F = FRAME[o.shot] || FRAME.medium, z = clamp(544 / (F[0] * A.s * F[1]), .6, 9);
    return [t, A.x + (o.dx || 0) * A.s, A.y - F[2] * A.s + (o.dy || 0) * A.s, o.z ?? z, o.rot ?? 0];
  });
  // a follow camera tracks an actor's x between keys (for walks and runs)
  const c = camAt(lt, keys);
  if (sh.follow !== undefined) { const a = (sh.actors || [])[sh.follow]; if (a) c[0] = kNum(a.x, lt) + (sh.followOffset || 0); }
  return c;
}

// ---------- props ----------
const PROPS = {
  note: (g, p, lt, T) => { const app = p.t ?? 0; if (lt < app) return; const s = (p.s || 1) * lerp(1.3, 1, eout((lt - app) / .2)); g.save(); g.translate(p.x, p.y); g.rotate(p.rot || 0); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-96, -66, 200, 140); g.fillStyle = p.color || '#f4d35e'; g.fillRect(-100, -70, 200, 140); g.fillStyle = '#26222e'; g.font = '700 34px Gaegu'; g.textAlign = 'center'; String(p.text).split('\n').forEach((l, i) => g.fillText(l, 0, -8 + i * 38)); if (p.strike !== undefined) { const k = ss(p.strike, p.strike + .6, lt); g.strokeStyle = '#d6382a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-80, 0); g.lineTo(-80 + 170 * k, -20 * k); g.stroke(); } g.restore(); },
  sign: (g, p, lt) => { const a = ss(p.t ?? 0, (p.t ?? 0) + .4, lt); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = p.color || '#efeaf4'; g.font = `700 ${p.size || 48}px ${p.font || 'Gaegu'}`; g.textAlign = 'center'; if (p.glow) { g.shadowColor = p.color || '#fff'; g.shadowBlur = 16; } g.fillText(p.text, p.x, p.y); g.restore(); },
  phones: (g, p, lt, T) => {   // a ring of glowing phones orbiting a point; crack: time they all shatter and fall
    const cx = p.x ?? 640, cy = p.y ?? 420, R = p.r ?? 360, n = p.n ?? 16, crack = p.crack !== undefined ? ss(p.crack, p.crack + .3, lt) : 0, fall = p.crack !== undefined ? ss(p.crack + .5, p.crack + 2.2, lt) : 0;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + lt * .55, d = Math.sin(a); if ((d < 0) !== (p.layer === 'back')) continue; phone(g, cx + Math.cos(a) * R, cy + d * 70 - 40 * Math.cos(a * 2) + fall * 160, (.75 + .35 * (d + 1) / 2) * (1 - fall * .3), (d + 1) / 2, i, T, crack); }
  },
  papers: (g, p, lt, T) => {   // failed tests storming around a point; burn: time they catch fire
    const cx = p.x ?? 640, burn = p.burn !== undefined ? ss(p.burn, p.burn + 1.2, lt) : 0;
    for (let i = 0; i < (p.n ?? 46); i++) {
      const a = i * 2.39 + lt * (1.2 + hash(i) * .8), R = 140 + hash(i * 3) * 380, x = cx + Math.cos(a) * R, y = (p.y ?? 330) + Math.sin(a * 1.3) * (90 + hash(i * 5) * 120) - lt * 4, al = 1 - ss(.4, 1, burn + hash(i) * .3);
      if (al <= 0) continue; g.save(); g.translate(x, y); g.rotate(a * 1.7); g.globalAlpha = al; g.fillStyle = mix('#efe9dc', '#ff8a3a', clamp(burn * 2 - hash(i) * .4)); g.fillRect(-16, -20, 32, 40);
      g.fillStyle = '#d6382a'; g.font = '700 26px Gaegu'; g.textAlign = 'center'; g.fillText(p.text ?? STORY.test.grade, 0, 9); g.restore();
    }
    if (burn > 0) embers(g, T, cx, 420, 900, 120, burn, 30);
  },
  glow: (g, p, lt) => glow(g, p.x, p.y, p.r || 200, p.color || '255,200,130', kNum(p.a ?? .4, lt)),
  beam: (g, p, lt) => { const x = p.x ?? 640, w = p.w ?? 40, F = p.floor ?? 600, sp = p.spread ?? 220; beam(g, [[x - w, -200], [x + w, -200], [x + sp, F], [x - sp, F]], p.color || '200,210,255', kNum(p.a ?? .14, lt), .05, [x, -200], [x, F]); },
  embers: (g, p, lt, T) => embers(g, T, p.x ?? 640, p.y ?? 600, p.spread ?? 1400, p.n ?? 60, kNum(p.a ?? .8, lt), p.up ?? 40),
  motes: (g, p, lt, T) => motes(g, T, p.x ?? -200, p.y ?? 0, p.w ?? 1700, p.h ?? 720, p.n ?? 50, p.color || '210,215,255', kNum(p.a ?? .3, lt), p.rise ?? 4),
  rain: (g, p, lt, T, cam) => rain(g, T, cam[0] - 1000, -200, 2000, 1000, p.n ?? 380, kNum(p.a ?? .3, lt), .2, 1100),
  hand: (g, p, lt) => { const k = p.t !== undefined ? eout(ss(p.t, p.t + .3, lt)) : 1; hand2(g, lerp(p.from?.[0] ?? p.x, p.x, k), lerp(p.from?.[1] ?? p.y, p.y, k), p.s ?? .9, KIT.skin, KIT.hood, p.ang ?? 0); },
  clock: (g, p) => { g.fillStyle = '#0a0b12'; g.beginPath(); g.roundRect(p.x - 10, p.y - 8, 110 * (p.s || 1), 52 * (p.s || 1), 8); g.fill(); seg7(g, p.text || STORY.times.night, p.x, p.y, 14 * (p.s || 1), '#ff4a3a'); },
};

SHOTS.stage = (g, lt, T, sh) => {
  const P = PLACES[sh.place] || PLACES.blank, o = sh.opts || {}, floor = sh.floor ?? P.floor;
  const oo = {}; for (const k in o) oo[k] = kNum(o[k], lt);   // place options may be keyed too
  const cam = resolveCam(sh, lt, floor);
  const shake = (sh.shake || []).reduce((s, [h, amp, d]) => s + (lt > h ? (amp ?? 14) * Math.exp(-(lt - h) * (d ?? 6)) : 0), 0);
  g.save(); applyCam(g, cam, shake, T);
  P.draw(g, T, oo, cam);
  const props = sh.props || [], actors = sh.actors || [];
  for (const p of props) if (p.layer === 'back' && PROPS[p.kind]) PROPS[p.kind](g, p, lt, T, cam);
  for (const a of actors) if (a.layer === 'back') drawActor(g, a, lt, floor, T);
  if (P.front) P.front(g, T, oo, cam);
  for (const p of props) if (p.layer === 'mid' && PROPS[p.kind]) PROPS[p.kind](g, p, lt, T, cam);
  for (const a of actors) if (a.layer !== 'back') drawActor(g, a, lt, floor, T);
  for (const p of props) if ((!p.layer || p.layer === 'front') && PROPS[p.kind]) PROPS[p.kind](g, p, lt, T, cam);
  if (P.weather) P.weather(g, T, oo, cam);
  g.restore();
  const L = { ...P.look, ...(sh.look || {}) };
  if (L.a > 0) tint(g, L.tint, L.a, 'soft-light');
  for (const f of sh.flash || []) { const k = Math.max(0, 1 - Math.abs(lt - f) * 6); if (k > 0) { g.fillStyle = `rgba(255,250,240,${.8 * k})`; g.fillRect(0, 0, W, H); } }
  vign(g, L.vign ?? .8);
};
