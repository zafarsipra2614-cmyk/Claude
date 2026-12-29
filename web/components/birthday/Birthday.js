'use client';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { gsap } from 'gsap';
import { birthday as defaults } from '../../lib/birthday';
import { createSynth } from '../../lib/synth';
import { wind } from './wind';

const Book = dynamic(() => import('./Book'), { ssr: false });
const CANDLES = 5;

export default function Birthday() {
  const [data, setData] = useState(defaults);
  const [fonts, setFonts] = useState(false);
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState('closed');
  const [spread, setSpread] = useState(0);
  const [turning, setTurning] = useState(false);
  const [lit, setLit] = useState(0);
  const [out, setOut] = useState(false);
  const [popped, setPopped] = useState([]);
  const [unwrapped, setUnwrapped] = useState(false);
  const [burst, setBurst] = useState(0);
  const book = useRef({ open: 0, drag: 0, look: 0, blow: 0, still: false }).current;
  const synth = useRef(null), sheet = useRef(null), press = useRef(null), last = useRef(0), breath = useRef(null);

  useEffect(() => {
    book.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // the canvas paints names with these fonts, so load them first
    Promise.all([document.fonts.load('40px PartyDisplay'), document.fonts.load('20px PartyBody')]).finally(() => setFonts(true));
    return () => synth.current?.close();
  }, [book]);

  const fold = (to, seconds, ease) => gsap.to(book, { open: to, duration: book.still ? 0 : seconds, ease });

  const open = () => {
    try { synth.current ||= createSynth(); } catch {}
    synth.current?.blip(3);
    setStage('open');
    fold(1, 2.4, 'power2.inOut');
  };

  const turn = async next => {
    if (turning) return;
    setTurning(true);
    synth.current?.blip(1);
    await fold(0.12, 0.8, 'power2.in');
    setSpread(next);
    await fold(1, 1.5, 'power2.out');
    setTurning(false);
  };

  const celebrate = () => setBurst(b => b + 1);
  const light = () => {
    if (out || lit >= CANDLES) return;
    synth.current?.blip(lit);
    setLit(lit + 1);
  };
  const blowOut = () => {
    gsap.killTweensOf(book);
    book.open = 1; book.blow = 0;
    setOut(true); celebrate(); synth.current?.song();
    navigator.vibrate?.(60);
  };
  const startBlow = e => {
    e.currentTarget.setPointerCapture(e.pointerId);
    breath.current = gsap.to(book, { blow: 1, duration: 1.3, ease: 'power1.in', onComplete: blowOut });
  };
  const stopBlow = () => {
    if (out) return;
    breath.current?.kill();
    gsap.to(book, { blow: 0, duration: 0.3 });
  };
  const pop = i => {
    if (popped.includes(i)) return;
    synth.current?.pop();
    const next = [...popped, i];
    setPopped(next);
    if (next.length === data.wishes.length) { celebrate(); synth.current?.blip(5); }
  };
  const unwrap = () => {
    if (unwrapped) return;
    setUnwrapped(true); celebrate(); synth.current?.song();
    navigator.vibrate?.(60);
  };
  const again = async () => {
    await turn(0);
    setLit(0); setOut(false); setPopped([]); setUnwrapped(false);
  };

  // slide sideways to peek around the paper layers
  const peek = {
    onPointerDown: e => { press.current = e.clientX; last.current = e.clientX; },
    onPointerMove: e => {
      if (press.current === null) return;
      // a swipe both peeks round the layers and stirs up a gust that way
      wind.push = Math.max(-1.6, Math.min(1.6, wind.push + (e.clientX - last.current) / 110));
      last.current = e.clientX;
      book.drag = Math.max(-1, Math.min(1, (press.current - e.clientX) / 220));
    },
    onPointerUp: () => { press.current = null; book.drag = 0; },
    onPointerCancel: () => { press.current = null; book.drag = 0; },
  };

  const edit = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    setData(d => ({ ...d, name: f.name.trim() || d.name, age: Number(f.age) || d.age, from: f.from.trim() || d.from, message: f.message.trim() || d.message }));
    sheet.current.close();
  };

  const done = [out, popped.length === data.wishes.length, unwrapped][spread];
  const title = [
    out ? `Happy birthday, ${data.name}!` : `${data.name} turns ${data.age}`,
    popped.length === data.wishes.length ? 'All of this is yours this year' : 'A wish in every balloon',
    unwrapped ? `Dear ${data.name},` : 'One more thing',
  ][spread];
  const help = [
    out ? 'Your wish is on its way.' : lit < CANDLES ? 'Tap the candles to light them.' : 'Make a wish. Hold the button to blow.',
    popped.length === data.wishes.length ? `${data.wishes.join(', ')}.` : popped.length ? `You found ${popped.map(i => data.wishes[i]).join(', ')}.` : 'Tap a balloon to pop it.',
    unwrapped ? data.message : 'Tap the present to unwrap it.',
  ][spread];

  return (
    <main className="party">
      <div className="table" {...peek}>
        {fonts && <Book book={book} data={data} spread={spread} lit={lit} out={out} popped={popped} unwrapped={unwrapped} burst={burst}
          onLight={light} onPop={pop} onUnwrap={unwrap} onSplash={() => synth.current?.blip(2)} onReady={() => setReady(true)} />}
      </div>

      {stage === 'closed' ? (
        <div className="slip bottom">
          <p>{data.from} made you something.</p>
          <button type="button" className="pill" onClick={open} disabled={!ready}>{ready ? 'Open your card' : 'Folding the paper'}</button>
          <button type="button" className="link" onClick={() => sheet.current.showModal()}>Try your own name</button>
        </div>
      ) : (
        <>
          <header className="slip top" aria-live="polite">
            <h1>{title}</h1>
            <p>{help}</p>
            {spread === 0 && !out && lit === 0 && <p className="hint">Swipe to make wind. Tap the water.</p>}
            {spread === 2 && unwrapped && <p className="from">With love, {data.from}</p>}
          </header>
          <footer className="actions">
            {spread === 0 && !out && lit < CANDLES && <button type="button" className="pill" onClick={light}>Light a candle</button>}
            {spread === 0 && !out && lit === CANDLES && (
              <button type="button" className="pill hold" onPointerDown={startBlow} onPointerUp={stopBlow} onPointerCancel={stopBlow}
                onContextMenu={e => e.preventDefault()} onClick={e => { if (e.detail === 0) blowOut(); }}>Hold to blow</button>
            )}
            {spread === 1 && !done && <button type="button" className="pill" onClick={() => pop(data.wishes.findIndex((_, i) => !popped.includes(i)))}>Pop a balloon</button>}
            {spread === 2 && !unwrapped && <button type="button" className="pill" onClick={unwrap}>Unwrap it</button>}
            {done && spread < 2 && <button type="button" className="pill" disabled={turning} onClick={() => turn(spread + 1)}>Turn the page</button>}
            {done && spread === 2 && <button type="button" className="pill" disabled={turning} onClick={again}>Read it again</button>}
          </footer>
        </>
      )}

      <dialog ref={sheet}>
        <form onSubmit={edit}>
          <label>Birthday person<input name="name" defaultValue={data.name} maxLength={16} required /></label>
          <label>Age<input name="age" type="number" min="1" max="120" defaultValue={data.age} required /></label>
          <label>From<input name="from" defaultValue={data.from} maxLength={24} required /></label>
          <label>Your message<textarea name="message" defaultValue={data.message} maxLength={160} rows={3} required /></label>
          <button className="pill">Use these details</button>
        </form>
      </dialog>
    </main>
  );
}
