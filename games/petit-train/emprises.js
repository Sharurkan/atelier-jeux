// Emprises au sol des bâtiments réels, par cases : y a-t-il une maison ici ? Sert aux arbres, au mobilier, aux jardins et aux contrôles.
const COTE = 24, cle = (a, b) => a * 100003 + b;
export function createEmprises(B) {
  const G = new Map();
  for (let i = 0; i < B.length / 8; i++) {
    const o = i * 8, x = B[o + 1], z = B[o + 2], r = Math.hypot(B[o + 3], B[o + 4]) / 2 + 2;
    if (!B[o + 6]) continue; // retiré par outils/emprises.mjs
    for (let a = Math.floor((x - r) / COTE); a <= Math.floor((x + r) / COTE); a++) for (let b = Math.floor((z - r) / COTE); b <= Math.floor((z + r) / COTE); b++) { const k = cle(a, b), l = G.get(k); if (l) l.push(i); else G.set(k, [i]); }
  }
  // numéro du bâtiment à moins de m mètres (2 au plus) du point, ou -1 ; sauf : bâtiment ignoré
  return function dansBat(x, z, m = 0, sauf = -1) {
    const l = G.get(cle(Math.floor(x / COTE), Math.floor(z / COTE)));
    if (l) for (let n = 0; n < l.length; n++) {
      const i = l[n], o = i * 8;
      if (i === sauf) continue;
      const c = Math.cos(B[o + 5]), s = Math.sin(B[o + 5]), dx = x - B[o + 1], dz = z - B[o + 2];
      if (Math.abs(dx * c + dz * s) < B[o + 3] / 2 + m && Math.abs(-dx * s + dz * c) < B[o + 4] / 2 + m) return i;
    }
    return -1;
  };
}
