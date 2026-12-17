// Jeux d'hiver : le bonhomme de neige, qui finit toujours par ressembler à Pipou, et la boule à neige.
import { rng, fxRng } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, bouton, sur, TAU } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';
import { coeur } from './enquete-decors.js';

const NEIGE = '#f7fbff', OMBRE = '#c8dcf0', ROUX = '#c8602c', SOL = 440, BX = 480;
// Une étape : [titre, trois choix [nom, dessin de la carte], ce que les loulous rajoutent, réponse de Pipou].
const bout = (c, x, y, a, f) => { c.save(); c.translate(x, y); c.rotate(a); f(c); c.restore(); };
const biscuit = (c, r) => { peindre(c, rond(0, 0, r), '#d8984c', P.encre, 3); for (const [x, y] of [[-0.35, -0.3], [0.35, -0.1], [-0.1, 0.4]]) remplir(c, rond(x * r, y * r, r * 0.16), '#5c3424'); };
const YEUX = [
  ['Des boutons', (c, r = 11) => { peindre(c, rond(0, 0, r), '#4f8ad0', P.encre, 3); for (const x of [-0.3, 0.3]) remplir(c, rond(x * r, 0, r * 0.16), P.encre); }],
  ['Des biscuits', (c, r = 11) => biscuit(c, r)],
  ['Des cailloux', (c, r = 11) => { peindre(c, rond(0, 0, r, r * 0.86), '#4c5468', P.encre, 3); remplir(c, rond(-r * 0.3, -r * 0.3, r * 0.2), '#ffffff'); }],
];
const NEZ = [
  ['Une carotte', (c) => { ombrer(c, lisse([[-8, -9, 1], [34, 4, 1], [-8, 9, 1]]), '#f08a3c', () => { for (const x of [0, 10]) ligne(c, [[x, -5], [x + 2, 1]], '#b8581c', 2); }, 3); }],
  ['Un cornichon', (c) => { ombrer(c, lisse([[-8, -8], [14, -10], [28, 0], [12, 9], [-8, 8]]), '#5fa04c', () => {}, 3); for (const x of [2, 14]) remplir(c, rond(x, -1, 2), '#3c7034'); }],
  ['Une clémentine', (c) => { peindre(c, rond(2, 0, 13), '#f7a03c', P.encre, 3); peindre(c, lisse([[2, -12, 1], [10, -19], [14, -12]]), '#4fa864', P.encre, 2); }],
];
const BRAS = [ // dessinés vers la droite depuis l'épaule
  ['Des branches', (c) => { for (const [k, w] of [[P.encre, 9], ['#8a5434', 4.5]]) { ligne(c, [[0, 0], [64, -26]], k, w); ligne(c, [[42, -17], [52, -40]], k, w); ligne(c, [[52, -21], [70, -8]], k, w); } }],
  ['Des balais', (c) => { for (const [k, w] of [[P.encre, 9], ['#b8784c', 4.5]]) ligne(c, [[0, 0], [52, -20]], k, w); ombrer(c, lisse([[46, -28, 1], [84, -46], [88, -24], [80, -12], [52, -12, 1]]), '#e8c070', () => { for (const y of [-34, -26, -18]) ligne(c, [[58, -20], [84, y]], '#b8843c', 2); }, 3); }],
  ['Des cuillères', (c) => { for (const [k, w] of [[P.encre, 10], ['#d8a05c', 5]]) ligne(c, [[0, 0], [54, -22]], k, w); peindre(c, rond(68, -28, 16, 13), '#d8a05c', P.encre, 3); remplir(c, rond(68, -28, 9, 7), '#b87c40'); }],
];
const COU = [ // autour du cou, centré
  ['L\'écharpe', (c) => { ombrer(c, lisse([[-44, -8], [0, 2], [44, -8], [46, 10], [0, 20], [-46, 10]]), '#e0445c', () => { for (let x = -36; x < 44; x += 18) ligne(c, [[x, -8], [x, 20]], P.creme, 5); }, 3.5); ombrer(c, lisse([[18, 10, 1], [40, 8, 1], [46, 62, 1], [24, 64, 1]]), '#e0445c', () => { for (const y of [26, 44]) ligne(c, [[18, y], [50, y - 2]], P.creme, 5); }, 3.5); }],
  ['La guirlande', (c, t = 0) => { ligne(c, [[-46, -4], [-22, 12], [0, 16], [22, 12], [46, -4]], P.encre, 4); ['#e0445c', '#f7c94f', '#4fa864', '#4f8ad0', '#f0909c'].forEach((k, i) => { const x = -38 + i * 19, y = 18 - Math.abs(i - 2) * 6; if (Math.sin(t * 4 + i * 2) > 0) remplir(c, rond(x, y, 12), 'rgba(255,240,170,0.6)'); peindre(c, rond(x, y, 6, 8), k, P.encre, 2.5); }); }],
  ['La chaussette', (c) => { ombrer(c, lisse([[-46, -6], [0, 4], [46, -6], [46, 10], [0, 20], [-46, 10]]), '#4fa864', () => {}, 3.5); ombrer(c, lisse([[-38, 8, 1], [-16, 14, 1], [-16, 44], [0, 50], [-4, 62], [-34, 60], [-38, 46]]), '#4fa864', () => { for (const y of [24, 36]) ligne(c, [[-42, y], [-10, y]], P.creme, 5); }, 3.5); }],
];
const CHAPEAU = [ // posé en (0, 0), au sommet du crâne ; [.., .., hauteur]
  ['La casserole', (c) => { for (const [k, w] of [[P.encre, 12], ['#5c6480', 6]]) ligne(c, [[34, -14], [74, -22]], k, w); ombrer(c, lisse([[-38, 4, 1], [-34, -32, 1], [34, -32, 1], [38, 4, 1]]), '#8a94b0', () => {}, 4); }, 32],
  ['Le bonnet', (c) => { ombrer(c, lisse([[-40, 4, 1], [-32, -26], [0, -38], [32, -26], [40, 4, 1]]), '#4f8ad0', () => { for (const x of [-20, 0, 20]) ligne(c, [[x, -36], [x * 1.3, 2]], '#8ac8f0', 4); }, 4); carre(c, -44, -6, 88, 15, 7, P.creme, P.encre, 3.5); }, 38],
  ['Le chapeau pointu', (c) => { ombrer(c, lisse([[-30, 2, 1], [-16, -28], [6, -50, 1], [18, -24], [30, 2, 1]]), P.canard, () => ligne(c, [[-28, -6], [28, -6]], P.miel, 7), 4); peindre(c, rond(0, 4, 54, 9), P.canard, P.encre, 4); }, 40],
];
const ETAPES = [
  ['Les yeux', YEUX, ['viggo', 'Je lui rajoute des oreilles.'], ['loup', 'Des oreilles. Tiens donc.']],
  ['Le nez', NEZ, ['harry', 'Et une BARBE ! En feuilles !'], ['loup', 'Un bonhomme à barbe. Quelle idée.']],
  ['Les bras', BRAS, ['viggo', 'Il lui faut de gros sourcils.'], ['loup', 'Il me rappelle quelqu\'un. Mais qui ?']],
  ['Autour du cou', COU, ['harry', 'Et une queue ! Bien touffue !'], ['loup', 'Une queue. Soyons sérieux.']],
  ['Sur la tête', CHAPEAU, ['viggo', 'Et un chignon. Voilà. Fini.'], ['loup', 'C\'est qui, ce beau gosse ?']],
];
const FINALE = [['harry', 'C\'est TOI, Pipou !'], ['loup', 'Je ne vois pas la ressemblance.'], ['viggo', 'Lui, il ronfle moins.'], ['loup', 'D\'accord. Mais c\'est moi le plus chaud.'], ['pipoute', 'J\'en ai deux, maintenant. Quelle chance.']];
const CALIN = ['Il a rougi. Si, regarde.', 'Hé. Et moi ?', 'Il est froid. Moi, je suis tiède.', 'Doucement, il fond pour toi.', 'Moi aussi je veux un bisou.'];
const ROULE = [['viggo', 'La plus grosse d\'abord. Roule, Maman !'], ['harry', 'Maintenant la moyenne ! J\'en ai mangé un peu.'], ['viggo', 'Et la tête. Fais-la bien ronde.']];
const RAYON = [[80, 74, -70], [58, 54, -182], [50, 46, -272]], CHEMIN = [1500, 1200, 950];
const CARTE = (i) => ({ x: 318 + i * 122, y: 468, w: 112, h: 66 }), OK = { x: 372, y: 474, w: 216, h: 52 };
const OU = { pipoute: [104, 152], viggo: [222, 206], harry: [736, 206], loup: [858, 198] };

function bonhomme(c, s, t) { // pied en (0, 0)
  const m = s.mis, n = s.plus, tete = RAYON[2][2], boule = (i) => { const [a, b, y] = RAYON[i]; ombrer(c, rond(0, y, a, b), NEIGE, () => { remplir(c, rond(a * 0.34, y + b * 0.4, a, b * 0.85), OMBRE); remplir(c, rond(-a * 0.14, y - b * 0.12, a * 0.95, b * 0.9), NEIGE); }, 4.5); };
  if (n > 3) { c.save(); c.translate(62, -46); c.rotate(Math.sin(t * 3) * 0.1); ombrer(c, lisse([[0, 14], [30, 14], [62, -10], [70, -52, 1], [42, -40], [16, -18], [0, -10]]), ROUX, () => remplir(c, rond(68, -46, 20), NEIGE), 4); c.restore(); }
  if (s.n > 0) boule(0); if (s.n > 1) boule(1);
  if (m.length > 2) for (const d of [-1, 1]) { c.save(); c.scale(d, 1); c.translate(48, -192); c.rotate(Math.sin(t * 2 + d) * 0.05); BRAS[m[2]][1](c); c.restore(); }
  if (s.n > 1) for (const y of [-160, -186]) peindre(c, rond(0, y, 5), '#4c5468', P.encre, 2);
  if (s.n < 3) return;
  if (n > 0) for (const d of [-1, 1]) { peindre(c, lisse([[d * 14, tete - 38, 1], [d * 42, tete - 78, 1], [d * 50, tete - 18, 1]]), NEIGE, P.encre, 4.5); remplir(c, lisse([[d * 26, tete - 40, 1], [d * 39, tete - 62, 1], [d * 43, tete - 30, 1]]), '#f0b090'); }
  boule(2); if (m.length > 3) { c.save(); c.translate(0, m[3] === 1 ? -204 : -228); COU[m[3]][1](c, t); c.restore(); }
  if (n > 1) { ombrer(c, lisse([[-47, -282, 1], [-54, -252], [-46, -232, 1], [-34, -220], [-22, -212, 1], [-10, -214], [0, -200, 1], [10, -214], [22, -212, 1], [34, -220], [46, -232, 1], [54, -252], [47, -282, 1], [26, -258], [0, -264], [-26, -258]]), ROUX, () => { for (const x of [-32, -16, 0, 16, 32]) ligne(c, [[x, -256], [x * 0.9, -222]], '#f0a04c', 3); }, 4); peindre(c, lisse([[-12, -248, 1], [12, -248, 1], [0, -234]]), '#a83c44', P.encre, 2.5); } else ligne(c, [[-18, -254], [0, -246], [18, -254]], P.encre, 4);
  if (m.length > 0) for (const d of [-1, 1]) { c.save(); c.translate(d * 20, -286); YEUX[m[0]][1](c, 10); c.restore(); }
  if (n > 2) for (const d of [-1, 1]) ligne(c, [[d * 10, -302], [d * 22, -307], [d * 33, -301]], ROUX, 6);
  if (m.length > 1) { c.save(); c.translate(0, -270); c.scale(0.9, 0.9); NEZ[m[1]][1](c); c.restore(); }
  if (m.length > 4) { const q = CHAPEAU[m[4]]; if (n > 4) bout(c, m[4] === 2 ? 4 : 0, -310 - q[2], Math.sin(t * 2) * 0.06, () => { ombrer(c, rond(0, -8, 17, 14), ROUX, () => { ligne(c, [[-10, -10], [0, -16], [10, -8]], '#f0a04c', 3); }, 4); ligne(c, [[-11, 3], [11, 3]], '#6c3c24', 6); }); bout(c, 0, -310, 0, q[1]); }
}
const bonhommeJeu = {
  nom: 'Le bonhomme de neige', energie: 0, fond: ['#5c7cb0', '#a8c8e8'], consigne: 'Roule les boules avec ton doigt, puis décore.',
  creer: () => ({ n: 0, mis: [], plus: 0, r: 0, x: 330, y: 416, a: 0, trace: [], vol: 0, att: 0, file: [], dit: ROULE[0], ditT: 0, fin: false, finI: 0, bisou: 0, av: rng.int(0, 4), t: 0 }),
  dire(s, l) { s.dit = l; s.ditT = 0; son.voix(l[0]); },
  maj(s, dt, p, o) {
    s.t += dt; s.ditT += dt; s.bisou = Math.max(0, s.bisou - dt);
    if (s.vol) { if ((s.vol -= dt * 1.8) <= 0) { s.vol = 0; s.n++; s.r = 0; s.x = s.n % 2 ? 690 : 250; s.y = 416; s.trace.length = 0; son.palier(); o.eclat(BX, SOL + RAYON[s.n - 1][2], 24); this.dire(s, s.n < 3 ? ROULE[s.n] : ['harry', 'Il est tout nu ! Vite !']); } return; }
    if (s.n < 3) {
      if (!p.down || p.y < 80) return; const tx = Math.max(60, Math.min(900, p.x)), ty = Math.max(396, Math.min(436, p.y)), d = Math.hypot(tx - s.x, ty - s.y); if (d < 2) return;
      const k = Math.min(1, (dt * 520) / d), dx = (tx - s.x) * k, dy = (ty - s.y) * k, q = Math.hypot(dx, dy); s.x += dx; s.y += dy; s.a += dx / (14 + s.r * 60); s.r = Math.min(1, s.r + q / CHEMIN[s.n]);
      const z = s.trace[s.trace.length - 1]; if (!z || Math.hypot(z[0] - s.x, z[1] - s.y) > 14) { s.trace.push([s.x, s.y, 8 + s.r * 20]); if (s.trace.length > 160) s.trace.shift(); }
      if (s.r >= 1) { s.vol = 1; s.x0 = s.x; s.y0 = s.y; son.note(6); } return;
    }
    if (s.file.length) { if (s.ditT > 2.3 || (p.pressed && s.ditT > 0.5)) { const l = s.file.shift(); if (l[0] !== 'loup' && !s.fin) { s.plus++; son.palier(); o.eclat(BX, SOL - 290, 18); } this.dire(s, l); if (!s.file.length && s.mis.length === ETAPES.length && !s.fin) { s.fin = true; s.file = FINALE.slice(); } } return; }
    if (s.fin) { if (!p.pressed) return; if (sur(p, OK)) { s.fini = true; return; } if (Math.abs(p.x - BX) < 90 && p.y > 90 && p.y < 440) { s.bisou = 1.4; son.coeur(); o.eclat(p.x, p.y, 12); this.dire(s, ['loup', CALIN[s.av++ % CALIN.length]]); } return; }
    if (!p.pressed) return;
    for (let i = 0; i < 3; i++) if (sur(p, CARTE(i))) { const e = ETAPES[s.mis.length]; s.mis.push(i); son.note(3 + s.mis.length); o.eclat(BX, SOL - 270, 14); s.file = [e[2], e[3]]; s.dit = null; s.ditT = 1.5; return; }
  },
  dessin(c, s, t) {
    c.fillStyle = '#b4d4f0'; c.fillRect(0, 0, 960, 540); c.fillStyle = '#41588c'; c.fillRect(0, 0, 960, 78);
    remplir(c, lisse([[-20, 330, 1], [140, 250], [330, 306], [560, 238], [780, 300], [980, 250, 1], [980, 560, 1], [-20, 560, 1]]), '#d8e8f7');
    for (const [x, y, k] of [[40, 318, 1], [330, 312, 0.8], [632, 300, 0.9], [925, 312, 1.1]]) { c.save(); c.translate(x, y); c.scale(k, k); carre(c, -7, -14, 14, 24, 3, '#7c5040', P.encre, 3); for (let i = 0; i < 3; i++) { peindre(c, lisse([[-44 + i * 9, -12 - i * 30, 1], [0, -62 - i * 30, 1], [44 - i * 9, -12 - i * 30, 1]]), '#3c7c70', P.encre, 3.5); remplir(c, lisse([[-14, -44 - i * 30], [0, -58 - i * 30, 1], [14, -44 - i * 30], [0, -40 - i * 30]]), NEIGE); } c.restore(); }
    remplir(c, lisse([[-20, 338, 1], [240, 320], [520, 332], [760, 318], [980, 334, 1], [980, 560, 1], [-20, 560, 1]]), NEIGE);
    for (const [x, y, r] of s.trace) remplir(c, rond(x, y + 10, r, r * 0.4), '#dce9f5');
    dessinerPipoute(c, 104, 380, 0.85, t, s.fin || s.bisou ? 'salut' : 'repos', { regard: 1 }); loulou(c, 'viggo', 222, 380, 0.84, s.n > 0, 1); loulou(c, 'harry', s.fin ? 690 : 736, 380, 0.84, true, -1);
    const lx = s.fin ? 628 : 858; if (!s.fin) dessinerLoup(c, lx, 380, 1.05, t, s.n > 1 && s.ditT % 9 < 6 ? 'assis' : 'joie', { regard: -1 });
    if (s.n) { remplir(c, rond(BX + 8, SOL + 2, 92, 13), '#c4d8ec'); c.save(); c.translate(BX, SOL); c.rotate(s.bisou ? Math.sin(t * 22) * 0.02 * s.bisou : 0); bonhomme(c, s, t); if (s.bisou) for (const d of [-1, 1]) { c.globalAlpha = Math.min(1, s.bisou) * 0.7; remplir(c, rond(d * 34, -268, 9, 6), '#f0707c'); } c.globalAlpha = 1; c.restore(); }
    if (s.fin) dessinerLoup(c, 868, 446, 1.2, t, 'joie', { miroir: true, fige: true });
    if (s.n < 3) { // la boule qu'on roule
      const [A, B, Y] = RAYON[s.n], g = s.vol ? 1 : 0.24 + s.r * 0.76, v = 1 - s.vol, x = s.vol ? s.x0 + (BX - s.x0) * v : s.x, y = s.vol ? s.y0 + 16 - B + (SOL + Y - (s.y0 + 16 - B)) * v - Math.sin(v * Math.PI) * 70 : s.y + 16 - B * g;
      if (!s.vol) remplir(c, rond(x + 4, s.y + 16, A * g, 8), '#c4d8ec'); ombrer(c, rond(x, y, A * g, B * g), NEIGE, () => { remplir(c, rond(x + A * g * 0.34, y + B * g * 0.4, A * g, B * g * 0.85), OMBRE); remplir(c, rond(x - A * g * 0.14, y - B * g * 0.12, A * g * 0.95, B * g * 0.9), NEIGE); for (let i = 0; i < 5; i++) { const a = s.a + (i / 5) * TAU; remplir(c, rond(x + Math.cos(a) * A * g * 0.6, y + Math.sin(a) * B * g * 0.6, 3 + g * 2, 2 + g), i % 2 ? '#b8d0e8' : '#c89870'); } }, 4.5);
    }
    for (let i = 0; i < 46; i++) remplir(c, rond((i * 137 + Math.sin(t + i) * 16) % 960, 80 + ((i * 71 + t * (22 + (i % 4) * 9)) % 385), 2 + (i % 3)), '#ffffff');
    carre(c, -10, 460, 980, 100, 0, '#41588c', P.encre, 4);
    if (s.n < 3) { ecrire(c, ['La grosse boule', 'La boule du milieu', 'La tête'][s.n], 300, 500, 20, P.creme); carre(c, 420, 488, 260, 24, 12, '#2c3c68', P.encre, 3); if (s.r > 0.05 || s.vol) carre(c, 423, 491, 254 * (s.vol ? 1 : s.r), 18, 9, '#8ac8f0', null); } else if (s.fin) { if (s.file.length) ecrire(c, 'Touche pour la suite', 480, 500, 18, P.creme); else bouton(c, OK, 'Il est parfait !'); } else if (!s.file.length && s.mis.length < ETAPES.length) {
      const k = s.mis.length, e = ETAPES[k]; ecrire(c, e[0], 190, 500, 21, P.miel);
      e[1].forEach(([nom, f], i) => { const b = CARTE(i), z = [1.1, 1, 0.62, i === 1 ? 0.8 : 0.48, 0.6][k], d = [[0, 0], [-8, 0], [-28, 12], [0, i === 1 ? -8 : -12], [0, 12]][k]; carre(c, b.x, b.y, b.w, b.h, 14, P.creme, P.encre, 3.5); c.save(); c.translate(b.x + 56 + d[0], b.y + 25 + d[1]); c.scale(z, z); f(c, 14); c.restore(); ecrire(c, nom, b.x + 56, b.y + 56, 11.5, P.encre); });
    }
    if (s.dit && (s.ditT < 4 || s.file.length)) { const [x, y] = s.fin && s.dit[0] === 'harry' ? [690, 206] : s.fin && s.dit[0] === 'loup' ? [868, 236] : OU[s.dit[0]]; dessinerBulle(c, x, y, t, s.dit[1], 16); }
    if (s.fin && !s.file.length) { for (let i = 0; i < 7; i++) { const h = (t * 0.2 + i / 7) % 1; c.globalAlpha = Math.sin(h * Math.PI); coeur(c, 380 + (i * 67) % 400, 330 - h * 200, 0.9 + (i % 3) * 0.3, '#f0707c'); } c.globalAlpha = 1; etoile(c, 896, 122, 12, P.miel, t, 3); if (s.ditT > 4) ecrire(c, 'Touche-le pour lui faire un bisou', 770, 500, 15, P.creme); }
  },
  avance: (s) => (s.n < 3 ? `boule ${s.n + 1} / 3` : ''),
};
// ---------- La boule à neige ----------
// On la secoue, et la famille fait une autre petite scène dedans. Repère : centre du verre (0, 0), sol à y = 96.
const VERRE = 170, CX = 480, CY = 264, SECOUE = { x: 250, y: 474, w: 220, h: 52 }, REPOSE = { x: 490, y: 474, w: 220, h: 52 };
const pi = (c, x, y, s, t, pose = 'repos', o) => dessinerPipoute(c, x, y, s, t, pose, { sansOmbre: true, ...o }), lo = (c, x, y, s, t, pose = 'joie', o) => dessinerLoup(c, x, y, s, t, pose, { sansOmbre: true, ...o });
const fondB = (c, haut, sol) => { c.fillStyle = haut; c.fillRect(-190, -190, 380, 380); remplir(c, lisse([[-200, 78, 1], [-70, 62], [60, 74], [200, 60, 1], [200, 200, 1], [-200, 200, 1]]), sol); };
const saut = (t, i, h = 8) => -Math.abs(Math.sin(t * 5 + i)) * h;
// Une scène : [nom, { qui: x, y de sa bulle }, répliques, dessin]
const SCENES = [
  ['La patinoire', { loup: [0, -40], viggo: [-100, -16], harry: [100, -16] }, [['loup', 'Je maîtrise totalement.'], ['viggo', 'Il ne maîtrise pas.'], ['harry', 'Pipou fait la TOUPIE !']], (c, t) => { fondB(c, '#7ca8d8', NEIGE); peindre(c, rond(0, 104, 142, 34), '#bfe4f4', '#8ab8d8', 4); for (const q of [-60, 10, 70]) ligne(c, [[q - 20, 98 + (q % 3) * 4], [q + 16, 110]], '#ffffff', 3); pi(c, -54, 98, 0.46, t, 'salut'); loulou(c, 'viggo', -112, 92, 0.42, false, 1); loulou(c, 'harry', 112, 92, 0.42, true, -1); c.save(); c.translate(32 + Math.sin(t * 1.4) * 24, 116); c.rotate(Math.sin(t * 2.8) * 0.35); c.scale(Math.cos(t * 7), 1); lo(c, 0, 0, 0.6, t); c.restore(); }],
  ['L\'igloo', { loup: [44, -34], viggo: [-104, -10], harry: [-40, 0] }, [['loup', 'Je ne suis pas coincé. Je garde la porte.'], ['viggo', 'On pousse, ou on tire ?'], ['harry', 'On CHATOUILLE !']], (c, t) => { fondB(c, '#5c74b0', NEIGE); ombrer(c, lisse([[-40, 102, 1], [-34, 20], [44, -34], [122, 20], [130, 102, 1]]), '#e4f0fa', () => { for (const y of [6, 38, 70]) ligne(c, [[-60, y], [150, y]], '#a8c8e0', 3); for (let i = 0; i < 9; i++) ligne(c, [[-30 + (i % 3) * 56 + (i > 2 && i < 6 ? 26 : 0), [38, 70, 6][Math.floor(i / 3)]], [-30 + (i % 3) * 56 + (i > 2 && i < 6 ? 26 : 0), [70, 102, 38][Math.floor(i / 3)]]], '#a8c8e0', 3); }, 4.5); peindre(c, lisse([[4, 104, 1], [8, 54], [44, 32], [80, 54], [84, 104, 1]]), '#3c4c7c', P.encre, 4); lo(c, 44 + Math.sin(t * 9) * 2, 108, 0.62, t, 'assis', { sansQueue: true, regard: Math.sin(t) }); loulou(c, 'viggo', -118, 104, 0.42, true, 1); loulou(c, 'harry', -50, 112 + saut(t, 1, 5), 0.42, true, 1); pi(c, 120, 114, 0.38, t, 'repos'); }],
  ['La plage', { loup: [52, -34], viggo: [-110, -2], harry: [118, -6] }, [['loup', 'Qui a commandé de la neige ?'], ['viggo', 'Toi. Tu as dit « une plage fraîche ».'], ['harry', 'J\'ai un glaçon dans le maillot !']], (c, t) => { fondB(c, '#8ad4ec', '#f4d890'); c.fillStyle = '#4ca8d0'; c.fillRect(-190, 34, 380, 34); remplir(c, lisse([[-200, 70, 1], [0, 60], [200, 70, 1], [200, 200, 1], [-200, 200, 1]]), '#f4d890'); peindre(c, rond(-84, -92, 24), '#ffe08a', P.encre, 3.5); ligne(c, [[4, 110], [-4, -60]], P.encre, 9); ligne(c, [[4, 110], [-4, -60]], '#f7f0e0', 4.5); ombrer(c, lisse([[-92, -26, 1], [-60, -70], [-4, -92], [56, -74], [92, -34, 1], [0, -44]]), '#e0566e', () => { for (const x of [-46, 46]) ligne(c, [[-4, -92], [x, -20]], '#ffffff', 16); }, 4); pi(c, -44, 110, 0.46, t); lo(c, 54, 112, 0.62, t); for (const d of [-1, 1]) peindre(c, rond(54 + d * 13, 49, 10, 8), '#2c2438', P.encre, 2.5); loulou(c, 'viggo', -120, 106, 0.42, false, 1); loulou(c, 'harry', 124, 106 + saut(t, 2, 14), 0.42, true, -1); }],
  ['La bataille', { loup: [96, -14], viggo: [-104, -14], harry: [-44, 6] }, [['viggo', 'Trois, deux, un… FEU !'], ['loup', 'Je me rends ! Je me rends !'], ['harry', 'On n\'a pas entendu !']], (c, t) => { fondB(c, '#88a8d8', NEIGE); loulou(c, 'viggo', -118, 100 + saut(t, 0, 6), 0.44, true, 1); loulou(c, 'harry', -58, 112 + saut(t, 2, 6), 0.44, true, 1); pi(c, -2, 96, 0.4, t, 'salut'); lo(c, 98, 112, 0.64, t, 'assis'); ombrer(c, lisse([[44, 118, 1], [50, 92], [90, 84], [134, 90], [144, 118, 1]]), NEIGE, () => {}, 4); for (let i = 0; i < 4; i++) { const k = (t * 0.8 + i / 4) % 1; peindre(c, rond(-90 + k * 180, 50 - Math.sin(k * Math.PI) * 78 + k * 6, 8), '#ffffff', P.encre, 2.5); } peindre(c, rond(98, 26, 13, 8), '#ffffff', P.encre, 2.5); }],
  ['La luge', { loup: [58, -54], viggo: [-66, -20], harry: [-2, -44] }, [['harry', 'PLUS VIIIITE !'], ['viggo', 'Où est le frein ?'], ['loup', 'Il y avait un frein ?']], (c, t) => { c.fillStyle = '#6c94d0'; c.fillRect(-190, -190, 380, 380); c.save(); c.rotate(0.22); for (let i = 0; i < 4; i++) { const x = 220 - ((t * 190 + i * 120) % 480); peindre(c, lisse([[x - 30, 64, 1], [x, -74, 1], [x + 30, 64, 1]]), '#3c7c70', P.encre, 3); } remplir(c, lisse([[-260, 62, 1], [260, 62, 1], [260, 280, 1], [-260, 280, 1]]), NEIGE); for (let i = 0; i < 5; i++) { const x = 200 - ((t * 300 + i * 90) % 440); ligne(c, [[x, 106 + i * 5], [x + 34, 106 + i * 5]], '#c8dcf0', 4); } c.translate(0, saut(t * 2, 0, 5)); loulou(c, 'viggo', -78, 82, 0.4, false, 1); pi(c, -36, 84, 0.4, t, 'salut'); loulou(c, 'harry', 12, 80, 0.4, true, 1); lo(c, 64, 84, 0.58, t, 'assis', { sansQueue: true }); ombrer(c, lisse([[-112, 70, 1], [96, 70, 1], [116, 52], [124, 66], [104, 92, 1], [-112, 92, 1]]), '#c8503c', () => {}, 4); ligne(c, [[-104, 100], [100, 100], [128, 78]], P.encre, 6); c.restore(); }],
  ['La boum', { loup: [56, -36], viggo: [-112, -10], harry: [116, -10] }, [['harry', 'C\'est MA chanson !'], ['loup', 'Regardez. Ça, c\'est le moulin.'], ['viggo', 'On dirait un loup qui glisse.']], (c, t) => { fondB(c, '#4c2c74', '#7c4ca0'); for (let i = 0; i < 6; i++) { c.globalAlpha = 0.28; remplir(c, lisse([[0, -120, 1], [Math.sin(t + i) * 190 - 26, 150, 1], [Math.sin(t + i) * 190 + 26, 150, 1]]), ['#f0909c', '#f7c94f', '#8ac8f0', '#8ad0a0', '#b592dc', '#f08a3c'][i]); } c.globalAlpha = 1; ligne(c, [[0, -180], [0, -136]], P.encre, 3); peindre(c, rond(0, -114, 25), '#d8e4f4', P.encre, 4); for (let i = 0; i < 9; i++) if (Math.sin(t * 7 + i * 2) > 0) remplir(c, rond(-14 + (i % 3) * 14, -128 + Math.floor(i / 3) * 14, 4.5), '#ffffff'); for (const [f, x, i] of [['v', -118, 0], ['p', -50, 1], ['l', 50, 2], ['h', 122, 3]]) { c.save(); c.translate(x, 110 + saut(t, i, 13)); c.rotate(Math.sin(t * 5 + i) * 0.16); if (f === 'v') loulou(c, 'viggo', 0, 0, 0.42, true, 1); if (f === 'h') loulou(c, 'harry', 0, 0, 0.42, true, -1); if (f === 'p') pi(c, 0, 0, 0.46, t, 'salut'); if (f === 'l') lo(c, 0, 0, 0.62, t, 'joie', { fige: true }); c.restore(); } }],
  ['La boule', { loup: [56, -36], viggo: [-112, -8], harry: [120, -8] }, [['loup', 'Regardez. Il y a nous, dedans.'], ['viggo', 'Et dedans, il y a encore nous ?'], ['harry', 'Ne secouez PAS !']], (c, t, n = 0) => { fondB(c, '#a87c9c', '#c8a4b8'); pi(c, -52, 110, 0.48, t); lo(c, 56, 112, 0.64, t, 'assis'); loulou(c, 'viggo', -118, 106, 0.42, false, 1); loulou(c, 'harry', 122, 106, 0.42, true, -1); c.save(); c.translate(2, 106); c.scale(0.22, 0.22); c.beginPath(); c.arc(0, 0, VERRE, 0, TAU); c.fillStyle = '#a87c9c'; c.fill(); if (n < 1) { c.save(); c.clip(); SCENES[6][3](c, t, n + 1); c.restore(); } c.beginPath(); c.arc(0, 0, VERRE, 0, TAU); c.lineWidth = 16; c.strokeStyle = P.encre; c.stroke(); carre(c, -110, 150, 220, 60, 16, '#8a5434', P.encre, 14); c.restore(); }],
  ['Le baiser', { loup: [64, -40], viggo: [-84, -14], harry: [100, -8] }, [['viggo', 'Beurk. Ils recommencent.'], ['harry', 'ENCORE un bisou !'], ['loup', 'Ici, il neige exprès pour toi.']], (c, t) => { fondB(c, '#2c3c78', NEIGE); peindre(c, rond(-78, -78, 34), '#ffe9a8', P.encre, 4); for (const [x, y, q] of [[-88, -86, 6], [-65, -74, 5], [-82, -62, 4]]) remplir(c, rond(x, y, q), '#f7cf70'); c.save(); c.translate(-24, 112); c.rotate(0.07); pi(c, 0, 0, 0.5, t, 'dodo'); c.restore(); c.save(); c.translate(32, 112); c.rotate(-0.1); lo(c, 0, 0, 0.68, t, 'joie', { fige: true }); c.restore(); loulou(c, 'viggo', -122, 108, 0.42, false, -1); loulou(c, 'harry', 124, 108 + saut(t, 0, 8), 0.42, true, -1); for (let i = 0; i < 4; i++) { const k = (t * 0.3 + i / 4) % 1; c.globalAlpha = Math.sin(k * Math.PI); coeur(c, -14 + Math.sin(i * 3 + t) * 22, 4 - k * 66, 0.8, '#f0707c'); } c.globalAlpha = 1; }],
  ['Le géant', { loup: [40, -92], viggo: [-70, -92], harry: [80, -92] }, [['viggo', 'Ne bougez plus. Il nous regarde.'], ['loup', 'C\'est un monstre. Il a un bec.'], ['harry', 'COUCOU COUAC !']], (c, t) => { fondB(c, '#e8c8a0', NEIGE); c.save(); c.translate(Math.sin(t * 0.8) * 16, -50); peindre(c, rond(0, 0, 132, 96), '#3c8c64', P.encre, 5); for (let i = 0; i < 14; i++) ligne(c, [[-110 + i * 17, -70 + (i % 4) * 9], [-104 + i * 17, -48 + (i % 4) * 9]], '#2c6c4c', 4); for (const d of [-1, 1]) { peindre(c, rond(d * 46, -18, 38, 42), '#ffffff', P.encre, 5); remplir(c, rond(d * 46 + Math.sin(t * 1.6) * 14, -6 + d * 4, 12), P.encre); } peindre(c, lisse([[-58, 34], [0, 18], [58, 34], [48, 58], [0, 66], [-48, 58]]), '#f7b03c', P.encre, 5); for (const d of [-11, 11]) remplir(c, rond(d, 34, 4), P.encre); c.restore(); remplir(c, lisse([[-200, 78, 1], [0, 66], [200, 78, 1], [200, 200, 1], [-200, 200, 1]]), NEIGE); pi(c, -26, 116, 0.42, t); lo(c, 40, 118, 0.56, t, 'assis'); loulou(c, 'viggo', -96, 112, 0.4, false, 1); loulou(c, 'harry', 106, 112 + saut(t, 0, 12), 0.4, true, -1); }],
];
const AVANT = [['harry', 'Aaaaah !'], ['viggo', 'Maman, ARRÊTE ! Non. Encore !'], ['loup', 'J\'ai la barbe à l\'envers !'], ['harry', 'On est des FLOCONS !'], ['loup', 'Doucement, j\'ai mangé !']];
const bouleJeu = {
  nom: 'La boule à neige', energie: 0, fond: ['#3a2c50', '#7c5068'], consigne: 'Secoue-la avec ton doigt. Qui est dedans ?',
  creer(corse, livre, n, vus = {}) { const vu = (Array.isArray(vus.boules) ? vus.boules : []).filter((i) => SCENES[i]); vus.boules = vu; const s = { vu, ordre: [], k: -1, e: 0, dx: 0, dy: 0, px: 0, py: 0, tenu: false, auto: 0, blanc: 0, change: false, t: 0, l: -1, lt: 0, cri: rng.int(0, 4), neige: Array.from({ length: 90 }, () => { const a = fxRng.range(0, TAU), r = Math.sqrt(fxRng.range(0, 1)) * VERRE; return { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: fxRng.range(14, 40), q: fxRng.range(2, 4.4), a: 0 }; }) }; this.autre(s); return s; },
  autre(s) { if (!s.ordre.length) { const l = SCENES.map((_, i) => i).filter((i) => i !== s.k); while (l.length) s.ordre.push(l.splice(rng.int(0, l.length - 1), 1)[0]); s.ordre.sort((a, b) => s.vu.includes(a) - s.vu.includes(b)); } s.k = s.ordre.shift(); if (!s.vu.includes(s.k)) s.vu.push(s.k); s.l = -1; s.lt = 1.6; },
  maj(s, dt, p, o) {
    s.t += dt; const dans = Math.hypot(p.x - CX, p.y - CY) < VERRE + 20; let ax = 0, ay = 0;
    if (p.pressed) { if (sur(p, REPOSE) && s.t > 1) { s.fini = true; return; } if (sur(p, SECOUE) && !s.auto) { s.auto = 1; son.page(); } if (dans) { s.tenu = true; s.px = p.x; s.py = p.y; s.ox = p.x; s.oy = p.y; } } if (!p.down) s.tenu = false;
    if (s.tenu) { const mx = p.x - s.px, my = p.y - s.py; s.px = p.x; s.py = p.y; s.e += Math.hypot(mx, my) / 620; ax = mx; ay = my; s.dx = Math.max(-64, Math.min(64, p.x - s.ox)); s.dy = Math.max(-26, Math.min(26, p.y - s.oy)); }
    else if (s.auto) { s.auto = Math.max(0, s.auto - dt); const v = Math.sin(s.auto * 34) * 44 * Math.min(1, s.auto * 3); ax = v - s.dx; s.dx = v; s.e += dt * 1.6; } else { s.dx -= s.dx * Math.min(1, dt * 9); s.dy -= s.dy * Math.min(1, dt * 9); }
    s.e = Math.max(0, s.e - dt * 0.28); if (s.e >= 1 && !s.blanc) { s.e = 0.4; s.blanc = 1; s.change = true; s.l = -1; s.mot = AVANT[s.cri++ % AVANT.length]; son.voix(s.mot[0]); son.filante?.(); }
    if (s.blanc) { s.blanc = Math.max(0, s.blanc - dt * 0.62); if (s.change && s.blanc < 0.62) { s.change = false; this.autre(s); son.palier(); o.eclat(CX, CY, 24); } }
    for (const f of s.neige) { f.vx += -ax * 5 * fxRng.range(0.3, 1.2); f.vy += -ay * 5 * fxRng.range(0.3, 1.2) - Math.abs(ax) * fxRng.range(0, 7); f.vx -= f.vx * dt * 1.6; f.vy += (26 + f.q * 5 - f.vy) * dt * 1.6; f.x += (f.vx + Math.sin(s.t + f.q * 9) * 6) * dt; f.y += f.vy * dt; const r = Math.hypot(f.x, f.y), m = VERRE - 8; if (f.y > 108 + f.q * 8 && f.vy > 0) { f.a += dt; f.y = 108 + f.q * 8; f.vx *= 0.9; if (f.a > 3 + f.q) { f.a = 0; f.y = -m * 0.8; f.x = fxRng.range(-90, 90); f.vy = 10; } } else if (r > m) { f.x *= m / r; f.y *= m / r; f.vx *= -0.4; f.vy *= f.y < 0 ? -0.2 : 0.4; } }
    if (!s.blanc && s.l < 3) { s.lt += dt; if (s.lt > 2.7) { s.lt = 0; s.l++; const l = SCENES[s.k][2][s.l]; if (l) son.voix(l[0]); } }
  },
  dessin(c, s, t) {
    c.fillStyle = '#4a3858'; c.fillRect(0, 0, 960, 540); for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,0.035)'; c.fillRect(i * 80, 78, 40, 370); } carre(c, -10, 436, 980, 120, 0, '#7c5038', P.encre, 5); for (const y of [458, 530]) ligne(c, [[0, y], [960, y]], '#6c4430', 3);
    for (let i = 0; i < 9; i++) { const x = 60 + i * 105, y = 96 + Math.sin(i * 1.1) * 8; remplir(c, rond(x, y, 17), `rgba(255,220,140,${0.12 + Math.sin(t * 2 + i) * 0.06})`); remplir(c, rond(x, y, 5), '#ffe9a8'); }
    dessinerPipoute(c, 118, 452, 0.98, t, s.e > 0.2 || s.blanc ? 'salut' : 'repos', { regard: 1 }); dessinerLoup(c, 830, 452, 1.3, t, 'assis', { regard: -1 });
    const gx = CX + s.dx, gy = CY + s.dy, pench = s.dx * 0.0032, sc = SCENES[s.k]; c.save(); c.translate(gx, gy + 180); c.rotate(pench); c.translate(0, -180);
    ombrer(c, lisse([[-112, 146, 1], [112, 146, 1], [138, 196, 1], [-138, 196, 1]]), '#a8683c', () => ligne(c, [[-150, 188], [150, 188]], '#7c4828', 9), 5); c.save(); c.beginPath(); c.arc(0, 0, VERRE, 0, TAU); c.clip(); c.save(); const rem = Math.min(1, Math.abs(s.dx) / 44 + s.blanc * 0.8); if (rem > 0.05) { c.rotate(Math.sin(t * 13) * 0.2 * rem); c.translate(0, -Math.abs(Math.sin(t * 17)) * 12 * rem); c.scale(1.2, 1.2); c.translate(0, -8); } sc[3](c, t); c.restore();
    if (s.blanc) { c.globalAlpha = Math.min(1, s.blanc > 0.62 ? (1 - s.blanc) * 4.5 : s.blanc * 2); c.fillStyle = '#f4faff'; c.fillRect(-190, -190, 380, 380); c.globalAlpha = 1; } for (const f of s.neige) remplir(c, rond(f.x, f.y, f.q), '#ffffff'); c.restore();
    c.lineWidth = 7; c.strokeStyle = P.encre; c.beginPath(); c.arc(0, 0, VERRE, 0, TAU); c.stroke(); c.globalAlpha = 0.5; ligne(c, [[-138, -50], [-116, -92], [-78, -126]], '#ffffff', 11); ligne(c, [[-146, -22], [-145, -14]], '#ffffff', 10); c.globalAlpha = 1; carre(c, -82, 156, 164, 30, 9, P.miel, P.encre, 3.5); ecrire(c, s.blanc ? '…' : sc[0], 0, 172, 17, P.encre);
    c.restore(); const l = s.blanc ? s.mot : sc[2][s.l]; if (l) { const [x, y] = s.blanc ? [0, -70] : sc[1][l[0]]; dessinerBulle(c, gx + x, gy + y, t, l[1], 16); }
    bouton(c, SECOUE, 'Secouer !', !s.auto && !s.blanc); bouton(c, REPOSE, 'La reposer'); if (s.e > 0.08 && !s.blanc) { carre(c, 730, 490, 150, 18, 9, '#4a3226', P.encre, 2.5); carre(c, 732, 492, 146 * Math.min(1, s.e), 14, 7, '#8ac8f0', null); }
  },
  avance: (s) => `${s.vu.length} / ${SCENES.length} scènes`,
};
export const HIVER = { bonhomme: bonhommeJeu, bouleneige: bouleJeu };
