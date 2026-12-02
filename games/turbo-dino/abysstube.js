// Tube de verre autour de la route de verre des Abysses (portion track.aqua), suspendu au-dessus
// du gouffre, et lueurs dans le gouffre (effet d'infini sous la route). 4 draw calls.
import { THREE } from '@kit/three.js';

const T = {
  height: 7.5, // m sous la voûte
  seg: 14, // segments de la voûte
  ribEvery: 20, // échantillons entre deux arceaux
  glows: 600, // lueurs dans le gouffre
};

/** spin : { i0, n } portion de la vrille (hélice de lampes de couleur qui tourne une fois). */
export function createGlassTube({ scene, track, rng, colors, depth, spin }) {
  const { N, cx, cz, nx, nz, hill, aqua } = track;
  const out = track.wallAt + 0.9;
  const P = (i, lat, y) => [cx[i] + nx[i] * lat, y, cz[i] + nz[i] * lat];
  // voûte en demi-ellipse, du mur gauche au mur droit
  const arch = (i, k, r = 1) => {
    const th = (k / T.seg) * Math.PI;
    return P(i, Math.cos(th) * out * r, hill[i] + 0.2 + Math.sin(th) * T.height * r);
  };
  const glass = [], ribs = [], ribDots = [];
  let first = -1;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    if (!aqua[i] || !aqua[j]) continue;
    if (first < 0 || !aqua[(i - 1 + N) % N]) first = i;
    for (let k = 0; k < T.seg; k++) glass.push(...arch(i, k), ...arch(i, k + 1), ...arch(j, k), ...arch(i, k + 1), ...arch(j, k + 1), ...arch(j, k));
    // arceau (et cadre plus épais aux deux bouts du tube)
    const end = !aqua[(i - 1 + N) % N] || !aqua[(j + 1) % N];
    if (i % T.ribEvery === 0 || end) {
      const w = end ? 0.7 : 0.25, r = end ? 1.04 : 1.015;
      const lerp = (a, b) => a.map((v, q) => v + (b[q] - v) * w);
      for (let k = 0; k < T.seg; k++) {
        const a = arch(i, k, r), b = arch(i, k + 1, r);
        ribs.push(...a, ...b, ...lerp(a, arch(j, k, r)), ...b, ...lerp(b, arch(j, k + 1, r)), ...lerp(a, arch(j, k, r)));
      }
      // petites lampes le long de l'arceau
      for (const k of [2, 5, 7, 9, 12]) ribDots.push(arch(i, k, r + 0.01));
    }
  }
  const geo = (pos) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };
  // vrille : trois hélices de lampes qui font un tour complet (on voit le tube « tourner »)
  const spinDots = [];
  if (spin) {
    for (let k = 0; k <= spin.n; k += 2) {
      const i = (spin.i0 + k) % N;
      for (let h = 0; h < 3; h++) {
        const a = (k / spin.n) * Math.PI * 2 + (h * Math.PI * 2) / 3;
        const t = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        if (t > Math.PI) continue; // (moitié sous la route)
        spinDots.push([arch(i, (t / Math.PI) * T.seg, 1.01), h]);
      }
    }
    // entrée et sortie : grands arceaux de couleur
    for (const k of [0, spin.n]) for (let q = 0; q <= T.seg; q++) spinDots.push([arch((spin.i0 + k) % N, q, 1.03), q % 3]);
  }
  const glassMesh = new THREE.Mesh(geo(glass), new THREE.MeshPhongMaterial({ color: colors.glass, specular: '#ffffff', shininess: 120, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  glassMesh.renderOrder = 3;
  const ribMesh = new THREE.Mesh(geo(ribs), new THREE.MeshLambertMaterial({ color: colors.rib, emissive: colors.ribGlow, side: THREE.DoubleSide }));
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), Math.max(1, ribDots.length + spinDots.length));
  const m = new THREE.Matrix4();
  ribDots.forEach((p, n) => dots.setMatrixAt(n, m.makeTranslation(p[0], p[1], p[2])));
  const spinCols = (colors.spin ?? ['#ff7ad8']).map((c) => new THREE.Color(c)), white = new THREE.Color(colors.ribLamp);
  ribDots.forEach((p, n) => dots.setColorAt(n, white));
  spinDots.forEach(([p, h], n) => {
    dots.setMatrixAt(ribDots.length + n, m.compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion(), new THREE.Vector3(1.8, 1.8, 1.8)));
    dots.setColorAt(ribDots.length + n, spinCols[h % spinCols.length]);
  });
  dots.count = ribDots.length + spinDots.length;
  dots.computeBoundingSphere();

  // lueurs du gouffre : de petites bêtes lumineuses de plus en plus profondes (sans brouillard, plus petites au loin)
  const gl = [];
  const glassIdx = [];
  for (let i = 0; i < N; i++) if (aqua[i]) glassIdx.push(i);
  const cols = colors.glows.map((c) => new THREE.Color(c));
  const glows = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0.85 }), T.glows);
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  for (let n = 0; n < T.glows && glassIdx.length; n++) {
    const i = glassIdx[Math.floor(rng.next() * glassIdx.length)];
    const lat = (rng.next() * 2 - 1) * 90;
    const dy = 12 + Math.pow(rng.next(), 0.7) * (depth - 10);
    const x = cx[i] + nx[i] * lat, z = cz[i] + nz[i] * lat;
    if (track.nearest(x, z).d < track.wallAt + 3 && dy < 20) continue;
    gl.push([x, hill[i] - dy, z]);
    const k = 0.6 * (1 - (dy / depth) * 0.5);
    glows.setMatrixAt(gl.length - 1, m.compose(v.set(x, hill[i] - dy, z), q, s.setScalar(k)));
    glows.setColorAt(gl.length - 1, cols[n % cols.length]);
  }
  glows.count = gl.length;
  glows.computeBoundingSphere();

  scene.add(glassMesh, ribMesh, dots, glows);
  return { first, count: glows.count };
}
