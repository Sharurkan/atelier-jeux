// Mini-carte ronde façon GPS : tournée dans le sens du véhicule, objectifs en jaune.
// Le fond (routes, maisons, rails...) est dessiné une seule fois dans un canvas hors écran.
import { HALF, WORLD } from './town.js';

const PPM = 2; // pixels par mètre du fond
const VIEW = 58; // rayon visible (m)

export function createMinimap({ town, C }) {
  // ----- Fond -----
  const bg = document.createElement('canvas');
  bg.width = bg.height = WORLD * PPM;
  const g = bg.getContext('2d');
  const P = (v) => (v + HALF) * PPM;
  g.fillStyle = C.grass;
  g.fillRect(0, 0, bg.width, bg.height);
  const F = town.FIELD, X = town.CROSS, L = town.LAKE;
  g.fillStyle = C.wheat;
  g.fillRect(P(F.x0), P(F.z0), (F.x1 - F.x0) * PPM, (F.z1 - F.z0) * PPM);
  g.fillStyle = C.dirt;
  g.fillRect(P(X.x0), P(X.z0), (X.x1 - X.x0) * PPM, (X.z1 - X.z0) * PPM);
  g.fillStyle = C.water;
  g.beginPath();
  g.arc(P(L.x), P(L.z), L.r * PPM, 0, Math.PI * 2);
  g.fill();
  // rivière
  g.strokeStyle = C.water;
  g.lineWidth = town.RIVER_W * PPM;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  town.RIVER.forEach(([x, z], i) => (i ? g.lineTo(P(x), P(z)) : g.moveTo(P(x), P(z))));
  g.stroke();
  g.lineCap = 'butt';
  // rails
  const r = town.rail;
  g.strokeStyle = C.trunk;
  g.lineWidth = 2.5 * PPM;
  g.beginPath();
  for (let i = 0; i <= r.n; i++) {
    const k = i % r.n;
    if (i) g.lineTo(P(r.xs[k]), P(r.zs[k]));
    else g.moveTo(P(r.xs[k]), P(r.zs[k]));
  }
  g.stroke();
  // routes
  g.fillStyle = C.road;
  for (const [x0, z0, x1, z1] of town.roadRects) g.fillRect(P(x0), P(z0), (x1 - x0) * PPM, (z1 - z0) * PPM);
  for (const [x0, z0, x1, z1] of town.lots) g.fillRect(P(x0), P(z0), (x1 - x0) * PPM, (z1 - z0) * PPM);
  for (const r of town.roundabouts) {
    g.fillStyle = C.road;
    g.beginPath();
    g.arc(P(r.x), P(r.z), r.r * PPM, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = C.grassLight;
    g.beginPath();
    g.arc(P(r.x), P(r.z), r.island * PPM, 0, Math.PI * 2);
    g.fill();
  }
  // bâtiments
  for (const b of town.buildings) {
    g.fillStyle = b.kind === 'maison' ? C.houses[3] : b.color;
    g.fillRect(P(b.x - b.w / 2), P(b.z - b.d / 2), b.w * PPM, b.d * PPM);
  }
  for (const s of town.stations) {
    g.fillStyle = C.red;
    g.fillRect(P(s.px - s.w / 2), P(s.pz - s.d / 2), s.w * PPM, s.d * PPM);
  }

  // autoroute : tracée en direct, elle sort de la carte
  const A = town.autoroute, boucle = new Path2D();
  boucle.arc(P(A.L), P(A.zc), A.R * PPM, Math.PI / 2, -Math.PI / 2, true);
  boucle.arc(P(-A.L), P(A.zc), A.R * PPM, -Math.PI / 2, Math.PI / 2, true);
  boucle.closePath();

  // ----- Canvas affiché -----
  const el = document.createElement('canvas');
  el.className = 'vv-map hidden';
  document.body.appendChild(el);
  const ctx = el.getContext('2d');
  let size = 0, dpr = 1;
  function fit() {
    size = el.clientWidth || 150;
    dpr = Math.min(2, devicePixelRatio || 1);
    el.width = el.height = Math.round(size * dpr);
  }
  addEventListener('resize', fit);

  // points d'objectif réutilisés (pas d'allocation par image)
  const pts = Array.from({ length: 16 }, () => ({ x: 0, z: 0, main: false }));
  let count = 0;
  const add = (x, z, main) => {
    if (count >= pts.length) return;
    const p = pts[count++];
    p.x = x;
    p.z = z;
    p.main = main;
  };
  function collect(m) {
    count = 0;
    if (!m) return;
    if (m.list) for (const b of m.list) if (!b.got) add(b.x, b.z, false); // poubelles
    if (m.pts) for (let k = m.i + 1; k < m.pts.length && k < m.i + 3; k++) add(m.pts[k].x, m.pts[k].z, false); // anneaux suivants
    const t = m.target;
    if (t) add(t.x, t.z, true);
  }

  function draw({ visible, x, z, a, mission, t }) {
    el.classList.toggle('hidden', !visible);
    if (!visible) return;
    if (!size || el.clientWidth !== size) fit();
    const R = (size * dpr) / 2;
    const k = R / (VIEW * PPM); // échelle fond -> écran
    const rot = a + Math.PI; // le cap du véhicule pointe vers le haut
    const cos = Math.cos(rot), sin = Math.sin(rot);
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.save();
    ctx.beginPath();
    ctx.arc(R, R, R - 2 * dpr, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = C.grass;
    ctx.fillRect(0, 0, el.width, el.height);
    ctx.translate(R, R);
    ctx.rotate(rot);
    ctx.scale(k, k);
    ctx.translate(-P(x), -P(z));
    ctx.drawImage(bg, 0, 0);
    ctx.strokeStyle = C.road;
    ctx.lineWidth = A.w * PPM;
    ctx.stroke(boucle);
    ctx.restore();

    // objectifs (bloqués sur le bord s'ils sont loin)
    collect(mission);
    const pulse = 1 + Math.sin(t * 6) * 0.2;
    for (let i = 0; i < count; i++) {
      const p = pts[i];
      const dx = (p.x - x) * PPM * k, dz = (p.z - z) * PPM * k;
      let sx = dx * cos - dz * sin, sy = dx * sin + dz * cos;
      const d = Math.hypot(sx, sy), lim = R - 9 * dpr;
      if (d > lim) {
        sx *= lim / d;
        sy *= lim / d;
      }
      const rad = (p.main ? 6 * pulse : 3.5) * dpr;
      ctx.fillStyle = p.main ? C.yellow : C.orange;
      ctx.strokeStyle = C.black;
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.arc(R + sx, R + sy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // le joueur : flèche blanche au centre, toujours vers le haut
    ctx.save();
    ctx.translate(R, R);
    ctx.scale(dpr, dpr);
    ctx.fillStyle = C.white;
    ctx.strokeStyle = C.black;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(7, 7);
    ctx.lineTo(0, 3);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // cadre
    ctx.strokeStyle = C.white;
    ctx.lineWidth = 3 * dpr;
    ctx.beginPath();
    ctx.arc(R, R, R - 2 * dpr, 0, Math.PI * 2);
    ctx.stroke();
  }

  return { draw };
}
