import * as THREE from 'three';

export const HALF = 2.5;   // half width of the opening
export const SPRING = 4.6; // height where the arch starts to curve
export const APEX = 7.6;

// Points along the right half of a pointed arch, from spring line to apex.
function flank(n) {
  const curve = new THREE.CubicBezierCurve(
    new THREE.Vector2(HALF, SPRING), new THREE.Vector2(HALF, SPRING + 1.9),
    new THREE.Vector2(0.9, APEX - 0.85), new THREE.Vector2(0, APEX));
  return curve.getSpacedPoints(n);
}

// Draws the scalloped (cusped) edge from the right spring point over to the left.
function cusps(path, points, side) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
    const out = side * len * 0.42;
    path.quadraticCurveTo((a.x + b.x) / 2 + (dy / len) * out, (a.y + b.y) / 2 - (dx / len) * out, b.x, b.y);
  }
}

export function openingPath(p = new THREE.Path()) {
  const right = flank(5);
  const left = right.map(v => new THREE.Vector2(-v.x, v.y)).reverse();
  p.moveTo(HALF, 0);
  p.lineTo(HALF, SPRING);
  cusps(p, right, 1);
  cusps(p, left, 1);
  p.lineTo(-HALF, 0);
  return p;
}

export function wallGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-7, 0); s.lineTo(7, 0); s.lineTo(7, 10);
  for (let x = 7; x > -7; x -= 1) s.quadraticCurveTo(x - 0.5, 10.9, x - 1, 10);
  s.lineTo(-7, 0);
  const hole = openingPath();
  hole.closePath();
  s.holes.push(hole);
  return new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 10 });
}

export function trimGeometry(scale = 1, radius = 0.035) {
  const pts = openingPath().getPoints(10).map(v => new THREE.Vector3(v.x * scale, v.y * scale, 0));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
  return new THREE.TubeGeometry(curve, 420, radius, 6, false);
}

// One leaf of the gate; side is 1 (right) or -1 (left). Its hinge is at x = 0.
export function doorGeometry(side) {
  const right = flank(5);
  const s = new THREE.Shape();
  const m = v => new THREE.Vector2((v.x - HALF) * side, v.y);
  s.moveTo(-HALF * side, 0); s.lineTo(0, 0); s.lineTo(0, SPRING);
  cusps(s, right.map(m), side);
  s.lineTo(-HALF * side, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 1 });
}
