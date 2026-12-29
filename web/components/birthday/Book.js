'use client';
import { Canvas, useFrame } from '@react-three/fiber';
import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Cut, grain, hill, icing, label, oval, poly, rect, star } from './paper';

const W = 6.2, D = 6;
const clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp;
const backOut = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const Fold = createContext(null);

// Anything inside stands up from the floor page as the book opens.
function Pop({ x = 0, z, delay = 0, sway = 0, children }) {
  const hinge = useRef(), body = useRef(), book = useContext(Fold);
  useFrame(({ clock }) => {
    const t = clamp((book.open - 0.15 - delay) / (0.85 - delay), 0, 1);
    hinge.current.rotation.x = -(Math.PI / 2) * (1 - (t > 0 ? backOut(t) : 0));
    hinge.current.visible = book.open > 0.12;
    if (sway && !book.still) body.current.rotation.z = Math.sin(clock.elapsedTime * 1.3 + x * 3) * sway;
  });
  return <group ref={hinge} position={[x, 0.03, z]}><group ref={body}>{children}</group></group>;
}

function Bunting({ y }) {
  const flag = poly('flag', [[-0.22, 0], [0.22, 0], [0, -0.42]]);
  const colors = ['#ff6b6b', '#ffb627', '#5ec8a5', '#fffaf2', '#8d6cc4'];
  return Array.from({ length: 11 }, (_, i) => {
    const x = -2.6 + i * 0.52;
    return <Cut key={i} geo={flag} color={colors[i % 5]} at={[x, y - 0.35 * (1 - (x / 2.8) ** 2), 0.06]} rotation={[0, 0, -x * 0.09]} />;
  });
}

function Cloud({ at, s = 1 }) {
  return (
    <group position={at} scale={s}>
      {[[-0.42, 0, 0.34], [0, 0.14, 0.48], [0.46, -0.02, 0.32], [0.05, -0.12, 0.34]].map(([x, y, r], i) => (
        <Cut key={i} geo={oval(r)} color="#fffaf2" at={[x, y, i * 0.012]} />
      ))}
    </group>
  );
}

function Candle({ x, lit, out, onLight }) {
  const flame = useRef(), book = useContext(Fold);
  const size = useRef(0);
  useFrame(({ clock }, dt) => {
    size.current = damp(size.current, lit && !out ? 1 : 0, 9, dt);
    const t = clock.elapsedTime * 11 + x * 9;
    flame.current.scale.setScalar(size.current * (1 + Math.sin(t) * 0.07));
    flame.current.rotation.z = Math.sin(t * 0.6) * 0.08 + book.blow * 0.9;
    flame.current.visible = size.current > 0.02;
  });
  const drop = poly('flame', [[0, 0.34], [0.09, 0.14], [0.1, 0.05], [0.06, -0.02], [0, -0.04], [-0.06, -0.02], [-0.1, 0.05], [-0.09, 0.14]]);
  return (
    <group position={[x, 0, 0]}>
      <Cut geo={rect(0.15, 0.62, 0.03)} color="#8fd3f4" />
      <Cut geo={rect(0.15, 0.1, 0.01)} color="#ff6b6b" at={[0, 0.2, 0.012]} />
      <Cut geo={rect(0.15, 0.1, 0.01)} color="#ff6b6b" at={[0, 0.44, 0.012]} />
      <group position={[0, 0.7, 0.03]} scale={1.4}><group ref={flame}>
        <Cut geo={drop} color="#ffb627" glow={1.4} />
        <Cut geo={drop} color="#fff3b0" glow={1.4} at={[0, 0.02, 0.03]} scale={0.55} />
      </group></group>
      <mesh position={[0, 0.55, 0.1]} onClick={e => { e.stopPropagation(); onLight(); }}>
        <planeGeometry args={[0.42, 1.2]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function CakeScene({ data, lit, out, onLight }) {
  const topper = useMemo(() => label(data.age, { size: 270 }), [data.age]);
  const tiers = [
    { w: 4.4, y: 0.34, h: 1.0, z: 3.5, color: '#ff6b6b' },
    { w: 3.3, y: 1.2, h: 1.0, z: 3.05, color: '#ffb627' },
    { w: 2.3, y: 2.06, h: 0.95, z: 2.6, color: '#5ec8a5' },
  ];
  return (
    <>
      <Pop z={0.45} delay={0.02}><Bunting y={5} /></Pop>
      <Pop x={-2.05} z={1.1} delay={0.08} sway={0.02}><Cut geo={rect(0.06, 3.1, 0.02)} color="#fffaf2" /><Cloud at={[0, 3.3, 0.06]} /></Pop>
      <Pop x={2.05} z={1.4} delay={0.12} sway={0.02}><Cut geo={rect(0.06, 2.6, 0.02)} color="#fffaf2" /><Cloud at={[0, 2.8, 0.06]} s={0.85} /></Pop>
      <Pop z={2.45} delay={0.14}>
        <Cut geo={rect(0.14, 4.1, 0.02)} color="#fffaf2" />
        <group position={[0, 4.15, 0.06]}>
          <Cut geo={oval(0.62)} color="#8d6cc4" />
          <Cut geo={oval(0.5)} color="#fffaf2" at={[0, 0, 0.03]} />
          <mesh position={[0, 0, 0.085]}><planeGeometry args={[0.95, 0.95]} /><meshBasicMaterial map={topper} transparent /></mesh>
        </group>
      </Pop>
      {tiers.map((t, i) => (
        <Pop key={i} z={t.z} delay={0.2 + i * 0.07}>
          <Cut geo={rect(0.5, t.y + 0.1, 0.02)} color="#fffaf2" at={[0, 0, -0.06]} />
          <group position={[0, t.y, 0]}>
            <Cut geo={rect(t.w, t.h)} color={t.color} />
            <Cut geo={icing(t.w + 0.14)} color="#fffaf2" at={[0, t.h - 0.1, 0.04]} />
            {Array.from({ length: Math.floor(t.w / 0.55) }, (_, k, n = Math.floor(t.w / 0.55)) => (
              <Cut key={k} geo={oval(0.09)} color={['#fffaf2', '#8d6cc4'][k % 2]} at={[(k - (n - 1) / 2) * 0.55, 0.34, 0.055]} />
            ))}
          </group>
          {i === 2 && (
            <group position={[0, t.y + t.h + 0.04, 0.08]}>
              {[-0.84, -0.42, 0, 0.42, 0.84].map((x, k) => <Candle key={x} x={x} lit={lit > k} out={out} onLight={onLight} />)}
            </group>
          )}
        </Pop>
      ))}
      <Pop z={4.3} delay={0.42}>
        <Cut geo={rect(5, 0.42, 0.18)} color="#8d6cc4" />
      </Pop>
      {[[-2.4, 5, '#ffb627'], [2.35, 5.2, '#5ec8a5'], [-1.5, 5.45, '#fffaf2'], [1.55, 5.4, '#ff6b6b']].map(([x, z, c], i) => (
        <Pop key={i} x={x} z={z} delay={0.45 + i * 0.03} sway={0.06}>
          <Cut geo={rect(0.05, 0.5, 0.01)} color="#fffaf2" /><Cut geo={star(0.28)} color={c} at={[0, 0.65, 0.04]} />
        </Pop>
      ))}
    </>
  );
}

const BALLOONS = [
  { x: -1.9, z: 2.2, h: 3.4, color: '#ff6b6b' }, { x: 0.05, z: 1.3, h: 4.6, color: '#8d6cc4' },
  { x: 1.9, z: 2.0, h: 3.8, color: '#ffb627' }, { x: -0.95, z: 3.7, h: 2.3, color: '#3f9bd8' },
  { x: 1.1, z: 3.9, h: 2.0, color: '#ff8fc0' },
];

function Balloon({ spec, i, wish, popped, onPop }) {
  const word = useMemo(() => label(wish, { w: 512, h: 192, size: 110 }), [wish]);
  const skin = useRef(), tag = useRef(), size = useRef(1);
  useFrame(({ clock }, dt) => {
    size.current = damp(size.current, popped ? 0 : 1, popped ? 26 : 6, dt);
    skin.current.scale.setScalar(size.current * (1 + Math.sin(clock.elapsedTime * 2 + i) * 0.015));
    skin.current.visible = size.current > 0.03;
    tag.current.scale.setScalar(damp(tag.current.scale.x, popped ? 1 : 0.001, 9, dt));
    tag.current.visible = tag.current.scale.x > 0.02;
  });
  return (
    <Pop x={spec.x} z={spec.z} delay={0.08 * i} sway={0.045}>
      <Cut geo={rect(0.035, spec.h, 0.01)} color="#fffaf2" />
      <group position={[0, spec.h + 0.55, 0.05]}>
        <group ref={skin}>
          <Cut geo={oval(0.62, 0.76)} color={spec.color} />
          <Cut geo={oval(0.09, 0.19)} color="#fffaf2" at={[-0.28, 0.27, 0.045]} rotation={[0, 0, -0.6]} />
          <Cut geo={poly('knot', [[-0.13, -0.92], [0.13, -0.92], [0, -0.72]])} color={spec.color} />
        </group>
        <group ref={tag} position={[0, 0, 0.1]} scale={0.001}>
          <Cut geo={rect(1.7, 0.66, 0.2)} color="#fffaf2" at={[0, -0.33, 0]} />
          <mesh position={[0, 0, 0.055]}><planeGeometry args={[1.6, 0.6]} /><meshBasicMaterial map={word} transparent /></mesh>
        </group>
        <mesh position={[0, 0, 0.2]} onClick={e => { e.stopPropagation(); onPop(i); }}>
          <circleGeometry args={[0.85, 20]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </Pop>
  );
}

function BalloonScene({ data, popped, onPop }) {
  return (
    <>
      <Pop z={0.5}><Cut geo={oval(0.7)} color="#fff3b0" glow={0.3} at={[2, 4.9, 0]} /><Cloud at={[-1.9, 5, 0.05]} s={0.9} /></Pop>
      <Pop x={-1.2} z={0.9} delay={0.05}><Cut geo={hill(4.4, 1.9)} color="#3d9b7a" /></Pop>
      <Pop x={1.4} z={1.15} delay={0.1}><Cut geo={hill(4, 1.4)} color="#5ec8a5" /></Pop>
      {BALLOONS.map((b, i) => <Balloon key={i} spec={b} i={i} wish={data.wishes[i] ?? ''} popped={popped.includes(i)} onPop={onPop} />)}
      {Array.from({ length: 9 }, (_, i) => (
        <Pop key={i} x={-2.6 + i * 0.65} z={4.8 + (i % 2) * 0.45} delay={0.3 + i * 0.02} sway={0.07}>
          <Cut geo={rect(0.05, 0.4, 0.01)} color="#2f7d61" />
          <Cut geo={star(0.2)} color={['#fffaf2', '#ff8fc0', '#ffb627'][i % 3]} at={[0, 0.5, 0.04]} />
        </Pop>
      ))}
    </>
  );
}

function GiftScene({ data, unwrapped, onUnwrap }) {
  const card = useMemo(() => label(`Happy birthday\n${data.name}`, { w: 768, h: 512, size: 96 }), [data.name]);
  const lid = useRef(), letter = useRef(), ribbon = useRef(), k = useRef(0);
  useFrame((_, dt) => {
    k.current = damp(k.current, unwrapped ? 1 : 0, 2.6, dt);
    const v = k.current;
    lid.current.position.set(v * 2.05, 1.75 + Math.sin(Math.min(v, 1) * Math.PI) * 1.8 - v * 1.45, v * 1.5);
    lid.current.rotation.z = -v * 0.45;
    letter.current.position.y = 0.2 + v * 2.3;
    letter.current.scale.setScalar(0.45 + v * 0.55);
    ribbon.current.scale.setScalar(1 - clamp(v * 3, 0, 0.999));
  });
  const tap = e => { e.stopPropagation(); onUnwrap(); };
  return (
    <>
      <Pop z={0.5}>
        <group position={[1.9, 4.9, 0]}><Cut geo={oval(0.6)} color="#fff3b0" glow={0.5} /><Cut geo={oval(0.52)} color="#3b2a63" at={[0.26, 0.14, 0.03]} /></group>
        {[[-2.4, 5.2], [-1.3, 4.3], [-0.2, 5.4], [0.8, 4.4], [2.5, 3.6], [-2.6, 3.3]].map(([x, y], i) => <Cut key={i} geo={star(0.14 + (i % 3) * 0.05)} color="#fff3b0" glow={0.6} at={[x, y, 0]} />)}
      </Pop>
      <Pop x={-2.1} z={1.3} delay={0.08}><Cut geo={hill(2.6, 1.6)} color="#3b2a63" /></Pop>
      <Pop x={2} z={1.5} delay={0.12}><Cut geo={hill(3, 1.2)} color="#4a3578" /></Pop>
      <Pop z={2.7} delay={0.15}>
        <group ref={letter} position={[0, 0.2, -0.2]}>
          <Cut geo={rect(3.3, 2.25, 0.12)} color="#fffaf2" />
          <Cut geo={rect(3.05, 2, 0.1, 0.01)} color="#ffe2c4" at={[0, 0.125, 0.045]} />
          <mesh position={[0, 1.12, 0.062]}><planeGeometry args={[3, 2]} /><meshBasicMaterial map={card} transparent /></mesh>
        </group>
      </Pop>
      <Pop z={3.4} delay={0.25}>
        <group onClick={tap}>
          <Cut geo={rect(2.6, 1.75, 0.08, 0.5)} color="#ff6b6b" />
          <Cut geo={rect(0.42, 1.75, 0.02, 0.03)} color="#ffb627" at={[0, 0, 0.5]} />
          <group ref={lid} position={[0, 1.75, 0]}>
            <Cut geo={rect(2.85, 0.42, 0.08, 0.6)} color="#ff8585" at={[0, 0, -0.04]} />
            <Cut geo={rect(0.46, 0.42, 0.02, 0.03)} color="#ffb627" at={[0, 0, 0.57]} />
            <group ref={ribbon} position={[0, 0.42, 0.3]}>
              {[-1, 1].map(s => <Cut key={s} geo={oval(0.42, 0.24)} color="#ffb627" at={[s * 0.36, 0.22, 0]} rotation={[0, 0, s * 0.45]} />)}
              <Cut geo={oval(0.17)} color="#ffd36b" at={[0, 0.1, 0.05]} />
            </group>
          </group>
        </group>
      </Pop>
      {[[-2.2, 4.6, '#5ec8a5'], [2.25, 4.8, '#8fd3f4'], [-1.4, 5.3, '#ff8fc0']].map(([x, z, c], i) => (
        <Pop key={i} x={x} z={z} delay={0.35 + i * 0.05}>
          <Cut geo={rect(0.75, 0.6, 0.05, 0.2)} color={c} /><Cut geo={rect(0.14, 0.6, 0.01, 0.02)} color="#fffaf2" at={[0, 0, 0.2]} />
        </Pop>
      ))}
    </>
  );
}

function Confetti({ burst }) {
  const ref = useRef(), N = 260;
  const bits = useMemo(() => Array.from({ length: N }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), a: 0, age: 9 })), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    const c = new THREE.Color(), colors = ['#ff6b6b', '#ffb627', '#5ec8a5', '#8fd3f4', '#ff8fc0', '#fffaf2'];
    bits.forEach((_, i) => ref.current.setColorAt(i, c.set(colors[i % colors.length])));
    ref.current.instanceColor.needsUpdate = true;
  }, [bits]);
  const book = useContext(Fold);
  useEffect(() => {
    if (!burst || book.still) return;
    for (const b of bits) { b.p.set(rnd(-0.5, 0.5), 3.2, 3); b.v.set(rnd(-4, 4), rnd(1, 8), rnd(-1.5, 3)); b.a = rnd(0, 6); b.age = rnd(-0.2, 0); }
  }, [burst, bits, book]);
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    bits.forEach((b, i) => {
      b.age += step;
      const live = b.age > 0 && b.age < 4;
      if (live) { b.v.multiplyScalar(1 - 1.5 * step); b.v.y -= 4.5 * step; b.p.addScaledVector(b.v, step); b.p.y = Math.max(0.08, b.p.y); b.a += step * 5; }
      o.position.copy(b.p); o.rotation.set(b.a, b.a * 0.6, b.a * 0.3); o.scale.setScalar(live ? 1 : 0); o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[null, null, N]} frustumCulled={false}>
      <planeGeometry args={[0.14, 0.09]} /><meshBasicMaterial side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

export const SPREADS = [
  { back: '#3f9bd8', floor: '#8fd3f4' },
  { back: '#8fd3f4', floor: '#4fb08f' },
  { back: '#3b2a63', floor: '#5d478f' },
];

function Pages({ data, spread, children }) {
  const back = useRef(), book = useContext(Fold);
  const cover = useMemo(() => label(`Happy birthday\n${data.name}\nopen me`, { w: 1024, h: 1024, size: 118, color: '#fffaf2' }), [data.name]);
  useFrame(() => { back.current.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, -0.06, book.open); });
  const c = SPREADS[spread];
  return (
    <>
      {/* cover boards and floor page */}
      <mesh position={[0, -0.16, D / 2]} receiveShadow castShadow><boxGeometry args={[W + 0.3, 0.2, D + 0.2]} /><meshStandardMaterial color="#c2415b" map={grain()} roughness={0.9} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, D / 2]} receiveShadow><planeGeometry args={[W, D]} /><meshStandardMaterial color={c.floor} map={grain()} roughness={1} /></mesh>
      <group ref={back} position={[0, 0.06, 0]}>
        <mesh position={[0, D / 2, 0]} receiveShadow><planeGeometry args={[W, D]} /><meshStandardMaterial color={c.back} emissive={c.back} emissiveIntensity={0.18} map={grain()} roughness={1} /></mesh>
        <mesh position={[0, D / 2, -0.06]} castShadow><boxGeometry args={[W + 0.3, D + 0.1, 0.1]} /><meshStandardMaterial color="#c2415b" map={grain()} roughness={0.9} /></mesh>
        <group position={[0, D / 2, -0.12]} rotation={[Math.PI, 0, 0]}>
          <mesh><planeGeometry args={[5.4, 5.4]} /><meshBasicMaterial map={cover} transparent /></mesh>
          {[[-2.3, 2.3], [2.3, 2.3], [-2.3, -2.3], [2.3, -2.3], [0, 2.1], [0, -2.2]].map(([x, y], i) => <Cut key={i} geo={star(0.26)} color={['#ffb627', '#fffaf2'][i % 2]} at={[x, y, 0]} />)}
        </group>
      </group>
      {children}
    </>
  );
}

function Rig() {
  const book = useContext(Fold);
  const from = useMemo(() => new THREE.Vector3(), []), at = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const o = clamp(book.open, 0, 1), k = Math.max(1, 0.7 / (size.width / size.height));
    at.set(0, THREE.MathUtils.lerp(0, 2.85, o), THREE.MathUtils.lerp(3, 2, o));
    from.set(book.look * 3.5, THREE.MathUtils.lerp(12.5, 5, o), THREE.MathUtils.lerp(5, 12.5, o)).multiplyScalar(k);
    camera.position.copy(at).add(from);
    camera.lookAt(at);
    book.look = damp(book.look, book.drag, 4, 1 / 60);
  });
  return null;
}

export default function Book({ book, data, spread, lit, out, popped, unwrapped, burst, onLight, onPop, onUnwrap, onReady }) {
  return (
    <Canvas flat shadows="soft" dpr={[1, 1.75]} camera={{ fov: 40, near: 0.1, far: 100 }} onCreated={onReady} gl={{ alpha: true }}>
      <Fold.Provider value={book}>
        <Rig />
        <hemisphereLight args={['#fff5e6', '#5a3d6b', 1.5]} />
        <directionalLight position={[-4, 9, 9]} intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} shadow-radius={5} shadow-bias={-0.0005}
          shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={9} shadow-camera-bottom={-6} />
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.27, 3]} receiveShadow><planeGeometry args={[60, 60]} /><shadowMaterial opacity={0.35} /></mesh>
        <Pages data={data} spread={spread}>
          {spread === 0 && <CakeScene data={data} lit={lit} out={out} onLight={onLight} />}
          {spread === 1 && <BalloonScene data={data} popped={popped} onPop={onPop} />}
          {spread === 2 && <GiftScene data={data} unwrapped={unwrapped} onUnwrap={onUnwrap} />}
        </Pages>
        <Confetti burst={burst} />
      </Fold.Provider>
    </Canvas>
  );
}
