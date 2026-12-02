// Les maps de Turbo Dino. Chacune est un module chargé à la demande (ses fichiers ne sont
// téléchargés que si on la choisit).
export const MAPS = [
  { id: 'ile', name: 'Île aux dinos', icon: '🦖', blurb: 'Jungle, volcan et mer du Crétacé', colors: ['#6f8f3a', '#ff7a1f'], load: () => import('./main.js') },
  { id: 'abysses', name: 'Abysses', icon: '🦑', blurb: 'Plongée au fond de l’océan', colors: ['#0b2a4a', '#2fd4ff'], load: () => import('./abysses.js') },
];
export const mapOf = (id) => MAPS.find((m) => m.id === id) ?? MAPS[0];

/** Revient à l'écran de choix de la map (recharge la page sans ?map). */
export function changeMap() {
  const p = new URLSearchParams(location.search);
  p.delete('map');
  p.delete('screen');
  const s = p.toString();
  location.href = location.pathname + (s ? `?${s}` : '');
}

/** Petit bouton « Changer de map » (en haut à gauche), affiché sur le titre et l'écran de fin. */
export function createMapButton() {
  const b = document.createElement('button');
  b.className = 'btn td-map-btn';
  b.textContent = '🗺️ Changer de map';
  b.addEventListener('click', (e) => { e.stopPropagation(); changeMap(); });
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(b);
  let shown = true;
  return (show) => {
    if (show === shown) return;
    shown = show;
    b.style.display = show ? '' : 'none';
  };
}
