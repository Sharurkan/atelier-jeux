// La cabane en coussins : on empile, elle s'écroule (ce n'est pas Pipou), on recommence, et on se raconte une histoire dedans.
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, lueur, bouton, sur } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';
import { veilleuse } from './enquete-decors.js';

const NUIT = '#2c2450', CHOIX = (i) => ({ x: 126 + i * 240, y: 472, w: 228, h: 56 }), MILIEU = { x: 350, y: 474, w: 260, h: 52 };
// [couleur, reflet, motif, ce qu'on en dit]
const COUSSINS = [
  ['#f0909c', '#d8707e', 'coeur', ['harry', 'Celui-là, il sent le gâteau.']],
  ['#f7bb4f', '#e09a34', 'rond', ['viggo', 'Parfait pour les fondations.']],
  ['#5fb09c', '#3f8c7c', 'raie', ['harry', 'Il est tout MOU !']],
  ['#9a84d0', '#7a64b0', 'etoile', ['viggo', 'Encore un. Droit. Plus droit.']],
  ['#e8805c', '#c8603c', 'poil', ['loup', 'Doucement. C\'est mon préféré.']],
  ['#6c9cd8', '#4c7cb8', 'rond', ['harry', 'PLUS HAUT !']],
];
const CASE = (i) => ({ x: 60 + i * 142, y: 470, w: 130, h: 60 }), PLACES = [[338, 416], [622, 416], [338, 362], [622, 362], [338, 308], [622, 308]], CHUTE = [[250, 424, -0.4], [700, 426, 0.5], [396, 420, 2.9], [560, 428, -2.7], [452, 388, 0.3], [632, 388, -0.5]];
const TOITS = [['La couette étoilée', '#3c4c94', ['viggo', 'On voit presque la Grande Ourse.']], ['La nappe du dimanche', '#e0566e', ['harry', 'Il y a encore de la sauce dessus !']], ['La cape de Pipoute', '#07807e', ['loup', 'Elle sent toi. Je dors ici.']]];
const LUMIERES = [['Une guirlande', ['harry', 'C\'est NOËL !']], ['La veilleuse', ['viggo', 'Bonsoir, petite lune.']], ['Des lucioles', ['harry', 'Celle-là, elle s\'appelle Martine.']]];
const MOTS = [['Chaussette', ['harry', 'C\'était « saucisse ». Mais ça passe.']], ['Maman', ['viggo', 'Toi, tu as toujours le droit d\'entrer.']], ['Prout', ['harry', 'HIHIHI ! Entre, entre !']]];
const HISTOIRE = [
  ['Il était une fois…', [['un dragon frileux', ['harry', 'Il a mis des pantoufles ?']], ['un loup très courageux', ['loup', 'Je le connais. Il est beau.']], ['une chaussette célibataire', ['viggo', 'La pauvre.']]]],
  ['… qui cherchait…', [['le dernier biscuit', ['loup', 'Il n\'y en a plus. Je le sais.']], ['son autre moufle', ['viggo', 'Elle est derrière le radiateur.']], ['un gros câlin', ['harry', 'J\'en ai un, là !']]]],
  ['Mais sur le chemin, il y avait…', [['une mamie karatéka', ['viggo', 'Elle s\'appelle Ginette.']], ['un pont en gruyère', ['harry', 'Il l\'a MANGÉ ?']], ['un canard avocat', ['loup', 'Couac a un cousin ?']]]],
  ['Alors, d\'un coup…', [['tout le monde a dansé', ['harry', 'Comme ça ! Et comme ça !']], ['il y a eu un énorme prout', ['viggo', 'C\'est la meilleure histoire du monde.']], ['ils ont pris le goûter', ['loup', 'Enfin un vrai héros.']]]],
];
const DODO = [['pipoute', 'Et ils ont construit une cabane. Fin.'], ['viggo', 'Encore… une… zzz.'], ['loup', 'Je ne dors pas. J\'écoute en ronflant.'], ['pipoute', 'Bonne nuit, mes trois loulous.']];
const coeurC = (c, x, y, r, k) => remplir(c, lisse([[x, y + r, 1], [x - r, y - r * 0.1], [x - r * 0.8, y - r * 0.9], [x, y - r * 0.4, 1], [x + r * 0.8, y - r * 0.9], [x + r, y - r * 0.1]]), k);
function coussin(c, n, x, y, a = 0, e = 1) { // 132 x 54
  const [k, k2, m] = COUSSINS[n]; c.save(); c.translate(x, y); c.rotate(a); c.scale(e, e);
  ombrer(c, lisse([[-66, -25, 1], [-30, -29], [30, -29], [66, -25, 1], [62, 0], [66, 25, 1], [30, 28], [-30, 28], [-66, 25, 1], [-62, 0]]), k, () => { remplir(c, lisse([[-70, 12], [0, 18], [70, 10], [70, 40], [-70, 40]]), k2); for (const d of [-34, 0, 34]) { if (m === 'coeur') coeurC(c, d, -2, 9, P.creme); if (m === 'rond') remplir(c, rond(d, -3, 7), P.creme); if (m === 'raie') ligne(c, [[d, -32], [d, 32]], P.creme, 8); if (m === 'etoile') etoile(c, d, -3, 9, P.creme, d, 0); if (m === 'poil') for (const q of [-6, 2, 10]) ligne(c, [[d + q, -10 + q], [d + q + 5, -2 + q]], '#8a3c1c', 2.4); } }, 4.5); c.restore();
}
function lumiere(c, l, t, y) { // suspendue sous le toit, centrée en 480
  if (l === 0) { const f = (x) => y + ((x - 480) / 120) ** 2 * -26 + 26; ligne(c, [-120, -80, -40, 0, 40, 80, 120].map((d) => [480 + d, f(480 + d)]), P.encre, 3); ['#e0445c', '#f7c94f', '#4fa864', '#4f8ad0', '#f0909c', '#f7c94f'].forEach((k, i) => { const x = 380 + i * 40, q = f(x) + 9; lueur(c, x, q, 34, 0.45 + Math.sin(t * 3 + i * 1.7) * 0.3); peindre(c, rond(x, q, 6, 9), k, P.encre, 2.5); }); }
  if (l === 1) veilleuse(c, 480, y + 44, 0.6, t);
  if (l === 2) for (let i = 0; i < 9; i++) { const x = 480 + Math.sin(t * 0.5 + i * 2.1) * 110, q = y + 44 + Math.cos(t * 0.7 + i * 1.3) * 34; lueur(c, x, q, 26, 0.6 + Math.sin(t * 4 + i) * 0.35); remplir(c, rond(x, q, 3.4), '#fff6b0'); }
}
const motifToit = (c, n, w) => { for (let i = 0; i < 26; i++) { const x = 480 + ((i * 97) % w) - w / 2, y = 90 + ((i * 53) % 220); if (n === 0) etoile(c, x, y, 7, '#f7c94f', i, 0); if (n === 1) { c.globalAlpha = 0.5; remplir(c, rond(x, y, 9), '#ffffff'); c.globalAlpha = 1; } if (n === 2) ligne(c, [[x - 8, y], [x + 8, y - 4]], '#45a597', 4); } };
const coussins = {
  nom: 'La cabane en coussins', energie: 0, fond: ['#3c3468', '#8c6090'], consigne: 'Empile les coussins. Après, on se raconte une histoire.',
  creer: () => ({ ph: 'murs', mis: [], vol: 0, bas: 0, tombe: false, toit: -1, lum: -1, recit: [], k: 0, file: [], dit: ['harry', 'On fait une CABANE ?'], ditT: 0, t: 0, dodo: 0 }),
  dire(s, l) { s.dit = l; s.ditT = 0; son.voix(l[0]); },
  options: (s) => (s.ph === 'toit' ? TOITS.map((q) => q[0]) : s.ph === 'lumiere' ? LUMIERES.map((q) => q[0]) : s.ph === 'mot' ? MOTS.map((q) => q[0]) : s.ph === 'recit' && s.k < HISTOIRE.length ? HISTOIRE[s.k][1].map((q) => q[0]) : null),
  maj(s, dt, p, o) {
    s.t += dt; s.ditT += dt; s.vol = Math.max(0, s.vol - dt * 2.6); s.bas = Math.max(0, Math.min(1, s.bas + (s.tombe ? dt * 2.4 : -dt * 1.6)));
    if (s.file.length) { if (s.ditT > 2.6 || (p.pressed && p.y > 80 && s.ditT > 0.5)) { const l = s.file.shift(); if (typeof l === 'function') { l(); s.ditT = 9; } else this.dire(s, l); } return; }
    if (!p.pressed || p.y < 80) return;
    if (s.ph === 'murs') {
      const i = COUSSINS.findIndex((_, k) => sur(p, CASE(k))); if (i < 0) return; s.mis.push(i); s.vol = 1; son.note(s.mis.length); const [x, y] = PLACES[s.mis.length - 1]; o.eclat(x, y, 10); this.dire(s, COUSSINS[i][3]);
      if (s.mis.length === 6) s.file = [['loup', 'Je vérifie la solidité.'], () => { s.tombe = true; s.ph = 'tombe'; son.refus(); o.eclat(480, 360, 40); }, ['viggo', 'PIPOU !'], ['loup', 'Je n\'ai rien touché. C\'est le vent.'], ['harry', 'ENCORE ! ENCORE !']]; return;
    }
    if (s.ph === 'tombe') { if (sur(p, MILIEU)) { s.tombe = false; s.ph = 'toit'; son.palier(); o.eclat(480, 360, 30); this.dire(s, ['viggo', 'Pipou, tu t\'assieds. Là-bas.']); } return; }
    if (s.ph === 'fin') { if (sur(p, MILIEU)) s.fini = true; return; }
    const op = this.options(s); if (!op) return; const i = op.findIndex((_, k) => sur(p, CHOIX(k))); if (i < 0) return; son.palier();
    if (s.ph === 'toit') { s.toit = i; s.ph = 'lumiere'; o.eclat(480, 240, 30); this.dire(s, TOITS[i][2]); } else if (s.ph === 'lumiere') { s.lum = i; s.ph = 'attente'; o.eclat(480, 300, 20); this.dire(s, LUMIERES[i][1]); s.file = [['harry', 'Halte ! Le mot de passe !'], () => { s.ph = 'mot'; }]; } else if (s.ph === 'mot') { s.ph = 'entre'; this.dire(s, MOTS[i][1]); s.file = [() => { s.ph = 'recit'; son.page(); }, ['viggo', 'Maman, tu nous racontes une histoire ?']]; } else {
      s.recit.push(i); this.dire(s, HISTOIRE[s.k][1][i][1]); s.k++; if (s.k === HISTOIRE.length) { const fin = (n) => () => { s.dodo = n; }; s.file = [DODO[0], fin(1), DODO[1], fin(2), DODO[2], DODO[3], () => { s.ph = 'fin'; }]; }
    }
  },
  dessin(c, s, t) {
    const dedans = s.ph === 'recit' || s.ph === 'fin'; if (dedans) this.dedans(c, s, t); else this.dehors(c, s, t);
    carre(c, -10, 460, 980, 100, 0, '#4a3226', P.encre, 4); const op = !s.file.length && this.options(s);
    if (s.ph === 'murs' && !s.file.length) COUSSINS.forEach((_, i) => { const b = CASE(i); coussin(c, i, b.x + 65, b.y + 30 + Math.sin(t * 2 + i) * 2, 0, 0.88); });
    else if (s.ph === 'tombe' && !s.file.length) bouton(c, MILIEU, 'On recommence !'); else if (s.ph === 'fin') bouton(c, MILIEU, 'Chut… ils dorment');
    else if (op) op.forEach((q, i) => { const b = CHOIX(i); carre(c, b.x, b.y, b.w, b.h, 18, P.miel); ecrire(c, q, b.x + b.w / 2, b.y + 29, q.length > 22 ? 15 : 17, P.encre); }); else ecrire(c, 'Touche pour la suite', 480, 500, 16, 'rgba(255,243,220,0.6)');
  },
  dehors(c, s, t) {
    c.fillStyle = '#5c4880'; c.fillRect(0, 0, 960, 470); for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,0.045)'; c.fillRect(i * 80, 0, 40, 420); } c.fillStyle = '#7c5040'; c.fillRect(0, 404, 960, 70); ligne(c, [[0, 404], [960, 404]], P.encre, 4);
    carre(c, 54, 104, 130, 116, 10, NUIT, '#a8704c', 9); remplir(c, rond(142, 144, 17), P.creme); for (const [x, y] of [[76, 130], [98, 184], [152, 196], [112, 140]]) remplir(c, rond(x, y, 2), P.creme); peindre(c, rond(480, 440, 330, 26), '#b0607c', P.encre, 4);
    if (s.toit >= 0) { peindre(c, lisse([[300, 440, 1], [300, 280, 1], [480, 200, 1], [660, 280, 1], [660, 440, 1]]), '#33284c', null); if (s.lum >= 0) lueur(c, 480, 350, 190, 0.85); }
    s.mis.forEach((n, i) => { const [x, y] = PLACES[i], [u, v, a] = CHUTE[i], k = s.bas, neuf = i === s.mis.length - 1 ? s.vol : 0; coussin(c, n, x + (u - x) * k, y + (v - y) * k - Math.sin(k * Math.PI) * 60 - neuf * 90, a * k + Math.sin(t * 2 + i) * 0.02 * (i >> 1), 1 + neuf * 0.15); });
    if (s.lum >= 0) lumiere(c, s.lum, t, 270);
    if (s.toit >= 0) { const T = TOITS[s.toit], v = Math.sin(t * 1.5) * 3; ombrer(c, lisse([[238, 318 + v, 1], [262, 262], [480, 172, 1], [698, 262], [722, 318 - v, 1], [676, 300], [630, 290, 1], [480, 238], [330, 290, 1], [284, 300]]), T[1], () => motifToit(c, s.toit, 480), 5); }
    dessinerPipoute(c, 116, 448, 0.84, t, s.ph === 'tombe' ? 'salut' : 'repos', { regard: 1 }); loulou(c, 'viggo', 226, 450, 0.82, s.ph !== 'tombe' || s.ditT > 2, 1); if (s.ph === 'mot' || s.ph === 'attente' || s.ph === 'entre') loulou(c, 'harry', 480, 448, 0.82, true, 1); else loulou(c, 'harry', 762, 450, 0.82, true, -1);
    const veut = s.mis.length === 6 && s.ph === 'murs'; dessinerLoup(c, veut ? 730 : 866, 450, 1.02, t, veut ? 'marche' : s.ph === 'tombe' ? 'assis' : 'joie', { regard: s.ph === 'tombe' ? 1 : -1, miroir: veut });
    if (s.tombe && s.bas < 1) for (let i = 0; i < 12; i++) ecrire(c, '~', 280 + i * 36, 250 + s.bas * 160 + (i * 37) % 60, 20, '#ffffff');
    if (s.dit && (s.ditT < 4 || s.file.length)) { const q = s.dit[0], milieu = q === 'harry' && (s.ph === 'mot' || s.ph === 'attente' || s.ph === 'entre') && s.ditT < 9; dessinerBulle(c, milieu ? 480 : { pipoute: 116, viggo: 226, harry: 762, loup: veut ? 730 : 866 }[q], { pipoute: 226, viggo: 282, harry: 282, loup: 276 }[q], t, s.dit[1], 16); }
  },
  dedans(c, s, t) {
    const T = TOITS[s.toit]; c.fillStyle = T[1]; c.fillRect(0, 0, 960, 470); motifToit(c, s.toit, 900); c.fillStyle = 'rgba(28,18,52,0.45)'; c.fillRect(0, 0, 960, 470); for (const d of [-1, 1]) ligne(c, [[480, 78], [480 + d * 300, 250], [480 + d * 500, 460]], 'rgba(20,12,40,0.35)', 10);
    lueur(c, 480, 250, 420, 0.55 - s.dodo * 0.12); lumiere(c, s.lum, t, s.ph === 'fin' ? 166 : 136); [0, 2, 4].forEach((i) => coussin(c, s.mis[i], 60, 430 - i * 28, 0.05, 1.05)); [1, 3, 5].forEach((i) => coussin(c, s.mis[i], 900, 430 - (i - 1) * 28, -0.05, 1.05));
    const tard = s.dodo > 1; loulou(c, 'viggo', 236, 446, 0.86, s.dodo > 0 || s.ditT < 3, 1); dessinerPipoute(c, 396, 462, 0.9, t, 'repos', { regard: 0 }); dessinerLoup(c, 572, 446, 1.2, t, tard ? 'joie' : 'assis', { regard: -1, fige: true, sansQueue: true, sansOmbre: true }); loulou(c, 'harry', 730, 446, 0.86, true, -1);
    ombrer(c, lisse([[150, 406], [320, 388], [480, 398], [650, 386], [812, 408], [826, 480, 1], [136, 480, 1]]), '#b0607c', () => { for (let i = 0; i < 10; i++) coeurC(c, 176 + i * 68, 440 - (i % 2) * 22, 8, '#f0909c'); }, 5);
    if (s.dodo) for (const [x, y, d] of [[290, 280, 0], [784, 280, 0.4], ...(tard ? [[650, 290, 0.7]] : [])]) for (let i = 0; i < 2; i++) { const k = (t * 0.35 + d + i / 2) % 1; c.globalAlpha = Math.sin(k * Math.PI); ecrire(c, 'z', x + k * 26, y - k * 50, 20 + k * 12); } c.globalAlpha = 1;
    if (s.k < HISTOIRE.length && !s.file.length) { const phrase = HISTOIRE[s.k][0]; carre(c, 290, 92, 380, 46, 20, P.creme, P.encre, 4); ecrire(c, phrase, 480, 116, 19, P.encre); } else if (s.ph === 'fin') { carre(c, 110, 88, 740, 78, 18, P.creme, P.encre, 4); const r = s.recit.map((i, k) => HISTOIRE[k][1][i][0]); ecrire(c, `Il était une fois ${r[0]} qui cherchait ${r[1]}.`, 480, 112, 16, P.encre); ecrire(c, `Il y avait ${r[2]}. Alors ${r[3]}. Fin.`, 480, 142, 16, P.encre); }
    if (s.dit && s.ph !== 'fin' && (s.ditT < 4 || s.file.length)) { const q = s.dit[0]; dessinerBulle(c, { pipoute: 396, loup: 572, viggo: 236, harry: 730 }[q], { pipoute: 226, loup: 250, viggo: 276, harry: 276 }[q], t, s.dit[1], 16); }
  },
  avance: (s) => (s.ph === 'murs' ? `coussin ${Math.min(6, s.mis.length + 1)} / 6` : ''),
};
export const COCONS = { coussins };
