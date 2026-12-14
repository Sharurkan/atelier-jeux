// Terrain de la version PC : carrés emboîtés, fins près de la caméra (2,5 m), plus larges au loin, jusqu'à l'horizon.
// Les normales viennent du relief lui-même, pas des triangles : aucune facette. Les bords descendent un peu (jupe) : aucun jour.
import { THREE } from '@kit/three.js';

const N = 64, G = N + 3; // cases par côté ; points calculés, bord compris
const index = (() => {
  const I = [], V = N + 1, n = V * V;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * V + i, b = a + V; I.push(a, b, a + 1, b, b + 1, a + 1); } // mêmes triangles que sol.hauteur
  const bord = [];
  for (let i = 0; i < N; i++) bord.push(i); for (let j = 0; j < N; j++) bord.push(j * V + N); for (let i = N; i > 0; i--) bord.push(N * V + i); for (let j = N; j > 0; j--) bord.push(j * V);
  bord.forEach((a, k) => { const q = (k + 1) % bord.length, b = bord[q]; I.push(a, b, n + k, b, n + q, n + k); });
  return { I: new THREE.BufferAttribute(new Uint16Array(I), 1), bord };
})();
const NV = (N + 1) ** 2 + index.bord.length;

export function createTerrain({ scene, sol, maille, matiere, niveaux = 7, horizon = 9000 }) {
  const racine = maille * N * 2 ** (niveaux - 1), cases = new Map(), groupe = new THREE.Group();
  groupe.name = 'terrain'; // repéré par outils/defauts.js
  groupe.matiere = matiere;
  Object.defineProperty(groupe, 'material', { get: () => groupe.matiere, set: (m) => { groupe.matiere = m; for (const o of groupe.children) o.material = m; } });
  scene.add(groupe);
  let file = [], cours = null, tour = 0;
  const cle = (n, a, b) => (n * 4096 + a + 2048) * 4096 + b + 2048;
  function* fabriquer(c) {
    const pas = 2 ** c.n, m = pas * maille, h = new Float32Array(G * G), a0 = c.a * N * pas, b0 = c.b * N * pas;
    for (let j = 0; j < G; j++) { for (let i = 0; i < G; i++) h[j * G + i] = sol.noeud(a0 + (i - 1) * pas, b0 + (j - 1) * pas, c.n < 1); yield; }
    const p = new Float32Array(NV * 3), q = new Int8Array(NV * 4), V = N + 1;
    let y0 = 1e9, y1 = -1e9;
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
      const k = j * V + i, g = (j + 1) * G + i + 1, dx = (h[g - 1] - h[g + 1]) / (2 * m), dz = (h[g - G] - h[g + G]) / (2 * m), l = 127 / Math.hypot(dx, 1, dz);
      p[k * 3] = i * m; p[k * 3 + 1] = h[g]; p[k * 3 + 2] = j * m;
      q[k * 4] = dx * l; q[k * 4 + 1] = l; q[k * 4 + 2] = dz * l;
      if (h[g] < y0) y0 = h[g]; if (h[g] > y1) y1 = h[g];
    }
    const jupe = 1 + m * 0.12;
    index.bord.forEach((s, i) => { const k = V * V + i; p[k * 3] = p[s * 3]; p[k * 3 + 1] = p[s * 3 + 1] - jupe; p[k * 3 + 2] = p[s * 3 + 2]; for (let t = 0; t < 3; t++) q[k * 4 + t] = q[s * 4 + t]; });
    const g = new THREE.BufferGeometry(), T = N * m;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true));
    g.setIndex(index.I);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(T / 2, (y0 + y1) / 2, T / 2), Math.hypot(T / 2, T / 2, (y1 - y0) / 2 + jupe));
    const o = (c.o = new THREE.Mesh(g, groupe.matiere));
    o.position.set(c.a * T, 0, c.b * T); o.receiveShadow = true; o.matrixAutoUpdate = false; o.updateMatrix(); o.visible = false;
    groupe.add(o); groupe.updateMatrixWorld(true);
  }
  const prendre = (n, a, b) => { const k = cle(n, a, b); let c = cases.get(k); if (!c) { cases.set(k, (c = { n, a, b, k, o: null, vu: tour, file: false })); } c.vu = tour; return c; };
  const demander = (c, d) => { c.d = d; if (!c.o && !c.file) { c.file = true; file.push(c); } };
  // x, z : caméra ; tout = true : tout fabriquer maintenant (départ, saut)
  function choisir(c, x, z, out) {
    const T = maille * N * 2 ** c.n, dx = Math.max(0, Math.abs(x - (c.a + 0.5) * T) - T / 2), dz = Math.max(0, Math.abs(z - (c.b + 0.5) * T) - T / 2), d = Math.hypot(dx, dz);
    if (d > horizon) return;
    if (c.n && d < T * 1.5) {
      const E = [0, 1, 2, 3].map((i) => prendre(c.n - 1, c.a * 2 + (i & 1), c.b * 2 + (i >> 1)));
      for (const e of E) demander(e, d + e.n);
      if (E.every((e) => e.o)) { for (const e of E) choisir(e, x, z, out); return; }
    }
    demander(c, d);
    if (c.o) out.push(c.o);
  }
  let montres = [];
  function update(x, z, { budget = 2.5, tout = false } = {}) {
    tour++;
    for (let t = 0; t < (tout ? niveaux + 2 : 1); t++) {
      const out = [], r0x = Math.floor((x - horizon) / racine), r1x = Math.floor((x + horizon) / racine), r0z = Math.floor((z - horizon) / racine), r1z = Math.floor((z + horizon) / racine);
      for (let a = r0x; a <= r1x; a++) for (let b = r0z; b <= r1z; b++) choisir(prendre(niveaux - 1, a, b), x, z, out);
      for (const o of montres) o.visible = false;
      for (const o of out) o.visible = true;
      montres = out;
      if (!file.length && !cours) break;
      file.sort((p, q) => q.d - p.d);
      const fin = tout ? Infinity : performance.now() + budget;
      while ((cours || file.length) && performance.now() < fin) {
        if (!cours) { const c = file.pop(); cours = { c, g: fabriquer(c) }; }
        while (performance.now() < fin) if (cours.g.next().done) { cours = null; break; }
      }
    }
    if (tour % 240 === 0) for (const c of cases.values()) if (tour - c.vu > 1200 && !c.file) { cases.delete(c.k); if (c.o) { groupe.remove(c.o); c.o.geometry.dispose(); } } else if (c.o) c.file = false;
  }
  return { groupe, update, get enAttente() { return file.length + (cours ? 1 : 0); } };
}
