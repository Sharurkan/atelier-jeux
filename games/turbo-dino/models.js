// Modèles en formes simples, fusionnés en une géométrie à couleurs de sommets :
// un kart complet (avec pilote) = 1 draw call. Le décor répété = InstancedMesh.
import { THREE } from '@kit/three.js';

const tmpColor = new THREE.Color();

/** Fusionne des géométries peintes (position + color), normales recalculées. */
export function mergeGeometries(list) {
  let count = 0;
  for (const g of list) count += g.attributes.position.count;
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3);
    col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeVertexNormals();
  return out;
}

/** Peint une géométrie d'une couleur (attribut color) et la rend non indexée. */
export function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  tmpColor.set(color);
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    c[i * 3] = tmpColor.r;
    c[i * 3 + 1] = tmpColor.g;
    c[i * 3 + 2] = tmpColor.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

const box = (w, h, d, x, y, z, color) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);

/** Kart tourné vers +Z, posé sur y = 0. colors : { body, accent, suit, helmet, dark, tire } */
export function kartGeometry(c) {
  const parts = [
    box(1.5, 0.3, 2.3, 0, 0.42, 0, c.body), // châssis
    box(1.1, 0.26, 0.7, 0, 0.38, 1.35, c.body), // nez
    box(1.7, 0.12, 0.35, 0, 0.32, 1.72, c.accent), // pare-chocs avant
    box(1.0, 0.55, 0.18, 0, 0.82, -0.62, c.dark), // dossier
    box(1.9, 0.1, 0.45, 0, 1.18, -1.15, c.accent), // aileron
    box(0.1, 0.5, 0.1, 0.55, 0.9, -1.1, c.dark),
    box(0.1, 0.5, 0.1, -0.55, 0.9, -1.1, c.dark),
    paint(new THREE.CylinderGeometry(0.3, 0.34, 0.55, 8).translate(0, 0.84, -0.25), c.suit), // pilote
    paint(new THREE.SphereGeometry(0.36, 10, 8).translate(0, 1.38, -0.22), c.helmet), // casque
    box(0.5, 0.16, 0.2, 0, 1.38, 0.08, c.dark), // visière
    paint(new THREE.TorusGeometry(0.22, 0.05, 5, 10).rotateX(-0.9).translate(0, 0.92, 0.35), c.dark), // volant
  ];
  const wheel = new THREE.CylinderGeometry(0.38, 0.38, 0.34, 10).rotateZ(Math.PI / 2);
  for (const [x, z, r] of [[0.85, 0.85, 0.34], [-0.85, 0.85, 0.34], [0.88, -0.8, 0.4], [-0.88, -0.8, 0.4]]) {
    parts.push(paint(wheel.clone().scale(1, r / 0.38, r / 0.38).translate(x, r, z), c.tire));
  }
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}

/** Bonbon emballé (boule + deux papillotes). */
export function candyGeometry(main, wrap) {
  const g = mergeGeometries([
    paint(new THREE.IcosahedronGeometry(0.42, 1), main),
    paint(new THREE.ConeGeometry(0.28, 0.42, 6).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), wrap),
    paint(new THREE.ConeGeometry(0.28, 0.42, 6).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), wrap),
  ]);
  g.computeVertexNormals();
  return g;
}

/** Arbre "fougère géante" : tronc + 3 cônes. */
export function treeGeometry(trunk, leaves, leaves2) {
  const g = mergeGeometries([
    paint(new THREE.CylinderGeometry(0.25, 0.4, 3, 6).translate(0, 1.5, 0), trunk),
    paint(new THREE.ConeGeometry(2.2, 3, 7).translate(0, 4, 0), leaves),
    paint(new THREE.ConeGeometry(1.7, 2.6, 7).translate(0, 5.6, 0), leaves2),
    paint(new THREE.ConeGeometry(1.1, 2, 7).translate(0, 7, 0), leaves),
  ]);
  g.computeVertexNormals();
  return g;
}

/** Palmier : tronc incliné + feuilles plates en étoile. */
export function palmGeometry(trunk, leaves) {
  const parts = [paint(new THREE.CylinderGeometry(0.22, 0.32, 6, 6).translate(0, 3, 0).rotateZ(0.12), trunk)];
  for (let k = 0; k < 6; k++) {
    const leaf = new THREE.BoxGeometry(3.2, 0.08, 0.7).translate(1.6, 0, 0).rotateZ(-0.35).rotateY((k / 6) * Math.PI * 2).translate(-0.7, 6, 0);
    parts.push(paint(leaf, leaves));
  }
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}

/** Dinosaure à long cou (décor), regard vers +X. */
export function dinoGeometry(body, belly) {
  const g = mergeGeometries([
    paint(new THREE.SphereGeometry(2.4, 10, 8).scale(1.5, 0.9, 0.85).translate(0, 4.2, 0), body),
    paint(new THREE.SphereGeometry(2.0, 10, 8).scale(1.3, 0.6, 0.75).translate(0.2, 3.5, 0), belly),
    paint(new THREE.CylinderGeometry(0.55, 0.9, 6, 7).rotateZ(-0.6).translate(4.2, 7.6, 0), body), // cou
    paint(new THREE.SphereGeometry(0.85, 8, 6).scale(1.5, 0.8, 0.8).translate(6.2, 10.2, 0), body), // tête
    paint(new THREE.ConeGeometry(0.8, 6, 7).rotateZ(Math.PI / 2 + 0.3).translate(-5.6, 3.3, 0), body), // queue
    ...[[1.6, 0.9], [1.6, -0.9], [-1.6, 0.9], [-1.6, -0.9]].map(([x, z]) =>
      paint(new THREE.CylinderGeometry(0.55, 0.6, 3, 6).translate(x, 1.5, z), body)),
  ]);
  g.computeVertexNormals();
  return g;
}

/** Texture ronde floue pour les ombres "pastille" (pas de shadow map). */
export function blobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 4, 32, 32, 31);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
