// Particules 3D : un seul THREE.Points, pool fixe (1 draw call pour toutes).
import * as THREE from 'three';
import { fxRng } from './rng.js';
import { juice } from './juice.js';

export function createParticles3D(scene, { max = 2000, size = 0.22 } = {}) {
  const pos = new Float32Array(max * 3);
  const col = new Float32Array(max * 3);
  const vel = new Float32Array(max * 3);
  const life = new Float32Array(max);
  const grav = new Float32Array(max);
  for (let i = 0; i < max; i++) pos[i * 3 + 1] = -1e5; // cachées

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  const colAttr = new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', colAttr);
  const mat = new THREE.PointsMaterial({ size, vertexColors: true, sizeAttenuation: true, depthWrite: false });
  // particules rondes (et pas carrées) : on jette les coins du point
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'void main() {\n  if (length(gl_PointCoord - 0.5) > 0.5) discard;');
  };
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  let cursor = 0;
  const tmp = new THREE.Color();
  const rnd = (v) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * fxRng.next() : v);

  function burst({ position, count = 24, speed = [2, 6], lift = 3, lifeTime = [0.4, 0.9], colors = ['#ffffff'], gravity = -12 }) {
    for (let n = 0; n < count; n++) {
      const i = cursor;
      cursor = (cursor + 1) % max;
      const a = fxRng.next() * Math.PI * 2;
      const up = fxRng.next();
      const sp = rnd(speed);
      pos[i * 3] = position.x;
      pos[i * 3 + 1] = position.y;
      pos[i * 3 + 2] = position.z;
      vel[i * 3] = Math.cos(a) * sp * (1 - up * 0.5);
      vel[i * 3 + 1] = up * sp + lift;
      vel[i * 3 + 2] = Math.sin(a) * sp * (1 - up * 0.5);
      life[i] = rnd(lifeTime);
      grav[i] = gravity;
      tmp.set(colors[(fxRng.next() * colors.length) | 0]);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }
    colAttr.needsUpdate = true;
  }

  function update(dt) {
    for (let i = 0; i < max; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      if (life[i] <= 0) {
        pos[i * 3 + 1] = -1e5;
        continue;
      }
      vel[i * 3 + 1] += grav[i] * dt;
      pos[i * 3] += vel[i * 3] * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
    }
    posAttr.needsUpdate = true;
  }

  juice.addSystem(update);
  return { points, burst };
}
