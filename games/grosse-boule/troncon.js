// Un tronçon de route : T(longueur, options, objets). Le mode d'emploi complet est en haut de niveaux.js.
export const T = (len, o = {}, objs = []) => ({ len, ...o, objs });

// La lumière d'un niveau : chaque monde change d'heure d'un niveau à l'autre
export const AIRS = {
  matin: { tons: { ciel: '#86bfe8', horizon: '#ffe8d0' }, lum: { couleur: '#ffe4c0', soleil: 3.5, ciel: 1 } },
  soir: { tons: { ciel: '#5560a6', horizon: '#ffb283' }, lum: { couleur: '#ff9c58', soleil: 4.4, ciel: 0.85 } },
  nuit: { tons: { ciel: '#141b48', horizon: '#454d92' }, lum: { couleur: '#aebcff', soleil: 2, ciel: 1.35, expo: 1.12, nuages: 0.2 } },
  brume: { tons: { ciel: '#a9bcc8', horizon: '#e6edf0' }, lum: { couleur: '#f6f0e4', soleil: 2.6, ciel: 1.2, nuages: 0.75 } },
  // mondes de nuit
  turquoise: { tons: { ciel: '#04202f', horizon: '#157080' }, lum: { couleur: '#c0f4ff' } },
  rose: { tons: { ciel: '#25082c', horizon: '#9a2f66' }, lum: { couleur: '#ffc4e2' } },
  aube: { tons: { ciel: '#2c3b7c', horizon: '#ff9f80' }, lum: { couleur: '#ffc7a4', soleil: 3 } },
  or: { tons: { ciel: '#2a1408', horizon: '#a8581c' }, lum: { couleur: '#ffd9a0' } },
};
