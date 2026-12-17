// La boutique de Couac, le procès de Pipou et la cabane sous la pluie.
import { rng, clamp } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { imageTete, imageHabitant } from './decor-suite.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, lueur, poser, objet, bouton, sur, img, dist, TAU } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';
import { TROUVAILLES, imageTrouvaille } from './trouvailles.js';

// ---------- La boutique de Couac ----------
const PAYER = { x: 326, y: 466, w: 240, h: 56 }, AUTRE = { x: 776, y: 400, w: 168, h: 52 }, ADIEU = { x: 776, y: 466, w: 168, h: 56 }, ETAL = [256, 446, 636];
const PIRE = ['J\'ai pire. Regardez !', 'Le fond du carton, alors.', 'Ça, personne n\'en a voulu. Même moi.', 'Attention, qualité moyenne.'];
const boutique = {
  nom: 'La boutique de Couac', energie: 0, fond: ['#7c4a38', '#c88a5c'], consigne: 'Touche un objet. Tout est inutile, rien n\'est remboursé.',
  creer: (corse, livre, n, vus) => { const s = { eu: (vus.couac ??= []), offre: [], k: -1, dit: 'Bienvenue ! Ici, rien ne sert.', t: 0, achats: 0, coeurs: 0, rouge: 0 }; boutique.etaler(s); return s; },
  etaler(s) { const libres = TROUVAILLES.map((_, k) => k).filter((k) => !s.eu.includes(k) && !s.offre.includes(k)), reste = TROUVAILLES.map((_, k) => k).filter((k) => !libres.includes(k) && !s.offre.includes(k)); s.offre = [...rng.shuffle(libres), ...rng.shuffle(reste)].slice(0, 3); s.k = -1; },
  dire(s, x) { s.dit = x; s.t = 0; son.voix('couac'); },
  maj(s, dt, p, o) {
    s.t += dt; s.rouge = Math.max(0, s.rouge - dt);
    if (s.coeurs && (s.coeurs -= dt) <= 0) { // payé : l'objet est à elle
      s.coeurs = 0; s.rouge = 4; const k = s.offre[s.k]; if (!s.eu.includes(k)) s.eu.push(k); s.achats++; son.palier(); o.eclat(ETAL[s.k], 380, 26); this.dire(s, TROUVAILLES[k].apres); s.offre[s.k] = -1; s.k = -1; if (s.offre.every((q) => q < 0)) { s.offre = []; this.etaler(s); }
    }
    if (!p.pressed || s.coeurs) return;
    if (s.achats && sur(p, ADIEU)) { s.fini = true; return; }
    if (sur(p, AUTRE)) { this.etaler(s); son.page(); this.dire(s, s.eu.length >= TROUVAILLES.length ? 'Vous avez tout. Je vous vends la boutique ?' : PIRE[rng.int(0, PIRE.length - 1)]); return; }
    if (s.k >= 0 && sur(p, PAYER)) { s.coeurs = 1; son.calin(); return; }
    const i = ETAL.findIndex((x, j) => s.offre[j] >= 0 && Math.abs(p.x - x) < 92 && p.y > 296 && p.y < 462);
    if (i >= 0) { s.k = i; this.dire(s, TROUVAILLES[s.offre[i]].vante); }
  },
  dessin(c, s, t) {
    for (const y of [150, 238]) { ligne(c, [[40, y], [330, y]], P.encre, 14); ligne(c, [[40, y], [330, y]], P.bois, 8); ligne(c, [[640, y], [924, y]], P.encre, 14); ligne(c, [[640, y], [924, y]], P.bois, 8); }
    TROUVAILLES.forEach((_, k) => { if (k < 16 && !s.offre.includes(k) && !s.eu.includes(k)) poser(c, imageTrouvaille(k), (k % 8 < 4 ? 76 : 394) + (k % 8) * 72, k < 8 ? 116 : 204, 0.68); });
    carre(c, 380, 88, 200, 44, 12, P.miel, P.encre, 4); ecrire(c, 'CHEZ COUAC', 480, 111, 23, P.encre);
    poser(c, img('couacB', () => imageHabitant(14)), 480, 268 + Math.sin(t * 2) * 2 - (s.rouge ? Math.abs(Math.sin(t * 6)) * 8 : 0), 1.9);
    if (s.rouge) { c.globalAlpha = Math.min(0.75, s.rouge); for (const x of [452, 506]) remplir(c, rond(x, 232, 10, 6), '#ff7a94'); c.globalAlpha = 1; }
    ombrer(c, lisse([[110, 372, 1], [850, 372, 1], [890, 560, 1], [70, 560, 1]]), '#8a5230', () => { for (let i = 0; i < 9; i++) ligne(c, [[90 + i * 100, 390], [70 + i * 104, 560]], '#6e3e22', 3); }); carre(c, 92, 356, 776, 30, 12, '#b87444', P.encre, 5);
    s.offre.forEach((k, i) => {
      if (k < 0) return;
      const ici = s.k === i, h = ici ? Math.abs(Math.sin(t * 4)) * 8 : 0; if (ici) lueur(c, ETAL[i], 330, 100, 0.7); poser(c, imageTrouvaille(k), ETAL[i], 326 - h, 1.2);
      carre(c, ETAL[i] - 89, 392, 178, 58, 12, ici ? P.miel : P.creme, P.encre, 3.5); ecrire(c, TROUVAILLES[k].nom, ETAL[i], 411, TROUVAILLES[k].nom.length > 18 ? 15 : 18, P.encre); ecrire(c, TROUVAILLES[k].prix, ETAL[i], 435, 15, '#8a3a1c');
    });
    dessinerPipoute(c, 80, 528, 0.62, t, s.coeurs ? 'salut' : 'repos', { regard: 1 });
    if (s.coeurs) for (let i = 0; i < 6; i++) { const k = clamp((1 - s.coeurs) * 1.6 - i * 0.12, 0, 1); if (k <= 0 || k >= 1) continue; const x = 80 + (470 - 80) * k, y = 420 - 170 * k - Math.sin(k * Math.PI) * 90; c.save(); c.translate(x, y); c.scale(1.5, 1.5); peindre(c, COEUR, P.rose, P.encre, 2.5); c.restore(); }
    if (s.dit && s.t < 6) dessinerBulle(c, 480, 196, t, s.dit, 30);
    if (s.k >= 0 && !s.coeurs) bouton(c, PAYER, TROUVAILLES[s.offre[s.k]].prix === 'rien' ? 'Payer : rien' : `Payer : ${TROUVAILLES[s.offre[s.k]].prix}`);
    bouton(c, AUTRE, 'Autre chose ?'); if (s.achats) bouton(c, ADIEU, 'Au revoir !');
  },
  avance: (s) => `${s.eu.length} / ${TROUVAILLES.length} trouvailles`,
};
const COEUR = lisse([[0, 10, 1], [-11, -1], [-10, -10], [-3, -10], [0, -4, 1], [3, -10], [10, -10], [11, -1]]);

// ---------- Le procès ----------
const AFFAIRES = [
  { titre: 'L\'affaire du biscuit', debut: [['viggo', 'Silence ! Le procès du biscuit est ouvert.'], ['harry', 'Mon client est innocent. Enfin, je crois.'], ['loup', 'Je n\'ai rien mangé depuis au moins dix minutes.'], ['viggo', 'Maman, montre-nous les preuves.']],
    pieces: [['biscuit', ['viggo', 'Des miettes dans ta barbe !'], ['loup', 'C\'est ma barbe qui a faim. Pas moi.']], ['page', ['viggo', 'Un mot : « Pardon, il était trop bon. Pipou. »'], ['harry', 'Ça peut être n\'importe quel Pipou !']], ['tasse', ['viggo', 'Une tasse de lait, vide.'], ['loup', 'Elle est tombée. Dans ma bouche.']]],
    fin: [['harry', 'Regardez ses yeux ! On dirait deux biscuits.'], ['loup', 'Tu ne m\'aides pas.'], ['viggo', 'COUPABLE ! Maman, choisis sa peine.']] },
  { titre: 'L\'affaire de la chaussette', debut: [['viggo', 'Affaire de la chaussette gauche. Levez-vous !'], ['harry', 'Mon client n\'a même pas de pieds.'], ['loup', 'J\'en ai quatre, Harry.'], ['harry', 'Objection !'], ['viggo', 'Maman, les preuves, s\'il te plaît.']],
    pieces: [['chaussette', ['viggo', 'Retrouvée dans ton panier !'], ['loup', 'Elle avait froid. Je l\'ai adoptée.']], ['pelote', ['viggo', 'Et tu lui as tricoté une copine.'], ['loup', 'Elle s\'appelle Droite.']], ['page', ['viggo', 'Un dessin de toi avec la chaussette.'], ['harry', 'C\'est un très joli dessin, Monsieur le juge.']]],
    fin: [['loup', 'Je les aime toutes les deux.'], ['harry', 'J\'ai la larme à l\'œil. Je perds, mais c\'est beau.'], ['viggo', 'COUPABLE ! Maman, choisis sa peine.']] },
  { titre: 'L\'affaire du grand prout', debut: [['viggo', 'Affaire du grand prout de mardi.'], ['harry', 'Mon client accuse le balai.'], ['loup', 'Le balai ne dit pas non.'], ['viggo', 'Ouvrez les fenêtres. Et montrez les preuves.']],
    pieces: [['nuage', ['viggo', 'Le nuage sentait la soupe.'], ['loup', 'C\'est un compliment pour la soupe.']], ['fleur', ['viggo', 'La fleur s\'est évanouie.'], ['harry', 'Elle était très fatiguée !']], ['note', ['viggo', 'Un témoin a entendu une note.'], ['loup', 'J\'ai l\'oreille musicale. Et pas que l\'oreille.']]],
    fin: [['harry', 'Monsieur le juge, toi aussi, jeudi…'], ['viggo', 'On ne parle pas de jeudi !'], ['viggo', 'COUPABLE ! Maman, choisis sa peine.']] },
  { titre: 'L\'affaire de la couverture', debut: [['viggo', 'Cette nuit, Maman a eu froid aux pieds.'], ['harry', 'Mon client dormait. Il ne peut pas voler en dormant.'], ['loup', 'Je suis très doué en dormant.'], ['viggo', 'Voyons les preuves.']],
    pieces: [['reve', ['viggo', 'Tu étais roulé dedans comme un nem.'], ['loup', 'C\'est elle qui m\'a attrapé.']], ['luciole', ['viggo', 'La luciole a tout vu.'], ['harry', 'Elle clignote ! On ne peut pas lui faire confiance.']], ['fleur', ['viggo', 'Au matin, tu as laissé une fleur sur l\'oreiller.'], ['loup', 'Ça, c\'est vrai.']]],
    fin: [['harry', 'Un voleur qui laisse des fleurs, c\'est un amoureux !'], ['viggo', 'Alors : COUPABLE d\'amour. Maman, choisis sa peine.']] },
];
const BISOUS = { x: 210, y: 440, w: 250, h: 66 }, CHATOUILLES = { x: 500, y: 440, w: 250, h: 66 }, PREUVES = [390, 480, 570];
const CRIS = { bisous: ['Oh non. Quelle horreur. Encore.', 'Je mérite pire. Beaucoup plus.', 'Celui-là ne comptait pas.', 'J\'avoue tout ! Continue.', 'J\'ai aussi volé une crêpe.', 'La justice est belle.'], chatouilles: ['Hi hi ! Pas les côtes !', 'Ha ha ! Je parlerai !', 'C\'est le balai ! C\'est le balai !', 'Hou hou ! Pitié !', 'Je rends les miettes !', 'Aïe, mon honneur !'] };
const proces = {
  nom: 'Le procès de Pipou', energie: 0, fond: ['#4a3550', '#8a5a5c'], consigne: 'Touche pour avancer. Les loulous rendent la justice.',
  creer: (corse, livre, n, vus) => { const k = (vus.proces ?? -1) + 1; vus.proces = k; return { a: k % AFFAIRES.length, etat: 'parle', file: [...AFFAIRES[k % AFFAIRES.length].debut], suite: 'preuves', vues: [], peine: '', n: 0, t: 0, coup: 0, ri: 0 }; },
  maj(s, dt, p, o) {
    const avant = s.t; s.t += dt; s.coup = Math.max(0, s.coup - dt * 3); s.ri = Math.max(0, s.ri - dt);
    const A = AFFAIRES[s.a];
    if (s.etat === 'parle') {
      if (avant < 0.05 && s.t >= 0.05) { const [qui, quoi] = s.file[0]; son.voix(qui); if (/Silence|COUPABLE|ouvert|Levez/.test(quoi)) { s.coup = 1; son.coeur(); } }
      if (p.pressed && s.t > 0.35) { s.t = 0; s.file.shift(); son.page(); if (!s.file.length) { s.etat = s.suite; if (s.suite === 'fin') s.fini = true; } }
    } else if (s.etat === 'preuves') {
      const i = p.pressed ? PREUVES.findIndex((x, j) => !s.vues.includes(j) && Math.abs(p.x - x) < 46 && p.y > 380) : -1;
      if (i >= 0) { s.vues.push(i); o.eclat(PREUVES[i], 440, 14); s.file = [A.pieces[i][1], A.pieces[i][2]]; if (s.vues.length === 3) s.file.push(...A.fin); s.suite = s.vues.length === 3 ? 'peine' : 'preuves'; s.etat = 'parle'; s.t = 0; s.montre = A.pieces[i][0]; }
    } else if (s.etat === 'peine') {
      const x = p.pressed && s.t > 0.4 ? (sur(p, BISOUS) ? 'bisous' : sur(p, CHATOUILLES) ? 'chatouilles' : '') : '';
      if (x) { s.peine = x; s.etat = 'execution'; s.t = 0; s.coup = 1; son.palier(); }
    } else if (s.etat === 'execution' && p.pressed && p.y > 90) {
      s.n++; s.ri = 1.1; o.eclat(p.x, p.y, 10); son.note(rng.int(2, 8)); if (s.peine === 'bisous') son.calin(); else son.voix('loup');
      if (s.n >= 8) { s.etat = 'parle'; s.t = 0; s.suite = 'fin'; s.file = s.peine === 'bisous' ? [['loup', 'Je recommencerai. C\'est une promesse.'], ['viggo', 'Justice est faite ! On goûte ?']] : [['loup', 'J\'ai ri. Mais j\'étais digne.'], ['harry', 'Il a pleuré de rire dans ma manche.']]; }
    }
  },
  dessin(c, s, t) {
    const A = AFFAIRES[s.a], dit = s.etat === 'parle' ? s.file[0] : null, parle = (q) => dit?.[0] === q;
    for (let i = 0; i < 9; i++) carre(c, 8 + i * 106, 96, 98, 300, 8, 'rgba(0,0,0,0.1)', null);
    remplir(c, lisse([[-20, 420, 1], [980, 420, 1], [980, 560, 1], [-20, 560, 1]]), '#6a4030');
    if (s.etat === 'execution' || s.suite === 'fin') { this.peine(c, s, t, dit); return; }
    // Le juge, sa perruque et son maillet
    loulou(c, 'viggo', 480, 366 - (parle('viggo') ? Math.abs(Math.sin(t * 8)) * 5 : 0), 0.95, false, 1); perruque(c, 480, 366 - (parle('viggo') ? Math.abs(Math.sin(t * 8)) * 5 : 0) - 140 * 0.95);
    ombrer(c, lisse([[366, 296, 1], [594, 296, 1], [584, 424, 1], [376, 424, 1]]), '#8a5230', () => { etoile(c, 480, 358, 30, P.miel, 0, 3); }); carre(c, 354, 282, 252, 22, 9, '#b87444', P.encre, 5);
    c.save(); c.translate(580, 280); c.rotate(-0.9 * (1 - s.coup) * (s.coup ? 1 : 0.5)); ligne(c, [[0, 0], [-54, -8]], P.encre, 11); ligne(c, [[0, 0], [-54, -8]], P.bois, 6); carre(c, -78, -30, 28, 44, 7, P.bois, P.encre, 4); c.restore();
    // L'avocat
    loulou(c, 'harry', 770, 508 - (parle('harry') ? Math.abs(Math.sin(t * 8)) * 10 : 0), 1.05, parle('harry'), -1); peindre(c, lisse([[756, 424, 1], [784, 424, 1], [778, 462, 1], [770, 452, 1], [762, 462, 1]]), '#ffffff', P.encre, 3);
    // L'accusé
    dessinerLoup(c, 196, 492, 1.4, t, 'assis', { regard: 1, sansOmbre: true }); for (let i = 0; i < 5; i++) { ligne(c, [[96 + i * 50, 424], [96 + i * 50, 520]], P.encre, 13); ligne(c, [[96 + i * 50, 424], [96 + i * 50, 520]], P.bois, 7); } carre(c, 72, 412, 248, 22, 9, '#b87444', P.encre, 5);
    // Les preuves
    carre(c, 334, 470, 292, 22, 9, '#a8683c', P.encre, 5);
    PREUVES.forEach((x, i) => { const vu = s.vues.includes(i), m = s.etat === 'preuves' && !vu; if (m) lueur(c, x, 440, 50, 0.5 + Math.sin(t * 4 + i) * 0.2); c.globalAlpha = vu ? 0.45 : 1; poser(c, objet(A.pieces[i][0]), x, 440 - (m ? Math.abs(Math.sin(t * 3 + i)) * 7 : 0), 1); c.globalAlpha = 1; carre(c, x - 11, 494, 22, 24, 5, P.creme, P.encre, 2.5); ecrire(c, String(i + 1), x, 507, 15, P.encre); });
    ecrire(c, A.titre, 700, 34, 22, P.miel);
    if (dit) { dessinerBulle(c, { viggo: 480, harry: 770, loup: 210 }[dit[0]], { viggo: 168, harry: 276, loup: 250 }[dit[0]], t, dit[1], 20); if (s.t > 1.2) { c.globalAlpha = 0.5 + Math.sin(t * 4) * 0.3; ecrire(c, 'Touche pour la suite', 852, 526, 15); c.globalAlpha = 1; } }
    if (s.etat === 'preuves') ecrire(c, 'Touche une preuve', 480, 398, 18);
    if (s.etat === 'peine') { carre(c, 190, 424, 580, 98, 24, 'rgba(43,30,58,0.88)', null); bouton(c, BISOUS, 'Des bisous'); bouton(c, CHATOUILLES, 'Des chatouilles'); }
  },
  peine(c, s, t, dit) {
    const b = s.peine === 'bisous', k = s.ri;
    peindre(c, rond(480, 506, 300, 28), '#c8708c', P.encre, 5); lueur(c, 480, 330, 260, 0.45);
    c.save(); c.translate(480, 500); if (k && !b) c.rotate(Math.sin(t * 30) * 0.06); dessinerLoup(c, 0, 0, 1.85, t, k || b ? 'joie' : 'assis', { sansOmbre: true }); c.restore();
    if (b) { dessinerPipoute(c, 250, 510, 0.95, t, 'salut', { regard: 1 }); loulou(c, 'viggo', 740, 508, 0.82, true, -1); loulou(c, 'harry', 850, 508, 0.82, true, -1); for (let i = 0; i < Math.min(8, s.n); i++) { c.save(); c.translate(480 + Math.cos(i * 2.4) * 78, 330 + Math.sin(i * 2.4) * 62); c.rotate(Math.cos(i) * 0.4); c.scale(1.3, 1.3); peindre(c, COEUR, '#e8486a', P.encre, 2.5); c.restore(); } } else {
      for (const [q, x, d] of [['viggo', 268, 1], ['harry', 692, -1]]) { loulou(c, q, x, 510 - Math.abs(Math.sin(t * 7 + d)) * 8, 1, true, d); c.save(); c.translate(x + d * 78, 420); c.rotate(d * (0.5 + Math.sin(t * 14) * 0.3)); peindre(c, lisse([[0, 24, 1], [-9, 0], [0, -34, 1], [9, 0]]), '#ffffff', P.encre, 3); c.restore(); } dessinerPipoute(c, 90, 520, 0.75, t, 'salut', { regard: 1 }); }
    if (dit) dessinerBulle(c, { loup: 480, viggo: b ? 740 : 268, harry: b ? 850 : 692 }[dit[0]], dit[0] === 'loup' ? 146 : 284, t, dit[1], 20); else { if (k > 0) dessinerBulle(c, 480, 146, t, CRIS[s.peine][(s.n - 1) % 6], 20); ecrire(c, b ? 'Touche Pipou pour l\'embrasser' : 'Touche Pipou pour le chatouiller', 480, 528, 17); }
  },
  avance: (s) => (s.etat === 'execution' ? `${s.n} / 8` : ''),
};
/** La perruque du juge. x, y : le milieu du visage. */
function perruque(c, x, y) { const q = []; for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; q.push([x + Math.cos(a) * 46, y - 10 + Math.sin(a) * 42, 15]); } for (const d of [-1, 1]) for (let i = 1; i < 4; i++) q.push([x + d * 52, y - 10 + i * 20, 13]); for (const [a, b, r] of q) peindre(c, rond(a, b, r), null, P.encre, 5); for (const [a, b, r] of q) remplir(c, rond(a, b, r), '#f4f0e8'); for (const [a, b, r] of q) { c.lineWidth = 2; c.strokeStyle = '#c8c0b4'; c.stroke(rond(a, b, r * 0.45)); } }

// ---------- La cabane sous la pluie ----------
const coussin = (k, k2) => (c) => { ombrer(c, lisse([[-30, -20], [0, -22], [30, -20], [35, 0], [30, 20], [0, 22], [-30, 20], [-35, 0]]), k, () => remplir(c, lisse([[-40, 8], [40, 4], [40, 30], [-40, 30]]), k2)); peindre(c, rond(0, 0, 4), P.creme, P.encre, 2); };
const MEUBLES = [
  coussin('#f0909c', '#d8707e'), coussin('#f7bb4f', '#e09a34'), coussin('#5fb09c', '#3f8c7c'), coussin('#9a84d0', '#7a64b0'),
  (c, t) => { c.globalAlpha = 0.4 + Math.sin(t * 5) * 0.1; remplir(c, rond(0, -22, 34), '#ffd98a'); c.globalAlpha = 1; carre(c, -11, -8, 22, 36, 5, P.creme, P.encre, 3.5); peindre(c, lisse([[0, -30 + Math.sin(t * 9) * 2, 1], [8, -16], [0, -9], [-8, -16]]), '#ffb03a', P.encre, 2.5); },
  (c, t) => { for (const i of [-1, 1]) { const k = (t * 0.5 + i * 0.25 + 1) % 1; c.globalAlpha = Math.sin(k * Math.PI) * 0.7; ligne(c, [[i * 7, -18 - k * 18], [i * 7 + 5, -26 - k * 18], [i * 7, -34 - k * 18]], '#ffffff', 3); } c.globalAlpha = 1; c.lineWidth = 9; c.strokeStyle = P.encre; c.stroke(rond(22, 4, 9)); c.lineWidth = 4; c.strokeStyle = '#e07a8c'; c.stroke(rond(22, 4, 9)); ombrer(c, lisse([[-22, -14, 1], [20, -14, 1], [15, 22, 1], [-17, 22, 1]]), '#e07a8c', () => {}); peindre(c, rond(-1, -13, 20, 5), '#b8743a', P.encre, 3); },
  (c) => { ombrer(c, lisse([[-14, 10, 1], [14, 10, 1], [10, 32, 1], [-10, 32, 1]]), '#c8784c', () => {}); for (const [x, y, a] of [[-14, -10, -0.7], [14, -12, 0.7], [0, -20, 0], [-8, 0, -0.4], [9, 0, 0.4]]) peindre(c, rond(x, y, 7, 15, a), P.mousse, P.encre, 3); },
  (c) => { c.save(); c.rotate(-0.12); carre(c, -28, 8, 56, 13, 3, '#4a7ab0', P.encre, 3); carre(c, -24, -6, 50, 13, 3, '#e0566e', P.encre, 3); carre(c, -28, -20, 52, 13, 3, P.miel, P.encre, 3); c.restore(); },
];
const PAR_PAGE = 8, PLACE = (i) => ({ x: 48 + (i % 2) * 76, y: 128 + (i >> 1) * 80 }), SUITE = { x: 14, y: 440, w: 146, h: 44 }, RETIRER = { x: 800, y: 354, w: 144, h: 48 }, ECOUTER = { x: 800, y: 410, w: 144, h: 48 }, FINI = { x: 800, y: 466, w: 144, h: 52 }, VITRE = { x: 300, y: 104, w: 360, h: 190 };
const MURMURES = ['Ploc. Ploc. Ploc.', 'Écoute, il pleut sur le toit.', 'Ici, il fait chaud.', 'On n\'attend personne.', 'La tisane est juste comme il faut.', 'Pipou a déjà un œil fermé.', 'Il peut pleuvoir longtemps.', 'Rien à faire. Quelle chance.'], PLUIES = ['Pluie toute fine', 'Bonne grosse pluie', 'Orage, très loin'];
const meuble = (c, k, t) => { if (k < MEUBLES.length) MEUBLES[k](c, t); else poser(c, imageTrouvaille(k - MEUBLES.length), 0, 0, 1); };
const cabane = {
  nom: 'La cabane sous la pluie', energie: 0, fond: ['#4a3040', '#7c5040'], consigne: 'Pose ce que tu veux. Touche la fenêtre pour changer la pluie.',
  creer: (corse, livre, n, vus) => { const eu = (vus.couac ?? []).map((k) => MEUBLES.length + k); return { choix: [...MEUBLES.keys(), ...eu], page: 0, k: 0, g: (vus.cabane ??= []), main: -1, pluie: vus.pluie ?? 1, vus, grain: 0, ecoute: 0, tonnerre: 12, gouttes: Array.from({ length: 70 }, (_, i) => ({ x: (i * 137) % 360, y: (i * 71) % 190, v: 200 + (i * 29) % 160 })), eclair: 0 }; },
  maj(s, dt, p, o) {
    if ((s.grain -= dt) <= 0) { s.grain = 0.24; son.pluie(s.pluie); }
    for (const g of s.gouttes) { g.y += g.v * (0.7 + s.pluie * 0.4) * dt; if (g.y > 190) g.y -= 200; }
    s.eclair = Math.max(0, s.eclair - dt); if (s.pluie === 2 && (s.tonnerre -= dt) <= 0) { s.tonnerre = rng.range(14, 26); s.eclair = 1.2; son.tonnerre(); }
    if (s.ecoute) { s.ecoute += dt; if (p.pressed && s.ecoute > 0.5) { s.ecoute = 0; son.page(); } return; }
    if (s.main >= 0) { const g = s.g[s.main]; if (p.down) { g[1] = Math.round(clamp(p.x, 200, 780)); g[2] = Math.round(clamp(p.y, 100, 520)); } else { s.main = -1; son.note(2); } return; }
    if (!p.pressed) return;
    const vues = s.choix.slice(s.page * PAR_PAGE, (s.page + 1) * PAR_PAGE), i = vues.findIndex((_, j) => dist(PLACE(j), p) < 37);
    if (i >= 0) { s.k = vues[i]; son.page(); return; }
    if (s.choix.length > PAR_PAGE && sur(p, SUITE)) { s.page = (s.page + 1) % Math.ceil(s.choix.length / PAR_PAGE); son.page(); return; }
    if (sur(p, RETIRER)) { s.g.pop(); son.page(); return; } if (sur(p, ECOUTER)) { s.ecoute = 0.01; son.motDoux(); return; } if (sur(p, FINI)) { s.fini = true; return; }
    if (p.x < 180 || p.x > 790 || p.y < 92) return;
    const j = s.g.findLastIndex((g) => Math.hypot(g[1] - p.x, g[2] - p.y) < 30); if (j >= 0) { s.g.push(...s.g.splice(j, 1)); s.main = s.g.length - 1; return; }
    if (sur(p, VITRE)) { s.pluie = s.vus.pluie = (s.pluie + 1) % 3; o.mot(480, 160, PLUIES[s.pluie]); son.note(3); return; }
    if (s.g.length < 40) { s.g.push([s.k, Math.round(p.x), Math.round(p.y)]); son.note(s.k % 9); o.eclat(p.x, p.y, 5); s.main = s.g.length - 1; }
  },
  dessin(c, s, t) {
    for (let i = 0; i < 12; i++) { carre(c, i * 82 - 10, 60, 80, 360, 4, i % 2 ? '#8a5a3e' : '#80523a', null); } for (const d of [-1, 1]) { ligne(c, [[480, 20], [480 + d * 520, 230]], P.encre, 34); ligne(c, [[480, 20], [480 + d * 520, 230]], '#5c3624', 26); }
    // La fenêtre et la pluie
    const V = VITRE; c.save(); c.beginPath(); c.roundRect(V.x, V.y, V.w, V.h, 18); c.clip(); const g = c.createLinearGradient(0, V.y, 0, V.y + V.h); g.addColorStop(0, '#2c3a64'); g.addColorStop(1, '#5c7494'); c.fillStyle = g; c.fillRect(V.x, V.y, V.w, V.h);
    for (const [x, y, r] of [[340, 290, 60], [430, 300, 50], [560, 294, 66], [640, 300, 50]]) remplir(c, rond(x, y, r, r * 0.8), '#2c4a50'); if (s.eclair) { c.globalAlpha = Math.max(0, s.eclair - 0.7) * 0.6; c.fillStyle = '#fff4d8'; c.fillRect(V.x, V.y, V.w, V.h); c.globalAlpha = 1; }
    c.lineWidth = 2.4; c.lineCap = 'round'; c.strokeStyle = 'rgba(210,232,250,0.65)'; c.beginPath(); for (let i = 0; i < [26, 48, 70][s.pluie]; i++) { const q = s.gouttes[i]; c.moveTo(V.x + q.x, V.y + q.y); c.lineTo(V.x + q.x - 3, V.y + q.y + 13 + s.pluie * 4); } c.stroke();
    for (let i = 0; i < 12; i++) { const k = (t * 0.05 + i * 0.083) % 1; remplir(c, rond(V.x + 20 + (i * 97) % 330, V.y + k * 190, 3, 4.5), 'rgba(230,244,255,0.7)'); } c.restore();
    c.lineWidth = 16; c.strokeStyle = P.encre; c.beginPath(); c.roundRect(V.x, V.y, V.w, V.h, 18); c.stroke(); c.lineWidth = 9; c.strokeStyle = '#c88a5c'; c.stroke(); for (const l of [[[480, V.y + 5], [480, V.y + V.h - 5]], [[V.x + 5, V.y + 95], [V.x + V.w - 5, V.y + 95]]]) { ligne(c, l, P.encre, 11); ligne(c, l, '#c88a5c', 5); }
    remplir(c, lisse([[-20, 404, 1], [980, 404, 1], [980, 560, 1], [-20, 560, 1]]), '#6a4030'); ligne(c, [[-20, 404], [980, 404]], P.encre, 5); peindre(c, rond(480, 478, 280, 44), '#b8606c', P.encre, 5); c.lineWidth = 4; c.strokeStyle = '#e8a0a0'; c.stroke(rond(480, 478, 246, 34)); lueur(c, 480, 420, 300, 0.4 + Math.sin(t * 2) * 0.04);
    for (let i = 0; i < 11; i++) { const x = 218 + i * 52, y = 84 + Math.sin((i / 10) * Math.PI) * 14; lueur(c, x, y, 22, 0.5 + Math.sin(t * 2 + i) * 0.25); remplir(c, rond(x, y, 5), [P.miel, P.rose, P.lueur][i % 3]); }
    dessinerPipoute(c, 430, 488, 0.82, t, s.ecoute > 8 ? 'dodo' : 'repos', { regard: 1 }); dessinerLoup(c, 540, 488, 1.25, t, s.ecoute > 8 ? 'dodo' : 'assis', { regard: -1 });
    for (const [k, x, y] of s.g) { c.save(); c.translate(x, y); c.scale(1.05, 1.05); meuble(c, k, t + x); c.restore(); }
    if (s.ecoute) { const k = (s.ecoute % 9) / 9; c.globalAlpha = Math.sin(k * Math.PI) ** 0.5; ecrire(c, MURMURES[Math.floor(s.ecoute / 9) % MURMURES.length], 480, 518, 24); c.globalAlpha = 1; return; }
    carre(c, 6, 84, 164, 336, 20, 'rgba(43,30,58,0.6)', null); s.choix.slice(s.page * PAR_PAGE, (s.page + 1) * PAR_PAGE).forEach((k, i) => { const q = PLACE(i); peindre(c, rond(q.x, q.y, 34), k === s.k ? P.miel : P.creme, P.encre, k === s.k ? 5 : 3); c.save(); c.translate(q.x, q.y); c.scale(0.7, 0.7); meuble(c, k, t); c.restore(); });
    if (s.choix.length > PAR_PAGE) bouton(c, SUITE, 'Chez Couac…'.slice(0, s.page + 1 < Math.ceil(s.choix.length / PAR_PAGE) ? 11 : 0) || 'Début');
    bouton(c, RETIRER, 'Retirer', s.g.length > 0); bouton(c, ECOUTER, 'Écouter'); bouton(c, FINI, 'On est bien');
  },
  avance: () => '',
};

export const MAISON = { boutique, proces, cabane };
