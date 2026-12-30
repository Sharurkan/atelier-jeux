// Les métiers, suite : pompier (sauvetage, feux d'herbe), ferme (labour, semis, vaches), police (enfant perdu),
// camion (déménagement), train (vaches sur la voie), voitures rapides (à fond en ligne droite).
// Même contrat que missions.js, plus : progress() -> [fait, total], wants() -> le bouton d'action doit clignoter.
// o : les petits outils de missions.js (sons, ronds au sol, personnages, échelle...).
import { THREE } from '@kit/three.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { store } from '@kit/index.js';
import { matiereFlamme } from './mobilier.js';
import { botteFoin } from './campagne.js';

export function creerMetiers(ctx, o) {
  const { scene, town, particles, C, rng, sfx, tone, juice, player, input } = ctx;
  const { M, KEY, LANE, d2, clampN, stopped, setTgt, ding, jingle, clank, puff, showPad, pulsePad, pad, sidewalk, wallDist, addPerson, walkTo, syncPeople, clearPeople, ladder, ladderTo, feu } = o;
  const tmp = new THREE.Vector3();
  const F = town.FIELD, cells = town.fieldCells;
  const hearts = (x, y, z) => puff(x, y, z, [C.red, C.white, C.orange], 26);
  const moo = (f = 1) => {
    tone({ type: 'sawtooth', freq: 150 * f, to: 115 * f, dur: 0.75, vol: 0.1 });
    tone({ type: 'sine', freq: 300 * f, to: 220 * f, dur: 0.7, vol: 0.08 });
  };
  const nearest = (list) => {
    let best = null, bd = Infinity;
    for (const p of list) {
      if (p.got) continue;
      const d = d2(player.x, player.z, p.x, p.z);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  };

  // ==================== POMPIER ====================
  // Des gens bloqués sur un toit : l'échelle les descend un par un, puis on éteint le feu.
  const sauvetage = {
    title: 'Au secours !', doneText: 'Tout le monde est sauvé !',
    phase: 0, folk: [], n: 0, got: 0, ext: 0, cur: null, t: 0, spot: { x: 0, z: 0 }, fx: 0, fz: 0,
    get ownsAction() {
      return this.phase === 0; // l'échelle d'abord, l'eau ensuite
    },
    start(level) {
      feu.maxH = 10; // pas un immeuble : l'échelle doit rester visible
      const time = feu.start(Math.min(level, 1)); // une seule maison
      feu.maxH = Infinity;
      feu.clearPad();
      const h = feu.house;
      const s = o.devant(h);
      this.spot.ux = s.ux;
      this.spot.uz = s.uz;
      this.spot.x = s.x;
      this.spot.z = s.z;
      this.n = Math.min(2 + (level >> 1), 4);
      this.got = this.ext = this.phase = 0;
      this.cur = null;
      this.folk.length = 0;
      // au bord du toit, côté rue
      const sideX = Math.abs(s.x - h.x) / h.w > Math.abs(s.z - h.z) / h.d;
      this.fx = sideX ? h.x + Math.sign(s.x - h.x) * (h.w / 2 - 0.2) : clampN(s.x, h.x - h.w / 2 + 3, h.x + h.w / 2 - 3);
      this.fz = sideX ? clampN(s.z, h.z - h.d / 2 + 3, h.z + h.d / 2 - 3) : h.z + Math.sign(s.z - h.z) * (h.d / 2 - 0.2);
      for (let k = 0; k < this.n; k++) {
        const u = (k - (this.n - 1) / 2) * 1.5;
        const p = addPerson(this.fx + (sideX ? 0 : u), h.h + 0.05, this.fz + (sideX ? u : 0), Math.atan2(s.x - h.x, s.z - h.z));
        if (p) this.folk.push(p);
      }
      this.n = this.folk.length;
      syncPeople();
      showPad(s.x, s.z, 4);
      return time + this.n * 5;
    },
    near() {
      return d2(player.x, player.z, this.spot.x, this.spot.z) < 10;
    },
    update(dt) {
      const res = feu.update(dt);
      for (const p of this.folk) {
        // ceux du toit appellent, les sauvés font la fête
        if (p !== this.cur) p.hop = Math.abs(Math.sin(ctx.t * (p.y > 1 ? 9 : 6) + p.ph)) * (p.y > 1 ? 0.3 : 0.45);
      }
      if (this.phase === 0) {
        pulsePad();
        if (this.cur) {
          // glisse le long de l'échelle, puis rejoint le trottoir
          const p = this.cur;
          this.t += dt / 0.9;
          const k = juice.ease.inOutQuad(Math.min(1, this.t));
          ladderTo(this.sx, this.sy, this.sz, 1);
          p.x = this.sx + (ladder.position.x - this.sx) * k;
          p.y = this.sy + (ladder.position.y - this.sy) * k;
          p.z = this.sz + (ladder.position.z - this.sz) * k;
          if (this.t >= 1) {
            p.x = this.spot.x + this.spot.ux * (5.5 + this.got * 1.3); // sur le trottoir, à côté du camion
            p.y = 0;
            p.z = this.spot.z + this.spot.uz * (5.5 + this.got * 1.3);
            this.cur = null;
            this.got++;
            this.ext = 0.35;
            ding(this.got + 2);
            hearts(p.x, 1.8, p.z);
            ctx.pop(`Sauvé ! ${this.got} / ${this.n}`);
            if (this.got >= this.n) {
              this.phase = 1;
              ladder.visible = false;
              pad.visible = false;
              jingle([523, 659, 784]);
              ctx.pop('Tous sauvés ! Éteins le feu');
            }
          }
        } else {
          const p = this.folk[this.got];
          if (this.near() && stopped(1.5) && input.down('action')) {
            this.ext = Math.min(1, this.ext + dt / 1.2);
            if (ctx.fxTick % 6 === 0) tone({ type: 'sawtooth', freq: 90 + this.ext * 120, dur: 0.08, vol: 0.06 });
          } else this.ext = Math.max(0, this.ext - dt * 0.6);
          ladderTo(p.x, p.y + 0.3, p.z, this.ext);
          if (this.ext >= 1) {
            this.cur = p;
            p.hop = this.t = 0;
            this.sx = p.x;
            this.sy = p.y;
            this.sz = p.z;
          }
        }
      }
      syncPeople();
      return res;
    },
    get target() {
      return this.phase === 0 ? setTgt(this.spot.x, this.spot.z) : feu.target;
    },
    get aim() {
      return this.phase === 0 ? null : feu.aim;
    },
    progress() {
      return this.phase === 0 ? [this.got, this.n] : feu.progress();
    },
    wants() {
      return this.phase === 0 ? this.near() && stopped(1.5) : feu.wants();
    },
    regard() {
      return this.phase === 0 && this.near() && stopped(1.5) ? Math.atan2(this.fx - player.x, this.fz - player.z) : null;
    },
    label() {
      if (this.phase === 1) return feu.label();
      if (!this.near()) return 'Des gens sont bloqués sur le toit !';
      return stopped(1.5) ? `Tiens ${KEY} : l'échelle monte` : 'Lâche la pédale : arrête-toi ici';
    },
    info() {
      return { phase: this.phase, got: this.got, n: this.n, ext: +this.ext.toFixed(2), hp: Math.round(feu.hp) };
    },
    stop() {
      feu.stop();
      this.cur = null;
      ladder.visible = pad.visible = false;
      clearPeople();
    },
  };

  // Feux d'herbe au bord d'une route de campagne : on roule doucement en arrosant.
  const flamme = matiereFlamme();
  const fireGeo = new THREE.PlaneGeometry(2.6, 3).translate(0, 1.25, 0);
  const burntGeo = new THREE.CircleGeometry(1.7, 14).rotateX(-Math.PI / 2).translate(0, 0.06, 0);
  const burnt = M(C.black);
  const spots = Array.from({ length: 9 }, () => {
    const f = new THREE.Mesh(fireGeo, flamme.m), b = new THREE.Mesh(burntGeo, burnt);
    f.visible = b.visible = false;
    f.renderOrder = 20;
    scene.add(f, b);
    return { f, b, x: 0, z: 0, h: 1.6, hp: 1, got: true, ph: 0 };
  });
  const herbes = {
    title: "L'herbe brûle !", doneText: 'Tout est éteint !',
    list: [], n: 0, got: 0, cur: null,
    start(level) {
      this.n = Math.min(4 + (level >> 1), spots.length);
      this.got = 0;
      this.list.length = 0;
      // la route de campagne la plus proche, assez longue
      const near = (e) => d2((e.a.x + e.b.x) / 2, (e.a.z + e.b.z) / 2, player.x, player.z);
      const L = (e) => d2(e.a.x, e.a.z, e.b.x, e.b.z);
      const e = town.edges.filter((q) => q.k === 'country' && L(q) > 60).sort((a, b) => near(a) - near(b))[0] ?? town.edges.slice().sort((a, b) => L(b) - L(a))[0];
      const len = L(e), dx = (e.b.x - e.a.x) / len, dz = (e.b.z - e.a.z) / len;
      const gap = Math.min(16, (len - 36) / this.n);
      const fromA = d2(e.a.x, e.a.z, player.x, player.z) < d2(e.b.x, e.b.z, player.x, player.z);
      for (let k = 0, i = 0; k < 40 && i < this.n; k++) {
        const u = 18 + ((k * gap + Math.floor((k * gap) / (len - 36)) * 6) % (len - 36)), t = fromA ? u : len - u;
        const side = (k % 2 ? -1 : 1) * (e.w / 2 + 3 + rng.range(0, 2));
        const x = e.a.x + dx * t - dz * side, z = e.a.z + dz * t + dx * side;
        if (town.surfaceAt(x, z) === 'road' || town.blocked(x, z, 2) || town.crossings.some((c) => d2(c.x, c.z, x, z) < 14)) continue;
        if (this.list.some((q) => d2(q.x, q.z, x, z) < 5)) continue;
        const s = spots[i++];
        Object.assign(s, { x, z, hp: 1, got: false, ph: rng.range(0, 6) });
        s.f.position.set(x, 0, z);
        s.b.position.set(x, 0, z);
        s.f.visible = s.b.visible = true;
        this.list.push(s);
      }
      this.n = this.list.length;
      return near(e) / (player.veh.maxSpeed * 0.4) + 22 + this.n * 6;
    },
    update(dt) {
      flamme.uT.value = ctx.t;
      const c = (this.cur = nearest(this.list));
      for (const s of this.list) {
        if (s.got) continue;
        const k = (0.45 + s.hp * 0.55) * (1 + Math.sin(ctx.t * 9 + s.ph) * 0.12);
        s.f.scale.set(k, k, k);
        if (ctx.fxTick % 12 === 0) {
          tmp.set(s.x, 2, s.z);
          particles.burst({ position: tmp, count: 1, colors: [C.smoke, C.grey], speed: [0.3, 1], lift: 3, gravity: 1.5, lifeTime: [0.8, 1.4] });
        }
      }
      if (c && ctx.spraying && this.reach(c)) {
        c.hp -= dt * 0.9;
        if (c.hp <= 0) {
          c.got = true;
          c.f.visible = false;
          this.got++;
          ding(this.got);
          tone({ type: 'sine', freq: 400, to: 120, dur: 0.4, vol: 0.08, noise: 1 });
          puff(c.x, 1.5, c.z, [C.white, C.smoke, C.water], 28, [2, 5]);
          ctx.pop(`${this.got} / ${this.n}`);
          if (this.got >= this.n) return 'done';
        }
      }
      return null;
    },
    reach: (s) => d2(player.x, player.z, s.x, s.z) < 20,
    get target() {
      return this.cur ? setTgt(this.cur.x, this.cur.z) : null;
    },
    get aim() {
      return this.cur && this.reach(this.cur) ? this.cur : null;
    },
    progress() {
      return [this.got, this.n];
    },
    wants() {
      return !!this.cur && this.reach(this.cur);
    },
    label() {
      return this.wants() ? `Tiens ${KEY} : arrose les flammes` : "L'herbe brûle au bord de la route !";
    },
    info() {
      return { got: this.got, n: this.n };
    },
    stop() {
      for (const s of spots) s.f.visible = s.b.visible = false;
      this.cur = null;
    },
  };

  // ==================== FERME ====================
  // Outils attelés au tracteur (enfants du véhicule : ils suivent tout seuls)
  const part = (g, geo, color, x, y, z, rx = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, M(color));
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const TOOL_W = 4.6;
  const charrue = new THREE.Group();
  {
    part(charrue, box(TOOL_W, 0.16, 0.16), C.red, 0, 0.85, 0);
    part(charrue, box(TOOL_W, 0.16, 0.16), C.red, 0, 0.85, -0.9);
    part(charrue, box(0.16, 0.16, 1.6), C.red, 0, 0.85, 0.5);
    const lame = box(0.09, 0.95, 0.36);
    for (let k = 0; k < 7; k++) part(charrue, lame, C.grey, -TOOL_W / 2 + 0.25 + k * ((TOOL_W - 0.5) / 6), 0.42, k % 2 ? 0 : -0.9, 0.3, 0.12);
  }
  const semoir = new THREE.Group();
  {
    part(semoir, box(TOOL_W, 0.7, 0.7), C.yellow, 0, 1.25, 0);
    part(semoir, box(TOOL_W + 0.1, 0.1, 0.8), C.green, 0, 1.63, 0);
    part(semoir, box(0.16, 0.16, 1.4), C.black, 0, 0.8, 0.8);
    const tube = new THREE.CylinderGeometry(0.045, 0.045, 0.9, 6);
    for (let k = 0; k < 9; k++) part(semoir, tube, C.black, -TOOL_W / 2 + 0.3 + k * ((TOOL_W - 0.6) / 8), 0.5, -0.1);
    const roue = new THREE.CylinderGeometry(0.42, 0.42, 0.2, 14).rotateZ(Math.PI / 2);
    for (const s of [-1, 1]) part(semoir, roue, C.tire, s * (TOOL_W / 2 + 0.15), 0.42, 0);
  }
  const coupe = new THREE.Group(); // barre de coupe à l'avant, avec son moulinet
  const moulinet = new THREE.Group();
  {
    part(coupe, box(TOOL_W, 0.5, 0.12), C.red, 0, 0.5, -0.35);
    part(coupe, box(TOOL_W, 0.08, 0.8), C.grey, 0, 0.22, 0);
    for (const s of [-1, 1]) part(coupe, box(0.1, 0.8, 1.1), C.red, s * (TOOL_W / 2), 0.55, 0.1);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      part(moulinet, box(TOOL_W - 0.3, 0.07, 0.07), C.yellow, 0, Math.cos(a) * 0.5, Math.sin(a) * 0.5);
    }
    moulinet.position.set(0, 0.95, 0.35);
    coupe.add(moulinet);
  }
  function atteler(tool, front) {
    player.model.body.add(tool);
    tool.position.set(0, 0, front ? player.veh.len / 2 + 0.7 : -player.veh.len / 2 - 1);
    tool.rotation.set(0, 0, 0);
  }
  const deteler = (tool) => tool.removeFromParent();

  // Terre retournée et jeunes pousses : posées sur les cases du champ
  const alea = (() => {
    let g = 77;
    return () => (g = (Math.imul(g, 1664525) + 1013904223) >>> 0) / 4294967296;
  })();
  // une case de terre : 4 sillons et des mottes ; raccord parfait d'une case à l'autre
  const terre = new THREE.PlaneGeometry(F.cell, F.cell, 9, 16).rotateX(-Math.PI / 2);
  {
    const p = terre.attributes.position, col = new Float32Array(p.count * 3), k = new THREE.Color(), clair = new THREE.Color(C.soil), sombre = new THREE.Color(C.soilDark).multiplyScalar(0.42);
    const T = (Math.PI * 2) / F.cell;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * T, z = p.getZ(i) * T;
      const w = z * 4 + Math.sin(x * 2 + 1) * 0.35;
      const y = 0.5 + 0.5 * Math.cos(w) + 0.3 * Math.sin(x * 4 + z * 3) * Math.cos(z * 5 - x * 3);
      p.setY(i, 0.05 + Math.max(0, y) * 0.17);
      k.copy(sombre).lerp(clair, Math.min(1, Math.max(0, y * 0.5))).toArray(col, i * 3);
    }
    terre.setAttribute('color', new THREE.BufferAttribute(col, 3));
    terre.computeVertexNormals();
  }
  const sillons = new THREE.InstancedMesh(terre, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), cells.length);
  // brins plantés en 4 rangs par case
  function brins(n, base, h0, h1, lean, color) {
    const L = [];
    for (let k = 0; k < n; k++) {
      const x = (alea() - 0.5) * F.cell, z = ((k % 4) - 1.5) * (F.cell / 4) + F.cell / 8 + (alea() - 0.5) * 0.16, a = alea() * 6.3, h = h0 + alea() * (h1 - h0);
      const g = new THREE.BufferGeometry();
      const wx = Math.cos(a) * 0.035, wz = Math.sin(a) * 0.035;
      g.setAttribute('position', new THREE.Float32BufferAttribute([x - wx, base, z - wz, x + wx, base, z + wz, x + wz * lean, base + h, z - wx * lean], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      L.push(g);
    }
    return new THREE.InstancedMesh(mergeGeometries(L), new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide }), cells.length);
  }
  const pousses = brins(72, 0.08, 0.2, 0.44, 3, C.grass);
  const chaume = brins(110, 0, 0.1, 0.24, 1, C.wheat); // tiges coupées, après la moisson
  const grow = new Float32Array(cells.length); // hauteur actuelle des pousses
  const cm = new THREE.Matrix4();
  const setCell = (mesh, i, k) => {
    if (k <= 0) cm.makeScale(0, 0, 0);
    else cm.makeScale(1, k, 1).setPosition(cells[i].x, 0, cells[i].z);
    mesh.setMatrixAt(i, cm);
  };
  for (const m of [sillons, pousses, chaume]) {
    m.receiveShadow = true;
    m.visible = false;
    for (let i = 0; i < cells.length; i++) setCell(m, i, 1);
    m.computeBoundingSphere();
    scene.add(m);
  }
  const paille = (i, k) => {
    setCell(chaume, i, k);
    chaume.instanceMatrix.needsUpdate = true;
  };
  // Remet tout le champ dans un état : blé mûr, terre retournée, pousses, chaume (0 ou 1)
  function champ(ble, terre, vert = 0, coupe = 0) {
    cells.forEach((c, i) => {
      c.cut = false;
      grow[i] = vert;
      town.setWheat(i, ble || 0.001);
      setCell(sillons, i, terre);
      setCell(pousses, i, vert);
      paille(i, coupe);
    });
    town.wheat.instanceMatrix.needsUpdate = sillons.instanceMatrix.needsUpdate = pousses.instanceMatrix.needsUpdate = true;
    sillons.visible = terre > 0;
    pousses.visible = vert > 0;
    chaume.visible = coupe > 0;
  }
  const inField = (m = 0) => player.x > F.x0 - m && player.x < F.x1 + m && player.z > F.z0 - m && player.z < F.z1 + m;
  // Cases sous l'outil. Renvoie le nombre de cases faites à cette image.
  function travail(zOff, fn) {
    if (!inField(4) || player.speed < 0.5) return 0;
    const sx = Math.sin(player.a), sz = Math.cos(player.a);
    const x = player.x + sx * zOff, z = player.z + sz * zOff;
    let k = 0;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (c.cut) continue;
      const rx = c.x - x, rz = c.z - z;
      if (Math.abs(rx * sz - rz * sx) > TOOL_W / 2 + 0.2 || Math.abs(rx * sx + rz * sz) > 1.6) continue;
      c.cut = true;
      k++;
      fn(i, c);
    }
    return k;
  }
  // Un travail du champ : même geste (rouler partout), résultat différent
  function travailDuChamp({ title, doneText, texte, tool, front, prepare, faire, chaque }) {
    return {
      title, doneText, need: 0, got: 0, idle: 0, hint: null,
      start(level) {
        prepare();
        this.need = Math.min(40 + level * 6, Math.floor(cells.length * 0.75));
        this.got = this.idle = 0;
        this.hint = null;
        atteler(tool, front);
        return 40 + this.need * 0.5;
      },
      update(dt) {
        chaque?.(dt, this);
        const k = travail(front ? player.veh.len / 2 + 0.8 : -player.veh.len / 2 - 1, faire);
        if (k) {
          const before = this.got;
          this.got += k;
          this.idle = 0;
          this.hint = null;
          if (Math.floor(this.got / 10) !== Math.floor(before / 10)) ding(this.got / 10);
          if (this.got >= this.need) return 'done';
        } else if ((this.idle += dt) > 2.5) {
          // on ne trouve plus : la flèche montre le coin à faire
          if (!this.hint || this.hint.cut) {
            let bd = Infinity;
            for (const c of cells) {
              const d = d2(c.x, c.z, player.x, player.z);
              if (!c.cut && d > 6 && d < bd) {
                bd = d;
                this.hint = c;
              }
            }
          }
        }
        return null;
      },
      get target() {
        if (!inField(1)) return setTgt((F.x0 + F.x1) / 2, (F.z0 + F.z1) / 2);
        return this.hint ? setTgt(this.hint.x, this.hint.z) : null;
      },
      progress() {
        return [this.got, this.need];
      },
      label() {
        return inField(4) ? texte : 'Va au champ avec le tracteur';
      },
      info() {
        return { got: this.got, need: this.need };
      },
      stop() {
        deteler(tool);
      },
    };
  }
  const labour = travailDuChamp({
    title: 'Le labour', doneText: 'La terre est prête !', texte: 'Roule partout : retourne la terre', tool: charrue,
    prepare() {
      champ(0, 0, 0, 1);
      sillons.visible = true;
    },
    faire(i, c) {
      paille(i, 0);
      setCell(sillons, i, 1);
      sillons.instanceMatrix.needsUpdate = true;
      tmp.set(c.x, 0.4, c.z);
      particles.burst({ position: tmp, count: 5, colors: [C.soil, C.soilDark, C.trunk], speed: [1, 3], lift: 3 });
      if (ctx.fxTick % 3 === 0) tone({ type: 'triangle', freq: 110, to: 70, dur: 0.09, vol: 0.08, noise: 0.7, vary: 0.2 });
    },
  });
  const semis = travailDuChamp({
    title: 'Les semis', doneText: 'Ça pousse !', texte: 'Roule partout : sème les graines', tool: semoir,
    prepare() {
      champ(0, 1);
      pousses.visible = true;
    },
    faire(i, c) {
      grow[i] = 0.01; // germe puis grandit
      tmp.set(c.x, 0.9, c.z);
      particles.burst({ position: tmp, count: 5, colors: [C.wheat, C.yellow], speed: [0.3, 1.2], lift: 0.2, lifeTime: [0.3, 0.5] });
      if (ctx.fxTick % 2 === 0) tone({ type: 'sine', freq: 900, to: 1200, dur: 0.05, vol: 0.05, vary: 0.25 });
    },
    chaque(dt) {
      let ch = false;
      for (let i = 0; i < cells.length; i++) {
        if (grow[i] <= 0 || grow[i] >= 1) continue;
        grow[i] = Math.min(1, grow[i] + dt * 0.6);
        setCell(pousses, i, juice.ease.outBack(grow[i]));
        ch = true;
      }
      if (ch) pousses.instanceMatrix.needsUpdate = true;
    },
  });
  const moisson = travailDuChamp({
    title: 'La moisson', doneText: 'Belle récolte !', texte: 'Le blé est mûr : fauche tout !', tool: coupe, front: true,
    prepare() {
      champ(1, 0);
      chaume.visible = true;
    },
    faire(i, c) {
      town.setWheat(i, 0.001);
      paille(i, 1);
      town.wheat.instanceMatrix.needsUpdate = true;
      if (ctx.fxTick % 2 === 0) tone({ type: 'triangle', freq: 600, to: 900, dur: 0.05, vol: 0.06, vary: 0.2 });
      tmp.set(c.x, 1, c.z);
      particles.burst({ position: tmp, count: 5, colors: [C.wheat, C.yellow], speed: [1, 4], lift: 4 });
    },
    chaque(dt) {
      moulinet.rotation.x += dt * (2 + player.speed * 0.8);
    },
  });

  // ---------- Vaches ----------
  const cowMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const tint = (g, fn) => {
    const p = g.attributes.position, col = new Float32Array(p.count * 3), k = new THREE.Color();
    for (let i = 0; i < p.count; i++) k.set(typeof fn === 'string' ? fn : fn(p.getX(i), p.getY(i), p.getZ(i))).toArray(col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    return g;
  };
  const taches = (x, y, z) => (Math.sin(x * 4.3 + z * 2.6 + 1) + Math.sin(z * 3.7 - y * 3.1) > 0.05 ? C.black : C.white);
  const cowBody = mergeGeometries([
    tint(new THREE.SphereGeometry(0.62, 22, 16).scale(0.82, 0.88, 1.75).translate(0, 1.25, 0), taches),
    tint(new THREE.SphereGeometry(0.42, 14, 10).scale(0.8, 1, 1.1).translate(0, 1.42, 0.95), taches), // encolure
    tint(new THREE.SphereGeometry(0.2, 10, 8).translate(0, 0.78, -0.6), C.skin), // pis
    ...[[-0.3, 0.68], [0.3, 0.68], [-0.3, -0.72], [0.3, -0.72]].map(([x, z]) => tint(new THREE.CylinderGeometry(0.13, 0.09, 0.95, 8).translate(x, 0.47, z), (a, y) => (y < 0.14 ? C.black : C.white))),
    tint(new THREE.CylinderGeometry(0.03, 0.05, 0.9, 5).rotateX(0.12).translate(0, 1.15, -1.12), C.white),
    tint(new THREE.SphereGeometry(0.09, 6, 5).translate(0, 0.7, -1.16), C.black),
  ]);
  const cowHead = mergeGeometries([
    tint(new THREE.SphereGeometry(0.3, 14, 10).scale(0.78, 0.85, 1.25).translate(0, 0, 0.3), (x) => (Math.abs(x) > 0.09 ? C.black : C.white)),
    tint(new THREE.SphereGeometry(0.19, 10, 8).scale(1, 0.85, 1).translate(0, -0.07, 0.64), C.skin),
    ...[-1, 1].flatMap((s) => [
      tint(new THREE.SphereGeometry(0.13, 8, 6).scale(1.5, 0.6, 0.6).translate(s * 0.34, 0.08, 0.12), C.black), // oreille
      tint(new THREE.ConeGeometry(0.045, 0.22, 6).rotateZ(-s * 0.5).translate(s * 0.17, 0.32, 0.16), C.wheat), // corne
    ]),
  ]);
  const cows = Array.from({ length: 8 }, () => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(cowBody, cowMat), h = new THREE.Mesh(cowHead, cowMat);
    b.castShadow = h.castShadow = true;
    h.position.set(0, 1.72, 1.3);
    g.add(b, h);
    g.visible = false;
    scene.add(g);
    return { g, h, x: 0, z: 0, a: 0, r: 1.1, on: false, eat: false, ph: 0, tx: 0, tz: 0, go: false };
  });
  function addCow(x, z, a) {
    const c = cows.find((q) => !q.on);
    if (!c) return null;
    Object.assign(c, { on: true, x, z, a, eat: false, go: false, ph: ctx.fxR() * 6 });
    c.g.visible = true;
    c.g.scale.setScalar(1.15);
    return c;
  }
  function moveCows(dt) {
    for (const c of cows) {
      if (!c.on) continue;
      let y = 0;
      if (c.go) {
        const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
        if (d < 0.15) c.go = false;
        else {
          const s = Math.min(d, dt * 3.2);
          c.x += (dx / d) * s;
          c.z += (dz / d) * s;
          let da = Math.atan2(dx, dz) - c.a;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          c.a += da * Math.min(1, dt * 6);
          y = Math.abs(Math.sin(ctx.t * 9)) * 0.12;
        }
      }
      c.g.position.set(c.x, y, c.z);
      c.g.rotation.y = c.a;
      // broute ou regarde autour
      const down = c.eat && !c.go;
      c.h.rotation.x += ((down ? 0.9 + Math.sin(ctx.t * 7 + c.ph) * 0.12 : Math.sin(ctx.t * 0.8 + c.ph) * 0.1) - c.h.rotation.x) * Math.min(1, dt * 4);
      c.h.rotation.y = down ? 0 : Math.sin(ctx.t * 0.6 + c.ph * 2) * 0.35;
      c.h.position.y += ((down ? 0.75 : 1.72) - c.h.position.y) * Math.min(1, dt * 4);
    }
  }
  const clearCows = () => {
    for (const c of cows) {
      c.on = false;
      c.g.visible = false;
    }
  };

  // Un endroit d'herbe libre et plat, entre dmin et dmax d'un point
  const pos = { x: 0, z: 0 };
  function pre(fx, fz, dmin, dmax, list) {
    for (let k = 0; k < 400; k++) {
      const a = rng.range(0, Math.PI * 2), d = rng.range(dmin, dmax);
      const x = fx + Math.sin(a) * d, z = fz + Math.cos(a) * d;
      if (list.some((q) => d2(q.x, q.z, x, z) < 14 - k / 60)) continue;
      if (Math.abs(x) > 290 || Math.abs(z) > 290) continue;
      let ok = true;
      for (const [ox, oz] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]]) if (town.surfaceAt(x + ox, z + oz) !== 'grass') ok = false;
      if (!ok) continue;
      pos.x = x;
      pos.z = z;
      if (town.collide(pos, 5)) continue;
      const r = town.rail;
      for (let i = 0; i < r.n; i += 3) if (d2(r.xs[i], r.zs[i], x, z) < 12) ok = false;
      if (ok) return { x, z };
    }
    return null;
  }
  // devant la grange, côté champ
  const barn = town.buildings.find((b) => b.kind === 'grange');
  const stock = { x: F.x0 - 5, z: F.z0 - 5 };
  if (barn) {
    const fx = (F.x0 + F.x1) / 2, fz = (F.z0 + F.z1) / 2;
    const hz = Math.abs(fx - barn.x) / barn.w > Math.abs(fz - barn.z) / barn.d;
    stock.x = hz ? barn.x + Math.sign(fx - barn.x) * (barn.w / 2 + 3) : barn.x;
    stock.z = hz ? barn.z : barn.z + Math.sign(fz - barn.z) * (barn.d / 2 + 3);
  }
  const botte = botteFoin();
  const bales = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(botte.geo, botte.mat);
    m.castShadow = true;
    m.visible = false;
    scene.add(m);
    return m;
  });
  const vaches = {
    title: 'Les vaches ont faim !', doneText: 'Les vaches sont contentes !',
    phase: 0, list: [], n: 0, got: 0, obstacles: [], bumpT: 0, end: 0,
    start(level) {
      this.list.length = this.obstacles.length = 0;
      this.phase = this.got = this.bumpT = 0;
      const want = Math.min(2 + (level >> 2), 4);
      let d = d2(player.x, player.z, stock.x, stock.z);
      for (let k = 0; k < want; k++) {
        const p = pre(stock.x, stock.z, 24, 80, this.list);
        if (!p) break;
        const spot = { x: p.x, z: p.z, got: false, cows: [] };
        const a0 = rng.range(0, 6);
        for (let j = 0; j < 2; j++) {
          const a = a0 + j * 2.4;
          const c = addCow(p.x + Math.sin(a) * 4.5, p.z + Math.cos(a) * 4.5, rng.range(0, 6));
          if (!c) continue;
          spot.cows.push(c);
          this.obstacles.push(c);
        }
        this.list.push(spot);
        d += 90;
      }
      this.n = this.list.length;
      bales.forEach((b, k) => {
        b.visible = k < this.n;
        b.position.set(stock.x, 0.8 + k * 1.5, stock.z);
        b.rotation.set(0, Math.PI / 2, 0);
      });
      return d / (player.veh.maxSpeed * 0.45) + 20 + this.n * 5;
    },
    bumped() {
      if (ctx.t - this.bumpT < 1) return;
      this.bumpT = ctx.t;
      moo(1.25);
      ctx.pop('Meuh ! Doucement');
    },
    update(dt) {
      moveCows(dt);
      if (this.phase === 0) {
        showPad(stock.x, stock.z, 4);
        pulsePad();
        if (d2(player.x, player.z, stock.x, stock.z) < 6.5 && stopped(3)) {
          this.phase = 1;
          pad.visible = false;
          clank();
          for (let k = 0; k < this.n; k++) {
            ctx.attachCargo(bales[k]);
            bales[k].position.y += k * 1.5 - 0.1;
            bales[k].rotation.set(0, Math.PI / 2, 0);
          }
          ctx.pop('Foin chargé ! Va nourrir les vaches');
        }
        return null;
      }
      const s = nearest(this.list);
      if (!s) {
        // on les regarde manger avant la fin
        this.end -= dt;
        if (ctx.fxTick % 40 === 0) hearts(bales[0].position.x, 2.6, bales[0].position.z);
        return this.end <= 0 ? 'done' : null;
      }
      showPad(s.x, s.z, 5);
      pulsePad();
      if (ctx.fxTick % 200 === 0 && d2(player.x, player.z, s.x, s.z) < 50) moo(1);
      if (d2(player.x, player.z, s.x, s.z) < 8 && stopped(3)) {
        const b = bales[this.n - 1 - this.got];
        s.got = true;
        this.got++;
        ctx.detachCargo(b);
        // la botte tombe à côté du tracteur, les vaches viennent manger
        const bx = player.x - Math.cos(player.a) * 3.6, bz = player.z + Math.sin(player.a) * 3.6;
        juice.tween(b.position, { x: bx, y: 0.8, z: bz }, 0.4, juice.ease.outBack);
        s.cows.forEach((c, j) => {
          const a = Math.atan2(c.x - bx, c.z - bz) + (j ? 0.35 : -0.35);
          c.tx = bx + Math.sin(a) * 2.5;
          c.tz = bz + Math.cos(a) * 2.5;
          c.go = c.eat = true;
        });
        moo(1.1);
        ding(this.got + 3);
        hearts(bx, 2.4, bz);
        ctx.pop(`Miam ! ${this.got} / ${this.n}`);
        if (this.got >= this.n) {
          this.end = 2.8;
          pad.visible = false;
        }
      }
      return null;
    },
    get target() {
      if (this.phase === 0) return setTgt(stock.x, stock.z);
      const s = nearest(this.list);
      return s ? setTgt(s.x, s.z) : null;
    },
    progress() {
      return [this.got, this.n];
    },
    label() {
      if (this.got && this.got >= this.n) return 'Elles se régalent !';
      return this.phase === 0 ? 'Va chercher le foin à la grange' : 'Arrête-toi près des vaches';
    },
    info() {
      return { phase: this.phase, got: this.got, n: this.n };
    },
    stop() {
      for (const b of bales) {
        ctx.detachCargo(b);
        b.visible = false;
      }
      this.obstacles.length = 0;
      pad.visible = false;
      clearCows();
    },
  };

  // ==================== POLICE ====================
  const perdu = {
    title: 'Un enfant est perdu !', doneText: 'La famille est réunie !',
    phase: 0, kid: null, mum: null, dad: null, a: null, b: null, t: 0,
    start(level) {
      this.a = sidewalk(player.x, player.z, 45, 120);
      this.b = sidewalk(this.a.x, this.a.z, 70, 150);
      this.kid = addPerson(this.a.x, 0, this.a.z);
      this.kid.sc = 0.85;
      this.mum = addPerson(this.b.x - 0.7, 0, this.b.z);
      this.dad = addPerson(this.b.x + 0.7, 0, this.b.z);
      this.phase = 0;
      showPad(this.a.x, this.a.z, 4);
      syncPeople();
      const d = d2(player.x, player.z, this.a.x, this.a.z) + d2(this.a.x, this.a.z, this.b.x, this.b.z);
      return d / (player.veh.maxSpeed * 0.38) + 22 - Math.min(level, 8);
    },
    update(dt) {
      pulsePad();
      const k = this.kid;
      for (const p of [this.mum, this.dad]) {
        p.a = Math.atan2(player.x - p.x, player.z - p.z);
        p.hop = d2(player.x, player.z, p.x, p.z) < 45 ? Math.abs(Math.sin(ctx.t * 7 + p.ph)) * 0.3 : 0;
      }
      let res = null;
      if (this.phase === 0) {
        k.a = Math.atan2(player.x - k.x, player.z - k.z);
        k.hop = Math.abs(Math.sin(ctx.t * 5)) * 0.15;
        if (d2(player.x, player.z, k.x, k.z) < 8 && stopped(2.5)) this.phase = 1;
      } else if (this.phase === 1) {
        if (walkTo(k, player.x, player.z, dt, 3.4) || d2(k.x, k.z, player.x, player.z) < 1.2) {
          k.on = false;
          this.phase = 2;
          sfx.select();
          ctx.pop('Monte ! On retrouve tes parents');
          showPad(this.b.x, this.b.z, 4);
        }
      } else if (this.phase === 2) {
        if (d2(player.x, player.z, this.b.x, this.b.z) < 8 && stopped(2.5)) {
          Object.assign(k, { on: true, x: player.x, y: 0, z: player.z, hop: 0 });
          pad.visible = false;
          this.phase = 3;
        }
      } else if (this.phase === 3) {
        if (walkTo(k, this.b.x, this.b.z, dt, 4)) {
          this.phase = 4;
          this.t = 1;
          jingle([660, 784, 988, 1318]);
          hearts(k.x, 2.2, k.z);
          ctx.pop('Maman ! Papa !');
        }
      } else {
        k.hop = Math.abs(Math.sin(ctx.t * 9)) * 0.5;
        this.t -= dt;
        if (this.t <= 0) res = 'done';
      }
      syncPeople();
      return res;
    },
    get target() {
      if (this.phase < 2) return setTgt(this.a.x, this.a.z);
      return this.phase === 2 ? setTgt(this.b.x, this.b.z) : null;
    },
    progress() {
      return [this.phase < 2 ? 0 : this.phase < 4 ? 1 : 2, 2];
    },
    label() {
      return ['Retrouve l\'enfant perdu', 'Il monte dans la voiture...', 'Ramène-le à ses parents', 'Il court vers ses parents...', 'Ils sont réunis !'][this.phase];
    },
    info() {
      return { phase: this.phase, a: this.a, b: this.b };
    },
    stop() {
      pad.visible = false;
      this.phase = 0;
      clearPeople();
    },
  };

  // ==================== CAMION ====================
  // Meubles : quelques boîtes, assez pour les reconnaître
  const meubles = [
    [[2, 0.5, 0.9, C.red, 0, 0.45, 0], [2, 0.7, 0.25, C.red, 0, 0.85, -0.35], [0.25, 0.4, 0.9, C.red, -0.9, 0.8, 0], [0.25, 0.4, 0.9, C.red, 0.9, 0.8, 0]], // canapé
    [[0.9, 1.9, 0.8, C.white, 0, 0.95, 0], [0.82, 0.04, 0.04, C.grey, 0, 1.25, 0.41], [0.05, 0.5, 0.06, C.grey, 0.32, 0.9, 0.43]], // frigo
    [[1.5, 0.35, 2.1, C.trunk, 0, 0.3, 0], [1.4, 0.25, 2, C.blue, 0, 0.58, 0], [1.5, 0.9, 0.12, C.trunk, 0, 0.55, -1.05], [1.1, 0.18, 0.4, C.white, 0, 0.78, -0.7]], // lit
    [[1.5, 0.9, 0.1, C.black, 0, 0.95, 0], [0.5, 0.1, 0.35, C.black, 0, 0.42, 0], [1.38, 0.78, 0.04, C.glass, 0, 0.95, 0.05]], // télé
  ].map((l) => {
    const g = new THREE.Group();
    for (const [w, h, d, c, x, y, z] of l) part(g, box(w, h, d), c, x, y, z);
    g.visible = false;
    scene.add(g);
    return g;
  });
  const NOMS = ['le canapé', 'le frigo', 'le lit', 'la télé'];
  const demenagement = {
    title: 'Un déménagement', doneText: 'Bienvenue chez vous !',
    phase: 0, A: null, B: null, n: 4, got: 0, t: 0, folk: [],
    front(h) {
      return o.devant(h);
    },
    start(level) {
      const hs = town.houses.filter((h) => h.kind === 'maison' && d2(h.x, h.z, player.x, player.z) < 170);
      const pick = (f, a, b) => {
        const c = hs.filter((h) => d2(h.x, h.z, f.x, f.z) > a && d2(h.x, h.z, f.x, f.z) < b);
        return rng.pick(c.length ? c : hs.length ? hs : town.houses);
      };
      this.A = this.front(pick(player, 25, 110));
      this.B = this.front(pick(this.A, 70, 160));
      this.phase = this.got = this.t = 0;
      meubles.forEach((m, k) => {
        m.visible = true;
        m.position.set(this.A.x + this.A.ux * (k - 1.5) * 2.3, 0, this.A.z + this.A.uz * (k - 1.5) * 2.3);
        m.rotation.set(0, 0, 0);
      });
      this.folk = [0, 1, 2].map((k) => addPerson(this.A.x + this.A.ux * (6 + k * 1.2), 0, this.A.z + this.A.uz * (6 + k * 1.2))).filter(Boolean);
      if (this.folk[2]) this.folk[2].sc = 0.85;
      showPad(this.A.x, this.A.z, 4.5);
      syncPeople();
      const d = d2(player.x, player.z, this.A.x, this.A.z) + d2(this.A.x, this.A.z, this.B.x, this.B.z);
      return d / (player.veh.maxSpeed * 0.4) + 30 - Math.min(level, 8);
    },
    here(p) {
      return d2(player.x, player.z, p.x, p.z) < 9 && stopped(2);
    },
    update(dt) {
      pulsePad();
      this.t -= dt;
      const at = this.phase === 0 ? this.A : this.B;
      for (const p of this.folk) {
        p.a = Math.atan2(player.x - p.x, player.z - p.z);
        p.hop = d2(player.x, player.z, p.x, p.z) < 40 ? Math.abs(Math.sin(ctx.t * 7 + p.ph)) * 0.3 : 0;
      }
      let res = null;
      if (this.phase === 2) {
        if (this.t <= 0) res = 'done';
      } else if (this.here(at) && this.t <= 0) {
        this.t = 0.6; // un meuble à la fois
        if (this.phase === 0) {
          const k = this.got++, m = meubles[k];
          ctx.attachCargo(m);
          const y = m.position.y - 0.9 + (k > 1 ? 1.95 : 0);
          m.position.set(0, y + 2.5, k % 2 ? 0.2 : -1.9);
          juice.tween(m.position, { y }, 0.4, juice.ease.outBack);
          clank();
          ctx.pop(`Hop, ${NOMS[k]} !`);
          if (this.got >= this.n) {
            this.phase = 1;
            this.folk.forEach((p, i) => Object.assign(p, { x: this.B.x + this.B.ux * (6 + i * 1.2), z: this.B.z + this.B.uz * (6 + i * 1.2) })); // la famille part devant
            showPad(this.B.x, this.B.z, 4.5);
            jingle([523, 659]);
          }
        } else {
          const k = --this.got, m = meubles[k];
          ctx.detachCargo(m);
          m.rotation.set(0, 0, 0);
          juice.tween(m.position, { x: this.B.x + this.B.ux * (k - 1.5) * 2.3, y: 0, z: this.B.z + this.B.uz * (k - 1.5) * 2.3 }, 0.45, juice.ease.outBack);
          ding(this.n - k + 1);
          puff(this.B.x, 1.5, this.B.z, [C.yellow, C.white], 12);
          ctx.pop(`${this.n - k} / ${this.n}`);
          if (k === 0) {
            this.phase = 2;
            this.t = 1.4;
            pad.visible = false;
            hearts(this.folk[0]?.x ?? this.B.x, 2.2, this.folk[0]?.z ?? this.B.z);
          }
        }
      }
      syncPeople();
      return res;
    },
    get target() {
      return this.phase === 0 ? setTgt(this.A.x, this.A.z) : this.phase === 1 ? setTgt(this.B.x, this.B.z) : null;
    },
    progress() {
      return [this.phase === 0 ? this.got : this.n * 2 - this.got, this.n * 2];
    },
    label() {
      if (this.phase === 0) return this.got ? 'On charge les meubles...' : 'Va chercher les meubles';
      if (this.phase === 2) return 'Merci !';
      return this.got < this.n ? 'On décharge...' : 'Va à la nouvelle maison';
    },
    info() {
      return { phase: this.phase, got: this.got, n: this.n, A: this.A, B: this.B };
    },
    stop() {
      for (const m of meubles) {
        ctx.detachCargo(m);
        m.visible = false;
      }
      pad.visible = false;
      this.folk = [];
      clearPeople();
    },
  };

  // ==================== TRAIN ====================
  const railP = { x: 0, z: 0, dx: 0, dz: 1 };
  const troupeau = {
    title: 'Des vaches sur la voie !', doneText: 'La voie est libre !',
    list: [], n: 0, got: 0, hitT: 0, end: 0,
    start(level) {
      const L = town.rail.length;
      this.n = Math.min(2 + (level >> 1), 5);
      this.got = this.hitT = 0;
      this.list.length = 0;
      const near = (s) => town.stations.some((st) => {
        const g = (((st.s - s) % L) + L) % L;
        return g < 28 || g > L - 28;
      }); // pas sur un quai
      let s = player.s + 90;
      for (let k = 0; k < this.n; k++) {
        while (near(s)) s += 10;
        town.rail.sample(s, railP);
        const c = addCow(railP.x, railP.z, Math.atan2(railP.dx, railP.dz) + 1.4);
        this.list.push({ s, x: railP.x, z: railP.z, nx: -railP.dz, nz: railP.dx, got: false, c });
        s += rng.range(120, 170);
      }
      return (s - player.s) / (player.veh.maxSpeed * 0.45) + this.n * 7;
    },
    gap(q) {
      return q.s - player.s - player.veh.len / 2 - 1.6; // devant la locomotive
    },
    next() {
      return this.list[this.got];
    },
    update(dt) {
      moveCows(dt);
      const q = this.next();
      if (!q) return (this.end -= dt) <= 0 ? 'done' : null; // la dernière vache a le temps de partir
      const g = this.gap(q);
      if (g < 45 && input.pressed('action')) {
        // le sifflet : la vache s'en va
        q.got = true;
        q.c.tx = q.x + q.nx * 7;
        q.c.tz = q.z + q.nz * 7;
        q.c.go = q.c.eat = true;
        this.got++;
        moo(1.1);
        ding(this.got + 2);
        puff(q.x, 2, q.z, [C.yellow, C.white], 18);
        ctx.pop(`Merci la vache ! ${this.got} / ${this.n}`);
        this.end = 2;
      } else if (g < 1.5) {
        // jamais de choc : le train s'arrête net devant
        player.s = q.s - player.veh.len / 2 - 3.1;
        player.speed = 0;
        if (ctx.t - this.hitT > 1.5) {
          this.hitT = ctx.t;
          moo(1.3);
          ctx.pop(`Meuh ! Appuie sur ${KEY}`);
        }
      }
      return null;
    },
    get target() {
      const q = this.next();
      return q ? setTgt(q.x, q.z) : null;
    },
    progress() {
      return [this.got, this.n];
    },
    wants() {
      const q = this.next();
      return !!q && this.gap(q) < 45;
    },
    label() {
      const q = this.next();
      if (!q) return 'La voie est libre !';
      return this.wants() ? `Appuie sur ${KEY} : siffle pour la vache !` : `Une vache sur les rails : ${Math.round(this.gap(q))} m`;
    },
    info() {
      const q = this.next();
      return { got: this.got, n: this.n, gap: q ? +this.gap(q).toFixed(1) : null };
    },
    stop() {
      clearCows();
    },
  };

  // ==================== VOITURES RAPIDES ====================
  // La plus longue ligne droite : on cumule des secondes à fond. S'arrêter ou tourner ne fait rien perdre.
  const droite = town.roadRects.reduce((a, b) => (Math.max(b[2] - b[0], b[3] - b[1]) > Math.max(a[2] - a[0], a[3] - a[1]) ? b : a));
  const alongX = droite[2] - droite[0] > droite[3] - droite[1];
  const longueur = alongX ? droite[2] - droite[0] : droite[3] - droite[1];
  const vitesse = {
    title: 'À fond !', doneText: 'Quelle vitesse !',
    want: 0, hold: 0, need: 3, best: 0, rec: 0, newRec: false, was: false,
    start(level) {
      const vm = player.veh.maxSpeed; // vitesse en ville ; veh.top : vraie pointe, sur route libre
      const reach = Math.sqrt(1.2 * player.veh.accel * 0.45 * longueur); // atteignable avant la moitié de la droite
      this.want = Math.min(reach, (player.veh.top ?? vm) * Math.min(0.95, 0.78 + level * 0.02));
      this.need = Math.min(3 + level * 0.4, 7, (0.6 * longueur) / this.want);
      this.hold = this.best = 0;
      this.newRec = this.was = false;
      this.rec = store.get('vv-vmax', {})[player.id] ?? 0;
      const e = this.entry();
      return d2(player.x, player.z, e.x, e.z) / (vm * 0.35) + 40 + this.need * 5;
    },
    on() {
      return player.x > droite[0] && player.x < droite[2] && player.z > droite[1] && player.z < droite[3];
    },
    // hors de la droite : son point le plus proche ; dessus : loin devant
    entry() {
      const cx = (droite[0] + droite[2]) / 2, cz = (droite[1] + droite[3]) / 2;
      if (!this.on()) return alongX ? setTgt(clampN(player.x, droite[0] + 25, droite[2] - 25), cz) : setTgt(cx, clampN(player.z, droite[1] + 25, droite[3] - 25));
      const u = alongX ? player.x - cx : player.z - cz, f = alongX ? Math.sin(player.a) : Math.cos(player.a);
      const near = longueur / 2 - Math.abs(u) < Math.min(160, longueur * 0.08); // au bout : demi-tour
      const s = clampN(u + (near ? -Math.sign(u) : Math.sign(f) || 1) * 450, 20 - longueur / 2, longueur / 2 - 20);
      return alongX ? setTgt(cx + s, cz) : setTgt(cx, cz + s);
    },
    update(dt) {
      const v = player.speed;
      const ok = this.on() && v >= this.want;
      if (this.on()) this.best = Math.max(this.best, v);
      if (ok) {
        this.hold += dt;
        if (!this.was) {
          ctx.pop(`${Math.round(v * 3.6)} km/h !`);
          jingle([660, 880]);
        }
        if (ctx.fxTick % 4 === 0) {
          tmp.set(player.x - Math.sin(player.a) * player.veh.len * 0.5, 0.5, player.z - Math.cos(player.a) * player.veh.len * 0.5);
          particles.burst({ position: tmp, count: 3, colors: [C.yellow, C.orange, C.white], speed: [1, 3], lift: 1, lifeTime: [0.3, 0.6] });
        }
        if (ctx.fxTick % 12 === 0) tone({ type: 'triangle', freq: 500 + (this.hold / this.need) * 700, dur: 0.07, vol: 0.08 });
      }
      this.was = ok;
      if (this.hold < this.need) return null;
      juice.flash('#ffffff', 0.2, 0.5); // le radar prend la photo
      const kmh = Math.round(this.best * 3.6);
      if (kmh > this.rec) {
        const all = store.get('vv-vmax', {});
        all[player.id] = kmh;
        store.set('vv-vmax', all);
        this.newRec = true;
      }
      ctx.pop(this.newRec ? `Record : ${kmh} km/h !` : `${kmh} km/h !`);
      return 'done';
    },
    get target() {
      return this.entry();
    },
    progress() {
      return [Math.min(this.hold, this.need) * 10, this.need * 10];
    },
    label() {
      if (!this.on()) return 'Va sur la grande ligne droite';
      const w = Math.round(this.want * 3.6);
      return this.was ? 'À fond, continue !' : `Accélère à fond : ${w} km/h`;
    },
    info() {
      return { hold: +this.hold.toFixed(1), need: +this.need.toFixed(1), want: Math.round(this.want * 3.6), best: Math.round(this.best * 3.6), droite };
    },
    stop() {},
  };

  return { sauvetage, herbes, labour, semis, moisson, vaches, perdu, demenagement, troupeau, vitesse, champ };
}
