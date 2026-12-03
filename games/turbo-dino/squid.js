// Kraken des Abysses (pieuvre géante), tout dessiné en code. Il suit la course :
//  - tour 1 : il reste au loin dans le noir, on ne voit que ses deux gros yeux qui brillent ;
//  - tour 2 : il attend près du bout de la boucle et traverse au-dessus de la route quand le joueur arrive ;
//  - tour 3 : il est enroulé en haut d'un pic rocheux au bord de la route et ses deux longs tentacules
//    frappent la route à côté du kart (à éviter : un kart touché fait un bond et ralentit).
// (les deux bras de devant sont ceux qui frappent ; les noms « squid » / « tentacules » sont restés du calmar)
// Corps + yeux : 2 draw calls ; 6 bras en couronne + 2 bras qui frappent : 1 InstancedMesh plié dans le shader ; halos : 1.
import { THREE } from '@kit/three.js';
import { paint, mergeGeometries } from './models.js';
import { glowSkin } from './abyssdeco.js';

const ARM_L = 17; // longueur d'un bras (m) dans la géométrie (les bras qui frappent sont étirés)
const TENT_S = 2; // un bras qui frappe = 2 bras
const SIZE = 2.6; // taille du kraken (le personnage principal : énorme)
const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));

function armGeometry(skin, sucker) {
  // tube le long de +Y, effilé, ventouses sur la face +Z (vers l'intérieur une fois posé)
  const parts = [paint(new THREE.CylinderGeometry(0.14, 1.25, ARM_L, 10, 30, true).translate(0, ARM_L / 2, 0), skin)];
  for (let k = 1; k < 20; k++) {
    const t = k / 20, r = 1.25 - t * 1.08;
    parts.push(paint(new THREE.CylinderGeometry(r * 0.4, r * 0.45, 0.1, 7).rotateX(Math.PI / 2).translate(0, t * ARM_L, r * 0.9), sucker));
  }
  return mergeGeometries(parts);
}

function bodyGeometry(c) {
  const parts = [];
  // manteau (le long de +Y, au-dessus de la tête) : profil tourné, ventre plus clair devant
  const prof = [];
  for (let k = 0; k <= 16; k++) {
    const t = k / 16;
    prof.push(new THREE.Vector2(Math.max(0.12, 4.6 * Math.sin(Math.PI * (0.18 + 0.82 * t)) ** 0.75 * (1 - t * 0.15)), 1.2 + t * 11));
  }
  const mantle = new THREE.LatheGeometry(prof, 20).toNonIndexed();
  // poche un peu bosselée (plus vivante qu'un œuf lisse)
  {
    const pp = mantle.attributes.position;
    for (let v = 0; v < pp.count; v++) {
      const x = pp.getX(v), y = pp.getY(v), z = pp.getZ(v), k = 1 + 0.06 * Math.sin(x * 1.7 + y * 0.9) * Math.sin(z * 1.9 - y * 0.6);
      pp.setXYZ(v, x * k, y, z * k);
    }
  }
  {
    const pos = mantle.attributes.position, col = [];
    const a = new THREE.Color(c.skin), b = new THREE.Color(c.belly), s = new THREE.Color(c.spot), tmp = new THREE.Color();
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
      tmp.copy(a).lerp(b, clamp01(z / 3) * 0.6);
      if (Math.sin(x * 2.1 + y * 1.3) * Math.sin(y * 0.9 - z * 1.7) > 0.5) tmp.lerp(s, 0.75); // taches qui brillent
      col.push(tmp.r, tmp.g, tmp.b);
    }
    mantle.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    parts.push(mantle);
  }
  // tête large (les yeux sur les côtés) et couronne d'où partent les bras, avec la toile entre eux
  parts.push(paint(new THREE.SphereGeometry(3, 16, 12).scale(1.05, 1, 1), c.skin));
  parts.push(paint(new THREE.CylinderGeometry(2.6, 3.2, 2.2, 16).translate(0, -2.2, 0), c.skin));
  parts.push(paint(new THREE.CylinderGeometry(3.3, 4.3, 1.6, 16, 1, true).translate(0, -3.9, 0), c.belly));
  // bourrelets au-dessus des yeux
  for (const s of [1, -1]) parts.push(paint(new THREE.SphereGeometry(1.2, 10, 8).scale(1, 0.6, 1.2).translate(s * 2.6, 1.9, 0.6), c.skin));
  return mergeGeometries(parts);
}

export function createSquid({ scene, colors, zone, outward, rockY, surface = 36 }) {
  const TOP = surface - 2 - 12.2 * SIZE * 0.85; // (plus haut, le haut de sa tête sortirait de l'eau)
  const c = colors;
  // ---------- Pic rocheux du tour 3 (le calmar s'y enroule) ----------
  const rock = { x: zone.x + outward.x * zone.rockDist, z: zone.z + outward.z * zone.rockDist, h: 9, r: 8 };
  {
    const parts = [];
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 9; k++) {
      const t = k / 8, r = rock.r * (1.15 - t * 0.45) * (0.85 + rnd() * 0.3);
      const g = new THREE.DodecahedronGeometry(r, 0).scale(1, 1.3, 1).rotateY(rnd() * 3).translate((rnd() - 0.5) * 1.2, rockY + t * (rock.h - 2), (rnd() - 0.5) * 1.2);
      parts.push(paint(g, k % 2 ? c.rock : c.rock2));
    }
    const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    m.position.set(rock.x, 0, rock.z);
    scene.add(m);
  }
  rock.top = rockY + rock.h;

  // ---------- Corps ----------
  const root = new THREE.Group();
  root.scale.setScalar(SIZE);
  scene.add(root);
  const body = new THREE.Mesh(bodyGeometry(c), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: c.glow, side: THREE.DoubleSide }));
  root.add(body);
  glowSkin(body.material, c.spot, 0.3, 0.12, 1.8); // (contour lumineux, comme les autres « esprits »)
  // yeux qui brillent (sans brouillard : on les voit de loin dans le noir), pupilles noires
  const EYES = [new THREE.Vector3(2.6, 0.9, 1.1), new THREE.Vector3(-2.6, 0.9, 1.1)];
  const eyeGeo = mergeGeometries([
    ...EYES.map((e) => paint(new THREE.SphereGeometry(1.35, 14, 10).translate(e.x, e.y, e.z), c.eye)),
    // pupille fendue (comme une vraie pieuvre)
    ...EYES.map((e) => paint(new THREE.SphereGeometry(0.6, 10, 8).scale(1, 0.35, 1).translate(e.x + Math.sign(e.x) * 0.9, e.y, e.z + 0.35), '#05060a')),
  ]);
  const eyes = new THREE.Mesh(eyeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  root.add(eyes);
  // halos des yeux (toujours face caméra)
  const haloTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  })();
  const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: haloTex, color: c.eyeGlow, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), 2);
  halos.frustumCulled = false;
  scene.add(halos);

  // ---------- Bras et tentacules (pliés dans le shader) ----------
  const COUNT = 10; // 8 bras + 2 tentacules (indices 8 et 9)
  const uTime = { value: 0 };
  const armMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: c.glow, side: THREE.DoubleSide });
  armMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aCurl;\nattribute float aPhase;\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // arc de cercle : le bras s'enroule vers +Z (angle total aCurl), et ondule doucement
        float yy = max(transformed.y, 0.0), tt = yy / ${ARM_L.toFixed(1)};
        float ang = aCurl * tt + sin(uTime * 1.8 + aPhase + tt * 5.0) * 0.35 * tt;
        float cv = ang / max(yy, 0.001);
        if (abs(ang) > 0.0005) {
          float z0 = transformed.z;
          transformed.y = sin(ang) / cv - z0 * sin(ang);
          transformed.z = (1.0 - cos(ang)) / cv + z0 * cos(ang);
        }`);
  };
  {
    // contour lumineux en plus du pliage des bras
    const fold = armMat.onBeforeCompile;
    glowSkin(armMat, c.spot, 0.3, 0.12, 1.8);
    const rim = armMat.onBeforeCompile;
    armMat.onBeforeCompile = (sh) => { fold(sh); rim(sh); };
    armMat.customProgramCacheKey = () => 'kraken-arm';
  }
  const armGeo = armGeometry(c.skin, c.sucker);
  const curl = new Float32Array(COUNT), phase = new Float32Array(COUNT);
  for (let k = 0; k < COUNT; k++) phase[k] = k * 1.7;
  armGeo.setAttribute('aCurl', new THREE.InstancedBufferAttribute(curl, 1));
  armGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
  const arms = new THREE.InstancedMesh(armGeo, armMat, COUNT);
  arms.frustumCulled = false;
  scene.add(arms);

  // ---------- État ----------
  const pos = new THREE.Vector3(zone.x + outward.x * 140, rockY + 9, zone.z + outward.z * 140);
  const quat = new THREE.Quaternion();
  const tPos = new THREE.Vector3(), tQuat = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0), Y = new THREE.Vector3(0, 1, 0);
  const st = { escort: false, phase: 'far', splay: 0.15, curl: 0.4, crossT: -1, crossLap: -1, strikeLap: -1, blink: 0, dist: 999 };
  // les deux tentacules : état de la frappe
  const tents = [0, 1].map((k) => ({ k, t: -1, delay: 0, tx: 0, ty: 0, tz: 0, hit: false, down: false }));
  const events = { cross: 0, swing: 0, impact: 0, ix: 0, iy: 0, iz: 0, ink: 0 };
  /** Coups au sol encore actifs (pour bousculer les karts qui passent dessus) : [x, z, actif]. */
  const hits = tents.map(() => ({ x: 0, z: 0, on: false }));

  const P0 = new THREE.Vector3(zone.x - outward.x * 70, rockY + 18, zone.z - outward.z * 70); // dans la boucle
  const P1 = new THREE.Vector3(zone.x + outward.x * 70, rockY + 18, zone.z + outward.z * 70); // dehors
  const faceRoad = Math.atan2(-outward.x, -outward.z); // +Z du calmar vers la route
  const tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();

  /** dAhead : mètres de piste entre le joueur et le bout de la boucle (négatif : passé). */
  function update(dt, time, { lap, racing, dAhead, aheadPoint, escort, px, pz }) {
    uTime.value = time;
    st.escort = false;
    st.blink = Math.max(0, st.blink - dt);
    if (Math.sin(time * 0.7) > 0.995 && st.blink <= 0) st.blink = 0.25;
    const want = !racing || lap <= 1 ? 'far' : lap === 2 ? 'lurk' : 'rock';
    if (want !== st.phase && st.crossT < 0) st.phase = want;

    // tour 2 : traversée au-dessus de la route quand le joueur arrive
    if (racing && lap === 2 && st.crossLap !== 2 && dAhead < 135 && dAhead > 0) {
      st.crossLap = 2;
      st.crossT = 0;
      events.cross++;
    }
    let k = 0.6; // vitesse de rapprochement vers la pose voulue
    if (st.crossT >= 0) {
      st.crossT += dt;
      const u = clamp01(st.crossT / 5.5);
      tPos.lerpVectors(P0, P1, smooth(u));
      tPos.y += Math.sin(u * Math.PI) * 3;
      // nage : le manteau devant, les bras qui traînent derrière
      tmpV.copy(P1).sub(P0).normalize();
      tQuat.setFromUnitVectors(Y, tmpV);
      tmpQ.setFromAxisAngle(tmpV, Math.sin(time * 2) * 0.15);
      tQuat.premultiply(tmpQ);
      st.splay += (0.12 - st.splay) * Math.min(1, dt * 3);
      st.curl += (0.3 - st.curl) * Math.min(1, dt * 3);
      k = 8;
      if (u >= 1) st.crossT = -1;
    } else if (st.phase === 'far' && escort && escort(tPos)) {
      // tour 1 : il nage à côté du kart, au-dessus du gouffre, ses grands yeux tournés vers le joueur
      tPos.y += Math.sin(time * 0.5) * 2;
      tmpE.set(-0.7 + 0.15 * Math.sin(time * 0.6), Math.atan2(px - tPos.x, pz - tPos.z), 0.08 * Math.sin(time * 0.4), 'YXZ');
      tQuat.setFromEuler(tmpE);
      st.splay += (1.1 + 0.2 * Math.sin(time * 1.1) - st.splay) * Math.min(1, dt * 2);
      st.curl += (1 - st.curl) * Math.min(1, dt * 2);
      k = 2.2;
      st.escort = true;
    } else if (st.phase === 'far' || st.phase === 'lurk') {
      // il plane au loin (tour 1), ou attend dans la boucle (tour 2), debout, face à la route
      const from = st.phase === 'far' ? 140 : st.crossLap === 2 ? 80 : -70, y = st.phase === 'far' ? 22 : 24; // (assez haut : ses longs bras ne rentrent pas dans le sable)
      tPos.set(zone.x + outward.x * from + Math.sin(time * 0.21) * 12, rockY + y + Math.sin(time * 0.5) * 2.5, zone.z + outward.z * from + Math.cos(time * 0.17) * 12);
      tmpE.set(-0.9 + 0.2 * Math.sin(time * 0.4), st.phase === 'far' ? faceRoad : faceRoad + Math.PI, 0.1 * Math.sin(time * 0.3), 'YXZ');
      tQuat.setFromEuler(tmpE);
      st.splay += (1.05 + 0.15 * Math.sin(time * 1.3) - st.splay) * Math.min(1, dt * 2);
      st.curl += (1.1 - st.curl) * Math.min(1, dt * 2);
      k = st.phase === 'lurk' && pos.distanceTo(tPos) > 40 ? 0.35 : 0.8;
    } else {
      // tour 3 : enroulé en haut du pic, les bras serrés autour, le manteau penché en arrière
      tPos.set(rock.x, rock.top + 2, rock.z);
      tmpE.set(-0.45, faceRoad, 0, 'YXZ');
      tQuat.setFromEuler(tmpE);
      st.splay += (0.6 - st.splay) * Math.min(1, dt * 2);
      st.curl += (1.6 - st.curl) * Math.min(1, dt * 2);
      k = pos.distanceTo(tPos) > 30 ? 0.5 : 2;
    }
    tPos.y = Math.min(tPos.y, TOP);
    pos.lerp(tPos, 1 - Math.exp(-dt * k));
    quat.slerp(tQuat, 1 - Math.exp(-dt * Math.max(1.2, k)));

    // tour 3 : deux coups de tentacule sur la route devant le joueur, un de chaque côté
    if (racing && st.phase === 'rock' && st.strikeLap !== lap && dAhead < 75 && dAhead > 20 && pos.distanceTo(tPos) < 6) {
      st.strikeLap = lap;
      const pts = aheadPoint();
      for (let n = 0; n < 2; n++) {
        const t = tents[n];
        t.t = 0;
        t.delay = n * 0.9;
        t.tx = pts[n].x; t.ty = pts[n].y; t.tz = pts[n].z;
        t.hit = false;
      }
    }
    for (let n = 0; n < 2; n++) {
      const t = tents[n], h = hits[n];
      h.on = false;
      if (t.t < 0) continue;
      if (t.delay > 0) { t.delay -= dt; continue; }
      if (t.t === 0) events.swing++;
      t.t += dt;
      // lever 0,35 s, frapper 0,25 s, rester au sol 1,1 s, se retirer 0,7 s
      if (!t.hit && t.t > 0.6) {
        t.hit = true;
        events.impact++;
        events.ix = t.tx; events.iy = t.ty; events.iz = t.tz;
        if (n === 1) events.ink++;
      }
      h.on = t.t > 0.6 && t.t < 1.7;
      h.x = t.tx; h.z = t.tz;
      if (t.t > 2.4) t.t = -1;
    }
    st.dist = dAhead;
  }

  const tmpM = new THREE.Matrix4(), tmpM2 = new THREE.Matrix4(), base = new THREE.Vector3(), dir = new THREE.Vector3();
  const sc = new THREE.Vector3(), q2 = new THREE.Quaternion();
  const bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3();
  function render(camera) {
    root.position.copy(pos);
    root.quaternion.copy(quat);
    eyes.scale.set(1, st.blink > 0 ? 0.15 : 1, 1);
    root.updateMatrixWorld();
    // halos des yeux
    for (let e = 0; e < 2; e++) {
      tmpV.copy(EYES[e]).multiplyScalar(1.15).applyMatrix4(root.matrixWorld);
      const s = st.blink > 0 ? 0.001 : 12;
      halos.setMatrixAt(e, tmpM.compose(tmpV, camera.quaternion, sc.set(s, s, s)));
    }
    halos.instanceMatrix.needsUpdate = true;
    // 8 bras : en couronne sous la tête, écartés de « splay », ventouses vers l'axe
    for (let a = 0; a < 8; a++) {
      if (a >= 6) { arms.setMatrixAt(a, tmpM.makeScale(0, 0, 0)); continue; } // (2 instances libres)
      const ang = Math.PI / 2 + Math.PI / 4 + (a / 5) * Math.PI * 1.5; // (de derrière à devant, la place libre devant)
      const ca = Math.cos(ang), sa = Math.sin(ang);
      by.set(Math.sin(st.splay) * ca, -Math.cos(st.splay), Math.sin(st.splay) * sa); // direction du bras
      bz.set(-ca, 0, -sa).addScaledVector(by, ca * by.x + sa * by.z).normalize(); // vers l'intérieur, ⟂ au bras
      bx.crossVectors(by, bz);
      tmpM2.makeBasis(bx, by, bz).setPosition(ca * 3.2, -4.6, sa * 3.2);
      arms.setMatrixAt(a, tmpM.multiplyMatrices(root.matrixWorld, tmpM2));
      curl[a] = st.curl + 0.25 * Math.sin(a * 2.3);
    }
    // 2 tentacules (devant) : pendants, ou en pleine frappe vers un point de la route
    for (let n = 0; n < 2; n++) {
      const t = tents[n], s = n ? -1 : 1;
      base.set(s * 1.6, -4.6, 2.6).applyMatrix4(root.matrixWorld);
      // repos : pendant vers le bas, un peu écarté
      dir.set(s * 0.25, -1, 0.35).normalize().transformDirection(root.matrixWorld);
      let len = ARM_L * TENT_S, cl = st.curl * 0.6;
      if (t.t >= 0 && t.delay <= 0) {
        const raised = tmpV.set(s * 0.3, 1.2, -0.6).normalize().transformDirection(root.matrixWorld);
        const target = tmpV2.set(t.tx - base.x, t.ty + 0.4 - base.y, t.tz - base.z);
        const tl = target.length();
        target.multiplyScalar(1 / tl);
        if (t.t < 0.35) { // lever
          q2.setFromUnitVectors(Y, dir); tmpQ.setFromUnitVectors(Y, raised); q2.slerp(tmpQ, smooth(t.t / 0.35)); dir.copy(Y).applyQuaternion(q2);
          cl = 0.5;
        } else if (t.t < 0.6) { // frapper
          q2.setFromUnitVectors(Y, raised); tmpQ.setFromUnitVectors(Y, target); q2.slerp(tmpQ, (t.t - 0.35) / 0.25); dir.copy(Y).applyQuaternion(q2);
          len += (tl - len) * ((t.t - 0.35) / 0.25);
          cl = 0.1;
        } else if (t.t < 1.7) { // au sol
          dir.copy(target);
          len = tl;
          cl = 0.05;
        } else { // retour
          const u = smooth((t.t - 1.7) / 0.7);
          q2.setFromUnitVectors(Y, target); tmpQ.setFromUnitVectors(Y, dir); q2.slerp(tmpQ, u); dir.copy(Y).applyQuaternion(q2);
          len = tl + (len - tl) * u;
          cl = 0.05 + u * cl;
        }
      }
      q2.setFromUnitVectors(Y, dir);
      arms.setMatrixAt(8 + n, tmpM.compose(base, q2, sc.set(SIZE, len / ARM_L, SIZE)));
      curl[8 + n] = cl;
    }
    arms.instanceMatrix.needsUpdate = true;
    armGeo.attributes.aCurl.needsUpdate = true;
  }

  return {
    update, render, events, hits, rock,
    state: () => ({ phase: st.crossT >= 0 ? 'cross' : st.phase, escort: st.escort, x: Math.round(pos.x), y: Math.round(pos.y), z: Math.round(pos.z), d: Math.round(st.dist), strikes: tents.map((t) => +t.t.toFixed(2)) }),
    focus: () => pos,
    head: () => pos,
  };
}
