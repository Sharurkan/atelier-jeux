// Petits outils communs aux trouvailles : collisions et courbes.
import { THREE } from '@kit/three.js';

export const R = 0.65, PI = Math.PI, O = [0, 0, 0];
export const borne = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const doux = (x) => { const t = borne(x); return t * t * (3 - 2 * t); };
export const modulo = (a, n) => ((a % n) + n) % n;

// Boîte posée sur la route : centre (s, u), demi-profondeur hs, demi-largeur hu
export function chocBoite(J, s, u, hs, hu, rebond = 0.45, haut = 1.2) {
  const { b } = J;
  if (!J.libre || J.haut > haut) return false;
  const ds = b.s - borne(b.s, s - hs, s + hs), du = b.u - borne(b.u, u - hu, u + hu), d = Math.hypot(ds, du);
  if (d >= R) return false;
  if (d > 0.001) J.choc(ds / d, du / d, R - d, 0, 0, rebond, u); else J.choc(-1, 0, b.s - (s - hs) + R, 0, 0, rebond, u);
  return true;
}
export function chocRond(J, s, u, r, vu = 0, rebond = 0.5, haut = 1.1) {
  const { b } = J;
  if (!J.libre || J.haut > haut) return false;
  const ds = b.s - s, du = b.u - u, d = Math.hypot(ds, du) || 0.001;
  if (d >= R + r) return false;
  J.choc(ds / d, du / d, R + r - d, 0, vu, rebond, u);
  return true;
}
// Coût pour le pilote : boîte de demi-largeur hu centrée en uc
export const evite = (u, uc, hu) => { const e = Math.abs(u - uc); return e < hu + 0.95 ? 80 - e * 4 : 0; };

// Matière transparente (eau, glace, lumière) : couleurs par sommet
export const matClair = (opacite = 0.6, lueur = 0) => new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: opacite, roughness: 0.15, depthWrite: false, emissive: '#ffffff', emissiveIntensity: lueur });
export const matLumiereSeule = (opacite = 0.35) => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: opacite, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), e = new THREE.Vector3(), r = new THREE.Euler();
// Place l'instance i à (s, u, h) avec une rotation et une échelle
export function placer(im, i, piste, s, u, h, rx = 0, ry = 0, rz = 0, kx = 1, ky = kx, kz = kx) {
  im.setMatrixAt(i, m.compose(piste.pos(s, u, h, p), q.setFromEuler(r.set(rx, ry - piste.cap(s), rz, 'YXZ')), e.set(kx, ky, kz)));
  im.instanceMatrix.needsUpdate = true;
}
