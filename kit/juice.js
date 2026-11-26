// Game feel : secousses, flash, hit stop, tweens, minuteries.
// Tout avance dans update (pas fixe) : déterministe en mode test.
import { fxRng } from './rng.js';

export const ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOutCubic: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  outBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  },
  outElastic: (t) =>
    t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
  outBounce: (t) => {
    const n = 7.5625;
    const d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};

const reduced =
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  localStorage.getItem('atelier:reduceMotion') === '1';

let trauma = 0;
let shakeMax = 12;
const shakeOut = { x: 0, y: 0, angle: 0 };
const flash = { color: '#fff', a: 0, decay: 0 };
const tweens = [];
const timers = [];
const systems = [];
let loopRef = null;

export const juice = {
  ease,

  // amount 0..1 (cumulable), maxPx = décalage max en pixels.
  shake(amount = 0.4, maxPx = 12) {
    trauma = Math.min(1, trauma + amount * (reduced ? 0.3 : 1));
    shakeMax = maxPx;
  },
  // Décalage à appliquer à la caméra / au monde (pas au HUD).
  get offset() {
    return shakeOut;
  },

  flash(color = '#fff', duration = 0.15, alpha = 0.6) {
    if (reduced) alpha *= 0.4;
    flash.color = color;
    flash.a = alpha;
    flash.decay = alpha / duration;
  },
  get flashColor() {
    return flash.color;
  },
  get flashAlpha() {
    return flash.a;
  },

  // Fige le jeu quelques ms sur un impact.
  hitstop(seconds = 0.06) {
    loopRef?.hitstop(seconds);
  },

  // Anime des propriétés numériques : juice.tween(obj, { x: 100 }, 0.3, ease.outBack)
  tween(target, props, duration = 0.3, easeFn = ease.outCubic, onDone) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      if (tweens[i].target === target && Object.keys(props).some((k) => k in tweens[i].to)) tweens.splice(i, 1);
    }
    const from = {};
    for (const k in props) from[k] = target[k];
    const tw = { target, from, to: props, t: 0, duration, easeFn, onDone };
    tweens.push(tw);
    return tw;
  },

  // "Pop" : saute à base+amount puis revient avec un rebond.
  punch(target, key = 'scale', amount = 0.3, duration = 0.35, base = 1) {
    target[key] = base + amount;
    return juice.tween(target, { [key]: base }, duration, ease.outElastic);
  },

  // Minuterie en temps de jeu.
  after(seconds, fn) {
    timers.push({ t: seconds, fn });
  },

  // Ajoute une fonction appelée à chaque pas (particules...).
  addSystem(fn) {
    systems.push(fn);
  },

  update(dt) {
    trauma = Math.max(0, trauma - dt * 1.5);
    const s = trauma * trauma * shakeMax;
    shakeOut.x = s * (fxRng.next() * 2 - 1);
    shakeOut.y = s * (fxRng.next() * 2 - 1);
    shakeOut.angle = s * 0.004 * (fxRng.next() * 2 - 1);
    flash.a = Math.max(0, flash.a - flash.decay * dt);

    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt;
      const p = Math.min(1, tw.t / tw.duration);
      const e = tw.easeFn(p);
      for (const k in tw.to) tw.target[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e;
      if (p >= 1) {
        tweens.splice(i, 1);
        tw.onDone?.();
      }
    }
    for (let i = timers.length - 1; i >= 0; i--) {
      timers[i].t -= dt;
      if (timers[i].t <= 0) {
        const fn = timers[i].fn;
        timers.splice(i, 1);
        fn();
      }
    }
    for (const fn of systems) fn(dt);
  },

  clear() {
    tweens.length = 0;
    timers.length = 0;
    trauma = 0;
    flash.a = 0;
  },

  _bind(loop) {
    loopRef = loop;
  },
};
