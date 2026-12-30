// Trois habillages : le nom de la Technique au pinceau, les bords du combat selon le monde, et la fresque de l'armée.
import { MONDES, ESPECES } from './donnees.js';
import { halo, ligne, dur, TAU } from './trait.js';
import { dessineRoi } from './roi.js';

export const TECHNIQUES = {
  rouille: 'Dernier espoir', service: 'Lame du devoir', croc: 'Morsure du loup', jumelles: 'Danse jumelle', brume: 'Voile coupé', soie: 'Fil de la mort', givre: 'Zéro absolu', orage: 'Double foudre',
  serment: 'Parole tranchée', veuve: 'Moisson noire', braise: 'Pluie de cendres', tyran: 'Règne de sang', eclipse: 'Âmes arrachées', nuits: 'Mille coupures', aube: 'Percée des enfers', dernier: 'Jugement du démon',
};
export const DUREE_NOM = 1;
const HAUT = 560;
const alea = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

export function creerTableaux({ ctx, S, W, H, PAL, txt, vue, look, AURA, cartes, FONTE }) {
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

  // ---------- Les bords du monde ----------
  const forme = (g, pts, fond, trait = '#07040f', l = 3) => { dur(g, pts); g.fillStyle = fond; g.fill(); if (l) { g.lineWidth = l; g.lineJoin = 'round'; g.strokeStyle = trait; g.stroke(); } };
  /** Chaque thème dessine le bord gauche, k de 0,45 à 1 : il pousse à mesure qu'on approche du gardien. Le bord droit est son miroir. */
  const THEMES = {
    metro(g, k, d) { // des câbles arrachés et de la mousse qui goutte
      for (let i = 0; i < 4; i++) {
        const x = 4 + i * 11; const y = (150 + 190 * alea(i + d)) * k + 60;
        for (const [c, l] of [['#07040f', 9], ['#2f3b5e', 5], ['#6d83b8', 1.6]]) { g.lineCap = 'round'; g.lineWidth = l; g.strokeStyle = c; g.beginPath(); g.moveTo(x, -10); g.bezierCurveTo(x + 26 * k, y * 0.4, x - 16, y * 0.7, x + 9, y); g.stroke(); }
        forme(g, [x + 5, y - 4, x + 14, y - 4, x + 12, y + 14, x + 7, y + 14], '#c98a3c', '#07040f', 2);
      }
      for (let i = 0; i < 9; i++) { const y = 210 + i * 34; const l = (14 + 26 * alea(i * 3 + d)) * k; forme(g, [-6, y - 16, l * 0.7, y - 9, l, y + 3, l * 0.6, y + 15, -6, y + 20], i % 2 ? '#27566a' : '#1b3f55'); }
    },
    foret(g, k, d) { // une toile dans le coin, des ronces le long du bord
      g.lineCap = 'round';
      const R = 150 * k;
      for (let i = 0; i <= 5; i++) { const a = i / 5 * 1.57; ligne(g, '#ffd9f0a0', 1.6, 0, 92, Math.cos(a) * R, 92 + Math.sin(a) * R); }
      for (let n = 1; n < 6; n++) { g.beginPath(); for (let i = 0; i <= 5; i++) { const a = i / 5 * 1.57; const r = R * n / 6; const x = Math.cos(a) * r; const y = 92 + Math.sin(a) * r; if (!i) g.moveTo(x, y); else { const b = a - 0.157; g.quadraticCurveTo(Math.cos(b) * r * 0.86, 92 + Math.sin(b) * r * 0.86, x, y); } } g.lineWidth = 1.4; g.strokeStyle = '#ffd9f090'; g.stroke(); }
      for (const [c, l] of [['#0d0414', 15], ['#4a1c58', 9], ['#7d3a8c', 3]]) { g.lineWidth = l * (0.6 + 0.4 * k); g.strokeStyle = c; g.beginPath(); g.moveTo(-6, HAUT); for (let i = 0; i < 6; i++) g.quadraticCurveTo((i % 2 ? -8 : 34) * k, HAUT - 40 - i * 58 * k, 8, HAUT - 62 - i * 58 * k); g.stroke(); }
      for (let i = 0; i < 11; i++) { const y = HAUT - 30 - i * 31 * k; const s = i % 2 ? 1 : -0.4; forme(g, [10, y - 6, 10 + 25 * s * k + 6 * alea(i + d), y - 16, 12, y + 5], '#a04fae', '#0d0414', 2); }
    },
    col(g, k, d) { // des cristaux de givre poussent depuis le bord, des glaçons pendent
      for (let i = 0; i < 11; i++) {
        const y = 150 + i * 38; const l = (26 + 46 * alea(i * 7 + d)) * k; const h = 13 + 9 * alea(i + 2); const p = (alea(i + 5) - 0.5) * 40;
        forme(g, [-8, y - h, l * 0.7, y + p - h * 0.5, l, y + p, l * 0.6, y + p + h * 0.5, -8, y + h], i % 3 ? '#9fd4f7' : '#d8f2ff', '#1c4478', 2.4);
        dur(g, [-8, y - h * 0.2, l * 0.66, y + p - h * 0.2, l, y + p, -8, y + h * 0.4]); g.fillStyle = '#ffffff80'; g.fill();
      }
      for (let i = 0; i < 5; i++) { const x = i * 17 - 4; const l = (70 + 70 * alea(i + 9 + d)) * k * (1 - i * 0.13); forme(g, [x, -8, x + 17, -8, x + 9, l], '#bfe6ff', '#1c4478', 2.4); ligne(g, '#ffffffc0', 2, x + 6, 0, x + 8, l * 0.6); }
    },
    chateau(g, k, d) { // une tenture déchirée et une chaîne
      const y = 380 * k + 60;
      forme(g, [-6, 60, 40 * k, 66, 44 * k, y * 0.55, 33 * k, y * 0.62, 40 * k, y * 0.8, 22 * k, y * 0.77, 24 * k, y, 8, y * 0.86, -6, y * 0.95], '#4a1f7a', '#0a0616', 3);
      dur(g, [-6, 60, 14 * k, 63, 17 * k, y * 0.7, -6, y * 0.8]); g.fillStyle = '#6b35a8'; g.fill();
      ligne(g, '#d9a23e', 3, -6, 78, 40 * k, 84);
      ligne(g, '#d9a23e', 2, 34 * k, 86, 36 * k, y * 0.5);
      for (let i = 0; i < 13 * k; i++) { g.save(); g.translate(52 * k + 4, i * 19 - 6); g.rotate(i % 2 ? 0.1 : 0); g.lineWidth = 6; g.strokeStyle = '#0a0616'; g.beginPath(); g.ellipse(0, 0, i % 2 ? 2.4 : 6, 9, 0, 0, TAU); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#8f86ad'; g.stroke(); g.restore(); }
      for (let i = 0; i < 4; i++) { const h = (46 + 40 * alea(i + d)) * k; const x = i * 16 - 5; forme(g, [x, HAUT, x + 3, HAUT - 46 - h * 0.7, x + 7, HAUT - 60 - h, x + 11, HAUT - 46 - h * 0.7, x + 14, HAUT], '#241540', '#0a0616', 2.4); }
    },
    braise(g, k, d) { // de la roche fendue, la lave dedans
      for (let i = 0; i < 9; i++) {
        const y = 128 + i * 50; const l = (30 + 40 * alea(i * 5 + d)) * k;
        forme(g, [-8, y - 30, l * 0.55, y - 24, l, y - 4, l * 0.8, y + 16, l * 0.3, y + 26, -8, y + 28], i % 2 ? '#3d1420' : '#2c0d18', '#0b0308', 3);
        g.lineCap = 'round';
        for (const [c, w] of [['#ff5a1f', 5], ['#ffd27a', 2]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(-6, y - 8); g.lineTo(l * 0.3, y - 2); g.lineTo(l * 0.42, y + 9); g.lineTo(l * 0.7, y + 4); g.stroke(); }
      }
    },
    faille(g, k, d) { // l'espace se brise : des éclats violets et le vide derrière
      for (let i = 0; i < 10; i++) {
        const y = 120 + i * 46; const l = (24 + 50 * alea(i * 9 + d)) * k; const h = 26 + 16 * alea(i + 1);
        forme(g, [-8, y - h, l, y - h * 0.2, l * 0.45, y + h * 0.4, -8, y + h], i % 2 ? '#1a0b40' : '#0d0626', '#a97bff', 2.2);
        if (i % 2) forme(g, [l + 8, y - 12, l + 18, y - 4, l + 13, y + 9, l + 5, y + 3], '#5b34c0', '#d5b8ff', 1.8);
      }
    },
  };
  const FIN = 0.56; // étroits : ils ne cachent ni les monstres ni les chiffres
  const LUEUR = { braise: '#ff6a2a', faille: '#8f5cff', col: '#bfe8ff' };
  const bordsDe = (monde, n, pas, f) => vue(`bords${n}-${pas}`, W, HAUT, (g) => {
    const k = 0.45 + 0.55 * pas / 4;
    g.save(); g.scale(FIN, 1); f(g, k, 3); g.restore();
    g.save(); g.translate(W, 0); g.scale(-FIN, 1); f(g, k, 17); g.restore();
  });
  /** Dessine d'avance les bords d'un monde, pour son arrivée. */
  const prepareBords = (monde) => { const n = MONDES.indexOf(monde); if (THEMES[monde.fond]) bordsDe(monde, n, 0, THEMES[monde.fond]); };
  /** pas : portail dans le monde, de 0 à 4. */
  function bords(monde, pas, t) {
    const n = MONDES.indexOf(monde);
    const f = THEMES[monde.fond];
    if (n < 0 || !f) return;
    const im = bordsDe(monde, n, pas, f);
    const c = LUEUR[monde.fond];
    if (c) for (const x of [0, W]) for (let i = 0; i < 3; i++) halo(ctx, x, 210 + i * 120, 90, c, (0.28 + 0.12 * Math.sin(t * 1.8 + i * 2 + x)) * (0.5 + pas / 8));
    ctx.drawImage(im, 0, 0, W, HAUT);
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
    txt(n === ORDRE.length ? 'Ton armée est au complet !' : 'Chaque ombre levée s’allume à sa place', 26, 80, 17, n === ORDRE.length ? '#ffc65c' : '#b9b0d8', 'left', 700);
    ctx.drawImage(toile, 0, Y, W, FH);
    for (const { id, q: [x, y, , h] } of ORDRE) if (eue(id)) halo(ctx, x, Y + y - h * 0.5, h * 0.5, AURA[look(id)], 0.1 + 0.1 * Math.sin(t * 1.6 + x));
    for (let i = 0; i < 18; i++) { const v = (t * 0.05 * (1 + (i % 3) * 0.4) + i * 0.137) % 1; halo(ctx, (i * 97 + 20 * Math.sin(t + i)) % W, Y + FH - v * 620, 4 + (i % 3) * 2, '#d9b8ff', Math.sin(v * Math.PI) * 0.8); }
    ligne(ctx, '#ffc65c', 3, 0, Y, W, Y); ligne(ctx, '#ffc65c', 3, 0, Y + FH, W, Y + FH);
  }
  /** L'ombre sous le doigt, celle de devant d'abord. */
  const sous = (x, y) => [...ORDRE].reverse().find(({ q: [a, b, w, h] }) => Math.abs(x - a) < w * 0.36 && y - Y < b && y - Y > b - h * 0.85)?.id ?? null;
  return { nomTechnique, bords, prepareBords, fresque, sous };
}
