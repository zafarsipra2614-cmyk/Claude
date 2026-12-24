'use client';
import { useEffect, useRef, useState } from 'react';

const S = 480, C = S / 2;

// The finished design: a six-fold mandala in henna brown.
function mandala(g) {
  g.strokeStyle = g.fillStyle = '#ffb066'; g.lineCap = 'round';
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(C, C, r, 0, 7); g.stroke(); };
  ring(34, 6); ring(48, 3); ring(150, 4); ring(162, 2);
  for (let i = 0; i < 12; i++) {
    g.save(); g.translate(C, C); g.rotate((i * Math.PI) / 6);
    g.lineWidth = 5; g.beginPath(); g.moveTo(0, -52); g.bezierCurveTo(44, -86, 30, -130, 0, -146); g.bezierCurveTo(-30, -130, -44, -86, 0, -52); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(0, -68); g.bezierCurveTo(18, -90, 12, -112, 0, -122); g.bezierCurveTo(-12, -112, -18, -90, 0, -68); g.stroke();
    g.beginPath(); g.arc(0, -184, 11, Math.PI * 0.1, Math.PI * 1.9); g.stroke();
    for (const [y, r] of [[-206, 5], [-219, 3.5], [-230, 2.5], [-100, 4]]) { g.beginPath(); g.arc(0, y, r, 0, 7); g.fill(); }
    g.rotate(Math.PI / 12);
    g.beginPath(); g.arc(0, -172, 15, Math.PI, 0); g.stroke();
    g.restore();
  }
  g.beginPath(); g.arc(C, C, 14, 0, 7); g.fill();
}

// Wherever the guest paints, the design appears in all six petals at once.
export default function Henna({ onDone, onPaint }) {
  const ref = useRef(), finish = useRef(() => {}), [done, setDone] = useState(false);
  const cb = useRef({});
  cb.current = { onDone, onPaint };
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d');
    c.width = c.height = S;
    const art = document.createElement('canvas'); art.width = art.height = S;
    mandala(art.getContext('2d'));
    const guide = () => { g.clearRect(0, 0, S, S); g.globalAlpha = 0.22; g.drawImage(art, 0, 0); g.globalAlpha = 1; };
    guide();
    let down = false, over = false, n = 0;
    const cells = new Set();
    finish.current = () => { if (over) return; over = true; g.drawImage(art, 0, 0); setDone(true); cb.current.onDone?.(); };
    const paint = e => {
      if (!down || over) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) * S / r.width - C, y = (e.clientY - r.top) * S / r.height - C;
      const radius = Math.hypot(x, y), angle = Math.atan2(y, x), step = Math.PI / 3;
      g.save(); g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = angle + i * step, px = C + Math.cos(a) * radius, py = C + Math.sin(a) * radius;
        g.moveTo(px + 34, py); g.arc(px, py, 34, 0, 7);
      }
      g.clip(); g.drawImage(art, 0, 0); g.restore();
      cells.add(`${Math.floor(radius / 40)}:${Math.floor((((angle % step) + step) % step) / (step / 4))}`);
      if (++n % 6 === 0) cb.current.onPaint?.(cells.size);
      if (cells.size >= 16) finish.current();
    };
    const start = e => { down = true; c.setPointerCapture(e.pointerId); paint(e); };
    const stop = () => { down = false; };
    const on = [['pointerdown', start], ['pointermove', paint], ['pointerup', stop], ['pointercancel', stop]];
    on.forEach(([k, f]) => c.addEventListener(k, f));
    return () => on.forEach(([k, f]) => c.removeEventListener(k, f));
  }, []);
  return (
    <div className="play">
      <p>{done ? 'Your mehndi is ready. It suits you.' : 'Draw with your finger to apply the henna'}</p>
      <canvas ref={ref} className={`henna ${done ? 'done' : ''}`} aria-hidden="true" />
      {!done && <button type="button" className="quiet" onClick={() => finish.current()}>Apply it for me</button>}
    </div>
  );
}
