// Partie 3D du kit.
import * as THREE from 'three';

export { THREE };
export { createThree } from './three-setup.js';
export { createParticles3D } from './fx3d.js';

// Chargeur de modèles .glb qui sait lire la compression meshopt (npm run optimiser).
// À utiliser à la place de `new GLTFLoader()` dans les jeux.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export function createGLTFLoader(manager) {
  return new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
}
