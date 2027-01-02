// Deux habillages : le nom de la Technique au pinceau et la fresque de la troupe.
import { ESPECES, ESP, MYTHES, PANTHEON } from './donnees.js';
import { halo, ligne, dur, TAU } from './trait.js';
import { dessineRoi } from './roi.js';
import { decorDieu, FACES } from './decors-dieux.js';
import { dieuPret } from './pantins-mythes.js';

export const TECHNIQUES = {
  rouille: 'Dernier espoir', service: 'Lame du devoir', croc: 'Morsure du loup', jumelles: 'Danse jumelle', brume: 'Voile coupé', soie: 'Fil de la mort', givre: 'Zéro absolu', orage: 'Double foudre',
  serment: 'Parole tranchée', veuve: 'Moisson noire', braise: 'Pluie de cendres', tyran: 'Règne de sang', eclipse: 'Moisson de minuit', nuits: 'Mille coupures', aube: 'Percée des enfers', dernier: 'Jugement de braise',
};
export const DUREE_NOM = 1;
const HAUT = 560;
const alea = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

export function creerTableaux({ ctx, S, W, H, PAL, txt, look, AURA, cartes, FONTE }) {
  // ---------- Le nom de la Technique ----------
  /** t : secondes depuis le coup. Le trait de pinceau file, le nom suit, puis l'encre s'efface. */
  function nomTechnique(t, s, coul, y) {
    const k = 1 - (1 - Math.min(1, t / 0.2)) ** 3;
    const fin = Math.max(0, (t - DUREE_NOM + 0.28) / 0.28);
    ctx.save();
    ctx.globalAlpha = 1 - fin;
    ctx.translate(W / 2 + fin * 26, y);
    ctx.rotate(-0.09);
    const L = 292;
    ctx.beginPath(); ctx.rect(-L - 30, -90, (2 * L + 60) * k, 180); ctx.clip();
    for (const [dy, h, c, g] of [[7, 47, coul, 3], [0, 43, '#0a0616', 1]]) { // la couleur dépasse sous l'encre
      ctx.beginPath();
      ctx.moveTo(-L, dy - h * 0.2);
      for (let i = 0; i <= 26; i++) { const u = i / 26; ctx.lineTo(-L + u * 2 * L, dy - h * (0.72 + 0.28 * Math.sin(u * 3.1)) + 7 * (alea(i + g * 40) - 0.5)); }
      for (let i = 0; i < 6; i++) { ctx.lineTo(L + 14 - 46 * alea(i * 3 + g), dy - h * 0.5 + i * h * 0.24); ctx.lineTo(L - 20 - 60 * alea(i * 5 + g), dy - h * 0.38 + i * h * 0.24); } // poils du pinceau
      for (let i = 26; i >= 0; i--) { const u = i / 26; ctx.lineTo(-L + u * 2 * L, dy + h * (0.66 + 0.3 * Math.sin(u * 2.6 + 0.4)) + 7 * (alea(i + g * 90) - 0.5)); }
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
    }
    for (let i = 0; i < 9; i++) ligne(ctx, i % 2 ? '#ffffff12' : `${coul}40`, 1 + 2 * alea(i), -L + 60 * alea(i + 7), -30 + i * 8, L - 90 * alea(i + 3), -30 + i * 8 + 4);
    ctx.rotate(0.02);
    const taille = Math.min(62, Math.round(960 / s.length));
    const z = 1 + 0.35 * (1 - Math.min(1, t / 0.14)); // il claque en place
    ctx.scale(z, z);
    ctx.transform(1, 0, -0.16, 1, 0, 0);
    ctx.lineJoin = 'round';
    txt(s, 3, 5, taille, coul, 'center', 900, 520);
    txt(s, 0, 0, taille, '#ffffff', 'center', 900, 520);
    ctx.restore();
  }

  // ---------- La fresque ----------
  const Y = 104; const FH = 740; // cadre du tableau
  // Pieds [x, y], place [largeur, hauteur], regard (1 vers la droite) : du fond vers l'avant.
  const PLACES = {
    2: { neant: [270, 300, 400, 250, 1], colosse: [92, 420, 210, 205, 1], seigneur: [448, 420, 210, 215, -1], rouge: [398, 492, 150, 185, -1], reine: [146, 500, 170, 165, 1], croc: [112, 632, 215, 135, 1] },
    1: [[446, 560, 150, 130, -1], [58, 552, 120, 120, 1], [366, 598, 130, 120, -1], [492, 640, 120, 115, -1], [180, 596, 110, 110, 1], [414, 690, 140, 115, -1]],
    0: [[56, 692, 140, 116, 1], [168, 700, 150, 116, 1], [486, 712, 140, 116, -1], [262, 722, 140, 112, 1], [380, 726, 140, 112, -1], [96, 730, 140, 108, 1]],
  };
  const ORDRE = [...[2, 1, 0].flatMap((r) => ESPECES.filter((e) => e.rar === r).map((e, i) => ({ id: e.id, r, q: r === 2 ? PLACES[2][e.id] ?? [270, 520, 150, 150, 1] : PLACES[r][i] })))].sort((a, z) => a.q[1] - z.q[1]);
  let toile = null; let cle = '';
  const eue = (id) => !!S.ombres[id];
  function peint() {
    const n = ORDRE.filter((o) => eue(o.id)).length;
    const plein = n === ORDRE.length;
    toile ??= Object.assign(document.createElement('canvas'), { width: W * 2, height: FH * 2 });
    const g = toile.getContext('2d');
    g.setTransform(2, 0, 0, 2, 0, 0);
    const d = g.createLinearGradient(0, 0, 0, FH);
    for (const [k, c] of plein ? [[0, '#3a1470'], [0.4, '#a04fd0'], [0.62, '#ffb46a'], [1, '#2a0d3a']] : [[0, '#0c0726'], [0.42, '#3a2078'], [0.62, '#7a48b8'], [1, '#0d0722']]) d.addColorStop(k, c);
    g.fillStyle = d; g.fillRect(0, 0, W, FH);
    for (let i = 0; i < 60; i++) { g.globalAlpha = 0.3 + 0.7 * alea(i); g.fillStyle = '#ffffff'; g.fillRect(W * alea(i + 60), 300 * alea(i + 120), 1.6, 1.6); }
    g.globalAlpha = 1;
    halo(g, 270, 170, 330, plein ? '#ffdf9a' : '#b98cff', 0.7);
    g.beginPath(); g.arc(270, 165, 128, 0, TAU); g.fillStyle = plein ? '#fff0c8' : '#e2cfff'; g.fill();
    g.beginPath(); g.arc(232, 140, 24, 0, TAU); g.arc(318, 205, 32, 0, TAU); g.arc(262, 226, 13, 0, TAU); g.fillStyle = plein ? '#ffe0a0' : '#cdb2f5'; g.fill();
    for (const [y, c, a, s] of [[330, '#2a1660', 90, 5], [400, '#1a0d44', 70, 11]]) { const p = [0, FH, 0, y]; for (let i = 0; i <= 9; i++) p.push(i * 60 + 20 * alea(i + s), y - a * alea(i * 3 + s)); p.push(W, y, W, FH); dur(g, p); g.fillStyle = c; g.fill(); }
    for (let i = 0; i < 4; i++) { const y = 560 + i * 48; const l = 90 + i * 46; dur(g, [270 - l, y, 270 + l, y, 270 + l + 24, y + 50, 270 - l - 24, y + 50]); g.fillStyle = i % 2 ? '#221248' : '#2c1859'; g.fill(); ligne(g, '#6b48b0', 2, 270 - l, y, 270 + l, y); } // les marches du trône
    const roi = () => { g.save(); halo(g, 270, 500, 150, S.tenue === 7 ? '#ffc65c' : '#8a4bff', 0.6); g.translate(262, 612); g.scale(0.95, 0.95); dessineRoi(g, { tenue: S.tenue, t: 1.1, k: -1 }); g.restore(); };
    let fait = false;
    for (const { id, q: [x, y, w, h, s] } of ORDRE) {
      if (!fait && y > 612) { roi(); fait = true; }
      const ok = eue(id);
      const c = document.createElement('canvas'); c.width = 900; c.height = 700;
      const z = c.getContext('2d');
      z.translate(450, 640); z.scale(2, 2);
      cartes.debout(z, id, w, h, { t: 1, forme: ok ? look(id) : 0, leger: true });
      if (!ok) { z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = '#150b33'; z.fillRect(0, 0, 900, 700); }
      if (ok) halo(g, x, y - h * 0.45, Math.max(w, h) * 0.6, AURA[look(id)], 0.4);
      g.save(); g.translate(x, y); g.scale(s, 1);
      if (!ok) { g.globalAlpha = 0.9; g.shadowColor = '#8f6fe0'; g.shadowBlur = 7; }
      g.drawImage(c, -225, -320, 450, 350);
      g.restore();
      if (!ok) { g.font = `900 ${Math.round(Math.min(38, h * 0.26))}px ${FONTE}`; g.textAlign = 'center'; g.fillStyle = '#a98be0'; g.fillText('?', x, y - h * 0.36); }
    }
    if (!fait) roi();
    const b = g.createLinearGradient(0, FH - 90, 0, FH); b.addColorStop(0, '#0a071800'); b.addColorStop(1, '#0a0718a0'); g.fillStyle = b; g.fillRect(0, FH - 90, W, 90);
  }
  function fresque(t) {
    const c = `${S.tenue}|${S.arme}|${ORDRE.map((o) => (eue(o.id) ? look(o.id) : '-')).join('')}`;
    if (c !== cle) { cle = c; peint(); }
    const n = ORDRE.filter((o) => eue(o.id)).length;
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    txt('La fresque', 26, 44, 36, PAL.fg, 'left', 900);
    txt(`${n} / ${ORDRE.length}`, 514, 44, 26, n === ORDRE.length ? '#ffc65c' : '#b9b0d8', 'right', 900);
    txt(n === ORDRE.length ? 'Ta troupe est au complet !' : 'Chaque compagnon s’allume à sa place', 26, 80, 17, n === ORDRE.length ? '#ffc65c' : '#b9b0d8', 'left', 700);
    ctx.drawImage(toile, 0, Y, W, FH);
    for (const { id, q: [x, y, , h] } of ORDRE) if (eue(id)) halo(ctx, x, Y + y - h * 0.5, h * 0.5, AURA[look(id)], 0.1 + 0.1 * Math.sin(t * 1.6 + x));
    for (let i = 0; i < 18; i++) { const v = (t * 0.05 * (1 + (i % 3) * 0.4) + i * 0.137) % 1; halo(ctx, (i * 97 + 20 * Math.sin(t + i)) % W, Y + FH - v * 620, 4 + (i % 3) * 2, '#d9b8ff', Math.sin(v * Math.PI) * 0.8); }
    ligne(ctx, '#ffc65c', 3, 0, Y, W, Y); ligne(ctx, '#ffc65c', 3, 0, Y + FH, W, Y + FH);
  }
  // ---------- Le Panthéon : la fresque des six dieux, en vitrail ----------
  const VW = W / 3; const VH = FH / 2;
  let vitrail = null; let cleV = '';
  function peintDieux() {
    vitrail ??= Object.assign(document.createElement('canvas'), { width: W * 2, height: FH * 2 });
    const g = vitrail.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = '#07040f'; g.fillRect(0, 0, W, FH);
    MYTHES.forEach((id, i) => { // les décors d'abord : les ailes et les capes débordent sur les voisins
      const x = (i % 3) * VW; const y = (i / 3 | 0) * VH;
      g.save(); g.beginPath(); g.rect(x, y, VW, VH); g.clip(); g.drawImage(decorDieu(id), 110, 0, 440, 660 * VH / 330 * 0.8, x - 12, y - 6, VW + 24, VH + 12);
      if (!eue(id)) { g.fillStyle = '#0a0620d8'; g.fillRect(x, y, VW, VH); }
      g.restore();
    });
    for (const x of [VW, 2 * VW]) ligne(g, '#ffc65c', 4, x, 0, x, FH);
    ligne(g, '#ffc65c', 4, 0, VH, W, VH);
    MYTHES.forEach((id, i) => {
      const ok = eue(id); const x = (i % 3 + 0.5) * VW; const y = (i / 3 | 0) * VH;
      const c = document.createElement('canvas'); c.width = 700; c.height = 700; const z = c.getContext('2d');
      z.translate(350, 660); z.scale(2, 2); cartes.debout(z, id, 226, 300, { t: 1, forme: ok ? look(id) : 0, leger: true });
      if (!ok) { z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = '#1a1038'; z.fillRect(0, 0, 700, 700); }
      g.save(); g.beginPath(); g.rect(0, y, W, VH); g.clip(); if (!ok) { g.shadowColor = '#8f6fe0'; g.shadowBlur = 9; }
      g.drawImage(c, x - 175, y + VH - 48 - 330, 350, 350); g.restore();
      const b = g.createLinearGradient(0, y + VH - 96, 0, y + VH - 44); b.addColorStop(0, '#07040f00'); b.addColorStop(1, '#07040ff0'); g.fillStyle = b; g.fillRect(x - VW / 2 + 2, y + VH - 96, VW - 4, 94);
    });
  }
  function pantheon(t) {
    const c = MYTHES.map((id) => (dieuPret(id) ? 1 : 0) + (eue(id) ? look(id) : '-')).join('|'); // les images arrivent une à une
    if (c !== cleV) { cleV = c; peintDieux(); }
    const n = MYTHES.filter(eue).length; const plein = n === MYTHES.length;
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    txt(PANTHEON.nom, 26, 44, 36, PAL.fg, 'left', 900);
    txt(`${n} / ${MYTHES.length}`, 514, 44, 26, plein ? '#ffc65c' : '#b9b0d8', 'right', 900);
    txt(PANTHEON.effet, 26, 80, 17, plein ? '#ffc65c' : '#b9b0d8', 'left', 700, 488);
    ctx.drawImage(vitrail, 0, Y, W, FH);
    MYTHES.forEach((id, i) => {
      const ok = eue(id); const x = (i % 3 + 0.5) * VW; const y = Y + (i / 3 | 0) * VH;
      if (ok) for (let k = 0; k < 5; k++) { const v = (t * 0.09 * (1 + (k % 3) * 0.3) + k * 0.21 + i * 0.13) % 1; halo(ctx, x + Math.sin(k * 2.4 + t * 0.6 + i) * 74, y + VH - 60 - v * 280, 5 + k % 3 * 2, FACES[id].coul, Math.sin(v * Math.PI) * 0.9); }
      txt(ok ? ESP[id].nom : '???', x, y + VH - 40, 19, ok ? '#ffffff' : '#a98be0', 'center', 900, VW - 16);
      txt(ok ? FACES[id].titre : `Portail ${ESP[id].mythe}`, x, y + VH - 18, 15, ok ? FACES[id].coul : '#8a80b0', 'center', 800, VW - 16);
    });
    ligne(ctx, '#ffc65c', 3, 0, Y, W, Y); ligne(ctx, '#ffc65c', 3, 0, Y + FH, W, Y + FH);
  }
  /** L'ombre sous le doigt, celle de devant d'abord. dieux : on regarde le Panthéon. */
  const sous = (x, y, dieux) => (dieux ? MYTHES[Math.min(2, Math.max(0, x / VW | 0)) + 3 * Math.min(1, Math.max(0, (y - Y) / VH | 0))] : [...ORDRE].reverse().find(({ q: [a, b, w, h] }) => Math.abs(x - a) < w * 0.36 && y - Y < b && y - Y > b - h * 0.85)?.id ?? null);
  return { nomTechnique, fresque, pantheon, sous };
}
