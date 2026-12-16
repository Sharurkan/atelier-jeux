// Textures KTX2 : restent compressées dans la mémoire de la carte graphique (4 à 8 fois moins de place).
// Fichier à part : seuls les jeux qui l'importent téléchargent le décodeur (~250 ko compressé).
//
//   import { createKTX2Loader } from '@kit/ktx2.js';
//   const loader = createGLTFLoader(null, { ktx2: createKTX2Loader(three.renderer) });
//
// Création des fichiers : npm run optimiser -- <fichier.glb> --ktx2
import { LoadingManager } from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import js from 'three/addons/libs/basis/basis_transcoder.js?url';
import wasm from 'three/addons/libs/basis/basis_transcoder.wasm?url';

export function createKTX2Loader(renderer, { workers = 2 } = {}) {
  // three.js cherche les deux fichiers dans un même dossier ; le build les renomme : on fait le lien ici
  const manager = new LoadingManager();
  manager.setURLModifier((u) => (u.endsWith('basis_transcoder.js') ? js : u.endsWith('basis_transcoder.wasm') ? wasm : u));
  return new KTX2Loader(manager).setTranscoderPath('kit/').setWorkerLimit(workers).detectSupport(renderer);
}
