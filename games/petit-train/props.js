// Objets 3D de quai (Poly Haven, CC0) : banc, lampadaire, poubelle, horloge, buisson.
// Chaque modèle est découpé en pièces (géométrie + matériau) normalisées : posé au sol, hauteur voulue.
// Toutes les copies d'un modèle = 1 InstancedMesh par pièce (peu de draw calls).
import { THREE, createGLTFLoader } from '@kit/three.js';

const asset = (f) => new URL(`./assets/${f}`, import.meta.url).href;

// nom → [fichier, hauteur (m), filtre de nœuds]
const MODELES = {
  banc: ['banc.glb', 0.85],
  lampadaire: ['lampadaire.glb', 1.0],
  poubelle: ['poubelle.glb', 0.95, (n) => n === 'metal_trash_can' || n === 'metal_trash_can_lid'],
  horloge: ['horloge.glb', 0.7, (n) => !/hand/.test(n)],
  buisson: ['buisson.glb', 1.6],
};

export async function loadProps() {
  const loader = createGLTFLoader();
  const out = {};
  await Promise.all(Object.entries(MODELES).map(async ([nom, [fichier, hauteur, filtre]]) => {
    const gltf = await loader.loadAsync(asset(fichier));
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    const keep = [];
    for (const top of root.children) {
      if (filtre && !filtre(top.name)) continue;
      top.traverse((o) => { if (o.isMesh) keep.push(o); });
    }
    const box = new THREE.Box3();
    for (const o of keep) box.expandByObject(o);
    const c = box.getCenter(new THREE.Vector3());
    const k = hauteur / Math.max(0.001, box.max.y - box.min.y);
    const pieces = keep.map((o) => {
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      g.translate(-c.x, -box.min.y, -c.z).scale(k, k, k);
      const m = o.material;
      if (m.map) m.map.anisotropy = 4;
      // pas de transmission (verre physique) : elle obligerait three.js à rendre toute la scène deux fois
      if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = 0.35; m.depthWrite = false; }
      else if (m.alphaTest > 0 || m.transparent) { m.side = THREE.DoubleSide; m.alphaTest = Math.max(m.alphaTest, 0.4); m.transparent = false; }
      return { geo: g, mat: m };
    });
    out[nom] = { pieces, scale: k, center: c, minY: box.min.y, hands: root.children.filter((n) => /hand/.test(n.name)) };
  }));
  return out;
}

// Ensemble d'instances d'un modèle (capacité fixe) ; set(list de Matrix4)
export function propSet(scene, model, capacity, { shadow = true } = {}) {
  const meshes = model.pieces.map(({ geo, mat }) => {
    const im = new THREE.InstancedMesh(geo, mat, capacity);
    im.count = 0;
    im.castShadow = shadow;
    im.receiveShadow = true;
    im.frustumCulled = false;
    scene.add(im);
    return im;
  });
  return {
    set(mats, n) {
      for (const im of meshes) {
        for (let i = 0; i < n; i++) im.setMatrixAt(i, mats[i]);
        im.count = n;
        im.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
