// Paramètres d'URL communs à tous les jeux.
//   ?test        mode test : pas de boucle auto, on avance avec __game.step(n)
//   ?seed=42     graine de l'aléatoire (partie rejouable à l'identique)
//   ?debug       affiche FPS et infos de debug
//   ?mute        coupe le son (automatique en mode test)
//   ?look=b      variante visuelle (voir LOOKS dans chaque jeu)
//   ?screen=title  en mode test, rester sur l'écran titre
const q = new URLSearchParams(location.search);

const num = (k, d) => {
  const v = q.get(k);
  return v !== null && v !== '' && !isNaN(+v) ? +v : d;
};

export const params = {
  test: q.has('test'),
  debug: q.has('debug'),
  seed: num('seed', (Math.random() * 2 ** 32) >>> 0),
  mute: q.has('mute') || q.has('test'),
  look: q.get('look'),
  get: (k, d = null) => (q.has(k) ? q.get(k) : d),
  num,
};

// Choisit la variante visuelle : ?look=xxx si elle existe, sinon la première.
export function pickLook(looks) {
  const keys = Object.keys(looks);
  const key = params.look && looks[params.look] ? params.look : keys[0];
  return { key, ...looks[key] };
}
