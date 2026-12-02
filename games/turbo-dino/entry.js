// Point d'entrée : on choisit la map, puis on charge seulement son code et ses fichiers.
//   ?map=ile | abysses : charge directement la map (sans écran de choix).
//   En mode test (?test) sans ?map : l'île (les tests existants restent valables).
// Après le choix, la map ouvre directement le choix du pilote (?screen=pick).
import '@kit/ui.css';
import './style.css';
import { MAPS, mapOf } from './maps.js';

const q = new URLSearchParams(location.search);
const direct = q.get('map') ?? (q.has('test') ? 'ile' : null);

function load(id, pick) {
  const m = mapOf(id);
  if (pick) {
    // (les paramètres d'URL sont lus au chargement du kit : on les pose avant d'importer la map)
    const p = new URLSearchParams(location.search);
    p.set('map', m.id);
    p.set('screen', 'pick');
    history.replaceState(null, '', `${location.pathname}?${p}`);
  }
  try { localStorage.setItem('turbo-dino:map', m.id); } catch { /* (navigation privée) */ }
  return m.load();
}

if (direct) load(direct, false);
else {
  const last = (() => { try { return localStorage.getItem('turbo-dino:map'); } catch { return null; } })();
  let sel = MAPS.some((m) => m.id === last) ? last : MAPS[0].id;
  const root = document.createElement('div');
  root.className = 'td-maps';
  document.body.appendChild(root);
  const draw = () => {
    root.innerHTML =
      `<h1>Turbo Dino</h1><h2>Choisis ta map</h2><div class="td-maps-row">` +
      MAPS.map((m) => `<button class="td-map-card${m.id === sel ? ' on' : ''}" data-id="${m.id}" style="--c1:${m.colors[0]};--c2:${m.colors[1]}">` +
        `<span class="td-map-icon">${m.icon}</span><b>${m.name}</b><small>${m.blurb}</small></button>`).join('') +
      `</div><button class="btn td-maps-ok">C'est parti !</button>`;
    for (const b of root.querySelectorAll('.td-map-card')) {
      b.addEventListener('click', () => {
        if (b.dataset.id === sel) go();
        else { sel = b.dataset.id; draw(); }
      });
    }
    root.querySelector('.td-maps-ok').addEventListener('click', go);
  };
  let going = false;
  async function go() {
    if (going) return;
    going = true;
    removeEventListener('keydown', onKey);
    root.classList.add('loading');
    root.innerHTML = `<h2>Chargement…</h2><span class="td-map-icon">${mapOf(sel).icon}</span>`;
    await load(sel, true);
    root.remove();
  }
  function onKey(e) {
    const i = MAPS.findIndex((m) => m.id === sel);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      sel = MAPS[(i + (e.key === 'ArrowLeft' ? -1 : 1) + MAPS.length) % MAPS.length].id;
      draw();
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      go();
    }
  }
  addEventListener('keydown', onKey);
  draw();
}
