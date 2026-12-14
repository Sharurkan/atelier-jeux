// Pluie autour de la cabine : traits fins qui tombent (1 seul draw call), visuel uniquement.
import { THREE } from '@kit/three.js';
import { fxRng, isTouch } from '@kit/index.js';

const N = isTouch ? 1100 : 2600;
const BOX = { x: 30, y: 16, z: 40 };

export function createRain(scene) {
  const pos = new Float32Array(N * 6);
  const P = Array.from({ length: N }, () => ({ x: (fxRng.next() - 0.5) * BOX.x * 2, y: fxRng.next() * BOX.y, z: (fxRng.next() - 0.5) * BOX.z * 2 }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.LineBasicMaterial({ color: '#c9d2da', transparent: true, opacity: 0.35, depthWrite: false });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.visible = false;
  scene.add(lines);
  const last = new THREE.Vector3();
  let hasLast = false;

  // cam : position monde de la caméra ; fx, fz : direction du train ; v : m/s ; k : intensité 0..1
  function update(dt, cam, fx, fz, v, k, A, phares = 1) {
    lines.visible = k > 0.01;
    if (!lines.visible) { hasLast = false; return; }
    mat.opacity = (0.14 + 0.24 * k) * (0.35 + 0.65 * A.clarte) + 0.06 * A.nuit * phares;
    mat.color.copy(A.u.uBrume.value).multiplyScalar(1.15).addScalar(0.02 + 0.3 * A.nuit * phares * 0.5);
    // les gouttes restent dans le monde : on les décale quand la caméra bouge
    const dx = hasLast ? cam.x - last.x : 0;
    const dz = hasLast ? cam.z - last.z : 0;
    last.copy(cam);
    hasLast = true;
    const fall = (6 + 4 * k) * dt;
    const n = Math.floor(N * (0.2 + 0.8 * k));
    for (let i = 0; i < N; i++) {
      const p = P[i];
      p.x -= dx;
      p.z -= dz;
      p.y -= fall;
      if (p.y < -3) p.y += BOX.y;
      if (p.x < -BOX.x) p.x += BOX.x * 2; else if (p.x > BOX.x) p.x -= BOX.x * 2;
      if (p.z < -BOX.z) p.z += BOX.z * 2; else if (p.z > BOX.z) p.z -= BOX.z * 2;
      const j = i * 6;
      if (i >= n) { pos[j] = pos[j + 3] = 1e5; continue; }
      // trait incliné par la vitesse relative (le train avance dans la pluie)
      const len = 0.16 + 0.42 * k;
      pos[j] = cam.x + p.x;
      pos[j + 1] = cam.y + p.y - 6;
      pos[j + 2] = cam.z + p.z;
      pos[j + 3] = pos[j] + fx * v * 0.03;
      pos[j + 4] = pos[j + 1] + len;
      pos[j + 5] = pos[j + 2] + fz * v * 0.03;
    }
    geo.attributes.position.needsUpdate = true;
  }
  return { update };
}
