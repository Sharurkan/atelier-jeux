// Mosasaure géant qui s'enroule en spirale autour du tuyau de la mer.
// La tête suit un trajet (à côté du tuyau, puis en spirale autour, puis à nouveau à côté) et tout le
// corps suit le même trajet derrière elle, comme un serpent : chaque os de la colonne est orienté vers
// le point du trajet où se trouve l'os suivant. Les nageoires restent animées par l'animation « Nager ».
import { THREE } from '@kit/three.js';

export const SPIRAL = {
  length: 55, // m (le corps fait alors environ 8 m d'épaisseur)
  side: 30, // m : distance au centre du tuyau quand il nage à côté
  radiusLat: 20.5, // m : demi-largeur de l'ellipse de la spirale (le tuyau fait 9,9 m de demi-largeur)
  radiusUp: 12.3, // m : demi-hauteur de l'ellipse (la voûte monte à 5,8 m au-dessus de la route)
  centerUp: 1.7, // m : centre de la spirale au-dessus de la route
  pitch: 75, // m de tuyau par tour (environ)
  ahead: 26, // m : la tête reste devant le joueur
  undulation: 0.9, // m : ondulation de nage (vers la queue)
  underDepth: 9, // m : au début, il nage sous la route de verre (centre du corps sous la route)
  underEnd: 25, // m avant le début de la spirale : il commence à remonter
  underBlend: 30, // m pour passer de dessous à la spirale
  breachLat: 4.2, // m : 3e tour, la tête a cassé la vitre et entre dans le tuyau (le mur est à 9,9 m du centre)
  breachUp: 3.4, // m : hauteur de la tête au-dessus de la route
  breachSlope: 4, // le corps arrive presque à angle droit (m d'écart par m de tuyau)
};

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function createSpiralMosa({ track, mosa }) {
  const S = SPIRAL, N = track.N, aq = track.aquarium, sd = aq.side;
  const len = (track.aqEnd - track.aqStart + N) % N, LEN = len * track.step;
  // portion du tuyau sous l'eau (hors chenaux secs)
  let wet0 = 0, wet1 = LEN;
  for (let k = 0; k < len; k++) if (!track.dryTube[(track.aqStart + k) % N]) { wet0 = k * track.step; break; }
  for (let k = len - 1; k >= 0; k--) if (!track.dryTube[(track.aqStart + k) % N]) { wet1 = k * track.step; break; }
  const u0 = wet0 + 38, u1raw = wet1 - 45;
  const turns = Math.max(1, Math.round((u1raw - u0) / S.pitch)), pitch = (u1raw - u0) / turns, u1 = u0 + turns * pitch;
  // (la casse : à mi-chemin de la spirale, dans la partie sous l'eau)
  const breachU = (u0 + u1raw) / 2;

  // ---------- le trajet : point, « dehors » (radial) et poids de spirale selon u (m le long du tuyau) ----------
  const tmp = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, w: 0 };
  // casse du tuyau (3e tour) : point du tuyau où la tête est passée (au milieu de la spirale)
  const BK = Math.hypot(1, S.breachSlope);
  const breach = { on: false, u: breachU, t: 0, x: 0, y: 0, z: 0, i: (track.aqStart + Math.round(breachU / track.step)) % N, nx: 0, nz: 0, h: 0 };
  breach.lat = S.breachLat;
  // (corps à d m du museau, le long du tuyau : écart à l'axe et hauteur au-dessus de la route, sans l'ondulation)
  breach.bodyAt = (d) => ({ lat: S.breachLat + d * S.breachSlope, up: S.breachUp + Math.max(0, Math.min(d, 20)) * 0.3, along: -d });
  breach.nx = track.nx[breach.i] * sd; breach.nz = track.nz[breach.i] * sd; breach.h = track.hill[breach.i];
  breach.x = track.cx[breach.i] + breach.nx * 9.6; breach.z = track.cz[breach.i] + breach.nz * 9.6; breach.y = breach.h + S.breachUp; // (trou dans la vitre)
  function pathAt(u, out = tmp) {
    // 3e tour : il a cassé le tuyau. Le corps arrive en biais depuis le large et la tête passe à travers la vitre.
    if (breach.on && u <= breach.u + 6) {
      const fs = Math.max(0, Math.min(len - 1.001, u / track.step)), k = Math.floor(fs), f = fs - k;
      const i = (track.aqStart + k) % N, j = (i + 1) % N;
      const cx = track.cx[i] + (track.cx[j] - track.cx[i]) * f, cz = track.cz[i] + (track.cz[j] - track.cz[i]) * f;
      const h = track.hill[i] + (track.hill[j] - track.hill[i]) * f;
      const d = breach.u - u, lat = S.breachLat + d * S.breachSlope; // (d < 0 : juste devant le museau, dans le prolongement)
      out.x = cx + track.nx[i] * sd * lat;
      out.z = cz + track.nz[i] * sd * lat;
      out.y = h + S.breachUp + Math.max(0, Math.min(d, 20)) * 0.3 + Math.sin(breach.t * 3 + d * 0.3) * 0.25 * Math.max(0, Math.min(1, d / 8)); // (le corps remonte un peu vers le large)
      out.rx = 0; out.ry = 1; out.rz = 0; out.w = 0;
      return out;
    }
    const fs = Math.max(0, Math.min(len - 1.001, u / track.step)), k = Math.floor(fs), f = fs - k;
    const i = (track.aqStart + k) % N, j = (i + 1) % N;
    const cx = track.cx[i] + (track.cx[j] - track.cx[i]) * f, cz = track.cz[i] + (track.cz[j] - track.cz[i]) * f;
    const h = track.hill[i] + (track.hill[j] - track.hill[i]) * f;
    const nx = track.nx[i] * sd, nz = track.nz[i] * sd;
    const w = smooth((u - (u0 - 40)) / 40) * (1 - smooth((u - u1) / 40));
    const th = 2 * Math.PI * Math.max(0, Math.min(turns, (u - u0) / pitch));
    const c = Math.cos(th), s = Math.sin(th);
    let lat = S.side + (S.radiusLat - S.side) * w, up = S.radiusUp * w;
    // au bout : il s'écarte du tuyau et repart au large
    lat += smooth((u - (wet1 - 10)) / 50) * 45;
    let yc = h + 5 + (S.centerUp - 5) * w;
    // au début : il nage juste sous le tuyau (on le voit à travers la route de verre), puis remonte s'enrouler
    const under = 1 - smooth((u - (u0 - S.underEnd)) / S.underBlend);
    lat *= 1 - under;
    up *= 1 - under;
    yc += (h - S.underDepth - yc) * under;
    out.x = cx + nx * c * lat;
    out.z = cz + nz * c * lat;
    out.y = yc + s * up;
    // dos : vers le haut à côté du tuyau, tourné vers le dehors de la spirale pendant qu'il s'enroule
    const rx = nx * c, ry = s, rz = nz * c;
    out.rx = rx * w;
    out.ry = ry * w + (1 - w);
    out.rz = rz * w;
    out.w = w;
    return out;
  }
  // table : longueur parcourue le long du trajet en fonction de u (pour placer le corps derrière la tête)
  const U0 = -40, U1 = LEN + 60, DU = 0.5, NS = Math.ceil((U1 - U0) / DU) + 1;
  const arc = new Float32Array(NS);
  {
    const a = { ...tmp }, b = { ...tmp };
    pathAt(U0, a);
    for (let k = 1; k < NS; k++) {
      pathAt(U0 + k * DU, b);
      arc[k] = arc[k - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      Object.assign(a, b);
    }
  }
  const arcOf = (u) => {
    const f = (u - U0) / DU, k = Math.max(0, Math.min(NS - 2, Math.floor(f)));
    return arc[k] + (arc[k + 1] - arc[k]) * (f - k);
  };
  const uOfArc = (A) => {
    let lo = 0, hi = NS - 1;
    if (A <= arc[0]) return U0 + (A - arc[0]);
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (arc[m] < A) lo = m;
      else hi = m;
    }
    return U0 + (lo + (A - arc[lo]) / Math.max(1e-6, arc[hi] - arc[lo])) * DU;
  };

  // ---------- squelette : colonne (tête -> queue) mesurée au repos ----------
  const bones = {};
  mosa.model.traverse((o) => {
    if (!o.isBone) return;
    const m = o.name.match(/^Bone0*(\d*)_/);
    if (m) bones[m[1] === '' ? 'root' : +m[1]] = o;
  });
  const skinned = [];
  mosa.model.traverse((o) => { if (o.isSkinnedMesh) skinned.push(o); });
  mosa.root.position.set(0, 0, 0);
  mosa.root.rotation.set(0, 0, 0);
  mosa.root.updateMatrixWorld(true);
  for (const sm of skinned) sm.skeleton.pose();
  mosa.root.updateMatrixWorld(true);
  const headIds = [25, 24, 23, 1]; // de la tête vers le milieu
  const tailIds = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]; // du milieu vers la queue
  const ok = bones.root && [...headIds, ...tailIds].every((n) => bones[n]);
  if (!ok) return null;
  const wp = (b) => b.getWorldPosition(new THREE.Vector3());
  const wq = (b) => b.getWorldQuaternion(new THREE.Quaternion());
  // points de la colonne, de la tête à la queue
  const J0 = wp(bones[2]); // jonction (tête et queue partent d'ici)
  const j25 = wp(bones[25]), j24 = wp(bones[24]);
  const headTip = j25.clone().addScaledVector(j25.clone().sub(j24).normalize(), j25.distanceTo(J0) * 0.9);
  const tail17 = bones[17], tailTip = wp(tail17).clone().addScaledVector(wp(tail17).sub(wp(bones[16])).normalize(), wp(tail17).distanceTo(wp(bones[16])));
  // chaîne : [os, point de départ, point d'arrivée] dans le sens tête -> queue du trajet
  const pts = [headTip, wp(bones[25]), wp(bones[24]), wp(bones[23]), J0, ...tailIds.slice(1).map((n) => wp(bones[n])), tailTip];
  const sOf = [0];
  for (let k = 1; k < pts.length; k++) sOf.push(sOf[k - 1] + pts[k].distanceTo(pts[k - 1]));
  // chaque os : où il commence et où il pointe (indices dans pts) ; les os de la tête pointent vers l'avant
  // (dans l'ordre de la hiérarchie : chaque parent est posé avant ses enfants)
  const chain = [
    { b: bones[1], from: 4, to: 3 },
    { b: bones[23], from: 3, to: 2 },
    { b: bones[24], from: 2, to: 1 },
    { b: bones[25], from: 1, to: 0 },
    ...tailIds.map((n, q) => ({ b: bones[n], from: 4 + q, to: 5 + q })),
  ];
  const UPV = new THREE.Vector3(0, 1, 0);
  const basis = (fwd, up, out) => {
    const f = fwd.clone().normalize(), s = new THREE.Vector3().crossVectors(up, f);
    if (s.lengthSq() < 1e-6) s.set(1, 0, 0);
    s.normalize();
    const u = new THREE.Vector3().crossVectors(f, s);
    return out.makeBasis(s, u, f);
  };
  for (const c of chain) {
    c.restQ = wq(c.b);
    c.restBasisInv = basis(pts[c.to].clone().sub(pts[c.from]), UPV, new THREE.Matrix4()).invert();
    c.parent = c.b.parent;
  }
  const rootB = bones.root;
  const rootQ = wq(rootB), rootP = wp(rootB);
  const rootBasisInv = basis(pts[5].clone().sub(pts[4]), UPV, new THREE.Matrix4()).invert();
  const rootOffset = J0.clone().sub(rootP); // de l'os racine à la jonction, au repos
  const rootParent = rootB.parent;

  // ---------- état ----------
  const st = { uh: u0 - 10, v: 0, t: 0, p: 0, x: 0, y: 0, z: 0, dbg: null };
  const P = pts.map(() => new THREE.Vector3()), UP = pts.map(() => new THREE.Vector3());
  const mB = new THREE.Matrix4(), qD = new THREE.Quaternion(), qP = new THREE.Quaternion();
  const desired = new Map(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), mP = new THREE.Matrix4();
  const pt = { ...tmp };

  // repère du corps au repos : de la queue vers la tête, dos vers le haut
  const restBodyInv = basis(headTip.clone().sub(tailTip), UPV, new THREE.Matrix4()).invert();
  const Lbody = sOf[sOf.length - 1];
  const pA = new THREE.Vector3(), pB = new THREE.Vector3(), upS = new THREE.Vector3(), side = new THREE.Vector3();
  /** Point du trajet à s m derrière la tête, avec l'ondulation de nage ; up = dos à cet endroit. */
  function pAt(Ah, s, t, out, up) {
    // (casse : trajet en ligne droite, s m le long du corps = s / BK m le long du tuyau)
    pathAt(breach.on ? breach.u - s / BK : uOfArc(Ah - s), pt);
    out.set(pt.x, pt.y, pt.z);
    if (up) up.set(pt.rx, pt.ry, pt.rz).normalize();
    return out;
  }
  /** Rotation qui amène le corps (au repos) dans le repère du trajet à s. */
  const qS = new THREE.Quaternion();
  function deltaAt(Ah, s, t) {
    pAt(Ah, s - 1.5, t, pA, null);
    pAt(Ah, s + 1.5, t, pB, upS);
    const fwd = pA.sub(pB); // vers la tête
    // ondulation : le corps pivote un peu de gauche à droite, plus vers la queue
    side.crossVectors(upS, fwd).normalize();
    const amp = S.undulation * 0.08 * (0.3 + (s / Lbody) * 1.4);
    fwd.normalize().addScaledVector(side, Math.sin(t * 2.2 - (s / Lbody) * 7) * amp);
    basis(fwd, upS, mB);
    return qS.setFromRotationMatrix(mB.multiply(restBodyInv));
  }

  const jawB = mosa.root.getObjectByName('Bone026_029'), jawRest = jawB ? jawB.quaternion.clone() : null;
  const jawQ = new THREE.Quaternion(), JAW_X = new THREE.Vector3(1, 0, 0);
  let jawOpen = 0;
  function pose(t) {
    const Ah = arcOf(st.uh);
    // racine : la jonction tombe sur son point du trajet
    const sJ = sOf[4];
    const dRoot = deltaAt(Ah, sJ, t).clone();
    pAt(Ah, sJ, t, v1, null);
    const rootWQ = dRoot.clone().multiply(rootQ);
    const rootWP = v1.clone().sub(rootOffset.clone().applyQuaternion(dRoot));
    rootParent.updateMatrixWorld(true);
    mP.copy(rootParent.matrixWorld).invert();
    rootB.position.copy(rootWP).applyMatrix4(mP);
    rootParent.getWorldQuaternion(qP);
    rootB.quaternion.copy(qP.invert().multiply(rootWQ));
    desired.set(rootB, rootWQ);
    // chaque os de la colonne garde sa forme et tourne avec le trajet à son endroit
    for (const c of chain) {
      const s = (sOf[c.from] + sOf[c.to]) / 2;
      const w = deltaAt(Ah, s, t).clone().multiply(c.restQ);
      desired.set(c.b, w);
      const pq = desired.get(c.parent);
      if (pq) c.b.quaternion.copy(pq.clone().invert().multiply(w));
    }
    pAt(Ah, 0, t, v1, null);
    st.x = v1.x;
    st.y = v1.y;
    st.z = v1.z;
    // gueule : grande ouverte quand la tête passe à travers la vitre (os de la mâchoire inférieure, trouvé à la main : Bone026)
    if (jawB) {
      jawOpen += ((breach.on ? 1 : 0) - jawOpen) * 0.08;
      jawB.quaternion.copy(jawRest).multiply(jawQ.setFromAxisAngle(JAW_X, jawOpen * (0.55 + Math.sin(t * 2.5) * 0.08)));
    }
  }

  return {
    state: st,
    breach,
    /** 3e tour : la tête passe à travers la vitre (true) ; sinon il s'enroule autour du tuyau. */
    setBreach(on) { breach.on = on; },
    u0, u1, turns,
    /** player.idx, player.speed ; avance de la tête pour rester devant le joueur. */
    update(dt, player) {
      st.t += dt;
      if (breach.on) {
        // la tête reste coincée dans le trou de la vitre ; elle s'agite un peu (pathAt)
        breach.t += dt;
        st.uh = breach.u; st.v = 0; st.p = st.uh;
        mosa.root.visible = true;
        return;
      }
      let ps = ((player.idx - track.aqStart + N) % N) * track.step;
      if (typeof window !== 'undefined' && window.__spiralU != null) { ps = window.__spiralU; player = { speed: 0, idx: player.idx }; st.uh = ps + S.ahead; } // (contrôle de test)
      const inTube = ps < LEN + 30;
      const minHead = u0 - 10 + 0; // (il attend au début, le corps à côté du tuyau)
      const target = inTube ? Math.max(minHead, ps + S.ahead) : U1;
      const e = target - st.uh;
      st.v += (Math.max(e > 0 ? 2 : 0, Math.min(90, player.speed * (inTube ? 1 : 0) + e * 1.6)) - st.v) * Math.min(1, dt * 4);
      st.uh = Math.min(U1 - 1, st.uh + st.v * dt);
      if (!inTube && ps > LEN + 30 && ps < LEN + 400) st.uh = U1 - 1;
      if (inTube === false && ps > N * track.step - 600) { st.uh = minHead; st.v = 0; } // (prêt pour le tour suivant)
      st.p = st.uh;
      mosa.root.visible = st.uh < wet1 + 20; // (au-delà, il repart au large en eau peu profonde : on ne le voit plus)
      st.dbg = [Math.round(ps), Math.round(st.uh), Math.round(st.v)];
    },
    /** À appeler après mixer.update : pose la colonne sur le trajet. */
    pose(t) {
      pose(t);
    },
  };
}
