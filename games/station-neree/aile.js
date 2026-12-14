// Chapitre 2 : la nouvelle aile, sous la station (hangar, cuisine, salon de musique, dortoir, et le Nautile).
import { PIECES } from './partie.js';
import { P, ctx, forme, trace, rr, rond, ovale, poly, ligne, courbe, bancal, brosse, halo, txt, icone, yeux, etoile, bouton } from './dessin.js';
import { eau, pic, algue, meubles, MUR, peindrePiece } from './base.js';
import { humain, pepin, fantome } from './personnages.js';

export const PLACE2 = { hangar: [24, 122], cuisine: [276, 122], musique: [24, 324], dortoir: [276, 324] };
Object.assign(MUR, { hangar: 'metal2', cuisine: 'brun', musique: 'prune', dortoir: 'nuit' });

Object.assign(meubles, {
  hangar(n) {
    rr(14, 22, 92, 60, 3, P.bois, { lw: 4 }); // panneau d'outils
    ['clef', 'pince', 'manche'].forEach((o, i) => icone(o, 34 + i * 27, 52, 0.75));
    ligne([[120, -4], [226, -4]], P.encre, 12);
    ligne([[178, 0], [178, 44]], P.encre, 4);
    courbe([[178, 44], [196, 56], [180, 66], [168, 58]], n ? P.secondary : P.metal, 7);
    if (n) {
      rr(22, 112, 92, 54, 7, P.orange, { vers: P.danger, y0: 112, y1: 166 });
      for (let i = 0; i < 3; i++) rond(42 + i * 26, 138, 9, P.metal, { lw: 3.5 });
      rr(50, 92, 14, 22, 3, P.metal, { lw: 3.5 });
    } else { rr(30, 136, 40, 30, 3, P.metal, { lw: 3.5 }); rond(96, 154, 12, P.metal2, { lw: 3.5 }); }
    if (n > 1) for (const x of [136, 166]) { halo(x, 140, 30, P.secondary, 0.8); rond(x, 142, 14, P.secondary, { lw: 4 }); rr(x - 5, 154, 10, 13, 2, P.metal, { lw: 3 }); }
    if (n > 2) { rond(206, 134, 24, P.bois, { lw: 4.5 }); rond(206, 134, 14, P.metal2, { lw: 4 }); ligne([[206, 110], [206, 70]], P.creme, 4); rr(192, 154, 28, 13, 2, P.metal, { lw: 3.5 }); }
  },
  cuisine(n) {
    rr(14, 108, 124, 58, 5, n ? P.metal : P.metal2, { lw: 4 });
    if (n) {
      for (const x of [44, 106]) { rr(x - 20, 82, 40, 26, 5, x === 44 ? P.danger : P.orange, { lw: 4 }); ovale(x, 82, 20, 6, P.lueur, { lw: 3.5 }); ligne([[x + 20, 90], [x + 32, 88]], P.encre, 5); }
      for (let i = 0; i < 4; i++) rond(34 + i * 27, 122, 4.5, P.encre, { lw: 0 });
    }
    rr(16, 30, 116, 7, 2, P.bois, { lw: 3 });
    for (let i = 0; i < 4; i++) rr(24 + i * 26, 12, 16, 18, 4, n ? P[['vert', 'secondary', 'primary', 'glace'][i]] : P.metal2, { lw: 3 });
    if (n > 1) { rr(156, 76, 64, 90, 7, P.metal, { lw: 4 }); halo(188, 126, 34, P.orange, 0.9); rr(164, 106, 48, 40, 5, P.orange, { lw: 4 }); ovale(188, 136, 15, 7, P.creme, { lw: 3 }); for (const x of [172, 188, 204]) rond(x, 92, 4.5, P.danger, { lw: 2.5 }); rr(176, -4, 24, 80, 0, P.metal2, { lw: 4 }); }
    if (n > 2) { for (let i = 0; i < 5; i++) { ligne([[150 + i * 17, 0], [150 + i * 17, 12 + (i % 2) * 8]], P.encre, 3); } for (const [x, k] of [[24, 'primary'], [68, 'secondary'], [112, 'lueur']]) { rr(x - 12, 148, 26, 18, 3, P[k], { lw: 3 }); rond(x + 1, 144, 5, P.danger, { lw: 2.5 }); } etoile(76, 56, 14, P.secondary, { lw: 3 }); }
  },
  musique(n) {
    rr(14, 84, 96, 82, 6, n ? P.bois : P.metal2, { lw: 4.5 }); // piano droit
    rr(8, 120, 110, 15, 3, P.creme, { lw: 3.5 });
    for (let i = 1; i < 10; i++) ligne([[8 + i * 11, 120], [8 + i * 11, 135]], P.encre, i % 3 ? 2 : 4);
    if (!n) ovale(62, 166, 62, 12, P.secondary, { lw: 3.5 });
    if (n) { for (const x of [34, 88]) { rr(x - 4, 64, 8, 20, 2, P.creme, { lw: 2.5 }); halo(x, 58, 18, P.secondary, 0.9); ovale(x, 58, 4, 7, P.secondary, { lw: 2 }); } rr(44, 94, 34, 20, 2, P.creme, { lw: 3 }); }
    if (n > 1) { // harpe
      courbe([[140, 166], [132, 74], [160, 58], [178, 66], [186, 84]], P.encre, 13);
      courbe([[140, 166], [132, 74], [160, 58], [178, 66], [186, 84]], P.secondary, 7);
      ligne([[186, 84], [140, 166]], P.encre, 13); ligne([[186, 84], [140, 166]], P.secondary, 7);
      for (let i = 0; i < 4; i++) ligne([[148 + i * 8, 74 - i], [146 + i * 8, 152 - i * 15]], P.creme, 2);
    }
    if (n > 2) { rond(208, 138, 27, P.danger, { lw: 4.5 }); rond(208, 138, 19, P.creme, { lw: 3.5 }); ligne([[228, 112], [232, 70]], P.metal, 4); ovale(230, 70, 16, 5, P.secondary, { lw: 3 }); icone('trompette', 210, 34, 1.1); for (const [x, y] of [[20, 24], [64, 40], [120, 22]]) txt('♪', x, y, { t: 28, col: P.lueur, bord: 4 }); }
  },
  dortoir(n) {
    const lit = (x, y, k) => { rr(x, y, 92, 12, 3, P.bois, { lw: 3.5 }); rr(x + 4, y - 14, 84, 16, 7, P[k], { lw: 3.5 }); rr(x + 4, y - 20, 26, 15, 7, P.creme, { lw: 3 }); };
    if (!n) { poly([[20, 150], [110, 132], [112, 146], [22, 164]], P.bois); poly([[136, 140], [222, 156], [220, 168], [134, 152]], P.bois); return; }
    for (const x of [14, 104]) rr(x, 52, 8, 114, 2, P.bois, { lw: 3.5 });
    lit(16, 148, 'mousse');
    lit(16, 88, 'violet');
    if (n > 1) { for (const x of [130, 220]) rr(x, 52, 8, 114, 2, P.bois, { lw: 3.5 }); lit(132, 148, 'secondary'); lit(132, 88, 'bleu'); }
    if (n > 2) { courbe([[0, 10], [60, 34], [120, 10], [180, 34], [240, 10]], P.encre, 3); for (let i = 0; i < 7; i++) rond(18 + i * 34, i % 2 ? 15 : 25, 7, P[['secondary', 'primary', 'lueur'][i % 3]], { lw: 2.5 }); rr(110, 138, 26, 28, 5, P.mauve, { lw: 3.5 }); rr(108, 130, 30, 14, 6, P.creme, { lw: 3 }); }
  },
});

function nautile(x, y, n, t) {
  const c = ctx();
  c.save();
  c.translate(x, y + (n ? Math.sin(t * 1.4) * 6 : 0));
  if (!n) c.rotate(0.12);
  const col = n ? P.secondary : P.metal;
  if (n > 1) for (const k of [0, 1]) { const g = c.createLinearGradient(-120, 0, -280, 0); g.addColorStop(0, 'rgba(255,226,140,0.5)'); g.addColorStop(1, 'rgba(255,226,140,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-112, 8 + k * 22); c.lineTo(-290, -30 + k * 40); c.lineTo(-290, 40 + k * 40); c.closePath(); c.fill(); }
  // Hélice, queue, coque
  c.save(); c.translate(134, 4); c.scale(1, n ? Math.cos(t * 9) : 1); ovale(0, -22, 9, 24, P.orange, { lw: 4 }); ovale(0, 22, 9, 24, P.orange, { lw: 4 }); c.restore();
  poly([[86, -18], [128, -8], [128, 16], [86, 28]], P.metal, { lw: 5 });
  rr(-24, -88, 58, 42, 8, col, { lw: 5 });
  courbe([[6, -88], [6, -116], [-18, -116]], P.encre, 13); courbe([[6, -88], [6, -116], [-18, -116]], P.metal, 6);
  const coque = trace((p) => p.ellipse(0, 4, 122, 58, 0, 0, Math.PI * 2));
  forme(coque, col, { vers: n ? P.orange : P.metal2, y0: -40, y1: 80, lw: 6 });
  brosse(coque, [-120, -50, 240, 110], [P.creme, P.encre, P.orange], 26, 8, { alpha: 0.14, ep: 10, angle: 0.1 });
  for (const [a, r] of [[-70, 25], [-8, 20], [44, 20]]) { rond(a, 0, r, P.metal, { lw: 4.5 }); rond(a, 0, r - 7, n ? P.glace : P.encre, { lw: 3.5 }); if (n) courbe([[a - r * 0.4, -2], [a - r * 0.35, -r * 0.4], [a, -r * 0.45]], '#ffffff', 3); }
  if (n > 1) for (const k of [0, 1]) { halo(-112, 10 + k * 22, 26, P.secondary, 0.9); rond(-108 + k * 8, 10 + k * 24, 10, P.creme, { lw: 4 }); }
  if (n > 2) { rond(6, 60, 16, P.bois, { lw: 4.5 }); ligne([[6, 72], [6, 92]], P.encre, 5); courbe([[6, 92], [20, 102], [4, 108], [-4, 100]], P.encre, 6); }
  if (!n) { for (const [a, b, r] of [[-30, -14, 0.5], [40, 18, -0.4]]) { c.save(); c.translate(a, b); c.rotate(r); rr(-44, -9, 88, 18, 3, P.bois, { lw: 4 }); c.restore(); } } else txt('NAUTILE', -10, 38, { t: 17, al: 'center', col: P.encre });
  c.restore();
}

export function fondAile(g, haut, bas) {
  eau(haut, bas);
  pic(80, 800, 260, 720, P.eau2, 1);
  pic(500, 800, 240, 600, P.bg, -1);
  // Échelle vers la station
  for (const x of [244, 296]) ligne([[x, haut], [x, 126]], P.encre, 12), ligne([[x, haut], [x, 126]], P.metal, 5);
  for (let y = haut + 14; y < 120; y += 24) ligne([[244, y], [296, y]], P.metal, 5);
  forme(bancal(10, 96, 520, 436, 5, 7), P.metal2, { lw: 7 });
  for (let i = 0; i < 12; i++) for (const x of [17, 523]) rond(x, 122 + i * 35, 2.6, P.encre, { lw: 0 });
  txt('AILE BASSE', 270, 110, { t: 17, al: 'center', col: P.mauve });
  for (const [nom, [x, y]] of Object.entries(PLACE2)) peindrePiece(nom, x, y, g.niveau(nom), true);
  // Grotte du sous-marin
  const sol = trace((p) => { p.moveTo(-20, 716); p.quadraticCurveTo(150, 690, 300, 716); p.quadraticCurveTo(430, 734, 560, 704); p.lineTo(560, bas + 20); p.lineTo(-20, bas + 20); p.closePath(); });
  forme(sol, P.muted, { vers: P.bg, y0: 700, y1: 870, lw: 5 });
  brosse(sol, [0, 700, 540, 150], [P.mauve, P.accent, P.bg], 40, 19, { alpha: 0.2, ep: 12 });
  algue(22, 800, 190, P.sarcelle, 1, 14);
  algue(520, 800, 170, P.sarcelle, -1, 15);
}

// Où vit chacun : [pièce, x, y, échelle]
const COIN = { abel: ['hangar', 138, 262], lou: ['musique', 142, 464], oriol: ['cuisine', 424, 262], sacha: ['dortoir', 396, 462], maren: ['dortoir', 462, 462] };
export function vieAile(g) {
  const t = g.temps;
  yeux(60, 650, 0.8, t, P.lueur);
  yeux(486, 690, 0.7, t + 1.4, P.secondary);
  nautile(270, 630, g.niveau('hangar'), t);
  for (const nom in PLACE2) {
    if (g.niveau(nom)) continue;
    const [x, y] = PLACE2[nom];
    const q = (t * 0.7 + x * 0.01 + y * 0.003) % 1;
    ovale(x + 60, y + 6 + q * q * 178, 3, 5, P.glace, { lw: 0 });
  }
  if (g.niveau('cuisine')) for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; ctx().globalAlpha = (1 - q) * 0.6; rond(322 + (i % 2) * 60, 198 - q * 50, 6 + q * 8, P.creme, { lw: 0 }); } ctx().globalAlpha = 1;
  if (g.niveau('musique')) for (let i = 0; i < 3; i++) { const q = (t * 0.25 + i / 3) % 1; ctx().globalAlpha = 1 - q; txt('♪', 60 + i * 40 + Math.sin(t * 2 + i) * 8, 400 - q * 66, { t: 24, al: 'center', col: P[['secondary', 'lueur', 'primary'][i]], bord: 4 }); } ctx().globalAlpha = 1;
  g.logesEquipe().forEach((q, i) => { const [, x, y] = COIN[q]; humain(q, x + Math.sin(t * 0.5 + i) * 6, y - 22, 0.62, { t: t + i, coucou: (t + i * 2) % 9 < 1.5 }); });
  if (g.S.resolu.lueurs && g.niveau('dortoir')) pepin(424, 496, 0.34, { t, dort: t % 20 > 8 });
  else if (!g.S.resolu.lueurs && t % 19 < 4) fantome(430 + (t % 19) * 14, 610, 0.42, t, { alpha: Math.sin(((t % 19) / 4) * Math.PI) * 0.8, regard: 1 });
}
export function vieTrappe(g) { // bouton de passage entre les deux ailes
  if (!g.chapitre2()) return;
  const base = !g.aile;
  const y = base ? 701 : 22;
  if (base && !g.niveau('hangar')) halo(400, y + 22, 130, P.lueur, 0.6 + Math.sin(g.temps * 4) * 0.25);
  bouton(base ? 290 : 160, y, 220, 44, base ? 'Descendre' : 'Remonter', { col: base ? P.lueur : P.mauve, ico: base ? 'plonger' : 'maison', t: 21, appui: g.appui === 'trappe' });
}
export function zoneTrappe(g, z) { if (g.chapitre2()) z('trappe', g.aile ? 152 : 282, g.aile ? 12 : 694, 236, 60, g.aile ? 'Remonter' : 'Descendre', () => g.changerAile()); }

export function zonesAile(g, z) {
  zoneTrappe(g, z);
  for (const nom in PLACE2) {
    const [x, y] = PLACE2[nom];
    const cout = g.cout(nom);
    z(nom, x + 4, y + 4, 232, 184, PIECES[nom].nom, () => g.ouvrir('piece', { nom }), { prix: cout ?? null, ok: cout !== undefined && g.S.perles >= cout && !g.manque(nom) });
  }
  z('nautile', 130, 540, 280, 160, 'Le Nautile', () => {
    if (g.niveau('hangar')) g.ouvrir('carte', { ch: 2 });
    else { g.son('non'); g.dire('Un vieux sous-marin en morceaux. Il faut d\'abord réparer le hangar, en haut à gauche.'); }
  });
}
