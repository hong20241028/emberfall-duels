// Synthesized sound effects with WebAudio — no audio files, works offline.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  play() { tone(330, 0.14, 'triangle', 0.12); tone(495, 0.16, 'triangle', 0.1, 0.07); },
  spell() { tone(880, 0.28, 'sine', 0.1, 0, 520); tone(1320, 0.2, 'sine', 0.05, 0.1); },
  attack() { tone(180, 0.16, 'sawtooth', 0.09, 0, -90); },
  hit() { tone(120, 0.18, 'square', 0.08, 0, -50); },
  death() { tone(420, 0.34, 'triangle', 0.11, 0, -300); },
  heal() { tone(523, 0.2, 'sine', 0.08); tone(784, 0.26, 'sine', 0.08, 0.1); },
  turn() { tone(440, 0.1, 'triangle', 0.07); tone(587, 0.12, 'triangle', 0.07, 0.09); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.11, i * 0.16)); },
  error() { tone(160, 0.12, 'square', 0.06); },
};
