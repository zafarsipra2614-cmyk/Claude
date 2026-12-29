// One wind field that everything listens to: a steady breeze, rolling gusts,
// and whatever the guest stirs up with a swipe.
export const wind = { time: 0, value: 0.2, push: 0 };
export function stepWind(dt, still) {
  wind.time += dt;
  wind.push *= Math.exp(-1.1 * dt);
  const t = wind.time;
  wind.value = still ? 0 : 0.22 + Math.sin(t * 0.7) * 0.16 + Math.sin(t * 1.9 + 1.3) * 0.09 + wind.push;
}
// Gusts travel across the page, so neighbours do not move in step.
export const windAt = x => wind.value * (1 + 0.35 * Math.sin(wind.time * 2.6 - x * 1.4));
