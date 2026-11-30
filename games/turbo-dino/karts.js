// Karts et pilotes repris de Super Kart Famille :
//  - kart.glb : « Cartoonish Go-Kart » de CaptCaviness (CC-BY 4.0), 3 m de long, avant = +Z ;
//    roues "roue_avg/avd/arg/ard" (origine au centre), matériau "peinture" teinté par kart ;
//  - kart-themes.glb : carrosseries à thème posées sur le châssis (un nœud "theme_<type>") ;
//  - kart-volant.glb : volant commun, posé pile dans les poings des dessins ;
//  - pilote-<nom>_face_assis / _dos_assis / _mains / _face_volant.webp : dessins de la famille.
// Le pilote est un panneau 2D assis dans le baquet, vu de face ou de dos selon la caméra.
import { THREE } from '@kit/three.js';
import { fxRng } from '@kit/index.js';

export const PILOTES = [
  { id: 'viggo', nom: 'Viggo' },
  { id: 'harry', nom: 'Harry' },
  { id: 'maman', nom: 'Maman' },
  { id: 'bryan', nom: 'Bryan' },
  { id: 'mamy', nom: 'Mamy' },
];
export const KARTS = [
  { id: 'fusee', nom: 'Fusée', color: '#5b8def' },
  { id: 'dino', nom: 'Dino', color: '#40c057' },
  { id: 'pompier', nom: 'Pompiers', color: '#d62828' },
  { id: 'licorne', nom: 'Licorne', color: '#f783ac' },
  { id: 'baignoire', nom: 'Baignoire', color: '#74c0fc' },
  { id: 'classique', nom: 'Classique', color: '#ffc72c' },
];
const COLOR = Object.fromEntries(KARTS.map((k) => [k.id, k.color]));

/** Heure des petites animations (flammes, gyrophares, queues) : à régler depuis render(). */
let animT = 0;
export function setKartTime(t) {
  animT = t;
}

// ---------- pilote : panneau dessiné ----------
// Panneau de 1,6 m posé 0,15 m sous le creux du siège. Sur les dessins « assis », les poings sont à
// (168, 372) et (344, 372) sur 512 px : c'est là que se pose l'anneau du volant (rayon 0,275 m).
const TAILLE = 1.6, BAS = -0.15;
const POINGS = { y: BAS + (TAILLE * (512 - 372)) / 512, z: 0.19 };
const SIEGE = [0, 0.48, -0.25]; // creux du baquet du kart.glb
const SUIVI = 1; // le panneau se tourne toujours en entier vers la caméra : jamais vu par la tranche
const AVANCE_MAINS = POINGS.z + 0.08;
const geoPilote = new THREE.PlaneGeometry(TAILLE, TAILLE).translate(0, TAILLE / 2, 0);
const tmpV = new THREE.Vector3();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- carrosseries à thème ----------
const GYROS = {
  gyro_bleu: { on: new THREE.Color(0x4dabff), off: new THREE.Color(0x1c3d66), phase: 0 },
  gyro_rouge: { on: new THREE.Color(0xff4040), off: new THREE.Color(0x661c1c), phase: 1 },
};
// décors du capot (nez de fusée, têtes) rapetissés sur place pour ne pas cacher le volant de face
const ORNEMENTS = {
  fusee: { haut: 0.86, mini: 0.55 },
  dino: { haut: 0.92, mini: 0.5 },
  licorne: { haut: 0.92, mini: 0.5 },
  pompier: { haut: 0.8, mini: 0.5, parIlot: true },
};

/** Charge modèles et dessins (une fois). */
export async function loadKartAssets(loader, url) {
  const texLd = new THREE.TextureLoader();
  const [kart, themes, volant, tex] = await Promise.all([
    loader.loadAsync(url('kart.glb')),
    loader.loadAsync(url('kart-themes.glb')),
    loader.loadAsync(url('kart-volant.glb')),
    Promise.all(PILOTES.flatMap((p) => ['face_assis', 'dos_assis', 'mains'].map((c) => texLd.loadAsync(url(`pilote-${p.id}_${c}.webp`))))),
  ]);
  // châssis
  let map = null;
  kart.scene.traverse((o) => { if (o.isMesh && o.material.map) map = o.material.map; });
  if (map) map.anisotropy = 4;
  const matKart = new THREE.MeshLambertMaterial({ map });
  const rayons = new Map();
  kart.scene.traverse((o) => {
    if (o.isMesh) {
      o.userData.peinture = o.material.name === 'peinture';
      o.material = matKart;
    }
    if (o.name === 'volant') o.visible = false; // (remplacé par le volant commun)
    if (/^roue_/.test(o.name)) rayons.set(o.name, new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y / 2);
  });
  const peintures = new Map(KARTS.map((k) => [k.id, new THREE.MeshPhongMaterial({ map, color: k.color, shininess: 60, specular: 0x2a2a2a })]));
  // volant
  const MATS_VOLANT = {
    caoutchouc: new THREE.MeshPhongMaterial({ color: 0x1c1c20, shininess: 50, specular: 0x444444 }),
    metal: new THREE.MeshPhongMaterial({ color: 0xc4c8d0, shininess: 90, specular: 0x888888 }),
    bouton: new THREE.MeshPhongMaterial({ color: 0xd8261c, shininess: 80, specular: 0x555555 }),
    colonne: new THREE.MeshPhongMaterial({ color: 0x3a3b40, shininess: 60, specular: 0x444444 }),
  };
  volant.scene.traverse((o) => {
    if (o.isMesh) o.material = MATS_VOLANT[o.material.name.replace(/\.\d+$/, '')] ?? MATS_VOLANT.metal;
  });
  // pilotes : alphaTest (bords nets, pas de tri)
  const pilotes = new Map();
  PILOTES.forEach((p, n) => {
    const m = (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5 });
    };
    pilotes.set(p.id, { face: m(tex[n * 3]), dos: m(tex[n * 3 + 1]), mains: m(tex[n * 3 + 2]) });
  });
  return { scene: kart.scene, rayons, peintures, themes: prepareThemes(themes.scene), volant: volant.scene, pilotes };
}

function prepareThemes(racine) {
  const mats = new Map();
  const mat = (cle, creer) => {
    if (!mats.has(cle)) {
      const m = creer();
      m.side = THREE.DoubleSide; // plaques fines (ailerons, drapeau)
      mats.set(cle, m);
    }
    return mats.get(cle);
  };
  const themes = new Map();
  for (const { id } of KARTS) {
    const t = racine.getObjectByName('theme_' + id);
    if (!t) continue;
    t.traverse((o) => {
      if (!o.isMesh) return;
      const nom = o.material.name, hex = o.material.color.getHex();
      if (nom.startsWith('peinture')) o.material = mat('p' + id, () => new THREE.MeshPhongMaterial({ color: COLOR[id], shininess: 60, specular: 0x2a2a2a }));
      else if (nom.startsWith('flamme') || nom === 'phare') o.material = mat('b' + hex, () => new THREE.MeshBasicMaterial({ color: hex }));
      else if (GYROS[nom]) {
        o.material = mat(nom, () => new THREE.MeshBasicMaterial({ color: GYROS[nom].on }));
        o.userData.gyro = nom;
      } else o.material = mat('h' + hex, () => new THREE.MeshPhongMaterial({ color: hex, shininess: 70, specular: 0x333333 }));
    });
    if (ORNEMENTS[id]) shrinkOrnaments(t, ORNEMENTS[id]);
    themes.set(id, t);
  }
  return themes;
}

/** Îlots de triangles (sommets soudés par position) d'un maillage, en repère du kart. */
function islands(geo, matrice) {
  const pos = geo.attributes.position, n = pos.count;
  const parent = new Int32Array(n).map((_, i) => i);
  const root = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const join = (a, b) => {
    a = root(a);
    b = root(b);
    if (a !== b) parent[a] = b;
  };
  const seen = new Map();
  for (let i = 0; i < n; i++) {
    const key = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
    if (seen.has(key)) join(i, seen.get(key));
    else seen.set(key, i);
  }
  const idx = geo.index, nTri = idx ? idx.count : n;
  for (let k = 0; k < nTri; k += 3) {
    const a = idx ? idx.getX(k) : k;
    join(a, idx ? idx.getX(k + 1) : k + 1);
    join(a, idx ? idx.getX(k + 2) : k + 2);
  }
  const groups = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const r = root(i);
    if (!groups.has(r)) groups.set(r, { verts: [], box: new THREE.Box3() });
    const g = groups.get(r);
    g.verts.push(i);
    g.box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(matrice));
  }
  return [...groups.values()];
}

function shrinkOrnaments(theme, { haut, mini, parIlot = false }) {
  theme.updateWorldMatrix(true, true);
  const picked = [], box = new THREE.Box3();
  theme.traverse((o) => {
    if (!o.isMesh || o.name.startsWith('anim_') || o.parent?.name.startsWith('anim_')) return;
    const m = o.matrixWorld.clone();
    for (const il of islands(o.geometry, m)) {
      const b = il.box;
      if (b.min.z > 0.2 && b.min.x > -0.7 && b.max.x < 0.7 && b.max.y > haut) {
        picked.push({ o, m, verts: il.verts, box: b });
        box.union(b);
      }
    }
  });
  if (!picked.length) return;
  let s = Math.max(mini, Math.min(1, (haut - box.min.y) / (box.max.y - box.min.y)));
  const pivot = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
  const v = new THREE.Vector3();
  for (const { o, m, verts, box: bi } of picked) {
    if (parIlot) {
      s = Math.max(mini, Math.min(1, (haut - bi.min.y) / (bi.max.y - bi.min.y)));
      pivot.set((bi.min.x + bi.max.x) / 2, bi.min.y, (bi.min.z + bi.max.z) / 2);
    }
    const inv = m.clone().invert(), pos = o.geometry.attributes.position;
    for (const i of verts) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m).sub(pivot).multiplyScalar(s).add(pivot).applyMatrix4(inv);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
    o.geometry.computeBoundingSphere();
    o.geometry.computeBoundingBox();
  }
}

/** Branche une animation (heure animT) sur les maillages d'un nœud. */
function animate(node, f) {
  node.traverse((o) => { if (o.isMesh) o.onBeforeRender = () => f(animT); });
}

function addTheme(parent, assets, type) {
  const model = assets.themes.get(type);
  if (!model) return;
  const t = model.clone(true);
  const phase = fxRng.range(0, 10);
  t.traverse((o) => {
    if (!o.userData.gyro) return;
    const g = GYROS[o.userData.gyro];
    o.onBeforeRender = () => o.material.color.copy(Math.floor(animT * 4 + g.phase) % 2 === 0 ? g.on : g.off);
  });
  for (const o of t.children) {
    const k = fxRng.range(0, 10);
    if (o.name.startsWith('anim_flamme')) {
      const s0 = o.scale.y;
      animate(o, (h) => { o.scale.y = s0 * (0.85 + 0.2 * Math.sin(h * 31 + k) + 0.1 * Math.sin(h * 53 + k * 2)); });
    } else if (o.name.startsWith('anim_queue')) {
      animate(o, (h) => { o.rotation.y = Math.sin(h * 4 + phase) * 0.22; });
    } else if (o.name.startsWith('anim_bulle')) {
      const y0 = o.position.y;
      animate(o, (h) => { o.position.y = y0 + Math.sin(h * 2.2 + k) * 0.07; });
    }
  }
  parent.add(t);
}

/**
 * Kart complet : group (position, direction, écrasement), wheels.front / wheels.rear (rotation.x = roule,
 * rotation.y des avant = braquage), steer (volant qui tourne), pilot.orient(camera, yaw).
 */
export function buildKart(assets, type, piloteId) {
  const group = new THREE.Group();
  const m = assets.scene.clone(true);
  const wheels = { front: [], rear: [] };
  m.traverse((o) => {
    if (o.isMesh && o.userData.peinture) o.material = assets.peintures.get(type);
    if (!/^roue_/.test(o.name)) return;
    o.rotation.order = 'YXZ'; // braquage puis roule
    (o.name.startsWith('roue_av') ? wheels.front : wheels.rear).push(o);
  });
  addTheme(m, assets, type);
  group.add(m);

  const seat = new THREE.Group();
  seat.position.set(...SIEGE);
  group.add(seat);
  // volant commun, haut penché vers l'avant, posé dans les poings du dessin
  const column = new THREE.Group();
  column.position.set(0, POINGS.y, POINGS.z);
  column.rotation.x = THREE.MathUtils.degToRad(32);
  const v = assets.volant.clone(true);
  column.add(v);
  seat.add(column);
  const steer = v.getObjectByName('volant');

  // pilote
  const mats = assets.pilotes.get(piloteId);
  const panel = new THREE.Mesh(geoPilote, mats.dos);
  panel.position.y = BAS;
  const hands = new THREE.Mesh(geoPilote, mats.mains);
  hands.visible = false;
  panel.add(hands);
  seat.add(panel);

  const pilot = {
    /** Vue de face ou de dos selon la caméra ; poings recopiés devant le volant vus de face. */
    orient(camera, yaw, suivi = SUIVI) {
      panel.getWorldPosition(tmpV);
      const toCam = Math.atan2(camera.position.x - tmpV.x, camera.position.z - tmpV.z);
      const delta = wrap(toCam - yaw);
      const front = Math.cos(delta) > 0;
      const base = front ? 0 : Math.PI;
      panel.rotation.y = base + wrap(delta - base) * suivi;
      panel.material = front ? mats.face : mats.dos;
      hands.visible = false;
      if (!front) return;
      panel.updateMatrixWorld();
      panel.worldToLocal(tmpV.copy(camera.position));
      if (tmpV.z < AVANCE_MAINS * 1.5) return;
      // même image à l'écran, mais avancée devant l'anneau du volant
      const k = 1 - AVANCE_MAINS / tmpV.z;
      hands.position.copy(tmpV).multiplyScalar(1 - k);
      hands.scale.setScalar(k);
      hands.visible = true;
    },
  };
  return { group, wheels, steer, pilot, rayon: assets.rayons.get('roue_arg') ?? 0.35 };
}
