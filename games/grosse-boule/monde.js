// Construit un niveau : piste, obstacles, pièces, quilles, décor. Tout est rangé dans un groupe, jeté au niveau suivant.
import { createRng } from '@kit/index.js';
import { THREE } from '@kit/three.js';
import { creerPiste, maillagePiste } from './piste.js';
import { creerFormes, creerDecor, fab, cyl, boite } from './objets.js';
import { couleursDe } from './looks.js';
import { PLUS, POUTRES, creerAmbiance } from './decor.js';
import { creerFaune, decorNature, faunePrete } from './faune.js';
import { creerVolcan, VOLCAN } from './volcan.js';
import { animer, ombreAnimee } from './vivant.js';
import { CENTRES, creerTunnel, creerFond, planche, cible } from './merveilles.js';
import { matTuile, matLumiere, tours, routeAimantee } from './tuiles.js';
import { creerMurs, briqueSeule, plotSeul, COULEURS as BRIQUES } from './briques.js';
import { matCube, creerMine, creerRails, wagonnet, routeFragile, BOIS } from './cubes.js';
import { creerVille, creerFils, pontDeToile } from './heros.js';
import { creerConcert } from './concert.js';
import { creerMer } from './mer.js';
import { TROUVAILLES, creerTrouvailles } from './trouvailles.js';
import { matDecor, matFin, matHerbe, matPiste, matSol, lave, temps } from './matieres.js';

const UP = new THREE.Vector3(0, 1, 0), AXE_Z = new THREE.Vector3(0, 0, 1);
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const p = new THREE.Vector3(), e = new THREE.Vector3(), axe = new THREE.Vector3();
const PIVOT = 6.1; // hauteur du pivot des marteaux

const MATIERE = { jardin: 'bois', plage: 'bois', chantier: 'beton', banquise: 'glace', espace: 'lisse', tuyaux: 'beton', dino: 'terre', briques: 'briques', cubes: 'cubes', heros: 'beton', concert: 'danse' };

export function creerMonde(scene, look, niveau, barrieres, ciel) {
  const c = Object.assign(couleursDe(look, niveau.theme), niveau.tons);
  const piste = creerPiste(niveau, barrieres);
  const groupe = new THREE.Group();
  scene.add(groupe);
  const formes = creerFormes(niveau.theme, c);
  formes.poutre ||= POUTRES[niveau.theme](c);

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
  const enCubes = niveau.theme === 'cubes', enVille = niveau.theme === 'heros', enConcert = niveau.theme === 'concert', nuit = enVille || enConcert;
  const matObjet = enCubes ? matCube(0.04) : matFin(look.lueur), matOr = enCubes ? matCube(0.3, 8) : matFin(Math.max(0.28, look.lueur)), matDecorFin = enCubes ? matCube(0, 4) : matFin(nuit ? 0.3 : 0);
  const matBrille = materiau(Math.max(0.35, look.lueur));
  const matFond = matDecor(), matBrins = matHerbe();
  const magnetique = niveau.theme === 'aimants', enBriques = niveau.theme === 'briques';
  const matRoute = magnetique ? matTuile(true) : matPiste(look.lueur && !look.matiere ? 'lisse' : MATIERE[niveau.theme], look.lueur * 0.5);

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
  const mRoute = maille(g.sol, matRoute, !magnetique);
  if (magnetique) mRoute.renderOrder = 4;
  if (g.barrieres) maille(g.barrieres, matObjet);

  // Objets
  const obstacles = [], pieces = [], quilles = [], ponts = [], pads = [], cibles = [], murs = [], dalles = [];
  const blocs = [], geants = [], speciales = [];
  let sVolcan = 0;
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
    } else if (t === 'bumper') {
      const o = { t, s, u: a[0], r: 0.9, k: 1, mesh: maille(formes.bumper, matObjet) };
      pose(o.mesh, s, o.u);
      obstacles.push(o);
    } else if (t === 'pilon') {
      const o = { t, s, u: a[0], hu: a[1], hs: a[2], w: a[3], ph: a[4], h: 0, mesh: maille(formes.pilon, matObjet) };
      o.mesh.scale.set(o.hu, 1, o.hs);
      obstacles.push(o);
    } else if (TROUVAILLES[t]) speciales.push([t, s, ...a]);
    else if (t === 'geant') geants.push(s);
    else if (t === 'volcan') sVolcan = s;
    else if (t === 'note') dalles.push({ s, u: a[0], k: 0, jouee: false });
    else if (t === 'mur') murs.push([s, ...a]);
    else if (t === 'cible') {
      const o = { s, u: a[0], r: a[1], prise: false, mesh: maille(cible(a[1], c), matObjet, false) };
      pose(o.mesh, s, o.u);
      cibles.push(o);
    } else if (t === 'planche') {
      const [L, hw] = a, o = { t, s: s + L / 2, s0: s, hl: L / 2, hw, u0: 0, A: 0, w: 0, ph: 0, u: 0, vu: 0, angle: Math.PI / 2, va: 0, touche: false, bas: false, mesh: maille(planche(L + 0.5, hw, c), matObjet) };
      o.mesh.rotation.order = 'YXZ';
      ponts.push(o);
    } else if (t === 'poutre' || t === 'ile') {
      if (barrieres) continue;
      const o = { t, s, hl: a[0], hw: a[1], u0: a[2] || 0, A: 0, w: 0, ph: 0, u: a[2] || 0, vu: 0, mesh: maille(t === 'ile' ? formes.pont : formes.poutre, matObjet) };
      o.mesh.scale.set(o.hw, 1, o.hl);
      ponts.push(o);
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
  const mPieces = instances(formes.piece, matOr, pieces.length, false);
  const mQuilles = instances(formes.quille, matObjet, quilles.length);

  for (const o of piste.boucles) if (o.canon && !o.fil) pose(maille(formes.canon, matObjet), o.s0 + 0.5, 0);

  // Points de passage et arrivée
  const cps = piste.cps.map((s) => ({ s, pris: false, k: 0, meshes: [-1, 1].map((k) => {
    const o = maille(formes.drapeau, matObjet);
    pose(o, s, k * (piste.largeur(s) / 2 + 0.55), -0.1);
    o.scale.setScalar(0.75);
    return o;
  }) }));
  const portique = maille(formes.arrivee, matObjet);
  pose(portique, piste.ligne, 0);

  // Décor : semé autour, jamais trop près de la piste
  let bas = Infinity;
  for (let i = 0; i < piste.n; i++) if (!piste.sous[i]) bas = Math.min(bas, piste.Y[i]);
  const ySol = bas - (enVille ? 30 : enConcert ? 7 : 9);
  const trouvailles = creerTrouvailles(speciales, { formes, piste, c, barrieres, ySol, maille, instances, pose, mat: matObjet, brille: matBrille, ponts });
  // Collines : plat près de la piste, de plus en plus de relief au loin
  const volcanique = niveau.theme === 'dino';
  const eau = ['plage', 'banquise'].includes(niveau.theme), XZ = [piste.X, piste.Z].map((t) => { let a = Infinity, b = -Infinity; for (let i = 0; i < piste.n; i++) { a = Math.min(a, t[i]); b = Math.max(b, t[i]); } return [(a + b) / 2, b - a]; });
  // le sol est centré sur la piste et la dépasse de 250 m partout (au-delà, c'est la brume)
  const [[cx, dx], [cz, dz]] = XZ;
  const onde = (x, z) => Math.sin(x * 0.043 + 1.3) * Math.cos(z * 0.037) + 0.5 * Math.sin(x * 0.09 - z * 0.071) + 0.25 * Math.cos(x * 0.17 + z * 0.15);
  function relief(x, z) {
    if (eau || magnetique || enBriques || enCubes || nuit || !c.sol) return 0;
    let d = Infinity;
    for (let i = 0; i < piste.n; i += 14) d = Math.min(d, (piste.X[i] - x) ** 2 + (piste.Z[i] - z) ** 2);
    const k = Math.min(1, Math.max(0, (Math.sqrt(d) - 12) / 80));
    const h = onde(x, z) * (0.7 + 9 * k) + 5 * k;
    if (!volcanique) return h;
    // la lave coule au fond d'une vallée plate
    const v = Math.min(1, Math.max(0, (lave(x, z) - 0.12) / 0.5));
    // terrain plat sous le volcan : aucune colline ne dépasse dans la cheminée
    const f = Math.min(1, Math.max(0, (Math.hypot(x - pv.x, z - pv.z) - VOLCAN.rayon + 14) / 30));
    return -0.6 + (h + 0.6) * v * v * (3 - 2 * v) * f;
  }
  // Ombre douce cuite dans les couleurs : plus sombre au pied des objets
  function ombrer(geo) {
    geo.computeBoundingBox();
    const y0 = geo.boundingBox.min.y, h = geo.boundingBox.max.y - y0, a = geo.attributes.color, y = geo.attributes.position;
    for (let i = 0; i < a.count; i++) { const f = 0.58 + 0.5 * Math.min(1, ((y.getY(i) - y0) / h) * 1.5); a.setXYZ(i, a.getX(i) * f, a.getY(i) * f, a.getZ(i) * f); }
    return geo;
  }
  const rng = createRng(niveau.theme.length * 977 + piste.n);
  const liste = [
    ...creerDecor(niveau.theme, c).map(([geo, n, r, a, b, vol, clair, fin, eauY, vie]) => ({ geo, n, r, k: [a, b], vol, clair, fin, eauY, vie })),
    ...PLUS[niveau.theme](c),
    ...(volcanique ? decorNature() : []),
  ];
  // Le volcan, posé sur la route qui le traverse
  const pv = new THREE.Vector3(1e9, 0, 0);
  if (sVolcan) {
    // centre de la spirale, et place de la route par rapport à lui
    const { s0, s1 } = piste.spirales[0], a = Math.round(s0 * 2), z = Math.round(s1 * 2), cap = piste.cap(s0);
    pv.set(0, piste.Y[z], 0);
    for (let i = a; i < z; i++) { pv.x += piste.X[i] / (z - a); pv.z += piste.Z[i] / (z - a); }
    const xl = (piste.X[a] - pv.x) * Math.cos(cap) + (piste.Z[a] - pv.z) * Math.sin(cap);
    const o = creerVolcan({ bas: pv.y - ySol, yE: piste.Y[a] - pv.y, xl });
    o.position.copy(pv);
    o.rotation.y = -cap;
    groupe.add(o);
    sVolcan = { s0, s1 };
  }
  // Au centre des autres spirales : un arbre géant, un phare...
  const centres = [];
  for (const { s0, s1, centre } of piste.spirales) if (centre) {
    const o = maille(CENTRES[centre](piste.y(s0) - ySol, c), matDecorFin), a = Math.round(s0 * 2), z = Math.round(s1 * 2);
    // milieu des points du premier tour complet, au large des entrées en douceur
    let n = 0;
    for (let i = a; i < z; i++) { o.position.x += piste.X[i]; o.position.z += piste.Z[i]; n++; }
    o.position.set(o.position.x / n, ySol, o.position.z / n);
    centres.push(o.position);
  }
  for (const [t, s, u, nom, plus = 0] of piste.objets) if (t === 'centre') {
    const o = maille(CENTRES[nom](piste.y(s) - ySol + plus, c), matDecorFin);
    pose(o, s, u);
    o.position.y = ySol;
    centres.push(o.position);
  }
  // Tunnels : tube de verre sous l'eau, grotte de glace, gros tuyau
  const TUNNELS = { cubes: 'mine', aimants: 'bille', plage: 'verre', banquise: 'glace' }, genreTunnel = TUNNELS[niveau.theme] || 'tuyau';
  const percer = [];
  let fond = null;
  for (const t of piste.tunnels) {
    groupe.add(enCubes ? creerMine({ piste, t, ySol, rng: createRng(55) }) : creerTunnel({ genre: genreTunnel, piste, t, c, ySol }));
    if (!t.sous) continue;
    fond = creerFond({ piste, t, c, ySol, rng: createRng(77), ciel });
    groupe.add(fond.groupe);
    // la surface est ouverte là où le tube la traverse
    const R = piste.largeur((t.s0 + t.s1) / 2) / 2 + 1.7;
    let debut = null;
    for (let s = t.s0; s <= t.s1; s++) {
      const coupe = Math.abs(piste.y(s) + 1.6 - ySol) < R * 0.96;
      if (coupe && debut === null) debut = s;
      if (!coupe && debut !== null) { piste.pos(debut, 0, 0, p); const x = p.x, z = p.z; piste.pos(s, 0, 0, p); percer.push([x, z, p.x, p.z, R * 0.93]); debut = null; }
    }
  }
  const espace = niveau.theme === 'espace';
  const horsVolcan = (x, z, r) => {
    for (const o of centres) if (Math.hypot(x - o.x, z - o.z) < 11 + r) return false;
    if (genreTunnel === 'glace' || enCubes) for (const t of piste.tunnels) for (let s = t.s0; s < t.s1; s += 6) { const i = Math.round(s * 2); if (Math.hypot(x - piste.X[i], z - piste.Z[i]) < (enCubes ? 24 : 19) + r) return false; }
    return Math.hypot(x - pv.x, z - pv.z) > VOLCAN.rayon - 8 + r;
  };
  // distance libre autour d'un point, bords de la route compris
  const libre = (x, z, r) => {
    if (!horsVolcan(x, z, r)) return false;
    for (let i = 0; i < piste.n; i += 3) if (Math.hypot(piste.X[i] - x, piste.Z[i] - z) < r + piste.largeur(i * 0.5) / 2) return false;
    return true;
  };
  const faune = !faunePrete(niveau.theme) ? null
    : volcanique ? creerFaune({ groupe, piste, rng, obstacles, geants, libre, solEn: (x, z) => ySol + relief(x, z), lave, libreVolcan: horsVolcan })
      : eau ? creerMer({ groupe, piste, rng, ySol, libre, theme: niveau.theme }) : null;
  // Objet qui bouge : sa matière habituelle, plus un mouvement
  const vivante = (nom, geo, genre) => {
    geo.computeBoundingBox();
    return animer(enCubes ? matCube(genre === 'clair' ? 0.35 : 0, 4) : genre === 'fin' ? matFin(nuit ? 0.3 : 0) : genre === 'clair' ? materiau(Math.max(0.35, look.lueur)) : matDecor(), nom, geo.boundingBox.max.y);
  };
  // pas de pilier dans un trou, un looping, ni à travers une route qui passe dessous
  const passe = (s) => {
    piste.pos(s, 0, 0, p);
    for (let i = 0; i < piste.n; i += 4) if (piste.Y[i] < p.y - 3 && Math.hypot(piste.X[i] - p.x, piste.Z[i] - p.z) < 8.5) return false;
    return true;
  };
  const ville = enVille ? creerVille({ piste, ySol, rng: createRng(91), passe }) : null;
  const fils = piste.boucles.some((o) => o.fil) ? creerFils({ piste, mat: matDecorFin }) : null;
  if (ville) groupe.add(ville.mesh);
  if (fils) groupe.add(fils.groupe);
  for (const z of piste.toiles) maille(pontDeToile(piste, z), matBrille, false);
  const aVue = Math.atan2(piste.Z[piste.n - 1] - piste.Z[0], piste.X[piste.n - 1] - piste.X[0]);
  const matDecorTuile = magnetique && matTuile(), matLueur = magnetique && matLumiere(ySol);
  const teinte = new THREE.Color(), proches = [], camions = [];
  for (const { geo, mat, plat, n, r: rayon, k: [kmin, kmax], vol, clair, fin, herbe, vie, roule, tuile, face, eauY = 0, zone = [9, 62], marge = 8 } of liste) {
    const im = instances(clair || herbe || fin || mat || tuile ? geo : ombrer(geo), mat || (tuile && matDecorTuile) || (vie ? vivante(vie, geo, fin ? 'fin' : clair ? 'clair' : 'fond') : fin ? matDecorFin : clair ? matBrille : herbe ? matBrins : matFond), n, !clair && !vol && !plat && !tuile && marge > 1 && zone[1] < 80);
    if (vie && im.castShadow) im.customDepthMaterial = ombreAnimee(vie, geo.boundingBox.max.y);
    let k = 0;
    for (let essai = 0; essai < n * 12 && k < n; essai++) {
      const s = rng.range(-10, piste.total + 50), ech = rng.range(kmin, kmax);
      piste.pos(s, rng.sign() * rng.range(zone[0], zone[1]), 0, p);
      const min = rayon * ech + marge;
      let libre = true;
      if (marge > 0) for (let i = 0; i < piste.n && libre; i += 6) libre = Math.hypot(piste.X[i] - p.x, piste.Z[i] - p.z) > min;
// la caméra des loopings a besoin de voir, les bêtes aussi
      for (const l of piste.boucles) for (const c of [-9, -18, -27]) if ((espace || (!vol && zone[1] < 80.5)) && Math.hypot(l.x + l.cos * c - l.sin * 6 - p.x, l.z + l.sin * c + l.cos * 6 - p.z) < rayon * ech + (espace ? 19 : 11)) libre = !espace && !plat && rayon * ech < 2 && c === -9 && libre;
      if ((!vol || centres.length) && !horsVolcan(p.x, p.z, rayon * ech)) libre = false;
      if (faune?.places && !vol && rayon * ech > 1.3) for (const [x, z, r] of faune.places) if (Math.hypot(x - p.x, z - p.z) < r + rayon * ech) libre = false;
      if (enConcert && s > piste.total + (rayon < 1 ? 1 : -18)) libre = false; // la grande scène reste dégagée
      if (ville?.occupe(p.x, p.z, roule ? 1 : rayon * ech, vol ? p.y - 6 : ySol)) libre = false;
      // rien de grand devant la caméra de la vue de loin
      if (niveau.vue && rayon * ech > 5 && (p.x - cx) * Math.cos(aVue) + (p.z - cz) * Math.sin(aVue) > dx * 0.42) libre = false;
      if (!libre || (volcanique && !vol && zone[1] < 80 && lave(p.x, p.z) < 0.17 + rayon * ech * 0.02)) continue;
      p.y = vol ? p.y + rng.range(vol[0], vol[1]) : ySol + relief(p.x, p.z) - (eau ? eauY * ech : 0.15);
      // face : tourné vers la boule qui arrive
      q.setFromAxisAngle(UP, face ? -piste.cap(s) + rng.range(-0.5, 0.5) : enConcert ? -piste.cap(s) + rng.range(-0.6, 0.6) : rng.range(0, Math.PI * 2));
      im.setColorAt(k, teinte.setScalar(clair ? 1 : rng.range(0.82, 1.12)));
      if (roule) camions.push({ im, i: k, x: p.x, z: p.z, ech, ph: rng.range(0, 6.28) });
      im.setMatrixAt(k++, m.compose(p, q, e.setScalar(ech)));
    }
    im.count = k;
    if (roule) continue;
    let lueur = null;
    if (tuile) {
      // sa lumière colorée au sol : mêmes places
      im.renderOrder = 2;
      lueur = instances(geo, matLueur, n, false);
      lueur.instanceMatrix = im.instanceMatrix;
      lueur.instanceColor = im.instanceColor;
      lueur.count = k;
    }
    // le lointain reste toujours là ; le reste n'est dessiné que près de la caméra
    if (zone[0] < 80 && k > 3) proches.push({ im, lueur, n: k, portee: rayon < 1.2 && !plat ? 85 : 200, mat: im.instanceMatrix.array.slice(0, k * 16), col: im.instanceColor.array.slice(0, k * 3) });
  }
  groupe.add(creerAmbiance(niveau.theme, rng));

  // Piliers sous la piste
  if (c.sol) {
    const L = [];
    if (!enVille) for (let s = 4; s < piste.total; s += 13) if (!piste.boucleA(s) && !piste.tunnelA(s) && !piste.aimantA(s) && !piste.wagonA(s) && !piste.fragileA(s) && !(sVolcan && s > sVolcan.s0 - 70 && s < sVolcan.s1 + 96) && !piste.trous.some(([a, b]) => s > a - 1 && s < b + 1) && passe(s)) L.push(s);
    if (magnetique) {
      const geo = tours(piste, L, ySol);
      maille(geo, matDecorTuile, false).renderOrder = 3;
      maille(geo, matLueur, false);
      maille(g.sol, matLumiere(ySol, true), false);
      L.length = 0;
    }
    if (enBriques) {
      // piliers : briques empilées de toutes les couleurs
      const P = L.flatMap((s, k) => { const H = piste.y(s) - 0.6 - ySol, n = Math.max(1, Math.round(H / 1.2)); piste.pos(s, 0, 0, p); return Array.from({ length: n }, (_, i) => ({ x: p.x, z: p.z, y: ySol + (i * H) / n, h: H / n, a: -piste.cap(s), c: BRIQUES[(i + k) % 6] })); });
      const im = instances(fab([[boite(2.4, 0.97, 2.4), '#ffffff', [0, 0.5, 0], [0, 0, 0], 1, [0.28, 0, 0.05]]]), matDecorFin, P.length);
      P.forEach((o, i) => { im.setMatrixAt(i, m.compose(p.set(o.x, o.y, o.z), q.setFromAxisAngle(UP, o.a), e.set(1, o.h, 1))); im.setColorAt(i, teinte.set(o.c)); });
      L.length = 0;
    }
    const geo = fab([[enCubes ? boite(1, 1, 1) : cyl(0.5, 0.5, 1, 10), enCubes ? BOIS : c.cote, [0, -0.5, 0]]]);
    const im = instances(geo, enCubes ? matDecorFin : matFond, L.length * 2, false);
    L.forEach((s, i) => [-1, 1].forEach((k, j) => {
      piste.pos(s, k * piste.largeur(s) * 0.3, -0.55, p);
      im.setMatrixAt(i * 2 + j, m.compose(p, q.identity(), e.set(1, p.y - ySol + 2.5, 1)));
    }));
  }
  if (c.sol) {
    const geo = eau ? new THREE.CircleGeometry(Math.max(460, Math.hypot(dx, dz) / 2 + 250), 40) : new THREE.PlaneGeometry(dx + (magnetique ? 1500 : 500), dz + (magnetique ? 1500 : 500), ...(magnetique || enBriques || enCubes || nuit ? [1, 1] : [Math.round((dx + 500) / 6), Math.round((dz + 500) / 6)]));
    geo.rotateX(-Math.PI / 2);
    if (!eau) {
      const P = geo.attributes.position;
      for (let i = 0; i < P.count; i++) P.setY(i, relief(P.getX(i) + cx, P.getZ(i) + cz));
      geo.computeVertexNormals();
    }
    const sol = new THREE.Mesh(geo, matSol(c.sol, eau ? 'eau' : volcanique ? 'lave' : magnetique ? 'parquet' : enBriques ? 'plaque' : enCubes ? 'pixels' : enVille ? 'ville' : 'terre', ciel, percer));
    sol.position.set(cx, ySol, cz);
    sol.receiveShadow = true;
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

  // Route qui s'assemble devant la boule
  const aimantee = piste.aimants.length ? routeAimantee({ piste, zones: piste.aimants, mat: matDecorTuile, matSol: matLueur, rng: createRng(31) }) : null;
  if (aimantee) groupe.add(...aimantee.meshes);

  // Concert : arches, foule, dalles à musique, grande scène
  const concert = enConcert ? creerConcert({ piste, matFin, instances, maille, dalles, ySol, rng: createRng(17) }) : null;
  if (concert) groupe.add(concert.scene);

  // Wagonnet sur ses rails, et route qui tombe derrière la boule
  if (piste.wagons.length) groupe.add(creerRails({ piste, zones: piste.wagons }));
  const wagons = piste.wagons.map(([s0, s1]) => { const mesh = maille(wagonnet(), matObjet); mesh.rotation.order = 'YXZ'; return { s0, s1, mesh }; });
  const fragile = piste.fragiles.length ? routeFragile({ piste, zones: piste.fragiles, rng: createRng(41) }) : null;
  if (fragile) groupe.add(fragile.mesh);

  // Murs de briques, et vrais plots en relief sur la route autour de la boule (plus loin, ils sont dessinés)
  const casse = murs.length ? creerMurs(murs, piste) : null;
  const mMurs = casse && instances(briqueSeule(), matDecorFin, casse.briques.length);
  if (casse) casse.briques.forEach((o, i) => mMurs.setColorAt(i, teinte.set(o.c)));
  const mPlots = enBriques && instances(plotSeul(), matDecorFin, 620, false);
  let sPlots = -99;
  function dessineBriques(joueur) {
    casse?.briques.forEach((o, i) => {
      q.setFromAxisAngle(UP, -piste.cap(o.s));
      if (o.a) q.multiply(q2.setFromAxisAngle(axe.set(o.x, o.y, o.z), o.a));
      mMurs.setMatrixAt(i, m.compose(piste.pos(o.s, o.u, o.h, p), q, e.setScalar(o.k)));
    });
    if (casse) mMurs.instanceMatrix.needsUpdate = true;
    const s0 = Math.floor(joueur);
    if (!mPlots || s0 === sPlots) return;
    sPlots = s0;
    let k = 0;
    for (let s = Math.max(0, s0 - 8) + 0.5; s < Math.min(piste.total, s0 + 52); s++) {
      if (piste.estTrou(s) || piste.trous.some(([a, b]) => s > a && s < b)) continue;
      const w = Math.floor(piste.largeur(s) / 2 + 0.01), cs = teinte.set(piste.marcheA(s) ? BRIQUES[Math.floor(s / 5) % 6] : BRIQUES[[4, 1, 2, 4, 3, 0][Math.floor(s / 12) % 6]]);
      q.setFromAxisAngle(UP, -piste.cap(s));
      const plat = piste.marcheA(s) ? piste.Y[Math.floor(s / 0.5)] - piste.y(s) : 0;
      for (let u = -w + 0.5; u < w && k < 620; u++) {
        mPlots.setColorAt(k, cs);
        mPlots.setMatrixAt(k++, m.compose(piste.pos(s, u, plat, p), q, e.setScalar(1)));
      }
    }
    mPlots.count = k;
    mPlots.instanceMatrix.needsUpdate = mPlots.instanceColor.needsUpdate = true;
  }

  // Où sera un obstacle au temps t ? (sert au jeu et au pilote automatique)
  function bouge(o, t) {
    if (o.t === 'mob' || o.t === 'pont' || o.t === 'poutre') {
      o.u = (o.u0 || 0) + o.A * Math.sin(o.w * t + o.ph);
      o.vu = o.A * o.w * Math.cos(o.w * t + o.ph);
    } else if (o.t === 'pend') {
      o.angle = Math.sin(o.w * t + o.ph);
      o.u = 5.1 * Math.sin(o.angle);
      o.h = PIVOT - 5.1 * Math.cos(o.angle);
      o.vu = 5.1 * Math.cos(o.angle) * o.w * Math.cos(o.w * t + o.ph);
    } else if (o.t === 'pilon' && volcanique) {
      // une seule patte en l'air à la fois : ph = moment du pas dans le cycle
      const f = ((o.w * t) / (Math.PI * 2) + o.ph) % 1;
      o.h = f < 0.24 ? 2.6 * Math.sin((f / 0.24) * Math.PI) : 0;
    } else if (o.t === 'pilon') o.h = Math.min(3.2, Math.max(0, 1.7 + 2.8 * Math.sin(o.w * t + o.ph)));
    else if (o.t === 'barre') o.angle = o.w * t + o.ph;
    else if (o.t === 'roule') {
      const d = (o.v * t + o.ph * o.L) % o.L;
      o.s = o.s0 + o.L - d;
      o.k = Math.min(1, d / 2, (o.L - d) / 2); // apparaît et disparaît en douceur
      o.actif = o.k > 0.6;
    }
  }

  // Camions : ils font des ronds en suivant les bosses du terrain
  function rouler(t) {
    for (const o of camions) {
      const a = t * 0.32 + o.ph, R = 7.5, d = 2.2 * o.ech, x = o.x + Math.sin(a) * R, z = o.z + Math.cos(a) * R, av0 = relief(x + Math.cos(a) * d, z - Math.sin(a) * d), ar = relief(x - Math.cos(a) * d, z + Math.sin(a) * d);
      q.setFromAxisAngle(UP, a).multiply(q2.setFromAxisAngle(AXE_Z, Math.atan2(av0 - ar, 2 * d)));
      o.im.setMatrixAt(o.i, m.compose(p.set(x, ySol + (av0 + ar) / 2 - 0.05, z), q, e.setScalar(o.ech)));
      o.im.instanceMatrix.needsUpdate = true;
    }
  }

  function maj(t) {
    if (camions.length) rouler(t);
    for (const o of obstacles) bouge(o, t);
    for (const o of ponts) bouge(o, t);
  }

  function dessine(t, joueur, boulePos) {
    temps.value = t;
    if (enBriques) dessineBriques(joueur);
    fragile?.dessine(t);
    concert?.dessine(joueur);
    fils?.dessine(t, joueur, boulePos);
    for (const { s0, s1, mesh } of wagons) {
      // il attend la boule, l'emporte, puis s'arrête au bout
      const s = Math.min(s1 - 3, Math.max(s0 + 5, joueur)), roule = s === joueur;
      pose(mesh, s, 0, roule ? Math.abs(Math.sin(t * 31)) * 0.04 : 0);
      mesh.rotation.x = Math.atan2(piste.y(s + 1) - piste.y(s - 1), 2);
      mesh.rotation.z = roule ? piste.courbure(s) * 5 + Math.sin(t * 23) * 0.012 : 0;
    }
    aimantee?.dessine(t);
    trouvailles.dessine(t, joueur, boulePos);
    for (const o of obstacles) {
      if (o.t === 'mob') {
        pose(o.mesh, o.s, o.u, Math.abs(Math.sin(t * 9 + o.ph)) * 0.05);
        o.mesh.rotation.z = Math.sin(t * 9 + o.ph) * 0.08;
      } else if (o.t === 'pend') {
        pose(o.mesh, o.s, 0, PIVOT);
        o.mesh.rotation.z = o.angle;
      } else if (o.t === 'pilon') pose(o.mesh, o.s, o.u, o.h);
      else if (o.t === 'bumper') o.mesh.scale.set(o.k, 1, o.k);
      else if (o.t === 'barre') {
        pose(o.mesh, o.s, o.u);
        o.mesh.rotation.y += o.angle;
      } else if (o.t === 'roule') {
        pose(o.mesh, o.s, o.u, o.r * o.k);
        o.mesh.rotation.order = 'YXZ';
        if (!enBriques) o.mesh.rotation.x = (o.v * t) / o.r;
        o.mesh.scale.setScalar(Math.max(0.01, o.k));
      }
    }
    for (const o of ponts) if (o.t === 'planche') {
      pose(o.mesh, o.s0 - 0.2, o.u, 0.02);
      o.mesh.rotation.x = o.touche ? o.angle : Math.PI / 2 + Math.sin(t * 1.7) * 0.02;
    } else pose(o.mesh, o.s, o.u);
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

  // Trie le décor visible, seulement quand la caméra a avancé de 5 m
  const vu = new THREE.Vector3(1e9, 0, 0), av = new THREE.Vector3();
  function trier(camera) {
    if (vu.distanceToSquared(camera.position) < 25) return;
    vu.copy(camera.position);
    camera.getWorldDirection(av);
    for (const o of proches) {
      const M = o.im.instanceMatrix.array, C = o.im.instanceColor.array;
      let k = 0;
      for (let i = 0; i < o.n; i++) {
        const dx = o.mat[i * 16 + 12] - vu.x, dz = o.mat[i * 16 + 14] - vu.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > o.portee * o.portee || dx * av.x + dz * av.z < -26) continue;
        // les plantes poussent doucement en arrivant à portée, au lieu d'apparaître d'un coup
        const g = Math.min(1, (o.portee - Math.sqrt(d2)) / (o.portee * 0.22));
        for (let j = 0; j < 16; j++) M[k * 16 + j] = o.mat[i * 16 + j] * (j < 12 ? g : 1);
        for (let j = 0; j < 3; j++) C[k * 3 + j] = o.col[i * 3 + j];
        k++;
      }
      o.im.count = k;
      if (o.lueur) o.lueur.count = k;
      o.im.instanceMatrix.needsUpdate = o.im.instanceColor.needsUpdate = true;
    }
  }

  // Appareil lent : le décor ne projette plus d'ombre
  const ombresLegeres = () => groupe.traverse((o) => { if (o.isInstancedMesh && o.material !== matObjet) o.castShadow = false; });

  function jeter() {
    faune?.jeter();
    scene.remove(groupe);
    const geos = new Set(Object.values(formes)), mats = new Set();
    groupe.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) for (const x of [o.material].flat()) mats.add(x);
      if (o.isInstancedMesh) o.dispose();
    });
    geos.forEach((x) => x.dispose());
    mats.forEach((x) => x.dispose());
  }

  // Vue de loin : centre de la construction, rayon, et angle du côté le plus bas (la fin), pour voir les étages monter
  let yM = 0;
  for (let i = 0; i < piste.n; i++) yM += piste.Y[i] / piste.n;
  const vue = { x: cx, y: yM, z: cz, r: Math.max(dx, dz) * 0.8 + 10, a: aVue };
  return { vue, piste, couleurs: c, obstacles, pieces, quilles, ponts, pads, cibles, cps, ySol, bouge, maj, dessine, trier, faune, fond, aimantee, trouvailles, casse, fragile, dalles, concert, portique, genreTunnel, sVolcan, ombresLegeres, jeter };
}
