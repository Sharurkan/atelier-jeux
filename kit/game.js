// Point d'entrée de chaque jeu : boucle + hooks de test + pause + mute + debug.
import { createLoop } from './loop.js';
import { input } from './input.js';
import { juice } from './juice.js';
import { params } from './params.js';
import { toggleMute } from './audio.js';

const errors = [];
addEventListener('error', (e) => errors.push(String(e.message)));
addEventListener('unhandledrejection', (e) => errors.push(String(e.reason)));

function createDebugOverlay(getInfo) {
  if (!params.debug) return () => {};
  const el = document.createElement('div');
  el.className = 'debug';
  document.body.appendChild(el);
  let frames = 0;
  let t0 = performance.now();
  return () => {
    frames++;
    const now = performance.now();
    if (now - t0 < 500) return;
    const fps = Math.round((frames * 1000) / (now - t0));
    frames = 0;
    t0 = now;
    const info = getInfo?.() ?? {};
    el.textContent = [`FPS ${fps}`, ...Object.entries(info).map(([k, v]) => `${k} ${v}`)].join('\n');
  };
}

/**
 * update(dt, frame) : logique, appelée à pas fixe (hz par seconde)
 * render(alpha)     : dessin seulement
 * state()           : état lisible par les tests (snap)
 * debugInfo()       : infos affichées avec ?debug (ex : draw calls)
 * onPause(paused)   : appelé sur Échap / P
 */
export function startGame({ update, render, state, debugInfo, onPause, hz = 60 }) {
  const debugTick = createDebugOverlay(debugInfo);
  const loop = createLoop({
    hz,
    update(dt, frame) {
      update(dt, frame);
      juice.update(dt);
      input.endStep();
    },
    render(alpha, delta) {
      render(alpha, delta);
      debugTick();
    },
  });
  juice._bind(loop);

  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'KeyM') toggleMute();
    if ((e.code === 'Escape' || e.code === 'KeyP') && onPause) onPause(!loop.paused);
  });

  // Hooks utilisés par scripts/snap.mjs (mode ?test).
  const hold = (action, frames = 1) => {
    input.press(action);
    loop.step(frames);
    input.release(action);
  };
  window.__game = {
    ready: true,
    seed: params.seed,
    errors,
    get frame() {
      return loop.frame;
    },
    step: (n = 1) => loop.step(n),
    state: () => (state ? JSON.parse(JSON.stringify(state())) : null),
    debugInfo: () => debugInfo?.() ?? null,
    press: input.press,
    release: input.release,
    hold,
    tap: (action) => hold(action, 1),
  };

  loop.start();
  return loop;
}
