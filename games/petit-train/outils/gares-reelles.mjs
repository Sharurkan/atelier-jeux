// Vrais bâtiments de gare là où le choix automatique (« le plus grand ») se trompe, et bâtiments voisins qui ont leur modèle.
//   node gares-reelles.mjs    (depuis outils/, après emprises.mjs) : complète stations[] de ligne.json et ligne-retour.json
import fs from 'node:fs';
import { distRect } from './gares.mjs';
// quatre coins OpenStreetMap (PICC), longueur d'abord
const REEL = {
  Blaton: {
    gare: [[50.505238, 3.666444], [50.505186, 3.66636], [50.505441, 3.665976], [50.505492, 3.666059]],
    blaton_bloc: [[50.504994, 3.666891], [50.504921, 3.666772], [50.505131, 3.666456], [50.505203, 3.666574]],
    blaton_tech: [[50.506925, 3.665154], [50.506843, 3.665009], [50.507179, 3.664536], [50.507262, 3.664681]],
  },
};
for (const nom of ['ligne', 'ligne-retour']) {
  const f = new URL(`../assets/${nom}.json`, import.meta.url), J = JSON.parse(fs.readFileSync(f));
  const fb = new URL(`../assets/${nom}.bin`, import.meta.url), bin = fs.readFileSync(fb), e = J.index.find((q) => q.name === 'buildings');
  const B = new Float32Array(bin.buffer.slice(bin.byteOffset + e.off, bin.byteOffset + e.off + e.len * 4));
  const O = J.origin, { fe, fn } = J.rot, KX = Math.cos((O.lat * Math.PI) / 180) * 111320;
  const W = ([la, lo]) => { const E = (lo - O.lon) * KX - O.e, n = (la - O.lat) * 110540 - O.n; return [E * fn - n * fe, -(E * fe + n * fn)]; };
  const ligne = J.index.find((q) => q.name === 'voies'), V = new Float32Array(bin.buffer.slice(bin.byteOffset + ligne.off, bin.byteOffset + ligne.off + ligne.len * 4));
  // voie parcourue : la première, un point tous les J.step mètres
  const locate = (x, z) => { let m = 1e9, u = 0, lat = 0, k = 0; for (let i = 0; i < J.n; i++) { const d = Math.hypot(V[i * 5] - x, V[i * 5 + 1] - z); if (d < m) { m = d; k = i; } } const a = Math.max(0, k - 1), b = Math.min(J.n - 1, k + 1), dx = V[b * 5] - V[a * 5], dz = V[b * 5 + 1] - V[a * 5 + 1], l = Math.hypot(dx, dz); lat = ((x - V[k * 5]) * -dz + (z - V[k * 5 + 1]) * dx) / l; u = k * J.step + ((x - V[k * 5]) * dx + (z - V[k * 5 + 1]) * dz) / l; return { u, lat }; };
  const rect = (P) => {
    const q = P.map(W), m = [0, 1].map((i) => q.reduce((s, p) => s + p[i] / 4, 0)), h = (a, b) => Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1]);
    const L = locate(...m);
    return { x: +m[0].toFixed(2), z: +m[1].toFixed(2), w: +((h(2, 1) + h(3, 0)) / 2).toFixed(2), d: +((h(1, 0) + h(3, 2)) / 2).toFixed(2), ang: +Math.atan2(q[2][1] - q[1][1], q[2][0] - q[1][0]).toFixed(4), lat: +L.lat.toFixed(1), u: Math.round(L.u) };
  };
  let vides = 0;
  for (const st of J.stations) {
    const R = REEL[st.name]; if (!R) continue;
    const b = rect(R.gare), s = Math.sign(b.lat), n = [-Math.sin(b.ang), Math.cos(b.ang)], ref = locate(b.x + n[0] * 5, b.z + n[1] * 5).lat * s > b.lat * s ? 1 : -1;
    st.bat = { ...b, parvis: 24, rue: [+(n[0] * ref).toFixed(4), +(n[1] * ref).toFixed(4)] };
    st.annexes = Object.entries(R).filter(([k]) => k !== 'gare').map(([modele, P]) => ({ modele, ...rect(P) }));
    for (const r of [st.bat, ...st.annexes]) for (let i = 0; i < B.length; i += 8) if (B[i + 6] && Math.hypot(B[i + 1] - r.x, B[i + 2] - r.z) < 60) {
      const q = { x: B[i + 1], z: B[i + 2], w: B[i + 3], d: B[i + 4], ang: B[i + 5] }, c = Math.cos(q.ang), k = Math.sin(q.ang); let touche = distRect(q, r.x, r.z) < 1;
      for (let a = -2; a <= 2; a++) for (let e2 = -2; e2 <= 2; e2++) if (distRect(r, q.x + (c * a * q.w) / 4 - (k * e2 * q.d) / 4, q.z + (k * a * q.w) / 4 + (c * e2 * q.d) / 4) < 0.5) touche = true;
      if (touche) { B[i + 6] = 0; vides++; }
    }
    console.log(nom, st.name, JSON.stringify(st.bat), JSON.stringify(st.annexes));
  }
  Buffer.from(B.buffer).copy(bin, e.off);
  fs.writeFileSync(fb, bin); fs.writeFileSync(f, JSON.stringify(J));
  console.log(nom, 'bâtiments remplacés par un modèle :', vides);
}
