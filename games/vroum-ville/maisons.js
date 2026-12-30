// Maisons et immeubles écrits face par face dans un Ecrivain (matieres.js). Repris de games/petit-train/maisons.js.
// Repère d'un mur : a vers la droite quand on le regarde, y en hauteur depuis le plancher, e vers l'extérieur.
// Trois niveaux de détail : 2 baies creusées, châssis, seuils, gouttières ; 1 baies à plat ; 0 fenêtres dessinées par la matière.
import { COUCHE as K, Mur, ton } from './matieres.js';

export function alea(s) { // aléatoire propre à un bâtiment
  s = (Math.imul(s + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const un = (r, l) => l[Math.floor(r() * l.length) % l.length];

// ---------- Palettes ----------
const BRIQUES = [[K.rouge, '#ffffff'], [K.rouge, '#f4ddcb'], [K.rouge, '#e0cbbb'], [K.rose, '#ffffff'], [K.rose, '#e8cfc4'], [K.brune, '#ffffff'], [K.brune, '#f0dcd0'], [K.claire, '#ffffff']];
const ENDUITS = ['#f1eee6', '#e9e2d2', '#e2d6bd', '#d9d4cb', '#f4f2ee', '#d8c7a6', '#c9b9a8', '#dfe3e2', '#e8cfb4'];
const PEINTS = ['#f4f2ec', '#ece6d8', '#dfd8c8', '#f7f6f2', '#d7dcd8', '#e6d9bd'];
const CHASSIS = ['#f2f2ee', '#f2f2ee', '#f2f2ee', '#ece8da', '#3a3d42', '#4a4e54', '#5b3d28', '#6e4a2e', '#2f4a3a', '#7a2a26'];
const PORTES = ['#f0efe9', '#3b3f45', '#5c3a24', '#6d2522', '#274236', '#1f3350', '#8a8f94', '#7b5233', '#20262b'];
export const PIERRE = '#8b929a', ZINC = '#9aa0a4';
const BLANC = '#ffffff';

// ---------- Façade ----------
// baie : { a0, a1, y0, y1, g } avec g : 'f' fenêtre, 'p' porte, 'g' garage, 'b' devanture (posée par un autre module)
function ebrasement(M, b, S, e) {
  M.pan([b.a0, b.y0, 0], [b.a0, b.y0, e], [b.a0, b.y1, e], [b.a0, b.y1, 0], S.mur, S.murT, 0.7, 0.6);
  M.pan([b.a1, b.y0, e], [b.a1, b.y0, 0], [b.a1, b.y1, 0], [b.a1, b.y1, e], S.mur, S.murT, 0.7, 0.6);
  M.pan([b.a0, b.y1, e], [b.a1, b.y1, e], [b.a1, b.y1, 0], [b.a0, b.y1, 0], S.mur, S.murT, 0.4, 0.4);
}
function fenetre(M, b, S, niv, sol) {
  const r = Math.floor(S.r() * 256), l = b.a1 - b.a0, h = b.y1 - b.y0, c = ton(S.chassis);
  if (niv < 2) { // à plat : châssis puis vitre
    M.plan(b.a0, b.a1, b.y0, b.y1, 0.015, K.uni, c);
    const k = l > 1.5 ? 2 : 1, w = (l - 0.08 * (k + 1)) / k;
    for (let i = 0; i < k; i++) { const x = b.a0 + 0.08 + i * (w + 0.08); M.vitre(x, x + w, b.y0 + 0.09, b.y1 - 0.09, 0.035, sol, (r + i * 3) & 255); }
    if (b.seuil !== false) M.boite(b.a0 - 0.06, b.a1 + 0.06, b.y0 - 0.1, b.y0, 0, 0.07, K.pierre, ton(S.appui), 'ah');
    return;
  }
  const e = -S.creux, m = S.mur, t = S.murT, f = 0.065, ef = e + 0.045;
  ebrasement(M, b, S, e);
  const y1 = b.y1 - (S.caisson && !b.plein ? 0.16 : 0), vol = b.volet ? Math.min(h - 0.1, h * b.volet) : 0;
  if (y1 < b.y1) M.boite(b.a0, b.a1, y1, b.y1, e, ef + 0.04, K.uni, ton(S.volet), 'ab');
  M.plan(b.a0, b.a0 + f, b.y0, y1, ef, K.uni, c); M.plan(b.a1 - f, b.a1, b.y0, y1, ef, K.uni, c);
  M.plan(b.a0, b.a1, b.y0, b.y0 + f, ef, K.uni, c); M.plan(b.a0, b.a1, y1 - f, y1, ef, K.uni, c);
  const k = b.k || (l > 1.75 ? 3 : l > 0.85 ? 2 : 1);
  for (let i = 1; i < k; i++) { const x = b.a0 + (l * i) / k; M.boite(x - 0.04, x + 0.04, b.y0, y1, e, ef + 0.005, K.uni, c, 'agd'); }
  if (S.imposte && h > 1.4) M.boite(b.a0, b.a1, b.y0 + h * 0.72, b.y0 + h * 0.72 + 0.06, e, ef + 0.006, K.uni, c, 'ahb');
  M.vitre(b.a0 + f * 0.5, b.a1 - f * 0.5, b.y0 + f * 0.5, y1 - f * 0.5, e + 0.01, sol, r);
  if (vol) M.plan(b.a0 + 0.01, b.a1 - 0.01, y1 - vol, y1, ef + 0.02, K.planches, ton(S.volet), 0.8, 1);
  if (b.seuil !== false) M.boite(b.a0 - 0.07, b.a1 + 0.07, b.y0 - 0.12, b.y0, e, 0.07, K.pierre, ton(S.appui), 'ahgdb');
  if (S.linteau === 'pierre') M.boite(b.a0 - 0.14, b.a1 + 0.14, b.y1, b.y1 + 0.2, 0, 0.03, K.pierre, ton(S.appui), 'ahb');
  else if (S.linteau === 'brique') M.pan([b.a0 - 0.1, b.y1 + 0.22, 0.015], [b.a0 - 0.1, b.y1, 0.015], [b.a1 + 0.1, b.y1, 0.015], [b.a1 + 0.1, b.y1 + 0.22, 0.015], m, t.map((v) => v * 0.86)); // briques debout
  else if (S.linteau === 'cadre') for (const [x0, x1, p0, p1] of [[b.a0 - 0.14, b.a0, b.y0, b.y1 + 0.14], [b.a1, b.a1 + 0.14, b.y0, b.y1 + 0.14], [b.a0, b.a1, b.y1, b.y1 + 0.14]]) M.boite(x0, x1, p0, p1, 0, 0.035, K.uni, ton('#f3f1ea'), 'ahgd');
  if (S.battants && l < 1.5 && !b.plein) for (const [x0, x1] of [[b.a0 - l / 2 - 0.02, b.a0 - 0.03], [b.a1 + 0.03, b.a1 + l / 2 + 0.02]]) M.boite(x0, x1, b.y0, b.y1, 0.01, 0.06, K.planches, ton(S.battants), 'ahgd');
}
function porte(M, b, S, niv, bas) {
  const c = ton(S.porte), h = b.y1 - b.y0, hp = Math.min(h, 2.15);
  if (niv < 2) {
    M.plan(b.a0, b.a1, b.y0, b.y0 + hp, 0.015, K.planches, c);
    if (h > hp + 0.15) M.vitre(b.a0 + 0.06, b.a1 - 0.06, b.y0 + hp + 0.06, b.y1 - 0.05, 0.03, 0, 9);
    M.boite(b.a0 - 0.1, b.a1 + 0.1, bas, b.y0, 0, 0.35, K.pierre, ton(PIERRE), 'ahgd');
    return;
  }
  const e = -S.creux;
  ebrasement(M, b, S, e);
  M.boite(b.a0, b.a0 + 0.06, b.y0, b.y1, e, e + 0.06, K.uni, c, 'ad'); M.boite(b.a1 - 0.06, b.a1, b.y0, b.y1, e, e + 0.06, K.uni, c, 'ag');
  M.plan(b.a0, b.a1, b.y0, b.y0 + hp, e + 0.02, K.uni, c);
  for (const [y0, y1] of [[0.18, 0.85], [1.0, hp - 0.18]]) { // panneaux
    if (y0 > 0.9 && S.porteVitree) M.vitre(b.a0 + 0.2, b.a1 - 0.2, b.y0 + y0, b.y0 + y1, e + 0.03, b.y0, Math.floor(S.r() * 255));
    else M.boite(b.a0 + 0.17, b.a1 - 0.17, b.y0 + y0, b.y0 + y1, e + 0.02, e + 0.045, K.uni, c.map((v) => v * 0.93), 'ahgd');
  }
  M.boite(b.a1 - 0.17, b.a1 - 0.1, b.y0 + 1.0, b.y0 + 1.06, e + 0.02, e + 0.08, K.uni, ton('#b9bcbf'), 'ahgd'); // poignée
  if (h > hp + 0.15) { M.boite(b.a0, b.a1, b.y0 + hp, b.y0 + hp + 0.07, e, e + 0.06, K.uni, c, 'ahb'); M.vitre(b.a0 + 0.06, b.a1 - 0.06, b.y0 + hp + 0.07, b.y1 - 0.03, e + 0.02, b.y0, Math.floor(S.r() * 255)); }
  if (S.linteau === 'pierre') { for (const [x0, x1] of [[b.a0 - 0.16, b.a0], [b.a1, b.a1 + 0.16]]) M.boite(x0, x1, b.y0 - 0.1, b.y1, 0, 0.04, K.pierre, ton(S.appui), 'agd'); M.boite(b.a0 - 0.2, b.a1 + 0.2, b.y1, b.y1 + 0.22, 0, 0.06, K.pierre, ton(S.appui), 'ahgdb'); }
  const n = Math.max(1, Math.min(4, Math.round((b.y0 - bas - 0.2) / 0.18))); // marches de pierre bleue
  for (let i = 0; i < n; i++) M.boite(b.a0 - 0.12, b.a1 + 0.12, bas, b.y0 - i * 0.17, i ? 0 : e, 0.05 + 0.28 * (i + 1), K.pierre, ton(PIERRE), 'ahgd');
  M.boite(b.a1 + 0.24, b.a1 + 0.5, b.y0 + 1.1, b.y0 + 1.42, 0, 0.1, K.uni, ton(S.r() < 0.5 ? '#2b2e33' : '#b7babd'), 'ahgd'); // boîte aux lettres
  M.boite(b.a0 - 0.36, b.a0 - 0.2, b.y0 + 1.65, b.y0 + 1.77, 0, 0.015, K.uni, ton('#233a6b'), 'a'); // numéro
}
function garageP(M, b, S, niv) {
  const c = ton(S.garage), e = niv > 1 ? -0.12 : 0.012, n = niv > 1 ? 4 : 1, p = (b.y1 - b.y0) / n;
  if (niv > 1) ebrasement(M, b, S, e);
  for (let i = 0; i < n; i++) { // panneaux sectionnels
    const y = b.y0 + p * i, g = n > 1 ? 0.02 : 0;
    M.plan(b.a0, b.a1, y, y + p - g, e + 0.012, n > 1 ? K.uni : K.planches, c, 0.9, 1);
    if (g) M.plan(b.a0, b.a1, y + p - g, y + p, e, K.uni, ton('#8f9193'));
  }
}
export function mur(M, L, y0, y1, baies, S, niv, sol, bas = -0.3) {
  if (niv < 2 && !baies.some((b) => b.g === 'b')) M.plan(0, L, y0, y1, 0, S.mur, S.murT, 0.7, 1); else M.perce(0, L, y0, y1, niv < 2 ? baies.filter((b) => b.g === 'b') : baies, S.mur, S.murT, 0.7);
  poserBaies(M, baies, S, niv, sol, bas);
}
// portes et fenêtres seules, sur un mur déjà percé
function poserBaies(M, baies, S, niv, sol, bas = 0) {
  for (const b of baies) { if (b.g === 'p') porte(M, b, S, niv, bas); else if (b.g === 'g') garageP(M, b, S, niv); else if (b.g === 'f') fenetre(M, b, S, niv, b.sol ?? sol); }
}
export { poserBaies as baies };
const rang = (L, n, l, y0, y1, sol, o = {}) => Array.from({ length: n }, (_, i) => { const c = (L * (i + 0.5)) / n; return { a0: c - l / 2, a1: c + l / 2, y0, y1, g: 'f', sol, ...o }; });
const lointain = (q, l, H, he, S) => q.E.face(q.P(0, 0), q.P(l, 0), q.P(l, H), q.P(0, H), q.uvs(0, 0, l, H, S.mur), S.mur, S.murT, 0.7, 1, 4, Math.min(255, Math.round(l * 10)), Math.round(he * 10));
const tour = (M, L, D) => [[M, L], [M.droite(L), D], [M.arriere(L, D), L], [M.gauche(D), D]];

// ---------- Toits ----------
function souche(M, a, e, y0, y1, S, niv, w = 0.62) { // cheminée
  const N = M.decale(a - w / 2, e + 0.22);
  N.boite(0, w, y0, y1, -0.44, 0, S.chem, S.chemT, 'agdr');
  N.boite(-0.05, w + 0.05, y1, y1 + 0.1, -0.5, 0.05, K.beton, ton('#8e8b84'), niv > 1 ? 'ahgdrb' : 'ahgdr');
  if (niv > 1) for (const x of [0.12, w - 0.3]) N.boite(x, x + 0.2, y1 + 0.1, y1 + 0.42, -0.32, -0.12, K.uni, ton('#a8583c'), 'ahgdr');
}
function antenne(M, a, e, y, S) {
  const t = ton('#9aa0a6');
  M.boite(a - 0.02, a + 0.02, y - 0.4, y + 1.9, e - 0.02, e + 0.02, K.uni, t, 'agdr');
  if (S.r() < 0.6) { M.boite(a - 0.03, a + 0.02, y + 1.7, y + 1.74, e - 0.7, e + 0.7, K.uni, t, 'hbgd'); for (let k = -3; k <= 3; k++) M.boite(a - 0.34 + Math.abs(k) * 0.03, a + 0.34 - Math.abs(k) * 0.03, y + 1.71, y + 1.73, e + k * 0.2, e + k * 0.2 + 0.015, K.uni, t, 'ahbr'); }
}
function parabole(M, a, y) {
  const t = ton('#d9dadb'), N = 8, R = 0.36, e = 0.45, C = (p) => [a + Math.cos(p) * R, y + Math.sin(p) * R, e + 0.03], o = [a, y, e - 0.06];
  M.boite(a - 0.02, a + 0.02, y - 0.02, y + 0.02, 0, e, K.uni, ton('#8f9498'), 'hbgd');
  for (let i = 0; i < N; i++) { const p = (i / N) * 6.2832, q = ((i + 1) / N) * 6.2832; M.pan(o, C(p), C(q), null, K.uni, t); M.pan(o, C(q), C(p), null, K.uni, t); }
}
function velux(M, a, t, H, h, D) { // t : 0 (gouttière) à 1 (faîte)
  const P = (u, v, n) => [u, H + v * h + n, -v * (D / 2) + n * 0.5], q = (w, v, n) => [P(a - w, t - v, n), P(a + w, t - v, n), P(a + w, t + v, n), P(a - w, t + v, n)];
  M.pan(...q(0.45, 0.14, 0.13), K.uni, ton('#4a4e52')); M.pan(...q(0.37, 0.115, 0.15), K.uni, ton('#6a7d8a'));
}
function panneaux(M, L, D, H, h) { // photovoltaïque
  const n = Math.min(6, Math.floor((L - 0.8) / 1.05)), P = (a, v) => [a, H + v * h + 0.16, -v * (D / 2) + 0.06], a0 = (L - n * 1.05) / 2, dv = 1.68 / Math.hypot(D / 2, h);
  for (let j = 0; j < (dv * 2 + 0.2 < 0.9 ? 2 : 1); j++) for (let i = 0; i < n; i++) { const a = a0 + i * 1.05, v = 0.14 + j * dv; M.pan(P(a, v), P(a + 1.02, v), P(a + 1.02, v + dv - 0.015), P(a, v + dv - 0.015), K.uni, ton('#1a2234')); }
}
// Deux pans, faîte parallèle à la façade, sur un corps L × D ; g : débord des pignons ; croupe : longueur des croupes
export function toit(M, L, D, H, h, S, niv, { ov = 0.28, oa = ov, g = 0, pignonG = true, pignonD = true, croupe: k = 0 } = {}) {
  const m = D / 2, p = h / m, ye = H - ov * p + 0.06, ya = H - oa * p + 0.06, yr = H + h + 0.06, c = S.toit, t = S.toitT, G = g && pignonG ? g : 0, R = g && pignonD ? g : 0;
  M.pan([-G, ye, ov], [L + R, ye, ov], [L + R - k, yr, -m], [-G + k, yr, -m], c, t, 0.9, 1);
  M.pan([L + R, ya, -D - oa], [-G, ya, -D - oa], [-G + k, yr, -m], [L + R - k, yr, -m], c, t, 0.9, 1);
  if (k) { M.pan([L + R, ye, ov], [L + R, ya, -D - oa], [L + R - k, yr, -m], null, c, t, 0.9, 1); M.pan([-G, ya, -D - oa], [-G, ye, ov], [-G + k, yr, -m], null, c, t, 0.9, 1); } else { M.pan([0, H, -D], [0, H, 0], [0, H + h, -m], null, S.mur, S.murT); M.pan([L, H, 0], [L, H, -D], [L, H + h, -m], null, S.mur, S.murT); }
  if (niv < 1) return;
  const z = ton(S.gouttiere), pl = ton(S.corniche);
  {
    const avant = ov, av = ye;
    for (const [q, s, ov, ye] of [[M, 0, avant, av], [M.arriere(L, D), 1, oa, ya]]) { // gouttière, dessous de toit, frise
      if (ov < 0.1) continue;
      const a0 = s ? -R : -G, a1 = s ? L + G : L + R;
      q.boite(a0, a1, ye - 0.16, ye + 0.02, ov - 0.04, ov + 0.1, K.uni, z, niv > 1 ? 'ahbgd' : 'ab');
      q.pan([a0, ye - 0.12, 0], [a1, ye - 0.12, 0], [a1, ye - 0.1, ov], [a0, ye - 0.1, ov], K.planches, pl, 0.45, 0.6);
      if (niv > 1) q.boite(a0, a1, H - 0.34, H - 0.12, 0, 0.05, K.uni, pl, 'ab');
    }
    if (!k) for (const [x, on, s] of [[-G, G, -1], [L + R, R, 1]]) if (on) for (const o of [0, 1]) { // planches de rive
      const e0 = o ? -D - oa : ov, y0 = o ? ya : ye, A = [x, y0 - 0.2, e0], B = [x, y0, e0], C = [x, yr, -m], F = [x, yr - 0.2, -m];
      if ((s > 0) === !o) M.pan(A, F, C, B, K.uni, pl); else M.pan(A, B, C, F, K.uni, pl);
    }
  }
  if (niv > 1) M.boite(-G + k, L + R - k, yr - 0.06, yr + 0.07, -m - 0.11, -m + 0.11, c === K.ardoise ? K.uni : c, c === K.ardoise ? z : t, 'ahgdr'); // faîtière
}
function lucarne(M, a, H, h, D, S, niv) {
  const p = h / (D / 2), l = 1.5, y0 = H + 0.28 * h, y1 = y0 + 1.35, N = M.decale(a - l / 2, -(y0 - H) / p), fond = -(y1 - y0) / p;
  mur(N, l, y0, y1, [{ a0: 0.25, a1: l - 0.25, y0: y0 + 0.15, y1: y1 - 0.12, g: 'f', seuil: false }], { ...S, linteau: '', creux: 0.06, caisson: false, battants: null, mur: K.uni, murT: ton(S.corniche) }, niv, y0 - 0.6);
  N.pan([0, y0, 0], [0, y1, 0], [0, y1, fond], null, K.ardoise, ton('#c9ced3')); N.pan([l, y1, 0], [l, y0, 0], [l, y1, fond], null, K.ardoise, ton('#c9ced3'));
  N.pan([-0.15, y1 + 0.02, 0.22], [l + 0.15, y1 + 0.02, 0.22], [l + 0.15, y1 + 0.16, fond - 0.3], [-0.15, y1 + 0.16, fond - 0.3], K.uni, ton(ZINC));
  N.boite(-0.15, l + 0.15, y1 - 0.1, y1 + 0.02, 0.1, 0.22, K.uni, ton(S.corniche), 'abgd');
}
const descente = (M, a, H, S) => M.boite(a - 0.05, a + 0.05, 0, H - 0.1, 0.03, 0.12, K.uni, ton(S.gouttiere), 'agd');
const platToit = (M, L, D, H, S) => M.pan([0, H, 0], [L, H, 0], [L, H, -D], [0, H, -D], S?.plat ?? K.toiture, S?.platT ?? ton(BLANC));
// sous le plancher, dans une pente : pierre sur 40 cm, puis le mur du bâtiment jusqu'au sol
const pied = (q, l, bas, S) => { const m = Math.max(bas, -0.4); q.plan(0, l, m, 0.02, 0.01, K.pierre, S.soubT, 0.8, 0.9); if (bas < -0.45) q.plan(0, l, bas, m, 0.01, S.mur, S.murT, 0.7, 0.85); };
const acrotere = (M, L, D, H, c, niv) => { for (const [q, l] of tour(M, L, D)) q.boite(-0.04, l + 0.04, H - 0.14, H + 0.08, -0.15, 0.05, K.uni, ton(c), niv > 1 ? 'ahbr' : 'ahr'); };

// ---------- Style d'une maison ----------
export function style(r, genre) { // 'ouvriere', 'maitre', 'pavillon', 'fermette', 'cube'
  const b = un(r, BRIQUES), q = r(), S = { r, genre }, pav = genre === 'pavillon', mtr = genre === 'maitre';
  const enduit = genre === 'fermette' ? 0.5 : pav ? 0.2 : 0.24, peinte = pav ? 0.06 : 0.2;
  if (q < enduit) { S.mur = K.enduit; S.murT = ton(un(r, ENDUITS)); } else if (q < enduit + peinte) { S.mur = K.peinte; S.murT = ton(un(r, PEINTS)); } else { const c = pav && r() < 0.6 ? un(r, [[K.claire, BLANC], [K.brune, BLANC], [K.brune, '#e6d6c8'], [K.rose, BLANC]]) : b; S.mur = c[0]; S.murT = ton(c[1]); }
  const brique = S.mur !== K.enduit && S.mur !== K.peinte, t = r();
  S.chem = brique ? S.mur : b[0]; S.chemT = brique ? S.murT : ton(b[1]);
  S.toit = mtr ? (t < 0.65 ? K.ardoise : K.tuile) : t < 0.42 ? K.tuile : t < 0.72 ? K.tuileVieille : K.ardoise;
  S.toitT = ton(S.toit === K.tuile ? un(r, ['#e8bba4', '#d8a48e', '#c99a88', '#b58c7e']) : S.toit === K.ardoise ? un(r, [BLANC, '#dfe4ea', '#c8ccd2']) : un(r, [BLANC, '#e3c9bb', '#cfcac4']));
  S.chassis = un(r, CHASSIS); S.porte = r() < 0.4 ? S.chassis : un(r, PORTES); S.porteVitree = r() < 0.6;
  S.linteau = mtr ? (r() < 0.8 ? 'pierre' : 'cadre') : pav ? (r() < 0.7 ? 'brique' : '') : un(r, ['pierre', 'pierre', 'brique', 'brique', 'cadre', '']);
  if (!brique && S.linteau === 'brique') S.linteau = 'cadre';
  S.appui = r() < 0.7 ? PIERRE : '#cfccc4'; S.creux = pav ? 0.1 : 0.17;
  S.caisson = r() < 0.55; S.volet = r() < 0.7 ? '#e9e9e5' : '#8c8f92'; S.imposte = mtr || r() < 0.3;
  S.battants = genre === 'fermette' && r() < 0.6 ? un(r, ['#2f4a3a', '#7a2a26', '#e8e6dc', '#35506b']) : null;
  S.gouttiere = r() < 0.6 ? ZINC : un(r, ['#e8e8e4', '#5c4436', '#3d4145']); S.corniche = r() < 0.65 ? '#efede6' : un(r, ['#5b3d28', '#3a3d42', '#c9c2b2']);
  S.soub = !pav && r() < 0.75; S.soubT = ton(r() < 0.6 ? '#6f767e' : un(r, ['#4b4b4c', '#8d8a84', '#a39d92']));
  S.garage = un(r, ['#ecece8', '#ecece8', '#8d9195', '#5b3d28', '#3c4046']);
  return S;
}

// ---------- Maison ----------
// Façade avant M, largeur L, profondeur D ; mg, md : murs mitoyens ; bas : niveau du sol sous le plancher ; n : niveaux ;
// rez : baie de devanture qui remplace le rez-de-chaussée ; auto : garage possible en façade
// tv : côtés touchés par un voisin { g, d, r (arrière), v (avant) }
const NUL = { g: false, d: false, r: false, v: false };
export function logement(M, L, D, S, niv, { mg, md, bas, n, rez = null, auto = true, tv = NUL }) {
  const { genre: g, r } = S, mtr = g === 'maitre', pav = g === 'pavillon', lib = pav || g === 'fermette', plat = g === 'cube';
  const he = mtr ? 3.35 : 2.85, sol = 0.25, H = sol + he * n + (mtr ? 0.35 : 0.1);
  // corps principal peu profond ; le reste de l'emprise devient l'annexe arrière (cuisine, buanderie)
  const Dm = D > 11 ? Math.min(D, 7.6 + r() * 1.8) : D, reste = D - Dm;
  const h = plat ? 0 : Math.min(pav ? 4.6 : 4.2, (Dm / 2) * (S.toit === K.ardoise ? 0.82 : 0.95) * (pav ? 0.85 : 1));
  const A = M.arriere(L, Dm), G = M.gauche(Dm), R = M.droite(L);
  if (niv < 1) {
    lointain(M, L, H, he, S); lointain(A, L, H, he, S);
    for (const [q, on] of [[G, !mg], [R, !md]]) if (on && lib) lointain(q, Dm, H, he, S); else q.plan(0, Dm, 0, H, 0, S.mur, S.murT, 0.7);
    if (plat) platToit(M, L, Dm, H, S); else { toit(M, L, Dm, H, h, S, 0, { ov: tv.v ? 0.03 : 0.28, oa: tv.r && reste < 0.1 ? 0.03 : 0.28 }); souche(M, 0.5, -Dm * 0.5, H + h - 0.4, H + h + 0.9, S, 0); }
    if (reste > 1.5) A.boite(L * 0.1, L * 0.9, 0, 2.8, 0, reste, S.mur, S.murT, 'ahgd');
    if (bas < -0.4) for (const [q, l] of tour(M, L, Dm)) q.plan(0, l, bas, 0, 0, S.mur, S.murT, 0.65, 0.75);
    return H + h;
  }
  const nf = L > 8.5 ? 3 : L > 4.2 ? 2 : 1, lw = Math.min(1.25, (L / nf) * 0.52), F = [], pw = 0.98;
  const yb = (e) => sol + he * e + (mtr ? 0.75 : 0.95), yh = (e) => sol + he * e + (mtr ? 2.75 : 2.3);
  const cp = r() < 0.5, x = cp ? 0.45 : L - 0.45 - pw; // côté de la porte
  if (rez) F.push(rez); else {
    F.push({ a0: x, a1: x + pw, y0: sol, y1: sol + (S.imposte ? 2.62 : 2.12), g: 'p' });
    const z0 = cp ? x + pw + 0.45 : 0.35, z1 = cp ? L - 0.35 : x - 0.45, lz = z1 - z0;
    if (auto && lz > 2.7 && r() < (pav ? 0.6 : 0.16)) {
      const c = cp ? z1 - 1.35 : z0 + 1.35, rr = lz - 2.9, q = cp ? z0 + rr / 2 : z1 - rr / 2, w = Math.min(0.6, rr * 0.35);
      F.push({ a0: c - 1.22, a1: c + 1.22, y0: 0.03, y1: 2.3, g: 'g' });
      if (rr > 1) F.push({ a0: q - w, a1: q + w, y0: yb(0), y1: yh(0), g: 'f', sol });
    } else if (lz > 0.9) {
      const k = lz > 4.4 ? 2 : 1, w = !mtr && k === 1 && r() < 0.4 ? Math.min(2.2, lz * 0.75) : Math.min(1.3, (lz / k) * 0.6);
      for (const b of rang(lz, k, w, yb(0), yh(0), sol)) F.push({ ...b, a0: b.a0 + z0, a1: b.a1 + z0, volet: r() < 0.12 ? 1 : 0 });
    }
  }
  for (let e = 1; e < n; e++) for (const b of rang(L, nf, lw, yb(e), yh(e), sol + he * e)) F.push({ ...b, volet: r() < 0.2 ? r() : 0 });
  mur(M, L, 0, H, F, S, niv, sol, bas);
  if (S.soub && !rez) { // soubassement de pierre bleue, coupé aux portes
    let a = 0;
    const c = niv > 1 ? 'ahgd' : 'a', haut = Math.max(bas, -0.4);
    for (const b of F.filter((q) => q.y0 < 0.6).sort((p, q) => p.a0 - q.a0)) { M.boite(a, b.a0 - 0.02, haut, 0.72, 0, 0.035, K.pierre, S.soubT, c); a = b.a1 + 0.02; }
    M.boite(a, L, haut, 0.72, 0, 0.035, K.pierre, S.soubT, c);
    if (bas < -0.45) M.plan(0, L, bas, haut, 0.02, S.mur, S.murT, 0.7, 0.85);
  }
  if (mtr) { // bandeaux, corniche à modillons, balcon de fer
    const co = ton(S.corniche);
    for (let e = 1; e < n; e++) M.boite(0, L, sol + he * e + 0.1, sol + he * e + 0.26, 0, 0.05, K.pierre, ton(S.appui), niv > 1 ? 'ahb' : 'a');
    M.boite(0, L, H - 0.5, H - 0.05, 0, 0.1, K.uni, co, 'ab'); M.boite(0, L, H - 0.05, H + 0.14, 0, 0.42, K.uni, co, 'ahbgd');
    if (niv > 1) {
      for (let a = 0.2; a < L - 0.1; a += 0.62) M.boite(a, a + 0.12, H - 0.34, H - 0.05, 0.1, 0.36, K.uni, co, 'abgd');
      const b = nf > 1 && r() < 0.4 && F.find((q) => q.g === 'f' && q.y0 > he), f = ton('#24272b');
      if (b) { M.boite(b.a0 - 0.45, b.a1 + 0.45, b.y0 - 0.4, b.y0 - 0.24, 0, 0.75, K.pierre, ton(PIERRE), 'ahbgd'); for (let a = b.a0 - 0.42; a < b.a1 + 0.43; a += 0.13) M.plan(a, a + 0.025, b.y0 - 0.24, b.y0 + 0.6, 0.71, K.uni, f); M.boite(b.a0 - 0.45, b.a1 + 0.45, b.y0 + 0.6, b.y0 + 0.66, 0.68, 0.74, K.uni, f, 'ahb'); }
    }
  } else if (niv > 1 && !lib && r() < 0.35) for (let e = 1; e < n; e++) M.boite(0, L, sol + he * e + 0.02, sol + he * e + 0.14, 0, 0.03, S.mur, S.murT.map((v) => v * 0.82), 'ahb'); // cordon
  // arrière : moins soigné, souvent chaulé, fenêtres dépareillées
  const SA = lib ? S : { ...S, linteau: S.linteau === 'pierre' ? '' : S.linteau, imposte: false, battants: null, ...(r() < 0.45 ? { mur: K.peinte, murT: ton(un(r, PEINTS), 0.95) } : {}) };
  const an = reste > 1.6 ? L * (0.5 + r() * 0.5) : 0, a0 = r() < 0.5 ? 0 : L - an, BR = [];
  for (let e = 0; e < n; e++) for (const b of rang(L, nf, e ? Math.min(1.1, lw) : Math.min(1.5, lw * 1.25), e ? yb(e) + 0.1 : sol + 0.9, yh(e) - 0.1, sol + he * e)) if (!(an && !e && b.a1 > a0 - 0.1 && b.a0 < a0 + an + 0.1)) BR.push({ ...b, volet: r() < 0.2 ? r() : 0 });
  if (!an) { const b = BR[0]; if (b) { b.y0 = sol; b.seuil = false; b.plein = true; b.a0 -= 0.15; b.a1 += 0.15; } } // porte-fenêtre
  mur(A, L, 0, H, BR, SA, niv, sol, bas);
  if (bas < -0.05) for (const [q, l, on] of [[A, L, 1], [G, Dm, !mg], [R, Dm, !md], [M, L, !S.soub || rez]]) if (on) pied(q, l, bas, S);
  for (const [q, on] of [[G, !mg], [R, !md]]) { // pignons
    if (!on) { q.plan(0, Dm, 0, H, 0, S.chem, S.chemT, 0.7, 1); continue; }
    const B = [];
    if (lib || r() < 0.4) for (let e = 0; e < n; e++) for (const b of rang(Dm, Dm > 7 ? 2 : 1, 1, yb(e), yh(e), sol + he * e)) if (r() < 0.7) B.push(b);
    mur(q, Dm, 0, H, B, S, niv, sol, bas);
  }
  if (plat) { platToit(M, L, Dm, H + 0.02, S); acrotere(M, L, Dm, H + 0.2, '#6b6f73', niv); } else {
    const croupe = pav && L > Dm * 0.95 && r() < 0.35 ? Dm * 0.45 : 0;
    toit(M, L, Dm, H, h, S, niv, { ov: tv.v ? 0.03 : lib ? 0.5 : mtr ? 0.42 : 0.26, oa: tv.r && reste < 0.1 ? 0.03 : lib ? 0.5 : mtr ? 0.42 : 0.26, g: lib ? 0.35 : 0, pignonG: !mg && !tv.g, pignonD: !md && !tv.d, croupe });
    if (niv > 1) {
      if (lib && !croupe && h > 2.6) for (const q of [G, R]) fenetre(q, { a0: Dm / 2 - 0.45, a1: Dm / 2 + 0.45, y0: H + 0.3, y1: H + 1.3, g: 'f' }, { ...S, linteau: '' }, 1, H - 0.6);
      if (!croupe) { const q = r(); if (q < 0.3) velux(M, L * (0.3 + 0.4 * r()), 0.42, H, h, Dm); if (q > 0.75 && h > 2.8) lucarne(M, L / 2, H, h, Dm, S, niv); if (r() < 0.4) velux(A, L * (0.3 + 0.4 * r()), 0.4, H, h, Dm); else if (r() < 0.16) panneaux(A, L, Dm, H, h); }
      if (r() < 0.3) antenne(M, L * 0.5, -Dm / 2, H + h, S);
    }
    souche(M, mg || !md ? 0.5 + croupe : L - 0.5 - croupe, -Dm * (lib ? 0.42 : 0.5), H + h * (lib ? 0.7 : 0.9) - 0.3, H + h + 0.75 + r() * 0.4, S, niv);
  }
  if (niv > 1) { descente(M, cp ? L - 0.12 : 0.12, H, S); descente(A, 0.14, H, S); if (r() < 0.3) parabole(r() < 0.5 ? A : M, L * 0.5 + (r() - 0.5) * 0.4, he * (n - 0.15)); }
  if (an) annexe(A, a0, an, reste, n, S, SA, niv, sol, bas);
  return H + h;
}
function annexe(A, a0, an, p, n, S, SA, niv, sol, bas) {
  const r = S.r, N = A.decale(a0, p), ha = r() < 0.2 && n > 1 ? 5.4 : 2.75, X = { ...SA, linteau: '', ...(r() < 0.3 ? { mur: K.enduit, murT: ton(un(r, ENDUITS)) } : {}) }, w = Math.min(1.4, an * 0.32);
  const B = [an > 2.6 ? { a0: an / 2 - w, a1: an / 2 + w, y0: sol, y1: 2.3, g: 'f', seuil: false, plein: true, sol } : { a0: an / 2 - 0.45, a1: an / 2 + 0.45, y0: sol, y1: 2.25, g: 'p' }];
  if (ha > 4) B.push({ a0: an / 2 - 0.5, a1: an / 2 + 0.5, y0: 3.6, y1: 4.8, g: 'f', sol: 2.9 });
  const pente = r() < 0.4 && ha < 4, hb = pente ? ha - 0.35 : ha, C = N.droite(an), F = N.gauche(p);
  mur(N, an, 0, hb, B, X, niv, sol, bas);
  mur(C, p, 0, hb, p > 3 ? [{ a0: p / 2 - 0.5, a1: p / 2 + 0.5, y0: 1.2, y1: 2.2, g: 'f', sol }] : [], X, niv, sol, bas);
  F.plan(0, p, 0, hb, 0, X.mur, X.murT, 0.7);
  if (bas < -0.05) for (const [q, l] of [[N, an], [C, p], [F, p]]) pied(q, l, bas, S);
  if (pente) {
    N.pan([-0.12, hb, 0.2], [an + 0.12, hb, 0.2], [an + 0.12, hb + 0.95, -p], [-0.12, hb + 0.95, -p], S.toit, S.toitT);
    N.pan([an, hb, 0], [an, hb, -p], [an, hb + 0.9, -p], null, X.mur, X.murT); N.pan([0, hb, -p], [0, hb, 0], [0, hb + 0.9, -p], null, X.mur, X.murT);
    N.boite(-0.12, an + 0.12, hb - 0.1, hb + 0.02, 0.16, 0.28, K.uni, ton(S.gouttiere), 'ahbgd');
  } else {
    platToit(N, an, p, hb, S);
    for (const [q, l] of [[N, an], [C, p], [F, p]]) q.boite(-0.04, l + 0.04, hb - 0.12, hb + 0.08, -0.15, 0.05, K.uni, ton('#7c8185'), 'ahbr');
    if (niv > 1 && an > 2.5 && p > 2.5 && r() < 0.4) N.boite(an / 2 - 0.6, an / 2 + 0.6, hb, hb + 0.3, -p / 2 - 0.6, -p / 2 + 0.6, K.uni, ton('#e7e9ea'), 'ahgdr'); // coupole
  }
}

// ---------- Immeuble à appartements, école, bureaux ----------
export function immeuble(M, L, D, S, niv, { n, bas, pub, rez = null, tv = NUL }) {
  const r = S.r, he = pub ? 3.5 : 2.9, sol = 0.25, H = sol + he * n + 0.5, V = { ...S, linteau: pub && r() < 0.5 ? 'pierre' : '', battants: null, creux: 0.14, imposte: pub };
  const balcon = !pub && n > 2 && r() < 0.75, bt = ton(un(r, ['#d9d8d2', '#c9cdd0', '#5a6066']));
  platToit(M, L, D, H, S);
  tour(M, L, D).forEach(([q, l], k) => {
    if (niv < 1) { lointain(q, l, H, he, S); return; }
    const c = Math.max(1, Math.round(l / (pub ? 2.7 : 3.1))), B = [];
    for (let e = 0; e < n; e++) for (const b of rang(l, c, pub ? 1.7 : 1.5, sol + he * e + 0.85, sol + he * e + 2.45, sol + he * e)) if (!(rez && !k && !e)) B.push({ ...b, e, volet: pub || r() > 0.2 ? 0 : r() });
    if (!k) { if (rez) B.push(rez); else { const b = B[c >> 1], m = (b.a0 + b.a1) / 2; Object.assign(b, { g: 'p', y0: sol, y1: sol + 2.6, a0: m - 0.8, a1: m + 0.8 }); } }
    if (balcon && k % 2 === 0 && !(k ? tv.r : tv.v)) B.forEach((b, i) => {
      if (!b.e || (i % c) % 2 !== k / 2 || (rez && !k && b.e === 1)) return;
      Object.assign(b, { y0: sol + he * b.e + 0.05, seuil: false, plein: true, a0: b.a0 - 0.3, a1: b.a1 + 0.3, k: 3 });
      const x0 = b.a0 - 0.35, x1 = b.a1 + 0.35, y = b.y0 - 0.02;
      q.boite(x0, x1, y - 0.2, y, 0, 1.25, K.beton, ton('#d8d5cd'), 'ahbgd');
      if (niv > 1) { q.boite(x0, x1, y, y + 1, 1.17, 1.22, K.uni, bt, 'ahr'); for (const p of [x0, x1 - 0.05]) q.boite(p, p + 0.05, y, y + 1, 0, 1.2, K.uni, bt, 'hgd'); } else q.plan(x0, x1, y, y + 1, 1.22, K.uni, bt);
    });
    mur(q, l, 0, H, B, V, niv, sol, bas);
    if (!(rez && !k)) q.boite(0, l, bas, 0.5, 0, 0.04, K.pierre, S.soubT, 'ah'); else q.plan(0, l, bas, 0.02, 0.01, K.pierre, S.soubT);
    if (niv > 1 && !pub) for (let e = 1; e < n; e++) q.boite(0, l, sol + he * e - 0.18, sol + he * e, 0, 0.025, K.beton, ton('#cfcbc1'), 'ahb');
  });
  if (niv < 1) return H;
  acrotere(M, L, D, H + 0.06, '#80858a', niv);
  if (n > 2 && L > 9) M.boite(L * 0.4, L * 0.4 + 3, H, H + 2.2, -D * 0.6 - 1.5, -D * 0.6 + 1.5, S.mur, S.murT, 'ahgdr');
  if (niv > 1) for (let i = 0; i < 3; i++) { const a = L * (0.15 + 0.3 * i), e = -D * (0.25 + 0.4 * r()); M.boite(a, a + 0.7, H, H + 0.6, e, e + 0.7, K.uni, ton('#b7bcc0'), 'ahgdr'); }
  return H;
}
