// sounds.js — all audio is synthesized with WebAudio; no files, no network.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 900;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  draw: () => noise(0.08, 0.05),
  play: () => { tone(520, 0.12, "triangle", 0.1, 780); noise(0.05, 0.04); },
  hit: () => { tone(160, 0.16, "square", 0.1, 60); noise(0.12, 0.12); },
  bigHit: () => { tone(110, 0.3, "sawtooth", 0.12, 45); noise(0.25, 0.16); },
  block: () => tone(320, 0.14, "triangle", 0.1, 240),
  hurt: () => tone(220, 0.2, "sawtooth", 0.1, 110),
  coin: () => { tone(990, 0.09, "square", 0.05); tone(1320, 0.14, "square", 0.05, null, 0.07); },
  heal: () => { tone(523, 0.18, "sine", 0.09); tone(784, 0.24, "sine", 0.09, null, 0.1); },
  select: () => tone(660, 0.06, "triangle", 0.06),
  turn: () => tone(392, 0.14, "triangle", 0.08, 523),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, "triangle", 0.11, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, "triangle", 0.11, null, i * 0.16)),
  relic: () => { tone(880, 0.2, "sine", 0.1); tone(1174, 0.3, "sine", 0.1, null, 0.1); },
};
