// 3e tour : le mosasaure a cassé le tuyau de verre. Sa tête passe par un trou dans la vitre (mosaspiral.js),
// la vitre est fêlée tout autour, des filets d'eau jaillissent du trou et une flaque couvre la route.
// Tout est visuel : rien ne change pour la course (on roule dans la flaque, ça éclabousse).
import { THREE } from '@kit/three.js';

const B = {
  jets: 12, // filets d'eau autour du trou
  drops: 22, // gouttes par filet
  puddle: 34, // m de route mouillée
};

export function createTubeBreach({ scene, track, look, breach }) {
  const N = track.N, i0 = breach.i, h = breach.h;
  const tx = track.cx[(i0 + 1) % N] - track.cx[i0], tz = track.cz[(i0 + 1) % N] - track.cz[i0];
  const tl = Math.hypot(tx, tz), Tx = tx / tl, Tz = tz / tl; // le long du tuyau
  // trou sur la voûte de verre : demi-ellipse de largeur out, hauteur tunnelH
  const out = track.wallAt + 0.8, H = track.tunnelH, yUp = breach.y - h;
  const th = Math.asin(Math.min(0.95, yUp / H));
  const latHole = Math.cos(th) * out;
  const C = new THREE.Vector3(track.cx[i0] + breach.nx * latHole, h + yUp, track.cz[i0] + breach.nz * latHole);
  breach.x = C.x; breach.y = C.y; breach.z = C.z;
  // repère de la vitre au trou : A le long du tuyau, E le long de l'arc (vers le haut), Nin vers l'intérieur
  const A = new THREE.Vector3(Tx, 0, Tz);
  const E = new THREE.Vector3(-breach.nx * Math.sin(th) * out, Math.cos(th) * H, -breach.nz * Math.sin(th) * out).normalize();
  const Nin = new THREE.Vector3().crossVectors(A, E).normalize();
  if (Nin.x * breach.nx + Nin.z * breach.nz > 0) Nin.negate();
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  // ---------- fêlures : traits blancs en étoile, avec des anneaux brisés ----------
  {
    const pts = [];
    const P = (a, e) => C.clone().addScaledVector(A, a).addScaledVector(E, e).addScaledVector(Nin, 0.06);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 16; k++) {
      let ang = (k / 16) * Math.PI * 2 + rnd() * 0.3, r = 2.2;
      let p = P(Math.cos(ang) * r, Math.sin(ang) * r);
      const len = 4 + rnd() * 5;
      while (r < len) {
        const r2 = r + 0.7 + rnd() * 0.9;
        ang += (rnd() - 0.5) * 0.35;
        const q = P(Math.cos(ang) * r2, Math.sin(ang) * r2);
        pts.push(p, q);
        p = q;
        r = r2;
      }
    }
    for (const rr of [2.6, 4.2]) {
      for (let k = 0; k < 20; k++) {
        if (rnd() < 0.35) continue;
        const a0 = (k / 20) * Math.PI * 2, a1 = a0 + Math.PI * 2 / 20;
        const r0 = rr + (rnd() - 0.5) * 0.4, r1 = rr + (rnd() - 0.5) * 0.4;
        pts.push(P(Math.cos(a0) * r0, Math.sin(a0) * r0), P(Math.cos(a1) * r1, Math.sin(a1) * r1));
      }
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    group.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, fog: false })));
    // bord du trou : éclats de verre (petits triangles clairs)
    const shards = [];
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2, r = 2 + rnd() * 0.4, w = 0.35 + rnd() * 0.5;
      shards.push(P(Math.cos(a) * r, Math.sin(a) * r), P(Math.cos(a + 0.14) * (r + w), Math.sin(a + 0.14) * (r + w)), P(Math.cos(a - 0.14) * (r + w * 0.7), Math.sin(a - 0.14) * (r + w * 0.7)));
    }
    const sg = new THREE.BufferGeometry().setFromPoints(shards);
    group.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: look.glass, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, fog: false })));
  }

  // ---------- filets d'eau : gouttes qui jaillissent du bord du trou et retombent sur la route ----------
  const NJ = B.jets, ND = B.drops;
  const drop = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 6, 4).scale(1, 1, 3), new THREE.MeshBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.85, depthWrite: false, fog: false }), NJ * ND);
  drop.frustumCulled = false;
  group.add(drop);
  const jets = [];
  for (let k = 0; k < NJ; k++) {
    const a = -0.5 + (k / (NJ - 1)) * (Math.PI + 1); // (moitié haute : au-dessus de la route)
    // (les filets partent des fêlures de la vitre, autour du trou et à l'écart de la tête : pas du mosasaure)
    const rr = 3.6 + (k % 3) * 1.1, dA = (k % 2 ? 1 : -1) * 2.5; // (décalés le long du tuyau, devant et derrière la tête)
    const o = C.clone().addScaledVector(A, Math.cos(a) * rr + dA).addScaledVector(E, Math.sin(a) * rr * 0.8).addScaledVector(Nin, 0.1);
    // vers l'intérieur du tuyau, un peu vers l'extérieur du trou
    const v = Nin.clone().multiplyScalar(5.5 + (k % 3) * 1.2).addScaledVector(A, Math.cos(a) * 0.8 + dA * 0.2).addScaledVector(E, Math.sin(a) * 0.6);
    jets.push({ o, v, ph: k * 0.37 });
  }
  const GRAV = 9.8;

  // ---------- flaque sur la route, qui ondule ----------
  const uTime = { value: 0 };
  {
    const pos = [], n = Math.round(B.puddle / track.step), half = track.half + 0.2;
    for (let k = -n / 2; k < n / 2; k++) {
      const i = (i0 + Math.round(k) + N) % N, j = (i + 1) % N;
      const fade = (kk) => 1 - Math.abs(kk) / (n / 2); // (la flaque s'amincit aux bouts)
      const wi = half * Math.min(1, fade(k) * 2.5), wj = half * Math.min(1, fade(k + 1) * 2.5);
      const p = (ii, lat) => [track.cx[ii] + track.nx[ii] * lat, track.hill[ii] + 0.07, track.cz[ii] + track.nz[ii] * lat];
      pos.push(...p(i, -wi), ...p(i, wi), ...p(j, -wj), ...p(i, wi), ...p(j, wj), ...p(j, -wj));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.MeshBasicMaterial({ color: look.shallowWater, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vW;')
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          float rip = sin(length(vW.xz - vec2(${C.x.toFixed(2)}, ${C.z.toFixed(2)})) * 2.2 - uTime * 5.0) * 0.5 + 0.5;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), rip * rip * 0.35);`);
    };
    m.customProgramCacheKey = () => 'flaque-casse';
    group.add(new THREE.Mesh(g, m));
  }

  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(1, 1, 1), vel = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  let t = 0;
  return {
    /** Centre de la flaque (échantillon de piste) : main.js fait éclabousser le kart qui la traverse. */
    i0, half: Math.round(B.puddle / track.step / 2),
    // obstacle : côté de la route (signe du lat des karts) et bout du museau (m du centre)
    side: Math.sign(breach.nx * track.nx[i0] + breach.nz * track.nz[i0]) || 1,
    headLat: breach.lat - 0.6,
    headHalf: Math.ceil(2 / track.step),
    update(dt, on) {
      group.visible = on;
      if (!on) return;
      t += dt;
      uTime.value = t;
    },
    render() {
      if (!group.visible) return;
      for (let k = 0; k < NJ; k++) {
        const jt = jets[k];
        for (let d = 0; d < ND; d++) {
          const u = ((t * 0.9 + jt.ph + d / ND) % 1) * 1.1; // (s : temps de vol de la goutte)
          tmpV.copy(jt.o).addScaledVector(jt.v, u);
          tmpV.y -= 0.5 * GRAV * u * u;
          vel.copy(jt.v);
          vel.y -= GRAV * u;
          tmpQ.setFromUnitVectors(Z, vel.normalize());
          const under = tmpV.y < h + 0.1;
          tmpS.setScalar(under ? 0.001 : 1 - u * 0.4);
          drop.setMatrixAt(k * ND + d, tmpM.compose(tmpV, tmpQ, tmpS));
        }
      }
      drop.instanceMatrix.needsUpdate = true;
    },
  };
}
