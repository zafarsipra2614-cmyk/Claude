/* Jasmine Arch. The host page sets the details:
   window.CARD_DATA = {...} before this script, or
   postMessage({type:'card:data', data:{...}}) afterwards. Fields are listed in card.json. */
(() => {
  const $ = id => document.getElementById(id);
  const data = {
    nameOne: 'Ayla', nameTwo: 'Rayan', hosts: 'Together with their families',
    date: '2027-04-17', time: '18:30', venue: 'The Orchard Pavilion', city: 'Lahore',
    message: 'Dinner and celebration to follow. We would love to have you with us.',
    ...window.CARD_DATA
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fit() {
    const s = Math.min(innerWidth / 390, innerHeight / 730);
    $('stage').style.transform = `scale(${s}) translate(-50%,-50%)`;
  }

  // Splits into words for scripts whose letters join (Arabic, Urdu, Hindi), letters otherwise.
  function setName(el, text) {
    const parts = /^[\u0000-\u024F]*$/.test(text) ? [...text] : [text];
    el.replaceChildren(...parts.map(c => {
      const b = document.createElement('b');
      b.textContent = c === ' ' ? '\u00a0' : c;
      return b;
    }));
    el.style.fontSize = '';
    const room = 282;
    if (el.scrollWidth > room) el.style.fontSize = Math.floor(58 * room / el.scrollWidth) + 'px';
  }

  function render() {
    document.querySelectorAll('[data-f]').forEach(el => {
      const v = String(data[el.dataset.f] ?? '');
      el.classList.contains('name') ? setName(el, v) : (el.textContent = v);
    });
    const d = new Date(`${data.date}T${data.time || '00:00'}`);
    const ok = !isNaN(d);
    const f = o => ok ? new Intl.DateTimeFormat('en-GB', o).format(d) : '';
    $('weekday').textContent = f({ weekday: 'long' });
    $('day').textContent = f({ day: 'numeric' });
    $('month').textContent = f({ month: 'long', year: 'numeric' });
    $('time').textContent = ok && data.time ? 'at ' + f({ hour: 'numeric', minute: '2-digit', hour12: true }) : '';
    const today = new Date().setHours(0, 0, 0, 0);
    const days = ok ? Math.round((new Date(`${data.date}T00:00`) - today) / 864e5) : -1;
    $('count').textContent = days > 1 ? `${days} days to go` : days === 1 ? 'Tomorrow' : days === 0 ? 'Today' : '';
    $('initials').textContent = `${[...data.nameOne][0] || ''} & ${[...data.nameTwo][0] || ''}`;
    $('map').href = 'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(`${data.venue}, ${data.city}`);
  }

  // Jasmine strands: drawn here so there are no image files to upload.
  function garlands() {
    const NS = 'http://www.w3.org/2000/svg', svg = $('garlands');
    const add = (parent, tag, attrs) => {
      const n = document.createElementNS(NS, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      return parent.appendChild(n);
    };
    [[12, 250], [34, 160], [56, 92], [334, 92], [356, 160], [378, 250]].forEach(([x, len]) => {
      const g = add(svg, 'g', { class: 'strand' });
      add(g, 'path', { d: `M${x} -10V${len}`, stroke: '#7f9c78', 'stroke-width': 1 });
      for (let y = 4, i = 0; y < len; y += 13, i++) {
        const f = add(g, 'g', { transform: `translate(${x + (i % 2 ? 1.5 : -1.5)} ${y}) rotate(${i * 29 + x})` });
        for (let p = 0; p < 5; p++)
          add(f, 'ellipse', { cx: 0, cy: -4.6, rx: 2.7, ry: 4.8, fill: '#fffdf2', stroke: '#d9d3bd', 'stroke-width': .4, transform: `rotate(${p * 72})` });
        add(f, 'circle', { r: 1.8, fill: '#e2b13c' });
      }
      add(g, 'circle', { cx: x, cy: len + 8, r: 8, fill: '#e8922f' });
      add(g, 'circle', { cx: x, cy: len + 8, r: 5, fill: 'none', stroke: '#f6b654', 'stroke-width': 2.5, 'stroke-dasharray': '2.5 1.6' });
    });
  }

  let tl;
  function build() {
    tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' },
      onComplete: () => gsap.set('#replay', { autoAlpha: 1 }) });
    gsap.set('#card', { y: 242, scale: .8, clipPath: 'inset(0px 0px 583px 0px)', autoAlpha: 0 });
    gsap.set('#garlands .strand', { y: -300 });
    gsap.set('.reveal, .name b', { autoAlpha: 0, y: 10 });
    tl.to('#hint', { autoAlpha: 0, duration: .25 })
      .to('.half.l', { x: -26, y: 14, rotation: -24, autoAlpha: 0, duration: .55 }, 0)
      .to('.half.r', { x: 26, y: 18, rotation: 20, autoAlpha: 0, duration: .55 }, 0)
      .to('#initials', { autoAlpha: 0, duration: .2 }, 0)
      .to('#flap', { rotationX: 180, transformPerspective: 900, duration: .8 }, .25)
      .set('#flap', { zIndex: 0 }, .65)
      .set('#card', { autoAlpha: 1, zIndex: 2 }, 1)
      .to('#card', { y: 90, clipPath: 'inset(0px 0px 393px 0px)', duration: 1 }, 1.05)
      .to('#envelope, #front, #flap', { y: 520, autoAlpha: 0, duration: .9, ease: 'power2.in' }, 2.05)
      .to('#card', { y: 0, scale: 1, clipPath: 'inset(0px 0px 0px 0px)', duration: 1.1 }, 2.25)
      .to('#garlands .strand', { y: 0, duration: 1.4, ease: 'power3.out', stagger: { each: .09, from: 'edges' } }, 2.7)
      .to('.hosts', { autoAlpha: 1, y: 0, duration: .6 }, 3.1)
      .to('.name b', { autoAlpha: 1, y: 0, duration: .5, stagger: .06, ease: 'power2.out' }, 3.35)
      .to('h1 .amp, .ask, .when, .time, .venue, .msg, .count, .map', { autoAlpha: 1, y: 0, duration: .6, stagger: .14 }, 3.9);
    $('seal').hidden = false;
  }

  function open() {
    $('seal').hidden = true;
    reduced ? tl.progress(1) : tl.play();
  }
  function reset() {
    if (tl) tl.progress(0).kill();
    gsap.set('#replay', { autoAlpha: 0 });
    gsap.set('#card, #envelope, #front, #flap, #hint, .half, #initials, #garlands .strand, .reveal, .name b', { clearProps: 'all' });
    build();
  }

  $('seal').addEventListener('click', open);
  $('replay').addEventListener('click', reset);
  addEventListener('resize', fit);
  addEventListener('message', e => {
    if (e.source !== parent || e.data?.type !== 'card:data') return;
    const wasOpen = tl && tl.progress() > 0;
    Object.assign(data, e.data.data);
    fit(); render(); reset();
    if (wasOpen || e.data.open) { $('seal').hidden = true; tl.progress(1); }
  });

  fit(); garlands();
  document.fonts.load('58px Italiana').finally(() => {
    render(); build();
    if (parent !== window) parent.postMessage({ type: 'card:ready' }, '*');
  });
})();
