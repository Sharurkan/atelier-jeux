// Devantures des commerces réels (OpenStreetMap, outils/commerces.mjs) : vitrines avec intérieur, stores, terrasses, enseignes.
// Le nom réel est écrit en lettres génériques, aucun logo.
import { THREE } from '@kit/three.js';
import { COUCHE as K, Mur, ton } from './facades.js';
import { alea, un } from './maisons.js';
import { boule, parasol } from './jardins.js';

// [fond, texte]
const PAR_NOM = [
  [/carrefour/i, '#f4f5f6', '#1c4e9d'], [/panos/i, '#6b1f2b', '#f6ead2'], [/relay/i, '#c8102e', '#ffffff'], [/monop/i, '#f3f3f1', '#b3202c'],
  [/starbucks/i, '#0c5a3c', '#ffffff'], [/domino/i, '#1b5f98', '#ffffff'], [/decathlon/i, '#2a50c8', '#ffffff'], [/ladbrokes/i, '#c41c20', '#ffffff'],
  [/beobank/i, '#e8eef4', '#12467f'], [/cph/i, '#0d5c48', '#ffffff'], [/dreamland/i, '#e4322e', '#ffe14d'], [/prink/i, '#f2c400', '#20242a'],
  [/epilia/i, '#efe9ee', '#7a2464'], [/lapperre/i, '#f4f4f4', '#cf2030'],
];
const PAR_TYPE = {
  pharmacy: ['#f4f7f4', '#0c8a3e'], bakery: ['#6d4323', '#f7e6c4'], butcher: ['#8c1b1e', '#ffffff'], florist: ['#2f6a3c', '#f3f0dc'],
  greengrocer: ['#4c7d2c', '#ffffff'], bank: ['#1a3560', '#ffffff'], fast_food: ['#b3271d', '#ffe9a8'], restaurant: ['#2b2320', '#e9c983'],
  cafe: ['#3a2a1e', '#f0dfbf'], pub: ['#23352b', '#e6cf8d'], bar: ['#23252b', '#e6cf8d'], kiosk: ['#c9201f', '#ffffff'],
  newsagent: ['#c9201f', '#ffffff'], hairdresser: ['#1e1f23', '#f1f1f1'], beauty: ['#dfcfd8', '#5c2348'], clothes: ['#e9e6df', '#26282c'],
  convenience: ['#1d7a43', '#ffffff'], supermarket: ['#1c4e9d', '#ffffff'], bicycle: ['#27536b', '#ffffff'],
};
const DIVERS = [['#24405c', '#ffffff'], ['#e6e2d6', '#2b2b2b'], ['#5d2a2e', '#f5ead4'], ['#30443a', '#f0ead2'], ['#e8c34a', '#1d1d1d'], ['#7a7f86', '#ffffff']];
function teintes(nom, type, i) {
  const n = PAR_NOM.find((p) => p[0].test(nom));
  return n ? [n[1], n[2]] : PAR_TYPE[type] || DIVERS[i % DIVERS.length];
}

const SERIF = /restaurant|cafe|pub|bar|bakery|florist/;

// Intérieur vu par la vitrine (case des couches etal1 et etal2 de facades.js) et allure de la devanture
const [PAIN, PHARMA, EPICERIE, MODE, COIFFEUR, CAFE, FLEURS, BUREAU] = [0, 1, 2, 3, 4, 5, 6, 7];
const GENRE = (t) => (/bakery|pastry|chocolate|deli/.test(t) ? { i: PAIN, store: 1, bois: 1 } : /pharmacy|medical|health|optician|hearing|perfum|cosmetic/.test(t) ? { i: PHARMA } : /cafe|pub|bar|restaurant|tea|ice_cream|fast_food/.test(t) ? { i: CAFE, store: 1, bois: !/fast/.test(t), table: 1 }
  : /florist|garden|agrarian|farm/.test(t) ? { i: FLEURS, store: 1, pots: 1 } : /greengrocer|butcher|seafood/.test(t) ? { i: EPICERIE, store: 1, caisses: /green/.test(t) } : /convenience|supermarket|kiosk|newsagent|alcohol|variety|general|department|pet|fuel|second|charity|toys|books|stationery/.test(t) ? { i: EPICERIE, affiches: 1 }
    : /clothes|shoes|jewel|gift|fashion|boutique|baby|interior|furniture|bed|art|houseware|window|bathroom|fireplace/.test(t) ? { i: MODE } : /hairdresser|beauty|tattoo|massage|piercing|pet_grooming/.test(t) ? { i: COIFFEUR } : { i: BUREAU });
const GRAND = /supermarket|department_store|doityourself|wholesale|trade|furniture|garden_centre|car$|car_repair|fuel/;

// data : assets/commerces.json ; sens : 0 aller, 1 retour. Rend boutique(i) → devanture du bâtiment i, ou null
export function createBoutiques(data, sens) {
  const par = new Map();
  data.liste.forEach(([nom, t, ...ids], k) => { if (ids[sens] >= 0) par.set(ids[sens], devanture(nom, data.types[t], k)); });
  return (i) => par.get(i) || null;
}

// chaises des terrasses, pour y asseoir des clients (passants.js) : { x, y, z, dx, dz (vers la table), pris (0..1) }
export const sieges = new Map();
const NOMS = { bakery: 'Boulangerie', butcher: 'Boucherie', pharmacy: 'Pharmacie', hairdresser: 'Coiffure', fast_food: 'Friterie', cafe: 'Café', pub: 'Café', bar: 'Bar', restaurant: 'Restaurant', florist: 'Fleurs', fuel: 'Station-service', car_repair: 'Garage', car: 'Automobiles', supermarket: 'Supermarché', convenience: 'Alimentation', beauty: 'Institut de beauté', vacant: 'À louer', kiosk: 'Librairie', newsagent: 'Librairie' };
function devanture(nom, type, k) {
  const G = GENRE(type), vide = type === 'vacant', grand = GRAND.test(type), [fond, texte] = vide ? ['#d8d6cf', '#b0261e'] : teintes(nom, type, k), r = alea(k * 13 + 5), texteEnseigne = nom || NOMS[type] || 'Magasin';
  const cadre = G.bois && r() < 0.6 ? un(r, ['#4a2d1b', '#2c3b30', '#5d2a2e', '#23303f']) : un(r, ['#2e3236', '#2e3236', '#d9dadb', '#8c9297', fond]);
  return {
    nom: texteEnseigne, type,
    // largeur prise dans la façade de longueur L
    baie(L) { const w = Math.min(L - 0.7, grand ? 16 : 7.5); return w < 2 ? null : { a0: (L - w) / 2, a1: (L + w) / 2, y0: 0.04, y1: grand ? 3 : 2.85, g: 'b' }; },
    poser(E, M, b, niv, { recul, sol, pave, libre, posable = libre, larg = b.a1 + 0.4, haut = 99 }) {
      const L = b.a1 - b.a0, e = niv > 1 ? -0.16 : 0.02, c = ton(cadre), f = ton(fond), t = ton(texte), h = b.y1, al = grand ? 0.1 : 0.42, R = alea(k * 17 + 1), bl = ton('#ffffff');
      if (niv > 1) { // épaisseur du mur
        M.pan([b.a0, b.y0, 0], [b.a0, b.y0, e], [b.a0, h, e], [b.a0, h, 0], K.uni, c, 0.8, 0.6); M.pan([b.a1, b.y0, e], [b.a1, b.y0, 0], [b.a1, h, 0], [b.a1, h, e], K.uni, c, 0.8, 0.6);
        M.pan([b.a0, h, e], [b.a1, h, e], [b.a1, h, 0], [b.a0, h, 0], K.uni, c, 0.4, 0.4); M.pan([b.a0, b.y0, 0], [b.a1, b.y0, 0], [b.a1, b.y0, e], [b.a0, b.y0, e], K.pierre, ton('#8b929a'));
      }
      const pw = grand ? 2 : 1, px = grand ? b.a0 + L / 2 - pw / 2 : k % 2 ? b.a0 + 0.08 : b.a1 - pw - 0.08; // porte
      const vitre = (x0, x1) => {
        const n = Math.max(1, Math.round((x1 - x0) / 1.9)), w = (x1 - x0) / n;
        M.plan(x0, x1, b.y0, al, e + 0.05, G.bois ? K.planches : K.uni, c, 0.7, 1); M.boite(x0, x1, al, al + 0.06, e, e + 0.09, K.uni, c, 'ah'); M.plan(x0, x1, h - 0.1, h, e + 0.05, K.uni, c);
        for (let i = 0; i < n; i++) {
          const a = x0 + i * w;
          if (vide) { M.plan(a, a + w, al, h - 0.1, e + 0.02, K.uni, ton(i % 2 ? '#c9cbc8' : '#bfc3c2')); if (!i) M.plan(a + w * 0.2, a + w * 0.8, 1.3, 1.75, e + 0.03, K.uni, ton('#e2b522')); } else M.vitre(a, a + w, al, h - 0.1, e + 0.02, b.y0, (k * 7) & 255, G.i, b.a0, b.a1);
          if (i) M.boite(a - 0.035, a + 0.035, al, h - 0.1, e, e + 0.07, K.uni, c, 'agd');
          if (G.affiches && niv > 1 && !vide) for (let j = 0; j < 3; j++) if (R() < 0.6) { const x = a + 0.15 + R() * (w - 0.8), y = al + 0.15 + R() * 1.1; M.plan(x, x + 0.5, y, y + 0.7, e + 0.03, K.uni, ton(un(R, ['#e2b522', '#c9302a', '#f4f4f0', '#f07d28', '#2f7fb8']))); M.plan(x + 0.08, x + 0.42, y + 0.35, y + 0.55, e + 0.034, K.uni, ton(un(R, ['#ffffff', '#1d1f22']))); }
        }
        M.boite(x0 - 0.03, x0 + 0.04, b.y0, h, e, e + 0.08, K.uni, c, 'agd'); M.boite(x1 - 0.04, x1 + 0.03, b.y0, h, e, e + 0.08, K.uni, c, 'agd');
      };
      if (px - b.a0 > 0.4) vitre(b.a0, px);
      if (b.a1 - px - pw > 0.4) vitre(px + pw, b.a1);
      for (let i = 0; i < (grand ? 2 : 1); i++) { const a = px + (i * pw) / (grand ? 2 : 1), w = pw / (grand ? 2 : 1); M.plan(a, a + w, b.y0, h, e + 0.012, K.uni, c); if (vide) M.plan(a + 0.1, a + w - 0.1, 0.25, 2.15, e + 0.02, K.uni, ton('#c3c6c4')); else M.vitre(a + 0.1, a + w - 0.1, 0.25, 2.15, e + 0.02, b.y0, (k * 7) & 255, G.i, b.a0, b.a1); M.vitre(a + 0.06, a + w - 0.06, 2.26, h - 0.08, e + 0.02, b.y0, (k * 7) & 255, G.i, b.a0, b.a1); }
      if (niv > 1) { M.boite(px + pw - 0.16, px + pw - 0.12, 0.9, 1.4, e + 0.02, e + 0.09, K.uni, ton('#c9ccce'), 'agd'); if (!vide) { M.plan(px + 0.3, px + 0.62, 1.35, 1.8, e + 0.03, K.uni, bl); for (let j = 0; j < 6; j++) M.plan(px + 0.34, px + 0.58, 1.4 + j * 0.06, 1.42 + j * 0.06, e + 0.034, K.uni, ton('#4a4e52')); } } // poignée, horaires
      // bandeau d'enseigne : caisson, lettres posées par la tranche (E.signes)
      const hs = grand ? 0.95 : 0.58, ys = Math.min(h + 0.1, haut - hs - 0.1), bx = grand ? Math.min(L, 9) : L, sx = b.a0 + (L - bx) / 2;
      M.boite(sx, sx + bx, ys, ys + hs, 0, 0.12, K.uni, f, 'ahbgd');
      const lw = Math.min(bx - 0.06, hs * 14);
      E.signes?.push({ M, a0: sx + (bx - lw) / 2, a1: sx + (bx + lw) / 2, y0: ys + 0.02, y1: ys + hs - 0.02, e: 0.13, nom: texteEnseigne, type, fond, texte });
      { // parvis pavé, de la façade jusque sous le bord de la chaussée, du parking ou du trottoir (ils passent par-dessus)
        const prof = recul > 9 ? 6 : Math.max(1.2, recul + 1.3), ne = Math.ceil(prof / 0.9), g = Math.max(-0.3, b.a0 - 3), d = Math.min(larg + 0.3, b.a1 + 3), na = Math.ceil((d - g) / 0.9), de = prof / ne, da = (d - g) / na;
        const S = (a, e) => { const p = M.P(a, 0, e); p[1] = sol(p[0], p[2], true) + 0.055; return p; };
        for (let i = 0; i < na; i++) for (let j = 0; j < ne; j++) { const a = g + i * da, e = j ? j * de : -0.05, a2 = a + da, e2 = (j + 1) * de, libre = [[a, e2], [a2, e2], [a, e], [a2, e], [(a + a2) / 2, (e + e2) / 2]].some(([x, y]) => { const m = M.P(x, 0, Math.max(y, 0.1)); return posable(m[0], m[2]); }); if (libre) E.face(S(a, e), S(a, e2), S(a2, e2), S(a2, e), [a / 2, e / 2, a / 2, e2 / 2, a2 / 2, e2 / 2, a2 / 2, e / 2], K.paves, ton('#8f8a80')); }
      }
      if (niv < 2) return;
      for (let a = sx + 0.6; a < sx + bx && !grand; a += 1.6) M.boite(a - 0.03, a + 0.03, ys + hs + 0.12, ys + hs + 0.17, 0, 0.42, K.uni, ton('#2b2d30'), 'ahbgd'); // spots
      // enseigne en drapeau
      const D = (y0, y1, e0, e1, q, g = 0, w = 0.05) => M.boite(sx + 0.12 - w, sx + 0.12 + w, y0, y1, e0, e1, K.uni, q, 'ahbgd', g), y = ys + hs + 0.15;
      if (type === 'pharmacy') { const v = ton('#17c35c'); D(y + 0.05, y + 1.05, 0.65, 0.98, v, 3); D(y + 0.385, y + 0.715, 0.32, 1.31, v, 3, 0.055); D(y + 0.5, y + 0.55, 0, 0.35, ton('#444444')); } else if (!grand && !vide && k % 3) { D(y, y + 0.62, 0.25, 0.87, f, 0, 0.06); D(y + 0.12, y + 0.5, 0.37, 0.75, t, 3, 0.065); D(y + 0.28, y + 0.32, 0, 0.26, ton('#333333')); }
      if (G.store && !vide && L < 9) { // store banne rayé
        const d = 1.25, y1 = h + 0.04, y0 = h - 0.42, n = Math.max(4, Math.round(L / 0.45)), uni = R() < 0.4;
        for (let i = 0; i < n; i++) { const p = b.a0 + (L * i) / n, q = b.a0 + (L * (i + 1)) / n, g = uni || i % 2 ? f : ton('#f2efe6'); M.pan([p, y0, d], [q, y0, d], [q, y1, 0.13], [p, y1, 0.13], K.uni, g); M.pan([q, y0, d], [p, y0, d], [p, y1, 0.13], [q, y1, 0.13], K.uni, g, 0.5, 0.5); M.plan(p, q, y0 - 0.2, y0, d, K.uni, g); }
      }
      // sur le trottoir : terrasse, pots, cageots, chevalet
      const pied = (a, q) => { const p = M.P(a, 0, q); return libre(p[0], p[2]) || q < recul - 0.6 ? new Mur(E, p[0], p[2], M.nx, M.nz, sol(p[0], p[2]) + (pave(p[0], p[2]) ? 0.005 : 0.06)) : null; };
      const bloc = (a, q, l, d, hh, g, y = 0, m = K.uni) => pied(a, q)?.boite(-l / 2, l / 2, y, y + hh, -d / 2, d / 2, m, g, y ? 'ahgdrb' : 'ahgdr');
      if (vide) return;
      if (G.table && recul > 2.2) {
        const g = ton(un(R, ['#3b3f44', '#8a6a48', '#b33a30', '#e6e4dc'])), rangs = recul > 4.4 ? 2 : 1, ab = recul > 3.4 && R() < 0.7 ? ton(un(R, ['#8f2a26', '#e6ddc6', '#2f5a44', '#c4772b'])) : null;
        for (let j = 0; j < rangs; j++) for (let a = b.a0 + 0.7; a < b.a1 - 0.5; a += 1.75) {
          if (Math.abs(a - px - pw / 2) < 0.9 && !j) continue;
          const q = 0.85 + j * 1.7;
          bloc(a, q, 0.62, 0.62, 0.04, g, 0.72); bloc(a, q, 0.07, 0.07, 0.72, g); bloc(a, q, 0.4, 0.4, 0.03, g);
          for (const s of [-0.55, 0.55]) { bloc(a + s, q, 0.4, 0.4, 0.04, g, 0.44); bloc(a + s * 1.36, q, 0.04, 0.4, 0.42, g, 0.46); for (const z of [-0.17, 0.17]) bloc(a + s, q + z, 0.34, 0.03, 0.44, g); }
          for (const s of [-0.55, 0.55]) {
            const m = pied(a + s, q), t = M.P(a, 0, q), x = M.P(a + s, 0, q);
            if (m) sieges.set(Math.round(x[0] * 4) * 1e6 + Math.round(x[2] * 4), { x: x[0], y: sol(x[0], x[2]) + (pave(x[0], x[2]) ? 0.005 : 0.06), z: x[2], dx: (t[0] - x[0]) / 0.55, dz: (t[2] - x[2]) / 0.55, pris: R() });
          }
          if (ab && j === rangs - 1 && Math.round(a * 10) % 2 === 0) { const m = pied(a, q); if (m) parasol(m, ab, 1.25); }
        }
        if (recul > 3) for (const a of [b.a0 - 0.1, b.a1 + 0.1]) { bloc(a, 1.4, 0.4, 1.2, 0.5, ton('#4a4641')); const m = pied(a, 1.4); if (m) m.boite(-0.17, 0.17, 0.5, 1.1, -0.55, 0.55, K.haie, bl, 'ahgdr'); }
      }
      if (G.pots || G.caisses) for (let a = b.a0 + 0.3; a < b.a1 - 0.2; a += 0.52) { if (Math.abs(a - px - pw / 2) < 0.8) continue; if (G.pots) { bloc(a, 0.4, 0.3, 0.3, 0.3, ton(un(R, ['#8a5a3c', '#3d4145', '#d8d4ca']))); const m = pied(a, 0.4); if (m) boule(m, 0, 0.48, 0, 0.2 + R() * 0.1, ton(un(R, ['#ffffff', '#f2a0b4', '#f4d46a', '#e07a5a', '#d6b4ea']))); } else { bloc(a, 0.45, 0.48, 0.7, 0.55, ton('#8a6f4a'), 0, K.planches); bloc(a, 0.45, 0.42, 0.62, 0.1, ton(un(R, ['#c93a2c', '#e8a52c', '#4b8e3e', '#e07b27', '#d8d06a', '#7b3f62'])), 0.55); } }
      if (!grand && recul > 2 && R() < 0.5) { const m = pied(px + (k % 2 ? 1.5 : -0.5), Math.min(recul - 0.5, 1.7)); if (m) { const g = ton('#4a3424'); for (const s of [1, -1]) { m.pan([-0.28, 0, 0.22 * s], [0.28, 0, 0.22 * s], [0.28, 0.95, 0.02 * s], [-0.28, 0.95, 0.02 * s], K.uni, g); m.pan([0.28, 0, 0.22 * s], [-0.28, 0, 0.22 * s], [-0.28, 0.95, 0.02 * s], [0.28, 0.95, 0.02 * s], K.uni, ton('#23282b')); } } }
      if (type === 'fuel' && recul > 8) { // auvent, pompes, totem
        const q = Math.min(recul - 3.4, 8), w = Math.min(12, L + 3), m = pied(b.a0 + L / 2, q);
        if (m) { m.boite(-w / 2, w / 2, 4.6, 5.3, -3, 3, K.uni, f, 'ahgdr'); m.boite(-w / 2 + 0.1, w / 2 - 0.1, 4.56, 4.6, -2.9, 2.9, K.uni, ton('#f4f6f6'), 'b', 3); for (const s of [-1, 1]) { m.boite(s * w * 0.3 - 0.15, s * w * 0.3 + 0.15, 0, 4.6, -0.15, 0.15, K.uni, ton('#d9dcdd'), 'agdr'); for (const z of [0.9, -0.9]) { m.boite(s * w * 0.3 - 0.45, s * w * 0.3 + 0.45, 0, 1.75, z - 0.25, z + 0.25, K.uni, ton('#eceeee'), 'ahgdr'); m.boite(s * w * 0.3 - 0.35, s * w * 0.3 + 0.35, 1.1, 1.6, z - 0.27, z + 0.27, K.uni, ton('#23303a'), 'ar', 3); } m.boite(s * w * 0.3 - 0.8, s * w * 0.3 + 0.8, 0, 0.14, -1.5, 1.5, K.beton, ton('#d2cfc6'), 'ahgdr'); } }
      }
    },
  };
}

// Enseignes d'une tranche : une toile, un maillage. matiere(map) rend le matériau lumineux
export function enseignes(S, matiere, low) {
  const l = low ? 256 : 512, h = l / 8, n = S.length, toile = Object.assign(document.createElement('canvas'), { width: l, height: h * n }), cx = toile.getContext('2d'), p = [], no = [], uv = [], ix = [];
  cx.textAlign = 'center'; cx.textBaseline = 'middle';
  S.forEach((s, k) => {
    const larg = ((s.a1 - s.a0) / (s.y1 - s.y0)) * h, r = l / larg; // lettres non déformées
    cx.save(); cx.translate(0, k * h); cx.scale(r, 1);
    cx.fillStyle = s.fond; cx.fillRect(0, 0, larg, h); cx.fillStyle = s.texte;
    let f = h * 0.78;
    do { f -= 1; cx.font = SERIF.test(s.type) ? `italic 700 ${f}px Georgia, serif` : `800 ${f}px "Arial Narrow", Arial, sans-serif`; } while (f > 9 && cx.measureText(s.nom).width > larg * 0.94);
    cx.fillText(s.nom, larg / 2, h * 0.54); cx.restore();
    for (const [a, y] of [[s.a0, s.y0], [s.a1, s.y0], [s.a1, s.y1], [s.a0, s.y1]]) { p.push(...s.M.P(a, y, s.e)); no.push(s.M.nx, 0, s.M.nz); }
    const v0 = 1 - (k + 0.97) / n, v1 = 1 - (k + 0.03) / n;
    uv.push(0.004, v0, 0.996, v0, 0.996, v1, 0.004, v1);
    ix.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  });
  const g = new THREE.BufferGeometry(), t = new THREE.CanvasTexture(toile);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 4 : 8;
  return new THREE.Mesh(g, matiere(t));
}
