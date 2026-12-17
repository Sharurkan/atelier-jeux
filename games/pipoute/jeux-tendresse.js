// Le jardin des loulous (un bouquet par jour de visite), la danse du salon et les bons à offrir.
import { rng, clamp } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ligne, etoile, carre, ecrire, lueur, poser, objet, bouton, sur, TAU } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';
import { parJour } from './jours.js';

const COEUR = lisse([[0, 10, 1], [-11, -1], [-10, -10], [-3, -10], [0, -4, 1], [3, -10], [10, -10], [11, -1]]);
const coeur = (c, x, y, s, k = P.rose) => { c.save(); c.translate(x, y); c.scale(s, s); peindre(c, COEUR, k, P.encre, 2.5); c.restore(); };

// ---------- Le jardin ----------
export const JOURS_JARDIN = 30;
const LETTRES = { M: ['10001', '11011', '10101', '10001', '10001'], A: ['01110', '10001', '11111', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001'], C: ['01010', '10101', '10001', '01010', '00100'] };
const FLEURS = [...'MAMANC'].flatMap((l, i) => LETTRES[l].flatMap((r, y) => [...r].flatMap((b, x) => (b === '1' ? [{ x: 66 + i * 148 + x * 22, y: 174 + y * 33, lettre: i, coeur: l === 'C' }] : []))));
// L'ordre de plantation est mélangé, toujours pareil : le mot ne se devine que vers la fin.
const ORDRE = FLEURS.map((_, i) => (i * 32 + 11) % FLEURS.length), PETALES = ['#f0909c', '#f7bb4f', '#b592dc', '#ff9f88', '#8ac8f0'];
const fleur = (c, x, y, s, k, a) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); ligne(c, [[0, 4], [0, 20]], '#2c6a44', 4); peindre(c, rond(6, 14, 6, 3, -0.5), '#4c9a5c', null); for (let i = 0; i < 5; i++) { const q = (i / 5) * TAU; peindre(c, rond(Math.cos(q) * 7.5, Math.sin(q) * 7.5, 6), k, P.encre, 1.6); } peindre(c, rond(0, 0, 5), P.creme, P.encre, 1.6); c.restore(); };
const PAROLES = ['On plante. Ne regarde pas trop.', 'C\'est une surprise. Enfin, presque.', 'Harry arrose ses pieds.', 'Viggo a mis le plan à l\'envers.', 'Reviens demain, ça pousse !', 'Pipou a senti une fleur. Elle est tombée.'], FINI_J = { x: 776, y: 470, w: 160, h: 52 };
const parterre = {
  nom: 'Le jardin des loulous', energie: 0, fond: ['#2f5c8c', '#7cb8b0'], consigne: 'Viggo et Harry plantent à chaque visite. Touche les fleurs.',
  creer: (corse, livre, n, vus) => { const j = parJour(vus, 'parterre'), nb = (q) => Math.round((FLEURS.length * Math.min(q, JOURS_JARDIN)) / JOURS_JARDIN), avant = nb(j.vu ?? 0); j.vu = j.n; j.neuf = false; return { jour: j.n, avant, n: nb(j.n), t: 0, sons: avant, saut: FLEURS.map(() => 0), dit: j.n >= JOURS_JARDIN ? 'C\'est pour toi, Maman !' : PAROLES[j.n % PAROLES.length] }; },
  /** Combien de fleurs sont sorties : celles d'avant, puis les nouvelles une à une. */
  sorties: (s) => Math.min(s.n, s.avant + Math.max(0, Math.floor((s.t - 0.8) / 0.5) + 1)),
  maj(s, dt, p, o) {
    s.t += dt; const n = this.sorties(s); while (s.sons < n) { const f = FLEURS[ORDRE[s.sons]]; son.note(s.sons++ % 9); o.eclat(f.x, f.y, 8); }
    for (let i = 0; i < s.saut.length; i++) s.saut[i] = Math.max(0, s.saut[i] - dt * 2);
    if (p.pressed && sur(p, FINI_J)) { s.fini = true; return; } if (!p.down) return;
    for (let k = 0; k < n; k++) { const i = ORDRE[k], f = FLEURS[i]; if (!s.saut[i] && Math.hypot(f.x - p.x, f.y - p.y) < 22) { s.saut[i] = 1; son.note(k % 9); o.eclat(f.x, f.y, 3); } }
  },
  dessin(c, s, t) {
    const n = this.sorties(s), plein = s.jour >= JOURS_JARDIN;
    remplir(c, lisse([[-30, 140], [240, 108], [520, 130], [780, 104], [1000, 132], [1000, 600, 1], [-30, 600, 1]]), '#78b868'); for (let i = 0; i < 70; i++) ligne(c, [[(i * 149) % 960, 150 + (i * 67) % 380], [(i * 149) % 960 + 3, 142 + (i * 67) % 380]], '#5f9f56', 3); carre(c, 30, 138, 900, 214, 34, '#8a5c40', P.encre, 5); for (let y = 0; y < 5; y++) ligne(c, [[56, 190 + y * 33], [904, 190 + y * 33]], '#7a4e36', 6);
    if (plein) lueur(c, 480, 260, 420, 0.4 + Math.sin(t * 2) * 0.12);
    for (let k = 0; k < n; k++) { const i = ORDRE[k], f = FLEURS[i], age = k < s.avant ? 1 : clamp((s.t - 0.8 - (k - s.avant) * 0.5) * 3, 0, 1), q = s.saut[i]; fleur(c, f.x, f.y - Math.sin(q * Math.PI) * 12 - (plein ? Math.max(0, Math.sin(t * 2.4 - f.x * 0.012)) * 5 : 0), (0.25 + age * 0.75) * 0.98, f.coeur ? '#e8486a' : PETALES[(plein && s.t > 3 ? f.lettre * 2 : i) % 5], Math.sin(t * 1.3 + i) * 0.08); }
    const pl = n < s.n; loulou(c, 'viggo', 290, 526 - (pl ? Math.abs(Math.sin(t * 7)) * 10 : 0), 0.62, true, 1); loulou(c, 'harry', 390, 526 - (pl ? Math.abs(Math.cos(t * 7)) * 10 : 0), 0.62, true, 1); dessinerPipoute(c, 540, 528, 0.52, t, plein ? 'salut' : 'repos', { regard: -1 }); dessinerLoup(c, 626, 528, 0.76, t, 'joie', { regard: -1 });
    if (s.t < 8 || plein) dessinerBulle(c, 350, 420, t, s.dit, 24); if (plein) for (let i = 0; i < 6; i++) { const k = (t * 0.15 + i / 6) % 1; c.globalAlpha = Math.sin(k * Math.PI); coeur(c, 120 + i * 145 + Math.sin(t + i) * 12, 390 - k * 270, 1.1); } c.globalAlpha = 1;
    ecrire(c, plein ? 'Le jardin est fleuri' : `Jour ${s.jour}`, 30, 497, 20, P.encre, 'left'); bouton(c, FINI_J, plein ? 'Mes amours' : 'À demain');
  },
  avance: (s) => `${s.n} fleurs`,
};

// ---------- La danse ----------
const EXCUSES = ['Aïe. Pardon. C\'était mon pied gauche.', 'Pardon ! Ton orteil était sur mon chemin.', 'Je comptais : un, deux, quatre…', 'Pardon. J\'ai quatre pieds, c\'est dur.', 'C\'est une figure. Je l\'ai inventée.', 'Pardon. Je regardais tes yeux.', 'Ce pied-là ne m\'obéit plus.', 'Pardon, mon amour. Encore ?'], DOUX = ['Tourne avec moi.', 'Je ne veux pas que ça s\'arrête.', 'Tu sens bon.', 'Reste tout près.', 'On est bien, là.'], BISOU = { x: 736, y: 470, w: 200, h: 52 }, TEMPS = 0.62;
const danse = {
  nom: 'La danse du salon', energie: 0, fond: ['#4a2c4c', '#8c5060'], consigne: 'Guide Pipou du doigt, tout doucement.',
  creer: () => ({ x: 480, y: 400, vx: 480, vy: 400, a: 0, t: 0, temps: 0, i: 0, pied: 5, dit: '', ditT: 9, aie: 0, tour: 0, traine: [], bises: 0 }),
  maj(s, dt, p, o) {
    s.t += dt; s.ditT += dt; s.aie = Math.max(0, s.aie - dt); if ((s.temps -= dt) <= 0) { s.temps += TEMPS; son.valse(s.i++); }
    if (s.bises) { s.bises += dt; s.x += (480 - s.x) * Math.min(1, dt * 2); s.y += (430 - s.y) * Math.min(1, dt * 2); s.a += (0 - Math.atan2(Math.sin(s.a), Math.cos(s.a))) * Math.min(1, dt * 3); if (s.bises > 5) s.fini = true; return; }
    if (p.pressed && s.tour && sur(p, BISOU)) { s.bises = 0.01; s.dit = 'Merci pour cette danse.'; s.ditT = 0; son.calin(); o.eclat(s.x, s.y - 120, 40); return; }
    if (p.down) { s.vx = clamp(p.x, 150, 810); s.vy = clamp(p.y + 60, 330, 480); }
    const dx = s.vx - s.x, dy = s.vy - s.y, k = s.aie ? 0.4 : 1.7; s.x += dx * Math.min(1, dt * k); s.y += dy * Math.min(1, dt * k); s.a += dt * (0.7 + Math.min(1.1, Math.hypot(dx, dy) * 0.006)) * (s.aie ? 0 : 1);
    if (Math.hypot(dx, dy) > 20 && s.i % 2 === 0 && s.temps > TEMPS - dt * 1.5) { s.traine.push({ x: s.x, y: s.y, t: s.t }); if (s.traine.length > 26) s.traine.shift(); }
    if ((s.pied -= dt) <= 0) { s.pied = rng.range(7, 11); if (s.tour % 3 === 2) s.dit = DOUX[((s.tour - 2) / 3) % DOUX.length]; else { s.dit = EXCUSES[(s.tour - Math.floor(s.tour / 3)) % EXCUSES.length]; s.aie = 1; son.refus(); } s.tour++; s.ditT = 0; son.voix('loup'); }
  },
  dessin(c, s, t) {
    for (let i = 0; i < 10; i++) carre(c, i * 100 - 10, 70, 88, 240, 4, 'rgba(255,255,255,0.045)', null); remplir(c, lisse([[-20, 310, 1], [980, 310, 1], [980, 560, 1], [-20, 560, 1]]), '#a8643c'); for (let i = 0; i < 14; i++) ligne(c, [[180 + i * 46, 312], [i * 120 - 320, 560]], '#965630', 3); ligne(c, [[-20, 310], [980, 310]], P.encre, 5);
    carre(c, 380, 92, 200, 160, 16, '#20285c', P.encre, 7); poser(c, objet('etoile'), 440, 140, 0.5); peindre(c, rond(522, 150, 26), P.creme, P.encre, 3); ligne(c, [[480, 94], [480, 250]], '#c88a5c', 7); ligne(c, [[382, 172], [578, 172]], '#c88a5c', 7);
    // Le gramophone
    carre(c, 796, 262, 110, 52, 8, '#7c4a38', P.encre, 4); peindre(c, rond(836, 260, 30, 8), '#2b2440', P.encre, 3); ligne(c, [[874, 258], [880, 214]], P.encre, 10); ligne(c, [[874, 258], [880, 214]], P.miel, 5); peindre(c, lisse([[874, 220, 1], [822, 206], [800, 150], [852, 140], [892, 208, 1]]), P.miel, P.encre, 4); peindre(c, rond(826, 148, 30, 14, -0.2), P.mielFonce, P.encre, 3); for (let i = 0; i < 3; i++) { const k = (t * 0.2 + i / 3) % 1; c.globalAlpha = Math.sin(k * Math.PI); poser(c, objet('note'), 800 - k * 160, 130 - Math.sin(k * 5 + i) * 20, 0.5); } c.globalAlpha = 1;
    for (const x of [90, 200, 300, 660]) { lueur(c, x, 130, 60, 0.5 + Math.sin(t * 3 + x) * 0.12); carre(c, x - 6, 136, 12, 34, 4, P.creme, P.encre, 2.5); peindre(c, lisse([[x, 112, 1], [x + 6, 124], [x, 133], [x - 6, 124]]), '#ffb03a', P.encre, 2); }
    peindre(c, rond(480, 440, 380, 78), '#b8506c', P.encre, 5); c.lineWidth = 4; c.strokeStyle = '#e8a0a8'; c.stroke(rond(480, 440, 346, 64)); for (const q of s.traine) { const k = 1 - (s.t - q.t) / 9; if (k <= 0) continue; c.globalAlpha = k * 0.8; etoile(c, q.x, q.y + 6, 7, P.miel, q.t, 0); } c.globalAlpha = 1;
    lueur(c, s.x, s.y - 80, 190, 0.5); c.globalAlpha = 0.3; remplir(c, rond(s.x, s.y + 2, 96, 16), P.encre); c.globalAlpha = 1;
    const pas = Math.sin((1 - s.temps / TEMPS + (s.i % 3)) / 3 * TAU), d = Math.tanh(Math.cos(s.a) * 2.6), e = s.bises ? 56 : 66, pen = s.aie ? Math.sin(t * 26) * 0.04 : pas * 0.06, haut = Math.abs(pas) * 6, hop = s.aie ? Math.abs(Math.sin(s.aie * Math.PI * 2)) * 16 : 0;
    const elle = () => { c.save(); c.translate(s.x - d * e, s.y - haut - hop + Math.sin(s.a) * 8); c.rotate(pen); dessinerPipoute(c, 0, 0, 0.82, t, s.bises || s.ditT > 4 ? 'dodo' : 'repos', { regard: d > 0 ? 1 : -1, sansOmbre: true }); c.restore(); }, lui = () => { c.save(); c.translate(s.x + d * e, s.y - haut - Math.sin(s.a) * 8); c.rotate(pen); dessinerLoup(c, 0, 0, 1.12, t, s.bises || s.ditT > 4 ? 'joie' : 'assis', { regard: d > 0 ? -1 : 1, sansOmbre: true }); c.restore(); };
    if (Math.sin(s.a) > 0) { lui(); elle(); } else { elle(); lui(); }
    if (s.aie) for (let i = 0; i < 3; i++) etoile(c, s.x - d * e + Math.cos(t * 6 + i * 2.1) * 24, s.y - 4 + Math.sin(t * 6 + i * 2.1) * 7, 7, P.miel, t, 2);
    if (s.bises) for (let i = 0; i < 9; i++) { const k = (s.bises * 0.35 + i / 9) % 1; c.globalAlpha = Math.sin(k * Math.PI); coeur(c, 480 + Math.sin(i * 2.4 + t) * 130, 330 - k * 220, 1 + (i % 3) * 0.4); } c.globalAlpha = 1;
    if (s.dit && s.ditT < 4) dessinerBulle(c, s.x + d * e, s.y - 178, t, s.dit, 24); if (s.tour && !s.bises) bouton(c, BISOU, 'Finir par un bisou');
  },
  avance: () => '',
};

// ---------- Les bons ----------
/** Ce que Pipou, le vrai, devra honorer. Choisis par Bryan : massage, repas, grasse matinée. */
const BONS = [{ nom: 'Un massage', note: 'Pattes propres, promis.', de: 'coeur', k: '#f0909c' }, { nom: 'Un repas sans rien faire', note: 'Même pas la vaisselle.', de: 'tasse', k: '#f7bb4f' }, { nom: 'Une grasse matinée', note: 'Je garde la porte. Chut.', de: 'reve', k: '#b592dc' }];
const JEUX_PAR_BON = 8, POCHE = 3, OFFRIR = { x: 296, y: 440, w: 368, h: 58 }, GARDER = { x: 716, y: 440, w: 180, h: 58 }, FERMER = { x: 776, y: 470, w: 160, h: 52 };
/** Le premier bon est offert. n : jeux finis depuis le dernier, poche : les bons à utiliser, suite : le prochain à gagner, rendus : déjà offerts. */
const carnetDe = (vus) => (vus.bons ??= { n: 0, poche: [0], suite: 1, rendus: 0 });
/** Un jeu vient d'être fini. libre : il y a la place de l'annoncer. Renvoie le nom du bon gagné, ou ''. Une poche pleine attend, rien n'est perdu. */
export function avancerBons(vus, libre) {
  const b = carnetDe(vus); b.n = Math.min(JEUX_PAR_BON, b.n + 1);
  if (!libre || b.n < JEUX_PAR_BON || b.poche.length >= POCHE) return '';
  const k = b.suite % BONS.length; b.suite++; b.n = 0; b.poche.push(k); return BONS[k].nom;
}
const ticket = (c, x, y, s, k, t) => { const b = BONS[k]; c.save(); c.translate(x, y); c.scale(s, s); carre(c, -116, -84, 232, 168, 16, b.k, P.encre, 4); carre(c, -104, -72, 208, 144, 10, '#fff6e2', P.encre, 2); for (const d of [-1, 1]) { peindre(c, rond(d * 116, 0, 13), '#6a4058', P.encre, 3); } ecrire(c, 'BON POUR', 0, -52, 15, '#8a3a1c'); if (b.de === 'coeur') coeur(c, 0, -14 + Math.sin(t * 3) * 2, 1.9, '#e8486a'); else poser(c, objet(b.de), 0, -14, 0.9); ecrire(c, b.nom, 0, 30, b.nom.length > 18 ? 16 : 20, P.encre); ecrire(c, b.note, 0, 54, 13, '#8a3a1c'); c.restore(); };
const PLACES = [204, 480, 756];
const bons = {
  nom: 'Les bons à offrir', energie: 0, fond: ['#6a4058', '#b87078'], consigne: 'Touche un bon. Le vrai Pipou devra le tenir.',
  creer: (corse, livre, n, vus) => ({ b: carnetDe(vus), vu: -1, t: 0, offert: 0, k: 0 }),
  maj(s, dt, p, o) {
    s.t += dt; if (s.offert) { s.offert += dt; if (p.pressed && s.offert > 1.5) { s.offert = 0; son.page(); } return; } if (!p.pressed) return;
    if (s.vu >= 0) { if (sur(p, OFFRIR)) { s.k = s.b.poche.splice(s.vu, 1)[0]; s.b.rendus++; s.vu = -1; s.offert = 0.01; son.lune(); o.eclat(480, 250, 60); } else if (sur(p, GARDER)) { s.vu = -1; son.page(); } return; }
    if (sur(p, FERMER)) { s.fini = true; return; } const i = PLACES.findIndex((x, j) => j < s.b.poche.length && Math.abs(p.x - x) < 118 && p.y > 130 && p.y < 310); if (i >= 0) { s.vu = i; son.calin(); }
  },
  dessin(c, s, t) {
    if (s.offert || s.vu >= 0) {
      const k = s.offert ? s.k : s.b.poche[s.vu]; lueur(c, 480, 262, 330, 0.7); ticket(c, 480, 262, 1.75, k, t); dessinerLoup(c, 160, 470, 1.15, t, 'joie', { regard: 1 });
      if (s.offert) { c.save(); c.translate(640, 150); c.rotate(0.2); const z = 1 + Math.max(0, 0.3 - s.offert) * 4; c.scale(z, z); carre(c, -96, -28, 192, 56, 10, 'rgba(255,246,226,0.9)', '#c83050', 5); ecrire(c, 'C\'EST PROMIS', 0, 2, 23, '#c83050'); c.restore(); ecrire(c, 'Montre cet écran à ton Pipou. Il a déjà dit oui.', 480, 468, 23); } else { dessinerBulle(c, 170, 300, t, 'Tu le veux ? Dis-le !', 20); bouton(c, OFFRIR, 'Je l\'utilise maintenant'); bouton(c, GARDER, 'Plus tard'); }
      return;
    }
    PLACES.forEach((x, i) => { if (i < s.b.poche.length) { lueur(c, x, 222, 150, 0.4); ticket(c, x, 222 + Math.sin(t * 2 + i) * 4, 1, s.b.poche[i], t); } else { c.setLineDash([10, 9]); c.lineWidth = 4; c.strokeStyle = 'rgba(255,243,220,0.5)'; c.beginPath(); c.roundRect(x - 114, 140, 228, 164, 16); c.stroke(); c.setLineDash([]); ecrire(c, 'Un bon arrive', x, 222, 18, 'rgba(255,243,220,0.75)'); } });
    const plein = s.b.poche.length >= POCHE, r = JEUX_PAR_BON - s.b.n; ecrire(c, plein ? 'Ta poche est pleine. Profites-en !' : r > 0 ? `Prochain bon : encore ${r} petit${r > 1 ? 's' : ''} jeu${r > 1 ? 'x' : ''}, quand tu veux.` : 'Prochain bon : au prochain petit jeu.', 480, 356, 20);
    if (!plein) for (let i = 0; i < JEUX_PAR_BON; i++) coeur(c, 480 + (i - 3.5) * 40, 396, 1.15, i < s.b.n ? '#e8486a' : '#8c6478');
    dessinerPipoute(c, 444, 532, 0.38, t, 'repos', { regard: 1 }); dessinerLoup(c, 510, 532, 0.56, t, 'joie', { regard: -1 }); bouton(c, FERMER, 'Je garde tout'); if (s.b.rendus) ecrire(c, `Déjà offert${s.b.rendus > 1 ? 's' : ''} : ${s.b.rendus}`, 30, 497, 18, P.creme, 'left');
  },
  avance: () => '',
};

export const TENDRESSE = { parterre, danse, bons };
