// Matières des voitures de sport réalistes : vernis, vitres teintées, phares, chromes.
// Les modèles (outils/pack_sport.*) rangent leurs surfaces par familles : laque, noir, mat, metal, verre, optique, rouge, feu.
// Les couleurs et les ombres douces sont dans les sommets : un seul matériau par famille, partagé par toutes les voitures.
import { THREE } from '@kit/three.js';

let M = null, bas = false;
// Vitre simple (jamais de « transmission » : elle fait dessiner toute la ville deux fois).
// Les reflets restent pleins même quand la vitre est très claire.
function vitre(color, opacity, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide, envMapIntensity: 1.25, ...extra });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <opaque_fragment>', 'gl_FragColor = vec4( ( totalDiffuse + totalEmissiveRadiance ) * diffuseColor.a + totalSpecular, min( 1.0, diffuseColor.a + dot( totalSpecular, vec3( 0.3 ) ) * 0.6 ) );')
      .replace('#include <premultiplied_alpha_fragment>', '');
  };
  m.customProgramCacheKey = () => 'vitre';
  return m;
}
export function matieres(low = bas) {
  if (M) return M;
  bas = low;
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o });
  const feu = std({ roughness: 0.2, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0.55 });
  feu.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); };
  M = {
    noir: std({ roughness: 0.12, metalness: 0.1 }),
    mat: std({ roughness: 0.68, metalness: 0 }),
    metal: std({ roughness: 0.2, metalness: 1, envMapIntensity: 1.15 }),
    verre: vitre('#0a1013', 0.5),
    optique: vitre('#dfe8ee', 0.07),
    rouge: vitre('#c00606', 0.62, { emissive: '#ff0c06', emissiveIntensity: 0.12 }),
    feu,
  };
  return M;
}
const laques = new Map();
// peinture : [couleur, métallisé 0..1]
export function laque(couleur, metal = 0.25) {
  const k = couleur + metal;
  if (!laques.has(k)) {
    const o = { color: couleur, vertexColors: true, side: THREE.DoubleSide, metalness: metal };
    laques.set(k, bas ? new THREE.MeshStandardMaterial({ ...o, roughness: 0.24, envMapIntensity: 1.1 })
      : new THREE.MeshPhysicalMaterial({ ...o, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1.1 }));
  }
  return laques.get(k);
}
// Pose nos matières sur un modèle chargé (à faire une fois, avant les copies).
export function habiller(scene, couleur, metal, low) {
  const m = matieres(low), p = laque(couleur, metal);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material.name;
    if (n === 'laque') o.material = p; else if (m[n]) o.material = m[n];
    else { // textures gardées du modèle
      o.material.vertexColors = true; o.material = vernir(o.material, low);
      if (/lights/.test(n)) Object.assign(o.material, { metalness: 0.15, roughness: 0.08, opacity: 0.55 });
      if (o.material.transparent) o.material.depthWrite = false;
    }
    const vitree = n === 'verre' || n === 'optique' || n === 'rouge';
    o.castShadow = !vitree && (!low || n === 'laque' || n === 'noir' || n === 'mat'); o.receiveShadow = !vitree;
    if (vitree) o.renderOrder = 2;
  });
  return scene;
}

// Les autres véhicules : même vernis et mêmes vitres, d'après le nom de leurs matériaux d'origine.
const PEINT = /Paint1Mtl|Lamborginhi_base|Fairheaven|lct3000_Body|MainBody|plastico|^0[28]_-_Default|blinn1SG|hullM|bodyM|wheelFlapM|roofM|Material__1|main_frame/;
const VITRES = /Glass2Mtl|Windows1Mtl|glass_phong|^09_-_Default/;
export function vernir(m, low) {
  if (VITRES.test(m.name)) return matieres(low).verre;
  if (!PEINT.test(m.name)) return m;
  if (low) { m.roughness = Math.min(m.roughness, 0.3); return m; }
  const p = new THREE.MeshPhysicalMaterial({ name: m.name, color: m.color, map: m.map, metalnessMap: m.metalnessMap, roughnessMap: m.roughnessMap, normalMap: m.normalMap, aoMap: m.aoMap, vertexColors: m.vertexColors, side: m.side });
  Object.assign(p, { metalness: Math.min(m.metalness, 0.5), roughness: Math.max(m.roughness, 0.4), clearcoat: 1, clearcoatRoughness: 0.05 });
  return p;
}
