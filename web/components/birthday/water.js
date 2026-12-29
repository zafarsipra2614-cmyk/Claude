'use client';
import { useFrame } from '@react-three/fiber';
import { useContext, useMemo } from 'react';
import * as THREE from 'three';
import { wind } from './wind';
import { Fold } from './fold';

// Stylized water: rolling ripples, banded colour, a foam shore, glints,
// a reflection path for the moon, and rings wherever the guest taps.
const heightFn = /* glsl */`
  float height(vec2 p) {
    float h = sin(p.x * 3.1 + time * 1.7) * .012 + sin(p.y * 4.3 - time * 2.1 + p.x) * .01;
    h *= 1. + breeze * 1.8;
    for (int i = 0; i < 6; i++) {
      float age = time - rings[i].z;
      if (age > 0. && age < 3.) {
        float d = distance(p, rings[i].xy), front = d - age * 1.3;
        h += sin(front * 16.) * exp(-front * front * 9.) * exp(-age * 1.4) * .07;
      }
    }
    return h;
  }
`;
const waves = `
  varying vec2 vUv; varying vec3 vWorld;
  uniform float time, breeze; uniform vec3 rings[6];
${heightFn}`;
const frag = /* glsl */`
  varying vec2 vUv; varying vec3 vWorld;
  uniform float time, breeze, night; uniform vec3 rings[6];
  uniform vec3 deep, shallow, sky, sun;
  float height(vec2 p);
  void main() {
    vec2 p = vWorld.xz; float e = .02, h = height(p);
    vec3 n = normalize(vec3(h - height(p + vec2(e, 0.)), e * 1.6, h - height(p + vec2(0., e))));
    vec3 view = normalize(cameraPosition - vWorld);
    float fres = pow(1. - max(dot(n, view), 0.), 2.);
    float edge = length((vUv - .5) * 2.);
    vec3 c = mix(deep, shallow, floor(smoothstep(.2, 1., edge) * 4.) / 4.);
    c = mix(c, sky, clamp(fres * .8, 0., .45));
    float streak = sin(p.x * 7. + sin(p.y * 5. + time) * 2. + time * (1. + breeze));
    c += smoothstep(.93, 1., streak) * smoothstep(.2, .8, sin(p.y * 11. - time * .8)) * .22;
    float glint = pow(max(dot(reflect(-normalize(vec3(-.3, .8, .5)), n), view), 0.), 60.);
    c += step(.45, glint) * sun * .7;
    float path = exp(-pow((vWorld.x - 1.6) * 1.8 + sin(p.y * 9. + time * 2.) * .35, 2.));
    c += night * path * step(.35, sin(p.y * 17. - time * 3. + h * 90.)) * sun * .8;
    for (int i = 0; i < 6; i++) {
      float age = time - rings[i].z;
      if (age > 0. && age < 2.4) c += (1. - smoothstep(.04, .09, abs(distance(p, rings[i].xy) - age * 1.3))) * (1. - age / 2.4) * .85;
    }
    float foam = smoothstep(.86 + sin(atan(vUv.y - .5, vUv.x - .5) * 14. + time * 2.) * .025, .9, edge);
    c = mix(c, vec3(1., .97, .92), foam * (.9 - night * .45));
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }
`;

export default function Water({ z = 4.95, rx = 2.85, rz = 0.95, deep, shallow, sky, sun = '#ffffff', night = 0, onSplash }) {
  const book = useContext(Fold);
  const uniforms = useMemo(() => ({
    time: { value: 0 }, breeze: { value: 0 }, night: { value: night }, next: { value: 0 },
    rings: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -99)) },
    deep: { value: new THREE.Color(deep) }, shallow: { value: new THREE.Color(shallow) },
    sky: { value: new THREE.Color(sky) }, sun: { value: new THREE.Color(sun) },
  }), [deep, shallow, sky, sun, night]);
  // built by hand so the shader reads these very objects, which change every frame
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `${waves} void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); w.y+=height(w.xz)*smoothstep(1.,.7,length((uv-.5)*2.)); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${frag}\n${heightFn}`,
  }), [uniforms]);
  useFrame((_, dt) => {
    uniforms.time.value += book.still ? 0 : dt;
    uniforms.breeze.value = wind.value;
  });
  const splash = e => {
    e.stopPropagation();
    if (e.delta > 8) return; // that was a wind swipe, not a tap
    const i = uniforms.next.value++ % 6;
    uniforms.rings.value[i].set(e.point.x, e.point.z, uniforms.time.value);
    onSplash?.();
  };
  return (
    <group position={[0, 0.02, z]}>
      {/* a torn-paper bank around the water */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.006, 0]} scale={[rx + 0.12, rz + 0.1, 1]} receiveShadow>
        <circleGeometry args={[1, 48]} /><meshToonMaterial color="#f3dcae" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} scale={[rx, rz, 1]} onClick={splash}>
        <circleGeometry args={[1, 72]} />
        <primitive object={material} attach="material" />
      </mesh>
    </group>
  );
}
