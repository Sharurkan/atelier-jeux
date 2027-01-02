// Journal : ce qui s'est passé pendant que le jeu tournait seul. Carte de chasseur : qui tu es devenu.
import { ESP, ESPECES, ARMES, TENUES, RANGS, COUL_RANG, nomEvolue } from './donnees.js';
import { TITRES } from './duel.js';
import { ARME, titre as titreOmbre } from './logique.js';
import { dessineRoi } from './roi.js';
import { icone } from './parure.js';
import { melange } from './decor.js';
import { halo, ligne } from './trait.js';
import { creerJournee } from './journee.js';
import { creerMoment } from './moment.js';
import { TUNING as REGLES } from './logique.js';

const MAX = 60; // lignes gardées
const PAR_PAGE = 12;

export function creerJournal({ ctx, S, M, o }) {
  const { txt, txtBord, cadre, court, W, H, PAL, CARTE, DOUX, anim } = o;

  // ---------- Écrire ----------
  /** icône, texte. La même chose deux fois de suite, ou presque, ne prend qu'une ligne : « ×3 ». */
  function ecrit(k, s) {
    const J = S.journal;
    for (let i = J.length - 1; i >= Math.max(0, J.length - 5); i--) if (J[i].s === s) { const [l] = J.splice(i, 1); l.n = (l.n ?? 1) + 1; l.t = Date.now(); J.push(l); return; }
    J.push({ t: Date.now(), k, s });
    if (J.length > MAX) J.splice(0, J.length - MAX);
  }
  // Une partie d'avant le dompteur : ses anciennes lignes et son titre passent aux nouveaux mots.
  const AVANT = [['Ombre mythique :', 'Dieu dompté :'], ['Nouvelle ombre :', 'Nouveau compagnon :'], ['Ombre corrompue :', 'Lignée d’or :'], ['Âme donnée à ton ombre :', 'Compagnon nourri :'], ['Âme absorbée :', 'Monstre libéré :'], ['Coffre du Système', 'Coffre du Carnet'], ['Un chasseur rejoint', 'Un dompteur rejoint'], ['Tes ombres ont veillé', 'Tes compagnons ont veillé'], ['Âmes :', 'Liens :'], ['Loup de fer', 'Loup de rouille'], ['Le Chevalier noir', 'Le Chevalier-cerf'], ['Démon de cendre', 'Diablotin de cendre'], ['Katana du démon', 'Katana de braise'], ['Faucheuse d’âmes', 'Faux de minuit'], ['Épée du seigneur démon', 'Épée du dernier volcan'], ['Éclaireur', 'Pisteur'], ['Lame de brume', 'Gardien des brumes'], ['Loup de givre', 'Meneur de meute'], ['Chasseur nocturne', 'Dompteur d’orage'], ['Duelliste écarlate', 'Dompteur de braise'], ['Général des ombres', 'Maître des bêtes'], ['Roi des ombres', 'Dompteur de dieux'], ['évolue : Élite', 'évolue'], ['évolue : Général', 'évolue'], ['devient Maréchal', 'devient Fidèle'], ['devient Monarque', 'devient Vaillant'], ['devient Souverain', 'devient Ancestral']];
  for (const l of S.journal) if (typeof l?.s === 'string') for (const [a, n] of AVANT) l.s = l.s.replace(a, n);
  if (S.titre === 'Chasseur') S.titre = 'Dompteur'; else if (S.titre === 'Maître des ombres') S.titre = 'Ami de toutes les bêtes';
  const NOTES = {
    arme: ({ id }) => ['armes', `Arme trouvée : ${ARME[id].nom}`],
    tenue: (i) => ['tenues', `Nouvelle tenue : ${TENUES[i].nom}`],
    niveau: (n) => (n % 10 ? null : ['heros', `Tu atteins le niveau ${n}`]),
    portail: (p) => ((p - 1) % 5 ? null : ['carte', `Tu arrives ici : ${M.monde(p).nom}`]),
    repli: (d) => (d?.special ? null : ['siege', `Tombé au portail ${S.portail}`]),
    mythe: ({ id }) => ['ombres', `Dieu dompté : ${ESP[id].nom}`],
    leve: ({ id }) => ['ombres', `Nouveau compagnon : ${ESP[id].nom}`],
    corrompt: (id) => ['ombres', `Lignée d’or : ${ESP[id].nom}`],
    nourrit: ({ id }) => ['ombres', `Compagnon nourri : ${ESP[id].nom}`],
    absorbe: ({ a }) => ['vide', `Monstre libéré : ${ESP[a.id].nom}`],
    evolue: ({ id, forme }) => ['ombres', `${nomEvolue(id, forme - 1)} devient ${nomEvolue(id, forme)}`],
    palier: ({ id }) => ['ombres', `${nomEvolue(id, 2)} devient ${titreOmbre(S.ombres[id].niv)}`],
    rentre: ({ or, benir, ames }) => ['carte', `Expédition rentrée : ${or ? `+${court(or)} or` : benir ? 'Bénédiction' : `Liens : ${ames.length}`}`],
    tourGagne: ({ n }) => ['tour', `La Tour : étage ${n} gagné`],
    quetePrise: () => ['quetes', 'Quête terminée'],
    coffreOuvert: () => ['quetes', 'Coffre du Carnet ouvert'],
    guildeRecrue: () => ['guilde', 'Un dompteur rejoint la guilde'],
    duelFini: (r) => ['duel', `${r.gagne ? 'Duel gagné' : 'Duel perdu'} : ${ESP[r.id].nom}`],
    siegeGagne: () => ['siege', 'Siège gagné'],
    siegePerdu: () => ['siege', 'Siège perdu'],
    donjonFini: (r) => ['donjon', r.gagne ? 'Donjon terminé' : 'Donjon perdu'],
    eveil: (n) => ['heros', `Tu t’éveilles : +${n} éclat${n > 1 ? 's' : ''}`],
    absence: (a) => ['ombres', `Tes compagnons ont veillé : +${court(a.or)} or`],
  };
  const moment = creerMoment({ S, M, T: REGLES });
  const journee = creerJournee({ ctx, S, M, o: { ...o, notes: NOTES } });
  function note(k, d) { const l = NOTES[k]?.(d); if (l) ecrit(...l); journee.note(k, d); moment.note(k, d); }

  // ---------- Lire ----------
  const pages = () => Math.max(1, Math.ceil(S.journal.length / PAR_PAGE));
  const quand = (t) => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 60 ? 'à l’instant' : s < 3600 ? `il y a ${Math.floor(s / 60)} min` : s < 86400 ? `il y a ${Math.floor(s / 3600)} h` : `il y a ${Math.floor(s / 86400)} j`; };
  function ecran(page) {
    ctx.fillStyle = '#0a0718';
    ctx.fillRect(0, 0, W, H);
    txt('Journal', 26, 52, 38, PAL.fg, 'left', 900);
    const J = S.journal;
    if (!J.length) return txt('Rien pour l’instant : tes aventures s’écriront ici.', W / 2, 420, 20, DOUX, 'center', 600, 480);
    if (pages() > 1) txt(`${page + 1} / ${pages()}`, W / 2, 805, 22, DOUX, 'center', 800);
    for (let i = 0; i < PAR_PAGE; i++) {
      const l = J[J.length - 1 - page * PAR_PAGE - i]; // le plus récent en haut
      if (!l) break;
      const y = 88 + i * 55;
      cadre(24, y, 492, 49, CARTE, null, 9);
      icone(ctx, l.k, 50, y + 25, 25, '#a99bdc');
      txt(l.s, 78, y + 26, 19, PAL.fg, 'left', 700, l.n ? 286 : 322);
      if (l.n) txt(`×${l.n}`, 404, y + 26, 18, PAL.secondary, 'right', 900);
      txt(quand(l.t), 504, y + 26, 15, DOUX, 'right', 600, 92);
    }
  }
  const dernier = () => (S.journal.length ? S.journal[S.journal.length - 1].s : 'Rien pour l’instant');

  // ---------- Carte de chasseur ----------
  const rang = () => Math.max(...S.tenues);
  const nbOmbres = () => ESPECES.filter((e) => S.ombres[e.id]).length;
  /** Titres gagnés, par exploit. Le premier vaut pour tout le monde. */
  const titres = () => ['Dompteur', ...[
    [S.eveils > 0, 'Éveillé'], [S.meilleur > 30, 'Voyageur des limbes'], [S.sieges > 0, 'Chef de guerre'], [S.tour >= 50, 'Grimpeur de la Tour'],
    [S.donjon.max > 0, 'Vainqueur du donjon'], [nbOmbres() === ESPECES.length, 'Ami de toutes les bêtes'], [M.pantheon(), 'Dompteur de dieux'], ...Object.entries(TITRES).map(([id, t]) => [S.duels[id], t]),
  ].filter(([ok]) => ok).map(([, t]) => t)];
  const titre = () => { const l = titres(); return l.includes(S.titre) ? S.titre : l[l.length - 1]; };
  function titreSuivant() { const l = titres(); S.titre = l[(l.indexOf(titre()) + 1) % l.length]; }
  const duree = (s) => (s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`);
  function carte() {
    const r = rang();
    const c = r ? COUL_RANG[r] : '#7fb8ff';
    ctx.fillStyle = '#0a0718';
    ctx.fillRect(0, 0, W, H);
    halo(ctx, W / 2, 380, 430, c, 0.3);
    cadre(28, 40, 484, 730, melange(c, '#0b0814', 0.86), c, 20, 3.5);
    txt('LIVRET DE DOMPTEUR', 54, 74, 20, melange(c, '#ffffff', 0.45), 'left', 900);
    txt(`Niveau ${S.niv}`, 486, 74, 20, '#ffffff', 'right', 900);
    ligne(ctx, c, 2, 50, 96, 490, 96);
    // Photo
    ctx.save();
    cadre(50, 114, 214, 330, melange(c, '#0b0814', 0.7), c, 14, 2.4);
    cadre(52, 116, 210, 326, null, null, 13); // le relief a changé le tracé : on le refait pour découper
    ctx.clip();
    halo(ctx, 157, 270, 170, c, 0.6);
    ctx.translate(150, 462);
    ctx.scale(1.42, 1.42);
    dessineRoi(ctx, { tenue: S.tenue, t: anim.t, k: -1, fin: true, aura: c });
    ctx.restore();
    // Rang et titre
    txt('RANG', 382, 134, 18, DOUX, 'center', 800);
    halo(ctx, 382, 214, 120, c, 0.55);
    txtBord(RANGS[r], 382, 216, 58, c);
    txtBord(titre(), 382, 312, Math.min(26, Math.round(330 / titre().length * 1.35)), '#ffffff');
    txt(TENUES[S.tenue].nom, 382, 342, 17, DOUX, 'center', 700, 220);
    // Parcours
    const duels = Object.values(S.duels).filter(Boolean).length;
    [
      ['Record', `Portail ${Math.max(S.meilleur, S.portail)}`], ['Compagnons', `${nbOmbres()} / ${ESPECES.length}`],
      ['Monstres vaincus', court(S.tues)], ['Armes', `${Object.keys(S.armes).length} / ${ARMES.length}`],
      ['Éveils', String(S.eveils)], ['La Tour', `Étage ${S.tour}`],
      ['Duels gagnés', `${duels} / 6`], [S.depuis ? `Temps de jeu depuis le ${new Date(S.depuis).getDate()}/${new Date(S.depuis).getMonth() + 1}` : 'Temps de jeu', duree(S.joue)],
    ].forEach(([n, v], i) => {
      const x = 50 + (i % 2) * 224;
      const y = 460 + Math.floor(i / 2) * 74;
      cadre(x, y, 216, 66, '#0b0814a0', null, 10);
      txt(n, x + 14, y + 20, 15, DOUX, 'left', 700, 190);
      txt(v, x + 14, y + 45, 24, '#ffffff', 'left', 900, 190);
    });
  }
  return { journee, moment, note, ecris: ecrit, ecran, pages, dernier, carte, titres, titre, titreSuivant, rang };
}
