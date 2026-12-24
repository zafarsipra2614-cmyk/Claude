// An original ambient piece made with the Web Audio API: soft drone and plucked notes.
export function createMusic() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination);
  const echo = ctx.createDelay(); echo.delayTime.value = 0.42;
  const fb = ctx.createGain(); fb.gain.value = 0.38;
  echo.connect(fb).connect(echo); echo.connect(out);
  const root = 220;
  for (const [f, v] of [[root / 2, 0.05], [root * 0.75, 0.025], [root, 0.015]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f; g.gain.value = 0;
    g.gain.linearRampToValueAtTime(v, ctx.currentTime + 4);
    o.connect(g).connect(out); o.start();
  }
  const scale = [1, 9 / 8, 5 / 4, 45 / 32, 3 / 2, 5 / 3, 15 / 8, 2];
  const phrase = [4, 5, 7, 5, 4, 2, 1, 2, 4, 2, 0, 1, 2, 4, 3, 2];
  let i = 0;
  const pluck = () => {
    if (ctx.state !== 'running') return;
    const t = ctx.currentTime, f = root * 2 * scale[phrase[i++ % phrase.length]];
    [1, 2, 3].forEach(h => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f * h;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.11 / (h * h), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6 / h);
      o.connect(g); g.connect(out); g.connect(echo);
      o.start(t); o.stop(t + 3);
    });
  };
  const timer = setInterval(pluck, 780);
  // A small bell, for touches.
  const chime = (step = 0, level = 0.12) => {
    const t = ctx.currentTime, f = root * 4 * scale[((step % scale.length) + scale.length) % scale.length];
    [1, 2.76].forEach((h, k) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f * h;
      g.gain.setValueAtTime(level / (k * 4 + 1), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      o.connect(g); g.connect(out); g.connect(echo);
      o.start(t); o.stop(t + 1.5);
    });
  };
  return {
    chime,
    flourish() { [0, 2, 4, 7].forEach((s, k) => setTimeout(() => ctx.state === 'running' && chime(s), k * 120)); },
    toggle(on) { on ? ctx.resume() : ctx.suspend(); },
    close() { clearInterval(timer); ctx.close(); },
  };
}
