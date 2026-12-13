// audio.js — tiny WebAudio calliope bleeps, synthesized, no files.
let ctx = null;
function ac() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); return ctx; }
export function blip(freq, dur = 0.09, type = 'triangle', gain = 0.05) {
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch { /* sound is optional */ }
}
export const sfx = {
  play: () => blip(660, 0.08),
  hit: () => blip(160, 0.12, 'sawtooth', 0.04),
  block: () => blip(320, 0.08, 'square', 0.03),
  coin: () => { blip(990, 0.07); setTimeout(() => blip(1320, 0.1), 70); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.16), i * 120)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, 0.2), i * 150)),
};
