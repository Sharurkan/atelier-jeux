// Crée les écrans qui ont leur propre fichier (duel, palais, siège, donjon, cartes…).
import { creerBataille } from './bataille.js';
import { court } from './logique.js';
import { COUL_RANG } from './donnees.js';
import { creerSalle } from './salle.js';
import { creerHall } from './hall.js';
import { creerDescente } from './descente.js';
import { creerJournal } from './journal.js';
import { creerCartes } from './cartes.js';
import { creerTableaux } from './tableaux.js';
import { creerVitrines } from './vitrines.js';
import { creerRecits } from './recits.js';
import { creerArene } from './arene.js';
import { ctx, S, R, M, A, PAL, coulArme, LOOK, sauver, OR_INFINI, W, H, CARTE, DOUX, anim, game, texte, ex, ey, TUNING } from './etat.js';
import { annonce, systeme } from './effets.js';
import { ouvreEcran } from './navigation.js';
import { pointe } from './comparaisons.js';
import { avance } from './action.js';
import { echelle, txt, txtBord, cadre, jauge, vueOmbre, vue, FONTE, vueArme } from './outils.js';
import { AURA, look, nomForme } from './scene.js';
import { pct, DONS } from './panneau.js';
import { rayons } from './ecrans.js';
import { fonduBas } from './accueil.js';
import { auraTenue } from './roi.js';

export let journal; // créé avec les autres écrans, plus bas

export let arene = null; // le duel à l'écran
export let salle_ = null, descente, hall; // le palais des ombres
export let bataille = null; // le siège à l'écran, créé avant le lancement
export let cartes;
export let tableaux;
export let vitrines;
export let recits;

export function creeLieux() {
  bataille = creerBataille({ ctx, S, R, M, A, PAL, AURA, look, echelle, avance, txt, txtBord, cadre, jauge, vueOmbre, court, annonce, coulArme, LOOK, coulRang: () => (S.tenue > 1 ? auraTenue(S.tenue, COUL_RANG) : null) });
  salle_ = creerSalle({ ctx, S, M, A, PAL, AURA, look, txt, txtBord, cadre, vue, court, annonce, sauver, orInfini: OR_INFINI, coulRang: () => (S.tenue > 1 ? auraTenue(S.tenue, COUL_RANG) : null) });
  hall = creerHall({ ctx, S, M, A, o: { txt, cadre, jauge, annonce: (a, z, c) => systeme(a, z, c), court, sauver, W, H, PAL, CARTE, DOUX, COUL_RANG, anim, calme: () => game.mode === 'play' && !M.occupe() } });
  descente = creerDescente({ ctx, S, R, M, A, o: { txt, cadre, jauge, annonce, texte, court, sauver, ouvreEcran, ex, ey, herosX: TUNING.herosX, W, PAL, CARTE, DOUX, pct, anim } });
  journal = creerJournal({ ctx, S, M, o: { txt, txtBord, cadre, court, W, H, PAL, CARTE, DOUX, anim, cartes: () => cartes } });
  cartes = creerCartes({ ctx, S, M, W, H, LOOK, PAL, AURA, look, txt, txtBord, vue, court, pct, nomForme, DONS });
  tableaux = creerTableaux({ ctx, S, W, H, PAL, txt, vue, look, AURA, cartes, FONTE });
  vitrines = creerVitrines({ ctx, S, M, W, H, PAL, CARTE, DOUX, txt, txtBord, cadre, vueArme, cartes, look, AURA, court, pct, DONS, pointe });
  recits = creerRecits({ ctx, S, M, W, H, LOOK, txt, txtBord, cartes, fonduBas, rayons, AURA });
  arene = creerArene({ ctx, S, R, M, A, PAL, LOOK, txt, txtBord, cadre, jauge, vue, annonce, coulArme, coulRang: () => (S.tenue > 1 ? auraTenue(S.tenue, COUL_RANG) : null) });
}
