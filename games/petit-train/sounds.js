// Sons continus du train (Web Audio, synthétisés) : moteur électrique, roulement, souffle des freins.
// Les sons ponctuels (joints de rail, gong, avertisseur...) passent par `tone` du kit.
import { params, isMuted, tone } from '@kit/index.js';

export function createTrainAudio() {
  let ctx = null;
  let out = null;
  let nodes = null;

  function start() {
    if (ctx || params.mute) return;
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);
    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < d.length; i++) {
      b = 0.97 * b + 0.03 * (Math.random() * 2 - 1); // bruit « brun » (grave)
      d[i] = b * 6;
    }
    const noise = () => {
      const s = ctx.createBufferSource();
      s.buffer = noiseBuf;
      s.loop = true;
      s.start();
      return s;
    };
    // Moteur : deux dents de scie légèrement désaccordées + passe-bas (sifflement des onduleurs)
    const m1 = ctx.createOscillator();
    const m2 = ctx.createOscillator();
    m1.type = 'sawtooth';
    m2.type = 'square';
    const mf = ctx.createBiquadFilter();
    mf.type = 'bandpass';
    mf.Q.value = 2.5;
    const mg = ctx.createGain();
    mg.gain.value = 0;
    m1.connect(mf);
    m2.connect(mf);
    mf.connect(mg).connect(out);
    m1.start();
    m2.start();
    // Roulement : bruit grave filtré, plus fort et plus aigu avec la vitesse
    const rn = noise();
    const rf = ctx.createBiquadFilter();
    rf.type = 'lowpass';
    const rg = ctx.createGain();
    rg.gain.value = 0;
    rn.connect(rf).connect(rg).connect(out);
    // Freins : souffle aigu
    const bn = noise();
    const bf = ctx.createBiquadFilter();
    bf.type = 'highpass';
    bf.frequency.value = 900;
    const bg = ctx.createGain();
    bg.gain.value = 0;
    bn.connect(bf).connect(bg).connect(out);
    // Bourdonnement de cabine (ventilation)
    const hn = noise();
    const hf = ctx.createBiquadFilter();
    hf.type = 'lowpass';
    hf.frequency.value = 260;
    const hg = ctx.createGain();
    hg.gain.value = 0.05;
    hn.connect(hf).connect(hg).connect(out);
    nodes = { m1, m2, mf, mg, rf, rg, bg };
  }

  // Débloque l'audio à la première interaction
  if (!params.mute) {
    addEventListener('pointerdown', start, { once: true });
    addEventListener('keydown', start, { once: true });
  }

  // s : { v (m/s), traction (0..1), brakeFlow (0..1) }
  function update(s) {
    if (!ctx || !nodes) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const k = 0.08;
    out.gain.setTargetAtTime(isMuted() ? 0 : 0.6, t, 0.1);
    const kmh = s.v * 3.6;
    const f = 90 + kmh * 9;
    nodes.m1.frequency.setTargetAtTime(f, t, k);
    nodes.m2.frequency.setTargetAtTime(f * 1.503, t, k);
    nodes.mf.frequency.setTargetAtTime(f * 2.2, t, k);
    nodes.mg.gain.setTargetAtTime(0.012 + s.traction * 0.05 * (kmh > 2 ? 1 : 0.5), t, k);
    nodes.rf.frequency.setTargetAtTime(120 + kmh * 9, t, k);
    nodes.rg.gain.setTargetAtTime(Math.min(0.5, kmh / 140) * 0.35, t, k);
    nodes.bg.gain.setTargetAtTime(s.brakeFlow * 0.12, t, 0.15);
  }

  const sfx = {
    joint: (kmh) => {
      const v = Math.min(1, kmh / 120);
      tone({ noise: true, freq: 900, to: 120, dur: 0.07, vol: 0.05 + 0.12 * v, vary: 0.1 });
      tone({ noise: true, freq: 900, to: 120, dur: 0.07, vol: 0.05 + 0.12 * v, vary: 0.1, delay: Math.min(0.5, 1.6 / Math.max(1, kmh / 3.6)) });
    },
    horn: () => {
      tone({ type: 'sawtooth', freq: 311, dur: 0.55, vol: 0.12, vary: 0, attack: 0.03 });
      tone({ type: 'sawtooth', freq: 370, dur: 0.55, vol: 0.1, vary: 0, attack: 0.03 });
      tone({ type: 'sawtooth', freq: 262, dur: 0.6, vol: 0.12, vary: 0, attack: 0.03, delay: 0.55 });
    },
    gong: () => {
      [659, 523, 392].forEach((f, i) => tone({ type: 'sine', freq: f, dur: 1.2, vol: 0.18, vary: 0, attack: 0.005, delay: i * 0.45 }));
    },
    doorBeep: () => {
      for (let i = 0; i < 4; i++) tone({ type: 'square', freq: 1046, dur: 0.12, vol: 0.06, vary: 0, delay: i * 0.25 });
    },
    vaBeep: () => tone({ type: 'square', freq: 1500, dur: 0.12, vol: 0.08, vary: 0 }),
    alarm: () => {
      for (let i = 0; i < 6; i++) tone({ type: 'square', freq: i % 2 ? 880 : 660, dur: 0.18, vol: 0.12, vary: 0, delay: i * 0.2 });
    },
    notch: () => tone({ type: 'square', freq: 220, to: 180, dur: 0.03, vol: 0.06, vary: 0.05 }),
    click: () => tone({ type: 'sine', freq: 900, dur: 0.03, vol: 0.08 }),
    chime: () => {
      tone({ type: 'sine', freq: 880, dur: 0.25, vol: 0.12, vary: 0 });
      tone({ type: 'sine', freq: 1175, dur: 0.35, vol: 0.12, vary: 0, delay: 0.18 });
    },
  };

  return { update, sfx };
}
