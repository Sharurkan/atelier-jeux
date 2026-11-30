// 3e tour : le mosasaure a cassé le tuyau de verre. Son corps traverse la vitre (mosaspiral.js) :
// le trou est centré là où le corps passe à travers la voûte. Autour : vitre fêlée, éclats,
// jets d'eau continus qui sortent des fêlures et s'écrasent sur la route (gerbes, écume), flaque qui ondule.
// Tout est visuel : rien ne change pour la course, à part la tête qui bloque un côté (main.js).
import { THREE } from '@kit/three.js';

const B = {
  holeR: 3.3, // m : rayon du trou (le corps fait environ 6 m d'épaisseur)
  jets: 9, // jets d'eau qui sortent des fêlures
  spray: 140, // gouttelettes des gerbes au sol
  puddle: 40, // m de route mouillée
};

// bruit de valeur 2D en GLSL (pour l'eau : ondulations, filets, écume)
const NOISE = `
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int k = 0; k < 4; k++) { s += a * vn(p); p *= 2.03; a *= 0.5; } return s; }`;

export function createTubeBreach({ scene, track, look, breach }) {
  const N = track.N, step = track.step, out = track.wallAt + 0.8, H = track.tunnelH;
  // ---------- où le corps traverse la voûte (ellipse : lat = cos·out, haut = sin·H) ----------
  let dC = 0;
  for (let d = 0; d < 20; d += 0.05) {
    const b = breach.bodyAt(d);
    if ((b.lat / out) ** 2 + (b.up / H) ** 2 >= 1) { dC = d; break; }
  }
  const bc = breach.bodyAt(dC);
  const s0 = breach.u / step - dC / step + track.aqStart; // (échantillon fractionnaire du point de passage)
  const iC = ((Math.floor(s0) % N) + N) % N, jC = (iC + 1) % N, fC = s0 - Math.floor(s0);
  const nx = breach.nx, nz = breach.nz, h = track.hill[iC];
  const cx = track.cx[iC] + (track.cx[jC] - track.cx[iC]) * fC, cz = track.cz[iC] + (track.cz[jC] - track.cz[iC]) * fC;
  const th = Math.atan2(bc.up / H, bc.lat / out);
  const C = new THREE.Vector3(cx + nx * Math.cos(th) * out, h + Math.sin(th) * H, cz + nz * Math.cos(th) * out);
  // repère de la vitre au trou : A le long du tuyau, E le long de l'arc (vers le haut), Nin vers l'intérieur
  const A = new THREE.Vector3(track.cx[jC] - track.cx[iC], 0, track.cz[jC] - track.cz[iC]).normalize();
  const E = new THREE.Vector3(-nx * Math.sin(th) * out, Math.cos(th) * H, -nz * Math.sin(th) * out).normalize();
  const Nin = new THREE.Vector3().crossVectors(A, E).normalize();
  if (Nin.x * nx + Nin.z * nz > 0) Nin.negate();
  const i0 = breach.i; // (le museau : centre de la flaque)
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const uTime = { value: 0 };
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const P = (a, e, n = 0.05) => C.clone().addScaledVector(A, a).addScaledVector(E, e).addScaledVector(Nin, n);
  const R = B.holeR;

  // ---------- fêlures en étoile et anneaux brisés, éclats de verre sur le bord ----------
  {
    const pts = [];
    for (let k = 0; k < 18; k++) {
      let ang = (k / 18) * Math.PI * 2 + rnd() * 0.3, r = R;
      let p = P(Math.cos(ang) * r, Math.sin(ang) * r);
      const len = R + 2.5 + rnd() * 4;
      while (r < len) {
        const r2 = r + 0.6 + rnd() * 0.9;
        ang += (rnd() - 0.5) * 0.35;
        const q = P(Math.cos(ang) * r2, Math.sin(ang) * r2);
        pts.push(p, q);
        p = q;
        r = r2;
      }
    }
    for (const rr of [R + 0.6, R + 2]) {
      for (let k = 0; k < 22; k++) {
        if (rnd() < 0.35) continue;
        const a0 = (k / 22) * Math.PI * 2, a1 = a0 + Math.PI * 2 / 22;
        const r0 = rr + (rnd() - 0.5) * 0.4, r1 = rr + (rnd() - 0.5) * 0.4;
        pts.push(P(Math.cos(a0) * r0, Math.sin(a0) * r0), P(Math.cos(a1) * r1, Math.sin(a1) * r1));
      }
    }
    group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, fog: false })));
    const shards = [];
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * Math.PI * 2, r = R - 0.1 + rnd() * 0.3, w = 0.3 + rnd() * 0.45;
      shards.push(P(Math.cos(a) * r, Math.sin(a) * r), P(Math.cos(a + 0.12) * (r + w), Math.sin(a + 0.12) * (r + w)), P(Math.cos(a - 0.12) * (r + w * 0.7), Math.sin(a - 0.12) * (r + w * 0.7)));
    }
    group.add(new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(shards), new THREE.MeshBasicMaterial({ color: look.glass, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, fog: false })));
  }

  // ---------- jets : filets d'eau continus (tubes le long d'une parabole), transparents, qui ruissellent ----------
  const GRAV = 9.8;
  const landings = [];
  {
    const pos = [], tt = [], rad = 7, seg = 22;
    for (let k = 0; k < B.jets; k++) {
      // sortie : sur une fêlure, juste au bord du trou, moitié haute (au-dessus de la route)
      const a = -0.35 + (k / (B.jets - 1)) * (Math.PI + 0.7) + (rnd() - 0.5) * 0.15;
      const r0 = R + 0.15 + rnd() * 0.6;
      const o = P(Math.cos(a) * r0, Math.sin(a) * r0, 0.1);
      const v = Nin.clone().multiplyScalar(3.5 + rnd() * 3).addScaledVector(A, Math.cos(a) * (0.6 + rnd())).addScaledVector(E, Math.sin(a) * 0.5);
      // durée de vol jusqu'à la route
      const roadY = h + 0.05;
      const tMax = (v.y + Math.sqrt(v.y * v.y + 2 * GRAV * Math.max(0.1, o.y - roadY))) / GRAV;
      const at = (t) => new THREE.Vector3(o.x + v.x * t, o.y + v.y * t - 0.5 * GRAV * t * t, o.z + v.z * t);
      landings.push(at(tMax));
      const r = (u) => 0.035 + u * 0.09 + (k % 3) * 0.012; // (s'épaissit en tombant)
      const ring = [];
      for (let q = 0; q <= seg; q++) {
        const u = q / seg, p = at(u * tMax), p2 = at(Math.min(1, u + 0.01) * tMax), p1 = at(Math.max(0, u - 0.01) * tMax);
        const T = p2.sub(p1).normalize(), S1 = new THREE.Vector3().crossVectors(T, Math.abs(T.y) > 0.9 ? A : new THREE.Vector3(0, 1, 0)).normalize(), S2 = new THREE.Vector3().crossVectors(T, S1);
        const rr = r(u), rs = [];
        for (let j = 0; j < rad; j++) { const g = (j / rad) * Math.PI * 2; rs.push(p.clone().addScaledVector(S1, Math.cos(g) * rr).addScaledVector(S2, Math.sin(g) * rr)); }
        ring.push(rs);
      }
      for (let q = 0; q < seg; q++) {
        for (let j = 0; j < rad; j++) {
          const a0 = ring[q][j], b0 = ring[q][(j + 1) % rad], c0 = ring[q + 1][(j + 1) % rad], d0 = ring[q + 1][j];
          for (const [pp, uu, vv] of [[a0, q, j], [c0, q + 1, j + 1], [b0, q, j + 1], [a0, q, j], [d0, q + 1, j], [c0, q + 1, j + 1]]) {
            pos.push(pp.x, pp.y, pp.z);
            tt.push(uu / seg, vv / rad, k);
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime },
      vertexShader: `attribute vec3 aT; varying vec3 vT;
        void main() { vT = aT; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uTime; varying vec3 vT;
        ${NOISE}
        void main() {
          // traînées qui défilent vers le bas du jet (l'eau coule), bords plus clairs
          float s = fbm(vec2(vT.y * 6.0 + vT.z * 3.1, vT.x * 9.0 - uTime * 7.0));
          float edge = 0.55 + 0.45 * abs(sin(vT.y * 3.14159));
          float a = (0.28 + 0.5 * smoothstep(0.35, 0.8, s)) * edge * smoothstep(0.0, 0.06, vT.x) * (1.0 - smoothstep(0.92, 1.0, vT.x));
          vec3 c = mix(vec3(0.62, 0.86, 0.96), vec3(1.0), smoothstep(0.5, 0.85, s));
          gl_FragColor = vec4(c, a);
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    group.add(new THREE.Mesh(g, m));
  }

  // ---------- gerbes au sol : gouttelettes qui rebondissent là où chaque jet s'écrase ----------
  const NS = B.spray;
  const spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: '#eaf8ff', transparent: true, opacity: 0.8, depthWrite: false }), NS);
  spray.frustumCulled = false;
  group.add(spray);
  const drops = [];
  for (let k = 0; k < NS; k++) {
    const a = rnd() * 6.283, sp = 0.8 + rnd() * 2.2;
    drops.push({ l: landings[k % landings.length], vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 1.5 + rnd() * 2.5, ph: rnd(), s: 0.6 + rnd() * 1.2 });
  }

  // ---------- flaque : fine couche d'eau qui ondule (bruit), reflets clairs, écume là où les jets tombent ----------
  {
    const pos = [], n = Math.round(B.puddle / step), half = track.half + 0.3;
    const pt = (ii, lat) => [track.cx[ii] + track.nx[ii] * lat, track.hill[ii] + 0.07, track.cz[ii] + track.nz[ii] * lat];
    for (let k = -n / 2; k < n / 2; k++) {
      const i = (i0 + Math.round(k) + N) % N, j = (i + 1) % N;
      pos.push(...pt(i, -half), ...pt(i, half), ...pt(j, -half), ...pt(i, half), ...pt(j, half), ...pt(j, -half));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const L = landings.map((p) => `vec2(${p.x.toFixed(2)}, ${p.z.toFixed(2)})`);
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime, uC: { value: new THREE.Vector2(track.cx[i0], track.cz[i0]) }, uLen: { value: B.puddle * 0.5 }, uDeep: { value: new THREE.Color(look.deepWater) }, uShallow: { value: new THREE.Color(look.shallowWater) } },
      vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime; uniform vec2 uC; uniform float uLen; uniform vec3 uDeep; uniform vec3 uShallow; varying vec3 vW;
        ${NOISE}
        const vec2 L[${L.length}] = vec2[](${L.join(', ')});
        void main() {
          vec2 p = vW.xz;
          // bords irréguliers : la flaque s'étale de façon naturelle, plus mince au bout
          float d = length(p - uC) / uLen;
          float shape = fbm(p * 0.25) * 0.5 + 0.75 - d;
          if (shape < 0.0) discard;
          float edge = smoothstep(0.0, 0.18, shape);
          // ondulations : deux couches de bruit qui glissent dans des sens différents
          float w1 = fbm(p * 0.9 + vec2(uTime * 0.6, uTime * 0.25)), w2 = fbm(p * 1.7 - vec2(uTime * 0.3, uTime * 0.7));
          float rip = w1 * 0.6 + w2 * 0.4;
          vec3 col = mix(uDeep, uShallow, 0.55 + rip * 0.35);
          // reflets clairs sur les crêtes
          col += vec3(0.85, 0.95, 1.0) * smoothstep(0.62, 0.78, rip) * 0.55;
          // écume blanche qui bouillonne autour des points d'impact
          float foam = 0.0;
          for (int k = 0; k < ${L.length}; k++) {
            float r = length(p - L[k]);
            foam = max(foam, (1.0 - smoothstep(0.2, 1.4, r)) * smoothstep(0.35, 0.7, fbm(p * 4.0 + vec2(0.0, -uTime * 3.0))));
          }
          col = mix(col, vec3(1.0), foam * 0.85);
          gl_FragColor = vec4(col, (0.45 + rip * 0.2 + foam * 0.4) * edge);
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    group.add(new THREE.Mesh(g, m));
  }

  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
  let t = 0;
  return {
    /** Centre de la flaque (échantillon de piste) : main.js fait éclabousser le kart qui la traverse. */
    i0, half: Math.round(B.puddle / step / 2),
    // obstacle : côté de la route (signe du lat des karts) et bout du museau (m du centre)
    side: Math.sign(nx * track.nx[i0] + nz * track.nz[i0]) || 1,
    headLat: breach.lat - 0.6,
    headHalf: Math.ceil(2 / step),
    update(dt, on) {
      group.visible = on;
      if (!on) return;
      t += dt;
      uTime.value = t;
    },
    render() {
      if (!group.visible) return;
      tmpQ.identity();
      for (let k = 0; k < NS; k++) {
        const d = drops[k], u = ((t * 1.4 + d.ph) % 1) * 0.7; // (s : temps depuis l'éclaboussure)
        tmpV.set(d.l.x + d.vx * u, d.l.y + d.vy * u - 0.5 * GRAV * u * u, d.l.z + d.vz * u);
        tmpS.setScalar(tmpV.y < d.l.y ? 0.001 : d.s);
        spray.setMatrixAt(k, tmpM.compose(tmpV, tmpQ, tmpS));
      }
      spray.instanceMatrix.needsUpdate = true;
    },
  };
}
