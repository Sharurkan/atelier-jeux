// Décorer l'arbre : tapis, guirlandes, murs, objets, et tenues du duo. Achetés une fois, posés autant qu'on veut.
// Repères d'une pièce : x écran - 100 (380 = milieu), y de 0 (plafond) à 174 (sol).
import { P, dessinerPipoute, dessinerLoup, accessoires } from './personnages.js';
import { image, boite, halo, lune } from './decor.js';
import { dessinerVitrail } from './jeux.js';

const { rond, lisse, peindre, remplir, ombrer, ligne, etoile, champignon } = accessoires;
const COEUR = lisse([[0, 9, 1], [-10, -1], [-9, -9], [-3, -9], [0, -4, 1], [3, -9], [9, -9], [10, -1]]);
const coeur = (c, x, y, s, k = P.rose) => { c.save(); c.translate(x, y); c.scale(s, s); peindre(c, COEUR, k); c.restore(); };

const tapis = (a, b, motif) => (c) => { ombrer(c, rond(130, 13, 124, 10), a, () => { remplir(c, rond(130, 13, 98, 7), b); motif?.(c); }); };
const fil = (c, f) => { ligne(c, [[0, 4], [150, 26], [300, 10], [450, 26], [600, 4]], P.encre, 3); for (let i = 0; i < 13; i++) { const x = 24 + i * 46, u = (x % 300) / 300; c.save(); c.translate(x, 8 + Math.sin(u * Math.PI) * 17); f(c, i); c.restore(); } };
const cadreMur = (c, fond, f) => { boite(c, 4, 6, 60, 64, 4, P.mielFonce); boite(c, 11, 13, 46, 50, 2, fond); c.save(); c.beginPath(); c.rect(12, 14, 44, 48); c.clip(); f(c); c.restore(); };

/** place : où va la décoration, taille de son dessin. */
export const PLACES = {
  tapis: { nom: 'Tapis', x: 250, y: 163, w: 260, h: 26 }, guirlande: { nom: 'Guirlande', x: 80, y: 4, w: 600, h: 60 },
  mur: { nom: 'Au mur', x: 254, y: 26, w: 68, h: 76 }, coin: { nom: 'Objet', x: 446, y: 78, w: 90, h: 98 },
};
export const DECOS = {
  tapis: [
    { nom: 'Tapis rose', prix: 3, dessin: tapis(P.rose, P.creme) }, { nom: 'Tapis d\'étoiles', prix: 6, dessin: tapis('#3a4a8c', '#4c60a8', (c) => { for (let i = 0; i < 7; i++) etoile(c, 46 + i * 28, 13, 5, P.miel, 0.2, 0); }) },
    { nom: 'Tapis de mousse', prix: 8, dessin: tapis('#447a5c', P.mousse, (c) => { for (let i = 0; i < 6; i++) remplir(c, rond(54 + i * 30, 13, 3), '#ffffff'); }) }, { nom: 'Tapis des sorcières', prix: 12, dessin: tapis(P.canardFonce, P.canard, (c) => { for (let i = 0; i < 5; i++) remplir(c, rond(66 + i * 32, 13, 8, 4), P.miel); }) },
    { nom: 'Tapis arc-en-ciel', prix: 25, dessin: tapis('#f0909c', '#f7bb4f', (c) => ['#a4cf80', '#5fb2c6', '#b592dc'].forEach((k, i) => remplir(c, rond(130, 13, 76 - i * 22, 5.6 - i), k))) },
  ],
  guirlande: [
    { nom: 'Fanions', prix: 4, dessin: (c) => fil(c, (x, i) => peindre(x, lisse([[-12, 0, 1], [12, 0, 1], [0, 22, 1]]), [P.rose, P.creme, P.canardPale, P.miel][i % 4], P.encre, 2)) },
    { nom: 'Lampions', prix: 7, dessin: (c) => fil(c, (x, i) => { x.translate(0, 12); halo(x, 24, 'rgba(255,220,130,0.7)'); peindre(x, rond(0, 0, 9, 10), [P.miel, P.rose, P.lueur][i % 3], P.encre, 2.4); }) },
    { nom: 'Feuilles d\'or', prix: 10, dessin: (c) => fil(c, (x, i) => { x.rotate(i % 2 ? 0.4 : -0.4); peindre(x, lisse([[0, 0, 1], [-8, 11], [0, 24, 1], [8, 11]]), i % 2 ? P.miel : P.mousse, P.encre, 2); }) },
    { nom: 'Petites étoiles', prix: 15, dessin: (c) => fil(c, (x) => { halo(x, 22, 'rgba(255,240,180,0.7)'); etoile(x, 0, 11, 9, P.miel, 0.2, 2); }) }, { nom: 'Cœurs', prix: 20, dessin: (c) => fil(c, (x, i) => coeur(x, 0, 12, 1, i % 2 ? P.rose : '#b04a5e')) },
  ],
  mur: [
    { nom: 'Ton vitrail', prix: 0, vitrail: true, dessin: (c, v) => { ligne(c, [[34, 0], [34, 12]], P.encre, 3); dessinerVitrail(c, 34, 40, 0.155, v ?? []); } },
    { nom: 'Portrait de lune', prix: 5, dessin: (c) => cadreMur(c, '#2c3a6c', (x) => lune(x, 34, 40, 15, 1, 1)) },
    { nom: 'Portrait du duo', prix: 12, dessin: (c) => cadreMur(c, '#7fb0a8', (x) => { dessinerPipoute(x, 25, 66, 0.2, 1, 'repos'); dessinerLoup(x, 45, 66, 0.23, 1, 'joie'); }) },
    { nom: 'Horloge coucou', prix: 9, dessin: (c) => { peindre(c, lisse([[4, 28, 1], [34, 2, 1], [64, 28, 1]]), P.boisFonce); boite(c, 12, 26, 44, 34, 4, P.bois); peindre(c, rond(34, 43, 13), P.creme); ligne(c, [[34, 35], [34, 43], [40, 46]], P.encre, 2.6); for (const x of [24, 44]) { ligne(c, [[x, 60], [x, 68]], P.encre, 2); peindre(c, rond(x, 70, 4), P.miel, P.encre, 2); } } },
    { nom: 'Attrape-rêves', prix: 16, dessin: (c) => { peindre(c, rond(34, 26, 21), null, P.encre, 8); peindre(c, rond(34, 26, 21), null, P.rose, 4); for (let i = 0; i < 6; i++) ligne(c, [[34, 26], [34 + Math.cos(i * 1.047) * 19, 26 + Math.sin(i * 1.047) * 19]], P.creme, 1.6); etoile(c, 34, 26, 6, P.miel, 0, 1.5); for (const [x, l] of [[20, 62], [34, 72], [48, 62]]) { ligne(c, [[x, 44], [x, l - 12]], P.encre, 1.6); peindre(c, rond(x, l - 6, 4, 8), P.canardPale, P.encre, 2); } } },
  ],
  coin: [
    { nom: 'Lampe champignon', prix: 5, dessin: (c) => { c.translate(45, 92); halo(c, 60, 'rgba(255,220,150,0.6)'); champignon(c, 0, 4, 2.5, P.miel); } },
    { nom: 'Grande plante', prix: 8, dessin: (c) => { for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) { c.save(); c.translate(45, 64); c.rotate(a); peindre(c, lisse([[0, 0, 1], [-10, -26], [0, -56, 1], [10, -26]]), a ? P.mousse : '#447a5c'); c.restore(); } peindre(c, lisse([[24, 64, 1], [66, 64, 1], [60, 95, 1], [30, 95, 1]]), '#d58a35'); } },
    { nom: 'Fauteuil douillet', prix: 14, dessin: (c) => { boite(c, 14, 22, 62, 66, 20, '#b04a5e'); boite(c, 6, 50, 18, 42, 9, '#8f3a4e'); boite(c, 66, 50, 18, 42, 9, '#8f3a4e'); boite(c, 20, 62, 50, 24, 9, P.rose); } },
    { nom: 'Gros nounours', prix: 18, dessin: (c) => { const k = '#c98f5c'; for (const s of [-1, 1]) { peindre(c, rond(45 + s * 17, 16, 9), k); peindre(c, rond(45 + s * 24, 86, 13, 10), k); peindre(c, rond(45 + s * 24, 56, 8, 14, s * -0.5), k); } peindre(c, rond(45, 68, 24, 27), k); remplir(c, rond(45, 72, 14, 17), P.creme); peindre(c, rond(45, 30, 24, 21), k); remplir(c, rond(45, 37, 10, 7), P.creme); for (const s of [-1, 1]) remplir(c, rond(45 + s * 9, 27, 2.6, 3.4), P.encre); remplir(c, rond(45, 34, 3.4, 2.4), P.encre); } },
    { nom: 'Citrouille souriante', prix: 22, dessin: (c) => { c.translate(45, 66); halo(c, 44, 'rgba(255,180,90,0.6)'); for (const x of [-20, 20, 0]) peindre(c, rond(x, 4, 18, 24), '#e0762c'); peindre(c, lisse([[-4, -18, 1], [4, -18, 1], [8, -32, 1], [0, -30]]), P.mousse); for (const s of [-1, 1]) remplir(c, lisse([[s * 6, 0, 1], [s * 17, 0, 1], [s * 11, -9, 1]]), '#ffe27a'); ligne(c, [[-13, 10], [0, 18], [13, 10]], '#ffe27a', 5); } },
  ],
};
export const ROBES = [
  { nom: 'Bleu canard', prix: 0, c: null }, { nom: 'Prune', prix: 6, c: { canard: '#6c4488', canardPale: '#b592dc', canardFonce: '#482c60', cape: '#3a2250', capeFonce: '#28163a' } },
  { nom: 'Fruits rouges', prix: 10, c: { canard: '#a83c54', canardPale: '#f0909c', canardFonce: '#742438', cape: '#54182a', capeFonce: '#3a0e1c' } }, { nom: 'Nuit étoilée', prix: 14, c: { canard: '#34458c', canardPale: '#7c98dc', canardFonce: '#222e64', cape: '#181f48', capeFonce: '#101632' } },
  { nom: 'Forêt', prix: 18, c: { canard: '#4c7c48', canardPale: '#a4cf80', canardFonce: '#325632', cape: '#203a24', capeFonce: '#142818' } }, { nom: 'Potiron', prix: 24, c: { canard: '#cc6a24', canardPale: '#f7bb4f', canardFonce: '#944614', cape: '#4a2c20', capeFonce: '#341c14' } },
];
export const CAPES = [
  { nom: 'Fourrure brune', prix: 0, c: null }, { nom: 'Bleu canard', prix: 6, c: { fourrure: '#07686a', fourrureClair: '#45a597' } }, { nom: 'Rouge', prix: 10, c: { fourrure: '#a83c54', fourrureClair: '#f0909c' } },
  { nom: 'Neige', prix: 14, c: { fourrure: '#dfe8f0', fourrureClair: '#ffffff' } }, { nom: 'Dorée', prix: 20, c: { fourrure: '#d58a35', fourrureClair: '#ffe09a' } },
];
/** Pendant l'événement, tout le monde est en tenue de Noël. Une fois le Père Noël rejoint, elle entre dans la garde-robe. */
export const TENUE_NOEL = { nom: 'Mère Noël', prix: 0, noel: true, c: { bonnet: 1, raies: '#d23c46', canard: '#b8303c', canardPale: '#fff3dc', canardFonce: '#7e1c2a', cape: '#8e2230', capeFonce: '#641624', fourrure: '#ece7df', fourrureClair: '#ffffff' } };
ROBES.push(TENUE_NOEL);
CAPES.push({ ...TENUE_NOEL, nom: 'Bonnet de Noël' });
/** Dessine avec d'autres couleurs, puis remet la palette. */
export function habiller(tenue, f) {
  if (!tenue?.c) { f(); return; }
  const avant = {};
  for (const k in tenue.c) { avant[k] = P[k]; P[k] = tenue.c[k]; }
  f();
  Object.assign(P, avant);
}
export const imageDeco = (place, k, vitrail) => { const q = PLACES[place]; return image(q.w, q.h, (c) => DECOS[place][k].dessin(c, vitrail)); };
