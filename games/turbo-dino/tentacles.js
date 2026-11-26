// Tentacules géants dans le lac : un monstre caché sous l'eau. Pendant la traversée (le kart porté
// par le ptéranodon), trois tentacules jaillissent sur les côtés, s'enroulent vers le kart et le
// ratent de peu ; le reste du temps, un bout de tentacule ondule à la surface de temps en temps.
// Chaque tentacule : un tube effilé avec ventouses, plié dans le shader (1 draw call pour tous).
import { THREE } from '@kit/three.js';
import { paint, mergeGeometries } from './models.js';

const L = 16; // longueur d'un tentacule (m)

function tentacleGeometry(skin, suckers) {
  // tube le long de +Y, effilé ; ventouses (petits disques clairs) sur la face +Z
  const parts = [];
  const tube = new THREE.CylinderGeometry(0.18, 1.6, L, 12, 32, true).translate(0, L / 2, 0);
  parts.push(paint(tube, skin));
  for (let k = 1; k < 16; k++) {
    const t = k / 16, r = 1.6 - t * 1.4;
    parts.push(paint(new THREE.CylinderGeometry(r * 0.38, r * 0.42, 0.12, 8).rotateX(Math.PI / 2).translate(0, t * L, r * 0.92), suckers));
  }
  return mergeGeometries(parts);
}

export function createTentacles({ scene, look, lake }) {
  const COUNT = 4;
  const uniforms = { uCurl: { value: new Float32Array(COUNT) }, uTime: { value: 0 } };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  // pliage : chaque instance a sa propre courbure (attribut aCurl), le tentacule s'enroule vers +Z
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aCurl;\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float t = clamp(position.y / ${L.toFixed(1)}, 0.0, 1.0);
        // droit sur le bas, il s'enroule seulement sur le haut (crochet), ondulation légère
        float k = smoothstep(0.45, 1.0, t);
        float bend = aCurl * k * k * 3.0 + sin(uTime * 3.0 + t * 5.0 + aCurl * 7.0) * 0.12 * t;
        float c = cos(bend), s = sin(bend);
        // la partie haute tourne autour d'un pivot situé à 45 % de la longueur
        float py = 0.45 * ${L.toFixed(1)};
        float y = transformed.y - py, z = transformed.z;
        if (y > 0.0) {
          transformed.y = py + y * c - z * s;
          transformed.z = y * s + z * c;
        }`);
  };
  const geo = tentacleGeometry(look.tentacle, look.tentacleIn);
  const curl = new Float32Array(COUNT);
  geo.setAttribute('aCurl', new THREE.InstancedBufferAttribute(curl, 1));
  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
  // état de chaque tentacule : base (x, z), direction vers la cible, hauteur (0 = sous l'eau, 1 = sorti)
  const ts = Array.from({ length: COUNT }, (_, k) => ({ x: lake.x, z: lake.z, face: 0, out: 0, want: 0, curl: 0.2, t: -1, delay: 0, idle: 6 + k * 3.7, k }));
  const events = { splash: 0, x: 0, z: 0, grab: 0 };

  /** Le kart traverse le lac : les tentacules sortent autour de sa trajectoire (x, z, cap, durée). */
  function attack(px, pz, ang, duration, speed = 25) {
    const nx = Math.cos(ang), nz = -Math.sin(ang); // perpendiculaire au cap (cap 0 = +Z)
    const fx = Math.sin(ang), fz = Math.cos(ang);
    // [côté, instant (fraction de la traversée)] ; chacun sort un peu devant l'endroit où sera le kart
    const plan = [[8, 0.12], [-9, 0.35], [7, 0.58]];
    for (let k = 0; k < 3; k++) {
      const [side, at] = plan[k], t = ts[k];
      const ahead = speed * duration * at + 14;
      t.x = px + fx * ahead + nx * side;
      t.z = pz + fz * ahead + nz * side;
      t.face = Math.atan2(-side * nx, -side * nz); // le tentacule s'enroule vers la trajectoire
      t.delay = duration * at;
      t.t = 0;
    }
  }

  function update(dt, time) {
    uniforms.uTime.value = time;
    for (const t of ts) {
      if (t.t >= 0) {
        // attaque : attente, sortie rapide, coup vers le kart, retour sous l'eau
        if (t.delay > 0) {
          t.delay -= dt;
          continue;
        }
        if (t.t === 0) {
          events.splash++;
          events.x = t.x;
          events.z = t.z;
        }
        t.t += dt;
        const u = t.t / 2.4;
        t.out = u < 0.25 ? u / 0.25 : u < 0.7 ? 1 : Math.max(0, 1 - (u - 0.7) / 0.3);
        t.curl = 0.15 + Math.max(0, Math.min(1, (u - 0.2) / 0.3)) * 0.9; // il s'enroule (rate le kart de peu)
        if (u > 0.4 && u - dt / 2.4 <= 0.4) events.grab++;
        if (u >= 1) {
          t.t = -1;
          t.out = 0;
          t.idle = 7 + t.k * 2.3;
        }
      } else {
        // au repos : de temps en temps un bout de tentacule ondule hors de l'eau, puis replonge
        t.idle -= dt;
        if (t.idle < 0) {
          const a = time * 0.37 + t.k * 1.9;
          t.x = lake.x + Math.cos(a) * lake.r * 0.5;
          t.z = lake.z + Math.sin(a) * lake.r * 0.5;
          t.face = a;
          t.want = 0.35;
          if (t.idle < -4) t.idle = 9 + t.k * 3.1;
        } else t.want = 0;
        t.out += (t.want - t.out) * Math.min(1, dt * 2);
        t.curl = 0.5 + Math.sin(time * 1.3 + t.k) * 0.3;
      }
    }
  }

  function render() {
    for (let k = 0; k < COUNT; k++) {
      const t = ts[k];
      const h = -L + t.out * (L * 0.95) - 0.6; // monte depuis le fond du lac
      tmpE.set(0, t.face, 0);
      tmpQ.setFromEuler(tmpE);
      const s = t.out > 0.001 ? 1 : 0.0001;
      mesh.setMatrixAt(k, tmpM.compose(tmpV.set(t.x, h, t.z), tmpQ, tmpS.set(s, s, s)));
      curl[k] = t.curl;
    }
    mesh.instanceMatrix.needsUpdate = true;
    geo.attributes.aCurl.needsUpdate = true;
  }

  const dbg = () => ts.map((x) => [Math.round(x.x), Math.round(x.z), +x.out.toFixed(2), +x.t.toFixed(2), +x.delay.toFixed(2)]);
  return { update, render, attack, events, dbg };
}
