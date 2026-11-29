// Les métiers : une mission par type de véhicule. Chacune expose :
// start(level) -> durée (s), update(dt) -> 'done' | null, target (point {x,z,y?} ou null), label(), stop().
import { THREE } from '@kit/three.js';

export function createMissions(ctx) {
  const { scene, town, models, particles, C, rng, sfx, tone, juice, player, input } = ctx;
  const M = models.M;
  const tmp = new THREE.Vector3();
  const tgt = { x: 0, z: 0, y: 0 };
  const d2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
  const glow = (color, k = 0.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.4 });

  // ---------- Anneaux (course) ----------
  const ringGeo = new THREE.TorusGeometry(3.6, 0.35, 8, 28);
  const ringMat = glow(C.yellow, 0.7);
  const ringMat2 = new THREE.MeshStandardMaterial({ color: C.yellow, transparent: true, opacity: 0.35 });
  const rings = Array.from({ length: 12 }, () => {
    const m = new THREE.Mesh(ringGeo, ringMat2);
    m.visible = false;
    scene.add(m);
    return m;
  });
  const course = {
    pts: [], i: 0,
    start(level) {
      const n = Math.min(4 + level, 11);
      let node = town.nearestNode(player.x + Math.sin(player.a) * 25, player.z + Math.cos(player.a) * 25);
      let prev = town.nearestNode(player.x, player.z);
      if (prev === node) prev = null;
      this.pts.length = 0;
      let len = d2(player.x, player.z, node.x, node.z);
      this.pts.push({ x: node.x, z: node.z, a: Math.atan2(node.x - player.x, node.z - player.z) });
      for (let k = 1; k < n; k++) {
        const opts = node.links.filter((l) => l !== prev);
        const next = rng.pick(opts.length ? opts : node.links);
        len += d2(node.x, node.z, next.x, next.z);
        // anneau à mi-chemin si le tronçon est long, sinon au carrefour
        this.pts.push({ x: (node.x + next.x) / 2, z: (node.z + next.z) / 2, a: Math.atan2(next.x - node.x, next.z - node.z) });
        prev = node;
        node = next;
      }
      this.i = 0;
      this.layout();
      return len / (player.veh.maxSpeed * 0.6) + 8;
    },
    layout() {
      rings.forEach((r, k) => {
        const p = this.pts[this.i + k];
        r.visible = !!p && k < 3;
        if (!p) return;
        r.position.set(p.x, 3.9, p.z);
        r.rotation.y = p.a;
        r.material = k === 0 ? ringMat : ringMat2;
      });
    },
    update(dt) {
      rings[0].scale.setScalar(1 + Math.sin(ctx.t * 6) * 0.05);
      const p = this.pts[this.i];
      if (d2(player.x, player.z, p.x, p.z) < 4.8 && player.y < 7) {
        this.i++;
        sfx.coin();
        tmp.set(p.x, 3.9, p.z);
        particles.burst({ position: tmp, count: 30, colors: [C.yellow, C.white], speed: [3, 9] });
        juice.shake(0.12);
        ctx.pop(`${this.i} / ${this.pts.length}`);
        if (this.i >= this.pts.length) return 'done';
        this.layout();
      }
      return null;
    },
    get target() {
      const p = this.pts[this.i];
      tgt.x = p.x;
      tgt.z = p.z;
      tgt.y = 3.9;
      return tgt;
    },
    label() {
      return `Passe les anneaux ${this.i} / ${this.pts.length}`;
    },
    stop() {
      rings.forEach((r) => (r.visible = false));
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
    list: [], got: 0, near: false, lifting: null,
    obstacles: [],
    start(level) {
      const n = Math.min(4 + level, 12);
      const spots = town.binSpots
        .map((s) => ({ s, d: d2(s.x, s.z, player.x, player.z) }))
        .filter((o) => o.d > 10 && o.d < 85);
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
      return 30 + n * 11;
    },
    // distance de la poubelle au flanc du camion (0 = collée)
    gap(b) {
      const dx = Math.sin(player.a), dz = Math.cos(player.a);
      const rx = b.x - player.x, rz = b.z - player.z;
      const half = player.veh.len / 2;
      const u = Math.max(-half, Math.min(half, rx * dx + rz * dz));
      return d2(b.x, b.z, player.x + dx * u, player.z + dz * u) - player.veh.width / 2;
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
        if (this.gap(b) < 2.6) {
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
        sfx.coin();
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
      if (!best) return null;
      tgt.x = best.x;
      tgt.z = best.z;
      tgt.y = 1;
      return tgt;
    },
    label() {
      if (this.lifting) return 'Le bras vide la poubelle...';
      if (this.near) return 'Arrête-toi à côté (↓) pour la ramasser';
      return `Ramasse les poubelles ${this.got} / ${this.list.length}`;
    },
    stop() {
      bins.forEach((g) => (g.visible = false));
      this.obstacles.length = 0;
      this.lifting = null;
    },
  };

  // ---------- Feu ----------
  const flameGeo = new THREE.ConeGeometry(1, 2.4, 6).translate(0, 1.2, 0);
  const flameMats = [C.orange, C.yellow, C.red].map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: 0.92 }));
  const flames = Array.from({ length: 9 }, (_, k) => {
    const m = new THREE.Mesh(flameGeo, flameMats[k % 3]);
    m.visible = false;
    scene.add(m);
    return m;
  });
  const fireLight = new THREE.PointLight(C.orange, 0, 30, 1.5);
  scene.add(fireLight);
  const feu = {
    house: null, hp: 0, max: 1, spray: false,
    start(level) {
      const cands = town.houses.filter((h) => {
        const d = d2(h.x, h.z, player.x, player.z);
        return d > 30 && d < 100;
      });
      this.house = rng.pick(cands.length ? cands : town.houses);
      this.max = this.hp = 100 + level * 35;
      const h = this.house;
      flames.forEach((f, k) => {
        f.visible = true;
        const a = (k / flames.length) * Math.PI * 2;
        f.userData.ox = Math.cos(a) * h.w * 0.3 * ((k % 2) + 0.5);
        f.userData.oz = Math.sin(a) * h.d * 0.3 * ((k % 2) + 0.5);
        f.userData.ph = k * 1.3;
      });
      fireLight.position.set(h.x, h.h + 4, h.z);
      return 40 + level * 4;
    },
    // distance du véhicule au mur le plus proche de la maison
    wallDist() {
      const h = this.house;
      const cx = Math.max(h.x - h.w / 2, Math.min(player.x, h.x + h.w / 2));
      const cz = Math.max(h.z - h.d / 2, Math.min(player.z, h.z + h.d / 2));
      return d2(player.x, player.z, cx, cz);
    },
    update(dt) {
      const h = this.house;
      const k = this.hp / this.max;
      flames.forEach((f, i) => {
        const s = (0.6 + k * 1.4) * (1 + Math.sin(ctx.t * 9 + f.userData.ph) * 0.15);
        f.scale.set(s, s * (1 + Math.sin(ctx.t * 13 + f.userData.ph) * 0.2), s);
        f.position.set(h.x + f.userData.ox, h.h * (i % 3 === 0 ? 1.35 : 0.75), h.z + f.userData.oz);
        f.visible = k > 0.02;
      });
      fireLight.intensity = 40 * k * (0.8 + Math.sin(ctx.t * 17) * 0.2);
      if (ctx.fxTick % 4 === 0) {
        tmp.set(h.x + (ctx.fxR() - 0.5) * h.w, h.h * 1.4, h.z + (ctx.fxR() - 0.5) * h.d);
        particles.burst({ position: tmp, count: 3, colors: [C.black, C.grey, C.orange], speed: [0.5, 1.5], lift: 4, gravity: 2, lifeTime: [1, 2] });
      }
      this.spray = ctx.spraying && this.wallDist() < 16;
      if (this.spray) {
        this.hp -= 34 * dt;
        if (ctx.fxTick % 3 === 0) {
          tmp.set(h.x, h.h, h.z);
          particles.burst({ position: tmp, count: 3, colors: [C.white, C.smoke], speed: [1, 3], lift: 3, gravity: 1 });
        }
        if (this.hp <= 0) return 'done';
      } else {
        this.hp = Math.min(this.max, this.hp + 3 * dt);
      }
      return null;
    },
    get target() {
      tgt.x = this.house.x;
      tgt.z = this.house.z;
      tgt.y = this.house.h;
      return tgt;
    },
    // point visé par la lance (pour le jet d'eau)
    get aim() {
      return this.house && this.wallDist() < 22 ? this.house : null;
    },
    label() {
      const pct = Math.ceil((this.hp / this.max) * 100);
      return this.wallDist() < 16 ? `Arrose ! (Espace) Feu ${pct} %` : `Éteins le feu ! ${pct} %`;
    },
    stop() {
      flames.forEach((f) => (f.visible = false));
      fireLight.intensity = 0;
    },
  };

  // ---------- Poursuite ----------
  const thief = models.build('voleur');
  thief.root.visible = false;
  scene.add(thief.root);
  const poursuite = {
    from: null, to: null, t: 0, speed: 0, caught: false, x: 0, z: 0, a: 0,
    start(level) {
      const cands = town.nodes.filter((n) => {
        const d = d2(n.x, n.z, player.x, player.z);
        return d > 35 && d < 75;
      });
      this.from = rng.pick(cands.length ? cands : town.nodes);
      this.to = this.pickNext(this.from, null);
      this.t = 0;
      this.speed = player.veh.maxSpeed * Math.min(0.85, 0.55 + level * 0.04);
      this.caught = false;
      this.x = this.from.x;
      this.z = this.from.z;
      thief.root.visible = true;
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
      this.t += (this.speed * dt) / segLen;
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
      const lx = nx - (dz / dl) * 2, lz = nz + (dx / dl) * 2;
      const ta = Math.atan2(dx, dz);
      let da = ta - this.a;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      this.a += da * Math.min(1, dt * 8);
      this.x += (lx - this.x) * Math.min(1, dt * 10);
      this.z += (lz - this.z) * Math.min(1, dt * 10);
      thief.root.position.set(this.x, 0, this.z);
      thief.root.rotation.y = this.a;
      for (const w of thief.wheels) w.obj.rotation.x += (this.speed * dt) / w.r;
      if (d2(player.x, player.z, this.x, this.z) < 4.2) {
        tmp.set(this.x, 1.5, this.z);
        particles.burst({ position: tmp, count: 30, colors: [C.blue, C.red, C.white], speed: [3, 8] });
        return 'done';
      }
      return null;
    },
    get target() {
      tgt.x = this.x;
      tgt.z = this.z;
      tgt.y = 1.5;
      return tgt;
    },
    label() {
      return `Attrape le voleur ! ${Math.round(d2(player.x, player.z, this.x, this.z))} m`;
    },
    stop() {
      thief.root.visible = false;
    },
  };

  // ---------- Moisson ----------
  const F = town.FIELD;
  const moisson = {
    need: 0, got: 0,
    start(level) {
      town.fieldCells.forEach((c, i) => {
        c.cut = false;
        town.setWheat(i, 1);
      });
      town.wheat.instanceMatrix.needsUpdate = true;
      this.need = Math.min(30 + level * 12, Math.floor(town.fieldCells.length * 0.8));
      this.got = 0;
      return 45 + this.need * 0.55;
    },
    update() {
      if (player.x < F.x0 - 2 || player.x > F.x1 + 2 || player.z < F.z0 - 2 || player.z > F.z1 + 2) return null;
      let changed = false;
      const cells = town.fieldCells;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        if (c.cut) continue;
        if (Math.abs(c.x - player.x) < 2 && Math.abs(c.z - player.z) < 2) {
          c.cut = true;
          town.setWheat(i, 0.12);
          changed = true;
          this.got++;
          if (ctx.fxTick % 2 === 0) tone({ type: 'triangle', freq: 600, to: 900, dur: 0.05, vol: 0.06, vary: 0.2 });
          tmp.set(c.x, 1, c.z);
          particles.burst({ position: tmp, count: 5, colors: [C.wheat, C.yellow], speed: [1, 4], lift: 4 });
        }
      }
      if (changed) {
        town.wheat.instanceMatrix.needsUpdate = true;
        if (this.got % 10 === 0) ctx.pop(`${this.got} / ${this.need}`);
      }
      return this.got >= this.need ? 'done' : null;
    },
    get target() {
      const inField = player.x > F.x0 && player.x < F.x1 && player.z > F.z0 && player.z < F.z1;
      if (!inField) {
        tgt.x = (F.x0 + F.x1) / 2;
        tgt.z = (F.z0 + F.z1) / 2;
        tgt.y = 1;
        return tgt;
      }
      return null; // dans le champ : pas de flèche, on fauche
    },
    label() {
      return `Moissonne le blé ${this.got} / ${this.need}`;
    },
    stop() {},
  };

  // ---------- Livraison ----------
  const crateGeo = new THREE.BoxGeometry(1.8, 1.8, 1.8);
  const crate = new THREE.Mesh(crateGeo, M(C.trunk));
  crate.castShadow = true;
  scene.add(crate);
  crate.visible = false;
  const livraison = {
    phase: 0, house: null,
    start(level) {
      this.phase = 0;
      const cands = town.houses.filter((h) => d2(h.x, h.z, town.depot.x, town.depot.z) > 40);
      this.house = rng.pick(cands);
      crate.visible = true;
      crate.position.set(town.depot.x, 0.9, town.depot.z);
      crate.rotation.set(0, 0, 0);
      const d = d2(player.x, player.z, town.depot.x, town.depot.z) + d2(town.depot.x, town.depot.z, this.house.x, this.house.z);
      return d / (player.veh.maxSpeed * 0.45) + 15 - Math.min(level, 8);
    },
    houseDist() {
      const h = this.house;
      const cx = Math.max(h.x - h.w / 2, Math.min(player.x, h.x + h.w / 2));
      const cz = Math.max(h.z - h.d / 2, Math.min(player.z, h.z + h.d / 2));
      return d2(player.x, player.z, cx, cz);
    },
    update() {
      if (this.phase === 0) {
        if (d2(player.x, player.z, town.depot.x, town.depot.z) < 5.5 && Math.abs(player.speed) < 5) {
          this.phase = 1;
          sfx.powerup();
          ctx.pop('Caisse chargée !');
          ctx.attachCargo(crate);
        }
      } else if (this.houseDist() < 5 && Math.abs(player.speed) < 5) {
        ctx.detachCargo(crate);
        const h = this.house;
        crate.position.set(player.x + (h.x - player.x) * 0.3, 0.9, player.z + (h.z - player.z) * 0.3);
        juice.after(1.5, () => (crate.visible = false));
        return 'done';
      }
      return null;
    },
    get target() {
      if (this.phase === 0) {
        tgt.x = town.depot.x;
        tgt.z = town.depot.z;
      } else {
        tgt.x = this.house.x;
        tgt.z = this.house.z;
      }
      tgt.y = 1;
      return tgt;
    },
    label() {
      return this.phase === 0 ? 'Va charger la caisse à l\'entrepôt' : 'Livre la caisse à la maison';
    },
    stop() {
      ctx.detachCargo(crate);
      crate.visible = false;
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
    n: 0, got: 0, ramp: null,
    start(level) {
      this.n = Math.min(3 + level, 8);
      this.got = 0;
      this.place();
      star.visible = true;
      return 30 + this.n * 14;
    },
    place() {
      let r;
      do r = rng.pick(crossRamps);
      while (r === this.ramp && crossRamps.length > 1);
      this.ramp = r;
      const L = town.RAMP.len;
      star.position.set(r.x + r.dx * (L + 4), 3.1, r.z + r.dz * (L + 4));
    },
    update() {
      star.rotation.y += 0.05;
      tmp.set(player.x, player.y + 0.8, player.z);
      if (tmp.distanceTo(star.position) < 2.4) {
        this.got++;
        sfx.powerup();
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
      tgt.x = near ? star.position.x : r.x - r.dx * 12;
      tgt.z = near ? star.position.z : r.z - r.dz * 12;
      tgt.y = 1;
      return tgt;
    },
    label() {
      return `Saute pour attraper l'étoile ${this.got} / ${this.n}`;
    },
    stop() {
      star.visible = false;
    },
  };

  // ---------- Gare ----------
  const markGeo = new THREE.BoxGeometry(1, 0.08, 1);
  const mark = new THREE.Mesh(markGeo, new THREE.MeshStandardMaterial({ color: C.yellow, emissive: C.yellow, emissiveIntensity: 0.6, transparent: true, opacity: 0.7 }));
  mark.visible = false;
  scene.add(mark);
  const gare = {
    st: null, stopT: 0, boarded: 0,
    start(level) {
      // prochaine gare devant le train (au moins 40 m)
      const L = town.rail.length;
      let best = null, bd = Infinity;
      for (const st of town.stations) {
        const ahead = (((st.s - player.s) % L) + L) % L;
        if (ahead > 40 && ahead < bd) {
          bd = ahead;
          best = st;
        }
      }
      this.st = best;
      this.stopT = 0;
      mark.visible = true;
      const along = best.w > best.d;
      mark.scale.set(along ? 12 : 3.2, 1, along ? 3.2 : 12);
      mark.position.set(best.x, 0.3, best.z);
      return bd / (player.veh.maxSpeed * 0.55) + 14 - Math.min(level, 8);
    },
    gap() {
      const L = town.rail.length;
      let g = (((this.st.s - player.s) % L) + L) % L;
      if (g > L / 2) g -= L;
      return g;
    },
    update(dt) {
      mark.material.opacity = 0.45 + Math.sin(ctx.t * 6) * 0.25;
      if (Math.abs(this.gap()) < 6 && Math.abs(player.speed) < 1.2) {
        this.stopT += dt;
        if (this.stopT > 0.6) return 'done';
      } else this.stopT = 0;
      return null;
    },
    get target() {
      tgt.x = this.st.x;
      tgt.z = this.st.z;
      tgt.y = 1;
      return tgt;
    },
    label() {
      const g = this.gap();
      if (Math.abs(g) < 6) return Math.abs(player.speed) < 1.2 ? 'Les passagers montent...' : 'Freine ! (↓)';
      if (g < 0) return `Trop loin ! Recule (↓) ${Math.round(-g)} m`;
      return `${this.st.name} : ${Math.round(g)} m`;
    },
    stop() {
      mark.visible = false;
    },
  };

  return { course, poubelles, feu, poursuite, moisson, livraison, sauts, gare };
}
