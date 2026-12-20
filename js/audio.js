let ac = null;
let master = null;
let noiseBuf = null;
let muted = false;
const loops = {};

export function unlockAudio() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) {
    ac = null;
  }
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}

export function isMuted() {
  return muted;
}

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

function tone(freq, type, peak, a, d, when = 0, slide = 0) {
  if (!ac) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + a + d);
  env(g, t, a, peak, d);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + a + d + 0.05);
}

function noise(peak, a, d, filter = 'bandpass', freq = 1000, q = 1, when = 0) {
  if (!ac) return;
  const t = ac.currentTime + when;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ac.createGain();
  env(g, t, a, peak, d);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random());
  s.stop(t + a + d + 0.05);
}

export const sfx = {
  clang(power = 1) {
    const base = 520 + Math.random() * 120;
    tone(base, 'sine', 0.35 * power, 0.002, 0.9);
    tone(base * 2.76, 'sine', 0.18 * power, 0.002, 0.5);
    tone(base * 5.4, 'sine', 0.08 * power, 0.002, 0.25);
    noise(0.35 * power, 0.001, 0.08, 'highpass', 2000);
  },
  thud(power = 1) {
    tone(90, 'sine', 0.5 * power, 0.002, 0.25, 0, 0.5);
    noise(0.3 * power, 0.001, 0.12, 'lowpass', 600);
  },
  press() {
    tone(60, 'sawtooth', 0.15, 0.05, 0.5, 0, 0.6);
    noise(0.25, 0.02, 0.4, 'lowpass', 400);
  },
  hiss(len = 1.2) {
    noise(0.4, 0.02, len, 'highpass', 3000, 0.5);
    noise(0.2, 0.05, len * 0.8, 'bandpass', 1200, 0.8);
  },
  whoosh() {
    noise(0.3, 0.05, 0.4, 'bandpass', 800, 0.7);
  },
  fire() {
    noise(0.5, 0.05, 1.4, 'lowpass', 700, 0.5);
    noise(0.2, 0.1, 1.2, 'bandpass', 2500, 2);
  },
  crack() {
    noise(0.6, 0.001, 0.25, 'highpass', 1500);
    tone(180, 'square', 0.2, 0.001, 0.2, 0, 0.3);
  },
  coin() {
    tone(988, 'square', 0.08, 0.005, 0.12);
    tone(1319, 'square', 0.08, 0.005, 0.3, 0.08);
  },
  click() {
    tone(1400, 'square', 0.04, 0.001, 0.03);
  },
  good() {
    tone(660, 'triangle', 0.15, 0.005, 0.15);
    tone(880, 'triangle', 0.15, 0.005, 0.25, 0.09);
  },
  bad() {
    tone(220, 'sawtooth', 0.12, 0.005, 0.3, 0, 0.7);
  },
  slice() {
    noise(0.35, 0.002, 0.15, 'highpass', 4000);
    tone(2400, 'sine', 0.05, 0.002, 0.2, 0, 0.5);
  },
  bubble() {
    tone(300 + Math.random() * 500, 'sine', 0.05, 0.005, 0.08, 0, 1.8);
  },
  scrape() {
    noise(0.12, 0.01, 0.12, 'bandpass', 3000 + Math.random() * 2000, 3);
  },
  reveal() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 'triangle', 0.12, 0.01, 0.6, i * 0.1));
  },
};

export function loop(name, on, opts = {}) {
  if (!ac) return;
  const cur = loops[name];
  if (on && !cur) {
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = opts.type || 'bandpass';
    f.frequency.value = opts.freq || 1500;
    f.Q.value = opts.q || 1;
    const g = ac.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(opts.vol || 0.15, ac.currentTime, 0.05);
    s.connect(f).connect(g).connect(master);
    s.start();
    loops[name] = { s, g, f };
  } else if (!on && cur) {
    cur.g.gain.setTargetAtTime(0, ac.currentTime, 0.05);
    cur.s.stop(ac.currentTime + 0.3);
    delete loops[name];
  }
}

export function loopParam(name, freq, vol) {
  const cur = loops[name];
  if (!cur || !ac) return;
  if (freq) cur.f.frequency.setTargetAtTime(freq, ac.currentTime, 0.05);
  if (vol != null) cur.g.gain.setTargetAtTime(vol, ac.currentTime, 0.05);
}

export function stopLoops() {
  Object.keys(loops).forEach(k => loop(k, false));
}
