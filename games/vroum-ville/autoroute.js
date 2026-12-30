// L'autoroute : deux lignes droites de 3 km reliées par deux grands virages, pour rouler à fond sans jamais s'arrêter.
// La droite sud traverse le nord de la ville (carrefours) ; tout le reste est hors du carré de la carte.
// Le bitume n'est pas dans le plan dessiné : sol.js le calcule avec AUTO_GLSL.
import { THREE } from '@kit/three.js';

// L : demi-longueur des droites. R : rayon des virages. zc : milieu entre les deux droites. w : chaussée (2 x 3 voies). g : glissières (depuis l'axe)
export const AUTO = { L: 1500, R: 90, zc: -321, w: 26, g: 14.2 };
const { L, R, zc, w, g: G } = AUTO;
export const NAT_Z = zc + R; // axe de la droite sud
const LONG = 4 * L + 2 * Math.PI * R;
// ouvertures de la glissière sud : [x, demi-largeur]
const OUVERTURES = [[-276, 13], [-24, 13], [228, 13], [120, 17]];
const ouvert = (x) => { for (let i = 0; i < OUVERTURES.length; i++) if (Math.abs(x - OUVERTURES[i][0]) < OUVERTURES[i][1]) return true; return false; };

// Distance à l'axe : 0 au milieu de la route, > 0 vers l'extérieur de la boucle, < 0 vers l'intérieur
export const ecart = (x, z) => Math.hypot(Math.max(Math.abs(x) - L, 0), z - zc) - R;
export const AUTO_GLSL = /* glsl */`
float ecartAuto( vec2 p ) { return abs( length( vec2( max( abs( p.x ) - ${L.toFixed(1)}, 0.0 ), p.y - ${zc.toFixed(1)} ) ) - ${R.toFixed(1)} ); }`;

/** Point de la boucle à la distance s (m) : départ au bout ouest de la droite sud, vers l'est. out = {x, z, dx, dz} */
export function point(s, out) {
  s = ((s % LONG) + LONG) % LONG;
  const arc = Math.PI * R;
  if (s < 2 * L) { out.x = -L + s; out.z = zc + R; out.dx = 1; out.dz = 0; return out; }
  s -= 2 * L;
  if (s < arc) { const a = s / R; out.x = L + Math.sin(a) * R; out.z = zc + Math.cos(a) * R; out.dx = Math.cos(a); out.dz = -Math.sin(a); return out; }
  s -= arc;
  if (s < 2 * L) { out.x = L - s; out.z = zc - R; out.dx = -1; out.dz = 0; return out; }
  const a = (s - 2 * L) / R;
  out.x = -L - Math.sin(a) * R; out.z = zc - Math.cos(a) * R; out.dx = -Math.cos(a); out.dz = Math.sin(a);
  return out;
}

/**
 * Garde un cercle (pos, r) sur la carte : entre les glissières, ou dans le carré de la ville (demi-côté lim).
 * Écrit la normale du choc dans hit et renvoie true s'il a fallu le repousser.
 */
export function garder(pos, r, y, lim, hit) {
  const e = ecart(pos.x, pos.z), dedans = Math.abs(pos.x) <= lim && pos.z >= -lim && pos.z <= lim;
  let but = null;
  if (e < 0 && pos.z < NAT_Z) { // glissière intérieure : pleine partout
    if (e < -G + r) but = -G + r;
  } else if (!dedans) {
    if (e > G + 6 && pos.z > NAT_Z - 1 && Math.abs(pos.x) < lim + 12) return false; // côté ville : c'est le bord du carré qui retient
    if (e > G - r) but = G - r;
  } else if (y < 1 && !ouvert(pos.x) && e > G - r && e < G + 0.4 + r) but = e < G + 0.9 ? G - r : G + 0.4 + r;
  if (but === null) return false;
  const cx = Math.max(-L, Math.min(L, pos.x)), vx = pos.x - cx, vz = pos.z - zc, d = Math.hypot(vx, vz) || 1;
  const k = (R + but) / d, s = but > e ? 1 : -1;
  pos.x = cx + vx * k;
  pos.z = zc + vz * k;
  hit.nx = (vx / d) * s;
  hit.nz = (vz / d) * s;
  hit.depth = Math.abs(but - e);
  return true;
}

/** Peinture au sol : lignes = celles du pinceau, [ax, az, bx, bz, largeur, couleur] */
export function peindre(lignes, blanc) {
  const a = {}, b = {};
  const trait = (s0, s1, o, l) => {
    point(s0, a); point(s1, b);
    lignes.push([a.x - a.dz * o, a.z + a.dx * o, b.x - b.dz * o, b.z + b.dx * o, l, blanc]);
  };
  const arc = Math.PI * R, pas = arc / 60;
  for (const s0 of [0, 2 * L + arc]) {
    for (const o of [-0.22, 0.22]) trait(s0, s0 + 2 * L, o, 0.16);
    trait(s0, s0 + 2 * L, -12.1, 0.26);
    if (s0) trait(s0, s0 + 2 * L, 12.1, 0.26);
  }
  // bord sud : la ligne s'arrête aux carrefours
  let x = -L;
  for (const [ox, d] of [...OUVERTURES].sort((p, q) => p[0] - q[0])) { trait(x + L, ox - d + L, 12.1, 0.26); x = ox + d; }
  trait(x + L, 2 * L, 12.1, 0.26);
  for (const s0 of [2 * L, 4 * L + arc]) for (let i = 0; i < 60; i++) for (const o of [-12.1, -0.22, 0.22, 12.1]) trait(s0 + i * pas, s0 + (i + 1.02) * pas, o, Math.abs(o) > 1 ? 0.26 : 0.16);
  for (let s = 6; s < LONG - 6; s += 13) for (const o of [-8.1, -4.15, 4.15, 8.1]) trait(s, s + 4, o, 0.17); // voies
}

/** Portiques, panneaux de virage, éoliennes (dans les listes communes de town.js) */
export function decorer({ pbox, pcyl, panneau, C }) {
  const p = {};
  const annonce = (reste, ville) => (reste > 2300 ? 'À FOND !' : reste > 1500 ? (ville ? 'VROUM VILLE' : 'ENCORE 2 KM') : reste > 800 ? 'TOUT DROIT' : `VIRAGE ${reste} m`);
  for (const z of [zc + R, zc - R]) {
    for (const x of [-1250, -900, -600, 600, 900, 1250]) {
      for (const s of [-1, 1]) { pcyl(x, 3.9, z + s * 15.4, 0.22, 7.8, C.grey); pbox(x, 0.3, z + s * 15.4, 1, 0.6, 1, C.stone); }
      for (const y of [6.3, 7.7]) pbox(x, y, z, 0.25, 0.25, 31, C.grey);
      for (const d of [1, -1]) panneau(annonce(L - x * d, z > zc), x - d * 0.2, 7, z + d * 5.5, -d * Math.PI / 2, 11, 1.9, C.blue, C.white); // au-dessus des voies de droite
    }
  }
  const arc = Math.PI * R;
  for (const s0 of [2 * L, 4 * L + arc]) {
    for (let i = 1; i < 14; i++) {
      point(s0 + (arc * i) / 14, p);
      const x = p.x - p.dz * 16.2, z = p.z + p.dx * 16.2, yaw = Math.atan2(p.dz, -p.dx);
      panneau('◀◀   ▶▶', x, 2, z, yaw, 4.6, 1.2, C.red, C.white);
      for (const k of [-1.7, 1.7]) pcyl(x + p.dx * k - p.dz * 0.12, 1.3, z + p.dz * k + p.dx * 0.12, 0.07, 2.6, C.grey);
    }
  }
  for (const [x, z] of [[-1330, -330], [-1010, -305], [-690, -338], [-400, -312], [420, -330], [730, -308], [1040, -336], [1350, -315]]) {
    pcyl(x, 19, z, 0.8, 38, C.white);
    pbox(x + 0.6, 38.6, z, 4, 1.8, 1.8, C.white);
    for (let i = 0; i < 3; i++) {
      const phi = (i / 3) * Math.PI * 2 + x;
      pbox(x - 1.7, 38.6 + Math.cos(phi) * 8.4, z - Math.sin(phi) * 8.4, 0.25, 16.4, 1, C.white, Math.PI / 2, 0, -phi);
    }
  }
}

/** Arbres le long de la route, hors du carré de la ville. */
export function arbresBord(rng, n, demi) {
  const out = [];
  for (let i = 0; i < n * 12 && out.length < n; i++) {
    const x = rng.range(-L - R - 90, L + R + 90), z = rng.range(zc - R - 90, zc + R + 90), e = Math.abs(ecart(x, z));
    if (e < 21 || e > 88 || (Math.abs(x) < demi + 6 && z > -demi - 6)) continue;
    if (rng.next() > 0.5 + 0.7 * Math.sin(x * 0.021 + 0.6) * Math.cos(z * 0.03)) continue; // bosquets et trouées
    out.push([x, z]);
  }
  return out;
}

/** Glissières de sécurité : un maillage par tronçon de 250 m, pour ne dessiner que ceux qu'on voit. */
export function creerGlissieres(scene, low) {
  const PROFIL = [[0, 0.48], [0.07, 0.53], [0.07, 0.58], [0.01, 0.635], [0.07, 0.69], [0.07, 0.74], [0, 0.79]]; // (vers la route, hauteur)
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.7, roughness: 0.42, side: THREE.DoubleSide });
  const N = Math.round(LONG / 250), long = LONG / N, pas = low ? 8 : 4, a = {}, b = {}, metal = [0.6, 0.62, 0.64], poteau = [0.38, 0.4, 0.42], blanc = [0.95, 0.95, 0.92], rouge = [0.75, 0.05, 0.04];
  for (let n = 0; n < N; n++) {
    const pos = [], nor = [], col = [], idx = [];
    const sommet = (x, y, z, nx, ny, nz, c) => { pos.push(x, y, z); nor.push(nx, ny, nz); col.push(...c); return pos.length / 3 - 1; };
    const boite = (p, o, y0, y1, l, e, c) => { // poteau : le long de la route (l) et en travers (e)
      const F = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const P = (u, v, y, nu, nv, ny) => sommet(p.x + p.dx * u - p.dz * (o + v), y, p.z + p.dz * u + p.dx * (o + v), p.dx * nu - p.dz * nv, ny, p.dz * nu + p.dx * nv, c);
      for (const [nu, nv] of F) {
        const u0 = nu ? nu * l : -l, u1 = nu ? nu * l : l, v0 = nv ? nv * e : -e, v1 = nv ? nv * e : e;
        const i = P(u0, v0, y0, nu, nv, 0); P(u1, v1, y0, nu, nv, 0); P(u1, v1, y1, nu, nv, 0); P(u0, v0, y1, nu, nv, 0);
        idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
      }
      const i = P(-l, -e, y1, 0, 0, 1); P(l, -e, y1, 0, 0, 1); P(l, e, y1, 0, 0, 1); P(-l, e, y1, 0, 0, 1);
      idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    const nb = Math.floor(long / pas), dp = long / nb;
    for (const cote of [-1, 1]) {
      for (let k = 0; k < nb; k++) {
        const s0 = n * long + k * dp;
        point(s0, a); point(s0 + dp, b);
        if (cote > 0 && s0 < 2 * L && ouvert((a.x + b.x) / 2)) continue;
        for (let j = 0; j + 1 < PROFIL.length; j++) {
          const [o0, y0] = PROFIL[j], [o1, y1] = PROFIL[j + 1], t = Math.hypot(o1 - o0, y1 - y0), nv = -cote * (y1 - y0) / t, ny = -(o1 - o0) / t;
          const S = (p, o, y) => { const v = cote * (G - o); return sommet(p.x - p.dz * v, y, p.z + p.dx * v, -p.dz * nv, ny, p.dx * nv, metal); };
          const i = S(a, o0, y0); S(b, o0, y0); S(b, o1, y1); S(a, o1, y1);
          if (cote > 0) idx.push(i, i + 1, i + 2, i, i + 2, i + 3); else idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
        }
        boite(a, cote * (G + 0.1), 0, 0.72, 0.05, 0.08, poteau);
        if (k % (low ? 3 : 6) === 0) { boite(a, cote * (G + 0.32), 0, 1.15, 0.06, 0.06, blanc); boite(a, cote * (G + 0.32), 0.88, 1.03, 0.065, 0.065, rouge); }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !low;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

export const autoroute = { ...AUTO, longueur: LONG, point, ecart };
