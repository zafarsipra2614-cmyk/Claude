'use client';
import { useEffect, useRef, useState } from 'react';

// Gold foil the guest rubs away to find the date.
export default function Scratch({ children, onDone }) {
  const ref = useRef(), [done, setDone] = useState(false);
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'), S = 560;
    c.width = c.height = S;
    const gold = g.createLinearGradient(0, 0, S, S);
    ['#7d5a1e', '#f7dd94', '#b8862f', '#fff0bd', '#9a6f25'].forEach((col, i) => gold.addColorStop(i / 4, col));
    g.fillStyle = gold; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,248,220,${Math.random() * 0.5})`; g.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
    g.globalCompositeOperation = 'destination-out';
    let down = false, strokes = 0, last;
    const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * S / r.width, (e.clientY - r.top) * S / r.height]; };
    const rub = e => {
      if (!down) return;
      const p = at(e);
      g.lineWidth = 90; g.lineCap = 'round';
      g.beginPath(); g.moveTo(...(last || p)); g.lineTo(p[0] + 0.1, p[1]); g.stroke();
      last = p;
      if (++strokes % 8 === 0) {
        const d = g.getImageData(0, 0, S, S).data; let clear = 0, n = 0;
        for (let i = 3; i < d.length; i += 4 * 97) { n++; if (d[i] < 40) clear++; }
        if (clear / n > 0.45) { setDone(true); onDone?.(); }
      }
    };
    const start = e => { down = true; last = null; c.setPointerCapture(e.pointerId); rub(e); };
    const stop = () => { down = false; };
    c.addEventListener('pointerdown', start); c.addEventListener('pointermove', rub);
    c.addEventListener('pointerup', stop); c.addEventListener('pointercancel', stop);
    return () => { c.removeEventListener('pointerdown', start); c.removeEventListener('pointermove', rub); c.removeEventListener('pointerup', stop); c.removeEventListener('pointercancel', stop); };
  }, [onDone]);
  return (
    <div className={`scratch ${done ? 'done' : ''}`}>
      <div className="under">{children}</div>
      <canvas ref={ref} aria-hidden="true" />
      {!done && <button type="button" className="quiet" onClick={() => { setDone(true); onDone?.(); }}>Reveal without scratching</button>}
    </div>
  );
}
