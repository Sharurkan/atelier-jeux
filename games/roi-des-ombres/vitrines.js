// Trois vitrines : l'emblème de rang qui se brise, le mur d'armes et la comparaison de deux ombres.
import { ARMES, ESP, ELEMENTS, MONDES, mondeDe, RARETES, RANGS, COUL_RANG, TENUES, SIGLES } from './donnees.js';
import { melange } from './decor.js';
import { halo, ligne, dur, TAU } from './trait.js';
import { decorDieu } from './decors-dieux.js';

export const DUREE_RANG = 1.5;
const alea = (n) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };
const borne = (x) => Math.max(0, Math.min(1, x));
const doux = (x) => { const v = borne(x); return v * v * (3 - 2 * v); };

export function creerVitrines({ ctx, S, M, W, H, PAL, CARTE, DOUX, txt, txtBord, cadre, vueArme, cartes, look, AURA, court, pct, DONS, pointe }) {
  // ---------- L'emblème de rang ----------
  const LOSANGE = [0, -52, 40, -34, 52, 8, 30, 42, 0, 56, -30, 42, -52, 8, -40, -34];
  function embleme(r, k, fissure = 0) {
    const c = COUL_RANG[r];
    ctx.save();
    ctx.scale(k, k);
    dur(ctx, LOSANGE.map((v) => v * 1.14)); ctx.fillStyle = '#07040f'; ctx.fill();
    dur(ctx, LOSANGE.map((v) => v * 1.06)); ctx.fillStyle = c; ctx.fill();
    dur(ctx, LOSANGE.map((v) => v * 0.92)); ctx.fillStyle = '#120c26'; ctx.fill();
    dur(ctx, [-37, -31, 0, -48, 37, -31, 47, 6, -47, 6]); ctx.fillStyle = `${c}38`; ctx.fill();
    txt(SIGLES[r], 0, 3, SIGLES[r].length > 2 ? 34 : 46, melange(c, '#ffffff', 0.35), 'center', 900);
    if (fissure > 0) for (const l of [[-6, -50, 6, -20, -10, 2, 8, 30, -2, 54], [6, -20, 30, -12, 48, -20], [-10, 2, -30, 10, -48, 2]]) {
      const n = Math.max(4, Math.ceil(l.length * fissure / 2) * 2);
      ligne(ctx, '#ffffff', 3.4, ...l.slice(0, n));
    }
    ctx.restore();
  }
  /** L'ancien rang quitte son coin, se fend, éclate ; le nouveau se forme, puis va prendre sa place. */
  function rang(t, de, a) {
    const X = W / 2; const Y = 214; const c = COUL_RANG[a];
    if (t < 0.5) {
      const k = doux(t / 0.24); const f = borne((t - 0.24) / 0.24);
      const s = f * 7;
      ctx.save();
      ctx.translate(34 + (X - 34) * k + s * Math.sin(t * 160), 34 + (Y - 34) * k + s * Math.cos(t * 130));
      if (f > 0) halo(ctx, 0, 0, 120, '#ffffff', 0.5 * f);
      embleme(de, 0.42 + 0.78 * k, f);
      ctx.restore();
      return;
    }
    const u = t - 0.5;
    const part = doux((t - 1.2) / 0.3); // retour dans le coin
    const x = X + (34 - X) * part; const y = Y + (34 - Y) * part;
    const v = borne(u / 0.24);
    const k = (1.7 + 0.5 * Math.sin(v * Math.PI)) * (0.3 + 0.7 * v) * (1 - part) + 0.42 * part;
    halo(ctx, x, y, 210 * (1 - part) + 40, c, 0.7);
    if (u < 0.55) { // onde et éclats de l'ancien
      const o = u / 0.55;
      ctx.globalAlpha = 1 - o;
      ctx.lineWidth = 14 * (1 - o); ctx.strokeStyle = melange(c, '#ffffff', 0.5);
      ctx.beginPath(); ctx.ellipse(X, Y, 60 + 230 * o, 40 + 150 * o, 0, 0, TAU); ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const g = (i / 16) * TAU + alea(i) * 0.4; const d = 50 + (130 + 150 * alea(i + 9)) * o; const z = 9 + 13 * alea(i + 4);
        ctx.save(); ctx.translate(X + Math.cos(g) * d, Y + Math.sin(g) * d * 0.75 + 120 * o * o); ctx.rotate(g + o * 6 * (alea(i + 2) - 0.5));
        dur(ctx, [-z, -z * 0.4, z * 0.7, -z * 0.7, z, z * 0.5, -z * 0.3, z * 0.8]); ctx.fillStyle = i % 3 ? COUL_RANG[de] : '#ffffff'; ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    if (part < 1) { ctx.save(); ctx.globalAlpha = (1 - part) * v; ctx.translate(x, y); ctx.rotate(t * 0.5); for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); dur(ctx, [-5, 78, 5, 78, 0, i % 2 ? 150 : 190]); ctx.fillStyle = `${c}70`; ctx.fill(); } ctx.restore(); }
    ctx.save(); ctx.translate(x, y); embleme(a, k); ctx.restore();
    if (v >= 1 && part < 0.4) { ctx.globalAlpha = 1 - part / 0.4; txtBord(`Rang ${RANGS[a]}`, X, Y + 130, 38, melange(c, '#ffffff', 0.4)); ctx.globalAlpha = 1; }
  }

  // ---------- Le mur d'armes ----------
  const Y0 = 104; const MH = 596; const CW = 122; const CH = 142;
  const casier = (i) => [26 + (i % 4) * CW, Y0 + 14 + Math.floor(i / 4) * CH];
  let toile = null; let cle = '';
  function peint() {
    toile ??= Object.assign(document.createElement('canvas'), { width: W * 2, height: MH * 2 });
    const g = toile.getContext('2d');
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.fillStyle = '#0d0820'; g.fillRect(0, 0, W, MH);
    for (let l = 0; l < 13; l++) for (let n = -1; n < 7; n++) { // les pierres
      const x = n * 92 + (l % 2) * 46; const y = l * 46; const a = alea(l * 13 + n);
      dur(g, [x + 3, y + 5, x + 86 + 4 * a, y + 2, x + 89, y + 41, x + 5 - 3 * a, y + 43]);
      g.fillStyle = melange('#241a45', '#33265e', a); g.fill();
      ligne(g, '#4a3a7c80', 1.6, x + 5, y + 6, x + 85, y + 4);
      if (a > 0.72) ligne(g, '#0d0820', 2, x + 30, y + 4, x + 38, y + 18, x + 33, y + 28);
    }
    for (let l = 0; l < 4; l++) { const y = 14 + l * CH + CH - 13; g.fillStyle = '#0a0518'; g.fillRect(14, y + 5, W - 28, 9); g.fillStyle = '#5b3a24'; g.fillRect(14, y - 3, W - 28, 10); g.fillStyle = '#8a5d38'; g.fillRect(14, y - 3, W - 28, 3); } // une planche par rangée
    ARMES.forEach((a, i) => {
      const [x, y0] = casier(i); const y = y0 - Y0;
      const on = !!S.armes[a.id];
      const c = COUL_RANG[a.rang];
      const m = document.createElement('canvas'); m.width = 220; m.height = 220;
      const z = m.getContext('2d');
      z.drawImage(vueArme(a, true, 110, 110), 0, 0, 220, 220);
      const px = x + 6; const py = y + 8;
      const teinte = (coul) => { z.globalCompositeOperation = 'source-in'; z.fillStyle = coul; z.fillRect(0, 0, 220, 220); };
      if (on) {
        halo(g, x + CW / 2, y + 62, 66, c, 0.5);
        for (const s of [-1, 1]) { g.beginPath(); g.arc(x + CW / 2 + s * 17 - (a.forme === 'faux' ? 14 : 0), y + 62 - s * 17 - (a.forme === 'faux' ? 14 : 0), 4.5, 0, TAU); g.fillStyle = '#d9a23e'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#2a1408'; g.stroke(); } // les clous, cachés derrière l'arme
        g.save(); g.shadowColor = '#000000c0'; g.shadowBlur = 8; g.shadowOffsetX = 8; g.shadowOffsetY = 12; g.drawImage(m, px, py, 110, 110); g.restore();
      } else { // creusée dans la pierre : un bord clair en bas, le fond sombre
        teinte('#6c5aa8'); g.globalAlpha = 0.55; g.drawImage(m, px + 1.8, py + 2.2, 110, 110); g.globalAlpha = 1;
        teinte('#0a0618'); g.drawImage(m, px, py, 110, 110);
      }
      dur(g, [x + 40, y + CH - 21, x + 82, y + CH - 21, x + 78, y + CH - 1, x + 44, y + CH - 1]); g.fillStyle = on ? c : '#2b2148'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0a0518'; g.stroke();
    });
  }
  function mur(id, t) {
    let n = 0;
    for (const a of ARMES) if (S.armes[a.id]) n++;
    const c = `${n}|${ARMES.map((a) => +!!S.armes[a.id]).join('')}`;
    if (c !== cle) { cle = c; peint(); }
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    txt('Mur d’armes', 26, 44, 36, PAL.fg, 'left', 900);
    txt(`${n} / ${ARMES.length}`, 514, 44, 26, n === ARMES.length ? '#ffc65c' : '#b9b0d8', 'right', 900);
    txt(n === ARMES.length ? 'Toutes tes armes sont là !' : 'Les creux attendent encore leur arme', 26, 80, 17, n === ARMES.length ? '#ffc65c' : '#b9b0d8', 'left', 700);
    ctx.drawImage(toile, 0, Y0, W, MH);
    for (const x of [6, W - 6]) for (const y of [Y0 + 150, Y0 + 430]) halo(ctx, x, y, 120, '#ff9a3c', 0.34 + 0.08 * Math.sin(t * 9 + y) + 0.05 * Math.sin(t * 23 + x)); // les torches, hors champ
    ARMES.forEach((a, i) => {
      const [x, y] = casier(i);
      txt(SIGLES[a.rang], x + CW / 2, y + CH - 11, 15, S.armes[a.id] ? '#120c26' : '#8d80b8', 'center', 900);
      if (S.arme === a.id) { cadre(x + 4, y + 4, CW - 8, CH - 30, null, PAL.accent, 10, 2.6); txt('Portée', x + CW / 2, y + 16, 13, PAL.accent, 'center', 900); } else if (id === a.id) cadre(x + 4, y + 4, CW - 8, CH - 30, null, '#ffffff', 10, 2.6);
    });
    ligne(ctx, '#ffc65c', 3, 0, Y0, W, Y0); ligne(ctx, '#ffc65c', 3, 0, Y0 + MH, W, Y0 + MH);
  }

  // ---------- Comparer deux ombres ----------
  const LIGNES = [
    ['Niveau', (id) => S.ombres[id].niv, (v) => String(v)],
    ['Attaque', (id) => M.degatOmbre(id), court],
    ['Coups/s', (id) => ESP[id].vit, (v) => v.toFixed(2).replace('.', ',')],
    ['Critique', (id) => ESP[id].crit, pct],
    ['Dégâts/s', (id) => M.dpsOmbre(id), court],
  ];
  function comparer(a, z, t) {
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    txt('Comparer', 26, 44, 36, PAL.fg, 'left', 900);
    [a, z].forEach((id, i) => {
      const x = 20 + i * 256; const e = ESP[id]; const r = RARETES[e.rar];
      const f = cartes.fond(mondeDe(id));
      ctx.save();
      dur(ctx, [x + 14, 76, x + 244, 76, x + 244, 300, x + 230, 314, x, 314, x, 90]); ctx.fillStyle = '#140d2c'; ctx.fill();
      ctx.save(); ctx.clip();
      const D = decorDieu(id);
      if (D) ctx.drawImage(D, 0, 0, 660, 660, x - 8, 66, 260, 260);
      else if (f) ctx.drawImage(f, 60, 60, 420, 420, x - 8, 66, 260, 260);
      if (!D) halo(ctx, x + 122, 210, 130, AURA[look(id)], 0.6);
      ctx.translate(x + 122, 298);
      if (i) ctx.scale(-1, 1); // elles se font face
      cartes.debout(ctx, id, 214, 196, { t, forme: look(id) });
      ctx.restore();
      ctx.lineWidth = 3; ctx.strokeStyle = r.coul; ctx.lineJoin = 'miter'; ctx.stroke();
      ctx.restore();
      const etat = M.enMission(id) ? 'En mission' : S.equipe.includes(id) ? 'Sortie' : 'Au repos';
      cadre(x + 8, 280, 104, 26, '#0b0814e0', null, 7); txt(etat, x + 60, 293, 15, S.equipe.includes(id) ? '#8dffb0' : '#d9d2f0', 'center', 800, 96);
      txt(e.nom, x + 122, 336, 21, '#ffffff', 'center', 900, 236);
      txt(`${r.nom}  ·  ${ELEMENTS[e.el].nom}`, x + 122, 358, 15, melange(r.coul, '#ffffff', 0.35), 'center', 800, 236);
    });
    LIGNES.forEach(([nom, val, ecrit], i) => {
      const y = 434 + i * 54; const p = val(a); const q = val(z);
      const fin = i === LIGNES.length - 1;
      cadre(20, y, 500, 48, CARTE, fin ? PAL.secondary : '#ffffff20', 9, fin ? 2.4 : 1.4);
      txt(nom, W / 2, y + 25, fin ? 19 : 17, fin ? PAL.secondary : DOUX, 'center', 800, 150);
      for (const [v, o, x, s] of [[p, q, 142, 0], [q, p, 398, 1]]) {
        const mieux = v > o * 1.001;
        txt(ecrit(v), x, y + 25, 25, mieux ? '#8dffb0' : v < o * 0.999 ? '#9a92b8' : PAL.fg, 'center', 900, 150);
        if (mieux) pointe(s ? 500 : 40, y + 24, true, 7);
      }
    });
    cadre(20, 704, 500, 58, CARTE, '#ffffff20', 9, 1.4);
    [a, z].forEach((id, i) => { const x = i ? 398 : 142; txt(`+${pct(M.donOmbre(id))}`, x, 722, 21, '#ffc65c', 'center', 900); txt(`Bonus ${DONS[ESP[id].don[0]].toLowerCase()}`, x, 746, 14, DOUX, 'center', 700, 220); });
  }
  // ---------- Où trouver une ombre ----------
  const DIT = {
    ok: ['Tu affrontes directement son maître.', 'Ensuite, tu reviens à ton portail, au même point.'],
    loin: ['Tu n’es pas encore passé par là.', 'Continue d’avancer : tu vas la croiser.'],
    reserve: ['Tu as déjà son lien en réserve !', 'Il ne reste qu’à l’apprivoiser, dans l’onglet Troupe.'],
    attend: ['Finis d’abord ce que tu es en train de faire,', 'puis reviens ici.'],
    eue: ['Elle est déjà dans ton armée.', ''],
  };
  function trouver(id, t) {
    const e = ESP[id]; const r = RARETES[e.rar]; const c = melange(r.coul, '#ffffff', 0.35);
    const w = M.chasse.lieu(id); const m = MONDES[w]; const ps = M.chasse.portails(id);
    const vu = Math.max(S.meilleur, S.explore, S.portail) > (e.mythe ? e.mythe - 1 : w * 5);
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    txt('Où la trouver', 26, 44, 36, PAL.fg, 'left', 900);
    const f = cartes.fond(m);
    ctx.save();
    dur(ctx, [38, 84, 516, 84, 516, 424, 502, 438, 24, 438, 24, 98]); ctx.fillStyle = m.plans[2]; ctx.fill();
    ctx.save(); ctx.clip();
    if (f) ctx.drawImage(f, 0, 110, 540, 390, 24, 84, 492, 355);
    if (!vu) { ctx.fillStyle = '#0a0718c0'; ctx.fillRect(24, 84, 492, 355); }
    halo(ctx, W / 2, 262, 190 + 8 * Math.sin(t * 2), r.coul, 0.55);
    ctx.restore();
    ctx.lineWidth = 3; ctx.strokeStyle = r.coul; ctx.stroke();
    ctx.restore();
    ctx.drawImage(cartes.mini(e, false), W / 2 - 101, 104 + 4 * Math.sin(t * 1.6), 202, 306);
    txt('?', W / 2, 372 + 4 * Math.sin(t * 1.6), 46, c, 'center', 900);
    txt(vu ? e.nom : '???', W / 2, 478, 34, '#ffffff', 'center', 900, 480);
    txt(`${r.nom}  ·  ${ELEMENTS[e.el].nom}`, W / 2, 512, 19, c, 'center', 800);
    cadre(24, 540, 492, 92, CARTE, PAL.secondary, 12, 2.4);
    txt(ps.length > 1 ? `Portails ${ps.join(' et ')}` : `Portail ${ps[0]}`, W / 2, 570, 28, PAL.secondary, 'center', 900);
    txt(vu ? m.nom : 'Monde inconnu', W / 2, 605, 20, PAL.fg, 'center', 700);
    txt(e.mythe ? 'Bats ce dieu : il te jure fidélité, sans tirage' : e.boss ? 'C’est le gardien de ce monde' : 'C’est le dernier ennemi de ces portails', W / 2, 660, 19, DOUX, 'center', 700, 480);
    DIT[M.chasse.etat(id)].forEach((s, i) => txt(s, W / 2, 698 + i * 26, 19, PAL.fg, 'center', 700, 490));
  }

  // ---------- Où trouver cette arme ----------
  function viser(id, t) {
    const a = ARMES.find((x) => x.id === id);
    const c = COUL_RANG[a.rang];
    const p = M.portailArme(id);
    const n = p - S.portail;
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    txt('Où la trouver', 26, 44, 36, PAL.fg, 'left', 900);
    halo(ctx, W / 2, 268, 230 + 10 * Math.sin(t * 2), c, 0.5);
    cadre(24, 84, 492, 370, '#120c26b0', c, 14, 3);
    ctx.drawImage(vueArme(a, true, 110, 110), W / 2 - 140, 122 + 5 * Math.sin(t * 1.6), 280, 280);
    txt(`Rang ${RANGS[a.rang]}`, W / 2, 428, 22, c, 'center', 900);
    txt(a.nom, W / 2, 494, 34, '#ffffff', 'center', 900, 480);
    cadre(24, 530, 492, 96, CARTE, PAL.secondary, 12, 2.4);
    txt(p ? `Portail ${p}` : 'Plus loin', W / 2, 562, 30, PAL.secondary, 'center', 900);
    txt('Son boss te la donnera', W / 2, 600, 20, PAL.fg, 'center', 700);
    txt(n > 0 ? `Encore ${n} portail${n > 1 ? 's' : ''} avant celui-là` : 'C’est le prochain boss !', W / 2, 660, 20, n > 0 ? DOUX : '#8dffb0', 'center', 800);
    if (!S.tenues.includes(a.rang)) txt(`Elle vient avec une tenue : ${TENUES[a.rang].nom}`, W / 2, 694, 19, c, 'center', 800, 480);
  }
  return { rang, mur, casier, CW, CH, comparer, trouver, viser };
}
