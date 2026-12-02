// Épave géante que la route traverse : coque éventrée (membrures en arc au-dessus de la route,
// bordages troués sur les flancs), proue à l'entrée, mât couché, lanternes oranges à l'intérieur.
// Tout est fusionné : 1 draw call pour le bois, 1 pour les lanternes, 1 pour leurs halos.
import { THREE } from '@kit/three.js';
import { paint, mergeGeometries } from './models.js';

const T = {
  ribEvery: 3.2, // m entre deux membrures
  height: 9, // m au sommet des membrures
  side: 1.2, // m de marge entre le mur et la coque
};

/** i0 : premier échantillon de la coque ; len : longueur en m. */
export function createWreck({ scene, track, rng, i0, len, colors }) {
  const { N, cx, cz, nx, nz, hill, step } = track;
  const n = Math.round(len / step);
  const W = track.wallAt + T.side;
  const parts = [];
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
  const idx = (k) => (i0 + k) % N;
  const P = (k, lat, y) => new THREE.Vector3(cx[idx(k)] + nx[idx(k)] * lat, hill[idx(k)] + y, cz[idx(k)] + nz[idx(k)] * lat);
  /** Une poutre entre deux points (boîte orientée). */
  const beam = (a, b, w, h, color) => {
    const d = tmpV.subVectors(b, a), L = d.length();
    const g = new THREE.BoxGeometry(w, h, L);
    tmpQ.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize());
    g.applyMatrix4(tmpM.compose(a.clone().add(b).multiplyScalar(0.5), tmpQ, tmpS.set(1, 1, 1)));
    parts.push(paint(g, color));
  };
  // profil de la coque (demi-section) : du bas du flanc jusqu'au sommet de la membrure
  const hull = (t) => { const th = t * Math.PI; return [Math.cos(th) * W, -1.5 + Math.sin(th) * (T.height + 1.5)]; };
  const ribK = Math.max(1, Math.round(T.ribEvery / step));
  const bow = Math.round(10 / step); // (la proue se resserre sur les 10 premiers mètres)
  for (let k = 0; k <= n; k += ribK) {
    const pinch = k < bow ? 0.55 + 0.45 * (k / bow) : 1;
    const broken = rng.next() < 0.3; // membrure cassée : il manque le haut
    const top = broken ? 0.3 + rng.next() * 0.25 : 1;
    const c = (k / ribK) % 2 ? colors.wood : colors.wood2;
    // de chaque côté, de 0 (bas) à la moitié (sommet) de l'arc
    for (const s of [1, -1]) {
      const steps = 6;
      for (let q = 0; q < steps; q++) {
        const t0 = (q / steps) * 0.5, t1 = ((q + 1) / steps) * 0.5;
        if (t1 > top * 0.5 + 0.001) break;
        const [l0, y0] = hull(t0), [l1, y1] = hull(t1);
        beam(P(k, s * l0 * pinch, y0), P(k, s * l1 * pinch, y1), 0.5, 0.5, c);
      }
    }
  }
  // quille au sommet (le pont du navire a disparu) et bordages sur les flancs, troués
  const plankK = Math.max(1, Math.round(4 / step));
  for (let k = 0; k + plankK <= n; k += plankK) {
    const pin = (kk) => (kk < bow ? 0.55 + 0.45 * (kk / bow) : 1);
    if (rng.next() < 0.8) beam(P(k, 0, T.height), P(k + plankK, 0, T.height), 0.7, 0.6, colors.wood2);
    for (const s of [1, -1]) {
      for (const t of [0.0, 0.06, 0.12, 0.18, 0.25, 0.32]) {
        if (rng.next() < 0.35) continue; // (trou dans la coque)
        const [l, y] = hull(t);
        beam(P(k, s * l * pin(k), y), P(k + plankK, s * l * pin(k + plankK), y), 0.25, 0.9, rng.next() < 0.5 ? colors.wood : colors.plank);
      }
    }
  }
  // proue : étrave pointue devant l'entrée ; mât couché en travers, au-dessus de la route
  const s0 = P(0, 0, T.height + 1), s1 = P(-Math.round(6 / step), 0, 3);
  beam(s1, s0, 0.8, 0.8, colors.wood2);
  const km = Math.round(n * 0.6);
  beam(P(km, -W - 6, 1), P(km + Math.round(8 / step), W + 4, T.height + 4), 0.9, 0.9, colors.wood);
  scene.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: colors.woodGlow })));

  // lanternes oranges accrochées aux membrures, avec halo
  const lamps = [];
  for (let k = ribK; k < n; k += ribK * 3) for (const s of [1, -1]) lamps.push(P(k, s * (W - 1.6), 5.5));
  const lm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: colors.lamp, fog: false }), lamps.length);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.25)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = gr;
  g2.fillRect(0, 0, 64, 64);
  const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: colors.lamp, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), lamps.length);
  lamps.forEach((p, q) => {
    lm.setMatrixAt(q, tmpM.makeTranslation(p.x, p.y, p.z));
    halo.setMatrixAt(q, tmpM.compose(p, tmpQ.identity(), tmpS.setScalar(5)));
  });
  for (const m of [lm, halo]) { m.computeBoundingSphere(); scene.add(m); }
  return {
    i0, i1: idx(n), halo, count: lamps.length,
    /** Les halos font face à la caméra. */
    render(camera) {
      for (let q = 0; q < lamps.length; q++) {
        halo.setMatrixAt(q, tmpM.compose(lamps[q], camera.quaternion, tmpS.setScalar(5)));
      }
      halo.instanceMatrix.needsUpdate = true;
    },
  };
}
