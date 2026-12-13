// Sons continus du train (Web Audio, synthétisés) : moteur électrique, roulement, souffle des freins.
// Les sons ponctuels (joints de rail, gong, avertisseur...) passent par `tone` du kit.
import { params, isMuted, tone } from '@kit/index.js';

export function createTrainAudio() {
  let ctx = null;
  let out = null;
  let nodes = null;
  let bellNext = 0;
  let pasNext = 0;
  let pasN = 0;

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
    // Vent sur la caisse : bruit en passe-bande, monte avec la vitesse
    const wn = noise();
    const wf = ctx.createBiquadFilter();
    wf.type = 'bandpass';
    wf.Q.value = 0.7;
    const wg = ctx.createGain();
    wg.gain.value = 0;
    wn.connect(wf).connect(wg).connect(out);
    // Crissement des roues en courbe : sifflement aigu qui ondule
    const sq = ctx.createOscillator();
    sq.type = 'sine';
    sq.frequency.value = 2900;
    const sqLfo = ctx.createOscillator();
    sqLfo.frequency.value = 3.3;
    const sqLfoG = ctx.createGain();
    sqLfoG.gain.value = 180;
    sqLfo.connect(sqLfoG).connect(sq.frequency);
    const sqg = ctx.createGain();
    sqg.gain.value = 0;
    sq.connect(sqg).connect(out);
    sq.start();
    sqLfo.start();
    // Pluie sur le toit et la vitre : crépitement aigu
    const pn = noise();
    const pf = ctx.createBiquadFilter();
    pf.type = 'highpass';
    pf.frequency.value = 2500;
    const pg = ctx.createGain();
    pg.gain.value = 0;
    pn.connect(pf).connect(pg).connect(out);
    // Souffle du train croisé : bruit large bande, monte d'un coup
    const xn = noise();
    const xf = ctx.createBiquadFilter();
    xf.type = 'bandpass';
    xf.frequency.value = 700;
    xf.Q.value = 0.5;
    const xg = ctx.createGain();
    xg.gain.value = 0;
    xn.connect(xf).connect(xg).connect(out);
    // Brouhaha de gare : voix mêlées (bruit filtré, ondulant) derrière la vitre
    const vn = noise();
    const vf = ctx.createBiquadFilter();
    vf.type = 'bandpass';
    vf.frequency.value = 480;
    vf.Q.value = 0.9;
    const vo = ctx.createOscillator();
    vo.frequency.value = 2.1;
    const voG = ctx.createGain();
    voG.gain.value = 130;
    vo.connect(voG).connect(vf.frequency);
    vo.start();
    const vg = ctx.createGain();
    vg.gain.value = 0;
    vn.connect(vf).connect(vg).connect(out);
    nodes = { vg, m1, m2, mf, mg, rf, rg, bg, wf, wg, sqg, pg, xg };
  }

  // Débloque l'audio à la première interaction
  if (!params.mute) {
    addEventListener('pointerdown', start, { once: true });
    addEventListener('keydown', start, { once: true });
  }

  // s : { v (m/s), traction (0..1), brakeFlow (0..1), curve (0..1), rain (0..1) }
  function update(s) {
    if (!ctx || !nodes) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const k = 0.08;
    out.gain.setTargetAtTime(isMuted() ? 0 : 0.6, t, 0.1);
    const kmh = s.v * 3.6;
    // onduleur : notes par paliers au démarrage (comme sur les vrais trains), puis montée continue
    const f = kmh < 25 ? 220 + (kmh % 6.25) * 70 + Math.floor(kmh / 6.25) * 90 : 90 + Math.min(kmh, 140) * 9 + Math.max(0, kmh - 140) * 2.5;
    nodes.m1.frequency.setTargetAtTime(f, t, k);
    nodes.m2.frequency.setTargetAtTime(f * 1.503, t, k);
    nodes.mf.frequency.setTargetAtTime(f * 2.2, t, k);
    nodes.mg.gain.setTargetAtTime(0.012 + s.traction * 0.05 * (kmh > 2 ? 1 : 0.5), t, k);
    nodes.rf.frequency.setTargetAtTime(120 + kmh * 9, t, k);
    nodes.rg.gain.setTargetAtTime(Math.min(0.5, kmh / 140) * 0.35, t, k);
    nodes.bg.gain.setTargetAtTime(s.brakeFlow * 0.12, t, 0.15);
    nodes.wf.frequency.setTargetAtTime(300 + kmh * 6, t, 0.3);
    nodes.wg.gain.setTargetAtTime(Math.pow(Math.min(1, kmh / 140), 2) * 0.22 + Math.min(1, Math.max(0, kmh - 140) / 180) * 0.25, t, 0.3);
    nodes.sqg.gain.setTargetAtTime((s.curve || 0) * 0.025, t, 0.4);
    nodes.pg.gain.setTargetAtTime((s.rain || 0) * 0.07, t, 0.5);
    nodes.xg.gain.setTargetAtTime((s.pass || 0) * 0.55, t, 0.05);
    // gare : brouhaha, pas et valises à roulettes sur les pavés
    const gens = s.gens || 0;
    nodes.vg.gain.setTargetAtTime(gens * 0.1, t, 0.8);
    if (gens > 0.08 && t >= pasNext) {
      pasNext = t + 0.16 + (1 - gens) * 0.5;
      pasN++;
      tone({ noise: true, freq: 1500, to: 350, dur: 0.045, vol: 0.02 * gens, vary: 0.35 });
      if (pasN % 23 < 6) tone({ noise: true, freq: 620, to: 560, dur: 0.15, vol: 0.016 * gens, vary: 0.1 });
    }
    // sonnerie du passage à niveau : un coup de cloche toutes les 0,45 s
    if (s.bell > 0.01 && t >= bellNext) {
      bellNext = t + 0.45;
      tone({ type: 'triangle', freq: 1320, to: 1300, dur: 0.35, vol: 0.09 * s.bell, vary: 0, attack: 0.002 });
      tone({ type: 'sine', freq: 2640, dur: 0.2, vol: 0.03 * s.bell, vary: 0, attack: 0.002 });
    }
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
    hornFar: () => {
      tone({ type: 'sawtooth', freq: 233, dur: 0.9, vol: 0.05, vary: 0, attack: 0.05 });
      tone({ type: 'sawtooth', freq: 277, dur: 0.9, vol: 0.04, vary: 0, attack: 0.05 });
    },
    gong: () => {
      [659, 523, 392].forEach((f, i) => tone({ type: 'sine', freq: f, dur: 1.2, vol: 0.18, vary: 0, attack: 0.005, delay: i * 0.45 }));
    },
    // annonce au haut-parleur : voix française de l'appareil (jamais une voix en ligne), sinon rien
    annonce: (texte) => {
      const S = globalThis.speechSynthesis;
      if (!S || !ctx || isMuted() || params.mute) return;
      const voix = S.getVoices().find((v) => v.localService && /^fr/i.test(v.lang));
      if (!voix) return;
      const a = new SpeechSynthesisUtterance(texte);
      a.voice = voix; a.lang = voix.lang; a.rate = 0.92; a.volume = 0.55;
      setTimeout(() => { if (!isMuted()) S.speak(a); }, 1700); // après le carillon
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
