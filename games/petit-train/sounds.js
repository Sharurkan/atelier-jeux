// Sons du train (Web Audio). Base : enregistrements libres (assets/sons.webm, voir CREDITS.txt) ; le reste est
// synthétisé (onduleur, freins, joints, pluie sur la vitre, avertisseur...). Si le fichier manque, la synthèse suffit.
// Quatre catégories, chacune avec son volume réglable.
import { params, isMuted, store, fxRng } from '@kit/index.js';
import table from './assets/sons.json';

const CATEGORIES = { train: 'Train', ambiance: 'Météo et ambiance', gare: 'Gare et annonces', signaux: 'Signaux et alertes' };
const cle = (k) => `volume-${k}`;

export function createTrainAudio() {
  let ctx = null;
  let maitre = null;
  let N = null; // sons continus
  let sons = null; // fichier décodé
  let bruit = null;
  const bus = {};
  const vol = {};
  for (const k in CATEGORIES) { const v = Number(store.get(cle(k), 0.8)); vol[k] = v >= 0 && v <= 1 ? v : 0.8; }
  let cloche = 0, pas = 0, pasN = 0, goutte = 0, compT = 20, comp = 0;

  function start() {
    if (ctx || params.mute) return;
    ctx = new AudioContext();
    maitre = ctx.createGain();
    maitre.gain.value = 0;
    const limite = ctx.createDynamicsCompressor(); // évite la saturation quand tout sonne ensemble
    limite.threshold.value = -10;
    limite.ratio.value = 6;
    maitre.connect(limite).connect(ctx.destination);
    for (const k in CATEGORIES) {
      bus[k] = ctx.createGain();
      bus[k].gain.value = vol[k] ** 1.6;
      bus[k].connect(maitre);
    }
    bruit = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = bruit.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    N = {};
    // souffle continu filtré
    const souffle = (nom, cat, type, freq, q = 0.7) => {
      const s = ctx.createBufferSource(); s.buffer = bruit; s.loop = true; s.start(0, Math.random());
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      s.connect(f).connect(g).connect(bus[cat]);
      N[nom] = { f, g: g.gain };
    };
    souffle('roule', 'train', 'lowpass', 200);
    souffle('vent', 'train', 'bandpass', 400);
    souffle('frein', 'train', 'bandpass', 2600, 0.5); // air comprimé
    souffle('sabot', 'train', 'bandpass', 1500, 1.2); // frottement des freins
    souffle('glisse', 'train', 'bandpass', 3200, 2.5);
    souffle('clim', 'train', 'lowpass', 240);
    souffle('croise', 'train', 'bandpass', 700, 0.5);
    souffle('pluie', 'ambiance', 'highpass', 2500);
    souffle('eau', 'ambiance', 'bandpass', 4200, 0.6); // chuintement des roues sur rail mouillé
    souffle('voix', 'gare', 'bandpass', 480, 0.9);
    // onduleur : porteuse + deux raies autour, la modulation monte avec la vitesse
    const osc = (type, freq) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.start(); return o; };
    const g = ctx.createGain(); g.gain.value = 0;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; f.Q.value = 0.8;
    const port = osc('triangle', 700), b1 = osc('sine', 660), b2 = osc('sine', 740), mot = osc('sawtooth', 60);
    const gp = ctx.createGain(), gb = ctx.createGain(), gm = ctx.createGain();
    gp.gain.value = 0.5; gb.gain.value = 0.35; gm.gain.value = 0.5;
    const fm = ctx.createBiquadFilter(); fm.type = 'lowpass'; fm.frequency.value = 420;
    port.connect(gp).connect(f); b1.connect(gb); b2.connect(gb); gb.connect(f); f.connect(g);
    mot.connect(gm).connect(fm).connect(g);
    g.connect(bus.train);
    N.onduleur = { g: g.gain, port, b1, b2, mot, f };
    // crissement en courbe : deux sifflements très aigus qui ondulent
    const cg = ctx.createGain(); cg.gain.value = 0;
    const lfo = osc('sine', 3.3), lg = ctx.createGain(); lg.gain.value = 160; lfo.connect(lg);
    for (const [fr, v] of [[2870, 0.6], [4310, 0.35]]) { const o = osc('sine', fr), k = ctx.createGain(); k.gain.value = v; lg.connect(o.frequency); o.connect(k).connect(cg); }
    cg.connect(bus.train);
    N.crisse = { g: cg.gain };
    charger();
  }

  async function charger() {
    try {
      const r = await fetch(new URL('./assets/sons.webm', import.meta.url).href);
      if (!r.ok) return;
      const b = await ctx.decodeAudioData(await r.arrayBuffer());
      const boucle = (nom, clip, cat, type = 'lowpass', freq = 20000) => {
        const c = table[clip];
        const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = c.t; s.loopEnd = c.t + c.d;
        const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
        const g = ctx.createGain(); g.gain.value = 0;
        s.connect(f).connect(g).connect(bus[cat]);
        s.start(0, c.t + Math.random() * c.d);
        N[nom] = { s: s.playbackRate, f, g: g.gain };
      };
      boucle('vVite', 'roulement', 'train');
      boucle('vLent', 'roulementLent', 'train');
      boucle('vRails', 'rails', 'train');
      boucle('vComp', 'compresseur', 'train', 'lowpass', 1100);
      boucle('vCroise', 'rails', 'train', 'highpass', 250);
      boucle('vPluie', 'pluie', 'ambiance');
      boucle('vGare', 'gare', 'gare');
      sons = b;
    } catch { /* format non lu par ce navigateur : la synthèse reste */ }
  }

  // note ou bruit court, dans une catégorie
  function note(cat, { type = 'sine', freq = 440, to = freq, dur = 0.15, vol: v = 0.2, vary = 0, attack = 0.004, delay = 0, noise = false, q = 1 } = {}) {
    if (!ctx || isMuted()) return;
    const t = ctx.currentTime + delay, k = 1 + (Math.random() * 2 - 1) * vary;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
    g.connect(bus[cat]);
    let s;
    if (noise) {
      s = ctx.createBufferSource(); s.buffer = bruit; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
      f.frequency.setValueAtTime(freq * k, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, to * k), t + dur);
      s.connect(f).connect(g);
      s.start(t, Math.random());
    } else {
      s = ctx.createOscillator(); s.type = type;
      s.frequency.setValueAtTime(freq * k, t); s.frequency.exponentialRampToValueAtTime(Math.max(30, to * k), t + dur);
      s.connect(g);
      s.start(t);
    }
    s.stop(t + attack + dur + 0.05);
  }
  // extrait enregistré ; rend false si le fichier n'est pas là
  function extrait(cat, nom, { v = 1, delay = 0, rate = 1, bas = 20000 } = {}) {
    if (!ctx || isMuted()) return true;
    if (!sons) return false;
    const c = table[nom], t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = sons; s.playbackRate.value = rate;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = bas;
    const g = ctx.createGain(); g.gain.value = v;
    s.connect(f).connect(g).connect(bus[cat]);
    s.start(t, c.t, c.d + 0.05);
    return true;
  }

  // Débloque l'audio à la première interaction
  if (!params.mute) {
    addEventListener('pointerdown', start, { once: true });
    addEventListener('keydown', start, { once: true });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) silence(); });

  // s : { v (m/s), traction, brakeFlow, frein, curve, rain, pass, bell, gens, glisse, patine, gare, portes, aiguille }
  function update(s) {
    if (!ctx || !N) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const vers = (p, v, k = 0.1) => p.setTargetAtTime(v, t, k);
    vers(maitre.gain, isMuted() ? 0 : 1.5);
    const kmh = s.v * 3.6, k = Math.min(1, kmh / 120), rain = s.rain || 0;
    const roues = kmh + (s.patine || 0) * 45; // roues qui patinent : moteur qui s'emballe
    // onduleur : paliers au démarrage, puis montée continue ; s'entend surtout à basse vitesse
    const pal = roues < 9 ? 520 : roues < 20 ? 700 + (roues - 9) * 22 : roues < 34 ? 620 + (roues - 20) * 34 : 420 + roues * 7.5;
    const mod = 4 + roues * 2.1;
    const O = N.onduleur;
    vers(O.port.frequency, pal, 0.04); vers(O.b1.frequency, Math.max(40, pal - mod), 0.04); vers(O.b2.frequency, pal + mod, 0.04);
    vers(O.mot.frequency, 18 + roues * 2.6, 0.05);
    const effort = Math.max(s.traction, kmh > 12 ? Math.min(0.6, s.frein || 0) : 0); // frein électrique : il chante aussi
    vers(O.g, effort > 0.01 ? (0.012 + 0.05 * effort) * (1 - 0.55 * k) : 0, 0.12);
    // roulement : deux enregistrements fondus selon la vitesse, sinon bruit filtré
    const R = N.vVite;
    if (R) {
      const vite = Math.min(1, Math.max(0, (kmh - 35) / 65));
      vers(N.vLent.s, 0.55 + Math.min(1, kmh / 60) * 0.5, 0.3); vers(N.vLent.g, Math.min(1, kmh / 18) * (1 - vite) * 0.6);
      vers(R.s, 0.6 + Math.min(1.4, kmh / 120) * 0.42, 0.3); vers(R.g, vite * (0.4 + 0.35 * k));
      vers(R.f.frequency, 900 + kmh * 45, 0.3);
      vers(N.vRails.s, 0.5 + Math.min(1.3, kmh / 100) * 0.5, 0.3); vers(N.vRails.g, Math.min(1, kmh / 50) * (0.05 + 0.13 * k));
      vers(N.vRails.f.frequency, 700 + kmh * 22, 0.3);
      // compresseur : se met en marche de temps en temps, et après les gros freinages
      compT -= 1 / 60 + (s.brakeFlow || 0) * 0.05;
      if (compT <= 0) { comp = comp ? 0 : 1; compT = comp ? 14 : fxRng.range(50, 110); }
      vers(N.vComp.g, comp * (0.1 - 0.05 * k), comp ? 0.4 : 0.15); vers(N.vComp.s, comp ? 1 : 0.6, 0.4);
      vers(N.vCroise.g, (s.pass || 0) * 0.8, 0.05); vers(N.vCroise.s, 1.25 - 0.25 * (s.pass || 0), 0.1);
      vers(N.vPluie.g, Math.sqrt(rain) * 0.75, 0.6); vers(N.vPluie.s, 0.9 + 0.15 * rain, 0.5);
      vers(N.vGare.g, (s.gare || 0) * (s.portes ? 0.75 : 0.28), 0.5); vers(N.vGare.f.frequency, s.portes ? 9000 : 900, 0.3); // portes ouvertes : le quai entre dans la cabine
    }
    vers(N.roule.f.frequency, 120 + kmh * 9); vers(N.roule.g, k * (R ? 0.06 : 0.3));
    vers(N.clim.g, 0.035);
    vers(N.vent.f.frequency, 300 + kmh * 6, 0.3);
    vers(N.vent.g, k * k * 0.05 + Math.min(1, Math.max(0, kmh - 140) / 180) * 0.12, 0.3);
    vers(N.frein.g, s.brakeFlow * 0.07, 0.12);
    // frottement des freins : plus fort et plus grave juste avant l'arrêt
    const fin = Math.max(0, 1 - kmh / 28);
    vers(N.sabot.f.frequency, 1900 - 900 * fin, 0.2); vers(N.sabot.g, kmh > 0.6 ? (s.frein || 0) * (0.02 + 0.07 * fin) : 0, 0.08);
    vers(N.glisse.g, (s.glisse || 0) * 0.06, 0.06);
    vers(N.crisse.g, (s.curve || 0) * 0.016 * (1 - 0.7 * rain), 0.4); // rail mouillé : crisse moins
    vers(N.croise.g, (s.pass || 0) * 0.2, 0.05);
    vers(N.pluie.g, rain * (R ? 0.012 : 0.06) * (1 + k), 0.5);
    vers(N.eau.g, rain * k * 0.02, 0.5);
    // gouttes isolées sur la vitre, plus serrées avec la pluie et la vitesse
    if (rain > 0.05 && t >= goutte) {
      goutte = t + (0.02 + Math.random() * 0.16) / (0.4 + rain * 1.2 + k);
      note('ambiance', { noise: true, freq: 1800 + Math.random() * 3200, dur: 0.018 + Math.random() * 0.02, vol: 0.02 + 0.07 * rain * Math.random(), q: 3, attack: 0.001 });
    }
    // aiguillage : claquements secs essieu par essieu
    if (s.aiguille) for (const d of [0, 0.035]) note('train', { noise: true, freq: 520, to: 160, dur: 0.09, vol: 0.3 * (0.4 + 0.6 * k), vary: 0.2, delay: d, q: 1.4, attack: 0.001 });
    // gare : brouhaha, pas et valises à roulettes sur les pavés
    const gens = s.gens || 0;
    vers(N.voix.g, gens * (R ? 0.012 : 0.04), 0.8);
    if (gens > 0.08 && t >= pas) {
      pas = t + 0.16 + (1 - gens) * 0.5;
      pasN++;
      note('gare', { noise: true, freq: 1500, to: 350, dur: 0.045, vol: 0.03 * gens, vary: 0.35 });
      if (pasN % 23 < 6) note('gare', { noise: true, freq: 620, to: 560, dur: 0.15, vol: 0.024 * gens, vary: 0.1 });
    }
    // sonnerie du passage à niveau : un coup de cloche toutes les 0,45 s
    if (s.bell > 0.01 && t >= cloche) {
      cloche = t + 0.45;
      for (const [f, v, d] of [[1320, 0.2, 0.4], [2637, 0.08, 0.25], [3710, 0.04, 0.15]]) note('signaux', { type: 'sine', freq: f, dur: d, vol: v * s.bell, attack: 0.002 });
    }
  }

  // pause ou onglet caché : plus aucun son continu (update relance)
  function silence() {
    if (!ctx) return;
    maitre.gain.cancelScheduledValues(ctx.currentTime);
    maitre.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    globalThis.speechSynthesis?.cancel();
  }
  function reglerVolume(k, v) {
    vol[k] = v;
    store.set(cle(k), v);
    if (ctx) bus[k].gain.setTargetAtTime(v ** 1.6, ctx.currentTime, 0.03);
  }

  // avertisseur : deux trompes (accord), attaque d'air
  const trompe = (f, dur, v, delay = 0) => {
    for (const [m, a, ty] of [[1, 1, 'sawtooth'], [1.003, 0.6, 'sawtooth'], [2, 0.25, 'square']]) note('signaux', { type: ty, freq: f * m, dur, vol: v * a, attack: 0.04, delay });
    note('signaux', { noise: true, freq: 1800, dur: dur * 0.7, vol: v * 0.3, delay });
  };
  const sfx = {
    joint: (kmh) => {
      const v = Math.min(1, kmh / 120), e = 0.1 + 0.24 * v;
      for (const d of [0, Math.min(0.5, 2.6 / Math.max(1, kmh / 3.6))]) {
        note('train', { noise: true, freq: 420, to: 110, dur: 0.08, vol: e * 1.6, vary: 0.12, delay: d, attack: 0.002 });
        note('train', { noise: true, freq: 1900, to: 700, dur: 0.025, vol: e * 0.5, vary: 0.15, delay: d, attack: 0.001 });
      }
    },
    horn: () => { trompe(370, 0.55, 0.2); trompe(466, 0.55, 0.16); trompe(311, 0.7, 0.22, 0.6); },
    hornFar: () => { note('signaux', { type: 'sawtooth', freq: 233, dur: 0.9, vol: 0.04, attack: 0.05 }); note('signaux', { type: 'sawtooth', freq: 294, dur: 0.9, vol: 0.03, attack: 0.05 }); },
    gong: () => [659, 523, 392].forEach((f, i) => { note('gare', { freq: f, dur: 1.4, vol: 0.16, attack: 0.005, delay: i * 0.45 }); note('gare', { freq: f * 2.01, dur: 0.6, vol: 0.04, attack: 0.003, delay: i * 0.45 }); }),
    // annonce au haut-parleur : voix française de l'appareil (jamais une voix en ligne), sinon rien
    annonce: (texte) => {
      const S = globalThis.speechSynthesis;
      if (!S || !ctx || isMuted() || params.mute || vol.gare < 0.02) return;
      const voix = S.getVoices().find((v) => v.localService && /^fr/i.test(v.lang));
      if (!voix) return;
      const a = new SpeechSynthesisUtterance(texte);
      a.voice = voix; a.lang = voix.lang; a.rate = 0.92; a.volume = Math.min(1, 0.75 * vol.gare);
      setTimeout(() => { if (!isMuted()) S.speak(a); }, 1700); // après le carillon
    },
    portes: (ouvre) => {
      if (extrait('gare', ouvre ? 'porteOuvre' : 'porteFerme', { v: 0.7 })) return;
      note('gare', { noise: true, freq: 3000, to: 900, dur: 0.6, vol: 0.12 });
      note('gare', { noise: true, freq: 200, to: 80, dur: 0.12, vol: 0.3, delay: ouvre ? 0.9 : 1.3 });
    },
    doorBeep: () => { for (let i = 0; i < 6; i++) note('gare', { type: 'triangle', freq: 1180, dur: 0.1, vol: 0.2, delay: i * 0.22 }); },
    vaBeep: () => note('signaux', { type: 'square', freq: 1500, dur: 0.12, vol: 0.07 }),
    alarm: () => { for (let i = 0; i < 6; i++) note('signaux', { type: 'square', freq: i % 2 ? 880 : 660, dur: 0.18, vol: 0.1, delay: i * 0.2 }); },
    notch: () => { note('train', { noise: true, freq: 1400, to: 500, dur: 0.03, vol: 0.12, vary: 0.1, attack: 0.001 }); note('train', { freq: 210, to: 150, dur: 0.04, vol: 0.08, attack: 0.001 }); },
    click: () => { note('signaux', { noise: true, freq: 2600, dur: 0.015, vol: 0.14, attack: 0.001 }); note('signaux', { freq: 900, dur: 0.025, vol: 0.05 }); },
    chime: () => { note('signaux', { freq: 880, dur: 0.25, vol: 0.1 }); note('signaux', { freq: 1175, dur: 0.35, vol: 0.1, delay: 0.18 }); },
    sable: () => note('train', { noise: true, freq: 2400, to: 1700, dur: 2.2, vol: 0.09, attack: 0.15, q: 0.6 }),
    // tonnerre : arrive après l'éclair (340 m/s), plus sourd et plus faible de loin
    tonnerre: (dist) => {
      const delay = dist / 340, loin = Math.min(1, dist / 4000);
      const v = 2.4 - 1.5 * loin, bas = 7000 * (1 - loin) ** 2 + 350;
      if (extrait('ambiance', fxRng.pick(['tonnerre1', 'tonnerre2', 'tonnerre3']), { v, delay, bas, rate: 0.9 + fxRng.next() * 0.15 })) return;
      note('ambiance', { noise: true, freq: 220 - 120 * loin, to: 45, dur: 4.5, vol: 0.6 * v, attack: 0.05 + loin * 0.5, delay, q: 0.5 });
    },
  };

  return { update, sfx, silence, CATEGORIES, volume: (k) => vol[k], reglerVolume, get etat() { return { ctx: ctx?.state, enregistrements: !!sons }; } };
}
