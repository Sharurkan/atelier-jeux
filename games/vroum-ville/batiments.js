// Bâtiments de la ville : chaque entrée de town.buildings ({x, z, w, d, h, kind, face, portes, enseigne}) devient une vraie
// maison, un immeuble, un magasin ou un bâtiment public. L'emprise au sol ne change pas : les collisions restent justes.
// Regroupés par carrés de 90 m, en deux niveaux de détail (de près : fenêtres creusées ; de loin : à plat).
import { THREE } from '@kit/three.js';
import { COUCHE as K, Ecrivain, Mur, ton, matiereFacades } from './matieres.js';
import { alea, un, baies, toit, style, logement, immeuble, PIERRE } from './maisons.js';

const ETAL = { pain: 0, pharmacie: 1, epicerie: 2, mode: 3, coiffeur: 4, cafe: 5, fleurs: 6, bureau: 7 };
// nom, intérieur vu par la vitrine, fond, texte
export const COMMERCES = [
  ['BOULANGERIE', 'pain', '#6d4323', '#f7e6c4'], ['PHARMACIE', 'pharmacie', '#0c8a3e', '#ffffff'], ['ÉPICERIE', 'epicerie', '#c94f1d', '#ffffff'],
  ['VÊTEMENTS', 'mode', '#26406b', '#ffffff'], ['COIFFEUR', 'coiffeur', '#7a2464', '#ffffff'], ['CAFÉ', 'cafe', '#3a2a1e', '#f0dfbf'],
  ['FLEURS', 'fleurs', '#2f6a3c', '#ffffff'], ['LIBRAIRIE', 'epicerie', '#a3231f', '#ffffff'], ['JOUETS', 'mode', '#d99a12', '#20242a'], ['CRÈMERIE', 'pain', '#2f7fa8', '#ffffff'],
];

const etages = (b) => Math.max(1, Math.round((b.h - 0.4) / 3.2));
const graine = (b) => Math.round(b.x * 13.7 + b.z * 91.3 + 5000);

// mur de façade : origine en bas à gauche quand on le regarde
function facade(E, b) {
  const nx = Math.round(Math.sin(b.face)), nz = Math.round(Math.cos(b.face)), L = nx ? b.d : b.w, D = nx ? b.w : b.d;
  return { M: new Mur(E, b.x + (nx * D) / 2 - (nz * L) / 2, b.z + (nz * D) / 2 + (nx * L) / 2, nx, nz), L, D, sens: nz ? nz : -nx };
}

// ---------- Devanture : vitrines avec intérieur, porte vitrée, store rayé ----------
function devanture(M, b, niv, [, etal, fond], r) {
  const e = niv > 1 ? -0.16 : 0.02, h = b.y1, al = 0.45, c = ton(un(r, ['#2e3236', '#e4e2da', '#4a2d1b', '#23303f'])), i = ETAL[etal], g = Math.floor(r() * 255), pw = 1.05;
  if (niv > 1) {
    M.pan([b.a0, b.y0, 0], [b.a0, b.y0, e], [b.a0, h, e], [b.a0, h, 0], K.uni, c, 0.8, 0.6);
    M.pan([b.a1, b.y0, e], [b.a1, b.y0, 0], [b.a1, h, 0], [b.a1, h, e], K.uni, c, 0.8, 0.6);
    M.pan([b.a0, h, e], [b.a1, h, e], [b.a1, h, 0], [b.a0, h, 0], K.uni, c, 0.4, 0.4);
  }
  const px = r() < 0.5 ? b.a0 + 0.05 : b.a1 - pw - 0.05;
  const vitre = (x0, x1) => {
    if (x1 - x0 < 0.4) return;
    const n = Math.max(1, Math.round((x1 - x0) / 2)), w = (x1 - x0) / n;
    M.plan(x0, x1, b.y0, al, e + 0.05, K.planches, c, 0.7, 1);
    M.boite(x0, x1, al, al + 0.07, e, e + 0.1, K.uni, c, 'ah');
    M.plan(x0, x1, h - 0.1, h, e + 0.05, K.uni, c);
    for (let k = 0; k < n; k++) { M.vitre(x0 + k * w, x0 + (k + 1) * w, al, h - 0.1, e + 0.02, b.y0, g, i, b.a0, b.a1); if (k) M.boite(x0 + k * w - 0.035, x0 + k * w + 0.035, al, h - 0.1, e, e + 0.07, K.uni, c, 'agd'); }
    for (const x of [x0, x1]) M.boite(x - 0.04, x + 0.04, b.y0, h, e, e + 0.08, K.uni, c, 'agd');
  };
  vitre(b.a0, px); vitre(px + pw, b.a1);
  M.plan(px, px + pw, b.y0, h, e + 0.012, K.uni, c);
  M.vitre(px + 0.1, px + pw - 0.1, 0.25, 2.15, e + 0.02, b.y0, g, i, b.a0, b.a1);
  M.vitre(px + 0.06, px + pw - 0.06, 2.26, h - 0.08, e + 0.02, b.y0, g, i, b.a0, b.a1);
  M.boite(px + pw - 0.16, px + pw - 0.12, 0.9, 1.4, e + 0.02, e + 0.09, K.uni, ton('#c9ccce'), 'agd');
  // store
  const f = ton(fond), y1 = h + 0.02, y0 = h - 0.45, d = 1.35, L = b.a1 - b.a0, n = Math.max(5, Math.round(L / 0.5));
  for (let k = 0; k < n; k++) {
    const p = b.a0 + (L * k) / n, q = b.a0 + (L * (k + 1)) / n, t = k % 2 ? f : ton('#f2efe6');
    M.pan([p, y0, d], [q, y0, d], [q, y1, 0.13], [p, y1, 0.13], K.uni, t); M.pan([q, y0, d], [p, y0, d], [p, y1, 0.13], [q, y1, 0.13], K.uni, t, 0.55, 0.55); M.plan(p, q, y0 - 0.2, y0, d, K.uni, t);
  }
}

// grande porte sectionnelle (pompiers, garage, entrepôt), à hublots
function porteAtelier(M, b, S, niv) {
  const c = ton(S.garage), e = niv > 1 ? -0.18 : 0.012, n = 5, p = (b.y1 - b.y0) / n, l = b.a1 - b.a0, m = Math.max(3, Math.round(l / 1.1));
  if (niv > 1) {
    M.pan([b.a0, b.y0, 0], [b.a0, b.y0, e], [b.a0, b.y1, e], [b.a0, b.y1, 0], S.mur, S.murT, 0.7, 0.6);
    M.pan([b.a1, b.y0, e], [b.a1, b.y0, 0], [b.a1, b.y1, 0], [b.a1, b.y1, e], S.mur, S.murT, 0.7, 0.6);
    M.pan([b.a0, b.y1, e], [b.a1, b.y1, e], [b.a1, b.y1, 0], [b.a0, b.y1, 0], S.mur, S.murT, 0.4, 0.4);
  }
  for (let i = 0; i < n; i++) {
    const y = b.y0 + p * i;
    M.plan(b.a0, b.a1, y, y + p - 0.03, e + 0.012, K.uni, c, 0.9, 1);
    M.plan(b.a0, b.a1, y + p - 0.03, y + p, e, K.uni, ton('#6f7274'));
    if (i === 2) for (let k = 0; k < m; k++) M.vitre(b.a0 + (l * (k + 0.18)) / m, b.a0 + (l * (k + 0.82)) / m, y + p * 0.2, y + p * 0.75, e + 0.025, y - 1, (k * 31) & 255);
  }
  const j = ton('#c9ccce'); // encadrement
  M.boite(b.a0 - 0.14, b.a0, b.y0, b.y1 + 0.14, 0, 0.05, K.uni, j, 'agd'); M.boite(b.a1, b.a1 + 0.14, b.y0, b.y1 + 0.14, 0, 0.05, K.uni, j, 'agd'); M.boite(b.a0, b.a1, b.y1, b.y1 + 0.14, 0, 0.05, K.uni, j, 'ahb');
}
// entrée vitrée sous auvent
function entree(M, b, niv, t) {
  const r = 91;
  M.boite(b.a0 - 0.1, b.a1 + 0.1, b.y0, b.y1 + 0.1, 0, 0.06, K.uni, ton('#3a3f44'), 'ahgd');
  const n = Math.max(2, Math.round((b.a1 - b.a0) / 1.1)), w = (b.a1 - b.a0) / n;
  for (let i = 0; i < n; i++) M.vitre(b.a0 + i * w + 0.04, b.a0 + (i + 1) * w - 0.04, b.y0 + 0.05, b.y1, 0.07, 0, r, ETAL.bureau, b.a0, b.a1);
  M.boite(b.a0 - 0.5, b.a1 + 0.5, b.y1 + 0.16, b.y1 + 0.34, 0, 1.3, K.uni, ton(t), niv > 1 ? 'ahbgd' : 'ahb');
}

// ---------- Bâtiment public ou d'activité ----------
// o : mur, murT, chassis, garage, pente (matière du toit), bande (couleur), fenetres (false : aucune), soub, larg, haut
function edifice(E, b, niv, o) {
  const { M, L, D, sens } = facade(E, b), r = alea(graine(b)), n = etages(b), he = (b.h - 0.4) / n;
  const S = { r, mur: o.mur, murT: ton(o.murT), chassis: o.chassis || '#f2f2ee', porte: '#3b4a5c', garage: o.garage || '#ecece8', linteau: o.linteau || '', appui: PIERRE, creux: 0.16, volet: '#e9e9e5', corniche: o.corniche || '#efede6', gouttiere: '#9aa0a4', toit: o.pente, toitT: ton(o.penteT || '#ffffff'), imposte: !!o.imposte, porteVitree: true, soubT: ton('#7b8188') };
  const grandes = (b.portes || []).map((p) => { const c = L / 2 + sens * p.off; return { a0: c - p.w / 2, a1: c + p.w / 2, y0: 0.04, y1: p.h, t: p.verre ? 'v' : p.w >= 5 ? 'a' : 'p' }; });
  const ens = b.enseigne ? { a0: L / 2 - b.enseigne.w / 2 - 0.3, a1: L / 2 + b.enseigne.w / 2 + 0.3, y0: b.enseigne.y - b.enseigne.h / 2 - 0.15, y1: b.enseigne.y + b.enseigne.h / 2 + 0.15 } : null;
  const touche = (p, q) => p && p.a0 < q.a1 + 0.35 && p.a1 > q.a0 - 0.35 && p.y0 < q.y1 + 0.2 && p.y1 > q.y0 - 0.2;
  const T = [[M, L], [M.droite(L), D], [M.arriere(L, D), L], [M.gauche(D), D]];
  T.forEach(([q, l], k) => {
    const F = [], pas = o.pas || 2.9, c = Math.max(1, Math.round(l / pas)), lf = Math.min(o.larg || 1.5, (l / c) * 0.62);
    if (o.fenetres !== false) for (let e = 0; e < n; e++) for (let i = 0; i < c; i++) {
      const x = (l * (i + 0.5)) / c, f = { a0: x - lf / 2, a1: x + lf / 2, y0: he * e + 1.05, y1: Math.min(he * e + (o.haut || 2.65), b.h - 0.6), g: 'f', sol: he * e };
      if (!k && (touche(ens, f) || grandes.some((p) => touche(p, f)))) continue;
      F.push(f);
    }
    const trous = k ? [] : grandes.filter((p) => p.t !== 'v');
    q.perce(0, l, 0, b.h, niv > 1 ? [...F, ...trous] : trous, S.mur, S.murT, 0.75);
    baies(q, F, S, niv, 0);
    if (!k) for (const p of grandes) { if (p.t === 'a') porteAtelier(q, p, S, niv); else if (p.t === 'v') entree(q, p, niv, o.bande || '#5a6066'); else baies(q, [{ ...p, g: 'p' }], S, niv, 0, 0); }
    // soubassement, coupé aux portes
    let a = 0;
    for (const p of [...(k ? [] : grandes)].sort((u, v) => u.a0 - v.a0)) { q.boite(a, p.a0 - 0.15, 0, 0.7, 0, 0.05, o.soub ?? K.pierre, S.soubT, 'ahgd'); a = p.a1 + 0.15; }
    q.boite(a, l, 0, 0.7, 0, 0.05, o.soub ?? K.pierre, S.soubT, 'ahgd');
    if (o.bande && !o.pente) q.boite(-0.06, l + 0.06, b.h - 0.55, b.h + 0.25, -0.2, 0.07, K.uni, ton(o.bande), 'ahbr');
    else if (!o.pente) q.boite(-0.06, l + 0.06, b.h - 0.2, b.h + 0.2, -0.2, 0.07, K.uni, ton('#80858a'), 'ahbr');
    if (o.cordon) for (let e = 1; e < n; e++) q.boite(0, l, he * e - 0.02, he * e + 0.16, 0, 0.06, K.pierre, ton('#d8d4c8'), 'ahb');
  });
  if (o.pente) { // le faîte suit le grand côté
    const long = L >= D, q = long ? M : T[1][0], l = long ? L : D, d = long ? D : L;
    toit(q, l, d, b.h, Math.min(d * 0.36, 5), S, niv, { ov: 0.5, g: 0.35, croupe: o.croupe ? d * 0.4 : 0 });
  } else {
    M.pan([0, b.h, 0], [L, b.h, 0], [L, b.h, -D], [0, b.h, -D], K.toiture, ton('#c9c6bf'));
    if (niv > 1) for (let i = 0; i < 3; i++) { const a = L * (0.18 + 0.27 * i), e = -D * (0.3 + 0.35 * r()); M.boite(a, a + 1.5, b.h, b.h + 0.9, e, e + 1.2, K.uni, ton('#b7bcc0'), 'ahgdr'); }
  }
}

const EDIFICES = {
  caserne: { mur: K.rouge, murT: '#ffffff', garage: '#c3261f', bande: '#a81f1a', cordon: true },
  police: { mur: K.enduit, murT: '#e9ecef', bande: '#1f4a9c', chassis: '#2c3e57' },
  entrepot: { mur: K.bardage, murT: '#c3cad0', garage: '#e6e7e6', bande: '#3a5f8a', fenetres: false, soub: K.beton },
  garage: { mur: K.brune, murT: '#ffffff', garage: '#f0f0ec', bande: '#d8741c', fenetres: false },
  mairie: { mur: K.enduit, murT: '#f1e9d6', pente: K.ardoise, linteau: 'cadre', cordon: true, imposte: true, croupe: true, larg: 1.35, haut: 2.75 },
  ecole: { mur: K.claire, murT: '#ffffff', pente: K.tuile, penteT: '#e8bba4', linteau: 'pierre', larg: 1.9, pas: 3 },
  ecoleBasse: { mur: K.claire, murT: '#ffffff', bande: '#2f6f9f', larg: 2.1, pas: 3 },
  magasin: { mur: K.bardage, murT: '#e3e3df', bande: '#c3261f', fenetres: false, soub: K.beton },
  gare: { mur: K.rose, murT: '#ffffff', pente: K.ardoise, linteau: 'pierre', cordon: true, imposte: true, larg: 1.3 },
  grange: { mur: K.planches, murT: '#8f4a3c', pente: K.tuileVieille, penteT: '#e3c9bb', fenetres: false, soub: K.beton },
  hangar: { mur: K.bardage, murT: '#a9584a', pente: K.bardage, penteT: '#b9bfc3', fenetres: false, soub: K.beton },
  boutique: { mur: K.enduit, murT: '#f1eee6', bande: '#c3261f', larg: 2 },
};

function batir(E, b, niv) {
  const r = alea(graine(b));
  if (b.kind === 'maison') {
    const { M, L, D } = facade(E, b);
    const S = style(r, un(r, ['pavillon', 'pavillon', 'fermette', 'maitre', 'ouvriere']));
    logement(M, L, D, S, niv, { mg: false, md: false, bas: 0, n: etages(b) });
    return;
  }
  if (b.kind === 'immeuble' || b.kind === 'commerce') {
    const { M, L, D } = facade(E, b), S = style(r, 'maitre');
    S.chassis = un(r, ['#f2f2ee', '#3a3d42', '#4a4e54']);
    const rez = b.kind === 'commerce' ? { a0: 0.45, a1: L - 0.45, y0: 0.04, y1: 2.85, g: 'b' } : null;
    immeuble(M, L, D, S, niv, { n: etages(b), bas: 0, pub: false, rez });
    if (rez) devanture(M, rez, niv, b.commerce, r);
    return;
  }
  edifice(E, b, niv, EDIFICES[b.kind === 'ecole' && b.roof === 'flat' ? 'ecoleBasse' : b.kind] || EDIFICES.police);
}

// hauteur des murs après construction (le toit, le chat, l'échelle et les flammes s'y posent)
export function hauteurMurs(b) {
  if (b.kind === 'immeuble' || b.kind === 'commerce') return 0.25 + 2.9 * etages(b) + 0.5;
  if (b.kind !== 'maison') return b.h;
  const r = alea(graine(b)), g = un(r, ['pavillon', 'pavillon', 'fermette', 'maitre', 'ouvriere']);
  return g === 'maitre' ? 0.6 + 3.35 * etages(b) : 0.35 + 2.85 * etages(b);
}

export function creerBatiments(scene, buildings, mat, { low = false } = {}) {
  const PAS = 90, blocs = new Map(), E = new Ecrivain(120000), m = matiereFacades(mat);
  for (const b of buildings) {
    const k = `${Math.floor(b.x / PAS)},${Math.floor(b.z / PAS)}`;
    if (!blocs.has(k)) blocs.set(k, []);
    blocs.get(k).push(b);
  }
  const L = [];
  for (const liste of blocs.values()) {
    const niveaux = [1, 2].map((niv) => {
      E.vide();
      for (const b of liste) batir(E, b, niv);
      const o = new THREE.Mesh(E.geometrie(), m);
      o.castShadow = o.receiveShadow = true;
      scene.add(o);
      return o;
    });
    const s = niveaux[0].geometry.boundingSphere;
    L.push({ niveaux, x: s.center.x, z: s.center.z, r: s.radius });
  }
  for (const b of buildings) b.h = hauteurMurs(b);
  const pres = low ? 22 : 75; // m entre la caméra et le bord du groupe
  return {
    suivre(c) {
      for (const g of L) {
        const fin = Math.hypot(c.x - g.x, c.z - g.z) - g.r < pres;
        g.niveaux[1].visible = fin;
        g.niveaux[0].visible = !fin;
      }
    },
  };
}
