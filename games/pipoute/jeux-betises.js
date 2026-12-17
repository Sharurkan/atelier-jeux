// Le musée des bêtises (chaque jeu terminé y accroche une gaffe de Pipou) et sa météo, fausse tous les jours.
import { rng, clamp } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup, HEROS, leFrere } from './personnages.js';
import { imageHabitant } from './decor-suite.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, lueur, poser, objet, bouton, sur, img } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';
import { imageTrouvaille } from './trouvailles.js';
import { parJour } from './jours.js';

// ---------- Le musée ----------
const fond = (c, haut, bas) => { remplir(c, lisse([[-110, -90, 1], [110, -90, 1], [110, 90, 1], [-110, 90, 1]]), haut); remplir(c, lisse([[-110, 44, 1], [110, 44, 1], [110, 90, 1], [-110, 90, 1]]), bas); };
const crepe = (c, x, y, s = 1) => peindre(c, rond(x, y, 30 * s, 8 * s), '#f0c070', P.encre, 2.5);
const loup = (c, t, humeur = 'assis', s = 0.72, x = 0, y = 64, o = {}) => dessinerLoup(c, x, y, s, t, humeur, o);
/** nom, quand, plaque (très sérieuse), avis de Pipou, de : le jeu qui le dévoile (rien : déjà là), ou : son nom, dessin dans un cadre de 200 sur 150 centré. */
const TABLEAUX = [
  { nom: 'Crêpe au plafond', quand: '2026', plaque: 'Beurre et pâte sur plâtre. Elle y est encore.', avis: 'Elle tient mieux que l\'étagère.', dessin(c, t) { fond(c, '#f2d8a8', '#b8744c'); ligne(c, [[-110, -62], [110, -62]], '#c89a64', 5); crepe(c, 18, -58); loup(c, t, 'assis', 0.68, -8, 66, { regard: 1 }); ligne(c, [[62, 60], [88, 40]], P.encre, 7); peindre(c, rond(52, 62, 20, 6), '#4a4458', P.encre, 2.5); } },
  { nom: 'Portrait au balai', quand: 'Un mardi', plaque: 'Les experts cherchent toujours le coupable.', avis: 'Le balai a bougé en premier.', dessin(c, t) { fond(c, '#a8c8a0', '#6c8c5c'); ligne(c, [[58, -50], [58, 42]], P.encre, 9); ligne(c, [[58, -50], [58, 42]], P.bois, 5); peindre(c, lisse([[48, 34, 1], [68, 34, 1], [78, 68, 1], [38, 68, 1]]), P.miel, P.encre, 2.5); loup(c, t, 'assis', 0.7, -22); for (const [x, y, r] of [[20, 52, 9], [32, 42, 12], [44, 52, 8]]) { c.globalAlpha = 0.8; remplir(c, rond(x, y, r), '#b8d870'); } c.globalAlpha = 1; } },
  { nom: 'Le grand artiste', quand: 'Ce matin', plaque: 'Autoportrait. Le modèle s\'est trouvé sublime.', avis: 'Je me suis enlaidi, par modestie.', dessin(c, t) { fond(c, '#5c4a8c', '#3a2e64'); lueur(c, 0, 0, 100, 0.9); loup(c, t, 'joie', 0.75); for (let i = 0; i < 3; i++) etoile(c, -18 + i * 18, -56 - (i === 1 ? 6 : 0), 9, P.miel, 0, 2); } },
  { nom: 'Le biscuit disparu', quand: 'Après le goûter', plaque: 'Miettes sur barbe. L\'artiste nie tout.', avis: 'C\'est un faux. Les miettes aussi.', de: 'proces', ou: 'Le procès de Pipou', dessin(c, t) { fond(c, '#f0b8a0', '#a8604c'); loup(c, t, 'assis', 0.82, 0, 72); for (let i = 0; i < 12; i++) peindre(c, rond(-28 + (i * 23) % 58, 12 + (i * 7) % 22, 2.6), '#e0a060', P.encre, 1); peindre(c, rond(64, 58, 24, 7), P.creme, P.encre, 2.5); } },
  { nom: 'Loup en deux parties', quand: 'Époque magique', plaque: 'Œuvre démontable. Ne pas perdre les pieds.', avis: 'On m\'a recollé. Un peu de travers.', de: 'spectacle', ou: 'Le grand spectacle', dessin(c, t) { fond(c, '#4a3a6c', '#a83040'); for (const d of [-1, 1]) { c.save(); c.beginPath(); c.rect(-110, d < 0 ? -90 : 34, 220, d < 0 ? 124 : 60); c.clip(); loup(c, t, 'assis', 0.75, d * 26, 64, { sansOmbre: true, sansQueue: true }); c.restore(); peindre(c, rond(d * 26, 34, 34, 4), '#ffd9a0', P.encre, 2.5); } } },
  { nom: 'Le bain, jour sans', quand: 'Une fois l\'an', plaque: 'Mousse sur loup mouillé. L\'eau a perdu.', avis: 'Je sentais le loup. C\'est mon métier.', de: 'savon', ou: 'Le savon', dessin(c, t) { fond(c, '#a8d8e4', '#5c9cb4'); loup(c, t, 'assis', 0.7, 0, 54, { sansOmbre: true }); ombrer(c, lisse([[-66, 22, 1], [66, 22, 1], [52, 72, 1], [-52, 72, 1]]), P.creme, () => {}, 3); for (let i = 0; i < 11; i++) peindre(c, rond(-58 + i * 11.6, 22 + (i % 2) * 5, 10), '#ffffff', '#b8d4e0', 2); peindre(c, rond(0, -54, 15, 9), '#ffffff', '#b8d4e0', 2); } },
  { nom: 'Prise du siècle', quand: 'À l\'aube', plaque: 'Une chaussette. Il l\'a relâchée, émue.', avis: 'Elle s\'est débattue. Trois heures.', de: 'peche', ou: 'Pêche aux poissons-lunes', dessin(c, t) { fond(c, '#f0c890', '#3c7c98'); loup(c, t, 'joie', 0.68, -34, 62); ligne(c, [[-4, 26], [58, -50]], P.encre, 5); ligne(c, [[58, -50], [58, -8]], P.creme, 1.6); poser(c, objet('chaussette'), 58, 10 + Math.sin(t * 2) * 2, 0.8); } },
  { nom: 'Tricot raté, loup réussi', quand: 'Tout l\'hiver', plaque: 'Laine, patience, ciseaux de secours.', avis: 'L\'écharpe m\'a attaqué.', de: 'laine', ou: 'Démêler la laine', dessin(c, t) { fond(c, '#d8a8b8', '#8c5468'); loup(c, t, 'assis', 0.78, 0, 70); for (let i = 0; i < 5; i++) { const l = [[-48, -24 + i * 20], [-10, -14 + i * 18], [20, -26 + i * 21], [50, -16 + i * 17]]; ligne(c, l, P.encre, 8); ligne(c, l, ['#e0566e', '#e88a9c'][i % 2], 4.5); } poser(c, objet('pelote'), 76, 54, 0.8); } },
  { nom: 'Le moelleux vérifié', quand: 'Jour de fête', plaque: 'Empreinte de derrière dans gâteau.', avis: 'Il était parfait. Pour s\'asseoir.', de: 'gateau', ou: 'Le gâteau à décorer', dessin(c, t) { fond(c, '#f8d8c0', '#c88a7c'); peindre(c, rond(0, 70, 78, 9), P.creme, P.encre, 2.5); carre(c, -60, 34, 120, 36, 9, '#c87850', P.encre, 3); loup(c, t, 'joie', 0.62, 0, 46, { sansOmbre: true }); for (let i = 0; i < 7; i++) peindre(c, rond(-54 + i * 18, 38, 10, 8), '#fff3dc', P.encre, 2); } },
  { nom: 'Le ventre', quand: 'Toute l\'année', plaque: 'Contient trois goûters et un peu d\'air.', avis: 'C\'est un coussin. Pour toi.', de: 'respire', ou: 'Respirer avec Pipou', dessin(c, t) { fond(c, '#5c70a8', '#344478'); loup(c, t, 'assis', 0.82, 0, 74); peindre(c, rond(0, 48, 34 + Math.sin(t) * 2, 28), P.creme, P.encre, 3); ligne(c, [[-3, 52], [0, 55], [3, 52]], '#c89058', 2); } },
  { nom: 'Nature morte au trou', quand: 'Hier, en reculant', plaque: 'L\'artiste est tombé dans son œuvre.', avis: 'Il y fait bon. Il y a un cousin.', de: 'boutique', ou: 'La boutique de Couac', dessin(c, t) { fond(c, '#c8b48c', '#8a6c4c'); poser(c, imageTrouvaille(15), 0, 40, 1.7); c.save(); c.beginPath(); c.rect(-110, -90, 220, 138); c.clip(); loup(c, t, 'assis', 0.7, 0, 106, { sansOmbre: true, sansQueue: true }); c.restore(); } },
  { nom: 'Valse en orteil majeur', quand: 'À minuit', plaque: 'Le pied de Pipoute a pardonné.', avis: 'C\'est son pied qui m\'a cherché.', de: 'danse', ou: 'La danse du salon', dessin(c, t) { fond(c, '#8c4c6c', '#c88a5c'); lueur(c, 0, 10, 90, 0.7); dessinerPipoute(c, -26, 68, 0.44, t, 'repos', { regard: 1 }); loup(c, t, 'joie', 0.6, 26, 68); poser(c, objet('note'), 74, -40, 0.6); poser(c, objet('note'), -76, -30, 0.5); } },
];
const SALLE = 3, MURS = [204, 480, 756], AVANT = { x: 24, y: 470, w: 170, h: 52 }, APRES = { x: 212, y: 470, w: 170, h: 52 }, SORTIR = { x: 776, y: 470, w: 160, h: 52 }, NB_SALLES = TABLEAUX.length / SALLE;
const cadre = (c, x, y, s, or = P.miel) => { carre(c, x - 116 * s, y - 91 * s, 232 * s, 182 * s, 10 * s, or, P.encre, 4); carre(c, x - 104 * s, y - 79 * s, 208 * s, 158 * s, 4 * s, '#b87838', P.encre, 2.5); };
const musee = {
  nom: 'Le musée des bêtises', energie: 0, fond: ['#5a3a4c', '#8c5c60'], consigne: 'Touche un tableau. Chaque jeu fini en dévoile.',
  creer: (corse, livre, n, vus, faits) => ({ salle: 0, vu: -1, t: 0, ok: TABLEAUX.map((q) => !q.de || faits[q.de] > 0) }),
  maj(s, dt, p, o) {
    s.t += dt; if (!p.pressed) return;
    if (s.vu >= 0) { if (s.t > 0.3) { s.vu = -1; son.page(); } return; }
    if (sur(p, SORTIR)) { s.fini = true; return; }
    if (s.salle > 0 && sur(p, AVANT)) { s.salle--; son.page(); return; } if (s.salle < NB_SALLES - 1 && sur(p, APRES)) { s.salle++; son.page(); return; }
    const i = MURS.findIndex((x) => Math.abs(p.x - x) < 122 && p.y > 110 && p.y < 400); if (i < 0) return;
    const k = s.salle * SALLE + i; if (s.ok[k]) { s.vu = k; s.t = 0; son.voix('loup'); o.eclat(MURS[i], 200, 12); } else son.note(1);
  },
  dessin(c, s, t) {
    remplir(c, lisse([[-20, 432, 1], [980, 432, 1], [980, 560, 1], [-20, 560, 1]]), '#b87c54'); ligne(c, [[-20, 432], [980, 432]], P.encre, 5); for (let i = 0; i < 12; i++) ligne(c, [[i * 90, 436], [i * 90 - 50, 560]], '#a06a46', 3);
    if (s.vu >= 0) { // de près
      const q = TABLEAUX[s.vu]; lueur(c, 340, 250, 330, 0.7); cadre(c, 330, 252, 1.8); c.save(); c.translate(330, 252); c.scale(1.8, 1.8); c.beginPath(); c.rect(-100, -75, 200, 150); c.clip(); q.dessin(c, t); c.restore();
      carre(c, 560, 180, 376, 128, 12, '#f2dcae', P.encre, 4); ecrire(c, q.nom, 748, 210, 25, P.encre); ecrire(c, `Pipou, ${q.quand.toLowerCase()}`, 748, 242, 17, '#8a3a1c'); ecrire(c, q.plaque, 748, 276, q.plaque.length > 40 ? 14 : 16, P.encre);
      dessinerLoup(c, 760, 520, 0.95, t, 'joie', { regard: -1 }); dessinerBulle(c, 760, 374, t, q.avis, 24); return;
    }
    for (let i = 0; i < SALLE; i++) {
      const k = s.salle * SALLE + i, q = TABLEAUX[k], x = MURS[i]; lueur(c, x, 220, 150, 0.35); cadre(c, x, 212, 1, s.ok[k] ? P.miel : '#a89888');
      if (s.ok[k]) { c.save(); c.translate(x, 212); c.beginPath(); c.rect(-100, -75, 200, 150); c.clip(); q.dessin(c, t); c.restore(); } else { ombrer(c, lisse([[x - 108, 130, 1], [x + 108, 130, 1], [x + 112, 296], [x + 60, 288], [x + 20, 300], [x - 30, 288], [x - 70, 300], [x - 112, 292]]), '#d8d0e0', () => { for (const d of [-60, -14, 34, 72]) ligne(c, [[x + d, 136], [x + d + 8, 296]], '#b8acc8', 5); }, 3); ecrire(c, '?', x, 214, 60, '#7c6c94'); }
      carre(c, x - 126, 322, 252, 60, 10, '#f2dcae', P.encre, 3); ecrire(c, s.ok[k] ? q.nom : 'Bientôt accroché', x, 342, 19, P.encre); ecrire(c, s.ok[k] ? q.quand : `Finis : ${q.ou}`, x, 366, 14, '#8a3a1c');
    }
    dessinerPipoute(c, 486, 526, 0.4, t, 'repos', { regard: 1 }); dessinerLoup(c, 552, 526, 0.58, t, 'joie', { regard: -1 });
    if (s.salle > 0) bouton(c, AVANT, 'Salle d\'avant'); if (s.salle < NB_SALLES - 1) bouton(c, APRES, 'Salle suivante'); bouton(c, SORTIR, 'Sortie'); ecrire(c, `Salle ${s.salle + 1}`, 700, 497, 18);
  },
  avance: (s) => `${s.ok.filter(Boolean).length} / ${TABLEAUX.length} chefs-d'œuvre`,
};

// ---------- La météo ----------
/** Ce qui tombe, la prévision, le conseil, et qui répond quoi. */
const BULLETINS = [
  ['biscuit', 'Demain, pluie de biscuits.', 'Prévoyez du lait.', 'viggo', 'Il a dit ça hier aussi.'],
  ['chaussette', 'Averses de chaussettes seules.', 'Sortez avec vos pieds.', 'harry', 'Moi, j\'en cherche une bleue !'],
  ['nuage', 'Un nuage va passer. Il est timide.', 'Ne le fixez pas.', 'viggo', 'C\'est le balai, ton nuage.'],
  ['fleur', 'Grosse chute de fleurs vers midi.', 'Tendez les bras.', 'harry', 'Pour Maman !'],
  ['pelote', 'Brouillard de laine sur le salon.', 'Roulez doucement, ou en boule.', 'couac', 'Couac. J\'ai des phares, trois bisous.'],
  ['luciole', 'Nuit claire, avec risque de lucioles.', 'Gardez un bocal ouvert.', 'viggo', 'Enfin une vraie info.'],
  ['tasse', 'Tempête de chocolat chaud.', 'Ouvrez la bouche, fermez les yeux.', 'harry', 'Je mets mon bonnet !'],
  ['etoile', 'Les étoiles seront mal rangées.', 'Ne les grondez pas.', 'viggo', 'C\'est toi qui les as poussées.'],
  ['note', 'Vent musical, surtout en bas.', 'Ouvrez les fenêtres.', 'harry', 'Ça pue, ta météo !'],
  ['reve', 'Forte envie de dormir sur tout le pays.', 'Laissez-vous faire.', 'viggo', 'Ça, tu le prévois tous les jours.'],
  ['page', 'Il pleuvra des mots doux.', 'J\'en ai écrit la moitié.', 'harry', 'Et l\'autre moitié, c\'est nous.'],
  ['biscuit', 'Soleil. Ou alors un très gros biscuit.', 'Goûtez pour savoir.', 'couac', 'Couac. C\'était le soleil.'],
  ['champignon', 'Champignons en hausse de deux.', 'Deux, c\'est un de plus qu\'un.', 'viggo', 'Il compte bien, aujourd\'hui.'],
  ['bulle', 'Des bulles, de plus en plus rondes.', 'Méfiez-vous des carrées.', 'harry', 'J\'en ai vu une carrée !'],
  ['fleur', 'Gros risque de câlins toute la journée.', 'Impossible de s\'abriter.', 'viggo', 'Je reste dehors, alors.'],
];
const HIER = ['Hier, j\'avais presque raison.', 'Hier, c\'est le ciel qui s\'est trompé.', 'Hier, j\'avais raison, mais ailleurs.', 'Hier, personne n\'a vérifié. Parfait.'], MERCI = { x: 740, y: 470, w: 196, h: 52 };
const meteo = {
  nom: 'La météo de Pipou', energie: 0, fond: ['#2c4474', '#6c8cb8'], consigne: 'Un bulletin par jour. Faux, mais sincère.',
  creer: (corse, livre, n, vus) => { const j = parJour(vus, 'meteo'); j.neuf = false; return { k: (j.n - 1) % BULLETINS.length, jour: j.n, pas: 0, t: 0 }; },
  maj(s, dt, p, o) {
    const avant = s.t; s.t += dt; if (avant < 0.05 && s.t >= 0.05) son.voix(s.pas === 4 ? BULLETINS[s.k][3] : 'loup');
    if (!p.pressed || s.t < 0.35) return; if (s.pas >= 4) { if (sur(p, MERCI)) s.fini = true; else if (p.y > 90) { o.eclat(p.x, p.y, 8); son.note(4); } return; }
    s.pas++; s.t = 0; son.page(); if (s.pas === 2) o.eclat(330, 260, 24);
  },
  dessin(c, s, t) {
    const [quoi, prevu, conseil, qui, replique] = BULLETINS[s.k], im = objet(quoi);
    remplir(c, lisse([[-20, 452, 1], [980, 452, 1], [980, 560, 1], [-20, 560, 1]]), '#4a3a5c'); carre(c, 60, 96, 520, 336, 20, '#fff3dc', P.encre, 6);
    c.save(); c.beginPath(); c.roundRect(74, 110, 492, 308, 12); c.clip(); c.fillStyle = '#9fd4ea'; c.fillRect(74, 110, 492, 308); remplir(c, lisse([[74, 350], [190, 310], [330, 336], [450, 300], [580, 330], [580, 440, 1], [74, 440, 1]]), '#7cb878');
    peindre(c, lisse([[132, 330, 1], [142, 270, 1], [164, 270, 1], [174, 330, 1]]), P.bois, P.encre, 3); for (const [x, y, r] of [[130, 252, 24], [176, 252, 24], [153, 232, 30]]) peindre(c, rond(x, y, r), P.mousse, P.encre, 3); peindre(c, lisse([[410, 290, 1], [480, 290, 1], [480, 340, 1], [410, 340, 1]]), '#b87c5c', P.encre, 3); peindre(c, lisse([[398, 292, 1], [445, 252, 1], [492, 292, 1]]), '#a8404c', P.encre, 3); carre(c, 434, 304, 22, 20, 3, P.miel, P.encre, 2.5);
    ecrire(c, 'Chez nous', 153, 354, 15, P.encre); ecrire(c, 'La petite maison', 445, 360, 15, P.encre);
    if (s.pas >= 2) for (let i = 0; i < 14; i++) { const k = (t * 0.16 * (1 + (i % 3) * 0.15) + i * 0.137) % 1; c.save(); c.translate(100 + (i * 83) % 440 + Math.sin(t + i) * 8, 90 + k * 350); c.rotate(Math.sin(t * 1.4 + i) * 0.4); poser(c, im, 0, 0, 0.62); c.restore(); } else { c.globalAlpha = 0.5 + Math.sin(t * 3) * 0.2; ecrire(c, '?', 310, 220, 90, '#ffffff'); c.globalAlpha = 1; }
    c.restore();
    ligne(c, [[752, 400], [566, 300 + Math.sin(t * 2) * 10]], P.encre, 9); ligne(c, [[752, 400], [566, 300 + Math.sin(t * 2) * 10]], P.bois, 4); dessinerLoup(c, 806, 462, 1.35, t, s.pas === 4 ? 'joie' : 'assis', { regard: -1 });
    peindre(c, lisse([[806, 400], [782, 388, 1], [782, 414, 1], [806, 402], [830, 414, 1], [830, 388, 1]]), '#e0566e', P.encre, 3); // le nœud papillon
    if (s.pas === 4) { if (qui === 'couac') poser(c, img('couacM', () => imageHabitant(14)), 590, 440, 0.95); else loulou(c, qui, 590, 512, 0.8, true, 1); dessinerBulle(c, 590, qui === 'couac' ? 382 : 336, t, replique, 24); bouton(c, MERCI, 'Merci, Pipou'); } else { dessinerBulle(c, 806, 252, t, ['Ici Pipou. Je ne me trompe jamais.', HIER[s.jour % 4], prevu, conseil][s.pas], 24); if (s.t > 1) { c.globalAlpha = 0.5 + Math.sin(t * 4) * 0.3; ecrire(c, 'Touche pour la suite', 850, 516, 15); c.globalAlpha = 1; } }
    ecrire(c, `Bulletin n° ${s.jour}`, 60, 494, 18, P.miel, 'left');
  },
  avance: () => '',
};

// ---------- Le Spitolet de Viggo ----------
/** Un pistolet en plastique qui tire des étoiles. Le canon pointe vers la droite, la poignée est en 0, 0. */
const jouet = (c, x, y, s, a, k, k2) => {
  c.save(); c.translate(x, y); c.rotate(a); if (Math.cos(a) < 0) c.scale(1, -1); c.scale(s, s);
  peindre(c, lisse([[-9, -8, 1], [9, -8, 1], [5, 26, 1], [-15, 26, 1]]), k2, P.encre, 3.5); c.lineWidth = 3.5; c.strokeStyle = P.encre; c.stroke(rond(14, 0, 8));
  carre(c, -18, -28, 56, 22, 9, k, P.encre, 3.5); carre(c, 34, -32, 14, 30, 6, k2, P.encre, 3.5); peindre(c, rond(2, -34, 12, 9), '#a8f0d0', P.encre, 3); etoile(c, 10, -17, 7, P.creme, 0.2, 0); c.restore();
};
const DIALOGUE = [['viggo', 'Regarde comme il est beau, mon Spitolet !'], ['harry', 'On dit pistolet.'], ['viggo', 'Non. Spitolet.'], ['harry', 'Pis-to-let !'], ['viggo', 'Le tien, peut-être. Le mien, c\'est un Spitolet.'], ['viggo', 'Maman, regarde comme il est beau, mon Spitolet !'], ['harry', 'Bon. Je peux essayer ton Spitolet ?'], ['viggo', 'Avec les yeux.'], ['harry', 'Il est beau, son Spitolet.'], ['viggo', 'Merci, Harry.']];
/** Chez les loulous, le Spitolet est à celui qui joue : il est au milieu et c'est lui qui tire. */
const parleur = (q) => (HEROS.joueur ? (q === 'viggo' ? HEROS.joueur : leFrere()) : q);
const OUILLE = ['Eh ! Je ne suis pas une cible !', 'En plein dans la barbe.', 'Je passais juste.', 'Touché. Vengez-moi.', 'Ça chatouille. Encore ?'], RAILS = [164, 240, 316], PAS = 150, LARGE = PAS * 5, BUT = 15, CANON = { x: 480, y: 504 };
const spitolet = {
  nom: 'Le Spitolet de Viggo', energie: 0, fond: ['#2c5c7c', '#7cb8c0'], consigne: 'Touche une cible. Ça tire des étoiles, et ça ne rate presque jamais.',
  creer: () => ({ t: 0, n: 0, cibles: RAILS.flatMap((y, r) => Array.from({ length: 5 }, (_, i) => ({ r, i, q: (i + r * 2) % 4, bas: 0 }))), tirs: [], vise: -Math.PI / 2, recul: 0, loup: 4, lx: 480, aie: 0, mot: 0, k: -1, recent: false }),
  ou: (s, q) => ({ x: 105 + ((((q.i * PAS + q.r * 60 + (q.r % 2 ? -1 : 1) * s.t * 24) % LARGE) + LARGE) % LARGE), y: RAILS[q.r] - 34 }),
  /** Pipou sort la tête derrière le comptoir du milieu, de temps en temps. 0 : caché, 1 : bien visible. */
  tete: (s) => (s.loup > 0 ? 0 : clamp(Math.min(-s.loup, 4.2 + s.loup) * 3, 0, 1)),
  maj(s, dt, p, o) {
    s.t += dt; s.recul = Math.max(0, s.recul - dt * 5); s.aie = Math.max(0, s.aie - dt); for (const q of s.cibles) q.bas = Math.max(0, q.bas - dt);
    if ((s.loup -= dt) < -4.2) { s.loup = rng.range(5, 9); s.lx = rng.range(240, 720); }
    const k = Math.floor((s.t - 0.6) / 4.4); if (k !== s.k && s.t > 0.6) { s.k = k; son.voix(parleur(DIALOGUE[k % DIALOGUE.length][0])); }
    for (const q of s.tirs) { q.k += dt * 4.2; if (q.k < 1) continue; q.mort = true; const x = q.cible ? this.ou(s, q.cible).x : q.x; o.eclat(x, q.y, q.cible || q.loup ? 20 : 6); if (q.cible) { q.cible.bas = 3.2; s.n++; son.note(s.n % 9); if (s.n >= BUT) s.fini = true; } else if (q.loup) { s.aie = 2.6; s.mot++; s.loup = Math.max(s.loup, -2); son.voix('loup'); } }
    s.tirs = s.tirs.filter((q) => !q.mort); if (!p.pressed || p.y < 84 || s.tirs.length > 3) return;
    const loup = this.tete(s) > 0.5 && Math.hypot(p.x - s.lx, p.y - 190) < 48; let cible = null, d = loup ? 0 : 62; for (const q of s.cibles) { if (q.bas || s.tirs.some((w) => w.cible === q)) continue; const m = this.ou(s, q), e = Math.hypot(m.x - p.x, m.y - p.y); if (e < d) { d = e; cible = q; } }
    const m = cible ? this.ou(s, cible) : p;
    s.vise = Math.atan2(Math.min(p.y, 440) - CANON.y, p.x - CANON.x); s.recul = 1; s.tirs.push({ x: m.x, y: m.y, k: 0, cible, loup }); son.cueille();
  },
  dessin(c, s, t) {
    carre(c, 84, 84, 792, 254, 10, '#3a3158', P.encre, 5); for (let i = 0; i < 24; i++) { c.globalAlpha = 0.3; etoile(c, 110 + (i * 157) % 750, 120 + (i * 71) % 200, 5, P.miel, i, 0); } c.globalAlpha = 1;
    c.save(); c.beginPath(); c.rect(87, 87, 786, 250); c.clip();
    RAILS.forEach((y, r) => {
      if (r === 1) { const k = this.tete(s); if (k) { c.save(); c.beginPath(); c.rect(87, 87, 786, 160); c.clip(); c.translate(0, (1 - k) * 130); dessinerLoup(c, s.lx, 290, 1, t, s.aie ? 'joie' : 'assis', { sansOmbre: true, sansQueue: true }); c.restore(); } }
      for (const q of s.cibles) {
        if (q.r !== r) continue; const m = this.ou(s, q), haut = q.bas ? clamp(Math.max(q.bas - 2.9, 0.4 - q.bas) * 3.3, 0, 1) : 1; if (haut <= 0) continue; const bord = clamp(Math.min(m.x - 92, 868 - m.x) / 40, 0, 1);
        c.save(); c.translate(m.x, y); c.scale(Math.max(0.01, bord), haut); ligne(c, [[0, 0], [0, -14]], P.encre, 8); c.translate(0, -36);
        if (q.q === 0) { for (const [z, k] of [[27, P.creme], [19, '#e0566e'], [11, P.creme], [5, '#e0566e']]) peindre(c, rond(0, 0, z), k, z === 27 ? P.encre : null, 3); } else if (q.q === 1) { peindre(c, rond(0, -2, 21, 25), '#f7bb4f', P.encre, 3); remplir(c, rond(-7, -10, 5, 8, 0.4), '#ffe6a8'); ligne(c, [[0, 23], [0, 30]], P.encre, 3); } else if (q.q === 2) { carre(c, -18, -24, 36, 50, 6, '#7fb8d8', P.encre, 3); carre(c, -18, -10, 36, 20, 2, P.creme, P.encre, 2); for (const d of [-1, 1]) remplir(c, rond(d * 6, -2, 2.4), P.encre); ligne(c, [[-4, 4], [0, 6], [4, 4]], P.encre, 2); } else poser(c, objet('chaussette'), 0, 0, 0.95); c.restore();
      }
      carre(c, 70, y, 820, 18, 6, '#b87444', P.encre, 4);
    }); c.restore();
    for (let i = 0; i < 11; i++) peindre(c, lisse([[70 + i * 74.5, 72, 1], [144.5 + i * 74.5, 72, 1], [144.5 + i * 74.5, 98, 1], [107 + i * 74.5, 114], [70 + i * 74.5, 98, 1]]), i % 2 ? P.creme : '#e0566e', P.encre, 3);
    remplir(c, lisse([[-20, 356, 1], [980, 356, 1], [980, 560, 1], [-20, 560, 1]]), '#5c9c6c'); carre(c, 60, 328, 840, 38, 10, '#8a5230', P.encre, 5);
    const [qui, dit] = DIALOGUE[Math.max(0, s.k) % DIALOGUE.length], parle = s.t > 0.6 && (s.t - 0.6) % 4.4 < 3.4, beau = parle && /Spitolet/.test(dit) && qui === 'viggo';
    const J = HEROS.joueur, K = { viggo: ['#f7843c', '#f7bb4f'], harry: ['#4f8ad0', '#8ac8f0'] };
    if (J) {
      const f = leFrere(), saut = (q) => (parle && qui === q ? Math.abs(Math.sin(t * 8)) * 6 : 0); dessinerPipoute(c, 130, 532, 0.6, t, s.recul > 0 || s.aie ? 'salut' : 'repos', { regard: 1 });
      loulou(c, f, 830, 532 - saut('harry'), 0.7, parle && qui === 'harry', -1); jouet(c, 776, 462 - saut('harry'), 0.85, Math.PI + 0.4, ...K[f]); loulou(c, J, 424, 540 - saut('viggo'), 0.84, s.recul > 0 || (parle && qui === 'viggo'), 1); lueur(c, CANON.x, CANON.y - 20, beau ? 110 : 70, beau ? 0.95 : 0.5);
    } else for (const [q, x, d, k, k2] of [['viggo', 130, 1, '#f7843c', '#f7bb4f'], ['harry', 830, -1, '#4f8ad0', '#8ac8f0']]) { const h = parle && qui === q ? Math.abs(Math.sin(t * 8)) * 6 : 0; loulou(c, q, x, 532 - h, 0.7, parle && qui === q, d); const px = x + d * 54, py = 462 - h; if (q === 'viggo') lueur(c, px, py, beau ? 80 : 54, beau ? 0.95 : 0.5); jouet(c, px, py, q === 'viggo' ? 1.25 : 0.85, d > 0 ? -0.5 + (beau ? Math.sin(t * 6) * 0.15 : 0) : Math.PI + 0.4, k, k2); if (q === 'viggo') for (let i = 0; i < 3; i++) { const z = (t * 0.7 + i / 3) % 1; etoile(c, px + Math.cos(i * 2.3) * 48, py - 12 + Math.sin(i * 2.3) * 36, Math.sin(z * Math.PI) * 7, P.creme, 0, 0); } }
    const r = s.recul * 12; jouet(c, CANON.x - Math.cos(s.vise) * r, CANON.y - Math.sin(s.vise) * r, 1.5, s.vise, ...(J ? K[J] : ['#e0607c', P.canardPale]));
    for (const q of s.tirs) { const m = q.cible ? this.ou(s, q.cible) : q, x0 = CANON.x + Math.cos(s.vise) * 66, y0 = CANON.y + Math.sin(s.vise) * 66, k = Math.min(1, q.k); lueur(c, x0 + (m.x - x0) * k, y0 + (m.y - y0) * k, 34, 0.8); etoile(c, x0 + (m.x - x0) * k, y0 + (m.y - y0) * k, 13, P.miel, t * 9, 2.5); }
    if (s.aie) dessinerBulle(c, s.lx, 142, t, OUILLE[(s.mot - 1) % OUILLE.length], 90); if (parle) dessinerBulle(c, qui === 'viggo' ? (J ? 424 : 130) : 830, J && qui === 'viggo' ? 374 : 388, t, dit, 20);
  },
  avance: (s) => `${s.n} / ${BUT}`,
};

export const BETISES = { musee, meteo, spitolet };
