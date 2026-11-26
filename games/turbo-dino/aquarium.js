// Vie du bassin de l'aquarium : algues qui ondulent, coraux, bancs de poissons, bulles,
// et un mosasaure géant qui nage à côté du joueur, derrière la vitre, tout le long du tunnel.
import { THREE } from '@kit/three.js';
import { paint, mergeGeometries } from './models.js';
import { makeDino } from './dinos.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function createAquarium({ scene, track, look, rng, mosaModel }) {
  const aq = track.aquarium;
  if (!aq) return { update() {}, render() {} };
  const N = track.N, side = aq.side, len = (track.aqEnd - track.aqStart + N) % N;
  const out = track.wallAt + 0.8;
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
  const UP = THREE.Object3D.DEFAULT_UP;
  const uTime = { value: 0 };

  /** Un point au hasard dans l'eau du bassin, de part et d'autre du tunnel. */
  const spot = (margin = 1.5) => {
    const i = (track.aqStart + 2 + Math.floor(rng.range(0, len - 4))) % N;
    const outerSide = rng.chance(0.75); // le côté extérieur est bien plus large
    const lat = outerSide ? rng.range(out + margin, aq.outer - margin) : -rng.range(out + margin, aq.inner - margin);
    return { i, x: track.cx[i] + track.nx[i] * lat * side, z: track.cz[i] + track.nz[i] * lat * side };
  };
  const sway = (mat, amount) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
          transformed.x += sin(uTime * 1.3 + ph) * position.y * ${amount.toFixed(2)};
          transformed.z += cos(uTime * 1.1 + ph) * position.y * ${(amount * 0.6).toFixed(2)};`);
    };
    return mat;
  };

  // ---------- Algues (1 draw call, ondulent dans le shader) ----------
  {
    const geo = mergeGeometries([
      paint(new THREE.BoxGeometry(0.5, 1, 0.12, 1, 5).translate(0, 0.5, 0), look.seaweed),
      paint(new THREE.BoxGeometry(0.35, 0.8, 0.1, 1, 4).translate(0.3, 0.4, 0.2).rotateY(1.2), look.seaweed2),
    ]);
    const n = 440;
    const m = new THREE.InstancedMesh(geo, sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.12), n);
    for (let k = 0; k < n; k++) {
      const p = spot();
      const h = rng.range(2.5, 8);
      tmpQ.setFromAxisAngle(UP, rng.range(0, Math.PI * 2));
      m.setMatrixAt(k, tmpM.compose(tmpV.set(p.x, track.floorY, p.z), tmpQ, tmpS.set(rng.range(0.8, 1.6), h, 1)));
    }
    m.computeBoundingSphere();
    scene.add(m);
  }
  // ---------- Coraux et rochers ----------
  {
    const geo = mergeGeometries([
      paint(new THREE.DodecahedronGeometry(1, 0).scale(1.2, 0.7, 1), '#ffffff'),
      paint(new THREE.ConeGeometry(0.3, 1.6, 5).translate(0.4, 1, 0.2), '#ffffff'),
      paint(new THREE.ConeGeometry(0.25, 1.3, 5).translate(-0.5, 0.8, -0.1), '#ffffff'),
    ]);
    const n = 130;
    const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), n);
    const cols = [look.coral, look.coral2, look.rock, look.candyA];
    const c = new THREE.Color();
    for (let k = 0; k < n; k++) {
      const p = spot();
      const s = rng.range(0.7, 2.4);
      tmpQ.setFromAxisAngle(UP, rng.range(0, Math.PI * 2));
      m.setMatrixAt(k, tmpM.compose(tmpV.set(p.x, track.floorY, p.z), tmpQ, tmpS.setScalar(s)));
      m.setColorAt(k, c.set(cols[k % cols.length]));
    }
    m.computeBoundingSphere();
    scene.add(m);
  }

  // ---------- Bancs de poissons (1 draw call) ----------
  const SCHOOLS = 9, PER = 22;
  const fishGeo = mergeGeometries([
    paint(new THREE.SphereGeometry(0.5, 7, 5).scale(0.35, 0.6, 1.1), '#ffffff'),
    paint(new THREE.ConeGeometry(0.35, 0.6, 4).rotateX(Math.PI / 2).translate(0, 0, -0.75), '#ffffff'),
  ]);
  const fish = new THREE.InstancedMesh(fishGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), SCHOOLS * PER);
  fish.frustumCulled = false;
  scene.add(fish);
  const schools = [];
  {
    const cols = [look.candyB, look.accentFish, look.coral, '#ffffff', look.coral2, look.accentFish, look.candyB, look.coral, '#ffffff'];
    const c = new THREE.Color();
    for (let s = 0; s < SCHOOLS; s++) {
      const outerSide = s % 3 !== 2;
      schools.push({
        lat: outerSide ? rng.range(out + 4, aq.outer - 4) : -rng.range(out + 2.5, aq.inner - 2),
        y: rng.range(1.5, 5.5), speed: rng.range(0.05, 0.11), phase: rng.range(0, 6.3), size: rng.range(0.7, 1.4),
        offs: Array.from({ length: PER }, () => [rng.range(-3, 3), rng.range(-1.5, 1.5), rng.range(-4, 4), rng.range(0, 6.3)]),
      });
      for (let k = 0; k < PER; k++) fish.setColorAt(s * PER + k, c.set(cols[s]));
    }
  }

  // ---------- Bulles (1 draw call) ----------
  const BUB = 70;
  const bubbles = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.18, 1),
    new THREE.MeshLambertMaterial({ color: '#e8fbff', emissive: '#bfefff', emissiveIntensity: 0.4, transparent: true, opacity: 0.7 }),
    BUB,
  );
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  const bub = Array.from({ length: BUB }, () => {
    const p = spot(2);
    return { x: p.x, z: p.z, y: track.floorY + rng.range(0, 9), v: rng.range(1.2, 2.6), s: rng.range(0.6, 1.8) };
  });

  // ---------- Mosasaure géant ----------
  const MOSA_LEN = 46;
  const mosa = makeDino(mosaModel, MOSA_LEN, rng); // géant : il passe au-dessus de la voûte
  mosa.play('Nager');
  scene.add(mosa.root);
  const ms = { s: len * 0.5, dir: 1, x: 0, y: -4, z: 0, ang: 0, t: 0 };

  function update(dt, player, t) {
    uTime.value = t;
    // le mosasaure : devant le joueur dans le tunnel (bien visible), sinon il patrouille
    const rel = (player.idx - track.aqStart + N) % N; // échantillons depuis l'entrée
    const coming = (track.aqStart - player.idx + N) % N; // échantillons avant l'entrée
    let target;
    if (rel <= len) target = rel + 34 + Math.sin(t * 0.45) * 5; // assez loin devant pour le voir en entier
    else if (coming < 70) target = 18 - coming * 0.15;
    else target = len * (0.5 + 0.42 * Math.sin(t * 0.05));
    // il reste entièrement dans la cuve : son centre ne s'approche pas des bouts à moins d'une demi-longueur
    const halfS = (MOSA_LEN / 2 + 4) / track.step;
    target = clamp(target, halfS, len - halfS);
    const vmax = (34 / track.step) * dt;
    const ds = clamp(target - ms.s, -vmax, vmax);
    if (Math.abs(ds) > vmax * 0.05) ms.dir = ds > 0 ? 1 : -1;
    ms.s += ds;
    ms.t += dt;
    // position interpolée entre deux échantillons (mouvement fluide)
    const f = ms.s - Math.floor(ms.s);
    const i = (track.aqStart + Math.floor(ms.s)) % N, j = (i + 1) % N;
    const lat = (6 + Math.sin(ms.t * 0.35) * 4) * side; // il ondule au-dessus du tunnel, sans toucher les murs de la cuve
    const lx = track.cx[i] + (track.cx[j] - track.cx[i]) * f, lz = track.cz[i] + (track.cz[j] - track.cz[i]) * f;
    ms.x = lx + track.nx[i] * lat;
    ms.z = lz + track.nz[i] * lat;
    ms.y = track.hill[i] + track.tunnelH + 9 + Math.sin(ms.t * 0.6) * 1.2; // bien au-dessus de la voûte, à mi-hauteur de la cuve
    const a0 = track.ang[i], a1 = track.ang[j];
    ms.ang = a0 + Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) * f + (ms.dir < 0 ? Math.PI : 0);
    mosa.mixer.update(dt);

    // bulles qui montent
    for (const b of bub) {
      b.y += b.v * dt;
      if (b.y > aq.surface - 0.5) b.y = track.floorY;
    }
  }

  function render(t) {
    mosa.root.position.set(ms.x, ms.y, ms.z);
    mosa.root.rotation.set(0, ms.ang, Math.sin(ms.t * 0.7) * 0.08, 'YXZ');
    // poissons : chaque banc fait des allers-retours le long du tunnel
    for (let s = 0; s < SCHOOLS; s++) {
      const sc = schools[s];
      const u = Math.sin(t * sc.speed + sc.phase);
      const du = Math.cos(t * sc.speed + sc.phase);
      const i = (track.aqStart + 4 + Math.floor((u * 0.5 + 0.5) * (len - 8))) % N;
      const bx = track.cx[i] + track.nx[i] * sc.lat * side, bz = track.cz[i] + track.nz[i] * sc.lat * side;
      const ang = track.ang[i] + (du < 0 ? Math.PI : 0);
      const fx = Math.sin(ang), fz = Math.cos(ang);
      tmpQ.setFromAxisAngle(UP, ang);
      for (let k = 0; k < PER; k++) {
        const o = sc.offs[k];
        const wig = Math.sin(t * 3 + o[3]) * 0.6;
        tmpV.set(bx + o[0] * fz + o[2] * fx + wig * fz, track.hill[i] + sc.y + o[1] + Math.sin(t * 1.7 + o[3]) * 0.4, bz - o[0] * fx + o[2] * fz - wig * fx);
        fish.setMatrixAt(s * PER + k, tmpM.compose(tmpV, tmpQ, tmpS.setScalar(sc.size)));
      }
    }
    fish.instanceMatrix.needsUpdate = true;
    tmpQ.identity();
    for (let k = 0; k < BUB; k++) {
      const b = bub[k];
      bubbles.setMatrixAt(k, tmpM.compose(tmpV.set(b.x + Math.sin(b.y * 2 + k) * 0.3, b.y, b.z), tmpQ, tmpS.setScalar(b.s)));
    }
    bubbles.instanceMatrix.needsUpdate = true;
  }

  return { update, render, mosa: ms };
}
