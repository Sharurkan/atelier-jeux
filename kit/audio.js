// Sons synthétisés (Web Audio), aucun fichier. Touche M = couper le son.
import { params } from './params.js';

let ctx = null;
let master = null;
let noiseBuf = null;
let muted = localStorage.getItem('atelier:mute') === '1';

function ensure() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Les navigateurs bloquent l'audio avant une interaction.
if (!params.mute) {
  const unlock = () => ensure();
  addEventListener('pointerdown', unlock, { once: true });
  addEventListener('keydown', unlock, { once: true });
}

function noise(c) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

// Son de base. freq -> to en dur secondes. vary = variation de hauteur aléatoire.
export function tone({
  type = 'square', freq = 440, to = freq, dur = 0.15, vol = 0.3,
  attack = 0.005, vary = 0.05, noise: isNoise = false, delay = 0,
} = {}) {
  if (params.mute) return;
  const c = ensure();
  const t = c.currentTime + delay;
  const k = 1 + (Math.random() * 2 - 1) * vary;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let src;
  if (isNoise) {
    src = c.createBufferSource();
    src.buffer = noise(c);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(freq * k, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, to * k), t + dur);
    src.connect(f).connect(g);
  } else {
    src = c.createOscillator();
    src.type = type;
    src.frequency.setValueAtTime(freq * k, t);
    src.frequency.exponentialRampToValueAtTime(Math.max(20, to * k), t + dur);
    src.connect(g);
  }
  g.connect(master);
  src.start(t);
  src.stop(t + dur + 0.05);
}

export const sfx = {
  jump: () => tone({ type: 'square', freq: 280, to: 640, dur: 0.14, vol: 0.18 }),
  coin: () => {
    tone({ type: 'square', freq: 988, dur: 0.07, vol: 0.14, vary: 0.02 });
    tone({ type: 'square', freq: 1319, dur: 0.16, vol: 0.14, vary: 0.02, delay: 0.07 });
  },
  hit: () => tone({ noise: true, freq: 2400, to: 200, dur: 0.16, vol: 0.4 }),
  explode: () => tone({ noise: true, freq: 1400, to: 50, dur: 0.6, vol: 0.5 }),
  click: () => tone({ type: 'sine', freq: 700, dur: 0.04, vol: 0.2 }),
  select: () => tone({ type: 'square', freq: 520, to: 780, dur: 0.08, vol: 0.15 }),
  powerup: () => tone({ type: 'triangle', freq: 300, to: 1400, dur: 0.35, vol: 0.25 }),
  lose: () => tone({ type: 'sawtooth', freq: 420, to: 70, dur: 0.7, vol: 0.2 }),
};

export function setMuted(v) {
  muted = v;
  localStorage.setItem('atelier:mute', v ? '1' : '0');
  if (master) master.gain.value = v ? 0 : 0.5;
}
export const toggleMute = () => setMuted(!muted);
export const isMuted = () => muted;
