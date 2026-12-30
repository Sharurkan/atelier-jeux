// Kit partagé (2D et commun). Pour la 3D : import depuis '@kit/three.js'.
export { startGame } from './game.js';
export { params, pickLook } from './params.js';
export { rng, fxRng, createRng } from './rng.js';
export { input, isTouch } from './input.js';
export { juice, ease } from './juice.js';
export { fx2d } from './fx2d.js';
export { sfx, tone, toggleMute, setMuted, isMuted } from './audio.js';
export { createCanvas2D } from './canvas2d.js';
export { createUI } from './ui.js';
export { createTouchControls } from './touch.js';
export { palettes, applyPalette } from './palettes.js';
export { store } from './storage.js';
export { createLoading } from './loading.js';
export { createQuality, QUALITY_PROFILES } from './quality.js';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
// Lissage indépendant du framerate : x = damp(x, cible, 8, dt)
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
