// Tiny WebAudio synth — no audio files, works offline. Silent until first user gesture.
let ctx = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  const t = ac.currentTime + when;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  play() { tone(520, 0.12, 'triangle'); tone(780, 0.1, 'triangle', 0.05, 0.05); },
  attack() { tone(160, 0.22, 'sawtooth', 0.07); tone(90, 0.3, 'square', 0.05, 0.03); },
  shield() { tone(340, 0.18, 'sine'); tone(510, 0.16, 'sine', 0.05, 0.06); },
  sail() { tone(440, 0.14, 'triangle'); tone(660, 0.14, 'triangle', 0.06, 0.08); tone(880, 0.16, 'triangle', 0.05, 0.16); },
  heal() { tone(523, 0.16, 'sine'); tone(659, 0.16, 'sine', 0.06, 0.09); tone(784, 0.2, 'sine', 0.05, 0.18); },
  combo() { [660, 880, 1100].forEach((f, i) => tone(f, 0.14, 'triangle', 0.07, i * 0.07)); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.06); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.08, i * 0.12)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.07, i * 0.16)); },
  click() { tone(700, 0.06, 'triangle', 0.04); },
};
