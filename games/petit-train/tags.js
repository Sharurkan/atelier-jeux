// Tags et graffitis au bord des voies : pignons, hangars, murets, armoires. Mots inventés, peints à la bombe dans une toile.
import { THREE } from '@kit/three.js';
import { hash2 } from './sol.js';

export const murs = new Map(); // emplacements remplis par batiments.js, abords.js et bord.js : { x, y, z (milieu du bas), nx, nz, w, h, k }
export const noter = (cle, o) => { if (murs.size > 3000) murs.delete(murs.keys().next().value); murs.set(cle, o); };
const MOTS = ['ZORK', 'NOKA', 'SMEK', 'ROTZ', 'KAEB', 'OZIR', 'TRAK', 'BLIP', 'MOXE', 'RUKO', 'SAFE', 'WIZ', 'KRUM', 'YODO', 'PEKS', 'L97'];
const TEINTES = [['#c9d4dc', '#16181b'], ['#2f6fb5', '#0f1a2c'], ['#d8d8d2', '#8f1f24'], ['#e0b52a', '#1a1a1a'], ['#6fae4f', '#12240f'], ['#b04a9a', '#1c0f1e'], ['#d9672a', '#23140c'], ['#17181a', null], ['#8b1d22', null], ['#1f3c7a', null]];
const N = 4;

export function createTags({ scene, low }) {
  const PX = low ? 128 : 256, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = N * PX;
  MOTS.forEach((mot, k) => {
    g.save(); g.translate((k % N) * PX, Math.floor(k / N) * PX); g.scale(PX / 256, PX / 256);
    g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
    const [plein, bord] = TEINTES[(k * 7) % TEINTES.length], simple = !bord;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    [...mot].forEach((l, i) => { // lettres serrées, penchées, plus ou moins hautes
      const n = mot.length, x = 128 + (i - (n - 1) / 2) * (simple ? 40 : 56), h = hash2(k, i + 3);
      g.save(); g.translate(x, 128 + (h - 0.5) * 26); g.rotate((h - 0.5) * 0.5); g.transform(1, 0, -0.16, simple ? 1.5 : 1.75, 0, 0);
      g.font = simple ? `italic 62px "Comic Sans MS", cursive` : `900 84px Impact, "Arial Black", sans-serif`;
      if (simple) { g.strokeStyle = plein; g.lineWidth = 4.5; g.strokeText(l, 0, 0); } else {
        g.strokeStyle = bord; g.lineWidth = 17; g.strokeText(l, 3, 3);
        const d = g.createLinearGradient(0, -40, 0, 40); d.addColorStop(0, '#f1f1ec'); d.addColorStop(0.45, plein); d.addColorStop(1, plein); g.fillStyle = d; g.fillText(l, 0, 0);
        g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; g.strokeText(l, -1.5, -1.5);
      }
      g.restore();
    });
    if (simple) { g.strokeStyle = plein; g.lineWidth = 5; g.beginPath(); g.moveTo(40, 196); g.quadraticCurveTo(140, 170 + hash2(k, 9) * 40, 226, 188); g.stroke(); }
    g.strokeStyle = simple ? plein : bord; g.lineWidth = 2.5; // coulures
    for (let i = 0; i < 5; i++) { const x = 50 + hash2(k, i + 20) * 160; g.beginPath(); g.moveTo(x, 165); g.lineTo(x, 175 + hash2(k, i + 30) * 45); g.stroke(); }
    g.globalCompositeOperation = 'destination-out'; // peinture usée
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${0.15 + hash2(i, k) * 0.5})`; g.fillRect(hash2(i, k + 40) * 256, hash2(i, k + 60) * 256, 1 + hash2(i, 5) * 6, 1 + hash2(i, 6) * 2.5); }
    g.restore();
  });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = low ? 2 : 8;
  const max = low ? 24 : 90, geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  geo.setAttribute('aCase', new THREE.InstancedBufferAttribute(new Float32Array(max), 1));
  const mat = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, opacity: 0.88, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCase;').replace('#include <uv_vertex>', `#include <uv_vertex>\n  vMapUv = ( vec2( mod( aCase, ${N}.0 ), ${N - 1}.0 - floor( aCase / ${N}.0 ) ) + vMapUv * 0.98 + 0.01 ) / ${N}.0;`); };
  mat.customProgramCacheKey = () => 'tags';
  const lot = new THREE.InstancedMesh(geo, mat, max);
  lot.frustumCulled = false; lot.visible = false; lot.count = 0; lot.receiveShadow = true;
  scene.add(lot);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let der = [1e9, 0], nb = 0;
  function update(x, z) {
    if (Math.hypot(x - der[0], z - der[1]) < 20 && nb === murs.size) return;
    der = [x, z]; nb = murs.size;
    const L = [];
    for (const m of murs.values()) { const d = Math.hypot(m.x - x, m.z - z); if (d < (low ? 160 : 420)) L.push([d, m]); }
    L.sort((a, b) => a[0] - b[0]);
    lot.count = Math.min(max, L.length);
    for (let i = 0; i < lot.count; i++) {
      const m = L[i][1];
      lot.setMatrixAt(i, m4.compose(p3.set(m.x + m.nx * 0.02, m.y, m.z + m.nz * 0.02), q4.setFromAxisAngle(UP, Math.atan2(m.nx, m.nz)), s3.set(m.w, m.h, 1)));
      geo.attributes.aCase.array[i] = (m.k * 7) % MOTS.length;
    }
    lot.visible = lot.count > 0; lot.instanceMatrix.needsUpdate = true; geo.attributes.aCase.needsUpdate = true;
  }
  return { update, lot };
}
