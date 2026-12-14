// Chapitre 3 : le Dôme, en haut de la station (quai aux méduses, salle de jeux, boutique, nurserie).
import { PIECES } from './partie.js';
import { P, ctx, forme, trace, rr, rond, ovale, poly, ligne, courbe, bancal, halo, txt, icone, etoile, bouton, pieuvre } from './dessin.js';
import { eau, pic, meubles, MUR, peindrePiece } from './base.js';
import { rouage, bebe } from './carnaval.js';

export const PLACE3 = { quai: [24, 262], jeux: [276, 262], boutique: [24, 464], nurserie: [276, 464] };
Object.assign(MUR, { quai: 'sarcelle', jeux: 'violet', boutique: 'brun', nurserie: 'prune' });
const X_BEBES = [[26, 150], [62, 156], [98, 150], [134, 156], [170, 150], [206, 156]];

Object.assign(meubles, {
  quai(n) {
    courbe([[120, -6], [108, 30], [124, 54]], P.encre, 9); courbe([[120, -6], [108, 30], [124, 54]], P.bois, 4);
    rr(98, 54, 50, 34, 8, P.bois, { lw: 4 }); for (const x of [106, 122, 138]) ligne([[x, 58], [x, 84]], P.encre, 2.5);
    rr(14, 120, 70, 46, 4, n ? P.orange : P.metal2, { lw: 4 }); ligne([[14, 143], [84, 143]], P.encre, 3.5);
    ovale(40, 112, 22, 9, n ? P.glace : P.metal, { lw: 3.5 });
    if (n > 1) { rond(190, 60, 28, P.secondary, { lw: 4.5 }); rond(190, 60, 20, P.creme, { lw: 3 }); poly([[190, 44], [196, 60], [190, 76], [184, 60]], P.danger, { lw: 2.5 }); }
    if (n > 2) for (const k of [-1, 1]) forme(trace((p) => { p.moveTo(176, 150); p.quadraticCurveTo(176 + k * 44, 100, 176 + k * 48, 130); p.quadraticCurveTo(176 + k * 40, 136, 176 + k * 42, 146); p.quadraticCurveTo(176 + k * 26, 146, 176, 160); }), P.creme, { lw: 4 });
  },
  jeux(n) {
    for (const [x, k, i] of [[16, 'danger', 1], [90, 'bleu', 2], [164, 'orange', 3]]) {
      const on = n >= i;
      rr(x, 52, 60, 114, 7, on ? P[k] : P.metal2, { vers: P.bg, y0: 60, y1: 220, lw: 4.5 });
      rr(x + 8, 62, 44, 38, 5, on ? P.eau1 : P.encre, { lw: 3.5 });
      if (on) { halo(x + 30, 80, 34, P.lueur, 0.7); icone(['hippo', 'ballon', 'etoile'][i - 1], x + 30, 81, 0.8); }
      rr(x + 4, 108, 52, 12, 3, P.metal, { lw: 3 }); rond(x + 16, 108, 5, P.secondary, { lw: 2.5 }); rond(x + 42, 113, 3.5, P.lueur, { lw: 2 });
    }
    if (n) { rr(120, 8, 106, 26, 6, P.encre, { lw: 4, encre: P.secondary }); txt('JEUX', 173, 22, { t: 19, al: 'center', col: P.lueur, police: '"Arial Black", sans-serif' }); }
  },
  boutique(n) {
    for (let i = 0; i < 6; i++) poly([[10 + i * 37, 10], [47 + i * 37, 10], [47 + i * 37, 34], [10 + i * 37, 34]], i % 2 ? P.creme : n ? P.primary : P.metal, { lw: 3 });
    rr(14, 116, 150, 50, 5, P.bois, { vers: P.brun, y0: 116, y1: 166, lw: 4.5 });
    if (n) { icone('peluche', 40, 100, 0.85); icone('pomme', 80, 99, 0.8); rr(116, 88, 36, 28, 4, P.metal, { lw: 3.5 }); rr(122, 80, 24, 12, 2, P.lueur, { lw: 3 }); }
    if (n > 1) { for (const y of [58, 88]) rr(174, y, 58, 6, 2, P.bois, { lw: 3 }); icone('ballon', 190, 44, 0.7); icone('robot', 218, 44, 0.65); icone('coquillage', 190, 76, 0.5); icone('montre', 218, 74, 0.55); }
    if (n > 2) { halo(200, 130, 50, P.secondary, 0.7); icone('couronne', 200, 130, 1.1); rr(180, 144, 42, 22, 3, P.danger, { lw: 4 }); for (let i = 0; i < 6; i++) etoile(28 + i * 37, 46, 7, P.secondary, { lw: 2 }); }
  },
  nurserie(n) {
    ovale(120, 166, 100, 13, n ? P.mauve : P.metal2, { lw: 4 });
    for (let i = n * 2; i < 6; i++) { const [x, y] = X_BEBES[i]; ovale(x, y - 6, 11, 14, P.creme, { lw: 3.5 }); rond(x - 3, y - 9, 2.5, P.primary, { lw: 0 }); rond(x + 4, y - 2, 2, P.primary, { lw: 0 }); }
    if (n) { ligne([[120, 0], [120, 24]], P.encre, 4); ligne([[78, 28], [162, 28]], P.encre, 6); for (const [x, k] of [[82, 'etoile'], [120, 'poisson'], [158, 'coquillage']]) { ligne([[x, 28], [x, 44]], P.encre, 3); icone(k, x, 58, 0.7); } }
    if (n > 1) { rr(18, 84, 46, 34, 3, P.creme, { lw: 4 }); pieuvre(40, 100, 0.2, { fige: true, col: P.orange }); rond(214, 70, 16, P.secondary, { lw: 4 }); halo(214, 70, 44, P.secondary, 0.8); }
    if (n > 2) for (let i = 0; i < 5; i++) etoile(20 + i * 50, 14 + (i % 2) * 9, 8, P.lueur, { lw: 2.5 });
  },
});

// La méduse-ballon et sa nacelle.
function meduseBallon(x, y, n, t) {
  const c = ctx();
  c.save();
  c.translate(x, y + (n ? Math.sin(t * 1.3) * 7 : 0));
  const b = n ? 1 + Math.sin(t * 2) * 0.03 : 1;
  if (n) halo(0, -20, 150, P.primary, 0.55);
  for (const k of [-1, 1]) ligne([[k * 44, 16], [k * 22, 66]], P.encre, 4);
  for (let i = -2; i < 3; i++) { const o = n ? Math.sin(t * 2 + i) * 7 : 0; courbe([[i * 24, 8], [i * 28 + o, 34], [i * 24 - o, 58]], P.encre, 9); courbe([[i * 24, 8], [i * 28 + o, 34], [i * 24 - o, 58]], n ? P.joue : P.metal, 4.5); }
  rr(-28, 64, 56, 34, 9, P.bois, { vers: P.brun, y0: 64, y1: 98, lw: 5 });
  for (let i = -1; i < 2; i++) ligne([[i * 16, 70], [i * 15, 92]], P.encre, 3);
  c.scale(b, 1 / b);
  if (n > 2) for (const k of [-1, 1]) { const a = Math.sin(t * 3) * 10; forme(trace((p) => { p.moveTo(k * 62, -14); p.quadraticCurveTo(k * 112, -58 + a, k * 124, -18 + a); p.quadraticCurveTo(k * 108, -16 + a, k * 110, 0 + a); p.quadraticCurveTo(k * 84, -6, k * 62, 4); p.closePath(); }), P.creme, { lw: 4.5 }); }
  forme(trace((p) => { p.moveTo(-78, 10); p.bezierCurveTo(-84, n ? -96 : -40, 84, n ? -96 : -40, 78, 10); for (let i = 3; i > -3; i--) p.quadraticCurveTo(i * 26 - 13, 26, (i - 1) * 26, 10); p.closePath(); }), n ? P.primary : P.metal, { vers: n ? P.violet : P.metal2, y0: -70, y1: 50, lw: 5.5 });
  ovale(-34, -38, 16, 8, 'rgba(255,255,255,0.6)', { lw: 0 }, -0.5);
  if (n) { for (const k of [-1, 1]) { ovale(k * 20, -10, 6, 8, P.encre, { lw: 0 }); rond(k * 20 - 2, -13, 2.4, '#ffffff', { lw: 0 }); ovale(k * 36, 0, 8, 5, P.joue, { lw: 0 }); } courbe([[-7, -2], [0, 5], [7, -2]], P.encre, 3.5); } else for (const k of [-1, 1]) courbe([[k * 20 - 7, -4], [k * 20, 2], [k * 20 + 7, -4]], P.encre, 4);
  if (n > 1) { rond(0, 81, 10, P.secondary, { lw: 3.5 }); poly([[0, 74], [3, 81], [0, 88], [-3, 81]], P.danger, { lw: 0 }); }
  c.restore();
}

export function fondDome(g, haut, bas) {
  eau(haut, bas);
  halo(120, haut + 60, 280, P.mauve, 0.5);
  halo(440, haut + 120, 220, P.accent, 0.6);
  pic(70, 820, 250, 640, P.eau2, 1);
  pic(500, 820, 240, 520, P.bg, -1);
  for (let i = 0; i < 26; i++) rond((i * 97) % 540, haut + 14 + ((i * 61) % 240), 1.2 + (i % 3), P.creme, { lw: 0 }); // lueurs du large
  // Verrière
  const v = trace((p) => { p.moveTo(22, 250); p.bezierCurveTo(30, 10, 510, 10, 518, 250); p.closePath(); });
  forme(v, 'rgba(155,228,242,0.13)', { lw: 8 });
  for (const k of [-1, 0, 1]) courbe([[270 + k * 70, 73 - Math.abs(k) * -4], [270 + k * 118, 130], [270 + k * 128, 250]], 'rgba(9,7,32,0.75)', 5);
  courbe([[70, 190], [90, 116], [160, 92]], 'rgba(255,255,255,0.55)', 8);
  forme(bancal(10, 240, 520, 434, 5, 11), P.metal2, { lw: 7 });
  for (let i = 0; i < 12; i++) for (const x of [17, 523]) rond(x, 264 + i * 35, 2.6, P.encre, { lw: 0 });
  txt('LE DÔME', 270, 252, { t: 17, al: 'center', col: P.mauve });
  for (const [nom, [x, y]] of Object.entries(PLACE3)) peindrePiece(nom, x, y, g.niveau(nom), true);
  for (const x of [244, 296]) { ligne([[x, 672], [x, bas + 10]], P.encre, 12); ligne([[x, 672], [x, bas + 10]], P.metal, 5); }
}
export function vieDome(g) {
  const t = g.temps;
  const c = ctx();
  // Une baleine passe au loin
  const q = (t * 12) % 900;
  c.globalAlpha = 0.5;
  c.save(); c.translate(720 - q, 60 + Math.sin(t * 0.6) * 8); forme(trace((p) => { p.moveTo(-70, 0); p.bezierCurveTo(-60, -40, 40, -36, 78, -4); p.lineTo(108, -22); p.lineTo(100, 2); p.lineTo(110, 20); p.lineTo(78, 6); p.bezierCurveTo(30, 34, -56, 34, -70, 0); }), P.nuit, { lw: 4 }); rond(-46, -6, 3, P.creme, { lw: 0 }); c.restore();
  c.globalAlpha = 1;
  meduseBallon(270, 130, g.niveau('quai'), t);
  const gris = g.gris();
  for (let i = 0; i < g.niveau('nurserie') * 2; i++) bebe(i, 276 + X_BEBES[i][0], 464 + X_BEBES[i][1] - 10, t, gris);
  if (g.S.resolu.coeur && g.niveau('jeux')) rouage(396, 378, 0.52, t, { coucou: t % 7 < 2 });
  if (g.niveau('boutique')) { const k = Math.floor(t / 4) % 3; pieuvre(196, 602 - Math.abs(Math.sin(t * 2)) * 3, 0.4, { col: P[['danger', 'glace', 'mauve'][k]], chapeau: ['foulard', 'casquette', 'bonnet'][k], t }); }
}
export function zonesDome(g, z) {
  z('trappe', 152, 684, 236, 64, 'Redescendre', () => g.changerAile(0));
  if (g.niveau('jeux')) z('jouer', 284, 400, 224, 46, 'Jouer', () => g.arcade());
  for (const nom in PLACE3) {
    const [x, y] = PLACE3[nom];
    const cout = g.cout(nom);
    z(nom, x + 4, y + 4, 232, 184, PIECES[nom].nom, () => g.ouvrir('piece', { nom }), { prix: cout ?? null, ok: cout !== undefined && g.S.perles >= cout && !g.manque(nom) });
  }
  z('meduseB', 170, 40, 200, 196, 'La méduse-ballon', () => {
    if (g.niveau('quai')) g.ouvrir('carte', { ch: 3 });
    else { g.son('non'); g.dire('Elle est toute dégonflée. Il faut d\'abord réparer le quai, juste en dessous.'); }
  });
}
export function boutonsDome(g) {
  bouton(160, 692, 220, 44, 'Redescendre', { col: P.mauve, ico: 'maison', t: 21, appui: g.appui === 'trappe' });
  if (g.niveau('jeux')) bouton(330, 404, 136, 36, `Jouer : +${g.T.lots[g.niveau('jeux')]}`, { col: P.lueur, t: 17, appui: g.appui === 'jouer' });
}
// Bouton « Monter », sur l'écran de la station.
export function vieEchelle(g) {
  if (!g.chapitre3() || g.aile) return;
  if (!g.niveau('quai')) halo(140, 723, 130, P.primary, 0.6 + Math.sin(g.temps * 4) * 0.25);
  bouton(34, 701, 200, 44, 'Monter', { col: P.primary, ico: 'ballon', t: 21, appui: g.appui === 'echelle' });
}
export function zoneEchelle(g, z) { if (g.chapitre3()) z('echelle', 26, 694, 216, 60, 'Monter', () => g.changerAile(2)); }
