// Trouvailles des mondes 1 à 4 : jardin, plage, chantier, banquise.
import { THREE } from '@kit/three.js';
import { fab, boite, cyl, cone, boule, caillou, bosseler } from './objets.js';
import { PEINT, METAL, TERRE, NEIGE, MOUILLE, yeuxFins } from './modeles.js';
import { R, PI, O, borne, doux, modulo, chocBoite, chocRond, evite, matClair, placer } from './chocs.js';

const BLANC = '#ffffff', NOIR = '#2b2438';

// ---------- Jardin ----------
// ['taupe', s, u, vitesse, phase] : une taupe qui sort de son trou, puis rentre
function taupe({ s, a: [u, w = 1.6, ph = 0], maille, pose, mat }) {
  const corps = maille(fab([
    [boule(0.72, 18), '#5a4436', [0, 0.55, 0], O, [1, 1.25, 0.95], PEINT], [boule(0.42, 14), '#8d6e58', [0, 0.35, 0.42], O, [1, 1.1, 0.6], PEINT],
    [cone(0.2, 0.42, 12), '#e88a97', [0, 0.92, 0.78], [PI / 2, 0, 0], 1, PEINT], [boule(0.13, 10), '#ff6f86', [0, 0.92, 1], O, 1, PEINT],
    ...yeuxFins(1.12, 0.52, 0.24, 0.13), [boite(0.2, 0.2, 0.06), BLANC, [0, 0.66, 0.72], O, 1, PEINT],
    ...[-1, 1].flatMap((k) => [[boule(0.24, 10), '#e88a97', [k * 0.66, 0.42, 0.42], O, [1, 0.6, 1.1], PEINT], ...[-1, 0, 1].map((i) => [cone(0.05, 0.2, 6), BLANC, [k * 0.66 + i * 0.12, 0.4, 0.68], [PI / 2, 0, 0], 1, PEINT])]),
    [cyl(0.5, 0.52, 0.16, 18), '#ffcf3a', [0, 1.4, -0.03], O, 1, PEINT], [boule(0.45, 14), '#ffcf3a', [0, 1.42, -0.03], O, [1, 0.6, 1], PEINT], // petit casque
  ]), mat);
  pose(maille(fab([
    [new THREE.TorusGeometry(0.98, 0.3, 9, 22), '#6d4a2e', [0, 0.02, 0], [PI / 2, 0, 0], [1, 1, 0.8], TERRE], [cyl(0.95, 0.95, 0.05, 20), '#2a1c12', [0, 0.02, 0], O, 1, TERRE],
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => [caillou(0.17 + (i % 3) * 0.05, 1), i % 2 ? '#7d5636' : '#5d3f27', [Math.cos(i * 0.9) * 1.2, 0.08, Math.sin(i * 0.9) * 1.2], [i, i, 0], 1, TERRE]),
  ]), mat), s, u, 0);
  const sorti = (t) => doux(borne(Math.sin(w * t + ph) * 1.7 + 0.35));
  let avant = 0;
  return {
    maj(J, dt, t) {
      const h = sorti(t);
      if (h > 0.3 && avant <= 0.3) { J.son(() => J.tone({ type: 'sine', freq: 280, to: 560, dur: 0.12, vol: 0.16 })); }
      avant = h;
      if (h > 0.35 && chocRond(J, s, u, 0.75)) J.son(() => J.tone({ type: 'square', freq: 620, to: 310, dur: 0.16, vol: 0.12 }));
    },
    dessine(t) { const h = sorti(t); pose(corps, s, u, -0.1); corps.scale.set(0.8 + 0.2 * h, Math.max(0.01, h), 0.8 + 0.2 * h); corps.rotation.z = Math.sin(t * 5 + ph) * 0.1; corps.rotation.y += Math.sin(t * 2.3 + ph) * 0.4; },
    cout: (v, t) => (sorti(t) > 0.15 ? evite(v, u, 0.8) : 4 * (Math.abs(v - u) < 1.4)),
  };
}
// ['jet', s, côté, vitesse, phase] : un arroseur au bord ; son jet pousse la boule de l'autre côté
function jet({ s, a: [k = 1, w = 1.1, ph = 0], W, piste, maille, instances, pose, mat }) {
  const u0 = k * (W / 2 + 0.9), n = 46;
  pose(maille(fab([
    [cyl(0.5, 0.6, 0.3, 14), '#2f7fd8', [0, -0.05, 0], O, 1, PEINT], [cyl(0.13, 0.13, 0.9, 10), '#c9ced6', [0, 0.4, 0], O, 1, METAL], [boule(0.26, 12), '#ff6f3a', [0, 0.92, 0], O, 1, PEINT],
    [cyl(0.1, 0.15, 0.55, 10), '#ff6f3a', [-k * 0.3, 1.05, 0], [0, 0, k * 0.95], 1, PEINT], [boite(1.4, 0.18, 0.4), '#8a5c36', [-k * 0.3, -0.25, 0], O, 1, TERRE],
  ]), mat), s, u0, 0);
  const eau = instances(fab([[boule(0.17, 7), '#bfeaff', O, O, 1, MOUILLE]]), matClair(0.75, 0.12), n, false);
  const force = (t) => borne(Math.sin(w * t + ph) * 3);
  return {
    maj(J, dt, t) {
      const f = force(t);
      if (f > 0 && J.libre && J.haut < 2 && Math.abs(J.b.s - s) < 1.7) { J.b.vu -= k * 34 * f * dt; if (!J.b.mouille) { J.b.mouille = 1; J.dire('Pschiiit !', 0.9); J.son(() => J.tone({ noise: true, freq: 2600, to: 1200, dur: 0.4, vol: 0.25 })); J.gerbe(14, ['#bfeaff', '#ffffff']); } } else if (Math.abs(J.b.s - s) > 2) J.b.mouille = 0;
    },
    dessine(t) {
      const f = force(t);
      for (let i = 0; i < n; i++) {
        const x = modulo(i / n + t * 0.9, 1), e = Math.sin(i * 12.9) * 0.9 * x;
        placer(eau, i, piste, s + e, u0 - k * x * (W + 1.6), 1.1 + 5.2 * x * (1 - x) - x * 1.1, 0, 0, 0, Math.max(0.001, f * (0.7 + 0.8 * x)));
      }
    },
    cout: (v, t) => (force(t) > 0 ? Math.max(0, 1.4 - v * k) * 5 : 0),
  };
}

// ---------- Plage ----------
// ['vague', s, longueur, sens, vitesse, phase] : une vague traverse la route et emporte la boule
function vague({ s, a: [L = 7, k = 1, w = 0.9, ph = 0], W, maille, pose }) {
  const n = Math.round(L / 0.8), T = (2 * PI) / w, eau = maille(fab([
    [new THREE.CylinderGeometry(1, 1.35, L, 18, 1, false, 0, PI * 2), (x, y) => (y > 0.75 ? '#dff8ff' : y > 0.3 ? '#58c9dc' : '#1b93b0'), O, [PI / 2, 0, 0], [1, 1, 0.95], MOUILLE],
    ...Array.from({ length: n }, (_, i) => [boule(0.42 + 0.14 * Math.sin(i * 2.7), 10), BLANC, [k * (0.35 + 0.2 * Math.sin(i * 1.9)), 0.92, -L / 2 + 0.4 + i * 0.8], O, [1.1, 0.7, 1], NEIGE]),
  ]), matClair(0.88, 0.05), false);
  // f : 0 à 1 pendant le passage, sinon hors de la route
  const f = (t) => modulo(t + ph, T) / (T * 0.5), pos = (x) => k * (-W / 2 - 2 + x * (W + 4));
  let avant = 2;
  return {
    long: L, portee: 14,
    maj(J, dt, t) {
      const x = f(t);
      if (x < avant && x < 0.5) J.son(() => J.tone({ noise: true, freq: 500, to: 1700, dur: 1.2, vol: 0.14, attack: 0.3 }));
      avant = x;
      if (x < 1 && J.libre && J.haut < 1.1 && J.b.s > s && J.b.s < s + L && Math.abs(J.b.u - pos(x)) < 1.5) {
        J.b.vu += (k * 7 - J.b.vu) * Math.min(1, dt * 7); J.b.vs *= 1 - dt * 0.8;
        if (!J.b.mouille) { J.b.mouille = 1; J.dire('Splash !', 0.9); J.gerbe(24, ['#dff8ff', '#58c9dc'], [3, 7], 4); }
      } else J.b.mouille = 0;
    },
    dessine(t) { const x = f(t); eau.visible = x < 1; if (x < 1) { pose(eau, s + L / 2, pos(x), -0.35); eau.scale.set(1.25, 0.3 + 1.7 * Math.sin(PI * x), 1); eau.rotation.z = 0; } },
    cout: (v, t) => { const x = f(t); return x < 1 ? Math.max(0, 1.5 + v * k) * 4 : 0; },
  };
}
// ['tentacule', s, côté, vitesse, phase] : se lève, puis tape la moitié de la route
function tentacule({ s, a: [k = 1, w = 1.3, ph = 0], W, maille, pose, mat }) {
  const L = W / 2 + 1.6, n = 13, o = maille(fab(Array.from({ length: n }, (_, i) => {
    const f = i / (n - 1), r = 0.62 * (1 - f * 0.68);
    return [[boule(r, 13), i % 2 ? '#d8456f' : '#e65c83', [-f * L, 0.1 + Math.sin(f * 5) * 0.12, 0], O, [1.35, 1, 1], PEINT], ...[-1, 1].map((z) => [cyl(r * 0.3, r * 0.36, 0.1, 9), '#ffd3dd', [-f * L, 0.1 - r * 0.8, z * r * 0.45], O, 1, PEINT])];
  }).flat()), mat);
  o.rotation.order = 'YXZ';
  // 0 = levé, 1 = à plat
  const bas = (t) => { const p = modulo((w * t) / (2 * PI) + ph, 1); return p < 0.5 ? 0 : p < 0.57 ? ((p - 0.5) / 0.07) ** 2 : p < 0.76 ? 1 : 1 - doux((p - 0.76) / 0.16); };
  const u0 = k * (W / 2 + 1.3), hu = L / 2, uc = u0 - k * (L / 2 + 0.2);
  let avant = 0;
  return {
    maj(J, dt, t) {
      const x = bas(t);
      if (x === 1 && avant < 1) { J.juice.shake(0.2); J.son(() => J.tone({ type: 'sine', freq: 160, to: 55, dur: 0.2, vol: 0.45 })); J.gerbeEn(s, uc, 0.2, 14, ['#dff8ff', '#58c9dc']); }
      avant = x;
      if (x > 0.7) chocBoite(J, s, uc, 0.4, hu, 0.5, 0.9);
    },
    dessine(t) { const x = bas(t); pose(o, s, u0, 0.3); if (k < 0) o.rotation.y += PI; o.rotation.z = -(1 - x) * (1.25 + Math.sin(t * 2 + s) * 0.1); o.rotation.x = (1 - x) * Math.sin(t * 1.7 + s) * 0.15; },
    cout: (v) => evite(v, uc, hu),
  };
}
// ['meduse', s, u, saut] : trampoline ; renvoie la boule `saut` mètres plus loin
function meduse({ s, a: [u = 0, d = 9], maille, pose }) {
  const o = maille(fab([
    [new THREE.SphereGeometry(1.75, 24, 12, 0, PI * 2, 0, PI / 2), (x, y) => (y > 0.75 ? '#ffd2ee' : '#ff8fd0'), [0, -0.35, 0], O, [1, 0.62, 1], MOUILLE],
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [boule(0.3, 9), '#ffb6e2', [Math.cos(i * 0.785) * 1.55, -0.35, Math.sin(i * 0.785) * 1.55], O, 1, MOUILLE]),
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => [0, 1, 2, 3].map((j) => [boule(0.17 - j * 0.02, 7), '#c98bff', [Math.cos(i * 1.05) * 0.95 + Math.sin(j * 1.8 + i) * 0.15, -0.6 - j * 0.38, Math.sin(i * 1.05) * 0.95], O, [1, 1.7, 1], MOUILLE])),
    ...yeuxFins(0.28, 1.35, 0.42, 0.2),
  ]), matClair(0.9, 0.12), false);
  let k = 0;
  return {
    portee: 6,
    maj(J, dt) {
      k = Math.max(0, k - dt * 2.5);
      const { b } = J;
      if (!J.libre || b.vy > 0.5 || J.haut > 0.35 || J.haut < -0.95 || Math.abs(b.s - s) > 2.1 || Math.abs(b.u - u) > 2.3) return;
      b.vs = borne(b.vs, 12, 16); b.sol = false; b.boost = 0;
      b.vy = Math.max(6, (J.gravite * (s + d - b.s)) / (2 * b.vs)); b.y = J.P.y(b.s) + R;
      k = 1;
      J.juice.punch(J.game, 'squash', 0.4);
      J.son(() => J.tone({ type: 'sine', freq: 240, to: 700, dur: 0.24, vol: 0.4 }));
      J.gerbe(12, ['#ffb6e2', BLANC], [2, 5], 3);
    },
    dessine(t) { pose(o, s, u, Math.sin(t * 2 + s) * 0.08 - k * 0.35); const e = k * Math.sin(k * 14) * 0.25; o.scale.set(1 - e, 1 + e, 1 - e); },
    cible: (b) => (b.s < s + 0.5 && s - b.s < 11 ? u : null),
    vmax: (b) => (s - b.s < 14 ? 15 : 99),
  };
}

// ---------- Chantier ----------
// ['tapis', s, longueur, vitesse avant, vitesse de côté] : tapis roulant
function tapis({ s, a: [L = 14, vs = -6, vu = 0], W, piste, maille, instances, pose, mat, brille }) {
  const w = W - 0.7, n = vu ? Math.round(w / 1.5) * Math.round(L / 2.6) : Math.round(L / 1.9), rang = Math.round(L / 2.6), col = Math.round(w / 1.5);
  pose(maille(fab([
    [boite(w, 0.1, L), '#3a3d46', [0, 0.02, 0], O, 1, [0.9, 0, 0.2]], ...Array.from({ length: Math.round(L / 0.8) }, (_, i) => [boite(w, 0.02, 0.08), '#4c505c', [0, 0.08, -L / 2 + 0.4 + i * 0.8], O, 1, [0.9, 0, 0]]),
    ...[-1, 1].map((k) => [boite(0.22, 0.24, L), '#ffcf33', [k * (w / 2 + 0.02), 0.06, 0], O, 1, METAL]), ...[-1, 1].map((k) => [cyl(0.2, 0.2, w, 12), '#a9aeb8', [0, -0.02, (k * L) / 2], [0, 0, PI / 2], 1, METAL]),
  ]), mat), s + L / 2, 0, 0);
  const fl = instances(fab([-1, 1].map((k) => [boite(vu ? 0.62 : 1.5, 0.03, vu ? 0.2 : 0.34), vs > 0 ? '#5fe07a' : '#ffcf33', [k * (vu ? 0.22 : 0.56), 0, 0], [0, k * -0.7, 0], 1, PEINT])), brille, n, false);
  const a = vu ? (vu > 0 ? -PI / 2 : PI / 2) : vs > 0 ? 0 : PI;
  let dit = 0;
  return {
    long: L,
    maj(J, dt) {
      const { b } = J;
      if (!J.libre || !b.sol || b.s < s || b.s > s + L || Math.abs(b.u) > w / 2 + 0.3) return;
      b.s += vs * dt; b.u += vu * dt;
      if (!dit) { dit = 1; J.dire(vu ? 'Ça glisse sur le côté !' : vs > 0 ? 'En avant !' : 'À contresens !', 1.1); }
    },
    dessine(t) {
      for (let i = 0; i < n; i++) {
        if (vu) placer(fl, i, piste, s + 1.3 + ((i / col) | 0) * (L / rang), modulo((i % col) * (w / col) + vu * t, w) - w / 2, 0.1, 0, a);
        else placer(fl, i, piste, s + modulo(i * (L / n) + vs * t, L), 0, 0.1, 0, a);
      }
    },
    cible: (b) => (vu && b.s > s - 6 && b.s < s + L ? -Math.sign(vu) * 1.6 : null),
  };
}
// ['grue', s, longueur] : un aimant de grue soulève la boule et la pose de l'autre côté du trou (tronçon trou: 2)
function grue({ s, a: [L], W, piste, maille, pose, mat }) {
  const H = 9.5, l = W / 2 + 1.6, J0 = '#ffb81f';
  for (const z of [s - 1.5, s + L + 1.5]) pose(maille(fab([
    ...[-1, 1].flatMap((k) => [[boite(0.6, H + 3, 0.6), J0, [k * l, H / 2 - 1.5, 0], O, 1, METAL], ...[0, 1, 2, 3, 4].map((i) => [boite(0.66, 0.5, 0.66), '#2b2b33', [k * l, i * 2.1, 0], O, 1, METAL])]),
    [boite(l * 2 + 1, 0.8, 0.8), J0, [0, H, 0], O, 1, METAL],
  ]), mat), z, 0, 0);
  pose(maille(fab([-1, 1].flatMap((k) => [[boite(0.35, 0.5, L + 4), J0, [k * 1.1, H + 0.5, 0], O, 1, METAL], ...Array.from({ length: Math.round(L / 2) }, (_, i) => [boite(0.2, 0.2, 2.2), '#c98a12', [k * 1.1, H + 0.1, -L / 2 + 1 + i * 2], [i % 2 ? 0.4 : -0.4, 0, 0], 1, METAL])])), mat), s + L / 2, 0, piste.y(s) - piste.y(s + L / 2));
  const chariot = maille(fab([[boite(3, 0.7, 1.6), '#e2452f', [0, 0, 0], O, 1, METAL], ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [cyl(0.28, 0.28, 0.3, 12), '#2b2b33', [x * 1.1, 0.35, z * 0.6], [0, 0, PI / 2], 1, METAL]))]), mat);
  const cable = maille(fab([[cyl(0.07, 0.07, 1, 6), '#2b2b33', [0, -0.5, 0], O, 1, METAL]]), mat);
  const aimant = maille(fab([[cyl(1.35, 1.35, 0.5, 24), '#e2452f', [0, 0.35, 0], O, 1, PEINT], [cyl(1.36, 1.36, 0.2, 24), '#dfe4ea', [0, 0.05, 0], O, 1, METAL], [cone(0.7, 0.7, 14), '#ffcf33', [0, 0.95, 0], O, 1, PEINT]]), mat);
  let x = 0, h = 4.6, y0 = piste.y(s), actif = 0;
  return {
    long: L, portee: 8,
    maj(J) {
      const { b } = J;
      if (J.libre && b.s > s - 1.2 && b.s < s + 2 && !b.vol) {
        actif = 1;
        J.dire('Clac ! Accroche-toi !', 1.3);
        J.son(() => { J.tone({ type: 'square', freq: 90, to: 60, dur: 0.14, vol: 0.3 }); J.tone({ type: 'sawtooth', freq: 70, to: 120, dur: 2, vol: 0.05, delay: 0.2 }); });
        const s0 = b.s, u0 = b.u, y1 = piste.y(s + L);
        J.porter({ T: 2 + L / 13, vs: 11, pos: (f, o) => {
          const k = doux((f - 0.2) / 0.62), mt = doux(f / 0.22) * (1 - doux((f - 0.8) / 0.2));
          o.s = s0 + (s + L + 1.2 - s0) * k; o.u = u0 * (1 - doux(f / 0.2)); o.y = y0 + (y1 - y0) * k + R + mt * 4.2;
          x = o.s - s; h = o.y - y0 + R;
        }, fin: () => { actif = 0; } });
      }
    },
    dessine(t) {
      if (!actif) { x += (0 - x) * 0.05; h += (1.9 + Math.sin(t * 1.5) * 0.15 - h) * 0.05; }
      const dy = y0 - piste.y(s + x), z = Math.sin(t * 1.3) * (actif ? 0 : 0.12);
      pose(chariot, s + x, 0, H + 0.7 + dy); pose(cable, s + x, 0, H + 0.4 + dy); cable.scale.y = Math.max(0.1, H - h - 0.6); pose(aimant, s + x, z, h + dy);
    },
    remise() { actif = 0; },
  };
}
// ['monte', s, longueur] : monte-charge ; le tronçon (trou: 2, rise) donne la hauteur
function monte({ s, a: [L], W, piste, maille, pose, mat }) {
  const y0 = piste.y(s), y1 = piste.y(s + L), H = y1 - y0, l = W / 2 + 0.5;
  pose(maille(fab([-1, 1].flatMap((k) => [-1, 1].flatMap((z) => [[boite(0.35, H + 9, 0.35), '#ffb81f', [k * l, H / 2 - 1, (z * L) / 2], O, 1, METAL], ...Array.from({ length: Math.round((H + 6) / 1.5) }, (_, i) => [boite(0.14, 1.9, 0.14), '#c98a12', [k * l, -3 + i * 1.5, 0], [i % 2 ? 1.2 : -1.2, 0, 0], [1, L / 2, 1], METAL])])).concat([[boite(l * 2 + 0.6, 0.6, L + 0.6), '#e2452f', [0, H + 4.2, 0], O, 1, METAL]])), mat), s + L / 2, 0, y0 - piste.y(s + L / 2));
  const plateau = maille(fab([[boite(W - 0.5, 0.4, L - 0.15), '#8d93a6', [0, -0.21, 0], O, 1, METAL], ...[-1, 1].map((k) => [boite(0.2, 1, L - 0.3), '#ffcf33', [k * (W / 2 - 0.35), 0.4, 0], O, 1, METAL]), ...[0, 1, 2, 3, 4, 5].map((i) => [boite(0.6, 0.02, 0.6), i % 2 ? '#2b2b33' : '#ffcf33', [-1.5 + i * 0.6, 0.01, L / 2 - 0.5], O, 1, PEINT])]), mat);
  let y = y0, actif = 0;
  return {
    long: L, portee: 8,
    maj(J) {
      const { b } = J;
      if (J.libre && b.s > s + 0.3 && b.s < s + L && !b.vol) {
        actif = 1;
        J.dire('On monte !', 1.2);
        J.son(() => J.tone({ type: 'sawtooth', freq: 80, to: 190, dur: 0.6 + H * 0.12, vol: 0.07 }));
        const s0 = b.s, u0 = b.u;
        J.porter({ T: 1 + H * 0.13, vs: 9, pos: (f, o) => {
          const k = doux((f - 0.14) / 0.68);
          o.s = s0 + (s + L / 2 - s0) * doux(f / 0.16) + (L / 2 + 1) * doux((f - 0.84) / 0.16); o.u = u0; y = y0 + H * k; o.y = y + R;
        }, fin: () => { actif = 0; J.son(() => J.tone({ type: 'triangle', freq: 880, dur: 0.25, vol: 0.25 })); } });
      }
    },
    dessine(t, sb) { if (!actif && sb < s + 1) y = y0; pose(plateau, s + L / 2, 0, y - piste.y(s + L / 2)); },
    remise() { actif = 0; y = y0; },
  };
}

// ---------- Banquise ----------
// ['avalanche', s, longueur, vitesse] : une boule de neige géante part derrière la boule et grossit
function avalanche({ s, a: [L = 120, v = 13.5], piste, maille, pose, mat }) {
  const o = maille(bosseler(fab([[new THREE.IcosahedronGeometry(1, 4), (x, y, z) => (Math.sin(x * 9) * Math.sin(y * 8 + 1) * Math.sin(z * 9) > 0.32 ? '#c4e2f2' : '#ffffff'), O, O, 1, NEIGE]]), 0.07), mat);
  let actif = 0, x = 0, r = 1, tb = 0;
  return {
    long: L, portee: 30,
    maj(J, dt) {
      const { b } = J;
      if (!actif && b.s > s && b.s < s + 25) { actif = 1; x = s - 13; J.dire('Vite, elle arrive !', 1.6); J.juice.shake(0.5); J.son(() => J.tone({ noise: true, freq: 120, to: 260, dur: 2.5, vol: 0.4 })); }
      if (actif !== 1) return;
      const f = (x - s) / L;
      r = 1.5 + 1.6 * borne(f + 0.1); x = Math.max(x + v * (0.9 + 0.2 * borne(f)) * dt, Math.min(b.s - 10.5, s + L)); // elle ne se laisse jamais distancer
      tb += dt;
      if (tb > 0.35) { tb = 0; const d = b.s - x; if (d < 26) { J.juice.shake(0.12); J.son(() => J.tone({ noise: true, freq: 130, to: 70, dur: 0.4, vol: 0.4 * (1 - d / 30) })); } J.gerbeEn(x, 0, 0.3, 6, ['#ffffff', '#c4e2f2']); }
      if (x > s + L) { actif = 2; J.gerbeEn(x, 0, 1, 60, ['#ffffff', '#c4e2f2'], [4, 10], 6); J.dire('Ouf !', 1); J.son(() => J.sfx.explode()); return; }
      if (J.libre && b.s - x < r + 0.2 && b.s > x - 1) {
        J.gerbe(40, ['#ffffff', '#c4e2f2'], [4, 9], 5);
        J.juice.shake(0.7);
        J.dire('Plouf, dans la neige !', 1.2);
        if (J.aide) { b.vs = 23; b.boost = 0.6; } else { actif = 0; J.tomber(); }
      }
    },
    dessine() { o.visible = actif === 1; if (actif === 1) { pose(o, x, 0, r - 0.15); o.scale.setScalar(r); o.rotation.order = 'YXZ'; o.rotation.x = -x / r; } },
    remise() { actif = 0; },
    poursuit: () => actif === 1,
    vmax: () => 99,
  };
}
// ['blizzard', s, longueur, force (signe = sens), vitesse, phase] : rafales de vent de côté
function blizzard({ s, a: [L = 40, f = 6, w = 1, ph = 0], W, piste, instances }) {
  const n = 70, im = instances(fab([[boite(1.5, 0.05, 0.05), BLANC, O, O, 1, NEIGE]]), matClair(0.75, 0.5), n, false), k = Math.sign(f);
  const g = (t) => borne(Math.sin(w * t + ph) * 1.6);
  let avant = 0;
  return {
    long: L,
    maj(J, dt, t) {
      const x = g(t), { b } = J;
      if (b.s < s || b.s > s + L || !J.libre) return;
      if (x > 0 && avant === 0) J.son(() => J.tone({ noise: true, freq: 500, to: 1500, dur: 1.8, vol: 0.22, attack: 0.5 }));
      avant = x;
      b.vu += f * x * dt;
    },
    dessine(t, sb) {
      const x = g(t);
      im.visible = x > 0.02 && sb > s - 40;
      if (im.visible) for (let i = 0; i < n; i++) placer(im, i, piste, s + modulo(i * 7.31, L), k * (modulo(i * 3.7 + t * 17 * (0.8 + (i % 5) * 0.1), W + 14) - W / 2 - 7), 0.4 + modulo(i * 1.37, 4), 0, 0, Math.sin(i + t * 3) * 0.12, x);
    },
    cible: (b, t) => (b.s > s - 3 && b.s < s + L ? -k * 1.5 * g(t) : null),
  };
}
// ['pingouins', s, vitesse (signe = sens), phase, nombre] : une file qui traverse, avec un trou pour passer
function pingouins({ s, a: [v = 2, ph = 0, n = 4], W, piste, instances, mat }) {
  const im = instances(fab([
    [boule(0.42, 16), '#26304a', [0, 0.62, 0], O, [1, 1.45, 0.95], PEINT], [boule(0.36, 14), '#ffffff', [0, 0.56, 0.14], O, [0.9, 1.35, 0.9], PEINT], [boule(0.33, 14), '#26304a', [0, 1.28, 0], O, 1, PEINT],
    ...yeuxFins(1.34, 0.24, 0.13, 0.075), [cone(0.1, 0.28, 8), '#ff9a2e', [0, 1.22, 0.4], [PI / 2, 0, 0], 1, PEINT],
    ...[-1, 1].flatMap((k) => [[boule(0.17, 8), '#ff9a2e', [k * 0.18, 0.05, 0.12], O, [1, 0.4, 1.5], PEINT], [boule(0.2, 9), '#26304a', [k * 0.45, 0.7, 0], [0, 0, k * 0.4], [0.35, 1.5, 0.8], PEINT]]),
    [new THREE.TorusGeometry(0.29, 0.09, 7, 16), '#e23b4f', [0, 1.02, 0], [PI / 2, 0, 0], 1, PEINT],
  ]), mat, n);
  const k = Math.sign(v), long = W + 7, pos = (i, t) => k * (modulo(t * Math.abs(v) + ph - i * 1.25, long) - long / 2);
  let cri = 0;
  return {
    maj(J, dt, t) {
      cri -= dt;
      for (let i = 0; i < n; i++) { const u = pos(i, t); if (Math.abs(u) < W / 2 && chocRond(J, s, u, 0.45, v, 0.35) && cri <= 0) { cri = 0.6; J.son(() => J.tone({ type: 'square', freq: 520, to: 760, dur: 0.12, vol: 0.12 })); } }
    },
    dessine(t) { for (let i = 0; i < n; i++) { const u = pos(i, t), e = borne((W / 2 + 0.3 - Math.abs(u)) * 2.5, 0.001); placer(im, i, piste, s, u, Math.abs(Math.sin(t * 8 + i)) * 0.07, 0, k * 1.1, Math.sin(t * 8 + i) * 0.16, e); } },
    cout: (v0, t) => { let c = 0; for (let i = 0; i < n; i++) { const e = Math.abs(v0 - pos(i, t)); if (e < 1.7) c += (1.7 - e) * 30; } return c; },
  };
}

export const MONDES_A = { taupe, jet, vague, tentacule, meduse, tapis, grue, monte, avalanche, blizzard, pingouins };
