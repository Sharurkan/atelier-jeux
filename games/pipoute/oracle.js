// L'oracle de Pipoute : 44 cartes à réunir tout au long du voyage. Textes et dessins.
// 14 cartes de lune (une par sœur décrochée) + 30 cartes tirées grâce aux vœux exaucés.
import { P, dessinerPipoute, dessinerLoup, accessoires } from './personnages.js';
import { image, lune, halo } from './decor.js';
import { monde, NB_SOEURS } from './mondes.js';

const { rond, lisse, peindre, remplir, ombrer, ligne, etoile, champignon, fiole, oeil, balai, baguette, VISAGE } = accessoires;
const OR = '#e8c070', ROUGE = '#b04a5e', VIOLET = '#8f6cb8', VERT = '#5c9a6a', PAPIER = '#f6e6c4';

// ---------- Viggo et Harry, petits apprentis sorciers ----------
const GARCONS = {
  viggo: { base: '#b98a56', ombre: '#8a6038', clair: '#dcb27c', cape: '#e0762c', capeFonce: '#a84e1c', col: '#3d7fc4' },
  harry: { base: '#4e3328', ombre: '#33201a', clair: '#7d5844', cape: '#3d7fc4', capeFonce: '#27568c', col: '#f2c230' },
};
const BOUCLES = [[-50, -22, 17], [-56, 2, 16], [-55, 24, 14], [50, -22, 17], [56, 2, 16], [55, 24, 14], [-40, -44, 18], [-20, -58, 19], [4, -62, 19], [26, -56, 19], [42, -42, 18]];
const FRANGE_BOUCLEE = [[-40, -26, 13], [-24, -34, 14], [-6, -36, 14], [12, -36, 14], [28, -32, 14], [42, -23, 12]];
/** Origine = les pieds, ~210 de haut. qui : 'viggo' | 'harry'. */
export function dessinerGarcon(c, x, y, s, qui, { baguetteA = 1, joie = false } = {}) {
  const k = GARCONS[qui], boucle = qui === 'harry';
  const masse = (ronds, couleur) => { for (const [a, b, q] of ronds) peindre(c, rond(a, b, q), null, P.encre, 6); for (const [a, b, q] of ronds) remplir(c, rond(a, b, q), couleur); };
  c.save(); c.translate(x, y); c.scale(s, s);
  c.save(); c.translate(0, -138); // cheveux de derrière
  if (boucle) masse(BOUCLES, k.ombre);
  else ombrer(c, lisse([[0, -68], [42, -56], [60, -20], [58, 18], [66, 44, 1], [48, 40], [38, 52, 1], [0, 40], [-38, 52, 1], [-48, 40], [-66, 44, 1], [-58, 18], [-60, -20], [-42, -56]]), k.ombre, () => {});
  c.restore();
  for (const a of [-1, 1]) { peindre(c, lisse([[a * 14 - 8, -34, 1], [a * 14 + 8, -34, 1], [a * 14 + 8, -14, 1], [a * 14 - 8, -14, 1]]), '#3a3550'); peindre(c, lisse([[a * 14 - 9, -18, 1], [a * 14 + 9, -18, 1], [a * 18 + 10, 0, 1], [a * 18 - 12, 0, 1]]), P.bois); }
  ombrer(c, lisse([[-18, -92], [-34, -62], [-44, -26, 1], [0, -20], [44, -26, 1], [34, -62], [18, -92]]), k.cape, () => { remplir(c, lisse([[14, -92], [60, -92], [60, -10], [22, -10]]), k.capeFonce); for (const [a, b, q] of [[-20, -44, 5], [4, -58, 4], [-4, -34, 4], [26, -40, 5]]) etoile(c, a, b, q, P.miel, 0.2, 0); });
  const main = [baguetteA * 52, -76];
  ligne(c, [[baguetteA * 24, -76], [baguetteA * 40, -66], main], P.encre, 18); ligne(c, [[baguetteA * 24, -76], [baguetteA * 40, -66], main], k.cape, 12.5);
  ligne(c, [[-baguetteA * 24, -76], [-baguetteA * 38, -58], [-baguetteA * 34, -44]], P.encre, 18); ligne(c, [[-baguetteA * 24, -76], [-baguetteA * 38, -58], [-baguetteA * 34, -44]], k.cape, 12.5);
  baguette(c, main[0], main[1], baguetteA * 0.35, 1); peindre(c, rond(main[0], main[1], 7), P.peau); peindre(c, rond(-baguetteA * 33, -42, 7), P.peau);
  peindre(c, lisse([[-26, -88], [0, -78], [26, -88], [20, -98], [-20, -98]]), k.col);
  c.translate(0, -138);
  for (const a of [-1, 1]) peindre(c, rond(a * 50, 10, 8, 10), P.peau);
  peindre(c, VISAGE, P.peau);
  for (const a of [-1, 1]) {
    if (joie) ligne(c, [[a * 22 - 10, 12], [a * 22, 4], [a * 22 + 10, 12]], P.encre, 4.2); else oeil(c, a * 22, 10, 10, 13, '#3d9be0', 0);
    c.globalAlpha = 0.5; remplir(c, rond(a * 36, 28, 9, 5.5), P.rose); c.globalAlpha = 1;
  }
  remplir(c, rond(0, 21, 3, 2), P.peauOmbre);
  if (boucle) { // Harry : grand sourire, boucles brunes
    for (const a of [-1, 1]) ligne(c, [[a * 13, -12], [a * 22, -17], [a * 31, -13]], k.ombre, 4);
    peindre(c, lisse([[-11, 29, 1], [0, 31], [11, 29, 1], [5, 39], [-5, 39]]), ROUGE, P.encre, 2.6);
    masse(FRANGE_BOUCLEE, k.base);
    for (const [a, b, q] of [...FRANGE_BOUCLEE, [-20, -56, 14], [6, -60, 14], [30, -52, 13]]) { c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = k.clair; c.beginPath(); c.arc(a, b, q * 0.5, 2.6, 5.8); c.stroke(); }
  } else { // Viggo : petit sourire malin, mèches lisses sur le côté
    ligne(c, [[-32, -14], [-22, -13], [-12, -8]], k.ombre, 4.2); ligne(c, [[12, -8], [22, -13], [32, -14]], k.ombre, 4.2);
    ligne(c, [[-9, 31], [1, 35], [12, 29]], P.encre, 3);
    ombrer(c, lisse([[-56, 16, 1], [-60, -22], [-40, -56], [0, -68], [42, -56], [60, -20], [56, 16, 1], [46, -14], [36, -24, 1], [24, -14, 1], [18, -28], [0, -16, 1], [-8, -30], [-26, -12, 1], [-34, -22], [-46, -10]]), k.base, () => { ligne(c, [[-10, -62], [-30, -46], [-40, -22]], k.clair, 4); ligne(c, [[6, -62], [2, -42], [-10, -26]], k.clair, 4); ligne(c, [[16, -60], [34, -42], [40, -24]], k.clair, 3.4); });
  }
  c.restore();
}

// ---------- Petits dessins, centrés (x ±70, y ±95) ----------
const bougie = (c, x, y, h, k = P.creme) => { halo2(c, x, y - h - 14, 34, 'rgba(255,220,120,0.8)'); peindre(c, lisse([[x - 9, y, 1], [x - 9, y - h, 1], [x + 9, y - h, 1], [x + 9, y, 1]]), k); remplir(c, lisse([[x - 9, y - h, 1], [x + 9, y - h, 1], [x + 6, y - h + 12], [x + 1, y - h + 4], [x - 5, y - h + 18]]), '#ffffff'); ligne(c, [[x, y - h], [x, y - h - 7]], P.encre, 2.5); peindre(c, lisse([[x - 6, y - h - 12], [x, y - h - 29, 1], [x + 6, y - h - 12], [x, y - h - 6]]), P.miel, '#e0703c', 2.5); };
const halo2 = (c, x, y, r, k) => { c.save(); c.translate(x, y); halo(c, r, k); c.restore(); };
const feuille = (c, x, y, l, a, k) => { c.save(); c.translate(x, y); c.rotate(a); peindre(c, lisse([[0, 0, 1], [-l * 0.28, -l * 0.5], [0, -l, 1], [l * 0.28, -l * 0.5]]), k, P.encre, 2.8); ligne(c, [[0, -4], [0, -l * 0.75]], 'rgba(43,30,58,0.35)', 2); c.restore(); };
const tranche = (c, pts, k, trait = P.encre, lw = 3.2) => peindre(c, lisse(pts.map((p) => [p[0], p[1], 1])), k, trait, lw);
const deux = (f) => { f(-1); f(1); };

// [id, nom, message, couleurs du fond (haut, bas), dessin]
const CARTES_TIREES = [
  // La famille
  ['pipoute', 'Pipoute', 'Ta douceur est une magie que personne ne peut t\'apprendre. Fais-toi confiance.', ['#0c6f70', '#04353a'], (c) => dessinerPipoute(c, 0, 94, 0.6, 1, 'magie', {}), 'famille'],
  ['loup', 'Le Loup', 'Quelqu\'un veille sur toi, même quand il ronfle. Tu peux souffler un peu.', ['#44609c', '#1d2a52'], (c) => dessinerLoup(c, 0, 84, 0.92, 1, 'joie', {}), 'famille'],
  ['viggo', 'Viggo', 'Le courage du petit frère de la lune : ose, même si le chemin est nouveau.', ['#d9803c', '#6e2f28'], (c) => dessinerGarcon(c, 0, 92, 0.82, 'viggo'), 'famille'],
  ['harry', 'Harry', 'Un éclat de rire ouvre les portes fermées. Cherche ce qui te fait rire aujourd\'hui.', ['#e0b43c', '#80502c'], (c) => dessinerGarcon(c, 0, 92, 0.82, 'harry', { baguetteA: -1 }), 'famille'],
  ['freres', 'Les Deux Frères', 'On se chamaille, on se serre les coudes. Ce lien-là ne se casse pas.', ['#5fa8a0', '#254a68'], (c) => { dessinerGarcon(c, -32, 92, 0.6, 'viggo', { baguetteA: -1, joie: true }); dessinerGarcon(c, 34, 92, 0.6, 'harry', { joie: true }); halo2(c, 0, -62, 34, 'rgba(255,225,120,0.9)'); etoile(c, 0, -62, 16, P.miel, 0.1); }, 'famille'],
  ['promesse', 'La Promesse', 'Tout a commencé par quelques mots et une graine. Regarde tout ce qui a poussé.', ['#8a5a9c', '#2a1c52'], (c) => { lune(c, 0, -46, 34, 1, 1); dessinerPipoute(c, -24, 92, 0.36, 1, 'salut', { regard: 1 }); dessinerLoup(c, 30, 92, 0.42, 1, 'joie', { regard: -1 }); dessinerGarcon(c, -58, 96, 0.32, 'viggo', { baguetteA: -1, joie: true }); dessinerGarcon(c, 62, 96, 0.32, 'harry', { joie: true }); }, 'famille'],
  // Le grimoire
  ['chaudron', 'Le Chaudron', 'Mélange, goûte, recommence. Les bonnes choses ont besoin de mijoter.', ['#6e4a78', '#2f1f46'], (c) => { for (const [x, y, r] of [[-22, -32, 10], [14, -50, 14], [28, -18, 7], [-6, -70, 7]]) { peindre(c, rond(x, y, r), P.lueur); remplir(c, rond(x - r * 0.3, y - r * 0.3, r * 0.28), '#ffffff'); } deux((k) => peindre(c, lisse([[k * 34 - 7, 56], [k * 34 + 7, 56], [k * 40, 78, 1]]), '#4a4258')); ombrer(c, lisse([[-52, 0], [-62, 28], [-44, 60], [0, 70], [44, 60], [62, 28], [52, 0]]), '#4a4258', () => remplir(c, lisse([[20, -10], [40, 30], [14, 80], [80, 80], [80, -10]]), '#352e44')); peindre(c, rond(0, 0, 58, 13), '#5c5370'); peindre(c, rond(0, 0, 48, 8.5), P.lueur); }],
  ['balai', 'Le Balai', 'Balaie ce qui pèse, garde ce qui vole. Tu peux partir plus légère.', ['#3c6ea4', '#1c2c5c'], (c) => { c.save(); c.rotate(-0.85); balai(c, 18, 0, 0, 0.62); c.restore(); for (const [x, y, q] of [[-44, -58, 8], [46, 44, 7], [-50, 10, 5], [34, -76, 6]]) etoile(c, x, y, q, P.miel, 0.2, 2); }],
  ['chat', 'Le Chat noir', 'On dit qu\'il porte malheur. Il dit que les gens parlent trop. Suis ton instinct.', ['#c07a3c', '#4c2444'], (c) => { const n = '#35304a'; peindre(c, lisse([[30, 60], [64, 40], [56, 4], [66, -6], [44, -2], [46, 30], [24, 44]]), n); peindre(c, lisse([[0, -22], [32, 10], [40, 74, 1], [-40, 74, 1], [-32, 10]]), n); deux((k) => { tranche(c, [[k * 10, -50], [k * 34, -76], [k * 40, -36]], n); tranche(c, [[k * 19, -52], [k * 31, -65], [k * 34, -44]], P.rose, null); }); peindre(c, rond(0, -28, 40, 33), n); deux((k) => { remplir(c, rond(k * 16, -30, 9, 11), P.miel); remplir(c, rond(k * 16, -30, 3, 9), P.encre); ligne(c, [[k * 24, -14], [k * 48, -18]], P.creme, 1.8); ligne(c, [[k * 24, -10], [k * 46, -6]], P.creme, 1.8); }); remplir(c, rond(0, -17, 4, 3), P.rose); ligne(c, [[-7, -11], [0, -8], [7, -11]], P.creme, 2); peindre(c, rond(0, 12, 8), P.miel); }],
  ['baguette', 'La Baguette', 'L\'élan est déjà dans ta main. Il ne manque que le geste.', ['#8a6cc4', '#2c2260'], (c) => { c.save(); c.scale(2.1, 2.1); baguette(c, -10, 22, 0.5, 1); c.restore(); for (const [x, y, q] of [[-42, -40, 7], [-20, -72, 5], [52, 8, 6], [30, 44, 5]]) etoile(c, x, y, q, P.creme, 0.3, 2); }],
  ['boule', 'La Boule de cristal', 'L\'avenir est encore flou, et c\'est une bonne nouvelle : tu peux le dessiner.', ['#5468b0', '#231c52'], (c) => { halo2(c, 0, -8, 90, 'rgba(200,170,255,0.7)'); ombrer(c, rond(0, -8, 52), '#b9a2e6', () => { remplir(c, rond(14, 18, 48, 40), '#8f78cc'); for (const [x, y, q] of [[-12, -16, 9], [18, 0, 6], [-4, 18, 5]]) etoile(c, x, y, q, P.creme, 0.2, 0); }); remplir(c, rond(-24, -32, 10, 6, -0.7), '#ffffff'); ombrer(c, lisse([[-38, 44, 1], [38, 44, 1], [50, 74, 1], [-50, 74, 1]]), P.mielFonce, () => ligne(c, [[-44, 60], [0, 66], [44, 60]], P.bois, 3)); }],
  ['chapeau', 'Le Chapeau', 'Tiens-toi droite, tu portes plus de magie que tu ne crois.', ['#b88a5c', '#543050'], (c) => { ombrer(c, lisse([[-44, 34, 1], [-28, -14], [-6, -60], [42, -78, 1], [24, -44], [30, -4], [44, 34, 1], [0, 46]]), P.canard, () => { remplir(c, lisse([[14, -80], [60, -80], [60, 60], [18, 60]]), P.canardFonce); c.fillStyle = P.miel; c.fillRect(-60, 18, 120, 12); }); ombrer(c, lisse([[-70, 46, 1], [-40, 34], [0, 44], [40, 34], [70, 46, 1], [36, 60], [0, 64], [-36, 60]]), P.canard, () => {}); for (let i = 0; i < 5; i++) peindre(c, rond(-24 + Math.cos(i * 1.2566) * 9, 24 + Math.sin(i * 1.2566) * 9, 7), '#fffaf0', P.encre, 2); remplir(c, rond(-24, 24, 5), P.miel); }],
  ['grimoire', 'Le Grimoire', 'Ta propre histoire mérite d\'être relue. Tu y trouveras une réponse.', ['#7c5a40', '#2e2036'], (c) => { c.save(); c.rotate(-0.1); tranche(c, [[-48, -62], [44, -62], [52, -54], [52, 68], [-48, 68]], PAPIER); ombrer(c, lisse([[-54, -68, 1], [40, -68, 1], [40, 62, 1], [-54, 62, 1]]), ROUGE, () => { c.fillStyle = '#7c2f44'; c.fillRect(-54, -68, 16, 140); }); c.lineWidth = 3; c.strokeStyle = OR; c.strokeRect(-30, -56, 60, 106); lune(c, 0, -6, 17, 1, 0); for (const [x, y] of [[-18, -40], [18, -40], [-18, 34], [18, 34]]) etoile(c, x, y, 6, P.miel, 0, 0); c.restore(); }],
  ['bougie', 'La Bougie', 'Une seule petite flamme suffit pour toute une pièce. Garde la tienne allumée.', ['#8c4c3c', '#2a1630'], (c) => { bougie(c, -34, 62, 52, P.rose); bougie(c, 32, 62, 68, P.canardPale); bougie(c, 0, 72, 96); peindre(c, rond(0, 74, 58, 10), P.mielFonce); }],
  ['herbes', 'Les Herbes', 'Les remèdes les plus simples poussent près de chez toi. Prends soin de ton corps.', ['#a0b878', '#33583f'], (c) => { [-0.7, -0.35, 0, 0.35, 0.7].forEach((a, i) => { ligne(c, [[0, 34], [Math.sin(a) * 90, -Math.cos(a) * 84 + 20]], P.encre, 5); for (let k = 1; k < 5; k++) deux((s) => feuille(c, Math.sin(a) * k * 20, 34 - Math.cos(a) * k * 23, 25, a + s * 0.85, i % 2 ? P.mousse : VERT)); }); ligne(c, [[0, 34], [-12, 78]], P.encre, 6); ligne(c, [[0, 34], [12, 78]], P.encre, 6); peindre(c, lisse([[-16, 28], [16, 28], [14, 44], [-14, 44]]), P.rose); }],
  ['cle', 'La Clé', 'La porte n\'était pas fermée. Pousse-la.', ['#4c8a98', '#1c3050'], (c) => { c.save(); c.rotate(0.35); ligne(c, [[0, -14], [0, 70]], P.encre, 17); tranche(c, [[0, 44], [28, 44], [28, 54], [16, 54], [16, 60], [28, 60], [28, 70], [0, 70]], P.miel); ligne(c, [[0, -14], [0, 68]], P.miel, 10); for (const [x, y] of [[-17, -36], [17, -36], [0, -60]]) { peindre(c, rond(x, y, 16), null, P.encre, 15); } for (const [x, y] of [[-17, -36], [17, -36], [0, -60]]) peindre(c, rond(x, y, 16), null, P.miel, 8); etoile(c, 0, -43, 8, P.creme, 0, 2); c.restore(); }],
  ['miroir', 'Le Miroir', 'Regarde-toi avec les yeux de ceux qui t\'aiment.', ['#b890b8', '#4a2c5c'], (c) => { ligne(c, [[0, 34], [0, 84]], P.encre, 19); ligne(c, [[0, 34], [0, 84]], P.miel, 12); peindre(c, rond(0, -16, 50, 60), P.miel); ombrer(c, rond(0, -16, 38, 48), '#bfe4ee', () => { c.globalAlpha = 0.7; ligne(c, [[-40, 10], [20, -70]], '#ffffff', 12); ligne(c, [[-20, 24], [40, -54]], '#ffffff', 5); c.globalAlpha = 1; }); peindre(c, lisse([[0, -62, 1], [-12, -76], [-5, -84], [0, -78, 1], [5, -84], [12, -76]]), P.rose); }],
  ['potion', 'La Potion', 'Une goutte de patience, deux gouttes de folie. La recette te ressemble.', ['#4c9c8c', '#1c4054'], (c) => { c.save(); c.scale(3.1, 3.1); fiole(c, 0, 5, P.rose, 1, 1); c.restore(); for (const [x, y, r] of [[-30, -56, 6], [28, -70, 9], [42, -40, 5]]) peindre(c, rond(x, y, r), P.rose, P.encre, 2.5); }],
  ['tasse', 'La Tasse de thé', 'Assieds-toi. Le monde tournera très bien sans toi le temps d\'une tasse.', ['#c88c7c', '#4c3054'], (c) => { c.globalAlpha = 0.8; for (const [x, k] of [[-20, 1], [4, -1], [26, 1]]) ligne(c, [[x, -18], [x + 8 * k, -36], [x - 8 * k, -54], [x + 4 * k, -74]], P.creme, 5); c.globalAlpha = 1; peindre(c, rond(0, 64, 62, 11), P.creme); peindre(c, rond(48, 18, 18, 17), null, P.encre, 14); peindre(c, rond(48, 18, 18, 17), null, P.canardPale, 8); ombrer(c, lisse([[-48, -8, 1], [-42, 34], [-20, 60], [20, 60], [42, 34], [48, -8, 1]]), P.canardPale, () => remplir(c, lisse([[22, -20], [26, 30], [4, 70], [70, 70], [70, -20]]), P.canard)); peindre(c, rond(0, -8, 48, 11), P.creme); remplir(c, rond(0, -7, 40, 7), '#b8683a'); etoile(c, -8, 28, 13, P.miel, 0.1, 2); }],
  // La forêt
  ['chouette', 'La Chouette', 'Tu sais déjà. Écoute cette petite voix qui parle la nuit.', ['#4c5a9c', '#1c1c48'], (c) => { const k = '#a9825c'; ligne(c, [[-70, 70], [70, 64]], P.encre, 13); ligne(c, [[-70, 70], [70, 64]], P.bois, 7); ombrer(c, lisse([[0, -58], [42, -40], [46, 24], [0, 66], [-46, 24], [-42, -40]]), k, () => { remplir(c, rond(0, 30, 27, 34), PAPIER); for (let y = 0; y < 4; y++) for (let x = -2; x < 3; x++) ligne(c, [[x * 12 - 5, 12 + y * 12], [x * 12, 17 + y * 12], [x * 12 + 5, 12 + y * 12]], k, 2); }); deux((s) => { tranche(c, [[s * 12, -52], [s * 42, -76], [s * 42, -34]], k); peindre(c, rond(s * 19, -24, 19), PAPIER); remplir(c, rond(s * 18, -24, 10, 12), P.encre); remplir(c, rond(s * 18 - 3, -29, 3.5), '#ffffff'); peindre(c, rond(s * 45, 16, 11, 32, s * 0.25), P.bois); }); tranche(c, [[-7, -14], [7, -14], [0, 2]], P.miel); }],
  ['corbeau', 'Le Corbeau', 'Un message est en chemin. Garde la fenêtre ouverte.', ['#b0645c', '#3a2048'], (c) => { const k = '#3a3650'; ligne(c, [[-6, 46], [-8, 74]], P.encre, 5); ligne(c, [[12, 46], [14, 74]], P.encre, 5); ligne(c, [[-70, 76], [70, 72]], P.bois, 8); ombrer(c, lisse([[-30, -52], [0, -60], [18, -36], [46, 10], [72, 50, 1], [30, 48], [-10, 50], [-34, 18], [-36, -22]]), k, () => remplir(c, lisse([[0, -20], [40, 20], [66, 56], [10, 36], [-8, 8]]), '#575274')); tranche(c, [[-38, -42], [-72, -28], [-38, -26]], P.miel); remplir(c, rond(-19, -38, 7), P.creme); remplir(c, rond(-20, -38, 4), P.encre); tranche(c, [[-92, -32], [-62, -44], [-50, -20], [-80, -8]], PAPIER); peindre(c, rond(-70, -26, 5), ROUGE, null); }],
  ['papillon', 'Le Papillon de nuit', 'Va vers ta lumière, mais garde tes ailes loin des flammes.', ['#6a5ca8', '#241c4c'], (c) => { lune(c, 0, -62, 20, 1, 0); deux((s) => { ombrer(c, lisse([[s * 4, -18], [s * 40, -46], [s * 72, -34, 1], [s * 60, 6], [s * 8, 14]]), '#c8a6dc', () => { remplir(c, rond(s * 42, -20, 13), '#8a62ac'); remplir(c, rond(s * 42, -20, 6), P.miel); }); ombrer(c, lisse([[s * 6, 10], [s * 50, 12], [s * 46, 48], [s * 30, 72, 1], [s * 10, 40]]), '#a884c4', () => remplir(c, rond(s * 32, 30, 8), P.miel)); ligne(c, [[s * 3, -24], [s * 14, -44], [s * 24, -46]], P.encre, 3); }); peindre(c, lisse([[0, -30], [9, -10], [6, 40], [0, 50], [-6, 40], [-9, -10]]), PAPIER); }],
  ['araignee', 'L\'Araignée', 'Fil après fil, tu fabriques quelque chose de grand. N\'arrête pas si près.', ['#5c7488', '#222a48'], (c) => { c.globalAlpha = 0.75; for (let i = 0; i < 8; i++) ligne(c, [[0, -34], [Math.cos(i * 0.785) * 100, -34 + Math.sin(i * 0.785) * 110]], P.creme, 1.8); for (const r of [22, 42, 62]) tranche(c, Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.785) * r, -34 + Math.sin(i * 0.785) * r]), null, P.creme, 1.8); c.globalAlpha = 1; ligne(c, [[0, -34], [0, 14]], P.creme, 2.4); deux((s) => { for (let i = 0; i < 4; i++) ligne(c, [[s * 12, 34 + i * 5], [s * (38 + i * 2), 16 + i * 14], [s * (44 - i * 3), 36 + i * 15]], P.encre, 4.2); }); peindre(c, rond(0, 38, 25, 23), VIOLET); deux((s) => { remplir(c, rond(s * 8, 36, 6, 7.5), P.encre); remplir(c, rond(s * 8 - 2, 33, 2.2), '#ffffff'); remplir(c, rond(s * 16, 46, 4, 2.5), P.rose); }); ligne(c, [[-4, 48], [0, 50], [4, 48]], P.encre, 2.2); }],
  ['crapaud', 'Le Crapaud', 'Ne juge pas trop vite. Sous la bosse, parfois, un prince. Souvent, un ami.', ['#98a85c', '#2c4c3c'], (c) => { const k = '#7c9c54'; peindre(c, rond(0, 70, 70, 12), VERT); deux((s) => peindre(c, rond(s * 42, 46, 22, 20), k)); ombrer(c, lisse([[0, -22], [44, -6], [54, 36], [30, 64], [-30, 64], [-54, 36], [-44, -6]]), k, () => { remplir(c, rond(0, 56, 38, 26), '#d8dc9c'); for (const [x, y] of [[-34, 10], [34, 14], [-40, 30], [26, -4]]) remplir(c, rond(x, y, 5), '#5f7c40'); }); deux((s) => { peindre(c, rond(s * 24, -22, 17), k); peindre(c, rond(s * 24, -22, 11), P.miel, P.encre, 2.5); remplir(c, rond(s * 24, -22, 8, 4), P.encre); remplir(c, rond(s * 38, 18, 7, 4), P.rose); }); ligne(c, [[-26, 18], [0, 30], [26, 18]], P.encre, 3.2); c.save(); c.translate(0, -40); tranche(c, [[-18, 6], [-22, -16], [-9, -6], [0, -22], [9, -6], [22, -16], [18, 6]], P.miel); c.restore(); }],
  ['champignon', 'Le Champignon', 'Ce qui pousse dans l\'ombre n\'est pas moins beau. Laisse-toi le temps.', ['#b8705c', '#3c3048'], (c) => { champignon(c, -38, 74, 1.7, P.miel); champignon(c, 42, 74, 1.4, P.canardPale); champignon(c, 2, 76, 4.2, P.rose); }],
  ['racine', 'La Racine', 'Avant de monter, l\'arbre descend. Souviens-toi d\'où tu viens.', ['#8cae6c', '#4a3028'], (c) => { remplir(c, rond(0, 94, 110, 86), '#5c3c2c'); for (const [x, y, q] of [[-26, -50, 26], [24, -54, 27], [0, -72, 26], [0, -42, 24]]) peindre(c, rond(x, y, q), null, P.encre, 6); for (const [x, y, q] of [[-26, -50, 26], [24, -54, 27], [0, -72, 26], [0, -42, 24]]) remplir(c, rond(x, y, q), VERT); const p = [[[0, -24], [0, 18]], [[0, 12], [-18, 34], [-46, 46], [-58, 76]], [[0, 12], [18, 34], [46, 44], [58, 72]], [[0, 12], [-6, 46], [-18, 86]], [[0, 12], [8, 48], [22, 86]]]; for (const q of p) ligne(c, q, P.encre, 13); for (const q of p) ligne(c, q, P.bois, 7); }],
  ['plume', 'La Plume', 'Pose ce que tu portes. Tout n\'est pas à toi.', ['#88b4cc', '#344a80'], (c) => { c.save(); c.rotate(0.5); ombrer(c, lisse([[0, 74, 1], [-26, 26], [-24, -36], [6, -86, 1], [28, -30], [24, 28]]), '#fffaf0', () => { for (let i = 0; i < 7; i++) { ligne(c, [[2, -50 + i * 16], [-26, -64 + i * 16]], P.argent, 2.4); ligne(c, [[2, -50 + i * 16], [28, -66 + i * 16]], P.argent, 2.4); } }); ligne(c, [[0, 90], [1, 20], [5, -68]], P.mielFonce, 4); c.restore(); }],
  ['oeuf', 'L\'Œuf', 'Quelque chose se prépare, bien au chaud. Ne secoue pas la coquille.', ['#dca878', '#6c3c50'], (c) => { halo2(c, 0, 4, 88, 'rgba(255,235,170,0.8)'); for (let i = 0; i < 9; i++) ligne(c, [[-62 + i * 4, 48 + (i % 3) * 8], [0, 64 + (i % 4) * 5], [62 - i * 4, 46 + (i % 3) * 8]], i % 2 ? P.bois : P.mielFonce, 5); ombrer(c, lisse([[0, -58], [36, -14], [38, 26], [0, 54], [-38, 26], [-36, -14]]), '#cfe8e0', () => { for (const [x, y, q] of [[-14, -18, 7], [14, -6, 9], [-8, 16, 8], [20, 26, 6], [2, -38, 5]]) etoile(c, x, y, q, P.miel, 0.3, 0); }); ligne(c, [[-10, -40], [-2, -30], [-8, -22], [2, -14]], P.encre, 2.6); for (let i = 0; i < 6; i++) ligne(c, [[-60 + i * 6, 58 + (i % 2) * 8], [0, 74 + (i % 2) * 5], [60 - i * 6, 58]], i % 2 ? P.mielFonce : P.miel, 5); }],
  ['graine', 'La Graine', 'Tout ce que tu deviendras tient déjà dans ta main.', ['#6ca07c', '#3c2c30'], (c) => { remplir(c, rond(0, 104, 120, 64), '#5c3c2c'); halo2(c, 0, 54, 60, 'rgba(255,225,120,0.95)'); peindre(c, rond(0, 60, 15, 19), P.mielFonce); remplir(c, rond(-5, 52, 4, 6), P.miel); ligne(c, [[0, 44], [-4, 10], [2, -24]], P.encre, 10); ligne(c, [[0, 44], [-4, 10], [2, -24]], P.mousse, 5); feuille(c, 2, -18, 54, -0.95, P.mousse); feuille(c, 2, -18, 54, 0.95, VERT); etoile(c, 2, -66, 9, P.miel, 0.2, 2); }],
  ['serpent', 'Le Serpent', 'Tu as changé de peau. C\'est normal que l\'ancienne te serre un peu.', ['#c09c54', '#40283c'], (c) => { const q = [[-40, 76], [30, 74], [46, 50], [0, 38], [-42, 22], [-26, -4], [20, -10], [34, -34], [8, -50]]; ligne(c, q, P.encre, 25); ligne(c, q, VERT, 18); for (const [x, y] of [[-20, 76], [14, 76], [43, 58], [14, 41], [-22, 33], [-36, 8], [-4, -8], [27, -18]]) remplir(c, lisse([[x - 6, y, 1], [x, y - 6, 1], [x + 6, y, 1], [x, y + 6, 1]]), P.miel); ligne(c, [[-28, -50], [-44, -46], [-50, -52]], ROUGE, 3); ligne(c, [[-44, -46], [-50, -40]], ROUGE, 3); peindre(c, rond(-6, -54, 25, 18), VERT); remplir(c, rond(-14, -58, 5, 6.5), P.encre); remplir(c, rond(-16, -60, 1.8), '#ffffff'); remplir(c, rond(-6, -46, 5, 3), P.rose); }],
];
const MESSAGES_LUNES = ['Avance d\'un pas, la lumière suivra. Elle t\'a toujours suivie.', 'Accorde-toi une douceur. Le reste peut attendre le dessert.', 'Les mots tout bas comptent autant que les autres. Dis-les.', 'Demande un câlin. Personne ne devine qu\'on a froid.', 'Tu n\'as pas besoin de briller pour qu\'on t\'aime.', 'Chante, même faux. Quelqu\'un fredonne déjà avec toi.', 'Dormir, c\'est aussi avancer. Repose-toi sans t\'excuser.', 'Fais une petite bêtise aujourd\'hui. Une gentille.', 'Change la dernière phrase de l\'histoire que tu te racontes.', 'Entre dans la ronde. Tes pas n\'ont pas à être parfaits.', 'Tu as le droit de râler. Reste juste à portée de bras.', 'Ton brouillon est déjà beau. Montre-le.', 'C\'est dans ta nuit que les étoiles se voient le mieux.', 'Ce que tu cherches te cherche aussi.'];

export const CARTES = [
  ...CARTES_TIREES.map(([id, nom, message, fond, dessin, famille]) => ({ id, nom, message, fond, dessin, groupe: famille ? 'La famille' : 'La magie et la forêt' })),
  ...MESSAGES_LUNES.map((message, m) => ({ id: `lune${m}`, nom: m ? monde(m).nom : 'Blanche', message, monde: m, groupe: 'Les quatorze lunes', fond: null, dessin: (c) => { for (const [x, y, q] of [[-52, -70, 6], [50, -60, 5], [-56, 52, 5], [54, 62, 7], [-30, 80, 4], [26, -84, 4]]) etoile(c, x, y, q, P.miel, 0.2, 0); lune(c, 0, 6, 50, 1, 1, monde(m)); } })),
];
export const parId = new Map(CARTES.map((k) => [k.id, k]));
export const TIREES = CARTES.filter((k) => k.monde === undefined).map((k) => k.id);
if (MESSAGES_LUNES.length !== NB_SOEURS) throw new Error('Une carte par lune');

// Rendez-vous fixes : la famille apparaît à ces tirages-là, La Promesse ferme la marche.
export const RENDEZ_VOUS = { 1: 'pipoute', 3: 'loup', 5: 'harry', 6: 'viggo', 14: 'freres', [TIREES.length]: 'promesse' };
/** Vœux exaucés en tout pour le k-ième tirage : 2, 5, 9, 14… de plus en plus espacés. */
export const voeuxPourTirage = (k) => (k * (k + 3)) / 2;
/** La carte du tirage k, au hasard parmi celles qui manquent. */
export function carteSuivante(k, acquises, rng) {
  const fixe = RENDEZ_VOUS[k];
  if (fixe && !acquises.includes(fixe)) return fixe;
  const reservees = Object.values(RENDEZ_VOUS);
  const reste = TIREES.filter((id) => !acquises.includes(id) && !reservees.includes(id));
  return reste.length ? rng.pick(reste) : TIREES.find((id) => !acquises.includes(id)) ?? null;
}

// ---------- Dessin d'une carte, 200 x 320 ----------
const ARCHE = () => { const p = new Path2D(); p.moveTo(22, 252); p.lineTo(22, 96); p.bezierCurveTo(22, 46, 62, 30, 100, 24); p.bezierCurveTo(138, 30, 178, 46, 178, 96); p.lineTo(178, 252); p.closePath(); return p; };
function fondCarte(c, k) { const p = new Path2D(); p.roundRect(2, 2, 196, 316, 18); c.fillStyle = k; c.fill(p); c.lineWidth = 4; c.strokeStyle = P.encre; c.stroke(p); const q = new Path2D(); q.roundRect(9, 9, 182, 302, 12); c.lineWidth = 2.5; c.strokeStyle = OR; c.stroke(q); }
export const imageCarte = (id) => image(200, 320, (c) => {
  const k = parId.get(id), [haut, bas] = k.fond ?? [monde(k.monde).ciel[2], monde(k.monde).ciel[0]].map((v) => `rgb(${v})`), a = ARCHE();
  fondCarte(c, P.canardFonce);
  for (const [x, y, q] of [[28, 30, 6], [172, 30, 6]]) etoile(c, x, y, q, OR, 0, 0);
  c.save(); c.clip(a);
  const g = c.createLinearGradient(0, 24, 0, 252); g.addColorStop(0, haut); g.addColorStop(1, bas); c.fillStyle = g; c.fillRect(0, 0, 200, 320);
  c.translate(100, 146);
  c.globalAlpha = 0.1; c.fillStyle = '#fff3dc'; for (let i = 0; i < 14; i++) { c.rotate(0.4488); c.beginPath(); c.moveTo(0, 0); c.lineTo(-14, -190); c.lineTo(14, -190); c.fill(); } c.globalAlpha = 1;
  c.save(); k.dessin(c); c.restore();
  c.restore();
  c.lineWidth = 7; c.strokeStyle = P.encre; c.stroke(a); c.lineWidth = 3; c.strokeStyle = OR; c.stroke(a);
  const b = new Path2D(); b.roundRect(18, 260, 164, 42, 12); peindre(c, b, PAPIER, P.encre, 3);
  c.fillStyle = P.encre; c.textAlign = 'center'; c.textBaseline = 'middle';
  let t = 21; do { c.font = `800 ${t}px ui-rounded, "Trebuchet MS", sans-serif`; t--; } while (c.measureText(k.nom).width > 150);
  c.fillText(k.nom, 100, 282);
}, 2);
export const imageDos = () => image(200, 320, (c) => {
  fondCarte(c, P.canard);
  c.save(); const z = new Path2D(); z.roundRect(16, 16, 168, 288, 8); c.clip(z); c.globalAlpha = 0.25; c.strokeStyle = P.lueur; c.lineWidth = 2;
  for (let i = -8; i < 16; i++) { c.beginPath(); c.moveTo(i * 26, 0); c.lineTo(i * 26 + 320, 320); c.moveTo(i * 26, 320); c.lineTo(i * 26 + 320, 0); c.stroke(); } c.restore();
  peindre(c, rond(100, 160, 60), P.canardFonce); c.lineWidth = 3; c.strokeStyle = OR; c.stroke(rond(100, 160, 53));
  c.save(); c.translate(100, 160); peindre(c, lisse([[12, -38, 1], [-18, -30], [-34, 0], [-18, 30], [12, 38, 1], [-8, 16], [-8, -16]]), P.miel); etoile(c, 18, 0, 13, P.creme, 0.1); c.restore();
  for (const [x, y] of [[40, 46], [160, 46], [40, 274], [160, 274]]) etoile(c, x, y, 10, OR, 0, 2);
}, 2);
