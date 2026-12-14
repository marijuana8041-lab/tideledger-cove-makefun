// Tideledger Cove — every sound is synthesised with WebAudio; no audio files.
// A soft plip for the bobber, a bright ding on the bite, reel clicks while
// winding, a little harp arpeggio for a catch, and a dry snap for a lost line.

let ctx = null;
let master = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
  if (master) master.gain.value = on ? 0.5 : 0;
}
export function soundEnabled() { return enabled; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = enabled ? 0.5 : 0;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.25, slideTo = null, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.2, filterFreq = 1200, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 0.8;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}

export const sfx = {
  cast()    { noise(0.28, 0.16, 900); tone(520, 0.22, 'sine', 0.05, 240); },
  plip()    { tone(640, 0.16, 'sine', 0.22, 190); noise(0.1, 0.1, 2400); },
  nibble()  { tone(880, 0.07, 'triangle', 0.1, 660); },
  bite()    { tone(1245, 0.3, 'triangle', 0.3); tone(1868, 0.34, 'sine', 0.18, null, 0.05); noise(0.18, 0.14, 1800); },
  hook()    { noise(0.12, 0.2, 1500); tone(330, 0.14, 'square', 0.07, 520); },
  reel()    { tone(1500 + Math.random() * 500, 0.03, 'square', 0.035); },
  surge()   { tone(196, 0.4, 'sawtooth', 0.06, 147); noise(0.35, 0.08, 700); },
  splash()  { noise(0.4, 0.24, 1100); tone(300, 0.3, 'sine', 0.12, 120); },
  snap()    { noise(0.08, 0.3, 3200); tone(1400, 0.2, 'sawtooth', 0.1, 300); },
  escape()  { tone(392, 0.35, 'triangle', 0.16, 262); noise(0.3, 0.12, 900, 0.05); },
  caught(rarity = 0) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.42, 'triangle', 0.2, null, i * 0.09));
    if (rarity >= 2) [1319, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.16, null, 0.38 + i * 0.1));
    noise(0.35, 0.14, 1300);
  },
  coin()    { tone(1568, 0.12, 'square', 0.08); tone(2093, 0.22, 'square', 0.08, null, 0.07); },
  buy()     { tone(784, 0.14, 'triangle', 0.18); tone(1175, 0.24, 'triangle', 0.18, null, 0.08); },
  denied()  { tone(220, 0.18, 'square', 0.08, 185); },
  dayEnd()  { [392, 523, 659].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, null, i * 0.14)); },
};
