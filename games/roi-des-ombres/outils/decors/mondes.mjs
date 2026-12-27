// Composition de chaque monde. Unité : 100 pixels du jeu. x fait le tour en 10,8 ; y = 0 au pied du plan.
let g = 1; const graine = (n) => { g = n; }; const r = (a = 0, b = 1) => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a); };
const L = 10.8;
// roche(x, hauteur, largeur, finesse du sommet, profondeur)
const R = (x, h, w, f, z = 0) => [[x, -0.6, z, r(1, 90)], [w, h + 0.6, w * r(0.7, 1), f]];
const semis = (n, h, w, f, z = [-1, 1]) => Array.from({ length: n }, (_, i) => R(((i + r(0.15, 0.85)) * L) / n, r(...h), r(...w), r(...f), r(...z)));
// autres formes : F(genre, x, y, z, largeur, hauteur, profondeur, p1, p2)
const F = (g, x, y, z, w, h, d, a = 0, b = 0) => [[x, y, z, r(1, 90)], [w, h, d, 0], [g, a, b, 0]];
const rang = (n, f) => Array.from({ length: n }, (_, i) => f(((i + r(0.2, 0.8)) * L) / n, i));
const cailloux = (n, z0, z1, t = [0.06, 0.14]) => Array.from({ length: n }, () => { const w = r(...t); const a = R(r(0, L), w, w, 0.5, r(z0, z1)); a[0][1] = -0.08; a[1][1] = w + 0.09; return a; });
const devant = (c) => ({ haut: 90, roches: [R(1.2, 0.5, 0.9, 0.4), R(2.1, 0.3, 0.6, 0.4), R(6.6, 0.45, 1.1, 0.35), R(7.6, 0.26, 0.6, 0.4)], coul: { Cs: c, Cb: c, Cl: c, Ck: c, Cn: c }, brume: 0, bh: 0.3, ech: 2, fissure: 9, trv: 0.2 });
export const MONDES = {
  braise() {
    graine(41);
    return {
      ciel: { C0: '#1c0a20', C1: '#e8683a', Ca: '#ffd98a', Cc: '#a83e3c', Co: '#4a1a30', astre: [402, 122, 50] },
      plans: [
        { haut: 300, y: 372, roches: [...semis(13, [0.6, 1.5], [0.55, 1.05], [0.02, 0.12]), R(2.9, 2.75, 1.9, 0.03, -1), R(3.9, 1.9, 1.2, 0.04, -0.6), R(8.2, 2.3, 1.6, 0.04, -1), R(7.3, 1.7, 1, 0.05, -0.6)], coul: { Cs: '#a8443c', Cb: '#e8683a', Cl: '#ffa040', Ck: '#ffc07a', Cn: '#e8743f' }, brume: 0.45, bh: 1.6, ech: 1.7, opt: { lave: 1 }, fissure: 0.74, trv: 0.2 },
        { haut: 330, y: 386, roches: [...semis(11, [0.4, 1.1], [0.4, 0.75], [0.25, 0.6]), R(0.9, 2.5, 0.75, 0.32), R(1.55, 1.75, 0.6, 0.35, 0.3), R(0.3, 1.5, 0.6, 0.3, 0.2), R(6.2, 2.0, 0.8, 0.3), R(6.95, 1.4, 0.6, 0.35, 0.4), R(9.6, 2.7, 0.7, 0.28), R(9.05, 1.6, 0.55, 0.3, 0.3)], coul: { Cs: '#74293a', Cb: '#c8483a', Cl: '#ff8a2c', Ck: '#ffa860', Cn: '#c04c36' }, brume: 0.14, bh: 1.1, ech: 1.9, opt: { lave: 1 }, fissure: 0.52, trv: 0.45 },
        { haut: 190, y: 398, roches: semis(17, [0.08, 0.62], [0.3, 0.62], [0.2, 0.6], [-0.6, 0.6]), coul: { Cs: '#4c1c2c', Cb: '#8a3030', Cl: '#ff8a2c', Ck: '#ff9a58', Cn: '#6e2830' }, brume: 0.04, bh: 0.5, ech: 2.4, opt: { lave: 1 }, fissure: 0.5, trv: 0.6 },
      ],
      sol: { roches: [...Array.from({ length: 12 }, () => { const w = r(0.06, 0.15); const a = R(r(0, L), w * r(0.7, 1.3), w, 0.5, r(-3.6, -1.9)); a[0][1] = -0.08; a[1][1] = w + 0.1; return a; }), ...Array.from({ length: 9 }, () => { const w = r(0.06, 0.13); const a = R(r(0, L), w, w, 0.5, r(-0.3, -0.1)); a[0][1] = -0.08; a[1][1] = w + 0.08; return a; })], coul: { Cs: '#3a1a2b', Cb: '#58262f', Cl: '#ff8a2c', Ck: '#d98060', Cn: '#8a3a36' }, brume: 0.65, ech: 2.2, opt: { lave: 1 }, fissure: 9, trv: 0.6 },
      avant: { haut: 90, roches: [R(1.2, 0.5, 0.9, 0.4), R(2.1, 0.3, 0.6, 0.4), R(6.6, 0.45, 1.1, 0.35), R(7.6, 0.26, 0.6, 0.4)], coul: { Cs: '#24101c', Cb: '#40181f', Cl: '#ff8a2c', Ck: '#8a3a2c', Cn: '#1a0a14' }, brume: 0, bh: 0.3, ech: 2, fissure: 9, trv: 0.2 },
    };
  },
  metro() {
    graine(12);
    const im = (n, h, w, z) => rang(n, (x) => F(1, x, -0.3, r(...z), r(...w), r(...h), 0.3, r(-0.07, 0.07), r(0.3, 1.6)));
    return {
      ciel: { C0: '#0b1230', C1: '#4a78b4', Ca: '#d6eaff', Cc: '#4d6c9c', Co: '#1c2a52', astre: [402, 122, 50] },
      plans: [
        { haut: 300, y: 372, roches: im(15, [1.2, 2.8], [0.3, 0.55], [-1, 0]), coul: { Cs: '#4a6a9c', Cb: '#4a78b4', C4: '#22335c', Cl: '#a8e0ff', Ck: '#b4d6f4', Cn: '#5a88c0' }, brume: 0.42, bh: 1.9, ech: 2, opt: { facettes: 0.08 }, trv: 0.35 },
        { haut: 330, y: 386, roches: [...im(7, [1.1, 2.7], [0.4, 0.62], [-0.8, -0.3]), F(10, 3.1, -0.1, 0.5, 1.15, 0.72, 0.3, 0.09), F(10, 8.7, -0.22, 0.5, 1.15, 0.72, 0.3, -0.13), ...semis(6, [0.1, 0.35], [0.25, 0.5], [0.5, 0.8], [0.2, 0.6])], coul: { Cs: '#34507e', C3: '#5b7f96', C4: '#101a38', Cb: '#3a62a0', Cl: '#ffd27a', Ck: '#a8d2f4', Cn: '#365a92' }, brume: 0.12, bh: 1.2, ech: 2.4, opt: { facettes: 0.14 }, trv: 0.6 },
        { haut: 190, y: 398, roches: [...semis(14, [0.06, 0.4], [0.25, 0.5], [0.4, 0.75], [-0.5, 0.5]), F(1, 5.6, -0.2, 0, 0.5, 0.9, 0.3, 0.3, 1.2), F(1, 0.4, -0.2, 0, 0.45, 0.7, 0.3, -0.25, 1.2)], coul: { Cs: '#22355c', C4: '#0c1430', Cb: '#2c4a80', Cl: '#ffd27a', Ck: '#7cb0dc', Cn: '#243c6c' }, brume: 0.05, bh: 0.5, ech: 2.4, opt: { facettes: 0.5 }, trv: 0.6 },
      ],
      sol: { roches: [...cailloux(12, -3.5, -1.9), ...cailloux(8, -0.3, -0.1)], coul: { Cs: '#2c3d62', Cb: '#34548c', Cl: '#7fd4ff', Ck: '#8ec0e8', Cn: '#40669c' }, brume: 0.6, ech: 2.2, opt: { gs: 0, eau: 0.47 }, trv: 0.6 },
      avant: devant('#0c1430'),
    };
  },
  foret() {
    graine(27);
    const ar = (n, h, w, c, z) => rang(n, (x) => F(2, x, -0.2, r(...z), r(...w), r(...h), r(...c)));
    return {
      ciel: { C0: '#1c0a38', C1: '#b0508e', Ca: '#ffd6ea', Cc: '#8c4488', Co: '#3a1a56', astre: [402, 122, 50] },
      plans: [
        { haut: 300, y: 372, roches: ar(10, [1.5, 2.2], [0.2, 0.3], [0.5, 0.75], [-1, 0]), coul: { Cs: '#6a3a78', C3: '#a04c94', Cb: '#b0508e', Cl: '#ff9ad8', Ck: '#ffc0e4', Cn: '#b45a98' }, brume: 0.42, bh: 1.7, ech: 2, opt: { facettes: 0.1 }, trv: 0.25 },
        { haut: 330, y: 386, roches: [...ar(6, [1.7, 2.4], [0.34, 0.5], [0.55, 0.8], [-0.5, 0.2]), ...rang(7, (x) => F(8, x, -0.1, 0.6, r(0.1, 0.24), r(0.25, 0.6), 0.1))], coul: { Cs: '#48265c', C3: '#7a3480', Cb: '#8a3c84', Cl: '#ff9ae0', Ck: '#ffaadc', Cn: '#7c3a80' }, brume: 0.12, bh: 1.1, ech: 2.4, opt: { facettes: 0.12 }, trv: 0.5 },
        { haut: 190, y: 398, roches: [...semis(9, [0.06, 0.3], [0.25, 0.5], [0.4, 0.7], [-0.5, 0.4]), ...rang(8, (x) => F(8, x, -0.05, 0.4, r(0.07, 0.15), r(0.14, 0.34), 0.1))], coul: { Cs: '#321a46', C3: '#54245e', Cb: '#6a2c6c', Cl: '#8ff0ff', Ck: '#e07ec0', Cn: '#4c2456' }, brume: 0.05, bh: 0.5, ech: 2.4, opt: { facettes: 0.3, neige: 0.35 }, trv: 0.6 },
      ],
      sol: { roches: [...cailloux(8, -3.5, -1.9), ...rang(6, (x) => F(8, x, -0.02, r(-3.4, -2.2), 0.07, 0.13, 0.1))], coul: { Cs: '#321840', C3: '#43204e', Cb: '#54245a', Cl: '#8ff0ff', Ck: '#c878b4', Cn: '#7a3a7c' }, brume: 0.6, ech: 2.2, opt: { gs: 3 }, trv: 0.6 },
      avant: devant('#180a26'),
    };
  },
  col() {
    graine(33);
    const sa = (n, h, w, z) => rang(n, (x) => F(11, x, -0.1, r(...z), r(...w), r(...h), 0.1));
    return {
      ciel: { C0: '#12275c', C1: '#8cc0e4', Ca: '#ffffff', Cc: '#9cc2e4', Co: '#4a72ac', astre: [402, 122, 50] },
      plans: [
        { haut: 300, y: 372, roches: [...semis(12, [0.7, 1.6], [0.6, 1.1], [0.02, 0.1]), R(3.0, 2.8, 1.9, 0.03, -1), R(4.2, 2.0, 1.3, 0.04, -0.6), R(8.4, 2.45, 1.7, 0.03, -1), R(7.2, 1.8, 1.1, 0.04, -0.6)], coul: { Cs: '#5c82b4', C3: '#d2e8fa', Cb: '#8cc0e4', Cl: '#ffffff', Ck: '#ffffff', Cn: '#9ccaea' }, brume: 0.35, bh: 1.5, ech: 1.7, opt: { neige: 0.72 }, trv: 0.25 },
        { haut: 330, y: 386, roches: [...semis(7, [0.4, 1.1], [0.45, 0.8], [0.2, 0.5], [-1, -0.3]), R(0.8, 2.1, 0.8, 0.25, -0.5), R(6.3, 1.7, 0.8, 0.28, -0.5), ...sa(13, [0.7, 1.5], [0.24, 0.42], [0, 0.6])], coul: { Cs: '#34598c', C3: '#c2def6', Cb: '#5c90c4', Cl: '#ffffff', Ck: '#f0faff', Cn: '#7cacd6' }, brume: 0.1, bh: 0.9, ech: 1.9, opt: { neige: 0.62 }, trv: 0.5 },
        { haut: 190, y: 398, roches: [...semis(13, [0.08, 0.5], [0.3, 0.6], [0.2, 0.6], [-0.5, 0.5]), ...sa(4, [0.5, 0.95], [0.2, 0.32], [0, 0.4])], coul: { Cs: '#28487a', C3: '#a8caea', Cb: '#4a7cb4', Cl: '#ffffff', Ck: '#e4f4ff', Cn: '#6494c4' }, brume: 0.05, bh: 0.5, ech: 2.4, opt: { neige: 0.68 }, trv: 0.6 },
      ],
      sol: { roches: [...cailloux(9, -3.5, -1.9, [0.08, 0.2]), ...cailloux(5, -0.3, -0.1)], coul: { Cs: '#3c6294', C3: '#7fa3cc', Cb: '#4f80b8', Cl: '#ffffff', Ck: '#c4dcf2', Cn: '#8ab4da' }, brume: 0.55, ech: 2.2, opt: { gs: 2, neige: 0.6 }, trv: 0.5 },
      avant: devant('#1c3866'),
    };
  },
  chateau() {
    graine(58);
    const to = (x, h, w, z, t = 0) => F(3, x, -0.2, z, w, h, w, t);
    return {
      ciel: { C0: '#0f0a26', C1: '#6c4490', Ca: '#ff9a96', Cc: '#6a3f7c', Co: '#2a1a48', astre: [402, 122, 50] },
      plans: [
        { haut: 300, y: 372, roches: [F(4, 2.7, -0.2, -0.6, 2.2, 1.2, 0.2), F(4, 8.1, -0.2, -0.6, 2.2, 0.95, 0.2), to(1, 1.6, 0.26, 0, 0.8), to(2.3, 2.0, 0.3, -0.4, 0.8), to(3.1, 1.75, 0.24, 0, 0.7), to(4.5, 1.4, 0.3, 0), to(6.3, 1.5, 0.26, 0, 0.8), to(7.4, 1.9, 0.32, -0.3, 0.85), to(8.8, 1.3, 0.28, 0), to(10, 1.7, 0.24, 0, 0.8)], coul: { Cs: '#5a4480', C3: '#7a4a86', C4: '#2a1c44', Cb: '#6c4490', Cl: '#ffc98a', Ck: '#ffb0a8', Cn: '#6e4892' }, brume: 0.38, bh: 1.6, ech: 2, opt: { facettes: 0.05 }, trv: 0.3 },
        { haut: 330, y: 386, roches: [F(4, 1.6, -0.2, -0.3, 1.5, 0.85, 0.2), F(4, 7.0, -0.2, -0.3, 1.7, 0.75, 0.2), to(0.2, 1.75, 0.38, 0), to(3.2, 2.0, 0.36, 0, 0.85), to(5.2, 1.2, 0.4, 0), to(8.8, 1.8, 0.4, 0, 0.9), to(9.8, 1.0, 0.3, 0.2), ...semis(7, [0.1, 0.3], [0.25, 0.45], [0.5, 0.8], [0.3, 0.7])], coul: { Cs: '#3f2e62', C3: '#582f62', C4: '#160e2a', Cb: '#50307a', Cl: '#ffc070', Ck: '#f09a9c', Cn: '#4a3070' }, brume: 0.1, bh: 1.0, ech: 2.4, opt: { facettes: 0.08 }, trv: 0.55 },
        { haut: 190, y: 398, roches: [...semis(13, [0.06, 0.42], [0.22, 0.45], [0.5, 0.9], [-0.4, 0.5]), F(7, 2.4, -0.3, 0, 0.17, 0.9, 0.17), F(7, 7.7, -0.3, 0, 0.17, 1.1, 0.17)], coul: { Cs: '#2c2048', C3: '#40264c', C4: '#120a22', Cb: '#3c2460', Cl: '#ffc070', Ck: '#c87c90', Cn: '#322050' }, brume: 0.05, bh: 0.5, ech: 2.4, opt: { facettes: 0.35 }, trv: 0.6 },
      ],
      sol: { roches: [...cailloux(13, -3.5, -1.9), ...cailloux(7, -0.3, -0.1)], coul: { Cs: '#34264e', Cb: '#4a2e6c', Cl: '#ffc070', Ck: '#c48aa4', Cn: '#583a7c' }, brume: 0.6, ech: 2.2, opt: { gs: 1 }, trv: 0.6 },
      avant: devant('#120a22'),
    };
  },
  faille() {
    graine(71);
    const il = (x, y, w, h, z) => F(5, x, y, z, w, h, w * 0.8);
    const cr = (x, y, z, w, h, a = r(-0.4, 0.4)) => F(6, x, y, z, w, h, w, a, r(-0.3, 0.2));
    return {
      ciel: { C0: '#070420', C1: '#5230b0', Ca: '#ecc4ff', Cc: '#6a3cc4', Co: '#1c1050', astre: [402, 122, 50] },
      plans: [
        { haut: 300, y: 372, roches: [il(1.6, 1.9, 0.9, 0.9, -0.5), il(4.6, 1.2, 0.6, 0.7, -0.3), il(6.9, 2.2, 0.75, 0.9, -0.5), il(9.5, 1.5, 0.8, 0.9, 0), cr(1.4, 1.9, -0.4, 0.09, 0.5), cr(1.8, 1.9, -0.4, 0.07, 0.34), cr(7, 2.2, -0.4, 0.09, 0.45), cr(9.3, 1.5, 0.1, 0.08, 0.42), ...semis(10, [0.3, 0.9], [0.5, 0.9], [0.05, 0.2])], coul: { Cs: '#5a3cac', C3: '#7a58cc', Cb: '#5230b0', Cl: '#8ffff0', Ck: '#d8b4ff', Cn: '#6440c0' }, brume: 0.38, bh: 1.3, ech: 1.8, trv: 0.3 },
        { haut: 330, y: 386, roches: [il(3.4, 1.55, 0.8, 1.0, 0), il(8.2, 1.85, 0.65, 0.9, 0), cr(3.2, 1.55, 0.2, 0.11, 0.6), cr(3.65, 1.55, 0.2, 0.08, 0.4), cr(8.2, 1.85, 0.2, 0.09, 0.46), ...semis(9, [0.3, 0.9], [0.4, 0.7], [0.1, 0.35]), R(0.5, 2.3, 0.7, 0.12), R(6, 1.8, 0.65, 0.12), ...rang(8, (x) => cr(x, -0.1, 0.7, r(0.07, 0.15), r(0.4, 0.95)))], coul: { Cs: '#3a2584', C3: '#5a3cac', Cb: '#4a2ca0', Cl: '#6ff4ea', Ck: '#c090ff', Cn: '#40288c' }, brume: 0.1, bh: 1, ech: 1.9, trv: 0.5 },
        { haut: 190, y: 398, roches: [...semis(12, [0.08, 0.5], [0.3, 0.55], [0.15, 0.5], [-0.5, 0.4]), ...rang(9, (x) => cr(x, -0.1, 0.4, r(0.05, 0.1), r(0.2, 0.55)))], coul: { Cs: '#26175c', C3: '#3a2584', Cb: '#36207c', Cl: '#c48aff', Ck: '#a074e8', Cn: '#2c1a68' }, brume: 0.05, bh: 0.5, ech: 2.4, trv: 0.6 },
      ],
      sol: { roches: [...cailloux(8, -3.5, -1.9), ...rang(7, (x) => cr(x, -0.05, r(-3.4, -2.3), 0.05, r(0.16, 0.3)))], coul: { Cs: '#2c1c62', Cb: '#40288c', Cl: '#5ceee4', Ck: '#a884ec', Cn: '#5438a4' }, brume: 0.6, ech: 2.2, opt: { lave: 1 }, fissure: 9, trv: 0.6 },
      avant: devant('#0c0628'),
    };
  },
  tour() {
    graine(90);
    return {
      ciel: { C0: '#0c1034', C1: '#4c5ca8', Ca: '#dfe6ff', Cc: '#4a559c', Co: '#1a2050', astre: [402, 122, 50] },
      plans: [
        { haut: 372, y: 372, roches: [F(9, 0, 0, 0, 1.15, 1.35, 0.3)], coul: { Cs: '#3a3862', Cb: '#4c5ca8', Cl: '#ffb45a', Ck: '#a8b4f0', Cn: '#343a70' }, brume: 0.12, bh: 1.2, ech: 2, opt: { facettes: 0.06 }, trv: 0.5 },
        { haut: 386, y: 386, roches: [F(7, 1.35, -0.1, 0, 0.27, 3.75, 0.27, 1.75), F(7, 4.05, -0.1, 0, 0.27, 3.75, 0.27, 1.75), F(7, 6.75, -0.1, 0, 0.27, 3.75, 0.27, 1.75), F(7, 9.45, -0.1, 0, 0.27, 3.75, 0.27, 1.75)], coul: { Cs: '#4a4474', C4: '#1c1626', Cb: '#4c4c94', Cl: '#ffa040', Ck: '#ffc890', Cn: '#2c2c5c' }, brume: 0.02, bh: 0.7, ech: 2.4, opt: { facettes: 0.08 }, trv: 0.6 },
        { haut: 190, y: 398, roches: [...semis(9, [0.04, 0.24], [0.16, 0.36], [0.5, 0.9], [-0.4, 0.5]), F(7, 2.8, -0.5, 0, 0.2, 0.75, 0.2), F(7, 8.1, -0.6, 0, 0.2, 0.7, 0.2)], coul: { Cs: '#2e2a4e', Cb: '#383a70', Cl: '#ffa040', Ck: '#9a90c8', Cn: '#26264e' }, brume: 0.05, bh: 0.5, ech: 2.4, opt: { facettes: 0.35 }, trv: 0.6 },
      ],
      sol: { roches: cailloux(10, -3.5, -2.2), coul: { Cs: '#2c2949', C3: '#423e6a', Cb: '#40427c', Cl: '#ffa040', Ck: '#a49cd0', Cn: '#3a3c74' }, brume: 0.5, ech: 2.2, opt: { gs: 4 }, trv: 0.6 },
      avant: devant('#0e0c20'),
    };
  },
};
