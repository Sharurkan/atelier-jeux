// Les voitures de sport, dessinées par le code (aucun fichier à télécharger, aucune marque, aucun logo).
// Chaque fiche décrit des profils ; la carrosserie est tendue dessus. Avant = +z, sol = y 0, mètres.
import { THREE } from '@kit/three.js';
import { laque, matieres as communes } from './carrosserie.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

// Courbe douce qui passe par les points [z, valeur] (z croissant), sans dépasser entre deux points
function courbe(P) {
  const n = P.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (x) => {
    if (x <= P[0][0]) return P[0][1];
    if (x >= P[n - 1][0]) return P[n - 1][1];
    let i = 0;
    while (x > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
const mix = (a, b, t) => a + (b - a) * t;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

// Flancs vus de face : [hauteur 0..1, largeur 0..1]
const ROND = [[0, 0.95], [0.25, 0.985], [0.5, 1], [0.75, 0.985], [0.88, 0.95], [1, 0.85]];
const TAILLE = [[0, 0.96], [0.22, 0.975], [0.45, 0.985], [0.7, 1], [0.88, 0.965], [1, 0.86]];
const ANGLE = [[0, 0.94], [0.3, 0.955], [0.62, 1], [0.97, 0.9], [1, 0.87]];

// axe : milieu du capot et du coffre [z, hauteur] ; aile : crête des ailes ; larg : demi-largeur ; bas : bas de caisse
// cab : ligne du toit ; ceint : bas des vitres ; cb, ct : demi-largeur de l'habitacle en bas et en haut
// pare, lun : pare-brise et lunette [z bas, z haut] ; vit : vitres de côté [arrière, avant]
export const FICHES = {
  // moteur arrière, toit qui plonge jusqu'au pare-chocs, phares ronds
  turbo: {
    teinte: '#9aa5b1', l: 2.26, r: 0.35, e: [-1.2, 1.25], flanc: ROND,
    axe: [[-2.26, 0.62], [-2.1, 0.84], [-1.6, 0.95], [-0.8, 0.95], [0.8, 0.9], [1.5, 0.78], [2.0, 0.63], [2.26, 0.46]],
    aile: [[-2.26, 0.62], [-2.08, 0.83], [-1.3, 0.93], [-0.5, 0.86], [0.6, 0.87], [1.3, 0.88], [1.85, 0.75], [2.12, 0.6], [2.26, 0.46]],
    larg: [[-2.26, 0.9], [-1.3, 0.96], [-0.3, 0.9], [0.4, 0.9], [1.3, 0.93], [2.26, 0.86]],
    cab: [[-2.05, 0.8], [-1.5, 1.02], [-0.8, 1.22], [-0.15, 1.3], [0.2, 1.27], [0.98, 0.84]], ceint: 0.9, cb: 0.75, ct: 0.55,
    pare: [0.93, 0.24], lun: [-1.55, -0.75], vit: [-1.25, 0.85], aileron: 'bas',
    phares: 'ronds', feux: 'bande', jante: '#c9ccd2', bouche: 'triple', prise: [-0.95, 0.58, 0.3, 0.2],
  },
  // la même famille, il y a cinquante ans : étroite, chromes, béquet « queue de canard »
  retro: {
    teinte: '#f1efe6', l: 2.08, r: 0.32, e: [-1.08, 1.12], flanc: ROND,
    axe: [[-2.08, 0.6], [-1.95, 0.76], [-1.5, 0.92], [-0.8, 0.95], [0.75, 0.9], [1.4, 0.76], [1.85, 0.6], [2.08, 0.46]],
    aile: [[-2.08, 0.58], [-1.9, 0.77], [-1.1, 0.88], [-0.4, 0.84], [0.6, 0.86], [1.2, 0.89], [1.68, 0.83], [1.9, 0.64], [2.08, 0.46]],
    larg: [[-2.08, 0.76], [-1.1, 0.85], [-0.3, 0.8], [0.4, 0.8], [1.15, 0.82], [2.08, 0.72]],
    cab: [[-1.9, 0.74], [-1.35, 1.02], [-0.75, 1.24], [-0.15, 1.32], [0.2, 1.29], [0.78, 0.84]], ceint: 0.9, cb: 0.68, ct: 0.52,
    pare: [0.74, 0.22], lun: [-1.4, -0.75], vit: [-1.15, 0.68], aileron: 'canard',
    phares: 'ronds', feux: 'coins', jante: '#1f7a45', bouche: 'fine', bandeau: '#1f7a45', chrome: true,
  },
  // moteur central, rouge, nez bas, grandes prises d'air de côté, feux ronds
  berlinette: {
    teinte: '#cf1016', l: 2.29, r: 0.36, e: [-1.32, 1.33], flanc: TAILLE,
    axe: [[-2.29, 0.7], [-2.18, 0.9], [-1.6, 0.98], [-0.8, 0.97], [0.9, 0.82], [1.5, 0.67], [2.05, 0.52], [2.29, 0.38]],
    aile: [[-2.29, 0.7], [-2.15, 0.88], [-1.35, 0.98], [-0.6, 0.86], [0.5, 0.78], [1.3, 0.84], [1.8, 0.7], [2.1, 0.53], [2.29, 0.38]],
    larg: [[-2.29, 0.92], [-1.35, 0.985], [-0.4, 0.92], [0.4, 0.89], [1.35, 0.965], [2.29, 0.86]],
    cab: [[-1.95, 0.86], [-1.3, 1.05], [-0.6, 1.17], [0, 1.21], [0.3, 1.18], [1.2, 0.76]], ceint: 0.87, cb: 0.76, ct: 0.53,
    pare: [1.15, 0.34], lun: [-1.6, -0.62], vit: [-0.85, 1.0],
    phares: 'lames', feux: 'ronds', jante: '#b9bdc4', bouche: 'large', prise: [-0.78, 0.66, 0.52, 0.3],
  },
  // la même en jaune, sans toit
  spider: {
    teinte: '#f7c600', l: 2.27, r: 0.36, e: [-1.3, 1.33], flanc: TAILLE, cabrio: true,
    axe: [[-2.27, 0.68], [-2.16, 0.9], [-1.5, 0.99], [-0.8, 0.96], [0.9, 0.82], [1.5, 0.68], [2.05, 0.53], [2.27, 0.38]],
    aile: [[-2.27, 0.68], [-2.12, 0.88], [-1.35, 0.97], [-0.6, 0.86], [0.5, 0.79], [1.3, 0.85], [1.8, 0.71], [2.1, 0.54], [2.27, 0.38]],
    larg: [[-2.27, 0.91], [-1.35, 0.975], [-0.4, 0.92], [0.4, 0.89], [1.35, 0.955], [2.27, 0.85]],
    cab: [[0.3, 0.9], [0.36, 1.13], [0.42, 1.14], [1.18, 0.76]], ceint: 0.87, cb: 0.76, ct: 0.58,
    pare: [1.13, 0.45], vit: [0.42, 0.95],
    phares: 'lames', feux: 'ronds', jante: '#2b2d31', bouche: 'large', prise: [-0.78, 0.66, 0.5, 0.28],
  },
  // tout en angles : une seule ligne du nez au toit, prises hexagonales
  taureau: {
    teinte: '#57c21e', l: 2.25, r: 0.36, e: [-1.3, 1.32], flanc: ANGLE, angle: 0.3,
    axe: [[-2.25, 0.72], [-2.2, 0.92], [-1.4, 1.0], [-0.7, 0.98], [1.2, 0.74], [2.1, 0.47], [2.25, 0.36]],
    aile: [[-2.25, 0.72], [-2.18, 0.92], [-1.3, 0.97], [-0.6, 0.86], [0.7, 0.77], [1.35, 0.82], [2.1, 0.5], [2.25, 0.36]],
    larg: [[-2.25, 0.95], [-1.35, 0.98], [-0.5, 0.93], [0.4, 0.88], [1.35, 0.965], [2.0, 0.93], [2.25, 0.86]],
    cab: [[-2.1, 0.86], [-0.55, 1.13], [-0.1, 1.16], [0.12, 1.15], [1.42, 0.68]], ceint: 0.85, cb: 0.77, ct: 0.52,
    pare: [1.34, 0.18], lun: [-1.9, -0.55], vit: [-0.8, 1.15], aileron: 'haut',
    phares: 'y', feux: 'y', jante: '#24262a', bouche: 'hexa', prise: [-0.72, 0.58, 0.5, 0.3],
  },
  // orange papaye, phares creusés dans le nez, porte sculptée
  papaye: {
    teinte: '#ff7a00', l: 2.28, r: 0.36, e: [-1.3, 1.36], flanc: ROND,
    axe: [[-2.28, 0.72], [-2.12, 0.9], [-1.5, 0.96], [-0.8, 0.96], [1.0, 0.8], [1.6, 0.68], [2.1, 0.5], [2.28, 0.34]],
    aile: [[-2.28, 0.72], [-2.1, 0.88], [-1.35, 1.0], [-0.6, 0.84], [0.5, 0.76], [1.36, 0.87], [1.8, 0.74], [2.12, 0.52], [2.28, 0.34]],
    larg: [[-2.28, 0.9], [-1.35, 0.985], [-0.4, 0.88], [0.4, 0.86], [1.36, 0.965], [2.28, 0.84]],
    cab: [[-1.95, 0.84], [-1.2, 1.06], [-0.5, 1.18], [0.05, 1.2], [0.36, 1.16], [1.3, 0.74]], ceint: 0.86, cb: 0.74, ct: 0.5,
    pare: [1.24, 0.38], lun: [-1.5, -0.55], vit: [-0.95, 1.05], aileron: 'actif',
    phares: 'orbites', feux: 'fil', jante: '#2b2d31', bouche: 'large', prise: [-0.62, 0.6, 0.75, 0.36],
  },
  // la plus rapide : ronde, deux bleus, grand arc de côté, calandre haute
  hyper: {
    teinte: '#2f7fe0', teinte2: '#0b1c40', l: 2.27, r: 0.375, e: [-1.32, 1.39], flanc: ROND,
    axe: [[-2.27, 0.76], [-2.12, 0.93], [-1.5, 1.0], [-0.8, 0.98], [0.95, 0.86], [1.6, 0.76], [2.08, 0.66], [2.27, 0.54]],
    aile: [[-2.27, 0.74], [-2.1, 0.92], [-1.35, 1.0], [-0.6, 0.88], [0.5, 0.82], [1.4, 0.89], [1.85, 0.78], [2.12, 0.64], [2.27, 0.5]],
    larg: [[-2.27, 0.95], [-1.35, 1.02], [-0.4, 0.95], [0.4, 0.93], [1.4, 1.0], [2.27, 0.84]],
    cab: [[-1.9, 0.88], [-1.2, 1.08], [-0.5, 1.2], [0, 1.22], [0.3, 1.19], [1.2, 0.8]], ceint: 0.9, cb: 0.78, ct: 0.55,
    pare: [1.14, 0.34], lun: null, vit: [-0.72, 1.0], aileron: 'actif',
    phares: 'carres', feux: 'bande', jante: '#c9ccd2', bouche: 'arche', arc: true,
  },
  // grand tourisme : long capot, habitacle reculé, vert foncé
  gt: {
    teinte: '#0d4a36', l: 2.37, r: 0.36, e: [-1.38, 1.44], flanc: TAILLE,
    axe: [[-2.37, 0.7], [-2.25, 0.93], [-1.7, 1.0], [-1.0, 0.99], [0.3, 0.97], [1.3, 0.89], [2.1, 0.73], [2.37, 0.58]],
    aile: [[-2.37, 0.7], [-2.22, 0.91], [-1.4, 0.98], [-0.5, 0.88], [0.5, 0.87], [1.45, 0.89], [2.05, 0.73], [2.37, 0.55]],
    larg: [[-2.37, 0.86], [-1.4, 0.97], [-0.4, 0.9], [0.5, 0.9], [1.45, 0.95], [2.37, 0.83]],
    cab: [[-2.1, 0.88], [-1.5, 1.08], [-0.8, 1.25], [-0.35, 1.29], [-0.1, 1.27], [0.68, 0.9]], ceint: 0.93, cb: 0.74, ct: 0.54,
    pare: [0.62, -0.06], lun: [-1.75, -0.85], vit: [-1.4, 0.52],
    phares: 'lames', feux: 'fil', jante: '#8f949b', bouche: 'trapeze', prise: [0.72, 0.6, 0.26, 0.12],
  },
  // américaine : haute, carrée, capot plat, deux bandes blanches
  muscle: {
    teinte: '#1c3f94', l: 2.4, r: 0.365, e: [-1.36, 1.42], flanc: TAILLE, bandes: '#f4f1ea',
    axe: [[-2.4, 0.82], [-2.32, 1.04], [-1.6, 1.07], [-0.9, 1.05], [0.5, 1.04], [1.4, 0.99], [2.2, 0.89], [2.4, 0.76]],
    aile: [[-2.4, 0.82], [-2.3, 1.02], [-1.4, 1.03], [-0.5, 0.97], [0.5, 0.97], [1.42, 0.97], [2.2, 0.87], [2.4, 0.74]],
    larg: [[-2.4, 0.9], [-1.4, 0.965], [-0.4, 0.92], [0.5, 0.92], [1.45, 0.95], [2.25, 0.93], [2.4, 0.9]],
    cab: [[-2.0, 0.98], [-1.4, 1.18], [-0.8, 1.35], [-0.35, 1.39], [-0.1, 1.37], [0.72, 0.98]], ceint: 1.01, cb: 0.77, ct: 0.57,
    pare: [0.66, -0.05], lun: [-1.75, -0.88], vit: [-1.3, 0.56], aileron: 'bas',
    phares: 'carres', feux: 'barres', jante: '#33363b', bouche: 'grille',
  },
  // haute sur roues, toit de coupé
  suv: {
    teinte: '#f0a500', l: 2.52, r: 0.42, e: [-1.48, 1.52], flanc: ANGLE, angle: 0.4, bas: 0.27,
    axe: [[-2.52, 0.9], [-2.42, 1.16], [-1.8, 1.22], [-0.9, 1.18], [0.8, 1.12], [1.6, 1.04], [2.3, 0.9], [2.52, 0.74]],
    aile: [[-2.52, 0.9], [-2.4, 1.13], [-1.45, 1.16], [-0.5, 1.07], [0.7, 1.06], [1.52, 1.08], [2.25, 0.92], [2.52, 0.7]],
    larg: [[-2.52, 0.95], [-1.5, 1.01], [-0.4, 0.96], [0.6, 0.96], [1.52, 1.0], [2.52, 0.9]],
    cab: [[-2.38, 1.08], [-1.9, 1.38], [-1.2, 1.57], [-0.4, 1.64], [0.05, 1.61], [1.02, 1.06]], ceint: 1.12, cb: 0.83, ct: 0.61,
    pare: [0.95, 0.12], lun: [-2.22, -1.65], vit: [-1.75, 0.85], aileron: 'toit',
    phares: 'y', feux: 'y', jante: '#24262a', bouche: 'hexa', noirBas: true,
  },
};

const VERRE = '#0c1116', NOIR = '#17181b', GRILLE = '#0a0b0c', ALU = '#c9ccd2';

// Les matières sont communes à toutes les voitures : 6 appels de dessin par caisse, 4 pour les roues.
let MATS = null;
function matieres() {
  const m = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  return (MATS ??= {
    laque: laque('#ffffff', 0.3), // la couleur est dans les sommets
    mat: m({ roughness: 0.75, metalness: 0.05, side: THREE.DoubleSide }),
    verre: m({ roughness: 0.06, metalness: 0.4, envMapIntensity: 1.4 }),
    metal: communes().metal,
    blanc: new THREE.MeshStandardMaterial({ color: '#f3f7ff', emissive: '#dfe9ff', emissiveIntensity: 0.55, roughness: 0.2 }),
    rouge: new THREE.MeshStandardMaterial({ color: '#c4121a', emissive: '#e0101a', emissiveIntensity: 0.6, roughness: 0.25 }),
    roue: m({ roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide }),
  });
}

function atelier(pli = 0.8) {
  const lots = {};
  const col = new THREE.Color();
  const lot = (mat) => (lots[mat] ??= { P: [], C: [] });
  const tri = (mat, a, b, c, h) => {
    const L = lot(mat);
    L.P.push(...a, ...b, ...c);
    col.set(h);
    for (let i = 0; i < 3; i++) L.C.push(col.r, col.g, col.b);
  };
  // grille de points [i][j] ; la face visible est celle de (di x dj)
  const grille = (mat, G, h, envers = false) => {
    for (let i = 1; i < G.length; i++) for (let j = 1; j < G[0].length; j++) {
      const a = G[i - 1][j - 1], b = G[i][j - 1], c = G[i][j], d = G[i - 1][j];
      const k = typeof h === 'function' ? h((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2) : h;
      if (envers) { tri(mat, a, c, b, k); tri(mat, a, d, c, k); } else { tri(mat, a, b, c, k); tri(mat, a, c, d, k); }
    }
  };
  const geo = (mat, g, h) => {
    const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position.array, L = lot(mat);
    col.set(h);
    for (let i = 0; i < p.length; i += 3) { L.P.push(p[i], p[i + 1], p[i + 2]); L.C.push(col.r, col.g, col.b); }
  };
  const boite = (mat, w, h, d, x, y, z, c, rx = 0, ry = 0) => geo(mat, new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z), c);
  const fin = (mat) => {
    const L = lots[mat], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(L.C, 3));
    return toCreasedNormals(g, pli);
  };
  return { tri, grille, geo, boite, fin, lots };
}

function caisse(F) {
  const A = atelier(F.angle ?? 0.85);
  const { l, r } = F, R = r + 0.055, bas = F.bas ?? 0.17;
  const fAxe = courbe(F.axe), fAile = courbe(F.aile), fLarg = courbe(F.larg), fFlanc = courbe(F.flanc);
  const larg = (z) => { // coins arrondis vus de dessus
    const d = Math.min(l - z, l + z), k = z > 0 ? 0.3 : 0.16, n = z > 0 ? 0.6 : 0.35;
    return fLarg(z) * (1 - k * Math.max(0, 1 - d / n) ** 2.4);
  };
  const flancX = (z, y) => { const a = fAile(z); return larg(z) * fFlanc(borne((y - bas) / (a - bas), 0, 1)); };
  const bord = (z) => larg(z) * fFlanc(1);
  // dessus de la caisse : creux entre les ailes si elles sont plus hautes que le capot, sinon bombé
  const dessus = (x, z) => { const u = Math.min(1, Math.abs(x) / bord(z)), a = fAile(z), c = fAxe(z); return c + (a - c) * (a > c ? u * u : u * u * u); };
  const passage = (z) => { let b = bas; for (const e of F.e) { const d = Math.abs(z - e); if (d < R) b = Math.max(b, r + Math.sqrt(R * R - d * d)); } return Math.min(b, fAile(z) - 0.05); };
  const dedans = (x, y, z) => y >= bas - 0.001 && y <= dessus(x, z) && (y > fAile(z) ? Math.abs(x) <= bord(z) : Math.abs(x) <= flancX(z, y));

  // --- caisse
  const Z = new Set();
  for (let z = -l; z <= l + 0.001; z += 0.1) Z.add(+Math.min(z, l).toFixed(4));
  for (const s of [-1, 1]) for (const d of [0, 0.015, 0.035, 0.065, 0.11, 0.16, 0.23]) Z.add(+(s * (l - d)).toFixed(4));
  for (const e of F.e) { for (let k = 0; k <= 14; k++) Z.add(+(e + Math.cos((k / 14) * Math.PI) * (R - 0.0005)).toFixed(4)); Z.add(+(e - R - 0.001).toFixed(4)); Z.add(+(e + R + 0.001).toFixed(4)); }
  const zs = [...Z].sort((a, b) => a - b);
  const TS = [0, 0.14, 0.3, 0.45, 0.6, 0.72, 0.82, 0.89, 0.95, 1], US = [0.94, 0.82, 0.66, 0.48, 0.3, 0.14, 0];
  const section = (z) => {
    const b = passage(z), a = fAile(z), D = TS.map((t) => { const y = b + (a - b) * t; return [flancX(z, y), y, z]; });
    for (const u of US) D.push([u * bord(z), dessus(u * bord(z), z), z]);
    return [...D.map(([x, y, q]) => [-x, y, q]), ...D.slice(0, -1).reverse()];
  };
  // deux teintes : l'arrière d'une couleur, l'avant de l'autre, limite en arc
  const teinte = F.teinte2 ? (x, y, z) => (z < -0.45 ? F.teinte2 : F.teinte) : F.teinte;
  const S = zs.map(section);
  A.grille('laque', S, teinte);
  for (const [sec, d] of [[S[0], -1], [S[S.length - 1], 1]]) {
    const c = [0, (sec[0][1] + sec[(sec.length - 1) / 2][1]) / 2, sec[0][2]];
    for (let j = 1; j < sec.length; j++) d > 0 ? A.tri('laque', c, sec[j], sec[j - 1], d < 0 && F.teinte2 ? F.teinte2 : F.teinte) : A.tri('laque', c, sec[j - 1], sec[j], F.teinte2 ?? F.teinte);
    d > 0 ? A.tri('laque', c, sec[0], sec[sec.length - 1], F.teinte) : A.tri('laque', c, sec[sec.length - 1], sec[0], F.teinte2 ?? F.teinte);
  }

  // --- dessous, passages de roue
  const wi = Math.min(...F.larg.map((p) => p[1])) - 0.36;
  A.boite('mat', wi * 2, 0.32, F.e[1] - F.e[0] + 0.9, 0, bas + 0.16, (F.e[0] + F.e[1]) / 2, GRILLE);
  A.boite('mat', wi * 2 + 0.4, 0.04, F.e[1] - F.e[0] - 2 * R, 0, bas + 0.02, (F.e[0] + F.e[1]) / 2, NOIR);
  for (const e of F.e) for (const s of [-1, 1]) {
    const G = [];
    for (let k = 0; k <= 14; k++) { const a = (k / 14) * Math.PI, z = e + Math.cos(a) * (R - 0.001), y = passage(z); const x = flancX(z, y); G.push([[s * (x - 0.004), y, z], [s * wi, y, z]]); }
    A.grille('mat', G, GRILLE);
  }
  for (const s of [-1, 1]) A.boite('mat', 0.05, 0.07, F.e[1] - F.e[0] - 2 * R - 0.04, s * (larg(0) * 0.955), bas + 0.02, (F.e[0] + F.e[1]) / 2, NOIR);

  // --- pièces posées sur la peau : on donne deux bords, la surface entre les deux est plaquée sur la carrosserie
  const O = 0.01;
  const nez = (d) => (x, y) => { // depuis l'avant (d = 1) ou l'arrière (d = -1)
    let z = d * l;
    if (!dedans(x, y, z)) {
      let n = 0;
      while (!dedans(x, y, z) && n++ < 60) z -= d * 0.02;
      let a = z + d * 0.02, b = z;
      for (let k = 0; k < 7; k++) { const m = (a + b) / 2; if (dedans(x, y, m)) b = m; else a = m; }
      z = b;
    }
    return [x, y + O * 0.6, z + d * O];
  };
  const avant = nez(1), arriere = nez(-1);
  const cote = (s) => (z, y) => [s * (flancX(z, y) + O), y, z];
  const haut = (x, z) => { const q = borne(x, -bord(z) * 0.985, bord(z) * 0.985); return [q, dessus(q, z) + O, z]; };
  const sur = (T, t) => { const f = t * (T.length - 1), i = Math.min(T.length - 2, Math.floor(f)); return [mix(T[i][0], T[i + 1][0], f - i), mix(T[i][1], T[i + 1][1], f - i)]; };
  // orientation trouvée toute seule : la face regarde vers l'extérieur
  const plaque = (mat, pj, b1, b2, h, nu = 16, nv = 6, sortie = [0, 0, 0]) => {
    const G = [];
    for (let i = 0; i <= nu; i++) { const p = sur(b1, i / nu), q = sur(b2, i / nu); G.push(Array.from({ length: nv + 1 }, (_, j) => { const w = pj(mix(p[0], q[0], j / nv), mix(p[1], q[1], j / nv)); return [w[0] + sortie[0], w[1] + sortie[1], w[2] + sortie[2]]; })); }
    const a = G[nu >> 1][nv >> 1], b = G[(nu >> 1) + 1][nv >> 1], c = G[nu >> 1][(nv >> 1) + 1] ?? G[nu >> 1][nv];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const ext = pj === avant ? [0, 0.2, 1] : pj === arriere ? [0, 0.2, -1] : pj === haut || pj.dessus ? [0, 1, 0] : [Math.sign(a[0]), 0, 0];
    A.grille(mat, G, h, n[0] * ext[0] + n[1] * ext[1] + n[2] * ext[2] < 0);
  };
  const disque = (mat, pj, cx, cy, rx, ry, h, n = 20, sortie) => {
    const b1 = [], b2 = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; b1.push([cx - Math.cos(a) * rx, cy - Math.sin(a) * ry]); b2.push([cx - Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    plaque(mat, pj, b1, b2, h, n, 6, sortie);
  };
  const deux = (f) => { f(1); f(-1); };
  const mir = (s, P) => P.map(([x, y]) => [s * x, y]);

  // --- habitacle
  const fCab = courbe(F.cab), kf = 0.22, kr = 0.16, zm = (F.cab[0][0] + F.cab[F.cab.length - 1][0]) / 2;
  const cabX = (y) => mix(F.cb, F.ct, borne((y - F.ceint) / (Math.max(...F.cab.map((p) => p[1])) - F.ceint), -0.2, 1));
  const kz = (z) => (F.cabrio || z > zm + 0.2 ? kf : -kr);
  const cabY = (x, z, w) => fCab(z + kz(z) * x * x) - 0.045 * Math.min(1, Math.abs(x) / w) ** 5;
  const coin = (z) => { let w = F.ct; for (let k = 0; k < 4; k++) w = cabX(cabY(w, z, w)); return [w, cabY(w, z, w)]; };
  const z0 = F.cab[0][0], z1 = F.cab[F.cab.length - 1][0];
  if (!F.cabrio) {
    const G = [];
    for (let i = 0; i <= 44; i++) {
      const z = mix(z0, z1, i / 44), [w, yt] = coin(z), b = Math.min(yt, Math.max(0.6, dessus(F.cb, z) - 0.06)), D = [];
      for (const t of [0, 0.3, 0.6, 0.85, 1]) { const y = mix(b, yt, t); D.push([cabX(y), y, z]); }
      D[4][0] = w;
      for (const u of [0.96, 0.88, 0.7, 0.45, 0.2, 0]) D.push([u * w, cabY(u * w, z, w), z]);
      G.push([...D.map(([x, y, q]) => [-x, y, q]), ...D.slice(0, -1).reverse()]);
    }
    A.grille('laque', G, F.teinte2 ? (x, y, z) => (z < -0.45 ? F.teinte2 : F.teinte) : F.teinte);
  }
  const vitre = (a, b, k, marge) => { // pare-brise ou lunette, de z = a (bas) à z = b (haut)
    const d = Math.sign(k), G = [];
    for (let i = 0; i <= 8; i++) {
      const zc = mix(a, b, i / 8), w = cabX(fCab(zc)) - marge;
      G.push(Array.from({ length: 13 }, (_, j) => { const u = j / 6 - 1, x = u * w; return [x, fCab(zc) - 0.03 * Math.abs(u) ** 5 + O, zc - k * x * x + d * O]; }));
    }
    A.grille('verre', G, VERRE, d > 0);
    if (F.cabrio) A.grille('verre', G, VERRE, d < 0);
  };
  vitre(F.pare[0], F.pare[1], kf, 0.055);
  if (F.lun) vitre(F.lun[0], F.lun[1], -kr, 0.11);
  deux((s) => { // vitres de côté : tout l'espace entre la ceinture et le toit
    const G = [], [a, b] = F.vit;
    for (let i = 0; i <= 24; i++) {
      const z = mix(a, b, i / 24), t = coin(z)[1] - 0.05, y0 = Math.max(F.ceint, dessus(F.cb, z) + 0.015), h = Math.max(0, t - y0) * Math.min(1, i / 5);
      G.push([0, 0.5, 1].map((k) => { const y = y0 + h * k; return [s * (cabX(y) + O), y, z]; }));
    }
    A.grille('verre', G, VERRE, s > 0);
    if (F.cabrio) A.grille('verre', G, VERRE, s < 0);
    // montant du milieu
    if (!F.cabrio) { const z = mix(a, b, 0.36), y0 = F.ceint, y1 = coin(z)[1] - 0.05; A.grille('mat', [0, 0.035].map((e) => [0, 0.5, 1].map((k) => { const y = mix(y0, y1, k); return [s * (cabX(y) + O * 1.6), y, z + e]; })), NOIR, s > 0); }
  });
  if (F.cabrio) { // sièges, arceaux, bosses derrière les têtes
    plaque('mat', haut, [[-0.62, -0.72], [0.62, -0.72]], [[-0.66, 0.92], [0.66, 0.92]], '#101114', 12, 14, [0, 0.004, 0]);
    deux((s) => {
      A.geo('mat', new THREE.CapsuleGeometry(0.17, 0.3, 4, 10).scale(1.15, 1, 0.5).rotateX(-0.25).translate(s * 0.34, 1.0, -0.3), '#7a2a1c');
      A.geo('mat', new THREE.SphereGeometry(0.11, 10, 8).scale(1.2, 0.9, 0.6).translate(s * 0.34, 1.21, -0.38), '#7a2a1c');
      A.geo('laque', new THREE.SphereGeometry(0.2, 14, 10).scale(1.05, 0.75, 3.2).translate(s * 0.34, 0.97, -1.0), F.teinte);
    });
    A.boite('mat', 0.05, 0.04, 0.04, 0, 1.1, 0.62, NOIR);
    A.geo('mat', new THREE.TorusGeometry(0.15, 0.018, 6, 16).rotateX(-0.4).translate(-0.34, 1.0, 0.32), NOIR);
  }

  // --- portes, poignées, rétroviseurs
  deux((s) => {
    const pj = cote(s), za = F.pare[0] - 0.12, zb = za - 1.22;
    for (const z of [za, zb]) plaque('mat', pj, [[z, bas + 0.1], [z - 0.05, 0.55], [z, fAile(z) - 0.03]], [[z + 0.012, bas + 0.1], [z - 0.038, 0.55], [z + 0.012, fAile(z) - 0.03]], GRILLE, 10, 1);
    plaque(F.chrome ? 'metal' : 'mat', pj, [[zb + 0.08, 0.72], [zb + 0.27, 0.72]], [[zb + 0.08, 0.745], [zb + 0.27, 0.745]], F.chrome ? ALU : NOIR, 3, 1);
    const zr = F.pare[0] - 0.42, xr = cabX(F.ceint) + 0.2, yr = Math.min(F.ceint + 0.06, fAile(zr) + 0.13);
    A.geo(F.chrome ? 'metal' : 'laque', new THREE.SphereGeometry(0.1, 12, 8).scale(1.1, 0.66, 0.6).translate(s * xr, yr, zr), F.chrome ? ALU : F.teinte);
    A.boite('mat', 0.2, 0.025, 0.05, s * (xr - 0.13), yr - 0.05, zr, NOIR);
    if (F.prise) { // prise d'air de côté : [z, y, longueur, hauteur]
      const [zc, y, w0, h] = F.prise, z1 = zc + w0 / 2, za = zc < 0 ? Math.max(z1 - w0, F.e[0] + R + 0.03) : z1 - w0, w = z1 - za, z = (z1 + za) / 2, p = F.flanc === ANGLE ? 0.32 : 0.18;
      plaque('mat', pj, [[z - w / 2, y - h / 2], [z + w / 2 - p, y - h / 2], [z + w / 2, y]], [[z - w / 2, y + h / 2], [z + w / 2 - p * 0.6, y + h / 2], [z + w / 2, y + 0.01]], GRILLE, 16, 8);
    }
    if (F.arc) { // grand arc derrière la porte
      const b1 = [], b2 = [];
      for (let k = 0; k <= 16; k++) { const a = -1.25 + (k / 16) * 2.5; b1.push([-0.32 - Math.cos(a) * 0.42, 0.56 + Math.sin(a) * 0.31]); b2.push([-0.32 - Math.cos(a) * 0.49, 0.56 + Math.sin(a) * 0.35]); }
      plaque('laque', pj, b1, b1.map(([, y]) => [-0.44, y]), F.teinte, 24, 6);
      plaque('metal', pj, b1, b2, ALU, 24, 2, [s * 0.006, 0, 0]);
      plaque('mat', pj, [[-0.85, 0.42], [-0.76, 0.42]], [[-0.85, 0.7], [-0.76, 0.7]], GRILLE, 4, 6);
    }
    if (F.bandeau) plaque('laque', pj, [[F.e[0] + R + 0.05, 0.3], [F.e[1] - R - 0.05, 0.3]], [[F.e[0] + R + 0.05, 0.38], [F.e[1] - R - 0.05, 0.38]], F.bandeau, 14, 2);
    if (F.noirBas) for (const e of F.e) { // tour d'aile noir
      const b1 = [], b2 = [];
      for (let k = 0; k <= 16; k++) { const a = (k / 16) * Math.PI; b1.push([e + Math.cos(a) * (R + 0.004), r + Math.sin(a) * (R + 0.004)]); b2.push([e + Math.cos(a) * (R + 0.06), r + Math.sin(a) * (R + 0.05)]); }
      plaque('mat', pj, b1, b2, NOIR, 20, 1);
    }
  });
  if (F.bandes) deux((s) => {
    plaque('laque', haut, mir(s, [[0.09, -2.3], [0.09, F.cab[0][0] + 0.1]]), mir(s, [[0.33, -2.3], [0.33, F.cab[0][0] + 0.1]]), F.bandes, 6, 3);
    plaque('laque', haut, mir(s, [[0.09, F.pare[0] + 0.02], [0.09, l - 0.03]]), mir(s, [[0.33, F.pare[0] - 0.01], [0.33, l - 0.05]]), F.bandes, 26, 4);
    const toit = (x, z) => [x, cabY(x, z, F.ct) + O, z];
    toit.dessus = true;
    plaque('laque', toit, mir(s, [[0.09, F.lun[1] + 0.03], [0.09, F.pare[1] - 0.03]]), mir(s, [[0.33, F.lun[1] + 0.03], [0.33, F.pare[1] - 0.05]]), F.bandes, 10, 3);
  });

  // --- face avant
  const yn = fAxe(l), yb = bas;
  const rect = (pj, mat, x0, x1, y0, y1, h, d = 0, sortie = [0, 0, 0]) => plaque(mat, pj, [[x0 + d, y0], [x1 - d, y0]], [[x0, y1], [x1, y1]], h, 14, 4, sortie);
  const B = {
    triple() { rect(avant, 'mat', -0.42, 0.42, yb + 0.05, yb + 0.14, GRILLE, 0.05); deux((s) => plaque('mat', avant, mir(s, [[0.5, yb + 0.05], [0.8, yb + 0.07]]), mir(s, [[0.5, yb + 0.19], [0.8, yb + 0.17]]), GRILLE)); },
    fine() { rect(avant, 'mat', -0.6, 0.6, yb + 0.05, yb + 0.1, GRILLE); rect(avant, 'metal', -0.72, 0.72, yb + 0.15, yb + 0.2, ALU); deux((s) => rect(avant, 'blanc', s * 0.55 - 0.09, s * 0.55 + 0.09, yb + 0.23, yb + 0.28)); },
    large() { rect(avant, 'mat', -0.34, 0.34, yb + 0.02, yb + 0.07, GRILLE); deux((s) => plaque('mat', avant, mir(s, [[0.38, yb + 0.02], [0.78, yb + 0.03]]), mir(s, [[0.3, yb + 0.13], [0.8, yb + 0.19]]), GRILLE)); },
    hexa() { const k = Math.min(1.9, (yn - yb) / 0.2); deux((s) => { plaque('mat', avant, mir(s, [[0.2, yb + 0.03], [0.62, yb + 0.02], [0.8, yb + 0.09 * k]]), mir(s, [[0.3, yb + 0.15 * k], [0.72, yb + 0.17 * k], [0.82, yb + 0.12 * k]]), GRILLE); }); },
    arche() { const b1 = [], b2 = []; for (let i = 0; i <= 14; i++) { const x = -0.23 + (i / 14) * 0.46; b1.push([x * 0.8, yb + 0.03]); b2.push([x, yb + 0.12 + 0.24 * Math.sqrt(Math.max(0, 1 - (x / 0.232) ** 2))]); } plaque('metal', avant, b1.map(([x, y]) => [x * 1.16, y - 0.01]), b2.map(([x, y]) => [x * 1.16, y + 0.025]), ALU, 14, 6); plaque('mat', avant, b1, b2, GRILLE, 14, 6, [0, 0, 0.008]); deux((s) => plaque('mat', avant, mir(s, [[0.36, yb + 0.03], [0.78, yb + 0.05]]), mir(s, [[0.34, yb + 0.16], [0.8, yb + 0.2]]), GRILLE)); },
    trapeze() { plaque('metal', avant, [[-0.5, yb + 0.05], [0.5, yb + 0.05]], [[-0.62, yb + 0.2], [-0.36, yb + 0.33], [0.36, yb + 0.33], [0.62, yb + 0.2]], ALU, 18, 6); plaque('mat', avant, [[-0.48, yb + 0.065], [0.48, yb + 0.065]], [[-0.595, yb + 0.2], [-0.35, yb + 0.315], [0.35, yb + 0.315], [0.595, yb + 0.2]], GRILLE, 18, 6, [0, 0, 0.008]); for (let k = 0; k < 4; k++) rect(avant, 'metal', -0.5, 0.5, yb + 0.1 + k * 0.05, yb + 0.108 + k * 0.05, ALU); },
    grille() { plaque('mat', avant, [[-0.5, yb + 0.3], [0.5, yb + 0.3]], [[-0.6, yn - 0.05], [0.6, yn - 0.05]], GRILLE); rect(avant, 'mat', -0.66, 0.66, yb + 0.05, yb + 0.18, GRILLE, 0.06); deux((s) => disque('blanc', avant, s * 0.4, yb + 0.42, 0.07, 0.07, '#fff', 14, [0, 0, 0.01])); },
  };
  B[F.bouche]();
  A.boite('mat', larg(l - 0.12) * 1.75, 0.03, 0.3, 0, bas - 0.005, l - 0.14, NOIR); // lame avant
  const P = {
    ronds() { const x = bord(l - 0.3) - 0.1; deux((s) => { const p = l - 0.42; disque(F.chrome ? 'metal' : 'mat', haut, s * x, p, 0.135, 0.21, F.chrome ? ALU : NOIR); disque('blanc', haut, s * x, p, 0.112, 0.18, '#fff', 20, [0, 0.008, 0.004]); }); },
    lames() { const x = bord(l - 0.4); deux((s) => { plaque('mat', haut, mir(s, [[x * 0.62, l - 0.24], [x * 0.98, l - 0.88]]), mir(s, [[x * 0.93, l - 0.3], [x * 1.0, l - 0.9]]), VERRE, 14, 4); plaque('blanc', haut, mir(s, [[x * 0.7, l - 0.28], [x * 0.95, l - 0.7]]), mir(s, [[x * 0.8, l - 0.29], [x * 0.98, l - 0.72]]), '#fff', 12, 2, [0, 0.006, 0]); }); },
    y() { const x = bord(l - 0.35); deux((s) => { plaque('mat', haut, mir(s, [[x * 0.55, l - 0.2], [x * 0.94, l - 0.66]]), mir(s, [[x * 0.95, l - 0.22], [x * 0.97, l - 0.68]]), VERRE, 12, 4); for (const [a, b, c, d] of [[0.62, 0.24, 0.8, 0.36], [0.8, 0.36, 0.93, 0.27], [0.8, 0.36, 0.92, 0.56]]) plaque('blanc', haut, mir(s, [[x * a, l - b - 0.022], [x * c, l - d - 0.022]]), mir(s, [[x * a, l - b + 0.022], [x * c, l - d + 0.022]]), '#fff', 5, 1, [0, 0.008, 0]); }); },
    orbites() { const x = bord(l - 0.4); deux((s) => { plaque('mat', haut, mir(s, [[x * 0.52, l - 0.26], [x * 0.7, l - 0.62], [x * 0.93, l - 0.78]]), mir(s, [[x * 0.9, l - 0.22], [x * 0.96, l - 0.48], [x * 0.96, l - 0.78]]), GRILLE, 14, 5); plaque('blanc', haut, mir(s, [[x * 0.56, l - 0.28], [x * 0.71, l - 0.58], [x * 0.92, l - 0.74]]), mir(s, [[x * 0.61, l - 0.27], [x * 0.76, l - 0.54], [x * 0.93, l - 0.7]]), '#fff', 12, 1, [0, 0.008, 0]); }); },
    carres() { const x = bord(l - 0.1); deux((s) => { const y0 = yn - 0.15, y1 = yn - 0.05; plaque('mat', avant, mir(s, [[x * 0.62, y0], [x * 1.02, y0 + 0.02]]), mir(s, [[x * 0.6, y1], [x * 1.04, y1 + 0.03]]), VERRE, 10, 4); for (let k = 0; k < 3; k++) { const a = x * (0.66 + k * 0.125); plaque('blanc', avant, mir(s, [[a, y0 + 0.02], [a + x * 0.09, y0 + 0.022]]), mir(s, [[a, y1 - 0.015], [a + x * 0.09, y1 - 0.01]]), '#fff', 3, 2, [0, 0, 0.008]); } }); },
  };
  P[F.phares]();

  // --- face arrière
  const yq = fAxe(-l), xq = bord(-l) * 0.98, yf = yq - 0.06;
  rect(arriere, 'mat', -xq * 0.9, xq * 0.9, bas + 0.03, bas + 0.2, NOIR, 0.08); // diffuseur
  for (let k = -2; k <= 2; k++) A.boite('mat', 0.015, 0.12, 0.3, k * 0.2, bas + 0.04, -l + 0.12, GRILLE);
  const Q = {
    bande() { plaque('mat', arriere, [[-xq, yf - 0.05], [xq, yf - 0.05]], [[-xq, yf + 0.04], [xq, yf + 0.04]], NOIR, 16, 3); plaque('rouge', arriere, [[-xq, yf - 0.02], [xq, yf - 0.02]], [[-xq, yf + 0.015], [xq, yf + 0.015]], '#f00', 16, 1, [0, 0, -0.008]); },
    coins() { deux((s) => plaque('rouge', arriere, mir(s, [[xq * 0.62, yf - 0.06], [xq, yf - 0.06]]), mir(s, [[xq * 0.62, yf + 0.05], [xq, yf + 0.05]]), '#f00', 6, 3)); rect(arriere, 'metal', -xq, xq, yf - 0.2, yf - 0.14, ALU); },
    ronds() { deux((s) => { for (const x of [0.66, 0.88]) { disque('mat', arriere, s * xq * x, yf - 0.03, 0.095, 0.088, NOIR); disque('rouge', arriere, s * xq * x, yf - 0.03, 0.076, 0.07, '#f00', 18, [0, 0, -0.008]); } }); rect(arriere, 'mat', -xq * 0.5, xq * 0.5, yf - 0.11, yf + 0.03, GRILLE, 0.03); },
    y() { rect(arriere, 'mat', -xq, xq, yf - 0.1, yf + 0.04, GRILLE); deux((s) => { for (const [a, b, c, d] of [[0.56, 0, 0.78, -0.03], [0.78, -0.03, 0.97, 0.03], [0.78, -0.03, 0.97, -0.08]]) plaque('rouge', arriere, mir(s, [[xq * a, yf + b - 0.012], [xq * c, yf + d - 0.012]]), mir(s, [[xq * a, yf + b + 0.012], [xq * c, yf + d + 0.012]]), '#f00', 4, 1, [0, 0, -0.01]); }); },
    fil() { rect(arriere, 'mat', -xq * 0.98, xq * 0.98, yf - 0.14, yf - 0.02, GRILLE, 0.06); plaque('rouge', arriere, [[-xq, yf - 0.03], [-xq * 0.8, yf + 0.02], [xq * 0.8, yf + 0.02], [xq, yf - 0.03]], [[-xq, yf], [-xq * 0.8, yf + 0.045], [xq * 0.8, yf + 0.045], [xq, yf]], '#f00', 20, 1, [0, 0, -0.008]); },
    barres() { rect(arriere, 'mat', -xq, xq, yf - 0.17, yf, NOIR); deux((s) => { for (const x of [0.58, 0.74, 0.9]) rect(arriere, 'rouge', s * xq * x - 0.045, s * xq * x + 0.045, yf - 0.155, yf - 0.015, '#f00', 0, [0, 0, -0.012]); }); },
  };
  Q[F.feux]();
  rect(arriere, 'mat', -0.24, 0.24, bas + 0.22, bas + 0.3, '#e9e7dd'); // plaque sans numéro
  deux((s) => { for (const x of F.feux === 'ronds' || F.feux === 'barres' ? [0.5, 0.62] : [0.46]) A.geo('metal', new THREE.CylinderGeometry(0.05, 0.05, 0.16, 14, 1, true).rotateX(Math.PI / 2).translate(s * x, bas + 0.12, -l - 0.01), ALU), A.geo('mat', new THREE.CircleGeometry(0.045, 12).rotateY(Math.PI).translate(s * x, bas + 0.12, -l - 0.04), GRILLE); });

  // --- grilles du capot moteur et ailerons
  if (F.lun && ['berlinette', 'taureau', 'papaye'].includes(F.nom)) for (let k = 0; k < 4; k++) { const z = -l + 0.34 + k * 0.09; plaque('mat', haut, [[-0.42, z], [0.42, z]], [[-0.4, z + 0.045], [0.4, z + 0.045]], GRILLE, 8, 1, [0, 0.03, 0]); }
  if (F.phares !== 'ronds' && F.bouche !== 'hexa' && F.nom !== 'gt') deux((s) => plaque('mat', haut, mir(s, [[0.26, l - 0.78], [0.5, l - 0.74]]), mir(s, [[0.24, l - 0.7], [0.44, l - 0.64]]), GRILLE, 6, 2));
  const yQ = fAxe(-l + 0.15), W = larg(-l + 0.2);
  const aile = (w, d, y, z, h, inc = 0.1) => { A.geo('laque', new THREE.CylinderGeometry(d / 2, d / 2, w, 14).scale(1, 1, 1).rotateZ(Math.PI / 2).scale(1, 0.14, 1).rotateX(inc).translate(0, y, z), h); };
  const E = {
    bas() { aile(W * 1.7, 0.3, yQ + 0.07, -l + 0.17, F.teinte, 0.16); deux((s) => A.boite('mat', 0.05, 0.1, 0.14, s * W * 0.55, yQ + 0.02, -l + 0.2, NOIR)); },
    canard() { const G = [0, 1, 2, 3].map((i) => Array.from({ length: 11 }, (_, j) => { const x = (j / 5 - 1) * W * 0.72; return [x, [0.83, 0.86, 0.94, 0.8][i] - 0.05 * Math.abs(j / 5 - 1) ** 3, [-1.45, -1.7, -1.98, -1.96][i]]; })); A.grille('laque', G, F.teinte, true); deux((s) => A.tri('laque', ...(s > 0 ? [G[0][10], G[2][10], G[3][10]] : [G[0][0], G[3][0], G[2][0]]), F.teinte)); },
    haut() { aile(W * 1.85, 0.34, yQ + 0.3, -l + 0.16, NOIR, 0.12); deux((s) => { A.boite('mat', 0.025, 0.3, 0.16, s * 0.45, yQ + 0.14, -l + 0.22, NOIR, -0.25); A.boite('laque', 0.02, 0.13, 0.36, s * W * 0.92, yQ + 0.3, -l + 0.16, F.teinte); }); },
    actif() { aile(W * 1.6, 0.26, yQ + 0.09, -l + 0.2, F.teinte2 ?? NOIR, 0.12); deux((s) => A.boite('mat', 0.04, 0.12, 0.1, s * 0.4, yQ + 0.03, -l + 0.22, NOIR)); },
    toit() { aile(F.ct * 2.1, 0.36, fCab(-1.75) + 0.0, -1.95, NOIR, -0.12); },
  };
  E[F.aileron]?.();
  return A;
}

// Roue : pneu arrondi, jante à cinq branches doubles, disque de frein. Face visible côté sx.
function roue(r, w, jante, sx) {
  const A = atelier(0.6), n = 28, k = 0.72;
  const tour = (pts, h) => { const G = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; G.push(pts.map(([x, q]) => [x * sx, Math.cos(a) * r * q, Math.sin(a) * r * q])); } A.grille('roue', G, h, sx < 0); };
  const h = w / 2;
  tour([[-h, 0.6], [-h, 0.93], [-h * 0.8, 1], [h * 0.8, 1], [h, 0.93], [h * 0.98, k + 0.02]], '#17181a');
  tour([[h * 0.98, k + 0.02], [h * 0.9, k], [h * 0.8, k - 0.05], [-h * 0.6, k - 0.06]], jante);
  tour([[h * 0.12, 0.56], [h * 0.14, 0.0]], '#6d7177'); // disque de frein
  tour([[-h * 0.1, k], [-h * 0.09, 0]], '#0c0d0e');
  for (let i = 0; i < 5; i++) for (const e of [-0.17, 0.17]) {
    const a = (i / 5) * Math.PI * 2;
    const p = (q, t, x) => [x * sx, Math.cos(a + t) * r * q, Math.sin(a + t) * r * q];
    const L = 0.055, bo = [[p(k - 0.02, e - L, h * 0.8), p(k - 0.02, e + L, h * 0.8)], [p(0.2, e * 1.6 - 0.2, h * 0.62), p(0.2, e * 1.6 + 0.2, h * 0.62)]];
    A.grille('roue', bo, jante, sx > 0);
    for (const j of [0, 1]) A.grille('roue', [[bo[0][j], bo[1][j]], [bo[0][j].map((v, c) => (c ? v : v - sx * 0.05)), bo[1][j].map((v, c) => (c ? v : v - sx * 0.05))]], jante, (j === 1) === sx > 0);
  }
  tour([[h * 0.6, 0.24], [h * 0.68, 0.2], [h * 0.7, 0]], jante);
  return A.fin('roue');
}

const cache = new Map();
// jantes empruntées aux modèles détaillés quand ils sont chargés
const JANTES = { turbo: 'gt', berlinette: 'spider', papaye: 'taureau', hyper: 'gt', muscle: 'legende' };
export function construireSport(id, make, real = {}) {
  const F = FICHES[id], M = matieres();
  if (!cache.has(id)) {
    F.nom = id;
    const A = caisse(F);
    const la = 0.26, lr = F.nom === 'retro' ? 0.25 : 0.32;
    cache.set(id, { pieces: Object.keys(A.lots).map((k) => [M[k], A.fin(k)]), roues: [[lr, F.e[0]], [la, F.e[1]]].map(([w, z]) => ({ w, z, g: [-1, 1].map((s) => roue(F.r, w, F.jante, s)) })) });
  }
  const c = cache.get(id), v = make();
  for (const [m, g] of c.pieces) {
    const o = new THREE.Mesh(g, m);
    o.castShadow = m === M.laque || m === M.mat;
    o.receiveShadow = true;
    v.body.add(o);
  }
  const fL = courbe(F.larg);
  c.roues.forEach(({ w, z, g }, av) => {
    for (const i of [0, 1]) {
      const vraie = real[JANTES[id]]?.getObjectByName(`wheel_${av ? 'F' : 'R'}${i ? 'L' : 'R'}`), dir = new THREE.Group(), o = vraie ? vraie.clone(true) : new THREE.Mesh(g[i], M.roue);
      if (vraie) { // même rayon et même largeur que la roue dessinée
        o.position.set(0, 0, 0);
        const t = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
        o.scale.set(w / t.x, (F.r * 2) / t.y, (F.r * 2) / t.y);
      }
      dir.position.set((i ? 1 : -1) * (fL(z) - w / 2 - 0.015), F.r, z);
      o.castShadow = true;
      dir.add(o);
      v.body.add(dir);
      v.wheels.push({ obj: o, r: F.r });
      if (av) v.steer.push(dir);
    }
  });
  return v;
}
