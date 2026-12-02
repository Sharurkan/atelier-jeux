// Deux moments des Abysses :
// - fumeurs noirs : cheminées qui montent du gouffre à côté du tube, fumée noire ; sur la route,
//   à côté de chacune, un geyser de bulles qui jaillit par moments et fait sauter les karts ;
// - plancton bleu : des milliers de points autour de la spirale, éteints, qui s'allument
//   au passage du joueur et laissent une traînée (1 draw call, tout dans le shader).
import { THREE } from '@kit/three.js';
import { paint, mergeGeometries } from './models.js';

const T = {
  geyserPeriod: 4.2, // s entre deux jets
  geyserOn: 1.4, // s de jet
  geyserR: 3.2, // m : rayon du jet sur la route
  plankton: 5000,
  trail: 10, // positions gardées pour la traînée
};

export function createAbyssFx({ scene, track, rng, vents, plankFrom, plankTo, depth, colors }) {
  const { N, cx, cz, nx, nz, hill } = track;
  const P = (i, lat, y) => new THREE.Vector3(cx[i] + nx[i] * lat, y, cz[i] + nz[i] * lat);

  // ---------- Fumeurs noirs et geysers ----------
  const parts = [];
  const geysers = [];
  vents.forEach((v, q) => {
    const base = P(v.i, v.side * (track.wallAt + 9), hill[v.i] - depth);
    const top = hill[v.i] + 6 + q * 3;
    // cheminée : troncs de cône empilés, de plus en plus fins, un peu tordus
    const H = top - base.y, segs = 9;
    for (let k = 0; k < segs; k++) {
      const y0 = base.y + (H * k) / segs, h = H / segs;
      const r0 = 4.5 - (3 * k) / segs, r1 = 4.5 - (3 * (k + 1)) / segs;
      const g = new THREE.CylinderGeometry(r1, r0, h, 9).translate(base.x + Math.sin(k * 1.7) * 0.6, y0 + h / 2, base.z + Math.cos(k * 1.3) * 0.6);
      parts.push(paint(g, k === segs - 1 ? colors.ventTop : k % 2 ? colors.vent : colors.vent2));
    }
    // bouche rougeoyante
    parts.push(paint(new THREE.CylinderGeometry(1.3, 1.3, 0.3, 9).translate(base.x, top + 0.05, base.z), colors.ventGlow));
    // grille du geyser sur la route
    const g = P(v.i, v.lat, hill[v.i] + 0.06);
    parts.push(paint(new THREE.CylinderGeometry(T.geyserR * 0.75, T.geyserR * 0.75, 0.12, 16).translate(g.x, g.y, g.z), colors.grate));
    parts.push(paint(new THREE.TorusGeometry(T.geyserR * 0.75, 0.18, 6, 20).rotateX(Math.PI / 2).translate(g.x, g.y + 0.06, g.z), colors.grateRim));
    geysers.push({ x: g.x, y: hill[v.i], z: g.z, i: v.i, t: q * 1.7, on: false, started: false, mouth: new THREE.Vector3(base.x, top + 0.3, base.z) });
  });
  if (parts.length) scene.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: colors.ventEmissive })));

  // ---------- Plancton ----------
  const pos = new Float32Array(T.plankton * 3), seed = new Float32Array(T.plankton);
  const span = (plankTo - plankFrom + N) % N;
  for (let n = 0; n < T.plankton; n++) {
    const i = (plankFrom + Math.floor(rng.next() * span)) % N;
    const lat = (rng.next() * 2 - 1) * 17;
    const y = hill[i] + 0.4 + rng.next() * 9;
    pos.set([cx[i] + nx[i] * lat, y, cz[i] + nz[i] * lat], n * 3);
    seed[n] = rng.next();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const trail = Array.from({ length: T.trail }, () => new THREE.Vector3(1e5, 1e5, 1e5));
  const uni = {
    uTrail: { value: trail },
    uTime: { value: 0 },
    uDim: { value: new THREE.Color(colors.plankDim) },
    uLit: { value: new THREE.Color(colors.plankLit) },
    uScale: { value: 300 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform vec3 uTrail[${T.trail}];
      uniform float uTime, uScale;
      attribute float aSeed;
      varying float vLit;
      varying float vFade;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.4 + aSeed * 40.0) * 0.5;
        p.y += sin(uTime * 0.3 + aSeed * 23.0) * 0.4;
        float lit = 0.0;
        for (int k = 0; k < ${T.trail}; k++) {
          float d = distance(p, uTrail[k]);
          float age = float(k) / ${T.trail}.0;
          lit = max(lit, (1.0 - smoothstep(2.0, 9.0 + age * 3.0, d)) * (1.0 - age * 0.85));
        }
        vLit = lit;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vFade = 1.0 - smoothstep(40.0, 110.0, -mv.z);
        gl_PointSize = min((0.12 + lit * 0.22) * uScale / -mv.z, 9.0 + lit * 5.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uDim, uLit;
      varying float vLit;
      varying float vFade;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float a = smoothstep(0.5, 0.0, length(c));
        vec3 col = mix(uDim, uLit, vLit);
        gl_FragColor = vec4(col * a * (0.35 + vLit * 1.6) * vFade, 1.0);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  let trailT = 0;
  const events = { jet: 0, jetAt: null, lit: 0 };
  return {
    geysers,
    events,
    /** pl : position du joueur ; height : hauteur de l'écran en pixels (taille des points). */
    update(dt, time, pl, height) {
      uni.uTime.value = time;
      uni.uScale.value = height * 0.55;
      // traînée : une position toutes les 0,08 s
      trailT += dt;
      if (trailT > 0.08) {
        trailT = 0;
        for (let k = T.trail - 1; k > 0; k--) trail[k].copy(trail[k - 1]);
        trail[0].set(pl.x, pl.y + 1, pl.z);
      }
      for (const g of geysers) {
        g.t = (g.t + dt) % T.geyserPeriod;
        const on = g.t < T.geyserOn;
        if (on && !g.on) { events.jet++; events.jetAt = g; }
        g.on = on;
      }
    },
    radius: T.geyserR,
  };
}
