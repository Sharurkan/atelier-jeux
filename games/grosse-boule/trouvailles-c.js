// Trouvailles des mondes 9 à 12 : briques, cubes, super-héros, concert.
import { THREE } from '@kit/three.js';
import { createRng } from '@kit/index.js';
import { fab, boite, cyl, cone, boule } from './objets.js';
import { PEINT, METAL, VERRE } from './modeles.js';
import { BPS } from './matieres.js';
import { R, PI, O, borne, doux, modulo, chocBoite, evite, matClair, matLumiereSeule, placer } from './chocs.js';

const BLANC = '#ffffff', NOIR = '#1b1a26', VIVES = ['#e23b32', '#f7c325', '#2f7fd8', '#3fae49', '#f28a2b'], NEON = ['#ff3fa4', '#35e6ff', '#ffd83a', '#9a5bff'];

// ---------- Briques ----------
// ['dominos', s, nombre, côté, écart] : une rangée de dominos géants tombe en cascade sur la moitié de la route
function dominos({ s, a: [n = 6, k = 1, e = 3], W, piste, instances, mat }) {
  const H = W / 2 + 0.7, u0 = k * (W / 2 + 0.55), im = instances(fab([
    [boite(0.6, H, 1.8), BLANC, [0, H / 2, 0], O, 1, PEINT], [boite(0.64, 0.1, 1.5), NOIR, [0, H / 2, 0], O, 1, PEINT],
    ...[[0.25, -0.4], [0.25, 0.4], [0.75, -0.4], [0.75, 0.4], [0.75, 0]].map(([y, z]) => [cyl(0.19, 0.19, 0.68, 12), NOIR, [0, H * y, z], [0, 0, PI / 2], 1, PEINT]),
  ]), mat, n), teinte = new THREE.Color();
  for (let i = 0; i < n; i++) im.setColorAt(i, teinte.set(VIVES[i % 5]).lerp(new THREE.Color(BLANC), 0.35));
  let x = -1;
  const chute = (i) => { const t = x - i * 0.15; return t <= 0 ? 0 : Math.min(PI / 2, 5.5 * t * t); };
  return {
    long: n * e, portee: 16,
    maj(J, dt) {
      const { b } = J;
      if (x < 0) { if (J.libre && b.s > s - 9 && b.s < s + 3) { x = 0; J.dire('Attention, les dominos !', 1.2); } else return; }
      for (let i = 0; i < n; i++) {
        const a = chute(i);
        if (a >= PI / 2 && x - i * 0.15 - dt < Math.sqrt(PI / 11)) { J.juice.shake(0.18); J.son(() => J.tone({ type: 'triangle', freq: 260 - i * 12, to: 90, dur: 0.12, vol: 0.4 })); J.gerbeEn(s + i * e, k, 0.2, 5, [BLANC, VIVES[i % 5]]); }
        // il ne gêne que pendant sa chute et juste après
        if (a > 0.75 && x - i * 0.15 < 1.5) chocBoite(J, s + i * e, k * (W / 4 + 0.15), 0.9, W / 4 - 0.1, 0.4, 0.9);
      }
      x += dt;
    },
    dessine() { for (let i = 0; i < n; i++) { const a = x < 0 ? 0 : chute(i), f = x < 0 ? 0 : borne((x - i * 0.15 - 1.5) * 3); placer(im, i, piste, s + i * e, u0, 0, 0, 0, k * a, Math.max(0.001, 1 - f)); } },
    remise() { x = -1; },
    cout: (v) => Math.max(0, v * k + 1) * 12,
  };
}
// ['catapulte', s, longueur, hauteur] : la cuillère géante lance la boule
function catapulte({ s, a: [L = 30, h = 9], W, piste, maille, pose, mat }) {
  pose(maille(fab([[boite(4.4, 0.7, 5), '#8d949f', [0, 0, -1.6], O, 1, PEINT], ...[-1, 1].flatMap((k) => [[boite(0.6, 3, 1), '#e23b32', [k * 1.9, 1.5, -2.4], O, 1, PEINT], [boite(0.62, 0.7, 2.6), '#f7c325', [k * 1.9, 0.6, -1.4], O, 1, PEINT]]), [cyl(0.25, 0.25, 4.4, 12), '#8d949f', [0, 2.7, -2.4], [0, 0, PI / 2], 1, METAL], [boite(3.4, 0.5, 0.5), '#2f7fd8', [0, 3.3, -2.4], O, 1, PEINT], ...[-1, 0, 1].map((x) => [cyl(0.3, 0.3, 0.18, 12), '#2f7fd8', [x, 3.62, -2.4], O, 1, PEINT])]), mat), s, 0, 0);
  const bras = maille(fab([[boite(0.6, 0.5, 4.6), '#f7c325', [0, 0, 2.2], O, 1, PEINT], [cyl(1.35, 1.1, 0.4, 20), '#e23b32', [0, 0.05, 4.1], O, 1, PEINT], [new THREE.TorusGeometry(1.25, 0.18, 8, 24), '#e23b32', [0, 0.28, 4.1], [PI / 2, 0, 0], 1, PEINT], ...[0.6, 1.6, 2.6].map((z) => [cyl(0.2, 0.2, 0.14, 10), '#f7c325', [0, 0.32, z], O, 1, PEINT])]), mat);
  bras.rotation.order = 'YXZ';
  let a = 0;
  return {
    long: L, portee: 7,
    maj(J, dt) {
      const { b } = J;
      a = Math.max(0, a - dt * 0.9);
      if (!J.libre || b.vol || b.s < s - 0.3 || b.s > s + 2.5) return;
      const s0 = b.s, u0 = b.u, y0 = piste.y(s), y1 = piste.y(s + L);
      let parti = 0;
      J.dire('Prêt...', 0.6); J.son(() => J.tone({ type: 'square', freq: 110, to: 240, dur: 0.55, vol: 0.09 }));
      J.porter({ T: 1.5 + L / 28, vs: 14, pos: (f, o) => {
        const d = 0.3;
        if (f < d) { const k = doux(f / 0.12); o.s = s0 + (s + 0.6 - s0) * k; o.u = u0 * (1 - k); o.y = y0 + R + 0.35 * k; return; }
        if (!parti) { parti = 1; a = 1; J.dire('Tchac !', 1); J.juice.shake(0.6); J.gerbe(30, VIVES, [3, 8], 5); J.son(() => { J.sfx.explode(); J.sfx.jump(); }); }
        const x = (f - d) / (1 - d); o.s = s + 0.6 + (L + 0.6) * x; o.u = 0; o.y = y0 + (y1 - y0) * x + R + 0.35 * (1 - x) + 4 * h * x * (1 - x);
      } });
    },
    dessine() { pose(bras, s + 2.4 + 0, 0, 2.5); bras.rotation.x = 0.52 - 1.9 * doux(a * 1.6) * (a > 0); },
    cible: (b) => (s - b.s > -1 && s - b.s < 14 ? 0 : null),
  };
}
// ['pontbriques', s, longueur, [[distance avant le trou, u], ...]] : chaque brique ramassée construit un bout du pont (tronçon trou: 1)
function pontbriques({ s, a: [L = 9, B], W, piste, barrieres, maille, pose, mat, brille, ponts }) {
  const n = B.length, l = L / n, w = Math.min(W, 4.4), brique = (c, x, z) => fab([[boite(x, 0.7, z), c, [0, 0, 0], O, 1, PEINT], ...[-1, 1].flatMap((i) => [-1, 1].map((j) => [cyl(z * 0.16, z * 0.16, 0.18, 12), c, [i * x * 0.25, 0.42, j * z * 0.25], O, 1, PEINT]))]);
  const T = B.map(([d, u], i) => {
    const p = barrieres ? null : { t: 'apparait', s: s + (i + 0.5) * l, hl: l / 2 + 0.05, hw: w / 2, u0: 0, A: 0, w: 0, ph: 0, u: 0, vu: 0, bas: false, mesh: new THREE.Object3D() };
    if (p) ponts.push(p);
    return { s: s - d, u, pris: 0, p, a: maille(brique(VIVES[i % 5], 1.5, 0.9), brille), b: p && maille(fab([[boite(w, 0.5, l - 0.04), VIVES[i % 5], [0, -0.26, 0], O, 1, PEINT], ...[-1.5, -0.5, 0.5, 1.5].map((x) => [cyl(0.3, 0.3, 0.14, 12), VIVES[i % 5], [x, 0.05, 0], O, 1, PEINT])]), mat), s1: s + (i + 0.5) * l };
  });
  return {
    long: L, portee: 75,
    maj(J, dt) {
      for (const o of T) {
        if (o.pris) { o.pris = Math.min(1, o.pris + dt * 1.8); continue; }
        if (!J.libre || Math.abs(J.b.s - o.s) > 1.4 || Math.abs(J.b.u - o.u) > 1.5 || J.haut > 1.5) continue;
        o.pris = 0.01; if (o.p) o.p.bas = true;
        const k = T.filter((x) => x.pris).length;
        J.dire(k === n ? 'Pont terminé !' : `Brique ${k} / ${n}`, 1); J.bonus(1);
        J.son(() => J.tone({ type: 'square', freq: 330 + k * 110, to: 500 + k * 110, dur: 0.1, vol: 0.14 }));
        J.gerbe(12, VIVES, [2, 5], 3);
      }
    },
    dessine(t) {
      for (const o of T) {
        const f = doux(o.pris);
        o.a.visible = !o.pris || (o.pris < 1 && !!o.p);
        pose(o.a, o.s + (o.s1 - o.s) * f, o.u * (1 - f), 0.95 + Math.sin(t * 3 + o.s) * 0.12 + 4 * 4 * f * (1 - f)); o.a.rotation.y += t * 1.6;
        if (o.b) { o.b.visible = o.pris >= 0.9; pose(o.b, o.s1, 0, 0); }
      }
    },
    vmax: (b) => (s - b.s > 0 && s - b.s < 60 ? 13 : 99),
    cible: (b) => { for (const o of T) if (!o.pris && o.s - b.s > -0.5 && o.s - b.s < 13) return o.u; return null; },
  };
}

// ---------- Cubes ----------
// ['pistons', s, nombre, côté, vitesse, phase] : des blocs sortent du mur l'un après l'autre et poussent la boule
function pistons({ s, a: [n = 5, k = 1, w = 1.7, ph = 0], W, piste, instances, mat }) {
  const L = W * 0.52, pas = 2.5, u0 = k * (W / 2 + 0.2);
  const tete = instances(fab([[boite(0.6, 1.7, 2.1), '#b98d55', [0, 0.85, 0], O, 1, PEINT], ...[-0.55, 0.55].map((z) => [boite(0.64, 1.72, 0.2), '#7a5533', [0, 0.85, z], O, 1, PEINT]), [boite(L, 0.5, 0.5), '#a3a7ad', [(k * L) / 2, 0.85, 0], O, 1, METAL]]), mat, n);
  const socle = instances(fab([[boite(1.5, 2, 2.2), '#868a90', [k * 0.95, 0.9, 0], O, 1, PEINT], [boite(1.52, 0.3, 2.24), '#5d6168', [k * 0.95, 0.2, 0], O, 1, PEINT], [boite(0.5, 0.5, 0.2), '#e23b32', [k * 0.95, 1.4, 1.1], O, 1, PEINT]]), mat, n);
  for (let i = 0; i < n; i++) placer(socle, i, piste, s + i * pas, u0, 0);
  const e = (i, t) => { const p = modulo((w * t) / (2 * PI) + ph - i * 0.13, 1); return p < 0.1 ? doux(p / 0.1) : p < 0.3 ? 1 : p < 0.55 ? 1 - doux((p - 0.3) / 0.25) : 0; };
  let bruit = 0;
  return {
    long: n * pas,
    maj(J, dt, t) {
      const { b } = J;
      bruit -= dt;
      for (let i = 0; i < n; i++) {
        const x = e(i, t), av = u0 - k * (0.3 + x * L);
        if (x < 0.03 || !J.libre || J.haut > 1.6 || Math.abs(b.s - s - i * pas) > 1.05 + R * 0.6 || (b.u - av) * k < -R) continue;
        b.u = av - k * R; b.vu = -k * 6.5 * (x > e(i, t - 0.05) ? 1 : 0.2);
        if (bruit <= 0) { bruit = 0.4; J.juice.shake(0.3); J.dire('Poussé !', 0.7); J.gerbe(8, ['#b98d55', BLANC]); J.son(() => J.tone({ type: 'square', freq: 150, to: 70, dur: 0.12, vol: 0.2 })); }
      }
    },
    dessine(t) { for (let i = 0; i < n; i++) placer(tete, i, piste, s + i * pas, u0 - k * e(i, t) * L, 0.02); },
    cout: (v) => Math.max(0, v * k + 0.6) * 10,
  };
}
// ['explosif', s, distance] : on roule sur le détonateur, une étincelle court jusqu'au mur de caisses, et BOUM
function explosif({ s, a: [d = 26], W, piste, maille, instances, pose, mat, brille }) {
  const c = 1.32, nu = Math.max(3, Math.round(W / c)), n = nu * 3, l = W / nu, r = createRng(Math.round(s) + 5), V = Array.from({ length: n }, () => [r.range(-6, 6), r.range(5, 13), r.range(4, 14), r.range(-8, 8)]);
  pose(maille(fab([[boite(W - 0.8, 0.14, 1.7), '#5d6168', [0, 0.02, 0], O, 1, PEINT], ...Array.from({ length: 6 }, (_, i) => [boite((W - 0.8) / 6, 0.02, 0.3), i % 2 ? NOIR : '#ffd23a', [-W / 2 + 0.4 + ((i + 0.5) * (W - 0.8)) / 6, 0.1, 0.65], O, 1, PEINT])]), mat), s, 0, 0);
  const touche = maille(fab([[boite(2.2, 0.36, 0.9), '#e23b32', [0, 0.2, -0.1], O, 1, PEINT]]), mat);
  const meche = instances(fab([[boite(0.16, 0.05, 0.6), '#3a3a3a', [0, 0.02, 0], O, 1, PEINT]]), mat, Math.floor(d), false);
  for (let i = 0; i < Math.floor(d); i++) placer(meche, i, piste, s + 1 + i, Math.sin(i * 0.9) * 0.5, 0.02, 0, Math.cos(i * 0.9) * -0.4);
  const caisses = instances(fab([[boite(l - 0.05, 1.25, 1.25), '#c8452f', [0, 0, 0], O, 1, PEINT], [boite(l - 0.02, 0.4, 1.28), '#f3ead2', [0, 0, 0], O, 1, PEINT], ...[-0.3, 0, 0.3].map((x) => [boite(0.12, 0.24, 1.32), NOIR, [x, 0, 0], O, 1, PEINT])]), mat, n);
  const feu = maille(fab([[boule(0.28, 8), '#fff3b0'], [cone(0.2, 0.7, 6), '#ff8a3c', [0, 0.3, 0]]]), brille, false);
  let x = -1, z = 0;
  return {
    long: d, portee: 10,
    maj(J, dt) {
      const { b } = J;
      if (x < 0) {
        if (J.libre && J.haut < 1 && Math.abs(b.s - s) < 1.1) { x = 0; J.dire('Psssst...', 1); J.son(() => { J.tone({ type: 'square', freq: 200, to: 120, dur: 0.1, vol: 0.2 }); J.tone({ noise: true, freq: 4200, dur: 1, vol: 0.12 }); }); }
      } else if (x < d) {
        x += 24 * dt;
        J.gerbeEn(s + x, Math.sin(x * 0.9) * 0.5, 0.2, 2, ['#ffd23a', '#ff8a3c']);
        if (x >= d) { J.dire('BOUM !', 1.1); J.juice.shake(1); J.juice.flash('#fff2c0', 0.35, 0.5); J.son(() => J.sfx.explode()); J.gerbeEn(s + d, 0, 1, 70, ['#ffd23a', '#ff8a3c', '#e23b32', BLANC], [4, 13], 7); }
      } else z += dt;
      if ((x < d) && b.s > s + d - R - 0.7 && b.s < s + d + 2 && J.libre) {
        J.choc(-1, 0, b.s - (s + d - R - 0.7), 0, 0, 0.3, b.u);
        if (x < 0) x = 0; // sécurité : le mur saute quand même
      }
    },
    dessine(t) {
      pose(touche, s, 0, x >= 0 ? -0.16 : 0.03);
      feu.visible = x >= 0 && x < d;
      if (feu.visible) { pose(feu, s + x, Math.sin(x * 0.9) * 0.5, 0.25); feu.scale.setScalar(1 + 0.3 * Math.sin(t * 40)); }
      if (z < 1.6) for (let i = 0; i < n; i++) { const [a, h, f, w] = V[i], k = z; placer(caisses, i, piste, s + d + f * k, ((i % nu) + 0.5) * l - W / 2 + a * k, 0.63 + ((i / nu) | 0) * 1.26 + h * k - 13 * k * k, w * k, w * k * 0.6, 0, Math.max(0.001, 1 - k / 1.6)); } else caisses.visible = false;
    },
    vmax: (b) => (x < d && s + d - b.s > 0 && b.s > s ? 14 : 99),
  };
}

// ---------- Super-héros ----------
// ['drone', s, longueur, amplitude, vitesse, phase] : son projecteur cherche la boule ; repérée, elle reçoit un filet
function drone({ s, a: [L = 14, A = 2.6, w = 1.2, ph = 0], piste, maille, pose, mat, brille }) {
  const d = maille(fab([
    [boule(0.75, 18), '#3a4066', O, O, [1.2, 0.62, 1.2], METAL], [boule(0.34, 14), '#ff3148', [0, -0.12, 0.72], O, 1, PEINT], [boule(0.16, 10), BLANC, [0, -0.08, 1.02], O, 1, PEINT],
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, z]) => [[cyl(0.08, 0.08, 1.4, 7), '#8d97b5', [x * 0.85, 0.1, z * 0.85], [PI / 2, 0, x * z * -0.78], 1, METAL], [new THREE.TorusGeometry(0.55, 0.07, 7, 20), '#ffd83a', [x * 1.3, 0.2, z * 1.3], [PI / 2, 0, 0], 1, PEINT]]),
  ]), mat);
  const cone0 = maille(fab([[new THREE.CylinderGeometry(0.25, 1.75, 5.2, 28, 1, true), '#ffe98a', [0, -2.6, 0]]]), matLumiereSeule(0.24), false);
  const rond = maille(fab([[cyl(1.75, 1.75, 0.02, 32), '#ffe98a', [0, 0.05, 0]], [new THREE.TorusGeometry(1.75, 0.07, 6, 36), '#ff3148', [0, 0.07, 0], [PI / 2, 0, 0]]]), matLumiereSeule(0.55), false);
  const filet = maille(fab([...[0, 1, 2, 3].map((i) => [new THREE.TorusGeometry(0.85, 0.035, 5, 22), BLANC, O, [0, i * 0.785, 0]]), ...[-0.5, 0, 0.5].map((y) => [new THREE.TorusGeometry(0.85 * Math.sqrt(1 - y * y), 0.035, 5, 22), BLANC, [0, y * 0.85, 0], [PI / 2, 0, 0]])]), brille, false);
  const ps = (t) => s + L / 2 + (L / 2) * Math.sin(w * 0.61 * t + ph), pu = (t) => A * Math.sin(w * t + ph * 1.7);
  let vu = 0, pris = 0, repos = 0;
  return {
    long: L,
    maj(J, dt, t) {
      const { b } = J;
      repos -= dt;
      if (pris > 0) { pris -= dt; b.vs = Math.min(b.vs, 4.5); b.boost = 0; if (pris <= 0) { J.gerbe(14, [BLANC, '#8d97b5']); J.son(() => J.sfx.jump()); } }
      const dedans = J.libre && repos <= 0 && Math.hypot(b.s - ps(t), b.u - pu(t)) < 1.75 && J.haut < 3;
      vu = dedans ? vu + dt : Math.max(0, vu - dt);
      if (vu < 0.13) return;
      vu = 0; repos = 3.2; pris = 1.1;
      J.dire('Repéré !', 1); J.juice.shake(0.35); J.juice.flash('#ff3148', 0.25, 0.4);
      J.son(() => { J.tone({ type: 'square', freq: 880, dur: 0.1, vol: 0.14 }); J.tone({ type: 'square', freq: 660, dur: 0.14, vol: 0.14, delay: 0.12 }); });
    },
    dessine(t, sb, pos) {
      const x = ps(t), u = pu(t), h = 5.4 + Math.sin(t * 3) * 0.12;
      pose(d, x, u, h); d.rotation.z = -Math.cos(w * t + ph * 1.7) * 0.25; pose(cone0, x, u, h - 0.1); pose(rond, x, u, 0);
      filet.visible = pris > 0;
      if (pris > 0) filet.position.copy(pos);
    },
    cout: (v, t) => { const e = Math.abs(v - pu(t)); return e < 2.6 ? (2.6 - e) * 9 : 0; },
  };
}
// ['metro', s, longueur] : la boule roule sur le toit d'un métro aérien (tronçon trou: 2)
function metro({ s, a: [L], W, piste, maille, pose, mat, ponts }) {
  const w = W / 2 - 0.15, V = [0, 1, 2].map((i) => maille(fab([
    [boite(W, 2.7, 6.6), '#d7dcec', [0, -1.6, 0], O, 1, METAL], [boite(W + 0.06, 0.5, 6.6), i % 2 ? '#2f62ff' : '#ff3148', [0, -2.3, 0], O, 1, PEINT], [boite(W - 0.1, 0.16, 6.5), '#7d86a8', [0, -0.12, 0], O, 1, METAL],
    ...[-1, 1].flatMap((k) => [...[-2.2, 0, 2.2].map((z) => [boite(0.1, 0.95, 1.4), '#ffe98a', [k * (W / 2 + 0.02), -1.25, z], O, 1, VERRE]), [boite(0.16, 0.18, 6.4), i % 2 ? '#2f62ff' : '#ff3148', [k * (W / 2 - 0.1), 0.02, 0], O, 1, PEINT]]),
    ...(i === 0 ? [[boite(W - 0.8, 1.1, 0.1), '#8fe0ff', [0, -1.2, -3.33], O, 1, VERRE], ...[-1, 1].map((k) => [boule(0.28, 10), '#fff6c0', [k * 1.4, -2.3, -3.35], O, 1, PEINT])] : []),
  ]), mat));
  // le viaduc
  const m = Math.ceil(L / 5), P = new THREE.Vector3(), rails = [];
  for (let i = 0; i <= m; i++) { const x = Math.min(s + L, s + i * 5); piste.pos(x, 0, 0, P); const a = -piste.cap(x); for (const k of [-1.1, 1.1]) rails.push([boite(0.3, 0.35, 5.3), '#8d97b5', [P.x + Math.cos(-a) * k, P.y - 3.3, P.z + Math.sin(-a) * k], [0, a, 0], 1, METAL]); rails.push([boite(3.4, 0.35, 0.5), '#4a4f6e', [P.x, P.y - 3.6, P.z], [0, a, 0], 1, METAL]); if (i % 3 === 1) rails.push([boite(0.8, 26, 0.8), '#39406b', [P.x, P.y - 16.5, P.z], [0, a, 0], 1, METAL]); }
  maille(fab(rails), mat);
  ponts.push({ t: 'metro', bas: true, s: s + L / 2, hl: L / 2, hw: w, u0: 0, A: 0, w: 0, ph: 0, u: 0, vu: 0, mesh: new THREE.Object3D() });
  let bruit = 0;
  return {
    long: L, portee: 5,
    maj(J, dt) {
      const { b } = J;
      if (!J.libre || b.s < s + 0.2 || b.s > s + L) { if (b.metro && b.s > s + L) b.metro = 0; return; }
      if (!b.metro) { b.metro = 1; J.dire('En voiture !', 1.3); J.son(() => { J.tone({ type: 'triangle', freq: 660, dur: 0.2, vol: 0.25 }); J.tone({ type: 'triangle', freq: 520, dur: 0.35, vol: 0.25, delay: 0.2 }); }); }
      b.vs += (24 - b.vs) * Math.min(1, dt * 2.2); b.boost = 0;
      if (J.aide && Math.abs(b.u) > w - R) { b.u = Math.sign(b.u) * (w - R); b.vu *= -0.3; }
      bruit += b.vs * dt;
      if (bruit > 7) { bruit = 0; J.son(() => { J.tone({ type: 'square', freq: 130, to: 80, dur: 0.05, vol: 0.09 }); J.tone({ type: 'square', freq: 120, to: 70, dur: 0.05, vol: 0.07, delay: 0.09 }); }); }
    },
    dessine(t, sb) { const x = borne(sb, s + 10, s + L - 7); V.forEach((o, i) => { const y = x + 3.4 - i * 6.8; pose(o, y, 0, Math.sin(t * 23 + i) * 0.02); }); },
    cible: (b) => (b.s > s - 5 && b.s < s + L ? (piste.courbure(b.s) ? 0 : null) : null),
  };
}

// ---------- Concert ----------
// ['laser', s, phase] : rayons en travers, allumés deux temps sur quatre, en rythme
function laser({ s, a: [ph = 0, c = 0], W, maille, pose, mat }) {
  const x = W / 2 + 0.6, hex = NEON[c % 4];
  pose(maille(fab([-1, 1].flatMap((k) => [[boite(0.6, 2.5, 0.6), '#241b40', [k * x, 1, 0], O, 1, METAL], [boite(0.7, 0.2, 0.7), hex, [k * x, 2.3, 0], O, 1, PEINT], ...[0.6, 1.5].map((y) => [boule(0.2, 10), hex, [k * (x - 0.3), y, 0], O, 1, PEINT])])), mat), s, 0, 0);
  const f = maille(fab([0.6, 1.5].flatMap((y) => [[cyl(0.06, 0.06, x * 2, 8), BLANC, [0, y, 0], [0, 0, PI / 2]], [cyl(0.2, 0.2, x * 2, 10), hex, [0, y, 0], [0, 0, PI / 2]]])), matLumiereSeule(0.8), false);
  const g = maille(fab([[boite(x * 2, 0.02, 1.1), hex, [0, 0.05, 0]]]), matLumiereSeule(0.3), false);
  const p = (t) => modulo((t * BPS) / 4 + ph, 1), oui = (t) => p(t) < 0.5;
  let avant = false;
  return {
    portee: 9,
    maj(J, dt, t) {
      const on = oui(t), { b } = J;
      if (on && !avant) J.son(() => J.tone({ type: 'sawtooth', freq: 880, to: 440, dur: 0.12, vol: 0.05 }));
      avant = on;
      if (!on || !J.libre || J.haut > 1.7 || Math.abs(b.s - s) > R + 0.1) return;
      const k = b.s < s + 0.2 ? -1 : 1;
      J.choc(k, 0, R + 0.1 - Math.abs(b.s - s), 0, 0, 0.6, b.u);
      if (k < 0) { b.vs = Math.min(b.vs, -5); J.dire('Bzzzt !', 0.8); J.juice.flash(hex, 0.2, 0.3); J.son(() => J.tone({ type: 'sawtooth', freq: 140, to: 90, dur: 0.25, vol: 0.2 })); }
    },
    dessine(t) { const on = oui(t), q = p(t); f.visible = on; g.visible = on || q > 0.85; pose(f, s, 0, 0); f.scale.y = 1; pose(g, s, 0, 0); },
    // le pilote ralentit pour arriver quand c'est éteint
    vmax: (b, t) => { const d = s - b.s - R; if (d < 0 || d > 13) return 99; for (const v of [16, 12, 9, 6.5, 4.5]) { const a = t + d / v; if (!oui(a - 0.12) && !oui(a + 0.16)) return v; } return 2.5; },
  };
}
// ['demon', s, u, phase] : un petit démon saute d'un côté à l'autre en rythme ; roule dessus pour le chasser
function demon({ s, a: [u0 = 0, ph = 0], W, maille, pose, mat, formes }) {
  const o = maille(formes.mob, mat), l = W * 0.27;
  // un bond tous les deux temps
  const ou = (t) => { const x = (t * BPS) / 2 + ph, i = Math.floor(x), f = doux((x - i) * 2.4), V = (k) => [0, 1, 0, -1][modulo(k, 4)] * l + u0; return [V(i) + (V(i + 1) - V(i)) * f, Math.sin(PI * f) * 1.1]; };
  let fin = 0;
  return {
    maj(J, dt, t) {
      if (fin) { fin += dt; return; }
      const [u, h] = ou(t);
      if (!J.libre || Math.hypot(J.b.s - s, J.b.u - u) > 1.65 || Math.abs(J.haut - h) > 1.7) return;
      fin = 0.01;
      J.game.demons++;
      J.dire(J.game.demons > 1 ? `${J.game.demons} démons chassés !` : 'Démon chassé !', 1.1);
      J.bonus(2); J.juice.shake(0.35); J.juice.hitstop(0.04);
      J.gerbe(44, [...NEON, BLANC], [3, 9], 5);
      J.son(() => { J.sfx.coin(); J.tone({ type: 'sawtooth', freq: 500, to: 90, dur: 0.35, vol: 0.12 }); });
    },
    dessine(t) { const [u, h] = ou(t); pose(o, s, u, h + fin * 5); o.visible = fin < 0.5; o.rotation.y += fin * 25; o.scale.setScalar(Math.max(0.01, 1.15 - fin * 2.2)); },
    cible: (b, t) => (!fin && s - b.s > -1 && s - b.s < 10 ? ou(t + Math.max(0, s - b.s) / Math.max(6, b.vs))[0] : null),
  };
}
// ['platine', s, rayon, vitesse] : un disque géant tourne et entraîne la boule
function platine({ s, a: [r = 6, w = 0.9], maille, pose, mat, brille }) {
  const o = maille(fab([[cyl(r, r, 0.12, 56), '#14101f', [0, 0.02, 0], O, 1, [0.25, 0.2, 0]], ...Array.from({ length: 7 }, (_, i) => [new THREE.TorusGeometry(r * (0.42 + i * 0.08), 0.03, 5, 60), i % 2 ? '#2c2540' : '#3a3158', [0, 0.09, 0], [PI / 2, 0, 0], 1, METAL])]), mat, false);
  const c = maille(fab([[cyl(r * 0.33, r * 0.33, 0.04, 36), NEON[0], [0, 0.1, 0]], [cyl(r * 0.05, r * 0.05, 0.05, 14), BLANC, [0, 0.12, 0]], ...[0, 1, 2, 3].map((i) => [boite(r * 0.58, 0.02, 0.26), NEON[(i % 3) + 1], [Math.cos(i * 1.571) * r * 0.66, 0.1, -Math.sin(i * 1.571) * r * 0.66], [0, i * 1.571, 0]]), [boule(0.22, 9), NEON[2], [r * 0.22, 0.12, 0]]]), brille, false);
  let dit = 0;
  return {
    portee: r + 3,
    maj(J, dt) {
      const { b } = J, ds = b.s - s, du = b.u;
      if (!J.libre || !b.sol || Math.hypot(ds, du) > r) return;
      // le disque tourne : il emporte la boule avec lui
      b.s += w * du * dt; b.u -= w * ds * dt;
      if (!dit) { dit = 1; J.dire('Ça tourne !', 1); J.son(() => { J.tone({ type: 'sawtooth', freq: 300, to: 700, dur: 0.12, vol: 0.1 }); J.tone({ type: 'sawtooth', freq: 700, to: 250, dur: 0.16, vol: 0.1, delay: 0.13 }); }); }
    },
    dessine(t) { pose(o, s, 0, 0); pose(c, s, 0, 0); c.rotation.y -= -w * t; },
  };
}
// ['confettis', s, u] : canon à confettis, la boule fait un grand bond
function confettis({ s, a: [u = 0], maille, pose, mat, brille }) {
  pose(maille(fab([-1, 1].flatMap((k) => [[cyl(0.62, 0.42, 1.7, 16), NEON[k > 0 ? 0 : 1], [k * 2, 0.95, 0], [-0.4, 0, k * 0.35], 1, PEINT], [new THREE.TorusGeometry(0.62, 0.1, 7, 20), '#ffd83a', [k * 2.27, 1.7, -0.33], [PI / 2 - 0.4, 0, k * 0.35, 'ZXY'], 1, PEINT], [cyl(0.55, 0.7, 0.4, 14), '#241b40', [k * 1.9, 0.12, 0.1], O, 1, METAL]])), mat), s, u, 0);
  const o = maille(fab([[cyl(1.5, 1.6, 0.14, 30), '#241b40', [0, 0.05, 0]], [cyl(1.3, 1.3, 0.16, 30), NEON[2], [0, 0.07, 0]], ...[0, 1, 2, 3, 4].map((i) => [cone(0.34, 0.95, 4), NEON[0], [Math.sin(i * 1.257) * 0.5, 0.17, Math.cos(i * 1.257) * 0.5], [PI / 2, i * 1.257, 0, 'YXZ'], [1, 1, 0.1]])]), brille, false);
  let k = 0;
  return {
    portee: 5,
    maj(J, dt) {
      const { b } = J;
      k = Math.max(0, k - dt * 2);
      if (!J.libre || k > 0 || J.haut > 0.5 || Math.hypot(b.s - s, b.u - u) > 1.9) return;
      k = 1; b.vy = 13.5; b.sol = false; b.vs = Math.max(b.vs, 14);
      J.dire('Confettis !', 1); J.juice.shake(0.4); J.juice.punch(J.game, 'squash', 0.4);
      J.gerbe(90, [...NEON, BLANC], [4, 12], 9);
      J.son(() => { J.sfx.explode(); J.sfx.powerup(); });
    },
    dessine() { pose(o, s, u, 0); o.scale.setScalar(1 + k * 0.2); },
    cible: (b) => (s - b.s > 0 && s - b.s < 16 ? u : null),
  };
}

export const MONDES_C = { dominos, catapulte, pontbriques, pistons, explosif, drone, metro, laser, demon, platine, confettis };
