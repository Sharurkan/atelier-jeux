// Entrées : clavier par "actions", pointeur (souris + tactile).
// e.code = position physique : KeyW/KeyA/KeyS/KeyD = Z/Q/S/D sur AZERTY, ZQSD marche tout seul.
const DEFAULT_MAP = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  action: ['Space', 'Enter'],
  action2: ['KeyX', 'ShiftLeft', 'ShiftRight'],
};

const state = {};
const downCodes = new Set();
let codeToActions = {};
const get = (a) => (state[a] ??= { down: false, pressed: false, released: false, src: 0 });

function setMap(map) {
  codeToActions = {};
  for (const [a, codes] of Object.entries(map)) for (const c of codes) (codeToActions[c] ??= []).push(a);
}

function press(a) {
  const s = get(a);
  if (s.src++ === 0) {
    s.down = true;
    s.pressed = true;
  }
}

function release(a) {
  const s = get(a);
  if (s.src > 0 && --s.src === 0) {
    s.down = false;
    s.released = true;
  }
}

addEventListener('keydown', (e) => {
  const acts = codeToActions[e.code];
  if (!acts) return;
  e.preventDefault();
  if (downCodes.has(e.code)) return;
  downCodes.add(e.code);
  acts.forEach(press);
});

addEventListener('keyup', (e) => {
  if (!downCodes.delete(e.code)) return;
  (codeToActions[e.code] || []).forEach(release);
});

addEventListener('blur', () => {
  downCodes.clear();
  for (const s of Object.values(state)) {
    if (s.down) s.released = true;
    s.down = false;
    s.src = 0;
  }
});

// Pointeur : coordonnées converties par mapPoint (ex : view.toLocal en 2D).
const pointer = { x: 0, y: 0, down: false, pressed: false, released: false, active: false };
let mapPoint = (x, y) => ({ x, y });

function movePointer(e) {
  const p = mapPoint(e.clientX, e.clientY);
  pointer.x = p.x;
  pointer.y = p.y;
}

function bindPointer(el, map) {
  if (map) mapPoint = map;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture?.(e.pointerId);
    movePointer(e);
    pointer.down = true;
    pointer.pressed = true;
    pointer.active = true;
  });
  el.addEventListener('pointermove', movePointer);
  el.addEventListener('pointerup', (e) => {
    movePointer(e);
    pointer.down = false;
    pointer.released = true;
  });
  el.addEventListener('pointercancel', () => {
    pointer.down = false;
    pointer.released = true;
  });
}

setMap(DEFAULT_MAP);

// Écran tactile ? `pointer: coarse` seul ne suffit pas : une tablette avec clavier,
// trackpad ou stylet, ou un iPad en « site pour ordinateur » (il se présente comme un Mac),
// déclare un pointeur principal fin. On regarde aussi tous les pointeurs et les points de contact.
export const isTouch = matchMedia('(pointer: coarse), (any-pointer: coarse)').matches
  || (navigator.maxTouchPoints || 0) > 0;

export const input = {
  down: (a) => get(a).down,
  pressed: (a) => get(a).pressed,
  released: (a) => get(a).released,
  axis: (neg, pos) => (get(pos).down ? 1 : 0) - (get(neg).down ? 1 : 0),
  anyPressed: () => pointer.pressed || Object.values(state).some((s) => s.pressed),
  pointer,
  press,
  release,
  setMap,
  bindPointer,
  // Appelé par startGame après chaque pas de jeu.
  endStep() {
    for (const s of Object.values(state)) s.pressed = s.released = false;
    pointer.pressed = pointer.released = false;
  },
};
