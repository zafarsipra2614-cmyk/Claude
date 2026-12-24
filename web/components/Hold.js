'use client';
import { useEffect, useRef, useState } from 'react';

// Press and hold until the ring closes. A keyboard press completes it at once.
export default function Hold({ onDone, onStart }) {
  const [done, setDone] = useState(false);
  const ref = useRef(), raf = useRef(0), value = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const set = v => { value.current = v; ref.current.style.setProperty('--p', v); };
  const finish = () => { set(1); setDone(true); onDone?.(); };
  const run = direction => {
    cancelAnimationFrame(raf.current);
    let last = performance.now();
    const tick = now => {
      const v = Math.min(1, Math.max(0, value.current + (direction * Math.max(0, now - last)) / (direction > 0 ? 1600 : 400)));
      last = now; set(v);
      if (v >= 1) return finish();
      if (direction > 0 || v > 0) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const release = () => { if (!done) run(-1); };
  return (
    <div className="play">
      <p>{done ? 'Your blessing is with them' : 'Press and hold to send your blessing'}</p>
      <button ref={ref} type="button" className={`hold ${done ? 'done' : ''}`} aria-label="Send your blessing" disabled={done}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); onStart?.(); run(1); }}
        onPointerUp={release} onPointerCancel={release} onContextMenu={e => e.preventDefault()}
        onClick={e => { if (e.detail === 0) finish(); }}>
        <svg viewBox="0 0 64 40" aria-hidden="true"><circle cx="24" cy="22" r="15" /><circle cx="40" cy="22" r="15" /><path d="m36 4 4-3 4 3-4 4z" /></svg>
      </button>
    </div>
  );
}
