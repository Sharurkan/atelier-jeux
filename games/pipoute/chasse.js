// « La chasse au trésor des loulous » : même moteur que l'enquête (pointclic.js), avec une carte dessinée par Viggo et Harry.
// La partie est gardée dans vus.chasse.
import { P } from './personnages.js';
import { son } from './sons.js';
import { lisse, ombrer, ligne, carre, ecrire, rond, peindre } from './jeux-outils.js';
import { pointClic, choix } from './pointclic.js';
import { LIEUX, OBJETS, PIECES, CARTE, INTRO, REFUS, BAVARDAGES, AIDES, TOC, COMPLIMENT, COMPLIMENT_BON, MOT, AVANT_FIN, FIN, FIN_PIECES } from './chasse-histoire.js';
import { dessinerLieuC, pipouteP, loupP, garconP, imageSacC, pieceOr, arbreBouche } from './chasse-decors.js';

const ATTENTE = 1.3; // silence, en secondes, avant que l'arbre réponde
const toc = {
  debut(s) { s.coups = 0; s.silence = 0; },
  touche(s, p, o) { if (p.x < 320 || p.x > 640 || p.y < 100 || p.y > 428) return; s.coups++; s.silence = 0; son.note(1); o.mot(p.x, p.y - 20, 'Toc !'); },
  maj(s, dt, o, jeu) {
    s.silence += dt; if (!s.coups || s.silence < ATTENTE) return; const n = s.coups; s.coups = 0; s.ouvre = '';
    if (n === 3) { s.e.f.e3 = 1; son.palier(); o.eclat(480, 300, 30); jeu.dire(s, TOC.bon); } else { son.refus(); jeu.dire(s, n > 3 ? TOC.trop : TOC.peu, 'toc'); }
  },
  dessin(c, s) { arbreBouche(c, s.coups && s.silence < 0.25 ? Math.sin(s.silence * 60) * 6 : 0); ecrire(c, 'Frappe à l\'arbre, puis attends sa réponse.', 480, 94, 18); },
};
const compliment = choix({ id: 'compliment', sous: 'Couac prête son bateau contre un compliment.', question: 'Que lui dis-tu ?', options: COMPLIMENT, bon: 3, gagne(s, o, jeu) { s.e.f.compliment = 1; son.palier(); o.eclat(446, 240, 24); jeu.dire(s, COMPLIMENT_BON); } });
const mot = choix({ id: 'mot', sous: 'Le coffre demande le mot de passe.', question: 'Quel mot Harry dit-il le plus ?', options: MOT, bon: 3, gagne(s, o, jeu) { son.palier(); jeu.dire(s, AVANT_FIN, 'ouvert'); } });

const FEUILLE = lisse([[92, 92, 1], [300, 84], [520, 94], [700, 84], [868, 92, 1], [860, 240], [872, 380], [864, 520, 1], [660, 526], [440, 516], [240, 526], [94, 518, 1], [102, 360], [90, 220]]);
function dessinCarte(c, s) {
  const e = s.e, rang = CARTE.findIndex(([f]) => !e.f[f]);
  ombrer(c, FEUILLE, '#f2dca8', () => { for (const [x, y, r] of [[130, 480, 60], [840, 130, 50], [800, 500, 40]]) peindre(c, rond(x, y, r), '#e8cc90', null); }, 5);
  ecrire(c, 'LA CARTE DU TRÉZOR', 480, 120, 25, '#b8323e'); ecrire(c, 'par Viggo et Harry, pirates', 480, 146, 14, '#8a5a3c');
  CARTE.forEach(([, texte], i) => {
    const y = 184 + i * 48, fait = i < rang, vu = i <= rang, k = fait ? '#8a9a6c' : P.encre; if (i) ligne(c, [[140 + (i % 2) * 8, y - 33], [144 - (i % 2) * 8, y - 17]], '#b8323e', 3);
    peindre(c, rond(140, y, 15), fait ? '#8ac07c' : vu ? P.miel : '#e0cc9c', P.encre, 3); ecrire(c, fait ? '✓' : String(i + 1), 140, y + 1, 16, P.encre);
    ecrire(c, vu ? texte : '~ ~ ~ ~ ~ ~ ~', 172, y, vu && !fait ? 20 : 17, vu ? k : '#c0a874', 'left');
  });
  ecrire(c, 'Pièces en chocolat', 172, 488, 16, '#8a5a3c', 'left'); Object.keys(PIECES).forEach((id, i) => { if (e.f[id]) pieceOr(c, 368 + i * 34, 488, 1.05); else { c.lineWidth = 2; c.strokeStyle = '#b8986c'; c.stroke(rond(368 + i * 34, 488, 12)); } });
}

export const chasse = pointClic({
  cle: 'chasse', nom: 'La chasse au trésor des loulous', energie: 2, fond: ['#2c4a6c', '#3a6c8c'], consigne: 'Suis la carte, en bas. Tu peux sortir et revenir.',
  lieux: LIEUX, objets: OBJETS, indices: PIECES, intro: INTRO, refus: REFUS, bavardages: BAVARDAGES, aides: AIDES, debut: 'jardin', sac: [],
  etat: () => ({ coups: 0, silence: 0 }), enigmes: { toc, compliment, mot },
  suites: { ouvert: (s, o, jeu) => jeu.reveler(s, o, s.e.indices.length === 6 ? [...FIN, ...FIN_PIECES] : FIN, 500) },
  scene: { pipoute: 340, loup: 236, viggo: 664, harry: 748 }, classer: 'Trésor trouvé !', resolu: 'Trésor trouvé',
  carnet: () => 'La carte', motIndice: (id, e) => `Pièce en chocolat ${e.indices.length} / 6`, dessinCarnet: dessinCarte,
  dessins: { lieu: dessinerLieuC, pipoute: pipouteP, loup: loupP, garcon: garconP, sac: imageSacC },
});
