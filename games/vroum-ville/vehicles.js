// Les véhicules : réglages de conduite + modèles 3D en formes simples (avant = +z, sol = y 0).
import { THREE, createGLTFLoader } from '@kit/three.js';
import { FICHES, construireSport } from './sport.js';
import { habiller, vernir } from './carrosserie.js';

// Modèles réalistes (Sketchfab CC-BY, voir assets/CREDITS.txt), préparés dans Blender :
// avant = +z, posés au sol, taille réelle. Si un fichier manque, la forme simple en code est utilisée.
const REAL_IDS = ['pompier', 'poubelle', 'f1', 'sportive', 'supercar', 'camion', 'train', 'wagon'];
// Voitures de sport détaillées (outils/pack_sport.*) : [couleur, métallisé]. <id>.glb : complète ; <id>-t.glb : allégée pour la tablette.
const PEINTURES = {
  retro: ['#a9afb5', 0.6], spider: ['#b3060c', 0.25], taureau: ['#4aa80a', 0.35], gt: ['#0c3a29', 0.5], suv: ['#f0b800', 0.25], legende: ['#f2ae00', 0.1], muscle: ['#d2500f', 0.2],
  turbo: ['#8b9299', 0.65], berlinette: ['#9c0508', 0.3], papaye: ['#e8590a', 0.2], hyper: ['#0b4fb8', 0.45],
  moto: ['#a80509', 0.2], cross: ['#0d4fc0', 0.1], police: ['#ffffff', 0], tracteur: ['#ffffff', 0], // police et tracteur : couleurs dans leur texture
};
export async function loadRealModels({ low = false } = {}) {
  const loader = createGLTFLoader();
  const out = {};
  const vernis = new Map(); // un seul matériau verni par matériau d'origine
  const verni = (m) => vernis.get(m) ?? vernis.set(m, vernir(m, low)).get(m);
  const sport = async (id) => {
    const nom = low ? `${id}-t` : id;
    try {
      out[id] = habiller((await loader.loadAsync(new URL(`./assets/${nom}.glb`, import.meta.url).href)).scene, ...PEINTURES[id], low);
    } catch (e) {
      console.warn(`Voiture ${nom} non chargée : version dessinée utilisée`, e);
    }
  };
  await Promise.all([...Object.keys(PEINTURES).map(sport), ...REAL_IDS.map(async (id) => {
    try {
      const g = await loader.loadAsync(new URL(`./assets/${id}.glb`, import.meta.url).href);
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        o.material = Array.isArray(o.material) ? o.material.map(verni) : verni(o.material);
        // le ciel se reflète dessus : on garde le vrai métal, sans aller jusqu'au miroir
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = 0.45; } // vitre simple : le vrai verre fait dessiner toute la ville deux fois
          if ('metalness' in m) {
            m.metalness = Math.min(m.metalness, 0.85);
            m.roughness = Math.max(m.roughness, 0.14);
          }
        }
      });
      out[id] = g.scene;
    } catch (e) {
      console.warn(`Modèle ${id} non chargé : forme simple utilisée`, e);
    }
  })]);
  // tailles de collision tirées des modèles (les motos gardent une largeur fine)
  const size = new THREE.Vector3();
  for (const v of VEHICLES) {
    if (!out[v.id]) continue;
    new THREE.Box3().setFromObject(out[v.id]).getSize(size);
    v.len = +size.z.toFixed(2);
    if (!v.moto && !PEINTURES[v.id]) v.width = +size.x.toFixed(2);
  }
  return out;
}

// maxSpeed m/s : vitesse en ville, celle des missions. top m/s (km/h / 3,6) : la vraie vitesse de pointe,
// atteinte seulement quand la route est libre et droite devant (voir vitesseLibre dans main.js). accel m/s², turn rad/s, offroad 0..1 (1 = aussi rapide dans l'herbe), len/width (collisions)
export const VEHICLES = [
  { id: 'pompier', name: 'Camion de pompiers', mission: 'feu', maxSpeed: 20, top: 30.6, accel: 9, turn: 1.7, offroad: 0.6, len: 6.4, width: 2.4, action: 'Eau' },
  { id: 'police', name: 'Voiture de police', mission: 'poursuite', maxSpeed: 28, top: 64, accel: 14, turn: 2.3, offroad: 0.5, len: 4.6, width: 1.9, action: 'Sirène' },
  { id: 'poubelle', name: 'Camion poubelle', mission: 'poubelles', maxSpeed: 17, top: 25, accel: 7, turn: 1.7, offroad: 0.6, len: 6.6, width: 2.4, action: 'Klaxon' },
  { id: 'tracteur', name: 'Tracteur', mission: 'moisson', maxSpeed: 12, top: 12.5, accel: 7, turn: 2.0, offroad: 1, len: 3.8, width: 2.6, action: 'Klaxon' },
  { id: 'f1', name: 'Bolide F1', mission: 'course', maxSpeed: 36, top: 100, accel: 19, turn: 2.3, offroad: 0.3, len: 5.4, width: 2.0, action: 'Klaxon' },
  { id: 'sportive', name: 'Sportive', mission: 'course', maxSpeed: 31, top: 86.2, accel: 15, turn: 2.4, offroad: 0.45, len: 4.4, width: 1.9, action: 'Klaxon' },
  { id: 'supercar', name: 'Supercar', mission: 'course', maxSpeed: 34, top: 97.3, accel: 18, turn: 2.2, offroad: 0.4, len: 4.6, width: 2.1, action: 'Klaxon' },
  // voitures de sport : modèles détaillés (PEINTURES) ou dessinées par le code (sport.js) ; noms génériques, ni marque ni logo
  { id: 'turbo', name: 'Turbo argentée', mission: 'course', maxSpeed: 31, top: 91.7, accel: 17, turn: 2.4, offroad: 0.45, len: 4.52, width: 1.9, action: 'Klaxon' },
  { id: 'retro', name: 'Sportive rétro', mission: 'course', maxSpeed: 28, top: 66.7, accel: 13, turn: 2.4, offroad: 0.45, len: 4.16, width: 1.7, action: 'Klaxon' },
  { id: 'berlinette', name: 'Berlinette rouge', mission: 'course', maxSpeed: 33, top: 94.4, accel: 18, turn: 2.3, offroad: 0.4, len: 4.58, width: 1.96, action: 'Klaxon' },
  { id: 'spider', name: 'Spider rouge', mission: 'course', maxSpeed: 32, top: 90.3, accel: 17, turn: 2.3, offroad: 0.4, len: 4.54, width: 1.94, action: 'Klaxon' },
  { id: 'taureau', name: 'Flèche verte', mission: 'course', maxSpeed: 33, top: 90.3, accel: 18, turn: 2.3, offroad: 0.4, len: 4.5, width: 1.96, action: 'Klaxon' },
  { id: 'papaye', name: 'Fusée orange', mission: 'course', maxSpeed: 33, top: 95.8, accel: 18, turn: 2.4, offroad: 0.4, len: 4.56, width: 1.96, action: 'Klaxon' },
  { id: 'hyper', name: 'Hyper bleue', mission: 'course', maxSpeed: 35, top: 116.7, accel: 20, turn: 2.2, offroad: 0.35, len: 4.54, width: 2.04, action: 'Klaxon' },
  { id: 'gt', name: 'Grand tourisme', mission: 'course', maxSpeed: 31, top: 87.5, accel: 16, turn: 2.2, offroad: 0.45, len: 4.74, width: 1.94, action: 'Klaxon' },
  { id: 'muscle', name: 'Grosse américaine', mission: 'course', maxSpeed: 30, top: 69.4, accel: 15, turn: 2.1, offroad: 0.45, len: 4.8, width: 1.92, action: 'Klaxon' },
  { id: 'suv', name: 'Tout-terrain sport', mission: 'course', maxSpeed: 29, top: 84.7, accel: 15, turn: 2.1, offroad: 0.8, len: 5.04, width: 2.0, action: 'Klaxon' },
  { id: 'legende', name: 'Légende jaune', mission: 'course', maxSpeed: 31, top: 81.9, accel: 16, turn: 2.2, offroad: 0.4, len: 4.2, width: 1.95, action: 'Klaxon' },
  { id: 'cross', name: 'Moto cross', mission: 'sauts', maxSpeed: 24, top: 36.2, accel: 15, turn: 2.8, offroad: 1, len: 2.0, width: 0.9, action: 'Klaxon', moto: true },
  { id: 'moto', name: 'Moto de course', mission: 'course', maxSpeed: 34, top: 83.4, accel: 17, turn: 2.5, offroad: 0.35, len: 2.1, width: 0.9, action: 'Klaxon', moto: true },
  { id: 'camion', name: 'Camion', mission: 'livraison', maxSpeed: 19, top: 25, accel: 7, turn: 1.6, offroad: 0.6, len: 6.6, width: 2.5, action: 'Klaxon' },
  { id: 'train', name: 'Train', mission: 'gare', maxSpeed: 22, top: 33.4, accel: 4.5, turn: 0, offroad: 1, len: 6.2, width: 2.4, action: 'Sifflet', rail: true },
];
export const VEHICLE = Object.fromEntries(VEHICLES.map((v) => [v.id, v]));

export function createModels(C, flat = true, real = {}) {
  const mats = new Map();
  const M = (color, extra) => {
    const key = color + (extra ? JSON.stringify(extra) : '');
    if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, flatShading: flat, roughness: 0.55, metalness: 0.05, ...extra }));
    return mats.get(key);
  };
  const glass = () => M(C.glass, { roughness: 0.15, metalness: 0.3 });
  const geoCache = new Map();
  const boxGeo = (w, h, d) => {
    const k = `b${w},${h},${d}`;
    if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
    return geoCache.get(k);
  };

  // ----- petites briques -----
  function make() {
    const root = new THREE.Group(); // position + cap
    const body = new THREE.Group(); // rebond, inclinaison
    root.add(body);
    return { root, body, wheels: [], steer: [], lights: [], extra: {} };
  }
  function box(parent, w, h, d, color, x, y, z, rx = 0) {
    const m = new THREE.Mesh(boxGeo(w, h, d), typeof color === 'string' ? M(color) : color);
    m.position.set(x, y, z);
    m.rotation.x = rx;
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  function cyl(parent, r, h, color, x, y, z, axis = 'y', seg = 12) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), typeof color === 'string' ? M(color) : color);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  function ball(parent, r, color, x, y, z) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), typeof color === 'string' ? M(color) : color);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  function wheel(v, r, w, x, z, { rim = C.rim, front = false, knobby = false } = {}) {
    const steer = new THREE.Group();
    steer.position.set(x, r, z);
    const spin = new THREE.Group();
    steer.add(spin);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, knobby ? 10 : 16), M(C.tire));
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spin.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 8), M(rim));
    hub.rotation.z = Math.PI / 2;
    spin.add(hub);
    if (knobby) {
      for (let i = 0; i < 8; i++) {
        const k = new THREE.Mesh(boxGeo(w * 1.05, 0.08, 0.12), M(C.tire));
        const a = (i / 8) * Math.PI * 2;
        k.position.set(0, Math.cos(a) * r, Math.sin(a) * r);
        k.rotation.x = -a;
        spin.add(k);
      }
    }
    v.body.add(steer);
    v.wheels.push({ obj: spin, r });
    if (front) v.steer.push(steer);
    return steer;
  }
  // Profil de côté (points [z, y]) extrudé sur la largeur w, centré en x.
  function profile(parent, pts, w, color, bevel = 0.08) {
    const s = new THREE.Shape();
    pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.05, w - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
    g.rotateY(-Math.PI / 2);
    g.translate(w / 2 - bevel, 0, 0);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, typeof color === 'string' ? M(color) : color);
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  function lamp(v, color, x, y, z, r = 0.12) {
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.3 });
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6), mat);
    m.position.set(x, y, z);
    v.body.add(m);
    return mat;
  }
  function headlights(v, z, y, x) {
    lamp(v, C.light, -x, y, z);
    lamp(v, C.light, x, y, z);
  }
  function rider(v, color, helmet, { y = 1.0, z = -0.1, tuck = 0.5 } = {}) {
    const g = new THREE.Group();
    g.position.set(0, y, z);
    g.rotation.x = tuck;
    box(g, 0.42, 0.62, 0.28, color, 0, 0.35, 0);
    ball(g, 0.22, helmet, 0, 0.85, 0.05);
    box(g, 0.3, 0.1, 0.12, C.glass, 0, 0.85, 0.22);
    for (const sx of [-0.28, 0.28]) {
      const arm = box(g, 0.12, 0.12, 0.55, color, sx, 0.5, 0.3);
      arm.rotation.x = 0.6;
    }
    v.body.add(g);
    for (const sx of [-0.18, 0.18]) box(v.body, 0.14, 0.5, 0.14, C.black, sx, y - 0.1, z + 0.15, -0.4);
    return g;
  }
  function driver(v, x, y, z, shirt = C.blue, hat = null) {
    box(v.body, 0.42, 0.42, 0.3, shirt, x, y, z);
    ball(v.body, 0.19, C.skin, x, y + 0.36, z);
    if (hat) box(v.body, 0.36, 0.1, 0.4, hat, x, y + 0.53, z + 0.04);
  }

  // ----- modèles -----
  const B = {
    tracteur() {
      const v = make();
      const b = v.body;
      box(b, 1.1, 0.6, 3.0, C.green, 0, 0.95, 0.2);
      box(b, 1.0, 0.75, 1.5, C.green, 0, 1.45, 1.0);
      box(b, 0.85, 0.55, 0.06, C.black, 0, 1.4, 1.78);
      headlights(v, 1.8, 1.55, 0.32);
      box(b, 1.6, 0.3, 1.5, C.green, 0, 1.35, -0.55);
      for (const [x, z] of [[-0.72, -1.25], [0.72, -1.25], [-0.72, 0.15], [0.72, 0.15]]) box(b, 0.09, 1.45, 0.09, C.black, x, 2.2, z);
      box(b, 1.75, 0.14, 1.7, C.green, 0, 2.95, -0.55);
      box(b, 1.4, 1.3, 1.3, M(C.glass, { transparent: true, opacity: 0.45, roughness: 0.1 }), 0, 2.2, -0.55).castShadow = false;
      driver(v, 0, 1.75, -0.65, C.blue, C.red);
      cyl(b, 0.07, 1.1, C.black, 0.35, 2.15, 1.35);
      for (const sx of [-1, 1]) box(b, 0.62, 0.1, 1.5, C.green, sx * 1.02, 1.82, -0.6);
      wheel(v, 0.88, 0.58, -1.02, -0.6, { rim: C.yellow, knobby: true });
      wheel(v, 0.88, 0.58, 1.02, -0.6, { rim: C.yellow, knobby: true });
      wheel(v, 0.46, 0.34, -0.76, 1.3, { rim: C.yellow, front: true });
      wheel(v, 0.46, 0.34, 0.76, 1.3, { rim: C.yellow, front: true });
      return v;
    },
    f1() {
      const v = make();
      const b = v.body;
      profile(b, [[-2.2, 0.2], [1.4, 0.2], [2.6, 0.28], [2.6, 0.42], [1.2, 0.6], [0.6, 0.75], [-0.6, 0.85], [-1.6, 0.95], [-2.2, 0.6]], 0.85, C.red, 0.05);
      box(b, 1.7, 0.42, 1.7, C.red, 0, 0.42, -0.35);
      box(b, 2.1, 0.06, 0.55, C.red, 0, 0.18, 2.55);
      for (const sx of [-1.02, 1.02]) box(b, 0.05, 0.3, 0.6, C.white, sx, 0.28, 2.55);
      box(b, 1.7, 0.08, 0.55, C.red, 0, 1.2, -2.1);
      box(b, 1.7, 0.05, 0.3, C.white, 0, 1.05, -2.15);
      for (const sx of [-0.85, 0.85]) box(b, 0.06, 0.65, 0.65, C.black, sx, 0.95, -2.1);
      box(b, 0.5, 0.06, 0.9, C.black, 0, 0.8, 0.25);
      ball(b, 0.24, C.yellow, 0, 0.92, 0.15);
      box(b, 0.32, 0.08, 0.1, C.glass, 0, 0.94, 0.38);
      box(b, 0.6, 0.06, 0.06, C.black, 0, 1.12, 0.3);
      box(b, 0.9, 0.04, 0.4, C.white, 0, 0.47, 1.6);
      wheel(v, 0.38, 0.42, -0.98, 1.55, { rim: C.grey, front: true });
      wheel(v, 0.38, 0.42, 0.98, 1.55, { rim: C.grey, front: true });
      wheel(v, 0.42, 0.52, -1.0, -1.45, { rim: C.grey });
      wheel(v, 0.42, 0.52, 1.0, -1.45, { rim: C.grey });
      return v;
    },
    sportive() {
      const v = make();
      const b = v.body;
      profile(b, [[-2.1, 0.32], [2.1, 0.32], [2.18, 0.58], [1.95, 0.78], [0.65, 0.88], [0.0, 1.26], [-0.85, 1.32], [-1.9, 0.9], [-2.18, 0.66]], 1.78, C.blue, 0.14);
      profile(b, [[0.5, 0.9], [0.02, 1.2], [-0.82, 1.25], [-1.65, 0.92]], 1.82, glass(), 0.03);
      headlights(v, 2.08, 0.7, 0.62);
      for (const sx of [-0.6, 0.6]) box(b, 0.42, 0.1, 0.06, C.red, sx, 0.72, -2.34);
      box(b, 1.5, 0.14, 0.1, C.black, 0, 0.42, 2.2);
      wheel(v, 0.36, 0.3, -0.86, 1.32, { rim: C.grey, front: true });
      wheel(v, 0.36, 0.3, 0.86, 1.32, { rim: C.grey, front: true });
      wheel(v, 0.38, 0.34, -0.86, -1.32, { rim: C.grey });
      wheel(v, 0.38, 0.34, 0.86, -1.32, { rim: C.grey });
      return v;
    },
    supercar() {
      const v = make();
      const b = v.body;
      profile(b, [[-2.2, 0.3], [2.3, 0.3], [2.36, 0.46], [1.0, 0.72], [0.1, 1.08], [-0.9, 1.1], [-2.0, 0.85], [-2.26, 0.74]], 2.0, C.yellow, 0.04);
      profile(b, [[0.1, 1.02], [-0.85, 1.04], [-1.5, 0.92], [0.85, 0.74]], 2.04, glass(), 0.02);
      for (const sx of [-1.03, 1.03]) box(b, 0.04, 0.3, 0.9, C.black, sx, 0.62, -0.75);
      box(b, 1.6, 0.06, 0.4, C.black, 0, 1.02, -2.0);
      for (const sx of [-0.6, 0.6]) box(b, 0.12, 0.2, 0.06, C.black, sx, 0.9, -1.95);
      for (const sx of [-0.7, 0.7]) {
        const l = box(b, 0.45, 0.07, 0.2, M(C.light, { emissive: C.light, emissiveIntensity: 0.3 }), sx, 0.55, 2.2);
        l.rotation.x = -0.3;
      }
      box(b, 1.4, 0.08, 0.06, C.red, 0, 0.72, -2.27);
      wheel(v, 0.38, 0.32, -0.96, 1.4, { rim: C.black, front: true });
      wheel(v, 0.38, 0.32, 0.96, 1.4, { rim: C.black, front: true });
      wheel(v, 0.4, 0.4, -0.96, -1.38, { rim: C.black });
      wheel(v, 0.4, 0.4, 0.96, -1.38, { rim: C.black });
      return v;
    },
    cross() {
      const v = make();
      const b = v.body;
      box(b, 0.36, 0.3, 0.62, C.orange, 0, 1.02, 0.22);
      box(b, 0.3, 0.12, 0.95, C.black, 0, 1.08, -0.38);
      box(b, 0.32, 0.36, 0.42, C.grey, 0, 0.62, 0.0);
      box(b, 0.12, 0.12, 1.3, C.grey, 0, 0.75, -0.25, -0.35);
      box(b, 0.22, 0.06, 0.55, C.orange, 0, 1.0, 0.98, 0.25);
      box(b, 0.24, 0.06, 0.7, C.orange, 0, 1.12, -0.98, -0.3);
      for (const sx of [-0.1, 0.1]) box(b, 0.06, 0.8, 0.06, C.grey, sx, 0.85, 0.72, 0.35);
      box(b, 0.85, 0.05, 0.05, C.black, 0, 1.35, 0.55);
      box(b, 0.3, 0.26, 0.04, C.white, 0, 1.2, 0.85);
      v.extra.rider = rider(v, C.blue, C.yellow, { y: 1.08, z: -0.25, tuck: 0.35 });
      wheel(v, 0.44, 0.16, 0, 0.78, { rim: C.grey, front: true, knobby: true });
      wheel(v, 0.44, 0.2, 0, -0.75, { rim: C.grey, knobby: true });
      return v;
    },
    moto() {
      const v = make();
      const b = v.body;
      profile(b, [[-0.95, 0.45], [0.85, 0.4], [1.02, 0.68], [0.75, 1.0], [0.35, 0.98], [-0.15, 0.85], [-0.85, 0.98], [-1.02, 0.8]], 0.52, C.red, 0.08);
      box(b, 0.55, 0.1, 1.1, C.white, 0, 0.66, 0.15);
      profile(b, [[0.72, 0.98], [0.32, 1.18], [0.38, 0.98]], 0.4, glass(), 0.02);
      lamp(v, C.light, 0, 0.82, 1.03, 0.1);
      v.extra.rider = rider(v, C.white, C.red, { y: 0.92, z: -0.25, tuck: 0.95 });
      wheel(v, 0.34, 0.2, 0, 0.72, { rim: C.grey, front: true });
      wheel(v, 0.35, 0.26, 0, -0.72, { rim: C.grey });
      return v;
    },
    camion() {
      const v = make();
      const b = v.body;
      box(b, 1.9, 0.45, 6.2, C.black, 0, 0.8, 0);
      box(b, 2.3, 1.9, 1.8, C.blue, 0, 1.85, 2.2);
      box(b, 2.0, 0.85, 0.05, glass(), 0, 2.3, 3.11);
      for (const sx of [-1.16, 1.16]) box(b, 0.04, 0.7, 1.0, glass(), sx, 2.3, 2.3);
      box(b, 2.32, 0.3, 0.2, C.grey, 0, 0.95, 3.15);
      headlights(v, 3.15, 1.3, 0.85);
      box(b, 2.5, 2.6, 4.2, C.white, 0, 2.35, -0.95);
      for (const sx of [-1.26, 1.26]) box(b, 0.03, 0.4, 4.0, C.blue, sx, 2.0, -0.95);
      wheel(v, 0.52, 0.45, -1.02, 2.15, { front: true });
      wheel(v, 0.52, 0.45, 1.02, 2.15, { front: true });
      for (const z of [-1.0, -2.25]) {
        wheel(v, 0.52, 0.5, -1.02, z);
        wheel(v, 0.52, 0.5, 1.02, z);
      }
      return v;
    },
    poubelle() {
      const v = make();
      const b = v.body;
      box(b, 1.9, 0.45, 6.2, C.black, 0, 0.8, 0);
      box(b, 2.3, 1.9, 1.7, C.green, 0, 1.85, 2.3);
      box(b, 2.0, 0.85, 0.05, glass(), 0, 2.3, 3.16);
      box(b, 2.32, 0.3, 0.2, C.grey, 0, 0.95, 3.2);
      headlights(v, 3.2, 1.3, 0.85);
      box(b, 2.4, 2.2, 3.7, C.green, 0, 2.15, -0.6);
      cyl(b, 1.2, 3.7, C.green, 0, 3.2, -0.6, 'z', 16).scale.set(1, 1, 0.45);
      box(b, 2.3, 1.9, 1.0, C.greenDark, 0, 1.95, -2.9);
      box(b, 1.8, 0.7, 0.05, C.black, 0, 1.6, -3.42);
      for (const sx of [-1.21, 1.21]) {
        box(b, 0.03, 0.25, 3.6, C.orange, sx, 1.5, -0.6);
        box(b, 0.03, 0.25, 3.6, C.orange, sx, 2.2, -0.6);
      }
      v.lights.push(lamp(v, C.orange, 0, 2.95, 2.3, 0.18));
      wheel(v, 0.52, 0.45, -1.02, 2.15, { front: true });
      wheel(v, 0.52, 0.45, 1.02, 2.15, { front: true });
      for (const z of [-1.0, -2.25]) {
        wheel(v, 0.52, 0.5, -1.02, z);
        wheel(v, 0.52, 0.5, 1.02, z);
      }
      return v;
    },
    pompier() {
      const v = make();
      const b = v.body;
      box(b, 1.9, 0.45, 6.0, C.black, 0, 0.8, 0);
      box(b, 2.35, 2.0, 2.0, C.red, 0, 1.9, 2.1);
      box(b, 2.05, 0.85, 0.05, glass(), 0, 2.4, 3.11);
      for (const sx of [-1.18, 1.18]) box(b, 0.04, 0.7, 1.1, glass(), sx, 2.4, 2.2);
      box(b, 2.37, 0.3, 0.2, C.grey, 0, 0.95, 3.15);
      headlights(v, 3.15, 1.3, 0.85);
      box(b, 2.45, 2.0, 4.0, C.red, 0, 1.95, -1.0);
      for (const sx of [-1.24, 1.24]) box(b, 0.03, 0.22, 4.0, C.white, sx, 1.4, -1.0);
      for (const sx of [-1.24, 1.24]) for (const z of [-2.2, -1.0, 0.2]) box(b, 0.03, 0.9, 1.0, C.grey, sx, 2.2, z);
      for (const sx of [-0.45, 0.45]) box(b, 0.08, 0.1, 5.4, C.grey, sx, 3.1, -0.4);
      for (let z = -2.9; z < 2.2; z += 0.55) box(b, 0.9, 0.06, 0.06, C.grey, 0, 3.1, z);
      const nozzle = cyl(b, 0.12, 1.0, C.grey, 0, 3.25, 2.2, 'z', 8);
      v.extra.nozzle = nozzle;
      v.lights.push(lamp(v, C.blue, -0.6, 3.0, 2.3, 0.17), lamp(v, C.blue, 0.6, 3.0, 2.3, 0.17));
      wheel(v, 0.52, 0.45, -1.02, 2.05, { front: true });
      wheel(v, 0.52, 0.45, 1.02, 2.05, { front: true });
      for (const z of [-1.0, -2.25]) {
        wheel(v, 0.52, 0.5, -1.02, z);
        wheel(v, 0.52, 0.5, 1.02, z);
      }
      return v;
    },
    police() {
      return sedan(C.white, C.blue, true);
    },
    voleur() {
      return sedan(C.purple, C.black, false);
    },
    train() {
      const v = make();
      const b = v.body;
      box(b, 2.1, 0.45, 6.2, C.black, 0, 0.85, 0);
      cyl(b, 0.95, 3.6, C.blue, 0, 2.0, 0.9, 'z', 16);
      for (const z of [-0.3, 0.9, 2.1]) cyl(b, 0.99, 0.12, C.yellow, 0, 2.0, z, 'z', 16);
      cyl(b, 0.95, 0.1, C.black, 0, 2.0, 2.72, 'z', 16);
      cyl(b, 0.3, 1.1, C.black, 0, 3.2, 2.2);
      cyl(b, 0.42, 0.2, C.black, 0, 3.8, 2.2);
      ball(b, 0.38, C.yellow, 0, 2.95, 0.9);
      box(b, 2.4, 2.4, 1.9, C.blue, 0, 2.25, -1.75);
      box(b, 2.7, 0.2, 2.3, C.black, 0, 3.55, -1.75);
      for (const sx of [-1.21, 1.21]) box(b, 0.04, 0.8, 0.9, glass(), sx, 2.7, -1.6);
      box(b, 2.2, 0.5, 0.6, C.red, 0, 0.7, 3.05, 0.5);
      lamp(v, C.light, 0, 2.4, 2.82, 0.22);
      driver(v, 0, 2.1, -1.7, C.blue, C.black);
      for (const z of [1.7, 0.35, -1.0]) {
        wheel(v, 0.62, 0.22, -1.08, z, { rim: C.red });
        wheel(v, 0.62, 0.22, 1.08, z, { rim: C.red });
      }
      box(b, 0.08, 0.1, 2.9, C.grey, -1.22, 0.62, 0.35);
      box(b, 0.08, 0.1, 2.9, C.grey, 1.22, 0.62, 0.35);
      return v;
    },
    wagon(color) {
      const v = make();
      const b = v.body;
      box(b, 2.1, 0.4, 5.4, C.black, 0, 0.8, 0);
      box(b, 2.4, 1.9, 5.0, color, 0, 1.95, 0);
      box(b, 2.6, 0.18, 5.3, C.red, 0, 3.0, 0);
      for (const sx of [-1.21, 1.21]) for (const z of [-1.6, 0, 1.6]) box(b, 0.04, 0.75, 1.1, glass(), sx, 2.3, z);
      v.extra.heads = [];
      for (const z of [-1.6, 0, 1.6]) {
        for (const sx of [-0.6, 0.6]) {
          const h = ball(b, 0.24, C.skin, sx, 2.25, z + sx * 0.3);
          h.visible = false;
          v.extra.heads.push(h);
        }
      }
      for (const z of [1.7, -1.7]) {
        wheel(v, 0.45, 0.22, -1.05, z);
        wheel(v, 0.45, 0.22, 1.05, z);
      }
      return v;
    },
  };

  function sedan(color, stripe, isPolice) {
    const v = make();
    const b = v.body;
    profile(b, [[-2.2, 0.35], [2.2, 0.35], [2.26, 0.72], [1.2, 0.86], [0.6, 0.92], [0.05, 1.45], [-1.2, 1.45], [-1.8, 0.96], [-2.26, 0.92]], 1.82, color, 0.1);
    profile(b, [[0.55, 0.95], [0.08, 1.4], [-1.15, 1.4], [-1.7, 0.98]], 1.86, glass(), 0.02);
    for (const sx of [-0.93, 0.93]) box(b, 0.03, 0.2, 3.6, stripe, sx, 0.68, 0);
    headlights(v, 2.22, 0.68, 0.62);
    for (const sx of [-0.62, 0.62]) box(b, 0.42, 0.14, 0.06, C.red, sx, 0.74, -2.38);
    if (isPolice) {
      box(b, 1.1, 0.12, 0.35, C.black, 0, 1.52, -0.55);
      v.lights.push(lamp(v, C.red, -0.32, 1.66, -0.55, 0.15), lamp(v, C.blue, 0.32, 1.66, -0.55, 0.15));
      box(b, 1.84, 0.04, 0.9, C.blue, 0, 1.47, -0.55).scale.set(0.98, 1, 1);
    } else {
      driver(v, -0.4, 0.95, -0.4, C.black, C.black);
    }
    wheel(v, 0.37, 0.3, -0.88, 1.4, { rim: C.grey, front: true });
    wheel(v, 0.37, 0.3, 0.88, 1.4, { rim: C.grey, front: true });
    wheel(v, 0.37, 0.3, -0.88, -1.4, { rim: C.grey });
    wheel(v, 0.37, 0.3, 0.88, -1.4, { rim: C.grey });
    return v;
  }

  // ----- modèles réalistes : le glb + gyrophares, lance, pilote selon le véhicule -----
  const ray = new THREE.Raycaster();
  const DOWN = new THREE.Vector3(0, -1, 0);
  const from = new THREE.Vector3();
  function realBuild(id) {
    const v = make();
    const m = real[id].clone(true);
    v.body.add(m);
    v.root.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
    const L = size.z;
    // hauteur du dessus du modèle en (x, z) : pour poser gyrophares, lance, pilote
    const top = (z, x = 0) => {
      ray.set(from.set(x, 20, z), DOWN);
      const hit = ray.intersectObject(m, true)[0];
      return hit ? hit.point.y : size.y;
    };
    v.extra.size = size;
    v.extra.cargoY = size.y + 0.9;
    // roues séparées dans le glb (wheel_F*, wheel_R*, origine sur l'axe) : elles tournent, celles de devant braquent
    const named = [];
    m.traverse((o) => { if (/^wheel_[FR]/.test(o.name)) named.push(o); });
    for (const w of named) {
      const r = new THREE.Box3().setFromObject(w).getSize(new THREE.Vector3()).y / 2;
      if (w.name[6] === 'F' && id !== 'train' && id !== 'wagon') {
        const steer = new THREE.Group();
        steer.position.copy(w.position);
        w.parent.add(steer);
        steer.add(w);
        w.position.set(0, 0, 0);
        v.steer.push(steer);
      }
      v.wheels.push({ obj: w, r: Math.max(0.1, r) });
    }
    if (id === 'police') {
      // au ras de la rampe d'origine
      const z = -0.3, y = 1.6;
      for (const [c, x] of [[C.red, -0.4], [C.blue, 0.4]]) { v.lights.push(lamp(v, c, x, y, z, 0.1)); v.body.children.at(-1).scale.set(1.7, 0.7, 1); }
    } else if (id === 'pompier') {
      const z = L / 2 - 2.05;
      v.lights.push(...[-0.6, 0.6].map((x) => lamp(v, C.blue, x, top(z, x) + 0.1, z, 0.14))); // posés sur la cabine, pas à la hauteur du canon
      const nz = L / 2 - 2.6;
      v.extra.nozzle = cyl(v.body, 0.1, 0.9, C.grey, 0, top(nz) + 0.25, nz, 'z', 8);
    } else if (id === 'poubelle') {
      const z = L / 2 - 0.9;
      v.lights.push(lamp(v, C.orange, 0, top(z) + 0.14, z, 0.17));
    } else if (id === 'camion') {
      v.extra.cargoY = top(-1) + 0.9;
    } else if (id === 'cross' || id === 'moto') {
      const y = top(-0.25);
      v.extra.rider = m.getObjectByName('pilote') ?? rider(v, id === 'cross' ? C.blue : C.white, id === 'cross' ? C.yellow : C.red, { y: y - 0.05, z: -0.3, tuck: id === 'moto' ? 0.95 : 0.35 });
    } else if (id === 'wagon') {
      v.extra.heads = [];
    }
    return v;
  }
  const realId = (id) => (id === 'voleur' ? 'sportive' : id);

  return { build: (id, ...a) => (real[realId(id)] ? realBuild(realId(id)) : FICHES[id] ? construireSport(id, make, real) : B[B[id] ? id : 'supercar'](...a)), M };
}
