// Petits jeux cocon : on colorie, on relie, on mousse, on nourrit, on décore. Aucun chrono, rien à rater.
import { rng, fxRng, clamp } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ligne, etoile, TAU, dist, img, carre, lueur, bouton, sur } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';

const FINI = { x: 784, y: 446, w: 152, h: 54 }, DEFAIRE = { x: 784, y: 382, w: 152, h: 50 };
const hasard = (i) => { const v = Math.sin(i * 12.9898) * 43758.5; return v - Math.floor(v); };
const yeux = (c, x, y, e, s = 1) => { for (const k of [-1, 1]) { remplir(c, rond(x + k * e, y, 4.6 * s, 6.2 * s), P.encre); remplir(c, rond(x + k * e - 1.4 * s, y - 2 * s, 1.7 * s), '#ffffff'); } };
const sourire = (c, x, y, l = 8) => ligne(c, [[x - l, y], [x, y + l * 0.7], [x + l, y]], P.encre, 3.4);
const miroir = (pts) => pts.map(([x, y, a]) => [-x, y, a]);
let testeur = null; // sert seulement à savoir si un point est dans une forme
const dedans = (forme, x, y) => (testeur ??= document.createElement('canvas').getContext('2d')).isPointInPath(forme, x, y);

// ---------- Le coloriage magique ----------
const TEINTES = ['#f0909c', '#f7bb4f', '#ff9f70', '#8fd08a', '#5fc2c6', '#7f9ce8', '#b592dc', '#fff3dc'];
const deux = (pts) => [lisse(pts), lisse(miroir(pts))];
const DESSINS = [
  { nom: 'papillon', zones: [...deux([[10, -10, 1], [60, -120], [150, -150], [190, -80], [140, -6], [10, 6, 1]]), ...deux([[10, 10, 1], [110, 20], [150, 80], [100, 150], [40, 100]]), ...deux([[70, -50], [100, -110], [150, -104], [132, -50], [96, -30]]), rond(88, 76, 30), rond(-88, 76, 30), lisse([[0, -70], [20, -40], [18, 60], [0, 120], [-18, 60], [-20, -40]])],
    traits: (c) => { for (const k of [-1, 1]) { ligne(c, [[k * 6, -66], [k * 20, -110], [k * 46, -126]], P.encre, 5); remplir(c, rond(k * 48, -127, 7), P.encre); } yeux(c, 0, -36, 8); sourire(c, 0, -22, 6); } },
  { nom: 'chouette', zones: [...deux([[64, -50, 1], [150, 0], [160, 90], [90, 110]]), lisse([[0, -130], [80, -116], [112, -20], [100, 90], [0, 140], [-100, 90], [-112, -20], [-80, -116]]), lisse([[0, -10], [52, 10], [62, 76], [0, 122], [-62, 76], [-52, 10]]), rond(42, -52, 42), rond(-42, -52, 42), lisse([[-14, -34, 1], [14, -34, 1], [0, -6, 1]]), lisse([[-110, -112, 1], [0, -140], [110, -112, 1], [0, -96]]), lisse([[-60, -120, 1], [-34, -180], [26, -206, 1], [34, -170], [60, -120, 1], [0, -108]])],
    traits: (c) => { for (const [x, y] of [[-24, 40], [24, 40], [0, 62], [-24, 84], [24, 84]]) ligne(c, [[x - 10, y], [x, y + 9], [x + 10, y]], P.encre, 3.4); yeux(c, 0, -52, 42, 2.4); } },
  { nom: 'escargot', zones: [lisse([[-170, 120], [-150, 80], [-60, 96], [60, 92], [110, 40], [112, -30], [150, -50], [176, -10], [160, 70], [110, 130], [0, 142]]), rond(-34, 4, 118), rond(-34, 4, 84), rond(-34, 4, 50), rond(-34, 4, 20), lisse([[-70, -110, 1], [-64, -160, 1], [-24, -160, 1], [-18, -112, 1]]), lisse([[-104, -156, 1], [-42, -212, 1], [22, -156, 1]])],
    traits: (c) => { for (const k of [0, 1]) { ligne(c, [[134 + k * 24, -44], [132 + k * 34, -84]], P.encre, 8); remplir(c, rond(132 + k * 34, -90, 10), P.encre); remplir(c, rond(129 + k * 34, -93, 3.4), '#ffffff'); } sourire(c, 144, -4, 9); } },
  { nom: 'baleine', zones: [lisse([[130, 10, 1], [170, -50], [220, -70], [206, -24], [226, 20], [180, 24]]), lisse([[-190, 20], [-150, -70], [-40, -104], [80, -70], [160, 0, 1], [90, 90], [-60, 120], [-160, 90]]), lisse([[-186, 44, 1], [-60, 50], [110, 66, 1], [40, 110], [-60, 120], [-150, 96]]), lisse([[-30, 60, 1], [10, 130], [50, 136], [44, 60, 1]]), rond(-30, -156, 22), rond(-74, -176, 17), rond(14, -178, 17), rond(60, -30, 18), rond(20, -56, 12)],
    traits: (c) => { ligne(c, [[-40, -104], [-40, -130]], P.encre, 5); yeux(c, -124, -10, 18, 1.5); sourire(c, -124, 12, 12); } },
];
const coloriage = {
  nom: 'Le coloriage magique', energie: 0, fond: ['#5c4a86', '#e0a0b0'], consigne: 'Choisis une couleur, touche une zone. Le dessin attend de se réveiller.',
  creer(corse) { const k = rng.int(0, DESSINS.length - 1), n = DESSINS[k].zones.length + (corse ? 6 : 0); return { k, c: Array(n).fill(-1), v: Array(n).fill(0), o: Array(n).fill(null), t: 0, vie: 0 }; },
  zone(s, i) { const z = DESSINS[s.k].zones; return z[i] ?? img(`etoileC${i - z.length}`, () => { const a = [[-214, -160], [214, -165], [-216, 10], [216, 96], [-212, 160], [205, 168]][i - z.length], q = []; for (let j = 0; j < 10; j++) { const r = j % 2 ? 13 : 28; q.push([a[0] + Math.sin(j * TAU / 10) * r, a[1] - Math.cos(j * TAU / 10) * r, 1]); } return lisse(q); }); },
  pot: (i) => ({ x: 78 + (i % 2) * 84, y: 150 + (i >> 1) * 88 }),
  maj(s, dt, p, o) {
    for (let i = 0; i < s.v.length; i++) if (s.c[i] >= 0) s.v[i] = Math.min(1, s.v[i] + dt * 1.6);
    if (s.vie) { if ((s.vie += dt) > 4.5) s.fini = true; return; }
    if (!p.pressed) return;
    for (let i = 0; i < 8; i++) if (dist(this.pot(i), p) < 41) { s.t = i; son.page(); return; }
    if (sur(p, FINI) && s.c.every((v) => v >= 0)) { s.vie = 0.01; son.palier(); o.eclat(480, 290, 50); o.mot(480, 130, 'Il se réveille !'); return; }
    for (let i = s.c.length - 1; i >= 0; i--) if (dedans(this.zone(s, i), p.x - 490, p.y - 305)) { s.o[i] = [p.x - 490, p.y - 305]; s.v[i] = 0; s.c[i] = s.t; son.note(s.t); o.eclat(p.x, p.y, 5); return; }
  },
  dessin(c, s, t) {
    if (!s.vie) { carre(c, 236, 84, 508, 440, 26, '#fffaf0', P.encre, 5); for (let i = 0; i < 4; i++) remplir(c, rond([262, 718, 262, 718][i], [110, 110, 498, 498][i], 6), P.mielFonce); } else lueur(c, 490, 300, 330, 0.8);
    const d = DESSINS[s.k], v = s.vie, e = Math.min(1, v);
    c.save(); c.translate(490 + Math.sin(v * 1.7) * 90 * e, 305 - Math.abs(Math.sin(v * 3.4)) * 34 * e); c.rotate(Math.sin(v * 3.4) * 0.16 * e);
    if (v && (s.k === 0 || s.k === 1)) c.scale(1 - Math.abs(Math.sin(v * 7)) * (s.k ? 0.07 : 0.3), 1);
    for (let i = 0; i < s.c.length; i++) {
      const z = this.zone(s, i); remplir(c, z, '#ffffff');
      if (s.c[i] >= 0) { if (s.v[i] < 1) { c.save(); c.clip(z); remplir(c, rond(...s.o[i], s.v[i] * 420), TEINTES[s.c[i]]); c.restore(); } else remplir(c, z, TEINTES[s.c[i]]); }
      peindre(c, z, null, P.encre, 5);
    }
    d.traits(c); c.restore();
    if (v) { for (let i = 0; i < 9; i++) etoile(c, 170 + i * 78, 120 + Math.sin(v * 2 + i * 1.7) * 40 + (i % 3) * 120, 9 + (i % 3) * 4, TEINTES[i % 7], v + i, 2); dessinerLoup(c, 862, 500, 1, t, 'joie'); return; }
    for (let i = 0; i < 8; i++) { const { x, y } = this.pot(i); peindre(c, rond(x, y, 35), TEINTES[i], P.encre, i === s.t ? 7 : 3.4); if (i === s.t) { yeux(c, x, y - 4, 9, 0.8); sourire(c, x, y + 6, 6); } }
    dessinerPipoute(c, 862, 420, 0.5, t, 'magie', { regard: -1 });
    bouton(c, FINI, 'Réveille-toi !', s.c.every((q) => q >= 0));
  },
  avance: (s) => `${s.c.filter((v) => v >= 0).length} / ${s.c.length}`,
};

// ---------- Relier les étoiles ----------
const FORMES = [
  { mot: 'Un lapin !', p: [[-30, 30], [-60, -60], [-64, -170], [-24, -170], [-10, -62], [20, -62], [34, -170], [72, -166], [66, -56], [92, 10], [70, 84], [4, 112], [-60, 90]], d: (c) => { yeux(c, 8, 6, 30, 1.5); remplir(c, rond(8, 28, 7, 5), P.rose); sourire(c, 8, 36, 11); } },
  { mot: 'Un chat !', p: [[-110, 20], [-104, -130], [-46, -80], [40, -80], [98, -130], [106, 20], [70, 94], [-2, 116], [-74, 94]], d: (c) => { yeux(c, -2, -6, 42, 1.8); remplir(c, rond(-2, 22, 8, 6), P.rose); sourire(c, -2, 30, 12); for (const k of [-1, 1]) for (const y of [20, 36]) ligne(c, [[-2 + k * 58, y], [-2 + k * 112, y - 8 + (y - 20)]], P.encre, 3); } },
  { mot: 'Un poisson !', p: [[-160, 6], [-90, -76], [10, -84], [84, -24], [160, -88], [148, 4], [162, 92], [84, 34], [10, 92], [-90, 84]], d: (c) => { yeux(c, -96, -12, 20, 1.5); sourire(c, -104, 14, 12); for (const x of [-20, 20]) ligne(c, [[x, -34], [x + 16, 4], [x, 40]], P.encre, 4); } },
  { mot: 'Un champignon !', p: [[-150, 0], [-112, -100], [0, -144], [112, -100], [150, 0], [56, 14], [66, 120], [-66, 120], [-56, 14]], d: (c) => { for (const [x, y, r] of [[-70, -56, 20], [10, -92, 22], [84, -44, 16]]) remplir(c, rond(x, y, r), '#ffffff'); yeux(c, 0, 48, 22, 1.4); sourire(c, 0, 66, 10); } },
  { mot: 'Pipou !', p: [[-104, 60], [-110, -30], [-96, -150], [-40, -94], [-26, -138], [26, -138], [40, -94], [96, -150], [110, -30], [104, 60], [60, 118], [0, 144], [-60, 118]], d: (c) => { yeux(c, 0, -20, 40, 1.8); remplir(c, rond(0, 8, 14, 10), P.encre); sourire(c, 0, 26, 16); ligne(c, [[-80, 40], [-40, 30], [0, 52], [40, 30], [80, 40]], '#b04e1e', 6); } },
];
const relier = {
  nom: 'Relier les étoiles', energie: 0, fond: ['#11143a', '#4c4488'], consigne: 'Passe d\'une étoile à la suivante. La prochaine brille toujours.',
  creer: (corse) => ({ l: rng.shuffle(FORMES.map((_, i) => i)).slice(0, corse ? 4 : 2), k: 0, n: 0, fin: 0 }),
  point: (s, i) => { const f = FORMES[s.l[s.k]].p, [x, y] = f[i % f.length]; return { x: 480 + x * 1.15, y: 312 + y * 1.15 }; },
  maj(s, dt, p, o) {
    const f = FORMES[s.l[s.k]], n = f.p.length;
    if (s.n > n) { if ((s.fin += dt) > 2.8) { if (s.k === s.l.length - 1) s.fini = true; else { s.k++; s.n = 0; s.fin = 0; } } return; }
    const q = this.point(s, s.n);
    if (p.down && dist(q, p) < 40) { son.note(s.n % 9); o.eclat(q.x, q.y, 8); if (++s.n > n) { son.palier(); o.mot(480, 120, f.mot); } }
  },
  dessin(c, s, t) {
    for (let i = 0; i < 60; i++) { c.globalAlpha = 0.35 + 0.3 * Math.sin(t + i); remplir(c, rond(hasard(i + 1) * 960, 84 + hasard(i + 70) * 440, 1.3), P.creme); } c.globalAlpha = 1;
    const f = FORMES[s.l[s.k]], n = f.p.length, b = s.fin ? Math.sin(s.fin * 6) * 0.05 * Math.max(0, 1 - s.fin / 2.8) : 0;
    c.save(); c.translate(480, 312); c.rotate(b); c.scale(1 + b, 1 + b); c.translate(-480, -312);
    if (s.n > n) { c.globalAlpha = Math.min(1, s.fin * 2); lueur(c, 480, 312, 280, 0.6); peindre(c, lisse(f.p.map(([x, y]) => [480 + x * 1.15, 312 + y * 1.15, 1])), [P.creme, '#ffc98c', '#9fd8ea', '#f0909c', '#e09a5c'][s.l[s.k]], P.encre, 6); c.save(); c.translate(480, 312); c.scale(1.15, 1.15); f.d(c); c.restore(); c.globalAlpha = 1; }
    const faits = []; for (let i = 0; i < Math.min(s.n, n + 1); i++) { const q = this.point(s, i); faits.push(q); }
    c.lineCap = c.lineJoin = 'round'; if (faits.length > 1) for (const [k, l] of [['rgba(255,231,160,0.35)', 14], ['#ffe7a0', 5]]) { c.beginPath(); for (const q of faits) c.lineTo(q.x, q.y); c.lineWidth = l; c.strokeStyle = k; c.stroke(); }
    for (let i = 0; i < n; i++) { const q = this.point(s, i), la = s.n <= n && i === s.n % n && (s.n < n || i === 0); if (la) lueur(c, q.x, q.y, 52 + Math.sin(t * 5) * 8, 1); etoile(c, q.x, q.y, la ? 19 + Math.sin(t * 5) * 2 : i < s.n ? 13 : 11, la || i < s.n ? P.miel : '#8c86b8', la ? t * 0.6 : 0.1, 3); }
    c.restore();
    dessinerPipoute(c, 92, 516, 0.5, t, 'magie', { regard: 1 }); dessinerLoup(c, 872, 516, 0.85, t, s.n > n ? 'joie' : 'assis', { regard: -1 });
  },
  avance: (s) => `dessin ${s.k + 1} / ${s.l.length}`,
};

// ---------- Le bain de Pipou ----------
const CANARDS = [[-178, 0], [172, 2]];
const bain = {
  nom: 'Le bain de Pipou', energie: 0, fond: ['#4a8ca8', '#bfe4e0'], consigne: 'Frotte Pipou pour faire de la mousse. Beaucoup de mousse.',
  creer: (corse) => ({ m: [], but: corse ? 110 : 55, x: 0, y: 0, rince: 0, b: 0 }),
  maj(s, dt, p, o) {
    if (s.rince) {
      const avant = s.rince; s.rince += dt;
      if (s.rince > 1.2) for (const q of s.m) { q.y += dt * (90 + q.r * 3); q.r *= 1 - dt * 0.7; }
      if (avant < 3.2 && s.rince >= 3.2) { son.prout(); o.mot(480, 140, 'Il se secoue !'); for (let i = 0; i < 7; i++) o.eclat(fxRng.range(120, 840), fxRng.range(120, 420), 8); }
      if (s.rince > 5.4) s.fini = true;
      return;
    }
    if (p.pressed && sur(p, FINI) && s.m.length >= s.but) { s.rince = 0.01; son.filante(); return; }
    if (p.pressed) for (const [x, y] of CANARDS) if (Math.hypot(p.x - 480 - x, p.y - 408 - y) < 42) { tonCoin(); o.mot(p.x, p.y - 40, 'Coin !'); return; }
    if (!p.down) { s.x = p.x; s.y = p.y; return; }
    s.b += Math.hypot(p.x - s.x, p.y - s.y); s.x = p.x; s.y = p.y;
    if (s.b > 26 && Math.abs(p.x - 480) < 190 && p.y > 110 && p.y < 420) { s.b = 0; s.m.push({ x: p.x + rng.range(-14, 14), y: p.y + rng.range(-12, 12), r: rng.range(17, 34), f: rng.range(0, 6) }); if (s.m.length % 3 === 0) son.note(rng.int(0, 6)); if (s.m.length > 170) s.m.shift(); }
  },
  dessin(c, s, t) {
    for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) carre(c, i * 84 - 20, 84 + j * 66, 76, 58, 8, (i + j) % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.08)', null);
    remplir(c, lisse([[0, 470, 1], [960, 470, 1], [960, 560, 1], [0, 560, 1]]), '#d8a878'); remplir(c, rond(480, 516, 330, 22), 'rgba(43,30,58,0.2)');
    const sec = s.rince > 3.2 && s.rince < 4.6, v = sec ? Math.sin(s.rince * 46) : 0;
    c.save(); c.translate(480 + v * 13, 452); c.rotate(v * 0.09); dessinerLoup(c, 0, 0, 2, t, s.rince || s.m.length > 8 ? 'joie' : 'assis', { sansOmbre: true }); c.restore();
    for (const q of s.m) if (q.y < 470 && q.r > 3) { const b = Math.sin(t * 2 + q.f) * 1.4; peindre(c, rond(q.x, q.y, q.r + b), '#ffffff', '#b9dcec', 3); remplir(c, rond(q.x - q.r * 0.3, q.y - q.r * 0.35, q.r * 0.25, q.r * 0.16, -0.6), '#dff4ff'); }
    if (s.rince > 0 && s.rince < 3) { carre(c, 410, 84, 140, 22, 10, P.argent); for (let i = 0; i < 26; i++) { const k = (t * 1.9 + hasard(i)) % 1; remplir(c, rond(418 + (i * 37) % 126, 112 + k * 300, 3, 9), '#dff6ff'); } }
    if (sec) for (let i = 0; i < 26; i++) { const a = i * 0.7, r = ((s.rince - 3.2) * 520 + i * 19) % 420; remplir(c, rond(480 + Math.cos(a) * r, 260 + Math.sin(a) * r * 0.7, 7, 10, a), '#dff6ff'); }
    for (const k of [-1, 1]) { peindre(c, rond(480 + k * 170, 506, 20, 16), P.miel, P.encre, 5); }
    peindre(c, lisse([[226, 400, 1], [734, 400, 1], [706, 480], [620, 512], [340, 512], [254, 480]]), P.creme, P.encre, 6); carre(c, 208, 384, 544, 30, 15, '#ffffff', P.encre, 5); etoile(c, 480, 460, 24, P.rose, 0.1, 4);
    for (const [x, y] of CANARDS) { c.save(); c.translate(480 + x, 376 + y + Math.sin(t * 2 + x) * 3); peindre(c, lisse([[-30, 4], [-34, -12, 1], [-10, -6], [24, -4], [24, 14], [-16, 18]]), '#ffd84c', P.encre, 4); peindre(c, rond(14, -18, 17), '#ffd84c', P.encre, 4); peindre(c, lisse([[28, -20, 1], [44, -14], [28, -10, 1]]), '#ff8f4a', P.encre, 3); remplir(c, rond(18, -22, 3, 4), P.encre); c.restore(); }
    if (s.rince > 4.6) dessinerBulle(c, 480, 150, t, 'Je sens la rose. Beurk.');
    dessinerPipoute(c, 108, 516, 0.6, t, s.rince > 3.2 ? 'salut' : 'repos', { regard: 1 });
    if (!s.rince) bouton(c, FINI, 'Rincer !', s.m.length >= s.but);
  },
  avance: (s) => (s.rince ? '' : `${Math.min(100, Math.round((s.m.length / s.but) * 100))} % mousse`),
};
const tonCoin = () => { son.prout(); son.note(6); };

// ---------- L'aquarium des grimaces ----------
const GRIMACES = [
  (c) => { for (const k of [-1, 1]) { peindre(c, rond(16 + k * 13, -10, 12), '#ffffff', P.encre, 3); remplir(c, rond(16 + k * 5, -8, 4.5), P.encre); } peindre(c, lisse([[8, 8, 1], [26, 8, 1], [22, 30], [12, 30]]), '#f0708c', P.encre, 3); }, // louche et tire la langue
  (c) => { for (const k of [-1, 1]) { ligne(c, [[16 + k * 12 - 6, -10], [16 + k * 12, -15], [16 + k * 12 + 6, -10]], P.encre, 4); peindre(c, rond(16 + k * 22, 8, 13), '#ffb0a0', P.encre, 3); } remplir(c, rond(16, 8, 5, 4), P.encre); }, // joues gonflées
  (c) => { for (const [k, r] of [[-1, 15], [1, 8]]) { peindre(c, rond(16 + k * 13, -10, r), '#ffffff', P.encre, 3); remplir(c, rond(16 + k * 13, -10, 3.6), P.encre); } carre(c, -2, 6, 38, 15, 6, '#ffffff', P.encre, 3); for (const x of [8, 17, 26]) ligne(c, [[x, 7], [x, 20]], P.encre, 2); }, // grand sourire carré
  (c) => { for (const k of [-1, 1]) { ligne(c, [[16 + k * 14 - 5, -16], [16 + k * 14 + 5, -6]], P.encre, 4); ligne(c, [[16 + k * 14 + 5, -16], [16 + k * 14 - 5, -6]], P.encre, 4); } ligne(c, [[2, 14], [9, 8], [16, 14], [23, 8], [30, 14]], P.encre, 4); }, // tout chiffonné
  (c) => { for (const k of [-1, 1]) { peindre(c, rond(16 + k * 13, -12, 12, 15), '#ffffff', P.encre, 3); remplir(c, rond(16 + k * 13, -20, 4), P.encre); } peindre(c, rond(16, 14, 10, 13), '#7c2c48', P.encre, 3); }, // bouche bée
];
const ROBES_POISSON = [['#ff9a5c', '#ffd08c'], ['#f58fb8', '#ffd0e4'], ['#6cc4d8', '#c4f0f4'], ['#b592dc', '#e4d0ff'], ['#ffd05c', '#fff0b4'], ['#8fd08a', '#d4f4c4']];
const aquarium = {
  nom: 'L\'aquarium des grimaces', energie: 0, fond: ['#1c4c74', '#3f9cb0'], consigne: 'Touche l\'eau pour donner à manger. Ils remercient à leur façon.',
  creer: (corse) => ({ p: ROBES_POISSON.map((_, i) => ({ x: rng.range(160, 800), y: rng.range(150, 420), vx: i % 2 ? 1 : -1, tx: rng.range(140, 820), ty: rng.range(140, 420), r: rng.range(0.95, 1.4), g: 0, q: rng.int(0, 4), m: 0 })), g: [], n: 0, but: corse ? 40 : 18, pause: 0 }),
  maj(s, dt, p, o) {
    s.pause -= dt;
    if (p.down && s.pause <= 0 && p.y > 90 && p.x > 60 && p.x < 900 && s.g.length < 12) { s.pause = 0.2; s.g.push({ x: p.x, y: Math.min(p.y, 420), f: rng.range(0, 6) }); son.note(rng.int(5, 8)); }
    for (const q of s.g) { q.y = Math.min(478, q.y + dt * 26); q.f += dt; }
    for (const f of s.p) {
      f.g = Math.max(0, f.g - dt);
      let but = null, pres = 420;
      if (f.g < 1.6) for (const q of s.g) { const d = dist(f, q); if (d < pres) { pres = d; but = q; } }
      if (!but && Math.hypot(f.tx - f.x, f.ty - f.y) < 20) { f.tx = rng.range(120, 840); f.ty = rng.range(130, 430); }
      const X = but ? but.x : f.tx, Y = but ? but.y : f.ty, d = Math.hypot(X - f.x, Y - f.y) || 1, v = f.g > 1.6 ? 0 : but ? 150 : 46;
      f.x += ((X - f.x) / d) * Math.min(d, v * dt); f.y += ((Y - f.y) / d) * Math.min(d, v * dt);
      if (v && Math.abs(X - f.x) > 4) f.vx = Math.sign(X - f.x);
      if (but && d < 30) { s.g.splice(s.g.indexOf(but), 1); f.m++; f.g = 3.2; f.q = (f.q + 1) % 5; f.tx = rng.range(120, 840); f.ty = rng.range(130, 430); s.n++; son.cueille(); o.eclat(f.x, f.y, 6); if (f.m % 4 === 0) { son.prout(); o.mot(f.x, f.y - 60, 'Burp !'); } }
    }
    s.fini = s.n >= s.but && s.p.every((f) => f.g < 1.2);
  },
  dessin(c, s, t) {
    for (let i = 0; i < 4; i++) { c.globalAlpha = 0.1; remplir(c, lisse([[80 + i * 240, 70, 1], [150 + i * 240, 70, 1], [60 + i * 240, 540, 1], [-60 + i * 240, 540, 1]]), '#ffffff'); } c.globalAlpha = 1;
    for (let i = 0; i < 16; i++) { const k = (t * 0.08 + hasard(i)) % 1; c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.5)'; c.stroke(rond(hasard(i + 30) * 960 + Math.sin(t + i) * 8, 520 - k * 440, 3 + (i % 4) * 2)); }
    for (const [x, h, k] of [[70, 150, 1], [112, 100, -1], [850, 170, -1], [900, 110, 1]]) { const q = [[x, 500], [x + k * 14 + Math.sin(t + x) * 6, 500 - h * 0.4], [x - k * 10 + Math.sin(t + x) * 10, 500 - h * 0.7], [x + Math.sin(t + x) * 14, 500 - h]]; ligne(c, q, P.encre, 20); ligne(c, q, '#4fb08c', 12); }
    remplir(c, lisse([[-40, 486], [240, 470], [560, 488], [1000, 468], [1000, 600, 1], [-40, 600, 1]]), '#f0d9a4');
    peindre(c, lisse([[640, 494, 1], [640, 420, 1], [664, 420, 1], [664, 436, 1], [690, 436, 1], [690, 404, 1], [714, 380, 1], [738, 404, 1], [738, 494, 1]]), '#b08cc8', P.encre, 5); peindre(c, rond(700, 468, 13, 17), '#5c3c74', P.encre, 4);
    for (const q of s.g) peindre(c, rond(q.x + Math.sin(q.f * 3) * 4, q.y, 7), '#d88c4c', P.encre, 3);
    s.p.forEach((f, i) => {
      const [k, cl] = ROBES_POISSON[i], gr = f.g > 1.2, b = gr ? Math.sin(t * 14) * 0.05 : 0, n = Math.sin(t * (gr ? 12 : 6) + i);
      c.save(); c.translate(f.x, f.y + Math.sin(t * 2 + i) * 5); c.scale(f.r * (gr ? 1.2 : 1) * f.vx, f.r * (gr ? 1.2 : 1)); c.rotate(b);
      peindre(c, lisse([[-30, 0, 1], [-62, -24 + n * 6], [-54, 0], [-62, 24 + n * 6]]), cl, P.encre, 4); peindre(c, lisse([[-16, -26, 1], [2, -50], [20, -28, 1]]), cl, P.encre, 4);
      peindre(c, rond(0, 0, 42, 32), k, P.encre, 4.4); c.save(); c.clip(rond(0, 0, 40, 30)); if (i % 2) for (const x of [-22, -4]) { c.fillStyle = cl; c.fillRect(x, -40, 8, 80); } else remplir(c, rond(0, 30, 44, 18), cl); c.restore();
      peindre(c, lisse([[-8, 6, 1], [-22, 18 + n * 4], [-2, 18]]), cl, P.encre, 3);
      if (gr) GRIMACES[f.q](c); else { for (const q of [-1, 1]) { remplir(c, rond(18 + q * 9, -7, 4, 5.6), P.encre); remplir(c, rond(17 + q * 9, -9.4, 1.6), '#ffffff'); } ligne(c, [[12, 7], [18, 11], [24, 7]], P.encre, 3); }
      c.restore();
    });
  },
  avance: (s) => `${Math.min(s.n, s.but)} / ${s.but} miettes`,
};

// ---------- Les cookies Pipou ----------
const GLACES = ['#fff3dc', '#f7a8c0', '#8fd8c8', '#8a5040', '#f7bb4f'];
const BONBONS = [(c) => { peindre(c, rond(0, 0, 15), '#2f2440', P.encre, 3); remplir(c, rond(-5, -5, 4.5), '#ffffff'); }, (c) => peindre(c, lisse([[0, 14, 1], [-16, -2], [-9, -13], [0, -6, 1], [9, -13], [16, -2]]), '#ef5a70', P.encre, 3), (c) => etoile(c, 0, 0, 17, P.miel, 0.1, 3)];
const COOKIE = lisse([[0, -96], [44, -92], [84, -158, 1], [112, -96], [112, -24], [132, 30], [108, 76], [86, 100, 1], [60, 112], [32, 138, 1], [0, 128], [-32, 138, 1], [-60, 112], [-86, 100, 1], [-108, 76], [-132, 30], [-112, -24], [-112, -96], [-84, -158, 1], [-44, -92]]);
const CROCS = [[128, -90, 60], [120, 10, 62], [40, -110, 70], [80, 100, 66], [-30, -30, 92], [-110, -90, 80], [-100, 60, 96], [0, 110, 70], [20, 20, 80]];
const cookies = {
  nom: 'Les cookies Pipou', energie: 0, fond: ['#8a5468', '#f0bc94'], consigne: 'Étale le glaçage avec ton doigt, puis pose des bonbons.',
  creer: () => ({ g: [], k: 0, trait: null, n: 0, croque: 0 }),
  pot: (i) => ({ x: 78 + (i % 2) * 88, y: 142 + (i >> 1) * 88 }),
  maj(s, dt, p, o) {
    if (s.croque) { const a = Math.floor(s.croque / 0.42); s.croque += dt; const b = Math.floor(s.croque / 0.42); if (b > a && b <= CROCS.length) { son.note(b % 3); o.eclat(440 + CROCS[b - 1][0], 305 + CROCS[b - 1][1], 12); if (b === 1) o.mot(440, 170, 'Miam !'); } if (s.croque > 6.4) s.fini = true; return; }
    if (p.pressed) {
      for (let i = 0; i < 8; i++) if (dist(this.pot(i), p) < 42) { s.k = i; son.page(); return; }
      if (sur(p, FINI) && s.g.length > 2) { s.croque = 0.01; son.palier(); return; }
      if (sur(p, DEFAIRE)) { const q = s.g.pop(); if (q?.l) s.n -= q.l.length; son.page(); return; }
    }
    if (!p.down) { s.trait = null; return; }
    const x = p.x - 440, y = p.y - 305;
    if (Math.abs(x) > 160 || Math.abs(y) > 190) { s.trait = null; return; }
    if (s.k >= 5) { if (p.pressed && s.g.length < 120) { s.g.push({ x, y, k: s.k }); son.note(s.k); o.eclat(p.x, p.y, 5); } return; }
    if (!s.trait) { if (s.g.length < 120 && s.n < 1500) { s.trait = [[x, y]]; s.g.push({ l: s.trait, k: s.k }); s.n++; son.note(s.k); } return; }
    const [a, b] = s.trait.at(-1);
    if (Math.hypot(x - a, y - b) > 9 && s.n < 1500) { s.trait.push([x, y]); s.n++; }
  },
  dessin(c, s, t) {
    peindre(c, rond(440, 350, 238, 168), '#ffffff', P.encre, 6); peindre(c, rond(440, 344, 196, 134), '#f4e6ea', '#d8b8c4', 4);
    c.save(); c.translate(440, 305);
    const crocs = Math.min(CROCS.length, Math.floor(s.croque / 0.42));
    for (let i = 0; i < crocs; i++) { const [x, y, r] = CROCS[i], d = new Path2D(); d.rect(-300, -300, 600, 600); d.arc(x, y, r, 0, TAU); c.clip(d, 'evenodd'); }
    peindre(c, COOKIE, '#e0a05c', P.encre, 8);
    c.save(); c.clip(COOKIE);
    for (let i = 0; i < 26; i++) remplir(c, rond(hasard(i + 3) * 260 - 130, hasard(i + 50) * 280 - 140, 5), '#c07c3c');
    c.lineCap = c.lineJoin = 'round';
    for (const q of s.g) if (q.l) { c.beginPath(); c.moveTo(...q.l[0]); for (const z of q.l) c.lineTo(...z); c.lineTo(q.l.at(-1)[0] + 0.1, q.l.at(-1)[1]); c.lineWidth = 34; c.strokeStyle = 'rgba(43,30,58,0.25)'; c.stroke(); c.lineWidth = 29; c.strokeStyle = GLACES[q.k]; c.stroke(); }
    c.restore(); peindre(c, COOKIE, null, P.encre, 6);
    for (const q of s.g) if (!q.l) { c.save(); c.translate(q.x, q.y); BONBONS[q.k - 5](c); c.restore(); }
    c.restore();
    if (!s.croque) for (let i = 0; i < 8; i++) { const { x, y } = this.pot(i); peindre(c, rond(x, y, 36), i < 5 ? GLACES[i] : P.creme, P.encre, i === s.k ? 7 : 3.4); if (i > 4) { c.save(); c.translate(x, y); c.scale(1.25, 1.25); BONBONS[i - 5](c); c.restore(); } }
    if (s.croque) { dessinerLoup(c, lerpDoux(860, 700, s.croque), 500, 1.5, t, 'joie', { regard: -1 }); if (s.croque > 4.2) dessinerBulle(c, 700, 250, t, 'J\'ai mangé ma propre tête.'); return; }
    dessinerLoup(c, 860, 362, 1, t, 'assis', { regard: -1 });
    bouton(c, DEFAIRE, 'Retirer', s.g.length > 0); bouton(c, FINI, 'Goûter !', s.g.length > 2);
  },
  avance: () => '',
};
const lerpDoux = (a, b, t) => { const k = clamp(t / 0.8, 0, 1); return a + (b - a) * k * k * (3 - 2 * k); };

export const COCON = { coloriage, relier, bain, aquarium, cookies };
