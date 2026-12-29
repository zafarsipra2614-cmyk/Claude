// Cut-paper building blocks with cel shading, a paper grain and pale cut edges.
import * as THREE from 'three';

let grainTexture, ramp;
export function grain() {
  if (grainTexture) return grainTexture;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = `rgba(90,70,60,${Math.random() * 0.11})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 2.5 + 0.5, 1);
  }
  grainTexture = new THREE.CanvasTexture(c);
  grainTexture.colorSpace = THREE.SRGBColorSpace;
  grainTexture.wrapS = grainTexture.wrapT = THREE.RepeatWrapping;
  grainTexture.repeat.set(0.45, 0.45);
  return grainTexture;
}

// Three flat bands of light instead of a smooth gradient.
export function toonRamp() {
  if (ramp) return ramp;
  ramp = new THREE.DataTexture(new Uint8Array([110, 175, 225, 255]), 4, 1, THREE.RedFormat);
  ramp.needsUpdate = true;
  return ramp;
}

const materials = new Map();
export function toon(color, glow = 0, textured = true) {
  const id = `${color}:${glow}:${textured}`;
  if (!materials.has(id)) {
    materials.set(id, new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), map: textured ? grain() : null, emissive: color, emissiveIntensity: 0.08 + glow }));
  }
  return materials.get(id);
}

const cache = new Map();
const sheet = (key, make, depth) => {
  const id = `${key}:${depth}`;
  if (!cache.has(id)) cache.set(id, new THREE.ExtrudeGeometry(make(), { depth, bevelEnabled: false, curveSegments: 20 }));
  return cache.get(id);
};

export const rect = (w, h, r = 0.08, depth = 0.05) => sheet(`r${w},${h},${r}`, () => {
  const s = new THREE.Shape(), x = -w / 2;
  s.moveTo(x + r, 0); s.lineTo(-x - r, 0); s.quadraticCurveTo(-x, 0, -x, r); s.lineTo(-x, h - r);
  s.quadraticCurveTo(-x, h, -x - r, h); s.lineTo(x + r, h); s.quadraticCurveTo(x, h, x, h - r); s.lineTo(x, r); s.quadraticCurveTo(x, 0, x + r, 0);
  return s;
}, depth);

export const oval = (rx, ry = rx, depth = 0.05) => sheet(`o${rx},${ry}`, () => new THREE.Shape().absellipse(0, 0, rx, ry, 0, Math.PI * 2), depth);

export const icing = (w, drip = 0.16, depth = 0.06) => sheet(`i${w},${drip}`, () => {
  const s = new THREE.Shape(), n = Math.round(w / 0.36), step = w / n;
  s.moveTo(-w / 2, 0.16); s.lineTo(w / 2, 0.16); s.lineTo(w / 2, 0);
  for (let i = 0; i < n; i++) {
    const x = w / 2 - i * step;
    s.quadraticCurveTo(x - step / 2, -drip * (i % 2 ? 1.9 : 1.1), x - step, 0);
  }
  return s;
}, depth);

export const poly = (key, points, depth = 0.05) => sheet(`p${key}`, () => new THREE.Shape(points.map(p => new THREE.Vector2(...p))), depth);

export const star = (r, depth = 0.04) => poly(`star${r}`, Array.from({ length: 10 }, (_, i) => {
  const a = (i * Math.PI) / 5 + Math.PI / 2, k = i % 2 ? r * 0.45 : r;
  return [Math.cos(a) * k, Math.sin(a) * k];
}), depth);

export const hill = (w, h) => sheet(`h${w},${h}`, () => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.bezierCurveTo(-w / 4, h * 1.33, w / 4, h * 1.33, w / 2, 0);
  return s;
}, 0.05);

export function Cut({ geo, color, at = [0, 0, 0], glow = 0, ...rest }) {
  return <mesh geometry={geo} position={at} material={[toon(color, glow), toon('#fff4e2', glow)]} castShadow receiveShadow {...rest} />;
}

// Any rounded 3D shape in the same cel-shaded paper.
export function Solid({ color, glow = 0, at = [0, 0, 0], children, ...rest }) {
  return <mesh position={at} material={toon(color, glow, false)} castShadow receiveShadow {...rest}>{children}</mesh>;
}

export function label(text, { w = 512, h = 512, size = 220, color = '#2b1d3a', family = 'PartyDisplay', bg } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = String(text).split('\n');
  lines.forEach((line, i) => {
    let s = size;
    do g.font = `${s}px ${family}, Georgia, serif`; while (g.measureText(line).width > w * 0.86 && (s -= 4) > 20);
    g.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.15);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
