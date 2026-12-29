// Small music-box sounds made in the browser. No audio files.
export function createSynth() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const out = ctx.createGain(); out.gain.value = 0.6; out.connect(ctx.destination);
  const note = (freq, at = 0, length = 0.9, level = 0.14) => {
    const t = ctx.currentTime + at;
    [[1, 1], [3, 0.18]].forEach(([h, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = freq * h;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level * v, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + length);
      o.connect(g).connect(out); o.start(t); o.stop(t + length + 0.05);
    });
  };
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  // "Happy Birthday to You" (public domain): [semitones above G4, beats]
  const song = [[0, .75], [0, .25], [2, 1], [0, 1], [5, 1], [4, 2], [0, .75], [0, .25], [2, 1], [0, 1], [7, 1], [5, 2],
    [0, .75], [0, .25], [12, 1], [9, 1], [5, 1], [4, 1], [2, 2], [10, .75], [10, .25], [9, 1], [5, 1], [7, 1], [5, 2]];
  return {
    blip: i => note(scale[i % scale.length], 0, 0.7, 0.16),
    pop: () => { note(180, 0, 0.12, 0.3); note(scale[5], 0.04, 0.4, 0.08); },
    song() { let at = 0; for (const [n, beats] of song) { note(392 * 2 ** (n / 12), at, beats * 0.55 + 0.25); at += beats * 0.46; } },
    close: () => ctx.close(),
  };
}
