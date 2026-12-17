// Petits jeux de repos : rien à chercher, rien à rater. Même forme que dans jeux.js.
import { rng, clamp } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { lune } from './decor.js';
import { dessinerBulle } from './pets.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ligne, etoile, TAU, dist, poser, objet, carre, lueur, bouton, sur } from './jeux-outils.js';

const FINI = { x: 794, y: 446, w: 140, h: 54 }, DEFAIRE = { x: 794, y: 382, w: 140, h: 50 };
const hasard = (i) => { const v = Math.sin(i * 12.9898) * 43758.5; return v - Math.floor(v); };
const ciel = (c, n = 46, h = 420) => { for (let i = 0; i < n; i++) { c.globalAlpha = 0.5 + (i % 4) * 0.12; remplir(c, rond(hasard(i + 1) * 960, 84 + hasard(i + 90) * h, 1 + (i % 3) * 0.7), P.creme); } c.globalAlpha = 1; };

const nuages = {
  nom: 'Chasser les nuages', energie: 0, fond: ['#141a44', '#4c4c8c'], consigne: 'Passe le doigt pour dégager le ciel. Quelqu\'un dort derrière.',
  creer: (corse) => ({ n: Array.from({ length: corse ? 70 : 38 }, () => ({ x: rng.range(170, 790), y: rng.range(130, 470), r: rng.range(52, 82), v: 1, dx: 0, f: rng.range(0, 6) })) }),
  maj(s, dt, p, o) {
    for (const n of s.n) {
      if (n.v <= 0) continue;
      if (p.down && dist(n, p) < n.r + 16) {
        n.v -= dt * 2.2; n.dx += (n.x >= p.x ? 1 : -1) * dt * 90;
        if (n.v <= 0) { son.note(rng.int(1, 7)); o.eclat(n.x + n.dx, n.y, 5); }
      }
    }
    s.fini = s.n.every((n) => n.v <= 0);
  },
  dessin(c, s, t) {
    ciel(c);
    lueur(c, 480, 300, 260, 0.6); lune(c, 480, 300, 112, t, 1);
    for (const n of s.n) if (n.v > 0) { c.globalAlpha = Math.min(1, n.v * 1.4); poser(c, objet('nuage'), n.x + n.dx + Math.sin(t * 0.6 + n.f) * 8, n.y, n.r / 24); } c.globalAlpha = 1;
  },
  avance: (s) => `${s.n.filter((n) => n.v <= 0).length} / ${s.n.length}`,
};

const PETALES = [P.rose, P.miel, '#b592dc', '#ff9f88', '#5fb2c6', P.creme];
const jardin = {
  nom: 'Le petit jardin', energie: 0, fond: ['#4c8ca4', '#c4d8a0'], consigne: 'Garde le doigt appuyé au-dessus d\'un pot pour arroser.',
  creer: (corse) => { const n = corse ? 10 : 6; return { f: Array.from({ length: n }, (_, i) => ({ x: 480 + (i - (n - 1) / 2) * (corse ? 88 : 140), e: 0, k: rng.int(0, 5), n: rng.int(5, 8), h: rng.range(100, 165) })), x: 480, y: 170, eau: false }; },
  maj(s, dt, p, o) {
    s.eau = p.down;
    if (p.down) { s.x = clamp(p.x, 60, 900); s.y = clamp(p.y - 30, 130, 260); }
    for (const f of s.f) if (p.down && Math.abs(f.x - s.x) < 58 && f.e < 1) { f.e = Math.min(1, f.e + dt * 0.5); if (f.e === 1) { son.palier(); o.eclat(f.x, 430 - f.h, 24); } }
    s.fini = s.f.every((f) => f.e >= 1);
  },
  dessin(c, s, t) {
    remplir(c, lisse([[-40, 440], [300, 415], [700, 420], [1000, 440], [1000, 600, 1], [-40, 600, 1]]), P.mousse);
    for (const f of s.f) {
      const h = 12 + f.h * Math.min(1, f.e * 1.25), y = 440 - h, b = Math.sin(t * 1.4 + f.x) * 5 * f.e, o = clamp((f.e - 0.55) / 0.45, 0, 1);
      ligne(c, [[f.x, 450], [f.x + b * 0.4, 440 - h / 2], [f.x + b, y]], P.encre, 10); ligne(c, [[f.x, 450], [f.x + b * 0.4, 440 - h / 2], [f.x + b, y]], '#4f8a54', 5);
      if (f.e > 0.3) for (const q of [-1, 1]) peindre(c, rond(f.x + q * 17, 440 - h * 0.4 - q * 8, 16, 8, q * -0.5), '#6fa86a', P.encre, 3);
      c.save(); c.translate(f.x + b, y);
      if (o) { c.rotate(Math.sin(t + f.x) * 0.1); c.scale(o, o); for (let i = 0; i < f.n; i++) { const a = (i / f.n) * TAU; peindre(c, rond(Math.cos(a) * 24, Math.sin(a) * 24, 17, 13, a), PETALES[f.k], P.encre, 3.4); } peindre(c, rond(0, 0, 15), f.k === 1 ? P.rose : P.miel, P.encre, 3.4); for (const q of [-1, 1]) remplir(c, rond(q * 5, -2, 2.2, 3), P.encre); ligne(c, [[-4, 4], [0, 7], [4, 4]], P.encre, 2.2); } else peindre(c, rond(0, 0, 8 + f.e * 8, 11 + f.e * 8), '#8fc07a', P.encre, 3.4);
      c.restore();
      peindre(c, lisse([[f.x - 34, 446, 1], [f.x + 34, 446, 1], [f.x + 25, 500, 1], [f.x - 25, 500, 1]]), '#c87850', P.encre, 4); carre(c, f.x - 39, 438, 78, 15, 5, '#e09468', P.encre, 4);
    }
    c.save(); c.translate(s.x, s.y); c.rotate(s.eau ? -0.35 : 0);
    if (s.eau) { c.rotate(0.35); for (let i = 0; i < 9; i++) { const k = (t * 1.6 + i / 9) % 1; c.globalAlpha = 1 - k * 0.7; remplir(c, rond(-14 + (i % 3) * 14, 16 + k * 170, 3.4, 6), '#d8f4ff'); } c.globalAlpha = 1; c.rotate(-0.35); }
    c.translate(46, -22); ligne(c, [[22, -26], [52, -18], [44, 18]], P.encre, 12); ligne(c, [[22, -26], [52, -18], [44, 18]], P.canardPale, 6);
    peindre(c, lisse([[-30, 4, 1], [-66, 12], [-70, 20], [-26, 24, 1]]), P.canardPale, P.encre, 4); carre(c, -32, -28, 64, 58, 14, P.canard, P.encre, 4); etoile(c, 0, 2, 12, P.miel, 0.1, 2); c.restore();
  },
  avance: (s) => `${s.f.filter((f) => f.e >= 1).length} / ${s.f.length} fleurs`,
};

const lanternes = {
  nom: 'Les lanternes', energie: 0, fond: ['#131a40', '#5a5490'], consigne: 'Touche chaque lanterne. Elle s\'allume et s\'envole.',
  creer(corse) { const n = corse ? 18 : 9; return { l: Array.from({ length: n }, (_, i) => ({ x: 90 + ((i % 9) + 0.5) * 87 + rng.range(-12, 12), y: (corse ? 375 : 420) + (i > 8 ? 95 : 0) + rng.range(-16, 16), feu: 0, f: rng.range(0, 6), k: i % 4 })), fin: 0 }; },
  maj(s, dt, p, o) {
    for (const l of s.l) {
      if (!l.feu && p.down && dist(l, p) < 44) { l.feu = 0.01; son.note(rng.int(0, 8)); o.eclat(l.x, l.y, 10); }
      if (l.feu) { l.feu = Math.min(1, l.feu + dt); l.y -= dt * 46 * l.feu; }
    }
    if (s.l.every((l) => l.feu) && (s.fin += dt) > 4) s.fini = true;
  },
  dessin(c, s, t) {
    ciel(c, 60, 250); lune(c, 800, 150, 44, t, 1);
    remplir(c, lisse([[-40, 350], [480, 338], [1000, 350], [1000, 600, 1], [-40, 600, 1]]), '#2c3a70');
    for (const l of s.l) if (l.feu) lueur(c, l.x, 350 + (350 - l.y) * 0.3, 46, 0.3 * l.feu);
    for (const l of s.l) {
      const x = l.x + Math.sin(t * 0.8 + l.f) * (l.feu ? 14 : 4), y = l.y + Math.sin(t * 1.6 + l.f) * 3;
      if (l.feu) lueur(c, x, y, 78, l.feu);
      peindre(c, lisse([[x - 16, y + 24, 1], [x - 30, y + 4], [x - 24, y - 20], [x, y - 30], [x + 24, y - 20], [x + 30, y + 4], [x + 16, y + 24, 1]]), (l.feu ? ['#ffd680', '#ffb59c', '#ffe7a8', '#f7a8c0'] : ['#b8945c', '#b07868', '#b09c68', '#a87088'])[l.k], P.encre, 4);
      for (const q of [-12, 2, 15]) ligne(c, [[x - 23, y + q], [x, y + q + 3], [x + 23, y + q]], 'rgba(43,30,58,0.28)', 2); ligne(c, [[x, y - 30], [x, y - 40]], P.encre, 3); remplir(c, rond(x, y - 41, 4), P.miel);
      if (l.feu) { remplir(c, rond(x, y + 8, 7, 11), '#fff6d0'); for (const q of [-1, 1]) remplir(c, rond(x + q * 8, y - 6, 2.4, 3.4), P.encre); } else for (const q of [-1, 1]) ligne(c, [[x + q * 11, y - 4], [x + q * 5, y - 4]], P.encre, 2.6);
      carre(c, x - 15, y + 21, 30, 7, 3, P.bois, P.encre, 3);
    }
  },
  avance: (s) => `${s.l.filter((l) => l.feu).length} / ${s.l.length}`,
};

const sable = {
  nom: 'Le jardin de sable', energie: 0, fond: ['#caa878', '#ecd6a8'], consigne: 'Dessine dans le sable avec ton doigt. Il n\'y a rien à réussir.',
  creer: () => ({ t: [], n: 0, trait: null, pierres: Array.from({ length: 4 }, (_, i) => ({ x: 130 + i * 175 + rng.range(-40, 40), y: rng.range(170, 450), r: rng.range(26, 42), k: i % 3 })) }),
  maj(s, dt, p, o) {
    if (p.pressed && sur(p, FINI) && s.n > 20) { s.fini = true; return; }
    if (p.pressed && sur(p, DEFAIRE)) { s.t = []; s.n = 0; s.trait = null; son.page(); return; }
    if (!p.down) { s.trait = null; return; }
    if (p.y < 90 || (p.x > 780 && p.y > 372)) return;
    if (!s.trait) { s.trait = [[p.x, p.y, 0]]; s.t.push(s.trait); return; }
    const [x, y] = s.trait.at(-1), d = Math.hypot(p.x - x, p.y - y);
    if (d < 9) return;
    const a = Math.atan2(p.y - y, p.x - x);
    if (s.trait.length === 1) s.trait[0][2] = a;
    s.trait.push([p.x, p.y, a]);
    if (++s.n % 14 === 0) son.note(rng.int(0, 5));
    if (s.n > 1100) { s.n -= s.t[0].length; s.t.shift(); }
  },
  dessin(c, s, t) {
    carre(c, 18, 84, 924, 440, 26, 'rgba(255,243,220,0.25)', P.bois, 7);
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const tr of s.t) if (tr.length > 1) {
      c.beginPath(); for (const [x, y] of tr) c.lineTo(x, y); c.lineWidth = 46; c.strokeStyle = '#e6cc9a'; c.stroke();
      for (const [dec, k] of [[1.6, 'rgba(255,246,214,0.9)'], [0, '#b08c5c']]) { c.beginPath(); for (let i = -2; i <= 2; i++) tr.forEach(([x, y, a], j) => { const X = x - Math.sin(a) * i * 9, Y = y + Math.cos(a) * i * 9 + dec; if (j) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.lineWidth = 2.6; c.strokeStyle = k; c.stroke(); }
    }
    for (const q of s.pierres) { remplir(c, rond(q.x + 5, q.y + q.r * 0.6, q.r * 1.1, q.r * 0.4), 'rgba(43,30,58,0.2)'); peindre(c, rond(q.x, q.y, q.r, q.r * 0.74), ['#8c8ca4', '#a4988c', '#78909c'][q.k], P.encre, 4); remplir(c, rond(q.x - q.r * 0.3, q.y - q.r * 0.3, q.r * 0.3, q.r * 0.14, -0.4), 'rgba(255,255,255,0.4)'); for (const z of [-1, 1]) ligne(c, [[q.x + z * 11 - 4, q.y], [q.x + z * 11, q.y + 3], [q.x + z * 11 + 4, q.y]], P.encre, 2.6); }
    dessinerLoup(c, 866, 350, 0.95, t, 'dodo');
    bouton(c, DEFAIRE, 'Lisser'); bouton(c, FINI, 'C\'est doux !', s.n > 20);
  },
  avance: () => '',
};

const CORDES = 9, corde = (i) => 250 + i * 58;
// Le cadre de la harpe, et la hauteur de la même courbe à un x donné : les cordes vont toujours d'un bois à l'autre.
const HAUT_HARPE = [[196, 500], [176, 300], [196, 130], [330, 96], [560, 150], [790, 120]], BAS_HARPE = [[196, 500], [420, 496], [640, 380], [790, 120]];
function yCourbe(pts, x, debut = 0) {
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  let mieux = 0, ecart = Infinity;
  for (let i = debut; i < pts.length - 1; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let j = 0; j <= 60; j++) {
      const t = j / 60, u = 1 - t, v = (k) => u * u * u * b[k] + 3 * u * u * t * (b[k] + (c[k] - a[k]) / 6) + 3 * u * t * t * (c[k] - (d[k] - b[k]) / 6) + t * t * t * c[k];
      const e = Math.abs(v(0) - x);
      if (e < ecart) { ecart = e; mieux = v(1); }
    }
  }
  return mieux;
}
const ATTACHES = Array.from({ length: CORDES }, (_, i) => [yCourbe(HAUT_HARPE, corde(i), 2), yCourbe(BAS_HARPE, corde(i))]);
const harpe = {
  nom: 'La harpe de lune', energie: 0, fond: ['#1c2450', '#7a6aa8'], consigne: 'Glisse le doigt sur les cordes. Tout sonne juste.',
  creer: (corse) => ({ v: Array(CORDES).fill(0), n: 0, but: corse ? 90 : 40, x: 0 }),
  maj(s, dt, p, o) {
    for (let i = 0; i < CORDES; i++) s.v[i] = Math.max(0, s.v[i] - dt * 0.9);
    if (p.down && p.y > 110 && p.y < 490) {
      for (let i = 0; i < CORDES; i++) if (p.pressed ? Math.abs(p.x - corde(i)) < 22 : (s.x < corde(i)) !== (p.x < corde(i))) { s.v[i] = 1; s.n++; son.note(8 - i); o.eclat(corde(i), p.y, 4); }
    }
    s.x = p.x;
    s.fini = s.n >= s.but;
  },
  dessin(c, s, t) {
    ciel(c, 40); lueur(c, 480, 300, 330, 0.35);
    for (let i = 0; i < CORDES; i++) {
      const x = corde(i), [haut, bas] = ATTACHES[i], d = Math.sin(t * 46) * s.v[i] * 11;
      if (s.v[i]) lueur(c, x, (haut + bas) / 2, 70, s.v[i] * 0.6);
      c.beginPath(); c.moveTo(x, haut); c.quadraticCurveTo(x + d * 2, (haut + bas) / 2, x, bas); c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = P.encre; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = i % 2 ? P.lueur : P.creme; c.stroke();
    }
    ligne(c, HAUT_HARPE, P.encre, 30); ligne(c, HAUT_HARPE, P.miel, 20); ligne(c, BAS_HARPE, P.encre, 30); ligne(c, BAS_HARPE, P.mielFonce, 20);
    for (let i = 0; i < CORDES; i++) for (const y of ATTACHES[i]) peindre(c, rond(corde(i), y, 4.6), i % 2 ? P.lueur : P.creme, P.encre, 2.4); // chevilles
    lune(c, 180, 108, 34, t, 1);
    dessinerPipoute(c, 92, 512, 0.5, t, 'magie', { regard: 1 }); dessinerLoup(c, 880, 512, 0.8, t, 'dodo');
  },
  avance: (s) => `${Math.min(s.n, s.but)} / ${s.but} notes`,
};

const GARNITURES = [
  (c) => { ligne(c, [[0, -4], [6, -18], [14, -22]], P.encre, 4); peindre(c, rond(0, 4, 11), '#d23c46', P.encre, 3); remplir(c, rond(-4, 0, 3), '#ffffff'); },
  (c, t) => { carre(c, -4, -14, 8, 26, 3, '#5fb2c6', P.encre, 3); remplir(c, rond(0, -22, 5, 8 + Math.sin(t * 9)), P.miel); },
  (c) => etoile(c, 0, 0, 14, P.miel, 0.1, 3),
  (c) => peindre(c, lisse([[0, 12, 1], [-13, -2], [-8, -12], [0, -6, 1], [8, -12], [13, -2]]), P.rose, P.encre, 3),
  (c) => peindre(c, lisse([[-14, 11, 1], [-12, 0], [0, -17, 1], [12, 0], [14, 11, 1]]), P.creme, P.encre, 3),
  (c) => { for (const [x, y] of [[-6, 4], [7, 4], [0, -6]]) peindre(c, rond(x, y, 7), '#6a5ab0', P.encre, 2.6); },
  (c) => { peindre(c, lisse([[0, 14, 1], [-11, 0], [-8, -9], [8, -9], [11, 0]]), '#ef5a60', P.encre, 3); peindre(c, lisse([[-9, -9, 1], [0, -16], [9, -9, 1], [0, -5]]), '#6fa86a', P.encre, 2.6); },
  (c) => { peindre(c, rond(0, 0, 12), '#a86c42', P.encre, 3); for (const [x, y] of [[-4, -3], [4, 1], [-1, 6]]) remplir(c, rond(x, y, 2.2), P.boisFonce); },
];
const ETAGES_GATEAU = [[480, 400, 220, 78], [480, 322, 168, 74], [480, 248, 112, 70]];
const surGateau = (p) => ETAGES_GATEAU.some(([x, y, w, h]) => Math.abs(p.x - x) < w - 6 && p.y > y - h * 0.72 && p.y < y + h * 0.5);
const gateau = {
  nom: 'Le gâteau à décorer', energie: 0, fond: ['#8a5a78', '#e8b09c'], consigne: 'Choisis une douceur, pose-la où tu veux.',
  creer: () => ({ g: [], k: 0, parfum: rng.int(0, 2) }),
  place: (i) => ({ x: 76 + (i % 2) * 84, y: 150 + (i >> 1) * 88 }),
  maj(s, dt, p, o) {
    if (!p.pressed) return;
    for (let i = 0; i < 8; i++) if (dist(this.place(i), p) < 41) { s.k = i; son.page(); return; }
    if (sur(p, FINI) && s.g.length > 2) { s.fini = true; return; }
    if (sur(p, DEFAIRE)) { s.g.pop(); son.page(); return; }
    if (surGateau(p) && s.g.length < 80) { s.g.push({ x: p.x, y: p.y, k: s.k }); son.note(s.k); o.eclat(p.x, p.y, 5); }
  },
  dessin(c, s, t) {
    peindre(c, rond(480, 470, 300, 34), P.creme, P.encre, 5);
    const [fonce, clair] = [['#c87850', '#fff3dc'], ['#8a5040', '#f7a8b8'], ['#e0b060', '#b4ecd0']][s.parfum];
    for (const [x, y, w, h] of ETAGES_GATEAU) {
      carre(c, x - w, y - h / 2, w * 2, h, 18, fonce, P.encre, 5); ligne(c, [[x - w + 10, y + 12], [x + w - 10, y + 12]], clair, 7);
      c.beginPath(); c.moveTo(x - w, y - h / 2 + 10); c.quadraticCurveTo(x, y - h / 2 - 34, x + w, y - h / 2 + 10); const n = Math.round(w / 22), q = (w * 2) / n; for (let i = 0; i < n; i++) c.quadraticCurveTo(x + w - (i + 0.5) * q, y - h / 2 + (i % 2 ? 46 : 30), x + w - (i + 1) * q, y - h / 2 + 10); c.closePath(); c.fillStyle = clair; c.fill(); c.lineWidth = 5; c.strokeStyle = P.encre; c.stroke();
    }
    for (const g of s.g) { c.save(); c.translate(g.x, g.y); c.scale(1.15, 1.15); GARNITURES[g.k](c, t + g.x); c.restore(); }
    for (let i = 0; i < 8; i++) { const { x, y } = this.place(i); peindre(c, rond(x, y, 35), i === s.k ? P.miel : P.creme, P.encre, i === s.k ? 6 : 4); c.save(); c.translate(x, y); c.scale(1.3, 1.3); GARNITURES[i](c, t); c.restore(); }
    dessinerLoup(c, 866, 358, 1, t, 'joie');
    bouton(c, DEFAIRE, 'Retirer', s.g.length > 0); bouton(c, FINI, 'À table !', s.g.length > 2);
  },
  avance: () => '',
};

const FUSEES = ['#ffd76a', '#f0909c', '#a8f0d0', '#b592dc', '#7fd0f0', '#ff9f88'];
/** Un point du contour d'un cœur, de rayon 1 environ. */
const pointCoeur = (a) => [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
/** Le contour en n points bien espacés. */
export const contourCoeur = (n) => {
  const q = Array.from({ length: 721 }, (_, i) => pointCoeur((i / 720) * TAU)), d = [0];
  for (let i = 1; i < q.length; i++) d.push(d[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  let j = 0; return Array.from({ length: n }, (_, i) => { while (d[j] < (i / n) * d[720]) j++; return q[j]; });
};
const COEURS = [[1, 54, 6], [0.8, 40, 4.4], [0.6, 28, 3.8], [0.4, 17, 3.4], [0.2, 8, 3]].map(([k, n, g]) => [k, contourCoeur(n), g]), PETIT_COEUR = [[1, contourCoeur(32)], [0.62, contourCoeur(18)]];
const PLEIN = new Path2D(); contourCoeur(60).forEach(([x, y], i) => (i ? PLEIN.lineTo(x * 1.1, y) : PLEIN.moveTo(x * 1.1, y))); PLEIN.closePath();
const ROSES = ['#ff8fb0', '#ffd76a', '#ff6f8f', '#ffd0dc'], MONTEE = 1, FINAL = 8.5; // le grand cœur : secondes de montée, puis en tout
/** Le final : un grand cœur qui s'ouvre, bat doucement, reste, puis retombe en étincelles. */
function grandCoeur(c, u, t) {
  if (u < MONTEE) { const y = 500 - (500 - 205) * (u / MONTEE); for (let i = 0; i < 6; i++) { c.globalAlpha = 1 - i / 6; remplir(c, rond(480 + Math.sin(i * 2 + t * 20) * 3, y + i * 13, 6 - i * 0.7), i % 2 ? '#ffd76a' : '#ff8fb0'); } c.globalAlpha = 1; return; }
  const v = u - MONTEE, ouvre = 1 - (1 - Math.min(1, v / 1.1)) ** 3, part = clamp((u - FINAL + 1.5) / 1.5, 0, 1), bat = 1 + Math.max(0, Math.sin(t * 4.2)) ** 6 * 0.05, R = 148 * ouvre * bat;
  for (const [z, a] of [[1.16, 0.1], [1.07, 0.14], [1, 0.32]]) { c.save(); c.translate(480, 205); c.scale(R * z, R * z); c.globalAlpha = a * (1 - part); c.fillStyle = '#ff5c8a'; c.fill(PLEIN); c.restore(); }
  for (const [k, q, g] of COEURS) for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i], chute = part * part * (60 + (i * 37) % 90), brille = 0.55 + 0.45 * Math.sin(t * 7 + i * 1.9 + k * 9);
    c.globalAlpha = (1 - part) * (k === 1 ? 0.75 + brille * 0.25 : brille); remplir(c, rond(480 + x * R * k * 1.1, 205 + y * R * k + chute, g * (0.8 + brille * 0.4)), ROSES[(i + Math.round(k * 10)) % 4]);
  }
  for (let i = 0; i < 10; i++) { const q = (v * 0.35 + i / 10) % 1, a = i * 2.4; c.globalAlpha = (1 - part) * Math.sin(q * Math.PI) * ouvre; c.save(); c.translate(480 + Math.cos(a) * (220 + i * 16), 300 - q * 190 + Math.sin(a) * 50); c.scale(0.7 + (i % 3) * 0.2, 0.7 + (i % 3) * 0.2); remplir(c, COEUR_PLEIN, ROSES[i % 4]); c.restore(); }
  c.globalAlpha = 1;
}
const COEUR_PLEIN = lisse([[0, 10, 1], [-11, -1], [-10, -10], [-3, -10], [0, -4, 1], [3, -10], [10, -10], [11, -1]]);
const artifice = {
  nom: 'Feu d\'artifice', energie: 0, fond: ['#0c0e2c', '#34305c'], consigne: 'Touche le ciel où tu veux une fleur de lumière.',
  creer: (corse) => ({ f: [], n: 0, but: corse ? 40 : 18, pause: 0, final: 0 }),
  maj(s, dt, p, o) {
    if (s.final) {
      const avant = s.final; s.final += dt;
      if (avant < MONTEE && s.final >= MONTEE) { son.motDoux(); o.eclat(480, 205, 40); }
      if (s.final >= FINAL || (p.pressed && s.final > 4)) s.fini = true;
      return;
    }
    s.pause -= dt;
    for (const f of s.f) { const avant = f.t; f.t += dt; if (avant < 0 && f.t >= 0) son.note(rng.int(2, 8)); }
    s.f = s.f.filter((f) => f.t < 2.2);
    if (p.down && s.pause <= 0 && s.n < s.but && p.y > 80) { s.pause = 0.28; s.n++; s.f.push({ x: p.x, y: clamp(p.y, 110, 390), t: -0.55, k: rng.int(0, 5), genre: s.n % 4 === 3 ? 4 : rng.int(0, 3), r: rng.range(95, 150) }); } // un cœur toutes les quatre fusées
    if (s.n >= s.but && !s.f.length) { s.final = 0.01; son.filante(); }
  },
  dessin(c, s, t) {
    ciel(c, 60, 330);
    for (const f of s.f) if (f.t >= 0) lueur(c, f.x, f.y, f.r * 1.7, Math.max(0, 0.5 - f.t * 0.35));
    remplir(c, lisse([[-40, 470], [220, 440], [520, 466], [800, 438], [1000, 466], [1000, 600, 1], [-40, 600, 1]]), '#1c2448');
    for (const f of s.f) {
      if (f.t < 0) { const k = -f.t / 0.55; ligne(c, [[f.x, f.y + (500 - f.y) * k], [f.x, f.y + (500 - f.y) * k + 34]], P.creme, 4); continue; }
      const k = 1 - (1 - Math.min(1, f.t / 1.1)) ** 3, n = f.genre === 2 ? 5 : 18;
      c.globalAlpha = Math.max(0, 1 - f.t / 2.2);
      if (f.genre === 4) { for (const [z, q] of PETIT_COEUR) for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; remplir(c, rond(f.x + x * f.r * k * z, f.y + y * f.r * k * z * 0.92 + f.t * f.t * 12, 4.6 + Math.sin(t * 20 + i) * 1.4), i % 4 ? ROSES[z === 1 ? 0 : 2] : P.creme); } c.globalAlpha = 1; continue; }
      for (let i = 0; i < n * (f.genre === 2 ? 6 : 1); i++) {
        const a = f.genre === 2 ? ((i % 30) / 30) * TAU : (i / n) * TAU, forme = f.genre === 2 ? 0.55 + 0.45 * Math.abs(Math.cos(a * 2.5)) : f.genre === 1 && i % 2 ? 0.55 : 1, r = f.r * k * forme, x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r + f.t * f.t * 16;
        if (f.genre === 3) ligne(c, [[f.x + Math.cos(a) * r * 0.5, f.y + Math.sin(a) * r * 0.5 + f.t * f.t * 8], [x, y]], FUSEES[f.k], 3);
        remplir(c, rond(x, y, 4.5 + Math.sin(t * 20 + i) * 1.4), i % 3 ? FUSEES[f.k] : P.creme);
      }
      c.globalAlpha = 1;
    }
    if (s.final) grandCoeur(c, s.final, t);
    dessinerPipoute(c, 440, 520, 0.5, t, 'salut'); dessinerLoup(c, 540, 520, 0.76, t, 'joie');
    if (s.final > 3) dessinerBulle(c, 540, 428, t, 'Celui-là, il est pour toi.');
  },
  avance: (s) => `${s.n} / ${s.but}`,
};

export const DOUX = { nuages, jardin, lanternes, sable, harpe, gateau, artifice };
