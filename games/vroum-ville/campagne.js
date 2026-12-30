// La campagne : cultures en vraies plantes (colza, maïs, chaume), labours en relief, roseaux, bottes de foin, vaches.
// Les plantes se couchent là où un véhicule passe : town.fouler(x, z) marque une petite carte lue par le shader.
import { THREE } from '@kit/three.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COUCHE as K, TAILLE, BRUIT } from './matieres.js';

const HAUT = new THREE.Vector3(0, 1, 0);
export const TERRES = { labour: '#7d5a40', culture: '#8a6a48', chaume: '#b89c68', rive: '#8d8558', cour: '#a89a84' }; // couleurs du sol, dessinées par town.js

const suite = (gr) => () => { gr = (Math.imul(gr, 1664525) + 1013904223) >>> 0; return gr / 4294967296; };

// ---------- Traces de passage ----------
export function creerTraces(WORLD) {
  const N = 512, d = new Uint8Array(N * N), t = new THREE.DataTexture(d, N, N, THREE.RedFormat), k = N / WORLD;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  let sale = false, tic = 0;
  return {
    texture: t, monde: WORLD,
    fouler(x, z, r = 1.3) {
      const cx = (x + WORLD / 2) * k - 0.5, cz = (z + WORLD / 2) * k - 0.5, R = r * k + 0.6;
      for (let j = Math.max(0, Math.ceil(cz - R)); j <= Math.min(N - 1, cz + R); j++) for (let i = Math.max(0, Math.ceil(cx - R)); i <= Math.min(N - 1, cx + R); i++) {
        const v = Math.min(255, Math.max(0, (R - Math.hypot(i - cx, j - cz)) * 330)) | 0;
        if (v > d[j * N + i]) { d[j * N + i] = v; sale = true; }
      }
    },
    envoyer() { if (sale && tic++ % 4 === 0) { t.needsUpdate = true; sale = false; } }, // au plus une image sur 4
  };
}

// ---------- Images des plantes, dessinées une fois ----------
const DESSINS = {
  colza(g, a) {
    for (let i = 0; i < 74; i++) {
      const x = a() * 256, h = 86 + a() * 34, p = (a() - 0.5) * 18, k = 0.7 + a() * 0.3;
      g.strokeStyle = `rgb(${92 * k},${128 * k},${58 * k})`; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 128 - h * 0.6, x + p, 128 - h); g.stroke();
      g.fillStyle = `rgb(${84 * k},${126 * k},${66 * k})`;
      for (let f = 0; f < 3; f++) { g.beginPath(); g.ellipse(x + (a() - 0.5) * 12, 122 - a() * h * 0.6, 7, 2.6, a() * 3, 0, 7); g.fill(); }
    }
    for (let i = 0; i < 420; i++) { // fleurs en grappes
      const y = 8 + a() ** 1.5 * 52, k = 0.8 + a() * 0.2;
      g.fillStyle = `rgb(${244 * k},${212 * k},${38 * k})`;
      g.beginPath(); g.arc(a() * 256, y, 1.6 + a() * 2.2, 0, 7); g.fill();
    }
  },
  mais(g, a) {
    for (let i = 0; i < 15; i++) {
      const x = 8 + a() * 240, h = 104 + a() * 20, k = 0.72 + a() * 0.28;
      g.strokeStyle = `rgb(${112 * k},${142 * k},${66 * k})`; g.lineWidth = 3.4;
      g.beginPath(); g.moveTo(x, 128); g.lineTo(x + (a() - 0.5) * 5, 128 - h); g.stroke();
      for (let f = 0; f < 9; f++) { // longues feuilles arquées
        const y = 122 - (f / 9) * h * 0.92, s = f % 2 ? 1 : -1, l = 20 + a() * 16, e = 0.75 + a() * 0.35;
        g.fillStyle = `rgb(${70 * k * e},${122 * k * e},${44 * k * e})`;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * l * 0.5, y - 17, x + s * l, y + 5); g.quadraticCurveTo(x + s * l * 0.5, y - 9, x, y + 5); g.fill();
      }
      g.strokeStyle = `rgb(${158 * k},${146 * k},${78 * k})`; g.lineWidth = 1.3; // panicule
      for (let f = -2; f <= 2; f++) { g.beginPath(); g.moveTo(x, 130 - h); g.lineTo(x + f * 3, 118 - h); g.stroke(); }
    }
  },
  chaume(g, a) {
    for (let i = 0; i < 150; i++) {
      const x = a() * 256, h = 60 + a() * 60, k = 0.66 + a() * 0.34;
      g.strokeStyle = `rgb(${226 * k},${192 * k},${118 * k})`; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(x, 128); g.lineTo(x + (a() - 0.5) * 26, 128 - h); g.stroke();
    }
  },
  roseau(g, a) {
    for (let i = 0; i < 46; i++) {
      const x = 14 + a() * 228, h = 70 + a() * 52, p = (a() - 0.5) * 44, k = 0.66 + a() * 0.34;
      g.fillStyle = `rgb(${158 * k},${182 * k},${88 * k})`;
      g.beginPath(); g.moveTo(x - 2.4, 128); g.quadraticCurveTo(x - 1, 128 - h * 0.6, x + p, 128 - h); g.quadraticCurveTo(x + 3, 128 - h * 0.6, x + 2.4, 128); g.fill();
      if (i % 4 === 0) { g.fillStyle = '#6b4526'; g.beginPath(); g.ellipse(x + p * 0.5, 128 - h * 0.86, 3.2, 10, p * 0.012, 0, 7); g.fill(); }
    }
  },
};
const HAUTEUR = { colza: 1.15, mais: 1.75, chaume: 0.17, roseau: 1.7 };

function plante(type, cote, rangs, traces, uT) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  DESSINS[type](cv.getContext('2d'), suite(type.length * 7 + 3));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const L = [], a = suite(41), h = HAUTEUR[type];
  // une carte : large l, au point (x, z), tournée de r, avec sa part de l'image
  const carte = (l, x, z, r) => {
    const f = new THREE.PlaneGeometry(l, h).translate(0, h / 2, 0).rotateY(r).translate(x, 0, z);
    const n = f.attributes.normal, u = f.attributes.uv, part = Math.min(1, l / 2.6), u0 = a() * (1 - part);
    for (let v = 0; v < n.count; v++) { n.setXYZ(v, 0, 1, 0); u.setX(v, u0 + u.getX(v) * part); } // éclairé comme un tapis
    L.push(f);
  };
  if (type === 'mais') for (let i = 0; i < rangs; i++) { // semé en lignes, plus des plantes en travers
    const x = ((i + 0.5) / rangs - 0.5) * cote;
    carte(cote * 1.02, x, 0, Math.PI / 2);
    carte(1, x, (a() - 0.5) * cote * 0.7, (a() - 0.5) * 0.8);
  } else if (type === 'roseau') { carte(1.4, 0, 0, 0.3); carte(1.1, 0.2, 0.2, 1.7); } else { // petites touffes serrées, sans quadrillage visible
    const n = type === 'chaume' ? rangs * 2 : rangs + 1, pas = cote / n;
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
      const rang = type === 'chaume';
      carte(pas * (rang ? 0.95 : 1.25), (i + 0.5 + (a() - 0.5) * (rang ? 0.15 : 0.8)) * pas - cote / 2, (k + 0.5 + (a() - 0.5) * 0.8) * pas - cote / 2, rang ? Math.PI / 2 + (a() - 0.5) * 0.9 : a() * 3.14);
    }
  }
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.5 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uFoule = { value: traces.texture };
    s.uniforms.uT = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFoule; uniform float uT; varying float vCouche;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vec2 pied = ( instanceMatrix * vec4( position.x, 0.0, position.z, 1.0 ) ).xz;
  float cou = textureLod( uFoule, pied / ${traces.monde.toFixed(1)} + 0.5, 0.0 ).r;
  vCouche = cou;
  transformed.x += position.y * ( 0.045 * sin( uT * 1.5 + pied.x * 0.23 + pied.y * 0.17 ) + cou * 0.5 );
  transformed.y *= 1.0 - 0.86 * cou;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCouche;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= mix( 0.3 + 0.8 * vMapUv.y, 0.62, vCouche );');
  };
  return { geo: mergeGeometries(L), mat: m };
}

function semer(scene, p, places, teintes, gr) {
  const im = new THREE.InstancedMesh(p.geo, p.mat, places.length), a = suite(gr), q = new THREE.Quaternion(), m = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  places.forEach(([x, z, rot = 0], i) => {
    im.setMatrixAt(i, m.compose(v.set(x, 0, z), q.setFromAxisAngle(HAUT, rot), s.set(1, 0.8 + a() * 0.32, 1)));
    im.setColorAt(i, c.set(teintes[Math.floor(a() * teintes.length)]));
  });
  im.receiveShadow = true;
  im.computeBoundingSphere();
  scene.add(im);
}

// ---------- Labour : sillons en relief ----------
function labour(f, mat, traces) {
  const PAS = 0.95, LONG = 5, nx = Math.floor((f.x1 - f.x0) / PAS), nz = Math.ceil((f.z1 - f.z0) / LONG), a = suite(91);
  const pos = [], idx = [], P = [[0, 0.01], [0.3, 0.2], [0.55, 0.17], [0.95, 0.01]];
  for (let i = 0; i < nx; i++) for (let j = 0; j <= nz; j++) for (const [dx, y] of P) pos.push(f.x0 + i * PAS + dx + (y > 0.1 ? (a() - 0.5) * 0.12 : 0), y > 0.1 ? y * (0.75 + a() * 0.5) : y, Math.min(f.z1, f.z0 + j * LONG));
  const w = P.length, h = (nz + 1) * w;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (let k = 0; k < w - 1; k++) { const o = i * h + j * w + k; idx.push(o, o + w, o + 1, o + 1, o + w, o + w + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: '#8b6549', roughness: 1, envMapIntensity: 0.5 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uCoul = { value: mat.coul };
    s.uniforms.uFoule = { value: traces.texture };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFoule; varying vec3 vL; varying float vCouche;').replace('#include <begin_vertex>', `#include <begin_vertex>
  vCouche = textureLod( uFoule, position.xz / ${traces.monde.toFixed(1)} + 0.5, 0.0 ).r;
  transformed.y *= 1.0 - 0.7 * vCouche;
  vL = position;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray uCoul; varying vec3 vL; varying float vCouche;\n${BRUIT}`)
      .replace('#include <map_fragment>', `
  vec3 mo = texture( uCoul, vec3( vL.xz / ${TAILLE[K.gravier].toFixed(2)}, ${K.gravier}.0 ) ).rgb;
  float mottes = bosses( vL.xz * 5.5 ) * 0.6 + bosses( vL.xz * 13.0 ) * 0.4;
  diffuseColor.rgb *= ( 0.3 + 1.5 * mo ) * ( 0.55 + 0.8 * mottes ) * ( 0.62 + 2.6 * clamp( vL.y, 0.0, 0.2 ) ) * ( 0.85 + 0.3 * bosses( vL.xz * 0.07 ) ) * ( 1.0 - 0.18 * vCouche );`);
  };
  const o = new THREE.Mesh(g, m);
  o.receiveShadow = true;
  return o;
}

// ---------- Botte de foin ronde (axe selon x, posée sur y = -0.8) ----------
let botte = null;
export function botteFoin() {
  if (botte) return botte;
  const cv = document.createElement('canvas'), a = suite(23);
  cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#b8954f'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 2600; i++) { // côté : brins enroulés
    const x = a() * 256, y = a() * 256, k = 0.6 + a() * 0.5;
    g.strokeStyle = `rgb(${212 * k},${176 * k},${100 * k})`; g.lineWidth = 1 + a();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (a() - 0.5) * 7, y + 8 + a() * 18); g.stroke();
  }
  g.fillStyle = 'rgba(70,50,20,0.25)';
  for (let k = 0; k < 9; k++) g.fillRect(k * 29 + 6, 0, 2, 256); // filet
  for (let i = 0; i < 1500; i++) { // bout : spirale
    const r = Math.sqrt(a()) * 124, t = a() * 6.283, l = 0.12 + a() * 0.3, k = (0.55 + a() * 0.45) * (0.8 + 0.25 * Math.sin(r * 0.42 - t));
    g.strokeStyle = `rgb(${218 * k},${180 * k},${104 * k})`; g.lineWidth = 1.4;
    g.beginPath(); g.arc(384, 128, r, t, t + l); g.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const geo = new THREE.CylinderGeometry(0.8, 0.8, 1.5, 22), u = geo.attributes.uv, n = geo.attributes.normal;
  for (let i = 0; i < u.count; i++) if (Math.abs(n.getY(i)) < 0.5) u.setXY(i, u.getY(i) * 0.5, u.getX(i) * 3); else u.setXY(i, 0.5 + u.getX(i) * 0.5, u.getY(i));
  t.wrapT = THREE.RepeatWrapping;
  geo.rotateZ(Math.PI / 2);
  botte = { geo, mat: new THREE.MeshStandardMaterial({ map: t, roughness: 1, envMapIntensity: 0.5 }) };
  return botte;
}

// ---------- Vaches : tubes lissés, taches calculées ----------
function tube(R, n, teinte, tache) { // R : [x, y, z, rayon horizontal, rayon vertical]
  const pos = [], idx = [], T = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), P = R.map((r) => new THREE.Vector3(r[0], r[1], r[2]));
  R.forEach((r, i) => {
    T.subVectors(P[Math.min(R.length - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
    S.set(Math.abs(T.x) > 0.8 ? 0 : 1, 0, Math.abs(T.x) > 0.8 ? 1 : 0);
    V.crossVectors(T, S).normalize(); S.crossVectors(V, T).normalize();
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; pos.push(P[i].x + S.x * Math.cos(a) * r[3] + V.x * Math.sin(a) * r[4], P[i].y + S.y * Math.cos(a) * r[3] + V.y * Math.sin(a) * r[4], P[i].z + S.z * Math.cos(a) * r[3] + V.z * Math.sin(a) * r[4]); }
  });
  for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + ((k + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); }
  const g = new THREE.BufferGeometry(), c = new THREE.Color(teinte), N = pos.length / 3, co = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) co.set([c.r, c.g, c.b, tache], i * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTon', new THREE.BufferAttribute(co, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function vache(broute) {
  const B = '#e9e4da', L = [
    tube([[0, 1.05, -1.03, 0.05, 0.07], [0, 1.05, -0.98, 0.23, 0.29], [0, 1.02, -0.75, 0.34, 0.39], [0, 0.95, -0.3, 0.41, 0.46], [0, 0.95, 0.15, 0.39, 0.44], [0, 1.02, 0.55, 0.3, 0.41], [0, 1.08, 0.8, 0.2, 0.32], [0, 1.1, 0.9, 0.05, 0.1]], 16, B, 1),
    tube(broute ? [[0, 1.08, 0.55, 0.2, 0.32], [0, 0.95, 0.9, 0.16, 0.24], [0, 0.62, 1.16, 0.12, 0.16]] : [[0, 1.1, 0.55, 0.2, 0.32], [0, 1.26, 0.92, 0.15, 0.23], [0, 1.4, 1.16, 0.12, 0.16]], 12, B, 1),
    tube(broute ? [[0, 0.68, 1.12, 0.05, 0.06], [0, 0.62, 1.18, 0.12, 0.13], [0, 0.46, 1.29, 0.13, 0.13], [0, 0.26, 1.38, 0.1, 0.1]] : [[0, 1.46, 1.08, 0.05, 0.06], [0, 1.46, 1.16, 0.12, 0.13], [0, 1.4, 1.32, 0.13, 0.13], [0, 1.27, 1.52, 0.1, 0.1]], 12, B, 1),
    tube(broute ? [[0, 0.27, 1.375, 0.1, 0.1], [0, 0.13, 1.42, 0.095, 0.085], [0, 0.07, 1.43, 0.03, 0.03]] : [[0, 1.28, 1.51, 0.1, 0.1], [0, 1.2, 1.63, 0.095, 0.085], [0, 1.16, 1.69, 0.03, 0.03]], 10, '#c99c8c', 0),
    tube([[0, 0.72, -0.72, 0.04, 0.04], [0, 0.62, -0.66, 0.17, 0.17], [0, 0.52, -0.58, 0.14, 0.14], [0, 0.47, -0.56, 0.03, 0.03]], 10, '#d9a595', 0),
    tube([[0, 1.24, -0.99, 0.035, 0.035], [0, 1.1, -1.11, 0.028, 0.028], [0, 0.72, -1.12, 0.022, 0.022], [0, 0.56, -1.11, 0.05, 0.05], [0, 0.38, -1.1, 0.01, 0.01]], 6, '#d8d2c6', 0),
  ];
  for (const s of [-1, 1]) {
    for (const [x, z, d] of [[0.2, 0.55, 0.02], [0.24, -0.74, -0.09]]) L.push(tube([[s * x, 0.95, z, 0.12, 0.17], [s * x, 0.68, z, 0.095, 0.12], [s * x, 0.46, z + d, 0.062, 0.07], [s * x, 0.4, z + d, 0.066, 0.07], [s * x, 0.16, z, 0.042, 0.048], [s * x, 0.09, z, 0.055, 0.06]], 8, B, 0), tube([[s * x, 0.1, z, 0.058, 0.064], [s * x, 0, z + 0.015, 0.068, 0.078]], 8, '#3a3230', 0));
    const y = broute ? 0.64 : 1.49, z = broute ? 1.16 : 1.15;
    L.push(tube([[s * 0.09, y, z, 0.03, 0.045], [s * 0.2, y + 0.01, z - 0.02, 0.022, 0.06], [s * 0.3, y - 0.03, z - 0.03, 0.008, 0.012]], 6, '#2b2624', 0));
    L.push(tube([[s * 0.118, y - 0.1, z + 0.12, 0.004, 0.004], [s * 0.128, y - 0.1, z + 0.12, 0.02, 0.02], [s * 0.136, y - 0.1, z + 0.12, 0.003, 0.003]], 6, '#0c0a0a', 0));
  }
  return mergeGeometries(L);
}
// liste : [{ x, z, a (lacet), k (taille), broute : 0 ou 1 }] ; renvoie les InstancedMesh
export function troupeau(scene, liste) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.6 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTon; varying vec4 vTon; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vTon = aTon; vL = position + vec3( instanceMatrix[3].x * 3.7, 0.0, instanceMatrix[3].z * 2.9 );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vTon; varying vec3 vL;\n${BRUIT}`).replace('#include <map_fragment>', `
  float ta = bosses( vL.zy * 1.9 + vL.x * 0.9 ) * 0.7 + bosses( vL.zy * 5.0 + vL.x * 2.0 ) * 0.3;
  diffuseColor.rgb = mix( vTon.rgb, vec3( 0.02, 0.017, 0.016 ), smoothstep( 0.49, 0.52, ta ) * step( 0.5, vTon.a ) );`);
  };
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const sortie = [];
  for (const br of [0, 1]) {
    const L = liste.filter((v) => v.broute === br);
    if (!L.length) continue;
    const im = new THREE.InstancedMesh(vache(br), m, L.length);
    L.forEach((v, i) => im.setMatrixAt(i, M.compose(p.set(v.x, 0, v.z), q.setFromAxisAngle(HAUT, v.a), s.setScalar(v.k))));
    im.castShadow = im.receiveShadow = true;
    im.computeBoundingSphere();
    scene.add(im);
    sortie.push(im);
  }
  return sortie;
}

// ---------- Éoliennes qui tournent : liste [x, z, taille] ; renvoie tourner(t) ----------
export function creerEoliennes(scene, liste) {
  const blanc = new THREE.MeshStandardMaterial({ color: '#e6e8ea', roughness: 0.45 }), n = liste.length;
  const mat3 = [new THREE.CylinderGeometry(0.42, 0.95, 30, 18).translate(0, 15, 0), new THREE.CapsuleGeometry(0.85, 3, 6, 14).rotateZ(Math.PI / 2).translate(0.7, 30.6, 0)];
  const fixe = new THREE.InstancedMesh(mergeGeometries(mat3), blanc, n);
  // pale : large au pied, fine et vrillée au bout
  const pale = new THREE.BoxGeometry(0.34, 13, 1.25, 1, 10, 1).translate(0, 6.9, 0), p = pale.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = (y - 0.4) / 13, l = k < 0.12 ? 0.5 + k * 4.2 : 1.05 - 0.92 * k, a = 0.5 * (1 - k), x = p.getX(i) * (1 - 0.8 * k), z = p.getZ(i) * l + 0.2 * (1 - k);
    p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a));
  }
  pale.computeVertexNormals();
  const parts = [new THREE.SphereGeometry(0.95, 16, 12).scale(1.3, 1, 1)];
  for (let i = 0; i < 3; i++) parts.push(pale.clone().rotateX((i / 3) * Math.PI * 2));
  const helice = new THREE.InstancedMesh(mergeGeometries(parts), blanc, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  liste.forEach(([x, z, k], i) => fixe.setMatrixAt(i, m.compose(v.set(x, 0, z), q.identity(), s.setScalar(k))));
  const tourner = (t) => {
    for (let i = 0; i < n; i++) helice.setMatrixAt(i, m.compose(v.set(liste[i][0] - 1.9 * liste[i][2], 30.6 * liste[i][2], liste[i][1]), q.setFromAxisAngle(X, t * (0.75 + i * 0.06) + i), s.setScalar(liste[i][2])));
    helice.instanceMatrix.needsUpdate = true;
  };
  tourner(0);
  fixe.castShadow = helice.castShadow = true;
  for (const o of [fixe, helice]) { o.computeBoundingSphere(); scene.add(o); }
  return tourner;
}

// ---------- Silos en tôle ondulée : liste [x, z, rayon, hauteur] ----------
function silos(scene, liste) {
  const L = [];
  for (const [x, z, r, h] of liste) {
    const profil = [], n = Math.round(h / 0.28);
    for (let i = 0; i <= n * 2; i++) profil.push(new THREE.Vector2(r + (i % 2 ? 0.05 : 0), (i / (n * 2)) * h));
    profil.push(new THREE.Vector2(r + 0.14, h), new THREE.Vector2(r + 0.14, h + 0.06), new THREE.Vector2(0.35, h + r * 0.62), new THREE.Vector2(0.35, h + r * 0.62 + 0.3), new THREE.Vector2(0, h + r * 0.62 + 0.35));
    L.push(new THREE.LatheGeometry(profil, 28).translate(x, 0, z).toNonIndexed());
    for (const s of [-0.25, 0.25]) L.push(new THREE.BoxGeometry(0.06, h, 0.06).translate(x + s, h / 2, z + r + 0.2).toNonIndexed()); // échelle
    for (let y = 0.4; y < h; y += 0.4) L.push(new THREE.BoxGeometry(0.5, 0.04, 0.04).translate(x, y, z + r + 0.2).toNonIndexed());
  }
  const g = mergeGeometries(L);
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#aeb6bb', metalness: 0.75, roughness: 0.42 }));
  o.castShadow = o.receiveShadow = true;
  scene.add(o);
}

/**
 * champs : [{ x0, z0, x1, z1, type }] type : colza, mais, chaume, labour, pre (avec vaches).
 * rives : points du bord de l'eau [x, z]. libre(x, z) : faux sur une route ou une voie. bottes : [x, z, lacet].
 */
export function creerCampagne(scene, { champs, rives, libre, bottes, eoliennes, tours, traces, mat, low }) {
  const tourner = creerEoliennes(scene, eoliennes);
  silos(scene, tours);
  const uT = { value: 0 }, COTE = 2.5, a = suite(57);
  const TEINTES = { colza: ['#ffffff', '#fff6d8', '#eef0c8'], mais: ['#ffffff', '#e6efd2', '#f3ecd0'], chaume: ['#ffffff', '#f0e2c4', '#e6d6b4'] };
  for (const type of ['colza', 'mais', 'chaume']) {
    const p = plante(type, COTE, type === 'mais' ? 3 : low ? 3 : 4, traces, uT);
    champs.filter((f) => f.type === type).forEach((f, i) => {
      const L = [];
      for (let x = f.x0 + COTE / 2; x < f.x1; x += COTE) for (let z = f.z0 + COTE / 2; z < f.z1; z += COTE) if (libre(x, z)) L.push([x, z, type === 'colza' ? Math.floor(a() * 4) * (Math.PI / 2) : Math.floor(a() * 2) * Math.PI]);
      semer(scene, p, L, TEINTES[type], 11 + i);
    });
  }
  for (const f of champs) if (f.type === 'labour') scene.add(labour(f, mat, traces));
  // roseaux au bord de l'eau
  const r = rives.filter(([x, z]) => libre(x, z) && a() < (low ? 0.5 : 0.8)).map(([x, z]) => [x + (a() - 0.5) * 1.2, z + (a() - 0.5) * 1.2, a() * 6.28]);
  if (r.length) semer(scene, plante('roseau', 1.7, 1, traces, uT), r, ['#ffffff', '#f4ffd0', '#ffeec0'], 5);
  // bottes de foin
  const b = botteFoin(), im = new THREE.InstancedMesh(b.geo, b.mat, bottes.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), un = new THREE.Vector3(1, 1, 1);
  bottes.forEach(([x, z, lacet], i) => im.setMatrixAt(i, M.compose(p.set(x, 0.78, z), q.setFromAxisAngle(HAUT, lacet), un)));
  im.castShadow = im.receiveShadow = true;
  im.computeBoundingSphere();
  scene.add(im);
  // vaches dans les prés
  const V = [];
  for (const f of champs) if (f.type === 'pre') {
    for (let essai = 0, n = 0; n < 11 && essai < 200; essai++) {
      const v = { x: f.x0 + 5 + a() * (f.x1 - f.x0 - 10), z: f.z0 + 5 + a() * (f.z1 - f.z0 - 10), a: a() * 6.28, k: 0.92 + a() * 0.16, broute: a() < 0.6 ? 1 : 0 };
      if (V.some((o) => Math.hypot(o.x - v.x, o.z - v.z) < 5)) continue;
      V.push(v); n++;
    }
  }
  if (V.length) troupeau(scene, V);
  return { temps(t) { uT.value = t; tourner(t); traces.envoyer(); } };
}
