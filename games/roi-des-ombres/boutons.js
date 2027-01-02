// La liste des boutons de chaque écran, refaite à chaque pas. Le dessin des boutons est dans panneau.js.
import { input, store } from '@kit/index.js';
import { son } from './sons.js';
import { VOIES, ARMES, ESP, ESPECES, LIEUX, DUREES, TENUES, TALENTS } from './donnees.js';
import { TUNING as REGLES } from './logique.js';
import { AIDES } from './aide.js';
import { precharge } from './decor.js';
import { game, R, anim, TUNING, S, W, H, A, M, PAL, sauver } from './etat.js';
import { systeme, annonce } from './effets.js';
import { emet, guide, PAGES, vu, CASES, GARDES, RENCONTRES, aRepondre, AUTOS, PAR_RANG, autoDe, aChoisir, bascule, LOTS, choisitLot, lotSuivant } from './reglages.js';
import { ouvreEcran, tri, ouvreEveil, MENU, DEMI, nbPrets, recupere, compare, trouve, vise, nbMarques, toutVu, nbVides, toutEnvoyer, propose, change, ouvreStats, eveilVisible, version, triArme, LIGNES, TRIS_ARMES, armesRangees, rangees, missionPrete } from './navigation.js';
import { auRepos, utile, menuAttend, place, mieux } from './suivi.js';
import { compareTenue, meilleure, comparePuissance } from './comparaisons.js';
import { memeEquipe, tiroir, lanceSpectacle } from './commandes.js';
import { tour } from './scene.js';
import { NOM_COURT } from './panneau.js';
import { SOURCES } from './ecrans.js';
import { placeTalent } from './eveil.js';
import { spectacle } from './mise-en-scene.js';
import { conseil } from './accueil.js';
import { salle_, cartes, journal, vitrines, tableaux, descente, hall, arene, bataille } from './lieux.js';
import { verrouille } from './verrou.js';
import { boutonsRenait } from './faveurs.js';

export let boutons = [];
const aide = () => { game.aide = game.eveil === 'plan' ? 'plan' : game.eveil ? 'eveil' : game.ecran; son('clic'); };
export function b(id, x, y, w, h, agir, plus) { boutons.push({ id, x, y, w, h, agir, ...plus }); }

export const lanceTech = () => { if (R.charge >= 1 && R.phase === 'combat' && !anim.cine) { anim.cine = TUNING.cine; son('techCharge'); } else emet('refus'); };

/** Monte dans la Tour. Une rencontre ou une âme attend derrière l'écran : on la laisse finir, puis on monte (voir action.js). */
export function grimpe() {
  if (M.occupe()) { ouvreEcran(null); game.versTour = true; annonce('Vers la Tour', 'DÈS QUE C’EST FINI ICI', PAL.secondary, 1.6); return son('clic'); }
  A.monte();
  if (tour()) ouvreEcran(null);
}
// Ombre montrée dans la fiche : la dernière touchée, sinon la première de l'équipe.
export const ombreVue = () => (game.ombre && S.ombres[game.ombre] ? game.ombre : S.equipe[0] ?? Object.keys(S.ombres)[0]);

const ongletsAuto = () => [['ames', 'Liens'], ['achats', 'Achats'], ['rencontres', 'Rencontres']].forEach(([id, texte], i) => b(`va${id}`, 24 + i * 167, 18, 158, 50, () => { ouvreEcran(id); son('clic'); }, { genre: 'lot', texte, on: game.ecran === id }));
export function listeBoutons() {
  boutons = [];
  if (game.onglet !== 2) tri.cle = '';
  if (game.absent?.cadeau && !game.absent.vu) return b('ok', 62, 800, 416, 70, () => { game.absent.vu = true; game.absent.t = 0; son('tresor'); listeBoutons(); }, { genre: 'plein', texte: 'Merci !', coul: '#7a3dff', taille: 26 });
  if (game.absent) {
    const c = game.absent.conseil ??= conseil();
    b('ok', 62, 748, 416, 58, () => { game.absent = null; son('piece'); }, { genre: 'fin', texte: 'Continuer' });
    b('conseil', 62, 656, 416, 76, () => { game.absent = null; son('piece'); c.agir(); }, { genre: 'plein', texte: c.texte, coul: '#2f8f5b', taille: 25 });
    return;
  }
  if (game.tenue) return b('ok', 0, 0, W, H, () => { if (game.tenue.t > 0.8) game.tenue = null; }, { genre: 'rien' });
  if (game.reveil) return b('ok', 0, 0, W, H, () => { if (game.reveil.t > 1.2) { game.reveil = null; ouvreEveil('renait'); son('clic'); } }, { genre: 'rien' });
  if (game.recit) return b('ok', 0, 0, W, H, () => { if (game.recit.t > 0.5) game.recit.t = Math.max(game.recit.t, game.recit.fin - 0.3); }, { genre: 'rien' });
  if (game.aide) b('cherche', 36, 646, 468, 60, guide, { genre: 'plein', texte: 'Chercher dans l’aide', taille: 23 });
  if (game.aide) return b('ok', 0, 0, W, H, () => { game.aide = null; son('clic'); }, { genre: 'rien' });
  if (game.eveil === 'confirme') {
    b('non', 44, 806, 216, 64, () => { ouvreEveil('arbre'); son('clic'); }, { genre: 'fin', texte: 'Pas encore' });
    b('oui', 280, 806, 216, 64, () => A.eveille(), { genre: 'plein', texte: 'M’éveiller', coul: '#c9402a' });
    if (S.meilleur >= M.seuilCouronne() * 0.7) b('couronne', 44, 882, 452, 54, () => { ouvreEveil('couronne'); son('clic'); }, { genre: M.couronnable() ? 'plein' : 'contour', texte: M.couronnable() ? 'Le Couronnement est prêt' : 'Voir le Couronnement', coul: '#b07a12', taille: 22 });
    return;
  }
  if (game.eveil === 'couronne') {
    const pret = M.couronnable();
    b('non', 44, 850, pret ? 216 : 452, 64, () => { game.sacre = false; ouvreEveil('confirme'); son('clic'); }, { genre: 'fin', texte: pret ? 'Pas encore' : 'Retour' });
    if (pret) b('couronner', 280, 850, 216, 64, () => { if (!game.sacre) { game.sacre = true; son('clic'); return; } game.sacre = false; A.couronne(); }, { genre: 'plein', texte: game.sacre ? 'Touche encore' : 'Me couronner', coul: '#b07a12', taille: 23 });
    return;
  }
  if (game.eveil === 'renait') return boutonsRenait(b);
  if (game.eveil === 'plan') {
    const ok = (f) => () => { f(); son('clic'); sauver(); };
    b('planon', 366, 26, 150, 50, ok(A.plan.active), { genre: 'plein', texte: S.plan.on ? 'Actif' : 'Arrêté', coul: S.plan.on ? '#2f8f5b' : '#4a4668', taille: 21 });
    const { VUES } = A.plan;
    const pages = Math.max(1, Math.ceil(S.plan.l.length / VUES));
    game.pagePlan = Math.min(game.pagePlan ?? 0, pages - 1); // la liste raccourcit toute seule
    const de = game.pagePlan * VUES;
    S.plan.l.slice(de, de + VUES).forEach((e, k) => {
      const i = de + k;
      const y = 158 + k * 68;
      if (i) b(`monte${i}`, 330, y + 7, 54, 46, ok(() => A.plan.monte(i)), { genre: 'lot', texte: '↑' });
      b(`moinsp${i}`, 392, y + 7, 54, 46, ok(() => A.plan.regle(i, -1)), { genre: 'lot', texte: '−' });
      if (e.r < TALENTS[e.id].max) b(`plusp${i}`, 454, y + 7, 54, 46, ok(() => A.plan.regle(i, 1)), { genre: 'lot', texte: '+' });
    });
    b('conseille', 24, 790, 492, 56, ok(() => { game.pagePlan = 0; A.plan.conseille(); }), { genre: 'plein', texte: S.plan.l.length ? 'Remplacer par le plan conseillé' : 'Plan conseillé', taille: 21 });
    if (pages > 1) {
      const va = (d) => () => { game.pagePlan = (game.pagePlan + d + pages) % pages; son('clic'); };
      b('planavant', 24, 868, 76, 60, va(-1), { genre: 'contour', texte: '‹', taille: 32 });
      b('planapres', 368, 868, 76, 60, va(1), { genre: 'contour', texte: '›', taille: 32 });
    }
    b('fermer', pages > 1 ? 112 : 24, 868, pages > 1 ? 244 : 420, 60, () => { ouvreEveil('arbre'); son('clic'); }, { genre: 'fin', texte: 'Retour' });
    b('aide', 456, 868, 60, 60, aide, { genre: 'fin', texte: '?', taille: 30 });
    return;
  }
  if (game.eveil) {
    if (S.eveils) b('renait', 160, 24, 106, 46, () => { ouvreEveil('renait'); son('clic'); }, { genre: 'contour', texte: 'Faveur', taille: 20, point: !!S.renait });
    b('plan', 276, 24, 112, 46, () => { game.pagePlan = 0; ouvreEveil('plan'); son('clic'); }, { genre: 'contour', texte: 'Mon plan', taille: 20, vert: S.plan.on });
    if (A.plan.prevu(game.talent) < TALENTS[game.talent].max) b('auplan', 350, 786, 152, 48, () => { const av = JSON.stringify(S.plan.l); A.plan.ajoute(game.talent); if (av !== JSON.stringify(S.plan.l)) { son('valide'); sauver(); } }, { genre: 'lot', texte: `Au plan : rang ${A.plan.prevu(game.talent) + 1}` });
    VOIES.forEach((v, j) => b(`voie${j}`, 20 + j * 101, 104, 96, 46, () => { game.voie = j; game.talent = v.talents[0].id; son('clic'); }, { genre: 'voie', v, j }));
    for (const t of VOIES[game.voie].talents) { const [x, y, w] = placeTalent(t); b(t.id, x, y, w, 84, () => { game.talent = t.id; son('clic'); }, { genre: 'talent', t }); }
    const c = M.prixTalent(game.talent);
    if (!M.ouvert(game.talent)) { const id = TALENTS[game.talent].avant; b('avant', 350, 690, 152, 56, () => { game.talent = id; son('clic'); }, { genre: 'plein', texte: `Voir ${TALENTS[id].nom}`, coul: '#7a3dff', taille: 19 }); }
    else if (c !== null) b('apprend', 350, 690, 152, 56, () => A.apprend(game.talent), { genre: 'plein', texte: `Apprendre · ${c}`, coul: M.ouvert(game.talent) && S.eclats >= c ? '#2f8f5b' : PAL.muted, taille: 19 });
    b('fermer', 24, 868, 156, 60, () => { ouvreEveil(null); son('clic'); }, { genre: 'fin', texte: 'Fermer' });
    const n = M.eclats();
    b('aide', 456, 868, 60, 60, aide, { genre: 'fin', texte: '?', taille: 30 });
    b('eveiller', 192, 868, 252, 60, () => { if (n) { ouvreEveil('confirme'); son('clic'); } else emet('refus'); }, { genre: 'plein', texte: n ? `S’éveiller : +${n} éclat${n > 1 ? 's' : ''}` : `S’éveiller : portail ${REGLES.eveil.portail}`, coul: n ? '#c9402a' : PAL.muted, taille: 20 });
    return;
  }
  if (game.ecran) {
    if (game.ecran === 'palais') { salle_.boutons(b, () => { ouvreEcran(null); son('clic'); }); if (!salle_.B.decore) b('aide', 456, 858, 60, 68, aide, { genre: 'fin', texte: '?', taille: 30 }); return; }
    if (game.butinCoffre) { b('ok', 0, 0, W, H, () => { if (game.butinCoffre.t > 0.9) { game.butinCoffre = null; son('clic'); } }, { genre: 'rien' }); return; }
    const avant = game.ecran === 'confort' ? 'reglages' : game.ecran === 'comparer' ? 'fiche' : game.ecran === 'trouver' || game.ecran === 'arme' ? game.albumAvant : game.ecran === 'jour' ? 'journal' : game.ecran === 'horizon' ? 'carte' : game.ecran === 'fresque' ? 'album' : game.ecran === 'fiche' && game.album ? (game.album === true ? 'album' : game.album) : null;
    b('fermer', 24, 868, AIDES[game.ecran] ? 420 : game.ecran === 'fresque' ? 240 : 492, 60, () => { const al = game.ecran === 'comparer' && game.albumAvant; ouvreEcran(avant); if (al) game.album = al; son('clic'); }, { genre: 'fin', texte: avant ? 'Retour' : 'Fermer' });
    if (AIDES[game.ecran]) b('aide', 456, 868, 60, 60, aide, { genre: 'fin', texte: '?', taille: 30 });
    if (game.ecran === 'reglages') b('verrou', 306, 30, 210, 50, verrouille, { genre: 'plein', texte: 'Verrouiller', taille: 21 });
    if (PAGES[game.ecran]) PAGES[game.ecran].forEach((q, i, l) => b(q.id, 24, 96 + i * (l.length > 7 ? 84 : 94), 492, l.length > 7 ? 76 : 84, q.agir, { genre: 'reglage', q }));
    if (game.ecran === 'reglages') {
      b('cherche', 24, 782, 240, 56, guide, { genre: 'plein', texte: 'Chercher dans l’aide', taille: 20 });
      b('atelier', 276, 782, 240, 56, () => { sauver(); location.href = '../../'; }, { genre: 'fin', texte: 'Retour à l’atelier', taille: 20 });
    }
    else if (game.ecran === 'menu') {
      const l = MENU.filter((q) => q.ouvert());
      const lieux = l.filter((q) => !DEMI.includes(q.id));
      const va = (q, x, y, w) => b(q.id, x, y, w, 67, () => { ouvreEcran(q.id); son('clic'); }, { genre: 'lieu', q });
      lieux.forEach((q, i) => va(q, 24, 90 + i * 74, 492));
      l.filter((q) => DEMI.includes(q.id)).forEach((q, i) => va(q, 24 + (i % 2) * 250, 90 + (lieux.length + (i >> 1)) * 74, 242));
      const n = nbPrets();
      const k = nbMarques();
      if (k) b('toutvu', 306, 28, 210, 46, toutVu, { genre: 'contour', texte: `Tout marquer vu (${k})`, taille: 18 });
      if (M.quetes.ouvertes()) b('tout', 24, 768, 492, 72, () => (n ? recupere() : emet('refus')), { genre: 'plein', texte: n ? `Tout récupérer (${n})` : 'Rien à récupérer', coul: n ? '#2f8f5b' : PAL.muted, taille: 25 });
    } else if (game.ecran === 'recu') { /* seulement « Fermer » */ }
    else if (game.ecran === 'fiche') {
      b('favorite', 182, 762, 176, 40, () => { A.favorite(ombreVue()); son('valide'); sauver(); }, { genre: 'coeur' });
      const l = cartes.suite();
      if (l.length > 1) b('comparer', 182, 806, 176, 40, () => compare(ombreVue()), { genre: 'contour', texte: 'Comparer', taille: 18 });
      const va = (d) => () => { game.ombre = l[(l.indexOf(ombreVue()) + d + l.length) % l.length]; son('clic'); };
      if (l.length > 1) { b('avant', 24, 768, 150, 72, va(-1), { genre: 'fleche', s: -1 }); b('apres', 366, 768, 150, 72, va(1), { genre: 'fleche', s: 1 }); }
    } else if (game.ecran === 'album') {
      b('fresque', 150, 712, 240, 48, () => { game.pantheon = game.page === 3; ouvreEcran('fresque'); son('clic'); }, { genre: 'plein', texte: 'Voir la fresque', taille: 21 });
      cartes.page(game.page).forEach((e, i) => { const [x, y] = cartes.place(i); b(`m${e.id}`, x, y, cartes.MW, cartes.MH, () => { if (!S.ombres[e.id]) return trouve(e.id, 'album'); game.ombre = e.id; ouvreEcran('fiche'); game.album = true; son('clic'); }, { genre: 'rien' }); });
      const va = (d) => () => { game.page = (game.page + d + 4) % 4; son('clic'); };
      b('avant', 24, 768, 150, 72, va(-1), { genre: 'fleche', s: -1 }); b('apres', 366, 768, 150, 72, va(1), { genre: 'fleche', s: 1 });
    } else if (game.ecran === 'jour') { /* seulement « Retour » */
    } else if (game.ecran === 'journal') {
      b('jour', 326, 26, 190, 48, () => { ouvreEcran('jour'); son('clic'); }, { genre: 'plein', texte: 'Ma journée', taille: 21 });
      const n = journal.pages();
      const va = (d) => () => { game.feuille = (game.feuille + d + n) % n; son('clic'); };
      if (n > 1) { b('avant', 24, 768, 150, 72, va(-1), { genre: 'fleche', s: -1 }); b('apres', 366, 768, 150, 72, va(1), { genre: 'fleche', s: 1 }); }
    } else if (game.ecran === 'mur') {
      ARMES.forEach((a, i) => { const [x, y] = vitrines.casier(i); b(`w${a.id}`, x, y, vitrines.CW, vitrines.CH - 6, () => { if (!S.armes[a.id]) return vise(a.id, 'mur'); vu(`a:${a.id}`); game.arme = a.id; son('clic'); }, { genre: 'rien' }); });
      if (S.arme !== game.arme) b('equipe', 372, 768, 140, 56, () => { A.equipe(game.arme); }, { genre: 'plein', texte: 'Équiper' });
    } else if (game.ecran === 'comparer') {
      const l = cartes.suite();
      const va = (k) => () => { const n = l.filter((id) => id !== (k === 'ombre' ? game.autre : ombreVue())); const la = k === 'ombre' ? ombreVue() : game.autre; game[k] = n[(n.indexOf(la) + 1) % n.length]; son('clic'); };
      const vr = (k) => () => { const n = l.filter((id) => id !== (k === 'ombre' ? game.autre : ombreVue())); const la = k === 'ombre' ? ombreVue() : game.autre; game[k] = n[(n.indexOf(la) - 1 + n.length) % n.length]; son('clic'); };
      if (l.length > 2) { b('g1', 20, 374, 118, 50, vr('ombre'), { genre: 'fleche', s: -1 }); b('g2', 144, 374, 118, 50, va('ombre'), { genre: 'fleche', s: 1 }); b('d1', 278, 374, 118, 50, vr('autre'), { genre: 'fleche', s: -1 }); b('d2', 402, 374, 118, 50, va('autre'), { genre: 'fleche', s: 1 }); }
      const [x, y] = [ombreVue(), game.autre];
      const dehors = S.equipe.includes(x) ? x : y; const dedans = dehors === x ? y : x;
      if (S.equipe.includes(dehors) && auRepos(dedans)) b('echange', 20, 776, 500, 66, () => { A.ombre(dehors); A.ombre(dedans); son('valide'); sauver(); }, { genre: 'plein', texte: `Sortir ${NOM_COURT[dedans] ?? ESP[dedans].nom} à la place`, coul: '#2f8f5b', taille: 23 });
    } else if (game.ecran === 'trouver') {
      const e = M.chasse.etat(game.cherche);
      if (e === 'ok') b('yaller', 24, 760, 492, 80, () => { const id = game.cherche; ouvreEcran(null); A.chasse(id); }, { genre: 'plein', texte: 'Y aller maintenant', coul: '#2f8f5b', taille: 28 });
      else if (e === 'reserve') b('yaller', 24, 760, 492, 80, () => { ouvreEcran(null); game.onglet = 2; son('clic'); }, { genre: 'plein', texte: 'Voir mes compagnons', taille: 26 });
    } else if (game.ecran === 'fresque') {
      b('pantheon', 276, 868, 240, 60, () => { game.pantheon = !game.pantheon; son('clic'); }, { genre: 'plein', texte: game.pantheon ? 'Ma troupe' : 'Le Panthéon', taille: 23 });
      b('toile', 0, 104, W, 740, () => { const id = tableaux.sous(input.pointer.x, input.pointer.y, game.pantheon); if (!id) return; if (!S.ombres[id]) return trouve(id, 'fresque'); game.ombre = id; ouvreEcran('fiche'); game.album = 'fresque'; son('clic'); }, { genre: 'rien' });
    } else if (game.ecran === 'chasseur') {
      if (journal.titres().length > 1) b('titre', 282, 372, 200, 52, () => { journal.titreSuivant(); son('clic'); sauver(); }, { genre: 'contour', texte: 'Changer de titre', taille: 19 });
    } else if (game.ecran === 'heros') {
      compareTenue();
      const l = S.tenues;
      const va = (d) => () => { game.pose = l[(Math.max(0, l.indexOf(game.pose)) + d + l.length) % l.length]; son('clic'); };
      if (l.length > 1) { b('avant', 24, 784, 74, 68, va(-1), { genre: 'fleche', s: -1 }); b('apres', 442, 784, 74, 68, va(1), { genre: 'fleche', s: 1 }); }
      const on = game.pose === S.tenue;
      const pris = game.pose === S.bonus;
      b('porter', 106, 784, 160, 68, () => { if (!on) { A.habille(game.pose); sauver(); } }, { genre: 'plein', texte: on ? 'Tenue portée' : 'La porter', coul: on ? PAL.muted : PAL.primary, taille: 20 });
      b('garder', 274, 784, 160, 68, () => { if (!pris) { A.garde(game.pose); sauver(); } }, { genre: 'plein', texte: pris ? 'Bonus gardé' : 'Prendre son bonus', coul: pris ? PAL.muted : '#2f8f5b', taille: pris ? 20 : 17 });
    } else if (game.ecran === 'carte') b('horizon', 330, 18, 186, 48, () => { ouvreEcran('horizon'); son('clic'); }, { genre: 'plein', texte: 'Ce qui t’attend', taille: 20 });
    else if (game.ecran === 'donjon') descente.boutonsEntree(b);
    else if (game.ecran === 'guilde') hall.boutons(b);
    else if (game.ecran === 'quetes') {
      S.quetes.liste.forEach((q, i) => {
        const y = 156 + i * 136;
        if (M.quetes.finie(q)) { if (!q.prise) b(`q${i}`, 356, y + 68, 144, 44, () => A.prendQuete(i), { genre: 'plein', texte: 'Prendre', coul: '#2f8f5b' }); }
        else if (!S.quetes.change) b(`c${i}`, 356, y + 70, 144, 40, () => A.changeQuete(i), { genre: 'fin', texte: 'Changer', taille: 17 });
      });
      const n = S.quetes.prets;
      b('coffre', 176, 770, 324, 64, () => A.ouvreCoffre(), { genre: 'plein', texte: n > 1 ? `Ouvrir (${n} coffres)` : 'Ouvrir le coffre', coul: n ? (M.quetes.dore() ? '#b8801a' : '#2f8f5b') : PAL.muted, taille: 23 });
    } else if (game.ecran === 'achats') {
      ongletsAuto();
      CASES.forEach(([k, q], i) => b(`auto${k}`, 24, 136 + i * 86, 492, 80, q.agir, { genre: 'reglage', q }));
      GARDES.forEach((texte, i) => { const v = REGLES.achat.gardes[i]; b(`garde${i}`, 24 + i * 167, 634, 158, 46, () => { A.regleGarde(v); son('clic'); sauver(); }, { genre: 'lot', texte, on: S.reglages.garde === v }); });
      [['moins', 24, 62, '−', -1], ['plus', 286, 62, '+', 1], ['tout', 356, 160, 'Tout mon or', 0]].forEach(([id, x, w, texte, sens]) => b(`reserve${id}`, x, 772, w, 50, () => { A.regleReserve(sens); son('clic'); sauver(); }, { genre: 'lot', texte, on: false }));
    } else if (game.ecran === 'rencontres') {
      ongletsAuto();
      RENCONTRES.forEach(([k, , , l], i) => { const w = (500 - 8 * l.length) / l.length; l.forEach(([v, texte], j) => b(`${k}${j}`, 24 + j * (w + 8), 246 + i * 170, w, 56, () => { A.regleRencontre(k, v); son('clic'); sauver(); }, { genre: 'lot', texte, on: (S.reglages.rencontres[k] ?? null) === v })); });
    } else if (game.ecran === 'ames') {
      ongletsAuto();
      AUTOS.forEach(([v, nom, coul], i) => b(`tout${i}`, 108 + i * 138, 126, 132, 42, () => { for (const e of ESPECES) A.regleAme(e.id, v); son('clic'); sauver(); }, { genre: 'plein', texte: nom, coul, taille: 19 }));
      PAR_RANG.forEach((e, i) => b(`a${e.id}`, 24 + (i % 2) * 250, 182 + Math.floor(i / 2) * 75, 242, 69, () => { A.regleAme(e.id, AUTOS[(AUTOS.indexOf(autoDe(e.id)) + 1) % 3][0]); son('clic'); sauver(); }, { genre: 'auto', e }));
    } else if (game.ecran === 'tour') {
      for (let i = 0; i < 4; i++) b(`e${i}`, 206 + i * 79, 588, 73, 42, () => { if (S.equipes[i]) { A.rappelle(i); sauver(); } else { ouvreEcran('equipes'); son('clic'); } }, { genre: 'equipe', i });
      precharge('tour');
      if (S.tour < REGLES.tour.etages) b('monte', 206, 782, 310, 70, grimpe, { genre: 'plein', texte: `Monter à l’étage ${S.tour + 1}`, coul: '#2f8f5b', taille: 23 });
    } else if (game.ecran === 'duel') {
      arene.boutons(b, game.duelRes, () => { game.duelRes = null; }, (id, rang) => { A.duel(id, rang); if (R.duel) ouvreEcran(null); });
    } else if (game.ecran === 'siege') {
      if (M.siegeOuvert()) b('livrer', 24, 776, 492, 78, () => { const res = game.siegeRes; if (res?.gagne) { game.siegeRes = null; son('clic'); return; } A.siege(); if (R.siege) ouvreEcran(null); }, { genre: 'plein', texte: game.siegeRes ? (game.siegeRes.gagne ? 'Voir le siège suivant' : 'Retenter') : 'Livrer bataille', coul: '#c9402a', taille: 28 });
    } else if (game.ecran === 'equipes') {
      for (let i = 0; i < 4; i++) {
        const y = 126 + i * 116;
        b(`sauve${i}`, 262, y + 8, 116, 40, () => A.enregistre(i), { genre: 'fin', texte: 'Enregistrer', taille: 17 });
        if (S.equipes[i]) b(`rappel${i}`, 388, y + 8, 116, 40, () => { A.rappelle(i); sauver(); }, { genre: 'plein', texte: memeEquipe(i) ? 'Sortie' : 'Sortir', coul: memeEquipe(i) ? PAL.muted : PAL.primary, taille: 18 });
      }
    } else if (game.ecran === 'expe') {
      const n = S.missions.filter((m, l) => m && M.reste(l) <= 0).length;
      if (n || (nbVides() && Object.keys(S.ombres).some(auRepos))) b('expetout', M.lieuOuvert(3) ? 232 : 262, 18, M.lieuOuvert(3) ? 210 : 254, 50, toutEnvoyer, { genre: 'plein', texte: n ? (M.lieuOuvert(3) ? 'Tout récupérer' : 'Récupérer et renvoyer') : 'Tout envoyer', coul: '#2f8f5b', taille: 20 });
      if (M.lieuOuvert(3)) b('pageexpe', 450, 18, 66, 50, () => { game.pageExpe = game.pageExpe ? 0 : 1; game.butin = null; son('clic'); }, { genre: 'fleche', s: game.pageExpe ? -1 : 1, point: S.missions.some((m, l) => m && M.reste(l) <= 0 && (l > 2) !== !!game.pageExpe) });
    LIEUX.forEach((_, l) => {
      if ((l > 2) !== !!game.pageExpe || !M.lieuOuvert(l)) return;
      const y = 104 + (l % 3) * 252;
      const m = S.missions[l];
      if (m) {
        if (M.reste(l) <= 0) b(`rentre${l}`, 330, y + 84, 172, 60, () => A.rentre(l), { genre: 'plein', texte: 'Récupérer', coul: '#2f8f5b' });
        else b(`rappelle${l}`, 330, y + 90, 172, 48, () => { A.rappel(l); propose(l); }, { genre: 'fin', texte: 'Rappeler', taille: 18 });
        return;
      }
      if (!game.plan[l]) return;
      for (let i = 0; i < 3; i++) b(`p${l}${i}`, 40 + i * 92, y + 78, 84, 72, () => change(l, i), { genre: 'place', l, i });
      DUREES.forEach((h, i) => b(`h${l}${h}`, 330 + i * 59, y + 78, 54, 42, () => { game.plan[l].h = h; son('clic'); }, { genre: 'plein', texte: h < 1 ? '15 min' : `${h} h`, coul: game.plan[l].h === h ? PAL.primary : PAL.muted, taille: h < 1 ? 15 : 18 }));
      const ids = game.plan[l].ids.filter(Boolean);
      b(`part${l}`, 330, y + 130, 172, 52, () => { A.part(l, game.plan[l].h, ids); }, { genre: 'plein', texte: 'Envoyer', coul: ids.length ? '#2f8f5b' : PAL.muted });
    });
    }
    return;
  }
  if (game.stats) {
    if (game.source) return b('ok', 0, 0, W, H, () => { game.source = null; son('clic'); }, { genre: 'rien' });
    SOURCES.forEach((k, i) => { if (k) b(`src${k}`, 36, 158 + i * 75, 468, 69, () => { game.source = k; son('clic'); }, { genre: 'rien' }); });
    return b('ok', 0, 0, W, H, () => { ouvreStats(false); son('clic'); }, { genre: 'rien' });
  }
  if (R.duel) return b('fuite', 386, 918, 130, 34, A.duelQuitte, { genre: 'fin', texte: 'Abandonner', taille: 16 });
  if (R.donjon) { descente.boutons(b, lanceTech); return; }
  if (R.siege) {
    b('assaut', 24, 628, 492, 88, bataille.lance, { genre: 'assaut' });
    b('retraite', 150, 884, 240, 50, A.siegeQuitte, { genre: 'fin', texte: 'Battre en retraite', taille: 18 });
    return;
  }
  if (aRepondre()) {
    const q = R.rencontre;
    const passe = (texte) => b('rnon', q.offres ? 150 : 24, q.offres ? 878 : 780, 240, q.offres ? 50 : 76, () => A.repond(-1), { genre: 'fin', texte: `${texte} (${Math.ceil(q.t)})` });
    if (q.offres) q.offres.forEach((x, i) => b(`r${i}`, 20 + i * 169, 676, 162, 190, () => A.repond(i), { genre: 'offre', offre: x }));
    else b('r0', 276, 780, 240, 76, () => A.repond(0), { genre: 'plein', texte: { rouge: 'Entrer', coffre: 'Ouvrir', rival: 'Se battre' }[q.type], coul: '#c9402a', taille: 24 });
    passe({ rouge: 'Contourner', coffre: 'Laisser', rival: 'L’ignorer', marchand: 'Non merci' }[q.type]);
    b('auto', q.offres ? 404 : 150, 878, q.offres ? 112 : 240, 50, () => { ouvreEcran('rencontres'); son('clic'); }, { genre: 'contour', texte: q.offres ? 'Auto' : 'Répondre tout seul' });
    return;
  }
  if (aChoisir()) {
    const a = R.choix;
    if (a.chasse) { b('leve', 150, 676, 240, 176, A.leve, { genre: 'leve', a }); b('range', 150, 906, 240, 46, A.range, { genre: 'fin', texte: `Garder pour plus tard (${Math.ceil(a.t)})` }); return; }
    b('leve', 24, 676, 240, 176, S.ombres[a.id] ? A.nourrit : A.leve, { genre: 'leve', a });
    b('absorbe', 276, 676, 240, 176, A.absorbe, { genre: 'absorbe', a });
    b('tame', 24, 858, 240, 38, () => A.toujours('ame'), { genre: 'contour', texte: 'Toujours prendre' });
    b('tabs', 276, 858, 240, 38, () => A.toujours('absorbe'), { genre: 'contour', texte: 'Toujours libérer' });
    b('range', 150, 906, 240, 46, A.range, { genre: 'fin', texte: `Garder pour plus tard (${Math.ceil(a.t)})` });
    return;
  }
  if (spectacle()) return b('ok', 0, 0, W, H, () => { game.spectacle = 0; son('clic'); }, { genre: 'rien' });
  const pouce = S.reglages.main > 0 && !tour();
  if (pouce) tiroir();
  else {
  if (!tour()) b('stats', 12, 64, 92, 40, () => { ouvreStats(true); son('clic'); }, { genre: 'contour', texte: 'Mes stats' });
  if (eveilVisible() && !tour()) b('eveil', 110, 64, 82, 40, () => { ouvreEveil('arbre'); son('clic'); }, { genre: 'contour', texte: 'Éveil', point: utile });
  if (!tour()) b('reglages', 454, 90, 72, 52, () => { ouvreEcran('reglages'); son('clic'); }, { genre: 'roue' });
  if (M.connu() && !tour()) b('vite', 452, 46, 74, 38, bascule, { genre: 'vite' });
  if (tour()) b('quitte', 12, 64, 80, 40, A.descend, { genre: 'contour', texte: 'Quitter' });
  else if (!R.piege && S.meilleur > 1) b('menu', 12, 112, 92, 46, () => { ouvreEcran('menu'); son('clic'); }, { genre: 'contour', texte: 'Menu', taille: 19, point: menuAttend });
  }
  if (!tour() && !R.piege && !pouce) b('spectacle', S.meilleur > 1 || M.siegeOuvert() ? 110 : 12, 113, 50, 44, lanceSpectacle, { genre: 'oeil' });
  if (version.prete() && !R.piege) b('maj', 366, 150, 160, 44, () => { sauver(); location.reload(); }, { genre: 'plein', texte: 'Mettre à jour', taille: 19 });
  b('compteur', 8, 511, 524, 44, () => { game.compteur = !game.compteur; store.set('compteurTout', game.compteur); son('clic'); }, { genre: 'compteur' });
  b('tech', 386, 560, 142, 52, lanceTech, { genre: 'tech' });
  if (!R.bossOk && !pouce) b('defi', 190, 428 - 330, 160, 40, A.defie, { genre: 'plein', texte: 'Défier le boss', coul: PAL.danger });
  const libre = !anim.rideau && !anim.scene && !anim.leve && !anim.cine; // rien par-dessus une scène
  if (place.rentrees > 0 && libre && !tour() && !R.siege && !R.donjon && !R.piege && R.phase !== 'choix') b('retour', W / 2 - 160, 472, 320, 38, () => { const n = place.rentrees; toutEnvoyer(true); place.rentrees = 0; const l = game.butins; game.butins = []; systeme(l.length > 1 ? `${n} équipes rentrées` : LIEUX[l[0].l].nom, l.length > 1 ? 'TOUT EST RÉCUPÉRÉ, ELLES REPARTENT' : l[0].s, '#8dffb0', 2.8); sauver(); }, { genre: 'retour' });
  else if (place.libres > 0 && libre && !tour() && !R.piege && R.phase !== 'choix') b('place', W / 2 - 132, 474, 264, 36, () => { game.onglet = 2; son('clic'); }, { genre: 'place1' });
  for (let i = 0; i < 4; i++) b(`o${i}`, 8 + i * 131, 894, 131, 58, () => { game.onglet = i; triArme.tour = anim.t; son('clic'); }, { genre: 'onglet', i });
  if (game.onglet === 0) {
    if (S.record > 1) b('ames', 290, 618, 74, 34, () => { ouvreEcran('ames'); son('clic'); }, { genre: 'contour', texte: 'Auto' }); // à côté des achats : la droite de la scène reste aux monstres
    LIGNES.forEach(([k, nom, effet], i) => b(k, 372, 659 + i * 58, 152, 48, () => A.ameliore(k, S.reglages.lot), { genre: 'cout', k, nom, effet, ...M.lot(k), max: S[k] >= REGLES.maxi[k], repete: true }));
    LOTS.forEach(([v, texte], i) => b(`lot${i}`, 372 + i * 52, 618, 48, 34, () => choisitLot(v), { genre: 'lot', texte, on: S.reglages.lot === v }));
  } else if (game.onglet === 1) {
    b('mur', 14, 610, 150, 34, () => { ouvreEcran('mur'); son('clic'); }, { genre: 'contour', texte: 'Mur d’armes', taille: 16 });
    b('triarme', 372, 610, 154, 34, () => { S.reglages.triArme = ((S.reglages.triArme || 0) + 1) % 3; son('clic'); sauver(); }, { genre: 'tri', texte: TRIS_ARMES[S.reglages.triArme || 0] });
    armesRangees().forEach((a, i) => b(a.id, 14 + (i % 8) * 64.4, 648 + Math.floor(i / 8) * 56, 60, 53, () => { if (S.armes[a.id]) { vu(`a:${a.id}`); game.arme = a.id; son('clic'); } else vise(a.id, null); }, { genre: 'arme', arme: a }));
    b('forge', 372, 824, 152, 52, () => A.forge(game.arme, S.reglages.lot), { genre: 'cout', ...M.lotArme(game.arme), repete: true });
    b('lot', 312, 824, 54, 52, lotSuivant, { genre: 'lot', texte: LOTS.find(([v]) => v === S.reglages.lot)[1], on: true });
    if (S.arme !== game.arme) b('equipe', 204, 824, 102, 52, () => A.equipe(game.arme), { genre: 'plein', texte: 'Équiper' });
  } else if (game.onglet === 2) {
    for (const l of rangees()) l.liste.forEach((e, i) => b(e.id, 14 + i * (l.serre ? 64.4 : 85.8), l.y, l.serre ? 62 : 83, l.h, () => { if (!S.ombres[e.id]) return trouve(e.id, null); if (ombreVue() === e.id) ouvreEcran('fiche'); vu(`o:${e.id}`); game.ombre = e.id; son('clic'); }, { genre: 'ombre', e }));
    const id = ombreVue();
    if (id) {
      const mis = M.enMission(id);
      b('fiche', 14, 784, 368, 98, () => { ouvreEcran('fiche'); son('clic'); }, { genre: 'rien' });
      b('sort', 388, 832, 126, 44, () => { vu(`o:${id}`); if (mis) ouvreEcran('expe'); else A.ombre(id); }, { genre: 'plein', texte: mis ? 'En mission' : S.equipe.includes(id) ? 'Ranger' : 'Sortir', coul: mis || S.equipe.includes(id) ? PAL.muted : PAL.primary });
      b('equipes', 14, 612, 73, 33, () => { ouvreEcran('equipes'); son('clic'); }, { genre: 'contour', texte: `Équipe ${S.equipe.length}/${M.places()}`, taille: 15 });
      for (let i = 0; i < 4; i++) b(`e${i}`, 90 + i * 32, 612, 30, 33, () => { if (S.equipes[i]) { A.rappelle(i); sauver(); } else { ouvreEcran('equipes'); son('clic'); } }, { genre: 'equipe', i });
      b('mieux', 219, 612, 72, 33, meilleure, { genre: 'contour', texte: 'Meilleure', taille: 15, vert: mieux.equipe > 0 });
      b('tri', 380, 612, 70, 33, () => { S.reglages.tri = (S.reglages.tri + 1) % 3; son('clic'); sauver(); }, { genre: 'tri' });
      b('expe', 294, 612, 83, 33, () => { ouvreEcran('expe'); son('clic'); }, { genre: 'contour', texte: 'Expéditions', taille: 14, point: missionPrete() });
    }
    if (S.ames.length) b('ames', 453, 612, 73, 33, () => A.sort(0), { genre: 'plein', texte: `Liens : ${S.ames.length}`, taille: 15 });
  } else {
    comparePuissance();
    // deux choix séparés : la tenue qu'on voit, et celle dont on garde le bonus
    ['Tenue portée', 'Bonus gardé'].forEach((texte, k) => b(['voir', 'bonus'][k], 14 + k * 258, 610, 254, 40, () => { game.garde = !!k; son('clic'); }, { genre: game.garde === !!k ? 'plein' : 'contour', texte, taille: 18, coul: k ? '#2f8f5b' : PAL.primary, vert: k > 0 && mieux.tenue }));
    TENUES.forEach((x, i) => b(`t${i}`, 14 + (i % 4) * 129, 655 + Math.floor(i / 4) * 116, 125, 113, () => { vu(`t:${i}`); if (!S.tenues.includes(i)) vise(ARMES.find((a) => a.rang === i).id, null); else if ((game.garde ? S.bonus : S.tenue) === i) { ouvreEcran('heros'); son('clic'); } else if (game.garde) A.garde(i); else A.habille(i); }, { genre: 'tenue', i }));
  }
}
