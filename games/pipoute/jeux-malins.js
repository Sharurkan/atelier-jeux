// Petits jeux pour réfléchir un peu : sans chrono, avec un indice quand on veut. Même forme que dans jeux.js.
import { rng, clamp } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { lune } from './decor.js';
import { PIECES } from './economie.js';
import { son } from './sons.js';
import { rond, peindre, remplir, ligne, etoile, dist, poser, objet, ecrire, carre, lueur, bouton, sur } from './jeux-outils.js';

const tirer = (n) => rng.shuffle(PIECES.map((_, k) => k)).slice(0, n);

// Bits d'un morceau de ruisseau : 1 droite, 2 gauche, 4 bas, 8 haut
const tourne = (m) => (m & 1 ? 4 : 0) | (m & 4 ? 2 : 0) | (m & 2 ? 8 : 0) | (m & 8 ? 1 : 0);
const DIRS = [[1, 1, 0, 2], [2, -1, 0, 1], [4, 0, 1, 8], [8, 0, -1, 4]];
const ruisseau = {
  nom: 'Le ruisseau de lune', energie: 2, fond: ['#24485c', '#5a9080'], consigne: 'Touche les morceaux pour les tourner. L\'eau doit rejoindre la fleur.',
  creer(corse) {
    const w = corse ? 9 : 6, h = corse ? 5 : 4, q = corse ? 78 : 94, bon = Array(w * h).fill(0);
    // Un chemin au hasard de gauche à droite, sans jamais se recouper
    let x = 0, y = rng.int(0, h - 1), venu = 2;
    const depart = y, route = [];
    while (x < w) {
      let cible = rng.int(0, h - 1);
      if (rng.chance(0.25)) cible = y;
      while (y !== cible) { const bas = cible > y, i = x + y * w; bon[i] = venu | (bas ? 4 : 8); route.push(i); y += bas ? 1 : -1; venu = bas ? 8 : 4; }
      bon[x + y * w] = venu | 1; route.push(x + y * w); venu = 2; x++;
    }
    const s = { w, h, q, bon, route, depart, fin: y, t: bon.map((m) => m || rng.pick([3, 12, 5, 6, 9, 10])), a: Array(w * h).fill(0), plein: new Set(), bout: 0, aide: -1, aideT: 0 };
    s.t = s.t.map((m) => { for (let k = rng.int(0, 3); k > 0; k--) m = tourne(m); return m; });
    this.couler(s);
    if (s.ok) { s.t[route[0]] = tourne(s.t[route[0]]); this.couler(s); }
    return s;
  },
  couler(s) {
    s.plein = new Set(); s.ok = false;
    const i0 = s.depart * s.w;
    if (!(s.t[i0] & 2)) return;
    const f = [i0]; s.plein.add(i0);
    for (const i of f) { const x = i % s.w, y = (i / s.w) | 0; for (const [b, dx, dy, r] of DIRS) if (s.t[i] & b) { const X = x + dx, Y = y + dy, j = X + Y * s.w; if (X === s.w && Y === s.fin) s.ok = true; if (X < 0 || Y < 0 || X >= s.w || Y >= s.h || s.plein.has(j) || !(s.t[j] & r)) continue; s.plein.add(j); f.push(j); } }
  },
  indice(s) { const i = s.route.find((j) => s.t[j] !== s.bon[j]); if (i === undefined) return; s.t[i] = s.bon[i]; s.aide = i; s.aideT = 1.5; this.couler(s); },
  maj(s, dt, p, o) {
    s.aideT = Math.max(0, s.aideT - dt);
    for (let i = 0; i < s.a.length; i++) s.a[i] = Math.max(0, s.a[i] - dt * 7);
    if (s.ok && !s.bout) { s.bout = 1.8; son.lune(); o.eclat(905, 300, 30); }
    if (s.bout) { if ((s.bout -= dt) <= 0) s.fini = true; return; }
    if (!p.pressed) return;
    const x = Math.floor((p.x - 480) / s.q + s.w / 2), y = Math.floor((p.y - 300) / s.q + s.h / 2);
    if (x < 0 || y < 0 || x >= s.w || y >= s.h) return;
    const i = x + y * s.w, n = s.plein.size;
    s.t[i] = tourne(s.t[i]); s.a[i] = 1; this.couler(s);
    if (s.plein.size > n) son.note(Math.min(8, s.plein.size)); else son.page();
  },
  dessin(c, s, t) {
    const x0 = 480 - (s.w * s.q) / 2, y0 = 300 - (s.h * s.q) / 2, r = s.q / 2, yd = y0 + (s.depart + 0.5) * s.q, yf = y0 + (s.fin + 0.5) * s.q, eau = '#9ce4f4', sec = '#5c6478';
    ligne(c, [[30, yd], [x0, yd]], P.encre, r * 0.72); ligne(c, [[30, yd], [x0, yd]], eau, r * 0.5); ligne(c, [[x0 + s.w * s.q, yf], [930, yf]], P.encre, r * 0.72); ligne(c, [[x0 + s.w * s.q, yf], [930, yf]], s.ok ? eau : sec, r * 0.5);
    lune(c, 56, yd, 34, t, 1);
    const e = s.ok ? 1.5 + Math.sin(t * 4) * 0.1 : 1; if (s.ok) lueur(c, 905, yf, 90); poser(c, objet('fleur', s.ok ? 2 : 0), 905, yf, e * 1.2);
    s.t.forEach((m, i) => {
      const x = x0 + ((i % s.w) + 0.5) * s.q, y = y0 + (Math.floor(i / s.w) + 0.5) * s.q, plein = s.plein.has(i);
      carre(c, x - r + 3, y - r + 3, s.q - 6, s.q - 6, 14, s.aideT && i === s.aide ? P.miel : '#4c7868', P.encre, 3);
      c.save(); c.translate(x, y); c.rotate(-s.a[i] * Math.PI / 2);
      for (const [k, l] of [[P.encre, r * 0.72], [plein ? eau : sec, r * 0.5]]) { const b = DIRS.filter(([q]) => m & q).map(([, dx, dy]) => [dx * (r - 5), dy * (r - 5)]); c.beginPath(); c.moveTo(...b[0]); c.quadraticCurveTo(0, 0, ...b[1]); c.lineCap = 'butt'; c.lineWidth = l; c.strokeStyle = k; c.stroke(); }
      if (plein) { const k = (t * 1.2 + i * 0.3) % 1; c.globalAlpha = 1 - Math.abs(k - 0.5) * 2; remplir(c, rond((k - 0.5) * 10, 0, 4), '#ffffff'); c.globalAlpha = 1; }
      c.restore();
    });
  },
  avance: () => '',
};

const lampions = {
  nom: 'Les lampions coquins', energie: 2, fond: ['#24204c', '#6a4a78'], consigne: 'Un lampion change aussi ses voisins. Allume-les tous.',
  creer(corse) {
    const n = corse ? 4 : 3, s = { n, l: Array(n * n).fill(true), sol: Array(n * n).fill(false), q: corse ? 98 : 124, a: Array(n * n).fill(0), bout: 0, aide: 0 };
    for (const i of rng.shuffle(s.l.map((_, k) => k)).slice(0, corse ? 5 : 3)) this.change(s, i);
    return s;
  },
  voisins: (s, i) => { const x = i % s.n, y = (i / s.n) | 0, r = [i]; if (x) r.push(i - 1); if (x < s.n - 1) r.push(i + 1); if (y) r.push(i - s.n); if (y < s.n - 1) r.push(i + s.n); return r; },
  change(s, i) { for (const k of this.voisins(s, i)) { s.l[k] = !s.l[k]; s.a[k] = 1; } s.sol[i] = !s.sol[i]; },
  centre: (s, i) => ({ x: 480 + ((i % s.n) - (s.n - 1) / 2) * s.q, y: 304 + (((i / s.n) | 0) - (s.n - 1) / 2) * s.q }),
  indice(s) { s.aide = 3; },
  maj(s, dt, p, o) {
    s.aide = Math.max(0, s.aide - dt);
    for (let i = 0; i < s.a.length; i++) s.a[i] = Math.max(0, s.a[i] - dt * 4);
    if (s.bout) { if ((s.bout -= dt) <= 0) s.fini = true; return; }
    if (!p.pressed) return;
    const i = s.l.findIndex((_, k) => dist(this.centre(s, k), p) < s.q * 0.48);
    if (i < 0) return;
    this.change(s, i); s.aide = 0; son.note(s.l.filter(Boolean).length);
    if (s.l.every(Boolean)) { s.bout = 1.4; son.palier(); o.eclat(480, 300, 50); }
  },
  dessin(c, s, t) {
    const cible = s.aide ? s.sol.indexOf(true) : -1, g = s.q / 124;
    for (let y = 0; y < s.n; y++) { const a = this.centre(s, y * s.n); ligne(c, [[200, a.y - 54 * g], [480, a.y - 42 * g], [760, a.y - 54 * g]], P.encre, 4); }
    s.l.forEach((on, i) => {
      const { x, y } = this.centre(s, i), b = Math.sin(t * 1.5 + i) * 0.05 + s.a[i] * Math.sin(t * 30) * 0.08;
      if (on) lueur(c, x, y, 84 * g, 0.9);
      c.save(); c.translate(x, y - 44 * g); c.rotate(b); c.scale(g, g); c.translate(0, 44);
      if (i === cible) peindre(c, rond(0, 4, 56 + Math.sin(t * 7) * 3), null, P.lueur, 6);
      peindre(c, rond(0, 4, 42, 38), on ? '#ffd680' : '#5c5480', P.encre, 5); for (const q of [-18, 18]) { c.globalAlpha = 0.4; peindre(c, rond(0, 4, Math.abs(q), 38), null, P.encre, 2.5); c.globalAlpha = 1; } carre(c, -17, -42, 34, 10, 4, P.canard, P.encre, 4); carre(c, -17, 38, 34, 10, 4, P.canard, P.encre, 4);
      if (on) { for (const q of [-1, 1]) remplir(c, rond(q * 13, 0, 4, 5.5), P.encre); ligne(c, [[-8, 14], [0, 20], [8, 14]], P.encre, 3.4); } else for (const q of [-1, 1]) ligne(c, [[q * 13 - 6, 1], [q * 13, 4], [q * 13 + 6, 1]], P.encre, 3.4);
      c.restore();
    });
    dessinerPipoute(c, 110, 505, 0.74, t, s.bout ? 'salut' : 'repos', { regard: 1 }); dessinerLoup(c, 850, 505, 1.15, t, s.bout ? 'joie' : 'assis', { miroir: true });
  },
  avance: (s) => `${s.l.filter(Boolean).length} / ${s.l.length} allumés`,
};

const MOTIFS = [[0, 1], [0, 1, 2], [0, 0, 1], [0, 1, 1], [0, 1, 2, 1], [0, 0, 1, 1], [0, 1, 0, 2], [0, 1, 2, 3], [0, 0, 1, 2]];
const collier = {
  nom: 'Le collier magique', energie: 2, fond: ['#4c2c5c', '#b0708c'], consigne: 'Quelle perle vient ensuite ?',
  creer(corse) { return { m: 1, total: corse ? 10 : 5, corse, ...this.question(1, corse), pause: 0 }; },
  question(m, corse) {
    const max = Math.min(MOTIFS.length, (corse ? 5 : 2) + m * 2), motif = MOTIFS[rng.int(0, max - 1)], k = tirer(4), d = rng.int(0, motif.length - 1), n = Math.max(6, motif.length * 2) + (m > 2 ? 1 : 0);
    return { k, suite: Array.from({ length: n }, (_, i) => motif[(i + d) % motif.length]), rep: motif[(n + d) % motif.length], choix: rng.shuffle([0, 1, 2, 3]), non: [] };
  },
  indice(s) { const x = s.choix.find((i) => i !== s.rep && !s.non.includes(i)); if (x !== undefined) s.non.push(x); },
  maj(s, dt, p, o) {
    if (s.pause) { if ((s.pause = Math.max(0, s.pause - dt)) === 0) { if (s.m >= s.total) s.fini = true; else { s.m++; Object.assign(s, this.question(s.m, s.corse)); } } return; }
    if (!p.pressed || Math.abs(p.y - 430) > 62) return;
    const i = s.choix[[0, 1, 2, 3].find((j) => Math.abs(p.x - (270 + j * 140)) < 62)];
    if (i === undefined || s.non.includes(i)) return;
    if (i === s.rep) { s.pause = 1.3; son.palier(); o.eclat(120 + s.suite.length * 80, 235, 26); } else { s.non.push(i); son.page(); o.mot(480, 330, 'Pas celle-là'); }
  },
  dessin(c, s, t) {
    const n = s.suite.length + 1, q = Math.min(96, 860 / n), x = (i) => 480 + (i - (n - 1) / 2) * q, y = (i) => 235 + Math.cos(((i - (n - 1) / 2) / n) * 3) * 34 + Math.sin(t * 1.6 + i) * 2;
    ligne(c, Array.from({ length: n }, (_, i) => [x(i), y(i)]), P.encre, 8); ligne(c, Array.from({ length: n }, (_, i) => [x(i), y(i)]), P.miel, 4);
    for (let i = 0; i < n; i++) { const der = i === n - 1; peindre(c, rond(x(i), y(i), q * 0.46), der ? (s.pause ? P.miel : '#6a4a7c') : P.creme, P.encre, 4); if (der && !s.pause) ecrire(c, '?', x(i), y(i) + 2, 38 + Math.sin(t * 4) * 3, P.miel); else poser(c, objet(PIECES[s.k[der ? s.rep : s.suite[i]]].objet), x(i), y(i), q / 88); }
    s.choix.forEach((i, j) => { const X = 270 + j * 140, non = s.non.includes(i); c.globalAlpha = non ? 0.25 : 1; carre(c, X - 56, 374, 112, 112, 24, P.creme, P.encre, 5); poser(c, objet(PIECES[s.k[i]].objet), X, 430, 1.3); c.globalAlpha = 1; });
  },
  avance: (s) => `${s.m} / ${s.total}`,
};

const BLOC = (i, j) => ((i >> 2) >> 1) === ((j >> 2) >> 1) && ((i & 3) >> 1) === ((j & 3) >> 1);
const gene = (i, j) => i !== j && (i >> 2 === j >> 2 || (i & 3) === (j & 3) || BLOC(i, j));
const solutions = (g) => { const i = g.indexOf(-1); if (i < 0) return 1; let n = 0; for (let v = 0; v < 4 && n < 2; v++) if (!g.some((w, j) => w === v && gene(i, j))) { g[i] = v; n += solutions(g); g[i] = -1; } return n; };
const armoire = {
  nom: 'L\'armoire bien rangée', energie: 2, fond: ['#3c4468', '#8c8098'], consigne: 'Un de chaque par ligne, par colonne et par carré.',
  creer(corse) {
    const p = rng.shuffle([0, 1, 2, 3]), lig = [...rng.shuffle([0, 1]), ...rng.shuffle([2, 3])], col = [...rng.shuffle([0, 1]), ...rng.shuffle([2, 3])], base = [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0];
    const sol = Array.from({ length: 16 }, (_, i) => p[base[lig[i >> 2] * 4 + col[i & 3]]]), g = [...sol];
    let vides = 0; // on retire tant qu'il reste une seule solution
    for (const i of rng.shuffle(sol.map((_, k) => k))) { if (vides >= (corse ? 11 : 7)) break; g[i] = -1; if (solutions([...g]) === 1) vides++; else g[i] = sol[i]; }
    return { k: tirer(4), sol, g, fixe: g.map((v) => v >= 0), c: 0, bout: 0, pop: -1, popT: 0 };
  },
  mal: (s, i) => s.g[i] >= 0 && s.g.some((v, j) => v === s.g[i] && gene(i, j)),
  centre: (i) => ({ x: 480 + ((i & 3) - 1.5) * 96 + ((i & 3) > 1 ? 5 : -5), y: 300 + ((i >> 2) - 1.5) * 96 + (i > 7 ? 5 : -5) }),
  indice(s) { const i = s.g.findIndex((v, k) => v !== s.sol[k] && !s.fixe[k]); if (i >= 0) { s.g[i] = s.sol[i]; s.fixe[i] = true; s.pop = i; s.popT = 1; } },
  maj(s, dt, p, o) {
    s.popT = Math.max(0, s.popT - dt);
    if (s.bout) { if ((s.bout -= dt) <= 0) s.fini = true; return; }
    if (s.g.every((v, i) => v === s.sol[i])) { s.bout = 1.3; son.lune(); o.eclat(480, 300, 40); return; }
    if (!p.pressed) return;
    for (let k = 0; k < 4; k++) if (dist({ x: 130, y: 156 + k * 98 }, p) < 48) { s.c = k; son.page(); return; }
    const i = s.g.findIndex((_, k) => { const q = this.centre(k); return Math.abs(q.x - p.x) < 48 && Math.abs(q.y - p.y) < 48; });
    if (i < 0 || s.fixe[i]) return;
    s.g[i] = s.g[i] === s.c ? -1 : s.c; s.pop = i; s.popT = 0.3;
    if (s.g[i] >= 0) { son.note(s.c * 2); if (!this.mal(s, i)) { const q = this.centre(i); o.eclat(q.x, q.y, 5); } } else son.page();
  },
  dessin(c, s, t) {
    carre(c, 264, 84, 432, 432, 24, P.bois, P.encre, 6);
    for (let i = 0; i < 16; i++) {
      const { x, y } = this.centre(i), mal = this.mal(s, i);
      carre(c, x - 44, y - 44, 88, 88, 12, mal ? '#f7b0b0' : s.fixe[i] ? '#e0c49c' : P.creme, P.encre, 3);
      if (s.g[i] >= 0) poser(c, objet(PIECES[s.k[s.g[i]]].objet), x, y, 1.05 + (i === s.pop ? s.popT * 0.6 : 0) + (s.bout ? Math.sin(t * 8 + i) * 0.08 : 0));
    }
    for (let k = 0; k < 4; k++) { const y = 156 + k * 98, oui = k === s.c; peindre(c, rond(130, y, oui ? 46 : 40), oui ? P.miel : P.creme, P.encre, oui ? 6 : 4); poser(c, objet(PIECES[s.k[k]].objet), 130, y, 1.1); }
    dessinerLoup(c, 830, 500, 1.25, t, s.bout ? 'joie' : 'assis', { miroir: true });
  },
  avance: (s) => `${s.g.filter((v) => v >= 0).length} / 16`,
};

// La balance : on range du plus léger au plus lourd
const POSE = { x: 780, y: 462, w: 160, h: 54 };
const balance = {
  nom: 'La balance', energie: 2, fond: ['#2c5060', '#a89880'], consigne: 'Pose deux objets pour les comparer. Puis range-les en bas.',
  creer(corse) { const n = corse ? 5 : 3, k = tirer(n), poids = rng.shuffle(Array.from({ length: n }, (_, i) => i + 1)); return { n, o: k.map((o, i) => ({ o, p: poids[i], ou: 'etagere', i })), pris: null, x: 0, y: 0, a: 0, bout: 0, dit: 0 }; },
  place(s, q) { if (q === s.pris) return { x: s.x, y: s.y }; if (q.ou === 'etagere') return { x: 480 + (q.i - (s.n - 1) / 2) * 110, y: 128 }; if (q.ou === 'gauche' || q.ou === 'droite') { const d = q.ou === 'gauche' ? -1 : 1; return { x: 480 + d * 170, y: 288 + d * s.a * 120 }; } return { x: this.caseX(s, +q.ou), y: 470 }; },
  caseX: (s, i) => 470 + (i - (s.n - 1) / 2) * 104,
  indice(s, o) { s.dit = 3; },
  maj(s, dt, p, o) {
    s.dit = Math.max(0, s.dit - dt);
    const lourd = (c) => s.o.find((q) => q.ou === c && q !== s.pris)?.p ?? 0;
    s.a += (clamp((lourd('droite') - lourd('gauche')) * 0.09, -0.34, 0.34) - s.a) * (1 - Math.exp(-5 * dt));
    if (s.bout) { if ((s.bout -= dt) <= 0) s.fini = true; return; }
    if (p.pressed) {
      const q = s.o.find((z) => dist(this.place(s, z), p) < 50);
      if (q) { s.pris = q; son.page(); s.x = p.x; s.y = p.y; } else if (sur(p, POSE) && s.o.every((z) => z.ou.length === 1)) {
        if (s.o.every((z) => z.p === +z.ou + 1)) { s.bout = 1.4; son.palier(); o.eclat(470, 460, 40); o.mot(480, 380, 'Parfaitement rangé !'); } else { son.note(1); o.mot(480, 380, 'Presque ! Compare encore'); }
      }
    }
    if (!s.pris) return;
    if (p.down) { s.x = p.x; s.y = p.y; return; }
    const q = s.pris; s.pris = null;
    let ou = 'etagere';
    if (s.y > 410) { let m = 90; for (let i = 0; i < s.n; i++) { const d = Math.abs(s.x - this.caseX(s, i)); if (d < m) { m = d; ou = String(i); } } } else if (s.y > 190 && Math.abs(s.x - 480) < 330) ou = s.x < 480 ? 'gauche' : 'droite';
    const la = ou !== 'etagere' && s.o.find((z) => z !== q && z.ou === ou);
    if (la) la.ou = q.ou; // ils échangent leurs places
    q.ou = ou; son.note(q.p * 2 - 1);
  },
  dessin(c, s, t) {
    carre(c, 480 - s.n * 60, 164, s.n * 120, 13, 5, P.bois, P.encre, 4);
    ligne(c, [[480, 396], [480, 216]], P.encre, 20); ligne(c, [[480, 396], [480, 216]], P.miel, 11); carre(c, 410, 386, 140, 18, 8, P.mielFonce, P.encre, 4);
    const y = (d) => 216 + d * s.a * 120;
    ligne(c, [[310, y(-1)], [650, y(1)]], P.encre, 17); ligne(c, [[310, y(-1)], [650, y(1)]], P.miel, 9); etoile(c, 480, 216, 20, P.creme, s.a, 4);
    for (const d of [-1, 1]) { const x = 480 + d * 170, Y = y(d); ligne(c, [[x - 66, Y + 110], [x, Y], [x + 66, Y + 110]], P.encre, 3); peindre(c, rond(x, Y + 112, 76, 14), P.mielFonce, P.encre, 4); }
    for (let i = 0; i < s.n; i++) { const x = this.caseX(s, i); carre(c, x - 46, 424, 92, 92, 18, 'rgba(255,243,220,0.35)', P.encre, 4); }
    ecrire(c, 'léger', this.caseX(s, 0), 410, 17); ecrire(c, 'lourd', this.caseX(s, s.n - 1), 410, 17);
    for (const q of s.o) { const z = this.place(s, q); poser(c, objet(PIECES[q.o].objet), z.x, z.y + (q.ou === 'gauche' || q.ou === 'droite' ? 8 : 0), q === s.pris ? 1.5 : 1.22); if (s.dit) { peindre(c, rond(z.x + 30, z.y - 28, 15), P.lueur, P.encre, 3); ecrire(c, q.p, z.x + 30, z.y - 27, 18, P.encre); } }
    bouton(c, POSE, 'C\'est rangé', s.o.every((z) => z.ou.length === 1));
    dessinerLoup(c, 90, 500, 0.95, t, s.bout ? 'joie' : 'assis');
  },
  avance: () => '',
};
export const MALINS = { ruisseau, lampions, collier, armoire, balance };
