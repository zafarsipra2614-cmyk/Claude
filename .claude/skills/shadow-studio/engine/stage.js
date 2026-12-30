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

// An actor's x. Numbers ease between keys, except while the actor walks, trudges or runs through the whole segment:
// then x moves at one steady speed, as feet do. (Easing a walk makes the walker speed up and slow down for no reason.)
function travelSeg(a, t0, t1) { const p0 = kStep(a.pose, t0 + 1e-3, 'stand'), p1 = kStep(a.pose, t1 - 1e-3, 'stand'); return p0 in STRIDE && p1 in STRIDE; }
function xAt(a, t) {
  const v = a.x ?? 640; if (!Array.isArray(v) || !Array.isArray(v[0])) return v;
  if (t <= v[0][0]) return v[0][1];
  for (let i = 0; i < v.length - 1; i++) { const A = v[i], B = v[i + 1]; if (t <= B[0]) { const r = (t - A[0]) / Math.max(1e-3, B[0] - A[0]); return lerp(A[1], B[1], a.ease !== 'eased' && travelSeg(a, A[0], B[0]) ? r : eio(r)); } }
  return v[v.length - 1][1];
}
// The walk cycle's phase (in strides) and local speed at time t, integrated from the actor's real movement, so a planted
// foot stays put on the floor at any speed, scale or camera. Moving against the way he faces, the cycle runs backwards
// (a real step back, not a moonwalk). Cached per actor at 1/120 s.
const GAIT_DT = 1 / 120, gaitCache = new WeakMap();
function localSpeed(a, u) { const s = Math.max(.2, kNum(a.s ?? 1, u)), d = kStep(a.dir ?? 1, u, 1) < 0 ? -1 : 1; return (xAt(a, u + GAIT_DT / 2) - xAt(a, u - GAIT_DT / 2)) * d / GAIT_DT / s; }
function gaitStep(p, v) { return p in GAIT ? Math.sign(v) * gaitRate(p, Math.abs(v)) : 0; }
function gaitPhase(a, t) {
  let c = gaitCache.get(a); if (!c) { c = [0]; gaitCache.set(a, c); }
  const n = Math.max(0, Math.floor(t / GAIT_DT));
  for (let i = c.length; i <= n; i++) { const u = (i - .5) * GAIT_DT, p = kStep(a.pose, u, 'stand'); c.push(c[i - 1] + gaitStep(p, localSpeed(a, u)) * GAIT_DT); }
  const p = kStep(a.pose, t, 'stand'), v = localSpeed(a, t);
  return [c[n] + gaitStep(p, v) * (t - n * GAIT_DT) + (a.phase || 0), Math.abs(v)];
}

function poseOf(name, ph, v, lt, since = 1) {
  if (name === 'punch') return POSE.punch(lt, Math.min(.5, since / .3));   // the arm snaps out and stays out
  if (name in GAIT) return v > 1 ? travelPose(name, ph, v) : POSE.stand(lt);   // a walker who isn't moving stands
  return (POSE[name] || POSE.stand)(lt);
}
// stairs: { x, w, h, n } lets a walking actor climb: the body rides the slope and every planted foot rests flat on its own step
function stairY(S, x, ramp) { return ramp ? clamp((x - S.x) / S.w + .5, 0, S.n) * S.h : (x < S.x ? 0 : Math.min(S.n, Math.floor((x - S.x) / S.w) + 1) * S.h); }
function onStairs(S, J, x, s, dir, ph, duty) {
  const body = stairY(S, x, true), feet = J.feet.map((f, i) => { const q = (((ph + i * .5) % 1) + 1) % 1, wx = x + f[0] * s * dir;
    if (q < duty) return [f[0], f[1] - (stairY(S, wx) - body) / s];
    const u = (q - duty) / (1 - duty); return [f[0], f[1] - (stairY(S, wx, true) - body) / s - Math.sin(Math.PI * u) * S.h / s * .75]; });
  return { ...J, feet, hipY: (J.hipY ?? -62) + 5 };
}
function actorState(a, lt, floor) {
  const x = xAt(a, lt), y = kNum(a.y ?? floor, lt), s = kNum(a.s ?? 1, lt), alpha = kNum(a.alpha ?? 1, lt);
  const dir = kStep(a.dir ?? 1, lt, 1);
  const [p0, p1, pk, since] = kName(a.pose, lt, 'stand');
  const [ph, v] = gaitPhase(a, lt);
  let J = poseOf(p1, ph, v, lt, since); if (pk < 1 && p0 !== p1 && p1 !== 'punch') J = lerpJ(poseOf(p0, ph, v, lt), J, eio(pk));
  let rise = 0; if (a.stairs) { rise = stairY(a.stairs, x, true); if (p1 in GAIT && v > 1) J = onStairs(a.stairs, J, x, s, dir, ph, GAIT[p1].duty); }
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
  if (a.soft !== undefined) J = { ...J, soft: a.soft };   // Vil's knee bend: 0 by default, straight legs
  if (a.glow !== undefined) J = { ...J, glow: kNum(a.glow, lt) };
  if (a.phone) J = { ...J, phone: kNum(a.phone, lt) };
  return { x, y: y - rise, s, dir, alpha, J };
}
function faceOf(a, lt) {
  const fsrc = a.face ?? (a.feel ? (Array.isArray(a.feel) ? a.feel.map(([t, n]) => [t, (FEEL[n] || FEEL.neutral).face]) : (FEEL[a.feel] || FEEL.neutral).face) : undefined);
  const [f0, f1, fk] = kName(fsrc, lt, 'neutral');
  const E = blinkLid(fk < 1 && f0 !== f1 ? ex(f0, f1, eio(fk)) : { ...(EXPR[f1] || EXPR.neutral) }, lt + (a.phase || 0) * 1.7, 3.6 + (a.phase || 0) * .4);
  if (fk < 1 && f0 !== f1) { const b = Math.sin(Math.PI * clamp(fk / .7)) ** 2; E.lid = lerp(E.lid ?? 0, 1, b); E.happy = b > .5 ? 0 : E.happy; }   // a face change is acted: the eyes blink through it
  if (a.look) { E.gx = kNum(a.look[0], lt); E.gy = kNum(a.look[1], lt); }
  return E;
}
// Vil speaks: his mouth moves while one of his lines plays (T is film time), unless "talk": false
function talking(T) { if (typeof CUES === 'undefined' || !CUES || !CUES.vo) return 0; for (const v of CUES.vo) { const d = (CUES.voDur || {})[v.id] || 2; if (T >= v.t && T < v.t + d) { const u = T - v.t; if (((CUES.voQuiet || {})[v.id] || []).some(([a, b]) => u > a && u < b)) return 0; const env = Math.min(1, u / .08) * Math.min(1, (d - u) / .15); return env * clamp(.35 + .4 * Math.sin(u * 15.7) * Math.sin(u * 5.3 + 1) + .25 * Math.sin(u * 23)); } } return 0; }
let STAGE_HERO = null;   // where Kit is in the current shot, so Vil's eyes can follow him
function moodOf(a, lt, T) {
  const [m0, m1, mk] = kName(a.mood, lt, 'smug'), A = VMOOD[m0] || VMOOD.smug, B = VMOOD[m1] || VMOOD.smug, k = mk < 1 ? eio(mk) : 1;
  const st = {}; for (const key of new Set([...Object.keys(A), ...Object.keys(B)])) st[key] = lerp(A[key] ?? 0, B[key] ?? 0, k);
  st.scared = (k > .5 ? B : A).scared; if (a.look) st.gx = kNum(a.look[0], lt);
  else if (STAGE_HERO && a.watch !== false) {   // his eyes follow Kit
    const vx = kNum(a.x ?? 640, lt), d = kStep(a.dir ?? 1, lt, 1) < 0 ? -1 : 1, s = kNum(a.s ?? 1, lt);
    st.gx = clamp((STAGE_HERO.x - vx) * d / 260, -1, 1) * .8; st.gy = clamp((STAGE_HERO.hy - (kNum(a.y ?? STAGE_HERO.floor, lt) - 160 * s)) / 300, -.6, .8);
  }
  if (T !== undefined && a.talk !== false) { const m = talking(T); if (m > 0) st.mo = Math.max(st.mo ?? 0, .15) + m * .75; }
  return st;
}
// bust: only the head and shoulders come out of the dark; the body melts away below them (drawn on its own layer, then faded)
let BUST = null;
function bustOf(g, S, paint) {
  const c = g.canvas; if (!BUST) BUST = document.createElement('canvas'); if (BUST.width !== c.width || BUST.height !== c.height) { BUST.width = c.width; BUST.height = c.height; }
  const L = BUST.getContext('2d'); L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, BUST.width, BUST.height); L.setTransform(g.getTransform());
  const r = paint(L), y0 = S.y - 178 * S.s, y1 = S.y - 118 * S.s, f = L.createLinearGradient(0, y0, 0, y1); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)');
  L.globalCompositeOperation = 'destination-out'; L.fillStyle = f; L.fillRect(S.x - 400 * S.s, y0, 800 * S.s, 500 * S.s);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(BUST, 0, 0); g.restore(); return r;
}
// draw one actor; returns its head position in world space (for glows and camera framing)
function drawActor(g, a, lt, floor, T) {
  const S = actorState(a, lt, floor); if (S.alpha <= 0) return null;
  g.save(); g.globalAlpha = clamp(S.alpha);
  let r;
  if (a.who === 'villain' && a.bust) r = bustOf(g, S, L => at(L, S.x, S.y, S.s, S.dir, () => later(L, S.J, moodOf(a, lt, T))));
  else if (a.who === 'villain') r = at(g, S.x, S.y, S.s, S.dir, () => later(g, S.J, moodOf(a, lt, T)));
  else if (a.who === 'folk') { const V = { ...FOLK[(a.look_id ?? a.n ?? 0) % FOLK.length], outfit: a.outfit, kicks: a.kicks }; r = at(g, S.x, S.y, S.s, S.dir, () => kit(g, V, faceOf(a, lt), S.J)); }
  else if (a.who === 'dark') { const lau = a.laugh ? Math.abs(Math.sin(T * 7 + (a.n || 0))) * 6 : 0; r = at(g, S.x, S.y, S.s, S.dir, () => kit(g, DARKV, { ...EXPR.neutral, mc: .9, mo: a.laugh ? .6 : 0, lid: .5 }, { ...S.J, bob: -lau }));
    if (a.laugh) { const hx = S.x + r.head[0] * S.s * S.dir, hy = S.y + (r.head[1] - lau) * S.s; g.strokeStyle = 'rgba(255,70,55,.85)'; g.lineWidth = 4; g.beginPath(); g.arc(hx + 5 * S.dir, hy + 12, 11, .15 * Math.PI, .85 * Math.PI); g.stroke(); } }
  else if (a.who === 'mum') r = at(g, S.x, S.y, S.s, S.dir, () => kit(g, { ...MUM, kicks: a.kicks }, faceOf(a, lt), S.J));
  else { const V = { ...KIT, kicks: a.kicks, outfit: a.outfit !== undefined ? kStep(a.outfit, lt, KIT.outfit) : KIT.outfit }; r = at(g, S.x, S.y, S.s, S.dir, () => kit(g, V, faceOf(a, lt), S.J)); }
  if (a.hat) { const h = a.hat === true ? {} : a.hat, rot = (S.J.tilt || 0) * .7 + (S.J.lean || 0) * .6 + (h.rot ?? -.14); g.save(); g.translate(S.x + r.head[0] * S.s * S.dir, S.y + r.head[1] * S.s); g.scale(S.s * S.dir, S.s); g.rotate(rot); PROPS.partyhat(g, { x: 0, y: h.y ?? -27, s: h.s ?? .7, color: h.color, stripe: h.stripe }); g.restore(); }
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
      const w = Math.abs(A.x - B.x) + 420 * Math.max(A.s, B.s), z = clamp(W / w, .6, 3);
      const hmax = Math.max(A.s, B.s) * 230;
      return [t, (A.x + B.x) / 2 + (o.dx || 0), Math.max(A.y, B.y) - hmax * .5 + (o.dy || 0), o.z ?? z, o.rot ?? 0];
    }
    const A = actorState(act(o.on), t, floor), F = FRAME[o.shot] || FRAME.medium, z = clamp(544 / (F[0] * A.s * F[1]), .6, 9);
    return [t, A.x + (o.dx || 0) * A.s, A.y - F[2] * A.s + (o.dy || 0) * A.s, o.z ?? z, o.rot ?? 0];
  });
  // a follow camera tracks an actor's x between keys (for walks and runs)
  const c = camAt(lt, keys);
  if (sh.follow !== undefined) { const a = (sh.actors || [])[sh.follow]; if (a) c[0] = xAt(a, lt) + (sh.followOffset || 0); }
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
  hand: (g, p, lt) => { const k = p.t !== undefined ? eout(ss(p.t, p.t + .3, lt)) : 1; hand2(g, lerp(p.from?.[0] ?? p.x, p.x, k), lerp(p.from?.[1] ?? p.y, p.y, k), p.s ?? .9, KIT.skin, p.bareArm ? KIT.skin : KIT.hood, p.ang ?? 0); },   // bareArm: true when he wears the sport kit
  // a heavy punching bag hanging from above at x; it swings with Kit's shadowbox combinations (hits: false keeps it still)
  bag: (g, p, lt) => { const x = p.x ?? 760, top = p.top ?? 200, c = (lt * .8) % 1, hit = p.hits === false ? 0 : (c > .1 && c < .5 ? Math.sin((c - .1) / .4 * Math.PI) : 0) + (c > .3 && c < .75 ? Math.sin((c - .3) / .45 * Math.PI) * .8 : 0), ang = hit * .07 + Math.sin(lt * 1.7) * .015;
    g.save(); g.translate(x, -400); g.rotate(-ang); g.strokeStyle = '#3a3846'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, top + 400); g.stroke(); g.translate(0, top + 400);
    g.fillStyle = p.color || '#8c2f2a'; g.beginPath(); g.roundRect(-38, 0, 76, 230, 26); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-38, 40, 76, 10); g.fillRect(-38, 180, 76, 10);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.roundRect(-30, 8, 14, 214, 7); g.fill(); g.restore(); },
  // a test paper with a grade on it (in a hand or on a desk): text, grade, rot, s, t (appears)
  paper: (g, p, lt) => { const a = ss(p.t ?? 0, (p.t ?? 0) + .3, lt); if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(p.x, p.y); g.rotate(p.rot ?? -.06); g.scale(p.s ?? 1, p.s ?? 1);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-56, -70, 120, 150); g.fillStyle = '#f4f1e8'; g.fillRect(-60, -76, 120, 150);
    g.strokeStyle = '#b9c4d8'; g.lineWidth = 2; for (let y = -40; y < 66; y += 14) { g.beginPath(); g.moveTo(-48, y); g.lineTo(48, y); g.stroke(); }
    g.fillStyle = '#3a3448'; g.font = '700 16px Gaegu'; g.textAlign = 'left'; g.fillText(p.text || 'TEST', -48, -52);
    if (p.grade) { const k = p.gradeAt !== undefined ? eout(ss(p.gradeAt, p.gradeAt + .25, lt)) : 1; if (k > 0) { g.save(); g.translate(26, -6); g.scale(lerp(1.8, 1, k), lerp(1.8, 1, k)); g.globalAlpha = a * k; g.fillStyle = '#e2342b'; g.font = '700 64px "Patrick Hand"'; g.textAlign = 'center'; g.fillText(p.grade, 0, 22); g.strokeStyle = '#e2342b'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.stroke(); g.restore(); } }
    g.restore(); },
  // the finish tape: stretched across at x until the runner breaks it at t, then the two ends fall away
  tape: (g, p, lt) => { const x = p.x ?? 2260, y = p.y ?? 470, h = p.w ?? 70, k = p.t !== undefined ? eout(ss(p.t, p.t + .6, lt)) : 0; g.strokeStyle = p.color || '#f4f0e6'; g.lineWidth = 6; g.lineCap = 'round';
    if (k <= 0) { g.beginPath(); g.moveTo(x - h, y - 2); g.quadraticCurveTo(x, y + 4, x + h, y - 2); g.stroke(); return; }
    g.beginPath(); g.moveTo(x - h, y - 2); g.quadraticCurveTo(x - h * .6 + k * 30, y + 30 * k, x - h * .2 + k * 40, y + 80 * k); g.stroke();
    g.beginPath(); g.moveTo(x + h, y - 2); g.quadraticCurveTo(x + h * .6 - k * 10, y + 30 * k, x + h * .2 + k * 70, y + 90 * k); g.stroke(); },
  // Vil breaking apart: dark shards fly outward and fade from (x, y) at t, his red light leaking out
  shards: (g, p, lt) => { const t0 = p.t ?? 0, u = lt - t0; if (u < 0 || u > 2.4) return; const n = p.n ?? 46, R = p.r ?? 160;
    for (let i = 0; i < n; i++) { const a = i * 2.399 + (i % 5) * .3, sp = 220 + (i * 37 % 260), x = p.x + Math.cos(a) * (R * ((i * 13 % 10) / 10) + sp * u), y = p.y + Math.sin(a) * (R * 1.4 * ((i * 7 % 10) / 10) + sp * u * .8) + 120 * u * u, sz = 10 + (i * 11 % 18), f = clamp(1 - u / 2.2);
      g.save(); g.translate(x, y); g.rotate(a + u * (3 + i % 4)); g.globalAlpha = f; g.fillStyle = i % 6 === 0 ? `rgba(${VGLOW},.9)` : '#0b0810'; g.beginPath(); g.moveTo(-sz, -sz * .4); g.lineTo(sz * .8, -sz * .6); g.lineTo(sz * .3, sz * .7); g.closePath(); g.fill(); g.restore(); } },
  // a New Year firework, open in the sky; t: when it bursts (left out: already open)
  firework: (g, p, lt) => { const u = p.t === undefined ? 1 : clamp((lt - p.t) / .9); if (u <= 0) return; const R = (p.r ?? 120) * eout(u), n = p.n ?? 18, c = p.color || '255,181,71', fade = kNum(p.a ?? 1, lt) * (p.t === undefined ? 1 : 1 - ss(p.t + 1.2, p.t + 2.6, lt)); if (fade <= 0) return;
    g.save(); if (p.clip) { g.beginPath(); g.rect(...p.clip); g.clip(); } glow(g, p.x, p.y, R * 1.5, c, .35 * fade); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < n; i++) { const a = (i + ring * .5) / n * 6.2832, r1 = R * (ring ? .6 : 1) * (.92 + .16 * hash(i * 3.7 + ring)), r0 = r1 * .45, dx = Math.cos(a), dy = Math.sin(a), sag = r1 * .1;
      const gr = g.createLinearGradient(p.x + dx * r0, p.y + dy * r0, p.x + dx * r1, p.y + dy * r1 + sag); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(1, `rgba(${c},${.95 * fade})`);
      g.strokeStyle = gr; g.lineWidth = (p.w ?? 3.2); g.beginPath(); g.moveTo(p.x + dx * r0, p.y + dy * r0); g.quadraticCurveTo(p.x + dx * r1 * .8, p.y + dy * r1 * .8, p.x + dx * r1, p.y + dy * r1 + sag); g.stroke();
      g.fillStyle = `rgba(255,250,235,${.9 * fade})`; g.beginPath(); g.arc(p.x + dx * r1, p.y + dy * r1 + sag, (p.w ?? 3.2) * .75, 0, 7); g.fill(); }
    g.restore(); },
  // a paper party hat; x, y is the middle of its brim
  partyhat: (g, p) => { const s = p.s ?? 1; g.save(); g.translate(p.x, p.y); g.rotate(p.rot || 0); g.scale(s, s); g.lineJoin = 'round';
    const cone = () => { g.beginPath(); g.moveTo(-30, 0); g.lineTo(0, -78); g.lineTo(30, 0); g.quadraticCurveTo(0, 12, -30, 0); g.closePath(); };
    g.fillStyle = p.color || '#3f7fd6'; cone(); g.fill(); g.save(); cone(); g.clip(); g.strokeStyle = p.stripe || '#f4f0fa'; g.lineWidth = 9; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-40, -4 - i * 26); g.lineTo(40, -26 - i * 26); g.stroke(); } g.restore();
    g.strokeStyle = '#1b2440'; g.lineWidth = 4; cone(); g.stroke(); g.fillStyle = '#ffb547'; g.beginPath(); g.arc(0, -80, 11, 0, 7); g.fill(); g.lineWidth = 3; g.stroke(); g.restore(); },
  // a pair of running shoes hanging by their tied laces from x, y; dust 0-1 greys them
  shoes: (g, p, lt) => { const s = p.s ?? 1, k = p.dust ?? 0; g.save(); g.globalAlpha *= kNum(p.alpha ?? 1, lt); g.translate(p.x, p.y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
    for (const [dx, len, rot, sh] of [[20, 34, .5, .82], [-12, 56, .75, 1]]) { g.strokeStyle = mix('#f4f0fa', '#8d8a99', k); g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(dx * .3, len * .6, dx, len); g.stroke();
      g.save(); g.translate(dx, len); g.rotate(rot); g.translate(-14, 2); const up = mix(sh < 1 ? '#c9402f' : '#e8503a', '#77707c', k), ink = '#1c1826';
      g.fillStyle = up; g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(-18, -4); g.quadraticCurveTo(-8, 4, 6, -4); g.quadraticCurveTo(20, 10, 40, 13); g.quadraticCurveTo(52, 17, 52, 28); g.lineTo(-20, 28); g.quadraticCurveTo(-26, 12, -18, -4); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = mix('#f4f0fa', '#9b98a6', k); g.beginPath(); g.roundRect(-24, 26, 79, 10, 5); g.fill(); g.stroke();
      g.strokeStyle = mix('#f4f0fa', '#a5a2b0', k); g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(8 + i * 9, 0 + i * 4); g.lineTo(3 + i * 9, 9 + i * 4); g.stroke(); }
      g.restore(); }
    g.restore(); },
  // a pile or tower of loose pages: x, y (its base), w, h (keyed: it grows or shrinks), seed, lit 0-1, warm 0-1 (gold), neat
  tower: (g, p, lt) => paperPile(g, p.x ?? 900, p.y ?? 600, p.w ?? 150, kNum(p.h ?? 300, lt), { seed: p.seed, lit: kNum(p.lit ?? .5, lt), warm: kNum(p.warm ?? 0, lt), neat: p.neat, layer: p.thick }),
  // a staircase of page piles for an actor's "stairs": x (left edge), y (floor), w, h (one step), n, top (landing width), lit: how many steps glow gold (keyed)
  stairs: (g, p, lt) => { const lit = kNum(p.lit ?? 0, lt), show = kNum(p.show ?? p.n, lt);
    for (let i = 0; i < p.n; i++) { const a = clamp(show - i); if (a <= 0) continue; const last = i === p.n - 1, w = last ? (p.top ?? p.w) : p.w, k = clamp(lit - i); g.save(); g.globalAlpha *= a; paperPile(g, p.x + i * p.w + w / 2, p.y + (1 - eout(a)) * 26, w * .985, (i + 1) * p.h, { seed: i + 2, lit: .5 + k * .3, warm: k, neat: true, layer: p.thick ?? p.h / 3 }); g.restore();
      if (k > 0) glow(g, p.x + i * p.w + w / 2, p.y - (i + 1) * p.h, 46, '255,200,110', .3 * k); } },
  // one loose page fluttering down from [x, y] to [x, y] between t0 and t1, then gone (the actor holds it from there)
  sheet: (g, p, lt) => { const k = (lt - p.t0) / (p.t1 - p.t0); if (k < 0 || k >= 1) return; const sw = Math.sin(k * 11) * (1 - k * .8), x = lerp(p.from[0], p.to[0], k) + sw * (p.sway ?? 70), y = lerp(p.from[1], p.to[1], k) - Math.abs(Math.cos(k * 11)) * 10 * (1 - k);
    g.save(); g.translate(x, y); g.rotate(sw * .55 - .08); g.scale(p.s ?? 1, (p.s ?? 1) * lerp(.62, 1, k)); g.fillStyle = '#f4f1ea'; g.fillRect(-35, -46, 70, 92); g.strokeStyle = '#b9c4d8'; g.lineWidth = 1.6; for (let q = -16; q < 40; q += 10) { g.beginPath(); g.moveTo(-29, q); g.lineTo(29, q); g.stroke(); } g.restore(); if (p.glow !== false) glow(g, x, y, 90, '255,235,200', .22); },
  // the kitchen timer (held: true drops its shadow when it is in a hand; use layer mid so the hand is in front): x, y, s, and left (seconds, keyed) or run: [t0, startSeconds, speed]; ring: [t0, t1]
  timer: (g, p, lt, T) => { const L = p.run ? Math.max(0, p.run[1] - Math.max(0, lt - p.run[0]) * (p.run[2] ?? 1)) : kNum(p.left ?? 300, lt); kitchenTimer(g, p.x, p.y, p.s ?? 1, L, T, p.ring && lt > p.ring[0] && lt < p.ring[1], p.held); },
  // a page lying on a table, filling the frame, written on by hand: x, y, s, title, lines [{text, t, d, strike}], hand (true draws Kit's writing hand)
  page: (g, p, lt) => { g.save(); g.translate(p.x ?? 640, p.y ?? 360); g.rotate(p.rot ?? -.03); g.scale(p.s ?? 1, p.s ?? 1);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-292, -300, 600, 760); g.fillStyle = '#f7f2e6'; g.fillRect(-300, -310, 600, 760); g.strokeStyle = '#c3cde0'; g.lineWidth = 2; for (let y = -170; y < 440; y += 62) { g.beginPath(); g.moveTo(-280, y); g.lineTo(280, y); g.stroke(); } g.strokeStyle = 'rgba(217,88,59,.5)'; g.beginPath(); g.moveTo(-236, -310); g.lineTo(-236, 450); g.stroke();
    g.fillStyle = '#4a4458'; g.textAlign = 'left'; g.font = '400 34px "Patrick Hand"'; g.fillText(p.title ?? 'page 1', -220, -238);
    let tip = null; for (const [i, l] of (p.lines || []).entries()) { const k = clamp((lt - l.t) / (l.d ?? 2)), y = -180 + i * 62; g.font = '700 44px Gaegu'; const w = g.measureText(l.text).width; if (k > 0) { g.save(); g.beginPath(); g.rect(-222, y - 44, w * k + 2, 62); g.clip(); g.fillStyle = '#25304f'; g.fillText(l.text, -220, y); g.restore(); tip = [-220 + w * k, y - 8 + (k < 1 ? Math.sin(lt * 17) * 9 : 0)]; }
      if (l.strike !== undefined && lt > l.strike) { const q = clamp((lt - l.strike) / .5); g.strokeStyle = '#25304f'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-224, y - 12); g.lineTo(-224 + (w + 10) * q, y - 16); g.stroke(); tip = [-224 + (w + 10) * q, y - 16]; } }
    if (p.hand) { const rest = [-160, -120], n = tip || rest, k = tip ? ss(0, .5, lt - (p.lines[0].t)) : 0, q = [lerp(rest[0], n[0], k), lerp(rest[1], n[1], k)]; hand2(g, q[0] + 62, q[1] + 74, 1.25, KIT.skin, KIT.hood, -2.25); g.strokeStyle = '#2b3a6b'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0] + 6, q[1] + 7); g.lineTo(q[0] + 96, q[1] + 52); g.stroke(); g.strokeStyle = '#d8d3e4'; g.lineWidth = 5; g.beginPath(); g.moveTo(q[0], q[1] + 4); g.lineTo(q[0] + 10, q[1] + 9); g.stroke();
      g.fillStyle = KIT.skin; g.strokeStyle = rgba(KIT.skin, .42); g.lineWidth = 3.5; g.beginPath(); g.ellipse(q[0] + 50, q[1] + 44, 17, 12, .5, 0, 7); g.fill(); g.stroke(); }
    g.restore(); },
  // the friends' photo: x, y, s, rot, full (true: Kit is in it), t (fades in)
  photo: (g, p, lt) => { const a = ss(p.t ?? 0, (p.t ?? 0) + .8, lt); if (a <= 0) return; g.save(); g.globalAlpha *= a; friendsPhoto(g, p.x, p.y, p.s ?? 1, p.rot, p.full); g.restore(); },
  // a lit window high on a wall, seen from the street: x, y (centre), w, h, light 0-1 (keyed), actors: the real Kit and Vil, cropped by the frame (world x and floor y)
  litwindow: (g, p, lt, T) => { const { x, y } = p, w = p.w ?? 190, h = p.h ?? 170, L = kNum(p.light ?? 1, lt); glow(g, x, y, w * 1.5, '255,200,120', .35 * L);
    g.save(); g.beginPath(); g.rect(x - w / 2, y - h / 2, w, h); g.clip(); g.fillStyle = '#171520'; g.fillRect(x - w / 2, y - h / 2, w, h); g.globalAlpha = clamp(L); g.fillStyle = '#c98f4a'; g.fillRect(x - w / 2, y - h / 2, w, h); g.globalAlpha = 1;
    for (const a of p.actors || []) drawActor(g, a, lt, a.y ?? y + h, T);
    g.restore(); g.strokeStyle = '#3a3444'; g.lineWidth = 9; g.strokeRect(x - w / 2, y - h / 2, w, h); g.fillStyle = '#4a4356'; g.fillRect(x - w / 2 - 12, y + h / 2, w + 24, 10); },
  // a window seen from inside the room: x, y (centre), w, h, open 0-1 (how far the curtains are drawn back, keyed), dawn 0-1 (night to sunrise outside, keyed)
  window: (g, p, lt) => { const { x, y } = p, w = p.w ?? 170, h = p.h ?? 210, o = kNum(p.open ?? 1, lt), d = kNum(p.dawn ?? 0, lt), L = x - w / 2, U = y - h / 2;
    const s = g.createLinearGradient(0, U, 0, U + h); s.addColorStop(0, mix('#141a44', '#e08a78', d)); s.addColorStop(1, mix('#2c3672', '#ffd58a', d)); g.fillStyle = s; g.fillRect(L, U, w, h);
    if (d > .4) { g.fillStyle = `rgba(255,243,206,${ss(.4, 1, d)})`; g.beginPath(); g.arc(x + 14, U + h - 52, 26, 0, 7); g.fill(); }
    const pw = lerp(w / 2 + 4, 26, o); for (const k of [-1, 1]) { const cx = k < 0 ? L - 12 : L + w + 12 - pw; g.fillStyle = mix('#4a2c3c', '#8a4a4c', d); g.fillRect(cx, U - 12, pw, h + 34); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 3; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(cx + pw * i / 4, U - 8); g.lineTo(cx + pw * i / 4, U + h + 20); g.stroke(); } }
    g.fillStyle = '#6a4a40'; g.fillRect(L - 22, U - 18, w + 44, 9); glow(g, x, y, w * 1.6, d > .3 ? '255,205,140' : '150,170,255', (.12 + .4 * d) * o); },
  // sunlight reaching across the room from a window: from [x, y], reach (keyed 0-1), a
  sunbeam: (g, p, lt) => { const k = kNum(p.reach ?? 1, lt); if (k <= 0) return; const [x, y] = p.from, F = p.floor ?? 600, X = lerp(x + 60, p.to ?? 1200, k); beam(g, [[x, y - 90], [x, y + 90], [lerp(x, X, .55), F], [X, F]], '255,214,140', .3 * (p.a ?? 1), .1 * (p.a ?? 1), [x, y], [X, F]); },
  // a low brick wall: x (left), y (floor), cols, rows (full rows), then one brick carried from [x, y] and laid on the next row between t0 and t1
  bricks: (g, p, lt) => { const bw = 62, bh = 30, one = (x, y, r = 0) => { g.save(); g.translate(x + bw / 2, y + bh / 2); g.rotate(r); g.fillStyle = '#b5533c'; g.strokeStyle = '#6e2c20'; g.lineWidth = 3; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw - 3, bh - 3, 4); g.fill(); g.stroke(); g.restore(); };
    for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) one(p.x + c * bw + (r % 2) * bw / 2, p.y - (r + 1) * bh);
    for (let c = 1; c < p.cols; c++) one(p.x + c * bw + (p.rows % 2) * bw / 2, p.y - (p.rows + 1) * bh);
    const k = eio(clamp((lt - p.t0) / (p.t1 - p.t0))); one(lerp(p.from[0], p.x + (p.rows % 2) * bw / 2, k), lerp(p.from[1], p.y - (p.rows + 1) * bh, k) - Math.sin(Math.PI * k) * 14, (1 - k) * -.06); },
  clock: (g, p) => { g.fillStyle = '#0a0b12'; g.beginPath(); g.roundRect(p.x - 10, p.y - 8, 110 * (p.s || 1), 52 * (p.s || 1), 8); g.fill(); seg7(g, p.text || STORY.times.night, p.x, p.y, 14 * (p.s || 1), '#ff4a3a'); },
};

SHOTS.stage = (g, lt, T, sh) => {
  const P = PLACES[sh.place] || PLACES.blank, o = sh.opts || {}, floor = sh.floor ?? P.floor;
  const oo = {}; for (const k in o) oo[k] = kNum(o[k], lt);   // place options may be keyed too
  if (STORY.clean) { oo.bare ??= 1; oo.motes ??= false; oo.skyline ??= false; }   // "clean": true strips every place in the episode to its essentials
  if (STORY.black) oo.black ??= 1;   // "black": true gives the dark places black backgrounds with no blue in them
  const cam = resolveCam(sh, lt, floor);
  const shake = (sh.shake || []).reduce((s, [h, amp, d]) => s + (lt > h ? (amp ?? 14) * Math.exp(-(lt - h) * (d ?? 6)) : 0), 0);
  g.save(); applyCam(g, cam, shake, T);
  P.draw(g, T, oo, cam);
  const props = sh.props || [], actors = sh.actors || [];
  const hero = actors.find(a => (a.who ?? 'hero') === 'hero'); STAGE_HERO = null;
  if (hero) { const H = actorState(hero, lt, floor); STAGE_HERO = { x: H.x, hy: H.y - 170 * H.s, floor }; }
  for (const p of props) if (p.layer === 'back' && PROPS[p.kind]) PROPS[p.kind](g, p, lt, T, cam);
  for (const a of actors) if (a.layer === 'back') drawActor(g, a, lt, floor, T);
  if (P.front) P.front(g, T, oo, cam);
  for (const p of props) if (p.layer === 'mid' && PROPS[p.kind]) PROPS[p.kind](g, p, lt, T, cam);
  for (const a of actors) if (a.layer !== 'back') drawActor(g, a, lt, floor, T);
  for (const p of props) if ((!p.layer || p.layer === 'front') && PROPS[p.kind]) PROPS[p.kind](g, p, lt, T, cam);
  if (P.weather) P.weather(g, T, oo, cam);
  g.restore();
  const L = { ...P.look, ...(oo.black ? { a: 0 } : {}), ...(sh.look || {}) };
  if (L.a > 0) tint(g, L.tint, L.a, 'soft-light');
  for (const f of sh.flash || []) { const k = Math.max(0, 1 - Math.abs(lt - f) * 6); if (k > 0) { g.fillStyle = `rgba(255,250,240,${.8 * k})`; g.fillRect(0, 0, W, H); } }
  vign(g, L.vign ?? .8);
};
