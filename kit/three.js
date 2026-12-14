// Partie 3D du kit.
import * as THREE from 'three';

export { THREE };
export { createThree } from './three-setup.js';
export { createParticles3D } from './fx3d.js';
export { createFinish, loadLUT, FINISH_LOOKS } from './finish.js';
export { applyBaked, createBlobShadows } from './baked.js';

// Chargeur de modèles .glb qui sait lire la compression meshopt (npm run optimiser).
// À utiliser à la place de `new GLTFLoader()` dans les jeux.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
// ktx2 : createKTX2Loader(renderer) de '@kit/ktx2.js', pour les modèles passés par --ktx2.
export function createGLTFLoader(manager, { ktx2 = null } = {}) {
  const loader = new GLTFLoader(manager ?? undefined).setMeshoptDecoder(MeshoptDecoder);
  return ktx2 ? loader.setKTX2Loader(ktx2) : loader;
}
