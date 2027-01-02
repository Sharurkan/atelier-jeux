// Le Roi des ombres : idle façon anime. Lancement du jeu. Règles dans logique.js, contenu dans donnees.js. Où se trouve quoi : voir DESIGN.md.
import '@kit/ui.css';
import './style.css';
import { params, startGame } from '@kit/index.js';
import { roiPret } from './roi.js';
import { objetsPrets } from './objets.js';
import { bossPrets } from './boss.js';
import { decorPret, visage } from './decor.js';
import { MONDES } from './donnees.js';
import { oublis, tr, anglais } from './anglais.js';
import meta from './game.json';
import { M, S, game, LOOK, R, chiffres, anim, sauver, ui } from './etat.js';
import { fenetres } from './effets.js';
import { veille } from './reglages.js';
import { nbPrets } from './navigation.js';
import { place, mieux, compteur } from './suivi.js';
import { boutons } from './boutons.js';
import { endormi, serie } from './commandes.js';
import { update } from './action.js';
import { tour } from './scene.js';
import { spectacle } from './mise-en-scene.js';
import { render } from './image.js';
import { raccourcis } from './raccourcis.js';
import { creeLieux, hall, salle_, journal, cartes } from './lieux.js';
import { commencer } from './accueil.js';
import { joues } from './sons.js';
import { creerReprise } from './reprise.js';

// Installé seul, sans passer par la galerie : la copie hors ligne se prépare ici aussi.
if ('serviceWorker' in navigator && !import.meta.env.DEV) navigator.serviceWorker.register('../../sw.js').catch(() => {});
creeLieux();
await Promise.all([roiPret, objetsPrets, bossPrets, decorPret(M.monde(params.num('portail', S.portail)).fond), decorPret(tour() || params.num('monte', 0) ? 'tour' : params.get('duel') ? MONDES[M.gardiens.indexOf(params.get('duel'))].fond : params.num('siege', 0) ? MONDES[M.siege(params.num('siege', 1)).monde].fond : MONDES[3].fond)]); // les vignettes sont mises en cache : il faut les images avant
if (params.test && params.get('montre') === 'guilde') await hall.precharge();
if (params.test && params.get('palais')) await salle_.precharge(true); // tout le palais, pour les captures
const loop = startGame({
  update,
  render,
  state: () => ({
    sons: joues.slice(-40), mode: game.mode, look: LOOK.key, phase: R.phase, portail: S.portail, vague: R.vague, niv: S.niv, or: Math.round(S.or), vie: Math.round(R.vie),
    puissance: M.puissance(), arme: S.arme, armes: Object.keys(S.armes).length, tenue: S.tenue, bonus: S.bonus, tenues: S.tenues.length, equipe: S.equipe, ombres: Object.keys(S.ombres).length,
    jour: S.jour && { ...S.jour, or: Math.round(S.jour.or), joue: Math.round(S.jour.joue) }, hier: S.hier, or0: S.or,
    moment: journal.moment.conseil(), vie: S.vie, reserve: S.reglages.reserve, orJuste: S.or, cote: S.cote,
    faveur2: S.faveur2, ciel: S.ciel, armeReserve: M.reserve(), scenes: S.scenes, faveur: S.faveur, voeu: S.voeu, renait: S.renait, bute: S.bute, absent: game.absent ? { vu: !!game.absent.vu, cadeau: game.absent.cadeau ?? null } : null,
    plan: S.plan, visage: visage(), eclats: S.eclats, talents: S.talents,
    verrou: game.verrou ? game.verrou.k : null, spectacle: !!game.spectacle,
    force: S.force, serie: serie.n, trone: S.palais.trone ?? null,
    chasse: S.chasse && { id: S.chasse.id, de: S.chasse.de }, cherche: game.cherche ?? null, amesVues: S.amesVues, vus: S.vus,
    oublis: [...oublis], recit: game.recit?.p ?? null, aide: game.aide ?? null, tiroir: !!game.tiroir, journal: S.journal.length, titre: journal.titre(), tri: S.reglages.tri, parole: game.parole?.s ?? null, neufs: S.neufs, libres: place.libres, mieux: [mieux.arme, mieux.equipe, mieux.tenue], chiffres: chiffres.liste.filter((t) => t.v > 0).map((t) => t.s), degats: S.reglages.degats || 0, benie: S.benie, missions: S.missions.map((q) => (q ? q.ids : null)), rugit: cartes.rugit(), source: game.source, autre: game.autre, rang: anim.rang, rentrees: place.rentrees, triArme: S.reglages.triArme || 0, nomTech: anim.nomTech, cligne: cartes.cligne(), rideau: anim.rideau, onglet: game.onglet, spectacle: spectacle(), favoris: S.favoris, fenetres: fenetres.map((f) => f.texte), eco: endormi(), prets: nbPrets(), cadres: boutons.map((q) => [q.id, q.x, q.y, q.w, q.h, q.genre]), boutons: Object.fromEntries(boutons.map((q) => [q.id, [q.x + q.w / 2, q.y + q.h / 2]])), essence: S.essence, ames: S.ames.length, charge: +R.charge.toFixed(2), niveaux: Object.fromEntries(Object.entries(S.ombres).map(([k, o]) => [k, o.niv])), places: M.places(), onglet: game.onglet, curseur: game.curseur, stats: game.stats, ecran: game.ecran, piege: R.piege && { k: R.piege.k, tapes: R.piege.tapes }, rencontre: R.rencontre?.type ?? null, rouge: R.rouge, palais: { ...S.palais, etape: M.palais.etape(), poses: M.palais.poses(), cam: Math.round(salle_.B.cam), decore: salle_.B.decore, choisi: salle_.B.choisi, cadeaux: salle_.cadeaux() }, meteo: M.meteo()?.k ?? null, duels: S.duels, duel: R.duel && { id: R.duel.id, rang: R.duel.rang, phase: R.duel.phase, vie: +R.duel.vie.toFixed(2), coeurs: R.duel.coeurs, voie: R.duel.voie, k: R.duel.coup.k, t: +R.duel.coup.t.toFixed(3) }, duelRes: game.duelRes ?? null, siege: R.siege && { n: R.siege.n, phase: R.siege.phase, vague: R.siege.vague, vie: +(R.siege.vie / R.siege.max).toFixed(2), charge: +R.siege.charge.toFixed(2), piege: R.siege.piege?.k ?? null }, sieges: S.sieges, siegeRes: game.siegeRes ?? null, tour: S.tour, etage: tour()?.etage ?? null, malediction: M.malediction()?.k ?? null, corrompues: Object.keys(S.ombres).filter((i) => S.ombres[i].corrompue), missions: S.missions, equipes: S.equipes, special: R.ennemi?.special ?? null, eveil: game.eveil, reveil: !!game.reveil, eveils: S.eveils, explore: S.explore, vitesse: M.vitesse(), reglages: S.reglages, guilde: { ...S.guilde, niveau: M.guilde.niveau(), sel: hall.B.sel }, quetes: S.quetes, donjons: S.donjon, donjon: R.donjon && { diff: R.donjon.diff, salle: R.donjon.salle, phase: R.donjon.phase, cartes: R.donjon.cartes, portes: R.donjon.portes, pouvoirs: R.donjon.pouvoirs, gagne: R.donjon.res?.gagne ?? null, vie: +(R.vie / M.vieMax()).toFixed(3) }, veille: veille.actif(),  eclats: S.eclats, talents: S.talents, crit: +M.crit().toFixed(3), dps: Math.round(compteur.total), force: S.force,
    ennemi: R.ennemi && { id: R.ennemi.id, vie: Math.round(R.ennemi.vie), boss: !!R.ennemi.boss }, vieE: R.ennemi?.boss && R.phase === 'combat' ? anim.vieE : null, choix: R.choix && { id: R.choix.id, essais: R.choix.essais },
  }),
  onPause(p) {
    if (game.mode !== 'play') return;
    loop.pause(p);
    sauver();
    if (p) ui.show({ title: tr('Pause'), button: tr('Reprendre'), onClick: () => { loop.pause(false); ui.hide(); } });
    else ui.hide();
  },
});

if (params.test) await raccourcis();
if (params.test && params.get('langue')) S.reglages.langue = params.get('langue');
anglais(S.reglages.langue === 'en');
document.title = tr(meta.title);
ui.show({
  title: tr(meta.title),
  text: tr('Ton héros se bat tout seul.\nRends-le plus fort, trouve ses armes\net apprivoise les monstres que tu vaincs.'),
  button: tr(S.tues ? 'Reprendre' : 'Commencer'),
  onClick: commencer,
});
if (params.test && params.get('screen') !== 'title') commencer();
if (!params.test) {
  const reprise = creerReprise(() => game.mode === 'play');
  if (reprise.coupure() && S.tues) commencer();
  reprise.note();
  setInterval(reprise.note, 5000);
}
// L'écran de chargement (index.html) s'efface quand tout est prêt.
const chargement = document.getElementById('charge');
if (chargement) { chargement.classList.add('fini'); setTimeout(() => chargement.remove(), 450); }
