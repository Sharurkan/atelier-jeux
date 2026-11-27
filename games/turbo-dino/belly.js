// T-rex géant couché dans le désert (repris de l'ancien jeu, version allégée) : la route entre dans
// sa gueule grande ouverte (on passe entre les crocs), file dans sa gorge puis dans un long tunnel
// de chair rouge (côtes blanches, bulles qui brillent) et ressort sous sa queue.
// Le T-rex est celui du pont, couché dans Blender (assets/trex-couche.glb) ; le tunnel est généré.
//
// Repère de la piste : d = mètres le long de la route depuis les lèvres, l = latéral, y = hauteur.
// Le tunnel est fait de faces tournées vers l'intérieur : du dehors, on ne voit que la peau.
// Dedans, on ne voit plus rien du monde : main.js n'affiche alors que le calque INSIDE
// (route, karts, ventre...), ce qui retire d'un coup la forêt, la mer, le volcan et les dinos.
import { THREE } from '@kit/three.js';
import { mergeGeometries, paint } from './models.js';

export const INSIDE = 1; // calque three.js des objets visibles depuis le ventre

const doux = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createBelly({ scene, track, look, gltf, center }) {
  const { N, step, cx, cz, nx, nz } = track;
  const B = track.belly;
  const L = B.len; // des lèvres au bassin (m)
  let LT = L; // fin du tunnel : là où le corps ne couvre plus la route (mesuré sur le modèle)
  const fitW = new Float32Array(160).fill(1e9), fitH = new Float32Array(160).fill(1e9); // place dans le corps, par mètre
  const V = { dGorge: 4, dTube: 11, dJoint: 26, dLarge: 34, murTube: 9.6, hautTube: 9.5, dCou: 26, echelle: 24 };
  const group = new THREE.Group();
  scene.add(group);

  // ---------- repère de la piste ----------
  const T = new THREE.Vector3();
  function point(d, l, y, v = new THREE.Vector3()) {
    const s = B.i0 + d / step;
    const i0 = Math.floor(s), f = s - i0, i = ((i0 % N) + N) % N, j = (i + 1) % N;
    const px = cx[i] + (cx[j] - cx[i]) * f, pz = cz[i] + (cz[j] - cz[i]) * f;
    let ex = nx[i] + (nx[j] - nx[i]) * f, ez = nz[i] + (nz[j] - nz[i]) * f;
    const n = Math.hypot(ex, ez);
    return v.set(px + (ex / n) * l, y, pz + (ez / n) * l);
  }
  /** Tangente (sens de la course) à d. */
  function tangent(d) {
    const i = ((B.i0 + Math.round(d / step)) % N + N) % N, j = (i + 1) % N;
    return T.set(cx[j] - cx[i], 0, cz[j] - cz[i]).normalize();
  }
  /** (d, l) d'un point du monde, près du T-rex. */
  function local(x, z) {
    let best = 1e18, bk = 0;
    for (let k = -20; k <= B.n + 40; k++) {
      const i = ((B.i0 + k) % N + N) % N;
      const dd = (x - cx[i]) ** 2 + (z - cz[i]) ** 2;
      if (dd < best) { best = dd; bk = k; }
    }
    const i = ((B.i0 + bk) % N + N) % N, j = (i + 1) % N;
    const tx = cx[j] - cx[i], tz = cz[j] - cz[i], tl = Math.hypot(tx, tz);
    const dx = x - cx[i], dz = z - cz[i];
    return { d: bk * step + (dx * tx + dz * tz) / tl, l: dx * nx[i] + dz * nz[i] };
  }
  /** Repère (latéral, haut, avant) à d, pour poser une pièce dessinée en (l, y, avant). */
  function repere(d) {
    const i = ((B.i0 + Math.round(d / step)) % N + N) % N;
    const t = tangent(d);
    return new THREE.Matrix4().makeBasis(new THREE.Vector3(nx[i], 0, nz[i]), new THREE.Vector3(0, 1, 0), t.clone()).setPosition(point(d, 0, 0));
  }
  // côté extérieur du circuit à la sortie (la queue s'y enroule)
  const ext = (() => {
    const i = B.i1;
    return Math.sign((cx[i] - center.x) * nx[i] + (cz[i] - center.z) * nz[i]) || 1;
  })();

  // ---------- paroi du tunnel ----------
  let topGorge = 9.2; // hauteur de la gorge à l'entrée (réglée sur la bouche, une fois la tête mesurée)
  function paroi(d) {
    const g = doux(V.dTube, V.dLarge, d), e = doux(LT - 7, LT, d);
    const k = Math.max(0, Math.min(159, Math.round(d)));
    return { W: Math.max(5.6, Math.min(5.4 + (V.murTube - 5.4) * g + 1.2 * e, fitW[k])), H: Math.max(7, Math.min(topGorge + (V.hautTube - topGorge) * g + 1.3 * e, fitH[k])) };
  }

  const C = (c) => new THREE.Color(c);
  const CHAIR = [C(look.flesh), C(look.fleshLight), C(look.fleshDark), C(look.fleshPink)];
  const couleurChair = (k, m) => (k % 12 < 2 ? CHAIR[2] : m >= 7 && m <= 8 ? CHAIR[3] : (m + (k >> 2)) % 2 ? CHAIR[0] : CHAIR[1]);
  const matChair = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: look.fleshGlow });
  const M = 16;
  const ptParoi = (d, m, v) => {
    const { W, H } = paroi(d), a = (m / M) * Math.PI;
    const b = 1 + 0.035 * Math.sin(d * 0.9 + m * 1.7) + 0.025 * Math.sin(d * 2.3 - m * 3.1); // plis de chair
    return point(d, Math.cos(a) * W * b, Math.sin(a) * H * b, v);
  };
  let tube = null, skin = null;
  function buildTube() {
    const pos = [], col = [];
    const A = new THREE.Vector3(), Bv = new THREE.Vector3(), Cv = new THREE.Vector3(), D = new THREE.Vector3();
    const n = Math.ceil((LT - V.dGorge) / step);
    for (let k = 0; k < n; k++) {
      const d0 = V.dGorge + k * step, d1 = Math.min(LT, d0 + step);
      for (let m = 0; m < M; m++) {
        const c = couleurChair(k, m);
        ptParoi(d0, m, A); ptParoi(d1, m, Bv); ptParoi(d0, m + 1, Cv); ptParoi(d1, m + 1, D);
        for (const p of [A, Bv, Cv, Bv, D, Cv]) {
          pos.push(p.x, p.y, p.z);
          col.push(c.r, c.g, c.b);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    // (l'ordre des sommets fait regarder les faces vers l'intérieur : on vérifie avec la normale du haut)
    tube = new THREE.Mesh(g, matChair);
    group.add(tube);
    // dehors du tunnel couleur peau : là où il dépasse du corps (sous la gorge), on voit une gorge épaisse
    {
      const top = new THREE.Color(look.trexHide[0]), low = new THREE.Color(look.trexHide[1]), c = new THREE.Color(), mouthCol = new THREE.Color(look.trexMouth);
      const pa = g.attributes.position, hc = new Float32Array(pa.count * 3);
      for (let k = 0; k < pa.count; k++) {
        const m = Math.floor(k / 6) % M; // (6 sommets par case, M cases par anneau)
        c.copy(low).lerp(top, Math.sin(((m + 0.5) / M) * Math.PI) ** 3);
        hc.set([c.r, c.g, c.b], k * 3);
      }
      const hg = new THREE.BufferGeometry();
      hg.setAttribute('position', pa);
      hg.setAttribute('normal', g.attributes.normal);
      // texture de la peau : chaque point du dehors prend les coordonnées de texture du point de peau le plus
      // proche (sous la gorge, le tunnel se fond dans le cou au lieu de faire un bloc uni)
      if (false && skin) { // (essai : texture de la peau voisine ; les coutures de la texture faisaient un patchwork)
        const sp = skin.pos, su = skin.uv, ns = sp.length / 3, uv = new Float32Array(pa.count * 2);
        for (let k = 0; k < pa.count; k++) {
          const x = pa.getX(k), y = pa.getY(k), z = pa.getZ(k);
          let best = Infinity, bi = 0;
          for (let q = 0; q < ns; q++) {
            const dx = sp[q * 3] - x, dy = sp[q * 3 + 1] - y, dz = sp[q * 3 + 2] - z, dd = dx * dx + dy * dy + dz * dz;
            if (dd < best) { best = dd; bi = q; }
          }
          uv[k * 2] = su[bi * 2];
          uv[k * 2 + 1] = su[bi * 2 + 1];
          // dans la gueule ouverte : sombre, comme l'intérieur des joues
          const dk = V.dGorge + Math.floor(k / (6 * M)) * step, mk = doux(V.dGorge + 9, V.dGorge + 16, dk);
          c.setRGB(1, 1, 1).lerp(mouthCol, 1 - mk);
          hc.set([c.r, c.g, c.b], k * 3);
        }
        hg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      }
      hg.setAttribute('color', new THREE.BufferAttribute(hc, 3));
      group.add(new THREE.Mesh(hg, new THREE.MeshLambertMaterial({ map: skin?.map ?? null, vertexColors: true, side: THREE.BackSide })));
    }
    // côtes blanches qui enjambent la route
    const ribs = [];
    for (let d = V.dLarge + 2; d < LT - 8; d += 11) {
      const { W, H } = paroi(d);
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, m) => {
        const a = (m / 12) * Math.PI;
        return point(d, Math.cos(a) * (W - 0.35), Math.sin(a) * (H - 0.35));
      }));
      ribs.push(paint(new THREE.TubeGeometry(curve, 28, 0.55, 6, false), look.bone));
    }
    group.add(new THREE.Mesh(mergeGeometries(ribs), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: look.boneDark, emissiveIntensity: 0.25 })));
  }

  // bulles lumineuses sur les parois (elles palpitent)
  const NB = 40;
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), NB);
  const bubbleInfo = [];
  {
    const c = new THREE.Color();
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < NB; n++) {
      const d = V.dJoint + 1 + rnd() * (LT - V.dJoint - 5), m = 2 + rnd() * (M - 4);
      bubbleInfo.push({ d, m, p: new THREE.Vector3(), s: 0.6 + rnd() * 1.2, ph: rnd() * 6.3 });
      bubbles.setColorAt(n, c.set(look.bellyGlow[n % look.bellyGlow.length]));
    }
  }
  bubbles.frustumCulled = false;
  group.add(bubbles);

  // rochers le long de l'entonnoir : ce sont eux qui resserrent la voie jusqu'à la gueule
  {
    const parts = [];
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 2; k <= B.funnelN; k += 3) {
      const i = (B.i0 - k + N) % N, lim = track.limitAt(i);
      if (lim > track.wallAt - 0.4) continue;
      for (const s of [1, -1]) {
        const r = 1.5 + rnd() * 0.9;
        const g = new THREE.DodecahedronGeometry(r, 0).scale(1, 0.8 + rnd() * 0.4, 1).rotateY(rnd() * 6);
        g.translate(cx[i] + nx[i] * s * (lim + r * 0.8), r * 0.45, cz[i] + nz[i] * s * (lim + r * 0.8));
        const n = g.index ? g.toNonIndexed() : g;
        const cc = new THREE.Color(rnd() < 0.5 ? look.rock : look.boneDark), cnt = n.attributes.position.count, col = new Float32Array(cnt * 3);
        for (let q = 0; q < cnt; q++) col.set([cc.r, cc.g, cc.b], q * 3);
        n.setAttribute('color', new THREE.BufferAttribute(col, 3));
        n.deleteAttribute('uv');
        n.deleteAttribute('normal');
        parts.push(n);
      }
    }
    if (parts.length) group.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  }
  // ---------- le T-rex couché : le T-rex du pont, couché dans Blender (assets/trex-couche.glb) ----------
  // Le modèle (museau vers +z) est posé dans le repère de la route et plié pour suivre le virage :
  // chaque sommet (x, y, z) devient le point (d, l, y) de la route, d = distance depuis le bout du museau.
  // On retire ensuite ce qui gêne : les dents dans la voie, l'intérieur du tunnel, l'arrière au-dessus
  // de la sortie. Une seule pièce (6 000 triangles), une seule texture.
  {
    let src = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (o.isMesh && !src) src = o;
    });
    const geo = src.geometry.clone().applyMatrix4(src.matrixWorld);
    for (const a of ['tangent', 'uv1', 'uv2']) if (geo.attributes[a]) geo.deleteAttribute(a);
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, k) => k));
    const pa = geo.attributes.position, n = pa.count;
    // repères du modèle : bout du museau (z max), plan de symétrie (x), plancher de la gueule
    let zS = -Infinity;
    for (let k = 0; k < n; k++) zS = Math.max(zS, pa.getZ(k));
    const HIP_Z = 0.2257; // bassin (mesuré dans Blender) : la route ressort à l'arrière, sous la queue
    const S = L / (zS - HIP_Z), WS = 1.6; // échelle (et un peu plus large : le tunnel doit tenir dedans)
    const xm = 0.0055;
    // plancher de la gueule : le plus grand vide vertical sur l'axe, juste derrière les crocs
    const ys = [];
    for (let k = 0; k < n; k++) {
      const d = (zS - pa.getZ(k)) * S;
      if (d > 3 && d < 9 && Math.abs(pa.getX(k) - xm) * S < 1.5) ys.push(pa.getY(k));
    }
    ys.sort((a, b) => a - b);
    let yF = ys[0], gapM = 0;
    for (let k = 1; k < ys.length; k++) if (ys[k] - ys[k - 1] > gapM) { gapM = ys[k] - ys[k - 1]; yF = ys[k - 1]; }
    const gape = gapM * S;
    topGorge = Math.min(9.2, Math.max(5.5, gape - 0.6));
    // fond de la gueule (la gorge) : là où le vide entre les mâchoires se referme, sur l'axe.
    // Le tunnel ne commence qu'ici : la gueule reste la vraie bouche du modèle.
    {
      const gapAt = (d0) => {
        const yy = [];
        for (let k = 0; k < n; k++) {
          const d = (zS - pa.getZ(k)) * S;
          if (Math.abs(d - d0) < 0.8 && Math.abs(pa.getX(k) - xm) * S < 1.5) yy.push((pa.getY(k) - yF) * S);
        }
        yy.sort((a, b) => a - b);
        let g = 0;
        for (let q = 1; q < yy.length; q++) if (yy[q] > -0.5) g = Math.max(g, yy[q] - Math.max(-0.5, yy[q - 1]));
        return g;
      };
      let open = false, dG = 6;
      for (let d = 2; d < 45; d += 0.5) {
        const g = gapAt(d);
        if (g > 4) open = true;
        else if (open && g < 3) { dG = d; break; }
      }
      V.dGorge = dG;
      V.dTube = dG + 5;
      V.dJoint = dG + 12;
      V.dLarge = dG + 18;
      group.userData.gorge = dG;
    }
    const side = ext; // la queue s'enroule côté extérieur du circuit
    const D = new Float32Array(n), Lt = new Float32Array(n), Y = new Float32Array(n);
    const nrm = geo.attributes.normal, LT0 = L * 0.9; // (fin du tunnel estimée avant la mesure : le bassin)
    const v = new THREE.Vector3();
    for (let k = 0; k < n; k++) {
      D[k] = (zS - pa.getZ(k)) * S;
      Lt[k] = (pa.getX(k) - xm) * S * WS * side;
      Y[k] = (pa.getY(k) - yF) * S - 0.05;
      const wI = doux(V.dGorge + 3, V.dGorge + 9, D[k]) * (1 - doux(LT0 - 4, LT0 + 2, D[k]));
      if (wI > 0 && Y[k] > 0.2 && nrm) {
        const { W, H } = paroi(D[k]), Wt = W + 1.3, Ht = H + 1.3;
        const e = (Lt[k] / Wt) ** 2 + (Y[k] / Ht) ** 2;
        const out = nrm.getX(k) * side * Lt[k] / (Wt * Wt) + nrm.getY(k) * Y[k] / (Ht * Ht); // (peau : normale vers le dehors)
        if (e < 1 && out > 0) {
          const kk = 1 + (1 / Math.sqrt(Math.max(e, 0.05)) - 1) * wI;
          Lt[k] *= kk;
          Y[k] *= kk;
        }
      }
      point(D[k], Lt[k], Y[k], v);
      pa.setXYZ(k, v.x, v.y, v.z);
    }
    pa.needsUpdate = true;
    // place dans le corps, mètre par mètre (lancers de rayons depuis la route) : demi-largeur à hauteur
    // de kart, et hauteur de la peau au-dessus de la route
    {
      geo.computeBoundingSphere();
      geo.computeBoundingBox(); // (celle du fichier ne vaut plus : les sommets ont bougé)
      const probe = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      const ray = new THREE.Raycaster(), o = new THREE.Vector3(), q = new THREE.Vector3(), dir = new THREE.Vector3(), hits = [];
      const cast = (d, l, y, dx, dy, dz) => {
        point(d, l, y, o);
        ray.set(o, dir.set(dx, dy, dz).normalize());
        ray.far = 100;
        hits.length = 0;
        ray.intersectObject(probe, false, hits);
        return hits.length ? hits[0].distance : 0;
      };
      const raw = new Float32Array(160), rawH = new Float32Array(160), ht = new Float32Array(160);
      for (let b = 0; b < 160; b++) {
        const i = ((B.i0 + Math.round(b / step)) % N + N) % N;
        let w = 1e9;
        // (depuis l'extérieur vers la route : on touche la peau, pas l'intérieur de la bouche)
        // (par côté : la peau la plus à l'extérieur sur la hauteur d'un kart ; puis le côté le plus étroit)
        for (const sgn of [1, -1]) {
          let ws = 0;
          for (const y of [1.5, 3, 4.5, 6]) {
            const h = cast(b, sgn * 60, y, -nx[i] * sgn, 0, -nz[i] * sgn);
            if (h) ws = Math.max(ws, 60 - h);
          }
          w = Math.min(w, ws);
        }
        const top = cast(b, 0, 80, 0, -1, 0);
        ht[b] = top ? 80 - top : 0;
        raw[b] = w > 0 ? w - 1.2 : 1e9;
        rawH[b] = ht[b] > 0.3 ? ht[b] - 1.2 : 1e9;
      }
      for (let b = 0; b < 160; b++) {
        for (let k = Math.max(0, b - 2); k <= Math.min(159, b + 2); k++) {
          fitW[b] = Math.min(fitW[b], raw[k]);
          fitH[b] = Math.min(fitH[b], rawH[k]);
        }
      }
      // fin du tunnel : tant que le dos (ou la queue relevée) couvre la route
      let e = Math.round(L * 0.78); // (on part du milieu du corps, après le cou)
      while (e < 158 && ht[e + 1] > 7.5 && fitW[e + 1] >= 4) e++;
      LT = Math.max(V.dLarge + 10, e - 1);
      group.userData.fit = { LT, w: Array.from(fitW.slice(0, 100), (x) => +Math.min(99, x).toFixed(1)), h: Array.from(fitH.slice(0, 100), (x) => +Math.min(99, x).toFixed(1)) };
    }
    // les karts restent dans le tunnel (murs invisibles à la largeur réelle)
    track.belly.fit = (d) => (d < V.dGorge ? 99 : paroi(d).W - 1.4);
    // ce qui gêne la route
    const remove = (d, l, y) => {
      if (d > -4 && d < V.dGorge + 3 && Math.abs(l) < B.mouth + 0.9 && y > -0.5 && y < 3.4) return true; // crocs dans la voie
      if (d > LT + 0.5 && d < LT + 40 && Math.abs(l) < track.wallAt + 0.5 && y > -1 && y < 7.5) return true; // (rien ne pend dans la voie à la sortie)
      if (d < V.dGorge || d > LT + 0.5) return false;
      const { W, H } = paroi(d);
      return y > -0.5 && (l / W) ** 2 + (Math.max(0, y) / H) ** 2 < 1.02; // dans le tunnel
    };
    const idx = geo.index.array, keep = [];
    const W3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1 / 3, 1 / 3, 1 / 3]];
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], b = idx[t + 1], c = idx[t + 2];
      if (!W3.some(([wa, wb, wc]) => remove(D[a] * wa + D[b] * wb + D[c] * wc, Lt[a] * wa + Lt[b] * wb + Lt[c] * wc, Y[a] * wa + Y[b] * wb + Y[c] * wc))) keep.push(a, b, c);
    }
    geo.setIndex(keep);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const m0 = src.material;
    const mat = new THREE.MeshLambertMaterial({ map: m0.map ?? null, color: m0.map ? '#ffffff' : m0.color, side: THREE.DoubleSide });
    if (mat.map) mat.map.anisotropy = 4;
    group.add(new THREE.Mesh(geo, mat));
    // points de la peau (dehors du corps, au-dessus du sol) : servent à texturer le dehors du tunnel
    {
      const pos = [], uvs = [], uvA = geo.attributes.uv;
      for (let k = 0; k < n; k++) {
        if (Y[k] < -0.3 || !uvA) continue;
        if (D[k] > V.dGorge && D[k] < LT) {
          const { W, H } = paroi(D[k]);
          if ((Lt[k] / W) ** 2 + (Math.max(0, Y[k]) / H) ** 2 < 1.1) continue; // (pas l'intérieur de la bouche)
        }
        pos.push(pa.getX(k), pa.getY(k), pa.getZ(k));
        uvs.push(uvA.getX(k), uvA.getY(k));
      }
      skin = { pos: Float32Array.from(pos), uv: Float32Array.from(uvs), map: mat.map };
    }
    group.userData.gape = gape;
    group.userData.scale = S;
  }
  buildTube();
  for (const b of bubbleInfo) ptParoi(b.d, b.m, b.p);

  // tout le T-rex est visible depuis le ventre
  group.traverse((o) => o.layers.enable(INSIDE));

  // ---------- suivi du joueur ----------
  const events = { roar: 0 };
  let roared = false;
  /** Position (m depuis les lèvres) d'un indice de piste ; négatif avant la gueule. */
  const dOf = (idx) => {
    let k = (idx - B.i0 + N) % N;
    if (k > N / 2) k -= N;
    return k * step;
  };
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
  return {
    events,
    dOf,
    /** Ambiance (0 dehors, 1 dans le ventre) et « on ne voit plus dehors », d'après la caméra (d). */
    ambiance(d) {
      const f = doux(V.dTube - 8, V.dTube + 6, d) * (1 - doux(LT - 10, LT + 4, d));
      return { f, deep: d > V.dTube + 6 && d < LT - 30 };
    },
    update(dt, playerIdx) {
      const d = dOf(playerIdx);
      if (!roared && d > -70 && d < -40) {
        roared = true;
        events.roar++;
      }
      if (d > 0) roared = false;
    },
    render(t, visible) {
      if (!visible) return;
      for (let n = 0; n < NB; n++) {
        const b = bubbleInfo[n];
        tmpS.setScalar(b.s * (0.75 + 0.25 * Math.sin(t * 2.2 + b.ph)));
        bubbles.setMatrixAt(n, tmpM.compose(b.p, tmpQ, tmpS));
      }
      bubbles.instanceMatrix.needsUpdate = true;
    },
  };
}
