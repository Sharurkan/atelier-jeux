// Les 40 800 bâtiments réels de la ligne, à leurs vraies dimensions et tournés vers leur vraie rue (outils/batiments.mjs) :
// choix du type, puis découpe en tranches le long de la voie. Les tranches proches sont détaillées (maisons.js, jardins.js),
// les lointaines simples ; elles se construisent un peu à chaque image. Décor tiré d'une graine par bâtiment : le même à chaque partie.
import { THREE } from '@kit/three.js';
import { COUCHE as K, Ecrivain, Mur } from './facades.js';
import { alea, style, logement, immeuble, hall, grange, garage, serre, eglise } from './maisons.js';
import { jardin, devant } from './jardins.js';
import { plancher } from './sol.js';
import { noter } from './tags.js';

const TY = { maison: 0, rangee: 1, appart: 2, ferme: 3, usine: 4, commerce: 5, eglise: 6, public: 7, garage: 8, serre: 9, grange: 10, inconnu: 11, chapelle: 12, station: 13 };
// matières de toit et leur couleur moyenne : la photo aérienne choisit la plus proche, puis la teinte
const TUILE = [K.tuile, [168, 122, 99]], VIEILLE = [K.tuileVieille, [120, 111, 89]], ARDOISE = [K.ardoise, [100, 98, 93]], BITUME = [K.toiture, [67, 63, 57]], TOLE = [K.bardage, [143, 143, 143]];
const PRES = 60, LOIN = 120; // m : longueur des tranches proches et lointaines

// boutique(i) : devanture du bâtiment i (commerces.js) ou null ; signe(liste) : maillage des enseignes d'une tranche
export function createBatiments({ scene, track, line, infos: I, toits = null, mat, sol, passe, occupe, pave = () => 0, places = new Map(), dansBat = () => -1, creuse = () => false, boutique = () => null, signe, low = false, portee = 2700 }) {
  const B = line.arr.buildings, NB = B.length / 8, lat = new Float32Array(NB), L0 = { u: 0, lat: 0, d: 0 };
  for (let i = 0; i < NB; i++) { track.locate(B[i * 8 + 1], B[i * 8 + 2], L0); lat[i] = L0.lat; }
  // écart à la voie (m) : détail complet, puis moyen, puis lointain ; AVANT : longueur détaillée devant la cabine
  const PLEIN = low ? 26 : 95, MOYEN = low ? 60 : 230, AVANT = low ? 200 : 560, fin = B[(NB - 1) * 8];
  const premier = (v) => { let lo = 0, hi = NB; while (lo < hi) { const m = (lo + hi) >> 1; if (B[m * 8] < v) lo = m + 1; else hi = m; } return lo; };
  const mm = [0, 0];
  function reel(i, S) { // vraie couleur du toit (outils/toits.mjs)
    const v = toits ? toits[i] : 0, R = (v >> 11) << 3, V = ((v >> 5) & 63) << 2, A = (v & 31) << 3, m = (R + V + A) / 3;
    if (!v || V > R * 1.06) return S; // inconnu, ou caché par un arbre
    const teinte = ([c, b]) => [c, [R, V, A].map((q, k) => Math.round(255 * Math.max(0.42, Math.min(1, (R / A > 1.28 ? 0.74 : 0.84) * (0.2 + 0.8 * q / b[k])))))];
    [S.toit, S.toitT] = teinte(R / A > 1.28 ? TUILE : R / A > 1.1 ? VIEILLE : ARDOISE);
    [S.plat, S.platT] = teinte(m > 105 ? TOLE : BITUME);
    return S;
  }
  let moi = -1; // bâtiment en cours
  const libre = (x, z) => sol.distVoie(x, z) > 4.2 && !occupe(x, z) && dansBat(x, z, 0.15, moi) < 0;

  const proche = (i) => Math.abs(lat[i]) < 140; // voitures dessinées près de la voie seulement
  // un tag sur un mur tourné vers la voie
  function taguer(i, M, L, D, H) {
    const h = alea(i * 53 + 9);
    if (h() > (H > 5 ? 0.6 : 0.4)) return;
    let m = null;
    for (const [q, l] of [[M, L], [M.droite(L), D], [M.arriere(L, D), L], [M.gauche(D), D]]) {
      const a = q.P(l / 2, 0, 0.1), b = q.P(l / 2, 0, 1.6);
      if (l > 2.6 && (!m || sol.distVoie(b[0], b[2]) < m.d) && sol.distVoie(b[0], b[2]) < sol.distVoie(a[0], a[2]) - 0.8 && dansBat(b[0], b[2], 0, i) < 0) m = { q, l, d: sol.distVoie(b[0], b[2]) };
    }
    if (!m || m.d > 45) return;
    const T = h() < 0.4 && m.l > 9 ? 2 : 1;
    for (let k = 0; k < T; k++) {
      const w = Math.min(m.l * 0.8, 1.8 + h() * 2.6), p = m.q.P(T > 1 ? Math.min(m.l - w / 2, Math.max(w / 2, m.l * (k ? 0.75 : 0.25) + (h() - 0.5) * 2)) : w / 2 + h() * (m.l - w), 0.25 + h() * 0.5, 0.07);
      noter(i * 4 + k, { x: p[0], y: p[1], z: p[2], nx: m.q.nx, nz: m.q.nz, w, h: w * 0.8, k: Math.floor(h() * 64) });
    }
  }
  function construire(E, i, niv) {
    const o = i * 8, x = B[o + 1], z = B[o + 2], w = B[o + 3], d = B[o + 4], an = B[o + 5], hh = B[o + 6], kind = Math.floor(B[o + 7]);
    const type = I[o], niveaux = I[o + 1], cap = (I[o + 2] / 256) * 6.28319, fl = I[o + 3], prof = I[o + 4] / 5, recul = I[o + 5] / 5, ag = (I[o + 6] >> 4) / 2, ad = (I[o + 6] & 15) / 2;
    moi = i;
    const tv = { g: !!(fl & 16), d: !!(fl & 32), r: !!(fl & 64), v: !!(fl & 128) };
    const r = alea(i * 7 + 3), c = Math.cos(an), s = Math.sin(an), fx = Math.sin(cap), fz = Math.cos(cap), p = fx * c + fz * s, q = -fx * s + fz * c;
    let nx, nz, L, D; // façade : le côté de l'emprise tourné vers la rue
    if (Math.abs(p) > Math.abs(q)) { const k = Math.sign(p); nx = c * k; nz = s * k; L = d; D = w; } else { const k = Math.sign(q); nx = -s * k; nz = c * k; L = w; D = d; }
    sol.sous(x, z, w, d, an, mm);
    const y = plancher(mm), bas = Math.min(-0.05, mm[0] - y - 0.35), M = new Mur(E, x + (nx * D - nz * L) / 2, z + (nz * D + nx * L) / 2, nx, nz, y);
    const mg = !!(fl & 1), md = !!(fl & 2), rue = !!(fl & 8), aire = w * d, shop = boutique(i), S = (g) => reel(i, style(r, g));
    const rez = shop && niv > 0 ? shop.baie(L) : null, pose = (haut) => { if (rez) shop.poser(E, M, rez, niv, { recul: rue ? recul : 2, larg: L, sol: (x, z, nu) => sol.hauteur(x, z) + (nu ? 0 : pave(x, z)), posable: (x, z) => sol.distVoie(x, z) > 3 && dansBat(x, z, 0, i) < 0 && !creuse(x, z), pave, libre, haut }); };
    if (type === TY.eglise || type === TY.chapelle) return eglise(M, L, D, S('maitre'), niv, { H: hh, bas, chapelle: type === TY.chapelle });
    if (type === TY.serre) return serre(M, L, D, niv, { bas });
    if (type === TY.grange) { if (niv && Math.abs(lat[i]) < 70) taguer(i, M, L, D, 4); return grange(M, L, D, S('fermette'), niv, { bas, tv }); }
    if (niv && Math.abs(lat[i]) < 70 && (type === TY.garage || type === TY.usine || kind === 2)) taguer(i, M, L, D, hh);
    if (type === TY.garage && aire < 90 && !shop) return garage(M, L, D, S('ouvriere'), niv, { bas, rue: rue && L > 2.3, tv });
    if (type === TY.usine || type === TY.commerce || type === TY.station || kind === 2 || (aire > 520 && type !== TY.appart && type !== TY.public && type !== TY.ferme)) {
      const commerce = type === TY.commerce || type === TY.station || !!shop, H = Math.max(Math.min(4.2, 1.6 + Math.min(w, d)), Math.min(commerce ? 6.5 : 14, hh, 1 + Math.min(w, d))); // un petit local n'est pas une tour
      if (!(commerce && aire < 220)) { hall(M, L, D, S('ouvriere'), niv, { H, bas, commerce, rez }); pose(H); return H; }
    }
    if (type === TY.appart || type === TY.public || (hh > 10.2 && aire > 170) || (aire > 300 && type !== TY.ferme)) {
      const pub = type === TY.public, n = Math.max(1, niveaux || (pub ? Math.min(3, Math.round(hh / 4.4)) : Math.max(2, Math.min(8, Math.round((hh - 1) / 3.1)))));
      const h = immeuble(M, L, D, S('ouvriere'), niv, { n, bas, pub, rez, tv });
      pose();
      return h;
    }
    const seul = !mg && !md, haute = hh > 9.4 || niveaux > 2;
    const genre = type === TY.ferme ? 'fermette' : seul && recul > 3.2 && aire > 62 && !shop ? (r() < 0.16 ? 'fermette' : 'pavillon') : haute || (L > 5.4 && r() < 0.13 && !seul) ? 'maitre' : 'ouvriere';
    const n = niveaux ? Math.min(5, niveaux) : haute ? 3 : genre === 'maitre' ? (r() < 0.6 ? 3 : 2) : genre === 'pavillon' ? (aire > 130 || r() < 0.4 ? 1 : 2) : genre === 'fermette' ? (r() < 0.6 ? 1 : 2) : aire < 38 ? 1 : 2;
    // longue emprise mitoyenne : plusieurs logements côte à côte, souvent jumeaux (corons)
    const k = !rez && genre !== 'pavillon' && genre !== 'fermette' && L > 10.2 ? Math.max(2, Math.round(L / 5.7)) : 1, l = L / k, jumeaux = type === TY.rangee || r() < 0.55;
    const S0 = S(genre === 'ouvriere' && r() < 0.04 ? 'cube' : genre);
    let haut = 0;
    for (let j = 0; j < k; j++) {
      const X = j ? S(genre) : S0; // toujours tiré : même suite de nombres à tous les niveaux de détail
      const V = !j || !jumeaux ? X : r() < 0.4 ? { ...S0, porte: X.porte, chassis: X.chassis } : S0;
      const N = k > 1 ? M.decale(j * l, 0) : M, G = j > 0 || mg, R = j < k - 1 || md;
      haut = Math.max(haut, logement(N, l, D, { ...V, r: alea(i * 31 + j) }, niv, { mg: G, md: R, bas, n, rez, auto: rue && recul < 30, tv: { g: tv.g || j > 0, d: tv.d || j < k - 1, r: tv.r, v: tv.v } }));
      if (niv > 0 && prof > 2.6 && Math.abs(lat[i]) < PLEIN * 1.4) jardin(E, N.arriere(l, D), l, prof, alea(i * 37 + j), niv, sol.hauteur, libre, !G);
    }
    pose();
    if (niv > 0 && !rez && rue && recul > 2.2 && recul < 26) {
      const v = devant(E, M, L, recul, alea(i * 41), niv, sol.hauteur, (x, z) => libre(x, z) && !pave(x, z), ag, ad);
      if (v && proche(i) && sol.distVoie(v[0], v[2]) > 8) places.set(i, [v[0], v[2], Math.atan2(-nz, nx) + (r() < 0.5 ? Math.PI : 0), r(), r(), 0.06]);
    }
    return haut;
  }

  // ---------- Tranches ----------
  const E0 = new Ecrivain(120000), E1 = new Ecrivain(60000), hauts = new Float32Array(NB), loin = new Map(), pres = new Map();
  const maille = (E, ombre) => { const g = E.geometrie(); if (!g) return null; const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = ombre; m.visible = false; scene.add(m); return m; };
  function* tranche(E, u0, u1, detail) {
    E.vide();
    E.signes = detail ? [] : null;
    for (let i = premier(u0), n = premier(u1); i < n; i++) {
      if (passe[i]) continue;
      const a = Math.abs(lat[i]);
      if (low && a > 230 && i % 2 && B[i * 8 + 3] * B[i * 8 + 4] < 260) continue; // tablette : une petite maison lointaine sur deux
      hauts[i] = construire(E, i, !detail ? 0 : a < PLEIN ? 2 : a < MOYEN ? 1 : 0);
      yield;
    }
  }
  let cours = null; // tranche en construction
  const demarre = (k, detail) => { const T = detail ? PRES : LOIN, E = detail ? E0 : E1; cours = { it: tranche(E, k * T, (k + 1) * T, detail), E, k, detail }; };
  function avance(ms) {
    const t = performance.now();
    do if (cours.it.next().done) {
      const { E, detail, k } = cours, m = maille(E, detail && !low), s = E.signes?.length && m ? signe(E.signes) : null;
      if (s) { s.matrixAutoUpdate = false; m.add(s); }
      (detail ? pres : loin).set(k, { m });
      cours = null;
      return;
    } while (performance.now() - t < ms);
  }
  const jette = (c, k) => { const t = c.get(k); if (t.m) { scene.remove(t.m); t.m.geometry.dispose(); for (const s of t.m.children) { s.geometry.dispose(); s.material.map.dispose(); s.material.dispose(); } } c.delete(k); };
  let der = -1e9;
  function update(camU) { // à chaque image
    const saut = Math.abs(camU - der) > 400;
    der = camU;
    const a0 = Math.max(0, Math.floor((camU - 130) / PRES)), a1 = Math.floor((camU + AVANT) / PRES), b0 = Math.max(0, Math.floor((camU - 200) / LOIN)), b1 = Math.floor(Math.min(fin, camU + portee) / LOIN);
    for (const k of pres.keys()) if (k < a0 - 1 || k > a1 + 3) jette(pres, k);
    for (const i of places.keys()) if (B[i * 8] < camU - 220 || B[i * 8] > camU + AVANT + 200) places.delete(i);
    for (const k of loin.keys()) if (k < b0 - 1 || k > b1 + 2) jette(loin, k);
    if (cours && saut) cours = null;
    const suivante = () => {
      for (let k = a0; k <= a1 + 1; k++) if (!pres.has(k)) { demarre(k, true); return true; }
      for (let k = b0; k <= b1; k++) if (!loin.has(k)) { demarre(k, false); return true; }
      return false;
    };
    if (saut) while (cours || suivante()) avance(1e9); else if (cours || suivante()) avance(low ? 2.5 : 3.5);
    // une tranche lointaine s'efface quand ses deux moitiés détaillées sont prêtes
    for (const [k, t] of loin) { const on = pres.has(2 * k) && pres.has(2 * k + 1) && 2 * k + 1 <= a1 + 1; if (t.m) t.m.visible = !on && k >= b0; }
    for (const [k, p] of pres) { const l = loin.get(k >> 1); if (p.m) p.m.visible = !l?.m?.visible; }
  }
  // l'arrière du train : les tranches derrière la cabine restent détaillées une centaine de mètres
  return { update, hauts, lat, places, pres, loin, boutique, passe, pret: (u) => [-1, 0, 1, 2, 3].every((k) => Math.floor(u / PRES) + k < 0 || pres.has(Math.floor(u / PRES) + k) || (Math.floor(u / PRES) + k) * PRES > fin), etat: () => ({ pres: pres.size, loin: loin.size, ktris: Math.round([...pres.values(), ...loin.values()].reduce((s, t) => s + (t.m?.visible ? t.m.geometry.index.count / 3 : 0), 0) / 1000) }) };
}
