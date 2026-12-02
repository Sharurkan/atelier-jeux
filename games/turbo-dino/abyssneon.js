// Néons des Abysses : le tremplin du tube (pente lumineuse, chevrons, bords, lèvre) et la vrille
// (une route lumineuse qui fait un tour complet dans le tube : c'est sur elle que roulent les karts).
import { THREE } from '@kit/three.js';

const quad = (pos, col, a, b, c, d, color) => {
  pos.push(...a, ...b, ...c, ...b, ...d, ...c);
  for (let k = 0; k < 6; k++) col.push(color.r, color.g, color.b);
};
const mesh = (pos, col, mat) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return new THREE.Mesh(g, mat);
};

/** Tremplin(s) de la portion de verre : pente teintée, chevrons, bords et lèvre qui brillent. */
export function createRampNeon({ scene, track, colors }) {
  const { N, cx, cz, nx, nz, hill, height, isRamp, aqua, half } = track;
  const P = (i, lat, y) => [cx[i] + nx[i] * lat, y, cz[i] + nz[i] * lat];
  const solid = [], sCol = [], glow = [], gCol = [];
  const cPanel = new THREE.Color(colors.panel), cChev = new THREE.Color(colors.chevron), cEdge = new THREE.Color(colors.edge);
  let n = 0;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    if (!isRamp[i] || !aqua[i]) continue;
    const hi = height[i] + 0.05, hj = isRamp[j] ? height[j] + 0.05 : hi;
    // pente teintée (lumineuse, un peu transparente)
    quad(glow, gCol, P(i, half, hi), P(i, -half, hi), P(j, half, hj), P(j, -half, hj), cPanel);
    // flancs pleins jusqu'au verre
    for (const s of [1, -1]) quad(glow, gCol, P(i, s * half, hill[i]), P(i, s * half, hi), P(j, s * half, hill[j]), P(j, s * half, hj), cPanel);
    // bords lumineux
    for (const s of [1, -1]) quad(solid, sCol, P(i, s * half, hi + 0.04), P(i, s * (half - 0.5), hi + 0.04), P(j, s * half, hj + 0.04), P(j, s * (half - 0.5), hj + 0.04), cEdge);
    // chevrons qui montent (un sur trois échantillons)
    if (n % 3 === 0) {
      const k = (i + 2) % N, hk = isRamp[k] ? height[k] + 0.06 : hj;
      for (const s of [1, -1]) quad(solid, sCol, P(i, s * 4.2, hi + 0.06), P(i, s * 3.4, hi + 0.06), P(k, s * 0.4, hk), P(k, -s * 0.4, hk), cChev);
    }
    // lèvre au sommet
    if (!isRamp[j]) quad(solid, sCol, P(i, half, hi + 0.3), P(i, -half, hi + 0.3), P(i, half, hill[i]), P(i, -half, hill[i]), cEdge);
    n++;
  }
  if (!n) return 0;
  scene.add(mesh(solid, sCol, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  const g = mesh(glow, gCol, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
  g.renderOrder = 3;
  scene.add(g);
  return n;
}

/**
 * Vrille : route lumineuse qui tourne autour de l'axe du tube. angle(k) : angle (0 à 2π) au k-ième
 * échantillon après i0 ; R : hauteur de l'axe au-dessus de la route ; w : demi-largeur.
 */
export function createSpinRibbon({ scene, track, i0, n, angle, R, w, colors }) {
  const { N, cx, cz, nx, nz, hill, ang } = track;
  const q = new THREE.Quaternion(), axis = new THREE.Vector3(), v = new THREE.Vector3();
  const pt = (k, lat, lift = 0) => {
    const i = (i0 + k) % N;
    axis.set(Math.sin(ang[i]), 0, Math.cos(ang[i]));
    q.setFromAxisAngle(axis, angle(k));
    v.set(nx[i] * lat, -R + lift, nz[i] * lat).applyQuaternion(q);
    return [cx[i] + v.x, hill[i] + R + v.y, cz[i] + v.z];
  };
  const road = [], rCol = [], line = [], lCol = [];
  const cA = new THREE.Color(colors.roadA), cB = new THREE.Color(colors.roadB), cEdge = new THREE.Color(colors.edge), cChev = new THREE.Color(colors.chevron);
  const lift = 0.06;
  for (let k = 0; k < n; k++) {
    // bandes de couleur en travers (on voit la route tourner)
    quad(road, rCol, pt(k, w, lift), pt(k, -w, lift), pt(k + 1, w, lift), pt(k + 1, -w, lift), (k >> 1) % 2 ? cA : cB);
    for (const s of [1, -1]) quad(line, lCol, pt(k, s * w, lift + 0.03), pt(k, s * (w - 0.45), lift + 0.03), pt(k + 1, s * w, lift + 0.03), pt(k + 1, s * (w - 0.45), lift + 0.03), cEdge);
    if (k % 4 === 0 && k + 2 <= n) for (const s of [1, -1]) quad(line, lCol, pt(k, s * 2.4, lift + 0.03), pt(k, s * 1.8, lift + 0.03), pt(k + 2, s * 0.3, lift + 0.03), pt(k + 2, -s * 0.3, lift + 0.03), cChev);
  }
  // (fond très transparent : on voit au travers quand la route passe devant la caméra ; bords et chevrons pleins)
  const r = mesh(road, rCol, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
  r.renderOrder = 3;
  scene.add(r, mesh(line, lCol, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
}
