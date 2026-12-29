'use client';
import { useFrame } from '@react-three/fiber';
import { useContext, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Cut, Solid, grain, label, oval, poly, rect, toon, toonRamp } from './paper';
import { wind, windAt } from './wind';
import { Fold } from './fold';

const rnd = (a, b) => a + Math.random() * (b - a);

// A real cloth simulation (position-based): pinned along the top, pushed by the wind.
export function Banner({ text, width = 4.4, height = 0.95, y = 5.75 }) {
  const COLS = 24, ROWS = 6, book = useContext(Fold);
  const geo = useMemo(() => new THREE.PlaneGeometry(width, height, COLS, ROWS), [width, height]);
  const map = useMemo(() => label(text, { w: 1024, h: 224, size: 118, bg: '#fff4e2', color: '#a3284a' }), [text]);
  const sim = useMemo(() => {
    const p = geo.attributes.position, pts = [], links = [];
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const row = Math.floor(i / (COLS + 1)), col = i % (COLS + 1);
      pts.push({ p: v.clone(), old: v.clone(), pin: row === 0 && col % 6 === 0, col, row });
      if (col) links.push([i - 1, i]);
      if (row) links.push([i - COLS - 1, i]);
    }
    return { pts, links: links.map(([a, b]) => [a, b, pts[a].p.distanceTo(pts[b].p)]) };
  }, [geo]);
  const d = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, delta) => {
    if (book.still) return;
    const dt = Math.min(delta, 1 / 30);
    for (const q of sim.pts) {
      if (q.pin) continue;
      d.copy(q.p).sub(q.old).multiplyScalar(0.96);
      q.old.copy(q.p);
      q.p.add(d);
      q.p.y -= 3.2 * dt * dt;
      const gust = windAt(q.p.x);
      q.p.z += (gust * 5 + Math.sin(wind.time * 7 - q.col * 0.6 + q.row) * gust * 6) * dt * dt;
      q.p.x += gust * 0.7 * dt * dt;
    }
    for (let n = 0; n < 5; n++) for (const [a, b, rest] of sim.links) {
      const A = sim.pts[a], B = sim.pts[b];
      d.copy(B.p).sub(A.p);
      const len = d.length() || 1, k = (len - rest) / len / 2;
      if (!A.pin) A.p.addScaledVector(d, B.pin ? k * 2 : k);
      if (!B.pin) B.p.addScaledVector(d, A.pin ? -k * 2 : -k);
    }
    sim.pts.forEach((q, i) => geo.attributes.position.setXYZ(i, q.p.x, q.p.y, Math.max(q.p.z, -0.12)));
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  });
  return (
    <group position={[0, y - height / 2, 0.2]}>
      <mesh geometry={geo} castShadow><meshToonMaterial map={map} gradientMap={toonRamp()} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.22} /></mesh>
      <Solid color="#c8963a" at={[0, height / 2, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.025, 0.025, width + 0.3, 8]} /></Solid>
      {[-1, 1].map(s => <Solid key={s} color="#ffd36b" at={[s * (width / 2 + 0.17), height / 2, 0]}><sphereGeometry args={[0.08, 12, 12]} /></Solid>)}
    </group>
  );
}

export function FairyLights({ y = 4.6, sag = 0.45, count = 15 }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => {
    const x = -2.9 + i * 0.725;
    return new THREE.Vector3(x, y - sag * Math.abs(Math.sin((i / 8) * Math.PI * 2)), 0.1);
  })), [y, sag]);
  const group = useRef();
  const colors = ['#ffd36b', '#ff8fa3', '#9be7ff', '#c4ff9e'];
  useFrame(() => group.current.children.forEach((b, i) => {
    b.position.copy(curve.getPoint((i + 0.5) / count));
    b.position.y -= 0.09;
    b.position.z += Math.sin(wind.time * 3 + i) * windAt(b.position.x) * 0.12;
    b.scale.setScalar(1 + Math.sin(wind.time * 3 + i * 2) * 0.12);
  }));
  return (
    <>
      <mesh><tubeGeometry args={[curve, 80, 0.012, 5]} /><meshBasicMaterial color="#3a2b4d" /></mesh>
      <group ref={group}>
        {Array.from({ length: count }, (_, i) => (
          <mesh key={i}><sphereGeometry args={[0.07, 10, 10]} /><meshBasicMaterial color={new THREE.Color(colors[i % 4]).multiplyScalar(2)} toneMapped={false} /></mesh>
        ))}
      </group>
    </>
  );
}

// Grass whose tips bend with the wind, worked out on the graphics card.
export function Grass({ count = 260, color, spots }) {
  const ref = useRef(), uniforms = useMemo(() => ({ time: { value: 0 }, breeze: { value: 0 } }), []);
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.035, 0.3, 3, 3); g.translate(0, 0.15, 0); return g;
  }, []);
  const material = useMemo(() => {
    const m = new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), emissive: color, emissiveIntensity: 0.12 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = `uniform float time, breeze;\n${s.vertexShader}`.replace('#include <begin_vertex>',
        `#include <begin_vertex>
         float tip = position.y * position.y * 9.;
         float phase = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z;
         transformed.x += tip * (breeze * .28 + sin(time * 3. + phase) * .03 * (1. + breeze * 2.));`);
    };
    return m;
  }, [color, uniforms]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const [x, z, r] = spots[i % spots.length];
      o.position.set(x + rnd(-r, r), 0, z + rnd(-r, r) * 0.6);
      o.rotation.set(rnd(-0.2, 0.2), rnd(0, 6), rnd(-0.2, 0.2));
      o.scale.setScalar(rnd(0.6, 1.3));
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, [count, spots]);
  useFrame(() => { uniforms.time.value = wind.time; uniforms.breeze.value = wind.value; });
  return <instancedMesh ref={ref} args={[geo, material, count]} receiveShadow />;
}

export function Tree({ s = 1, leaf = '#3d9b7a', blossom = '#ff8fc0' }) {
  const crown = useRef();
  useFrame(() => { crown.current.rotation.z = -windAt(crown.current.parent.position.x) * 0.09; });
  return (
    <group scale={s}>
      <Cut geo={poly('trunk', [[-0.16, 0], [0.16, 0], [0.07, 1.25], [0.3, 1.7], [0.22, 1.74], [0.02, 1.45], [-0.2, 1.8], [-0.27, 1.73], [-0.07, 1.3]])} color="#8a5a3b" />
      <group ref={crown} position={[0, 1.3, 0]}>
        {[[-0.4, 0.45, 0.48, -0.08], [0.42, 0.5, 0.45, -0.04], [0, 0.85, 0.55, 0], [-0.12, 0.35, 0.42, 0.07], [0.25, 0.25, 0.3, 0.12]].map(([x, y, r, z], i) => (
          <Cut key={i} geo={oval(r, r * 0.9)} color={i % 2 ? leaf : '#5ec8a5'} at={[x, y, z]} />
        ))}
        {[[-0.55, 0.6], [-0.15, 1.05], [0.35, 0.85], [0.6, 0.4], [-0.3, 0.25], [0.1, 0.55], [0.25, 0.2]].map(([x, y], i) => (
          <Solid key={i} color={blossom} glow={0.15} at={[x, y, 0.18]}><sphereGeometry args={[0.07, 8, 8]} /></Solid>
        ))}
      </group>
    </group>
  );
}

function Bob({ x, z, turn = 0, children }) {
  const ref = useRef();
  useFrame(() => {
    const t = wind.time * 1.8 + x * 2;
    ref.current.position.set(x + Math.sin(wind.time * 0.35 + z) * 0.25, 0.06 + Math.sin(t) * 0.025, z);
    ref.current.rotation.set(Math.sin(t * 0.8) * 0.04, turn, Math.sin(t) * 0.06 + windAt(x) * 0.08);
  });
  return <group ref={ref}>{children}</group>;
}

export function Boat({ x, z, sail }) {
  return (
    <Bob x={x} z={z}>
      <Cut geo={poly('hull', [[-0.42, 0.2], [0.42, 0.2], [0.22, 0], [-0.22, 0]], 0.22)} color="#fff4e2" at={[0, 0, -0.11]} />
      <Cut geo={rect(0.03, 0.55, 0.01)} color="#8a5a3b" at={[0, 0.2, -0.02]} />
      <Cut geo={poly('sail', [[0.03, 0.28], [0.36, 0.32], [0.03, 0.72]])} color={sail} />
    </Bob>
  );
}

export function Duck({ x, z, turn = 0, s = 1 }) {
  return (
    <Bob x={x} z={z} turn={turn}>
      <group scale={s}>
        <Solid color="#ffd23f" at={[0, 0.13, 0]} scale={[1.35, 0.8, 1]}><sphereGeometry args={[0.18, 16, 12]} /></Solid>
        <Solid color="#ffd23f" at={[0.16, 0.34, 0]}><sphereGeometry args={[0.12, 16, 12]} /></Solid>
        <Solid color="#ff8a30" at={[0.3, 0.32, 0]} rotation-z={-Math.PI / 2}><coneGeometry args={[0.05, 0.13, 8]} /></Solid>
        <Solid color="#ffb627" at={[-0.25, 0.2, 0]} rotation-z={0.9}><coneGeometry args={[0.08, 0.16, 8]} /></Solid>
        {[-1, 1].map(k => <Solid key={k} color="#2b1d3a" at={[0.2, 0.38, k * 0.1]}><sphereGeometry args={[0.022, 8, 8]} /></Solid>)}
      </group>
    </Bob>
  );
}

export function LilyPad({ x, z, flower }) {
  return (
    <Bob x={x} z={z}>
      <mesh rotation-x={-Math.PI / 2} material={toon('#2f8f66')} receiveShadow><circleGeometry args={[0.24, 24, 0.5, Math.PI * 1.85]} /></mesh>
      {flower && Array.from({ length: 6 }, (_, i) => (
        <Solid key={i} color="#ff8fc0" glow={0.2} at={[Math.cos(i) * 0.07, 0.05, Math.sin(i) * 0.07]} scale={[1, 0.6, 1]}><sphereGeometry args={[0.06, 8, 8]} /></Solid>
      ))}
    </Bob>
  );
}

export function FloatingLantern({ x, z, color, halo }) {
  return (
    <Bob x={x} z={z}>
      <Solid color="#8a5a3b" at={[0, 0.03, 0]}><cylinderGeometry args={[0.2, 0.22, 0.05, 6]} /></Solid>
      <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.14, 0.17, 0.32, 6]} /><meshBasicMaterial color={new THREE.Color(color).multiplyScalar(1.6)} toneMapped={false} /></mesh>
      <sprite position={[0, 0.22, 0]} scale={1.1}><spriteMaterial map={halo} color={color} transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
    </Bob>
  );
}

// Petals, leaves or fireflies carried through the air.
export function Drifters({ colors, fireflies = false, halo }) {
  const N = fireflies ? 60 : 90, ref = useRef(), book = useContext(Fold);
  const seeds = useMemo(() => Array.from({ length: N }, () => ({ x: rnd(-4, 4), y: rnd(0.4, 6), z: rnd(0.3, 6), v: rnd(0.2, 0.55), p: rnd(0, 6), s: rnd(0.6, 1.3) })), [N]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    seeds.forEach((_, i) => ref.current.setColorAt(i, c.set(colors[i % colors.length]).multiplyScalar(fireflies ? 2.4 : 1)));
    ref.current.instanceColor.needsUpdate = true;
  }, [seeds, colors, fireflies]);
  useFrame((_, dt) => {
    const step = book.still ? 0 : Math.min(dt, 0.05), t = wind.time;
    seeds.forEach((q, i) => {
      q.x += windAt(q.x) * step * (fireflies ? 0.5 : 1.7);
      if (q.x > 4) q.x = -4;
      if (q.x < -4) q.x = 4;
      if (!fireflies) { q.y -= q.v * step; if (q.y < 0.1) q.y = 6; }
      o.position.set(q.x, q.y + Math.sin(t * 1.4 + q.p) * (fireflies ? 0.35 : 0.12), q.z + Math.sin(t + q.p) * 0.2);
      o.rotation.set(t * q.v * 4 + q.p, t + q.p, q.p);
      o.scale.setScalar(book.open > 0.8 ? q.s * (fireflies ? 0.6 + Math.sin(t * 4 + q.p) * 0.4 : 1) : 0);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[null, null, N]} frustumCulled={false}>
      {fireflies ? <sphereGeometry args={[0.025, 6, 6]} /> : <circleGeometry args={[0.07, 7]} />}
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={!fireflies} />
    </instancedMesh>
  );
}
