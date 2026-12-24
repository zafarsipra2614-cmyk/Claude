'use client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import * as art from '../lib/textures';
import { HALF, wallGeometry, trimGeometry, doorGeometry } from '../lib/arch';

const ARCHES = [0, -9, -18, -27, -36];
const END = -58;
const rnd = (a, b) => a + Math.random() * (b - a);
const damp = THREE.MathUtils.damp;

function useInstances(count, place) {
  const ref = useRef();
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1);
      const color = place(o, i);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
      if (color) ref.current.setColorAt(i, c.set(color));
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [count, place]);
  return ref;
}

function Sky() {
  const ref = useRef();
  useFrame(({ camera }) => ref.current.position.copy(camera.position));
  return (
    <mesh ref={ref} renderOrder={-10}>
      <sphereGeometry args={[150, 32, 32]} />
      <shaderMaterial side={THREE.BackSide} depthWrite={false} fog={false}
        vertexShader="varying vec3 p; void main(){p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
        fragmentShader={`varying vec3 p;
          float h(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}
          void main(){
            float y=clamp(p.y,0.,1.);
            vec3 c=mix(vec3(.23,.09,.22),vec3(.035,.04,.14),smoothstep(0.,.35,y));
            c=mix(c,vec3(.008,.012,.05),smoothstep(.35,.9,y));
            vec3 g=floor(p*190.); float s=step(.9965,h(g))*smoothstep(.05,.3,y);
            c+=s*(.4+h(g+1.))*vec3(1.,.95,.85)*(1.-smoothstep(.0,.5,length(fract(p*190.)-.5)));
            gl_FragColor=vec4(c,1.);
          }`} />
    </mesh>
  );
}

function Arch({ z, shared }) {
  return (
    <group position={[0, 0, z]}>
      <mesh geometry={shared.wall} position={[0, 0, -0.55]}>
        <meshStandardMaterial map={shared.map} emissiveMap={shared.glowMap} emissive="#ffb65c" emissiveIntensity={0.55} roughness={0.75} />
      </mesh>
      {[[1, 0.04], [1.075, 0.022], [1.13, 0.012]].map(([s, r], i) => (
        <mesh key={i} geometry={shared.trims[i]} position={[0, 0, 0.09]}>
          <meshBasicMaterial color={[2.4, 1.5, 0.55]} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Gate({ world }) {
  const left = useRef(), right = useRef();
  const parts = useMemo(() => [-1, 1].map(s => ({ s, geo: doorGeometry(s), map: art.doorFace(s) })), []);
  useFrame((_, dt) => {
    const to = world.open ? 1.85 : world.drag * 1.1;
    for (const [ref, s] of [[left, -1], [right, 1]])
      ref.current.rotation.y = world.instant ? s * to : damp(ref.current.rotation.y, s * to, world.open ? 1.3 : 9, dt);
  });
  return parts.map(({ s, geo, map }) => (
    <group key={s} ref={s < 0 ? left : right} position={[HALF * s, 0, -0.25]}>
      <mesh geometry={geo}>
        <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.16} metalness={0.25} roughness={0.5} />
      </mesh>
      <mesh position={[-s * (HALF - 0.28), 3.1, 0.34]}>
        <torusGeometry args={[0.2, 0.04, 10, 40]} />
        <meshStandardMaterial color="#f0c469" metalness={1} roughness={0.25} emissive="#8a5a18" />
      </mesh>
    </group>
  ));
}

const BLOOMS = ['#ff4f86', '#e8306a', '#ff8fb0', '#fff1e4', '#ff9d2e'];
function Flowers() {
  const map = useMemo(art.petal, []);
  const place = useMemo(() => (o, i) => {
    const arch = ARCHES[i % ARCHES.length], side = i % 2 ? 1 : -1;
    const t = Math.random() ** 1.6;
    // cascades from the top corners down the sides
    const y = 8.8 - t * 7.5 + rnd(-0.4, 0.4);
    const x = side * (rnd(2.45, 3.6) - (y > 6 ? (y - 6) * 0.55 : 0) + (y < 3 ? 0.3 : 0));
    o.position.set(x, y, arch + rnd(0.1, 0.55));
    o.rotation.set(rnd(-0.7, 0.7), rnd(-0.7, 0.7), rnd(0, 6.3));
    o.scale.setScalar(rnd(0.14, 0.32));
    return BLOOMS[Math.floor(Math.random() * BLOOMS.length)];
  }, []);
  const ref = useInstances(3000, place);
  return (
    <instancedMesh ref={ref} args={[null, null, 3000]}>
      <planeGeometry />
      <meshBasicMaterial map={map} alphaTest={0.5} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

function Jasmine() {
  const place = useMemo(() => (o, i) => {
    const per = 26, strand = Math.floor(i / per), k = i % per;
    const arch = ARCHES[strand % ARCHES.length], n = Math.floor(strand / ARCHES.length);
    const x = [-1.9, -1.5, -1.1, 1.1, 1.5, 1.9][n % 6];
    const len = 1.2 + Math.abs(x) * 1.1;
    o.position.set(x + Math.sin(k) * 0.025, 7.9 - (k / per) * len, arch - 0.2);
    o.scale.setScalar(k === per - 1 ? 0.12 : 0.05);
    return k === per - 1 ? '#ff9d2e' : '#fff6df';
  }, []);
  const n = 26 * 6 * ARCHES.length;
  const ref = useInstances(n, place);
  return (
    <instancedMesh ref={ref} args={[null, null, n]}>
      <icosahedronGeometry args={[1, 1]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

function Lantern({ position, drop, halo, phase, world }) {
  const ref = useRef(), body = useRef(), push = useRef(0), id = `${position}`;
  useEffect(() => {
    world.lamps.set(id, { body, kick: () => { push.current = 1; } });
    return () => world.lamps.delete(id);
  }, [world, id]);
  useFrame(({ clock }, dt) => {
    push.current = damp(push.current, 0, 0.7, dt);
    ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.9 + phase) * 0.07 + Math.sin(clock.elapsedTime * 6) * 0.35 * push.current;
  });
  const lathe = useMemo(() => [[0.02, -0.5], [0.2, -0.38], [0.3, 0], [0.22, 0.3], [0.06, 0.42]].map(p => new THREE.Vector2(...p)), []);
  return (
    <group ref={ref} position={position}>
      <mesh position={[0, -drop / 2, 0]}><cylinderGeometry args={[0.008, 0.008, drop]} /><meshBasicMaterial color="#6b512b" /></mesh>
      <group ref={body} position={[0, -drop - 0.4, 0]}>
        <mesh><latheGeometry args={[lathe, 8]} /><meshBasicMaterial color={[2.6, 1.25, 0.4]} toneMapped={false} transparent opacity={0.9} /></mesh>
        <mesh><latheGeometry args={[lathe, 8]} /><meshBasicMaterial color="#3a2408" wireframe /></mesh>
        <mesh position={[0, 0.46, 0]}><coneGeometry args={[0.16, 0.22, 8]} /><meshStandardMaterial color="#c9963f" metalness={1} roughness={0.3} /></mesh>
        <sprite scale={2.2}><spriteMaterial map={halo} color="#ff9a3c" transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      </group>
    </group>
  );
}

function Garden({ halo }) {
  const cypress = useMemo(() => new THREE.LatheGeometry(
    [[0.05, 0], [0.55, 0.5], [0.72, 1.6], [0.55, 3], [0.28, 4.2], [0, 5.3]].map(p => new THREE.Vector2(...p)), 12), []);
  const trees = useMemo(() => (o, i) => {
    o.position.set((i % 2 ? 1 : -1) * rnd(4.1, 5.2), 0, 6 - Math.floor(i / 2) * 3.4);
    o.scale.setScalar(rnd(0.7, 1.15));
  }, []);
  const diyas = useMemo(() => (o, i) => { o.position.set(rnd(-1.35, 1.35), 0.04, rnd(-52, 9)); o.scale.setScalar(0.07); }, []);
  const flames = useMemo(() => (o, i) => {
    o.position.set((i % 2 ? 1 : -1) * 1.75, 0.2, 10 - Math.floor(i / 2) * 1.3); o.scale.set(0.05, 0.11, 0.05);
  }, []);
  const t = useInstances(36, trees), d = useInstances(70, diyas), f = useInstances(100, flames);
  return (
    <>
      <instancedMesh ref={t} args={[cypress, null, 36]}><meshStandardMaterial color="#12382f" roughness={1} /></instancedMesh>
      <instancedMesh ref={d} args={[null, null, 70]}><sphereGeometry /><meshBasicMaterial color={[3, 1.6, 0.5]} toneMapped={false} /></instancedMesh>
      <instancedMesh ref={f} args={[null, null, 100]}><sphereGeometry /><meshBasicMaterial color={[3, 1.5, 0.45]} toneMapped={false} /></instancedMesh>
      {/* water channel and marble walks */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -20]}>
        <planeGeometry args={[3.3, 90]} />
        <MeshReflectorMaterial resolution={512} mirror={0.85} mixBlur={0.8} blur={[200, 80]} mixStrength={2.2} color="#141a3a" roughness={0.6} metalness={0.5} />
      </mesh>
      {[-1, 1].map(s => (
        <group key={s}>
          <mesh rotation-x={-Math.PI / 2} position={[s * 8.6, 0, -20]}><planeGeometry args={[14, 90]} /><meshStandardMaterial color="#2b1d33" roughness={0.9} /></mesh>
          <mesh position={[s * 1.68, 0.06, -20]}><boxGeometry args={[0.12, 0.14, 90]} /><meshStandardMaterial color="#d8b77a" emissive="#5a3c14" /></mesh>
        </group>
      ))}
    </>
  );
}

function Pavilion({ halo }) {
  const dome = useMemo(() => [[2.4, 0], [2.75, 0.8], [2.6, 1.7], [1.8, 2.6], [0.6, 3.2], [0.12, 3.7], [0.05, 4.5], [0, 4.6]].map(p => new THREE.Vector2(...p)), []);
  const trim = useMemo(() => trimGeometry(0.42, 0.03), []);
  const stone = <meshStandardMaterial color="#4a2f52" emissive="#2a1430" roughness={0.7} />;
  const Dome = ({ p, s }) => (
    <group position={p} scale={s}>
      <mesh><latheGeometry args={[dome, 32]} />{stone}</mesh>
      <mesh rotation-x={Math.PI / 2}><torusGeometry args={[2.42, 0.07, 8, 48]} /><meshBasicMaterial color={[2.4, 1.5, 0.55]} toneMapped={false} /></mesh>
    </group>
  );
  return (
    <group position={[0, 0, END]}>
      <mesh position={[0, 2.2, -1]}><boxGeometry args={[13, 4.4, 1.5]} />{stone}</mesh>
      {[-4.4, -2.2, 0, 2.2, 4.4].map(x => (
        <group key={x} position={[x, 0, -0.2]}>
          <mesh position={[0, 1.55, -0.02]}><planeGeometry args={[1.9, 3.1]} /><meshBasicMaterial color="#ff9440" transparent opacity={0.55} /></mesh>
          <mesh geometry={trim}><meshBasicMaterial color={[2.4, 1.5, 0.55]} toneMapped={false} /></mesh>
        </group>
      ))}
      <Dome p={[0, 4.4, -1]} s={1.15} />
      <Dome p={[-4.6, 4.4, -1]} s={0.6} />
      <Dome p={[4.6, 4.4, -1]} s={0.6} />
    </group>
  );
}

function Moon({ halo }) {
  const map = useMemo(art.moonFace, []);
  const ref = useRef();
  useFrame(({ camera }) => ref.current.position.set(3.2, 24, camera.position.z - 62));
  return (
    <group ref={ref}>
      <mesh><sphereGeometry args={[2.3, 48, 48]} /><meshBasicMaterial map={map} fog={false} color={[1.5, 1.4, 1.2]} toneMapped={false} /></mesh>
      <sprite scale={20}><spriteMaterial map={halo} color="#ffd9a0" transparent opacity={0.32} fog={false} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
    </group>
  );
}

// Petals drifting down around the viewer, and fireflies.
function Drift({ world }) {
  const petals = useRef(), flies = useRef();
  const map = useMemo(art.petal, []), halo = useMemo(art.glow, []);
  const seeds = useMemo(() => Array.from({ length: 160 }, () => ({ x: rnd(-4, 4), y: rnd(0, 9), z: rnd(-15, -4), s: rnd(0.06, 0.13), v: rnd(0.25, 0.7), p: rnd(0, 6.3) })), []);
  const points = useMemo(() => new Float32Array(Array.from({ length: 180 }, () => [rnd(-5, 5), rnd(0.2, 5), rnd(-55, 8)]).flat()), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock, camera }) => {
    const t = world.instant ? 0 : clock.elapsedTime;
    seeds.forEach((q, i) => {
      o.position.set(q.x + Math.sin(t * 0.6 + q.p) * 0.5, (((q.y - t * q.v) % 9) + 9) % 9, camera.position.z + q.z);
      o.rotation.set(t * q.v + q.p, t * 0.7, q.p + t * 0.4);
      o.scale.setScalar(q.s);
      o.updateMatrix();
      petals.current.setMatrixAt(i, o.matrix);
    });
    petals.current.instanceMatrix.needsUpdate = true;
    flies.current.position.set(Math.sin(t * 0.21) * 0.4, Math.sin(t * 0.5) * 0.2, 0);
  });
  return (
    <>
      <instancedMesh ref={petals} args={[null, null, 160]} frustumCulled={false}>
        <planeGeometry /><meshBasicMaterial map={map} color="#ff6f9c" alphaTest={0.5} side={THREE.DoubleSide} />
      </instancedMesh>
      <points ref={flies}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[points, 3]} /></bufferGeometry>
        <pointsMaterial map={halo} size={0.16} color={[3, 2.2, 0.8]} toneMapped={false} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  );
}

// Released when a guest accepts.
function SkyLanterns({ world, halo }) {
  const group = useRef(), since = useRef(null);
  const seeds = useMemo(() => Array.from({ length: 46 }, () => ({ x: rnd(-7, 7), z: rnd(-24, -6), d: rnd(0, 3), v: rnd(0.9, 1.9), s: rnd(0.5, 1) })), []);
  useFrame(({ clock, camera }) => {
    if (!world.lanterns) return;
    if (since.current === null) since.current = clock.elapsedTime;
    const t = clock.elapsedTime - since.current;
    group.current.visible = true;
    group.current.children.forEach((c, i) => {
      const q = seeds[i];
      c.position.set(q.x + Math.sin(t * 0.5 + i) * 0.4, -1 + Math.max(0, t - q.d) * q.v, camera.position.z + q.z);
    });
  });
  return (
    <group ref={group} visible={false}>
      {seeds.map((q, i) => (
        <group key={i} scale={q.s}>
          <mesh><cylinderGeometry args={[0.32, 0.22, 0.6, 10, 1, true]} /><meshBasicMaterial color={[2.4, 1.05, 0.35]} toneMapped={false} side={THREE.DoubleSide} /></mesh>
          <sprite scale={2}><spriteMaterial map={halo} color="#ff8a30" transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
        </group>
      ))}
    </group>
  );
}

// A tap rings a lantern if one is under the finger, and always throws petals.
function Burst({ world, onRing }) {
  const ref = useRef(), N = 240, next = useRef(0);
  const map = useMemo(art.petal, []);
  const bits = useMemo(() => Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), age: 9, s: 0.1, a: 0 })), []);
  const tools = useMemo(() => ({ o: new THREE.Object3D(), ray: new THREE.Raycaster(), v: new THREE.Vector3(), c: new THREE.Color() }), []);
  useLayoutEffect(() => {
    for (let i = 0; i < N; i++) ref.current.setColorAt(i, tools.c.set(BLOOMS[i % BLOOMS.length]));
  }, [tools]);
  const throwAt = (at, count, power) => {
    for (let k = 0; k < count; k++) {
      const b = bits[next.current++ % N];
      b.p.copy(at); b.age = 0; b.s = rnd(0.1, 0.24); b.a = rnd(0, 6.3);
      b.v.set(rnd(-1, 1), rnd(-0.3, 1.3), rnd(-1, 1)).multiplyScalar(power);
    }
  };
  useFrame(({ camera, size }, dt) => {
    const { o, ray, v } = tools, step = Math.min(dt, 0.05);
    if (world.instant) world.taps.length = 0;
    while (world.taps.length) {
      const t = world.taps.shift();
      for (const lamp of world.lamps.values()) {
        if (!lamp.body.current) continue;
        lamp.body.current.getWorldPosition(v);
        const far = camera.position.z - v.z;
        v.project(camera);
        if (far > 1 && far < 24 && Math.hypot((v.x - t.x) * size.width / 2, (v.y - t.y) * size.height / 2) < 55) { lamp.kick(); onRing?.(); break; }
      }
      ray.setFromCamera(t, camera);
      ray.ray.at(7, v);
      throwAt(v, t.big ? 120 : 26, t.big ? 4.5 : 2);
    }
    bits.forEach((b, i) => {
      b.age += step;
      const live = b.age < 3;
      if (live) { b.v.multiplyScalar(1 - 1.6 * step); b.v.y -= 2.2 * step; b.p.addScaledVector(b.v, step); b.a += step * 4; }
      o.position.copy(b.p); o.rotation.set(b.a, b.a * 0.7, b.a * 0.4); o.scale.setScalar(live ? b.s * Math.min(1, 3 - b.age) : 0);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[null, null, N]} frustumCulled={false}>
      <planeGeometry /><meshBasicMaterial map={map} alphaTest={0.5} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

// A lantern carrying a guest's words up into the sky.
function Wish({ text, halo }) {
  const ref = useRef(), age = useRef(0);
  const map = useMemo(() => art.wishLabel(text), [text]);
  useFrame(({ camera }, dt) => {
    if (age.current === 0) ref.current.userData.z = camera.position.z - 8;
    age.current += Math.min(dt, 0.1);
    const t = age.current;
    ref.current.position.set(Math.sin(t * 0.8) * 0.3, 1.2 + t * 0.55, ref.current.userData.z - t * 0.25);
  });
  return (
    <group ref={ref}>
      <mesh position={[0, 0.75, 0]}><cylinderGeometry args={[0.45, 0.3, 0.8, 16, 1, true]} /><meshBasicMaterial color={[2.6, 1.2, 0.4]} toneMapped={false} side={THREE.DoubleSide} /></mesh>
      <sprite position={[0, 0.75, 0]} scale={3}><spriteMaterial map={halo} color="#ff8a30" transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      <sprite position={[0, -0.25, 0]} scale={[3.5, 1.31, 1]}><spriteMaterial map={map} transparent depthTest={false} fog={false} toneMapped={false} /></sprite>
    </group>
  );
}

const MOODS = {
  night: ['#2a1238', '#ffb469'], mehndi: ['#3a2305', '#ffc23d'],
  nikah: ['#3b0f22', '#ff8f8f'], walima: ['#0b2140', '#8fb4ff'],
};

function Rig({ world }) {
  const light = useRef(), fill = useRef();
  const colors = useMemo(() => [new THREE.Color(), new THREE.Color()], []);
  const { scene } = useThree();
  useFrame(({ camera, clock }, dt) => {
    const [fog, lamp] = MOODS[world.mood] || MOODS.night;
    scene.fog.color.lerp(colors[0].set(fog), 1 - Math.exp(-2 * dt));
    light.current.color.lerp(colors[1].set(lamp), 1 - Math.exp(-2 * dt));
    fill.current.color.copy(light.current.color);
    const z = !world.open ? 13 : world.progress < 0.001 ? -3.5 : -3.5 - world.progress * 36;
    camera.position.z = world.instant ? z : damp(camera.position.z, z, world.progress < 0.001 ? 0.75 : 2.5, dt);
    camera.position.x = damp(camera.position.x, world.look * 1.1 + Math.sin(clock.elapsedTime * 0.25) * 0.12, 3, dt);
    camera.position.y = damp(camera.position.y, world.lanterns ? 3.9 : 3.5, 1, dt);
    camera.lookAt(camera.position.x - world.look * 2.2, world.lanterns ? 6.2 : 3.9, camera.position.z - 12);
    light.current.position.set(0, 5, camera.position.z - 6);
    fill.current.position.set(0, 4, camera.position.z + 2);
  });
  return (
    <>
      <fog attach="fog" args={['#2a1238', 12, 62]} />
      <hemisphereLight args={['#8f9dff', '#3a1a22', 0.9]} />
      <pointLight ref={light} intensity={90} distance={30} />
      <pointLight ref={fill} intensity={26} distance={16} />
    </>
  );
}

function World({ world, wishes, onRing }) {
  const halo = useMemo(art.glow, []);
  const shared = useMemo(() => ({
    wall: wallGeometry(), map: art.wallColor(), glowMap: art.wallGlow(),
    trims: [trimGeometry(1, 0.04), trimGeometry(1.075, 0.022), trimGeometry(1.13, 0.012)],
  }), []);
  return (
    <>
      <Rig world={world} />
      <Sky />
      <Moon halo={halo} />
      {ARCHES.map(z => <Arch key={z} z={z} shared={shared} />)}
      <Gate world={world} />
      <Flowers />
      <Jasmine />
      {ARCHES.flatMap((z, i) => [-1, 1].map(s => (
        <Lantern key={`${z}${s}`} position={[s * 1.75, 7.4, z + 1.2]} drop={1.1 + ((i + (s > 0)) % 2) * 0.8} halo={halo} phase={i + s} world={world} />
      )))}
      <Garden halo={halo} />
      <Pavilion halo={halo} />
      <Drift world={world} />
      <SkyLanterns world={world} halo={halo} />
      <Burst world={world} onRing={onRing} />
      {wishes.map(w => <Wish key={w.id} text={w.text} halo={halo} />)}
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur luminanceThreshold={0.85} intensity={0.85} radius={0.7} />
        <Vignette darkness={0.6} offset={0.25} />
      </EffectComposer>
    </>
  );
}

export default function Scene({ world, wishes, onRing, onReady }) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ fov: 55, position: [0, 3.5, 13], near: 0.1, far: 220 }}
      onCreated={onReady} gl={{ antialias: false, powerPreference: 'high-performance' }}>
      <World world={world} wishes={wishes} onRing={onRing} />
    </Canvas>
  );
}
