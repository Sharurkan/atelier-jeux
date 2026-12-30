// Décor à lumière précalculée (npm run lumiere) : ombres douces et lumière renvoyée, sans calcul pour la tablette.
import * as THREE from 'three';

/**
 * Prépare un modèle sorti de `npm run lumiere`. À appeler avant le premier rendu.
 *   const { scene } = await loader.loadAsync(url);  applyBaked(scene);  three.scene.add(scene);
 * Les matériaux à lumière complète deviennent des MeshBasicMaterial : le soleil et le ciel du jeu ne les éclairent plus
 * (leur lumière est déjà peinte). Les modèles faits avec --ao gardent leurs matériaux et l'éclairage normal.
 */
export function applyBaked(root) {
  const done = new Map();
  const convert = (m) => {
    if (done.has(m)) return done.get(m);
    let out = m;
    const scale = m.userData.lumiere;
    if (scale && m.aoMap) {
      const glow = m.emissive && m.emissive.getHex() !== 0;
      out = new THREE.MeshBasicMaterial({
        name: m.name, color: glow ? m.emissive : m.color, map: glow ? m.emissiveMap : m.map, vertexColors: m.vertexColors,
        alphaTest: m.alphaTest, transparent: m.transparent, opacity: m.opacity, side: m.side,
      });
      if (!glow) {
        out.lightMap = m.aoMap; // rangée dans l'emplacement « occlusion » du .glb, sur le 2e jeu d'UV
        out.lightMap.colorSpace = THREE.SRGBColorSpace;
        out.lightMapIntensity = scale * Math.PI;
      }
      m.dispose();
    }
    done.set(m, out);
    return out;
  };
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map(convert) : convert(o.material);
    const baked = !Array.isArray(o.material) && o.material.isMeshBasicMaterial;
    if (baked) { o.castShadow = o.receiveShadow = false; o.matrixAutoUpdate = false; }
  });
  return root;
}

/**
 * Ombres rondes sous les objets qui bougent (le décor précalculé ne reçoit pas les ombres du soleil).
 * Un seul appel de dessin. blobs.set(i, x, y, z, rayon, force) à chaque image ; rayon 0 = cachée.
 */
export function createBlobShadows(scene, { max = 16, color = '#000000', opacity = 0.45 } = {}) {
  const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const power = new THREE.InstancedBufferAttribute(new Float32Array(max).fill(1), 1);
  geo.setAttribute('aPower', power);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: 'attribute float aPower; varying vec2 vP; varying float vF; void main() { vP = position.xz; vF = aPower; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }',
    fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; varying vec2 vP; varying float vF; void main() { float d = 1.0 - min( 1.0, length( vP ) ); gl_FragColor = vec4( uColor, uOpacity * vF * d * d * ( 3.0 - 2.0 * d ) ); }',
  });
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  const m = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < max; i++) mesh.setMatrixAt(i, m);
  scene.add(mesh);
  return {
    mesh,
    set(i, x, y, z, radius, strength = 1) {
      m.makeScale(radius, 1, radius).setPosition(x, y + 0.02, z);
      mesh.setMatrixAt(i, m);
      mesh.instanceMatrix.needsUpdate = true;
      if (power.array[i] !== strength) { power.array[i] = strength; power.needsUpdate = true; }
    },
  };
}
