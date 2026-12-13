// Gares réelles : quais OpenStreetMap calés au bord des rails, marquises, abris, panneaux, bâtiments voyageurs
// modélisés d'après photos (blender/gares.py), parvis avec parking. Tout est fixe : un groupe par gare.
import { THREE } from '@kit/three.js';
import { box, cyl, merge, carGeometry } from './decor.js';
import { plateTexture } from './textures.js';

export const H_QUAI = 1.45;
// modèle du bâtiment voyageurs ; les autres arrêts n'ont que des abris (comme en vrai)
const MODELES = { 'Saint-Ghislain': 'saint_ghislain', Péruwelz: 'peruwelz', Jemappes: 'jemappes', Quaregnon: 'quaregnon', Blaton: 'blaton', Antoing: 'antoing' };
// longueur et profondeur des modèles (m), enseigne : hauteur et avancée sur la façade côté quai
const TAILLE = { saint_ghislain: [78.4, 12.8, 4.75, 0.7], peruwelz: [65, 13.7, 4.7, 0.9], jemappes: [58.7, 12.7, 4.6, 0.6], quaregnon: [34.5, 7.4, 4.38, 1.75], blaton: [50.1, 13.8, 3.22, -1.1], antoing: [41.1, 11.8, 2.7, 0.35] };
// passages sous voies connus (Jemappes, Quaregnon, Blaton) ou supposés (quais centraux)
const TREMIES = new Set(['Saint-Ghislain', 'Jemappes', 'Quaregnon', 'Blaton', 'Tournai']);
const MARQUISES = new Set(['Saint-Ghislain', 'Tournai']);

export function createGares({ scene, track, line, M, modeles, voies, opts }) {
  const F = {};
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1 });
  const verre = M.glass;
  const groupes = [];

  // bords du quai q à l'abscisse u : [gauche, droite]
  function bords(q, u) {
    const P = q.pts;
    if (u < P[0][0] || u > P[P.length - 1][0]) return null;
    let i = 1;
    while (i < P.length - 1 && P[i][0] < u) i++;
    const t = (u - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
    return [P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, P[i - 1][2] + (P[i][2] - P[i - 1][2]) * t];
  }
  // quai élargi jusqu'à la façade du bâtiment voyageurs
  const facade = (st) => {
    const b = st.bat;
    if (!b || Math.abs(b.lat) > 40 || st.name === 'Mons') return null;
    const s = Math.sign(b.lat);
    return { s, u0: b.u - Math.max(b.w, b.d) / 2 - 5, u1: b.u + Math.max(b.w, b.d) / 2 + 5, lat: b.lat - s * (Math.min(b.w, b.d) / 2 - 0.8) };
  };

  // talus d'herbe derrière un quai latéral, sauf contre une maison
  const B = line.arr.buildings;
  const maisonPres = (x, z, u) => { for (let i = 0; i < B.length; i += 8) if (Math.abs(B[i] - u) < 60 && Math.hypot(B[i + 1] - x, B[i + 2] - z) < Math.hypot(B[i + 3], B[i + 4]) / 2 + 3.5) return true; return false; };
  function quaiGeo(q, fac, plat, bord, talus) {
    const face = (dst, a, b, c, d, nx, ny, nz, uvs) => {
      const k = dst.p.length / 3;
      dst.p.push(...a, ...b, ...c, ...d);
      for (let i = 0; i < 4; i++) dst.n.push(nx, ny, nz);
      dst.t.push(...uvs);
      dst.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    const sec = q.pts.map(([u, a, b], n) => {
      const large = n && n < q.pts.length - 1 ? 4.2 : 0.2; // le talus se referme aux deux bouts
      track.frame(u, F);
      let l0 = a;
      let l1 = b;
      if (fac && u > fac.u0 && u < fac.u1) {
        if (fac.s > 0 && !q.bords[1] && fac.lat > b && fac.lat - b < 16) l1 = fac.lat;
        if (fac.s < 0 && !q.bords[0] && fac.lat < a && a - fac.lat < 16) l0 = fac.lat;
      }
      const at = (l, y) => [F.x + F.rx * l, y, F.z + F.rz * l];
      const V = track.voies(u);
      const t0 = !q.bords[0] && l0 === a && !V.some((v) => v < a && v > a - 7) && !maisonPres(...at(a - 3, 0).filter((v, i) => i !== 1), u);
      const t1 = !q.bords[1] && l1 === b && !V.some((v) => v > b && v < b + 7) && !maisonPres(...at(b + 3, 0).filter((v, i) => i !== 1), u);
      return { u, l0, l1, t0, t1, at: { h0: at(l0, H_QUAI - 0.12), p0: at(l0 - large, -0.85), h1: at(l1, H_QUAI - 0.12), p1: at(l1 + large, -0.85), g: at(l0, H_QUAI), d: at(l1, H_QUAI), gb: at(l0, -0.75), db: at(l1, -0.75), g1: at(l0 + 0.05, H_QUAI + 0.006), g2: at(l0 + 0.65, H_QUAI + 0.006), d1: at(l1 - 0.05, H_QUAI + 0.006), d2: at(l1 - 0.65, H_QUAI + 0.006) }, r: [F.rx, F.rz], f: [F.fx, F.fz] };
    });
    for (let i = 1; i < sec.length; i++) {
      const A = sec[i - 1];
      const B = sec[i];
      const [ua, ub] = [A.u * 0.25, B.u * 0.25];
      face(plat, A.at.g, A.at.d, B.at.d, B.at.g, 0, 1, 0, [A.l0 * 0.25, ua, A.l1 * 0.25, ua, B.l1 * 0.25, ub, B.l0 * 0.25, ub]);
      face(plat, A.at.gb, A.at.g, B.at.g, B.at.gb, -A.r[0], 0, -A.r[1], [0, ua, 0.55, ua, 0.55, ub, 0, ub]);
      face(plat, A.at.d, A.at.db, B.at.db, B.at.d, A.r[0], 0, A.r[1], [0.55, ua, 0, ua, 0, ub, 0.55, ub]);
      if (A.t0 && B.t0) face(talus, A.at.p0, A.at.h0, B.at.h0, B.at.p0, -A.r[0] * 0.45, 0.89, -A.r[1] * 0.45, [0, ua * 0.8, 0.9, ua * 0.8, 0.9, ub * 0.8, 0, ub * 0.8]);
      if (A.t1 && B.t1) face(talus, A.at.h1, A.at.p1, B.at.p1, B.at.h1, A.r[0] * 0.45, 0.89, A.r[1] * 0.45, [0.9, ua * 0.8, 0, ua * 0.8, 0, ub * 0.8, 0.9, ub * 0.8]);
      if (q.bords[0]) face(bord, A.at.g1, A.at.g2, B.at.g2, B.at.g1, 0, 1, 0, [0, ua, 1, ua, 1, ub, 0, ub]);
      if (q.bords[1]) face(bord, A.at.d2, A.at.d1, B.at.d1, B.at.d2, 0, 1, 0, [1, ua, 0, ua, 0, ub, 1, ub]);
    }
    for (const [S, k] of [[sec[0], -1], [sec[sec.length - 1], 1]]) {
      const w = (S.l1 - S.l0) * 0.25;
      const p = k < 0 ? [S.at.db, S.at.d, S.at.g, S.at.gb] : [S.at.gb, S.at.g, S.at.d, S.at.db];
      face(plat, ...p, S.f[0] * k, 0, S.f[1] * k, [0, 0, 0, 0.55, w, 0.55, w, 0]);
    }
  }
  const vide = () => ({ p: [], n: [], t: [], i: [] });
  function maille(d, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(d.t, 2));
    g.setIndex(d.i);
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    return m;
  }

  // ---------- Mobilier (couleurs de sommets, repère : x = latéral, z = vers l'arrière du train) ----------
  const ACIER = '#3b4046';
  const ROUGE = '#a3262a';
  const marquise = (w, n) => { // quai central : poteaux au milieu, toit en aile
    const P = [];
    const L = n * 9;
    P.push(box(w, 0.1, L, 0, 3.75, 0, '#c9cbc6'), box(w + 0.1, 0.28, 0.12, 0, 3.72, -L / 2, '#2f4a78'), box(w + 0.1, 0.28, 0.12, 0, 3.72, L / 2, '#2f4a78'));
    for (const s of [-1, 1]) P.push(box(0.12, 0.28, L, (s * w) / 2, 3.72, 0, '#2f4a78'));
    for (let i = 0; i < n; i++) {
      const z = -L / 2 + 4.5 + i * 9;
      P.push(box(0.26, 3.7, 0.2, 0, 1.85, z, ACIER), box(w * 0.94, 0.2, 0.14, 0, 3.6, z, ACIER));
      P.push(box(0.1, 0.1, w * 0.32, 0, 3.3, z, ACIER));
    }
    P.push(box(0.1, 0.06, L * 0.96, w * 0.25, 3.68, 0, '#f4f4ea'), box(0.1, 0.06, L * 0.96, -w * 0.25, 3.68, 0, '#f4f4ea'));
    return merge(P);
  };
  const abri = merge([ // abri SNCB à cadre rouge, dos vers +x
    box(1.9, 0.1, 6, 0, 2.55, 0, '#8b8f90'), box(0.08, 0.2, 6.04, -0.95, 2.5, 0, ROUGE), box(0.08, 0.2, 6.04, 0.95, 2.5, 0, ROUGE),
    ...[-3, -1, 1, 3].map((z) => box(0.08, 2.5, 0.08, 0.85, 1.25, z, ROUGE)), box(0.08, 2.5, 0.08, -0.85, 1.25, -3, ROUGE), box(0.08, 2.5, 0.08, -0.85, 1.25, 3, ROUGE),
    box(0.06, 0.08, 6, 0.85, 0.45, 0, ROUGE), box(0.42, 0.06, 3.6, 0.5, 0.5, 0, '#b63a34'), box(0.3, 0.45, 0.08, 0.5, 0.22, -1.4, ACIER), box(0.3, 0.45, 0.08, 0.5, 0.22, 1.4, ACIER),
  ]);
  const abriVerre = new THREE.BoxGeometry(0.03, 1.9, 5.8).translate(0.85, 1.5, 0);
  // trémie : trou sombre, marches, murets, garde-corps et panneau bleu
  const tremie = merge([
    box(2.1, 0.02, 7.4, 0, 0.012, 0, '#0d0e10'),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => box(2.1, 0.015, 0.3, 0, 0.03, 3.5 - i * 0.52, ['#a29d92', '#8d887e', '#78736a', '#625e57', '#4d4a45', '#3a3834', '#2a2927', '#1c1c1b'][i])),
    box(0.22, 1.1, 7.8, -1.16, 0.55, 0, '#b9b4a8'), box(0.22, 1.1, 7.8, 1.16, 0.55, 0, '#b9b4a8'), box(2.5, 1.1, 0.22, 0, 0.55, -3.8, '#b9b4a8'),
    box(0.06, 0.06, 7.8, -1.16, 1.2, 0, '#2c4f86'), box(0.06, 0.06, 7.8, 1.16, 1.2, 0, '#2c4f86'),
    cyl(0.04, 0.04, 2.6, -1.16, 1.3, 3.9, '#8d9399', 6), cyl(0.04, 0.04, 2.6, 1.16, 1.3, 3.9, '#8d9399', 6), box(2.4, 0.42, 0.06, 0, 2.45, 3.9, '#1b2f55'), box(0.6, 0.06, 0.07, 0, 2.45, 3.91, '#ffffff'),
  ]);
  const lampe = merge([cyl(0.05, 0.07, 5, 0, 2.5, 0, '#8d9399', 6), box(1.5, 0.08, 0.1, 0, 5, 0, '#8d9399'), box(0.5, 0.1, 0.22, -0.75, 4.97, 0, '#e9e9e0'), box(0.5, 0.1, 0.22, 0.75, 4.97, 0, '#e9e9e0')]);
  const poteaux = (l) => merge([cyl(0.045, 0.045, 2.9, 0, 1.45, -l / 2, '#d8dad8', 6), cyl(0.045, 0.045, 2.9, 0, 1.45, l / 2, '#d8dad8', 6)]);
  const mat = cyl(0.05, 0.05, 3.3, 0, 1.65, 0, '#3a3f45', 6); // mât d'horloge
  const poteau = cyl(0.04, 0.04, 2.5, 0, 1.25, 0, '#8d9399', 6);
  const auto = carGeometry();

  const q4 = new THREE.Quaternion();
  const p3 = new THREE.Vector3();
  const UN = new THREE.Vector3(1, 1, 1);
  const UP = new THREE.Vector3(0, 1, 0);
  const pose = (u, l, y, tour = 0) => { track.frame(u, F); return new THREE.Matrix4().compose(p3.set(F.x + F.rx * l, y, F.z + F.rz * l), q4.setFromAxisAngle(UP, F.yaw + tour), UN); };
  const texNoms = new Map();
  const couleurs = (g, c) => { // recolorie la carrosserie (sommets blancs)
    const o = g.clone();
    const a = o.attributes.color.array;
    const k = new THREE.Color(c);
    for (let i = 0; i < a.length; i += 3) if (a[i] > 0.95 && a[i + 1] > 0.95) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; }
    return o;
  };
  const AUTOS = ['#b9bdc2', '#2a2d31', '#8c1f1c', '#e8e8e6', '#27425f', '#6d7278'].map((c) => couleurs(auto, c));

  const objets = []; // bancs, poubelles, horloges : posés par world.js avec les modèles chargés après coup
  line.stations.forEach((st, si) => {
    if (st.u == null) return;
    const g = new THREE.Group();
    const plat = vide();
    const bord = vide();
    const talus = vide();
    const piece = [];
    const glaces = [];
    const add = (geo, m) => piece.push(geo.clone().applyMatrix4(m));
    const fac = facade(st);
    const Q = line.quais.filter((q) => q.gare === st.name);
    const noms = [];
    const nums = [];
    for (const q of Q) {
      quaiGeo(q, fac, plat, bord, talus);
      const u0 = q.pts[0][0];
      const u1 = q.pts[q.pts.length - 1][0];
      const long = u1 - u0;
      const central = q.bords[0] && q.bords[1];
      // côté sans voie (dos des abris) : +1 = droite
      const dos = central ? 0 : q.bords[0] ? 1 : -1;
      const devant = fac && !central && Math.sign(fac.s) === dos ? fac : null;
      const enFace = (u) => devant && u > devant.u0 - 2 && u < devant.u1 + 2;
      const lat = (u, marge) => { const [a, b] = bords(q, u); return central ? (a + b) / 2 : dos > 0 ? Math.max((a + b) / 2, b - marge) : Math.min((a + b) / 2, a + marge); };
      // lampes
      for (let u = u0 + 12; u < u1 - 6; u += 30) if (!enFace(u)) add(lampe, pose(u, lat(u, 0.5), H_QUAI));
      // marquises ou abris
      const mid = (u0 + u1) / 2;
      const [a, b] = bords(q, mid);
      if (MARQUISES.has(st.name) && central) { const n = st.name === 'Tournai' ? 9 : 5; const w = Math.min(6.4, b - a - 1.2); add(marquise(w, n), pose(mid, (a + b) / 2, H_QUAI)); }
      else if (st.name !== 'Mons') for (const t of long > 170 ? [0.3, 0.68] : [0.55]) {
        const u = u0 + long * t;
        const [aa, bb] = bords(q, u);
        if (enFace(u) || bb - aa < 3.2) continue;
        const M1 = pose(u, central ? (aa + bb) / 2 : lat(u, 1.15), H_QUAI, dos < 0 ? Math.PI : 0);
        add(abri, M1);
        glaces.push(abriVerre.clone().applyMatrix4(M1));
      }
      if (TREMIES.has(st.name)) {
        const u = central ? u0 + long * 0.28 : u0 + long * 0.4;
        const [aa, bb] = bords(q, u);
        if (!enFace(u) && bb - aa > 4) {
          const m = pose(u, central ? (aa + bb) / 2 : dos > 0 ? Math.min((aa + bb) / 2 + 1.5, bb - 1.6) : Math.max((aa + bb) / 2 - 1.5, aa + 1.6), H_QUAI);
          add(tremie, m);
        }
      }
      // nom de la gare : parallèle au quai, dos au fond
      for (const t of [0.14, 0.45, 0.78]) {
        const u = u0 + long * t;
        if (enFace(u)) continue;
        const m = pose(u, lat(u, 0.35), H_QUAI);
        add(poteaux(2.7), m);
        noms.push(m);
      }
      const uQ = u1 - Math.min(22, long * 0.09); // numéro de voie, face au train
      if (q.ref) nums.push([q.ref, pose(uQ, lat(uQ, 1.1), H_QUAI)]);
      if (q.ref) add(poteau, nums[nums.length - 1][1]);
      for (const t of [0.22, 0.6, 0.9]) objets.push({ gare: si, type: 'banc', u: u0 + long * t + 7, l: lat(u0 + long * t + 7, 0.7), tour: dos > 0 || central ? -Math.PI / 2 : Math.PI / 2 });
      for (const t of [0.35, 0.75]) objets.push({ gare: si, type: 'poubelle', u: u0 + long * t + 10, l: lat(u0 + long * t + 10, 0.6), tour: 0 });
      const uH = u0 + long * 0.62;
      objets.push({ gare: si, type: 'horloge', u: uH, l: lat(uH, 0.6), tour: 0 });
      add(mat, pose(uH, lat(uH, 0.6), H_QUAI));
    }
    // repère d'arrêt au bout de notre quai
    const cote = st.side || 1;
    {
      const m = pose(st.u, cote * 2.4, H_QUAI);
      add(poteau, m);
      nums.push(['ARRÊT', m]);
    }
    // bâtiment voyageurs
    const bat = st.bat;
    let enseigne = null;
    if (bat && MODELES[st.name]) {
      const geo = modeles.gares.geo[MODELES[st.name]];
      const T = TAILLE[MODELES[st.name]];
      const m = new THREE.Mesh(geo, modeles.gares.mat);
      const along = bat.w >= bat.d;
      const W = along ? bat.w : bat.d;
      const D = along ? bat.d : bat.w;
      m.scale.set(D / T[1], 1, W / T[0]);
      // façade « quai » (+x du modèle) tournée vers nos voies
      const ax = along ? -Math.sin(bat.ang) : Math.cos(bat.ang);
      const az = along ? Math.cos(bat.ang) : Math.sin(bat.ang);
      track.frame(bat.u, F);
      const s = (F.x - bat.x) * ax + (F.z - bat.z) * az >= 0 ? 1 : -1;
      m.rotation.y = Math.atan2(-az * s, ax * s);
      m.position.set(bat.x, H_QUAI - 0.02, bat.z);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      enseigne = new THREE.PlaneGeometry(4.4, 0.9).rotateY(Math.PI / 2).translate(D / 2 + T[3], T[2] + 0.45, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(m.rotation.y).setPosition(m.position));
      place(m, bat, W, D, si);
    }
    function place(m, bat, W, D, si) {
      // soubassement, parvis et parking côté rue
      const bm = new THREE.Matrix4().makeRotationY(m.rotation.y).setPosition(m.position);
      add(box(D - 0.1, 2.4, W - 0.1, 0, -1.2, 0, '#77736b'), bm);
      if (bat.parvis > 4) {
        const P = bat.parvis;
        const L = W + 12;
        const pm = new THREE.Matrix4().makeRotationY(m.rotation.y).setPosition(m.position);
        const at = (x, y, z, r = 0) => new THREE.Matrix4().makeRotationY(r).setPosition(x, y, z).premultiply(pm);
        // trottoir au pied du bâtiment, puis l'asphalte, bordure tout autour
        add(box(3.4, 2.4, L, 0, -1.2, 0, '#8b867c'), at(-D / 2 - 1.4, -0.02, 0));
        add(box(P - 3, 2.4, L, 0, -1.2, 0, '#3f4144'), at(-D / 2 - 3 - (P - 3) / 2, -0.14, 0));
        for (const e of [-1, 1]) add(box(P - 3, 2.3, 0.3, 0, -1.15, 0, '#a5a198'), at(-D / 2 - 3 - (P - 3) / 2, -0.02, (e * L) / 2));
        add(box(0.3, 2.3, L, 0, -1.15, 0, '#a5a198'), at(-D / 2 - P, -0.02, 0));
        if (P > 9) {
          const n = Math.floor((L - 14) / 2.7);
          for (let i = 0; i < n; i++) {
            const z = -L / 2 + 8 + i * 2.7;
            add(box(4.6, 0.02, 0.1, 0, 0, 0, '#e6e4dc'), at(-D / 2 - P + 3.4, -0.1, z - 1.35));
            if ((i * 7 + si * 3) % 5 < 3) add(AUTOS[(i * 5 + si) % AUTOS.length], at(-D / 2 - P + 3.2, -0.1, z, Math.PI / 2));
          }
          for (const t of [-0.3, 0.3]) add(lampe, at(-D / 2 - P * 0.45, -0.1, L * t, Math.PI / 2));
        }
      }
    }
    if (st.name === 'Tournai' && bat) {
      const m = new THREE.Mesh(modeles.monuments.geo.gare_tournai, modeles.monuments.mat);
      m.position.set(bat.x, H_QUAI - 0.1, bat.z);
      m.rotation.y = -bat.ang - Math.PI / 2 + (bat.tour ? Math.PI : 0);
      // le côté -x du modèle doit donner sur la place
      if (-Math.cos(m.rotation.y) * bat.rue[0] + Math.sin(m.rotation.y) * bat.rue[1] < 0) m.rotation.y += Math.PI;
      place(m, bat, 66, 15, si);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
    if (st.name === 'Mons' && bat) {
      const m = new THREE.Mesh(modeles.gares.geo.mons, modeles.gares.mat);
      m.position.set(bat.x, 0, bat.z);
      m.rotation.y = -bat.ang;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      // piles : sur les quais, entre les voies
      for (const du of [-15, 0, 15]) for (const q of Q) { const b = bords(q, bat.u + du); if (b && b[1] - b[0] > 4) add(merge([box(0.9, 7.2, 1.5, 0, 3, 0, '#e8e8e4'), box(3.4, 0.5, 1.3, 0, 6.5, 0, '#e8e8e4')]), pose(bat.u + du, (b[0] + b[1]) / 2, H_QUAI - 0.3)); }
    }
    if (talus.i.length) g.add(maille(talus, M.bank));
    g.add(maille(plat, M.platform), maille(bord, M.edge));
    const meuble = new THREE.Mesh(merge(piece), vc);
    meuble.castShadow = true;
    meuble.receiveShadow = true;
    g.add(meuble);
    if (glaces.length) g.add(new THREE.Mesh(merge(glaces), verre));
    // panneaux : une texture par gare (nom) et une par numéro
    const double = (w, h, m, r) => [r, r + Math.PI].map((a) => new THREE.PlaneGeometry(w, h).rotateY(a).translate(0, 2.5, 0).translate(Math.sin(a) * 0.03, 0, Math.cos(a) * 0.03).applyMatrix4(m));
    if (noms.length) {
      const t = plateTexture('', { w: 512, h: 104, bg: '#1b2f55', fg: '#ffffff', font: 'bold 60px Arial, sans-serif' });
      t.ctx.fillStyle = '#1b2f55'; t.ctx.fillRect(0, 0, 512, 104);
      t.ctx.strokeStyle = '#fff'; t.ctx.lineWidth = 5; t.ctx.strokeRect(5, 5, 502, 94);
      t.ctx.fillStyle = '#fff';
      const txt = st.name.toUpperCase();
      t.ctx.font = 'bold 60px Arial, sans-serif';
      t.ctx.font = `bold ${Math.min(62, Math.floor((60 * 460) / t.ctx.measureText(txt).width))}px Arial, sans-serif`;
      t.ctx.textAlign = 'center'; t.ctx.textBaseline = 'middle';
      t.ctx.fillText(txt, 256, 55);
      t.tex.needsUpdate = true;
      g.add(new THREE.Mesh(merge([...noms.flatMap((m) => double(2.6, 0.53, m, Math.PI / 2)), ...(enseigne ? [enseigne] : [])]), new THREE.MeshStandardMaterial({ map: t.tex, roughness: 0.5 })));
    }
    for (const [txt, m] of nums) {
      if (!texNoms.has(txt)) texNoms.set(txt, new THREE.MeshStandardMaterial({ map: plateTexture(txt, txt === 'ARRÊT' ? { w: 128, h: 96, bg: '#f2f2ee', fg: '#111', font: 'bold 34px Arial, sans-serif', border: '#111' } : { w: 192, h: 132, bg: '#1b2f55', fg: '#fff', font: `bold ${txt.length > 2 ? 62 : 84}px Arial, sans-serif`, border: '#fff' }).tex, roughness: 0.5 }));
      g.add(new THREE.Mesh(merge(double(txt === 'ARRÊT' ? 0.6 : 0.9, txt === 'ARRÊT' ? 0.45 : 0.62, m, 0)), texNoms.get(txt)));
    }
    g.visible = false;
    scene.add(g);
    groupes.push({ g, u0: Math.min(...Q.map((q) => q.pts[0][0])), u1: Math.max(...Q.map((q) => q.pts[q.pts.length - 1][0])), i: si });
  });

  let cle = '';
  function update(u, porteeAvant) {
    for (const s of groupes) s.g.visible = s.u1 > u - 350 && s.u0 < u + porteeAvant;
    const pres = groupes.filter((s) => s.u1 > u - 60 && s.u0 < u + 700).map((s) => s.i);
    const k = pres.join();
    const change = k !== cle;
    cle = k;
    return change ? pres : null;
  }
  return { update, objets, bords };
}
