// « L'affaire de la lune disparue » : l'enquête, branchée sur le moteur pointclic.js. La partie est gardée dans vus.enquete.
import { P } from './personnages.js';
import { son } from './sons.js';
import { rond, peindre, remplir, ligne, etoile, carre, ecrire, lueur, poser, sur, TAU } from './jeux-outils.js';
import { pointClic, imageCouac } from './pointclic.js';
import { LIEUX, OBJETS, INDICES, INTRO, REFUS, BAVARDAGES_D, AIDES, HORLOGE, COFFRE, ACCUSATIONS, FAUX, DEBUT_ACCUSE, AVANT_DRAP, FIN, NOMS } from './enquete-histoire.js';
import { dessinerLieu, dessinerNoir, pipouteD, loupD, garconD, imageSac, cadran, coeur } from './enquete-decors.js';

const SUSPECTS = ['viggo', 'harry', 'loup', 'couac'], PORTRAIT = (i) => ({ x: 150 + i * 170, y: 214, w: 150, h: 170 }), SYMBOLES = 4, BON = [1, 2, 0], ROUE = (i) => ({ x: 270 + i * 150, y: 196, w: 120, h: 150 });

const horloge = {
  touche(s, p, o, jeu) { const dx = p.x - 480, dy = p.y - 264; if (Math.hypot(dx, dy) > 160) return; const h = Math.round((Math.atan2(dx, -dy) / TAU) * 12 + 12) % 12 || 12; s.heure = h; son.note(h % 9); if (h !== 4) return; s.ouvre = ''; s.e.f.cle = 1; s.e.sac.push('cle'); jeu.gagner(s, 'o:cle'); o.eclat(480, 264, 30); jeu.dire(s, HORLOGE.bon); },
  dessin(c, s) { lueur(c, 480, 264, 240, 0.5); peindre(c, rond(480, 264, 158), P.bois, P.encre, 7); peindre(c, rond(480, 264, 138), P.creme, P.encre, 4); cadran(c, 480, 264, 128, s.heure); for (let i = 1; i <= 12; i++) { const a = (i / 12) * TAU; ecrire(c, String(i), 480 + Math.sin(a) * 96, 264 - Math.cos(a) * 96, 24, P.encre); } ecrire(c, 'Elle est arrêtée. Touche un chiffre pour la régler.', 480, 92, 18); },
};
const coffre = {
  touche(s, p, o, jeu) { const i = [0, 1, 2].findIndex((k) => sur(p, ROUE(k))); if (i < 0) return; s.roues[i] = (s.roues[i] + 1) % SYMBOLES; son.note(s.roues[i] + 2); if (!s.roues.every((r, k) => r === BON[k])) return; s.ouvre = ''; s.e.f.perche = 1; s.e.f.code = 1; s.e.sac.push('perche'); jeu.gagner(s, 'o:perche'); o.eclat(480, 270, 30); jeu.dire(s, COFFRE.bon); },
  dessin(c, s) {
    carre(c, 236, 140, 488, 270, 20, '#7c4a2c', P.encre, 7); carre(c, 254, 158, 452, 234, 12, '#9a6440', P.encre, 4);
    for (let i = 0; i < 3; i++) { const b = ROUE(i), x = b.x + 60, y = b.y + 75, r = s.roues[i]; carre(c, b.x, b.y, b.w, b.h, 16, P.creme, P.encre, 5); if (r === 0) etoile(c, x, y, 36, P.miel, 0, 4); else if (r === 1) { peindre(c, rond(x, y, 34), '#ffe9a8', P.encre, 4); for (const [a, d, q] of [[-12, -12, 6], [14, -2, 5], [-2, 16, 5]]) remplir(c, rond(x + a, y + d, q), '#f7cf70'); } else if (r === 2) coeur(c, x, y, 3.2, '#e8486a'); else { for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; peindre(c, rond(x + Math.cos(a) * 20, y + Math.sin(a) * 20, 15), '#b592dc', P.encre, 3); } peindre(c, rond(x, y, 12), P.creme, P.encre, 3); } ecrire(c, String(i + 1), x, 370, 17, P.creme); }
    ecrire(c, 'Trois symboles, dans le bon ordre. Touche-les pour les changer.', 480, 106, 18);
  },
};
const accuse = {
  sansRetour: true,
  touche(s, p, o, jeu) { const i = SUSPECTS.findIndex((_, k) => sur(p, PORTRAIT(k))); if (i < 0) return; const [, bon, aveu] = ACCUSATIONS[s.accuse], qui = SUSPECTS[i]; s.ouvre = ''; if (qui === bon) { son.palier(); o.eclat(PORTRAIT(i).x + 75, 290, 30); jeu.dire(s, aveu, 'suivant'); } else { son.refus(); jeu.dire(s, [FAUX[qui]], 'accuse'); } },
  dessin(c, s, t) {
    ecrire(c, `Accusation ${s.accuse + 1} sur 3`, 480, 122, 16, P.miel); ecrire(c, ACCUSATIONS[s.accuse][0], 480, 160, 26);
    SUSPECTS.forEach((q, i) => { const b = PORTRAIT(i), x = b.x + 75; carre(c, b.x, b.y, b.w, b.h, 16, '#f2dcae', P.encre, 5); c.save(); c.beginPath(); c.roundRect(b.x + 8, b.y + 8, b.w - 16, b.h - 46, 10); c.clip(); c.fillStyle = '#8cc0b0'; c.fillRect(b.x, b.y, b.w, b.h); if (q === 'loup') loupD(c, x, b.y + 158, 0.88, t); else if (q === 'couac') poser(c, imageCouac(), x, b.y + 76, 1.05); else garconD(c, q, x, b.y + 182, 0.78); c.restore(); ecrire(c, NOMS[q], x, b.y + b.h - 19, 19, P.encre); });
  },
};
function dessinCarnet(c, s) {
  carre(c, 92, 84, 776, 440, 18, '#fff8e8', P.encre, 5); carre(c, 92, 84, 34, 440, 12, '#8a5230', P.encre, 5); ecrire(c, 'Carnet de la cheffe détective', 496, 114, 23, '#a8404c');
  Object.entries(INDICES).forEach(([id, [nom, detail]], i) => { const y = 160 + i * 43, ok = s.e.indices.includes(id); ligne(c, [[146, y + 23], [846, y + 23]], '#d8cdb4', 1.5); ecrire(c, ok ? '✓' : '?', 162, y + 2, 20, ok ? '#3f8a5c' : '#b8a88c'); ecrire(c, ok ? nom : 'Un indice à trouver', 188, y - 6, 17, ok ? P.encre : '#a89878', 'left'); if (ok) ecrire(c, detail, 188, y + 13, 14, '#8a5a3c', 'left'); });
}

export const enquete = pointClic({
  cle: 'enquete', nom: 'Sherlock Pipoute et la lune disparue', energie: 2, fond: ['#2b1e3a', '#3a2a4c'], consigne: 'Touche tout ce qui t\'intrigue. Tu peux sortir et revenir.',
  lieux: LIEUX, objets: OBJETS, indices: INDICES, intro: INTRO, refus: REFUS, bavardages: BAVARDAGES_D, aides: AIDES, debut: 'chambre', sac: ['loupe'], sombre: { lieu: 'grenier', clair: 'clair' },
  etat: () => ({ heure: 8, roues: [3, 3, 3], accuse: 0 }),
  melanges: { 'lanterne,luciole': { donne: 'lumiere', fait: 'allumee', dit: [['pipoute', 'La luciole entre dans la lanterne. Que c\'est joli !'], ['harry', 'Ampoule a trouvé une maison.']] } },
  enigmes: { horloge, coffre, accuse }, avant: { accuse: DEBUT_ACCUSE },
  suites: { suivant(s, o, jeu) { if (++s.accuse < ACCUSATIONS.length) jeu.ouvrir(s, 'accuse'); else { s.accuse = 0; jeu.dire(s, AVANT_DRAP, 'drap'); } }, drap: (s, o, jeu) => jeu.reveler(s, o, FIN) },
  scene: { pipoute: 250, loup: 350, viggo: 790, harry: 866 }, classer: 'Affaire classée !', resolu: 'Affaire résolue',
  carnet: (e) => `Carnet  ${e.indices.length} / 8`, motIndice: (id) => `Indice : ${INDICES[id][0][0].toLowerCase()}${INDICES[id][0].slice(1)}`, dessinCarnet,
  dessins: { lieu: dessinerLieu, noir: dessinerNoir, pipoute: pipouteD, loup: loupD, garcon: garconD, sac: imageSac },
});
