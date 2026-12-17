// La galerie. Chaque jeu dit pour qui il est dans son game.json : "pour": ["loulous"], ["pipoute"] ou les deux.
import './kit/ui.css';
import './galerie.css';

const metas = import.meta.glob('./games/*/game.json', { eager: true, import: 'default' });
const covers = import.meta.glob('./games/*/cover.png', { eager: true, query: '?url', import: 'default' });
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CLE = 'atelier:galerie';

/** La dernière galerie ouverte sur cet appareil. Sinon : Pipoute si elle a déjà une partie ici, les loulous dans tous les autres cas. */
export function derniere() {
  try {
    const vue = localStorage.getItem(CLE);
    if (vue) return vue === 'pipoute' ? 'pipoute' : 'loulous';
    return Object.keys(localStorage).some((k) => k.endsWith('games/pipoute:partie')) ? 'pipoute' : 'loulous';
  } catch { return 'loulous'; }
}

/** qui : 'loulous', 'pipoute', ou rien pour tout montrer. racine : chemin vers la racine du site. */
export function montrer(qui, racine) {
  if (qui) try { localStorage.setItem(CLE, qui); } catch { /* navigation privée */ }
  const games = Object.entries(metas)
    .map(([path, m]) => ({ slug: path.split('/')[2], ...m }))
    .filter((g) => !qui || (g.pour ?? []).includes(qui))
    .sort((a, b) => (b.created || '').localeCompare(a.created || ''));
  document.getElementById('grid').innerHTML = games.length
    ? games.map((g) => {
        const cover = covers[`./games/${g.slug}/cover.png`];
        return `<a class="card" href="${racine}games/${g.slug}/">
          <div class="thumb">${cover ? `<img src="${cover}" alt="">` : '🎮'}</div>
          <div class="info"><h2>${esc(g.title)}</h2><p>${esc(g.description)}</p>
          <span class="tag">${esc(qui ? g.template : `${g.template} · ${(g.pour ?? ['personne']).join(', ')}`)}</span></div></a>`;
      }).join('')
    : `<p class="empty">Aucun jeu pour l'instant.</p>`;
  // PWA : installable sur la tablette (Chrome ⋮ → Installer l'application)
  if ('serviceWorker' in navigator && !import.meta.env.DEV) navigator.serviceWorker.register(`${racine}sw.js`).catch(() => {});
}
