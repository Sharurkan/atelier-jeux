// Forêt : chaque arbre réel du couloir (assets/arbres-reels.bin, relevé laser du SPW), avec une essence choisie d'après sa
// hauteur, sa forme, sa verdure en hiver et le terrain. Cases de 256 m préparées une fois, puis les arbres proches de la caméra
// sont posés dans la forêt d'imposteurs (trees.js) ; les bois lointains sont éclaircis et élargis.
import { hash2 } from './sol.js';
import { ESSENCES, NOMS, rayon } from './trees.js';

const COTE = 256;
const P = (l) => l.map(([n, , , p]) => [n, p]);
const CHOIX = {
  vert: [['pin', 3], ['sapin_a', 1], ['sapin_b', 1], ['lierre', 4]],
  vertVille: [['sapin_b', 3], ['pin', 1.5], ['sapin_a', 1], ['lierre', 1.5]],
  bois: P(ESSENCES.bois), ville: [['tilleul', 5], ['bouleau', 2], ['frene', 2], ['chene', 1], ['platane', 1.5]],
  pre: [['chene', 2], ['frene', 3], ['lierre', 1], ['saule_tetard', 1.5], ['tilleul', 1]], terril: [['bouleau', 8], ['frene', 1], ['chene', 1]],
  eau: [['saule_tetard', 2.5], ['peuplier', 1.5], ['frene', 2], ['lierre', 1], ['bouleau', 1]],
};
const tire = (l, h) => { let t = h * l.reduce((s, e) => s + e[1], 0); for (const e of l) if ((t -= e[1]) <= 0) return e[0]; return l[0][0]; };

export function createForet({ line, bin, track, sol, libre, low }) {
  const D = new DataView(bin), cases = new Map(), { fe, fn } = line.rot, O = line.origin, C = line.classes;
  for (let o = 0; o < bin.byteLength;) {
    const e = D.getInt16(o, true), n = D.getInt16(o + 2, true), k = D.getUint16(o + 4, true);
    const E = (e + 0.5) * COTE - O.e, N = (n + 0.5) * COTE - O.n;
    cases.set(e * 10007 + n, { e, n, o: o + 6, k, x: E * fn - N * fe, z: -E * fe - N * fn, l: null });
    o += 6 + k * 4;
  }
  const LOC = { u: 0, lat: 0, d: 0 };
  function essence(h, dr, cl, a) {
    const vert = dr & 3, rang = dr & 4, etroit = dr & 8, dense = (dr >> 4) & 3, ville = cl === C.residential || cl === C.industrial || cl === C.cemetery;
    if (h < 2) return vert > 1 && ville ? 'laurier' : a < 0.45 ? 'ronce' : 'aubepine';
    if (h < 5) return vert > 1 ? (ville || a < 0.3 ? 'laurier' : 'noisetier') : a < 0.55 ? 'aubepine' : 'noisetier';
    if (vert === 3 && a < 0.8) return tire(ville ? CHOIX.vertVille : CHOIX.vert, a / 0.8);
    if (etroit && h > 12 && dense < 2 && a < 0.5) return 'peuplier_italie';
    if (h > 25 || (rang && h > 17 && a < 0.85)) return a < 0.9 ? 'peuplier' : 'frene';
    if (cl === C.spoil) return tire(CHOIX.terril, a);
    if (cl === C.wetland || cl === C.water) return tire(CHOIX.eau, a);
    if (cl === C.forest || dense === 3) return tire(CHOIX.bois, a);
    if (ville) return tire(CHOIX.ville, a);
    if (h < 9 && cl === C.meadow && dense < 1 && a < 0.6) return 'saule_tetard';
    return tire(CHOIX.pre, a);
  }
  function preparer(c) { // x, y, z, hauteur, essence, tirage, densité, ampleur (négative : taillé, jamais élargi)
    const l = [];
    for (let i = 0; i < c.k; i++) {
      const o = c.o + i * 4, E = c.e * COTE + D.getUint8(o) + 0.5 - O.e, N = c.n * COTE + D.getUint8(o + 1) + 0.5 - O.n;
      const x = E * fn - N * fe, z = -E * fe - N * fn, h = D.getUint8(o + 2) / 5, dr = D.getUint8(o + 3);
      if (!libre(x, z, h)) continue;
      track.locate(x, z, LOC);
      const a = hash2(Math.round(E * 2 + O.e * 2), Math.round(N * 2 + O.n * 2)), nom = essence(h, dr, track.landAt(LOC.u, LOC.lat), a);
      const dense = (dr >> 4) & 3;
      let large = (dr & 64 ? 1.12 : 1) * (h < 5 ? 1.15 : dense > 1 ? 0.95 : 1.05), haut = h;
      const place = sol.distVoie(x, z) - 3.8; // branches taillées : rien au-dessus des voies
      if (rayon(nom) * h * large > place) { large = Math.max(0.6, place / (rayon(nom) * h)); haut = Math.min(h, place / (rayon(nom) * large)); if (haut < 1.3) continue; large = -large; }
      let y = sol.hauteur(x, z);
      if (!low && h > 4) { const r = 0.25 + h * 0.025; y = Math.min(y, sol.hauteur(x + r, z), sol.hauteur(x - r, z), sol.hauteur(x, z + r), sol.hauteur(x, z - r)) - Math.min(0.25, h * 0.015); } // pied enfoncé dans la pente
      l.push(x, y, z, haut, NOMS.indexOf(nom), a, dense, large);
    }
    c.l = new Float32Array(l);
  }
  // pose(x, y, z, nom, h, tour, lumière, ton, ampleur) ; R : rayon ; max : nombre d'arbres
  function poser(x, z, R, max, pose) {
    const L = [];
    for (const c of cases.values()) { const d = Math.hypot(c.x - x, c.z - z); if (d < R + 185) L.push([d, c]); }
    L.sort((a, b) => a[0] - b[0]);
    const net = low ? 170 : 420;
    let n = 0;
    for (const [, c] of L) {
      if (!c.l) preparer(c);
      const l = c.l;
      for (let i = 0; i < l.length && n < max; i += 8) {
        const d = Math.hypot(l[i] - x, l[i + 2] - z);
        if (d > R) continue;
        const h = l[i + 3], a = l[i + 5], b = (a * 7919) % 1, dense = l[i + 6];
        // au loin : les petits buissons disparaissent, les bois s'éclaircissent
        let p = 1;
        if (d > net) p = Math.min(1, (net / d) ** (dense > 1 ? 1.5 : 0.7) * (h < 4 ? 0.75 : 1) * (low ? 0.8 : 1));
        if (b > p) continue;
        pose(l[i], l[i + 1], l[i + 2], NOMS[l[i + 4]], h, a * 40, 0.86 + ((a * 131) % 1) * 0.26, ((a * 577) % 1) * 2 - 1, l[i + 7] < 0 ? -l[i + 7] : l[i + 7] * Math.min(1.5, p ** -0.4));
        n++;
      }
    }
    return n;
  }
  return { poser };
}
