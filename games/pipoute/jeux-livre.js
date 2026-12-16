// Le livre pour enfants de Pipoute : une page à dessiner par partie. À la cinquième, le livre est fini et se lit.
// Une page est gardée en texte court : le fond, puis chaque trait (couleur, taille, points en base 36).
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { image } from './decor.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ligne, etoile, dist, ecrire, carre, lueur, bouton, sur } from './jeux-outils.js';

export const PAGES_LIVRE = 5, LP = 560, HP = 400;
const CRAYONS = ['#2b1e3a', '#e0405c', '#ff9a4c', '#ffd24c', '#5cb85c', '#4fb8d8', '#4c68d0', '#a070d0', '#f58fb8', '#9a6440', '#ffdcc0', '#ffffff'];
const PAPIERS = ['#fffdf6', '#cfeafc', '#ffe0ea', '#d8f2cc', '#2c3468'], MINES = [5, 12, 28];
/** Une histoire par livre : ce qu'on propose de dessiner, et la phrase de la page. Tout peut être réécrit dans le carnet. */
export const HISTOIRES = [
  { titre: 'Quelqu\'un de très spécial', pages: [['Vas-y, dessine ce que tu veux. Ce sera ton héros.', 'Il était une fois quelqu\'un de très spécial.'], ['Où est-ce qu\'il habite ?', 'Il habitait dans un endroit rien qu\'à lui.'], ['Une surprise arrive. Laquelle ?', 'Un matin, une surprise l\'attendait dehors.'], ['Il rencontre un ami. Dessine-le.', 'Heureusement, un ami passait par là.'], ['Et la fin ? Comme tu veux.', 'Et ce soir-là, tout le monde s\'endormit heureux.']] },
  { titre: 'Le monstre tout doux', pages: [['Dessine un monstre. Un gentil.', 'Au fond du jardin vivait un monstre tout doux.'], ['Qu\'est-ce qu\'il mange ?', 'Il avait toujours un petit creux.'], ['De quoi est-ce qu\'il a peur ?', 'Mais il avait peur d\'une chose, une seule.'], ['Qui vient le consoler ?', 'Alors quelqu\'un lui prit la patte.'], ['Dessine leur plus gros câlin.', 'Et depuis, le monstre n\'a plus peur du tout.']] },
  { titre: 'Le voyage en nuage', pages: [['Qui part en voyage ?', 'Ce jour-là, quelqu\'un grimpa sur un nuage.'], ['Que voit-on, de là-haut ?', 'Vu d\'en haut, tout était minuscule.'], ['Un animal vole à côté. Lequel ?', 'Un drôle d\'animal volait juste à côté.'], ['Oh, il pleut quelque chose de bizarre !', 'Et soudain, il se mit à pleuvoir n\'importe quoi.'], ['Où est-ce qu\'on atterrit ?', 'Le nuage les posa exactement au bon endroit.']] },
  { titre: 'Le trésor perdu', pages: [['Dessine un trésor. Le tien.', 'Il y avait un trésor, le plus beau de tous.'], ['Où est-il caché ?', 'Personne ne savait où il était caché.'], ['Qui part le chercher ?', 'Deux amis décidèrent de le retrouver.'], ['Un obstacle rigolo !', 'En chemin, quelque chose bloquait la route.'], ['Ils l\'ont trouvé. Qu\'est-ce qu\'ils en font ?', 'Et le trésor, ils l\'ont partagé.']] },
];
export const histoire = (n) => HISTOIRES[n % HISTOIRES.length];
export const rangLivre = (n) => ['premier', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième', 'neuvième', 'dixième'][n] ?? `${n + 1}e`;
export const titreDe = (l) => l.titre || histoire(l.recit).titre;
export const texteDe = (l, i) => l.textes?.[i] || histoire(l.recit).pages[i][1];

// ---------- Page ↔ texte ----------
const deuxSignes = (v) => Math.max(0, Math.min(1295, Math.round(v))).toString(36).padStart(2, '0');
/** Retire les points inutiles : le trait garde sa forme, la sauvegarde reste légère. */
function alleger(p) {
  if (p.length < 3) return p;
  const garde = new Uint8Array(p.length); garde[0] = garde[p.length - 1] = 1;
  const pile = [[0, p.length - 1]];
  while (pile.length) {
    const [a, b] = pile.pop(), [x, y] = p[a], dx = p[b][0] - x, dy = p[b][1] - y, l = Math.hypot(dx, dy);
    let m = 0, k = -1;
    for (let i = a + 1; i < b; i++) { const d = l ? Math.abs((p[i][0] - x) * dy - (p[i][1] - y) * dx) / l : Math.hypot(p[i][0] - x, p[i][1] - y); if (d > m) { m = d; k = i; } }
    if (m > 1.1) { garde[k] = 1; pile.push([a, k], [k, b]); }
  }
  return p.filter((_, i) => garde[i]);
}
export const coder = (s) => `${s.papier}${s.t.map((t) => `;${t.k.toString(36)}${t.m}${alleger(t.p).map(([x, y]) => deuxSignes(x) + deuxSignes(y)).join('')}`).join('')}`;
function decoder(code) {
  const [papier, ...t] = code.split(';');
  return { papier: (parseInt(papier, 10) || 0) % PAPIERS.length, t: t.map((q) => { const p = []; for (let i = 2; i + 3 < q.length; i += 4) p.push([parseInt(q.slice(i, i + 2), 36) || 0, parseInt(q.slice(i + 2, i + 4), 36) || 0]); return { k: parseInt(q[0], 36) % CRAYONS.length || 0, m: parseInt(q[1], 10) % MINES.length || 0, p }; }) };
}
function trait(c, t) {
  if (!t.p.length) return;
  c.beginPath(); c.moveTo(...t.p[0]);
  if (t.p.length === 1) c.lineTo(t.p[0][0] + 0.1, t.p[0][1]);
  for (let i = 1; i < t.p.length - 1; i++) c.quadraticCurveTo(...t.p[i], (t.p[i][0] + t.p[i + 1][0]) / 2, (t.p[i][1] + t.p[i + 1][1]) / 2);
  if (t.p.length > 1) c.lineTo(...t.p.at(-1));
  c.lineCap = c.lineJoin = 'round'; c.lineWidth = MINES[t.m]; c.strokeStyle = CRAYONS[t.k]; c.stroke();
}
/** Le dessin d'une page, 560 x 400, en image. */
export const imagePage = (code, net = 1.5) => image(LP, HP, (c) => { const d = decoder(code ?? '0'); c.fillStyle = PAPIERS[d.papier]; c.fillRect(0, 0, LP, HP); for (const t of d.t) trait(c, t); }, net);
/** La couverture, 300 x 380. page : l'image de la première page. */
export function dessinerCouverture(c, livre, page) {
  carre(c, 4, 4, 292, 372, 16, P.canard, P.encre, 6); carre(c, 4, 4, 30, 372, 12, P.canardFonce, P.encre, 6);
  c.lineWidth = 3; c.strokeStyle = P.miel; c.beginPath(); c.roundRect(46, 18, 236, 344, 10); c.stroke();
  const l = couper(c, titreDe(livre), 216, 25); l.forEach((q, i) => ecrire(c, q, 164, 52 + i * 30 + (l.length < 2 ? 14 : 0), 25, P.miel));
  carre(c, 58, 120, 212, 154, 8, '#ffffff', P.encre, 4); c.drawImage(page.c, 62, 124, 204, 146);
  etoile(c, 72, 290, 11, P.miel, 0.1, 2.4); etoile(c, 256, 290, 11, P.miel, 0.2, 2.4); ecrire(c, 'écrit et dessiné par', 164, 306, 15, P.creme); ecrire(c, 'Pipoute', 164, 334, 25, P.creme);
}
export const imageCouverture = (livre) => image(300, 380, (c) => dessinerCouverture(c, livre, imagePage(livre.pages[0], 1)), 1.5);
function couper(c, texte, large, taille) {
  c.font = `800 ${taille}px ui-rounded, "Trebuchet MS", sans-serif`;
  const l = ['']; for (const m of texte.split(' ')) { const q = l.at(-1) ? `${l.at(-1)} ${m}` : m; if (c.measureText(q).width > large && l.at(-1)) l.push(m); else l[l.length - 1] = q; } return l.slice(0, 3);
}

// ---------- Le petit jeu ----------
const X = 196, Y = 112, RETIRER = { x: 784, y: 382, w: 152, h: 50 }, FINI = { x: 784, y: 446, w: 152, h: 54 }, GARDER = { x: 380, y: 470, w: 200, h: 54 };
const CROQUIS = 2600; // points au plus par page
export const livre = {
  nom: 'Mon livre pour enfants', energie: 0, fond: ['#4c3c74', '#d8909c'], consigne: 'Une page à chaque fois. À la cinquième, ton livre est prêt.',
  /** enCours : { pages, brouillon }, numero : combien de livres déjà finis. */
  creer(corse, enCours = { pages: [], brouillon: '' }, numero = 0) {
    const d = decoder(enCours.brouillon || '0');
    return { page: enCours.pages.length, avant: [...enCours.pages], numero, papier: d.papier, t: d.t, n: d.t.reduce((a, t) => a + t.p.length, 0), k: 0, m: 1, trait: null, rendu: null, lecture: 0, vue: 0, im: null };
  },
  crayon: (i) => ({ x: 48 + (i % 2) * 68, y: 130 + (i >> 1) * 58 }),
  mine: (i) => ({ x: 42 + i * 50, y: 494 }),
  papierDe: (i) => ({ x: 800 + (i % 3) * 58, y: 150 + Math.floor(i / 3) * 56 }),
  maj(s, dt, p, o) {
    if (s.rendu !== null) { this.lire(s, dt, p, o); return; }
    if (p.pressed) {
      for (let i = 0; i < 12; i++) if (dist(this.crayon(i), p) < 29) { s.k = i; son.page(); return; }
      for (let i = 0; i < 3; i++) if (dist(this.mine(i), p) < 25) { s.m = i; son.page(); return; }
      for (let i = 0; i < PAPIERS.length; i++) if (dist(this.papierDe(i), p) < 27) { s.papier = i; son.note(i); return; }
      if (sur(p, RETIRER)) { const t = s.t.pop(); if (t) s.n -= t.p.length; son.page(); return; }
      if (sur(p, FINI) && s.t.length) { s.rendu = coder(s); s.lecture = 0.01; son.palier(); o.eclat(476, 300, 50); return; }
    }
    if (!p.down) { s.trait = null; return; }
    const x = p.x - X, y = p.y - Y, dans = x >= 0 && y >= 0 && x <= LP && y <= HP;
    if (!s.trait) { if (dans && p.pressed && s.t.length < 400 && s.n < CROQUIS) { s.trait = { k: s.k, m: s.m, p: [[x, y]] }; s.t.push(s.trait); s.n++; son.note(s.k % 9); } return; }
    const q = [Math.max(0, Math.min(LP, x)), Math.max(0, Math.min(HP, y))], [a, b] = s.trait.p.at(-1);
    if (Math.hypot(q[0] - a, q[1] - b) > 4 && s.n < CROQUIS) { s.trait.p.push(q); s.n++; }
  },
  lire(s, dt, p, o) {
    s.lecture += dt; s.vue += dt;
    if (s.page < PAGES_LIVRE - 1) { if (s.lecture > 2.6) s.fini = true; return; }
    const i = s.feuille ?? -1; // -1 : la couverture, 0 à 4 : les pages, 5 : la fin
    if (s.vue > (i < 0 ? 5 : 5.5) || (p.pressed && s.vue > 0.8)) {
      if (i < PAGES_LIVRE - 1) { s.feuille = i + 1; s.vue = 0; son.note(i + 2); son.page(); } else if (i === PAGES_LIVRE - 1) { s.feuille = PAGES_LIVRE; s.vue = 0; son.lune(); o.eclat(480, 260, 70); } else if (p.pressed && sur(p, GARDER)) s.fini = true;
    }
  },
  dessin(c, s, t) {
    if (s.rendu !== null && s.page === PAGES_LIVRE - 1) { this.dessinLivre(c, s, t); return; }
    if (s.rendu !== null) { // la page se range dans le livre
      const k = Math.min(1, s.lecture / 1), e = k * k * (3 - 2 * k), im = (s.im ??= imagePage(s.rendu));
      lueur(c, 480, 330, 260, 0.6); peindre(c, lisse([[300, 470, 1], [480, 450, 1], [660, 470, 1], [660, 380, 1], [480, 360, 1], [300, 380, 1]]), P.canard, P.encre, 6); for (let i = 0; i <= s.page; i++) peindre(c, lisse([[312, 462 - i * 5, 1], [480, 444 - i * 5, 1], [648, 462 - i * 5, 1], [648, 374 - i * 5, 1], [480, 356 - i * 5, 1], [312, 374 - i * 5, 1]]), '#fffdf6', P.encre, 3);
      c.save(); c.translate(476 + 4 * e, 312 + 70 * e); c.rotate(e * 0.06); const z = 1 - e * 0.68; c.scale(z, z); c.drawImage(im.c, -LP / 2, -HP / 2, LP, HP); c.lineWidth = 5; c.strokeStyle = P.encre; c.strokeRect(-LP / 2, -HP / 2, LP, HP); c.restore();
      ecrire(c, `Page ${s.page + 1} rangée dans ton livre`, 480, 130, 30, P.miel); const r = PAGES_LIVRE - 1 - s.page; ecrire(c, r > 1 ? `Encore ${r} pages, et il sera prêt` : 'Encore une page, et il sera prêt !', 480, 168, 20, P.creme);
      dessinerPipoute(c, 110, 516, 0.8, t, 'salut', { regard: 1 }); dessinerLoup(c, 850, 516, 1.2, t, 'joie', { regard: -1 }); return;
    }
    carre(c, X - 12, Y - 12, LP + 24, HP + 24, 12, '#b98a5c', P.encre, 5);
    c.save(); c.translate(X, Y); c.beginPath(); c.rect(0, 0, LP, HP); c.clip(); c.fillStyle = PAPIERS[s.papier]; c.fillRect(0, 0, LP, HP);
    // Les traits finis sont gardés en image : le dessin reste fluide, même très chargé
    const finis = s.t.length - (s.trait ? 1 : 0), g = s.calque;
    if (!g || g.n > finis) s.calque = { n: finis, im: image(LP, HP, (q) => { for (let i = 0; i < finis; i++) trait(q, s.t[i]); }, 2) };
    else if (g.n < finis) { const q = g.im.c.getContext('2d'); for (; g.n < finis; g.n++) trait(q, s.t[g.n]); }
    c.drawImage(s.calque.im.c, 0, 0, LP, HP); if (s.trait) trait(c, s.trait); c.restore();
    const [quoi] = histoire(s.numero).pages[s.page]; ecrire(c, `Page ${s.page + 1}. ${quoi}`, 476, 88, 18, P.miel);
    for (let i = 0; i < 12; i++) { const q = this.crayon(i); peindre(c, rond(q.x, q.y, i === s.k ? 27 : 22), CRAYONS[i], i === s.k ? P.miel : P.encre, i === s.k ? 6 : 3.4); }
    for (let i = 0; i < 3; i++) { const q = this.mine(i); peindre(c, rond(q.x, q.y, 22), i === s.m ? P.miel : P.creme, P.encre, 3.4); remplir(c, rond(q.x, q.y, [3, 6, 12][i]), P.encre); }
    ecrire(c, 'Papier', 858, 114, 15, P.creme); for (let i = 0; i < PAPIERS.length; i++) { const q = this.papierDe(i); carre(c, q.x - 22, q.y - 22, 44, 44, 9, PAPIERS[i], i === s.papier ? P.miel : P.encre, i === s.papier ? 6 : 3); }
    dessinerLoup(c, 866, 366, 0.82, t, 'assis', { regard: -1 });
    bouton(c, RETIRER, 'Retirer', s.t.length > 0); bouton(c, FINI, 'Page finie !', s.t.length > 0);
  },
  dessinLivre(c, s, t) {
    const l = (s.livre ??= { recit: s.numero, pages: [...s.avant, s.rendu] }), i = s.feuille ?? -1, k = Math.min(1, s.vue / 0.5), e = k * k * (3 - 2 * k);
    s.ims ??= l.pages.map((q) => imagePage(q)); s.couv ??= imageCouverture(l);
    lueur(c, 480, 300, 420, 0.75); for (let j = 0; j < 14; j++) etoile(c, 60 + ((j * 137) % 850), 110 + ((j * 83) % 380) + Math.sin(t + j) * 8, 6 + (j % 3) * 4, j % 2 ? P.miel : P.creme, t * 0.3 + j, 2);
    if (i < 0 || i === PAGES_LIVRE) {
      const z = 0.6 + 0.4 * e; c.save(); c.translate(480, 320 - (i < 0 ? 0 : 30)); c.rotate(Math.sin(t * 1.4) * 0.02); c.scale(z * (i < 0 ? 0.92 : 0.76), z * (i < 0 ? 0.92 : 0.76)); c.drawImage(s.couv.c, -150, -190, 300, 380); c.restore();
      const mot = i < 0 ? `Voici ton ${rangLivre(s.numero)} livre pour enfants` : 'Un vrai livre, rien qu\'à toi'; carre(c, 190, 76, 580, 52, 22, P.creme, P.encre, 5); ecrire(c, mot, 480, 103, 27, '#b8303c');
      dessinerPipoute(c, 170, 516, 1, t, 'salut', { regard: 1 }); dessinerLoup(c, 790, 516, 1.5, t, 'joie', { regard: -1 });
      if (i < 0) ecrire(c, 'Touche pour l\'ouvrir', 480, 522, 17, P.creme); else bouton(c, GARDER, 'Garder mon livre');
      return;
    }
    c.save(); c.translate(480, 304); c.scale(0.15 + 0.85 * e, 1);
    carre(c, -302, -206, 604, 420, 14, P.canard, P.encre, 6); carre(c, -290, -196, 580, 400, 8, '#fffdf6', P.encre, 4); c.drawImage(s.ims[i].c, -224, -184, 448, 320); c.lineWidth = 3; c.strokeStyle = '#d8c6ae'; c.strokeRect(-224, -184, 448, 320);
    const lignes = couper(c, texteDe(l, i), 540, 21); lignes.forEach((q, j) => ecrire(c, q, 0, 164 + (j - (lignes.length - 1) / 2) * 25, 21, P.encre)); ecrire(c, `${i + 1}`, 268, 188, 14, '#8a7a6a'); c.restore();
    for (const z of [-1, 1]) if (z > 0) ligne(c, [[812, 292], [824, 304], [812, 316]], P.creme, 6);
    dessinerPipoute(c, 92, 516, 0.62, t, 'repos', { regard: 1 }); dessinerLoup(c, 874, 516, 0.95, t, 'joie', { regard: -1 });
  },
  avance: (s) => (s.rendu === null ? `page ${s.page + 1} / ${PAGES_LIVRE}` : ''),
};
