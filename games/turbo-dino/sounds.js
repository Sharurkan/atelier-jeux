// Sons de Turbo Dino : synthèse plus douce et plus naturelle que les « bips » du kit.
// Tout passe par un filtre passe-bas et un compresseur (rien d'aigu ni de criard), volumes bas.
// Moteur continu (deux oscillateurs filtrés + grondement), cloches douces, souffles de bruit filtré,
// rugissements = grondement grave modulé + « voyelles » de bruit filtré. Aucun fichier.
import { params, isMuted } from '@kit/index.js';
import { FILES, CLIPS, choix } from './sons-choix.js';

let ctx = null, out = null, noiseW = null, noiseB = null;
function ensure() {
  if (params.mute) return null;
  if (!ctx) {
    ctx = new AudioContext();
    // chaîne de sortie : volume → passe-bas → compresseur → haut-parleurs
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 6500;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.2;
    out = ctx.createGain();
    out.gain.value = 0.55;
    out.connect(lp).connect(comp).connect(ctx.destination);
    // bruits : blanc et « brun » (plus grave, plus doux)
    const n = ctx.sampleRate * 2;
    noiseW = ctx.createBuffer(1, n, ctx.sampleRate);
    noiseB = ctx.createBuffer(1, n, ctx.sampleRate);
    const w = noiseW.getChannelData(0), b = noiseB.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      w[i] = Math.random() * 2 - 1;
      last = (last + 0.02 * w[i]) / 1.02;
      b[i] = last * 3.5;
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  out.gain.value = isMuted() ? 0 : 0.55;
  return ctx;
}
if (!params.mute) {
  const unlock = () => { ensure(); loadSamples(); };
  addEventListener('pointerdown', unlock, { once: true });
  addEventListener('keydown', unlock, { once: true });
}

// ---------- vrais enregistrements (CC0, voir assets/sons/CREDITS.txt et sons-choix.js) ----------
const bufs = {};
const loadingFiles = {};
let cfg = choix();
/** Charge un fichier (une seule fois). */
function loadFile(file) {
  if (!ctx || loadingFiles[file] || !FILES[file]) return;
  loadingFiles[file] = true;
  const f = FILES[file];
  // (deux formes d'adresse : Vite ne suit qu'un niveau de dossier par motif)
  const href = f.startsWith('kenney/') ? new URL(`./assets/sons/kenney/${f.slice(7)}`, import.meta.url) : new URL(`./assets/sons/${f}`, import.meta.url);
  fetch(href)
    .then((r) => r.arrayBuffer())
    .then((a) => ctx.decodeAudioData(a))
    .then((b) => { bufs[file] = b; })
    .catch(() => {}); // (pas de fichier : la synthèse prend le relais)
}
/** Charge les fichiers utilisés par les choix en cours. */
function loadSamples() {
  if (!ctx) return;
  cfg = choix();
  for (const c of Object.values(cfg)) if (CLIPS[c.clip]) loadFile(CLIPS[c.clip].file);
  loadFile('k:impactPunch_heavy_000'); // (coup sourd sous les mâchoires)
  loadFile('k:impactSoft_heavy_000'); // (pluie de rochers de l'explosion : chocs sourds)
}
/** Joue un son du catalogue. Renvoie false s'il n'est pas (encore) chargé. */
const tagged = {};
export function playClip(id, { vol = 0.5, rate = 1, delay = 0, dur = 0, fade = 0.06, vary = 0.04, tag = null } = {}) {
  const c = ensure();
  const clip = CLIPS[id];
  if (!c || !clip) return false;
  const b = bufs[clip.file];
  if (!b) { loadFile(clip.file); return false; }
  const t = c.currentTime + delay, len = Math.min(dur || clip.dur || b.duration - clip.at, b.duration - clip.at) / rate;
  const s = c.createBufferSource();
  s.buffer = b;
  s.playbackRate.value = rate * (1 - vary + Math.random() * vary * 2);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.setValueAtTime(vol, t + Math.max(0, len - fade));
  g.gain.linearRampToValueAtTime(0.0001, t + len);
  s.connect(g).connect(out);
  s.start(t, clip.at, len * rate + 0.02);
  if (tag) tagged[tag] = { s, g };
  return true;
}
/** Son choisi pour un événement : true si joué (ou silence voulu), false = utiliser la synthèse. */
function pick(ev, { vol = 1, rate = 1, delay = 0, dur = 0, tag = null } = {}) {
  const c = cfg[ev];
  if (!c || c.clip === 'synth') return false;
  if (c.clip === 'aucun') return true;
  return playClip(c.clip, { vol: c.vol * vol, rate: c.rate * rate, delay, dur, tag });
}
/** (page sons.html) relit les choix sauvegardés. */
export function reloadChoices() { cfg = choix(); loadSamples(); }

// ---------- briques ----------
/** Enveloppe : monte en a s, tient, redescend jusqu'à t+dur. */
function env(c, t, vol, a, dur) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);
  return g;
}
/** Bruit filtré (passe-bande ou passe-bas) dont la fréquence glisse de f0 à f1. */
function noise({ f0 = 800, f1 = f0, q = 1, type = 'bandpass', vol = 0.2, a = 0.01, dur = 0.3, delay = 0, brown = false }) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const s = c.createBufferSource();
  s.buffer = brown ? noiseB : noiseW;
  s.loop = true;
  s.playbackRate.value = 0.9 + Math.random() * 0.2;
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  s.connect(f).connect(env(c, t, vol, a, dur));
  s.start(t, Math.random());
  s.stop(t + dur + 0.05);
}
/** Oscillateur (sinus doux par défaut) avec glissé, vibrato et filtre facultatifs. */
function osc({ type = 'sine', f0 = 440, f1 = f0, vol = 0.1, a = 0.01, dur = 0.3, delay = 0, vib = 0, vibF = 6, lp = 0, am = 0, amF = 25 }) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  if (vib) {
    const l = c.createOscillator(), lg = c.createGain();
    l.frequency.value = vibF;
    lg.gain.value = f0 * vib;
    l.connect(lg).connect(o.frequency);
    l.start(t);
    l.stop(t + dur + 0.05);
  }
  let node = o;
  if (lp) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lp;
    node = node.connect(f);
  }
  let dest = env(c, t, vol, a, dur);
  if (am) {
    // modulation d'amplitude (grondement « vivant » des gros animaux)
    const g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    g.gain.value = 1 - am;
    l.frequency.value = amF;
    lg.gain.value = am;
    l.connect(lg).connect(g.gain);
    l.start(t);
    l.stop(t + dur + 0.05);
    g.connect(dest);
    dest = g;
  }
  node.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
}
/** Cloche douce (marimba) : fondamentale + partiel, décroissance rapide. */
function bell(f, vol = 0.07, delay = 0, dur = 0.5) {
  osc({ f0: f, vol, a: 0.004, dur, delay });
  osc({ f0: f * 3.98, vol: vol * 0.18, a: 0.002, dur: dur * 0.35, delay });
}

// ---------- moteur continu ----------
let eng = null;
function engineNodes() {
  const c = ensure();
  if (!c) return null;
  if (eng) return eng;
  const g = c.createGain();
  g.gain.value = 0;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 2;
  lp.frequency.value = 300;
  const o1 = c.createOscillator(), o2 = c.createOscillator();
  o1.type = 'sawtooth';
  o2.type = 'triangle';
  o1.connect(lp);
  o2.connect(lp);
  const rumble = c.createBufferSource();
  rumble.buffer = noiseB;
  rumble.loop = true;
  const rf = c.createBiquadFilter();
  rf.type = 'lowpass';
  rf.frequency.value = 180;
  const rg = c.createGain();
  rg.gain.value = 0.6;
  rumble.connect(rf).connect(rg).connect(lp);
  lp.connect(g).connect(out);
  o1.start();
  o2.start();
  rumble.start();
  eng = { g, lp, o1, o2 };
  return eng;
}

export const snd = {
  /** Moteur : v = vitesse 0..1, boost, on (course en cours). À appeler à chaque image. */
  engine(v, boost, on) {
    if (!ctx && !on) return;
    const e = engineNodes();
    if (!e) return;
    const t = ctx.currentTime, f = 42 + v * 55 + (boost ? 18 : 0);
    e.o1.frequency.setTargetAtTime(f, t, 0.08);
    e.o2.frequency.setTargetAtTime(f * 2.01, t, 0.08);
    e.lp.frequency.setTargetAtTime(220 + v * 520 + (boost ? 300 : 0), t, 0.1);
    e.g.gain.setTargetAtTime(on && !isMuted() ? 0.045 + v * 0.03 : 0, t, 0.15);
  },
  turbo() {
    noise({ f0: 350, f1: 2400, q: 0.8, vol: 0.18, a: 0.05, dur: 0.7 });
    noise({ brown: true, type: 'lowpass', f0: 300, f1: 120, vol: 0.25, a: 0.02, dur: 0.6 });
  },
  mini: () => noise({ f0: 500, f1: 1600, q: 1, vol: 0.1, a: 0.03, dur: 0.35 }),
  candy: (n) => bell([784, 880, 988, 1047, 1175][n % 5], 0.06),
  ready() { bell(660, 0.06); bell(990, 0.06, 0.1, 0.6); },
  jump: () => noise({ f0: 300, f1: 900, q: 0.7, vol: 0.08, a: 0.02, dur: 0.25 }),
  land() {
    osc({ f0: 90, f1: 45, vol: 0.18, a: 0.005, dur: 0.22 });
    noise({ brown: true, type: 'lowpass', f0: 500, f1: 150, vol: 0.18, a: 0.005, dur: 0.18 });
  },
  hit() {
    osc({ f0: 130, f1: 60, vol: 0.16, a: 0.003, dur: 0.18 });
    noise({ type: 'lowpass', f0: 900, f1: 200, vol: 0.12, a: 0.003, dur: 0.15 });
  },
  select: () => bell(587, 0.05, 0, 0.35),
  click: () => bell(440, 0.04, 0, 0.25),
  pass: () => { bell(784, 0.04); bell(1047, 0.04, 0.08); },
  drift: (lvl) => noise({ f0: lvl === 2 ? 2600 : 1800, q: 3, vol: 0.03, a: 0.01, dur: 0.12 }), // (crissement léger)
  countdown: (go) => (go ? bell(880, 0.08, 0, 0.9) : bell(440, 0.07, 0, 0.4)),
  finish() { [523, 659, 784, 1047].forEach((f, k) => bell(f, 0.07, 0.12 * k, k === 3 ? 1 : 0.4)); },
  /** Grondement de terre (volcan, rochers, vague de lave). d = durée. */
  rumble(dur = 1.2, vol = 0.3) {
    noise({ brown: true, type: 'lowpass', f0: 160, f1: 50, vol, a: 0.1, dur });
    osc({ f0: 45, f1: 32, vol: vol * 0.5, a: 0.2, dur, am: 0.4, amF: 9 });
  },
  rockLand: (k = 1) => { osc({ f0: 80, f1: 40, vol: 0.2 * k, a: 0.004, dur: 0.3 }); noise({ brown: true, type: 'lowpass', f0: 400, f1: 80, vol: 0.2 * k, a: 0.004, dur: 0.35 }); },
  /** Cri d'oiseau (ptéranodon) : sifflement qui monte et redescend, avec trémolo. */
  ptero() {
    osc({ f0: 900, f1: 1300, vol: 0.05, a: 0.02, dur: 0.18, vib: 0.03, vibF: 22, lp: 2500 });
    osc({ f0: 1250, f1: 750, vol: 0.05, a: 0.02, dur: 0.35, delay: 0.17, vib: 0.03, vibF: 18, lp: 2500 });
  },
  wings: () => { for (let k = 0; k < 4; k++) noise({ type: 'lowpass', f0: 600, f1: 250, vol: 0.07, a: 0.04, dur: 0.18, delay: k * 0.22 }); },
  /** Mâchoires qui claquent : souffle de la gueule qui se ferme, claquement sec des dents (os contre os,
   *  plusieurs petits chocs résonnants), choc sourd du crâne et petit craquement. */
  clac(big = 1) {
    noise({ f0: 500, f1: 1400, q: 0.9, vol: 0.07 * big, a: 0.05, dur: 0.1 }); // (la gueule fend l'air)
    for (const [d, f, v] of [[0.07, 2300, 0.22], [0.078, 3400, 0.14], [0.09, 1700, 0.1]]) {
      noise({ f0: f, f1: f * 0.85, q: 9, vol: v * big, a: 0.001, dur: 0.045, delay: d }); // (dents qui s'entrechoquent)
    }
    osc({ type: 'triangle', f0: 260, f1: 140, vol: 0.12 * big, a: 0.001, dur: 0.09, delay: 0.07 }); // (résonance de l'os)
    osc({ f0: 70 / Math.sqrt(big), f1: 38, vol: 0.22 * big, a: 0.002, dur: 0.35, delay: 0.07 }); // (choc sourd)
    noise({ brown: true, type: 'lowpass', f0: 900, f1: 200, vol: 0.12 * big, a: 0.002, dur: 0.14, delay: 0.075 }); // (craquement)
  },
  loop: () => noise({ f0: 300, f1: 1500, q: 0.8, vol: 0.1, a: 0.2, dur: 1.2 }),
  /** Rugissement de grand dinosaure : grondement grave modulé + souffle à formants (« ahhhr »). */
  roar(dur = 1.3, vol = 1) {
    osc({ type: 'sawtooth', f0: 85, f1: 48, vol: 0.12 * vol, a: 0.12, dur, lp: 380, am: 0.5, amF: 28 });
    noise({ f0: 520, f1: 260, q: 2.5, vol: 0.14 * vol, a: 0.15, dur });
    noise({ f0: 1100, f1: 600, q: 3, vol: 0.06 * vol, a: 0.2, dur: dur * 0.8 });
    noise({ brown: true, type: 'lowpass', f0: 250, f1: 90, vol: 0.12 * vol, a: 0.1, dur });
  },
  /** Cris de raptors : appels courts et rauques (bruit filtré qui monte puis descend). */
  raptors(n = 3) {
    for (let k = 0; k < n; k++) {
      const d = k * 0.16 + Math.random() * 0.05, f = 1100 + Math.random() * 300;
      noise({ f0: f, f1: f * 1.4, q: 6, vol: 0.06, a: 0.02, dur: 0.12, delay: d });
      noise({ f0: f * 1.4, f1: f * 0.8, q: 6, vol: 0.05, a: 0.01, dur: 0.18, delay: d + 0.11 });
    }
  },
  /** « Hou-hou » grave et doux du brachiosaure. */
  coucou() {
    osc({ f0: 150, f1: 115, vol: 0.12, a: 0.08, dur: 0.6, lp: 500, vib: 0.02, vibF: 5 });
    osc({ f0: 165, f1: 120, vol: 0.12, a: 0.08, dur: 0.7, delay: 0.6, lp: 500, vib: 0.02, vibF: 5 });
  },
  crack: () => noise({ f0: 3000, f1: 1500, q: 2, vol: 0.05, a: 0.001, dur: 0.05 }),
  chirp: () => osc({ f0: 2100, f1: 2700, vol: 0.025, a: 0.005, dur: 0.07, vib: 0.05, vibF: 30 }),
  whip: () => noise({ f0: 400, f1: 1800, q: 1.2, vol: 0.1, a: 0.08, dur: 0.3 }),
  /** Entrée sous l'eau : « bloup » étouffé et bulles. */
  /** Chant de baleine : longue plainte grave qui monte puis retombe, deux fois. */
  whale() {
    osc({ f0: 140, f1: 260, vol: 0.12, a: 0.6, dur: 1.8, vib: 6, vibF: 4, lp: 700 });
    osc({ f0: 280, f1: 120, vol: 0.09, a: 0.5, dur: 2.2, delay: 1.6, vib: 8, vibF: 3, lp: 600 });
  },
  /** Cris de mouettes qui s'envolent : « kia-kia » aigus, avec battements d'ailes. */
  gulls(n = 2) {
    for (let k = 0; k < n; k++) {
      const d = k * 0.22 + Math.random() * 0.08, f = 1500 + Math.random() * 400;
      osc({ type: 'triangle', f0: f, f1: f * 0.7, vol: 0.05, a: 0.01, dur: 0.16, delay: d, vib: 0.04, vibF: 25, lp: 3200 });
      osc({ type: 'triangle', f0: f * 0.95, f1: f * 0.65, vol: 0.045, a: 0.01, dur: 0.2, delay: d + 0.18, vib: 0.04, vibF: 25, lp: 3200 });
    }
    for (let k = 0; k < 3; k++) noise({ type: 'lowpass', f0: 700, f1: 300, vol: 0.05, a: 0.03, dur: 0.12, delay: k * 0.14 });
  },
  /** Sifflements d'orques : trois appels qui montent. */
  orca() {
    for (let k = 0; k < 3; k++) osc({ f0: 900 + k * 150, f1: 1700 + k * 200, vol: 0.05, a: 0.05, dur: 0.35, delay: k * 0.4, vib: 0.03, vibF: 9, lp: 2600 });
  },
  /** Sonar du sous-marin : « ping » long et pur. */
  ping() {
    osc({ f0: 1250, vol: 0.06, a: 0.003, dur: 1.4 });
    osc({ f0: 1250, vol: 0.025, a: 0.003, dur: 1.2, delay: 0.5 });
  },
  bloop() {
    osc({ f0: 380, f1: 130, vol: 0.12, a: 0.01, dur: 0.35, lp: 900 });
    for (let k = 0; k < 4; k++) osc({ f0: 500 + k * 120, f1: 900 + k * 150, vol: 0.03, a: 0.005, dur: 0.06, delay: 0.22 + k * 0.08 });
  },
  /** Plouf : gerbe d'eau (bruit qui retombe) + grave pour les gros. v = volume selon la distance. */
  splash(v = 1, big = 1) {
    noise({ f0: 1800, f1: 400, q: 0.7, vol: 0.2 * v, a: 0.01, dur: 0.8 });
    noise({ brown: true, type: 'lowpass', f0: 600, f1: 120, vol: 0.18 * v, a: 0.01, dur: 0.6 });
    if (big > 1) osc({ f0: 100, f1: 45, vol: 0.18 * v, a: 0.01, dur: 0.7 });
  },
  meteorWhoosh() {
    noise({ f0: 200, f1: 1800, q: 0.7, vol: 0.14, a: 1.5, dur: 3 });
    noise({ brown: true, type: 'lowpass', f0: 120, f1: 300, vol: 0.18, a: 1.5, dur: 3 });
  },
  boom() {
    noise({ brown: true, type: 'lowpass', f0: 500, f1: 40, vol: 0.45, a: 0.01, dur: 2 });
    osc({ f0: 60, f1: 28, vol: 0.3, a: 0.01, dur: 1.8 });
  },
};

// ---------- vrais enregistrements d'abord, synthèse en repli ----------
// (chaque son passe par pick(événement) : le son choisi dans sons-choix.js / sons.html, ou la synthèse)
const synth = { ...snd };
let engSrc = null, engGain = null, engClip = null;
Object.assign(snd, {
  engine(v, boost, on) {
    const c = cfg.moteur, clip = CLIPS[c?.clip];
    const b = clip && bufs[clip.file];
    if (!b) { if (clip) loadFile(clip.file); if (engGain) engGain.gain.value = 0; return synth.engine(v, boost, on); }
    if (eng) eng.g.gain.value = 0; // (le moteur synthétisé se tait)
    if (engClip !== c.clip) {
      if (engSrc) engSrc.stop();
      engSrc = ctx.createBufferSource();
      engSrc.buffer = b;
      engSrc.loop = true;
      if (!engGain) { engGain = ctx.createGain(); engGain.connect(out); }
      engGain.gain.value = 0;
      engSrc.connect(engGain);
      engSrc.start();
      engClip = c.clip;
    }
    const t = ctx.currentTime;
    engSrc.playbackRate.setTargetAtTime(c.rate * (0.55 + v * 0.75 + (boost ? 0.15 : 0)), t, 0.1);
    engGain.gain.setTargetAtTime(on && !isMuted() ? c.vol * (0.26 + v * 0.14) : 0, t, 0.15);
  },
  turbo: () => pick('turbo') || synth.turbo(),
  mini: () => pick('mini') || synth.mini(),
  /** Bonbon : deux notes qui montent (petit arpège joyeux), un peu plus haut à chaque bonbon de la série. */
  candy(n) {
    const r = 1 + (n % 5) * 0.06;
    if (!pick('bonbon', { rate: r })) return synth.candy(n);
    pick('bonbon', { rate: r * 1.5, delay: 0.07, vol: 0.8 });
  },
  ready: () => pick('pret') || synth.ready(),
  jump: () => pick('saut') || synth.jump(),
  land: () => pick('atterrissage') || synth.land(),
  hit: () => pick('choc') || synth.hit(),
  select: () => pick('menu') || synth.select(),
  click: () => pick('clic') || synth.click(),
  pass: () => pick('double') || synth.pass(),
  drift: (lvl) => pick('derapage', { rate: lvl === 2 ? 1.2 : 1 }) || synth.drift(lvl),
  countdown: (go) => pick(go ? 'go' : 'bip') || synth.countdown(go),
  finish: () => pick('arrivee') || synth.finish(),
  rumble: (dur, vol) => pick('volcan', { dur }) || synth.rumble(dur, vol),
  rockLand: (k = 1) => pick('rocher', { vol: k }) || synth.rockLand(k),
  ptero: () => pick('ptero') || synth.ptero(),
  wings: () => pick('ailes') || synth.wings(),
  /** Mâchoires : deux claquements très rapprochés (dents du haut et du bas), un choc sourd et grave dessous ;
   *  pour le requin, en plus, l'eau qui gicle. big > 1 : mégalodon. */
  clac(big = 1) {
    const ev = big > 1 ? 'dents_requin' : 'dents_trex';
    if (!pick(ev)) return synth.clac(big);
    pick(ev, { delay: 0.035, vol: 0.7, rate: 1.15 });
    playClip('k:impactPunch_heavy_000', { vol: 0.55, rate: 0.45, delay: 0.01 });
    osc({ f0: 65, f1: 32, vol: 0.3, a: 0.002, dur: 0.45, delay: 0.01 });
    if (big > 1) synth.splash(0.6, 1);
  },
  // (le cri du T-rex dure jusqu'au CLAC : stopRoar() le coupe net quand les mâchoires se ferment)
  roar: (dur = 1.3, vol = 1) => pick(dur > 1.4 ? 'ventre' : 'trex', { vol, dur: dur > 1.4 ? 0 : 8, tag: dur > 1.4 ? null : 'roar' }) || synth.roar(dur, vol),
  stopRoar() {
    const r = tagged.roar;
    if (!r || !ctx) return;
    const t = ctx.currentTime;
    r.g.gain.cancelScheduledValues(t);
    r.g.gain.setValueAtTime(r.g.gain.value, t);
    r.g.gain.linearRampToValueAtTime(0.0001, t + 0.08);
    r.s.stop(t + 0.1);
    tagged.roar = null;
  },
  /** Mosasaure dont la tête a traversé le tuyau : grondement sourd (étouffé par l'eau). */
  mosa: (vol = 1) => pick('mosa', { dur: 3.6, vol }) || synth.roar(3.6, 1.2 * vol),
  raptors(n = 3) {
    if (cfg.raptors.clip === 'synth') return synth.raptors(n);
    for (let k = 0; k < n; k++) pick('raptors', { rate: 1 + (Math.random() - 0.5) * 0.2, delay: k * 0.18 });
  },
  coucou: () => pick('brachio') || synth.coucou(),
  crack: () => pick('coquille') || synth.crack(),
  chirp: () => pick('bebe') || synth.chirp(),
  whip: () => pick('tentacule') || synth.whip(),
  bloop: () => pick('bulles') || synth.bloop(),
  whale: () => synth.whale(),
  gulls: (n) => synth.gulls(n),
  orca: () => synth.orca(),
  ping: () => synth.ping(),
  splash: (v = 1, big = 1) => pick('plouf', { vol: v, rate: big > 1 ? 0.8 : 1 }) || synth.splash(v, big),
  meteorWhoosh: () => pick('meteore') || synth.meteorWhoosh(),
  /** Explosion du volcan : déflagration, grondement très grave qui dure, craquements, puis pluie de rochers. */
  boom() {
    if (pick('boum')) return;
    noise({ type: 'lowpass', f0: 2400, f1: 300, vol: 0.5, a: 0.005, dur: 0.6 }); // (la déflagration)
    noise({ brown: true, type: 'lowpass', f0: 700, f1: 35, vol: 0.6, a: 0.01, dur: 4.5 }); // (le souffle)
    osc({ f0: 55, f1: 22, vol: 0.4, a: 0.01, dur: 3.5, am: 0.3, amF: 7 }); // (le sol qui tremble)
    for (let k = 0; k < 7; k++) noise({ f0: 900 + k * 200, f1: 300, q: 1.5, vol: 0.12, a: 0.002, dur: 0.12, delay: 0.15 + k * 0.11 }); // (craquements)
    for (let k = 0; k < 9; k++) playClip(k % 2 ? 'k:impactPunch_heavy_000' : 'k:impactSoft_heavy_000', { vol: 0.4 - k * 0.03, rate: 0.4 + (k % 3) * 0.06, delay: 1.2 + k * 0.35 + Math.random() * 0.2 }); // (rochers qui retombent)
  },
});
