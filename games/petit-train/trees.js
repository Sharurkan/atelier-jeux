// Arbres en « imposteurs » : chaque arbre est un rectangle tourné vers la caméra qui montre la photo prise du bon côté
// (8 angles). Essences d'hiver du Hainaut dessinées par blender/arbres.py, sapins Poly Haven (CC0).
// Toute la forêt = 1 InstancedMesh, 2 triangles par arbre. Sur PC, les arbres proches portent une ombre.
import { THREE } from '@kit/three.js';
import { PARS_LUMIERE, SOLEIL } from './ambiance.js';
import info from './assets/arbres.json';

const VUES = 8;
export const NOMS = Object.keys(info.sprites);
export const rayon = (nom) => info.sprites[nom].rayon; // rayon du houppier pour 1 m de haut
// teinte et variation de teinte de chaque essence
const TEINTES = { ronce: [1.7, 1.55, 1.3], laurier: [1.35, 1.25, 1.1], pin: [1.35, 1.3, 1.15], sapin_a: [1.05, 0.95, 0.9], sapin_b: [1.05, 0.95, 0.9], chene: [1.05, 1.0, 0.95], chene_feuilles: [1, 0.98, 0.95], frene: [1.02, 1.0, 0.94], lierre: [0.95, 1.0, 0.9], peuplier: [1.02, 1, 0.93], peuplier_italie: [1.02, 1, 0.93], saule_tetard: [1, 0.96, 0.85], bouleau: [1.05, 1.02, 1.02] };
// anciennes listes d'essences, pour les buissons et les arbres de rue : [nom, hauteur min, max, poids]
export const ESSENCES = {
  rue: [['tilleul', 7, 12, 4], ['platane', 6, 9, 4], ['frene', 9, 14, 1], ['bouleau', 8, 12, 1]],
  jardin: [['tilleul', 5, 9, 4], ['bouleau', 7, 12, 2], ['laurier', 2, 4, 2], ['noisetier', 3, 5, 2], ['pin', 8, 13, 1], ['sapin_b', 7, 13, 1.2], ['frene', 8, 13, 1]],
  bois: [['chene', 13, 19, 3], ['chene_feuilles', 11, 17, 1.6], ['frene', 14, 21, 3], ['lierre', 13, 19, 1.6], ['bouleau', 12, 18, 2], ['pin', 14, 19, 0.6]],
  haie: [['aubepine', 2, 4.5, 4], ['noisetier', 3, 6, 2], ['chene', 10, 15, 0.4]],
  talus: [['ronce', 0.9, 1.9, 5], ['aubepine', 2, 4, 2.4], ['noisetier', 2.6, 5, 2], ['bouleau', 5, 9, 0.7], ['frene', 6, 10, 0.5]],
};

const VERTEX = `
        vec4 centre = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 axeX = (modelMatrix * instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz;
        float sx = length(axeX), sy = length((modelMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        vec2 versCam = VERS;
        versCam /= max(length(versCam), 1e-4);
        vec3 droite = vec3(versCam.y, 0.0, -versCam.x);
        vMonde = centre.xyz + droite * position.x * sx + vec3(0.0, position.y * sy, 0.0);
        vec4 mvPosition = viewMatrix * vec4(vMonde, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float angle = atan(versCam.x, versCam.y) - atan(-axeX.z, axeX.x);
        float f = fract(angle / 6.2831853) * ${VUES}.0;
        float k0 = floor(f);
        vMelange = smoothstep(0.3, 0.7, f - k0);
        int base = int(aSprite + 0.5) * ${VUES};
        vec4 r0 = uVues[base + int(k0)];
        vec4 r1 = uVues[base + int(mod(k0 + 1.0, ${VUES}.0))];
        vUv0 = r0.xy + uv * r0.zw;
        vUv1 = r1.xy + uv * r1.zw;`;

export function createTreeImpostors(max, { low } = {}) {
  const texture = new THREE.TextureLoader().load(low ? new URL('./assets/arbres-leger.webp', import.meta.url).href : new URL('./assets/arbres.webp', import.meta.url).href);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const cote = low ? 2048 : 4096;
  const vues = [];
  for (const n of NOMS) for (const v of info.sprites[n].vues) vues.push(new THREE.Vector4(...v));
  const decl = `#include <common>
        attribute float aSprite;
        uniform vec4 uVues[${vues.length}];
        varying vec2 vUv0;
        varying vec2 vUv1;
        varying float vMelange;
        varying vec3 vMonde;`;
  const mat = new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.1, alphaToCoverage: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uVues = { value: vues };
    sh.uniforms.uSol3 = SOLEIL;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', decl + `
        uniform vec4 uSol3;
        uniform vec4 aTemps;
        varying vec3 vJour;`)
      .replace('#include <project_vertex>', VERTEX.replace('VERS', 'cameraPosition.xz - centre.xz') + `
        { // vent : le houppier balance, les rameaux du haut davantage
          float hT = length( instanceMatrix[1].xyz ), ph = centre.x * 0.13 + centre.z * 0.17, t = aTemps.y;
          float raf = 0.55 + 0.45 * sin( t * 0.31 + ph * 0.3 );
          mvPosition.x += position.y * position.y * hT * 0.0075 * raf * ( sin( t * 1.25 + ph ) + 0.4 * sin( t * 3.1 + ph * 2.0 + position.x * 5.0 ) );
          gl_Position = projectionMatrix * mvPosition;
        }
        // soleil d'hiver : le houppier est traité comme une boule
        vec3 nB = normalize(droite * position.x * 2.2 + vec3(versCam.x, 0.0, versCam.y) * sqrt(max(0.0, 1.0 - position.x * position.x * 3.4)) + vec3(0.0, position.y - 0.45, 0.0));
        float face = dot(nB, uSol3.xyz);
        vJour = mix(vec3(0.66, 0.72, 0.8), vec3(1.32, 1.16, 0.94), smoothstep(-0.5, 0.85, face) * uSol3.w + 0.42 * (1.0 - uSol3.w));`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vUv0;
        varying vec2 vUv1;
        varying float vMelange;
        varying vec3 vMonde;
        varying vec3 vJour;` + PARS_LUMIERE)
      .replace('#include <map_fragment>', `
        vec4 c0 = texture2D(map, vUv0), c1 = texture2D(map, vUv1);
        float bruit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        vec4 sampledDiffuseColor = ${low ? 'vMelange > bruit ? c1 : c0' : 'vec4( mix( c0.rgb * c0.a, c1.rgb * c1.a, vMelange ) / max( mix( c0.a, c1.a, vMelange ), 0.001 ), max( mix( c0.a, c1.a, vMelange ), max( c0.a * ( 1.0 - vMelange ), c1.a * vMelange ) ) )'};
        vec2 ddx = dFdx(vUv0 * ${cote}.0), ddy = dFdy(vUv0 * ${cote}.0);
        float lod = 0.5 * log2(max(max(dot(ddx, ddx), dot(ddy, ddy)), 1e-8));
        sampledDiffuseColor.a = min(1.0, sampledDiffuseColor.a * (1.1 + max(lod, 0.0) * 0.16));
        diffuseColor *= sampledDiffuseColor;
        diffuseColor.rgb *= vJour;
        diffuseColor.rgb *= aFond + lampesEn(vMonde.xz) * 0.35 * smoothstep(11.0, 2.0, vMonde.y) + phareEn(vMonde, normalize(cameraPosition - vMonde)) * 0.16;
        { // couleurs trop vives (troncs de pin, rameaux) ramenées vers un brun d'hiver
          float hi = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), lo = min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) );
          float vif = smoothstep( 0.62, 0.9, ( hi - lo ) / max( hi, 0.001 ) ) * step( diffuseColor.g, diffuseColor.r );
          diffuseColor.rgb = mix( diffuseColor.rgb, dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) * vec3( 1.25, 0.98, 0.72 ), vif * 0.75 );
          ${low ? '' : 'diffuseColor.rgb = mix( diffuseColor.rgb, dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) * vec3( 1.06, 1.0, 0.9 ), 0.38 ) * 0.82;'}
        }
`)
      // branches fines : la transparence donne le nombre d'échantillons couverts
      .replace('#include <alphatest_fragment>', 'if ( diffuseColor.a < 0.07 ) discard;');
  };
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const sprites = new Float32Array(max);
  geo.setAttribute('aSprite', new THREE.InstancedBufferAttribute(sprites, 1));
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.frustumCulled = false; // les rectangles tournent dans le shader
  mesh.count = 0;
  // ombres : le même rectangle, tourné vers le soleil ; seulement les arbres proches (les premiers de la liste)
  let ombre = null;
  if (!low) {
    const N = 260, g2 = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), s2 = new Float32Array(N);
    g2.setAttribute('aSprite', new THREE.InstancedBufferAttribute(s2, 1));
    ombre = new THREE.InstancedMesh(g2, new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.3, side: THREE.DoubleSide, colorWrite: false, depthWrite: false }), N);
    ombre.customDepthMaterial = new THREE.MeshDepthMaterial({ map: texture, alphaTest: 0.3, side: THREE.DoubleSide });
    ombre.customDepthMaterial.onBeforeCompile = (sh) => {
      sh.uniforms.uVues = { value: vues };
      sh.uniforms.uSol3 = SOLEIL;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', decl + '\nuniform vec4 uSol3;').replace('#include <project_vertex>', VERTEX.replace('VERS', 'uSol3.xz'));
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vUv0;').replace('#include <map_fragment>', 'diffuseColor.a = texture2D(map, vUv0).a;');
    };
    ombre.castShadow = true;
    ombre.frustumCulled = false;
    ombre.count = 0;
    ombre.userData.sprites = s2;
    mesh.add(ombre);
  }
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpV = new THREE.Vector3();
  const tmpS = new THREE.Vector3();
  const tmpC = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0);

  // Pose l'arbre i : nom de l'essence, hauteur h (m), rot, luminosité, teinte (-1..1 : gris à roux), ampleur du houppier
  function poser(i, x, y, z, nom, h, rot, light = 1, ton = 0, ampleur = 1) {
    const s = info.sprites[nom];
    tmpQ.setFromAxisAngle(UP, rot);
    mesh.setMatrixAt(i, tmpM.compose(tmpV.set(x, y + s.bas * h - 0.12, z), tmpQ, tmpS.set(s.largeur * h * ampleur, s.hauteur * h, 1)));
    const c = TEINTES[nom] || [1, 1, 1];
    mesh.setColorAt(i, tmpC.setRGB(c[0] * light * (1 + ton * 0.07), c[1] * light, c[2] * light * (1 - ton * 0.08)));
    sprites[i] = NOMS.indexOf(nom);
  }
  // essence [nom, hMin, hMax], t (0..1) pour la taille
  const set = (i, x, y, z, ess, t, rot, light) => poser(i, x, y, z, ess[0], ess[1] + (ess[2] - ess[1]) * t, rot, light, (rot * 7.3) % 2 - 1);
  function commit(n) {
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    geo.attributes.aSprite.needsUpdate = true;
  }
  // arbres qui portent une ombre : les plus proches de (x, z)
  function ombres(x, z, r) {
    if (!ombre) return;
    const M = mesh.instanceMatrix.array, s2 = ombre.userData.sprites;
    let n = 0;
    for (let i = 0; i < mesh.count && n < s2.length; i++) {
      if (Math.abs(M[i * 16 + 12] - x) > r || Math.abs(M[i * 16 + 14] - z) > r) continue;
      ombre.instanceMatrix.array.set(M.subarray(i * 16, i * 16 + 16), n * 16);
      s2[n++] = sprites[i];
    }
    ombre.count = n;
    ombre.visible = n > 0;
    ombre.instanceMatrix.needsUpdate = true;
    ombre.geometry.attributes.aSprite.needsUpdate = true;
  }
  const pick = (list, r) => {
    let t = r * list.reduce((s, e) => s + e[3], 0);
    for (const e of list) if ((t -= e[3]) <= 0) return e;
    return list[list.length - 1];
  };
  return { mesh, set, poser, commit, pick, ombres };
}
