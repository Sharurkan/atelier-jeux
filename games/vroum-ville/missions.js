// Les métiers : plusieurs types de mission par véhicule, tirés au hasard (rng).
// Chaque mission expose :
//   start(level) -> durée (s), update(dt) -> 'done' | 'fail' | null, target (point {x,z,y?} ou null), label(), stop()
//   et en option : title, doneText, failText, ownsAction (Espace pris par la mission), list / pts (mini-carte),
//   obstacles + bumped (objets solides), aim (lance à eau), info() (état pour les tests).
import { THREE } from '@kit/three.js';
import { isTouch } from '@kit/index.js';
import { matiereFlamme } from './mobilier.js';
import { botteFoin } from './campagne.js';
import { RW } from './town.js';
import { creerMetiers } from './metiers.js';

const KEY = isTouch ? 'A' : 'Espace'; // bouton d'action dans les textes
const LANE = RW * 0.23; // milieu de la voie de droite (distance à l'axe de la rue)
const RING_Y = 5; // hauteur du centre des anneaux

// Types de mission par véhicule. Le premier est joué au niveau 1, le suivant au niveau 2..., puis tirage au hasard.
export const TYPES = {
  pompier: ['feu', 'chat', 'sauvetage', 'herbes'],
  police: ['poursuite', 'radar', 'perdu'],
  poubelle: ['poubelles', 'nettoyage'],
  tracteur: ['labour', 'semis', 'moisson', 'foin', 'vaches'], // toujours dans cet ordre : l'année à la ferme
  f1: ['course', 'vitesse', 'rival'],
  sportive: ['course', 'vitesse', 'taxi', 'rival'],
  supercar: ['course', 'vitesse', 'rival', 'taxi'],
  moto: ['course', 'vitesse', 'taxi', 'rival'],
  cross: ['sauts', 'rival'],
  camion: ['livraison', 'depannage', 'demenagement'],
  train: ['gare', 'troupeau'],
};
const RAPIDE = ['vitesse', 'course', 'rival', 'taxi']; // véhicule absent de la table : une voiture rapide
const EN_ORDRE = new Set(['tracteur']);
// Pictogrammes : les petits ne lisent pas encore
export const PICTOS = {
  feu: '🔥', chat: '🐱', sauvetage: '🆘', herbes: '🔥', poursuite: '🚨', radar: '📸', perdu: '🧒', poubelles: '🗑️', nettoyage: '🧹',
  labour: '🚜', semis: '🌱', moisson: '🌾', foin: '🟡', vaches: '🐄', course: '⭕', vitesse: '🚀', rival: '🏁', taxi: '🚕', sauts: '⭐',
  livraison: '📦', depannage: '🔧', demenagement: '🛋️', gare: '🚉', troupeau: '🐄',
};
// Adversaire de la course contre un rival (modèle utilisé)
const RIVAL_OF = { f1: 'f1', sportive: 'supercar', supercar: 'sportive', moto: 'moto', cross: 'cross' };

export function createMissions(ctx) {
  const { scene, town, models, particles, C, rng, sfx, tone, juice, player, input } = ctx;
  const M = models.M;
  const tmp = new THREE.Vector3();
  const tgt = { x: 0, z: 0, y: 0 };
  const railOut = { x: 0, z: 0, dx: 0, dz: 1 };
  const d2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  const glow = (color, k = 0.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.4 });
  const stopped = (v = 2) => Math.abs(player.speed) < v;
  const setTgt = (x, z, y = 1) => {
    tgt.x = x;
    tgt.z = z;
    tgt.y = y;
    return tgt;
  };

  // ---------- Petits retours partagés ----------
  // note qui monte avec la progression (k = 0, 1, 2...)
  const ding = (k = 0) => tone({ type: 'triangle', freq: 620 * Math.pow(1.0595, Math.min(k, 14) * 2), dur: 0.09, vol: 0.12 });
  const jingle = (notes, type = 'triangle') => notes.forEach((f, i) => tone({ type, freq: f, dur: 0.13, vol: 0.12, delay: i * 0.09 }));
  const meow = () => {
    tone({ type: 'sine', freq: 820, to: 1150, dur: 0.12, vol: 0.1 });
    tone({ type: 'sine', freq: 1150, to: 640, dur: 0.28, vol: 0.1, delay: 0.11 });
  };
  const clank = () => {
    tone({ type: 'square', freq: 220, to: 120, dur: 0.08, vol: 0.12, noise: 0.5 });
    tone({ type: 'square', freq: 300, to: 160, dur: 0.08, vol: 0.1, noise: 0.5, delay: 0.1 });
  };
  const puff = (x, y, z, colors, count = 14, speed = [1.5, 4]) => {
    tmp.set(x, y, z);
    particles.burst({ position: tmp, count, colors, speed, lift: 3 });
  };

  // Rond lumineux au sol : « arrête-toi ici »
  const padGeo = new THREE.CylinderGeometry(1, 1, 0.08, 28).translate(0, 0.05, 0);
  const padMat = new THREE.MeshStandardMaterial({ color: C.yellow, emissive: C.yellow, emissiveIntensity: 0.6, transparent: true, opacity: 0.55, depthWrite: false });
  const pad = new THREE.Mesh(padGeo, padMat);
  pad.visible = false;
  scene.add(pad);
  const showPad = (x, z, r = 3) => {
    pad.visible = true;
    pad.position.set(x, 0, z);
    pad.scale.set(r, 1, r);
  };
  const pulsePad = () => (padMat.opacity = 0.4 + Math.sin(ctx.t * 6) * 0.2);

  // ---------- Lieux ----------
  // un trottoir libre entre dmin et dmax d'un point
  function sidewalk(fx, fz, dmin, dmax) {
    const c = town.binSpots.filter((s) => {
      const d = d2(s.x, s.z, fx, fz);
      return d > dmin && d < dmax && !town.blocked(s.x, s.z, 0.8);
    });
    return rng.pick(c.length ? c : town.binSpots);
  }
  // un tronçon de rue {a, b} dont le milieu est entre dmin et dmax du joueur
  function segment(dmin, dmax, minLen = 25) {
    const segs = [];
    for (let pass = 0; pass < 2 && !segs.length; pass++) {
      for (const a of town.nodes) {
        for (const b of a.links) {
          if (a.id > b.id) continue;
          if (d2(a.x, a.z, b.x, b.z) < minLen) continue;
          const d = d2((a.x + b.x) / 2, (a.z + b.z) / 2, player.x, player.z);
          if (pass === 1 || (d > dmin && d < dmax)) segs.push(a, b);
        }
      }
    }
    const k = rng.int(0, segs.length / 2 - 1) * 2;
    return rng.chance(0.5) ? { a: segs[k], b: segs[k + 1] } : { a: segs[k + 1], b: segs[k] };
  }
  // distance du joueur au mur le plus proche d'un bâtiment
  function wallDist(h) {
    const cx = clampN(player.x, h.x - h.w / 2, h.x + h.w / 2);
    const cz = clampN(player.z, h.z - h.d / 2, h.z + h.d / 2);
    return d2(player.x, player.z, cx, cz);
  }
  const wallDist2 = (p, h) => d2(p.x, p.z, clampN(p.x, h.x - h.w / 2, h.x + h.w / 2), clampN(p.z, h.z - h.d / 2, h.z + h.d / 2));
  // le trottoir juste devant un bâtiment ; along : la rue suit x ou z
  function devant(h) {
    let best = town.binSpots[0], bd = Infinity;
    for (const s of town.binSpots) {
      const d = wallDist2(s, h);
      if (d < bd && d > 0.5 && !town.blocked(s.x, s.z, 0.8)) {
        bd = d;
        best = s;
      }
    }
    const alongZ = Math.abs(best.x - h.x) / h.w > Math.abs(best.z - h.z) / h.d;
    // sens du trottoir où les gens peuvent attendre sans être sur la chaussée
    const libre = (k) => [6, 9].every((d) => town.surfaceAt(best.x + (alongZ ? 0 : k * d), best.z + (alongZ ? k * d : 0)) !== 'road');
    const k = libre(1) || !libre(-1) ? 1 : -1;
    return { x: best.x, z: best.z, ux: alongZ ? 0 : k, uz: alongZ ? k : 0 };
  }
  // distance d'un point au flanc du véhicule (0 = collé)
  function sideGap(x, z) {
    const dx = Math.sin(player.a), dz = Math.cos(player.a);
    const rx = x - player.x, rz = z - player.z;
    const half = player.veh.len / 2;
    const u = clampN(rx * dx + rz * dz, -half, half);
    return d2(x, z, player.x + dx * u, player.z + dz * u) - player.veh.width / 2;
  }

  // ---------- Petits personnages (pool instancié, style jouet) ----------
  const PN = 48;
  const PCOLS = [C.red, C.blue, C.yellow, C.green, C.orange, C.purple, C.white].map((c) => new THREE.Color(c));
  const HAIR = [C.trunk, C.black, C.wheat, C.soilDark].map((c) => new THREE.Color(c));
  const parts = [
    [new THREE.BoxGeometry(0.46, 0.55, 0.3).translate(0, 0.275, 0), M(C.black), null],
    [new THREE.CylinderGeometry(0.26, 0.33, 0.72, 8).translate(0, 0.9, 0), M('#ffffff'), PCOLS],
    [new THREE.SphereGeometry(0.26, 10, 8).translate(0, 1.52, 0), M(C.skin), null],
    [new THREE.SphereGeometry(0.275, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.56, 0), M('#ffffff'), HAIR],
  ].map(([g, m, cols]) => {
    const im = new THREE.InstancedMesh(g, m, PN);
    im.frustumCulled = false;
    im.castShadow = true;
    if (cols) for (let i = 0; i < PN; i++) im.setColorAt(i, cols[i % cols.length]);
    scene.add(im);
    return { im, cols };
  });
  const people = Array.from({ length: PN }, (_, i) => ({ i, on: false, x: 0, y: 0, z: 0, a: 0, hop: 0, walk: 0, sc: 1.25, mode: 0, tx: 0, tz: 0, t: 0, sj: 0, ph: 0 }));
  const pM = new THREE.Matrix4(), pQ = new THREE.Quaternion(), pE = new THREE.Euler(0, 0, 0, 'YXZ'), pP = new THREE.Vector3(), pS = new THREE.Vector3();
  function addPerson(x, y, z, a = 0) {
    const p = people.find((q) => !q.on);
    if (!p) return null;
    Object.assign(p, { on: true, x, y, z, a, hop: 0, walk: 0, sc: 1.25, mode: 0, t: 0, ph: ctx.fxR() * 6 });
    for (const part of parts) {
      if (!part.cols) continue;
      part.im.setColorAt(p.i, part.cols[Math.floor(ctx.fxR() * part.cols.length)]);
      part.im.instanceColor.needsUpdate = true;
    }
    return p;
  }
  // marche vers (tx, tz) ; true une fois arrivé
  function walkTo(p, tx, tz, dt, spd = 2.4) {
    const dx = tx - p.x, dz = tz - p.z;
    const d = Math.hypot(dx, dz);
    if (d <= spd * dt) {
      p.x = tx;
      p.z = tz;
      return true;
    }
    p.x += (dx / d) * spd * dt;
    p.z += (dz / d) * spd * dt;
    p.a = Math.atan2(dx, dz);
    p.walk += dt * 13;
    return false;
  }
  function syncPeople() {
    for (const p of people) {
      if (p.on) {
        const step = Math.abs(Math.sin(p.walk)) * 0.1;
        pE.set(0, p.a, Math.sin(p.walk) * 0.08);
        pQ.setFromEuler(pE);
        pM.compose(pP.set(p.x, p.y + p.hop + step, p.z), pQ, pS.setScalar(p.sc));
      } else pM.makeScale(0, 0, 0);
      for (const part of parts) part.im.setMatrixAt(p.i, pM);
    }
    for (const part of parts) part.im.instanceMatrix.needsUpdate = true;
  }
  function clearPeople() {
    for (const p of people) p.on = false;
    syncPeople();
  }
  syncPeople();

  // ---------- Anneaux (course et course contre un rival) ----------
  const ringGeo = new THREE.TorusGeometry(4.8, 0.4, 8, 32);
  const ringMat = glow(C.yellow, 0.7);
  const ringMat2 = new THREE.MeshStandardMaterial({ color: C.yellow, transparent: true, opacity: 0.35 });
  const rings = Array.from({ length: 3 }, () => {
    const m = new THREE.Mesh(ringGeo, ringMat2);
    m.visible = false;
    scene.add(m);
    return m;
  });
  // Trace un parcours sur les rues : nodes = carrefours suivis, pts = anneaux. Renvoie la longueur.
  function buildPath(n, nodes, pts) {
    let node = town.nearestNode(player.x + Math.sin(player.a) * 25, player.z + Math.cos(player.a) * 25);
    let prev = town.nearestNode(player.x, player.z);
    if (prev === node) prev = null;
    nodes.length = pts.length = 0;
    nodes.push(node);
    pts.push({ x: node.x, z: node.z, a: Math.atan2(node.x - player.x, node.z - player.z) });
    let len = d2(player.x, player.z, node.x, node.z);
    for (let k = 1; k < n; k++) {
      const opts = node.links.filter((l) => l !== prev);
      const next = rng.pick(opts.length ? opts : node.links);
      len += d2(node.x, node.z, next.x, next.z);
      pts.push({ x: (node.x + next.x) / 2, z: (node.z + next.z) / 2, a: Math.atan2(next.x - node.x, next.z - node.z) });
      nodes.push(next);
      prev = node;
      node = next;
    }
    return len;
  }
  function layoutRings(pts, i) {
    rings.forEach((r, k) => {
      const p = pts[i + k];
      r.visible = !!p;
      if (!p) return;
      r.position.set(p.x, RING_Y, p.z);
      r.rotation.y = p.a;
      r.material = k === 0 ? ringMat : ringMat2;
    });
  }
  // le joueur passe-t-il l'anneau courant ? (m = mission avec pts et i)
  function ringPass(m) {
    rings[0].scale.setScalar(1 + Math.sin(ctx.t * 6) * 0.05);
    const p = m.pts[m.i];
    if (d2(player.x, player.z, p.x, p.z) < 6.5 && player.y < 8) {
      m.i++;
      ding(m.i);
      tmp.set(p.x, RING_Y, p.z);
      particles.burst({ position: tmp, count: 30, colors: [C.yellow, C.white], speed: [3, 9] });
      juice.shake(0.12);
      if (m.i >= m.pts.length) return 'done';
      layoutRings(m.pts, m.i);
      return 'ring';
    }
    return null;
  }

  const course = {
    title: 'Course chrono !', doneText: 'Chrono battu !',
    pts: [], nodes: [], i: 0,
    start(level) {
      const n = Math.min(4 + level, 11);
      const len = buildPath(n, this.nodes, this.pts);
      this.i = 0;
      layoutRings(this.pts, 0);
      // plus le niveau monte, moins on a de marge
      return len / (player.veh.maxSpeed * Math.min(0.75, 0.6 + level * 0.015)) + Math.max(4, 9 - level * 0.5);
    },
    update() {
      const r = ringPass(this);
      if (r === 'ring') ctx.pop(`${this.i} / ${this.pts.length}`);
      return r === 'done' ? 'done' : null;
    },
    get target() {
      const p = this.pts[this.i];
      return setTgt(p.x, p.z, RING_Y);
    },
    label() {
      return `Passe les anneaux ${this.i} / ${this.pts.length}`;
    },
    progress() {
      return [this.i, this.pts.length];
    },
    info() {
      return { i: this.i, n: this.pts.length };
    },
    stop() {
      rings.forEach((r) => (r.visible = false));
    },
  };

  // ---------- Course contre un rival ----------
  const rivalModels = {};
  function rivalModel(id) {
    const rid = RIVAL_OF[id] ?? 'sportive';
    if (!rivalModels[rid]) {
      rivalModels[rid] = models.build(rid);
      rivalModels[rid].root.visible = false;
      scene.add(rivalModels[rid].root);
    }
    return rivalModels[rid];
  }
  const rival = {
    title: 'Course contre un rival !', doneText: 'Victoire !', failText: 'Le rival a gagné !',
    pts: [], nodes: [], poly: [], cum: [], ringD: [], i: 0,
    model: null, d: 0, v: 0, vmax: 0, count: 0, x: 0, z: 0, a: 0, ahead: false, total: 1,
    start(level) {
      const n = Math.min(5 + level, 10);
      const len = buildPath(n, this.nodes, this.pts);
      this.i = 0;
      layoutRings(this.pts, 0);
      // ligne suivie par le rival : départ à côté du joueur, puis chaque carrefour
      const rx = -Math.cos(player.a), rz = Math.sin(player.a); // à droite du joueur
      this.poly.length = this.cum.length = this.ringD.length = 0;
      this.poly.push({ x: player.x + rx * 3.2, z: player.z + rz * 3.2 });
      for (const nd of this.nodes) this.poly.push(nd);
      let s = 0;
      this.cum.push(0);
      for (let k = 1; k < this.poly.length; k++) {
        s += d2(this.poly[k - 1].x, this.poly[k - 1].z, this.poly[k].x, this.poly[k].z);
        this.cum.push(s);
      }
      this.ringD.push(this.cum[1]);
      for (let k = 1; k < n; k++) this.ringD.push((this.cum[k] + this.cum[k + 1]) / 2);
      this.total = this.ringD[n - 1];
      this.model = rivalModel(player.id);
      this.model.root.visible = true;
      this.d = this.v = 0;
      this.x = this.poly[0].x;
      this.z = this.poly[0].z;
      this.a = player.a;
      this.vmax = player.veh.maxSpeed * Math.min(0.8, 0.42 + level * 0.03);
      this.count = 3;
      this.ahead = false;
      this.place();
      return len / (player.veh.maxSpeed * 0.45) + 20;
    },
    place() {
      const r = this.model;
      r.root.position.set(this.x, 0, this.z);
      r.root.rotation.y = this.a;
    },
    rivalRings() {
      let r = 0;
      while (r < this.ringD.length && this.ringD[r] <= this.d) r++;
      return r;
    },
    update(dt) {
      // compte à rebours (le rival attend, toi tu peux partir)
      if (this.count > 0) {
        const before = Math.ceil(this.count);
        this.count -= dt;
        const after = Math.ceil(this.count);
        if (after !== before) {
          if (after > 0) {
            tone({ type: 'square', freq: 440, dur: 0.12, vol: 0.12 });
            ctx.pop(String(after));
          } else {
            tone({ type: 'square', freq: 880, dur: 0.3, vol: 0.14 });
            ctx.pop('Partez !');
          }
        }
      } else {
        const rr = this.rivalRings();
        // élastique : le rival ralentit un peu s'il est très devant, accélère s'il est derrière
        const k = clampN(1 + 0.1 * (this.i - rr), 0.65, 1.15);
        // segment courant et virage à venir
        let j = 0;
        while (j < this.cum.length - 2 && this.cum[j + 1] <= this.d) j++;
        const toCorner = this.cum[j + 1] - this.d;
        const slow = toCorner < 7 && j + 2 < this.poly.length ? 0.6 : 1;
        this.v += clampN(this.vmax * k * slow - this.v, -14 * dt, 9 * dt);
        this.d += this.v * dt;
        if (this.d >= this.total) {
          this.d = this.total;
          return 'fail';
        }
        while (j < this.cum.length - 2 && this.cum[j + 1] <= this.d) j++;
        const A = this.poly[j], B = this.poly[j + 1];
        const sl = this.cum[j + 1] - this.cum[j] || 1;
        const t = (this.d - this.cum[j]) / sl;
        const dx = (B.x - A.x) / sl, dz = (B.z - A.z) / sl;
        const nx = A.x + (B.x - A.x) * t - dz * LANE, nz = A.z + (B.z - A.z) * t + dx * LANE; // voie de droite
        let da = Math.atan2(dx, dz) - this.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        this.a += da * Math.min(1, dt * 7);
        this.x += (nx - this.x) * Math.min(1, dt * 10);
        this.z += (nz - this.z) * Math.min(1, dt * 10);
        for (const w of this.model.wheels) w.obj.rotation.x += (this.v * dt) / w.r;
        this.place();
        // qui est devant ?
        const ahead = this.i > rr;
        if (ahead !== this.ahead && Math.abs(this.i - rr) >= 1) {
          this.ahead = ahead;
          if (ahead) {
            ctx.pop('Tu passes devant !');
            jingle([660, 880]);
          } else {
            ctx.pop('Le rival passe devant !');
            tone({ type: 'sawtooth', freq: 300, to: 200, dur: 0.25, vol: 0.08 });
          }
        }
      }
      const r = ringPass(this);
      return r === 'done' ? 'done' : null;
    },
    get target() {
      const p = this.pts[this.i];
      return setTgt(p.x, p.z, RING_Y);
    },
    label() {
      if (this.count > 0) return `Prêts ? ${Math.ceil(this.count)}...`;
      return `Toi ${this.i} / ${this.pts.length} · Rival ${this.rivalRings()} / ${this.pts.length}`;
    },
    progress() {
      return [this.i, this.pts.length];
    },
    info() {
      return { i: this.i, n: this.pts.length, rival: this.rivalRings(), d: +this.d.toFixed(1), total: +this.total.toFixed(1) };
    },
    stop() {
      rings.forEach((r) => (r.visible = false));
      if (this.model) this.model.root.visible = false;
    },
  };

  // ---------- Poubelles ----------
  const binBody = new THREE.CylinderGeometry(0.55, 0.45, 1.3, 10).translate(0, 0.65, 0);
  const binLid = new THREE.BoxGeometry(1.25, 0.14, 1.25).translate(0, 1.36, 0);
  const bins = Array.from({ length: 12 }, () => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(binBody, M(C.blue)); // bleue : ressort sur le camion vert
    const l = new THREE.Mesh(binLid, M(C.yellow));
    b.castShadow = l.castShadow = true;
    g.add(b, l);
    g.visible = false;
    scene.add(g);
    return g;
  });
  // On s'arrête à côté d'une poubelle : le bras la soulève, la vide à l'arrière du camion et la repose.
  // Les poubelles sont solides : leur foncer dedans les fait seulement vaciller.
  const LIFT_TIME = 1.7;
  const EMPTY_LID = M(C.grey);
  const FULL_LID = M(C.yellow);
  const poubelles = {
    title: 'Tournée des poubelles', doneText: 'Rues toutes propres !',
    list: [], got: 0, near: false, lifting: null,
    obstacles: [],
    start(level) {
      const n = Math.min(4 + level, 12);
      const spots = town.binSpots
        .map((s) => ({ s, d: d2(s.x, s.z, player.x, player.z) }))
        .filter((o) => o.d > 12 && o.d < 100);
      rng.shuffle(spots);
      this.list.length = 0;
      this.obstacles.length = 0;
      for (let k = 0; k < n && k < spots.length; k++) {
        const s = spots[k].s;
        const g = bins[k];
        g.visible = true;
        g.position.set(s.x, 0, s.z);
        g.rotation.set(0, 0, 0);
        g.scale.setScalar(1);
        g.children[1].material = FULL_LID;
        const b = { g, x: s.x, z: s.z, r: 0.65, got: false, t: 0, wob: 0 };
        this.list.push(b);
        this.obstacles.push(b);
      }
      this.got = 0;
      this.lifting = null;
      return 30 + n * Math.max(9, 12 - level * 0.3);
    },
    // choc contre une poubelle (appelé par la conduite)
    bumped(b, force) {
      if (b.got || b === this.lifting) return;
      b.wob = Math.min(1, b.wob + force / 8);
      if (force > 2) {
        tone({ type: 'square', freq: 140, to: 90, dur: 0.12, vol: 0.14, noise: 0.6 });
        ctx.pop('Doucement ! Arrête-toi à côté');
      }
    },
    update(dt) {
      this.near = false;
      for (const b of this.list) {
        // vacillement après un choc
        if (b.wob > 0 && b !== this.lifting) {
          b.wob = Math.max(0, b.wob - dt * 1.5);
          b.g.rotation.z = Math.sin(ctx.t * 22) * b.wob * 0.25;
        }
        if (b.got || this.lifting) continue;
        if (sideGap(b.x, b.z) < 4) {
          this.near = true;
          if (Math.abs(player.speed) < 2.5) {
            this.lifting = b;
            b.t = 0;
            b.g.rotation.z = 0;
            tone({ type: 'sawtooth', freq: 70, to: 140, dur: 0.6, vol: 0.08 }); // vérin
          }
        }
      }
      const b = this.lifting;
      if (!b) return null;
      // le bras : la poubelle monte à l'arrière du camion, se renverse, redescend à sa place
      b.t += dt / LIFT_TIME;
      const dx = Math.sin(player.a), dz = Math.cos(player.a);
      const back = player.veh.len / 2 + 0.4;
      const hx = player.x - dx * back, hz = player.z - dz * back;
      const k = b.t < 0.35 ? juice.ease.inOutQuad(b.t / 0.35) : b.t < 0.65 ? 1 : 1 - juice.ease.inOutQuad((b.t - 0.65) / 0.35);
      b.g.position.set(b.x + (hx - b.x) * k, 3.0 * k, b.z + (hz - b.z) * k);
      const tilt = b.t < 0.35 ? 0 : b.t < 0.5 ? (b.t - 0.35) / 0.15 : b.t < 0.65 ? 1 : 0;
      b.g.rotation.set(0, player.a, 0);
      b.g.rotateX(tilt * 2.3);
      if (b.t >= 0.4 && b.t < 0.6 && ctx.fxTick % 2 === 0) {
        tmp.set(hx, 3.2, hz);
        particles.burst({ position: tmp, count: 4, colors: [C.greenDark, C.grey, C.trunk, C.yellow], speed: [0.5, 2], lift: 0.5, gravity: -14, lifeTime: [0.3, 0.6] });
        if (ctx.fxTick % 8 === 0) tone({ type: 'square', freq: 160, to: 70, dur: 0.1, vol: 0.1, noise: 0.8, vary: 0.3 });
      }
      if (b.t >= 1) {
        b.g.position.set(b.x, 0, b.z);
        b.g.rotation.set(0, 0, 0);
        b.g.children[1].material = EMPTY_LID; // couvercle gris : vidée
        b.got = true;
        this.got++;
        this.lifting = null;
        ding(this.got);
        juice.punch(b.g.scale, 'y', 0.25);
        ctx.pop(`${this.got} / ${this.list.length}`);
        if (this.got >= this.list.length) return 'done';
      }
      return null;
    },
    get target() {
      let best = null, bd = Infinity;
      for (const b of this.list) {
        if (b.got) continue;
        const d = d2(player.x, player.z, b.x, b.z);
        if (d < bd) {
          bd = d;
          best = b;
        }
      }
      return best ? setTgt(best.x, best.z) : null;
    },
    label() {
      if (this.lifting) return 'Le bras vide la poubelle...';
      if (this.near) return 'Lâche la pédale à côté pour la ramasser';
      return `Ramasse les poubelles ${this.got} / ${this.list.length}`;
    },
    progress() {
      return [this.got, this.list.length];
    },
    info() {
      return { got: this.got, n: this.list.length };
    },
    stop() {
      bins.forEach((g) => (g.visible = false));
      this.obstacles.length = 0;
      this.lifting = null;
    },
  };

  // ---------- Grand nettoyage : papiers envolés dans la rue ----------
  const LN = 40;
  const LCOLS = [C.white, C.yellow, C.blue, C.red, C.orange].map((c) => new THREE.Color(c));
  const litter = new THREE.InstancedMesh(new THREE.BoxGeometry(0.85, 0.1, 0.62), M('#ffffff'), LN);
  litter.frustumCulled = false;
  for (let i = 0; i < LN; i++) litter.setColorAt(i, LCOLS[i % LCOLS.length]);
  litter.visible = false;
  scene.add(litter);
  const lM = new THREE.Matrix4(), lQ = new THREE.Quaternion(), lE = new THREE.Euler(), lP = new THREE.Vector3(), lS = new THREE.Vector3();
  const nettoyage = {
    title: 'Grand nettoyage', doneText: 'Tout est propre !',
    list: Array.from({ length: LN }, () => ({ x: 0, z: 0, got: true, ph: 0, pop: 0 })),
    nodes: [], pts: [], n: 0, got: 0, combo: 0, comboT: 0,
    start(level) {
      this.n = Math.min(12 + level * 4, LN);
      const segs = Math.min(3 + (level >> 1), 6);
      const len = buildPath(segs + 1, this.nodes, this.pts);
      this.pts.length = 0; // pas d'anneaux pour la mini-carte
      let placed = 0;
      for (let tries = 0; placed < this.n && tries < 400; tries++) {
        const k = rng.int(0, this.nodes.length - 2);
        const A = this.nodes[k], B = this.nodes[k + 1];
        const t = rng.range(0.12, 0.88);
        const sl = d2(A.x, A.z, B.x, B.z) || 1;
        const off = rng.range(-5, 5);
        const x = A.x + (B.x - A.x) * t - ((B.z - A.z) / sl) * off;
        const z = A.z + (B.z - A.z) * t + ((B.x - A.x) / sl) * off;
        if (town.blocked(x, z, 0.5)) continue;
        Object.assign(this.list[placed++], { x, z, got: false, ph: rng.range(0, 6), pop: 0 });
      }
      for (let i = placed; i < LN; i++) this.list[i].got = true;
      this.n = placed;
      this.got = this.combo = this.comboT = 0;
      litter.visible = true;
      this.draw();
      return len / (player.veh.maxSpeed * 0.5) + this.n * 0.9 + Math.max(8, 16 - level);
    },
    draw() {
      for (let i = 0; i < LN; i++) {
        const p = this.list[i];
        if (p.got) lM.makeScale(0, 0, 0);
        else {
          lE.set(Math.sin(ctx.t * 4 + p.ph) * 0.3, p.ph + ctx.t * 0.6, 0);
          lQ.setFromEuler(lE);
          lM.compose(lP.set(p.x, 0.15 + Math.abs(Math.sin(ctx.t * 2.5 + p.ph)) * 0.35, p.z), lQ, lS.setScalar(1));
        }
        litter.setMatrixAt(i, lM);
      }
      litter.instanceMatrix.needsUpdate = true;
    },
    update(dt) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.combo = 0;
      for (const p of this.list) {
        if (p.got || sideGap(p.x, p.z) > 0.9) continue;
        p.got = true;
        this.got++;
        this.combo++;
        this.comboT = 1.6;
        ding(this.combo);
        puff(p.x, 0.6, p.z, [C.white, C.yellow, C.blue], 10);
        if (this.combo >= 4 && this.combo % 4 === 0) ctx.pop(`Combo x${this.combo} !`);
        else if (this.got % 5 === 0) ctx.pop(`${this.got} / ${this.n}`);
      }
      this.draw();
      return this.got >= this.n ? 'done' : null;
    },
    get target() {
      let best = null, bd = Infinity;
      for (const p of this.list) {
        if (p.got) continue;
        const d = d2(player.x, player.z, p.x, p.z);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      return best ? setTgt(best.x, best.z) : null;
    },
    label() {
      return `Roule sur les papiers ${this.got} / ${this.n}`;
    },
    progress() {
      return [this.got, this.n];
    },
    info() {
      return { got: this.got, n: this.n };
    },
    stop() {
      litter.visible = false;
    },
  };

  // ---------- Feu (une ou plusieurs maisons) ----------
  const flameGeo = new THREE.PlaneGeometry(3.2, 4).translate(0, 1.7, 0);
  const flamme = matiereFlamme();
  const flames = Array.from({ length: 9 }, (_, k) => {
    const m = new THREE.Mesh(flameGeo, flamme.m);
    m.renderOrder = 20;
    m.visible = false;
    scene.add(m);
    return m;
  });
  const fireLight = new THREE.PointLight(C.orange, 0, 30, 1.5);
  scene.add(fireLight);
  const feu = {
    title: 'Au feu !', doneText: 'Feu éteint !', crowd: [], spot: null,
    maxH: Infinity, house: null, hp: 0, max: 1, spray: false, n: 0, total: 1, level: 0,
    start(level) {
      this.level = level;
      this.total = level >= 5 ? 3 : level >= 2 ? 2 : 1;
      this.n = 0;
      this.ignite(player.x, player.z, 36, 120);
      this.gather();
      return (45 + level * 3) * (1 + (this.total - 1) * 0.75);
    },
    // le rond où s'arrêter et les habitants sortis de la maison
    gather() {
      const h = this.house;
      for (const p of this.crowd) p.on = false;
      this.crowd.length = 0;
      this.spot = devant(h);
      if (wallDist2(this.spot, h) > 13) this.spot = null; // trop loin du mur : pas de rond
      else showPad(this.spot.x, this.spot.z, 4);
      const s = this.spot ?? { x: h.x, z: h.z + h.d / 2 + 4, ux: 1, uz: 0 };
      for (let k = 0; k < 3; k++) {
        const p = addPerson(s.x + s.ux * (6 + k * 1.3), 0, s.z + s.uz * (6 + k * 1.3));
        if (p) this.crowd.push(p);
      }
    },
    clearPad() {
      pad.visible = false;
      this.spot = null;
      for (const p of this.crowd) p.on = false;
      this.crowd.length = 0;
    },
    ignite(fx, fz, dmin, dmax) {
      const cands = town.houses.filter((h) => {
        const d = d2(h.x, h.z, fx, fz);
        return d > dmin && d < dmax && h !== this.house && h.h < this.maxH;
      });
      this.house = rng.pick(cands.length ? cands : town.houses);
      this.max = this.hp = 100 + this.level * 30;
      const h = this.house;
      flames.forEach((f, k) => {
        f.visible = true;
        const a = (k / flames.length) * Math.PI * 2;
        f.userData.ox = Math.cos(a) * h.w * 0.3 * ((k % 2) + 0.5);
        f.userData.oz = Math.sin(a) * h.d * 0.3 * ((k % 2) + 0.5);
        f.userData.ph = k * 1.3;
      });
      fireLight.position.set(h.x, h.h + 4, h.z);
    },
    update(dt) {
      const h = this.house;
      const k = this.hp / this.max;
      flamme.uT.value = ctx.t;
      flames.forEach((f, i) => {
        const s = (0.6 + k * 1.4) * (1 + Math.sin(ctx.t * 9 + f.userData.ph) * 0.15);
        f.scale.set(s, s * (1 + Math.sin(ctx.t * 13 + f.userData.ph) * 0.2), s);
        f.position.set(h.x + f.userData.ox, h.h * (i % 3 === 0 ? 1.35 : 0.75), h.z + f.userData.oz);
        f.visible = k > i / flames.length; // les flammes s'éteignent une par une
      });
      if (this.crowd.length) {
        pulsePad();
        for (const p of this.crowd) {
          p.a = Math.atan2(player.x - p.x, player.z - p.z);
          p.hop = Math.abs(Math.sin(ctx.t * 8 + p.ph)) * 0.3; // « par ici ! »
        }
        syncPeople();
      }
      fireLight.intensity = 40 * k * (0.8 + Math.sin(ctx.t * 17) * 0.2);
      if (ctx.fxTick % 4 === 0) {
        tmp.set(h.x + (ctx.fxR() - 0.5) * h.w, h.h * 1.4, h.z + (ctx.fxR() - 0.5) * h.d);
        particles.burst({ position: tmp, count: 3, colors: [C.black, C.grey, C.orange], speed: [0.5, 1.5], lift: 4, gravity: 2, lifeTime: [1, 2] });
      }
      this.spray = ctx.spraying && wallDist(h) < 16;
      if (this.spray) {
        this.hp -= 34 * dt;
        if (ctx.fxTick % 3 === 0) {
          tmp.set(h.x, h.h, h.z);
          particles.burst({ position: tmp, count: 3, colors: [C.white, C.smoke], speed: [1, 3], lift: 3, gravity: 1 });
        }
        if (this.hp <= 0) {
          // grosse vapeur quand le feu s'éteint
          tmp.set(h.x, h.h + 1, h.z);
          particles.burst({ position: tmp, count: 50, colors: [C.white, C.smoke, C.water], speed: [2, 6], lift: 6, gravity: 2, lifeTime: [0.8, 1.6] });
          tone({ type: 'sine', freq: 400, to: 120, dur: 0.6, vol: 0.1, noise: 1 });
          this.n++;
          if (this.n >= this.total) return 'done';
          jingle([523, 659]);
          ctx.pop(`Encore un feu ! ${this.n + 1} / ${this.total}`);
          this.ignite(h.x, h.z, 24, 96);
          this.gather();
        }
      } // le feu ne repart pas : lâcher le bouton n'annule rien
      return null;
    },
    get target() {
      return setTgt(this.house.x, this.house.z, this.house.h);
    },
    // point visé par la lance (pour le jet d'eau)
    get aim() {
      return this.house && wallDist(this.house) < 22 ? this.house : null;
    },
    label() {
      const nb = this.total > 1 ? ` (${this.n + 1}/${this.total})` : '';
      return this.wants() ? `Tiens ${KEY} : arrose le feu !${nb}` : `Une maison brûle !${nb}`;
    },
    progress() {
      return [this.max - this.hp, this.max];
    },
    wants() {
      return wallDist(this.house) < 16;
    },
    info() {
      return { hp: Math.round(this.hp), n: this.n, total: this.total };
    },
    stop() {
      flames.forEach((f) => (f.visible = false));
      fireLight.intensity = 0;
      this.clearPad();
      clearPeople();
    },
  };

  // ---------- Chat sur un toit (pompier) ----------
  const cat = new THREE.Group();
  {
    const fur = M(C.orange);
    const add = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      cat.add(m);
      return m;
    };
    add(new THREE.BoxGeometry(0.5, 0.42, 0.85), fur, 0, 0.35, 0);
    add(new THREE.BoxGeometry(0.46, 0.4, 0.38), fur, 0, 0.66, 0.46);
    for (const sx of [-0.14, 0.14]) {
      add(new THREE.ConeGeometry(0.09, 0.2, 4), fur, sx, 0.94, 0.46);
      add(new THREE.BoxGeometry(0.07, 0.07, 0.03), M(C.black), sx * 0.9, 0.7, 0.66);
    }
    for (const [x, z] of [[-0.16, 0.3], [0.16, 0.3], [-0.16, -0.3], [0.16, -0.3]]) add(new THREE.BoxGeometry(0.12, 0.2, 0.12), fur, x, 0.1, z);
    const tail = add(new THREE.BoxGeometry(0.09, 0.09, 0.6).translate(0, 0, -0.3), fur, 0, 0.5, -0.4);
    tail.rotation.x = -0.7;
    cat.userData.tail = tail;
    cat.scale.setScalar(1.5);
    cat.visible = false;
    scene.add(cat);
  }
  const ladder = new THREE.Group();
  {
    const railGeo = new THREE.BoxGeometry(0.1, 0.1, 1).translate(0, 0, 0.5);
    const rungGeo = new THREE.BoxGeometry(0.7, 0.06, 0.06);
    for (const sx of [-0.35, 0.35]) {
      const r = new THREE.Mesh(railGeo, M(C.grey));
      r.position.x = sx;
      ladder.add(r);
    }
    for (let k = 1; k < 8; k++) {
      const r = new THREE.Mesh(rungGeo, M(C.white));
      r.position.z = k / 8;
      ladder.add(r);
    }
    ladder.visible = false;
    scene.add(ladder);
  }
  // échelle : du toit du camion vers un point, dépliée à ext (0..1)
  function ladderTo(x, y, z, ext) {
    const base = (player.model?.extra.cargoY ?? 3.9) - 0.9;
    ladder.position.set(player.x - Math.sin(player.a) * 0.8, player.y + base, player.z - Math.cos(player.a) * 0.8);
    tmp.set(x, y, z);
    ladder.lookAt(tmp);
    ladder.scale.set(1, 1, Math.max(0.01, ladder.position.distanceTo(tmp) * ext));
    ladder.visible = ext > 0.02;
  }
  const catPos = new THREE.Vector3();
  const chat = {
    title: 'Un chat sur le toit !', doneText: 'Le chat est sauvé !', ownsAction: true,
    phase: 0, house: null, ext: 0, t: 0, owner: null, spot: null, meowT: 0,
    start(level) {
      const cands = town.houses.filter((h) => {
        const d = d2(h.x, h.z, player.x, player.z);
        return d > 36 && d < 132;
      });
      const h = (this.house = rng.pick(cands.length ? cands : town.houses));
      // le chat au bord du toit, du côté du trottoir
      const s = sidewalk(h.x, h.z, 0, 30);
      const cx = clampN(s.x, h.x - h.w / 2 - 0.2, h.x + h.w / 2 + 0.2);
      const cz = clampN(s.z, h.z - h.d / 2 - 0.2, h.z + h.d / 2 + 0.2);
      catPos.set(cx, h.h + 0.05, cz);
      cat.visible = true;
      cat.position.copy(catPos);
      cat.rotation.set(0, Math.atan2(s.x - h.x, s.z - h.z), 0);
      // le maître attend sur un autre trottoir
      this.spot = sidewalk(h.x, h.z, 48, 132);
      this.owner = addPerson(this.spot.x, 0, this.spot.z, 0);
      syncPeople();
      this.phase = 0;
      this.ext = 0;
      this.meowT = 1;
      ladder.visible = false;
      const d = d2(player.x, player.z, cx, cz) + d2(cx, cz, this.spot.x, this.spot.z);
      return d / (player.veh.maxSpeed * 0.5) + 30 - Math.min(level, 10);
    },
    near() {
      return d2(player.x, player.z, catPos.x, catPos.z) < 13;
    },
    update(dt) {
      cat.userData.tail.rotation.y = Math.sin(ctx.t * 5) * 0.5;
      const o = this.owner;
      if (o) {
        o.a = Math.atan2(player.x - o.x, player.z - o.z);
        o.hop = this.phase >= 2 && d2(player.x, player.z, o.x, o.z) < 40 ? Math.abs(Math.sin(ctx.t * 7)) * 0.35 : 0;
      }
      let res = null;
      if (this.phase === 0) {
        // le chat miaule quand on approche
        this.meowT -= dt;
        if (this.meowT <= 0 && d2(player.x, player.z, catPos.x, catPos.z) < 45) {
          meow();
          this.meowT = 2.5;
          juice.punch(cat.scale, 'y', 0.2, 0.35, 1.5);
        }
        const can = this.near() && stopped(1.5);
        if (can && input.down('action')) {
          this.ext = Math.min(1, this.ext + dt / 1.4);
          if (ctx.fxTick % 6 === 0) tone({ type: 'sawtooth', freq: 90 + this.ext * 120, dur: 0.08, vol: 0.06 });
        } else this.ext = Math.max(0, this.ext - dt * 0.8);
        ladderTo(catPos.x, catPos.y + 0.3, catPos.z, this.ext);
        if (this.ext >= 1) {
          this.phase = 1;
          this.t = 0;
          meow();
          ctx.pop('Viens, minou !');
        }
      } else if (this.phase === 1) {
        // le chat descend l'échelle
        this.t += dt / 1.1;
        ladderTo(catPos.x, catPos.y + 0.3, catPos.z, 1);
        const k = juice.ease.inOutQuad(Math.min(1, this.t));
        cat.position.set(catPos.x + (ladder.position.x - catPos.x) * k, catPos.y + (ladder.position.y - catPos.y) * k, catPos.z + (ladder.position.z - catPos.z) * k);
        if (this.t >= 1) {
          this.phase = 2;
          ctx.attachCargo(cat);
          cat.position.y -= 0.6;
          sfx.select();
          puff(player.x, player.y + 3, player.z, [C.orange, C.white, C.yellow], 20);
          ctx.pop('Chat à bord ! Ramène-le');
        }
      } else if (this.phase === 2) {
        this.ext = Math.max(0, this.ext - dt * 1.2);
        ladderTo(catPos.x, catPos.y + 0.3, catPos.z, this.ext);
        showPad(this.spot.x, this.spot.z, 4.5);
        pulsePad();
        if (d2(player.x, player.z, this.spot.x, this.spot.z) < 8 && stopped(2.5)) {
          this.phase = 3;
          this.t = 0;
          ctx.detachCargo(cat);
          catPos.copy(cat.position);
          pad.visible = false;
        }
      } else if (this.phase === 3) {
        // saut dans les bras du maître
        this.t += dt / 0.7;
        const k = Math.min(1, this.t);
        cat.position.set(catPos.x + (o.x - catPos.x) * k, catPos.y + (1.6 - catPos.y) * k + Math.sin(k * Math.PI) * 2, catPos.z + (o.z - catPos.z) * k);
        if (this.t >= 1) {
          meow();
          jingle([784, 988, 1175]);
          puff(o.x, 2.2, o.z, [C.red, C.white, C.orange], 30);
          res = 'done';
        }
      }
      syncPeople();
      return res;
    },
    get target() {
      if (this.phase === 0 || this.phase === 1) return setTgt(catPos.x, catPos.z, catPos.y);
      return setTgt(this.spot.x, this.spot.z);
    },
    label() {
      if (this.phase === 0) {
        if (!this.near()) return 'Un chat est coincé sur un toit !';
        return stopped(1.5) ? `Tiens ${KEY} : l'échelle monte ${Math.round(this.ext * 100)} %` : 'Arrête-toi au pied de la maison';
      }
      if (this.phase === 1) return 'Le chat descend...';
      return 'Ramène le chat à son maître';
    },
    progress() {
      return [this.phase === 0 ? this.ext : this.phase < 3 ? 1 : 2, 2];
    },
    wants() {
      return this.phase === 0 && this.near() && stopped(1.5);
    },
    regard() {
      return this.phase < 2 && this.near() && stopped(1.5) ? Math.atan2(catPos.x - player.x, catPos.z - player.z) : null;
    },
    info() {
      return { phase: this.phase, ext: +this.ext.toFixed(2) };
    },
    stop() {
      ctx.detachCargo(cat);
      cat.visible = false;
      ladder.visible = false;
      pad.visible = false;
      this.owner = null;
      clearPeople();
    },
  };

  // ---------- Poursuite ----------
  const thief = models.build('voleur');
  thief.root.visible = false;
  scene.add(thief.root);
  const poursuite = {
    title: 'Un voleur !', doneText: 'Voleur attrapé !',
    from: null, to: null, t: 0, speed: 0, caught: false, x: 0, z: 0, a: 0,
    start(level) {
      const cands = town.nodes.filter((n) => {
        const d = d2(n.x, n.z, player.x, player.z);
        return d > 42 && d < 90;
      });
      this.from = rng.pick(cands.length ? cands : town.nodes);
      this.to = this.pickNext(this.from, null);
      this.t = 0;
      this.speed = player.veh.maxSpeed * Math.min(0.85, 0.55 + level * 0.04);
      this.caught = false;
      this.x = this.from.x;
      this.z = this.from.z;
      thief.root.visible = true;
      thief.root.rotation.set(0, 0, 0);
      return 50 + level * 2;
    },
    pickNext(node, prev) {
      // fuit : préfère le carrefour le plus loin de la police, avec un peu de hasard
      let best = null, bs = -Infinity;
      for (const l of node.links) {
        if (l === prev && node.links.length > 1) continue;
        const s = d2(l.x, l.z, player.x, player.z) + rng.range(0, 25);
        if (s > bs) {
          bs = s;
          best = l;
        }
      }
      return best;
    },
    update(dt) {
      const segLen = d2(this.from.x, this.from.z, this.to.x, this.to.z) || 1;
      const speed = this.speed * (ctx.siren ? 0.78 : 1); // la sirène lui fait peur : il ralentit
      this.t += (speed * dt) / segLen;
      if (this.t >= 1) {
        const prev = this.from;
        this.from = this.to;
        this.to = this.pickNext(this.from, prev);
        this.t = 0;
      }
      const nx = this.from.x + (this.to.x - this.from.x) * this.t;
      const nz = this.from.z + (this.to.z - this.from.z) * this.t;
      // garde sa voie (à droite)
      const dx = this.to.x - this.from.x, dz = this.to.z - this.from.z;
      const dl = Math.hypot(dx, dz) || 1;
      const lx = nx - (dz / dl) * LANE, lz = nz + (dx / dl) * LANE;
      const ta = Math.atan2(dx, dz);
      let da = ta - this.a;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      this.a += da * Math.min(1, dt * 8);
      this.x += (lx - this.x) * Math.min(1, dt * 10);
      this.z += (lz - this.z) * Math.min(1, dt * 10);
      thief.root.position.set(this.x, 0, this.z);
      thief.root.rotation.y = this.a;
      for (const w of thief.wheels) w.obj.rotation.x += (speed * dt) / w.r;
      if (d2(player.x, player.z, this.x, this.z) < 6) {
        tmp.set(this.x, 1.5, this.z);
        particles.burst({ position: tmp, count: 30, colors: [C.blue, C.red, C.white], speed: [3, 8] });
        return 'done';
      }
      return null;
    },
    get target() {
      return setTgt(this.x, this.z, 1.5);
    },
    label() {
      return ctx.siren ? `Touche le voleur ! ${Math.round(d2(player.x, player.z, this.x, this.z))} m` : `Mets la sirène (${KEY}) et attrape le voleur !`;
    },
    wants() {
      return !ctx.siren;
    },
    info() {
      return { dist: Math.round(d2(player.x, player.z, this.x, this.z)) };
    },
    stop() {
      thief.root.visible = false;
    },
  };

  // ---------- Contrôle radar (police) ----------
  const radarCars = ['sportive', 'supercar'].map((id) => {
    const m = models.build(id);
    m.root.visible = false;
    scene.add(m.root);
    return m;
  });
  const LIMIT = 50;
  const radar = {
    title: 'Contrôle radar', doneText: 'Les chauffards sont flashés !', ownsAction: true,
    seg: null, ux: 0, uz: 1, len: 1, zx: 0, zz: 0, phase: 0, got: 0, need: 1, level: 0,
    car: null, ck: 0, slowRun: 0, carT: 0, kmh: 0, fast: false, judged: false, wait: 0,
    start(level) {
      this.level = level;
      const s = (this.seg = segment(24, 110, 30));
      this.len = d2(s.a.x, s.a.z, s.b.x, s.b.z);
      this.ux = (s.b.x - s.a.x) / this.len;
      this.uz = (s.b.z - s.a.z) / this.len;
      // le radar : au bord de la rue, du côté opposé à la voie des voitures
      this.zx = (s.a.x + s.b.x) / 2 + this.uz * (RW / 2);
      this.zz = (s.a.z + s.b.z) / 2 - this.ux * (RW / 2);
      this.need = Math.min(3 + (level >> 1), 7);
      this.got = 0;
      this.phase = 0;
      this.car = null;
      this.slowRun = 0;
      this.wait = 1;
      showPad(this.zx, this.zz, 3);
      return d2(player.x, player.z, this.zx, this.zz) / (player.veh.maxSpeed * 0.5) + this.need * 11 + 14;
    },
    inZone() {
      return d2(player.x, player.z, this.zx, this.zz) < 3.8 && stopped(1.5);
    },
    spawn() {
      this.ck = (this.ck + 1) % radarCars.length;
      this.car = radarCars[this.ck];
      this.car.root.visible = true;
      // jamais plus de deux voitures sages de suite
      this.fast = this.slowRun >= 2 || rng.chance(0.55);
      this.slowRun = this.fast ? 0 : this.slowRun + 1;
      // plus le niveau monte, plus les vitesses sont proches de la limite
      const lv = Math.min(this.level, 10);
      this.kmh = Math.round(this.fast ? rng.range(LIMIT + 4 + (10 - lv) * 1.2, LIMIT + 22) : rng.range(30, LIMIT - 2 - (10 - lv) * 0.6));
      this.carT = 0;
      this.judged = false;
    },
    update(dt) {
      pulsePad();
      const zone = this.inZone();
      if (this.phase === 0) {
        if (zone) {
          this.phase = 1;
          this.wait = 0.8;
          sfx.select();
          ctx.pop('Radar en place !');
        }
        return null;
      }
      const s = this.seg;
      // voitures qui passent, une à la fois
      if (!this.car) {
        this.wait -= dt;
        if (this.wait <= 0) this.spawn();
      } else {
        const v = this.kmh / 3.6;
        this.carT += v * dt;
        const x = s.a.x + this.ux * this.carT - this.uz * LANE, z = s.a.z + this.uz * this.carT + this.ux * LANE;
        this.car.root.position.set(x, 0, z);
        this.car.root.rotation.y = Math.atan2(this.ux, this.uz);
        for (const w of this.car.wheels) w.obj.rotation.x += (v * dt) / w.r;
        if (this.carT > this.len) {
          if (this.fast && !this.judged) {
            ctx.pop(`Raté ! Il roulait à ${this.kmh}`);
            tone({ type: 'sawtooth', freq: 220, to: 140, dur: 0.3, vol: 0.08 });
          }
          this.car.root.visible = false;
          this.car = null;
          this.wait = rng.range(0.5, 1.4);
        }
      }
      if (input.pressed('action')) {
        const pu = (player.x - s.a.x) * this.ux + (player.z - s.a.z) * this.uz;
        const beam = Math.max(6, 11 - this.level * 0.5);
        if (!zone) ctx.pop('Gare-toi sur le radar');
        else if (!this.car || this.judged || Math.abs(this.carT - pu) > beam) {
          tone({ type: 'square', freq: 200, dur: 0.08, vol: 0.08 });
          ctx.pop(this.car && !this.judged && this.carT < pu ? 'Trop tôt !' : 'Attends la prochaine voiture');
        } else {
          this.judged = true;
          const cp = this.car.root.position;
          if (this.fast) {
            this.got++;
            juice.flash('#ffffff', 0.18, 0.55);
            tone({ type: 'square', freq: 1800, to: 900, dur: 0.06, vol: 0.12, noise: 0.4 }); // déclic
            ding(this.got + 2);
            puff(cp.x, 1.5, cp.z, [C.white, C.yellow, C.blue], 26, [3, 8]);
            ctx.pop(`Flashé ! ${this.kmh} km/h · ${this.got} / ${this.need}`);
            if (this.got >= this.need) return 'done';
          } else {
            ctx.addTime(-5);
            juice.shake(0.15);
            tone({ type: 'sawtooth', freq: 180, to: 110, dur: 0.3, vol: 0.1 });
            ctx.pop(`${this.kmh} km/h : il respecte la limite ! −5 s`);
          }
        }
      }
      return null;
    },
    get target() {
      return this.phase === 0 || !this.inZone() ? setTgt(this.zx, this.zz) : null;
    },
    label() {
      if (this.phase === 0) return `Gare-toi sur le radar (limite ${LIMIT})`;
      if (!this.inZone()) return 'Reviens sur le radar et arrête-toi';
      const n = ` ${this.got} / ${this.need}`;
      if (!this.car || this.judged) return `Flashe les chauffards (> ${LIMIT})${n}`;
      const hint = this.level < 3 ? (this.fast ? ` : trop vite ! ${KEY}` : ' : ça va') : '';
      return `${this.kmh} km/h${hint} ·${n}`;
    },
    progress() {
      return [this.got, this.need];
    },
    wants() {
      if (!this.car || this.judged || !this.fast || this.level >= 3 || !this.inZone()) return false;
      const pu = (player.x - this.seg.a.x) * this.ux + (player.z - this.seg.a.z) * this.uz;
      return Math.abs(this.carT - pu) < Math.max(6, 11 - this.level * 0.5);
    },
    info() {
      return { phase: this.phase, got: this.got, need: this.need, kmh: this.car ? this.kmh : 0, fast: this.fast, carT: +this.carT.toFixed(1), zone: { x: +this.zx.toFixed(1), z: +this.zz.toFixed(1) } };
    },
    stop() {
      for (const c of radarCars) c.root.visible = false;
      this.car = null;
      pad.visible = false;
    },
  };

  const F = town.FIELD;
  // ---------- Bottes de foin (tracteur) ----------
  const botte = botteFoin();
  const bales = Array.from({ length: 7 }, () => {
    const m = new THREE.Mesh(botte.geo, botte.mat);
    m.castShadow = true;
    m.visible = false;
    scene.add(m);
    return m;
  });
  const foin = {
    title: 'Les bottes de foin', doneText: 'Le foin est rentré !',
    list: [], n: 0, got: 0, carry: null, drop: { x: 0, z: 0, a: 0 }, gen: 0,
    start(level) {
      metiers.champ(0, 0, 0, 1); // champ déjà moissonné
      this.n = Math.min(3 + (level >> 1), bales.length);
      this.list.length = 0;
      for (let tries = 0; this.list.length < this.n && tries < 200; tries++) {
        const c = rng.pick(town.fieldCells);
        if (this.list.some((b) => d2(b.x, b.z, c.x, c.z) < 6)) continue;
        const m = bales[this.list.length];
        m.visible = true;
        m.position.set(c.x, 0.8, c.z);
        m.rotation.set(0, rng.range(0, Math.PI), 0);
        this.list.push({ x: c.x, z: c.z, got: false, m });
      }
      this.n = this.list.length;
      // la grange (sinon le coin du champ)
      const barn = town.buildings.find((b) => b.kind === 'grange');
      const fx = (F.x0 + F.x1) / 2, fz = (F.z0 + F.z1) / 2;
      if (barn) {
        const horiz = Math.abs(fx - barn.x) / barn.w > Math.abs(fz - barn.z) / barn.d;
        this.drop.x = horiz ? barn.x + Math.sign(fx - barn.x) * (barn.w / 2 + 3) : barn.x;
        this.drop.z = horiz ? barn.z : barn.z + Math.sign(fz - barn.z) * (barn.d / 2 + 3);
        this.drop.a = horiz ? 0 : Math.PI / 2; // le tas s'aligne sur le mur
      } else Object.assign(this.drop, { x: F.x0 - 5, z: F.z0 - 5, a: 0 });
      this.got = 0;
      this.carry = null;
      this.gen++;
      return 25 + this.n * Math.max(10, 15 - level * 0.5);
    },
    update(dt) {
      if (!this.carry) {
        pad.visible = false;
        for (const b of this.list) {
          if (b.got || d2(player.x, player.z, b.x, b.z) > 3.2) continue;
          b.got = true; // ramassée (plus sur la mini-carte)
          this.carry = b;
          ctx.attachCargo(b.m);
          b.m.position.y -= 0.1;
          b.m.rotation.set(0, Math.PI / 2, 0);
          clank();
          puff(b.x, 1, b.z, [C.wheat, C.yellow], 18);
          ctx.pop('Botte chargée !');
          break;
        }
      } else {
        showPad(this.drop.x, this.drop.z, 4);
        pulsePad();
        if (d2(player.x, player.z, this.drop.x, this.drop.z) < 5.5 && stopped(4)) {
          const m = this.carry.m;
          ctx.detachCargo(m);
          // empilées contre le mur : 3 en bas, 2 au-dessus...
          const k = this.got;
          const row = k < 3 ? 0 : k < 5 ? 1 : 2;
          const col = k < 3 ? k - 1 : k < 5 ? k - 3.5 : 0;
          const ca = Math.cos(this.drop.a), sa = Math.sin(this.drop.a);
          m.rotation.set(0, this.drop.a + Math.PI / 2, 0);
          juice.tween(m.position, { x: this.drop.x + sa * col * 1.6, y: 0.8 + row * 1.5, z: this.drop.z + ca * col * 1.6 }, 0.35, juice.ease.outBack);
          this.got++;
          this.carry = null;
          ding(this.got + 2);
          puff(this.drop.x, 1.5, this.drop.z, [C.wheat, C.yellow, C.white], 20);
          ctx.pop(`${this.got} / ${this.n}`);
          if (this.got >= this.n) return 'done';
        }
      }
      return null;
    },
    get target() {
      if (this.carry) return setTgt(this.drop.x, this.drop.z);
      let best = null, bd = Infinity;
      for (const b of this.list) {
        if (b.got) continue;
        const d = d2(player.x, player.z, b.x, b.z);
        if (d < bd) {
          bd = d;
          best = b;
        }
      }
      return best ? setTgt(best.x, best.z) : null;
    },
    label() {
      return this.carry ? 'Range la botte à la grange' : `Ramasse les bottes de foin ${this.got} / ${this.n}`;
    },
    progress() {
      return [this.got, this.n];
    },
    info() {
      return { got: this.got, n: this.n, carry: !!this.carry, drop: this.drop };
    },
    stop() {
      for (const b of this.list) ctx.detachCargo(b.m);
      bales.forEach((m) => (m.visible = false));
      this.carry = null;
      pad.visible = false;
    },
  };

  // ---------- Livraison (une à trois caisses) ----------
  const crateGeo = new THREE.BoxGeometry(1.8, 1.8, 1.8);
  const crates = Array.from({ length: 3 }, () => {
    const m = new THREE.Mesh(crateGeo, M(C.trunk));
    m.castShadow = true;
    m.visible = false;
    scene.add(m);
    return m;
  });
  const livraison = {
    title: 'Une livraison', doneText: 'Tout est livré !',
    phase: 0, list: [], n: 0, got: 0, gen: 0,
    start(level) {
      this.n = level >= 4 ? 3 : level >= 1 ? 2 : 1;
      this.phase = 0;
      this.got = 0;
      this.gen++;
      this.list.length = 0;
      const cands = town.houses.filter((h) => d2(h.x, h.z, town.depot.x, town.depot.z) > 40);
      rng.shuffle(cands);
      for (const h of cands) {
        if (this.list.length >= this.n) break;
        if (this.list.some((o) => d2(o.x, o.z, h.x, h.z) < 25)) continue;
        this.list.push({ x: h.x, z: h.z, h, got: false });
      }
      this.n = this.list.length;
      crates.forEach((c, k) => {
        c.visible = k < this.n;
        c.position.set(town.depot.x - 2 + k * 2, 0.9, town.depot.z);
        c.rotation.set(0, 0, 0);
      });
      // tournée estimée : entrepôt puis maison la plus proche à chaque fois
      let x = town.depot.x, z = town.depot.z, d = d2(player.x, player.z, x, z);
      const left = this.list.slice();
      while (left.length) {
        let bi = 0;
        for (let i = 1; i < left.length; i++) if (d2(x, z, left[i].x, left[i].z) < d2(x, z, left[bi].x, left[bi].z)) bi = i;
        d += d2(x, z, left[bi].x, left[bi].z);
        x = left[bi].x;
        z = left[bi].z;
        left.splice(bi, 1);
      }
      return d / (player.veh.maxSpeed * 0.45) + 12 + this.n * 5 - Math.min(level, 8);
    },
    update() {
      if (this.phase === 0) {
        if (d2(player.x, player.z, town.depot.x, town.depot.z) < 5.5 && stopped(5)) {
          this.phase = 1;
          clank();
          sfx.select();
          ctx.pop(this.n > 1 ? `${this.n} caisses chargées !` : 'Caisse chargée !');
          for (let k = 0; k < this.n; k++) {
            ctx.attachCargo(crates[k]);
            crates[k].position.y += k * 1.85;
          }
        }
        return null;
      }
      for (const o of this.list) {
        if (o.got || wallDist(o.h) > 8 || !stopped(5)) continue;
        o.got = true;
        const c = crates[this.n - 1 - this.got]; // celle du dessus
        this.got++;
        ctx.detachCargo(c);
        const h = o.h;
        juice.tween(c.position, { x: player.x + (h.x - player.x) * 0.3, y: 0.9, z: player.z + (h.z - player.z) * 0.3 }, 0.4, juice.ease.outBack);
        const gen = this.gen;
        juice.after(1.5, () => {
          if (this.gen === gen) c.visible = false;
        });
        ding(this.got + 2);
        puff(h.x, 2, h.z, [C.yellow, C.white, C.trunk], 20);
        if (this.got >= this.n) return 'done';
        ctx.pop(`Livrée ! ${this.got} / ${this.n}`);
        break;
      }
      return null;
    },
    get target() {
      if (this.phase === 0) return setTgt(town.depot.x, town.depot.z);
      let best = null, bd = Infinity;
      for (const o of this.list) {
        if (o.got) continue;
        const d = d2(player.x, player.z, o.x, o.z);
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
      return best ? setTgt(best.x, best.z) : null;
    },
    label() {
      if (this.phase === 0) return this.n > 1 ? `Va charger les ${this.n} caisses à l'entrepôt` : 'Va charger la caisse à l\'entrepôt';
      return this.n > 1 ? `Livre les caisses ${this.got} / ${this.n}` : 'Livre la caisse à la maison';
    },
    progress() {
      return [this.got, this.n];
    },
    info() {
      return { phase: this.phase, got: this.got, n: this.n };
    },
    stop() {
      crates.forEach((c) => {
        ctx.detachCargo(c);
        c.visible = false;
      });
    },
  };

  // ---------- Dépannage : remorquer une voiture au garage (camion) ----------
  const depannage = {
    title: 'Dépannage', doneText: 'Voiture réparée !',
    phase: 0, x: 0, z: 0, a: 0, drop: null,
    start(level) {
      const s = segment(48, 132, 25);
      const len = d2(s.a.x, s.a.z, s.b.x, s.b.z);
      const ux = (s.b.x - s.a.x) / len, uz = (s.b.z - s.a.z) / len;
      this.x = (s.a.x + s.b.x) / 2 - uz * LANE;
      this.z = (s.a.z + s.b.z) / 2 + ux * LANE;
      this.a = Math.atan2(ux, uz);
      thief.root.visible = true;
      thief.root.position.set(this.x, 0, this.z);
      thief.root.rotation.set(0, this.a, 0);
      const garage = town.buildings.find((b) => b.kind === 'garage');
      // devant les portes du garage (façade sud)
      this.drop = garage ? { x: garage.x, z: garage.z + garage.d / 2 + 5 } : { x: town.depot.x, z: town.depot.z };
      this.phase = 0;
      const d = d2(player.x, player.z, this.x, this.z) + d2(this.x, this.z, this.drop.x, this.drop.z);
      return d / (player.veh.maxSpeed * 0.45) + 20 - Math.min(level, 10);
    },
    update(dt) {
      if (this.phase === 0) {
        // fumée sous le capot
        if (ctx.fxTick % 5 === 0) {
          tmp.set(this.x + Math.sin(this.a) * 1.6, 1.2, this.z + Math.cos(this.a) * 1.6);
          particles.burst({ position: tmp, count: 2, colors: [C.smoke, C.grey], speed: [0.3, 1], lift: 2.5, gravity: 1.5, lifeTime: [0.8, 1.4] });
        }
        if (d2(player.x, player.z, this.x, this.z) < player.veh.len / 2 + 4 && stopped(2)) {
          this.phase = 1;
          clank();
          puff(this.x, 1, this.z, [C.yellow, C.white], 16);
          ctx.pop('Accrochée ! Direction le garage');
        }
        return null;
      }
      // remorque : l'avant de la voiture suit l'attache à l'arrière du camion
      const hx = player.x - Math.sin(player.a) * (player.veh.len / 2 + 0.5);
      const hz = player.z - Math.cos(player.a) * (player.veh.len / 2 + 0.5);
      const vx = hx - this.x, vz = hz - this.z;
      const d = Math.hypot(vx, vz) || 1;
      const L = 2.4;
      const nx = hx - (vx / d) * L, nz = hz - (vz / d) * L;
      const moved = d2(nx, nz, this.x, this.z);
      this.x = nx;
      this.z = nz;
      this.a = Math.atan2(vx, vz);
      thief.root.position.set(this.x, 0.15, this.z);
      thief.root.rotation.set(-0.1, this.a, 0, 'YXZ');
      for (const w of thief.wheels) w.obj.rotation.x += moved / w.r;
      showPad(this.drop.x, this.drop.z, 4);
      pulsePad();
      if (d2(player.x, player.z, this.drop.x, this.drop.z) < 7 && stopped(2)) {
        thief.root.position.y = 0;
        thief.root.rotation.set(0, this.a, 0);
        clank();
        puff(this.x, 1.5, this.z, [C.yellow, C.white, C.blue], 40, [2, 7]);
        return 'done';
      }
      return null;
    },
    get target() {
      return this.phase === 0 ? setTgt(this.x, this.z) : setTgt(this.drop.x, this.drop.z);
    },
    label() {
      if (this.phase === 0) return d2(player.x, player.z, this.x, this.z) < 12 ? 'Arrête-toi devant pour l\'accrocher' : 'Une voiture est en panne !';
      return 'Remorque-la au garage';
    },
    progress() {
      return [this.phase, 2];
    },
    info() {
      return { phase: this.phase, drop: this.drop };
    },
    stop() {
      thief.root.visible = false;
      thief.root.rotation.set(0, 0, 0);
      pad.visible = false;
    },
  };

  // ---------- Taxi : un à trois clients ----------
  const taxi = {
    title: 'Taxi !', doneText: 'Clients contents !',
    n: 0, k: 0, phase: 0, pick: null, dest: null, p: null, walker: null, t: 0,
    start(level) {
      this.n = level >= 4 ? 3 : level >= 1 ? 2 : 1;
      this.k = 0;
      this.walker = null;
      this.newClient(player.x, player.z);
      return this.n * (240 / (player.veh.maxSpeed * 0.5) + 12) - Math.min(level, 8);
    },
    newClient(fx, fz) {
      this.pick = sidewalk(fx, fz, 30, 108);
      this.dest = sidewalk(this.pick.x, this.pick.z, 60, 156);
      this.p = addPerson(this.pick.x, 0, this.pick.z, 0);
      this.phase = 0;
      showPad(this.pick.x, this.pick.z, 4);
    },
    update(dt) {
      pulsePad();
      const p = this.p;
      // le client qui vient de descendre rentre chez lui
      if (this.walker) {
        const w = this.walker;
        w.t -= dt;
        walkTo(w, w.tx, w.tz, dt, 2);
        if (w.t <= 0) {
          puff(w.x, 1, w.z, [C.white, C.yellow], 10);
          w.on = false;
          this.walker = null;
        }
      }
      let res = null;
      if (this.phase === 0 && p) {
        const d = d2(player.x, player.z, p.x, p.z);
        p.a = Math.atan2(player.x - p.x, player.z - p.z);
        p.hop = d < 40 ? Math.abs(Math.sin(ctx.t * 7 + p.ph)) * 0.35 : 0; // fait signe
        if (d < 8 && stopped(2.5)) {
          this.phase = 1;
          p.hop = 0;
        }
      } else if (this.phase === 1) {
        // il monte : marche vers la voiture puis disparaît dedans
        if (walkTo(p, player.x, player.z, dt, 3) || d2(p.x, p.z, player.x, player.z) < 1.2) {
          p.on = false;
          puff(player.x, 1.5, player.z, [C.white, C.yellow], 12);
          sfx.select();
          ctx.pop(this.k === 0 ? 'Bonjour ! Emmène-moi là-bas' : 'Nouveau client à bord !');
          this.phase = 2;
          showPad(this.dest.x, this.dest.z, 4);
        }
      } else if (this.phase === 2) {
        if (d2(player.x, player.z, this.dest.x, this.dest.z) < 8 && stopped(2.5)) {
          // il descend et rentre vers la maison la plus proche
          const w = addPerson(player.x - Math.cos(player.a) * 1.8, 0, player.z + Math.sin(player.a) * 1.8, 0);
          if (w) {
            let best = town.houses[0], bd = Infinity;
            for (const h of town.houses) {
              const dd = d2(h.x, h.z, w.x, w.z);
              if (dd < bd) {
                bd = dd;
                best = h;
              }
            }
            w.tx = best.x;
            w.tz = best.z;
            w.t = 1.4;
            this.walker = w;
          }
          this.k++;
          jingle([660, 880, 1046]);
          puff(player.x, 2, player.z, [C.yellow, C.white], 20);
          if (this.k >= this.n) {
            this.phase = 3;
            this.t = 0.8;
            pad.visible = false;
            ctx.pop('Merci ! Voilà un pourboire');
          } else {
            ctx.pop(`Merci ! Client ${this.k} / ${this.n}`);
            this.newClient(this.dest.x, this.dest.z);
          }
        }
      } else if (this.phase === 3) {
        this.t -= dt;
        if (this.t <= 0) res = 'done';
      }
      syncPeople();
      return res;
    },
    get target() {
      if (this.phase <= 1) return setTgt(this.pick.x, this.pick.z);
      if (this.phase === 2) return setTgt(this.dest.x, this.dest.z);
      return null;
    },
    label() {
      const nb = this.n > 1 ? ` (${Math.min(this.k + 1, this.n)}/${this.n})` : '';
      if (this.phase === 0) return d2(player.x, player.z, this.pick.x, this.pick.z) < 12 ? `Arrête-toi devant le client${nb}` : `Va chercher le client${nb}`;
      if (this.phase === 1) return 'Le client monte...';
      if (this.phase === 2) return `Dépose le client${nb}`;
      return 'Merci !';
    },
    progress() {
      return [this.k, this.n];
    },
    info() {
      return { phase: this.phase, k: this.k, n: this.n, pick: this.pick, dest: this.dest };
    },
    stop() {
      pad.visible = false;
      this.p = this.walker = null;
      clearPeople();
    },
  };

  // ---------- Sauts (étoiles au-dessus des tremplins) ----------
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 0.45 : 1.05;
    if (i) starShape.lineTo(Math.cos(a) * r, -Math.sin(a) * r);
    else starShape.moveTo(Math.cos(a) * r, -Math.sin(a) * r);
  }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15);
  const star = new THREE.Mesh(starGeo, glow(C.yellow, 0.9));
  star.visible = false;
  scene.add(star);
  const crossRamps = town.ramps.filter((r) => r.x > 90);
  const sauts = {
    title: 'Saute les tremplins !', doneText: 'Quels sauts !',
    n: 0, got: 0, ramp: null,
    start(level) {
      this.n = Math.min(3 + level, 8);
      this.got = 0;
      this.place();
      star.visible = true;
      return 30 + this.n * Math.max(10, 14 - level * 0.4);
    },
    place() {
      const ramps = crossRamps.length ? crossRamps : town.ramps;
      let r;
      do r = rng.pick(ramps);
      while (r === this.ramp && ramps.length > 1);
      this.ramp = r;
      const L = town.RAMP.len;
      star.position.set(r.x + r.dx * (L + 4), 3.1, r.z + r.dz * (L + 4));
    },
    update() {
      star.rotation.y += 0.05;
      tmp.set(player.x, player.y + 0.8, player.z);
      if (tmp.distanceTo(star.position) < 2.4) {
        this.got++;
        ding(this.got + 3);
        particles.burst({ position: star.position, count: 40, colors: [C.yellow, C.white, C.orange], speed: [3, 10] });
        juice.shake(0.2);
        ctx.pop(`Super saut ! ${this.got} / ${this.n}`);
        if (this.got >= this.n) return 'done';
        this.place();
      }
      return null;
    },
    get target() {
      const r = this.ramp;
      // flèche vers l'élan (devant le pied du tremplin)
      const near = d2(player.x, player.z, r.x, r.z) < 16;
      return near ? setTgt(star.position.x, star.position.z) : setTgt(r.x - r.dx * 12, r.z - r.dz * 12);
    },
    label() {
      return `Saute pour attraper l'étoile ${this.got} / ${this.n}`;
    },
    progress() {
      return [this.got, this.n];
    },
    info() {
      return { got: this.got, n: this.n };
    },
    stop() {
      star.visible = false;
    },
  };

  // ---------- Gare : des passagers montent et descendent ----------
  const markGeo = new THREE.BoxGeometry(1, 0.08, 1);
  const mark = new THREE.Mesh(markGeo, new THREE.MeshStandardMaterial({ color: C.yellow, emissive: C.yellow, emissiveIntensity: 0.6, transparent: true, opacity: 0.7 }));
  mark.visible = false;
  scene.add(mark);
  const PLAT_Y = 0.6; // dessus du quai
  const fr = { ox: 0, oz: 0, ex: 1, ez: 0, nx: 0, nz: 1, H: 9, W: 1.5 }; // repère du quai
  function frame(st) {
    fr.ox = st.px;
    fr.oz = st.pz;
    const along = st.w >= st.d;
    fr.ex = along ? 1 : 0;
    fr.ez = along ? 0 : 1;
    fr.H = Math.max(st.w, st.d) / 2;
    fr.W = Math.min(st.w, st.d) / 2;
    // normale : des rails vers le quai
    let nx = st.px - st.x, nz = st.pz - st.z;
    const nl = Math.hypot(nx, nz);
    if (nl < 0.1) {
      nx = -fr.ez;
      nz = fr.ex;
    } else {
      nx /= nl;
      nz /= nl;
    }
    fr.nx = nx;
    fr.nz = nz;
    return fr;
  }
  const local = (u, v, out) => {
    out.x = fr.ox + fr.ex * u + fr.nx * v;
    out.z = fr.oz + fr.ez * u + fr.nz * v;
    return out;
  };
  const pt = { x: 0, z: 0 };
  const gare = {
    title: 'En voiture !', doneText: 'Tout le monde est arrivé !',
    route: [], k: 0, st: null, stopT: 0, phase: 0, crowd: [], aboard: 0, carried: 0,
    alightLeft: 0, nextT: 0, timer: 0, boardT: 0, level: 0,
    start(level) {
      this.level = level;
      // gares devant le train, dans l'ordre
      const L = town.rail.length;
      const ahead = (st) => (((st.s - player.s) % L) + L) % L;
      const order = town.stations.slice().sort((a, b) => ahead(a) - ahead(b));
      const first = Math.max(0, order.findIndex((st) => ahead(st) > 40));
      const nStops = Math.min(level >= 5 ? 3 : level >= 2 ? 2 : 1, order.length);
      this.route.length = 0;
      for (let j = 0; j < nStops; j++) this.route.push(order[(first + j) % order.length]);
      this.k = 0;
      // un train vide au départ : quelques passagers déjà à bord
      if (this.aboard === 0) this.aboard = rng.int(2, 3);
      // des gens attendent sur chaque quai de la tournée
      this.crowd.length = 0;
      let waiting = 0;
      this.route.forEach((st, j) => {
        frame(st);
        const n = Math.min(2 + level + rng.int(0, 1), 8);
        waiting += n;
        for (let i = 0; i < n; i++) {
          const u = -fr.H + 1.2 + ((i + rng.range(0.2, 0.8)) / n) * (fr.H * 2 - 2.4);
          local(u, rng.range(0, fr.W - 0.4), pt);
          const p = addPerson(pt.x, PLAT_Y, pt.z, Math.atan2(-fr.nx, -fr.nz));
          if (!p) break;
          p.mode = 0; // attend
          p.sj = j;
          this.crowd.push(p);
        }
      });
      syncPeople();
      this.setStop();
      const last = this.route[this.route.length - 1];
      let dist = ahead(last);
      if (dist < 40) dist += L;
      return dist / (player.veh.maxSpeed * 0.5) + nStops * 14 + (waiting + this.aboard) * 0.6 + 12 - Math.min(level, 8);
    },
    setStop() {
      const st = (this.st = this.route[this.k]);
      this.stopT = 0;
      this.phase = 0;
      mark.visible = true;
      const along = st.w > st.d;
      mark.scale.set(along ? 12 : 3.2, 1, along ? 3.2 : 12);
      mark.position.set(st.x, 0.3, st.z);
    },
    gap() {
      const L = town.rail.length;
      let g = (((this.st.s - player.s) % L) + L) % L;
      if (g > L / 2) g -= L;
      return g;
    },
    // abscisse (le long du quai) de la porte i du train
    doorU(i) {
      const ws = ctx.wagons[0]?.extra.size;
      const lw = ws ? ws.z : 5.4;
      const w = i >> 1;
      const s = player.s - (player.veh.len + lw) / 2 - 0.6 - w * (lw + 0.6) + (i & 1 ? 0.25 : -0.25) * lw;
      town.rail.sample(s, railOut);
      const u = (railOut.x - fr.ox) * fr.ex + (railOut.z - fr.oz) * fr.ez;
      return clampN(u, -fr.H + 0.8, fr.H - 0.8);
    },
    nearestDoor(u) {
      let best = 0, bd = Infinity;
      const nd = ctx.wagons.length * 2;
      for (let i = 0; i < nd; i++) {
        const d = Math.abs(this.doorU(i) - u);
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      return this.doorU(best);
    },
    update(dt) {
      mark.material.opacity = 0.45 + Math.sin(ctx.t * 6) * 0.25;
      const g = this.gap();
      const still = Math.abs(g) < 6 && Math.abs(player.speed) < 1.2;
      const st = this.st;
      frame(st);
      // ceux qui attendent font signe quand le train approche
      for (const p of this.crowd) {
        if (p.mode !== 0) continue;
        p.hop = p.sj === this.k && Math.abs(g) < 40 && !still ? Math.abs(Math.sin(ctx.t * 8 + p.ph)) * 0.25 : 0;
      }
      let res = null;
      if (this.phase === 0) {
        if (still) {
          this.stopT += dt;
          if (this.stopT > 0.5) {
            this.phase = 1;
            this.alightLeft = this.aboard;
            this.timer = 0;
            this.nextT = 0.3;
            this.boardT = Infinity;
            ctx.pop(st.name);
            tone({ type: 'sine', freq: 659, dur: 0.35, vol: 0.12 }); // ding-dong de gare
            tone({ type: 'sine', freq: 523, dur: 0.5, vol: 0.12, delay: 0.3 });
          }
        } else this.stopT = 0;
      } else if (this.phase === 1 && still) {
        this.timer += dt;
        // 1) ceux qui sont à bord descendent, un par un
        if (this.alightLeft > 0 && this.timer >= this.nextT) {
          const door = this.doorU(this.alightLeft % (ctx.wagons.length * 2));
          local(door, -fr.W + 0.3, pt);
          const p = addPerson(pt.x, PLAT_Y, pt.z, Math.atan2(fr.nx, fr.nz));
          if (p) {
            p.mode = 2; // descend
            local(clampN(door + rng.range(-2, 2), -fr.H + 0.6, fr.H - 0.6), fr.W - 0.25, pt);
            p.tx = pt.x;
            p.tz = pt.z;
            this.crowd.push(p);
          }
          this.alightLeft--;
          this.aboard--;
          this.carried++;
          tone({ type: 'triangle', freq: 440, dur: 0.06, vol: 0.08 });
          this.nextT = this.timer + 0.2;
          if (this.alightLeft === 0) this.boardT = this.timer + 0.4;
        }
        if (this.alightLeft === 0 && this.boardT === Infinity) this.boardT = this.timer + 0.2;
        // 2) puis ceux du quai montent (départs espacés)
        if (this.timer >= this.boardT) {
          for (const p of this.crowd) {
            if (p.mode !== 0 || p.sj !== this.k) continue;
            p.mode = 1;
            p.hop = 0;
            this.boardT = this.timer + 0.22;
            break;
          }
        }
        // déplacements
        for (const p of this.crowd) {
          if (!p.on) continue;
          if (p.mode === 1) {
            const u = (p.x - fr.ox) * fr.ex + (p.z - fr.oz) * fr.ez;
            local(this.nearestDoor(u), -fr.W + 0.3, pt);
            if (walkTo(p, pt.x, pt.z, dt, 3.2)) {
              p.on = false;
              this.aboard++;
              ding(this.aboard);
              puff(pt.x, 1.6, pt.z, [C.yellow, C.white], 8);
            }
          } else if (p.mode === 2 && walkTo(p, p.tx, p.tz, dt, 2.2)) {
            p.on = false; // sort du quai
            puff(p.x, 1.2, p.z, [C.white, C.smoke], 6);
          }
        }
        let busy = this.alightLeft > 0;
        for (const p of this.crowd) if (p.on && (p.mode === 2 || p.mode === 1 || (p.mode === 0 && p.sj === this.k))) busy = true;
        if (!busy) {
          for (let i = this.crowd.length - 1; i >= 0; i--) if (!this.crowd[i].on) this.crowd.splice(i, 1);
          // coup de sifflet : départ
          tone({ type: 'sine', freq: 1320, dur: 0.18, vol: 0.12 });
          tone({ type: 'sine', freq: 1320, dur: 0.4, vol: 0.12, delay: 0.22 });
          puff(player.x, 4, player.z, [C.yellow, C.white], 24);
          this.k++;
          if (this.k >= this.route.length) res = 'done';
          else {
            ctx.pop(`En route ! Prochaine gare : ${this.route[this.k].name}`);
            this.setStop();
          }
        }
      }
      syncPeople();
      return res;
    },
    get target() {
      return setTgt(this.st.x, this.st.z);
    },
    label() {
      const pax = ` · Passagers : ${this.aboard}`;
      const g = this.gap();
      if (this.phase === 1) {
        if (Math.abs(g) >= 6 || Math.abs(player.speed) >= 1.2) return `Arrête-toi ! Les passagers montent${pax}`;
        return `${this.alightLeft > 0 ? 'Ils descendent...' : 'Ils montent...'}${pax}`;
      }
      const nb = this.route.length > 1 ? ` (${this.k + 1}/${this.route.length})` : '';
      if (Math.abs(g) < 6) return `${Math.abs(player.speed) < 1.2 ? 'On s\'arrête...' : 'Lâche la pédale !'}${pax}`;
      // en deçà de 60 m (trainBackMax dans main.js), le train revient tout seul
      if (g < 0 && g > -60) return `Trop loin ! Lâche la pédale, on recule${pax}`;
      if (g < 0) return `${this.st.name} : refais le tour, ${Math.round(town.rail.length + g)} m${pax}`;
      return `${this.st.name}${nb} : ${Math.round(g)} m${pax}`;
    },
    progress() {
      return [this.k, this.route.length];
    },
    info() {
      let waiting = 0;
      for (const p of this.crowd) if (p.on && p.mode === 0 && p.sj === this.k) waiting++;
      return { aboard: this.aboard, carried: this.carried, stop: this.k, stops: this.route.length, phase: this.phase, waiting, station: this.st?.name };
    },
    stop() {
      mark.visible = false;
      this.crowd.length = 0;
      clearPeople();
    },
  };

  const metiers = creerMetiers(ctx, {
    M, KEY, LANE, d2, clampN, stopped, setTgt, ding, jingle, clank, puff, showPad, pulsePad, pad, sidewalk, devant, wallDist,
    addPerson, walkTo, syncPeople, clearPeople, ladder, ladderTo, feu,
  });
  const { champ, ...suite } = metiers;
  const all = { ...suite, course, rival, poubelles, nettoyage, feu, chat, poursuite, radar, foin, livraison, depannage, taxi, sauts, gare };
  for (const k in all) all[k].key = k;

  // Choix de la mission : niveau 1 = la classique, niveau 2 = la deuxième, ensuite au hasard (jamais deux fois la même).
  let lastVeh = null, lastKey = null;
  function pick(vehId, level, force) {
    if (vehId !== lastVeh) {
      gare.aboard = 0; // nouveau train : vide
      lastVeh = vehId;
    }
    const types = TYPES[vehId] ?? RAPIDE;
    let key;
    if (force && all[force]) key = force;
    else if (EN_ORDRE.has(vehId)) key = types[level % types.length];
    else if (level < types.length - 1 || types.length === 1) key = types[Math.min(level, types.length - 1)];
    else {
      const opts = types.filter((t) => t !== lastKey);
      key = rng.pick(opts.length ? opts : types);
    }
    lastKey = key;
    return all[key];
  }

  return { ...all, all, pick, TYPES, PICTOS };
}
