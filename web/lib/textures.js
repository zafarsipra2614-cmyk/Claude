// All artwork is painted here at load time: no image files, nothing to licence.
import * as THREE from 'three';

function canvas(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

function star(g, x, y, r, points = 8, inner = 0.55) {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points, k = i % 2 ? r * inner : r;
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.closePath();
}

function flower(g, x, y, r, petals) {
  for (let i = 0; i < petals; i++) {
    g.save(); g.translate(x, y); g.rotate((i * 2 * Math.PI) / petals);
    g.beginPath(); g.ellipse(0, -r * 0.55, r * 0.2, r * 0.45, 0, 0, 7); g.stroke();
    g.restore();
  }
  g.beginPath(); g.arc(x, y, r * 0.14, 0, 7); g.fill();
}

function inlayDraw(line, ground) {
  return (g, s) => {
    g.fillStyle = ground; g.fillRect(0, 0, s, s);
    g.strokeStyle = g.fillStyle = line; g.lineWidth = 3;
    star(g, s / 2, s / 2, s * 0.36); g.stroke();
    star(g, s / 2, s / 2, s * 0.29); g.stroke();
    flower(g, s / 2, s / 2, s * 0.22, 8);
    for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) { flower(g, x, y, s * 0.2, 6); star(g, x, y, s * 0.24, 4, 0.4); g.stroke(); }
    g.lineWidth = 2;
    for (const [x, y] of [[s / 2, 0], [s / 2, s], [0, s / 2], [s, s / 2]]) { star(g, x, y, s * 0.09, 4, 0.35); g.fill(); }
  };
}

export const wallColor = () => canvas(256, 256, inlayDraw('#b9976a', '#5a3a55'), [0.62, 0.62]);
export const wallGlow = () => canvas(256, 256, inlayDraw('#7a5522', '#000000'), [0.62, 0.62]);

export const doorFace = side => canvas(512, 1536, (g, w, h) => {
  g.fillStyle = '#123f4a'; g.fillRect(0, 0, w, h);
  g.strokeStyle = g.fillStyle = '#e0b45c';
  for (const [top, height] of [[60, 420], [530, 420], [1000, 470]]) {
    g.lineWidth = 8; g.strokeRect(36, top, w - 72, height);
    g.lineWidth = 2; g.strokeRect(54, top + 18, w - 108, height - 36);
    const cx = w / 2, cy = top + height / 2;
    g.lineWidth = 4;
    for (const r of [170, 135]) { star(g, cx, cy, r, 12, 0.78); g.stroke(); }
    flower(g, cx, cy, 120, 12); flower(g, cx, cy, 55, 8);
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) flower(g, cx + dx * 160, cy + dy * (height / 2 - 70), 40, 6);
  }
  for (let y = 40; y < h; y += 62) { g.beginPath(); g.arc(side > 0 ? 18 : w - 18, y, 9, 0, 7); g.fill(); }
}, [1 / 2.5, 1 / 7.6]);

export const glow = () => canvas(256, 256, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, s, s);
});

export const petal = () => canvas(128, 128, g => {
  const r = g.createLinearGradient(0, 10, 0, 118);
  r.addColorStop(0, '#fff'); r.addColorStop(1, '#bbb');
  g.fillStyle = r;
  g.beginPath(); g.moveTo(64, 118); g.bezierCurveTo(5, 80, 14, 8, 50, 14); g.lineTo(64, 28); g.lineTo(78, 14); g.bezierCurveTo(114, 8, 123, 80, 64, 118); g.fill();
});

// The wish on its own dark label, wrapped to two lines if needed.
export const wishLabel = text => canvas(1024, 384, g => {
  g.font = 'italic 600 96px Cormorant, Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = [''];
  for (const word of text.split(/\s+/)) {
    const next = `${lines.at(-1)} ${word}`.trim();
    if (lines.length < 2 && lines.at(-1) && g.measureText(next).width > 880) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  const h = lines.length * 120 + 50;
  g.fillStyle = 'rgba(14,6,30,.9)';
  g.beginPath(); g.roundRect(20, (384 - h) / 2, 984, h, 70); g.fill();
  g.fillStyle = '#fff3dc';
  lines.forEach((line, i) => g.fillText(line, 512, 192 + (i - (lines.length - 1) / 2) * 120, 920));
});

export const moonFace = () => canvas(512, 512, (g, s) => {
  g.fillStyle = '#fff3d6'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(180,160,130,${Math.random() * 0.12})`;
    g.beginPath(); g.arc(Math.random() * s, Math.random() * s, Math.random() ** 3 * 55 + 2, 0, 7); g.fill();
  }
});
