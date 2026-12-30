// Mobilier de rue, voitures garées, blé, eau : tout est instancié et utilise la pile de matières (matieres.js).
import { THREE } from '@kit/three.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COUCHE as K, TAILLE, BRUIT } from './matieres.js';
import { voiture, matiereVehicule } from './voitures.js';

const HAUT = new THREE.Vector3(0, 1, 0);

// Boîtes et cylindres instanciés, matière par instance (choisie d'après la couleur), carreaux à taille réelle.
// liste : [x, y, z, sx, sy, sz, couleur, lacet, tangage, roulis]
export function creerProps(scene, geo, liste, C, mat, rond) {
  const couches = new Map([[C.greenDark, [K.haie, '#ffffff']], [C.trunk, [K.bois, '#d9c3a8']], [C.stone, [K.beton, '#d8d5cc']], [C.wheat, [K.gravier, '#e0b95c']], [C.grey, [K.uni, '#8d949b']], [C.black, [K.uni, '#26282c']]]);
  const n = Math.max(1, liste.length), couche = new Float32Array(n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler(), c = new THREE.Color();
  const m = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCoul = { value: mat.coul };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCouche; varying float vCouche; varying vec2 vT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vCouche = aCouche;
  vec3 ec = vec3( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ), length( instanceMatrix[2].xyz ) );
  vec3 pm = position * ec;
  ${rond ? 'vT = abs( normal.y ) > 0.5 ? pm.xz : vec2( uv.x * 3.1416 * ec.x, pm.y );' : 'vT = abs( normal.x ) > 0.5 ? pm.zy : ( abs( normal.y ) > 0.5 ? pm.xz : pm.xy );'}
  vT += instanceMatrix[3].xz;
`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uCoul; varying float vCouche; varying vec2 vT;
const float TAILLES[ ${TAILLE.length} ] = float[ ${TAILLE.length} ]( ${TAILLE.map((v) => v.toFixed(2)).join(', ')} );
${BRUIT}`)
      .replace('#include <map_fragment>', `
  int co = int( vCouche + 0.5 );
  float haie = co == ${K.haie} ? 1.0 : 0.0;
  diffuseColor.rgb *= texture( uCoul, vec3( vT / TAILLES[ co ], float( co ) ) ).rgb * mix( 1.15, 0.55 + 0.7 * bosses( vT * 3.0 ), haie );`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = co == ${K.uni} ? 0.45 : 0.95;`);
  };
  const im = new THREE.InstancedMesh(geo, m, n);
  liste.forEach((o, i) => {
    q.setFromEuler(e.set(o[8], o[7], o[9], 'YXZ'));
    im.setMatrixAt(i, m4.compose(p.set(o[0], o[1], o[2]), q, s.set(o[3], o[4], o[5])));
    const [k, t] = couches.get(o[6]) || [K.uni, o[6]];
    couche[i] = k;
    im.setColorAt(i, c.set(t));
  });
  geo.setAttribute('aCouche', new THREE.InstancedBufferAttribute(couche, 1));
  im.count = liste.length;
  im.castShadow = im.receiveShadow = true;
  im.computeBoundingSphere();
  scene.add(im);
  return im;
}

// Lampadaires : mât conique sur platine, crosse, lanterne LED
export function creerLampadaires(scene, lamps) {
  const teinte = (g, h) => { const c = new THREE.Color(h), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const G = '#59626a';
  const courbe = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 5.6, 0), new THREE.Vector3(0, 6.4, 0.1), new THREE.Vector3(0, 6.45, 1.35));
  const g = mergeGeometries([
    teinte(new THREE.CylinderGeometry(0.055, 0.1, 5.7, 10).translate(0, 2.85, 0), G),
    teinte(new THREE.CylinderGeometry(0.13, 0.15, 0.9, 10).translate(0, 0.45, 0), G),
    teinte(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 10).translate(0, 0.03, 0), '#6c7176'),
    teinte(new THREE.TubeGeometry(courbe, 8, 0.045, 6), G),
    teinte(new THREE.BoxGeometry(0.3, 0.09, 0.75).translate(0, 6.45, 1.55), G),
    teinte(new THREE.BoxGeometry(0.22, 0.02, 0.6).translate(0, 6.395, 1.57), '#fdf6e0'),
  ]);
  const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35 }), lamps.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  lamps.forEach(([x, z, yaw], i) => im.setMatrixAt(i, m.compose(p.set(x, 0, z), q.setFromAxisAngle(HAUT, yaw), s)));
  im.castShadow = true;
  im.computeBoundingSphere();
  scene.add(im);
}

// Voitures garées : liste [x, z, lacet, tirage 0..1, tirage 0..1]
const PEINTURES = ['#c9ccd0', '#2a2e34', '#a3201d', '#1f4c94', '#eeeeea', '#5b656f', '#d9a514', '#14161a', '#2f6f56', '#c4521d', '#8fb0c9', '#f0f0ee'];
export function creerVoitures(scene, liste, low) {
  const noms = ['citadine', 'compacte', 'berline', 'break', 'suv'], m = matiereVehicule();
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
  noms.forEach((nom, k) => {
    const L = liste.filter((v) => Math.floor(v[3] * noms.length) === k);
    if (!L.length) return;
    const g = voiture(nom, low);
    g.setAttribute('tour', new THREE.InstancedBufferAttribute(new Float32Array(L.length), 1));
    const im = new THREE.InstancedMesh(g, m, L.length);
    L.forEach((v, i) => {
      im.setMatrixAt(i, M.compose(p.set(v[0], 0, v[1]), q.setFromAxisAngle(HAUT, v[2] - Math.PI / 2), s));
      im.setColorAt(i, c.set(PEINTURES[Math.floor(v[4] * PEINTURES.length)]));
    });
    im.castShadow = im.receiveShadow = true;
    im.computeBoundingSphere();
    scene.add(im);
  });
}

// Touffe de blé d'une case du champ : rangs croisés d'épis
export function touffeBle(cote) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d');
  let gr = 11;
  const a = () => { gr = (Math.imul(gr, 1664525) + 1013904223) >>> 0; return gr / 4294967296; };
  for (let i = 0; i < 120; i++) {
    const x = a() * 256, h = 88 + a() * 34, p = (a() - 0.5) * 16, k = 0.72 + a() * 0.28;
    g.strokeStyle = `rgb(${196 * k},${164 * k},${88 * k})`;
    g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 128 - h * 0.6, x + p, 128 - h); g.stroke();
    g.fillStyle = `rgb(${236 * k},${194 * k},${104 * k})`;
    g.beginPath(); g.ellipse(x + p * 1.1, 128 - h + 6, 3, 12, p * 0.03, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const L = [];
  const carte = (l, x, z, r) => {
    const f = new THREE.PlaneGeometry(l, 1.25).translate(0, 0.625, 0).rotateY(r).translate(x, 0, z);
    const n = f.attributes.normal, u = f.attributes.uv, part = Math.min(1, l / cote), u0 = a() * (1 - part);
    for (let i = 0; i < n.count; i++) { n.setXYZ(i, 0, 1, 0); u.setX(i, u0 + u.getX(i) * part); } // éclairé comme un tapis : pas de faces sombres
    L.push(f);
  };
  // semé en lignes, dans un seul sens, avec des touffes en travers : pas de quadrillage quand c'est coupé
  for (let i = 0; i < 4; i++) carte(cote, 0, ((i + 0.5) / 4 - 0.5) * cote, 0);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) carte(0.85, ((i + 0.2 + a() * 0.6) / 4 - 0.5) * cote, ((k + 0.2 + a() * 0.6) / 4 - 0.5) * cote, 0.5 + a() * 2.1);
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= 0.35 + 0.75 * ( vMapUv.y );');
  };
  return { geo: mergeGeometries(L), mat: m };
}

// Eau : vaguelettes calculées, reflets du ciel
export function matiereEau() {
  const m = new THREE.MeshStandardMaterial({ color: '#2c6672', roughness: 0.07, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1.3 }), uT = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vEau;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vEau = ( modelMatrix * vec4( position, 1.0 ) ).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vEau; uniform float uT;\n${BRUIT}
float vague( vec2 p ) { return bosses( p * 0.9 + uT * vec2( 0.35, 0.2 ) ) + 0.5 * bosses( p * 2.3 - uT * vec2( 0.3, 0.55 ) ) + 0.22 * bosses( p * 5.3 + uT * 0.8 ); }`)
      .replace('#include <normal_fragment_maps>', `
  float v0 = vague( vEau ), vx = vague( vEau + vec2( 0.12, 0.0 ) ) - v0, vz = vague( vEau + vec2( 0.0, 0.12 ) ) - v0;
  normal = normalize( ( viewMatrix * vec4( normalize( vec3( - vx * 0.55, 1.0, - vz * 0.55 ) ), 0.0 ) ).xyz );`);
  };
  return { m, uT };
}

// Flammes : un rectangle tourné vers la caméra, feu calculé par pixel (bruit qui monte). uT : temps
export function matiereFlamme() {
  const uT = { value: 0 };
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT },
    vertexShader: `varying vec2 vF; varying float vG;
void main() {
  vF = uv;
  vec4 c = modelMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
  vG = c.x * 1.7 + c.z * 2.3;
  vec2 v = normalize( cameraPosition.xz - c.xz );
  float sx = length( modelMatrix[0].xyz ), sy = length( modelMatrix[1].xyz );
  gl_Position = projectionMatrix * viewMatrix * vec4( c.xyz + vec3( v.y, 0.0, - v.x ) * position.x * sx + vec3( 0.0, position.y * sy, 0.0 ), 1.0 );
}`,
    fragmentShader: `uniform float uT; varying vec2 vF; varying float vG;
${BRUIT}
void main() {
  vec2 p = vec2( vF.x * 3.0 + vG, vF.y * 2.6 - uT * 2.6 );
  float n = bosses( p ) * 0.55 + bosses( p * 2.1 + 5.0 - vec2( 0.0, uT ) ) * 0.3 + bosses( p * 4.3 ) * 0.15;
  float x = ( vF.x - 0.5 ) * 2.0 + ( n - 0.5 ) * 0.9 * vF.y;
  float f = ( 1.0 - x * x * ( 1.3 + 2.6 * vF.y ) ) * smoothstep( 0.0, 0.12, vF.y ) - vF.y * 0.95 + ( n - 0.42 ) * 1.5;
  float a = smoothstep( 0.02, 0.3, f );
  if ( a < 0.01 ) discard;
  vec3 c = mix( vec3( 0.9, 0.10, 0.01 ), vec3( 2.2, 0.75, 0.08 ), smoothstep( 0.1, 0.5, f ) );
  c = mix( c, vec3( 3.0, 2.3, 0.9 ), smoothstep( 0.5, 0.95, f ) );
  gl_FragColor = vec4( c, a * 0.94 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  return { m, uT };
}
