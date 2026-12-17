// Quatre jeux pour rire : cache-cache, le salon de coiffure de Pipou, la photo de famille ratée, le petit-déjeuner au lit.
import { rng, fxRng } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup, ACCESSOIRES_BARBE, BARBES, HEROS } from './personnages.js';
import { image } from './decor.js';
import { imageHabitant } from './decor-suite.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, lueur, poser, bouton, sur, img, TAU } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';
import { imageCouac } from './pointclic.js';
import { dessinerLieu, coeur } from './enquete-decors.js';
import { dessinerLieuC } from './chasse-decors.js';

const suivant = (l, i) => l[i % l.length];

// ---------- Cache-cache ----------
// Une cachette : [nom, x, y (où l'on touche), x et y de ce qui dépasse, ce qu'on y trouve quand c'est vide].
const PIECES = [
  ['La chambre', (c, t) => dessinerLieu(c, 'chambre', {}, t), [['le lit du haut', 174, 216, 262, 238, 'Un doudou. Il fait semblant de dormir.'], ['le lit du bas', 174, 350, 262, 366, 'Trois chaussettes. Aucune ne va avec l\'autre.'], ['le rideau', 500, 210, 520, 286, 'De la poussière. Elle a éternué.'], ['le coffre à jouets', 734, 350, 792, 304, 'Le dragon bleu. Il dit « occupé ».'], ['la porte', 900, 300, 862, 396, 'Un couloir. Personne dedans.']]],
  ['Le jardin', (c, t) => dessinerLieuC(c, 'jardin', RIEN_JARDIN, t), [['la boîte aux lettres', 197, 320, 226, 396, 'La boîte a essayé de manger ma main.'], ['la couverture', 338, 250, 330, 322, 'Du vent. Et un cœur brodé.'], ['le pavillon de Pipou', 630, 350, 684, 396, 'L\'os de secours. Pardon : le biscuit.'], ['l\'arbre', 826, 190, 870, 240, 'L\'oiseau demande un peu de calme.'], ['la clôture', 510, 366, 528, 400, 'Un escargot. Il se cache très bien.']]],
  ['Le salon', (c, t) => dessinerLieu(c, 'salon', { note: 1, cle: 1 }, t), [['la grande horloge', 367, 250, 402, 394, 'Il est l\'heure de chercher ailleurs.'], ['le fauteuil', 510, 340, 566, 396, 'Des poils. On connaît le coupable.'], ['la bibliothèque', 678, 240, 742, 392, 'Un livre : « Je ne suis pas là ».'], ['la porte de gauche', 60, 300, 98, 396, 'Rien. Même pas un courant d\'air.'], ['la porte de droite', 900, 300, 862, 396, 'Le balai. Il ne joue pas.']]],
  ['La forêt', (c, t) => dessinerLieuC(c, 'foret', { p3: 1, p4: 1 }, t), [['les champignons', 240, 350, 298, 396, 'Une fourmi. Elle compte jusqu\'à cent.'], ['le gros arbre', 645, 180, 716, 384, 'L\'arbre dit que ça chatouille.'], ['Crumble', 645, 330, 590, 394, 'Crumble ronfle. Personne dessous.'], ['Hulotte', 800, 180, 846, 240, 'Hulotte sait tout, et ne dit rien.'], ['le panneau', 56, 300, 78, 396, 'Une flèche. Elle montre un autre panneau.']]],
  ['La cuisine', (c, t) => dessinerLieu(c, 'cuisine', {}, t), [['le frigo', 182, 290, 234, 396, 'Un yaourt. Il a l\'air seul.'], ['le four', 325, 350, 384, 396, 'C\'est chaud ! Enfin, tiède.'], ['le placard de gauche', 494, 172, 470, 236, 'Douze bols en équilibre. Je referme.'], ['le placard de droite', 594, 172, 620, 236, 'Le bocal à biscuits. Vide. Hum.'], ['la table', 538, 360, 566, 400, 'De la farine, et pas un loulou.'], ['la porte', 900, 300, 862, 396, 'Le jardin dit bonjour.']]],
];
const RIEN_JARDIN = { p1: 1, chaussette: 1, arrosoir: 1 };
const TROUVES = { viggo: ['Pfff. C\'est parce que j\'ai éternué.', 'Tu as triché ! Tu as regardé !', 'J\'étais invisible. Presque.', 'Maman, tu as des yeux de chouette.', 'Je me suis laissé trouver. Par gentillesse.'], harry: ['J\'ai rigolé trop fort !', 'ENCORE ! Encore !', 'C\'était MOI le rideau !', 'J\'avais dit à Viggo de pas respirer.', 'Comment tu as su ? J\'avais fermé les yeux !'] };
const NUL = ['J\'ai regardé sous mon nez. Rien.', 'Ils ont disparu. On mange ?', 'Je sens une piste. Ah non, c\'est moi.', 'J\'ai demandé au mur. Il nie tout.', 'Harry ? Tu es là ? … Il a dit non.', 'Ils ne sont pas dans ma barbe. J\'ai vérifié.', 'Je compte encore. Quatre, sept, douze…'];
const FINI = { x: 372, y: 474, w: 216, h: 52 };
const manche = (s) => { const n = PIECES[s.k][2].map((_, i) => i), a = rng.pick(n); s.ou = { viggo: a, harry: rng.pick(n.filter((i) => i !== a)) }; s.vu = {}; s.t = 0; s.dit = null; s.ditT = 0; s.vides = []; s.rire = 2.5; s.suite = 0; };
const botte = (c, x, y, qui, t) => { c.save(); c.translate(x, y); c.rotate(Math.sin(t * 5) * 0.12); ombrer(c, lisse([[-10, -20, 1], [8, -20, 1], [8, -6], [20, 0], [18, 8, 1], [-10, 8, 1]]), '#9a6440', () => {}, 4); carre(c, -13, -26, 24, 9, 4, HEROS.qui === qui ? P.canard : qui === 'viggo' ? '#f0803c' : '#4f8ad0', P.encre, 3.5); c.restore(); };
const cachecache = {
  nom: 'Cache-cache avec les loulous', energie: 0, fond: ['#2b1e3a', '#3a2a4c'], consigne: 'Une botte dépasse, quelqu\'un pouffe… Touche la cachette.',
  creer: () => { const s = { k: 0, nul: rng.int(0, 6), loup: 0 }; manche(s); return s; },
  dire(s, qui, quoi, x, y) { s.dit = [qui, quoi, x, y]; s.ditT = 0; son.voix(qui); },
  maj(s, dt, p, o) {
    s.t += dt; s.ditT += dt; if (s.ditT > 3.4) s.dit = null;
    if (s.loup) { if (p.pressed && s.loup === 1 && Math.abs(p.x - 700) < 120 && p.y > 170 && p.y < 450) { s.loup = 2; s.t = 0; son.palier(); o.eclat(700, 300, 40); this.dire(s, 'loup', 'Quoi ? Mais comment ? J\'étais le lampadaire !', 700, 290); } else if (s.loup === 2 && p.pressed && s.t > 1 && sur(p, FINI)) s.fini = true; return; }
    if (s.suite) { if ((s.suite -= dt) <= 0) { if (++s.k < PIECES.length) { manche(s); son.page(); } else { s.k--; s.loup = 1; s.suite = 0; s.t = 0; s.dit = null; son.page(); } } return; }
    if ((s.rire -= dt) <= 0) { s.rire = fxRng.range(3.2, 5); const q = ['viggo', 'harry'].filter((k) => !s.vu[k]); if (q.length) { const k = fxRng.pick(q), l = PIECES[s.k][2][s.ou[k]]; s.hihi = [k, l[1], l[2], s.t]; son.voix(k); } }
    if (!p.pressed || p.y < 80) return;
    if (p.y > 456) { this.dire(s, 'loup', suivant(NUL, s.nul++), 120, 330); return; }
    const L = PIECES[s.k][2]; let i = -1, m = 92; L.forEach((l, k) => { const d = Math.min(Math.hypot(p.x - l[1], p.y - l[2]), Math.hypot(p.x - l[3], p.y - l[4])); if (d < m) { m = d; i = k; } }); if (i < 0) return;
    const l = L[i], qui = ['viggo', 'harry'].find((k) => s.ou[k] === i && !s.vu[k]);
    if (qui) { s.vu[qui] = s.t || 0.01; son.palier(); o.eclat(l[1], l[2], 26); this.dire(s, qui, suivant(TROUVES[qui], s.k), this.place(l), 298); if (s.vu.viggo && s.vu.harry) s.suite = 3; } else if (!Object.values(s.ou).includes(i)) { son.note(1); if (!s.vides.includes(i)) s.vides.push(i); s.dit = ['', l[5], l[1], Math.max(170, l[2])]; s.ditT = 0; }
  },
  place: (l) => Math.max(160, Math.min(800, l[1])),
  dessin(c, s, t) {
    if (s.loup) { this.final(c, s, t); return; }
    const [nom, decor, L] = PIECES[s.k]; decor(c, t);
    for (const q of ['viggo', 'harry']) { const l = L[s.ou[q]], v = s.vu[q]; if (!v) botte(c, l[3], l[4], q, t); else { const k = Math.min(1, (s.t - v) * 3); loulou(c, q, this.place(l) + (s.vu.viggo && s.vu.harry && q === 'harry' && Math.abs(this.place(L[s.ou.viggo]) - this.place(l)) < 80 ? 84 : 0), 450 - Math.sin(k * Math.PI) * 60 - Math.abs(Math.sin(t * 6)) * 6, 0.6 * (0.5 + k * 0.5), true, 1); } }
    if (s.hihi && s.t - s.hihi[3] < 1.5 && !s.vu[s.hihi[0]]) { const k = (s.t - s.hihi[3]) / 1.5; c.globalAlpha = Math.sin(k * Math.PI); const hx = Math.max(50, Math.min(900, s.hihi[1] + 20)), hy = s.hihi[2] - 30 - k * 26; carre(c, hx - 34, hy - 15, 68, 30, 15, P.creme, P.encre, 3); ecrire(c, 'hihi !', hx, hy + 1, 18, P.encre); c.globalAlpha = 1; }
    carre(c, -10, 458, 980, 100, 0, '#4a3226', P.encre, 4); ecrire(c, nom, 500, 500, 22, '#e8cfa8'); ['viggo', 'harry'].forEach((q, i) => { c.globalAlpha = s.vu[q] ? 1 : 0.35; c.save(); c.beginPath(); c.roundRect(800 + i * 70, 466, 62, 66, 14); c.clip(); c.fillStyle = P.creme; c.fillRect(800 + i * 70, 466, 62, 66); loulou(c, q, 831 + i * 70, 576, 0.5, !!s.vu[q]); c.restore(); c.globalAlpha = 1; });
    dessinerPipoute(c, 50, 538, 0.4, t, s.suite ? 'salut' : 'repos', { regard: 1 }); dessinerLoup(c, 122, 538, 0.62, t, s.suite ? 'joie' : 'assis', { regard: Math.sin(t) }); ecrire(c, 'Demander à Pipou', 250, 500, 16, P.miel);
    if (s.dit) { if (s.dit[0]) dessinerBulle(c, s.dit[2], s.dit[0] === 'loup' ? 438 : s.dit[3], t, s.dit[1], 16); else dessinerBulle(c, s.dit[2], s.dit[3], t, s.dit[1], 16); }
  },
  final(c, s, t) { // Pipou s'est caché derrière un lampadaire très fin
    c.fillStyle = '#24305c'; c.fillRect(0, 0, 960, 540); for (let i = 0; i < 60; i++) remplir(c, rond((i * 167) % 960, 84 + (i * 61) % 260, 1 + (i % 3) * 0.6), P.creme); remplir(c, lisse([[-20, 420, 1], [300, 396], [980, 420, 1], [980, 560, 1], [-20, 560, 1]]), '#3c7050'); lueur(c, 700, 190, 200, 0.8);
    if (s.loup === 1) dessinerLoup(c, 700, 446, 1.25, t, 'assis', { regard: Math.sin(t * 0.8) }); else dessinerLoup(c, 700, 446, 1.25, t, 'joie');
    if (s.loup === 1) { c.save(); c.translate(700, 338); for (const d of [-1, 1]) peindre(c, rond(d * 27, 2, 15, 12), '#e08a4c', P.encre, 4); c.restore(); }
    ligne(c, [[700, 170], [700, 448]], P.encre, 17); ligne(c, [[700, 170], [700, 446]], '#5c6480', 9); ombrer(c, lisse([[676, 170, 1], [668, 128, 1], [732, 128, 1], [724, 170, 1]]), '#ffe08a', () => {}, 5); carre(c, 662, 118, 76, 13, 5, '#5c6480', P.encre, 4);
    dessinerPipoute(c, 200, 470, 0.85, t, s.loup === 2 ? 'salut' : 'repos', { regard: 1 }); loulou(c, 'viggo', 346, 470, 0.9, s.loup === 2, 1); loulou(c, 'harry', 464, 470, 0.9, true, 1);
    if (s.loup === 1) { const b = [['loup', 'Tu ne me vois pas.', 700, 200], ['harry', 'Chut, Maman. On dit rien.', 464, 276], ['viggo', 'Il est vraiment très fort.', 346, 276]][Math.floor(s.t / 2.6) % 3]; dessinerBulle(c, b[2], b[0] === 'loup' ? 270 : b[3], t, b[1], 16); ecrire(c, 'Dernière cachette : où est Pipou ?', 480, 508, 20, P.miel); } else { if (s.dit) dessinerBulle(c, 700, 264, t, s.dit[1], 16); else dessinerBulle(c, 464, 276, t, 'On rejoue ? C\'est Maman qui se cache !', 16); bouton(c, FINI, 'Trouvé !'); }
  },
  avance: (s) => (s.loup ? 'La dernière' : `pièce ${s.k + 1} / ${PIECES.length}`),
};

// ---------- Le salon de coiffure ----------
const E = 2, TETE = { x: 480, y: 262 }, PEIGNE = (i) => ({ x: 30 + (i % 2) * 92, y: 104 + (i >> 1) * 104, w: 84, h: 96 }), BOITE = (i) => ({ x: 724 + (i % 3) * 72, y: 104 + Math.floor(i / 3) * 78, w: 66, h: 72 });
const RETIRER = { x: 30, y: 472, w: 170, h: 52 }, TOUT = { x: 212, y: 472, w: 150, h: 52 }, PARFAIT = { x: 724, y: 472, w: 210, h: 52 }, NB_ACCES = 14;
const AVIS = ['Je me sens très élégant.', 'C\'est pour la vie, ou juste aujourd\'hui ?', 'Ça tire un peu. Continue.', 'Les autres loups vont être jaloux.', 'Je suis magnifique. Dis-le.', 'On garde. On garde tout.', 'Un peu plus à gauche. Non, l\'autre gauche.', 'Tu as mis quoi, là ? J\'adore.', 'J\'ai toujours su que j\'étais une princesse.', 'Ma barbe n\'a jamais été aussi heureuse.'];
export const coiffureDe = (vus) => { const q = vus.coiffure; return q && Array.isArray(q.o) && BARBES[q.b] && q.o.every((a) => Array.isArray(a) && ACCESSOIRES_BARBE[a[0]] && Number.isFinite(a[1]) && Number.isFinite(a[2])) ? q : null; };
const barbier = {
  nom: 'Le salon de coiffure de Pipou', energie: 0, fond: ['#6a3c64', '#b8708c'], consigne: 'Choisis, puis touche Pipou. Il gardera sa coiffure dans l\'arbre !',
  creer: (corse, livre, n, vus) => { const q = coiffureDe(vus) ?? (vus.coiffure = { b: 0, o: [] }); P.coiffure = q; return { q, a: 0, dit: 'Fais-moi beau. Enfin : encore plus beau.', ditT: 0, n: 0, av: fxRng.int(0, 9), chat: 0 }; },
  parler(s) { s.dit = suivant(AVIS, s.av++); s.ditT = 0; son.voix('loup'); },
  maj(s, dt, p, o) {
    s.ditT += dt; s.chat = Math.max(0, s.chat - dt); if (!p.pressed) return; const q = s.q;
    const b = BARBES.findIndex((_, i) => sur(p, PEIGNE(i))); if (b >= 0) { q.b = b; son.palier(); o.eclat(480, 380, 22); s.chat = 0.5; this.parler(s); return; }
    const a = ACCESSOIRES_BARBE.findIndex((_, i) => sur(p, BOITE(i))); if (a >= 0) { s.a = a; son.note(a % 9); return; }
    if (sur(p, RETIRER)) { if (q.o.length) { q.o.pop(); son.page(); } return; } if (sur(p, TOUT)) { q.o.length = 0; q.b = 0; son.page(); s.dit = 'Tout nu de la barbe. Je frissonne.'; s.ditT = 0; return; }
    if (sur(p, PARFAIT)) { s.fini = true; return; }
    const x = (p.x - TETE.x) / E, y = (p.y - TETE.y) / E; if (Math.abs(x) > 74 || y < -82 || y > 92) return;
    q.o.push([s.a, Math.round(x), Math.round(y)]); if (q.o.length > NB_ACCES) q.o.shift(); son.note(q.o.length % 9); o.eclat(p.x, p.y, 8); s.chat = 0.3; if (++s.n % 2 === 0) this.parler(s);
  },
  dessin(c, s, t) {
    for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)'; c.fillRect(i * 80, 78, 80, 470); } remplir(c, lisse([[-10, 450, 1], [970, 450, 1], [970, 560, 1], [-10, 560, 1]]), '#7c4a5c'); peindre(c, rond(480, 280, 222, 196), P.miel, P.encre, 6); peindre(c, rond(480, 280, 202, 178), '#bfe4ee', P.encre, 4); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; peindre(c, rond(480 + Math.cos(a) * 212, 280 + Math.sin(a) * 187, 7), Math.sin(t * 3 + i * 1.6) > 0 ? '#fff6c8' : '#f0c060', P.encre, 2); }
    c.save(); c.beginPath(); c.rect(250, 78, 460, 386); c.clip(); dessinerLoup(c, TETE.x + Math.sin(t * 40) * s.chat * 4, TETE.y + 98 * E, E, t, s.ditT < 1.8 || s.chat ? 'joie' : 'assis', { sansOmbre: true, sansQueue: true, fige: true }); c.restore(); carre(c, 254, 424, 452, 42, 14, s.ditT < 3.2 ? P.creme : '#c8784c', P.encre, 5); if (s.ditT < 3.2) ecrire(c, s.dit, 480, 446, 17, P.encre);
    ecrire(c, 'Barbes', 118, 94, 16); BARBES.forEach((nom, i) => { const b = PEIGNE(i), v = s.q.b === i; carre(c, b.x, b.y, b.w, b.h, 14, v ? P.miel : P.creme, P.encre, v ? 5 : 3); poser(c, img(`barbe${i}`, () => image(80, 74, (g) => { const q = P.coiffure; P.coiffure = { b: i, o: [] }; dessinerLoup(g, 40, 78, 0.48, 0.5, 'assis', { sansOmbre: true, sansQueue: true, fige: true }); P.coiffure = q; }, 3)), b.x + 42, b.y + 39, 0.98); ecrire(c, nom, b.x + 42, b.y + 85, 11.5, P.encre); });
    ecrire(c, 'Accessoires', 829, 94, 16); ACCESSOIRES_BARBE.forEach(([, f, e = 1], i) => { const b = BOITE(i), v = s.a === i; carre(c, b.x, b.y, b.w, b.h, 14, v ? P.miel : P.creme, P.encre, v ? 5 : 3); c.save(); c.translate(b.x + 33, b.y + 37); c.scale(1.5 * e, 1.5 * e); f(c, t); c.restore(); });
    bouton(c, RETIRER, 'Retirer le dernier', s.q.o.length > 0); bouton(c, TOUT, 'Tout enlever', s.q.o.length > 0 || s.q.b > 0); bouton(c, PARFAIT, 'C\'est parfait !'); ecrire(c, ACCESSOIRES_BARBE[s.a][0], 544, 498, 17);
  },
  avance: () => '',
};

// ---------- La photo de famille ----------
// Une photo : { d: décor, g: [grimace de Pipoute, Pipou, Viggo, Harry], x: l'intrus }. Gardée dans vus.photos.
const DECORS = [['Le jardin', (c, t) => dessinerLieuC(c, 'jardin', { ...RIEN_JARDIN, couverture: 1, chapeau: 1 }, t)], ['L\'île', (c, t) => dessinerLieuC(c, 'ile', { p6: 1, bateau: 1 }, t)], ['Le salon', (c, t) => dessinerLieu(c, 'salon', { note: 1 }, t)], ['La forêt', (c, t) => dessinerLieuC(c, 'foret', { p3: 1, p4: 1, poney: 1 }, t)]];
const QUI = ['pipoute', 'loup', 'viggo', 'harry'], PLACE = [[392, 0.82], [520, 1.12], [268, 0.86], [646, 0.86]], MAX_PHOTOS = 24;
// 0 sourire, 1 louche, 2 langue, 3 dort, 4 flou, 5 tête en bas, 6 parti
const RATES = [['', '', '', ''], ['Maman louche', 'Pipou louche', 'Viggo louche', 'Harry louche'], ['Maman tire la langue', 'Pipou tire la langue', 'Viggo tire la langue', 'Harry tire la langue'], ['Maman dort debout', 'Pipou dort déjà', 'Viggo dort debout', 'Harry fait semblant de dormir'], ['Maman a bougé', 'Pipou se gratte', 'Viggo a bougé', 'Harry n\'a pas arrêté de bouger'], ['', '', 'Viggo fait le poirier', 'Harry fait le poirier'], ['', 'Pipou est parti manger', 'Viggo est parti chercher Harry', 'Harry est parti faire pipi']];
const INTRUS = ['', 'Couac passait par là', 'Un doigt sur l\'objectif', 'Crumble voulait en être', 'Une chaussette a volé'];
const PERMIS = [[0, 0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 6], [0, 1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6, 0]];
const titre = (f) => { const l = f.g.map((g, i) => RATES[g][i]).filter(Boolean); if (f.x) l.push(INTRUS[f.x]); return l.length ? l.slice(0, 2).join(', et ').replace(/, et ([A-Z])/, (_, a) => `, et ${/Pipou|Viggo|Harry|Maman|Couac|Crumble/.test(l[1].split(' ')[0]) ? a : a.toLowerCase()}`) + '.' : 'Tout le monde est là. Même les yeux.'; };
const valide = (f) => f && DECORS[f.d] && Array.isArray(f.g) && f.g.length === 4 && f.g.every((g) => RATES[g]) && INTRUS[f.x] !== undefined;
function visageDrole(c, g, x, y, s, t) { // des yeux ou une langue, par-dessus un visage centré en (x, y)
  c.save(); c.translate(x, y); c.scale(s, s);
  if (g === 1) for (const d of [-1, 1]) { peindre(c, rond(d * 21, 6, 17, 18), '#ffffff', P.encre, 4); remplir(c, rond(d * 13, 8 + d * 4, 5.5), P.encre); }
  if (g === 2) { for (const d of [-1, 1]) { peindre(c, rond(d * 21, 5, 13, 15), '#ffffff', P.encre, 4); remplir(c, rond(d * 21, 5, 5), P.encre); } peindre(c, lisse([[-11, 30, 1], [11, 30, 1], [10, 50], [0, 58], [-10, 50]]), '#f07c8c', P.encre, 3.5); ligne(c, [[0, 33], [0, 48]], '#c8505c', 2.5); }
  if (g === 3) for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; c.globalAlpha = Math.sin(k * Math.PI); ecrire(c, 'z', 58 + k * 30, -30 - k * 56, 26 + k * 14, '#ffffff'); } c.restore(); c.globalAlpha = 1;
}
function personne(c, i, g, t) {
  if (g === 6) { if (i === 1) for (let k = 0; k < 3; k++) remplir(c, rond(PLACE[1][0] + k * 22 - 20, 440 + (k % 2) * 6, 4), '#c88a4c'); else { c.globalAlpha = 0.6; for (const d of [0, 14, 26]) peindre(c, rond(PLACE[i][0] + (i === 2 ? -1 : 1) * d, 442 - d * 0.5, 15 - d * 0.3), '#f4f0e4', null); c.globalAlpha = 1; } return; }
  const [x, s] = PLACE[i], un = (dx) => { if (i === 0) dessinerPipoute(c, x + dx, 452, s, t, g === 3 ? 'dodo' : g ? 'repos' : 'salut'); else if (i === 1) dessinerLoup(c, x + dx, 452, s, t, g === 3 ? 'dodo' : g === 1 || g === 2 ? 'assis' : 'joie'); else loulou(c, QUI[i], x + dx, 452, s, g === 0 || g === 4 || g === 3, i === 2 ? -1 : 1); };
  if (g === 5) { c.save(); c.translate(x, 244); c.scale(1, -1); c.translate(-x, -452 + 0); loulou(c, QUI[i], x, 452, s, true, 1); c.restore(); return; }
  if (g === 4) { for (const [d, a] of [[-24, 0.3], [24, 0.3], [-10, 0.45], [10, 0.45]]) { c.globalAlpha = a; un(d); } c.globalAlpha = 1; return; }
  un(0); if (g) visageDrole(c, g, x, i === 0 ? 452 - 171 * s + 2 : i === 1 ? (g === 3 ? 452 - 60 * s : 452 - 98 * s) : 452 - 136 * s, s * (i === 1 ? 0.95 : 1), t);
}
function dessinerPhoto(c, f, t) {
  DECORS[f.d][1](c, t); [2, 3, 0, 1].forEach((i) => personne(c, i, f.g[i], t));
  if (f.x === 1) { c.save(); c.translate(842, 340); c.rotate(-0.15); poser(c, imageCouac(), 0, 0, 2.3); c.restore(); }
  if (f.x === 2) { peindre(c, lisse([[700, 60, 1], [780, 120], [800, 220], [860, 260], [930, 230], [990, 60, 1]]), P.peau, P.encre, 6); peindre(c, lisse([[802, 190], [820, 236], [862, 246], [880, 206], [846, 176]]), '#f6a0a8', P.encre, 3.5); }
  if (f.x === 3) { c.save(); c.translate(108, 330); c.scale(-1, 1); poser(c, img('crumbleP', () => imageHabitant(11)), 0, 0, 2.5); c.restore(); }
  if (f.x === 4) { c.save(); c.translate(176, 190); c.rotate(0.8); c.scale(2, 2); ombrer(c, lisse([[-11, -22, 1], [11, -22, 1], [11, 12], [26, 22], [24, 36], [2, 36], [-10, 26]]), '#e8e0c8', () => { for (const q of [-14, -2, 10]) ligne(c, [[-14, q], [14, q]], '#e0566e', 5); }, 3); c.restore(); }
}
const tirage = (f) => img(`photo${HEROS.qui ?? ''}${f.d}${f.g.join('')}${f.x}${JSON.stringify(P.coiffure ?? 0)}`, () => image(960, 458, (g) => dessinerPhoto(g, f, 1.2), 0.75)); // une image par photo différente
function polaroid(c, f, x, y, l, a, legende) { const h = l * 0.425; c.save(); c.translate(x, y); c.rotate(a); carre(c, -l / 2 - 12, -h / 2 - 12, l + 24, h + (legende ? 62 : 30), 5, '#fffdf6', P.encre, 3.5); const im = tirage(f); c.drawImage(im.c, 0, im.c.height * (78 / 458), im.c.width, im.c.height * (376 / 458), -l / 2, -h / 2, l, h); c.lineWidth = 2; c.strokeStyle = '#8a8494'; c.strokeRect(-l / 2, -h / 2, l, h); if (legende) ecrire(c, legende, 0, h / 2 + 25, Math.min(19, (l * 1.75) / Math.max(20, legende.length)), '#4a3450'); c.restore(); }
const CLIC = { x: 372, y: 470, w: 216, h: 56 }, DECOR = { x: 30, y: 474, w: 200, h: 48 }, ALBUM = { x: 730, y: 474, w: 200, h: 48 }, SUITE = { x: 372, y: 474, w: 216, h: 52 }, VIGNETTE = (i) => ({ x: 52 + (i % 4) * 218, y: 96 + Math.floor(i / 4) * 124, w: 202, h: 114 }), FOIS = 4;
const CRIS = [['viggo', 'Dites « Knack » !'], ['loup', 'Je suis prêt depuis hier.'], ['harry', 'J\'ai pas bougé ! Là, j\'ai bougé.'], ['viggo', 'Harry, regarde devant !'], ['loup', 'C\'est mon meilleur profil. Les deux.'], ['harry', 'Ouistiti ! Ouistiti ! Pipi !']];
const APRES = [['viggo', 'Elle est ratée. On la garde !'], ['loup', 'On voit mon âme, là-dessus.'], ['harry', 'C\'est moi le plus beau, même flou.'], ['loup', 'Je la veux en grand. Au-dessus du lit.'], ['viggo', 'On en refait une. Une normale. Promis.'], ['harry', 'ENCORE !']];
const photo = {
  nom: 'La photo de famille ratée', energie: 0, fond: ['#2b1e3a', '#3a2a4c'], consigne: 'Attends le bon moment… s\'il existe. Puis « Clic ! ».',
  creer: (corse, livre, n, vus) => { const l = Array.isArray(vus.photos) ? vus.photos.filter(valide) : []; vus.photos = l; const s = { l, d: rng.int(0, DECORS.length - 1), g: [0, 0, 1, 2], x: 0, q: [1, 1.6, 0.7, 0.4], qx: 4, n: 0, eclair: 0, vue: null, album: false, grand: -1, cri: rng.int(0, 5), criT: 0 }; return s; },
  maj(s, dt, p, o) {
    s.eclair = Math.max(0, s.eclair - dt * 2.4); s.criT += dt; if (s.criT > 5) { s.criT = 0; s.cri++; }
    if (s.album) { if (!p.pressed) return; if (s.grand >= 0) { s.grand = -1; son.page(); return; } if (sur(p, SUITE)) { s.album = false; son.page(); return; } const i = this.page(s).findIndex((_, k) => sur(p, VIGNETTE(k))); if (i >= 0) { s.grand = i; son.page(); } else if (sur(p, DECOR) && s.p > 0) s.p--; else if (sur(p, ALBUM) && (s.p + 1) * 12 < s.l.length) s.p++; return; }
    if (s.vue) { s.vueT += dt; if (p.pressed && s.vueT > 0.6) { if (s.n >= FOIS + 1) s.fini = true; s.vue = null; s.criT = 0; } return; }
    const vraie = s.n === FOIS;
    for (let i = 0; i < 4; i++) if ((s.q[i] -= dt) <= 0) { s.q[i] = rng.range(0.9, 2.2); s.g[i] = vraie ? 0 : rng.pick(PERMIS[i]); if (s.g[i] === 6 && s.g.some((g, k) => k !== i && g === 6)) s.g[i] = 2; } if (vraie) { s.g = [0, 0, 0, 0]; s.x = 0; } else if ((s.qx -= dt) <= 0) { s.x = s.x ? 0 : rng.int(1, 4); s.qx = s.x ? 2 : rng.range(2, 5); }
    if (!vraie && s.g.every((g) => !g) && !s.x) s.g[rng.pick([1, 2, 3])] = rng.int(1, 4); // il y en a toujours un
    if (!p.pressed) return; if (sur(p, DECOR)) { s.d = (s.d + 1) % DECORS.length; son.page(); return; } if (sur(p, ALBUM) && s.l.length) { s.album = true; s.p = 0; son.page(); return; }
    if (!sur(p, CLIC)) return; s.eclair = 1; son.note(8); son.page(); s.n++; s.vue = { d: s.d, g: [...s.g], x: s.x }; s.vueT = 0; s.l.push(s.vue); if (s.l.length > MAX_PHOTOS) s.l.shift(); if (vraie) { son.palier(); o.eclat(480, 260, 50); }
  },
  page: (s) => [...s.l].reverse().slice((s.p ?? 0) * 12, (s.p ?? 0) * 12 + 12),
  dessin(c, s, t) {
    if (s.album) {
      c.fillStyle = '#7c4a3c'; c.fillRect(0, 78, 960, 470); const l = this.page(s); l.forEach((f, i) => { const b = VIGNETTE(i); polaroid(c, f, b.x + 101, b.y + 46, 172, ((i * 37) % 5 - 2) * 0.018); }); bouton(c, SUITE, 'Reprendre des photos'); if (s.p) bouton(c, DECOR, 'Plus récentes'); if ((s.p + 1) * 12 < s.l.length) bouton(c, ALBUM, 'Plus anciennes');
      if (s.grand >= 0 && l[s.grand]) { c.fillStyle = 'rgba(30,20,44,0.8)'; c.fillRect(0, 78, 960, 470); polaroid(c, l[s.grand], 480, 270, 700, -0.02, titre(l[s.grand])); } return;
    }
    if (s.vue) { const v = s.n > FOIS; c.fillStyle = v ? '#5c3450' : '#3c3450'; c.fillRect(0, 78, 960, 470); const k = Math.min(1, s.vueT * 2.4); polaroid(c, s.vue, 480, 270 - (1 - k) * 300, 640, -0.03 + (1 - k) * 0.4, v ? 'La vraie. Enfin !' : titre(s.vue)); const [q, m] = v ? ['loup', 'Bon. Je préfère quand même les ratées. Pas toi ?'] : suivant(APRES, s.n + s.cri); if (s.vueT > 0.7) { const x = { loup: 480, viggo: 300, harry: 660 }[q]; carre(c, 480 - (m.length * 9.6 + 40) / 2, 470, m.length * 9.6 + 40, 44, 18, P.creme, P.encre, 3.5); ecrire(c, m, 480, 493, 18, P.encre); if (x) ecrire(c, q === 'loup' ? 'Pipou' : q === 'viggo' ? 'Viggo' : 'Harry', 480, 528, 13, P.miel); } if (v) for (let i = 0; i < 12; i++) { const h = (t * 0.2 + i / 12) % 1; c.globalAlpha = Math.sin(h * Math.PI); etoile(c, 60 + (i * 79) % 850, 500 - h * 400, 8, P.miel, h * 5, 0); } c.globalAlpha = 1; } else {
      dessinerPhoto(c, s, t); c.lineWidth = 5; c.strokeStyle = '#ffffff'; for (const [x, y, a, b] of [[40, 100, 1, 1], [920, 100, -1, 1], [40, 436, 1, -1], [920, 436, -1, -1]]) ligne(c, [[x + a * 50, y], [x, y], [x, y + b * 40]], '#ffffff', 5); peindre(c, rond(66, 124, 7), Math.sin(t * 5) > 0 ? '#ff5c5c' : '#7c2c34', null);
      carre(c, -10, 458, 980, 100, 0, '#2c2438', P.encre, 4); carre(c, CLIC.x, CLIC.y, CLIC.w, CLIC.h, 28, '#e0444c', P.creme, 4); ecrire(c, 'Clic !', 480, 499, 26, '#ffffff'); bouton(c, DECOR, DECORS[s.d][0]); bouton(c, ALBUM, `Album  ${s.l.length}`, s.l.length > 0);
      if (s.n === FOIS) dessinerBulle(c, 520, 300, t, 'Bon. Une sérieuse. On ne bouge plus.', 16); else if (s.criT < 2.8) { const [q, m] = suivant(CRIS, s.cri), i = QUI.indexOf(q); if (s.g[i] < 5) dessinerBulle(c, PLACE[i][0], i === 1 ? 296 : 270, t, m, 16); }
    }
    if (s.eclair) { c.globalAlpha = s.eclair; c.fillStyle = '#ffffff'; c.fillRect(0, 0, 960, 540); c.globalAlpha = 1; }
  },
  avance: (s) => (s.album ? '' : `photo ${Math.min(s.n + (s.vue ? 0 : 1), FOIS + 1)} / ${FOIS + 1}`),
};
// ---------- Le petit-déjeuner au lit ----------
// Un plat : [nom, qui le présente, ce qu'il en dit, Pipoute goûte, Pipou goûte, dessin].
const creme = '#fff3d8', assiette = (c) => peindre(c, rond(0, 14, 36, 11), '#e4f0f4', P.encre, 3);
export const PLATS = [
  ['La tartine', 'viggo', 'La tartine a eu un peu chaud.', 'Croustillant. Très, très croustillant.', 'J\'ai perdu une dent. Elle était vieille.', (c, t) => { assiette(c); ombrer(c, lisse([[-22, 12, 1], [-24, -14], [-12, -26], [0, -22], [12, -26], [24, -14], [22, 12, 1]]), '#3c2a2c', () => {}, 3.5); peindre(c, lisse([[-8, -8], [4, -12], [10, -2], [0, 4]]), '#f7c94f', null); for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; c.globalAlpha = (1 - k) * 0.5; remplir(c, rond(-10 + i * 10, -28 - k * 30, 4 + k * 6), '#8a8494'); } c.globalAlpha = 1; }],
  ['L\'œuf', 'harry', 'J\'ai laissé la coquille. C\'est les vitamines !', 'Un œuf qui croque. C\'est nouveau.', 'Il m\'a regardé. Je l\'ai mangé quand même.', (c) => { assiette(c); peindre(c, lisse([[-28, 4], [-16, -12], [4, -8], [20, -14], [28, 2], [12, 12], [-12, 13]]), '#ffffff', P.encre, 3); peindre(c, rond(0, 0, 10, 9), '#f7b03c', P.encre, 2.5); for (const [x, y, a] of [[-18, -2, 0.3], [17, 4, 1], [8, -10, 2]]) { c.save(); c.translate(x, y); c.rotate(a); peindre(c, lisse([[-6, 4, 1], [0, -7, 1], [7, 3, 1]]), '#e8c8a0', P.encre, 2); c.restore(); } }],
  ['Le café', 'viggo', 'Un café. Avec du jus d\'orange dedans.', 'Ah. C\'est… réveillant.', 'Je ne dormirai plus jamais.', (c, t) => { assiette(c); peindre(c, rond(26, -6, 9, 10), '#8ac8f0', P.encre, 4); ombrer(c, lisse([[-22, -22, 1], [22, -22, 1], [18, 14, 1], [-18, 14, 1]]), '#8ac8f0', () => {}, 3.5); peindre(c, rond(0, -22, 22, 7), '#c8682c', P.encre, 3); remplir(c, rond(Math.sin(t) * 6, -22, 6, 2.5), '#f7a03c'); }],
  ['La Knack', 'harry', 'Je l\'ai coiffée. Elle s\'appelle Josiane.', 'Pardon, Josiane.', 'Josiane était une grande dame.', (c) => { assiette(c); ombrer(c, lisse([[-9, 12], [-10, -22], [0, -32], [10, -22], [9, 12]]), '#e8805c', () => {}, 3.5); for (const x of [-4, 4]) remplir(c, rond(x, -16, 2.4), P.encre); ligne(c, [[-4, -8], [0, -5], [4, -8]], P.encre, 2.4); for (const x of [-8, -3, 3, 8]) ligne(c, [[x * 0.6, -30], [x * 1.4, -42]], '#f7c94f', 4); }],
  ['La crêpe', 'viggo', 'Elle est tombée. Mais du bon côté.', 'Il y a un poil roux dessus.', 'Ce poil est à moi. Merci de l\'avoir gardé.', (c) => { assiette(c); peindre(c, lisse([[-32, 4], [-20, -12], [2, -8], [24, -14], [32, 0], [18, 14], [8, 22], [-4, 12], [-22, 14]]), '#f0c070', P.encre, 3.5); for (const [x, y] of [[-14, 0], [6, 2], [18, -5]]) remplir(c, rond(x, y, 5, 3), '#c8843c'); ligne(c, [[-6, -6], [2, -14], [10, -6]], '#b8501c', 2.6); }],
  ['Le cornichon', 'harry', 'Un cornichon à la fraise. J\'ai INVENTÉ !', 'Personne n\'y avait pensé. On sait pourquoi.', 'Encore. Non, vraiment. Encore.', (c) => { assiette(c); c.save(); c.rotate(-0.35); ombrer(c, lisse([[-26, 0], [-14, -12], [12, -13], [26, -2], [14, 9], [-14, 10]]), '#5fa04c', () => { for (const [x, y] of [[-14, -3], [0, 4], [12, -4]]) remplir(c, rond(x, y, 2.4), '#3c7034'); }, 3.5); peindre(c, lisse([[-12, -14], [10, -16], [14, -6], [8, 4], [2, -6], [-6, 2], [-12, -6]]), '#e0445c', P.encre, 2.5); c.restore(); }],
  ['Le yaourt', 'viggo', 'On a perdu la cuillère dedans.', 'Je l\'ai trouvée. Avec les dents.', 'Quelle cuillère ?', (c, t) => { assiette(c); ombrer(c, lisse([[-18, -18, 1], [18, -18, 1], [22, 14, 1], [-22, 14, 1]]), '#ffffff', () => { c.fillStyle = '#b592dc'; c.fillRect(-26, -6, 52, 12); }, 3.5); peindre(c, rond(0, -18, 19, 6), creme, P.encre, 3); ligne(c, [[4, -18], [7, -24 - Math.sin(t * 2) * 2]], '#8a94a8', 5); }],
  ['Le gâteau', 'harry', 'C\'est pas ton anniversaire. C\'est juste toi.', 'C\'est le meilleur gâteau du monde.', 'J\'ai soufflé la bougie. J\'ai fait un vœu. C\'est toi.', (c, t) => { assiette(c); c.save(); c.rotate(0.07); ombrer(c, lisse([[-24, -8, 1], [20, -16, 1], [24, 12, 1], [-24, 12, 1]]), '#b8704c', () => {}, 3.5); peindre(c, lisse([[-27, -8], [-10, -18], [12, -20], [25, -14], [20, -3], [10, -8], [0, 2], [-12, -6], [-22, 0]]), '#f7a8bc', P.encre, 3); ligne(c, [[0, -18], [2, -36]], '#8ac8f0', 5); peindre(c, rond(2, -43, 4, 6 + Math.sin(t * 9)), '#f7c94f', P.encre, 2); c.restore(); }],
  ['La fleur', 'viggo', 'Une fleur du jardin. Avec le jardin.', 'Elle, je la garde toute la vie.', 'Ah. Il ne fallait pas la manger ?', (c, t) => { ligne(c, [[0, 2], [Math.sin(t * 2) * 2, -26]], '#4fa864', 5); for (let i = 0; i < 6; i++) { const a = i * 1.047; peindre(c, rond(Math.cos(a) * 10, -32 + Math.sin(a) * 10, 7), '#f7a8bc', P.encre, 2.2); } peindre(c, rond(0, -32, 6), P.miel, P.encre, 2.2); peindre(c, lisse([[-26, 16], [-18, 0], [0, -5], [18, 1], [26, 16], [0, 21]]), '#6c4430', P.encre, 3.5); ligne(c, [[12, 2], [20, -6], [25, -2]], '#f0909c', 4.5); }],
];
const BRUITS = [[['', 'CLANG !'], ['viggo', 'Chuuut ! Maman dort !'], ['harry', 'C\'est normal, la fumée ?'], ['', 'CRAC !'], ['viggo', 'On dira que c\'est Pipou.']], [['harry', 'L\'œuf est tombé.'], ['viggo', 'Mets-le quand même.'], ['', 'SPLOTCH !'], ['harry', 'L\'autre aussi !'], ['viggo', 'Elle dort encore. On est trop discrets.']], [['', 'BOUM !'], ['viggo', 'C\'était quoi ?'], ['harry', 'Le petit-déjeuner.'], ['', 'PCHHHH…'], ['viggo', 'Parfait. On sert.']]];
const FEINTES = ['Je dors. Je dors très fort.', 'Surtout, ne bouge pas.', 'Ça sent… le charbon.'], PLACE_PLAT = (i) => [342 + i * 92, 398], GOUTER = { x: 230, y: 474, w: 230, h: 52 }, DONNER = { x: 500, y: 474, w: 230, h: 52 }, NB_PLATS = 4;
const OU_BULLE = { pipoute: [390, 208], loup: [572, 250], viggo: [130, 296], harry: [806, 296], '': [862, 196] };
const petitdej = {
  nom: 'Le petit-déjeuner au lit', energie: 0, fond: ['#f0b890', '#f7dcb0'], consigne: 'Les loulous ont tout préparé. Tout seuls. Aïe.',
  creer: () => { const reste = PLATS.map((_, i) => i), plats = []; while (plats.length < NB_PLATS) plats.push(reste.splice(rng.int(0, reste.length - 1), 1)[0]); return { phase: 0, b: rng.int(0, BRUITS.length - 1), i: 0, t: 0, plats, fait: plats.map(() => 0), k: -1, dit: null, ditT: 0, tete: null, teteT: 0, rond: 0 }; },
  dire(s, qui, quoi) { s.dit = [qui, quoi]; s.ditT = 0; if (qui) son.voix(qui); },
  maj(s, dt, p, o) {
    s.t += dt; s.ditT += dt; s.teteT = Math.max(0, s.teteT - dt);
    if (s.phase === 0) { if (!s.dit) this.dire(s, ...BRUITS[s.b][0]); if (s.ditT > 3.2 || (p.pressed && p.y > 80 && s.ditT > 0.4)) { if (++s.i < BRUITS[s.b].length) { this.dire(s, ...BRUITS[s.b][s.i]); if (!s.dit[0]) son.note(0); } else { s.phase = 1; s.t = 0; son.palier(); this.dire(s, 'harry', 'SURPRISE, MAMAN !'); } } return; }
    if (s.phase === 3) { if (p.pressed && s.t > 1 && sur(p, { x: 355, y: 474, w: 250, h: 52 })) s.fini = true; return; }
    if (s.phase === 2) { if (p.pressed && s.t > 0.8) { s.phase = 3; s.t = 0; son.palier(); son.calin?.(); o.eclat(480, 300, 40); this.dire(s, 'loup', 'Poussez-vous. Je veux la place du milieu.'); } return; }
    if (s.dit && s.ditT > 4.5) s.dit = null;
    if (!p.pressed) return;
    if (s.k >= 0 && (sur(p, GOUTER) || sur(p, DONNER))) {
      const a = PLATS[s.plats[s.k]], elle = sur(p, GOUTER), [x, y] = PLACE_PLAT(s.k); s.fait[s.k] = 1; s.k = -1; son.note(5); o.eclat(x, y, 16); this.dire(s, elle ? 'pipoute' : 'loup', a[elle ? 3 : 4]); s.tete = elle ? 0 : 1; s.teteT = 1.6; if (!elle) s.rond++; return;
    }
    if (s.fait.every(Boolean)) { if (Math.abs(p.x - 480) < 110 && Math.abs(p.y - 396) < 70) { s.phase = 2; s.t = 0; s.dit = null; son.page(); } return; }
    for (let i = 0; i < NB_PLATS; i++) { const [x, y] = PLACE_PLAT(i); if (!s.fait[i] && Math.abs(p.x - x) < 46 && Math.abs(p.y - y) < 56) { s.k = i; const a = PLATS[s.plats[i]]; son.note(i + 2); this.dire(s, a[1], a[2]); return; } }
  },
  dessin(c, s, t) {
    c.fillStyle = '#f2cfa4'; c.fillRect(0, 0, 960, 460); for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(i * 80, 0, 40, 460); } c.fillStyle = '#b87c50'; c.fillRect(0, 436, 960, 110); c.fillStyle = '#6c4450'; c.fillRect(0, 0, 960, 78);
    carre(c, 54, 112, 138, 128, 10, '#a8dcf0', '#8a5434', 9); remplir(c, rond(123, 190, 26), '#ffe08a'); lueur(c, 123, 190, 110, 0.6); ligne(c, [[123, 114], [123, 238]], '#8a5434', 6); // le matin
    const ouverte = s.phase > 0; carre(c, 806, 142, 112, 296, 8, '#7c4a30', P.encre, 5); carre(c, 816, 152, 92, 286, 4, ouverte ? '#ffe8b0' : '#b8704c', P.encre, 3); if (!ouverte) peindre(c, rond(828, 300, 6), P.miel, P.encre, 2.5);
    for (let i = 0; i < 5; i++) { const k = (t * 0.25 + i / 5) % 1; c.globalAlpha = Math.sin(k * Math.PI) * 0.5; remplir(c, rond(826 + i * 18 + Math.sin(t + i) * 8, 150 - k * 66, 10 + k * 14), '#8a8494'); } c.globalAlpha = 1; // ça fume
    ombrer(c, lisse([[214, 440, 1], [214, 190, 1], [290, 150], [480, 130], [670, 150], [746, 190, 1], [746, 440, 1]]), '#a0603c', () => {}, 6); for (const x of [385, 575]) { c.save(); c.translate(x, 330); peindre(c, lisse([[-88, 40], [-82, -38], [0, -46], [82, -38], [88, 40]]), '#ffffff', P.encre, 4.5); c.restore(); }
    const bout = s.phase === 3, joie = bout || (s.phase > 0 && !s.teteT);
    if (bout) { loulou(c, 'viggo', 272, 446, 0.82, true, 1); loulou(c, 'harry', 688, 446, 0.82, true, 1); }
    dessinerPipoute(c, 390, 462, 0.86, t, s.phase === 0 ? 'dodo' : bout ? 'salut' : 'repos', { regard: s.k >= 0 ? 0 : 1 }); dessinerLoup(c, 572, 440, 1.1 + s.rond * 0.02, t, s.phase === 0 ? 'assis' : joie ? 'joie' : 'assis', { sansOmbre: true, sansQueue: true, fige: true });
    if (s.teteT) { if (s.tete === 0) visageDrole(c, 1, 390, 462 - 171 * 0.86 + 2, 0.86, t); else visageDrole(c, 1, 572, 440 - 98 * 1.1, 1.04, t); }
    ombrer(c, lisse([[200, 384], [340, 366], [480, 376], [620, 366], [760, 384], [768, 470, 1], [192, 470, 1]]), P.canard ?? '#07807e', () => { for (let i = 0; i < 9; i++) etoile(c, 226 + i * 64, 444 - (i % 2) * 46, 8, '#f7c94f', i, 0); }, 5);
    if (s.phase === 1 || s.phase === 2) {
      ombrer(c, lisse([[286, 410, 1], [674, 410, 1], [690, 436, 1], [270, 436, 1]]), '#d8a05c', () => {}, 4.5);
      if (s.fait.every(Boolean)) { c.save(); c.translate(480, 392 - Math.abs(Math.sin(t * 2.5)) * 6); c.rotate(-0.04); carre(c, -56, -36, 112, 70, 5, '#fffdf6', P.encre, 4); ligne(c, [[-54, -34], [0, 6], [54, -34]], P.encre, 3.5); coeur(c, 0, 2, 1.1, '#e8486a'); c.restore(); } else s.plats.forEach((n, i) => { const [x, y] = PLACE_PLAT(i); if (s.fait[i]) { for (const d of [-8, 3, 11]) remplir(c, rond(x + d, 420 + (d & 3), 2.6), '#7c4a30'); return; } c.save(); c.translate(x, y - (s.k === i ? 14 + Math.sin(t * 5) * 3 : 0)); if (s.k === i) lueur(c, 0, -6, 66, 0.9); c.scale(1.12, 1.12); PLATS[n][5](c, t); c.restore(); });
      for (const [q, x] of [['viggo', 130], ['harry', 806]]) { loulou(c, q, x, 456, 0.86, true, 1); remplir(c, rond(x - 26, 352, 8, 6), 'rgba(255,255,255,0.85)'); remplir(c, rond(x + 18, 366, 6, 4), q === 'viggo' ? 'rgba(60,42,44,0.6)' : 'rgba(224,68,92,0.7)'); } // farine, charbon et fraise
    }
    carre(c, -10, 462, 980, 100, 0, '#8a5434', P.encre, 4);
    if (s.phase === 0) { ecrire(c, FEINTES[Math.min(2, s.i >> 1)], 480, 500, 20, P.miel); for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i / 2) % 1; c.globalAlpha = Math.sin(k * Math.PI); ecrire(c, 'z', 306 - k * 24, 240 - k * 50, 24 + k * 10, '#8a5434'); } c.globalAlpha = 1; }
    if (s.phase === 1) { if (s.k >= 0) { bouton(c, GOUTER, 'Goûter'); bouton(c, DONNER, 'En douce, à Pipou'); } else ecrire(c, s.fait.every(Boolean) ? 'Il reste quelque chose sur le plateau…' : 'Touche un plat.', 480, 500, 20, creme); }
    if (bout) { for (let i = 0; i < 10; i++) { const h = (t * 0.18 + i / 10) % 1; c.globalAlpha = Math.sin(h * Math.PI); coeur(c, 220 + (i * 173) % 520, 360 - h * 260, 0.9 + (i % 3) * 0.3, '#e8486a'); } c.globalAlpha = 1; bouton(c, { x: 355, y: 474, w: 250, h: 52 }, 'Rester au lit'); }
    if (s.dit && s.phase !== 2) { const [x, y] = bout ? [572, 214] : s.phase === 0 ? OU_BULLE[''] : OU_BULLE[s.dit[0]]; dessinerBulle(c, x, y, t, s.dit[1], 16); }
    if (s.phase === 2) { c.fillStyle = 'rgba(40,24,44,0.55)'; c.fillRect(0, 78, 960, 470); const k = Math.min(1, s.t * 3); c.save(); c.translate(480, 300); c.rotate(-0.03); c.scale(k, k); carre(c, -250, -180, 500, 360, 8, '#fffdf6', P.encre, 5); ecrire(c, 'POUR MAMAN', 0, -142, 30, '#e0445c');
      [['#b8501c', '#07807e', -60, 1], ['#b8501c', '#b8501c', 10, 1], ['#e8c070', '#f0803c', 72, 0.75], ['#4a3024', '#4f8ad0', 124, 0.75]].forEach(([ch, h, x, e], i) => { c.save(); c.translate(x - 30, 10); c.scale(e, e); ligne(c, [[0, 0], [0, 44]], h, 9); ligne(c, [[-20, 22], [20, 14]], h, 6); for (const d of [-9, 9]) ligne(c, [[0, 44], [d, 66]], h, 6); peindre(c, rond(0, -20, 20), '#ffd8b8', ch, 5); for (const d of [-7, 7]) remplir(c, rond(d, -22, 2.6), P.encre); ligne(c, [[-8, -13], [0, -8], [8, -13]], '#e0445c', 3); if (i === 1) for (const d of [-1, 1]) ligne(c, [[d * 18, -32], [d * 16, -50], [d * 6, -38]], ch, 5); if (!i) ligne(c, [[-26, -36], [26, -36], [4, -70], [-12, -38]], h, 5); c.restore(); });
      coeur(c, -176, -30, 2.4, '#f0707c'); coeur(c, 190, -84, 1.5, '#f7a8bc'); ecrire(c, 'On t\'aime plus que les frites.', 0, 112, 24, '#4a3450'); ecrire(c, '(La cuisine est presque rangée.)', 0, 148, 17, '#8a7494'); c.restore(); if (s.t > 0.8) ecrire(c, 'Touche pour la suite', 480, 512, 18, creme); }
  },
  avance: (s) => (s.phase === 1 && !s.fait.every(Boolean) ? `plat ${s.fait.filter(Boolean).length + 1} / ${NB_PLATS}` : ''),
};
export const RIRES_JEUX = { cachecache, barbier, photo, petitdej };
