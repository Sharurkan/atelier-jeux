// Trouvailles des mondes 5 à 8 : espace, tuyaux, dinosaures, aimants.
import { THREE } from '@kit/three.js';
import { fab, boite, cyl, cone, boule, caillou, bosseler } from './objets.js';
import { PEINT, METAL, TERRE, MOUILLE, VERRE, yeuxFins } from './modeles.js';
import { R, PI, O, borne, doux, modulo, chocBoite, evite, matClair, matLumiereSeule, placer } from './chocs.js';

const BLANC = '#ffffff', NOIR = '#0b0618';
const anneauTorus = (r, e, n = 40) => new THREE.TorusGeometry(r, e, 10, n);

// ---------- Espace ----------
// ['trounoir', s, u, force] : attire la boule ; trop près, il l'avale et la recrache
function trounoir({ s, a: [u = 0, f = 26], maille, pose, brille }) {
  const D = 8;
  const coeur = maille(fab([[boule(0.95, 24), NOIR, O, O, 1, PEINT]]), new THREE.MeshBasicMaterial({ vertexColors: true }), false);
  const disque = maille(fab([[1.25, '#fff3b0', 0.09], [1.6, '#ffb03a', 0.13], [2.05, '#ff5fa8', 0.12], [2.5, '#8a4bff', 0.09]].map(([r, c, e]) => [anneauTorus(r, e), c, O, [PI / 2, 0, 0], [1, 1, 0.5]]).concat([0, 1, 2, 3, 4, 5, 6].map((i) => [boule(0.13, 7), BLANC, [Math.cos(i * 0.9) * (1.4 + i * 0.17), 0, Math.sin(i * 0.9) * (1.4 + i * 0.17)]]))), brille, false);
  const tache = maille(fab([[cyl(D * 0.45, D * 0.45, 0.02, 40), '#5b2bd0', [0, 0.03, 0]]]), matLumiereSeule(0.28), false);
  let repos = 0, son = 0;
  return {
    portee: 16,
    maj(J, dt) {
      repos -= dt; son -= dt;
      const { b } = J, ds = s - b.s, du = u - b.u, d = Math.hypot(ds, du) || 0.01;
      if (!J.libre || repos > 0 || d > D || J.haut > 3) return;
      const a = f * (1 - d / D);
      b.vu += (du / d) * a * dt; b.vs += (ds / d) * a * 0.35 * dt;
      if (son <= 0) { son = 0.5; J.son(() => J.tone({ type: 'sine', freq: 90, to: 50, dur: 0.5, vol: 0.3 * (1 - d / D) })); }
      if (d > 1.35) return;
      // avalé : il tourne, rapetisse, puis ressort (devant avec les barrières, un peu avant sinon)
      repos = 3;
      const s0 = b.s, u0 = b.u, s1 = J.aide ? s + 7 : Math.max(4, s - 15), y = b.y;
      J.dire('Avalé !', 1.1);
      J.son(() => { J.tone({ type: 'sine', freq: 500, to: 60, dur: 0.7, vol: 0.35 }); J.tone({ type: 'sine', freq: 120, to: 800, dur: 0.4, vol: 0.3, delay: 0.8 }); });
      J.porter({ T: 1.3, vs: 6, pos: (x, o) => {
        if (x < 0.6) { const k = x / 0.6, r = (1 - k) * 1.3; o.s = s + Math.cos(k * 14) * r + (s0 - s) * (1 - k) * 0.2; o.u = u + Math.sin(k * 14) * r + (u0 - u) * (1 - k) * 0.2; o.y = y + 0.3; o.k = 1 - 0.95 * k; } else { const k = (x - 0.6) / 0.4; o.s = s1; o.u = 0; o.y = J.P.y(s1) + R + 1.5 * (1 - k); o.k = k; }
      }, fin: () => J.gerbe(24, ['#ffb03a', '#ff5fa8', '#8a4bff']) });
    },
    dessine(t) { pose(coeur, s, u, 1); pose(disque, s, u, 1); disque.rotation.order = 'ZYX'; disque.rotation.set(0.35, t * 2.4, 0.18); pose(tache, s, u, 0); tache.scale.setScalar(0.92 + 0.08 * Math.sin(t * 4)); },
    cout: (v) => { const e = Math.abs(v - u); return e < 3.6 ? (3.6 - e) * 18 : 0; },
  };
}
// ['portail', s, distance, u, u2] : la boule entre dans un anneau et ressort plus loin (le tronçon entre les deux est un trou: 2)
function portail({ s, a: [L, u = 0, u2 = 0], maille, pose, brille }) {
  const col = [['#35e6ff', '#1f7bff'], ['#ffb03a', '#ff5a2e']], T = [];
  [[s, u], [s + L, u2]].forEach(([x, v], i) => {
    const cadre = maille(fab([[anneauTorus(2.15, 0.24), col[i][0]], ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => [boule(0.33, 8), BLANC, [Math.cos(k * 0.785) * 2.15, Math.sin(k * 0.785) * 2.15, 0]])]), brille, false);
    const fond = maille(fab([[new THREE.CircleGeometry(2, 36), col[i][1]], ...[0, 1, 2, 3].map((k) => [anneauTorus(0.45 + k * 0.42, 0.06, 30), col[i][0], [Math.cos(k * 2) * 0.12, Math.sin(k * 2) * 0.12, 0.02]])]), matLumiereSeule(0.75), false);
    T.push([cadre, fond, x, v]);
  });
  return {
    long: L, portee: 5,
    maj(J) {
      const { b } = J;
      if (!J.libre || b.s < s - 0.3 || b.s > s + 1.8 || Math.abs(b.u - u) > 2.5) return;
      J.gerbe(24, [col[0][0], BLANC], [3, 8], 3);
      J.sauter(s + L + 1, u2);
      b.vs = Math.max(b.vs, 12);
      J.dire('Zioup !', 0.9);
      J.juice.flash('#bff6ff', 0.35, 0.5);
      J.son(() => { J.tone({ type: 'sine', freq: 300, to: 1500, dur: 0.25, vol: 0.3 }); J.tone({ type: 'sine', freq: 1500, to: 400, dur: 0.3, vol: 0.25, delay: 0.2 }); });
    },
    dessine(t) { for (const [a, f, x, v] of T) { pose(a, x, v, 1.95); a.rotation.z = t; pose(f, x, v, 1.95); f.rotation.z = -t * 2.6; } },
    cible: (b) => (s - b.s > -1 && s - b.s < 26 ? u : null),
    vmax: (b) => (s - b.s > 0 && s - b.s < 20 ? 12 : 99),
  };
}
// ['flotte', s, longueur] : plus de gravité, la boule flotte au-dessus du vide (tronçon trou: 2)
function flotte({ s, a: [L], W, piste, instances }) {
  const n = 60, m = Math.round(L / 5), bulles = instances(fab([[boule(0.3, 10), '#bfe9ff', O, O, 1, VERRE]]), matClair(0.4, 0.5), n, false);
  const cercles = instances(fab([[anneauTorus(W / 2 + 0.6, 0.09, 48), '#7fd8ff']]), matLumiereSeule(0.6), m, false);
  return {
    long: L, portee: 4,
    maj(J) {
      const { b, P } = J;
      if (b.s < s || b.s > s + L || !J.libre) { b.flotte = 0; return; }
      if (!b.flotte) { b.flotte = 1; b.sol = false; b.vy = 5; J.dire('On flotte !', 1.4); J.son(() => J.tone({ type: 'sine', freq: 330, to: 660, dur: 1.2, vol: 0.2 })); }
      b.sol = false;
      const h = b.y - R - P.y(b.s), lim = P.largeur(b.s) / 2 - R;
      if (h < 0.5) { b.vy = Math.max(b.vy, 3.2); b.y = Math.max(b.y, P.y(b.s) + R + 0.2); }
      if (Math.abs(b.u) > lim) { b.u = Math.sign(b.u) * lim; b.vu *= -0.4; }
      b.vs = Math.max(b.vs, 9);
      if (b.s > s + L - 1) b.flotte = 0;
    },
    dessine(t) {
      for (let i = 0; i < n; i++) placer(bulles, i, piste, s + modulo(i * 5.3, L), modulo(i * 2.71, W) - W / 2, modulo(i * 1.9 + t * (0.5 + (i % 4) * 0.2), 5) - 0.6, 0, 0, 0, 0.4 + (i % 5) * 0.2);
      for (let i = 0; i < m; i++) placer(cercles, i, piste, s + 2 + i * 5, 0, 1.7, 0, 0, t * 0.5 + i, 1 + 0.05 * Math.sin(t * 3 - i));
    },
  };
}

// ---------- Tuyaux ----------
// ['plante', s, côté, vitesse, phase] : sort d'un tuyau sur le côté et claque des dents
function plante({ s, a: [k = 1, w = 1.4, ph = 0], W, maille, pose, mat }) {
  const u0 = k * (W / 2 + 0.7), L = W * 0.6;
  const tuyau = maille(fab([[cyl(0.95, 0.95, 1.7, 22), '#2fb344', [k * 0.9, 0.95, 0], [0, 0, PI / 2], 1, PEINT], [cyl(1.18, 1.18, 0.55, 22), '#3fce57', [0, 0.95, 0], [0, 0, PI / 2], 1, PEINT], [cyl(0.85, 0.85, 0.1, 20), '#123d1a', [-k * 0.26, 0.95, 0], [0, 0, PI / 2], 1, PEINT], [boite(1.8, 0.5, 1.6), '#b5622d', [k * 0.7, -0.2, 0], O, 1, PEINT]]), mat);
  pose(tuyau, s, u0, 0);
  const tige = maille(fab([[cyl(0.2, 0.2, 1, 10), '#3aa23f', [0.5, 0, 0], [0, 0, PI / 2], 1, PEINT]]), mat);
  // deux mâchoires, ouvertes vers -x
  const machoire = (y) => fab([
    [new THREE.SphereGeometry(0.85, 20, 12, 0, PI * 2, 0, PI / 2), (x, h, z) => (Math.sin(x * 7 + 1) * Math.sin(z * 7) > 0.45 ? '#fff3d6' : '#e2324a'), O, y > 0 ? O : [PI, 0, 0], [1.05, 0.85, 1], PEINT], [cyl(0.78, 0.78, 0.04, 20), '#7d1226', [0, y * 0.01, 0], O, 1, PEINT],
    ...[-2, -1, 0, 1, 2].map((i) => [cone(0.12, 0.28, 7), BLANC, [-Math.cos(i * 0.5) * 0.76, -y * 0.13, Math.sin(i * 0.5) * 0.76], [y > 0 ? PI : 0, 0, 0], 1, PEINT]),
    ...(y > 0 ? [-1, 1].flatMap((z) => [[boule(0.17, 10), BLANC, [-0.35, 0.68, z * 0.3], O, 1, PEINT], [boule(0.09, 8), '#14122a', [-0.48, 0.72, z * 0.3], O, 1, PEINT]]) : []),
  ]);
  const haut = maille(machoire(1), mat), bas = maille(machoire(-1), mat);
  haut.rotation.order = bas.rotation.order = 'YXZ';
  const e = (t) => doux(borne(Math.sin(w * t + ph) * 1.5 + 0.1)), tete = (t) => u0 - k * (0.1 + e(t) * L);
  let clac = 0;
  return {
    maj(J, dt, t) {
      const x = e(t), u = tete(t);
      clac -= dt;
      if (x > 0.6 && clac <= 0) { clac = 0.42; J.son(() => J.tone({ type: 'square', freq: 900, to: 300, dur: 0.05, vol: 0.12 })); }
      if (x > 0.08) chocBoite(J, s, (u + k * W / 2) / 2, 0.55, Math.abs(k * W / 2 - u) / 2 + 0.4, 0.55, 1.6);
    },
    dessine(t) {
      const x = e(t), u = tete(t), a = x * (0.32 + 0.3 * Math.sin(t * 15)), y = k < 0 ? PI : 0;
      pose(haut, s, u, 1 + 0.06); haut.rotation.y += y; haut.rotation.z = -a; pose(bas, s, u, 0.98); bas.rotation.y += y; bas.rotation.z = a;
      haut.scale.setScalar(0.75 + 0.35 * x); bas.scale.setScalar(0.75 + 0.35 * x);
      pose(tige, s, k > 0 ? u : u0, 0.98); tige.scale.x = Math.max(0.01, Math.abs(u0 - u));
    },
    cout: (v, t) => { const u = tete(t); return e(t) > 0.05 ? evite(v, (u + k * W / 2) / 2, Math.abs(k * W / 2 - u) / 2 + 0.5) : Math.max(0, v * k) * 3; },
  };
}
// ['bouton', s, distance du trou, longueur du trou] : on roule dessus, les blocs du pont apparaissent (tronçon trou: 2)
function bouton({ s, a: [d, L], W, piste, maille, instances, pose, mat, ponts }) {
  const w = Math.min(W, piste.largeur(s + d + L / 2)), nu = Math.round(w / 1.3), ns = Math.round(L / 1.3), n = nu * ns, pont = { t: 'apparait', s: s + d + L / 2, hl: L / 2 + 0.3, hw: w / 2, u0: 0, A: 0, w: 0, ph: 0, u: 0, vu: 0, bas: false, mesh: new THREE.Object3D() };
  ponts.push(pont);
  pose(maille(fab([[boite(W - 0.6, 0.16, 1.9), '#8d93a6', [0, 0.02, 0], O, 1, METAL]]), mat), s, 0, 0);
  const b1 = maille(fab([[boite(W - 1.1, 0.34, 1.3), '#ff3b4e', [0, 0.17, 0], O, 1, PEINT], [boite(W - 1.5, 0.02, 0.24), BLANC, [0, 0.35, 0], O, 1, PEINT]]), mat);
  const im = instances(fab([[boite(L / ns - 0.06, 0.5, w / nu - 0.06), '#ffc928', [0, -0.26, 0], [0, PI / 2, 0], 1, PEINT], [boite(0.5, 0.03, 0.5), '#fff3b0', [0, 0, 0], O, 1, PEINT]]), mat, n);
  let x = -1, dit = 0;
  return {
    long: d + L, portee: 10,
    maj(J, dt) {
      if (x >= 0) {
        x += dt;
        const k = Math.floor(x / 0.06);
        if (k !== dit && k <= ns) { dit = k; J.son(() => J.tone({ type: 'square', freq: 420 + k * 60, dur: 0.05, vol: 0.09 })); }
        return;
      }
      if (J.libre && J.haut < 0.8 && Math.abs(J.b.s - s) < 1) { x = 0; pont.bas = true; J.dire('Clic !', 0.8); J.juice.shake(0.25); J.son(() => J.sfx.powerup()); }
    },
    dessine() {
      pose(b1, s, 0, x >= 0 ? -0.2 : 0.02);
      for (let i = 0; i < n; i++) { const r = (i / nu) | 0, f = x < 0 ? 0 : borne((x - r * 0.05) * 6), e = f * (1 + 0.35 * Math.sin(f * PI)); placer(im, i, piste, s + d + (r + 0.5) * (L / ns), ((i % nu) + 0.5) * (w / nu) - w / 2, 0.01, 0, 0, 0, Math.max(0.001, e)); }
    },
  };
}

// ---------- Dinosaures ----------
// ['boue', s, longueur, u, demi-largeur] : flaque qui ralentit
function boue({ s, a: [L = 7, u = 0, l = 2], maille, pose, mat }) {
  const o = maille(fab([
    [cyl(1, 1, 0.05, 30), '#4a3420', [0, 0.02, 0], O, [l, 1, L / 2], [0.12, 0, 0.1]], [cyl(1, 1, 0.05, 26), '#5d432a', [l * 0.12, 0.035, 0], O, [l * 0.72, 1, L * 0.34], [0.1, 0, 0.1]],
    ...[0, 1, 2, 3, 4, 5].map((i) => [boule(0.24 + (i % 3) * 0.08, 10), '#6a4d31', [Math.cos(i * 2.2) * l * 0.55, 0.03, Math.sin(i * 1.7) * L * 0.33], O, [1, 0.6, 1], [0.1, 0, 0]]),
  ]), mat, false);
  pose(o, s + L / 2, u, 0);
  let tb = 0;
  return {
    long: L,
    maj(J, dt) {
      const { b } = J, x = (b.s - s - L / 2) / (L / 2), y = (b.u - u) / l;
      if (!J.libre || !b.sol || x * x + y * y > 1) return;
      b.vs += (5 - b.vs) * Math.min(1, dt * 5); b.boost = 0; tb -= dt;
      if (tb <= 0) { tb = 0.22; J.gerbe(7, ['#4a3420', '#6a4d31'], [2, 5], 2); J.son(() => J.tone({ type: 'sine', freq: 130, to: 210, dur: 0.13, vol: 0.28 })); }
    },
    dessine(t) { o.scale.y = 1 + 0.25 * Math.sin(t * 3 + s); },
    cout: (v) => (Math.abs(v - u) < l + 0.3 ? 14 : 0),
  };
}
// ['queue', s, côté, vitesse, phase] : la queue d'un grand dinosaure assis au bord balaie la route
function queue({ s, a: [k = 1, w = 1.2, ph = 0], W, piste, ySol, maille, pose, mat }) {
  const u0 = k * (W / 2 + 2.6), L = 2.6 + W * 0.56, H = piste.y(s) - ySol + 1, V = '#7c8f4a', V2 = '#5f7038', cr = '#d8cda0';
  // le rocher et l'arrière du dinosaure
  pose(maille(fab([
    [bosseler(cyl(3.4, 4.6, H, 14, 5), 0.12, true), '#7b6a55', [k * 2.6, -H / 2 - 0.3, 0], O, 1, TERRE],
    [bosseler(new THREE.SphereGeometry(2.3, 22, 16), 0.03), (x, y) => (y < 1 ? cr : Math.sin(x * 4 + y * 3) > 0.7 ? V2 : V), [k * 2.6, 1.9, 0], O, [1.35, 1, 0.95], [0.8, 0, 0.3]],
    ...[-1, 1].flatMap((z) => [[boule(1, 14), V, [k * 2, 0.9, z * 1.7], O, [1.25, 1.1, 0.75], [0.8, 0, 0.3]], [cyl(0.5, 0.62, 1.1, 12), V2, [k * 1.4, 0.2, z * 1.9], O, 1, [0.8, 0, 0.3]]]),
    [cyl(0.55, 1.25, 5, 14), V, [k * 6, 3.7, 0], [0, 0, -k * 0.75], 1, [0.8, 0, 0.3]], [boule(0.95, 14), V, [k * 8, 5.9, 0], O, [1.35, 0.85, 0.85], [0.8, 0, 0.3]],
    ...[-1, 1].flatMap((z) => [[boule(0.2, 9), BLANC, [k * 7.7, 6.3, z * 0.66], O, 1, PEINT], [boule(0.11, 8), '#14122a', [k * 7.6, 6.33, z * 0.8], O, 1, PEINT]]),
  ]), mat), s, u0, 0);
  const n = 14, q = maille(fab(Array.from({ length: n }, (_, i) => { const f = i / (n - 1), r = 0.85 * (1 - f * 0.78); return [[boule(r, 12), i % 3 ? V : V2, [-f * L, 0.75 - f * 0.25, 0], O, [1.3, 0.95, 0.95], [0.8, 0, 0.3]], ...(i % 2 ? [[cone(0.2 * (1.3 - f), 0.45 * (1.3 - f), 6), cr, [-f * L, 0.75 - f * 0.25 + r * 0.95, 0], O, 1, [0.8, 0, 0.2]]] : [])]; }).flat()), mat);
  const angle = (t) => 1.15 * Math.sin(w * t + ph);
  return {
    maj(J, dt, t) {
      const a = angle(t), va = 1.15 * w * Math.cos(w * t + ph), { b } = J;
      if (!J.libre || J.haut > 1.1) return;
      // direction de la queue dans (s, u) ; la rotation du dessin va de +x vers l'avant
      const cu = -k * Math.cos(a), cs = -k * Math.sin(a), rs = b.s - s, ru = b.u - u0, x = borne(rs * cs + ru * cu, 0, L), ds = rs - cs * x, du = ru - cu * x, d = Math.hypot(ds, du), min = R + 0.62 * (1 - (x / L) * 0.6);
      if (d < min && d > 0.0001) { J.choc(ds / d, du / d, min - d, -k * Math.cos(a) * va * x * 0.6, k * Math.sin(a) * va * x * 0.6, 0.5, k); J.son(() => J.tone({ type: 'sine', freq: 180, to: 80, dur: 0.15, vol: 0.3 })); }
    },
    dessine(t) { pose(q, s, u0, 0); if (k < 0) q.rotation.y += PI; q.rotation.y += angle(t); },
    cout: (v) => Math.max(0, v * k + W * 0.27) * 14,
  };
}
// ['oeuf', s, u] : il éclot, et le bébé suit la boule jusqu'à l'arrivée
function oeuf({ s, a: [u = 0], maille, pose, piste, mat }) {
  const c = ['#8fcf5a', '#ff9a5a', '#5ac8e0'][Math.abs(Math.round(s)) % 3];
  const o = maille(fab([[boule(0.62, 18), (x, y, z) => (Math.sin(x * 9) * Math.sin(y * 8) * Math.cos(z * 9) > 0.3 ? c : '#fff3dc'), [0, 0.75, 0], O, [1, 1.3, 1], PEINT], [anneauTorus(0.62, 0.16, 18), '#8a6a40', [0, 0.1, 0], [PI / 2, 0, 0], 1, TERRE]]), mat);
  const bb = maille(fab([
    [boule(0.42, 14), c, [0, 0.55, 0], O, [0.9, 0.95, 1.25], PEINT], [boule(0.28, 12), '#fff3dc', [0, 0.45, -0.18], O, [0.85, 0.9, 1.2], PEINT], [boule(0.38, 14), c, [0, 1.12, -0.35], O, [1, 0.95, 1.1], PEINT], [boule(0.22, 10), c, [0, 1.02, -0.66], O, [1, 0.7, 1], PEINT],
    ...yeuxFins(1.2, 0.62, 0.17, 0.1).map(([g, h, p, r, e, m]) => [g, h, [p[0], p[1], -p[2]], r, e, m]), [cone(0.2, 0.75, 9), c, [0, 0.5, 0.72], [PI / 2, 0, 0], 1, PEINT],
    ...[-1, 1].flatMap((k) => [[cyl(0.11, 0.13, 0.36, 8), c, [k * 0.2, 0.16, 0], O, 1, PEINT], [boule(0.12, 7), c, [k * 0.3, 0.65, -0.4], O, [0.7, 0.7, 1.4], PEINT]]), [new THREE.SphereGeometry(0.42, 14, 6, 0, PI * 2, 0, PI / 2), '#fff3dc', [0, 1.32, -0.3], O, [1, 0.7, 1], PEINT],
  ]), mat);
  let rang = -1, x = s, y = u, saut = 0, cri = 3;
  return {
    long: 9999, portee: 6,
    maj(J, dt) {
      const { b } = J;
      if (rang < 0) {
        if (!J.libre || Math.abs(b.s - s) > 1.3 || Math.abs(b.u - u) > 1.5 || J.haut > 1.3) return;
        rang = J.game.bebes++; saut = 1;
        J.dire(rang ? `${rang + 1} bébés te suivent !` : 'Un bébé dino te suit !', 1.4);
        J.bonus(2);
        J.gerbe(20, ['#fff3dc', c], [2, 6], 4);
        J.son(() => { J.tone({ type: 'triangle', freq: 1200, to: 700, dur: 0.06, vol: 0.2 }); J.tone({ type: 'square', freq: 700, to: 1100, dur: 0.14, vol: 0.1, delay: 0.2 }); });
        return;
      }
      saut = Math.max(0, saut - dt * 2); cri -= dt;
      const but = b.s - 2.1 - rang * 1.3;
      x += (but - x) * Math.min(1, dt * 6); y += (b.u * 0.8 + (rang % 2 ? 0.9 : -0.9) - y) * Math.min(1, dt * 3);
      if (cri < 0) { cri = 4 + rang; J.son(() => J.tone({ type: 'square', freq: 800 + rang * 90, to: 1050, dur: 0.1, vol: 0.05 })); }
    },
    dessine(t) {
      o.visible = rang < 0; bb.visible = rang >= 0 && !(piste.boucleA(x) || piste.trous.some(([a, z]) => x > a && x < z));
      if (rang < 0) { pose(o, s, u, 0); o.rotation.z = Math.sin(t * 7 + s) * 0.08 * (Math.sin(t * 1.3 + s) > 0.3); } else { pose(bb, x, y, Math.abs(Math.sin(t * 11 + rang)) * 0.22 + saut * 1.2); bb.rotation.z = Math.sin(t * 11 + rang) * 0.12; }
    },
    cible: (b) => (rang < 0 && s - b.s > 0 && s - b.s < 9 ? u : null),
  };
}
// ['geyser', s, u, longueur du vol, hauteur] : la vapeur envoie la boule au loin
function geyser({ s, a: [u = 0, L = 24, h = 8], piste, maille, instances, pose, mat }) {
  pose(maille(fab([[anneauTorus(1.7, 0.5, 22), '#8a7862', [0, -0.02, 0], [PI / 2, 0, 0], [1, 1, 0.7], TERRE], [cyl(1.55, 1.55, 0.06, 24), '#7fe0e8', [0, 0.05, 0], O, 1, MOUILLE], ...[0, 1, 2, 3, 4, 5].map((i) => [caillou(0.34, 1), i % 2 ? '#e8c060' : '#9a8870', [Math.cos(i * 1.05) * 2, 0.05, Math.sin(i * 1.05) * 2], [i, 0, i], 1, TERRE])]), mat), s, u, 0);
  const n = 26, v = instances(fab([[boule(0.5, 9), BLANC, O, O, 1, PEINT]]), matClair(0.45, 0.35), n, false);
  let boum = 0;
  return {
    portee: 5,
    maj(J, dt) {
      const { b } = J;
      boum = Math.max(0, boum - dt);
      if (!J.libre || b.vol || Math.abs(b.s - s) > 1.2 || Math.abs(b.u - u) > 2.5 || J.haut > 1.5) return;
      boum = 1.6;
      J.dire('Pchhhh !', 1.1); J.juice.shake(0.6);
      J.son(() => { J.tone({ noise: true, freq: 500, to: 3200, dur: 0.9, vol: 0.4 }); J.tone({ type: 'sine', freq: 110, to: 420, dur: 0.7, vol: 0.3 }); });
      J.gerbe(40, [BLANC, '#bff3f6'], [4, 10], 8);
      const s0 = b.s, u0 = b.u, y0 = piste.y(s0), y1 = piste.y(s + L);
      J.porter({ T: 0.75 + L / 26, vs: 14, pos: (f, o) => { o.s = s0 + (s + L - s0) * f; o.u = u0 * (1 - f); o.y = y0 + (y1 - y0) * f + R + 4 * h * f * (1 - f); } });
    },
    dessine(t) { const F = boum > 0 ? 9 : 2.4; for (let i = 0; i < n; i++) { const f = modulo(i / n + t * (boum > 0 ? 1.6 : 0.5), 1); placer(v, i, piste, s + Math.sin(i * 4.1) * (0.3 + f), u + Math.cos(i * 2.7) * (0.3 + f), f * F, 0, 0, 0, (0.4 + f * 1.3) * (1 - f)); } },
    cible: (b) => (s - b.s > -1 && s - b.s < 18 ? u : null),
  };
}

// ---------- Aimants ----------
export const TROIS = [['#ff3b4e', 'rouge'], ['#22a8ff', 'bleue'], ['#ffd21f', 'jaune']];
// ['anneau', s, u, couleur (0 rouge, 1 bleu, 2 jaune)] : la boule prend sa couleur
function anneau({ s, a: [u = 0, k = 0], maille, pose, brille }) {
  const [hex, nom] = TROIS[k], o = maille(fab([[anneauTorus(1.45, 0.2), hex], ...Array.from({ length: 9 }, (_, i) => [boite(0.5, 0.5, 0.5), i % 3 ? hex : BLANC, [Math.cos(i * 0.698) * 1.45, Math.sin(i * 0.698) * 1.45, 0], [0, 0, i * 0.698]])]), brille);
  const halo = maille(fab([[new THREE.CircleGeometry(1.35, 30), hex]]), matLumiereSeule(0.35), false);
  let e = 0;
  return {
    portee: 5,
    maj(J, dt) {
      e = Math.max(0, e - dt * 2);
      if (!J.libre || Math.abs(J.b.s - s) > 0.7 || Math.abs(J.b.u - u) > 1.55 || J.haut > 2.4 || e > 0) return;
      e = 1;
      if (J.game.couleur === k) return;
      J.game.couleur = k; J.teinte(hex);
      J.dire(`Boule ${nom} !`, 1);
      J.gerbe(26, [hex, BLANC], [2, 6], 3);
      J.son(() => [0, 4, 7].forEach((n, i) => J.tone({ type: 'triangle', freq: 440 * 2 ** ((n + k * 2) / 12), dur: 0.1, vol: 0.22, delay: i * 0.06 })));
    },
    dessine(t) { pose(o, s, u, 1.5); o.rotation.z = t * 0.8; o.scale.setScalar(1 + e * 0.25); pose(halo, s, u, 1.5); },
    cible: (b) => (s - b.s > 0 && s - b.s < 13 ? u : null),
  };
}
// ['portes', s, [couleurs de gauche à droite]] : seule la porte de la couleur de la boule s'ouvre
function portes({ s, a: [L], W, maille, pose, mat }) {
  const n = L.length, l = W / n;
  pose(maille(fab([[boite(W + 0.7, 0.4, 0.6), '#eef3f8', [0, 3.3, 0], O, 1, PEINT], ...Array.from({ length: n + 1 }, (_, i) => [boite(0.3, 3.4, 0.6), '#eef3f8', [-W / 2 + i * l, 1.6, 0], O, 1, PEINT]), ...L.map((k, i) => [boule(0.42, 14), TROIS[k][0], [-W / 2 + (i + 0.5) * l, 3.85, 0], O, 1, PEINT])]), mat), s, 0, 0);
  const P = L.map((k, i) => ({ k, u: -W / 2 + (i + 0.5) * l, e: 0, ouvre: false, mesh: maille(fab([[boite(l - 0.34, 3, 0.18), TROIS[k][0], [0, 1.55, 0], O, 1, VERRE], [boite(l - 0.34, 0.14, 0.26), BLANC, [0, 1.55, 0], O, 1, PEINT], [boite(0.14, 3, 0.26), BLANC, [0, 1.55, 0], O, 1, PEINT]]), matClair(0.72, 0.1)) }));
  let dit = 0;
  return {
    maj(J, dt) {
      const { b, game } = J;
      dit -= dt;
      for (const p of P) if (p.ouvre) p.e = Math.min(1, p.e + dt * 5);
      if (!J.libre || b.s < s - R - 0.35 || b.s > s + 0.5) return;
      const p = P[borne(Math.floor((b.u + W / 2) / l), 0, n - 1)];
      if (p.ouvre) return;
      if (game.couleur === null || p.k === game.couleur) {
        p.ouvre = true;
        J.dire('Bonne couleur !', 0.9); J.gerbe(24, [TROIS[p.k][0], BLANC], [2, 7], 3); J.bonus(1);
        J.son(() => { J.tone({ type: 'triangle', freq: 660, dur: 0.09, vol: 0.25 }); J.tone({ type: 'triangle', freq: 990, dur: 0.2, vol: 0.25, delay: 0.08 }); });
        return;
      }
      J.choc(-1, 0, b.s - (s - R - 0.35), 0, 0, 0.55, b.u);
      const but = P.reduce((a, x) => (x.k === game.couleur && Math.abs(x.u - b.u) < Math.abs(a - b.u) ? x.u : a), 1e3);
      if (but < 1e3 && J.aide) { b.esquive = Math.sign(but - b.u); b.esquiveT = 0.6; }
      if (dit <= 0) { dit = 1.6; J.dire(`Cherche la porte ${['rouge', 'bleue', 'jaune'][game.couleur]} !`, 1.4); J.son(() => J.tone({ type: 'square', freq: 200, to: 140, dur: 0.22, vol: 0.14 })); }
    },
    dessine() { for (const p of P) { pose(p.mesh, s, p.u, p.e * 3.1); p.mesh.scale.y = Math.max(0.01, 1 - p.e); } },
    remise() { for (const p of P) { p.ouvre = false; p.e = 0; } },
    cible: (b, t, game) => { if (s - b.s < -0.5 || s - b.s > 17) return null; const p = P.find((x) => game.couleur === null || x.k === game.couleur); return p ? p.u : null; },
    vmax: (b) => (s - b.s > 0 && s - b.s < 16 ? 11 : 99),
  };
}

export const MONDES_B = { trounoir, portail, flotte, plante, bouton, boue, queue, oeuf, geyser, anneau, portes };
