// Sauvegarde locale, rangée par jeu (selon le chemin de la page).
const ns = location.pathname.replace(/index\.html$/, '').replace(/\/$/, '') || 'root';

export const store = {
  get(key, def = null) {
    try {
      const v = localStorage.getItem(`${ns}:${key}`);
      return v === null ? def : JSON.parse(v);
    } catch {
      return def;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`${ns}:${key}`, JSON.stringify(value));
    } catch {
      /* stockage plein ou bloqué */
    }
  },
  // Enregistre si meilleur score. Renvoie true si nouveau record.
  best(key, score) {
    if (score > store.get(key, 0)) {
      store.set(key, score);
      return true;
    }
    return false;
  },
};
