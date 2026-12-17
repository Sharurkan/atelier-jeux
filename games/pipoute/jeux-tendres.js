// Le spectacle de Viggo et Harry (avec Pipou en assistant malgré lui), et respirer avec Pipou. Rien à rater.
import { rng, clamp } from '@kit/index.js';
import { P, dessinerLoup, dessinerPipoute, HEROS, leFrere } from './personnages.js';
import { image } from './decor.js';
import { imageTete, imageHabitant } from './decor-suite.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, lueur, poser, objet, bouton, sur, img, TAU } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';
import { TOURS_SUITE } from './jeux-tours.js';

// ---------- Le spectacle des loulous ----------
const SOL = 456, CALME = 31.65; // CALME : un instant où Pipou ferme les yeux
const tete = (k) => img(`teteS${k}`, () => imageTete(k)), PUBLIC = [2, 9, 14, 6, 12, 4, 10];
const rideau = (c, x, l, plis) => { for (let i = 0; i < plis; i++) { const w = l / plis; ombrer(c, lisse([[x + i * w, -20, 1], [x + (i + 1) * w, -20, 1], [x + (i + 1) * w - 3, 455], [x + (i + 0.5) * w, 468], [x + i * w + 3, 455]]), '#a8303f', () => remplir(c, lisse([[x + (i + 0.6) * w, -20, 1], [x + (i + 1) * w, -20, 1], [x + (i + 1) * w, 480, 1], [x + (i + 0.6) * w, 480, 1]]), '#7c2032'), 4); } };
/** La tranche d'un Pipou coupé : nette, sans drame. */
const tranche = (c, x, y, l) => { peindre(c, rond(x, y, l, 8), '#ffd9a0', P.encre, 4); c.lineWidth = 2; c.strokeStyle = '#e0a060'; c.stroke(rond(x, y, l * 0.6, 4)); };
const teint = (k) => img(`loupS${k}`, () => image(260, 300, (c) => { dessinerLoup(c, 120, 290, 1.5, 1, 'assis', { sansOmbre: true }); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.62; c.fillStyle = k; c.fillRect(0, 0, 260, 300); }, 1.5));
/** Les tours. dit : [qui annonce, quoi], [qui constate, quoi], ce que dit Pipou. y : hauteur de sa bulle. dessin(c, u, t) : u = secondes depuis le sort. */
const TOURS = [
  { dit: [['harry', 'Pipou va DISPARAÎTRE !'], ['viggo', 'Presque. Il reste les pieds.'], 'Je suis parti, là ?'], y: 360, dessin(c, u, t) { c.save(); c.beginPath(); c.rect(300, SOL - 44 + Math.sin(t * 3) * 2, 360, 80); c.clip(); dessinerLoup(c, 480, SOL, 1.5, t, 'assis', { sansQueue: true }); c.restore(); tranche(c, 480, SOL - 44 + Math.sin(t * 3) * 2, 70); for (let i = 0; i < 6; i++) etoile(c, 420 + i * 24, SOL - 60 - ((u * 30 + i * 23) % 60), 5, P.miel, t + i, 0); } },
  { dit: [['viggo', 'Je vais le couper en deux !'], ['harry', 'On recolle comment ?'], 'Mes pieds me manquent.'], y: 130, dessin(c, u, t) { const k = Math.min(1, u * 2) * 76; for (const [d, y, h] of [[-1, 100, SOL - 168], [1, SOL - 68, 120]]) { c.save(); c.translate(d * k, d < 0 ? -26 + Math.sin(t * 2) * 8 : 0); c.beginPath(); c.rect(260, y, 440, h); c.clip(); dessinerLoup(c, 480, SOL, 1.5, t, 'assis', { regard: 1, sansOmbre: d < 0, sansQueue: true }); c.restore(); tranche(c, 480 + d * k, d < 0 ? SOL - 94 + Math.sin(t * 2) * 8 : SOL - 68, d < 0 ? 80 : 72); } } },
  { dit: [['harry', 'Il va S\'ENVOLER !'], ['viggo', 'Il est coincé au plafond.'], 'C\'est poussiéreux, ici.'], y: 300, dessin(c, u, t) { const k = Math.min(1, u * 1.1); dessinerLoup(c, 480 + Math.sin(t * 2) * 6, SOL - (SOL - 128) * k * k, 1.5, t, 'assis', { sansOmbre: true }); } },
  { dit: [['viggo', 'Un LAPIN dans le chapeau !'], ['harry', 'C\'est le lapin le plus poilu du monde.'], 'Je suis vexé.'], y: 246, dessin(c, u, t) { const k = 1 - (1 - Math.min(1, u * 1.4)) ** 3; dessinerLoup(c, 480, 452 - k * 62, 0.82, t, 'assis', { sansOmbre: true }); ombrer(c, lisse([[412, 372, 1], [548, 372, 1], [534, 458], [480, 466], [426, 458]]), '#3a3158', () => remplir(c, lisse([[400, 390], [560, 390], [560, 408], [400, 408]]), P.miel), 5); peindre(c, rond(480, 372, 94, 13), '#4a4170', P.encre, 5); } },
  { dit: [['harry', 'Il va devenir BLEU !'], ['viggo', 'C\'est pas bleu, ça.'], 'Ça part au lavage ?'], y: 190, dessin(c, u, t) { poser(c, teint('#ff5fa8'), 490, SOL - 140 + Math.sin(t * 2) * 2); } },
  { dit: [['viggo', 'J\'en fais apparaître UN AUTRE !'], ['harry', 'On garde lequel ?'], 'C\'est moi, le vrai.'], y: 238, dessin(c, u, t) { [[300, 0.7], [660, 0.7], [380, 0.85], [580, 0.85], [480, 1.05]].forEach(([x, s], i) => { const k = clamp(u * 2.4 - (4 - i) * 0.3, 0, 1); if (k) dessinerLoup(c, x, SOL - (4 - i) * 5 * (i < 4 ? 1 : 0), s * k, t + i * 1.3, i === 2 ? 'joie' : 'assis', { regard: i % 2 ? -1 : 1 }); }); } },
  { dit: [['harry', 'Et hop, TOUT LÉGER !'], ['viggo', 'Tout plat, surtout.'], 'Quelqu\'un a du sucre ?'], y: 330, dessin(c, u, t) { const k = Math.min(1, u * 5), w = 1 + Math.sin(t * 5) * 0.03; c.save(); c.translate(480, SOL); c.scale(1.5 * (1 + 0.75 * k) * w, 1.5 * (1 - 0.72 * k)); dessinerLoup(c, 0, 0, 1, t, 'assis'); c.restore(); } },
  { dit: [['viggo', 'Je le change en PRINCE !'], ['harry', 'C\'est un canard.'], 'Coin. Pardon : bonjour.'], y: 214, dessin(c, u, t) { poser(c, img('canardS', () => imageHabitant(14)), 480, SOL - 84 - Math.abs(Math.sin(t * 4)) * 10, 1.75); etoile(c, 496, SOL - 206 - Math.abs(Math.sin(t * 4)) * 10, 15, P.miel, 0, 3); } },
  { dit: [['harry', 'Il va TOURNER, tourner…'], ['viggo', 'On l\'arrête où ?'], 'Je vois trois Pipoute. Parfait.'], y: 190, dessin(c, u, t) { const w = Math.cos(u * Math.max(3, 15 - u * 2)); c.save(); c.translate(480, SOL); c.scale(1.5 * (Math.abs(w) < 0.08 ? 0.08 : w), 1.5); c.rotate(Math.sin(t * 9) * 0.06); dessinerLoup(c, 0, 0, 1, t, 'assis', { sansOmbre: true }); c.restore(); for (let i = 0; i < 4; i++) etoile(c, 480 + Math.cos(t * 5 + i * 1.57) * 110, 226 + Math.sin(t * 5 + i * 1.57) * 22, 8, P.miel, t, 2); } },
  { dit: [['viggo', 'Je le gonfle d\'un peu de MAGIE !'], ['harry', 'J\'ai la ficelle ! J\'ai la ficelle !'], 'Je me sens ballonné.'], y: 150, dessin(c, u, t) { const k = Math.min(1, u * 1.3), y = SOL - 46 * k + Math.sin(t * 1.8) * 10 * k; ligne(c, [[480, y - 4], [560, y + 50], [690, y + 10], [752, 388]], P.encre, 3); c.save(); c.translate(480, y); c.rotate(Math.sin(t * 1.4) * 0.09); c.scale(1.5 * (1 + 0.5 * k), 1.5 * (1 + 0.06 * k)); dessinerLoup(c, 0, 0, 1, t, 'assis', { sansOmbre: true }); c.restore(); } },
  ...TOURS_SUITE,
];
const rose = (c, x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); ligne(c, [[0, 4], [3, 26]], '#3f8a5c', 4); peindre(c, rond(0, 0, 10), '#f0607e', P.encre, 2.5); ligne(c, [[-4, 0], [0, -4], [4, 1], [0, 4]], '#a82c4c', 2); c.restore(); };
/** Qui parle : [annonce et lance le sort, constate]. Chez les loulous, c'est celui qui joue le magicien. */
const magicien = (T, k) => (HEROS.joueur ? (k ? leFrere() : HEROS.joueur) : T.dit[k][0]);
const NB_TOURS = 5;
const spectacle = {
  nom: 'Le grand spectacle des loulous', energie: 0, fond: ['#3a1c30', '#5c2c3c'], consigne: 'Touche la scène pour lancer le sort. Puis jette des fleurs, si tu veux.',
  /** Toujours NB_TOURS tours, jamais déjà vus (gardés dans vus.tours) ; quand on a tout vu, on recommence, sans ceux du dernier spectacle. */
  creer(corse, livre, n, vus = {}) {
    let avant = Array.isArray(vus.tours) ? vus.tours.filter((k) => TOURS[k]) : []; if (TOURS.length - avant.length < NB_TOURS) avant = avant.slice(-NB_TOURS);
    const ordre = rng.shuffle(TOURS.map((_, k) => k).filter((k) => !avant.includes(k))).slice(0, NB_TOURS);
    vus.tours = [...avant, ...ordre];
    return { ordre, i: 0, etat: 'annonce', t: 0, fleurs: [], joie: 0, fin: 0, but: NB_TOURS };
  },
  maj(s, dt, p, o) {
    s.t += dt; s.joie = Math.max(0, s.joie - dt);
    for (const f of s.fleurs) f.t += dt;
    const touche = p.pressed && p.y > 84, T = TOURS[s.ordre[s.i]], avant = s.t - dt, passe = (x) => avant < x && s.t >= x;
    const fleur = () => { s.joie = 1.6; son.note(rng.int(2, 8)); s.fleurs.push({ x: clamp(p.x, 190, 770), y: rng.range(462, 490), a: rng.range(-1, 1), t: 0 }); if (s.fleurs.length > 40) s.fleurs.shift(); };
    if (s.fin) { s.fin += dt; if (touche) fleur(); if (s.fin > 9) s.fini = true; return; }
    if (s.etat === 'annonce') { if (passe(0.1)) son.voix(magicien(T, 0)); if (touche && s.t > 0.5) { s.etat = 'sort'; s.t = 0; son.filante(); } return; }
    if (s.etat === 'sort') { if (s.t > 0.9) { s.etat = 'rate'; s.t = 0; s.joie = 2; son.palier(); son.prout(); o.eclat(480, 340, 46); } return; }
    if (passe(1.2)) son.voix(HEROS.joueur ? leFrere() : 'harry');
    if (passe(3.4)) son.voix('loup');
    if (touche) fleur();
    if (s.t > 6.4) { o.eclat(480, 340, 30); son.cueille(); s.etat = 'annonce'; s.t = 0; if (++s.i >= s.ordre.length) { s.fin = 0.01; s.joie = 9; son.lune(); } }
  },
  dessin(c, s, t) {
    const T = TOURS[s.ordre[Math.min(s.i, s.ordre.length - 1)]], rate = s.etat === 'rate' && !s.fin, sort = s.etat === 'sort';
    carre(c, 120, 60, 720, 420, 0, '#4a3a72', null); lueur(c, 480, 330, 330, 0.5);
    for (let i = 0; i < 16; i++) etoile(c, 190 + (i * 173) % 580, 110 + (i * 71) % 210, 4 + (i % 3) * 2, 'rgba(255,220,130,0.5)', i, 0);
    remplir(c, lisse([[-20, 440, 1], [980, 440, 1], [980, 560, 1], [-20, 560, 1]]), '#9c6238'); for (let i = 0; i < 9; i++) ligne(c, [[480 + (i - 4) * 92, 441], [480 + (i - 4) * 150, 540]], '#7c4a28', 3); ligne(c, [[-20, 441], [980, 441]], P.encre, 5);
    // Pipou
    if (rate) T.dessin(c, s.t, t);
    else { const q = sort ? Math.sin(s.t * 50) * 3 : 0; dessinerLoup(c, 480 + q, SOL, 1.5, sort ? CALME : t, s.fin > 2.5 ? 'joie' : 'assis', { regard: Math.sin(t * 0.8) > 0 ? 1 : -1 }); }
    if (sort) for (let i = 0; i < 22; i++) { const a = i * 2.4 + s.t * 5, r = 190 * (1 - s.t / 0.9) + 20; etoile(c, 480 + Math.cos(a) * r, 320 + Math.sin(a) * r * 0.8, 7 + (i % 3) * 3, i % 2 ? P.miel : P.lueur, a, 0); }
    // Les rideaux et les deux magiciens
    rideau(c, -30, 176, 4); rideau(c, 814, 176, 4);
    for (let i = 0; i < 8; i++) ombrer(c, lisse([[i * 120 - 2, -10, 1], [i * 120 + 122, -10, 1], [i * 120 + 120, 74], [i * 120 + 60, 98], [i * 120, 74]]), '#c03c4c', () => {}, 4); ligne(c, [[-10, 74], [970, 74]], 'rgba(0,0,0,0)', 1);
    const saut = (k) => Math.abs(Math.sin(t * (s.joie > 0 ? 7 : 2) + k)) * (s.joie > 0 ? 12 : 3), lance = sort || (s.etat === 'annonce' && !s.fin);
    loulou(c, 'viggo', 226, 480 - saut(0) * (s.fin ? 1 : 0.5), 0.92, s.joie > 0, 1); loulou(c, 'harry', 734, 480 - saut(1.4) * (s.fin ? 1 : 0.5), 0.92, s.joie > 0, -1);
    for (const f of s.fleurs) { const k = Math.min(1, f.t / 0.6); rose(c, f.x, f.y - Math.sin(k * Math.PI) * 150 + (1 - k) * 60, f.a + k * 5); }
    if (HEROS.joueur) { // le sort part de sa baguette ; Pipoute est au premier rang
      const g = HEROS.joueur === 'viggo', bx = g ? 290 : 670; if (sort) for (let i = 0; i < 9; i++) { const k = (s.t * 2.2 + i / 9) % 1; etoile(c, bx + (480 - bx) * k, 400 - k * 70 - Math.sin(k * Math.PI) * 40, 6 + (i % 3) * 4, i % 2 ? P.miel : P.rose, t * 5 + i, 0); }
      dessinerPipoute(c, 906, 538, 0.62, t, s.joie > 0 || s.fin ? 'salut' : 'repos', { regard: -1 });
    }
    // Le public
    PUBLIC.forEach((k, i) => poser(c, tete(k), 120 + i * 120, 526 - (s.joie > 0 ? Math.abs(Math.sin(t * 8 + i)) * 12 : Math.sin(t * 1.5 + i) * 2), 0.95));
    // Ce qu'ils disent
    const dire = (qui, quoi, y = 190) => dessinerBulle(c, qui === 'viggo' ? 236 : qui === 'harry' ? 724 : 480, qui === 'loup' ? y : 284, t, quoi, 20);
    if (s.fin) { if (s.fin < 3) dire(HEROS.joueur ?? 'viggo', 'Merci, merci ! C\'était prévu !'); else if (s.fin < 5.6) dire('loup', 'Et moi, on m\'applaudit ?'); else dire(HEROS.joueur ? leFrere() : 'harry', 'Maman, demain on te coupe en deux !'); } else if (s.etat === 'annonce' && s.t > 0.1) dire(magicien(T, 0), T.dit[0][1]);
    else if (rate && s.t > 1.2 && s.t < 3.4) dire(magicien(T, 1), T.dit[1][1]); else if (rate && s.t >= 3.4) dire('loup', T.dit[2], T.y);
    if (lance && !sort && s.t > 1) { c.globalAlpha = 0.6 + Math.sin(t * 4) * 0.35; etoile(c, 480, 172, 20 + Math.sin(t * 4) * 3, P.miel, t * 0.6, 3); c.globalAlpha = 1; }
  },
  avance: (s) => `tour ${Math.min(s.i + 1, s.but)} / ${s.but}`,
};

// ---------- Respirer avec Pipou ----------
const DANS = 4, HORS = 6, CYCLE = DANS + HORS, ASSEZ = { x: 764, y: 462, w: 172, h: 54 }, VENTRE = { x: 480, y: 398, r: 150 };
const DOUCES = ['Voilà.', 'On a tout le temps.', 'Tu fais ça très bien.', 'Il n\'y a rien d\'autre à faire.', 'Je suis avec toi.', 'Laisse passer les nuages.', 'Doucement. Comme ça.', 'Encore un, si tu veux.'];
const doux = (k) => k * k * (3 - 2 * k), air = (u) => (u < DANS ? doux(u / DANS) : 1 - doux((u - DANS) / HORS));
const respire = {
  nom: 'Respirer avec Pipou', energie: 0, fond: ['#1c2450', '#5c5c8c'], consigne: 'Pose ton doigt sur son ventre et suis son souffle. À ton rythme, si le sien est trop lent.',
  creer: () => ({ u: 0, n: 0, tenu: 0, main: 0, vu: false, mot: -1 }),
  maj(s, dt, p) {
    if (s.n && p.pressed && sur(p, ASSEZ)) { s.fini = true; return; }
    const dessus = p.down && Math.hypot(p.x - VENTRE.x, p.y - VENTRE.y) < VENTRE.r;
    s.main = clamp(s.main + (dessus ? dt * 2.5 : -dt * 1.5), 0, 1);
    if (dessus && !s.vu) { s.vu = true; s.u = 0; s.tenu = 0; souffler(true); return; }
    const avant = s.u; s.u += dt; if (dessus) s.tenu += dt;
    if (avant < DANS && s.u >= DANS && s.main > 0) souffler(false);
    if (s.u >= CYCLE) { s.u -= CYCLE; if (s.tenu > 4) { s.n++; s.mot++; son.note(clamp(s.n, 0, 8)); } s.tenu = 0; if (s.main > 0) souffler(true); }
  },
  dessin(c, s, t) {
    const v = air(s.u), inspire = s.u < DANS;
    for (let i = 0; i < 40; i++) { c.globalAlpha = 0.3 + 0.25 * Math.sin(t * 0.7 + i); remplir(c, rond((i * 197) % 960, 84 + (i * 67) % 260, 1.3 + (i % 3) * 0.6), P.creme); } c.globalAlpha = 1;
    // Une étoile par souffle partagé
    for (let i = 0; i < Math.min(s.n, 24); i++) { const x = 480 + (i % 2 ? 1 : -1) * (210 + ((i >> 1) % 6) * 42), y = 130 + ((i * 53) % 150); lueur(c, x, y, 34, 0.5 + 0.2 * Math.sin(t + i)); etoile(c, x, y, 11, P.miel, 0.1 + i, 2.5); }
    remplir(c, lisse([[-40, 470], [480, 452], [1000, 470], [1000, 600, 1], [-40, 600, 1]]), '#39406c');
    lueur(c, 480, 380, 250 + v * 90, 0.35 + v * 0.25);
    peindre(c, rond(480, 512, 236, 26), '#8a6aa8', P.encre, 4);
    // Pipou, les yeux fermés, et son ventre qui se gonfle
    dessinerLoup(c, 480, 506 - v * 5, 2, CALME, 'assis', { sansOmbre: true, penche: -0.03 + v * 0.05 });
    const R = 66 + v * 26; ombrer(c, rond(480, 440 - v * 12, R * 1.1, R * 0.94), P.creme, () => { remplir(c, rond(480, 440 + R * 0.75, R * 1.2, R * 0.5), '#ecc99a'); }, 5); ligne(c, [[474, 448 - v * 10], [480, 453 - v * 10], [486, 448 - v * 10]], '#c89058', 3.5);
    c.save(); c.beginPath(); c.ellipse(480, 306 - v * 7, 128, 84, 0, 0, 7); c.clip(); dessinerLoup(c, 480, 506 - v * 5, 2, CALME, 'assis', { sansOmbre: true, sansQueue: true, penche: -0.03 + v * 0.05 }); c.restore(); c.beginPath(); c.ellipse(480, 306 - v * 7, 128, 84, 0, Math.PI * 0.29, Math.PI * 0.71); c.lineWidth = 5; c.strokeStyle = P.encre; c.stroke(); // la barbe passe devant
    if (s.main > 0) { c.globalAlpha = s.main * 0.8; c.lineWidth = 5; c.strokeStyle = P.lueur; c.stroke(rond(480, 440 - v * 12, R * 1.1 + 16 + v * 10, R * 0.94 + 16 + v * 10)); c.globalAlpha = 1; }
    else { c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 2.5); c.lineWidth = 4; c.strokeStyle = P.creme; c.stroke(rond(480, 428, 26 + Math.sin(t * 2.5) * 4)); c.globalAlpha = 1; }
    for (let i = 0; i < 5; i++) { const k = s.u > DANS ? ((s.u - DANS) / HORS + i * 0.13) % 1 : 0; if (!k) break; c.globalAlpha = Math.sin(k * Math.PI) * 0.4; remplir(c, rond(480 + Math.sin(i * 2 + k * 3) * 26 + k * 60, 300 - k * 110, 6 + k * 13), P.creme); } c.globalAlpha = 1; // son souffle
    const bord = Math.min(1, s.u * 2, Math.abs(s.u - DANS) * 2, (CYCLE - s.u) * 2); c.globalAlpha = s.vu ? bord : 1;
    ecrire(c, !s.vu ? 'Quand tu veux.' : inspire ? 'Inspire…' : 'Souffle…', 480, 106, 32); c.globalAlpha = 1;
    if (s.mot >= 0 && s.u < 4.5) { c.globalAlpha = Math.min(1, s.u * 2, (4.5 - s.u) * 2); ecrire(c, DOUCES[s.mot % DOUCES.length], 480, 146, 19, P.lueur); c.globalAlpha = 1; }
    if (s.n) bouton(c, ASSEZ, 'J\'ai fini');
  },
  avance: (s) => (s.n ? `${s.n} souffle${s.n > 1 ? 's' : ''}` : ''),
};
/** Le bruit du souffle, tout bas. */
const souffler = (dedans) => son.souffle(dedans, dedans ? DANS : HORS);

export const TENDRES = { spectacle, respire };
