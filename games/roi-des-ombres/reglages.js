// Les pages de réglages, les choix automatiques et la marque « Nouveau ».
import { isMuted, toggleMute, store } from '@kit/index.js';
import { son } from './sons.js';
import { creerVeille } from './veille.js';
import { anglais, tr } from './anglais.js';
import meta from './game.json';
import { ouvreGuide } from './guide.js';
import { ouvreCoffre } from './coffre.js';
import { ouvreCredits } from './credits.js';
import { neuf, court, TUNING as REGLES, ARME } from './logique.js';
import { ESPECES } from './donnees.js';
import { S, game, M, sauver, CLE, R, A } from './etat.js';
import { EMET } from './effets.js';
import { ouvreEcran } from './navigation.js';
import { revenu } from './suivi.js';
import { journal, bataille, arene, salle_, descente, hall } from './lieux.js';

export const veille = creerVeille(() => S.reglages.ecran && game.mode === 'play');
// Réglages : [clé, nom, explication, valeur, action]
const REGLAGES = [
  { id: 'vite', get nom() { return `Vitesse ×${M.vite()}`; }, aide: () => (S.explore ? `Jusqu’au portail ${S.explore}, déjà exploré` : 'Après un Éveil, sur les portails déjà explorés'), val: () => S.reglages.vite, agir: bascule },
  { id: 'ecran', nom: 'Garder l’écran allumé', aide: () => (veille.possible ? 'Tant que le jeu est ouvert' : 'Pas disponible sur cet appareil'), val: () => S.reglages.ecran && veille.possible, agir: () => { if (!veille.possible) return emet('refus'); S.reglages.ecran = !S.reglages.ecran; veille.maj(); son('clic'); sauver(); } },
  { id: 'eco', nom: 'Économie de batterie', aide: () => 'S’assombrit après une minute sans toucher', val: () => S.reglages.eco, agir: () => { S.reglages.eco = !S.reglages.eco; son('clic'); sauver(); } },
  { id: 'calme', nom: 'Moins d’effets', aide: () => 'Sans flash ni secousse', val: () => S.reglages.calme, agir: () => { S.reglages.calme = !S.reglages.calme; son('clic'); sauver(); } },
  { id: 'son', nom: 'Son', aide: () => 'Bruitages du jeu', val: () => !isMuted(), agir: () => { toggleMute(); son('clic'); } },
  { id: 'symboles', nom: 'Symboles', aide: () => 'Un signe en plus de la couleur', val: () => S.reglages.symboles, agir: () => { S.reglages.symboles = !S.reglages.symboles; son('clic'); sauver(); } },
  { id: 'degats', nom: 'Chiffres de dégâts', aide: () => ['Tous les coups', 'Seulement les critiques et la Technique', 'Aucun chiffre sur les monstres'][S.reglages.degats || 0], mot: () => ['Tous', 'Gros', 'Aucun'][S.reglages.degats || 0], val: () => S.reglages.degats !== 2, agir: () => { S.reglages.degats = ((S.reglages.degats || 0) + 1) % 3; son('clic'); sauver(); } },
  { id: 'main', nom: 'Jeu à une main', aide: () => ['Les boutons du haut viennent sous le pouce', 'Boutons sous le pouce gauche', 'Boutons sous le pouce droit'][S.reglages.main], mot: () => (S.reglages.main ? ['', 'Gauche', 'Droite'][S.reglages.main] : null), val: () => S.reglages.main > 0, agir: () => { S.reglages.main = (S.reglages.main + 1) % 3; game.tiroir = false; son('clic'); sauver(); } },
  { id: 'confort', nom: 'Affichage et confort', aide: () => 'Écran, batterie, effets, dégâts, symboles, une main', ouvre: true, val: () => false, agir: () => { ouvreEcran('confort'); son('clic'); } },
  { id: 'langue', nom: 'Langue', aide: () => (S.reglages.langue === 'en' ? 'Anglais' : 'Français'), mot: () => (S.reglages.langue === 'en' ? 'FR' : 'EN'), val: () => true, agir: () => { S.reglages.langue = S.reglages.langue === 'en' ? 'fr' : 'en'; anglais(S.reglages.langue === 'en'); document.title = tr(meta.title); son('clic'); sauver(); } },
  { id: 'sauvegarde', nom: 'Sauvegarde', aide: () => 'Exporter ou importer ta partie', ouvre: true, val: () => false, agir: () => ouvreSauvegarde() },
  { id: 'ames', nom: 'Automatique', aide: () => 'Les liens, les achats et les rencontres', ouvre: true, val: () => false, agir: () => { ouvreEcran('ames'); son('clic'); } },
  { id: 'nouvelle', nom: 'Nouvelle partie', aide: () => 'Tout recommencer depuis le début', ouvre: true, val: () => false, agir: () => ouvreSauvegarde(true) },
  { id: 'credits', nom: 'Crédits et vie privée', aide: () => 'Qui a fait quoi, et ce que le jeu garde', ouvre: true, val: () => false, agir: credits },
];
const CONFORT = ['ecran', 'eco', 'calme', 'degats', 'symboles', 'main'];
export const PAGES = { reglages: ['vite', 'confort', 'son', 'langue', 'sauvegarde', 'ames', 'nouvelle', 'credits'].map((id) => REGLAGES.find((q) => q.id === id)), confort: CONFORT.map((id) => REGLAGES.find((q) => q.id === id)) };
// Sauvegarde : la partie remplacée reste de côté (CLE-avant) et peut être reprise.
export function guide() {
  son('clic');
  if (game.coffre) return;
  game.coffre = true; // une page est ouverte par-dessus
  ouvreGuide({ ferme: () => { game.coffre = false; } });
}
function credits() {
  son('clic');
  if (game.coffre) return;
  game.coffre = true;
  ouvreCredits({ ferme: () => { game.coffre = false; } });
}
function ouvreSauvegarde(nouvelle = false) {
  son('clic');
  if (game.coffre) return;
  sauver();
  game.coffre = true;
  ouvreCoffre({
    nouvelle: nouvelle && (() => { const p = neuf(); for (const k of ['langue', 'calme', 'eco', 'ecran', 'symboles', 'main']) p.reglages[k] = S.reglages[k]; return p; }), // les goûts de la personne restent
    lire: () => S,
    avant: () => store.get(`${CLE}-avant`),
    ferme: () => { game.coffre = false; },
    remplace(neuve, message = 'Partie importée') {
      const garde = JSON.stringify({ partie: S, date: Date.now() });
      const copie = JSON.stringify(neuve);
      const vieux = store.get(`${CLE}-avant`);
      store.set(`${CLE}-avant`, JSON.parse(garde));
      if (JSON.stringify(store.get(`${CLE}-avant`)) !== garde) return false; // pas de copie de secours : on n'écrase rien
      store.set(CLE, JSON.parse(copie));
      if (JSON.stringify(store.get(CLE)) !== copie) { store.set(CLE, S); store.set(`${CLE}-avant`, vieux); return false; }
      game.importe = true;
      try { sessionStorage.setItem('roi:importe', message); } catch { /* juste un message en moins */ }
      location.reload();
      return true;
    },
  });
}
// Achats groupés et âmes automatiques.
export const LOTS = [[1, '×1'], [10, '×10'], ['max', 'Max']];
export function choisitLot(v) { S.reglages.lot = v; son('clic'); sauver(); }
export const lotSuivant = () => choisitLot(LOTS[(LOTS.findIndex(([v]) => v === S.reglages.lot) + 1) % 3][0]);
export const AUTOS = [[null, 'Demander', '#4a4668'], ['ame', 'Lien', '#7a3dff'], ['absorbe', 'Libérer', '#1c7f96']];
export const autoDe = (id) => AUTOS.find(([v]) => v === (S.reglages.ames[id] ?? null));
export const PAR_RANG = [...ESPECES].sort((a, z) => z.rar - a.rar);
export const aChoisir = () => !!R.choix && !M.auto();
// Achat automatique : une case par amélioration, puis la part d'or mise de côté.
const nomAuto = (k, nom, aide) => ({ nom, aide, val: () => !!S.reglages.achats[k], agir: () => { A.regleAchat(k); son('clic'); sauver(); } });
export const CASES = [
  ['force', nomAuto('force', 'Force', () => `niv. ${S.force}  ·  prochaine à ${court(M.cout('force'))}`)],
  ['vita', nomAuto('vita', 'Vitalité', () => `niv. ${S.vita}  ·  prochaine à ${court(M.cout('vita'))}`)],
  ['agi', nomAuto('agi', 'Agilité', () => (S.agi >= REGLES.maxi.agi ? 'Au maximum' : `niv. ${S.agi}  ·  prochaine à ${court(M.cout('agi'))}`))],
  ['crit', nomAuto('crit', 'Instinct', () => (S.crit >= REGLES.maxi.crit ? 'Au maximum' : `niv. ${S.crit}  ·  prochain à ${court(M.cout('crit'))}`))],
  ['arme', nomAuto('arme', 'Forge', () => `${ARME[S.arme].nom}, forge ${S.armes[S.arme].niv}  ·  prochaine à ${court(M.coutArme(S.arme))}`)],
];
// Rencontres automatiques : [clé, titre, ce qu'il faut savoir, [réponse, nom]…].
export const RENCONTRES = [
  ['marchand', 'Le marchand des limbes', ['Le jeu achète avec ton or, sauf ta réserve.', 'Pas assez d’or : rien n’est acheté.'], [[null, 'Demander'], ['etoile', 'Étoile'], ['ame', 'Lien'], ['essence', 'Essence'], ['passe', 'Non merci']]],
  ['rouge', 'Les portails fêlés', ['« Si je suis prêt » : seulement si tu peux battre le chef.', 'Si tu tombes, tu ne perds rien.'], [[null, 'Demander'], ['pret', 'Si je suis prêt'], ['entre', 'Entrer'], ['passe', 'Contourner']]],
  ['coffre', 'Les coffres abandonnés', ['Un sur trois est une Mimique : le combat se lance tout seul.', 'Si tu perds contre elle, tu ne perds rien.'], [[null, 'Demander'], ['ouvre', 'Ouvrir'], ['passe', 'Laisser']]],
  ['rival', 'Ton rival', ['Un duel sans tes compagnons : 1 éclat et une étoile si tu gagnes.', 'Si tu perds, il s’en va, rien de plus.'], [[null, 'Demander'], ['bat', 'Se battre'], ['passe', 'L’ignorer']]],
];
export const aRepondre = () => !!R.rencontre && M.autoRencontre() === null;
export const GARDES = ['Rien', 'Un quart', 'La moitié'];
// Quêtes du Système.
export const BLEU = '#4fb8ff';
export function bascule() { S.reglages.vite = !S.reglages.vite; son('clic'); sauver(); }
// Jamais regardé : a:arme, t:tenue, o:ombre. La marque part au premier toucher.
const NEUFS = { arme: (d) => `a:${d.id}`, tenue: (i) => `t:${i}`, leve: (d) => `o:${d.id}` };
export const estNeuf = (cle) => S.neufs.includes(cle);
export function vu(cle) { const i = S.neufs.indexOf(cle); if (i >= 0) S.neufs.splice(i, 1); }
export function emet(k, d) { journal?.note(k, d); if (NEUFS[k] && !estNeuf(NEUFS[k](d))) S.neufs.push(NEUFS[k](d)); if (k === 'eveil') { S.neufs = S.neufs.filter((x) => x[0] !== 'a' || S.armes[x.slice(2)]); revenu.v = revenu.poids = 0; } if (game.muet) return; (EMET[k] ?? bataille?.EMET[k] ?? arene?.EMET[k] ?? salle_?.EMET[k] ?? descente?.EMET[k] ?? hall?.EMET[k])?.(d); }
