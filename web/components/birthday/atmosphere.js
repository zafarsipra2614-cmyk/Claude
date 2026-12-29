'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useContext, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { stepWind } from './wind';
import { Fold } from './fold';

// Each spread has its own time of day.
const MOODS = [
  { top: '#2a1a52', low: '#e8745e', key: '#ffd09a', power: 2.1, fill: '#ffc9b0', ground: '#5a3d6b', fillPower: 1.25, shaft: 0.07 }, // golden evening
  { top: '#3a6fb8', low: '#c9e9f2', key: '#fff1d0', power: 2.2, fill: '#dff3ff', ground: '#6f8a5a', fillPower: 1.55, shaft: 0.05 }, // breezy day
  { top: '#070a22', low: '#33285e', key: '#a9bdff', power: 1.5, fill: '#8d94e8', ground: '#2a1c48', fillPower: 1.15, shaft: 0.045 }, // moonlight
];

export default function Atmosphere({ spread, candles }) {
  const book = useContext(Fold), { camera } = useThree();
  const key = useRef(), fill = useRef(), glow = useRef(), dome = useRef(), shafts = useRef();
  const uniforms = useMemo(() => ({ top: { value: new THREE.Color(MOODS[0].top) }, low: { value: new THREE.Color(MOODS[0].low) } }), []);
  const c = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }, dt) => {
    stepWind(Math.min(dt, 0.05), book.still);
    const m = MOODS[spread], k = 1 - Math.exp(-2.5 * dt);
    // as candles are lit the room dims, so their light takes over
    const dim = spread === 0 ? 1 - candles * 0.11 : 1;
    uniforms.top.value.lerp(c.set(m.top).multiplyScalar(dim), k);
    uniforms.low.value.lerp(c.set(m.low).multiplyScalar(dim), k);
    key.current.color.lerp(c.set(m.key), k);
    key.current.intensity = THREE.MathUtils.lerp(key.current.intensity, m.power * dim, k);
    fill.current.color.lerp(c.set(m.fill), k);
    fill.current.groundColor.lerp(c.set(m.ground), k);
    fill.current.intensity = THREE.MathUtils.lerp(fill.current.intensity, m.fillPower * dim, k);
    const flicker = 1 + Math.sin(clock.elapsedTime * 13) * 0.05 + Math.sin(clock.elapsedTime * 23) * 0.04;
    glow.current.intensity = THREE.MathUtils.lerp(glow.current.intensity, spread === 0 ? candles * 2 : 0, k) * flicker;
    shafts.current.children.forEach((s, i) => { s.material.opacity = book.open * m.shaft * (1 + Math.sin(clock.elapsedTime * 0.5 + i * 2) * 0.35); });
    dome.current.position.copy(camera.position);
  });
  const beam = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
    const g = cv.getContext('2d');
    const h = g.createLinearGradient(0, 0, 64, 0);
    h.addColorStop(0, 'rgba(255,255,255,0)'); h.addColorStop(0.5, 'rgba(255,255,255,1)'); h.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = h; g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = 'destination-in';
    const v = g.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = v; g.fillRect(0, 0, 64, 256);
    return new THREE.CanvasTexture(cv);
  }, []);
  return (
    <>
      <mesh ref={dome} renderOrder={-10}>
        <sphereGeometry args={[60, 32, 24]} />
        <shaderMaterial uniforms={uniforms} side={THREE.BackSide} depthWrite={false}
          vertexShader="varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }"
          fragmentShader={`varying vec3 p; uniform vec3 top, low;
            void main(){ vec3 c = mix(low, top, smoothstep(-.75, .15, p.y));
              gl_FragColor = vec4(c, 1.);
              #include <colorspace_fragment>
            }`} />
      </mesh>
      <hemisphereLight ref={fill} args={[MOODS[0].fill, MOODS[0].ground, MOODS[0].fillPower]} />
      <directionalLight ref={key} position={[-4.5, 9, 8]} intensity={MOODS[0].power} castShadow shadow-mapSize={[1024, 1024]} shadow-radius={4} shadow-bias={-0.0006}
        shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={9} shadow-camera-bottom={-6} />
      <pointLight ref={glow} position={[0, 4.4, 4.6]} color="#ffab45" intensity={0} distance={11} />
      <group ref={shafts}>
        {[[-2.2, 1.3], [-0.5, 0.8], [1.5, 1.6]].map(([x, w], i) => (
          <mesh key={i} position={[x, 4.2, 2 + i * 0.9]} rotation-z={0.42}>
            <planeGeometry args={[w, 9]} />
            <meshBasicMaterial map={beam} color="#fff0cf" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        ))}
      </group>
    </>
  );
}
