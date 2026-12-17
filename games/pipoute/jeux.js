// Les petits jeux : trente-trois façons de changer d'air. Tous facultatifs, sans chrono ni défaite.
// Ici les douze premiers et le cadre commun. La suite : jeux-doux.js, jeux-faciles.js, jeux-malins.js.
// Chaque jeu : creer(corse) → état ; maj(s, dt, p) fait avancer ; dessin(c, s, t) ne change rien ; s.fini = gagné.
// energie : 0 repos, 1 facile, 2 un peu de réflexion. corse : version plus longue, choisie par la joueuse.
import { rng, clamp, lerp } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { image, lune } from './decor.js';
import { imageTete } from './decor-suite.js';
import { dessinerGarcon } from './oracle.js';
import { PIECES, HABITANTS } from './economie.js';
import { dessinerMotBravo } from './bravos.js';
import { dessinerSpectateurs, A_DEUX } from './loulous.js';
import { polochons } from './jeux-loulous.js';
import { TENDRES } from './jeux-tendres.js';
import { MAISON } from './jeux-maison.js';
import { NOUS } from './jeux-nous.js';
import { BETISES } from './jeux-betises.js';
import { enquete } from './enquete.js';
import { chasse } from './chasse.js';
import { enferme } from './enferme.js';
import { train } from './train.js';
import { RIRES_JEUX } from './jeux-rires.js';
import { HIVER } from './jeux-hiver.js';
import { COCONS } from './jeux-coussins.js';
import { PODIUM } from './jeux-defile.js';
import { GOURMANDS } from './jeux-chocolat.js';
import { TENDRESSE } from './jeux-tendresse.js';
import { COEUR_JEU, dessinerBoutonCalin } from './gros-calin.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, fiole, W, H, TAU, dist, img, poser, objet, ecrire, carre } from './jeux-outils.js';
import { dessinerPet, dessinerBulle, REPLIQUE, DUREE_PET } from './pets.js';
import { DOUCEURS } from './paroles.js';
import { DOUX } from './jeux-doux.js';
import { FACILES } from './jeux-faciles.js';
import { MALINS } from './jeux-malins.js';
import { COCON } from './jeux-cocon.js';
import { RIGOLOS } from './jeux-rigolos.js';
import { livre } from './jeux-livre.js';


// ---------- 0. Repos ----------
const bulles = {
  nom: 'Les bulles', energie: 0, fond: ['#2a4a7c', '#5fa8a8'], consigne: 'Passe le doigt, les bulles chantent.',
  creer(corse) {
    const s = { b: [], n: 0, but: corse ? 60 : 25 };
    for (let i = 0; i < 12; i++) s.b.push(this.bulle(rng.range(110, 500)));
    return s;
  },
  bulle: (y = 600) => ({ x: rng.range(70, 890), y, r: rng.range(26, 52), v: rng.range(16, 38), f: rng.range(0, 6), o: rng.int(0, 15) }),
  maj(s, dt, p, o) {
    for (let i = 0; i < s.b.length; i++) {
      const b = s.b[i];
      b.y -= b.v * dt; b.f += dt;
      if (b.y < -60) s.b[i] = this.bulle();
      else if (p.down && b.y > 80 && dist(b, p) < b.r + 14) { s.n++; son.note(Math.round(8 - b.r / 7)); o.eclat(b.x, b.y, 12); s.b[i] = this.bulle(); }
    }
    s.fini = s.n >= s.but;
  },
  dessin(c, s) {
    for (const b of s.b) {
      const x = b.x + Math.sin(b.f) * 10;
      c.globalAlpha = 0.9; poser(c, objet(PIECES[b.o].objet), x, b.y, b.r / 40); c.globalAlpha = 1;
      c.lineWidth = 3; c.strokeStyle = 'rgba(230,255,250,0.9)'; c.fillStyle = 'rgba(168,240,208,0.2)'; c.beginPath(); c.arc(x, b.y, b.r, 0, TAU); c.fill(); c.stroke();
      remplir(c, rond(x - b.r * 0.4, b.y - b.r * 0.45, b.r * 0.2, b.r * 0.13, -0.6), '#ffffff');
    }
  },
  avance: (s) => `${s.n} / ${s.but}`,
};

const SALETES = [[-120, -150], [-60, -210], [70, -200], [130, -140], [-30, -90], [40, -60], [-95, -60], [95, -80], [0, -165], [-140, -260], [150, -250], [60, -290], [-50, -300], [170, -70]];
const brosse = {
  nom: 'Brosser le loup', energie: 0, fond: ['#7a5a7c', '#d69a84'], consigne: 'Frotte doucement les feuilles dans son poil.',
  creer: (corse) => ({ n: rng.shuffle([...SALETES]).slice(0, corse ? 14 : 8).map(([x, y]) => ({ x: 480 + x, y: 500 + y, v: 1, a: rng.range(-1, 1), k: rng.int(0, 2) })), ax: 0, ay: 0, joie: 0 }),
  maj(s, dt, p, o) {
    s.joie = Math.max(0, s.joie - dt);
    if (p.down && !p.pressed) {
      const m = Math.hypot(p.x - s.ax, p.y - s.ay);
      for (const n of s.n) if (n.v > 0 && dist(n, p) < 52) { n.v -= m / 230; s.joie = 0.5; if (n.v <= 0) { son.note(rng.int(2, 8)); o.eclat(n.x, n.y, 14); } }
    }
    s.ax = p.x; s.ay = p.y;
    s.fini = s.n.every((n) => n.v <= 0);
  },
  dessin(c, s, t) {
    remplir(c, rond(480, 512, 330, 40), '#b87078');
    dessinerLoup(c, 480, 505, 2.35, t, 'assis', { joie: s.joie > 0, regard: Math.sin(t) });
    for (const n of s.n) if (n.v > 0) { c.save(); c.translate(n.x, n.y + (1 - n.v) * 14); c.rotate(n.a + Math.sin(t * 2 + n.x) * 0.1); c.globalAlpha = 0.35 + n.v * 0.65; peindre(c, lisse([[0, 20, 1], [-13, 2], [0, -22, 1], [13, 2]]), [P.mousse, P.miel, P.canardPale][n.k]); ligne(c, [[0, 16], [0, -12]], 'rgba(43,30,58,0.4)', 2.4); c.restore(); }
  },
  avance: (s) => `${s.n.filter((n) => n.v <= 0).length} / ${s.n.length}`,
};

// Vitrail : un petit coloriage. Le dernier dessin s'accroche au mur de l'arbre.
export const COULEURS = ['#f7bb4f', '#f0909c', '#b04a5e', '#b592dc', '#5fb2c6', '#07686a', '#7fae72', '#fff3dc'];
const VERRES = (() => {
  const z = [];
  const part = (r1, r2, a, b) => { const q = new Path2D(); q.arc(0, 0, r2, a, b); q.arc(0, 0, r1, b, a, true); q.closePath(); z.push(q); };
  z.push(rond(0, 0, 34));
  for (let i = 0; i < 8; i++) part(34, 92, (i * TAU) / 8, ((i + 1) * TAU) / 8);
  for (let i = 0; i < 12; i++) part(92, 150, (i * TAU) / 12 + 0.13, ((i + 1) * TAU) / 12 + 0.13);
  for (let i = 0; i < 8; i++) part(150, 190, (i * TAU) / 8 + 0.39, ((i + 1) * TAU) / 8 + 0.39);
  return z;
})();
export function dessinerVitrail(c, x, y, s, couleurs) {
  c.save(); c.translate(x, y); c.scale(s, s);
  VERRES.forEach((v, i) => { c.fillStyle = couleurs[i] < 0 || couleurs[i] === undefined ? '#8ea6b8' : COULEURS[couleurs[i]]; c.fill(v); c.lineWidth = 7; c.strokeStyle = P.encre; c.stroke(v); });
  c.restore();
}
const toucheVerre = (p) => { const x = p.x - 560, y = p.y - 300, r = Math.hypot(x, y), a = (Math.atan2(y, x) + TAU) % TAU, n = (k, d) => Math.floor(((a - d + TAU) % TAU) / (TAU / k)); return r < 34 ? 0 : r < 92 ? 1 + n(8, 0) : r < 150 ? 9 + n(12, 0.13) : r < 190 ? 21 + n(8, 0.39) : -1; };
const vitrail = {
  nom: 'Le vitrail', energie: 0, fond: ['#34305c', '#6a5a94'], consigne: 'Choisis une couleur, peins comme tu veux.',
  creer: () => ({ c: Array(VERRES.length).fill(-1), k: 0 }),
  maj(s, dt, p, o) {
    if (p.pressed) {
      COULEURS.forEach((_, i) => { if (Math.hypot(p.x - (130 + (i % 2) * 84), p.y - (150 + (i >> 1) * 84)) < 40) { s.k = i; son.page(); } });
      if (p.x > 790 && p.y > 440 && s.c.some((v) => v >= 0)) { s.fini = true; return; }
    }
    if (!p.down) return;
    const z = toucheVerre(p);
    if (z >= 0 && s.c[z] !== s.k) { s.c[z] = s.k; son.note(s.k); o.eclat(p.x, p.y, 5); }
  },
  dessin(c, s, t) {
    const h = c.createRadialGradient(560, 300, 80, 560, 300, 300); h.addColorStop(0, 'rgba(255,243,220,0.55)'); h.addColorStop(1, 'rgba(255,243,220,0)'); c.fillStyle = h; c.fillRect(260, 0, 600, 540);
    dessinerVitrail(c, 560, 300, 1, s.c);
    COULEURS.forEach((k, i) => peindre(c, rond(130 + (i % 2) * 84, 150 + (i >> 1) * 84, i === s.k ? 35 + Math.sin(t * 4) * 2 : 26), k, P.encre, i === s.k ? 8 : 5));
    carre(c, 794, 446, 140, 54, 18, s.c.some((v) => v >= 0) ? P.miel : '#6d6784'); ecrire(c, 'Il est beau !', 864, 474, 18, P.encre);
  },
  avance: () => '',
};

// ---------- 1. Facile ----------
const peche = {
  nom: 'Pêche aux poissons-lunes', energie: 1, fond: ['#1c2c5c', '#2f7a90'], consigne: 'Touche l\'eau pour lancer. Quand ça brille, touche encore.',
  creer: (corse) => ({ n: 0, but: corse ? 10 : 5, b: null, f: Array.from({ length: 5 }, (_, i) => ({ x: rng.range(80, 880), y: 320 + i * 38, v: rng.sign() * rng.range(22, 46), r: rng.chance(0.2) ? 2 : 0 })), prise: null }),
  maj(s, dt, p, o) {
    for (const f of s.f) if (f !== s.b?.f) { f.x += f.v * dt; if (f.x < 50 || f.x > 910) { f.v *= -1; f.x = clamp(f.x, 50, 910); } }
    if (s.prise && (s.prise.t -= dt) <= 0) s.prise = null;
    const b = s.b;
    if (b) {
      b.t += dt;
      if (b.f) { // un poisson vient voir, puis mord longtemps
        b.f.x = lerp(b.f.x, b.x + 18, 1 - Math.exp(-2.4 * dt)); b.f.y = lerp(b.f.y, b.y + 30, 1 - Math.exp(-2.4 * dt));
        if (b.etat === 0 && Math.hypot(b.f.x - b.x - 18, b.f.y - b.y - 30) < 12) { b.etat = 1; b.t = 0; son.note(6); }
        else if (b.etat === 1 && b.t > 4) { b.etat = 0; b.f.x += 130 * Math.sign(b.f.v); b.t = 0; }
      } else if (b.t > 0.8) b.f = s.f.reduce((a, f) => (Math.abs(f.x - b.x) < Math.abs(a.x - b.x) ? f : a));
    }
    if (!p.pressed || p.y < 270) return;
    if (b?.etat === 1) {
      s.n++; s.prise = { x: b.x, r: b.f.r, t: 1.4 };
      son.palier(); o.eclat(b.x, b.y, 24);
      Object.assign(b.f, { x: rng.chance(0.5) ? 50 : 910, y: rng.range(330, 480), r: rng.chance(0.2) ? 2 : 0 });
      s.b = null; s.fini = s.n >= s.but;
    } else { s.b = { x: clamp(p.x, 120, 900), y: clamp(p.y, 290, 420), t: 0, f: null, etat: 0 }; son.page(); o.eclat(p.x, p.y, 6); }
  },
  dessin(c, s, t) {
    lune(c, 760, 130, 42, t, 1);
    remplir(c, lisse([[-40, 262], [240, 250], [480, 262], [720, 250], [1000, 262], [1000, 600, 1], [-40, 600, 1]]), '#24607c');
    c.globalAlpha = 0.35; for (let i = 0; i < 9; i++) ligne(c, [[(i * 127 + t * 12) % 960 - 20, 290 + (i % 4) * 58], [(i * 127 + t * 12) % 960, 285 + (i % 4) * 58], [(i * 127 + t * 12) % 960 + 20, 290 + (i % 4) * 58]], '#ffffff', 3); c.globalAlpha = 1;
    for (const f of s.f) { c.save(); c.translate(f.x, f.y + Math.sin(t * 2 + f.y) * 4); if (f.v > 0 && f !== s.b?.f) c.scale(-1, 1); poser(c, objet('poisson', f.r), 0, 0, 0.95); c.restore(); }
    carre(c, -10, 244, 150, 22, 5, P.bois); for (const x of [30, 100]) carre(c, x, 266, 14, 90, 3, P.boisFonce);
    dessinerPipoute(c, 62, 246, 0.44, t, 'repos', { regard: 1 });
    ligne(c, [[84, 214], [128, 160], [158, 128]], P.encre, 8); ligne(c, [[84, 214], [128, 160], [158, 128]], P.bois, 4);
    const b = s.b;
    if (b) {
      const y = b.y + (b.etat === 1 ? 8 + Math.sin(t * 16) * 4 : Math.sin(t * 3) * 3);
      ligne(c, [[158, 128], [(158 + b.x) / 2, (128 + y) / 2 + 26], [b.x, y - 10]], P.creme, 2);
      if (b.etat === 1) { c.globalAlpha = 0.5 + Math.sin(t * 8) * 0.3; peindre(c, rond(b.x, y, 46, 22), null, P.miel, 5); c.globalAlpha = 1; ecrire(c, 'Touche !', b.x, y - 54, 22, P.miel); }
      peindre(c, rond(b.x, y, 9, 11), P.rose); remplir(c, rond(b.x, y - 4, 6, 5), P.creme);
    }
    if (s.prise) poser(c, objet('poisson', s.prise.r), s.prise.x, 250 - Math.sin((1.4 - s.prise.t) * 2.2) * 90, 1.6);
  },
  avance: (s) => `${s.n} / ${s.but}`,
};

const BUISSONS = [[110, 270], [300, 250], [480, 275], [670, 250], [850, 270], [190, 420], [390, 430], [590, 425], [790, 430]];
const cachette = {
  nom: 'Cache-cache avec Viggo et Harry', energie: 1, fond: ['#2c4a6c', '#6ca07c'], consigne: 'Où sont-ils ? Touche les buissons qui gigotent.',
  creer(corse) { return { b: this.ranger(), manche: 1, total: corse ? 4 : 2, t: 0, remue: -1, remueT: 0, rires: [], ouvre: [], pause: 0 }; },
  ranger() { const q = rng.shuffle(['viggo', 'harry', ...rng.shuffle(HABITANTS.map((_, k) => k)).slice(0, 4), null, null, null]); return BUISSONS.map(([x, y], i) => ({ x, y, qui: q[i], vu: 0 })); },
  maj(s, dt, p, o) {
    s.t += dt;
    for (const b of s.b) if (b.vu) b.vu = Math.min(1, b.vu + dt * 3);
    if (s.pause > 0) { if ((s.pause -= dt) <= 0) { if (s.manche >= s.total) s.fini = true; else { s.manche++; s.b = this.ranger(); } } return; }
    if ((s.remueT -= dt) <= 0) { const g = s.b.map((b, i) => i).filter((i) => typeof s.b[i].qui === 'string' && !s.b[i].vu); s.remue = g.length ? rng.pick(g) : -1; s.remueT = 2.6; }
    if (!p.pressed) return;
    const b = s.b.find((q) => !q.vu && Math.hypot(p.x - q.x, p.y - q.y + 25) < 74);
    if (!b) return;
    b.vu = 0.01;
    o.eclat(b.x, b.y - 30, 14);
    if (typeof b.qui === 'string') { son.palier(); o.mot(b.x, b.y - 120, `${b.qui === 'viggo' ? 'Viggo' : 'Harry'} !`); } else { son.note(rng.int(0, 4)); if (b.qui !== null) o.mot(b.x, b.y - 130, `C'est ${HABITANTS[b.qui]} !`); }
    if (s.b.every((q) => typeof q.qui !== 'string' || q.vu)) s.pause = 1.6;
  },
  dessin(c, s, t) {
    remplir(c, lisse([[-40, 250], [300, 225], [660, 230], [1000, 250], [1000, 600, 1], [-40, 600, 1]]), '#57966f'); remplir(c, lisse([[-40, 400], [400, 380], [1000, 400], [1000, 600, 1], [-40, 600, 1]]), P.mousse);
    s.b.forEach((b, i) => {
      const r = !b.vu && i === s.remue && s.remueT > 1.7 ? Math.sin(t * 26) * 5 : 0, h = b.vu * 46;
      if (b.vu && typeof b.qui === 'string') dessinerGarcon(c, b.x, b.y + 24 - h, 0.56, b.qui, { joie: true }); else if (b.vu && b.qui !== null) poser(c, img(`tete${b.qui}`, () => imageTete(b.qui)), b.x, b.y - 36 - h, 1.25);
      for (const trait of [1, 0]) for (const [x, y, q] of [[-34, 0, 30], [0, -16, 36], [34, 0, 30], [0, 12, 32]]) { const z = rond(b.x + x + r, b.y + y, q); if (trait) peindre(c, z, null, P.encre, 6); else remplir(c, z, i % 2 ? '#3f7a68' : P.sapin); }
      for (const [x, y] of [[-30, -6], [6, -26], [30, 4], [-4, 10]]) remplir(c, rond(b.x + x + r, b.y + y, 5), i % 3 ? P.rose : P.miel);
    });
  },
  avance: (s) => (s.total > 1 ? `Cachette ${s.manche} / ${s.total}` : ''),
};

const paires = {
  nom: 'Les paires', energie: 1, fond: ['#5a3c5c', '#a86a78'], consigne: 'Retourne deux cartes pareilles. Prends ton temps.',
  creer(corse) {
    const n = corse ? 9 : 6, col = corse ? 6 : 4, choix = rng.shuffle(PIECES.map((_, k) => k)).slice(0, n), q = rng.shuffle([...choix, ...choix]);
    return { c: q.map((o, i) => ({ o, x: 480 + ((i % col) - (col - 1) / 2) * 122, y: 180 + Math.floor(i / col) * 130, vu: 0, ok: false, ouvert: false })), a: [], attente: 0 };
  },
  maj(s, dt, p, o) {
    for (const k of s.c) k.vu = clamp(k.vu + (k.ouvert ? dt : -dt) * 5, 0, 1);
    if (s.attente > 0 && (s.attente -= dt) <= 0) { for (const i of s.a) s.c[i].ouvert = false; s.a = []; }
    if (!p.pressed) return;
    const i = s.c.findIndex((k) => Math.abs(p.x - k.x) < 56 && Math.abs(p.y - k.y) < 60);
    if (i < 0 || s.c[i].ouvert) return;
    if (s.attente > 0) { for (const j of s.a) s.c[j].ouvert = false; s.a = []; s.attente = 0; }
    s.c[i].ouvert = true; s.a.push(i); son.page();
    if (s.a.length < 2) return;
    const [a, b] = s.a.map((j) => s.c[j]);
    if (a.o === b.o) { a.ok = b.ok = true; s.a = []; son.achat(); o.eclat(a.x, a.y, 14); o.eclat(b.x, b.y, 14); } else s.attente = 1.4;
    s.fini = s.c.every((k) => k.ok);
  },
  dessin(c, s, t) {
    for (const k of s.c) {
      const e = Math.abs(1 - k.vu * 2), face = k.vu > 0.5;
      c.save(); c.translate(k.x, k.y + (k.ok ? Math.sin(t * 3 + k.x) * 3 : 0)); c.scale(Math.max(0.04, e), 1);
      carre(c, -50, -57, 100, 114, 16, face ? (k.ok ? '#ffe9a8' : P.creme) : P.canard, P.encre, 4);
      if (face) poser(c, objet(PIECES[k.o].objet), 0, 0, 1.25); else { peindre(c, rond(0, 0, 28), P.canardFonce); etoile(c, 0, 0, 14, P.miel, 0.1, 2); }
      c.restore();
    }
  },
  avance: (s) => `${s.c.filter((k) => k.ok).length / 2} / ${s.c.length / 2}`,
};

const vol = {
  nom: 'Balade en balai', energie: 1, fond: ['#1c1c48', '#7a5aa0'], consigne: 'Glisse le doigt, Pipoute te suit.',
  creer: (corse) => ({ x: 220, y: 300, n: 0, but: corse ? 60 : 25, o: [], apparition: 0, d: 0, ralenti: 0, vague: 0, pets: [], gaz: 0, bruit: 0.3, k: 0, plainte: -1.2, doux: '' }),
  maj(s, dt, p, o) {
    s.ralenti = Math.max(0, s.ralenti - dt);
    const v = s.ralenti ? 110 : 230;
    s.d += v * dt;
    if ((s.gaz -= dt) <= 0) { s.gaz = 0.2; s.pets.push({ x: s.x - 92, y: s.y + 28, t: 0, k: s.k++ }); }
    if ((s.bruit -= dt) <= 0) { s.bruit = rng.range(0.7, 1.5); son.prout(); }
    for (const q of s.pets) { q.t += dt; q.x -= v * 0.5 * dt; }
    if (s.pets[0]?.t >= DUREE_PET) s.pets.shift();
    const muet = s.plainte < 0; s.plainte += dt; if (muet && s.plainte >= 0) son.voix('loup'); if (s.plainte > 2.8) { s.plainte = -rng.range(14, 20); s.doux = rng.pick(DOUCEURS); } // il se plaint une seule fois, puis ce sont des mots doux
    if (p.down) { s.x = lerp(s.x, clamp(p.x - 30, 110, 640), 1 - Math.exp(-5 * dt)); s.y = lerp(s.y, clamp(p.y, 120, 490), 1 - Math.exp(-5 * dt)); }
    if ((s.apparition -= dt) <= 0) { s.apparition = 0.42; s.vague += 0.45; const nuage = rng.chance(0.14); s.o.push({ x: 1010, y: nuage ? rng.range(130, 480) : 300 + Math.sin(s.vague) * 150, nuage, r: !nuage && rng.chance(0.06) ? 2 : 0 }); }
    for (let i = s.o.length - 1; i >= 0; i--) {
      const q = s.o[i]; q.x -= v * dt;
      if (q.x < -60) { s.o.splice(i, 1); continue; }
      if (Math.hypot(q.x - s.x - 10, q.y - s.y) > (q.nuage ? 62 : 56)) continue;
      if (q.nuage) { if (!s.ralenti) { s.ralenti = 0.9; son.note(0); o.mot(q.x, q.y - 40, 'Moelleux !'); o.eclat(q.x, q.y, 12); } } else { s.o.splice(i, 1); s.n += q.r ? 5 : 1; son.cueille(); o.eclat(q.x, q.y, 8); }
    }
    s.fini = s.n >= s.but;
  },
  dessin(c, s, t) {
    for (let i = 0; i < 40; i++) { c.globalAlpha = 0.6; remplir(c, rond((((i * 173 - s.d * (0.1 + (i % 3) * 0.06)) % 980) + 980) % 980, 70 + ((i * 97) % 400), 1 + (i % 3) * 0.7), P.creme); } c.globalAlpha = 1;
    lune(c, 780, 150, 60, t, 1);
    for (let i = 0; i < 6; i++) { const x = (((i * 230 - s.d * 0.35) % 1380) + 1380) % 1380 - 200; remplir(c, rond(x, 560, 190, 70 + (i % 3) * 26), i % 2 ? '#4c4080' : '#3c3268'); }
    for (const q of s.o) poser(c, objet(q.nuage ? 'nuage' : 'etoile', q.r), q.x, q.y + Math.sin(t * 3 + q.x * 0.01) * 4, q.nuage ? 1.9 : 0.95);
    for (const q of s.pets) dessinerPet(c, q.x, q.y, q.t, q.k);
    dessinerPipoute(c, s.x, s.y + 78, 0.52, t, 'balai', { loupSurBalai: true });
    if (s.plainte >= 0) dessinerBulle(c, s.x - 22, s.y - 92, t, s.doux || REPLIQUE);
  },
  avance: (s) => `${Math.min(s.n, s.but)} / ${s.but}`,
};

// ---------- 2. Un peu de réflexion ----------
export const RECETTES = ['Sirop de fou rire', 'Élixir de sieste', 'Soupe d\'arc-en-ciel', 'Thé des retrouvailles', 'Tisane anti-vertige', 'Philtre de câlins', 'Limonade de lune', 'Bouillon de courage', 'Crème de nuage', 'Potion de barbe brillante', 'Nectar de dimanche', 'Infusion de patience'];
const FLACONS = [P.rose, P.lueur, '#b592dc', P.miel, '#5fb2c6', '#ff9f88', '#cfc9de', '#b4ecc0'];
const combi = (n, k) => { const r = []; const f = (d, q) => { if (q.length === k) { r.push(q); return; } for (let i = d; i < n; i++) f(i + 1, [...q, i]); }; f(0, []); return r; };
const bons = (a, b) => a.filter((x) => b.includes(x)).length;
const potion = {
  nom: 'La potion à deviner', energie: 2, fond: ['#3a2850', '#6e4a78'], consigne: 'Choisis trois ingrédients. Le chaudron te dit combien sont bons.',
  creer(corse) {
    const n = corse ? 8 : 6, ing = rng.shuffle(PIECES.map((_, k) => k)).slice(0, n);
    return { ing, secret: rng.shuffle(ing.map((_, i) => i)).slice(0, 3).sort(), choix: [], essais: [], recette: rng.int(0, RECETTES.length - 1), bout: 0, sur: [] };
  },
  place: (s, i) => ({ x: 90 + (i % 2) * 110, y: 150 + (i >> 1) * 98 }),
  maj(s, dt, p, o) {
    if (s.bout > 0) { if ((s.bout -= dt) <= 0) s.fini = true; return; }
    if (!p.pressed) return;
    for (let i = 0; i < s.ing.length; i++) if (dist(p, this.place(s, i)) < 48) {
      if (s.choix.includes(i)) s.choix = s.choix.filter((x) => x !== i); else if (s.choix.length < 3) s.choix.push(i);
      son.note(i);
    }
    if (s.choix.length < 3 || Math.abs(p.x - 470) > 100 || Math.abs(p.y - 490) > 34) return;
    const n = bons(s.choix, s.secret);
    s.essais.unshift({ q: s.choix, n });
    s.choix = [];
    if (n === 3) { s.bout = 2.2; son.palier(); o.eclat(470, 320, 60); o.mot(470, 190, RECETTES[s.recette]); } else { son.achat(); o.eclat(470, 320, 12); }
  },
  // L'indice : un ingrédient sûr.
  indice(s) { const i = s.secret.find((x) => !s.sur.includes(x)); if (i !== undefined) s.sur.push(i); },
  restantes: (s) => combi(s.ing.length, 3).filter((q) => s.essais.every((e) => bons(e.q, q) === e.n)).length,
  dessin(c, s, t) {
    s.ing.forEach((k, i) => {
      const { x, y } = this.place(s, i), pris = s.choix.includes(i);
      peindre(c, rond(x, y, 42), pris ? P.miel : P.creme, P.encre, 4); poser(c, objet(PIECES[k].objet), x, y, 1.05);
      if (s.sur.includes(i)) etoile(c, x + 30, y - 30, 13, P.lueur, t, 2);
    });
    const fini = s.bout > 0;
    ombrer(c, lisse([[370, 320], [356, 372], [390, 428], [470, 446], [550, 428], [584, 372], [570, 320]]), '#4a4258', () => remplir(c, lisse([[500, 300], [540, 360], [500, 450], [620, 460], [620, 300]]), '#352e44'));
    peindre(c, rond(470, 318, 108, 24), '#5c5370'); peindre(c, rond(470, 318, 92, 16), fini ? FLACONS[s.recette % 8] : s.essais.length ? FLACONS[s.essais[0].n + 2] : P.lueur);
    for (let i = 0; i < 5; i++) { const k = (t * 0.5 + i / 5) % 1; c.globalAlpha = 1 - k; peindre(c, rond(400 + i * 34, 310 - k * 90, 6 + i * 1.6), P.lueur, P.encre, 2); } c.globalAlpha = 1;
    s.choix.forEach((i, j) => poser(c, objet(PIECES[s.ing[i]].objet), 405 + j * 65, 260 + Math.sin(t * 3 + j) * 5, 1.1));
    if (fini) { c.save(); c.translate(470, 250); c.scale(2.6, 2.6); fiole(c, 0, 0, FLACONS[s.recette % 8], t, 1); c.restore(); } else { carre(c, 375, 462, 190, 54, 18, s.choix.length === 3 ? P.miel : '#6d6784'); ecrire(c, 'Mélanger', 470, 490, 21, s.choix.length === 3 ? P.encre : P.creme); }
    carre(c, 650, 100, 284, 400, 20, 'rgba(43,30,58,0.6)', null); ecrire(c, 'Essais', 792, 126, 18);
    s.essais.slice(0, 6).forEach((e, r) => { const y = 168 + r * 56; e.q.forEach((i, j) => poser(c, objet(PIECES[s.ing[i]].objet), 685 + j * 46, y, 0.66)); ecrire(c, `${e.n} bon${e.n > 1 ? 's' : ''}`, 874, y, 20, e.n > 1 ? P.lueur : e.n ? P.miel : P.rose); });
    if (!s.essais.length) ecrire(c, 'Rien encore', 792, 176, 16, '#b9b0c8'); else if (!fini) { const n = this.restantes(s); ecrire(c, n > 1 ? `Encore ${n} mélanges possibles` : 'Plus qu\'un mélange possible !', 792, 480, 15, P.creme); }
  },
  avance: () => '',
};

// Dessins d'étoiles : [nom, points (0..100), traits]
export const FIGURES = [
  ['Le Chapeau', [[5, 80], [95, 80], [70, 72], [56, 12], [30, 72]], [[0, 4], [4, 3], [3, 2], [2, 1], [0, 1]]],
  ['Le Cœur', [[50, 92], [10, 48], [22, 14], [50, 32], [78, 14], [90, 48]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]],
  ['Le Chat', [[20, 10], [36, 30], [64, 30], [80, 10], [86, 60], [50, 92], [14, 60]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]]],
  ['Le Poisson', [[6, 50], [38, 20], [70, 46], [96, 18], [96, 80], [38, 80]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 2], [2, 5], [5, 0]]],
  ['La Maison', [[14, 92], [14, 46], [50, 8], [86, 46], [86, 92]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 3]]],
  ['Le Balai', [[6, 8], [56, 56], [66, 94], [94, 66], [84, 88]], [[0, 1], [1, 2], [2, 4], [4, 3], [3, 1]]],
  ['Le Champignon', [[8, 52], [26, 16], [72, 16], [92, 52], [62, 52], [66, 92], [36, 92], [38, 52]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]]],
  ['Le Loup', [[14, 6], [30, 34], [70, 34], [86, 6], [92, 56], [62, 94], [38, 94], [8, 56]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]]],
  ['Le Papillon', [[50, 30], [50, 80], [10, 10], [8, 56], [24, 92], [90, 10], [92, 56], [76, 92]], [[0, 1], [0, 2], [2, 3], [3, 4], [4, 1], [0, 5], [5, 6], [6, 7], [7, 1]]],
  ['La Fiole', [[38, 8], [62, 8], [60, 40], [90, 84], [50, 96], [10, 84], [40, 40]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]]],
];
const memeTrait = (a, b) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
const constellation = {
  nom: 'La constellation perdue', energie: 2, fond: ['#0e1030', '#3a3478'], consigne: 'Relie les étoiles comme sur le petit modèle.',
  creer(corse) {
    const f = rng.int(0, FIGURES.length - 1), pts = FIGURES[f][1].map(([x, y]) => ({ x: 360 + x * 4.9, y: 108 + y * 3.8 }));
    for (let k = 0; k < (corse ? 8 : 0); k++) for (let e = 0; e < 40; e++) { const q = { x: rng.range(340, 900), y: rng.range(110, 500), faux: true }; if (pts.every((a) => dist(a, q) > 70)) { pts.push(q); break; } }
    return { f, pts, faits: [], a: -1, faux: null, aide: 0, bout: 0, x: 0, y: 0 };
  },
  sous: (s, p) => s.pts.findIndex((q) => dist(q, p) < 34),
  relier(s, b, o) {
    const t = [s.a, b];
    if (s.faits.some((x) => memeTrait(x, t))) { s.a = b; return; }
    if (FIGURES[s.f][2].some((x) => memeTrait(x, t))) { s.faits.push(t); s.a = b; s.aide = 0; son.note(s.faits.length); o.eclat(s.pts[b].x, s.pts[b].y, 8); } else { s.faux = { t, v: 1 }; s.a = b; son.page(); }
    if (s.faits.length === FIGURES[s.f][2].length) { s.bout = 2.4; son.lune(); o.mot(605, 80, FIGURES[s.f][0]); }
  },
  maj(s, dt, p, o) {
    if (s.bout > 0) { if ((s.bout -= dt) <= 0) s.fini = true; return; }
    s.aide += dt;
    if (s.faux && (s.faux.v -= dt * 2) <= 0) s.faux = null;
    s.x = p.x; s.y = p.y;
    const i = p.down ? this.sous(s, p) : -1;
    if (i < 0) return;
    if (p.pressed && s.a < 0) { s.a = i; son.note(0); } else if (i !== s.a) { if (s.a >= 0) this.relier(s, i, o); else s.a = i; }
  },
  indice(s) { s.aide = 99; },
  prochain: (s) => { const r = FIGURES[s.f][2].filter((x) => !s.faits.some((y) => memeTrait(x, y))); return r.find((x) => x.includes(s.a)) ?? r[0]; },
  dessin(c, s, t) {
    const [nom, pts, traits] = FIGURES[s.f];
    carre(c, 40, 130, 240, 250, 22, 'rgba(255,243,220,0.1)', 'rgba(255,243,220,0.35)', 2);
    for (const [a, b] of traits) ligne(c, [[70 + pts[a][0] * 1.8, 160 + pts[a][1] * 1.8], [70 + pts[b][0] * 1.8, 160 + pts[b][1] * 1.8]], P.lueur, 3);
    for (const [x, y] of pts) remplir(c, rond(70 + x * 1.8, 160 + y * 1.8, 5), P.creme);
    ecrire(c, s.bout ? nom : 'Le modèle', 160, 410, 18);
    if (s.faux) { c.globalAlpha = s.faux.v; ligne(c, s.faux.t.map((i) => [s.pts[i].x, s.pts[i].y]), P.rose, 4); c.globalAlpha = 1; }
    for (const q of s.faits) ligne(c, q.map((i) => [s.pts[i].x, s.pts[i].y]), s.bout ? P.miel : P.lueur, 5);
    const aide = s.aide > 9 && !s.bout ? this.prochain(s) : null;
    s.pts.forEach((q, i) => etoile(c, q.x, q.y, (i === s.a ? 17 : 12) + (aide?.includes(i) ? 4 + Math.sin(t * 7) * 4 : Math.sin(t * 2 + i)), i === s.a || aide?.includes(i) ? P.miel : P.creme, 0.1 * Math.sin(t + i), 2));
  },
  avance: (s) => `${s.faits.length} / ${FIGURES[s.f][2].length}`,
};

const croise = (a, b, c, d) => { if (a === c || a === d || b === c || b === d) return false; const o = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const laine = {
  nom: 'Démêler la laine', energie: 2, fond: ['#6a4058', '#b8788c'], consigne: 'Déplace les pelotes pour que les fils ne se croisent plus.',
  creer(corse) {
    const n = corse ? 9 : 6, sol = [], traits = [];
    while (sol.length < n) { const q = { x: rng.range(140, 820), y: rng.range(130, 480) }; if (sol.every((a) => dist(a, q) > 95)) sol.push(q); }
    const tous = combi(n, 2).sort(([a, b], [c, d]) => dist(sol[a], sol[b]) - dist(sol[c], sol[d]));
    for (const [a, b] of tous) if (traits.length < n * 1.55 && !traits.some(([c, d]) => croise(sol[a], sol[b], sol[c], sol[d]))) traits.push([a, b]);
    const s = { n: [], t: traits, pris: -1, k: 0 };
    do { const ordre = rng.shuffle(sol.map((_, i) => i)); s.n = []; ordre.forEach((i, k) => { const a = (k / n) * TAU; s.n[i] = { x: 480 + Math.cos(a) * 290, y: 305 + Math.sin(a) * 165 }; }); this.noeuds(s); } while (!s.k);
    return s;
  },
  noeuds(s) { s.mal = s.t.map(([a, b]) => s.t.some(([c, d]) => croise(s.n[a], s.n[b], s.n[c], s.n[d]))); s.k = s.mal.filter(Boolean).length; },
  maj(s, dt, p, o) {
    if (p.pressed) { let m = 60; s.pris = -1; s.n.forEach((q, i) => { const d = dist(q, p); if (d < m) { m = d; s.pris = i; } }); if (s.pris >= 0) son.page(); }
    if (p.down && s.pris >= 0) { s.n[s.pris].x = clamp(p.x, 50, 910); s.n[s.pris].y = clamp(p.y, 110, 500); const k = s.k; this.noeuds(s); if (s.k < k) { son.note(8 - Math.min(8, s.k)); o.eclat(p.x, p.y, 5); } }
    if (!p.down) { s.pris = -1; if (!s.k) s.fini = true; }
  },
  dessin(c, s, t) {
    s.t.forEach(([a, b], i) => { const q = [[s.n[a].x, s.n[a].y], [s.n[b].x, s.n[b].y]]; ligne(c, q, P.encre, 9); ligne(c, q, s.mal[i] ? P.rose : P.lueur, 5); });
    s.n.forEach((q, i) => poser(c, objet('pelote'), q.x, q.y, i === s.pris ? 1.7 : 1.4 + Math.sin(t * 2 + i) * 0.03));
  },
  avance: (s) => (s.k ? `${s.k} fils emmêlés` : 'Tout est démêlé !'),
};

const labyrinthe = {
  nom: 'Le chemin de la luciole', energie: 2, fond: ['#12203c', '#2c4a5c'], consigne: 'Glisse le doigt pour guider la luciole jusqu\'à la lanterne.',
  creer(corse) {
    const w = corse ? 15 : 10, h = corse ? 8 : 5, q = corse ? 50 : 72, m = Array.from({ length: w * h }, () => 0), pile = [0], vu = new Set(pile);
    while (pile.length) {
      const i = pile.at(-1), x = i % w, y = (i / w) | 0;
      const v = [[1, 0, 1, 2], [-1, 0, 2, 1], [0, 1, 4, 8], [0, -1, 8, 4]].filter(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && !vu.has(i + a + b * w));
      if (!v.length) { pile.pop(); continue; }
      const [a, b, f, g] = rng.pick(v), j = i + a + b * w;
      m[i] |= f; m[j] |= g; vu.add(j); pile.push(j);
    }
    return { w, h, q, m, x0: 480 - (w * q) / 2, y0: 308 - (h * q) / 2, i: 0, x: 0, y: 0, trace: [0], file: [], pas: 0, aide: 0, route: [] };
  },
  centre: (s, i) => [s.x0 + ((i % s.w) + 0.5) * s.q, s.y0 + (((i / s.w) | 0) + 0.5) * s.q],
  chemin(s, a, b) { // plus court trajet
    const de = new Map([[a, -1]]), f = [a];
    for (const i of f) { if (i === b) break; for (const [bit, d] of [[1, 1], [2, -1], [4, s.w], [8, -s.w]]) if (s.m[i] & bit && !de.has(i + d)) { de.set(i + d, i); f.push(i + d); } }
    const r = []; for (let i = b; i !== a; i = de.get(i)) r.unshift(i); return r;
  },
  indice(s) { s.route = this.chemin(s, s.i, s.m.length - 1).slice(0, 8); s.aide = 5; },
  maj(s, dt, p, o) {
    s.aide = Math.max(0, s.aide - dt);
    if (p.down) { const cx = Math.floor((p.x - s.x0) / s.q), cy = Math.floor((p.y - s.y0) / s.q); if (cx >= 0 && cy >= 0 && cx < s.w && cy < s.h) { const r = this.chemin(s, s.i, cx + cy * s.w); if (r.length <= 5) s.file = r; } }
    if (s.file.length && (s.pas -= dt) <= 0) { s.pas = 0.07; s.i = s.file.shift(); s.trace.push(s.i); if (s.trace.length > 60) s.trace.shift(); if (s.trace.length % 3 === 0) son.note((s.i % s.w) % 9); }
    const [x, y] = this.centre(s, s.i);
    s.x = s.x ? lerp(s.x, x, 1 - Math.exp(-16 * dt)) : x; s.y = s.y ? lerp(s.y, y, 1 - Math.exp(-16 * dt)) : y;
    if (s.i === s.m.length - 1) { s.fini = true; o.eclat(x, y, 40); }
  },
  dessin(c, s, t) {
    carre(c, s.x0 - 10, s.y0 - 10, s.w * s.q + 20, s.h * s.q + 20, 18, '#1c3448', P.encre, 4);
    s.trace.forEach((i, k) => { const [x, y] = this.centre(s, i); c.globalAlpha = 0.25 * (k / s.trace.length); remplir(c, rond(x, y, s.q * 0.3), P.miel); }); c.globalAlpha = 1;
    if (s.aide) for (const i of s.route) { const [x, y] = this.centre(s, i); remplir(c, rond(x, y, 5 + Math.sin(t * 6)), P.lueur); }
    c.beginPath(); for (let i = 0; i < s.m.length; i++) { const x = s.x0 + (i % s.w) * s.q, y = s.y0 + ((i / s.w) | 0) * s.q; if (!(s.m[i] & 1) && i % s.w < s.w - 1) { c.moveTo(x + s.q, y); c.lineTo(x + s.q, y + s.q); } if (!(s.m[i] & 4) && i < s.m.length - s.w) { c.moveTo(x, y + s.q); c.lineTo(x + s.q, y + s.q); } }
    c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = '#4f8a70'; c.stroke(); c.lineWidth = 3; c.strokeStyle = P.mousse; c.stroke();
    const [lx, ly] = this.centre(s, s.m.length - 1), h = c.createRadialGradient(lx, ly, 2, lx, ly, 60); h.addColorStop(0, 'rgba(255,225,120,0.8)'); h.addColorStop(1, 'rgba(255,225,120,0)'); c.fillStyle = h; c.fillRect(lx - 60, ly - 60, 120, 120);
    carre(c, lx - 11, ly - 13, 22, 26, 7, P.miel); carre(c, lx - 14, ly - 17, 28, 7, 3, P.canard);
    poser(c, objet('luciole'), s.x, s.y + Math.sin(t * 5) * 3, s.q > 60 ? 0.95 : 0.75);
  },
  avance: () => '',
};

const CLOCHES = [P.rose, P.miel, P.lueur, '#5fb2c6', '#b592dc'];
const melodie = {
  nom: 'La chanson des clochettes', energie: 2, fond: ['#143c5c', '#4a9c9c'], consigne: 'Écoute, puis refais la chanson.',
  creer: (corse) => ({ air: Array.from({ length: corse ? 4 : 3 }, () => rng.int(0, 4)), fin: corse ? 8 : 5, joue: 0, t: 0.8, i: 0, son: [0, 0, 0, 0, 0] }),
  indice(s) { s.joue = 0; s.t = 0.4; s.i = 0; },
  maj(s, dt, p, o) {
    for (let k = 0; k < 5; k++) s.son[k] = Math.max(0, s.son[k] - dt * 2);
    const sonne = (k) => { s.son[k] = 1; son.note(k * 2); };
    if (s.joue < s.air.length) { if ((s.t -= dt) <= 0) { sonne(s.air[s.joue++]); s.t = 0.62; } return; }
    if (!p.pressed) return;
    const k = [0, 1, 2, 3, 4].find((j) => Math.abs(p.x - (160 + j * 160)) < 76 && p.y > 160 && p.y < 440);
    if (k === undefined) return;
    sonne(k);
    if (k !== s.air[s.i]) { o.mot(480, 130, 'Presque ! On réécoute.'); s.joue = 0; s.i = 0; s.t = 1.1; return; }
    if (++s.i < s.air.length) return;
    if (s.air.length >= s.fin) { s.fini = true; return; }
    o.eclat(480, 250, 30); s.air.push(rng.int(0, 4)); s.joue = 0; s.i = 0; s.t = 1;
  },
  dessin(c, s, t) {
    ligne(c, [[60, 168], [480, 148], [900, 168]], P.encre, 12); ligne(c, [[60, 168], [480, 148], [900, 168]], P.bois, 7);
    CLOCHES.forEach((k, j) => {
      c.save(); c.translate(160 + j * 160, 162); c.rotate(Math.sin(t * 16) * 0.2 * s.son[j]); const g = 1 + s.son[j] * 0.12; ligne(c, [[0, 0], [0, 50]], P.encre, 4); c.translate(0, 50); c.scale(g, g);
      if (s.son[j]) { c.globalAlpha = s.son[j] * 0.6; remplir(c, rond(0, 70, 92), '#fff6d0'); c.globalAlpha = 1; }
      peindre(c, rond(0, 138, 15), P.mielFonce); ombrer(c, lisse([[0, 0], [-34, 26], [-42, 88], [-60, 122, 1], [60, 122, 1], [42, 88], [34, 26]]), k, () => {}); for (const q of [-1, 1]) remplir(c, rond(q * 14, 70, 4.5, 6), P.encre); ligne(c, s.son[j] > 0.2 ? [[-7, 84], [0, 92], [7, 84]] : [[-5, 86], [0, 89], [5, 86]], P.encre, 3.5); c.restore();
    });
    for (let i = 0; i < s.air.length; i++) remplir(c, rond(480 + (i - (s.air.length - 1) / 2) * 34, 470, 10), i < (s.joue < s.air.length ? s.joue : s.i) ? P.miel : 'rgba(255,243,220,0.3)');
    ecrire(c, s.joue < s.air.length ? 'Écoute…' : 'À toi !', 480, 505, 20);
  },
  avance: (s) => `${s.air.length} notes`,
};

export const JEUX = { enquete, chasse, train, enferme, ...RIRES_JEUX, ...HIVER, ...COCONS, ...PODIUM, ...GOURMANDS, livre, polochons, ...TENDRES, ...MAISON, ...NOUS, ...BETISES, ...TENDRESSE, bulles, brosse, vitrail, peche, cachette, paires, vol, potion, constellation, laine, labyrinthe, melodie, ...DOUX, ...COCON, ...RIGOLOS, ...FACILES, ...MALINS };
export const ENERGIES = ['Pour se reposer', 'Facile', 'Pour réfléchir un peu'];

// ---------- Cadre commun : fond, titre, indice, sortie ----------
export const SORTIE = { x: 890, y: 12, w: 56, h: 50 }, INDICE = { x: 780, y: 12, w: 100, h: 50 };
export const ENCORE = { x: 270, y: 352, w: 200, h: 60 }, RETOUR = { x: 490, y: 352, w: 200, h: 60 };
export function dessinerJeu(c, e, t) {
  const j = JEUX[e.id], g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, j.fond[0]); g.addColorStop(1, j.fond[1]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  j.dessin(c, e.s, t);
  dessinerSpectateurs(c, e, t);
  // e.loulous : le jeu des loulous (games/jeux-loulous) reprend ces petits jeux, avec la tête de celui qui joue au lieu du gros câlin
  if (e.loulous) e.badge?.(c, COEUR_JEU); else dessinerBoutonCalin(c, COEUR_JEU, t);
  ecrire(c, j.nom, 74, 30, 23, P.miel, 'left'); ecrire(c, j.consigne, 74, 58, 16, P.creme, 'left');
  const a = j.avance(e.s);
  if (a) ecrire(c, a, j.indice ? 765 : 875, 36, 19, P.creme, 'right');
  if (j.indice && !e.gain) { carre(c, INDICE.x, INDICE.y, INDICE.w, INDICE.h, 16, 'rgba(43,30,58,0.7)', null); ecrire(c, 'Indice', INDICE.x + 50, 38, 17, P.lueur); }
  carre(c, SORTIE.x, SORTIE.y, SORTIE.w, SORTIE.h, 16, 'rgba(43,30,58,0.7)', null); ligne(c, [[908, 27], [928, 47]], P.creme, 5); ligne(c, [[928, 27], [908, 47]], P.creme, 5);
}
export function dessinerBravo(c, e) {
  if (!e.gain) return;
  const k = Math.min(1, e.finT / 0.35);
  c.globalAlpha = k; c.fillStyle = 'rgba(31,43,69,0.55)'; c.fillRect(0, 0, W, H);
  carre(c, 230, 150 + (1 - k) * 20, 500, 290, 30, P.creme, P.encre, 5);
  if (e.mot) { dessinerMotBravo(c, e.mot, e.finT, e.motDe, !A_DEUX.includes(e.id)); c.globalAlpha = k; }
  ecrire(c, e.titre, 480, 200, 34, P.canard);
  e.gain.forEach((l, i) => ecrire(c, l, 480, 248 + i * 30, 20, P.encre));
  for (const [b, s, f] of [[ENCORE, 'Encore', P.canardPale], [RETOUR, e.loulous ? 'Les autres jeux' : 'Retour à l\'arbre', P.miel]]) { carre(c, b.x, b.y, b.w, b.h, 18, f); ecrire(c, s, b.x + b.w / 2, b.y + 31, 20, P.encre); }
  c.globalAlpha = 1;
}
export const imageVitrail = (couleurs) => image(60, 60, (c) => dessinerVitrail(c, 30, 30, 0.145, couleurs), 3);
