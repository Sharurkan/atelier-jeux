// Sons du jeu : gamme pentatonique, tout doux. Rien ne peut sonner faux.
import { tone, fxRng } from '@kit/index.js';

const GAMME = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98];
const arpege = (notes, pas, opts) => notes.forEach((n, i) => tone({ type: 'triangle', freq: GAMME[n], vary: 0, delay: i * pas, ...opts }));
let serie = 0, serieT = 0; // les cueillettes rapprochées montent la gamme
export const calmerSerie = (dt) => { serieT -= dt; };

export const son = {
  note(n) { const f = GAMME[Math.max(0, Math.min(GAMME.length - 1, n | 0))]; tone({ type: 'sine', freq: f, dur: 0.5, vol: 0.15, vary: 0 }); tone({ type: 'triangle', freq: f * 2, dur: 0.16, vol: 0.03, vary: 0 }); },
  cueille() {
    serie = serieT > 0 ? (serie + 1) % GAMME.length : 0;
    serieT = 0.7;
    tone({ type: 'sine', freq: GAMME[serie], dur: 0.35, vol: 0.16, vary: 0 });
    tone({ type: 'triangle', freq: GAMME[serie] * 2, dur: 0.14, vol: 0.04, vary: 0 });
  },
  achat: () => arpege([0, 2, 4], 0.06, { dur: 0.3, vol: 0.12 }),
  palier: () => arpege([0, 2, 3, 5, 7], 0.08, { dur: 0.5, vol: 0.13 }),
  refus: () => tone({ type: 'sine', freq: 300, to: 250, dur: 0.15, vol: 0.1 }),
  pousse() {
    GAMME.forEach((f, i) => tone({ type: 'sine', freq: f / 2, dur: 0.6, vol: 0.12, vary: 0, delay: i * 0.11 }));
    tone({ noise: true, freq: 300, to: 900, dur: 1.2, vol: 0.1 });
  },
  calin() {
    tone({ type: 'sine', freq: 392, to: 523, dur: 0.3, vol: 0.18 });
    tone({ type: 'sine', freq: 659, dur: 0.6, vol: 0.12, delay: 0.16 });
  },
  voix(qui) {
    const f = { pipoute: 620, loup: 230, lune: 920, blanche: 780 }[qui] ?? 700;
    tone({ type: qui === 'loup' ? 'triangle' : 'sine', freq: f, to: f * 1.12, dur: 0.07, vol: 0.08, vary: 0.12 });
  },
  prout() { const f = fxRng.range(95, 165), n = fxRng.int(3, 6); for (let i = 0; i < n; i++) tone({ type: 'sawtooth', freq: f * (1 - i * 0.05), to: f * (0.8 - i * 0.05), dur: 0.05, vol: 0.09, vary: 0.1, delay: i * 0.045 }); },
  motDoux: () => arpege([0, 4, 5, 7, 9], 0.14, { type: 'sine', dur: 0.8, vol: 0.09 }),
  filante: () => arpege([8, 7, 5, 7, 8], 0.07, { type: 'sine', dur: 0.4, vol: 0.07 }),
  page: () => tone({ type: 'sine', freq: 500, dur: 0.06, vol: 0.1 }),
  // Vive le vent, sur la gamme du jeu
  noel: () => [[2, 0], [2, 1], [2, 2], [2, 4], [2, 5], [2, 6], [2, 8], [3, 9], [0, 10], [1, 11], [2, 12]].forEach(([n, k]) => { tone({ type: 'sine', freq: GAMME[n] * 2, dur: 0.5, vol: 0.09, vary: 0, delay: k * 0.2 }); tone({ type: 'triangle', freq: GAMME[n], dur: 0.35, vol: 0.07, vary: 0, delay: k * 0.2 }); }),
  portail() { GAMME.forEach((f, i) => tone({ type: 'sine', freq: f, to: f * 1.5, dur: 0.5, vol: 0.06, vary: 0, delay: i * 0.2 })); tone({ noise: true, freq: 400, to: 1800, dur: 2, vol: 0.06 }); },
  lune: () => arpege([0, 2, 4, 5, 7, 8], 0.17, { type: 'sine', dur: 1.6, vol: 0.14 }),
};

// Berceuse : quelques notes lentes, au hasard dans la gamme.
let prochaine = 2;
export function berceuse(dt) {
  prochaine -= dt;
  if (prochaine > 0) return;
  prochaine = fxRng.pick([1.2, 1.8, 2.4]);
  const f = fxRng.pick(GAMME) / 4;
  tone({ type: 'sine', freq: f, dur: 3, vol: 0.07, vary: 0, attack: 0.3 });
  if (fxRng.chance(0.5)) tone({ type: 'sine', freq: f * 1.5, dur: 2.6, vol: 0.04, vary: 0, attack: 0.4, delay: 0.5 });
}
