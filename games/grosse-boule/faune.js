// Dinosaures réalistes et animés (modèles externes, voir assets/CREDITS.txt), et vraie végétation scannée.
// Chargé seulement pour le monde dinosaure.
import { THREE, createGLTFLoader } from '@kit/three.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import ARBRES from './assets/arbres.json';
import arbresUrl from './assets/arbres.webp?url';
import laveUrl from './assets/lave.jpg?url';
import braiseUrl from './assets/roche-lave-braise.jpg?url';
import rocheUrl from './assets/roche-volcan.jpg?url';
import { texLave, temps } from './matieres.js';
import { animer } from './vivant.js';

const URLS = import.meta.glob('./assets/*.glb', { query: '?url', import: 'default', eager: true });
const ESPECES = {
  trex: { f: 'trex-realiste' }, stego: { f: 'stego-realiste' }, para: { f: 'para-realiste' }, trice: { f: 'triceratops-lp', terne: 1, racine: 'Root001_01' },
  sauro: { f: 'sauropode-troupeau', mesure: 7 }, sauroLoin: { f: 'sauropode-troupeau-loin', mesure: 7 }, raptor: { f: 'velociraptor-pbr' }, ptero: { f: 'pteranodon', pose: 'plane', envergure: 1 },
  baleine: { f: 'baleine', envergure: 1 }, orque: { f: 'orque', pose: 'Swim', envergure: 1 }, tortue: { f: 'mer-tortue', envergure: 1 },
};
// Ce que chaque monde doit charger ; les autres n'ont pas de modèle externe
const MONDES = { dino: ['trex', 'stego', 'para', 'trice', 'sauro', 'sauroLoin', 'raptor', 'ptero'], plage: ['baleine', 'tortue'], banquise: ['orque', 'baleine'] };
const M = {}, attentes = {}, prets = new Set();
export const faunePrete = (theme) => !MONDES[theme] || prets.has(theme);
export function chargerFaune(theme) {
  if (faunePrete(theme)) return Promise.resolve();
  return (attentes[theme] ||= (async () => {
    const L = createGLTFLoader(), T = new THREE.TextureLoader(), lire = (f) => L.loadAsync(URLS[`./assets/${f}.glb`]);
    const taches = MONDES[theme].map((k) => (attentes[`_${k}`] ||= lire(ESPECES[k].f).then((g) => { M[k] = preparer(g, ESPECES[k]); })));
    if (theme === 'dino') taches.push(lire('realiste').then((g) => { M.nature = nature(g); }), T.loadAsync(arbresUrl).then((x) => { M.foret = foret(x); }),
      ...[['tLave', laveUrl], ['tBraise', braiseUrl], ['tRoche', rocheUrl]].map(([k, u]) => T.loadAsync(u).then((x) => { x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; texLave[k].value = x; })));
    await Promise.all(taches);
    prets.add(theme);
  })().catch((e) => { for (const k of [theme, ...MONDES[theme].map((x) => `_${x}`)]) delete attentes[k]; throw e; }));
}

function preparer(g, e) {
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.material.roughness = 0.62;
    // couleurs trop vives : ramenées vers un brun gris de rhinocéros
    if (e.terne) {
      o.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(dot(diffuseColor.rgb, vec3(.3, .59, .11)) * vec3(1.02, .9, .72), diffuseColor.rgb, .16) * .8;'); };
      o.material.customProgramCacheKey = () => 'terne';
    }
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
  });
  // marche sur place : l'os racine n'avance plus
  if (e.racine) for (const c of g.animations) c.tracks = c.tracks.filter((t) => t.name !== `${e.racine}.position` || !['Walk', 'Run'].includes(c.name));
  if (e.envergure) for (const c of g.animations) c.tracks = c.tracks.filter((t) => t.name.endsWith('.quaternion'));
  const mx = new THREE.AnimationMixer(g.scene), a = g.animations.find((c) => c.name === (e.pose || 'Idle')) || g.animations[0];
  mx.clipAction(a).play();
  mx.setTime(e.mesure || 0.5);
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingBox(); } });
  const b = new THREE.Box3().setFromObject(g.scene), t = b.getSize(new THREE.Vector3());
  // place prise vers l'avant, l'arrière et les côtés, toutes animations confondues
  const long = { av: b.max.z, ar: -b.min.z, cote: Math.max(b.max.x, -b.min.x) }, b2 = new THREE.Box3();
  if (!e.envergure) for (const c of g.animations) if (['Attack', 'Eat', 'Idle', 'Walk'].includes(c.name)) for (let i = 0; i < 6; i++) {
    mx.stopAllAction();
    mx.clipAction(c).play();
    mx.setTime((c.duration * i) / 6);
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingBox(); } });
    b2.setFromObject(g.scene);
    long.av = Math.max(long.av, b2.max.z); long.ar = Math.max(long.ar, -b2.min.z); long.cote = Math.max(long.cote, b2.max.x, -b2.min.x);
  }
  mx.stopAllAction();
  mx.uncacheRoot(g.scene);
  return { scene: g.scene, anims: g.animations, long, ref: e.envergure ? Math.max(t.x, t.z) : t.y, bas: e.envergure ? (b.min.y + b.max.y) / 2 : b.min.y, cx: e.envergure ? (b.min.x + b.max.x) / 2 : 0, cz: e.envergure ? (b.min.z + b.max.z) / 2 : 0 };
}

// ---------- Végétation : géométries prêtes à répéter ----------
function nature(g) {
  g.scene.updateMatrixWorld(true);
  const L = [];
  g.scene.traverse((o) => { if (o.isMesh) L.push(o); });
  // en nombres simples (les fichiers sont compressés), posé au sol et centré
  const plat = (o) => {
    const s = o.geometry, r = new THREE.BufferGeometry(), v = new THREE.Vector3(), n = s.attributes.position.count, p = [], no = [], uv = [], nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < n; i++) {
      p.push(...v.fromBufferAttribute(s.attributes.position, i).applyMatrix4(o.matrixWorld).toArray());
      no.push(...v.fromBufferAttribute(s.attributes.normal, i).applyMatrix3(nm).normalize().toArray());
      uv.push(s.attributes.uv.getX(i), s.attributes.uv.getY(i));
    }
    r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    r.setIndex(s.index ? Array.from(s.index.array) : p.map((_, i) => i).slice(0, n));
    // le recadrage de texture du fichier est gardé par la matière (map.repeat / offset)
    return r;
  };
  const poser = (geo) => { geo.computeBoundingBox(); const b = geo.boundingBox; geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); return geo; };
  const groupe = (re) => L.filter((o) => re.test(o.name));
  const mats = new Map();
  const matiere = (o) => {
    if (!mats.has(o.material)) { o.material.roughness = 0.85; mats.set(o.material, o.material); }
    return o.material;
  };
  const feuilles = groupe(/^Leaf/), troncs = groupe(/^Trunk/);
  const gf = mergeGeometries(feuilles.map(plat)), gt = mergeGeometries(troncs.map(plat));
  const cycas = mergeGeometries([gf, gt], true);
  gt.computeBoundingBox();
  // fougère arborescente : le même feuillage en haut d'un long tronc
  const h = gt.boundingBox.max.y - gt.boundingBox.min.y, bas = gt.boundingBox.min.y, k = 4.5;
  const gt2 = gt.clone(), p = gt2.attributes.position;
  const cx = (gt.boundingBox.min.x + gt.boundingBox.max.x) / 2, cz = (gt.boundingBox.min.z + gt.boundingBox.max.z) / 2;
  for (let i = 0; i < p.count; i++) p.setY(i, bas + (p.getY(i) - bas) * k);
  for (let i = 0; i < p.count; i++) { p.setX(i, cx + (p.getX(i) - cx) * 0.75); p.setZ(i, cz + (p.getZ(i) - cz) * 0.75); }
  const arbre = mergeGeometries([gf.clone().translate(0, h * (k - 1), 0), gt2], true);
  const mCycas = [matiere(feuilles[0]), matiere(troncs[0])];
  mCycas[0].side = THREE.DoubleSide;
  const fougere = groupe(/^fern/), roches = groupe(/^rock/);
  const mf = matiere(fougere[0]);
  mf.side = THREE.DoubleSide;
  poser(cycas).computeBoundingBox();
  const hC = cycas.boundingBox.max.y, fg = fougere.map((o) => poser(plat(o)));
  fg[0].computeBoundingBox();
  mCycas.forEach((x) => animer(x, 'vent', hC));
  animer(mf, 'vent', fg[0].boundingBox.max.y);
  return { cycas: [cycas, mCycas], arbre: [poser(arbre), mCycas], fougeres: fg.map((g2) => [g2, mf]), roches: roches.map((o) => [poser(plat(o)), matiere(o)]) };
}

// Grands arbres : photos d'arbres sous 8 angles, sur un rectangle toujours tourné vers la caméra (2 triangles par arbre)
function foret(tex) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const noms = Object.keys(ARBRES.sprites), vues = noms.flatMap((n) => ARBRES.sprites[n].vues.map((v) => new THREE.Vector4(...v)));
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, color: '#e8cda6' });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uVues = { value: vues };
    sh.uniforms.tv = temps;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n attribute float sprite; uniform float tv; uniform vec4 uVues[${vues.length}]; varying vec2 vU, vU2; varying float vHaut, vF;`)
      .replace('#include <project_vertex>', `
        vec4 centre = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        vec3 axe = (modelMatrix * instanceMatrix * vec4(1., 0., 0., 0.)).xyz; float ech = length(axe);
        vec2 vers = cameraPosition.xz - centre.xz; vers /= max(length(vers), 1e-4);
        vec4 mvPosition = viewMatrix * vec4(centre.xyz + vec3(vers.y, 0., -vers.x) * (position.x + position.y * position.y * (.03 * sin(tv * 1.1 + centre.x * .3) + .014 * sin(tv * 2.7 + centre.z * .4))) * ech + vec3(0., position.y * ech, 0.), 1.);
        gl_Position = projectionMatrix * mvPosition;
        float f = fract((atan(vers.x, vers.y) - atan(-axe.z, axe.x)) / 6.2831853) * 8., k = floor(f);
        int base = int(sprite + .5) * 8;
        vec4 r = uVues[base + int(k)], r2 = uVues[base + int(mod(k + 1., 8.))]; vU = r.xy + uv * r.zw; vU2 = r2.xy + uv * r2.zw; vHaut = uv.y; vF = smoothstep(.15, .85, f - k);`);
    // plus sombre en bas, doré en haut : comme sous un soleil bas
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec2 vU, vU2; varying float vHaut, vF;')
      .replace('#include <map_fragment>', 'vec4 t1 = texture2D(map, vU), t2 = texture2D(map, vU2); float al = mix(t1.a, t2.a, vF); diffuseColor *= vec4(mix(t1.rgb * t1.a, t2.rgb * t2.a, vF) / max(al, .01), al); diffuseColor.rgb *= mix(.5, 1.25, smoothstep(.0, .95, vHaut));');
  };
  return noms.map((n, i) => {
    const e = ARBRES.sprites[n], geo = new THREE.PlaneGeometry(e.largeur, e.hauteur).translate(0, e.hauteur / 2 + e.bas, 0);
    geo.setAttribute('sprite', new THREE.Float32BufferAttribute([i, i, i, i], 1));
    return { nom: n, geo, mat, rayon: e.rayon };
  });
}

// Décor répété, au format des listes de decor.js. Tailles en mètres.
export function decorNature() {
  if (!M.nature) return [];
  const { cycas, arbre, fougeres, roches } = M.nature;
  const E = ([geo, mat], n, taille, o) => { geo.computeBoundingBox(); const t = geo.boundingBox.getSize(new THREE.Vector3()), k = 1 / Math.max(t.x, t.y, t.z); return { geo, mat, n, r: Math.hypot(t.x, t.z) / 2, k: [taille[0] * k, taille[1] * k], ...o }; };
  return [
    ...M.foret.flatMap(({ nom, geo, mat, rayon }) => {
      const T = { sapin: [16, 26], ile: [13, 21], jacaranda: [15, 24], pachira: [9, 15], petit: [10, 16] }[nom.split('_')[0]];
      if (!T) return [{ geo, mat, n: 60, r: rayon, k: [2, 4], zone: [1, 50], marge: 1.5, plat: 1 }];
      return [{ geo, mat, n: 38, r: rayon * 0.7, k: T, zone: [12, 80], marge: 4, plat: 1 }, { geo, mat, n: 90, r: rayon, k: [T[0] * 1.1, T[1] * 1.4], zone: [82, 150], marge: 30, plat: 1 }];
    }),
    E(arbre, 34, [10, 16], { zone: [10, 60], marge: 4 }),
    E(cycas, 70, [4, 8], { zone: [6, 55], marge: 2 }),
    ...fougeres.map((f) => E(f, 90, [1.6, 3.6], { zone: [0, 45], marge: 0.5 })),
    ...roches.slice(0, 5).map((f) => E(f, 13, [2, 6.5], { zone: [2, 60], marge: 1 })),
  ];
}

// ---------- Les bêtes ----------
// s le long de la route, côté (-1 = gauche), écart en plus, taille ; vers : 'route' la regarde, 'face' regarde le joueur qui arrive, 'dos' va dans le même sens
const TROUPE = [
  ['sauro', 60, -1, 14, 15, 'Eat', 'route'], ['sauroLoin', 100, 1, 30, 17, 'Idle', 'dos'], ['sauro', 140, 1, 10, 16, 'Idle', 'face'], ['para', 118, -1, 6, 6, 'Idle', 'route'], ['para', 160, -1, 4, 6.5, 'Eat', 'face'], ['para', 172, -1, 9, 6, 'Idle', 'face'],
  ['stego', 208, -1, 4, 8, 'Walk', 'tourne'], ['trice', 196, 1, 3, 6.5, 'Eat', 'route'], ['trex', 244, 1, 1.5, 13, 'Attack', 'route'], ['trice', 262, -1, 3, 7, 'Idle', 'face'],
  ['para', 290, 1, 5, 6.5, 'Eat', 'route'], ['raptor', 324, 1, 1.5, 4, 'Idle', 'route'], ['raptor', 332, 1, 2, 4.2, 'Attack', 'route'], ['stego', 388, 1, 14, 8.5, 'Eat', 'route'], ['sauro', 434, -1, 9, 15, 'Eat', 'route'],
  ['trex', 452, 1, 1.5, 14, 'Attack', 'route'], ['para', 474, -1, 4, 7, 'Eat', 'route'], ['stego', 494, 1, 3, 8.5, 'Idle', 'face'], ['trice', 506, -1, 3, 7, 'Idle', 'route'], ['para', 540, 1, 4, 7, 'Eat', 'route'], ['trice', 556, -1, 4, 7, 'Walk', 'tourne'],
  ['trex', 1068, 1, 1.5, 14, 'Attack', 'route'], ['trice', 1078, -1, 3, 7, 'Eat', 'route'], ['raptor', 1098, -1, 1.5, 4.2, 'Attack', 'route'], ['raptor', 1106, -1, 2, 4, 'Idle', 'route'],
  ['stego', 1120, 1, 4, 8.5, 'Walk', 'tourne'], ['sauro', 1138, -1, 9, 16, 'Eat', 'route'], ['para', 1158, 1, 4, 7, 'Eat', 'route'], ['trice', 1174, -1, 3, 7, 'Idle', 'route'], ['trex', 1200, 1, 1.5, 14, 'Attack', 'route'],
];

export function creerBete(cle, taille) {
  const m = M[cle], racine = new THREE.Group(), o = clone(m.scene), k = taille / m.ref;
  o.scale.multiplyScalar(k);
  o.position.set(-m.cx * k, -m.bas * k, -m.cz * k);
  racine.add(o);
  const mixer = new THREE.AnimationMixer(o);
  let action = null;
  return {
    racine, o, mixer,
    jouer(nom, vitesse = 1) {
      const a = mixer.clipAction(m.anims.find((c) => c.name === nom) || m.anims[0]);
      if (a === action) return;
      a.timeScale = vitesse;
      a.reset().play();
      if (action) action.crossFadeTo(a, 0.35, false);
      action = a;
    },
  };
}

const lisse = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function creerFaune({ groupe, piste, solEn, libre, libreVolcan, lave, rng, obstacles, geants }) {
  if (!M) return null;
  const betes = [], v = new THREE.Vector3(), w = new THREE.Vector3(), av = new THREE.Vector3();
  const evt = { rugir: null }, places = [];
  for (const [cle, s, cote, ecart, taille, anim, vers] of TROUPE) {
    const m = M[cle], k = taille / m.ref, av0 = m.long.av * k, ar = m.long.ar * k, lat = m.long.cote * k, tour = vers === 'tourne' ? taille * 0.75 : 0;
    const cap = -piste.cap(s), jeu = rng.range(-0.25, 0.25);
    piste.pos(s, 0, 0, w);
    let ok = false, rot = 0;
    // s'écarte de la route tant que le corps (du museau au bout de la queue) touche quelque chose
    for (let e = 0; e < 12 && !ok; e++) {
      piste.pos(s, cote * (piste.largeur(s) / 2 + ecart + (vers === 'route' ? av0 : tour + lat) + e * 2), 0, v);
      rot = vers === 'route' ? Math.atan2(w.x - v.x, w.z - v.z) + jeu : vers === 'face' ? cap + jeu : cap + Math.PI + jeu;
      ok = true;
      const n = Math.ceil((av0 + ar) / 2);
      for (let i = 0; i <= n && ok; i++) {
        const d = tour ? 0 : -ar + ((av0 + ar) * i) / n, x = v.x + Math.sin(rot) * d, z = v.z + Math.cos(rot) * d;
        ok = libre(x, z, tour ? tour + Math.max(av0, ar) + 0.8 : i === n ? 0.8 : Math.min(lat, 3) * 0.8 + 0.6) && !places.some(([a, b, r]) => Math.hypot(a - x, b - z) < r * 0.7 + 2);
      }
      if (ok && lave(v.x, v.z) < 0.2) ok = false;
    }
    if (!ok) continue;
    const b = creerBete(cle, taille);
    v.y = solEn(v.x, v.z) - 0.1;
    b.racine.position.copy(v);
    b.racine.rotation.y = rot;
    // rien ne pousse sur la bête, ni entre elle et la route
    for (const d of [-0.6, 0, 0.7]) places.push([v.x + Math.sin(rot) * (d < 0 ? -d * -ar : d * av0), v.z + Math.cos(rot) * (d < 0 ? -d * -ar : d * av0), taille * 0.35 + tour]);
    places.push([v.x + (w.x - v.x) * 0.55, v.z + (w.z - v.z) * 0.55, taille * 0.3]);
    Object.assign(b, { cle, s, anim, x: v.x, z: v.z, tourne: tour, ph: rng.range(0, 6) });
    b.jouer(anim === 'Attack' ? 'Idle' : anim);
    b.mixer.update(rng.range(0, 4));
    groupe.add(b.racine);
    betes.push(b);
  }
  // Ptéranodons : de grands cercles au-dessus de la route
  for (let i = 0; i < 14; i++) {
    const R = rng.range(14, 28), s = 30 + i * 64;
    piste.pos(s, rng.range(-14, 14), 0, v);
    let h = -Infinity;
    for (let j = 0; j < piste.n; j += 6) if (Math.hypot(piste.X[j] - v.x, piste.Z[j] - v.z) < R + 12) h = Math.max(h, piste.Y[j] + (piste.boucleA(j * 0.5) ? 20 : 0));
    if (h === -Infinity || !libreVolcan(v.x, v.z, R) || geants.some((g) => Math.abs(g - s) < R + 45)) continue;
    const b = creerBete('ptero', rng.range(8, 13));
    Object.assign(b, { cle: 'ptero', x: v.x, y: h + rng.range(12, 19), z: v.z, R, w: rng.range(0.22, 0.36) * rng.sign(), ph: rng.range(0, 6) });
    b.jouer(i % 3 ? 'battement' : 'plane');
    b.mixer.update(rng.range(0, 2));
    groupe.add(b.racine);
    betes.push(b);
  }
  // Raptors qui traversent la route
  for (const o of obstacles) if (o.t === 'mob') {
    const b = creerBete('raptor', 1.75);
    b.jouer('Run', 1);
    b.mixer.update(rng.range(0, 1));
    Object.assign(b, { cle: 'mob', obstacle: o, cap: 0 });
    o.mesh.visible = false;
    groupe.add(b.racine);
    betes.push(b);
  }
  const G = geants.map((s) => creerGeant({ groupe, piste, s, obstacles }));

  let avant = 0;
  return {
    evt, places, betes,
    // joueur : distance s de la boule
    dessine(t, camera, joueur) {
      const dt = Math.min(0.1, Math.max(0, t - avant));
      avant = t;
      camera.getWorldDirection(av);
      for (const b of betes) {
        const p = b.racine.position;
        if (b.cle === 'mob') {
          const o = b.obstacle;
          piste.pos(o.s, o.u, 0, p);
          // se retourne vite au bord, court vers l'autre côté
          b.cap += ((o.vu > 0 ? 1 : -1) * 1.25 - b.cap) * Math.min(1, dt * 9);
          b.racine.rotation.y = -piste.cap(o.s) + b.cap;
        } else if (b.cle === 'ptero') {
          const a = t * b.w + b.ph;
          p.set(b.x + Math.cos(a) * b.R, b.y + Math.sin(a * 2) * 1.5, b.z + Math.sin(a) * b.R);
          b.racine.rotation.set(0, -a + (b.w > 0 ? 0 : Math.PI), b.w > 0 ? 0.3 : -0.3);
        } else if (b.tourne) {
          const a = t * 0.16 + b.ph;
          p.set(b.x + Math.cos(a) * b.tourne, 0, b.z + Math.sin(a) * b.tourne);
          p.y = solEn(p.x, p.z) - 0.1;
          b.racine.rotation.y = -a;
        }
        const d = p.distanceTo(camera.position);
        const devant = (p.x - camera.position.x) * av.x + (p.z - camera.position.z) * av.z;
        const voit = d < (b.cle === 'mob' ? 90 : 165) && devant > -14;
        b.racine.visible = voit;
        if (!voit) continue;
        const ombre = d < 62 && b.cle !== 'ptero';
        if (b.ombre !== ombre) { b.ombre = ombre; b.o.traverse((x) => { if (x.isMesh) x.castShadow = ombre; }); }
        if (b.anim === 'Attack') {
          const pres = Math.abs(b.s - 12 - joueur) < 34;
          if (pres && !b.colere) { b.colere = true; b.jouer('Attack'); if (b.cle === 'trex') evt.rugir?.(); } else if (!pres && b.colere) { b.colere = false; b.jouer('Idle'); }
        }
        // au loin, une image sur deux suffit
        b.reste = (b.reste || 0) + dt;
        b.pair = !b.pair;
        if (d < 60 || b.pair) { b.mixer.update(b.reste); b.reste = 0; }
      }
      for (const g of G) g(t, joueur);
    },
    jeter() { groupe.traverse((o) => o.isSkinnedMesh && o.skeleton.dispose()); },
  };
}

// Brachiosaure géant à cheval sur la route : ses pieds suivent les obstacles « pilon », il baisse la tête vers la boule
const ECH = 4.5, DEMI = 1.72 * ECH;
function creerGeant({ groupe, piste, s, obstacles }) {
  const m = M.sauro, porteur = new THREE.Group(), o = clone(m.scene);
  const mixer = new THREE.AnimationMixer(o), clip = m.anims.find((c) => c.name === 'Idle');
  mixer.clipAction(clip).play();
  mixer.setTime(Math.min(8, clip.duration - 0.01));
  o.updateMatrixWorld(true);
  const os = [];
  o.traverse((x) => { if (x.isBone) os.push(x); });
  const trouver = (n) => os.find((x) => x.name.startsWith(`Bip001_${n}_`));
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), pt = new THREE.Vector3();
  // axes du monde vus depuis le parent de l'os, dans la pose de repos
  const art = (x) => { x.parent.getWorldQuaternion(q).invert(); return { x, base: x.quaternion.clone(), ax: X.clone().applyQuaternion(q), ay: Y.clone().applyQuaternion(q), az: Z.clone().applyQuaternion(q) }; };
  const plier = (a, angle, axe = a.ax) => a.x.quaternion.setFromAxisAngle(axe, angle).multiply(a.base);
  // pieds rapprochés de l'axe de la route
  const membres = [['L', 1, 'UpperArm', 'Forearm', 'Hand', 1], ['R', -1, 'UpperArm', 'Forearm', 'Hand', 1], ['L', 1, 'Thigh', 'Calf', 'Foot', -1], ['R', -1, 'Thigh', 'Calf', 'Foot', -1]].map(([c, k, a, b, d, av]) => {
    const L = [a, b, d].map((n) => art(trouver(`${c}_${n}`)));
    return { L, k, av };
  });
  const cou = Array.from({ length: 9 }, (_, i) => trouver(`Neck${i + 1}`)).filter(Boolean).map(art), queue = Array.from({ length: 9 }, (_, i) => trouver(`Tail${i + 1}`)).filter(Boolean).map(art);
  mixer.stopAllAction();
  for (const a of [...membres.flatMap((x) => x.L), ...cou, ...queue]) a.x.quaternion.copy(a.base);
  const lever = (x, k) => { plier(x.L[0], -0.75 * k); plier(x.L[1], 1.35 * k); plier(x.L[2], -0.6 * k); };
  o.scale.multiplyScalar(ECH);
  // table : combien plier pour lever le pied de h mètres
  for (const x of membres) {
    x.table = [];
    for (let i = 0; i <= 10; i++) { lever(x, i / 10); o.updateMatrixWorld(true); x.table.push(x.L[2].x.getWorldPosition(pt).y); }
    x.table = x.table.map((y) => y - x.table[0]);
    lever(x, 0);
  }
  o.updateMatrixWorld(true);
  const pieds = membres.map((x) => x.L[2].x.getWorldPosition(new THREE.Vector3()));
  const cx = pieds.reduce((a, p) => a + p.x, 0) / 4, cz = pieds.reduce((a, p) => a + p.z, 0) / 4;
  o.position.set(-cx, -m.bas * ECH + 0.05, -cz);
  porteur.add(o);
  piste.pos(s, 0, 0, porteur.position);
  porteur.rotation.set(0, -piste.cap(s), 0, 'YXZ');
  groupe.add(porteur);
  // chaque patte prend l'obstacle le plus proche, qui se cale sur elle
  membres.forEach((x, i) => {
    const px = pieds[i].x - cx, ps = s - (pieds[i].z - cz);
    x.obs = obstacles.filter((a) => a.t === 'pilon' && Math.sign(a.u) === Math.sign(px) && Math.abs(a.s - ps) < 5)[0];
    if (x.obs) { Object.assign(x.obs, { s: ps, u: px }); x.obs.mesh.visible = false; }
  });
  return (t, joueur) => {
    const d = s - joueur;
    porteur.visible = d < 190 && d > -60;
    if (!porteur.visible) return;
    // le poids passe d'un côté à l'autre à chaque pas
    porteur.rotation.z = Math.sin(t * 1.3 + 2.6) * 0.016;
    for (const x of membres) {
      if (!x.obs) continue;
      const h = x.obs.h;
      let i = 0;
      while (i < 9 && x.table[i + 1] < h) i++;
      lever(x, Math.min(1, (i + (h - x.table[i]) / Math.max(0.01, x.table[i + 1] - x.table[i])) / 10));
    }
    // il se penche pour regarder la boule, puis relève la tête quand elle passe dessous
    const bas = lisse(d, 95, 60) * (1 - lisse(d, 48, 26));
    cou.forEach((a, i) => plier(a, 0.075 * bas + Math.sin(t * 0.8 - i * 0.3) * 0.012));
    queue.forEach((a, i) => plier(a, Math.sin(t * 0.9 - i * 0.45) * 0.07, a.ay));
  };
}
