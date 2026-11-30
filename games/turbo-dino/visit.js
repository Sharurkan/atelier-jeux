// Visite libre : la course s'arrête, on se promène où on veut avec une caméra volante
// pour regarder le décor de près. Les scènes (nids, brachio, T-rex...) réagissent
// à un « visiteur » posé sur la piste au plus près de la caméra.
import { THREE } from '@kit/three.js';
import { input, isTouch } from '@kit/index.js';

const V = {
  speed: 12, // m/s
  fast: 4, // × avec Maj / bouton rapide
  climb: 8, // m/s pour monter / descendre
  turn: 1.6, // rad/s au clavier
  drag: 0.005, // rad par pixel glissé
  jump: 40, // échantillons de piste sautés avec N / B
  minY: -40,
  maxY: 400,
};

// carte des touches du jeu : celle du kit + les touches de la visite
const KEYS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  action: ['Space', 'Enter'],
  action2: ['KeyX', 'ShiftLeft', 'ShiftRight'],
  visit: ['KeyV'],
  rise: ['KeyE', 'PageUp'],
  sink: ['KeyC', 'KeyQ', 'ControlLeft', 'PageDown'],
  next: ['KeyN'],
  prev: ['KeyB'],
};

export function createVisit({ camera, track, canvas }) {
  input.setMap(KEYS);
  const N = track.N;
  const pos = new THREE.Vector3();
  const dir = new THREE.Vector3();
  let lastKey = '', yaw = 0, pitch = -0.15, dragX = 0, dragY = 0, dragId = -1, lastX = 0, lastY = 0;
  // le « visiteur » remplace le kart du joueur pour les scènes du décor
  const viewer = { x: 0, y: 0, z: 0, idx: 0, f: 0, lat: 0, speed: 0, ang: 0, lap: 1, carry: false, air: false, rails: false, d: 0 };

  // ---- regard à la souris / au doigt (en dehors des boutons) ----
  canvas.addEventListener('pointerdown', (e) => {
    if (!api.on || dragId !== -1) return;
    dragId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dragId) return;
    dragX += e.clientX - lastX;
    dragY += e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  const endDrag = (e) => {
    if (e.pointerId === dragId) dragId = -1;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // ---- habillage : aide, position, boutons tactiles ----
  const panel = document.createElement('div');
  panel.className = 'td-visit-panel';
  const help = isTouch
    ? 'Glisse le doigt pour regarder · ▲▼ avancer · ◀▶ tourner · ⇧⇩ monter / descendre · » vite'
    : 'Z/S ou ↑↓ avancer · Q/D ou ←→ tourner · Espace / C monter / descendre · Maj vite · souris : regarder · N / B : sauter sur la piste · V : quitter';
  panel.innerHTML = `<b>Visite libre</b><span class="td-visit-help">${help}</span><span class="td-visit-pos"></span>`;
  const posEl = panel.querySelector('.td-visit-pos');
  const quit = document.createElement('button');
  quit.className = 'btn td-visit-quit';
  quit.textContent = 'Quitter la visite';
  quit.addEventListener('pointerdown', (e) => e.stopPropagation());
  quit.addEventListener('click', (e) => {
    e.stopPropagation();
    api.onQuit?.();
  });
  panel.appendChild(quit);

  const pad = document.createElement('div');
  pad.className = 'td-visit-pad';
  const button = (label, action, cls = '') => {
    const b = document.createElement('button');
    b.className = `touch-btn ${cls}`;
    b.textContent = label;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      b.setPointerCapture(e.pointerId);
      b.classList.add('on');
      input.press(action);
    });
    const up = () => {
      if (!b.classList.contains('on')) return;
      b.classList.remove('on');
      input.release(action);
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    return b;
  };
  const padL = document.createElement('div');
  padL.className = 'td-visit-cross';
  padL.append(button('▲', 'up', 'u'), button('◀', 'left', 'l'), button('▶', 'right', 'r'), button('▼', 'down', 'd'));
  const padR = document.createElement('div');
  padR.className = 'td-visit-side';
  padR.append(button('⇧', 'rise'), button('»', 'action2'), button('⇩', 'sink'));
  pad.append(padL, padR);

  /** Place la caméra sur la piste à l'échantillon i, dans le sens de la course. */
  function placeOnTrack(i) {
    i = ((i % N) + N) % N;
    const j = (i + 6) % N;
    yaw = Math.atan2(track.cx[j] - track.cx[i], track.cz[j] - track.cz[i]);
    pitch = -0.12;
    pos.set(track.cx[i], track.height[i] + 3.2, track.cz[i]);
  }

  const api = {
    on: false,
    viewer,
    get pos() { return pos; },
    onQuit: null,
    /** Entre en visite depuis la caméra actuelle. */
    enter() {
      api.on = true;
      pos.copy(camera.position);
      camera.getWorldDirection(dir);
      yaw = Math.atan2(dir.x, dir.z);
      pitch = Math.asin(Math.max(-1, Math.min(1, dir.y)));
      dragX = dragY = 0;
      document.body.append(panel);
      if (isTouch || new URLSearchParams(location.search).has('touch')) document.body.append(pad);
      document.body.classList.add('td-visiting');
      api.sync();
    },
    exit() {
      api.on = false;
      dragId = -1;
      panel.remove();
      pad.remove();
      document.body.classList.remove('td-visiting');
    },
    placeOnTrack,
    /** Place la caméra à un endroit précis (x, y, z, cap, regard vers le haut / bas). */
    placeAt(x, y, z, yw = yaw, p = pitch) {
      pos.set(x, y, z);
      yaw = yw;
      pitch = p;
    },
    update(dt) {
      // regarder
      yaw -= dragX * V.drag;
      pitch = Math.max(-1.45, Math.min(1.45, pitch - dragY * V.drag));
      dragX = dragY = 0;
      yaw -= input.axis('left', 'right') * V.turn * dt;
      // avancer dans la direction du regard (à plat), monter / descendre
      const fast = input.down('action2') ? V.fast : 1;
      const fwd = input.axis('down', 'up') * V.speed * fast * dt;
      pos.x += Math.sin(yaw) * fwd;
      pos.z += Math.cos(yaw) * fwd;
      const climb = (input.down('action') || input.down('rise') ? 1 : 0) - (input.down('sink') ? 1 : 0);
      pos.y = Math.max(V.minY, Math.min(V.maxY, pos.y + climb * V.climb * fast * dt));
      // sauts le long de la piste
      if (input.pressed('next') || input.pressed('prev')) {
        const n = track.nearest(pos.x, pos.z);
        placeOnTrack(n.i + (input.pressed('next') ? V.jump : -V.jump));
      }
      // le visiteur : sur la piste, au plus près de la caméra
      const n = track.nearest(pos.x, pos.z);
      const i = n.i;
      viewer.idx = i;
      viewer.x = pos.x;
      viewer.z = pos.z;
      viewer.y = track.height[i];
      viewer.ang = yaw;
      viewer.speed = Math.abs(fwd / Math.max(dt, 1e-4));
      viewer.d = n.d;
    },
    /** Pose la caméra (render). */
    sync() {
      camera.up.set(0, 1, 0);
      camera.position.copy(pos);
      const c = Math.cos(pitch);
      camera.lookAt(pos.x + Math.sin(yaw) * c, pos.y + Math.sin(pitch), pos.z + Math.cos(yaw) * c);
      // position affichée (pour noter un endroit à améliorer) : seulement quand elle change
      const key = `${viewer.idx}|${Math.round(pos.x)}|${Math.round(pos.y)}|${Math.round(pos.z)}`;
      if (key !== lastKey) {
        lastKey = key;
        posEl.textContent = `Piste : ${Math.round(viewer.idx * track.step)} m · à ${Math.round(viewer.d)} m de la route · x ${Math.round(pos.x)}, z ${Math.round(pos.z)}, hauteur ${Math.round(pos.y)}`;
      }
    },
    state() {
      return { x: Math.round(pos.x), y: Math.round(pos.y), z: Math.round(pos.z), idx: viewer.idx, yaw: +yaw.toFixed(2), pitch: +pitch.toFixed(2) };
    },
  };
  return api;
}
