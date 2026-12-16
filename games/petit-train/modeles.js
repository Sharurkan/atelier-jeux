// Modèles fabriqués avec Blender (scripts dans blender/) : une géométrie par nom + un matériau par famille.
// Chaque famille partage un atlas de 3 images : couleur (ombres douces et saleté cuites), relief, rugosité / métal.
import { THREE, createGLTFLoader } from '@kit/three.js';
import { loadFacades } from './facades.js';

const FICHIERS = import.meta.glob(['./assets/{blaton,cabine,gares,monuments,tournai,train}*.{glb,webp}'], { eager: true, query: '?url', import: 'default' });
const url = (f) => FICHIERS[`./assets/${f}`];

// Attributs compressés (entiers) → flottants, pour pouvoir transformer et fusionner les géométries
function flottants(mesh) {
  const g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv']) {
    const a = mesh.geometry.attributes[k];
    const n = a.itemSize;
    const out = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) out[i * n + c] = a.getComponent(i, c);
    g.setAttribute(k, new THREE.BufferAttribute(out, n));
  }
  g.setIndex(mesh.geometry.index);
  return g.applyMatrix4(mesh.matrixWorld);
}

// low (tablette) : pas de carte de relief pour les décors, seulement pour la cabine
export async function loadModeles({ low = false, sens = 'aller' } = {}) {
  const loader = createGLTFLoader();
  const tl = new THREE.TextureLoader();
  const image = async (f, srgb) => {
    const t = await tl.loadAsync(url(f));
    t.flipY = false; // UV du format glTF
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = low ? 4 : 8;
    return t;
  };
  const out = {};
  // maisons : pile de matières, et type, rue, jardin de chaque bâtiment (outils/batiments.mjs)
  // adresse en gabarit, jamais « a ? 'x' : 'y' » : sinon le fichier manque dans la version construite
  const infos = new URL(`./assets/batiments${sens === 'retour' ? '-retour' : ''}.bin`, import.meta.url);
  const toits = new URL(`./assets/toits${sens === 'retour' ? '-retour' : ''}.bin`, import.meta.url);
  const prendre = (u) => fetch(u).then((r) => r.arrayBuffer());
  [out.facades, out.infos, out.toits] = await Promise.all([loadFacades({ low }), prendre(infos).then((b) => new Uint8Array(b)), prendre(toits).then((b) => new Uint16Array(b))]);
  await Promise.all(['blaton', 'cabine', 'gares', 'monuments', 'tournai', 'train'].map(async (nom) => {
    const relief = !low || nom === 'cabine';
    const [gltf, map, normalMap, arm] = await Promise.all([
      loader.loadAsync(url(nom + '.glb')),
      image(nom + '-couleur.webp', true),
      relief ? image(nom + '-normale.webp') : null,
      image(nom + '-arm.webp'),
    ]);
    const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: arm, metalnessMap: arm, roughness: 1, metalness: 1 });
    if (normalMap) mat.normalScale.set(1, -1); // UV glTF retournés : axe vert inversé
    const geo = {};
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      let n = o;
      while (n.parent && n.parent !== gltf.scene) n = n.parent;
      geo[n.name] = flottants(o);
    });
    out[nom] = { geo, mat };
  }));
  return out;
}
