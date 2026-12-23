'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { gsap } from 'gsap';
import Scratch from './Scratch';
import { createMusic } from '../lib/music';
import { wedding as defaults } from '../lib/wedding';

const Scene = dynamic(() => import('./Scene'), { ssr: false });

const fmt = (date, o) => { const d = new Date(`${date}T12:00`); return isNaN(d) ? '' : new Intl.DateTimeFormat('en-GB', o).format(d); };
const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
// Long names shrink so they stay on one line.
const nameSize = n => ({ fontSize: `min(23vw, 120px, ${Math.round(150 / n.length)}vw)` });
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
  const world = useRef({ open: false, progress: 0, mood: 'night', lanterns: false, instant: false }).current;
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
  const revealed = useCallback(() => {}, []);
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
      <Scene world={world} onReady={() => setReady(true)} />

      {!open && (
        <div className="cover">
          <p className="monogram">{[...data.one][0]}<i>&amp;</i>{[...data.two][0]}</p>
          <p>You are invited</p>
          <button type="button" className="gold" onClick={enter} disabled={!ready}>{ready ? 'Open the doors' : 'Lighting the lamps'}</button>
          <button type="button" className="quiet" onClick={() => sheet.current.showModal()}>Try your own names</button>
        </div>
      )}

      {entered && (
        <>
          <div className="story" ref={scroller} onScroll={onScroll}>
            <section>
              <p className="rise sub">{data.blessing}</p>
              <h1>
                <span className="rise foil" style={nameSize(data.one)}>{data.one}</span>
                <em className="rise">and</em>
                <span className="rise foil" style={nameSize(data.two)}>{data.two}</span>
              </h1>
              <p className="rise">are getting married in {data.city}</p>
              <p className="rise hint">Scroll to walk through the garden</p>
            </section>

            <section>
              <h2 className="rise">Scratch the gold to find our day</h2>
              <div className="rise">
                <Scratch onDone={revealed}>
                  <span>{fmt(data.date, { weekday: 'long' })}</span>
                  <b className="foil">{fmt(data.date, { day: 'numeric' })}</b>
                  <span>{fmt(data.date, { month: 'long', year: 'numeric' })}</span>
                </Scratch>
              </div>
            </section>

            {data.events.map(ev => (
              <section key={ev.key} data-mood={ev.key}>
                <h2 className="rise title foil">{ev.name}</h2>
                <p className="rise sub">{ev.line}</p>
                <p className="rise big">{fmt(ev.date, { weekday: 'long', day: 'numeric', month: 'long' })}<br />{clock(ev.time)}</p>
                <p className="rise">{ev.venue}, {data.city}</p>
                <a className="rise" href={maps(`${ev.venue}, ${data.city}`)} target="_blank" rel="noopener">Get directions</a>
              </section>
            ))}

            <section>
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
              <p className="rise signoff foil">{data.one} &amp; {data.two}</p>
            </section>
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
