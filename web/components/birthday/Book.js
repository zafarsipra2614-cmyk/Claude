'use client';
import { Canvas, useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Cut, Solid, grain, hill, icing, label, oval, poly, rect, star, toon } from './paper';
import { Fold } from './fold';
import { wind, windAt } from './wind';
import Water from './water';
import Atmosphere from './atmosphere';
import { Banner, Boat, Drifters, Duck, FairyLights, FloatingLantern, Grass, LilyPad, Tree } from './nature';

const W = 6.2, D = 6;
const clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp;
const backOut = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const rnd = (a, b) => a + Math.random() * (b - a);

const glowTexture = () => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

// Anything inside stands up from the floor page as the book opens.
function Pop({ x = 0, z, delay = 0, sway = 0, children }) {
  const hinge = useRef(), body = useRef(), book = useContext(Fold), swing = useRef({ a: 0, v: 0 });
  useFrame((_, dt) => {
    const t = clamp((book.open - 0.15 - delay) / (0.85 - delay), 0, 1);
    hinge.current.rotation.x = -(Math.PI / 2) * (1 - (t > 0 ? backOut(t) : 0));
    hinge.current.visible = book.open > 0.12;
    if (sway && !book.still) {
      // a sprung stick: the wind pushes it over and it wobbles back
      const q = swing.current, step = Math.min(dt, 1 / 30);
      q.v += (-windAt(x) * sway * 55 - q.a * 22 - q.v * 2.4) * step;
      q.a += q.v * step;
      body.current.rotation.z = q.a;
    }
  });
  return <group ref={hinge} position={[x, 0.03, z]}><group ref={body}>{children}</group></group>;
}

function Ground({ children }) {
  const ref = useRef(), book = useContext(Fold);
  useFrame(() => {
    const t = clamp((book.open - 0.45) / 0.55, 0, 1);
    ref.current.visible = t > 0.01;
    ref.current.scale.y = Math.max(0.01, t);
  });
  return <group ref={ref}>{children}</group>;
}

function Bunting({ y }) {
  const flag = poly('flag', [[-0.22, 0], [0.22, 0], [0, -0.42]]);
  const colors = ['#ff6b6b', '#ffb627', '#5ec8a5', '#fffaf2', '#8d6cc4'];
  const group = useRef();
  useFrame(() => group.current.children.forEach((f, i) => {
    const x = -2.6 + i * 0.52;
    f.rotation.x = -windAt(x) * 0.5 + Math.sin(wind.time * 8 - i * 0.9) * windAt(x) * 0.45;
  }));
  return (
    <group ref={group}>
      {Array.from({ length: 11 }, (_, i) => {
        const x = -2.6 + i * 0.52;
        return <Cut key={i} geo={flag} color={colors[i % 5]} at={[x, y - 0.35 * (1 - (x / 2.8) ** 2), 0.1]} rotation={[0, 0, -x * 0.09]} />;
      })}
    </group>
  );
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
    flame.current.rotation.z = Math.sin(t * 0.6) * 0.08 - windAt(x) * 0.45 - book.blow * 0.9;
    flame.current.visible = size.current > 0.02;
  });
  const drop = poly('flame', [[0, 0.34], [0.09, 0.14], [0.1, 0.05], [0.06, -0.02], [0, -0.04], [-0.06, -0.02], [-0.1, 0.05], [-0.09, 0.14]]);
  return (
    <group position={[x, 0, 0]}>
      <Cut geo={rect(0.15, 0.62, 0.03)} color="#8fd3f4" />
      <Cut geo={rect(0.15, 0.1, 0.01)} color="#ff6b6b" at={[0, 0.2, 0.012]} />
      <Cut geo={rect(0.15, 0.1, 0.01)} color="#ff6b6b" at={[0, 0.44, 0.012]} />
      <group position={[0, 0.7, 0.03]} scale={1.4}><group ref={flame}>
        <Cut geo={drop} color="#ffb627" glow={0.75} />
        <Cut geo={drop} color="#fff3b0" glow={0.9} at={[0, 0.02, 0.03]} scale={0.55} />
      </group></group>
      <mesh position={[0, 0.55, 0.1]} onClick={e => { e.stopPropagation(); onLight(); }}>
        <planeGeometry args={[0.42, 1.2]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Sprinkles({ w, h }) {
  const ref = useRef(), N = Math.round(w * 13);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color(), colors = ['#fffaf2', '#8fd3f4', '#8d6cc4', '#fff3b0', '#3d9b7a'];
    for (let i = 0; i < N; i++) {
      o.position.set(rnd(-w / 2 + 0.12, w / 2 - 0.12), rnd(0.1, h - 0.28), 0.065);
      o.rotation.z = rnd(0, 3.1); o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
      ref.current.setColorAt(i, c.set(colors[i % 5]));
    }
    ref.current.instanceMatrix.needsUpdate = true; ref.current.instanceColor.needsUpdate = true;
  }, [w, h, N]);
  return <instancedMesh ref={ref} args={[null, null, N]}><capsuleGeometry args={[0.016, 0.07, 2, 6]} /><meshBasicMaterial /></instancedMesh>;
}

function Strawberry({ at }) {
  return (
    <group position={at}>
      <Solid color="#e63950" rotation-x={Math.PI} at={[0, 0.11, 0]}><coneGeometry args={[0.12, 0.24, 12]} /></Solid>
      <Solid color="#e63950" at={[0, 0.22, 0]} scale={[1, 0.6, 1]}><sphereGeometry args={[0.12, 12, 10]} /></Solid>
      {[0, 1, 2, 3, 4].map(i => <Solid key={i} color="#2f8f66" at={[Math.cos(i * 1.26) * 0.07, 0.29, Math.sin(i * 1.26) * 0.07]} scale={[1, 0.35, 1]}><sphereGeometry args={[0.055, 8, 6]} /></Solid>)}
    </group>
  );
}

function CakeScene({ data, lit, out, onLight, onSplash, halo }) {
  const topper = useMemo(() => label(data.age, { size: 270 }), [data.age]);
  const tiers = [
    { w: 4.2, y: 0.55, h: 0.95, z: 3.45, color: '#ff6b6b' },
    { w: 3.2, y: 1.36, h: 0.95, z: 3.02, color: '#ffb627' },
    { w: 2.3, y: 2.17, h: 0.9, z: 2.6, color: '#5ec8a5' },
  ];
  const grass = useMemo(() => [[-2.6, 2.4, 0.4], [2.6, 2.6, 0.4], [-2.7, 3.8, 0.3], [2.7, 3.9, 0.3], [-1.8, 1.4, 0.5], [1.8, 1.4, 0.5]], []);
  return (
    <>
      <Pop z={0.45} delay={0.02}><Banner text="Happy Birthday" /><FairyLights y={4.55} /></Pop>
      <Pop x={-2.45} z={1.3} delay={0.08}><Tree s={1.15} /></Pop>
      <Pop x={2.45} z={1.7} delay={0.12}><Tree s={0.95} blossom="#ffd36b" /></Pop>
      <Pop z={2.3} delay={0.14}>
        <Cut geo={rect(0.14, 3.9, 0.02)} color="#fffaf2" />
        <group position={[0, 3.98, 0.08]}>
          <Cut geo={star(0.72)} color="#ffd36b" />
          <Cut geo={oval(0.46)} color="#8d6cc4" at={[0, 0, 0.05]} />
          <Cut geo={oval(0.38)} color="#fffaf2" at={[0, 0, 0.09]} />
          <mesh position={[0, 0, 0.15]}><planeGeometry args={[0.74, 0.74]} /><meshBasicMaterial map={topper} transparent /></mesh>
        </group>
      </Pop>
      {/* cake stand */}
      <Pop z={3.62} delay={0.18}>
        <Cut geo={poly('stand', [[-0.75, 0], [0.75, 0], [0.22, 0.14], [0.18, 0.4], [-0.18, 0.4], [-0.22, 0.14]], 0.16)} color="#c9b6f2" />
        <Cut geo={rect(4.75, 0.17, 0.08, 0.3)} color="#c9b6f2" at={[0, 0.38, -0.14]} />
      </Pop>
      {tiers.map((t, i) => (
        <Pop key={i} z={t.z} delay={0.2 + i * 0.07}>
          <Cut geo={rect(0.5, t.y + 0.1, 0.02)} color="#fffaf2" at={[0, 0, -0.06]} />
          <group position={[0, t.y, 0]}>
            <Cut geo={rect(t.w, t.h, 0.14, 0.05)} color={t.color} />
            <Sprinkles w={t.w} h={t.h} />
            <Cut geo={icing(t.w + 0.14)} color="#fffaf2" at={[0, t.h - 0.1, 0.05]} />
            {/* piped rosettes along the foot of each tier */}
            {Array.from({ length: Math.floor(t.w / 0.2) }, (_, k, n = Math.floor(t.w / 0.2)) => (
              <Solid key={k} color={k % 2 ? '#fffaf2' : '#ffd0dc'} at={[(k - (n - 1) / 2) * 0.2, 0.05, 0.08]}><dodecahedronGeometry args={[0.085, 0]} /></Solid>
            ))}
            {i < 2 && [-1, 1].flatMap(side => [0, 1].map(k => <Strawberry key={`${side}${k}`} at={[side * (t.w / 2 - 0.16 - k * 0.24), t.h + 0.02, 0.1]} />))}
          </group>
          {i === 2 && (
            <group position={[0, t.y + t.h + 0.04, 0.1]}>
              {[-0.84, -0.42, 0, 0.42, 0.84].map((x, k) => <Candle key={x} x={x} lit={lit > k} out={out} onLight={onLight} />)}
            </group>
          )}
        </Pop>
      ))}
      <Ground>
      <Grass color="#5ec8a5" spots={grass} count={170} />
      <Water deep="#1d5f8f" shallow="#4fc0c9" sky="#e98a9a" sun="#ffe3a8" onSplash={onSplash} />
      <Boat x={-1.6} z={4.9} sail="#ff6b6b" />
      <Boat x={0.3} z={5.3} sail="#ffb627" />
      <Boat x={1.7} z={4.7} sail="#8d6cc4" />
      </Ground>
      <Drifters colors={['#ff8fc0', '#fff0f4', '#ffd36b']} />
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
        <mesh position={[0, 0, 0.2]} onClick={e => { e.stopPropagation(); if (e.delta <= 8) onPop(i); }}>
          <circleGeometry args={[0.85, 20]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </Pop>
  );
}

function BalloonScene({ data, popped, onPop, onSplash }) {
  const grass = useMemo(() => [[-2.5, 2.6, 0.55], [2.5, 2.9, 0.55], [-2.7, 4, 0.3], [2.7, 4.1, 0.3], [-0.6, 2.4, 0.7], [0.8, 3, 0.6], [-1.9, 1.7, 0.7], [2, 1.8, 0.7]], []);
  return (
    <>
      <Pop z={0.3}><Bunting y={5.75} /></Pop>
      <Pop x={-2.6} z={1.5} delay={0.12}><Tree s={1.2} /></Pop>
      <Pop x={2.65} z={2.6} delay={0.16}><Tree s={0.8} blossom="#fff0f4" /></Pop>
      <Pop z={0.5}><Cut geo={oval(0.7)} color="#fff3b0" glow={0.3} at={[2, 4.9, 0]} /><Cloud at={[-1.9, 5, 0.05]} s={0.9} /></Pop>
      <Pop x={-1.2} z={0.9} delay={0.05}><Cut geo={hill(4.4, 1.9)} color="#3d9b7a" /></Pop>
      <Pop x={1.4} z={1.15} delay={0.1}><Cut geo={hill(4, 1.4)} color="#5ec8a5" /></Pop>
      {BALLOONS.map((b, i) => <Balloon key={i} spec={b} i={i} wish={data.wishes[i] ?? ''} popped={popped.includes(i)} onPop={onPop} />)}
      {Array.from({ length: 14 }, (_, i) => (
        <Pop key={i} x={(i % 2 ? 1 : -1) * (1.7 + (i % 7) * 0.18)} z={2.7 + (i % 5) * 0.3} delay={0.25 + i * 0.015} sway={0.09}>
          <Cut geo={rect(0.035, 0.3, 0.01)} color="#2f7d61" />
          {[0, 1, 2, 3, 4].map(k => <Cut key={k} geo={oval(0.07)} color={['#fffaf2', '#ff8fc0', '#ffb627'][i % 3]} at={[Math.cos(k * 1.26) * 0.085, 0.36 + Math.sin(k * 1.26) * 0.085, 0.01]} />)}
          <Cut geo={oval(0.055)} color="#ffd23f" at={[0, 0.36, 0.05]} />
        </Pop>
      ))}
      <Ground>
      <Grass color="#2f9e6e" spots={grass} count={420} />
      <Water deep="#1f6fa8" shallow="#6fd3d0" sky="#d6f4ff" onSplash={onSplash} />
      <Duck x={-1.3} z={5} />
      <Duck x={-0.65} z={5.3} s={0.65} />
      <Duck x={1.5} z={4.75} turn={Math.PI} />
      <LilyPad x={0.35} z={4.65} flower />
      <LilyPad x={2.05} z={5.2} />
      <LilyPad x={-2.1} z={4.6} />
      </Ground>
      <Drifters colors={['#8ee08e', '#ffd36b', '#fffaf2']} />
    </>
  );
}

function GiftScene({ data, unwrapped, onUnwrap, onSplash, halo }) {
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
      <Pop z={0.3}><FairyLights y={5.85} sag={0.35} count={13} /></Pop>
      <Pop x={-2.55} z={2.1} delay={0.14}><Tree s={1} leaf="#2c5f77" blossom="#fff3b0" /></Pop>
      <Pop x={2.65} z={2.4} delay={0.18}><Tree s={0.85} leaf="#2c5f77" blossom="#ff8fc0" /></Pop>
      <Pop x={-2.1} z={1.3} delay={0.08}><Cut geo={hill(2.6, 1.6)} color="#3b2a63" /></Pop>
      <Pop x={2} z={1.5} delay={0.12}><Cut geo={hill(3, 1.2)} color="#4a3578" /></Pop>
      <Pop z={2.7} delay={0.15}>
        <group ref={letter} position={[0, 0.2, -0.2]}>
          <Cut geo={rect(3.3, 2.25, 0.12)} color="#fffaf2" glow={0.4} />
          <Cut geo={rect(3.05, 2, 0.1, 0.01)} color="#ffe2c4" glow={0.4} at={[0, 0.125, 0.045]} />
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
      {[[-1.55, 3.9, '#5ec8a5'], [1.7, 3.95, '#8fd3f4']].map(([x, z, c], i) => (
        <Pop key={i} x={x} z={z} delay={0.35 + i * 0.05}>
          <Cut geo={rect(0.62, 0.5, 0.05, 0.2)} color={c} /><Cut geo={rect(0.12, 0.5, 0.01, 0.02)} color="#fffaf2" at={[0, 0, 0.2]} />
          {[-1, 1].map(k => <Cut key={k} geo={oval(0.13, 0.08)} color="#fffaf2" at={[k * 0.11, 0.55, 0.1]} rotation={[0, 0, k * 0.5]} />)}
        </Pop>
      ))}
      <Ground>
      <Water deep="#0d1a4a" shallow="#2d5b9c" sky="#6d63c4" sun="#ffeaa8" night={1} onSplash={onSplash} />
      <FloatingLantern x={-1.8} z={4.85} color="#ffb04a" halo={halo} />
      <FloatingLantern x={-0.5} z={5.35} color="#ff7a9a" halo={halo} />
      <FloatingLantern x={0.7} z={4.65} color="#ffd36b" halo={halo} />
      <LilyPad x={-0.9} z={4.6} flower />
      </Ground>
      <Drifters fireflies colors={['#ffe58a', '#b9ff9e']} />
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

export default function Book({ book, data, spread, lit, out, popped, unwrapped, burst, onLight, onPop, onUnwrap, onSplash, onReady }) {
  const halo = useMemo(glowTexture, []);
  return (
    <Canvas flat shadows="soft" dpr={[1, 1.6]} camera={{ fov: 40, near: 0.1, far: 120 }} onCreated={onReady} gl={{ antialias: false }}>
      <Fold.Provider value={book}>
        <Rig />
        <Atmosphere spread={spread} candles={out ? 0 : lit} />
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.27, 3]} receiveShadow><planeGeometry args={[60, 60]} /><shadowMaterial opacity={0.35} /></mesh>
        <Pages data={data} spread={spread}>
          {spread === 0 && <CakeScene data={data} lit={lit} out={out} onLight={onLight} onSplash={onSplash} halo={halo} />}
          {spread === 1 && <BalloonScene data={data} popped={popped} onPop={onPop} onSplash={onSplash} />}
          {spread === 2 && <GiftScene data={data} unwrapped={unwrapped} onUnwrap={onUnwrap} onSplash={onSplash} halo={halo} />}
        </Pages>
        <Confetti burst={burst} />
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={1} intensity={0.5} radius={0.6} />
          <Vignette darkness={0.5} offset={0.3} />
        </EffectComposer>
      </Fold.Provider>
    </Canvas>
  );
}
