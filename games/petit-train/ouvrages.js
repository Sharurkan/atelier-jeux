// Ouvrages de notre ligne (OpenStreetMap) : ponts sur les canaux, la Haine, les routes et la ligne à grande vitesse,
// court tunnel sous l'autoroute à Blaton. Les poutres sont hors du gabarit de toutes les voies.
import { THREE } from '@kit/three.js';
import { box, merge } from './decor.js';
import { ORDRE } from './quais.js';
import { souterrains } from './acces.js';

const COL = { acier: '#5d6b62', acier2: '#4a564f', dalle: '#98948a', dalle2: '#7f7b72', garde: '#8d9396' };

export function createOuvrages({ scene, track, line, sol, voies, data, sous = [], creux, herbe }) {
  const couloirs = souterrains(line, track);
  const { fe, fn } = line.rot;
  const L = {}, F = {};
  const ul = (e, n) => { track.locate(e * fn - n * fe, -(e * fe + n * fn), L); return L.u; };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.1 });
  const groupes = [];
  const bords = (u) => { const V = voies.coupe(u).filter((l) => Math.abs(l) < 14); return V.length ? [Math.min(...V), Math.max(...V)] : [0, 4.5]; };
  // pièce posée dans le repère de la voie : x latéral, z vers l'arrière
  const poser = (g, u) => { track.frame(u, F); return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(F.x, 0, F.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), F.yaw), new THREE.Vector3(1, 1, 1))); };

  const liste = data.rails.map(([t, a, b, c, d]) => [t, ...[ul(a, b), ul(c, d)].sort((p, q) => p - q)]).filter((q) => q[0] || q[2] - q[1] > 20 || !couloirs.some((v) => v > q[1] - 8 && v < q[2] + 8));
  const { lat, lon, e, n } = line.origin;
  for (const [la, lo] of sous) { // rue sous les rails dont OpenStreetMap n'indique pas le pont
    const u = ul((lo - lon) * Math.cos((lat * Math.PI) / 180) * 111320 - e, (la - lat) * 110540 - n);
    if (couloirs.some((v) => Math.abs(v - u) < 10)) continue;
    if (!liste.some((q) => u > q[1] - 12 && u < q[2] + 12)) liste.push([0, u - 8, u + 8]);
  }
  for (let [tunnel, u0, u1] of liste) {
    if (u1 - u0 < 4) continue;
    if (tunnel) { faireTunnel(u0 - 4, u1 + 4); continue; }
    u0 -= 2; u1 += 2;
    const P = [], long = u1 - u0, grand = long > 34, n = Math.ceil(long / 4);
    for (let i = 0; i < n; i++) {
      const u = u0 + ((i + 0.5) * long) / n, l = long / n + 0.03, [g, r] = bords(u), m = (g + r) / 2, w = r - g;
      const t = [box(w + 13, 0.95, l, m, -1.3, 0, COL.dalle2)];
      for (const s of [-1, 1]) {
        const x = s < 0 ? g : r;
        t.push(box(2.5, 0.12, l, x + s * 5.4, -0.02, 0, COL.dalle), box(0.14, 0.9, l, x + s * 6.6, -0.5, 0, grand ? COL.acier : COL.dalle));
        if (grand) t.push( // poutre à âme pleine : semelles, raidisseurs
          box(0.07, 2.0, l, x + s * 4.1, 0.75, 0, COL.acier), box(0.5, 0.07, l, x + s * 4.1, 1.77, 0, COL.acier2), box(0.42, 1.95, 0.05, x + s * 4.1, 0.75, 0, COL.acier2), box(0.42, 1.95, 0.05, x + s * 4.1, 0.75, l / 2, COL.acier2));
        else t.push(box(0.3, 0.75, l, x + s * 4.1, 0.35, 0, COL.dalle), box(0.42, 0.08, l, x + s * 4.1, 0.76, 0, COL.dalle2));
        // garde-corps de la piste de service
        t.push(box(0.05, 1.1, 0.05, x + s * 6.55, 0.55, 0, COL.garde), box(0.05, 1.1, 0.05, x + s * 6.55, 0.55, l / 2, COL.garde), box(0.04, 0.04, l, x + s * 6.55, 1.08, 0, COL.garde), box(0.04, 0.04, l, x + s * 6.55, 0.6, 0, COL.garde));
      }
      if (long > 50 && i && Math.floor((i * long) / n / 26) !== Math.floor(((i - 1) * long) / n / 26)) t.push(box(w + 10, 12, 1.4, m, -7.6, 0, COL.dalle)); // pile dans l'eau
      P.push(poser(merge(t), u));
    }
    for (const u of [u0, u1]) { const [g, r] = bords(u); P.push(poser(merge([box(r - g + 13.4, 12, 1, (g + r) / 2, -7.1, 0, COL.dalle)]), u)); }
    ajoute(merge(P), u0, u1);
  }

  function ajoute(geo, u0, u1, m = mat, ordre = ORDRE.fosse) {
    const o = new THREE.Mesh(geo, m);
    o.renderOrder = ordre;
    o.receiveShadow = true;
    o.visible = false;
    scene.add(o);
    groupes.push({ o, u0, u1 });
  }

  // Tunnel : dalle et murs, talus d'herbe de chaque côté, têtes en béton
  function faireTunnel(u0, u1) {
    const P = [], n = Math.ceil((u1 - u0) / 5), Y = 7.5;
    for (let i = 0; i < n; i++) {
      const u = u0 + ((i + 0.5) * (u1 - u0)) / n, l = (u1 - u0) / n + 0.05, [g, r] = bords(u), m = (g + r) / 2, w = r - g + 7.6;
      P.push(poser(merge([box(w + 1, 0.5, l, m, Y, 0, COL.dalle2), box(0.5, Y + 1, l, m - w / 2 - 0.25, Y / 2 - 0.4, 0, COL.dalle2), box(0.5, Y + 1, l, m + w / 2 + 0.25, Y / 2 - 0.4, 0, COL.dalle2)]), u));
    }
    for (const [u, s] of [[u0, 1], [u1, -1]]) { // tête : bandeau et murs en aile
      const [g, r] = bords(u), m = (g + r) / 2, w = r - g + 7.6, t = [box(w + 4, 1.5, 0.6, m, Y + 0.35, 0, COL.dalle)];
      for (const k of [-1, 1]) for (let i = 0; i < 6; i++) t.push(box(0.5, Y + 1 - i * 1.3, 2.05, m + k * (w / 2 + 0.25), (Y + 1 - i * 1.3) / 2 - 0.9, s * (1 + i * 2), COL.dalle));
      P.push(poser(merge(t), u));
    }
    ajoute(merge(P), u0, u1, mat, 0);
    // talus : sommet 12 m puis pente, plus bas aux deux têtes
    const pos = [], uv = [], idx = [], X = [0, 8, 16, 26, 38, 52, 68], N = 26;
    for (const k of [-1, 1]) {
      const b0 = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        const e = -14 + (i * (u1 - u0 + 28)) / N, u = u0 + e, bout = Math.max(0, -e, e - (u1 - u0));
        const [g, r] = bords(u), w = (r - g) / 2 + 3.9, m = (g + r) / 2;
        track.frame(u, F);
        for (const x of X) {
          const l = m + k * (w + x), px = F.x + F.rx * l, pz = F.z + F.rz * l, s = sol.hauteur(px, pz);
          pos.push(px, Math.max(s - 0.4, Y + 0.3 - bout * 0.62 - Math.max(0, x - 10) * 0.17), pz);
          uv.push(px * 0.12, pz * 0.12);
          if (Math.abs(l) > 9) creux.note(px, pz);
        }
        if (i) for (let j = 1; j < X.length; j++) { const a = b0 + (i - 1) * X.length + j - 1, c = a + X.length; idx.push(...(k > 0 ? [a, a + 1, c, a + 1, c + 1, c] : [a, c, a + 1, a + 1, c, c + 1])); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    ajoute(g, u0 - 14, u1 + 14, herbe, 0);
  }
  function update(camU, avant) { for (const g of groupes) g.o.visible = camU > g.u0 - avant && camU < g.u1 + 120; }
  return { update, groupes };
}
