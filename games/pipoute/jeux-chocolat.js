// Le chocolat chaud : on verse, on remue, on empile guimauves et chantilly, et Pipou finit avec une moustache de mousse.
import { rng } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, lueur, bouton, sur, TAU } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';
import { coeur } from './enquete-decors.js';

const E = P.encre, MOUSSE = '#fffaf0', LAIT = [255, 248, 234], CHOCO = [124, 72, 44], BORD = 296, MAX = 46;
const melange = (k) => `rgb(${LAIT.map((v, i) => Math.round(v + (CHOCO[i] - v) * k)).join(',')})`;
const TASSES = [
  ['La tasse à pois', '#e0566e', ['viggo', 'Celle-là, c\'est la plus grande.'], (c) => { for (let i = 0; i < 14; i++) remplir(c, rond(-84 + (i % 5) * 42, 34 + Math.floor(i / 5) * 40, 9), P.creme); }],
  ['La tasse-loup', '#c8743c', ['loup', 'Excellent choix. Très beau visage.'], (c) => { for (const d of [-1, 1]) { remplir(c, rond(d * 32, 62, 8), E); remplir(c, rond(d * 56, 84, 11, 7), '#f0909c'); } peindre(c, lisse([[-10, 80], [10, 80], [0, 92]]), E, null); ligne(c, [[-18, 98], [0, 106], [18, 98]], E, 4); }],
  ['La tasse « Maman »', '#4f9a94', ['harry', 'C\'est moi qui ai écrit ! Sans dépasser !'], (c) => { ecrire(c, 'MAMAN', 0, 64, 34, P.creme); coeur(c, 0, 106, 1.5, '#f0909c'); }],
];
// Une garniture : [nom, ce qu'elle monte, dessin]
const GARNITURES = [
  ['Guimauve', 5, (c) => { ombrer(c, lisse([[-14, -10], [0, -13], [14, -10], [15, 9], [0, 13], [-15, 9]]), '#ffd4de', () => remplir(c, rond(-4, -7, 8, 4), '#ffffff'), 3); }],
  ['Chantilly', 9, (c) => { ombrer(c, lisse([[-30, 8], [-22, -7], [-10, -9], [-4, -22], [6, -20], [12, -8], [24, -6], [30, 8], [0, 15]]), MOUSSE, () => { ligne(c, [[-24, 6], [0, 10], [24, 2]], '#e8dcc8', 3); ligne(c, [[-12, -6], [4, -2], [14, -8]], '#e8dcc8', 3); }, 3); }],
  ['Copeaux', 3, (c) => { for (const [x, y, a] of [[-13, 2, 0.4], [0, -5, -0.6], [12, 3, 1.2], [3, 6, 0.1]]) { c.save(); c.translate(x, y); c.rotate(a); carre(c, -8, -3, 16, 6, 2, '#7c482c', E, 2); c.restore(); } }],
  ['Biscuit', 5, (c) => { peindre(c, rond(0, 0, 17), '#d8984c', E, 3); for (const [x, y] of [[-6, -5], [6, -2], [-1, 7]]) remplir(c, rond(x, y, 2.8), '#5c3424'); }],
  ['Étoiles', 3, (c) => { [['#f7c94f', -12, 1], ['#8ac8f0', 1, -6], ['#f0909c', 12, 3]].forEach(([k, x, y], i) => etoile(c, x, y, 8, k, i, 2)); }],
];
const PALIERS = [[4, ['loup', 'C\'est un bon début.']], [9, ['loup', 'Il en manque. Juste là. Et là.']], [15, ['viggo', 'On ne voit plus la tasse.']], [22, ['harry', 'PLUS HAUT QUE PIPOU !']], [30, ['loup', 'C\'est une montagne. Je l\'aime.']], [38, ['viggo', 'Il va falloir une échelle.']], [MAX, ['harry', 'Ça touche le PLAFOND !']]];
// Les quatre mousses de Pipou : plus on l'essuie, plus il y en a. Centrées entre les yeux.
const MOUSSES = [
  [(c) => { for (const d of [-1, 1]) peindre(c, lisse([[0, 14, 1], [d * 16, 9], [d * 34, 16], [d * 46, 4, 1], [d * 40, 28], [d * 18, 30], [0, 24, 1]]), MOUSSE, E, 3); }, 'Quoi ? J\'ai quelque chose ?'],
  [(c) => { peindre(c, lisse([[-44, 12], [-20, 8], [0, 15], [20, 8], [44, 12], [40, 42], [20, 60], [0, 76, 1], [-20, 60], [-40, 42]]), MOUSSE, E, 3); ligne(c, [[-8, 29], [0, 33], [8, 29]], E, 3); }, 'Ho ho ho. Non, vraiment, quoi ?'],
  [(c) => { for (const d of [-1, 1]) peindre(c, lisse([[d * 8, -18], [d * 20, -32], [d * 38, -30], [d * 48, -14], [d * 30, -19]]), MOUSSE, E, 3); peindre(c, rond(0, 8, 13, 11), MOUSSE, E, 3); }, 'Je suis parfaitement propre.'],
  [(c) => { for (const [x, y, r] of [[-38, 22, 15], [-18, 36, 17], [4, 42, 18], [26, 34, 17], [42, 18, 14], [-30, -26, 13], [0, -40, 18], [30, -26, 13]]) peindre(c, rond(x, y, r), MOUSSE, E, 3); ligne(c, [[-8, 22], [0, 26], [8, 22]], E, 3); }, 'D\'accord. J\'ai peut-être plongé.'],
];
const petite = (c) => { for (const d of [-1, 1]) peindre(c, lisse([[0, 23, 1], [d * 10, 18], [d * 24, 22], [d * 26, 32], [d * 10, 34], [0, 30, 1]]), MOUSSE, E, 2.5); };
const CARTE = (i, n) => ({ x: 480 - n * 79 + i * 158, y: 468, w: 150, h: 66 }), GARNIR = (i) => ({ x: 22 + i * 128, y: 468, w: 120, h: 66 }), BOIRE = { x: 690, y: 474, w: 200, h: 54 }, ENCORE = { x: 240, y: 474, w: 220, h: 52 }, FIN = { x: 500, y: 474, w: 220, h: 52 };

const chocolat = {
  nom: 'Le chocolat chaud', energie: 0, fond: ['#5c3a3c', '#a8705c'], consigne: 'Verse, remue, et empile sans limite.',
  creer: () => ({ ph: 'tasse', tasse: 0, lait: 0, carres: [], brun: 0, tour: 0, cuil: 0, pile: [], h: 0, mousse: 0, essuie: 0, dit: ['harry', 'J\'ai FROID ! Un chocolat !'], ditT: 0, t: 0, px: 0, py: 0, verse: false, gorgee: 0, bisou: 0 }),
  dire(s, l) { s.dit = l; s.ditT = 0; son.voix(l[0]); },
  maj(s, dt, p, o) {
    s.t += dt; s.ditT += dt; s.bisou = Math.max(0, s.bisou - dt); for (const g of s.pile) if (g.c > 0) g.c = Math.max(0, g.c - dt * 2.8); for (const g of s.carres) if (g.c > 0) { g.c = Math.max(0, g.c - dt * 2); }
    if (s.ph === 'tasse') { if (p.pressed) for (let i = 0; i < 3; i++) if (sur(p, CARTE(i, 3))) { s.tasse = i; s.ph = 'lait'; son.palier(); o.eclat(480, 340, 24); this.dire(s, TASSES[i][2]); } return; }
    if (s.ph === 'lait') { s.verse = p.down && p.y > 80; if (s.verse) s.lait = Math.min(1, s.lait + dt * 0.5); if (s.lait >= 1) { s.verse = false; s.ph = 'carres'; son.palier(); this.dire(s, ['viggo', 'Maintenant, le chocolat !']); } return; }
    if (s.ph === 'carres') {
      if (s.carres.length >= 4) { if (s.ditT > 1.5) { s.ph = 'remue'; this.dire(s, ['harry', 'Remue ! Remue ! REMUE !']); } return; }
      if (p.pressed && p.y > 80) { const i = s.carres.length, vole = i === 1; s.carres.push({ x: rng.range(-50, 50), c: 1, vole }); son.note(2 + i); if (vole) this.dire(s, ['loup', 'Celui-là était abîmé. Je l\'ai jeté. Dans moi.']); else o.eclat(480, BORD, 10); } return;
    }
    if (s.ph === 'remue') { if (p.pressed) { s.px = p.x; s.py = p.y; } if (p.down) { const d = Math.hypot(p.x - s.px, p.y - s.py); s.px = p.x; s.py = p.y; s.cuil += d / 60; s.brun = Math.min(1, s.brun + d / 2000 + dt * 0.06); if (s.brun >= 1) { s.ph = 'garnir'; son.palier(); o.eclat(480, BORD, 30); this.dire(s, ['loup', 'Et maintenant, les choses sérieuses.']); } } return; }
    if (s.ph === 'garnir') {
      if (!p.pressed) return; if (s.pile.length && sur(p, BOIRE)) { s.ph = 'gout'; s.t = 0; s.gorgee = 2.2; son.page(); this.dire(s, ['loup', 'Je goûte. Pour vérifier.']); return; }
      for (let i = 0; i < GARNITURES.length; i++) if (sur(p, GARNIR(i))) {
        if (s.pile.length >= MAX) { son.note(1); this.dire(s, ['loup', 'Ça déborde dans ma bouche. Quel dommage.']); o.eclat(846, 340, 12); return; }
        const l = 74 * Math.max(0.16, 1 - s.h / 235); s.pile.push({ i, x: i === 1 ? rng.range(-0.55, 0.55) * l : rng.range(-1, 1) * l, y: s.h, a: i === 1 ? rng.range(-0.12, 0.12) : rng.range(-0.7, 0.7), c: 1 }); s.h = Math.min(178, s.h + GARNITURES[i][1]); son.note(s.pile.length % 9); const q = PALIERS.find(([n]) => n === s.pile.length); if (q) this.dire(s, q[1]); return;
      } return;
    }
    if (s.gorgee) { s.gorgee = Math.max(0, s.gorgee - dt); if (!s.gorgee) { son.prout?.(); son.palier(); o.eclat(480, 300, 30); this.dire(s, ['loup', MOUSSES[0][1]]); } return; }
    if (!p.pressed) return; if (s.essuie >= 4) { if (sur(p, ENCORE)) { Object.assign(s, this.creer()); this.dire(s, ['loup', 'Une deuxième ? Si tu insistes.']); return; } if (sur(p, FIN)) { s.fini = true; return; } }
    if (Math.abs(p.x - 480) < 150 && p.y > 110 && p.y < 450) { s.essuie++; son.note(4 + (s.essuie % 5)); o.eclat(p.x, p.y, 16); if (s.essuie < 4) { s.mousse = s.essuie; this.dire(s, ['loup', MOUSSES[s.mousse][1]]); } else { s.mousse = s.essuie % 4; s.bisou = 1.5; if (s.essuie === 4) { son.coeur(); this.dire(s, ['loup', 'Si c\'est toi qui essuies, j\'en remets.']); } } }
  },
  dessin(c, s, t) {
    c.fillStyle = '#e8b890'; c.fillRect(0, 0, 960, 540); c.fillStyle = '#6c3c38'; c.fillRect(0, 0, 960, 78); for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,0.13)'; c.fillRect(i * 80, 78, 40, 350); }
    carre(c, 396, 92, 168, 136, 10, '#4c6ca4', '#8a5434', 9); for (let i = 0; i < 16; i++) remplir(c, rond(404 + ((i * 53 + Math.sin(t + i) * 6) % 152), 98 + ((i * 37 + t * 22) % 124), 2.6), '#ffffff'); ligne(c, [[480, 94], [480, 226]], '#8a5434', 6); carre(c, 384, 226, 192, 12, 5, '#a8683c', E, 3.5);
    if (s.ph === 'gout') this.gout(c, s, t); else this.table(c, s, t);
  },
  table(c, s, t) {
    const haut = s.h > 110; dessinerPipoute(c, 110, 452, 0.94, t, s.ph === 'remue' || haut ? 'salut' : 'repos', { regard: 1 }); loulou(c, 'viggo', 250, 448, 0.9, s.ph !== 'lait', 1); loulou(c, 'harry', 706, 448, 0.9, true, -1); dessinerLoup(c, 846, 450, 1.22, t, s.ph === 'garnir' ? 'joie' : 'assis', { regard: -1 });
    carre(c, -10, 404, 980, 150, 0, '#a8683c', E, 5); for (const y of [424, 446]) ligne(c, [[0, y], [960, y]], '#8a5434', 3);
    this.tasse(c, s, t, 480, 1);
    if (s.ph === 'lait') { c.save(); c.translate(590, 190); c.rotate(s.verse ? -0.95 : -0.2 + Math.sin(t * 2) * 0.04); ombrer(c, lisse([[-34, -46, 1], [30, -46, 1], [38, 44, 1], [-38, 44, 1]]), '#f4f0e4', () => { c.fillStyle = '#8ac8f0'; c.fillRect(-50, -6, 100, 24); }, 4.5); peindre(c, lisse([[-34, -46, 1], [-52, -56], [-30, -30, 1]]), '#f4f0e4', E, 4); ligne(c, [[38, -26], [58, -10], [40, 24]], E, 8); c.restore(); if (s.verse) { ligne(c, [[530, 206], [506, 240], [500, BORD + 130 - s.lait * 120]], E, 15); ligne(c, [[530, 206], [506, 240], [500, BORD + 130 - s.lait * 120]], '#fff8ea', 9); } }
    if (s.ph === 'carres') for (const g of s.carres) if (g.c > 0) { const k = 1 - g.c, x = g.vole ? 480 + 366 * k : 480 + g.x, y = g.vole ? 200 - Math.sin(k * Math.PI) * 60 + 130 * k : 130 + k * k * (BORD - 130); c.save(); c.translate(x, y); c.rotate(k * 5); carre(c, -14, -12, 28, 24, 5, '#7c482c', E, 3.5); carre(c, -8, -7, 16, 14, 3, '#94583a', null); c.restore(); }
    carre(c, -10, 460, 980, 100, 0, '#5c3430', E, 4);
    if (s.ph === 'tasse') TASSES.forEach(([nom, k, , f], i) => { const b = CARTE(i, 3); carre(c, b.x, b.y, b.w, b.h, 14, P.creme, E, 3.5); c.save(); c.translate(b.x + 75, b.y + 3); c.scale(0.3, 0.3); ombrer(c, lisse([[-96, 12, 1], [96, 12, 1], [78, 136], [-78, 136]]), k, () => f(c), 10); c.restore(); ecrire(c, nom, b.x + 75, b.y + 56, 12, E); });
    if (s.ph === 'lait') this.jauge(c, 'Garde le doigt posé pour verser', s.lait); if (s.ph === 'carres') ecrire(c, `Touche pour lancer un carré de chocolat  ${s.carres.length} / 4`, 480, 500, 19, P.creme); if (s.ph === 'remue') this.jauge(c, 'Remue avec le doigt', s.brun);
    if (s.ph === 'garnir') { GARNITURES.forEach(([nom, , f], i) => { const b = GARNIR(i); carre(c, b.x, b.y, b.w, b.h, 14, P.creme, E, 3.5); c.save(); c.translate(b.x + 60, b.y + 27); f(c); c.restore(); ecrire(c, nom, b.x + 60, b.y + 56, 12, E); }); bouton(c, BOIRE, 'On goûte !', s.pile.length > 0); }
    if (s.dit && s.ditT < 3.6) { const [x, y] = { viggo: [250, 262], harry: [706, 262], loup: [846, 238] }[s.dit[0]]; dessinerBulle(c, x, y, t, s.dit[1], 16); }
  },
  jauge(c, txt, k) { ecrire(c, txt, 290, 500, 18, P.creme); carre(c, 500, 488, 260, 24, 12, '#3c2224', E, 3); if (k > 0.05) carre(c, 503, 491, 254 * k, 18, 9, P.miel, null); },
  tasse(c, s, t, x, z) { // bord du haut en y = BORD
    const [, k, , f] = TASSES[s.tasse]; c.save(); c.translate(x, BORD); c.scale(z, z); if (s.ph === 'tasse') c.globalAlpha = 0.35;
    ligne(c, [[84, 36], [134, 34], [132, 92], [76, 98]], E, 25); ligne(c, [[84, 36], [134, 34], [132, 92], [76, 98]], k, 15);
    ombrer(c, lisse([[-100, 0, 1], [100, 0, 1], [92, 70], [72, 138, 1], [-72, 138, 1], [-92, 70]]), k, () => { f(c); remplir(c, lisse([[56, 0, 1], [110, 0, 1], [90, 150, 1], [50, 150, 1]]), 'rgba(40,20,40,0.16)'); }, 5); peindre(c, rond(0, 0, 100, 24), '#f4ead8', E, 5);
    if (s.lait > 0) { const l = s.lait; c.save(); c.beginPath(); c.ellipse(0, 0, 96, 20.5, 0, 0, TAU); c.clip(); remplir(c, rond(0, 22 - l * 20, 90, 19), melange(s.brun)); if (s.brun > 0.02 && s.brun < 1) for (let i = 0; i < 3; i++) { c.beginPath(); for (let j = 0; j < 22; j++) { const a = s.cuil + i * 2.1 + j * 0.16, r = 12 + j * 3.4; c.lineTo(Math.cos(a) * r, 2 + Math.sin(a) * r * 0.22); } c.lineWidth = 5; c.strokeStyle = melange(Math.min(1, s.brun + 0.35)); c.stroke(); } if (s.ph === 'carres') for (const g of s.carres) if (!g.vole && !g.c) { carre(c, g.x - 11, -8 + Math.sin(t * 3 + g.x) * 2, 22, 13, 4, '#7c482c', E, 2.5); } c.restore(); }
    if (s.ph === 'remue') { const a = s.cuil, q = Math.cos(a) * 46, y = Math.sin(a) * 9; ligne(c, [[q, y], [q + 34, -104]], E, 14); ligne(c, [[q, y], [q + 34, -104]], '#d8a05c', 8); peindre(c, rond(q + 35, -108, 9), '#d8a05c', E, 3); }
    if (s.brun >= 1) for (const g of s.pile) { c.save(); c.translate(g.x, -g.y - 2 - g.c * g.c * 130); c.rotate(g.a + (s.h > 90 ? Math.sin(t * 2) * g.y * 0.0003 : 0)); GARNITURES[g.i][2](c); c.restore(); }
    if (s.lait >= 1 && s.h < 60) for (let i = 0; i < 3; i++) { const v = (t * 0.35 + i / 3) % 1; c.globalAlpha = Math.sin(v * Math.PI) * 0.5; ligne(c, [[-34 + i * 34, -26 - v * 60], [-26 + i * 34 + Math.sin(t * 2 + i) * 6, -44 - v * 60], [-36 + i * 34, -62 - v * 60]], '#ffffff', 6); } c.globalAlpha = 1; c.restore();
  },
  gout(c, s, t) {
    const plonge = s.gorgee > 0, vis = !plonge; lueur(c, 480, 290, 260, 0.5);
    const tete = (x, y, e, f) => { if (vis) { c.save(); c.translate(x, y); c.scale(e, e); f(c); c.restore(); } };
    dessinerPipoute(c, 112, 452, 0.94, t, vis ? 'salut' : 'repos', { regard: 1 }); tete(112, 452 - 169 * 0.94 - 8, 0.82, petite); loulou(c, 'viggo', 258, 448, 0.9, vis, 1); tete(258, 448 - 130 * 0.9 - 6, 0.82, petite); loulou(c, 'harry', 712, 448, 0.9, true, -1); tete(712, 448 - 130 * 0.9 - 4, 0.74, MOUSSES[1][0]);
    const ly = plonge ? 440 + Math.sin(t * 14) * 5 : 440, b = s.bisou ? Math.sin(t * 20) * 0.03 : 0; c.save(); c.translate(480, ly); c.rotate(b); dessinerLoup(c, 0, 0, 1.72, t, s.bisou || plonge ? 'joie' : 'assis', { fige: true, sansOmbre: true }); tete(0, -103 * 1.72, 1.62, MOUSSES[s.mousse][0]); if (s.bisou) for (const d of [-1, 1]) { c.globalAlpha = 0.6; remplir(c, rond(d * 70, -150, 15, 9), '#f0707c'); c.globalAlpha = 1; } c.restore();
    carre(c, -10, 430, 980, 130, 0, '#a8683c', E, 5); ligne(c, [[0, 448], [960, 448]], '#8a5434', 3);
    if (plonge) { c.save(); c.translate(480, 330); c.scale(0.9, 0.9); c.translate(-480, -BORD); this.tasse(c, { ...s, h: 99, ph: 'bu', pile: s.pile.filter((g) => g.y < 70 * (s.gorgee / 2.2)) }, t, 480, 1); c.restore(); ecrire(c, 'SLUUURP', 480 + Math.sin(t * 20) * 4, 130, 38, P.creme); } else { c.save(); c.translate(836, 342); c.scale(0.62, 0.62); c.translate(-480, -BORD); this.tasse(c, { ...s, ph: 'bu', pile: [], h: 99, lait: 0 }, t, 480, 1); c.restore(); }
    carre(c, -10, 460, 980, 100, 0, '#5c3430', E, 4); if (s.essuie >= 4) { bouton(c, ENCORE, 'Encore une tasse'); bouton(c, FIN, 'Mmmh. Fini !'); } else if (vis) ecrire(c, 'Touche Pipou pour l\'essuyer', 480, 500, 20, P.miel);
    if (s.bisou || s.essuie >= 4) { for (let i = 0; i < 8; i++) { const h = (t * 0.25 + i / 8) % 1; c.globalAlpha = Math.sin(h * Math.PI); coeur(c, 330 + (i * 83) % 310, 380 - h * 250, 0.9 + (i % 3) * 0.3, '#f0707c'); } c.globalAlpha = 1; }
    if (s.dit && s.ditT < 4.2 && !(plonge && s.ditT > 1)) dessinerBulle(c, 480, 152, t, s.dit[1], 16);
  },
  avance: (s) => (s.ph === 'garnir' ? `étages : ${s.pile.length}` : ''),
};
export const GOURMANDS = { chocolat };
