// Le défilé de mode : elle habille toute la famille, chacun défile et prend une pose ridicule. Couac commente.
import { rng } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup, HEROS } from './personnages.js';
import { imageHabitant } from './decor-suite.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, lueur, poser, bouton, sur, img } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';
import { coeur } from './enquete-decors.js';
import { imageCouac } from './pointclic.js';

const E = P.encre;
// Une pièce : [nom, ce que Couac en dit, dessin]. Chapeaux : posés en (0, 0). Visage : centré entre les yeux. Habits : centrés sur le ventre.
const CHAPEAUX = [
  ['L\'ananas', 'Un ananas. Cent pour cent vitamines.', (c) => { for (const [x, y, a] of [[-18, -62, -0.5], [0, -70, 0], [18, -62, 0.5]]) { c.save(); c.translate(x * 0.5, -46); c.rotate(a); peindre(c, lisse([[-8, 0, 1], [0, -34, 1], [8, 0, 1]]), '#4fa864', E, 3); c.restore(); } ombrer(c, rond(0, -22, 26, 28), '#f7b83c', () => { for (let i = -3; i < 4; i++) { ligne(c, [[i * 13 - 30, -52], [i * 13 + 30, 8]], '#c8843c', 2.5); ligne(c, [[i * 13 + 30, -52], [i * 13 - 30, 8]], '#c8843c', 2.5); } }, 4); }],
  ['L\'abat-jour', 'Un abat-jour. C\'est une idée lumineuse.', (c, t) => { lueur(c, 0, -14, 70, 0.6 + Math.sin(t * 3) * 0.2); ombrer(c, lisse([[-48, 8, 1], [-26, -42, 1], [26, -42, 1], [48, 8, 1]]), '#f0909c', () => { for (const x of [-24, 0, 24]) ligne(c, [[x * 0.6, -44], [x * 1.2, 10]], '#f7c4cc', 5); }, 4); for (let x = -42; x < 48; x += 12) peindre(c, rond(x, 12, 4), P.miel, E, 1.8); }],
  ['Le nid', 'Un nid. Occupé, visiblement.', (c, t) => { c.save(); c.translate(0, -24 + Math.abs(Math.sin(t * 4)) * -4); peindre(c, rond(0, 0, 15, 14), '#6cb4e8', E, 3); for (const d of [-5, 7]) { peindre(c, rond(d, -3, 4.5), '#ffffff', E, 1.8); remplir(c, rond(d + 1, -3, 2), E); } peindre(c, lisse([[-4, 3, 1], [9, 3, 1], [3, 10, 1]]), P.miel, E, 2); c.restore(); ombrer(c, lisse([[-42, -16], [0, -10], [42, -16], [32, 6], [0, 12], [-32, 6]]), '#a8744c', () => { for (let i = 0; i < 9; i++) ligne(c, [[-40 + i * 9, -14 + (i % 3) * 6], [-22 + i * 9, -4 + (i % 2) * 8]], '#6c4430', 2.5); }, 4); }],
  ['La pièce montée', 'Une pièce montée. Défense de lécher.', (c, t) => { ombrer(c, lisse([[-36, 6, 1], [-36, -18, 1], [36, -18, 1], [36, 6, 1]]), '#f7a8bc', () => {}, 4); ombrer(c, lisse([[-22, -18, 1], [-22, -42, 1], [22, -42, 1], [22, -18, 1]]), '#fff3d8', () => {}, 4); for (const x of [-27, -9, 9, 27]) peindre(c, rond(x, -18, 6), '#ffffff', E, 2); ligne(c, [[0, -42], [0, -56]], '#8ac8f0', 6); peindre(c, rond(0, -63, 4.5, 7 + Math.sin(t * 9)), P.miel, E, 2); }],
];
const VISAGES = [
  ['Les lunettes-cœurs', 'Des lunettes-cœurs. On voit tout en rose.', (c) => { ligne(c, [[-12, -2], [12, -2]], E, 5); for (const d of [-1, 1]) { c.save(); c.translate(d * 23, 0); coeur(c, 0, 0, 2.05, '#f0507c'); ligne(c, [[-7, -6], [-2, -9]], '#ffffff', 3); c.restore(); } }],
  ['La moustache', 'Une moustache. Très « comte ».', (c) => { for (const d of [-1, 1]) peindre(c, lisse([[0, 20, 1], [d * 14, 15], [d * 32, 22], [d * 42, 8, 1], [d * 36, 32], [d * 14, 32], [0, 27, 1]]), '#3a2430', E, 2.5); }],
  ['Le bec', 'Un bec. Enfin quelqu\'un de normal.', (c) => { ombrer(c, lisse([[-26, 14], [0, 6], [26, 14], [36, 26], [0, 32], [-36, 26]]), '#f7a03c', () => ligne(c, [[-34, 24], [0, 22], [34, 24]], '#b8681c', 3), 4); for (const d of [-7, 7]) remplir(c, rond(d, 14, 2.2), E); }],
  ['Le nez rouge', 'Un nez rouge. Sobre. Élégant.', (c) => { peindre(c, rond(0, 14, 14), '#e8343c', E, 4); remplir(c, rond(-5, 9, 4), '#ffb4b4'); }],
];
const HABITS = [
  ['Le boa', 'Un boa en plumes. Pas les miennes, j\'espère.', (c, t) => { const R = [[-46, -18], [-32, -6], [-14, 2], [4, 4], [22, -2], [38, -12], [46, 6], [48, 26], [46, 44]]; for (const [x, y] of R) for (let i = 0; i < 4; i++) ligne(c, [[x, y], [x + Math.cos(i * 1.57 + x + t) * 17, y + Math.sin(i * 1.57 + x + t) * 15]], '#e0509c', 5); for (const [x, y] of R) peindre(c, rond(x, y, 12), '#f07cb8', null); }],
  ['Le tutu', 'Un tutu. Il ne manque que la grâce.', (c, t) => { for (const [k, y, l] of [['#f7a8d0', 12, 78], ['#fbc8e0', 4, 70]]) peindre(c, lisse([[-30, y - 14], [0, y - 18], [30, y - 14], [l, y + 8], [l * 0.7, y + 18], [l * 0.4, y + 10], [l * 0.12, y + 20], [-l * 0.2, y + 10], [-l * 0.5, y + 20], [-l * 0.75, y + 10], [-l, y + 12]]), k, E, 3.5); for (let i = 0; i < 6; i++) etoile(c, -50 + i * 20, 10 + (i % 2) * 5, 4 + Math.sin(t * 4 + i) * 1.5, '#ffffff', i, 0); }],
  ['La bouée', 'Une bouée. On n\'est jamais trop prudent.', (c) => { ombrer(c, lisse([[-58, 4], [0, -8], [58, 4], [60, 24], [0, 36], [-60, 24]]), '#f7d04c', () => { for (const x of [-36, 8, 46]) ligne(c, [[x, -10], [x + 3, 40]], '#ffffff', 10); }, 4); c.save(); c.translate(-50, -14); peindre(c, rond(0, 0, 17), '#f7d04c', E, 4); peindre(c, lisse([[-14, -2, 1], [-30, 3], [-14, 8, 1]]), '#f08a3c', E, 3); remplir(c, rond(-4, -4, 3), E); c.restore(); }],
  ['Le gros nœud', 'Un gros nœud. C\'est un cadeau ?', (c) => { for (const d of [-1, 1]) { peindre(c, lisse([[0, 0, 1], [d * 18, 34], [d * 34, 46, 1], [d * 38, 30], [d * 12, 2]]), '#c83c50', E, 3.5); ombrer(c, lisse([[0, 0, 1], [d * 34, -26], [d * 56, -14], [d * 52, 18], [d * 30, 20]]), '#e8485c', () => ligne(c, [[0, 0], [d * 36, -4]], '#b02c44', 4), 4); } peindre(c, rond(0, 0, 12), '#e8485c', E, 4); }],
];
const RAYONS = [CHAPEAUX, VISAGES, HABITS], NOMS = ['Tête', 'Nez', 'Ventre'];
// Qui : [id, nom, ancres tête / visage / ventre (x, y, échelle), taille sur scène, ce qui est dit avant, après]
const MODELES = [
  ['loup', 'Pipou', [[0, -152, 0.86], [0, -104, 0.86], [0, -36, 0.9]], 1.5, ['loup', 'Je n\'ai rien à me mettre. Vraiment rien.'], ['loup', 'J\'ai un talent caché. Il est très caché.']],
  ['viggo', 'Viggo', [[0, -176, 0.95], [0, -130, 0.95], [0, -56, 0.78]], 1.4, ['viggo', 'Moi, je veux être CHIC.'], ['viggo', 'J\'étais comment ? J\'étais chic ?']],
  ['harry', 'Harry', [[0, -180, 0.95], [0, -130, 0.95], [0, -56, 0.78]], 1.4, ['harry', 'Moi je veux TOUT !'], ['harry', 'Encore un tour ! Encore un tour !']],
  ['pipoute', 'Pipoute', [[6, -252, 0.8], [0, -169, 0.9], [0, -78, 0.8]], 1.12, ['viggo', 'Au tour de Maman ! La star !'], ['loup', 'J\'ai oublié de respirer.']],
];
/** Le modèle dont on prend les mesures : dans le jeu des loulous, le héros et Pipoute ont échangé leur place. */
const corps = (n) => { const k = MODELES.findIndex(([id]) => id === HEROS.qui); return k < 0 ? n : n === k ? 3 : n === 3 ? k : n; };
const POSES = [['La grue', 'La grue ! Elle ne tient pas. C\'est voulu.'], ['La crêpe', 'La crêpe ! Quelle souplesse !'], ['La toupie', 'La toupie ! J\'ai mal au cœur pour lui. Pour elle. Bref.'], ['Le poirier', 'Le poirier ! On voit les semelles. Magnifique.'], ['La fusée', 'La fusée ! Cinq, quatre, trois… ah, déjà partie.'], ['La statue', 'La statue ! Elle a bougé. Je l\'ai vue.'], ['Le poulet', 'Le poulet ! Je me sens un peu visé.']];
const PIECE = (r, i) => ({ x: 514 + i * 108, y: 96 + r * 118, w: 100, h: 110 }), PISTE = { x: 606, y: 474, w: 244, h: 52 }, POSE = (i) => ({ x: 24 + i * 176, y: 472, w: 166, h: 56 }), APRES = { x: 706, y: 472, w: 170, h: 56 }, MILIEU = { x: 355, y: 474, w: 250, h: 52 };

function poseDe(c, k, t, h) { // déforme le modèle, pieds en (0, 0)
  if (k === 0) { c.rotate(Math.sin(t * 3) * 0.26); c.translate(0, -Math.abs(Math.sin(t * 6)) * 8); } if (k === 1) c.scale(1.45, 0.48 + Math.sin(t * 8) * 0.04); if (k === 2) c.scale(Math.cos(t * 9), 1);
  if (k === 3) { c.translate(Math.sin(t * 4) * 6, -h); c.scale(1, -1); } if (k === 4) { c.translate(0, -Math.abs(Math.sin(t * 4)) * 60); c.scale(0.8, 1.16); } if (k === 5) c.translate(Math.sin(t * 46) * 1.6, 0); if (k === 6) { c.translate(Math.sin(t * 5) * 34, -Math.abs(Math.sin(t * 10)) * 16); c.rotate(Math.sin(t * 10) * 0.16); }
}
function modele(c, n, tenue, t, joie) { // pieds en (0, 0), échelle 1
  const [id] = MODELES[n], A = MODELES[corps(n)][2]; if (id === 'loup') dessinerLoup(c, 0, 0, 1, t, joie ? 'joie' : 'assis', { fige: true, sansOmbre: true }); else if (id === 'pipoute') dessinerPipoute(c, 0, 0, 1, t, joie ? 'salut' : 'repos', { sansOmbre: true }); else loulou(c, id, 0, 0, 1, joie, 1);
  for (const r of [2, 1, 0]) if (tenue[r] >= 0) { const [x, y, e] = A[r]; c.save(); c.translate(x, y); c.scale(e, e); RAYONS[r][tenue[r]][2](c, t); c.restore(); }
}
const defile = {
  nom: 'Le défilé de mode', energie: 0, fond: ['#5c2444', '#a8486c'], consigne: 'Habille-les n\'importe comment. Puis, en piste !',
  creer: () => ({ n: 0, ph: 'loge', tenues: MODELES.map(() => [-1, -1, -1]), dit: MODELES[0][4], ditT: 0, t: 0, flash: 0, pose: -1, poses: [], couac: '', file: [], fait: 0 }),
  dire(s, l) { s.dit = l; s.ditT = 0; son.voix(l[0]); },
  commente(s, m) { s.couac = m; s.couacT = 0; },
  maj(s, dt, p, o) {
    s.t += dt; s.ditT += dt; s.couacT = (s.couacT ?? 0) + dt; s.flash = Math.max(0, s.flash - dt * 3); const te = s.tenues[s.n];
    if (s.ph === 'loge') {
      if (!p.pressed) return; if (sur(p, PISTE)) { s.ph = 'marche'; s.t = 0; s.dit = null; s.pose = -1; s.fait = 0; const r = POSES.map((_, i) => i); s.poses = [0, 1, 2].map(() => r.splice(rng.int(0, r.length - 1), 1)[0]); s.file = te.map((i, k) => (i >= 0 ? RAYONS[k][i][1] : null)).filter(Boolean); if (!s.file.length) s.file = ['Tenue naturelle. Quelle audace !']; this.commente(s, `Et voici… ${MODELES[s.n][1]} !`); son.palier(); return; }
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) if (sur(p, PIECE(r, i))) { te[r] = te[r] === i ? -1 : i; son.note(r * 3 + i); if (te[r] >= 0) o.eclat(240, 440 + MODELES[corps(s.n)][2][r][1] * MODELES[corps(s.n)][3], 12); return; } return;
    }
    if (s.ph === 'marche') { if (s.couacT > 1.9 && s.file.length) this.commente(s, s.file.shift()); if (s.t > 2.6) { s.ph = 'pose'; s.t = 0; } return; }
    if (s.ph === 'pose') {
      if (s.file.length && s.couacT > 2.2) this.commente(s, s.file.shift()); if (!p.pressed) return;
      for (let i = 0; i < 3; i++) if (sur(p, POSE(i))) { s.pose = s.poses[i]; s.file.length = 0; s.fait++; s.flash = 1; son.note(8); son.page(); o.eclat(480, 300, 26); this.commente(s, POSES[s.pose][1]); this.dire(s, s.fait === 1 ? MODELES[s.n][5] : ['harry', 'HIHIHI !']); return; }
      if (s.fait && sur(p, APRES)) { s.pose = -1; s.file.length = 0; if (++s.n < MODELES.length) { s.ph = 'loge'; this.dire(s, MODELES[s.n][4]); } else { s.n = 3; s.ph = 'final'; s.t = 0; this.commente(s, 'Le jury a délibéré. Il pleure. De joie.'); this.dire(s, ['loup', 'La plus belle, c\'est toujours toi.']); o.eclat(480, 260, 50); } son.palier(); } return;
    }
    if (p.pressed && s.t > 1) { if (sur(p, MILIEU)) s.fini = true; else if (p.y > 90 && p.y < 450) { s.flash = 1; son.page(); o.eclat(p.x, p.y, 14); } }
  },
  dessin(c, s, t) { if (s.ph === 'loge') this.loge(c, s, t); else this.scene(c, s, t); if (s.flash) { c.globalAlpha = s.flash * 0.7; c.fillStyle = '#ffffff'; c.fillRect(0, 78, 960, 462); c.globalAlpha = 1; } },
  loge(c, s, t) {
    c.fillStyle = '#7c4468'; c.fillRect(0, 0, 960, 540); for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(i * 80, 78, 40, 380); } c.fillStyle = '#5c3048'; c.fillRect(0, 424, 960, 120);
    carre(c, 74, 92, 332, 348, 26, P.miel, E, 5); carre(c, 90, 108, 300, 318, 16, '#c8e4ee', E, 4); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(120, 426); c.lineTo(230, 108); c.lineTo(270, 108); c.lineTo(160, 426); c.fill(); for (let i = 0; i < 7; i++) for (const x of [82, 398]) { if (Math.sin(t * 3 + i + x) > -0.3) lueur(c, x, 122 + i * 48, 22, 0.9); peindre(c, rond(x, 122 + i * 48, 7), '#fff6c8', E, 2); }
    peindre(c, rond(240, 446, 120, 20), '#e0566e', E, 4); c.save(); c.translate(240, 444); const z = MODELES[corps(s.n)][3] * (corps(s.n) === 3 ? 1 : 0.92); c.scale(z, z); modele(c, s.n, s.tenues[s.n], t, s.tenues[s.n].filter((i) => i >= 0).length > 1); c.restore();
    RAYONS.forEach((L, r) => { c.save(); c.translate(494, 151 + r * 118); c.rotate(-Math.PI / 2); ecrire(c, NOMS[r], 0, 0, 17, P.miel); c.restore(); L.forEach(([nom, , f], i) => { const b = PIECE(r, i), v = s.tenues[s.n][r] === i; carre(c, b.x, b.y, b.w, b.h, 16, v ? P.miel : P.creme, E, v ? 5 : 3); c.save(); c.translate(b.x + 50, b.y + [74, 38, 42][r]); const e = [0.82, 0.86, 0.66][r]; c.scale(e, e); f(c, t); c.restore(); ecrire(c, nom, b.x + 50, b.y + 98, nom.length > 14 ? 10 : 12, E); }); });
    bouton(c, PISTE, 'En piste !'); ecrire(c, MODELES[s.n][1], 240, 498, 24, P.creme); if (s.dit && s.ditT < 4) dessinerBulle(c, 240, 150, t, s.dit[1], 16);
  },
  scene(c, s, t) {
    c.fillStyle = '#3c1c38'; c.fillRect(0, 0, 960, 540); c.globalAlpha = 0.18; for (const d of [-1, 1]) { const x = 480 + Math.sin(t * 0.9 + d) * 60; remplir(c, lisse([[480 + d * 300, 60, 1], [x - 130, 450, 1], [x + 130, 450, 1]]), '#fff0b0'); } c.globalAlpha = 1;
    peindre(c, lisse([[392, 268, 1], [568, 268, 1], [744, 470, 1], [216, 470, 1]]), '#f7e0ec', E, 5); for (let i = 0; i < 6; i++) for (const d of [-1, 1]) { const k = i / 5; remplir(c, rond(480 + d * (84 + k * 160), 280 + k * 172, 4 + k * 4), Math.sin(t * 6 - i) > 0 ? '#fff6c8' : '#e0a040'); }
    for (const d of [-1, 1]) ombrer(c, lisse([[480 + d * 88, 78, 1], [480 + d * 500, 78, 1], [480 + d * 500, 300, 1], [480 + d * 210, 296], [480 + d * 120, 210]]), '#c83c54', () => { for (let i = 0; i < 6; i++) ligne(c, [[480 + d * (130 + i * 62), 78], [480 + d * (170 + i * 58), 300]], '#98283e', 8); }, 5); ecrire(c, 'DÉFILÉ', 480, 112, 30, P.miel); for (const x of [396, 564]) etoile(c, x, 110, 12, P.miel, Math.sin(t) * 0.3, 3);
    [[74, 6, 1], [160, 9, 1], [806, 5, -1], [892, 11, -1]].forEach(([x, q, d], i) => { c.save(); c.translate(x, 412 - Math.abs(Math.sin(t * (s.flash ? 9 : 3) + i)) * 8); c.scale(-d, 1); poser(c, img(`def${q}`, () => imageHabitant(q)), 0, 0, 1.15); c.restore(); });
    if (s.ph === 'final') [[2, 0.62, 672], [1, 0.62, 282], [0, 0.7, 546], [3, 0.7, 408]].forEach(([n, e, x], i) => { c.save(); c.translate(x, 446 - Math.abs(Math.sin(t * 4 + i)) * 8); const z = MODELES[corps(n)][3] * e; c.scale(z, z); modele(c, n, s.tenues[n], t, true); c.restore(); });
    else { const k = s.ph === 'marche' ? Math.min(1, s.t / 2.5) : 1, z = MODELES[corps(s.n)][3] * 0.84 * (0.4 + k * 0.6); c.save(); c.translate(480 + (k < 1 ? Math.sin(t * 7) * 12 * k : 0), 276 + k * 170); remplir(c, rond(0, 2, 60 * z, 9 * z), 'rgba(60,28,56,0.3)'); c.scale(z, z); if (k < 1) { c.rotate(Math.sin(t * 7) * 0.09); c.translate(0, -Math.abs(Math.sin(t * 7)) * 12); } else poseDe(c, s.pose, t, [172, 196, 196, 284][corps(s.n)] + (s.tenues[s.n][0] >= 0 ? 38 : 0)); modele(c, s.n, s.tenues[s.n], t, s.pose >= 0 || k < 1); c.restore(); }
    for (let i = 0; i < (s.ph === 'final' ? 40 : s.fait * 6); i++) { c.save(); c.translate((i * 137) % 960, 80 + ((i * 61 + t * (50 + (i % 5) * 14)) % 376)); c.rotate(t * 3 + i); c.fillStyle = ['#f7c94f', '#8ac8f0', '#f0909c', '#8ad0a0'][i % 4]; c.fillRect(-5, -3, 10, 6); c.restore(); }
    if (s.ph === 'final') ['10', '11', 'Miam'].forEach((q, i) => { const x = [160, 806, 892][i], y = 330 + Math.sin(t * 3 + i) * 5; ligne(c, [[x, y + 20], [x, y + 50]], E, 6); carre(c, x - 34, y - 24, 68, 46, 8, P.creme, E, 4); ecrire(c, q, x, y, q.length > 2 ? 20 : 26, '#e0445c'); });
    carre(c, -10, 460, 980, 100, 0, '#4a1c38', E, 4); if (s.ph === 'pose') { s.poses.forEach((q, i) => { const b = POSE(i); carre(c, b.x, b.y, b.w, b.h, 18, s.pose === q ? '#fff0b0' : P.miel, E, s.pose === q ? 5 : 3); ecrire(c, POSES[q][0], b.x + b.w / 2, b.y + 29, 18, E); }); bouton(c, APRES, s.n < 3 ? 'Au suivant !' : 'Le final !', s.fait > 0); } else if (s.ph === 'final') bouton(c, MILIEU, 'Rideau !');
    const bas = s.ph === 'marche' ? 500 : 0; if (bas) { poser(c, imageCouac(), 70, 488, 0.8); ecrire(c, s.couac, 500, 502, 20, P.creme); } else if (s.couac && s.couacT < 5) { carre(c, 130, 90, 700, 42, 16, P.creme, E, 4); poser(c, imageCouac(), 146, 112, 0.66); ecrire(c, s.couac, 492, 112, 17, E); }
    if (s.dit && s.ditT < 3.6 && s.ph !== 'marche') { if (s.ph === 'final') dessinerBulle(c, 546, 206, t, s.dit[1], 16); else { const lui = s.fait === 1 && s.n < 3; dessinerBulle(c, lui ? 710 : 800, lui ? 262 : 350, t, s.dit[1], 16); }; }
  },
  avance: (s) => (s.ph === 'final' ? '' : `${Math.min(4, s.n + 1)} / 4`),
};
export const PODIUM = { defile };
