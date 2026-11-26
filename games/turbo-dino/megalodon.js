// Mégalodon (requin géant, ~18 m) construit en code : il tourne dans le lac, l'aileron hors de l'eau,
// et jaillit gueule ouverte quand le joueur passe à côté (en alternance avec le mosasaure).
// Le corps ondule grâce à un petit ajout au shader (aucune animation de squelette).
import { THREE } from '@kit/three.js';
import { paint, mergeGeometries } from './models.js';
import { phaseInView } from './dinos.js';

const L = 18; // longueur du corps (sans la queue)
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Épaisseur relative le long du corps (t = 0 queue, 1 museau). */
function thickness(t) {
  const f = t < 0.68 ? Math.pow(Math.sin(((t / 0.68) * Math.PI) / 2), 0.9) : Math.pow(Math.cos((((t - 0.68) / 0.32) * Math.PI) / 2), 0.55);
  return 0.08 + 0.92 * f;
}

/** Corps lisse : anneaux elliptiques, dos sombre / ventre clair (contre-ombrage). */
function bodyGeometry(top, belly) {
  const S = 28, R = 16;
  const pos = [], col = [], idx = [];
  const cTop = new THREE.Color(top), cBelly = new THREE.Color(belly), c = new THREE.Color();
  for (let i = 0; i <= S; i++) {
    const t = i / S, z = -L / 2 + t * L, f = thickness(t);
    const h = 1.65 * f, w = 1.35 * f;
    const drop = smooth(0.8, 1, t) * -0.35; // museau un peu plongeant
    for (let j = 0; j < R; j++) {
      const a = (j / R) * Math.PI * 2, s = Math.sin(a);
      pos.push(Math.cos(a) * w, s * h * (s < 0 ? 0.85 : 1) + drop, z);
      c.copy(cBelly).lerp(cTop, smooth(-0.5, 0.1, s));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < S; i++)
    for (let j = 0; j < R; j++) {
      const a = i * R + j, b = i * R + ((j + 1) % R), c2 = a + R, d = b + R;
      idx.push(a, c2, b, b, c2, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Nageoire plate dans le plan vertical du corps : points [z, y]. */
function finYZ(points, th, color) {
  const sh = new THREE.Shape();
  points.forEach(([z, y], k) => (k ? sh.lineTo(-z, y) : sh.moveTo(-z, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-th / 2, 0, 0);
  return paint(g, color);
}

/** Triangle double face (nageoires pectorales). */
function tri(a, b, c, color) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3));
  return paint(g, color);
}

export function createMegalodon({ scene, look, lake }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const uniforms = { uTime: { value: 0 }, uAmp: { value: 0.9 } };
  // ondulation : décalage latéral qui grandit vers la queue
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float tailw = clamp((${(L * 0.3).toFixed(1)} - position.z) / ${L.toFixed(1)}, 0.0, 1.3);
        transformed.x += sin(uTime * 3.2 - position.z * 0.35) * uAmp * tailw * tailw;`);
  };

  const root = new THREE.Group();
  const swim = new THREE.Group(); // ce qui ondule
  root.add(swim);
  swim.add(new THREE.Mesh(bodyGeometry(look.megaTop, look.megaBelly), mat));

  const T = look.megaTop, D = look.megaDark;
  const finsGeo = mergeGeometries([
    finYZ([[2.2, 1.2], [0.4, 3.0], [-1.0, 4.2], [-1.6, 4.0], [-2.6, 1.2]], 0.28, T), // aileron dorsal
    finYZ([[-5.4, 0.7], [-6.2, 1.6], [-6.8, 0.5]], 0.18, T), // second dorsal
    finYZ([[-L / 2 + 1.4, 0.35], [-L / 2 - 1.2, 2.4], [-L / 2 - 3.2, 5.0], [-L / 2 - 2.0, 4.6], [-L / 2 - 0.9, 0.2]], 0.22, T), // queue haut
    finYZ([[-L / 2 + 1.4, -0.2], [-L / 2 - 1.4, -1.8], [-L / 2 - 2.8, -3.4], [-L / 2 - 1.8, -3.1], [-L / 2 - 0.8, -0.1]], 0.22, T), // queue bas
    tri([1.0, -0.7, 4.2], [5.2, -2.3, 0.6], [1.0, -0.8, 2.0], T), // pectorale gauche
    tri([-1.0, -0.7, 4.2], [-1.0, -0.8, 2.0], [-5.2, -2.3, 0.6], T), // pectorale droite
    paint(new THREE.SphereGeometry(0.18, 8, 6).translate(0.72, 0.25, L / 2 - 2.0), D), // yeux
    paint(new THREE.SphereGeometry(0.18, 8, 6).translate(-0.72, 0.25, L / 2 - 2.0), D),
    // fentes des ouïes
    ...[0, 1, 2, 3, 4].flatMap((k) => [-1, 1].map((s) => paint(new THREE.BoxGeometry(0.05, 0.9 - k * 0.08, 0.08).translate(s * 1.08, -0.05, L / 2 - 4.4 - k * 0.42), D))),
    // dents du haut, sous le museau
    ...Array.from({ length: 9 }, (_, k) => {
      const a = (k / 8 - 0.5) * 2.4;
      return paint(new THREE.ConeGeometry(0.11, 0.35, 4).rotateX(Math.PI).translate(Math.sin(a) * 0.75, -0.85, L / 2 - 2.4 + Math.cos(a) * 0.9), look.megaTeeth);
    }),
  ]);
  swim.add(new THREE.Mesh(finsGeo, mat));

  // mâchoire du bas (pivote pour ouvrir la gueule)
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.75, L / 2 - 3.6);
  jaw.add(new THREE.Mesh(mergeGeometries([
    paint(new THREE.BoxGeometry(1.7, 0.35, 2.6).translate(0, -0.15, 1.2), look.megaBelly),
    paint(new THREE.BoxGeometry(1.4, 0.06, 2.3).translate(0, 0.04, 1.15), look.megaMouth),
    ...Array.from({ length: 9 }, (_, k) => {
      const a = (k / 8 - 0.5) * 2.2;
      return paint(new THREE.ConeGeometry(0.1, 0.3, 4).translate(Math.sin(a) * 0.65, 0.18, 1.2 + Math.cos(a) * 0.95), look.megaTeeth);
    }),
  ]), new THREE.MeshLambertMaterial({ vertexColors: true })));
  root.add(jaw);
  scene.add(root);

  const R = lake.r * 0.75;
  const st = { phase: Math.PI, jump: -1, wait: 7.5, x: 0, y: -1.9, z: 0, ang: 0, pitch: 0, roll: 0, jaw: 0, time: 0 };
  const events = { splash: 0, x: 0, z: 0, wake: false, clac: 0 };
  // attaque : il jaillit sous le kart porté par le ptéranodon, gueule ouverte, et CLAC juste en dessous
  const atk = { on: false, x: 0, z: 0, ang: 0, top: 0, delay: 0, t: 0, D: 2.0, clac: false, out: false };
  /** x, z : point visé ; kartY : hauteur du kart à ce moment ; tMid : dans combien de secondes. */
  function attack(x, z, ang, kartY, tMid) {
    Object.assign(atk, { on: true, x, z, ang, top: kartY - 9.4, delay: Math.max(0, tMid - atk.D / 2), t: 0, clac: false, out: false });
    st.jump = -1;
  }

  function update(dt, player) {
    st.time += dt;
    if (atk.on && atk.delay <= 0) {
      atk.t += dt / atk.D;
      const u = Math.min(1, atk.t), s = Math.sin(Math.PI * u);
      st.x = atk.x;
      st.z = atk.z;
      st.ang = atk.ang;
      st.y = -9 + (atk.top + 9) * s;
      st.pitch = -1.25 * Math.sqrt(s); // presque à la verticale, le museau vers le kart
      st.roll = 0;
      st.jaw = u < 0.5 ? smooth(0.05, 0.35, u) : u < 0.56 ? 1 - (u - 0.5) / 0.06 : 0;
      if (!atk.clac && u >= 0.53) {
        atk.clac = true;
        events.clac++;
      }
      const above = st.y > -2;
      if (above !== atk.out) {
        atk.out = above;
        events.splash++;
        events.x = st.x;
        events.z = st.z;
      }
      if (u >= 1) {
        atk.on = false;
        st.wait = 6;
      }
      events.wake = false;
      uniforms.uTime.value = st.time;
      uniforms.uAmp.value = 0.25;
      return;
    }
    if (atk.on) atk.delay -= dt;
    st.phase -= (dt * 8.5) / R; // tourne dans l'autre sens que le mosasaure
    st.x = lake.x + Math.cos(st.phase) * R;
    st.z = lake.z + Math.sin(st.phase) * R;
    st.ang = Math.atan2(Math.sin(st.phase), -Math.cos(st.phase));
    const near = Math.hypot(player.x - lake.x, player.z - lake.z) < 150;
    if (st.jump < 0) {
      st.y = -1.9; // seul l'aileron sort de l'eau
      st.pitch = st.roll = 0;
      st.jaw *= Math.exp(-dt * 4);
      st.wait -= dt;
      events.wake = near;
      const p = st.wait <= 0 && !atk.on ? phaseInView(lake.x, lake.z, R, player, lake.seen) : null;
      if (p !== null) {
        st.phase = p; // il jaillit là où le joueur regarde
        st.x = lake.x + Math.cos(p) * R;
        st.z = lake.z + Math.sin(p) * R;
        st.jump = 0;
        events.splash++;
        events.x = st.x;
        events.z = st.z;
      }
    } else {
      events.wake = false;
      st.jump += dt / 2.6;
      const s = Math.sin(Math.PI * st.jump);
      st.y = -1.9 + 17 * s;
      st.pitch = -Math.cos(Math.PI * st.jump) * 1.0;
      st.roll = s * 0.35;
      st.jaw = Math.min(1, s * 1.6);
      if (st.jump >= 1) {
        st.jump = -1;
        st.wait = 9;
        events.splash++;
        events.x = st.x;
        events.z = st.z;
      }
    }
    uniforms.uTime.value = st.time;
    uniforms.uAmp.value = st.jump < 0 ? 0.9 : 0.35;
  }

  function render() {
    root.position.set(st.x, st.y, st.z);
    root.rotation.set(st.pitch, st.ang, st.roll, 'YXZ');
    jaw.rotation.x = st.jaw * 0.6;
  }

  /** Position de l'aileron (pour le sillage). */
  const fin = { x: 0, z: 0 };
  const finPos = () => {
    fin.x = st.x + Math.sin(st.ang) * -0.5;
    fin.z = st.z + Math.cos(st.ang) * -0.5;
    return fin;
  };

  return { update, render, events, finPos, attack, state: st, root };
}
