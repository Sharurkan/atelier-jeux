// Construit un niveau : piste, obstacles, pièces, quilles, décor. Tout est rangé dans un groupe, jeté au niveau suivant.
import { createRng } from '@kit/index.js';
import { THREE } from '@kit/three.js';
import { creerPiste, maillagePiste } from './piste.js';
import { creerFormes, creerDecor } from './objets.js';
import { couleursDe } from './looks.js';

const UP = new THREE.Vector3(0, 1, 0), AXE_Z = new THREE.Vector3(0, 0, 1);
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const p = new THREE.Vector3(), e = new THREE.Vector3(), axe = new THREE.Vector3();
const PIVOT = 6.1; // hauteur du pivot des marteaux

export function creerMonde(scene, look, niveau, barrieres) {
  const c = couleursDe(look, niveau.theme);
  const piste = creerPiste(niveau, barrieres);
  const groupe = new THREE.Group();
  scene.add(groupe);
  const formes = creerFormes(niveau.theme, c);

  const materiau = (lueur, rugosite = look.rugosite) => {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rugosite, flatShading: look.plat });
    if (lueur) {
      mat.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vColor.rgb * ${lueur.toFixed(2)};`);
      };
      mat.customProgramCacheKey = () => `lueur${lueur}`;
    }
    return mat;
  };
  const matObjet = materiau(look.lueur);
  const matBrille = materiau(Math.max(0.35, look.lueur));
  const matFond = materiau(0, 1);
  const matPiste = materiau(look.lueur * 0.5, Math.max(0.5, look.rugosite));

  const maille = (geo, mat, ombre = true) => {
    const o = new THREE.Mesh(geo, mat);
    o.castShadow = ombre;
    o.receiveShadow = true;
    groupe.add(o);
    return o;
  };
  const instances = (geo, mat, n, ombre = true) => {
    const o = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
    o.count = n;
    o.castShadow = ombre;
    o.receiveShadow = true;
    o.frustumCulled = false;
    groupe.add(o);
    return o;
  };
  const pose = (o, s, u, h = 0) => {
    piste.pos(s, u, h, o.position);
    o.rotation.y = -piste.cap(s);
  };

  // Piste et barrières
  const g = maillagePiste(piste, barrieres, c, look.motif);
  maille(g.sol, matPiste, false);
  if (g.barrieres) maille(g.barrieres, matObjet, false);

  // Objets
  const obstacles = [], pieces = [], quilles = [], ponts = [], pads = [];
  const blocs = [];
  for (const [t, s, ...a] of piste.objets) {
    if (t === 'p') {
      const [u, n, u2 = u, h = 0] = a;
      for (let i = 0; i < n; i++) pieces.push({ s: s + i * 2.4, u: u + ((u2 - u) * i) / Math.max(1, n - 1), h: h + 0.75, prise: 0 });
    } else if (t === 'q') {
      const [u, rangs] = a;
      for (let r = 0; r < rangs; r++) for (let i = 0; i <= r; i++) {
        quilles.push({ s: s + r * 1.05, u: u + (i - r / 2) * 1.2, h: 0, vs: 0, vu: 0, vh: 0, ds: 1, du: 0, angle: 0, tombe: false, finale: s > piste.ligne });
      }
    } else if (t === 'bloc') {
      const o = { t, s, u: a[0], hu: a[1], hs: a[2], tuyau: !!a[3] };
      obstacles.push(o); blocs.push(o);
    } else if (t === 'mob') {
      const o = { t, s, u0: a[0], A: a[1], w: a[2], ph: a[3], r: 0.85, u: a[0], vu: 0, mesh: maille(formes.mob, matObjet) };
      obstacles.push(o);
    } else if (t === 'pend') {
      const o = { t, s, w: a[0], ph: a[1], r: 0.85, u: 0, h: 0, vu: 0, mesh: maille(formes.marteau, matObjet) };
      const po = maille(formes.portique, matObjet);
      pose(po, s, 0);
      obstacles.push(o);
    } else if (t === 'barre') {
      const o = { t, s, u: a[0], L: a[1], w: a[2], ph: a[3], angle: 0, mesh: maille(formes.barre, matObjet) };
      o.mesh.scale.x = o.L;
      pose(maille(formes.axe, matObjet), s, o.u);
      obstacles.push(o);
    } else if (t === 'roule') {
      const o = { t, s0: s, L: a[0], u: a[1], v: a[2], ph: a[3], r: 1.1, s, vs: -a[2], actif: true, mesh: maille(formes.roule, matObjet) };
      obstacles.push(o);
    } else if (t === 'pont') {
      if (barrieres) continue;
      const o = { t, s, hl: a[0] - 0.15, hw: a[1], A: a[2], w: a[3], ph: a[4], u: 0, vu: 0, mesh: maille(formes.pont, matObjet) };
      o.mesh.scale.set(o.hw, 1, o.hl);
      ponts.push(o);
    } else if (t === 'saut' || t === 'boost') {
      const o = { t, s, u: a[0], repos: 0, k: 1, mesh: maille(formes[t], matBrille, false) };
      pose(o.mesh, s, o.u);
      // posé à plat sur la pente
      o.mesh.rotation.order = 'YXZ';
      o.mesh.rotation.x = Math.atan2(piste.y(s + 0.5) - piste.y(s - 0.5), 1);
      pads.push(o);
    }
  }
  for (const tuyau of [false, true]) {
    const L = blocs.filter((o) => o.tuyau === tuyau);
    if (!L.length) continue;
    const mBlocs = instances(tuyau ? formes.tuyau : formes.bloc, matObjet, L.length);
    L.forEach((o, i) => {
    q.setFromAxisAngle(UP, -piste.cap(o.s));
    mBlocs.setMatrixAt(i, m.compose(piste.pos(o.s, o.u, 0, p), q, e.set(o.hu, 1, o.hs)));
    });
  }
  const mPieces = instances(formes.piece, matBrille, pieces.length, false);
  const mQuilles = instances(formes.quille, matObjet, quilles.length);

  // Points de passage et arrivée
  const cps = piste.cps.map((s) => ({ s, pris: false, k: 0, meshes: [-1, 1].map((k) => {
    const o = maille(formes.drapeau, matObjet);
    pose(o, s, k * (piste.largeur(s) / 2 + 0.55), -0.1);
    o.scale.setScalar(0.75);
    return o;
  }) }));
  pose(maille(formes.arrivee, matObjet), piste.ligne, 0);

  // Décor : semé autour, jamais trop près de la piste
  let bas = Infinity;
  for (let i = 0; i < piste.n; i++) bas = Math.min(bas, piste.Y[i]);
  const ySol = bas - 9;
  const rng = createRng(niveau.theme.length * 977 + piste.n);
  for (const [geo, n, rayon, kmin, kmax, vol, clair] of creerDecor(niveau.theme, c)) {
    const im = instances(geo, clair ? matBrille : matFond, n, false);
    let k = 0;
    for (let essai = 0; essai < n * 12 && k < n; essai++) {
      const s = rng.range(-10, piste.total + 50), ech = rng.range(kmin, kmax);
      piste.pos(s, rng.sign() * rng.range(9, 62), 0, p);
      const min = rayon * ech + 8;
      let libre = true;
      for (let i = 0; i < piste.n && libre; i += 6) libre = Math.hypot(piste.X[i] - p.x, piste.Z[i] - p.z) > min;
      if (!libre) continue;
      p.y = vol ? p.y + rng.range(vol[0], vol[1]) : ySol;
      q.setFromAxisAngle(UP, rng.range(0, Math.PI * 2));
      im.setMatrixAt(k++, m.compose(p, q, e.setScalar(ech)));
    }
    im.count = k;
  }
  if (c.sol) {
    const sol = new THREE.Mesh(new THREE.CircleGeometry(420, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: c.sol, roughness: 1 }));
    sol.position.set(piste.X[piste.n >> 1], ySol, piste.Z[piste.n >> 1]);
    groupe.add(sol);
  } else {
    // étoiles
    const n = 900, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const y = rng.range(-1, 1), t = rng.range(0, Math.PI * 2), r = Math.sqrt(1 - y * y);
      a.set([Math.cos(t) * r * 300, y * 300, Math.sin(t) * r * 300], i * 3);
    }
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false }));
    pts.frustumCulled = false;
    pts.position.set(piste.X[piste.n >> 1], 0, piste.Z[piste.n >> 1]);
    groupe.add(pts);
  }

  // Où sera un obstacle au temps t ? (sert au jeu et au pilote automatique)
  function bouge(o, t) {
    if (o.t === 'mob' || o.t === 'pont') {
      o.u = (o.u0 || 0) + o.A * Math.sin(o.w * t + o.ph);
      o.vu = o.A * o.w * Math.cos(o.w * t + o.ph);
    } else if (o.t === 'pend') {
      o.angle = Math.sin(o.w * t + o.ph);
      o.u = 5.1 * Math.sin(o.angle);
      o.h = PIVOT - 5.1 * Math.cos(o.angle);
      o.vu = 5.1 * Math.cos(o.angle) * o.w * Math.cos(o.w * t + o.ph);
    } else if (o.t === 'barre') o.angle = o.w * t + o.ph;
    else if (o.t === 'roule') {
      const d = (o.v * t + o.ph * o.L) % o.L;
      o.s = o.s0 + o.L - d;
      o.k = Math.min(1, d / 2, (o.L - d) / 2); // apparaît et disparaît en douceur
      o.actif = o.k > 0.6;
    }
  }

  function maj(t) {
    for (const o of obstacles) bouge(o, t);
    for (const o of ponts) bouge(o, t);
  }

  function dessine(t) {
    for (const o of obstacles) {
      if (o.t === 'mob') {
        pose(o.mesh, o.s, o.u, Math.abs(Math.sin(t * 9 + o.ph)) * 0.12);
        o.mesh.rotation.z = Math.sin(t * 9 + o.ph) * 0.08;
      } else if (o.t === 'pend') {
        pose(o.mesh, o.s, 0, PIVOT);
        o.mesh.rotation.z = o.angle;
      } else if (o.t === 'barre') {
        pose(o.mesh, o.s, o.u);
        o.mesh.rotation.y += o.angle;
      } else if (o.t === 'roule') {
        pose(o.mesh, o.s, o.u, o.r * o.k);
        o.mesh.rotation.order = 'YXZ';
        o.mesh.rotation.x = (o.v * t) / o.r;
        o.mesh.scale.setScalar(Math.max(0.01, o.k));
      }
    }
    for (const o of ponts) pose(o.mesh, o.s, o.u);
    for (const o of pads) o.mesh.scale.y = o.t === 'saut' ? o.k : 1;
    for (let i = 0; i < pieces.length; i++) {
      const o = pieces[i], k = 1 - o.prise;
      q.setFromAxisAngle(UP, t * 3 + o.s * 0.3);
      mPieces.setMatrixAt(i, m.compose(piste.pos(o.s, o.u, o.h + Math.sin(t * 3 + o.s) * 0.1 + o.prise * 1.5, p), q, e.setScalar(Math.max(0.001, k))));
    }
    mPieces.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < quilles.length; i++) {
      const o = quilles[i];
      q.setFromAxisAngle(UP, -piste.cap(o.s));
      if (o.angle) {
        axe.set(o.du, 0, -o.ds).cross(UP).negate().normalize();
        q.multiply(q2.setFromAxisAngle(axe, o.angle));
      }
      mQuilles.setMatrixAt(i, m.compose(piste.pos(o.s, o.u, o.h + 0.25 * Math.min(1, o.angle), p), q, e.setScalar(1)));
    }
    mQuilles.instanceMatrix.needsUpdate = true;
    for (const o of cps) for (const d of o.meshes) d.rotation.y = -piste.cap(o.s) + (o.pris ? 0 : Math.PI / 2) + Math.sin(t * 4) * 0.12 + o.k * Math.PI * 4;
  }

  function jeter() {
    scene.remove(groupe);
    const geos = new Set(Object.values(formes)), mats = new Set();
    groupe.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) mats.add(o.material);
      if (o.isInstancedMesh) o.dispose();
    });
    geos.forEach((x) => x.dispose());
    mats.forEach((x) => x.dispose());
  }

  return { piste, couleurs: c, obstacles, pieces, quilles, ponts, pads, cps, ySol, bouge, maj, dessine, jeter };
}
