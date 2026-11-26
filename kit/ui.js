// HUD, écrans (titre / pause / fin) et flash plein écran.
import { juice } from './juice.js';
import { input } from './input.js';

const el = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });

export function createUI(parent = document.body) {
  const hud = el('div', 'hud');
  const overlay = el('div', 'overlay hidden');
  const flash = el('div', 'flash');
  parent.append(hud, flash, overlay);
  let lastHud = '';

  return {
    hud,
    // Ne touche au DOM que si le contenu change.
    setHud(html) {
      if (html !== lastHud) {
        hud.innerHTML = html;
        lastHud = html;
      }
    },
    show({ title = '', text = '', button = 'Jouer', onClick } = {}) {
      overlay.innerHTML =
        `<div class="panel"><h1>${title}</h1>` +
        (text ? `<p>${text}</p>` : '') +
        (button ? `<button class="btn">${button}</button>` : '') +
        '</div>';
      overlay.classList.remove('hidden');
      const b = overlay.querySelector('button');
      if (b && onClick) {
        b.addEventListener('pointerdown', (e) => e.stopPropagation());
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          input.endStep();
          onClick();
        });
      }
    },
    hide() {
      overlay.classList.add('hidden');
    },
    get visible() {
      return !overlay.classList.contains('hidden');
    },
    // À appeler dans render() pour afficher juice.flash().
    syncFlash() {
      const a = juice.flashAlpha;
      flash.style.opacity = a;
      if (a > 0) flash.style.background = juice.flashColor;
    },
  };
}
