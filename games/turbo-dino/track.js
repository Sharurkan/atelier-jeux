// Circuit : ligne centrale échantillonnée + géométrie (route, bordures, murs, talus, pont, tremplins, flèches).
// Tout le statique tient en quelques meshes à couleurs de sommets (1 draw call chacun).
import { THREE } from '@kit/three.js';
import { waterMaterial } from './water.js';

const smooth = (t) => t * t * (3 - 2 * t);

/**
 * def : { points, samples, width, wall, elevation: [[pt, h]...], ramps: [{pt, off, len, h}], pads: [{pt, off, side}] }
 * Les repères (pt) sont des indices de points de contrôle : l'échantillon le plus proche est utilisé.
 * Convention : lateral > 0 = côté gauche (sens de la course).
 */
const BRIDGE = {};

/** Texture de route (canvas) : la largeur de la route en u, 16 m en v. */
function roadTexture(style) {
  const W = 256, H = 512, c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const speckle = (n, cols, s0, s1) => {
    for (let k = 0; k < n; k++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      const s = s0 + rnd() * (s1 - s0);
      g.fillRect(rnd() * W, rnd() * H, s, s);
    }
  };
  if (style === 'bitume') {
    g.fillStyle = '#55545a';
    g.fillRect(0, 0, W, H);
    speckle(9000, ['#4a494f', '#5f5e64', '#68676d', '#46454b'], 1, 3);
    g.fillStyle = '#f2efe6';
    g.fillRect(10, 0, 7, H);
    g.fillRect(W - 17, 0, 7, H);
    g.fillStyle = '#f5c542';
    g.fillRect(124, 0, 8, H / 2);
  } else if (style === 'pave') {
    g.fillStyle = '#6e655a';
    g.fillRect(0, 0, W, H);
    const rows = 26, rh = H / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -12;
      while (x < W) {
        const w = 20 + rnd() * 14;
        const t = rnd();
        g.fillStyle = t < 0.33 ? '#a89a86' : t < 0.66 ? '#9b8d78' : '#b4a790';
        g.beginPath();
        g.roundRect(x + 2, r * rh + 2, w - 4, rh - 4, 5);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(x + 4, r * rh + 3, w - 8, 3);
        x += w;
      }
    }
    g.fillStyle = 'rgba(60,50,40,0.35)';
    g.fillRect(0, 0, 14, H);
    g.fillRect(W - 14, 0, 14, H);
  } else if (style === 'terre') {
    g.fillStyle = '#b08a5c';
    g.fillRect(0, 0, W, H);
    speckle(7000, ['#a07c50', '#bd9868', '#9a774c', '#c4a274'], 1, 4);
    for (const x0 of [72, 184]) {
      const gr = g.createLinearGradient(x0 - 22, 0, x0 + 22, 0);
      gr.addColorStop(0, 'rgba(90,64,38,0)');
      gr.addColorStop(0.5, 'rgba(90,64,38,0.45)');
      gr.addColorStop(1, 'rgba(90,64,38,0)');
      g.fillStyle = gr;
      g.fillRect(x0 - 22, 0, 44, H);
    }
    speckle(160, ['#d9c7a6', '#8c7a62', '#e6dcc8'], 3, 7);
  } else {
    g.fillStyle = '#c9b28f';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#efe2c8';
    g.fillRect(96, 0, 32, H / 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Boîte non indexée (positions, couleurs) pour les meshOf du circuit. */
function paintBox(w, h, d, x, y, z, color) {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();
  const c = new THREE.Color(color), pos = Array.from(g.attributes.position.array), col = [];
  for (let k = 0; k < pos.length / 3; k++) col.push(c.r, c.g, c.b);
  return { pos, col };
}

export function buildTrack(def, colors) {
  // styles de pont : couleurs du flanc (alternées), du dessous, des poteaux et garde-corps
  BRIDGE.actuel = { side: () => colors.bridge, bottom: colors.bridgeDark };
  BRIDGE.pierre = { side: (alt) => (alt ? '#a89c8a' : '#968a78'), bottom: '#6e6458' };
  BRIDGE.bois = { side: (alt) => (alt ? '#8a5a33' : '#7a4e2c'), bottom: '#5a3a20', post: '#6b4426', rail: '#9a6a3c' };
  const pts = def.points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const N = def.samples;
  const raw = curve.getSpacedPoints(N);
  const length = curve.getLength();
  const step = length / N;

  const cx = new Float32Array(N), cz = new Float32Array(N);
  const nx = new Float32Array(N), nz = new Float32Array(N);
  const ang = new Float32Array(N); // cap de la piste (0 = +Z)
  for (let i = 0; i < N; i++) {
    cx[i] = raw[i].x;
    cz[i] = raw[i].z;
  }
  for (let i = 0; i < N; i++) {
    const a = (i + 1) % N, b = (i - 1 + N) % N;
    const dx = cx[a] - cx[b], dz = cz[a] - cz[b];
    const l = Math.hypot(dx, dz);
    nx[i] = dz / l;
    nz[i] = -dx / l;
    ang[i] = Math.atan2(dx / l, dz / l);
  }

  // repère de contrôle -> échantillon le plus proche (en avançant, pour les tracés qui se croisent)
  const ptIdx = [];
  {
    let from = 0;
    for (const [x, z] of def.points) {
      let best = from, bd = Infinity;
      for (let k = 0; k < N / 3; k++) {
        const i = (from + k) % N;
        const d = (cx[i] - x) ** 2 + (cz[i] - z) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      ptIdx.push(best);
      from = best;
    }
  }
  const at = (pt, off = 0) => (((ptIdx[pt] + Math.round(off / step)) % N) + N) % N;

  const half = def.width / 2;
  const wallAt = half + def.wall; // distance du centre aux murs

  // ---------- Trou dans la piste (le lac) : on le traverse porté par un ptéranodon ----------
  const gap = new Uint8Array(N);
  let gapStart = -1, gapEnd = -1;
  if (def.gap) {
    for (let i = 0; i < N; i++) gap[i] = Math.hypot(cx[i] - def.gap.x, cz[i] - def.gap.z) < def.gap.r ? 1 : 0;
    for (let i = 0; i < N; i++) {
      if (gap[i] && !gap[(i - 1 + N) % N]) gapStart = i;
      if (gap[i] && !gap[(i + 1) % N]) gapEnd = i;
    }
  }

  // ---------- Relief : collines (toute la largeur) + tremplins (sur la route) ----------
  const hill = new Float32Array(N);
  for (let e = 0; e < def.elevation.length - 1; e++) {
    // [repère, hauteur, décalage en m (facultatif)]
    const [p0, h0, o0 = 0] = def.elevation[e], [p1, h1, o1 = 0] = def.elevation[e + 1];
    const i0 = at(p0, o0), n = (at(p1, o1) - i0 + N) % N;
    for (let k = 0; k <= n; k++) hill[(i0 + k) % N] = h0 + (h1 - h0) * smooth(k / n);
  }
  const ramp = new Float32Array(N);
  const isRamp = new Uint8Array(N);
  const rampW = new Float32Array(N); // demi-largeur d'un tremplin étroit (0 : toute la route)
  for (const r of def.ramps) {
    const n = Math.round(r.len / step);
    // tremplin collé au bord du lac (il se termine juste avant le trou)
    const i0 = r.gap ? (gapStart - n - 1 + N) % N : at(r.pt, r.off);
    for (let k = 0; k <= n; k++) {
      const i = (i0 + k) % N;
      ramp[i] = (k / n) * r.h;
      isRamp[i] = 1;
      rampW[i] = r.w ?? 0;
    }
  }
  // T-rex couché : la route entre dans sa gueule (entre les dents, voie étroite), traverse son ventre
  // et ressort sous sa queue. covered[i] : portion couverte (pas de murs, bordures couleur chair).
  const covered = new Uint8Array(N);
  let belly = null;
  if (def.belly) {
    const b = def.belly;
    const i0 = at(b.pt, b.off), n = Math.round(b.len / step);
    belly = { ...b, i0, n, funnelN: Math.round(b.funnel / step), i1: (i0 + n) % N };
    for (let k = 0; k <= n; k++) covered[(i0 + k) % N] = 1;
  }
  /** Largeur visible de la chaussée (0..1 entre la gueule étroite et la route normale) dans le T-rex. */
  const roadOpen = (i) => {
    if (!belly || !covered[i]) return 1;
    const d = ((i - belly.i0 + N) % N) * step, t = (d - belly.wideFrom) / (belly.wideTo - belly.wideFrom);
    return smooth(Math.min(1, Math.max(0, t)));
  };
  // Diplodocus couché : on roule sur son dos (pas de route, ni bordures, ni murs visibles ici).
  // Bosse provisoire ; la vraie hauteur est relevée sur le modèle une fois chargé (setDiploHeights).
  const diplo = new Uint8Array(N);
  let diploStart = -1, diploLen = 0;
  if (def.diplo) {
    diploStart = at(def.diplo.pt, def.diplo.off);
    diploLen = Math.round(def.diplo.len / step);
    for (let k = 0; k <= diploLen; k++) {
      const i = (diploStart + k) % N;
      diplo[i] = 1;
      hill[i] = 4 * Math.pow(Math.sin((Math.PI * k) / diploLen), 0.8);
    }
  }
  // ---------- Looping + vrille (sur des rails, comme dans l'original) ----------
  // Repère : g = distance parcourue sur les rails. Élan sur la route (on rejoint la voie de gauche),
  // looping (le ruban se décale de gauche à droite pendant le tour), route, vrille (la route fait
  // un tour complet sur elle-même autour d'un axe à AXE m au-dessus), route, puis on rend la main.
  let rails = null;
  const vrille = new Uint8Array(N);
  if (def.rails) {
    const RR = 8, VOIE = 3.6, ELAN = 14, AVANT = 12, LONGV = 40, AXE = 3.5, SORTIE = 10, DEMIR = 3.2;
    const iR = at(def.rails.pt, def.rails.off);
    const iB = (iR + Math.round(ELAN / step)) % N;
    const iV = (iB + Math.round(AVANT / step)) % N;
    const nV = Math.round(LONGV / step);
    for (let k = 0; k <= nV; k++) vrille[(iV + k) % N] = 1;
    const latLoop = (th) => VOIE * (1 - 2 * smooth(th / (Math.PI * 2)));
    // longueur parcourue sur la boucle en fonction de θ (tableau, pour retrouver θ depuis g)
    const K = 720, LEN = new Float32Array(K + 1);
    for (let k = 1, pv = [0, VOIE, 0]; k <= K; k++) {
      const th = (k / K) * Math.PI * 2;
      const p = [RR * Math.sin(th), latLoop(th), RR * (1 - Math.cos(th))];
      LEN[k] = LEN[k - 1] + Math.hypot(p[0] - pv[0], p[1] - pv[1], p[2] - pv[2]);
      pv = p;
    }
    const LB = LEN[K];
    const thetaOf = (g) => {
      let a = 0, b = K;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (LEN[m] <= g) a = m;
        else b = m;
      }
      return ((a + (g - LEN[a]) / Math.max(1e-6, LEN[b] - LEN[a])) / K) * Math.PI * 2;
    };
    rails = { iR, iB, iV, nV, RR, VOIE, ELAN, AVANT, LONGV, AXE, SORTIE, DEMIR, LB, latLoop, thetaOf,
      total: ELAN + LB + AVANT + LONGV + SORTIE, roadLen: ELAN + AVANT + LONGV + SORTIE };
  }
  // pont en tronc : sur toute la portion haute, on roule sur le tronc (pas de chaussée, ni bordures, ni murs)
  const trunk = new Uint8Array(N);
  let trunkFrom = -1, trunkTo = -1;
  if (def.bridgeStyle === 'tronc' && def.trunkZone) {
    for (let i = at(def.trunkZone[0]); i !== at(def.trunkZone[1]); i = (i + 1) % N) {
      if (hill[i] > 0.4) { // (tout le pont : le tronc commence au pied des rampes)
        trunk[i] = 1;
        if (trunkFrom < 0) trunkFrom = i;
        trunkTo = i;
      }
    }
  }
  const height = new Float32Array(N); // route = colline + tremplin
  for (let i = 0; i < N; i++) height[i] = hill[i] + ramp[i];

  /** Hauteur du sol à l'échantillon i (+ fraction f), côté route ou bordure selon lat. */
  function groundAt(i, f, lat) {
    const j = (i + 1) % N;
    const h = hill[i] + (hill[j] - hill[i]) * f;
    if (Math.abs(lat) >= half || (rampW[i] && Math.abs(lat) >= rampW[i] + 0.9)) return h;
    // au bord haut d'un tremplin, pas d'interpolation vers 0 : c'est une falaise
    const r = ramp[i] > 0 && ramp[j] === 0 ? ramp[i] : ramp[i] + (ramp[j] - ramp[i]) * f;
    return h + r;
  }
  /** Pente de la colline (m par m) à l'échantillon i. */
  const slopeAt = (i) => (hill[(i + 1) % N] - hill[(i - 1 + N) % N]) / (2 * step);

  // ---------- Pont : portions hautes au-dessus d'une autre portion de la piste ----------
  const bridge = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (hill[i] < 3) continue;
    for (let j = 0; j < N; j += 2) {
      if (hill[j] > 1 || diplo[i]) continue;
      if ((cx[i] - cx[j]) ** 2 + (cz[i] - cz[j]) ** 2 < (wallAt + 8) ** 2) {
        bridge[i] = 1;
        break;
      }
    }
  }
  // un peu de marge de chaque côté du pont
  const bridgeWide = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (bridge[i]) for (let k = -6; k <= 6; k++) bridgeWide[(i + k + N) % N] = 1;

  // ---------- Mer : tout un côté de la carte est la mer (rivage ondulé) ----------
  // Le tuyau de verre commence sur la plage, plonge dans la mer, fait le virage sous l'eau et remonte.
  const aq = def.aquarium;
  const aqua = new Uint8Array(N);
  let aqStart = -1, aqEnd = -1;
  let seaDist = () => -999;
  if (aq && aq.sea) {
    const [ax, az] = aq.sea.a, [bx, bz] = aq.sea.b;
    const dl = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / dl, uz = (bz - az) / dl;
    const [mx, mz] = aq.sea.inSea;
    const sgn = Math.sign((mx - ax) * uz - (mz - az) * ux) || 1;
    /** Distance signée au rivage (> 0 : dans la mer), avec un rivage qui ondule. */
    seaDist = (x, z) => {
      const along = (x - ax) * ux + (z - az) * uz;
      return sgn * ((x - ax) * uz - (z - az) * ux) + Math.sin(along * 0.021) * 9 + Math.sin(along * 0.057 + 1.3) * 4;
    };
    // tuyau : la portion de route qui passe sous la mer (+ quelques mètres sur la plage)
    const iMid = at(aq.sea.midPt, 0);
    if (seaDist(cx[iMid], cz[iMid]) > 0) {
      let s = iMid, e = iMid;
      while (seaDist(cx[(s - 1 + N) % N], cz[(s - 1 + N) % N]) > -aq.beach) s = (s - 1 + N) % N;
      while (seaDist(cx[(e + 1) % N], cz[(e + 1) % N]) > -aq.beach) e = (e + 1) % N;
      aqStart = s;
      aqEnd = e;
      for (let i = s; i !== e; i = (i + 1) % N) aqua[i] = 1;
      aqua[e] = 1;
      // la route descend avec la plage, puis reste à aq.depth sous la surface
      for (let i = s; ; i = (i + 1) % N) {
        const d = seaDist(cx[i], cz[i]) + aq.beach;
        hill[i] = -aq.depth * smooth(Math.min(1, Math.max(0, d / aq.slope)));
        height[i] = hill[i] + ramp[i];
        if (i === e) break;
      }
    }
  }

  // Abysses : portion de route en verre, sans mer ni bassin (le tube est dessiné par la map)
  if (def.glass === 'all') aqua.fill(1); // (toute la course en verre)
  else if (def.glass) {
    const g0 = at(...def.glass.from), g1 = at(...def.glass.to);
    for (let i = g0; i !== g1; i = (i + 1) % N) aqua[i] = 1;
  }

  // portions du tuyau encore hors de l'eau (entrée et sortie) : chenal sec entre deux digues
  const dryTube = new Uint8Array(N);
  if (aqStart >= 0) for (let i = aqStart; ; i = (i + 1) % N) {
    if (hill[i] + 5.8 + 0.8 > (aq.surface ?? -0.4)) dryTube[i] = 1;
    if (i === aqEnd) break;
  }
  // ---------- Flèches turbo ----------
  const pads = def.pads.map((p) => ({ i: at(p.pt, p.off), lat: p.side * half * 0.45, len: Math.round(6 / step), half: 2.6 }));

  // ---------- Localisation ----------
  // Cherche l'échantillon le plus proche autour du précédent (pas de recherche globale :
  // c'est aussi ce qui permet au tracé de se croiser sous le pont).
  const loc = { i: 0, lateral: 0, f: 0 };
  function locate(x, z, hint) {
    let best = hint, bestD = Infinity;
    for (let k = hint - 12; k < hint + 20; k++) {
      const i = ((k % N) + N) % N;
      const dx = x - cx[i], dz = z - cz[i];
      const d = dx * dx + dz * dz;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    const dx = x - cx[best], dz = z - cz[best];
    loc.i = best;
    loc.lateral = dx * nx[best] + dz * nz[best];
    loc.f = Math.max(0, Math.min(0.999, (-dx * nz[best] + dz * nx[best]) / step));
    return loc;
  }

  // ---------- Géométrie ----------
  const group = new THREE.Group();
  const col = new THREE.Color();
  const P = (n, o, y) => [cx[n] + nx[n] * o, y, cz[n] + nz[n] * o];
  const meshOf = (pos, cols, side = THREE.FrontSide) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side }));
    group.add(m);
    return m;
  };
  // quadrilatère (a, b) à l'échantillon i, (c, d) au suivant ; a/c à gauche
  const pushQuad = (pos, cols, a, b, c, d, color) => {
    pos.push(...a, ...b, ...c, ...b, ...d, ...c);
    col.set(color);
    for (let k = 0; k < 6; k++) cols.push(col.r, col.g, col.b);
  };

  // Route + bordures + damier
  {
    const pos = [], cols = [];
    const rpos = [], ruv = []; // chaussée texturée
    const glassFloor = [], glassCols = []; // chaussée de verre dans le tuyau
    const onTrunk = (k) => trunk[k] && (trunkTo - k + N) % N >= 7;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      // (bout du tronc : la chaussée commence déjà dessous, sinon on tombe dans un creux de sable entre les deux)
      if (gap[i] || gap[j] || diplo[i] || diplo[j] || ((onTrunk(i) || onTrunk(j)))) continue; // (le tremplin posé sur le tronc est dessiné par main.js)
      const start = i < 3;
      const hi = height[i], hj = ramp[i] > 0 && ramp[j] === 0 ? hill[j] + ramp[i] : height[j];
      if (aqua[i] && aqua[j] && !dryTube[i] && !dryTube[j] && !start) {
        // verre : dalle teintée + liserés et pointillés clairs pour bien voir la route
        pushQuad(glassFloor, glassCols, P(i, wallAt, hi + 0.02), P(i, -wallAt, hi + 0.02), P(j, wallAt, hj + 0.02), P(j, -wallAt, hj + 0.02), colors.glassRoad);
        for (const s of [1, -1]) pushQuad(pos, cols, P(i, s * half, hill[i] + 0.04), P(i, s * (half - 0.35), hill[i] + 0.04), P(j, s * half, hill[j] + 0.04), P(j, s * (half - 0.35), hill[j] + 0.04), colors.glassLine);
        if ((i >> 1) % 3 === 0) pushQuad(pos, cols, P(i, 0.18, hill[i] + 0.04), P(i, -0.18, hill[i] + 0.04), P(j, 0.18, hill[j] + 0.04), P(j, -0.18, hill[j] + 0.04), colors.glassLine);
        if (i % 5 === 0) { // joints entre les dalles de verre
          const lerp = (a, b) => a.map((v, q) => v + (b[q] - v) * 0.12);
          pushQuad(pos, cols, P(i, half, hill[i] + 0.035), P(i, -half, hill[i] + 0.035), lerp(P(i, half, hill[i] + 0.035), P(j, half, hill[j] + 0.035)), lerp(P(i, -half, hill[i] + 0.035), P(j, -half, hill[j] + 0.035)), colors.glassSeam);
        }
        continue;
      }
      if (start) {
        for (let b = 0; b < 8; b++) {
          const oA = half - (b * 2 * half) / 8, oB = half - ((b + 1) * 2 * half) / 8;
          pushQuad(pos, cols, P(i, oA, hi + 0.02), P(i, oB, hi + 0.02), P(j, oA, hj + 0.02), P(j, oB, hj + 0.02), (b + i) % 2 ? colors.line : colors.lineDark);
        }
      } else {
        const hwi = belly ? belly.mouth + (half - belly.mouth) * roadOpen(i) : half, hwj = belly ? belly.mouth + (half - belly.mouth) * roadOpen(j) : half;
        const a = P(i, hwi, hi + 0.02), b = P(i, -hwi, hi + 0.02), c = P(j, hwj, hj + 0.02), d = P(j, -hwj, hj + 0.02);
        const v0 = (i * step) / 16, v1 = ((i + 1) * step) / 16;
        rpos.push(...a, ...b, ...c, ...b, ...d, ...c);
        ruv.push(0, v0, 1, v0, 0, v1, 1, v0, 1, v1, 0, v1);
      }
      // (bordures couleur chair dans le T-rex, sauf les 14 derniers mètres : pas de bande rouge à la sortie)
      const fleshKerb = covered[i] && ((i - belly.i0 + N) % N) * step < belly.len - 14;
      const k = fleshKerb ? ((i >> 1) % 2 ? colors.flesh : colors.fleshDark) : (i >> 1) % 2 ? colors.kerbA : colors.kerbB;
      // (dans la gueule du T-rex : chaussée et bordures étroites, entre les crocs)
      const oi = roadOpen(i), oj = roadOpen(j);
      const hi2 = belly ? belly.mouth + (half - belly.mouth) * oi : half, hj2 = belly ? belly.mouth + (half - belly.mouth) * oj : half;
      const wi = hi2 + 0.9 + (wallAt - half - 0.9) * oi, wj = hj2 + 0.9 + (wallAt - half - 0.9) * oj;
      pushQuad(pos, cols, P(i, wi, hill[i] + 0.03), P(i, hi2, hill[i] + 0.03), P(j, wj, hill[j] + 0.03), P(j, hj2, hill[j] + 0.03), k);
      pushQuad(pos, cols, P(i, -hi2, hill[i] + 0.03), P(i, -wi, hill[i] + 0.03), P(j, -hj2, hill[j] + 0.03), P(j, -wj, hill[j] + 0.03), k);
    }
    meshOf(pos, cols);
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rpos, 3));
    rg.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2));
    rg.computeVertexNormals();
    group.add(new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ map: roadTexture(def.roadStyle) })));
    if (glassFloor.length) {
      const gf = new THREE.BufferGeometry();
      gf.setAttribute('position', new THREE.Float32BufferAttribute(glassFloor, 3));
      gf.computeVertexNormals();
      const gm = new THREE.Mesh(gf, new THREE.MeshPhongMaterial({ color: colors.glassRoad, specular: '#ffffff', shininess: 80, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
      gm.renderOrder = 2;
      group.add(gm);
    }
  }

  // Murs bas arrondis (boudins), qui suivent le relief
  {
    const pos = [], cols = [];
    const prof = [];
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * Math.PI;
      prof.push([0.4 - Math.cos(a) * 0.4, Math.sin(a) * 0.7]);
    }
    for (const side of [1, -1]) {
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        if (gap[i] || gap[j] || diplo[i] || diplo[j]) continue;
        if (def.bridgeStyle !== 'actuel' && bridgeWide[i] && hill[i] > 2) continue; // (parapet du pont à la place)
        if (trunk[i] || trunk[j]) continue; // (sur le tronc : pas de murs)
        if (covered[i] || covered[j]) continue; // (dans le T-rex : ce sont ses parois)
        const c = Math.floor(i / 6) % 2 ? colors.wallA : colors.wallB;
        for (let k = 0; k < prof.length - 1; k++) {
          const Q = (n, q) => P(n, side * (wallAt + prof[q][0]), hill[n] + prof[q][1]);
          pushQuad(pos, cols, Q(i, k), Q(i, k + 1), Q(j, k), Q(j, k + 1), c);
        }
      }
    }
    meshOf(pos, cols, THREE.DoubleSide);
  }

  // Talus sous les portions hautes ; sur le pont : tablier vu de dessous et flancs droits
  const pillars = [];
  {
    const pos = [], cols = [];
    const out = wallAt + 0.8;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      if ((hill[i] < 0.05 && hill[j] < 0.05) || diplo[i] || diplo[j]) continue;
      if (trunk[i] || trunk[j]) continue; // (c'est le tronc qui porte la route)
      if (def.glass && aqua[i] && aqua[j]) continue; // (route de verre : pas de talus, on voit dessous)
      if (bridgeWide[i]) {
        // flancs verticaux du tablier (épaisseur 1,2 m) et dessous
        const BS = BRIDGE[def.bridgeStyle] ?? BRIDGE.actuel;
        const sideC = BS.side((i >> 1) % 2), botC = BS.bottom;
        for (const s of [1, -1]) {
          pushQuad(pos, cols, P(i, s * out, hill[i] + 0.7), P(i, s * out, hill[i] - 1.2), P(j, s * out, hill[j] + 0.7), P(j, s * out, hill[j] - 1.2), sideC);
        }
        pushQuad(pos, cols, P(i, -out, hill[i] - 1.2), P(i, out, hill[i] - 1.2), P(j, -out, hill[j] - 1.2), P(j, out, hill[j] - 1.2), botC);
        if (i % 9 === 0) pillars.push(i);
        continue;
      }
      for (const s of [1, -1]) {
        const wi = hill[i] * 1.6, wj = hill[j] * 1.6; // pente du talus
        pushQuad(pos, cols, P(i, s * out, hill[i] + 0.02), P(i, s * (out + wi), 0), P(j, s * out, hill[j] + 0.02), P(j, s * (out + wj), 0), colors.bank);
      }
    }
    // côtés des tremplins
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      if ((ramp[i] === 0 && ramp[j] === 0) || rampW[i] || rampW[j]) continue; // (tremplin étroit : dessiné à part)
      if (ramp[i] > 0 && ramp[j] === 0) {
        // face avant du tremplin
        pushQuad(pos, cols, P(i, half, hill[i]), P(i, -half, hill[i]), P(i, half, height[i]), P(i, -half, height[i]), colors.ramp);
        continue;
      }
      for (const s of [1, -1]) {
        pushQuad(pos, cols, P(i, s * half, hill[i]), P(i, s * half, height[i]), P(j, s * half, hill[j]), P(j, s * half, height[j]), colors.ramp);
      }
    }
    meshOf(pos, cols, THREE.DoubleSide);
  }

  // Tranchée (route sous le sol) : murs de soutènement + margelle qui cache le terrain creusé.
  // Aquarium : murs du bassin, surface de l'eau, voûte de verre au-dessus de la route.
  const TUNNEL_H = 5.8, FLOOR = -9.6, SURF = aq?.surface ?? -0.3;
  let waterMat = null;
  const endGlass = [];
  {
    const pos = [], cols = [];
    const out = wallAt + 0.8;
    const wall = (i, j, o, yi0, yi1, yj0, yj1, c) => pushQuad(pos, cols, P(i, o, yi1), P(i, o, yi0), P(j, o, yj1), P(j, o, yj0), c);
    const flat = (i, j, oA, oB, y, c) => pushQuad(pos, cols, P(i, oA, y), P(i, oB, y), P(j, oA, y), P(j, oB, y), c);
    const s = aq?.side ?? 1;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      if (hill[i] > -0.05 && hill[j] > -0.05) continue;
      if (aqua[i] && aqua[j]) continue; // lac naturel : pas de murs, c'est le terrain qui fait les rives
      for (const side of [1, -1]) {
        wall(i, j, side * out, hill[i], 0.05, hill[j], 0.05, colors.trench);
        flat(i, j, side * out, side * (out + 8), 0.07, colors.coping);
      }
    }
    meshOf(pos, cols, THREE.DoubleSide);
  }
  if (aq) {
    // voûte de verre (transparente) + arceaux sombres de temps en temps
    const gpos = [], rpos = [], rcols = [];
    const out = wallAt + 0.8, SEG = 12;
    const arch = (i, k, r = 1) => {
      const th = (k / SEG) * Math.PI;
      return P(i, Math.cos(th) * out * r, hill[i] + Math.sin(th) * TUNNEL_H * r);
    };
    for (let i = aqStart; i !== aqEnd; i = (i + 1) % N) {
      const j = (i + 1) % N;
      for (let k = 0; k < SEG; k++) gpos.push(...arch(i, k), ...arch(i, k + 1), ...arch(j, k), ...arch(i, k + 1), ...arch(j, k + 1), ...arch(j, k));
      if ((i - aqStart + N) % N % 22 === 0) {
        // arceau fin : 25 cm de large (entre i et un quart de l'échantillon suivant)
        const lerp = (a, b) => a.map((v, q) => v + (b[q] - v) * 0.22);
        for (let k = 0; k < SEG; k++) pushQuad(rpos, rcols, arch(i, k, 1.01), arch(i, k + 1, 1.01), lerp(arch(i, k, 1.01), arch(j, k, 1.01)), lerp(arch(i, k + 1, 1.01), arch(j, k + 1, 1.01)), colors.rib);
      }
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(gpos, 3));
    gg.computeVertexNormals();
    group.add(new THREE.Mesh(gg, new THREE.MeshPhongMaterial({ color: colors.glass, specular: '#ffffff', shininess: 120, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })));
    meshOf(rpos, rcols, THREE.DoubleSide);
    // surface de la mer : un grand plan du rivage jusqu'à l'horizon (le terrain de la plage dessine la côte)
    const [ax, az] = aq.sea.a, [bx, bz] = aq.sea.b;
    const dl = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / dl, uz = (bz - az) / dl;
    let nxs = uz, nzs = -ux;
    if (seaDist(ax + nxs * 50, az + nzs * 50) < seaDist(ax - nxs * 50, az - nzs * 50)) { nxs = -nxs; nzs = -nzs; }
    const cxs = (ax + bx) / 2, czs = (az + bz) / 2, L2 = 1600, W1 = -25, W2 = 1400;
    const q = (u, v) => [cxs + ux * u + nxs * v, SURF, czs + uz * u + nzs * v];
    const wpos = [...q(-L2, W1), ...q(L2, W1), ...q(-L2, W2), ...q(L2, W1), ...q(L2, W2), ...q(-L2, W2)];
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
    wg.computeVertexNormals();
    // découpe de la surface au-dessus des parties sèches du tuyau (segments, en xz)
    const segs = [];
    for (const dir of [1, -1]) {
      const pts = [];
      for (let i = dir > 0 ? aqStart : aqEnd, k = 0; dryTube[i] && k < 400; i = (i + dir + N) % N, k++) if (k % 4 === 0) pts.push(i);
      for (let k = 0; k + 1 < pts.length && segs.length < 40; k++) segs.push(new THREE.Vector4(cx[pts[k]], cz[pts[k]], cx[pts[k + 1]], cz[pts[k + 1]]));
    }
    while (segs.length < 40) segs.push(new THREE.Vector4(1e6, 1e6, 1e6 + 1, 1e6));
    const cutR = wallAt + 3.2;
    waterMat = waterMaterial({ color: colors.water, deep: colors.deepWater, sky: new THREE.Color(colors.sky).lerp(new THREE.Color('#bfe6f2'), 0.55), scale: 1.6, alpha: [0.7, 0.97], side: THREE.DoubleSide, extra: (sh) => {
      sh.uniforms.uCut = { value: segs };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWxz;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWxz = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWxz;\nuniform vec4 uCut[40];')
        .replace('void main() {', `void main() {
          for (int k = 0; k < 40; k++) {
            vec2 a = uCut[k].xy, b = uCut[k].zw, ab = b - a;
            float t = clamp(dot(vWxz - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
            if (distance(vWxz, a + ab * t) < ${cutR.toFixed(1)}) discard;
          }`);
    } });
    group.add(new THREE.Mesh(wg, waterMat));
  }

  // Parties sèches du tuyau (entrée / sortie) : deux murets de sable qui retiennent la mer, du fond
  // jusqu'au-dessus de la surface, avec un dessus plat (la surface de l'eau est découpée entre eux)
  if (aq && aqStart >= 0) {
    const pos = [], cols = [];
    const o = wallAt + 1.4, top = (aq.surface ?? -0.4) + 0.6, bot = -14;
    for (let i = aqStart; ; i = (i + 1) % N) {
      const j = (i + 1) % N;
      if (dryTube[i] && dryTube[j]) for (const s of [1, -1]) {
        pushQuad(pos, cols, P(i, s * o, top), P(i, s * o, bot), P(j, s * o, top), P(j, s * o, bot), colors.dike);
        pushQuad(pos, cols, P(i, s * o, top), P(i, s * (o + 1.6), top), P(j, s * o, top), P(j, s * (o + 1.6), top), colors.dikeTop);
        pushQuad(pos, cols, P(i, s * (o + 1.6), top), P(i, s * (o + 1.6), bot), P(j, s * (o + 1.6), top), P(j, s * (o + 1.6), bot), colors.dike);
      }
      if (i === aqEnd) break;
    }
    meshOf(pos, cols, THREE.DoubleSide);
  }

  // Looping et vrille : rubans à couleurs de sommets (route au milieu, bordures alternées)
  if (rails) {
    const pos = [], cols = [];
    const { iB, iV, nV, RR, AXE, DEMIR, latLoop } = rails;
    const tB = [-nz[iB], nx[iB]];
    const ribbon = (A, B, wA, wB, k) => {
      // A, B : centres ; wA, wB : vecteurs de largeur (unitaires) ; on découpe en 4 bandes
      const bands = [[-1, -0.78], [-0.78, 0.78], [0.78, 1]];
      bands.forEach(([u0, u1], bi) => {
        const c = bi === 1 ? colors.road : (k >> 1) % 2 ? colors.kerbA : colors.kerbB;
        const q = (C, w, u) => [C[0] + w[0] * u * DEMIR, C[1] + w[1] * u * DEMIR, C[2] + w[2] * u * DEMIR];
        pushQuad(pos, cols, q(A, wA, u1), q(A, wA, u0), q(B, wB, u1), q(B, wB, u0), c);
      });
    };
    // looping
    const SEG = 72;
    const loopPt = (th) => {
      const l = latLoop(th), s = RR * Math.sin(th);
      return [cx[iB] + tB[0] * s + nx[iB] * l, hill[iB] + RR * (1 - Math.cos(th)) + 0.04, cz[iB] + tB[1] * s + nz[iB] * l];
    };
    const wL = [nx[iB], 0, nz[iB]];
    for (let k = 0; k < SEG; k++) ribbon(loopPt((k / SEG) * Math.PI * 2), loopPt(((k + 1) / SEG) * Math.PI * 2), wL, wL, k);
    // vrille
    const vPt = (k) => {
      const i = (iV + k) % N, ph = Math.PI * 2 * smooth(k / nV);
      const l = AXE * Math.sin(ph), y = hill[i] + AXE * (1 - Math.cos(ph)) + 0.04;
      return { c: [cx[i] + nx[i] * l, y, cz[i] + nz[i] * l], w: [nx[i] * Math.cos(ph), Math.sin(ph), nz[i] * Math.cos(ph)] };
    };
    for (let k = 0; k < nV; k++) {
      const a = vPt(k), b = vPt(k + 1);
      ribbon(a.c, b.c, a.w, b.w, k);
    }
    meshOf(pos, cols, THREE.DoubleSide);
  }

  // Piliers du pont (colonnes de pierre)
  // on ne garde que les piliers qui ne tombent pas sur la route du dessous
  const spots = [];
  for (const i of pillars) for (const side of [1, -1]) {
    const [x, , z] = P(i, side * (wallAt - 0.2), 0);
    let free = true;
    for (let j = 0; j < N && free; j++) if (hill[j] < 1 && (cx[j] - x) ** 2 + (cz[j] - z) ** 2 < (wallAt + 2) ** 2) free = false;
    if (free) spots.push([x, z, hill[i] - 1.2]);
  }
  const BS = BRIDGE[def.bridgeStyle] ?? BRIDGE.actuel;
  if (def.bridgeStyle === 'actuel' && spots.length) {
    const geo = new THREE.CylinderGeometry(0.9, 1.2, 1, 8).translate(0, 0.5, 0);
    const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: colors.bridge, flatShading: true }), spots.length);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
    spots.forEach(([x, z, h], n) => m.setMatrixAt(n, M.compose(v.set(x, 0, z), q, s.set(1, h, 1))));
    m.computeBoundingSphere();
    group.add(m);
  }
  if (def.bridgeStyle === 'pierre' || def.bridgeStyle === 'bois') buildBridgeDeco(def.bridgeStyle);

  /** Pont en pierre (arches + parapet crénelé) ou en bois (tréteaux + garde-corps). */
  function buildBridgeDeco(style) {
    const pos = [], cols = [];
    const out = wallAt + 0.8;
    const box = (w, h, d, x, y, z, yaw, c) => {
      const g = new THREE.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y, z).toNonIndexed();
      const col = new THREE.Color(c), p = g.attributes.position.array;
      for (let k = 0; k < p.length; k++) pos.push(p[k]);
      for (let k = 0; k < p.length / 3; k++) cols.push(col.r, col.g, col.b);
    };
    // la route du dessous passe-t-elle ici ?
    const overRoad = (x, z) => {
      for (let j = 0; j < N; j += 2) if (hill[j] < 1 && (cx[j] - x) ** 2 + (cz[j] - z) ** 2 < (wallAt + 3) ** 2) return true;
      return false;
    };
    for (let i = 0; i < N; i++) {
      if (!bridgeWide[i] || hill[i] < 2) continue;
      const yaw = ang[i];
      // parapet / garde-corps le long des deux bords
      for (const s of [1, -1]) {
        const [x, , z] = P(i, s * (wallAt + 0.3), 0);
        if (style === 'pierre') {
          box(0.8, 0.9, step * 1.02, x, hill[i] + 0.45, z, yaw, BS.side(i % 3 === 0));
          if (i % 3 === 0) box(0.9, 0.6, 0.9, x, hill[i] + 1.2, z, yaw, BS.side(true)); // créneaux
        } else {
          if (i % 3 === 0) box(0.3, 1.3, 0.3, x, hill[i] + 0.65, z, yaw, BS.post);
          box(0.15, 0.15, step * 1.02, x, hill[i] + 1.15, z, yaw, BS.rail);
          box(0.12, 0.12, step * 1.02, x, hill[i] + 0.6, z, yaw, BS.rail);
        }
      }
      // piles sous le tablier (là où la route du dessous ne passe pas)
      if (i % 9 !== 0) continue;
      const deck = hill[i] - 1.2;
      for (const s of [1, -1]) {
        const [x, , z] = P(i, s * (out - 0.6), 0);
        if (overRoad(x, z)) continue;
        if (style === 'pierre') {
          box(2.0, deck, 2.6, x, deck / 2, z, yaw, BS.side(false));
          box(2.4, 0.5, 3.0, x, deck - 0.25, z, yaw, BS.side(true)); // chapiteau
        } else {
          // tréteau : deux poteaux en X
          for (const d of [-0.8, 0.8]) {
            const g = new THREE.BoxGeometry(0.35, Math.hypot(deck, 2), 0.35).rotateZ(Math.atan2(2, deck) * Math.sign(d)).rotateY(yaw).translate(x, deck / 2, z);
            const col = new THREE.Color(BS.post), p = g.toNonIndexed().attributes.position.array;
            for (let k = 0; k < p.length; k++) pos.push(p[k]);
            for (let k = 0; k < p.length / 3; k++) cols.push(col.r, col.g, col.b);
          }
          box(0.4, deck, 0.4, x, deck / 2, z, yaw, BS.post);
        }
      }
      // arches entre deux piles (pierre) : demi-anneau sous le tablier, de chaque côté
      if (style === 'pierre') {
        const j = (i + 9) % N;
        if (!bridgeWide[j] || hill[j] < 2) continue;
        for (const s of [1, -1]) {
          const [xa, , za] = P(i, s * out, 0), [xb, , zb] = P(j, s * out, 0);
          if (overRoad((xa + xb) / 2, (za + zb) / 2)) continue;
          const span = Math.hypot(xb - xa, zb - za), r = span / 2 - 0.9;
          const top = Math.min(hill[i], hill[j]) - 1.2;
          if (top - r < 0.5) continue;
          const shape = new THREE.Shape();
          shape.moveTo(-span / 2, 0);
          shape.lineTo(-span / 2, top);
          shape.lineTo(span / 2, top);
          shape.lineTo(span / 2, 0);
          shape.lineTo(r, 0);
          shape.lineTo(r, top - r - 0.6);
          shape.absarc(0, top - r - 0.6, r, 0, Math.PI, false);
          shape.lineTo(-r, 0);
          shape.lineTo(-span / 2, 0);
          const g = new THREE.ExtrudeGeometry(shape, { depth: 0.8, bevelEnabled: false, curveSegments: 10 })
            .translate(0, 0, -0.4).rotateY(Math.atan2(xb - xa, zb - za) - Math.PI / 2).translate((xa + xb) / 2, 0, (za + zb) / 2);
          const col = new THREE.Color(BS.side(false)), p = g.toNonIndexed().attributes.position.array;
          for (let k = 0; k < p.length; k++) pos.push(p[k]);
          for (let k = 0; k < p.length / 3; k++) cols.push(col.r, col.g, col.b);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    group.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })));
  }

  // Flèches turbo (chevrons) : matériau basique, couleur animée par le jeu
  const padMat = new THREE.MeshBasicMaterial({ color: colors.pad });
  {
    const pos = [];
    for (const p of pads) {
      for (let c = 0; c < 3; c++) {
        const i = (p.i + Math.round((c * p.len) / 3)) % N;
        const j = (i + Math.max(1, Math.round(p.len / 6))) % N;
        const tip = (i + Math.round(p.len / 4)) % N;
        const Q = (n, o) => P(n, p.lat + o, 0.05 + height[n]);
        const L0 = Q(i, p.half), L1 = Q(j, p.half), T0 = Q(tip, 0), T1 = Q((tip + j - i + N) % N, 0);
        const R0 = Q(i, -p.half), R1 = Q(j, -p.half);
        pos.push(...L0, ...T0, ...L1, ...L1, ...T0, ...T1);
        pos.push(...R0, ...R1, ...T0, ...R1, ...T1, ...T0);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    group.add(new THREE.Mesh(g, padMat));
  }

  /** Demi-largeur où l'on peut rouler (barrières) : étroite sur le dos du diplodocus. */
  // entonnoir avant le diplodocus : la voie se resserre jusqu'à la largeur de sa tête
  const funnelLen = def.diplo ? Math.round(def.diplo.funnel / step) : 0;
  const railFunnel = rails ? Math.round(30 / step) : 0;
  const limitAt = (i) => {
    if (belly) {
      // entonnoir avant la gueule, voie étroite entre les dents, puis le ventre s'élargit
      const before = (belly.i0 - i + N) % N, inside = (i - belly.i0 + N) % N;
      if (before > 0 && before <= belly.funnelN) return belly.mouth + (wallAt - belly.mouth) * smooth(Math.min(1, (before - 1) / (belly.funnelN * 0.7)));
      if (inside <= belly.n) {
        const d = inside * step;
        const w = belly.mouth + (wallAt - belly.mouth) * smooth(Math.min(1, Math.max(0, (d - belly.wideFrom) / (belly.wideTo - belly.wideFrom))));
        return belly.fit ? Math.max(belly.mouth, Math.min(w, belly.fit(d))) : w;
      }
    }
    if (rails) {
      // entonnoir de plots avant les rails : la voie se resserre jusqu'à la largeur du ruban
      const before = (rails.iR - i + N) % N;
      if (before <= railFunnel) return rails.DEMIR + 0.4 + (wallAt - rails.DEMIR - 0.4) * smooth(Math.min(1, before / (railFunnel * 0.7)));
    }
    if (!def.diplo) return wallAt;
    if (diplo[i]) return def.diplo.ride;
    const before = (diploStart - i + N) % N;
    if (before > 0 && before <= funnelLen) return def.diplo.ride + (wallAt - def.diplo.ride) * smooth(Math.min(1, (before - 1) / (funnelLen * 0.6)));
    return wallAt;
  };
  /** Hauteurs relevées sur le dos du modèle (une par échantillon de la zone). */
  // + butte de terre devant le museau : on monte dessus pour arriver sur la tête
  const moundLen = def.diplo ? Math.round(def.diplo.mound / step) : 0;
  function setDiploHeights(h) {
    for (let k = 0; k <= diploLen; k++) {
      const i = (diploStart + k) % N;
      hill[i] = h[k];
      height[i] = h[k] + ramp[i];
    }
    for (let k = 1; k <= moundLen; k++) {
      const i = (diploStart - k + N) % N;
      hill[i] = h[0] * smooth(1 - k / moundLen);
      height[i] = hill[i] + ramp[i];
    }
  }

  /** Distance d'un point (x, z) à la piste et hauteur de la piste à cet endroit. */
  const near = { d: 0, i: 0 };
  function nearest(x, z) {
    let best = Infinity, bi = 0;
    for (let i = 0; i < N; i += 2) {
      const d = (x - cx[i]) ** 2 + (z - cz[i]) ** 2;
      if (d < best) {
        best = d;
        bi = i;
      }
    }
    near.d = Math.sqrt(best);
    near.i = bi;
    return near;
  }
  /** Distance libre : tient compte de la largeur des talus. */
  const clearance = (x, z) => {
    const n = nearest(x, z);
    const h = hill[n.i];
    return n.d - (h > 0 ? h * 1.6 : h < -0.05 ? 9 : 0); // talus, ou margelle de la tranchée
  };
  /** Le point (x, z) est-il dans le bassin de l'aquarium ? (rend aussi le latéral et l'échantillon) */
  const basin = { in: false, lat: 0, i: 0, along: 0 };
  /** Fond marin en (x, z) : plage qui descend, fond plat au large, le tuyau posé dessus. */
  function lakeFloor(x, z) {
    const d = seaDist(x, z);
    let h = 0.4 - 1.2 - (aq.depth + 3.5) * smooth(Math.min(1, Math.max(0, (d + 6) / (aq.slope + 25))));
    const n = nearest(x, z);
    if (aqua[n.i] && n.d < wallAt + 2) h = Math.min(h, hill[n.i] - 0.6); // sous le tuyau
    return h;
  }
  /** Le point (x, z) est-il dans la mer (avec une marge de plage) ? Rend aussi l'échantillon du tuyau le plus proche. */
  function basinAt(x, z, margin = 0) {
    basin.in = seaDist(x, z) > -margin;
    if (basin.in && aqStart >= 0) {
      const n = nearest(x, z);
      basin.i = n.i;
      basin.lat = ((x - cx[n.i]) * nx[n.i] + (z - cz[n.i]) * nz[n.i]) * aq.side;
      basin.along = 0;
    }
    return basin;
  }

  return {
    N, step, length, cx, cz, nx, nz, ang, half, wallAt, height, hill, isRamp, bridge, gap, gapStart, gapEnd,
    rails, vrille, railFunnel,
    bridgeWide, trunk, trunkFrom, trunkTo,
    covered, belly, diplo, diploStart, diploLen, limitAt, setDiploHeights, funnelLen, moundLen,
    aqua, aqStart, aqEnd, aquarium: aq, basinAt, lakeFloor, dryTube, seaDist: (x, z) => seaDist(x, z), waterMat, tunnelH: TUNNEL_H, floorY: FLOOR,
    groundAt, slopeAt, rampW, pads, padMat, locate, nearest, clearance, at, group,
  };
}
