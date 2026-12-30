// Le chemin jaune au sol : suit les rues jusqu'à l'objectif (avant, la flèche montrait tout droit, à travers les maisons).
// Tout vient de town.nodes / town.edges : le plan de la ville peut changer librement.
import { THREE } from '@kit/three.js';

const N = 18; // chevrons
const STEP = 6; // un tous les 6 m
const FIRST = 11; // le premier, devant le véhicule
const SIDE = 2.6; // décalé vers la voie de droite
const LOOK = 24; // la flèche vise ce point du chemin
const NEAR = 30; // objectif plus proche : tout droit

export function createGps({ town, scene, C }) {
  const sh = new THREE.Shape();
  [[0, 1], [1.15, -0.25], [1.15, -0.95], [0, 0.3], [-1.15, -0.95], [-1.15, -0.25]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const geo = new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2); // pointe vers +z, à plat
  const mat = new THREE.MeshBasicMaterial({ color: C.yellow, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);

  const edges = town.edges;
  const cost = new Map(), prev = new Map();
  const P = { e: null, x: 0, z: 0, d: 0 }, T = { e: null, x: 0, z: 0, d: 0 };
  const pts = Array.from({ length: 80 }, () => ({ x: 0, z: 0 }));
  const dir = { x: 0, z: 0 }; // point visé par la flèche
  let n = 0, wait = 0, tx = 1e9, tz = 1e9;

  // point de rue le plus proche
  function project(x, z, out) {
    let bd = Infinity;
    for (let i = 0; i < edges.length; i++) {
      const { a, b, k, w } = edges[i];
      if (k === 'nat' && Math.abs(z - a.z) > w / 2 + 1) continue; // à côté de l'autoroute : la glissière sépare
      const ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / l2));
      const px = a.x + ex * t, pz = a.z + ez * t, d = Math.hypot(x - px, z - pz);
      if (d < bd) {
        bd = d;
        out.e = edges[i];
        out.x = px;
        out.z = pz;
        out.d = d;
      }
    }
    return out;
  }
  const put = (x, z) => {
    if (n >= pts.length) return;
    pts[n].x = x;
    pts[n++].z = z;
  };
  function route(player, tg) {
    n = 0;
    put(player.x, player.z);
    const far = Math.hypot(tg.x - player.x, tg.z - player.z);
    project(player.x, player.z, P);
    project(tg.x, tg.z, T);
    const off = P.d > 14 && T.d > 14 && far < 130; // tous les deux dans les champs
    if (far > NEAR && !off && P.e !== T.e) {
      cost.clear();
      prev.clear();
      const open = [];
      // demi-tour un peu pénalisé : le chemin ne change pas de sens pour rien
      for (const q of [P.e.a, P.e.b]) {
        const back = (q.x - P.x) * Math.sin(player.a) + (q.z - P.z) * Math.cos(player.a) < 0 ? 25 : 0;
        cost.set(q, Math.hypot(q.x - P.x, q.z - P.z) + back);
        open.push(q);
      }
      const done = new Set();
      while (open.length) {
        let bi = 0;
        for (let i = 1; i < open.length; i++) if (cost.get(open[i]) < cost.get(open[bi])) bi = i;
        const q = open.splice(bi, 1)[0];
        if (done.has(q)) continue;
        done.add(q);
        for (const l of q.links) {
          const c = cost.get(q) + Math.hypot(l.x - q.x, l.z - q.z);
          if (c >= (cost.get(l) ?? Infinity)) continue;
          cost.set(l, c);
          prev.set(l, q);
          open.push(l);
        }
      }
      const ca = (cost.get(T.e.a) ?? 1e9) + Math.hypot(T.x - T.e.a.x, T.z - T.e.a.z);
      const cb = (cost.get(T.e.b) ?? 1e9) + Math.hypot(T.x - T.e.b.x, T.z - T.e.b.z);
      const chain = [];
      for (let q = ca < cb ? T.e.a : T.e.b; q; q = prev.get(q)) chain.unshift(q);
      if (P.d > 9) put(P.x, P.z);
      for (const q of chain) if (Math.hypot(q.x - player.x, q.z - player.z) > 7) put(q.x, q.z); // carrefour déjà atteint : ignoré
      if (T.d > 9) put(T.x, T.z);
    }
    put(tg.x, tg.z);
  }
  // point du chemin à la distance s du joueur ; renvoie false après la fin
  const at = { x: 0, z: 0, a: 0 };
  function sample(s) {
    for (let i = 0; i + 1 < n; i++) {
      const A = pts[i], B = pts[i + 1], l = Math.hypot(B.x - A.x, B.z - A.z);
      if (s <= l && l > 0.01) {
        const dx = (B.x - A.x) / l, dz = (B.z - A.z) / l;
        at.x = A.x + dx * s;
        at.z = A.z + dz * s;
        at.a = Math.atan2(dx, dz);
        return true;
      }
      s -= l;
    }
    return false;
  }

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  return {
    dir,
    get points() {
      return pts.slice(0, n);
    },
    // logique : recalcule le chemin deux fois par seconde
    update(dt, player, tg) {
      if (!tg) {
        n = 0;
        return;
      }
      wait -= dt;
      if (wait <= 0 || n < 2 || Math.hypot(tg.x - tx, tg.z - tz) > 8) {
        wait = 0.5;
        tx = tg.x;
        tz = tg.z;
        route(player, tg);
      } else {
        pts[0].x = player.x;
        pts[0].z = player.z;
        pts[n - 1].x = tg.x;
        pts[n - 1].z = tg.z;
      }
      if (sample(LOOK)) {
        dir.x = at.x;
        dir.z = at.z;
      } else {
        dir.x = tg.x;
        dir.z = tg.z;
      }
    },
    draw(t, visible) {
      mesh.visible = visible && n > 1;
      if (!mesh.visible) return;
      const roll = (t * 7) % STEP;
      for (let i = 0; i < N; i++) {
        const s = FIRST + i * STEP + roll;
        // apparaît et disparaît en douceur aux deux bouts
        let k = Math.min(1, (s - FIRST) / STEP, (N * STEP + FIRST - s) / STEP);
        if (!sample(s) || !sample(s + 5)) k = 0;
        else sample(s);
        q.setFromAxisAngle(UP, at.a);
        m.compose(v.set(at.x - Math.cos(at.a) * SIDE, 0.12, at.z + Math.sin(at.a) * SIDE), q, sc.setScalar(Math.max(0, k)));
        mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
