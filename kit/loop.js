// Boucle à pas fixe (logique) + rendu libre.
// En mode test (?test), pas de requestAnimationFrame : on avance avec step(n).
import { params } from './params.js';

export function createLoop({ update, render, hz = 60, maxFrame = 0.25 }) {
  const dt = 1 / hz;
  let acc = 0;
  let last = 0;
  let rafId = 0;
  let running = false;
  let paused = false;
  let frame = 0;
  let hitstop = 0;
  let timeScale = 1;

  function doStep() {
    if (hitstop > 0) {
      hitstop -= dt;
      return;
    }
    update(dt, frame++);
  }

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    const delta = Math.min((now - last) / 1000, maxFrame); // évite le bond au retour d'onglet
    last = now;
    if (!paused) {
      acc += delta * timeScale;
      while (acc >= dt) {
        doStep();
        acc -= dt;
      }
    }
    render(paused ? 1 : acc / dt, delta);
  }

  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    acc = 0;
  });

  return {
    dt,
    get frame() {
      return frame;
    },
    get paused() {
      return paused;
    },
    get timeScale() {
      return timeScale;
    },
    set timeScale(v) {
      timeScale = v;
    },
    start() {
      if (running) return;
      running = true;
      if (params.test) {
        render(1, 0);
        return;
      }
      last = performance.now();
      rafId = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      cancelAnimationFrame(rafId);
    },
    pause(v = true) {
      paused = v;
    },
    step(n = 1) {
      for (let i = 0; i < n; i++) doStep();
      render(1, dt);
    },
    hitstop(seconds) {
      hitstop = Math.max(hitstop, seconds);
    },
  };
}
