'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { gsap } from 'gsap';
import Scratch from './Scratch';
import Henna from './Henna';
import Hold from './Hold';
import { createMusic } from '../lib/music';
import { wedding as defaults } from '../lib/wedding';

const Scene = dynamic(() => import('./Scene'), { ssr: false });

const fmt = (date, o) => { const d = new Date(`${date}T12:00`); return isNaN(d) ? '' : new Intl.DateTimeFormat('en-GB', o).format(d); };
const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
// Long names shrink so they stay on one line.
const nameSize = n => (n.length > 10
  ? { font: `italic 600 min(56px, ${Math.round(140 / n.length)}vw)/1.3 Cormorant, serif` }
  : { fontSize: `min(23vw, 110px, ${Math.round(130 / n.length)}vw)` });
const maps = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

function Countdown({ date, time }) {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, new Date(`${date}T${time}`) - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [date, time]);
  if (!left) return null;
  const s = Math.floor(left / 1000);
  return (
    <div className="count">
      {[['days', Math.floor(s / 86400)], ['hours', Math.floor(s / 3600) % 24], ['minutes', Math.floor(s / 60) % 60], ['seconds', s % 60]].map(([k, v]) => (
        <div key={k}><b>{v}</b><span>{k}</span></div>
      ))}
    </div>
  );
}

export default function Invitation() {
  const [data, setData] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [entered, setEntered] = useState(false);
  const [sound, setSound] = useState(true);
  const [reply, setReply] = useState(null);
  const [wishes, setWishes] = useState([]);
  const [drag, setDrag] = useState(false);
  const [watching, setWatching] = useState(false);
  const watch = useRef(0);
  const press = useRef(null);
  const world = useRef({ open: false, progress: 0, mood: 'night', lanterns: false, instant: false, drag: 0, look: 0, taps: [], lamps: new Map() }).current;
  const music = useRef(null), scroller = useRef(null), sheet = useRef(null);

  useEffect(() => {
    world.instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
    return () => music.current?.close();
  }, [world]);

  const enter = () => {
    setOpen(true); world.open = true;
    try { music.current = createMusic(); } catch {}
    setTimeout(() => setEntered(true), world.instant ? 0 : 2600);
  };

  const ring = useCallback(() => music.current?.chime(Math.floor(Math.random() * 8), 0.2), []);
  // A shower of petals in the middle of the view, for the moments worth celebrating.
  const celebrate = useCallback(() => {
    world.taps.push({ x: -0.45, y: 0.1, big: true }, { x: 0.45, y: 0.25, big: true });
    music.current?.flourish();
    navigator.vibrate?.(40);
  }, [world]);

  // Taps throw petals; a sideways slide looks around. Vertical swipes still scroll.
  const touch = {
    onPointerDown: e => {
      press.current = e.target.closest('button, a, input, canvas, form') ? null : { x: e.clientX, y: e.clientY };
    },
    onPointerMove: e => {
      if (press.current) world.look = Math.max(-1, Math.min(1, -(e.clientX - press.current.x) / 160));
    },
    onPointerUp: e => {
      const p = press.current;
      press.current = null; world.look = 0;
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) {
        world.taps.push({ x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 });
        music.current?.chime(Math.floor((1 - e.clientY / innerHeight) * 8));
      }
    },
    onPointerCancel: () => { press.current = null; world.look = 0; },
  };

  // Before entering: pull the doors apart.
  const doors = {
    onPointerDown: e => { if (!ready) return; press.current = { x: e.clientX }; e.currentTarget.setPointerCapture(e.pointerId); setDrag(true); },
    onPointerMove: e => {
      if (press.current) world.drag = Math.min(1, Math.abs(e.clientX - press.current.x) / (innerWidth * 0.35));
    },
    onPointerUp: () => {
      const far = world.drag > 0.4;
      press.current = null; setDrag(false);
      if (far) enter(); else world.drag = 0;
    },
    onPointerCancel: () => { press.current = null; setDrag(false); world.drag = 0; },
  };

  const wish = e => {
    e.preventDefault();
    const text = new FormData(e.target).get('wish').trim();
    if (!text) return;
    setWishes(w => [...w.slice(-5), { id: Date.now(), text }]);
    e.target.reset();
    document.activeElement?.blur();
    music.current?.flourish();
    // step the words aside so the guest can watch their lantern go
    setWatching(true);
    clearTimeout(watch.current);
    watch.current = setTimeout(() => setWatching(false), 6000);
  };

  const onScroll = () => {
    const el = scroller.current;
    world.progress = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
    const mid = el.scrollTop + el.clientHeight / 2;
    const here = [...el.children].find(s => s.offsetTop <= mid && s.offsetTop + s.offsetHeight > mid);
    world.mood = here?.dataset.mood || 'night';
  };

  // Each section's lines rise in when it arrives.
  useEffect(() => {
    if (!entered) return;
    const seen = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      gsap.fromTo(e.target.querySelectorAll('.rise'), { y: 36, autoAlpha: 0, filter: 'blur(8px)' },
        { y: 0, autoAlpha: 1, filter: 'blur(0px)', duration: world.instant ? 0 : 1.2, stagger: world.instant ? 0 : 0.16, ease: 'power3.out' });
      seen.unobserve(e.target);
    }), { root: scroller.current, threshold: 0.45 });
    [...scroller.current.children].forEach(s => seen.observe(s));
    return () => seen.disconnect();
  }, [entered, world]);

  const answer = yes => { setReply(yes ? 'yes' : 'no'); world.lanterns = yes; };
  const main = data.events[1];

  const edit = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    setData(d => ({ ...d, one: f.one, two: f.two, city: f.city, date: f.date,
      events: d.events.map((ev, i) => (i === 1 ? { ...ev, date: f.date, venue: f.venue } : ev)) }));
    sheet.current.close();
  };

  return (
    <main className="invite">
      <Scene world={world} wishes={wishes} onRing={ring} onReady={() => setReady(true)} />

      {!open && <div className={`pull ${drag ? 'on' : ''}`} {...doors} />}

      {!open && (
        <div className="cover">
          <p className="monogram">{[...data.one][0]}<i>&amp;</i>{[...data.two][0]}</p>
          <p>You are invited. Pull the doors apart.</p>
          <button type="button" className="gold" onClick={enter} disabled={!ready}>{ready ? 'Open the doors' : 'Lighting the lamps'}</button>
          <button type="button" className="quiet" onClick={() => sheet.current.showModal()}>Try your own names</button>
        </div>
      )}

      {entered && (
        <>
          <div className={`story ${watching ? 'aside' : ''}`} ref={scroller} onScroll={onScroll} {...touch}>
            <section><div className="panel">
              <p className="rise sub">{data.blessing}</p>
              <h1>
                <span className="rise foil" style={nameSize(data.one)}>{data.one}</span>
                <em className="rise">and</em>
                <span className="rise foil" style={nameSize(data.two)}>{data.two}</span>
              </h1>
              <p className="rise">are getting married in {data.city}</p>
              <p className="rise hint">Swipe up to walk. Tap the lanterns. Slide to look around.</p>
            </div></section>

            <section><div className="panel">
              <h2 className="rise">Scratch the gold to find our day</h2>
              <div className="rise">
                <Scratch onDone={celebrate}>
                  <span>{fmt(data.date, { weekday: 'long' })}</span>
                  <b className="foil">{fmt(data.date, { day: 'numeric' })}</b>
                  <span>{fmt(data.date, { month: 'long', year: 'numeric' })}</span>
                </Scratch>
              </div>
            </div></section>

            {data.events.map(ev => (
              <section key={ev.key} data-mood={ev.key}><div className="panel">
                <h2 className="rise title foil">{ev.name}</h2>
                <p className="rise sub">{ev.line}</p>
                <p className="rise big">{fmt(ev.date, { weekday: 'long', day: 'numeric', month: 'long' })}<br />{clock(ev.time)}</p>
                <p className="rise">{ev.venue}, {data.city}</p>
                <a className="rise" href={maps(`${ev.venue}, ${data.city}`)} target="_blank" rel="noopener">Get directions</a>
                {ev.key === 'mehndi' && <div className="rise"><Henna onDone={celebrate} onPaint={n => music.current?.chime(n, 0.07)} /></div>}
                {ev.key === 'nikah' && <div className="rise"><Hold onStart={() => music.current?.chime(0)} onDone={celebrate} /></div>}
                {ev.key === 'walima' && (
                  <form className="rise wish" onSubmit={wish}>
                    <label htmlFor="wish">Write them a wish and let it fly</label>
                    <input id="wish" name="wish" maxLength={40} placeholder="Stay this happy always" autoComplete="off" />
                    <button className="gold">Release my wish</button>
                  </form>
                )}
              </div></section>
            ))}

            <section><div className="panel">
              <h2 className="rise">Until the nikah</h2>
              <div className="rise"><Countdown date={main.date} time={main.time} /></div>
              <h2 className="rise">{reply ? (reply === 'yes' ? 'We will see you there' : 'You will be missed') : 'Will you join us?'}</h2>
              {reply ? (
                <p className="rise">This is a sample, so no reply was sent.</p>
              ) : (
                <div className="rise answers">
                  <button type="button" className="gold" onClick={() => answer(true)}>Joyfully accept</button>
                  <button type="button" className="quiet" onClick={() => answer(false)}>Sorry, I can't</button>
                </div>
              )}
              <p className="rise signoff foil">{data.one}<br />&amp; {data.two}</p>
            </div></section>
          </div>
          <button type="button" className="sound" aria-pressed={sound}
            onClick={() => { music.current?.toggle(!sound); setSound(!sound); }}>
            {sound ? 'Music on' : 'Music off'}
          </button>
        </>
      )}

      <dialog ref={sheet}>
        <form onSubmit={edit}>
          <label>First name<input name="one" defaultValue={data.one} maxLength={16} required /></label>
          <label>Second name<input name="two" defaultValue={data.two} maxLength={16} required /></label>
          <label>Wedding date<input name="date" type="date" defaultValue={data.date} required /></label>
          <label>Nikah venue<input name="venue" defaultValue={main.venue} maxLength={40} required /></label>
          <label>City<input name="city" defaultValue={data.city} maxLength={30} required /></label>
          <button className="gold">Use these details</button>
        </form>
      </dialog>
    </main>
  );
}
