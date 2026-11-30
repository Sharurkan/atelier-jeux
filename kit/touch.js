// Boutons tactiles reliés aux actions. Affichés sur écran tactile (ou ?touch).
// Si la détection rate, ils apparaissent au premier toucher de l'écran.
// Quand ils sont visibles, <body> a la classe `has-touch` (pour placer le HUD autour).
import { input, isTouch } from './input.js';

const LABELS = { left: '◀', right: '▶', up: '▲', down: '▼', action: 'A', action2: 'B' };

export function createTouchControls({ left = ['left', 'right'], right = ['action'], labels = {} } = {}) {
  const wanted = isTouch || new URLSearchParams(location.search).has('touch');
  const wrap = document.createElement('div');
  wrap.className = 'touch';
  const group = (side, actions) => {
    const g = document.createElement('div');
    g.className = `touch-${side}`;
    for (const a of actions) {
      const b = document.createElement('button');
      b.className = 'touch-btn';
      b.textContent = labels[a] ?? LABELS[a] ?? a;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        b.classList.add('on');
        input.press(a);
      });
      const up = () => {
        if (!b.classList.contains('on')) return;
        b.classList.remove('on');
        input.release(a);
      };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      g.appendChild(b);
    }
    return g;
  };
  wrap.append(group('left', left), group('right', right));
  const show = () => {
    if (wrap.isConnected) return;
    document.body.appendChild(wrap);
    document.body.classList.add('has-touch');
  };
  if (wanted) show();
  else {
    const onTouch = (e) => {
      if (e.pointerType !== 'touch') return;
      removeEventListener('pointerdown', onTouch, true);
      show();
    };
    addEventListener('pointerdown', onTouch, true);
  }
  return wrap;
}
