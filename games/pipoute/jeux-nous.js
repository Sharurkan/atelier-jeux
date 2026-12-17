// La fenêtre allumée (une scène de famille par jour) et notre ciel (des étoiles à leurs noms et à leurs dates).
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, lueur, poser, objet, bouton, sur } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';
import { contourCoeur } from './jeux-doux.js';
import { parJour, aujourdhui } from './jours.js';

// ---------- La fenêtre allumée ----------
const SOL = 440;
const table = (c, x, l, y = 372) => { for (const d of [-1, 1]) { ligne(c, [[x + d * (l - 14), y], [x + d * (l - 14), SOL + 4]], P.encre, 15); ligne(c, [[x + d * (l - 14), y], [x + d * (l - 14), SOL + 2]], P.bois, 9); } carre(c, x - l, y - 10, l * 2, 20, 8, '#b87444', P.encre, 5); };
const canape = (c) => { carre(c, 250, 300, 460, 130, 34, '#4f9a94', P.encre, 5); carre(c, 226, 350, 60, 92, 22, '#3f827c', P.encre, 5); carre(c, 674, 350, 60, 92, 22, '#3f827c', P.encre, 5); };
const crepe = (c, x, y, s = 1) => peindre(c, rond(x, y, 40 * s, 9 * s), '#f0c070', P.encre, 3.5);
const taches = (c, l) => l.forEach(([x, y, r], i) => remplir(c, rond(x, y, r), ['#f0607e', '#5fb2e0', '#f7bb4f', '#6fc088', '#b592dc'][i % 5]));
/** p : Pipoute, l : Pipou, v : Viggo, h : Harry, [x, y, taille, pose ou joie, rotation]. avant et apres : ce qu'on dessine derrière et devant. dit : [qui, quoi]. */
const SCENES = [
  { p: [280, SOL, 0.82], l: [420, SOL, 1.15], v: [590, SOL, 0.78], h: [690, SOL, 0.78, 1], apres(c) { table(c, 505, 88); for (let i = 0; i < 5; i++) crepe(c, 505, 358 - i * 8); crepe(c, 422, 238, 1.3); }, dit: [['viggo', 'Il manque une crêpe.'], ['loup', 'Quelle crêpe ?'], ['harry', 'Celle sur ta tête.']] },
  { avant: canape, p: [360, SOL - 8, 0.8], l: [490, SOL - 6, 1.15], v: [290, SOL, 0.7, 1], h: [620, SOL, 0.74, 1], apres(c) { c.save(); c.translate(424, 398); carre(c, -34, -22, 32, 42, 4, P.creme, P.encre, 3.5); carre(c, 2, -22, 32, 42, 4, P.creme, P.encre, 3.5); c.restore(); }, dit: [['viggo', 'Encore une page !'], ['pipoute', 'C\'est la dixième dernière.'], ['loup', 'Moi aussi, je veux savoir la fin.']] },
  { p: [280, SOL, 0.84, 'salut'], l: [470, SOL, 1.25, 'joie'], v: [380, SOL, 0.74, 1], h: [640, SOL, 0.78, 1], saute: true, notes: true, dit: [['harry', 'Pipou, tu danses comme une armoire !'], ['loup', 'Une armoire élégante.'], ['viggo', 'Plus fort, la musique !']] },
  { p: [660, SOL, 0.84], l: [470, SOL, 1.2], v: [300, SOL, 0.78], h: [385, SOL, 0.74, 1], apres(c) { ombrer(c, lisse([[430, 240, 1], [510, 240, 1], [552, 322, 1], [388, 322, 1]]), P.miel, () => { for (const x of [430, 470, 510]) ligne(c, [[x, 240], [x + (x - 470) * 0.6, 322]], '#e09a34', 4); }, 5); lueur(c, 470, 330, 100, 0.5); }, dit: [['viggo', 'Je cherche Pipou partout…'], ['loup', 'Je suis une lampe.'], ['harry', 'Une lampe avec des pattes !']] },
  { avant: canape, p: [350, SOL - 6, 0.8, 'dodo'], l: [490, SOL - 4, 1.35, 'dodo'], v: [280, SOL, 0.72, 1, 0.12], h: [640, SOL, 0.74, 1, -0.14], apres(c) { ombrer(c, lisse([[256, 400], [400, 388], [560, 396], [704, 388], [716, 446, 1], [244, 446, 1]]), '#8a6ab8', () => { for (let i = 0; i < 7; i++) etoile(c, 290 + i * 64, 424, 8, P.miel, i, 0); }, 5); }, dit: [['loup', 'Zzz… mon biscuit… zzz…'], ['harry', 'Chut. Maman dort.'], ['viggo', 'Il dort aussi. Il ronfle, c\'est tout.']] },
  { p: [270, SOL, 0.84], l: [660, SOL, 1.15], v: [420, SOL - 150, 0.76, 1, Math.PI], h: [520, SOL, 0.78, 1], dit: [['viggo', 'Regarde, Maman, sans les pieds !'], ['harry', 'Moi, je le fais avec. C\'est plus dur.'], ['loup', 'Je l\'ai fait une fois. On a refait le plancher.']] },
  { p: [250, SOL, 0.8], l: [690, SOL, 1.1], v: [420, SOL, 0.68, 1], h: [500, SOL, 0.68, 1], apres(c) { ombrer(c, lisse([[340, SOL + 4, 1], [396, 300], [462, 226, 1], [528, 300], [584, SOL + 4, 1], [532, SOL + 4, 1], [500, 330], [462, 296], [424, 330], [392, SOL + 4, 1]]), '#e0707e', () => { for (let i = 0; i < 6; i++) etoile(c, 372 + i * 36, i % 2 ? 300 : 400, 9, P.miel, i, 0); }, 5); }, dit: [['harry', 'Mot de passe ?'], ['loup', 'Biscuit.'], ['harry', 'Entre. Enfin, la tête.']] },
  { p: [270, SOL, 0.84], l: [470, SOL, 1.35], v: [370, SOL, 0.74, 1], h: [650, SOL, 0.78, 1], apres(c) { taches(c, [[430, 300, 15], [505, 330, 18], [470, 396, 16], [512, 276, 11], [440, 360, 13], [402, 322, 10], [356, 396, 9], [664, 400, 10], [620, 424, 8]]); }, dit: [['viggo', 'On a peint un arc-en-ciel.'], ['loup', 'Sur moi.'], ['pipoute', 'C\'est ton plus beau manteau.']] },
  { p: [280, SOL, 0.84, 'salut'], l: [400, SOL, 1.1, 'joie'], v: [600, SOL, 0.76, 1], h: [690, SOL, 0.76, 1], apres(c, t) { table(c, 500, 84); carre(c, 452, 318, 96, 46, 10, '#f7a8b8', P.encre, 4); ligne(c, [[456, 334], [544, 334]], P.creme, 8); for (let i = 0; i < 5; i++) { ligne(c, [[464 + i * 18, 318], [464 + i * 18, 302]], P.canard, 5); remplir(c, rond(464 + i * 18, 296 + Math.sin(t * 9 + i) * 1.5, 4, 7), '#ffc04a'); } }, dit: [['harry', 'C\'est l\'anniversaire de qui ?'], ['viggo', 'Du gâteau.'], ['loup', 'Joyeux anniversaire. Et au revoir.']] },
  { p: [270, SOL, 0.84], l: [470, SOL, 1.3, 'joie'], v: [370, SOL, 0.74, 1], h: [650, SOL, 0.8, 1], notes: true, apres(c) { for (const [x, k] of [[352, '#9aa0ac'], [666, P.miel]]) { ombrer(c, lisse([[x - 34, SOL - 34, 1], [x + 34, SOL - 34, 1], [x + 28, SOL + 4, 1], [x - 28, SOL + 4, 1]]), k, () => {}, 4); } }, dit: [['loup', 'Aouuuuuuh !'], ['viggo', 'Le public s\'est évanoui.'], ['pipoute', 'C\'était la berceuse.']] },
  { p: [660, SOL, 0.84], l: [400, SOL, 1.25], v: [290, SOL, 0.76], h: [560, SOL, 0.74, 1], apres(c, t) { ombrer(c, lisse([[466, SOL - 40, 1], [524, SOL - 40, 1], [516, SOL + 2, 1], [474, SOL + 2, 1]]), '#c8784c', () => {}, 4); for (const [x, y, a] of [[478, 372, -0.6], [514, 370, 0.6], [496, 354, 0]]) peindre(c, rond(x, y, 10, 25, a), P.mousse, P.encre, 4); for (let i = 0; i < 4; i++) remplir(c, rond(456 + i * 8, 330 + ((t * 60 + i * 17) % 50), 3, 5), '#7fc8f0'); }, dit: [['viggo', 'Tu arroses une plante en plastique.'], ['loup', 'Elle a l\'air contente.'], ['harry', 'Moi aussi, arrose-moi !']] },
  { p: [420, SOL, 0.92, 'salut'], l: [524, SOL, 1.3], v: [270, SOL, 0.76, 1], h: [690, SOL, 0.76, 1], coeurs: true, dit: [['harry', 'Beurk, un bisou !'], ['viggo', 'Moi aussi, j\'en veux un.'], ['harry', '… Bon, moi aussi.']] },
  { avant(c) { ligne(c, [[180, 214], [480, 236], [780, 214]], P.encre, 4); for (let i = 0; i < 7; i++) { const x = 228 + i * 84; poser(c, objet('chaussette'), x, 254 - Math.abs(i - 3) * 4, 0.82); } }, p: [280, SOL, 0.8], l: [470, SOL, 1.15], v: [380, SOL, 0.72], h: [640, SOL, 0.78, 1], dit: [['harry', 'Il manque encore une chaussette.'], ['loup', 'Pourquoi tout le monde me regarde ?'], ['viggo', 'Elle dépasse de ta barbe.']] },
  { p: [340, SOL + 26, 1.02, 'salut'], l: [500, SOL + 30, 1.5, 'joie'], v: [244, SOL + 30, 0.9, 1], h: [690, SOL + 30, 0.95, 1], saute: true, dit: [['viggo', 'Regardez, quelqu\'un nous regarde !'], ['harry', 'Coucou, Maman !'], ['pipoute', 'Attends… Maman, c\'est moi.']] },
];
const VOLETS = { x: 756, y: 474, w: 190, h: 52 };
const fenetre = {
  nom: 'La fenêtre allumée', energie: 0, fond: ['#141838', '#2c3058'], consigne: 'Une petite maison, au loin. Chaque jour, une autre scène.',
  creer: (corse, livre, n, vus) => { const j = parJour(vus, 'fenetre'); j.neuf = false; return { k: (j.n - 1) % SCENES.length, jour: j.n, t: 0, saut: 0, i: -1 }; },
  maj(s, dt, p, o) {
    s.t += dt; s.saut = Math.max(0, s.saut - dt);
    const S = SCENES[s.k], i = s.t < 1.2 ? -1 : Math.floor((s.t - 1.2) / 3.6) % (S.dit.length + 1);
    if (i !== s.i) { s.i = i; if (S.dit[i]) son.voix(S.dit[i][0]); }
    if (!p.pressed) return;
    if (sur(p, VOLETS)) { s.fini = true; return; }
    if (p.y > 90 && p.x > 170 && p.x < 790 && p.y < 462) { s.saut = 0.7; son.note(5); o.eclat(p.x, p.y, 8); }
  },
  dessin(c, s, t) {
    const S = SCENES[s.k];
    for (let i = 0; i < 30; i++) { c.globalAlpha = 0.4 + 0.3 * Math.sin(t + i * 2); remplir(c, rond((i * 211) % 960, 80 + (i * 83) % 420, 1.4 + (i % 3) * 0.6), P.creme); } c.globalAlpha = 1;
    carre(c, 108, 72, 744, 500, 24, '#7c4a38', P.encre, 6); for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) if (x < 1 || x > 7 || y > 6) carre(c, 116 + x * 82 + (y % 2) * 12, 84 + y * 56, 66, 44, 7, 'rgba(0,0,0,0.12)', null); lueur(c, 480, 280, 470, 0.5);
    c.save(); c.beginPath(); c.roundRect(170, 92, 620, 366, 20); c.clip(); const g = c.createLinearGradient(0, 92, 0, 458); g.addColorStop(0, '#e8a868'); g.addColorStop(1, '#f7d8a0'); c.fillStyle = g; c.fillRect(170, 92, 620, 366);
    for (let i = 0; i < 8; i++) { c.globalAlpha = 0.25; for (let j = 0; j < 4; j++) etoile(c, 208 + i * 80 + (j % 2) * 40, 124 + j * 62, 6, '#c8784c', 0.2, 0); } c.globalAlpha = 1;
    carre(c, 226, 130, 74, 62, 6, '#9fd4ea', P.encre, 4); ligne(c, [[236, 182], [256, 156], [270, 172], [290, 150]], '#3f8a5c', 5); carre(c, 664, 126, 66, 66, 6, P.creme, P.encre, 4); c.save(); c.translate(697, 160); c.scale(1.7, 1.7); remplir(c, COEUR, P.rose); c.restore();
    remplir(c, lisse([[160, 404, 1], [800, 404, 1], [800, 470, 1], [160, 470, 1]]), '#b8744c'); peindre(c, rond(480, 440, 250, 20), '#d88a94', P.encre, 3.5);
    S.avant?.(c, t);
    const h = (k) => (S.saute || s.saut ? Math.abs(Math.sin(t * 6 + k * 1.3)) * 14 : 0), garcon = (q, qui, k) => { if (!q) return; c.save(); c.translate(q[0], q[1] - h(k)); c.rotate(q[4] ?? 0); loulou(c, qui, 0, 0, q[2], !!q[3] || s.saut > 0, q[0] < 480 ? 1 : -1); c.restore(); };
    dessinerPipoute(c, S.p[0], S.p[1] - h(2) * 0.6, S.p[2], t, s.saut ? 'salut' : S.p[3] ?? 'repos', { regard: 1 }); dessinerLoup(c, S.l[0], S.l[1] - h(3) * 0.5, S.l[2], t, s.saut ? 'joie' : S.l[3] ?? 'assis', { regard: -1 }); garcon(S.v, 'viggo', 0); garcon(S.h, 'harry', 1);
    S.apres?.(c, t);
    if (S.notes) for (let i = 0; i < 6; i++) { const k = (t * 0.25 + i / 6) % 1; c.globalAlpha = Math.sin(k * Math.PI); poser(c, objet('note'), 220 + i * 100 + Math.sin(t * 2 + i) * 14, 330 - k * 190, 0.6); } if (S.coeurs) for (let i = 0; i < 7; i++) { const k = (t * 0.22 + i / 7) % 1; c.globalAlpha = Math.sin(k * Math.PI); c.save(); c.translate(400 + (i * 53) % 170, 290 - k * 170); c.scale(1.2, 1.2); peindre(c, COEUR, P.rose, P.encre, 2.5); c.restore(); } c.globalAlpha = 1;
    c.restore();
    // Le cadre, les volets, la neige de lumière
    c.lineWidth = 22; c.strokeStyle = P.encre; c.beginPath(); c.roundRect(170, 92, 620, 366, 20); c.stroke(); c.lineWidth = 13; c.strokeStyle = '#fff3dc'; c.stroke(); for (const x of [70, 800]) { carre(c, x, 88, 90, 376, 10, P.canard, P.encre, 5); for (let i = 0; i < 8; i++) ligne(c, [[x + 14, 116 + i * 45], [x + 76, 116 + i * 45]], P.canardFonce, 7); } carre(c, 150, 456, 660, 22, 8, '#c88a5c', P.encre, 5);
    const d = S.dit[s.i]; if (d) { const q = { pipoute: S.p, loup: S.l, viggo: S.v, harry: S.h }[d[0]], haut = d[0] === 'loup' ? 168 : d[0] === 'pipoute' ? 290 : 214; dessinerBulle(c, q[0], Math.max(160, q[1] - (q[4] === Math.PI ? -10 : haut * q[2]) - 4), t, d[1], 180); }
    ecrire(c, `Jour ${s.jour}`, 24, 506, 18, P.miel, 'left'); bouton(c, VOLETS, 'Bonne nuit, vous');
  },
  avance: () => '',
};
const COEUR = lisse([[0, 10, 1], [-11, -1], [-10, -10], [-3, -10], [0, -4, 1], [3, -10], [10, -10], [11, -1]]);

// ---------- Notre ciel ----------
const POINTS = contourCoeur(56).map(([x, y]) => [480 + x * 196, 262 + y * 150]);
export const MAX_CIEL = 14;
const DEPART = ['Pipoute', 'Pipou', 'Viggo', 'Harry'].map((n) => ({ n, d: '' }));
/** Les étoiles de la famille : { n : nom, d : date « aaaa-mm-jj » ou '' }. Elles restent dans la partie, sur l'appareil. */
export function cielDe(vus) { const ok = Array.isArray(vus.ciel) && vus.ciel.every((e) => e && typeof e.n === 'string' && typeof e.d === 'string'); if (!ok) vus.ciel = DEPART.map((e) => ({ ...e })); return vus.ciel; }
const TETE = 'CIEL1.';
/** Un code reçu par message : des noms et des dates. Il complète le ciel, sans rien effacer. Renvoie le nombre d'étoiles lues, 0 si le code est mauvais. */
export function lireCiel(ciel, texte) {
  const code = texte.replace(/\s+/g, ''), i = code.indexOf(TETE);
  if (i < 0) return 0;
  try {
    const t = atob(code.slice(i + TETE.length).replaceAll('-', '+').replaceAll('_', '/')), l = JSON.parse(new TextDecoder().decode(Uint8Array.from(t, (c) => c.charCodeAt(0))));
    if (!Array.isArray(l) || !l.every((e) => Array.isArray(e) && typeof e[0] === 'string' && e[0] && e[0].length <= 16 && /^(\d{4}-\d\d-\d\d)?$/.test(e[1]))) return 0;
    for (const [n, d] of l) { const e = ciel.find((q) => q.n.trim().toLowerCase() === n.toLowerCase()); if (e) e.d = d || e.d; else if (ciel.length < MAX_CIEL) ciel.push({ n, d }); }
    return l.length;
  } catch { return 0; }
}
const enClair = (d) => new Date(`${d}T12:00`).toLocaleDateString('fr', { day: 'numeric', month: 'long', year: 'numeric' });
/** Le nombre d'années si c'est aujourd'hui, sinon null. */
const anniversaire = (d) => { const j = aujourdhui(); return d && d.slice(5) === j.slice(5) && d <= j ? +j.slice(0, 4) - +d.slice(0, 4) : null; };
const ECRIRE = { x: 24, y: 466, w: 200, h: 54 }, AU_LIT = { x: 776, y: 466, w: 168, h: 54 };
const notreciel = {
  nom: 'Notre ciel', energie: 0, fond: ['#0a0c28', '#3a3468'], consigne: 'Chaque étoile porte un nom. Touche-les, ou écris les tiens.',
  creer: (corse, livre, n, vus) => ({ ciel: cielDe(vus), vu: -1, t: 0, touche: 0, editer: false }),
  places(s) { if (s.pour !== s.ciel.length) { s.pour = s.ciel.length; s.q = s.ciel.map((_, i) => POINTS[Math.round(((i + 0.5) / s.pour) * 56) % 56]); } return s.q; },
  maj(s, dt, p, o) {
    s.t += dt; s.touche = Math.max(0, s.touche - dt); if (!p.pressed) return;
    if (sur(p, ECRIRE)) { s.editer = true; s.vu = -1; son.page(); return; } if (sur(p, AU_LIT)) { s.fini = true; return; }
    const i = this.places(s).findIndex(([x, y]) => Math.hypot(x - p.x, y - p.y) < 44);
    if (i >= 0 && i < s.ciel.length) { s.vu = i; s.touche = 1; son.note(i % 9); o.eclat(p.x, p.y, 14); } else if (p.y > 90) { s.vu = -1; o.eclat(p.x, p.y, 4); }
  },
  dessin(c, s, t) {
    for (let i = 0; i < 80; i++) { c.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(t * 0.6 + i * 1.7)); remplir(c, rond((i * 197) % 960, 76 + (i * 89) % 400, 1 + (i % 3) * 0.6), P.creme); } c.globalAlpha = 1;
    remplir(c, lisse([[-40, 500], [300, 462], [620, 482], [1000, 456], [1000, 600, 1], [-40, 600, 1]]), '#1c2044');
    const q = this.places(s), n = s.ciel.length, k = Math.min(1, s.t / 2.5);
    for (let i = 0; i < 56 * k; i++) { c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 1.6 + i * 0.7); remplir(c, rond(POINTS[i][0], POINTS[i][1], 2.6), '#ffe296'); } c.globalAlpha = 1;
    for (let i = 0; i < n; i++) { const [x, y] = q[i], e = s.ciel[i], an = anniversaire(e.d), ici = s.vu === i, g = (ici ? 20 : 14) + Math.sin(t * 2 + i) * 1.5 + (an !== null ? 6 + Math.sin(t * 5) * 3 : 0); lueur(c, x, y, g * 3.4, ici || an !== null ? 0.95 : 0.55); etoile(c, x, y, g, an !== null ? P.rose : P.miel, Math.sin(t * 0.8 + i) * 0.12, 3); const bas = y > 262; ecrire(c, e.n, x, y + (bas ? 34 : -32), 18, P.creme); }
    dessinerPipoute(c, 290, 524, 0.46, t, 'repos', { regard: 1 }); dessinerLoup(c, 358, 524, 0.7, t, 'assis', { regard: 1 }); loulou(c, 'viggo', 610, 524, 0.46, true); loulou(c, 'harry', 668, 524, 0.46, true);
    const fete = s.ciel.findIndex((e) => anniversaire(e.d) !== null), m = s.vu >= 0 ? s.vu : fete;
    if (m >= 0) { const e = s.ciel[m], a = anniversaire(e.d); ecrire(c, e.n, 480, 262, 32, P.miel); ecrire(c, a !== null ? (a ? `C'est aujourd'hui ! ${a} an${a > 1 ? 's' : ''} déjà.` : 'C\'est aujourd\'hui !') : e.d ? enClair(e.d) : 'Une étoile rien que pour toi.', 480, 298, 20); } else { ecrire(c, 'Tout ce qu\'on aime', 480, 264, 24, P.lueur); ecrire(c, 'tient dans un bout de ciel.', 480, 296, 19); }
    bouton(c, ECRIRE, 'Écrire nos étoiles'); bouton(c, AU_LIT, 'C\'est beau');
  },
  avance: (s) => `${s.ciel.length} étoile${s.ciel.length > 1 ? 's' : ''}`,
};

export const NOUS = { fenetre, notreciel };
