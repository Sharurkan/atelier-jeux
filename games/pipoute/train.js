// « Le train de nuit » : une enquête roulante, sur le moteur pointclic.js. Partie gardée dans vus.train.
import { P } from './personnages.js';
import { image } from './decor.js';
import { imageHabitant } from './decor-suite.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, lueur, poser, sur, img } from './jeux-outils.js';
import { pointClic, choix } from './pointclic.js';
import { pipouteD, loupD, garconD, imageSac, porteD, sol, SOL, H, K, coeur } from './enquete-decors.js';
import { LIEUX, OBJETS, INDICES, INTRO, REFUS, BAVARDAGES, AIDES, MALLE_BON, QUI, QUI_BON, OU, OU_BON, FIN } from './train-histoire.js';

const MURS = { restaurant: ['#7c2c3c', '#8c3848'], loco: ['#3c4454', '#465064'], couchettes: ['#2c5460', '#346270'], fourgon: ['#7c5a40', '#8a6648'] };
const FENETRES = { restaurant: [[410, 120, 180, 100], [640, 110, 170, 100]], loco: [[250, 120, 250, 110]], couchettes: [[170, 124, 160, 100]], fourgon: [] };
const bete = (n) => img(`bete${n}`, () => imageHabitant(n));
const assiette = (c, x, y, l) => { peindre(c, rond(x, y, l, l * 0.24), '#ffffff', P.encre, 4); c.lineWidth = 2; c.strokeStyle = '#c8d0dc'; c.stroke(rond(x, y - 1, l * 0.7, l * 0.14)); };
const gateau = (c, x, y) => { for (const [l, h, k] of [[84, 34, '#7c4a34'], [56, 28, '#f0909c']]) { carre(c, x - l / 2, y - h, l, h, 8, k, P.encre, 4); for (let i = 0; i < l / 14 - 1; i++) remplir(c, rond(x - l / 2 + 12 + i * 14, y - h + 4, 7, 6), P.creme); y -= h; } coeur(c, x, y - 13, 1.2, '#e8486a'); };
const casquette = (c, x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); ombrer(c, lisse([[-26, 0, 1], [-30, -20], [0, -30], [30, -20], [26, 0, 1]]), '#2c3c74', () => {}, 4); carre(c, -27, -8, 54, 10, 3, '#c8323c', P.encre, 3); ombrer(c, lisse([[-30, 2, 1], [22, 2, 1], [14, 12], [-24, 12]]), '#1c2440', () => {}, 3); etoile(c, 0, -17, 6, P.miel, 0, 1.5); c.restore(); };
const FIXES = {
  restaurant(c) {
    porteD(c, 18); porteD(c, 858); ligne(c, [[110, 300], [850, 300]], '#5c1c2c', 8); carre(c, 150, 168, 72, 8, 3, P.miel, P.encre, 2); carre(c, 430, 84, 140, 32, 6, '#1c1c2c', P.encre, 4); ecrire(c, 'DÉPART 7 H 52', 500, 101, 15, '#ffd84c');
    for (const x of [262, 370]) { ligne(c, [[x, 350], [x, 406]], P.encre, 12); ligne(c, [[x, 350], [x, 404]], P.bois, 6); } ombrer(c, lisse([[232, 336, 1], [400, 336, 1], [408, 384], [384, 374], [360, 386], [336, 374], [312, 386], [288, 374], [264, 386], [224, 382]]), '#fff3dc', () => {}, 5); assiette(c, 316, 332, 56); for (const [x, y] of [[292, 330], [322, 334], [338, 329], [306, 336]]) remplir(c, rond(x, y, 2.6, 1.8), '#8a5230');
    carre(c, 628, 296, 176, 108, 8, '#2c2438', P.encre, 5); carre(c, 620, 318, 150, 22, 4, '#ffffff', P.encre, 4); for (let i = 1; i < 12; i++) { ligne(c, [[620 + i * 12.5, 320], [620 + i * 12.5, 338]], '#a0a0b0', 1.5); if (i % 3) ligne(c, [[620 + i * 12.5, 320], [620 + i * 12.5, 331]], P.encre, 6); } carre(c, 672, 352, 80, 38, 4, '#443a54', null);
  },
  loco(c) {
    porteD(c, 858); carre(c, 96, 190, 132, 218, 16, '#2c3040', P.encre, 6); carre(c, 112, 290, 100, 92, 40, '#140c14', P.encre, 5); for (const [x, y] of [[112, 206], [212, 206], [112, 274], [212, 274]]) peindre(c, rond(x, y, 5), P.miel, P.encre, 2); peindre(c, rond(162, 240, 26), P.creme, P.encre, 4.5); ligne(c, [[162, 240], [176, 224]], '#c8323c', 5); ligne(c, [[162, 190], [162, 78]], P.encre, 34); ligne(c, [[162, 190], [162, 78]], '#c88a3c', 24);
    for (const q of [0, 1]) for (const [x, y, r] of [[254, 392, 16], [282, 394, 18], [312, 392, 16], [268, 372, 16], [298, 370, 17], [284, 350, 15]]) q ? (remplir(c, rond(x, y, r), '#3a3444'), remplir(c, rond(x - 5, y - 5, r * 0.3), '#5c566c')) : peindre(c, rond(x, y, r), null, P.encre, 7); for (const [x, y] of [[268, 384], [290, 388]]) for (const d of [-5, 0, 5]) ligne(c, [[x + d, y], [x + d * 1.3, y - 10]], '#8c86a0', 2.4);
    carre(c, 550, 186, 142, 146, 12, '#c88a3c', P.encre, 5); ['Vite', 'Très vite', 'Doudou'].forEach((m, i) => { const x = 574 + i * 46; carre(c, x - 5, 214, 10, 74, 5, '#4c3420', null); const y = i === 2 ? 224 : 280; ligne(c, [[x, 250], [x, y]], P.argent, 5); peindre(c, rond(x, y, 10), i === 2 ? '#f0909c' : '#e0444c', P.encre, 3.5); ecrire(c, m, x, 308, 10.5, P.encre); });
  },
  couchettes(c) {
    porteD(c, 18); porteD(c, 858, '#8a3c44'); ecrire(c, 'FOURGON', 900, 238, 12, P.miel); for (const [x, l, k] of [[388, 134, '#f0803c'], [560, 200, '#2c3c74']]) for (const y of [150, 286]) { carre(c, x, y, l, 104, 10, '#1c3038', P.encre, 5); carre(c, x + 5, y + 70, l - 10, 30, 8, y === 150 || l > 150 ? k : '#b592dc', P.encre, 4); peindre(c, rond(x + 34, y + 64, 28, 13), '#ffffff', P.encre, 3.5); }
    remplir(c, rond(602, 346, 9, 5), '#fff0b8'); remplir(c, rond(612, 350, 4), '#fff0b8'); carre(c, 664, 298, 82, 22, 4, P.creme, P.encre, 2.5); ecrire(c, 'LE CHEF', 705, 310, 13, P.encre); ecrire(c, 'PIPOU', 455, 162, 12, P.creme); for (let i = 0; i < 9; i++) ligne(c, [[424 + i * 9, 200 + (i % 3) * 7], [431 + i * 9, 195 + (i % 3) * 7]], '#c8642c', 2.2); ligne(c, [[540, 150], [540, 404]], P.encre, 11); ligne(c, [[540, 150], [540, 404]], P.miel, 5); for (let y = 190; y < 400; y += 44) { ligne(c, [[528, y], [552, y]], P.encre, 9); ligne(c, [[528, y], [552, y]], P.miel, 4); }
  },
  fourgon(c) {
    porteD(c, 18); for (const [x, y, w, h, k] of [[168, 330, 140, 76, '#8a5230'], [664, 330, 200, 76, '#4f8a94'], [676, 252, 92, 76, '#c8784c'], [776, 268, 76, 60, '#9a84d0']]) { carre(c, x, y, w, h, 9, k, P.encre, 5); for (const d of [0.2, 0.8]) carre(c, x + w * d - 6, y, 12, h, 2, 'rgba(0,0,0,0.25)', null); } carre(c, 470, 318, 170, 90, 9, '#2c3c74', P.encre, 5); ombrer(c, lisse([[464, 322, 1], [474, 288], [636, 288], [646, 322, 1]]), '#3c4e8c', () => {}, 5); for (const x of [524, 555, 586]) carre(c, x - 11, 336, 22, 26, 4, P.creme, P.encre, 3); ecrire(c, 'LE CHEF', 555, 388, 14, P.miel); for (let i = 0; i < 3; i++) ligne(c, [[330 + i * 12, 300], [330 + i * 12, 404]], '#5c4030', 4);
  },
};
function lieu(c, l, f, t) {
  const [k, k2] = MURS[l]; c.fillStyle = k; c.fillRect(0, 0, 960, SOL); for (let i = 0; i < 14; i++) { c.fillStyle = k2; c.fillRect(i * 72, 0, 34, SOL); }
  for (const [x, y, w, h] of FENETRES[l]) { carre(c, x - 10, y - 10, w + 20, h + 20, 20, P.miel, P.encre, 4.5); c.save(); c.beginPath(); c.roundRect(x, y, w, h, 12); c.clip(); c.fillStyle = '#141c44'; c.fillRect(x, y, w, h); for (let i = 0; i < 12; i++) remplir(c, rond(x + w - ((t * (14 + (i % 3) * 8) + i * 47) % w), y + 8 + (i * 29) % (h * 0.6), 1.4 + (i % 3) * 0.6), P.creme); peindre(c, rond(x + w * 0.72, y + 32, 18), P.creme, null); for (let i = 0; i < 5; i++) { const q = x + w + 40 - ((t * 60 + i * 76) % (w + 100)); remplir(c, lisse([[q - 34, y + h + 6, 1], [q, y + h - 42 - (i % 2) * 14, 1], [q + 34, y + h + 6, 1]]), '#24346c'); } c.restore(); c.beginPath(); c.roundRect(x, y, w, h, 12); c.lineWidth = 3.5; c.strokeStyle = P.encre; c.stroke(); }
  const im = img(`lieuT${l}`, () => image(960, H, (g) => { sol(g, l === 'loco' ? '#54505c' : '#8c4438', l === 'loco' ? '#46424e' : '#7a382e'); FIXES[l](g); }, 1.5)), b = Math.sin(t * 9) * 0.8; c.drawImage(im.c, 0, b, 960, H); c.fillStyle = 'rgba(30,20,44,0.6)'; c.fillRect(0, 0, 960, 78);
  if (l === 'restaurant') {
    if (!f.menu) { c.save(); c.translate(186, 176); c.rotate(Math.sin(t * 2) * 0.05); carre(c, -30, 0, 60, 90, 4, P.creme, P.encre, 3.5); ecrire(c, 'MENU', 0, 16, 14, '#a8404c'); ['soupe', 'soupe', 'gâteau', 'soupe'].forEach((m, i) => ecrire(c, m, 0, 34 + i * 14, 11, P.encre)); ligne(c, [[-22, 62], [22, 62]], '#c8323c', 2.5); c.restore(); }
    const o = f.revele ? 0 : Math.sin(t * 0.8) * 2; poser(c, bete(6), 496, 338 + o, 1.22); casquette(c, 474, 290 + o, 0.85); if (f.revele) for (let i = 0; i < 4; i++) remplir(c, rond(452 + i * 9, 336 + Math.sin(t * 8 + i) * 2, 4.5, 3.5), i % 2 ? '#f0909c' : '#8a5230');
    poser(c, bete(7), 724, 282 + Math.sin(t * 4) * 3, 1.12); for (let i = 0; i < 3; i++) { const q = (t * 0.4 + i / 3) % 1; c.globalAlpha = Math.sin(q * Math.PI); ecrire(c, i % 2 ? '♪' : '♫', 660 + i * 50 + Math.sin(q * 6) * 8, 240 - q * 60, 22, P.miel); } c.globalAlpha = 1; if (f.revele) { gateau(c, 316, 330); for (let i = 0; i < 8; i++) { const q = (t * 0.2 + i / 8) % 1; c.globalAlpha = Math.sin(q * Math.PI); coeur(c, 230 + ((i * 3) % 8) * 24, 280 - q * 160, 1); } c.globalAlpha = 1; }
  }
  if (l === 'loco') { lueur(c, 162, 350, 130, 0.7 + Math.sin(t * 8) * 0.1); for (const [x, h, q] of [[142, 40, '#f08030'], [182, 36, '#f08030'], [162, 56, '#ffb03a'], [162, 30, '#ffe08a']]) peindre(c, lisse([[x - 15, 380], [x - 9, 380 - h * 0.5], [x + Math.sin(t * 8 + x) * 4, 380 - h, 1], [x + 10, 380 - h * 0.5], [x + 15, 380]]), q, null); poser(c, bete(12), 470, 340 + Math.abs(Math.sin(t * 4)) * -3, 1.22); for (let i = 0; i < 3; i++) if (!f.registre) ligne(c, [[512 + i * 10, 268 - Math.sin(t * 9 + i) * 6], [516 + i * 10, 280 + Math.sin(t * 9 + i) * 6]], P.creme, 3); }
  if (l === 'couchettes') { poser(c, bete(9), 236, 340, 1.22); if (!f.cle) { c.save(); c.translate(182, 338 + Math.sin(t * 7) * 2); c.rotate(1.3 + Math.sin(t * 7) * 0.1); poser(c, imageSac('cle'), 0, 0, 0.8); c.restore(); } }
  if (l === 'fourgon') {
    const v = Math.max(0, Math.sin(t * 2)) * Math.sin(t * 26) * 2.5; carre(c, 780 + v, 270, 68, 56, 9, '#9a84d0', P.encre, 4.5); ecrire(c, 'TURBO', 814 + v, 298, 13, P.creme);
    poser(c, bete(5), 240, 278 + Math.sin(t * 1.5) * 1.5, 1.1); if (f.nuit) { c.fillStyle = 'rgba(16,14,48,0.62)'; c.fillRect(0, 78, 960, H - 78); for (const d of [-1, 1]) lueur(c, 237 + d * 12, 256, 22, 0.6); } else { lueur(c, 470, 176, 210, 0.75); }
    ligne(c, [[470, 78], [470, 130]], P.encre, 4); ombrer(c, lisse([[436, 172, 1], [452, 130, 1], [488, 130, 1], [504, 172, 1]]), f.nuit ? '#6a5a5c' : '#ffd84c', () => {}, 4.5);
  }
}
const SACT = { menu: (c) => { c.rotate(-0.1); carre(c, -17, -23, 34, 46, 4, P.creme, P.encre, 3.5); ecrire(c, 'MENU', 0, -12, 9, '#a8404c'); for (const y of [-2, 6, 14]) ligne(c, [[-10, y], [10, y]], '#b8a88c', 2.5); }, sifflet: (c) => { ombrer(c, lisse([[-22, -12, 1], [8, -12, 1], [18, -4], [18, 10], [6, 18], [-6, 12], [-8, -1, 1], [-22, -1, 1]]), P.miel, () => {}, 3.5); peindre(c, rond(6, 4, 5), '#8a5a1c', P.encre, 2); c.lineWidth = 3; c.strokeStyle = '#c8323c'; c.stroke(rond(20, -12, 7)); } };
const sac = (id) => (SACT[id] ? img(`sacT${id}`, () => image(60, 60, (c) => { c.translate(30, 30); SACT[id](c); }, 3)) : imageSac(id));

// ---------- Énigmes ----------
const CODE = [7, 5, 2], ROUE = (i) => ({ x: 270 + i * 150, y: 196, w: 120, h: 150 });
const malle = {
  touche(s, p, o, jeu) { const i = [0, 1, 2].findIndex((k) => sur(p, ROUE(k))); if (i < 0) return; s.roues[i] = (s.roues[i] + (p.y < ROUE(i).y + 75 ? 1 : 9)) % 10; son.note(s.roues[i]); if (!s.roues.every((r, k) => r === CODE[k])) return; s.ouvre = ''; s.e.f.sifflet = 1; s.e.sac.push('sifflet'); jeu.gagner(s, 'o:sifflet'); o.eclat(480, 270, 30); jeu.dire(s, MALLE_BON); },
  dessin(c, s) { carre(c, 236, 140, 488, 270, 20, '#2c3c74', P.encre, 7); carre(c, 254, 158, 452, 234, 12, '#3c4e8c', P.encre, 4); for (let i = 0; i < 3; i++) { const b = ROUE(i); carre(c, b.x, b.y, b.w, b.h, 16, P.creme, P.encre, 5); ecrire(c, String(s.roues[i]), b.x + 60, b.y + 77, 70, P.encre); for (const [y, d] of [[b.y + 18, -1], [b.y + 132, 1]]) ligne(c, [[b.x + 48, y - d * 4], [b.x + 60, y + d * 5], [b.x + 72, y - d * 4]], '#c88a3c', 5); } ecrire(c, 'H', 405, 271, 22, P.miel); ecrire(c, '« L\'heure du départ, pour ne jamais l\'oublier. » En haut ça monte, en bas ça descend.', 480, 108, 17); },
};
const qui = choix({ id: 'qui', sous: 'Tous les passagers retiennent leur souffle.', question: 'Qui a mangé le gâteau du chef ?', options: QUI, bon: 3, gagne(s, o, jeu) { son.palier(); jeu.dire(s, QUI_BON, 'ou'); } });
const ou = choix({ id: 'ou', sous: 'Une dernière question.', question: 'Où est le gâteau, maintenant ?', options: OU, bon: 3, gagne(s, o, jeu) { son.palier(); jeu.dire(s, OU_BON, 'fin'); } });
function dessinCarnet(c, s) {
  carre(c, 92, 84, 776, 430, 18, '#fff8e8', P.encre, 5); carre(c, 92, 84, 34, 430, 12, '#2c3c74', P.encre, 5); ecrire(c, 'Le gâteau du chef de gare', 496, 118, 24, '#2c3c74');
  Object.entries(INDICES).forEach(([id, [nom, detail]], i) => { const y = 172 + i * 55, ok = s.e.indices.includes(id); ligne(c, [[146, y + 29], [846, y + 29]], '#d8cdb4', 1.5); ecrire(c, ok ? '✓' : '?', 164, y + 2, 22, ok ? '#3f8a5c' : '#b8a88c'); ecrire(c, ok ? nom : 'Un indice à trouver', 192, y - 8, 18, ok ? P.encre : '#a89878', 'left'); if (ok) ecrire(c, detail, 192, y + 14, 15, '#8a5a3c', 'left'); });
}
export const train = pointClic({
  cle: 'train', nom: 'Le gâteau du train de nuit', energie: 2, fond: ['#241c34', '#3a2c4c'], consigne: 'Qui a mangé le gâteau du chef de gare ? Fouille les wagons.',
  lieux: LIEUX, objets: OBJETS, indices: INDICES, intro: INTRO, refus: REFUS, bavardages: BAVARDAGES, aides: AIDES, debut: 'restaurant', sac: ['loupe'],
  etat: () => ({ roues: [0, 0, 0] }), enigmes: { malle, qui, ou }, suites: { fin: (s, o, jeu) => jeu.reveler(s, o, FIN, 316) },
  scene: { pipoute: 196, loup: 106, viggo: 600, harry: 826, voix: { mollo: [496, 262], octave: [716, 236] } }, classer: 'Tchou tchou !', resolu: 'Affaire résolue',
  carnet: (e) => `Carnet  ${e.indices.length} / 6`, motIndice: (id) => `Indice : ${INDICES[id][0][0].toLowerCase()}${INDICES[id][0].slice(1)}`, dessinCarnet,
  dessins: { lieu, sac, pipoute: pipouteD, loup: loupD, garcon: garconD },
});
