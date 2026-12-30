// La guilde, à l'écran : les chasseurs à table, la porte où l'on frappe, la fiche de chacun.
import { mots, tr } from './anglais.js';
import { fx2d, juice, sfx, tone, clamp } from '@kit/index.js';
import { GUILDE, RANGS_G, RECRUES, RECRUE } from './guilde.js';
import { melange } from './decor.js';
import { halo, dur, rond } from './trait.js';
import { creeDecor, detoure, TABLE, PORTE } from './hall-decor.js';

const URLS = import.meta.glob('./assets/guilde/*.webp', { eager: true, query: '?url', import: 'default' });
const SALLE = import.meta.glob(['./assets/palais/mur.webp', './assets/palais/sol.webp'], { eager: true, query: '?url', import: 'default' });
const X0 = 24;
const Y0 = 116;
const PASX = 124;
const PASY = 142;
const CASE = 120;

export function creerHall({ ctx, S, M, A, o }) {
  const { txt, cadre, jauge, annonce, court, sauver, W, H, PAL, CARTE, DOUX, COUL_RANG, anim } = o;
  const G = M.guilde;
  const B = { sel: null, fete: 0 }; // chasseur choisi (null : la porte), temps de fête après une bonne nouvelle
  const imgs = new Map();
  function image(id) {
    let i = imgs.get(id);
    if (!i) { i = new Image(); i.src = URLS[`./assets/guilde/${id}.webp`] ?? SALLE[`./assets/palais/${id}.webp`]; i.ok = false; imgs.set(id, i); i.fini = i.decode().then(() => { i.assis = URLS[`./assets/guilde/${id}.webp`] ? detoure(i) : null; i.ok = true; }, () => imgs.delete(id)); }
    return i;
  }
  const precharge = () => Promise.all([...RECRUES.map((r) => r.id), 'mur', 'sol'].map((id) => image(id).fini));
  const decor = creeDecor(W, 92, 552, [[X0, Y0, 4, PASX], [X0, Y0 + PASY, 4, PASX], [X0, Y0 + 2 * PASY, 3, PASX]]);
  const membres = () => S.guilde.membres;

  function ouvre() {
    precharge();
    const l = Object.keys(membres());
    B.sel = S.guilde.porte && G.libre() ? null : l.find(G.pretExamen) ?? l[0] ?? null;
  }
  const EMET = {
    guildePorte({ legende }) {
      precharge();
      juice.after(2.2, () => { if (o.calme()) { annonce('On frappe à la porte', legende ? 'UN CHASSEUR LÉGENDAIRE !' : 'LA GUILDE A UNE PLACE LIBRE', legende ? '#ffe27a' : '#ffb27a', 2.2); tone({ type: 'square', freq: 150, to: 110, dur: 0.09, vol: 0.16 }); juice.after(0.22, () => tone({ type: 'square', freq: 150, to: 110, dur: 0.09, vol: 0.16 })); } });
      sauver();
    },
    guildeRecrue(id) { B.sel = id; fete(id, RECRUE[id].legende ? 80 : 45); sfx.powerup(); sauver(); },
    guildeRang({ id, r }) { fete(id, 40 + r * 12); sfx.powerup(); if (r === 5) { juice.shake(0.5); juice.flash('#ffd84d', 0.35, 0.5); } sauver(); },
    guildeNiveau() { juice.after(0.4, () => tone({ type: 'sine', freq: 520, to: 1040, dur: 0.4, vol: 0.14 })); },
    guildeExamen() { tone({ type: 'sine', freq: 700, to: 900, dur: 0.18, vol: 0.08 }); },
  };
  function fete(id, n) { B.fete = 1; fx2d.burst({ x: 104, y: 650, count: n, colors: [RECRUE[id].coul, '#ffffff', '#ffe27a'], speed: [60, 380], life: [0.4, 1.1] }); }

  const place = (i) => [X0 + (i % 4) * PASX, Y0 + Math.floor(i / 4) * PASY];
  function boutons(b) {
    const l = Object.keys(membres());
    for (let i = 0; i < RECRUES.length; i++) {
      const [x, y] = place(i);
      const id = l[i];
      if (id) b(`m${id}`, x, y, CASE, PASY - 8, () => { B.sel = id; sfx.click(); }, { genre: 'membre', id });
      else b(`v${i}`, x, y, CASE, PASY - 8, () => { B.sel = null; sfx.click(); }, { genre: 'vide', i, libre: i < G.places() });
    }
    const p = B.sel === null && G.libre() ? S.guilde.porte : null;
    if (p) p.forEach((id, i) => { const c = G.prix(id); b(`r${i}`, p.length > 1 ? 36 + i * 238 : 150, 792, p.length > 1 ? 230 : 240, 50, () => A.recrute(i), { genre: 'plein', texte: `Recruter · ${court(c)}`, coul: S.or >= c ? '#2f8f5b' : PAL.muted, taille: 20 }); });
    if (p && B.sel) b('porte', 398, 400, 132, 146, () => { B.sel = null; sfx.click(); }, { genre: 'porte' }); // la porte où l'on frappe
    if (B.sel && G.pretExamen(B.sel)) { const c = G.prixExamen(B.sel); b('examen', 40, 786, 460, 56, () => A.examen(B.sel), { genre: 'plein', texte: `Passer le rang ${RANGS_G[membres()[B.sel].r + 1]} · ${court(c)} or`, coul: S.or >= c ? '#2f8f5b' : PAL.muted, taille: 23 }); }
  }
  function portrait(id, x, y, w, coul, gris) {
    const i = image(id);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x + 10, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + w - 10); ctx.lineTo(x + w - 10, y + w); ctx.lineTo(x, y + w); ctx.lineTo(x, y + 10); ctx.closePath();
    ctx.fillStyle = '#0d2350'; ctx.fill();
    ctx.clip();
    if (i.ok) ctx.drawImage(i, x, y, w, w);
    ctx.restore();
    ctx.lineWidth = gris ? 1.6 : 2.6; ctx.strokeStyle = coul; ctx.stroke();
  }
  function rang(r, x, y, k = 1) { // la lettre, dans son losange
    dur(ctx, [x, y - 17 * k, x + 17 * k, y, x, y + 17 * k, x - 17 * k, y]);
    ctx.fillStyle = '#0b0814'; ctx.fill(); ctx.lineWidth = 2.4 * k; ctx.strokeStyle = COUL_RANG[r]; ctx.stroke();
    txt(RANGS_G[r], x, y + 1, Math.round(18 * k), COUL_RANG[r], 'center', 900);
  }
  function bouton(q) {
    if (q.genre === 'porte') return;
    const { x, y, w, h } = q;
    const cx = x + w / 2;
    if (q.genre === 'vide') {
      if (!q.libre) { // sous un drap, en attendant le niveau
        ctx.drawImage(decor.objet('drap'), x, y, CASE, TABLE);
        txt('Niveau', cx, y + 42, 16, '#e4dcff', 'center', 800);
        txt(q.i - GUILDE.places + 2, cx, y + 68, 30, '#ffffff', 'center', 900);
        return;
      }
      const c = S.guilde.porte ? '#ffb27a' : '#ffe2b0';
      const v = 0.9 + 0.1 * Math.sin(anim.t * 9 + q.i * 2) * Math.sin(anim.t * 5.3 + q.i);
      halo(ctx, cx, y + 58, 74, '#ff9a4a', S.guilde.porte && B.sel === null ? 0.75 : 0.4);
      ctx.drawImage(decor.objet('chaise'), x, y, CASE, TABLE);
      halo(ctx, cx, y + 66, 46 * v, '#ffb050', 0.75);
      ctx.drawImage(decor.objet('bougie'), cx - 20, y + 60, 40, 50);
      ctx.drawImage(decor.objet('flamme'), cx - 8 * v, y + 78 - 26 * v, 16 * v, 26 * v);
      txt('Libre', cx, y + 121, 15, c, 'center', 800);
      return;
    }
    const r = RECRUE[q.id];
    const m = membres()[q.id];
    const on = B.sel === q.id;
    const i = image(q.id);
    halo(ctx, cx, y + 54, on ? 96 : 70, r.coul, on ? 0.8 : 0.3);
    ctx.drawImage(decor.objet('chaise'), x, y, CASE, TABLE);
    if (i.ok) ctx.drawImage(i.assis, 0, 0, 256, 256 * (TABLE - 2) / 112, x + 4, y + 2, 112, TABLE - 2);
    rang(m.r, x + 17, y + 20, 0.92);
    if (on) { dur(ctx, [x + 13, y + 110, x + 107, y + 110, x + 113, y + 120, x + 107, y + 130, x + 13, y + 130, x + 7, y + 120]); ctx.lineWidth = 2.2; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
    if (m.r < 5) jauge(x + 12, y + 132, w - 24, 4, m.t / G.besoin(q.id), G.pretExamen(q.id) ? '#8dffb0' : r.coul);
    if (G.pretExamen(q.id)) { ctx.fillStyle = '#ff4d5e'; rond(ctx, x + w - 10, y + 12, 7 + Math.sin(anim.t * 6)); ctx.fill(); }
    txt(r.metier, cx, y + 121, 15, on ? '#ffffff' : '#ffe9c8', 'center', 800, 92);
  }
  /** On frappe : la lumière passe sous la porte, les coups la font trembler. */
  function toc() {
    if (!S.guilde.porte || !G.libre()) return;
    const cx = PORTE.x + PORTE.w / 2;
    const k = anim.t % 1.8;
    const coup = k < 0.3 ? Math.sin(k * 42) * (0.3 - k) * 10 : 0;
    halo(ctx, cx, PORTE.y + PORTE.h - 6, 74, '#ffb050', 0.8, 20);
    halo(ctx, cx, PORTE.y + 84, 60, '#ff9a4a', 0.35 + 0.2 * Math.sin(anim.t * 5));
    ctx.fillStyle = '#ffe2a0'; ctx.fillRect(cx - 41, PORTE.y + PORTE.h - 3, 82, 3); ctx.fillRect(cx - 1, PORTE.y + 60, 2, PORTE.h - 62);
    ctx.save(); ctx.translate(cx + coup, PORTE.y + 34 - Math.abs(coup)); // la bulle
    dur(ctx, [-50, -17, 50, -17, 50, 15, 10, 15, 0, 27, -6, 15, -50, 15]);
    ctx.fillStyle = '#fff6e4'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#120a18'; ctx.stroke();
    txt('Toc toc !', 0, 0, 19, '#7a2a10', 'center', 900, 92);
    ctx.restore();
  }
  function fiche(id) {
    const r = RECRUE[id];
    const m = membres()[id];
    cadre(X0, 556, 492, 298, melange(r.coul, '#0b0814', 0.84), r.coul, 14, 2.4);
    halo(ctx, 114, 648, 120, r.coul, 0.35 + 0.5 * B.fete);
    portrait(id, 40, 574, 148, r.coul);
    txt(r.nom, 206, 594, 30, '#ffffff', 'left', 900, 240);
    txt(r.legende ? `${r.metier}  ·  légendaire` : r.metier, 206, 624, 18, r.coul, 'left', 800);
    rang(m.r, 482, 598, 1.35);
    txt(r.aide(r.v[m.r]), 206, 662, 19, '#ffffff', 'left', 800, 300);
    if (m.r < 5) {
      txt(`Rang ${RANGS_G[m.r + 1]} : ${r.aide(r.v[m.r + 1])}`, 206, 692, 16, DOUX, 'left', 600, 300);
      const n = G.besoin(id);
      jauge(42, 752, 456, 14, m.t / n, G.pretExamen(id) ? '#8dffb0' : r.coul);
      txt(G.pretExamen(id) ? 'Prêt pour l’examen !' : 'Son travail', 42, 736, 17, G.pretExamen(id) ? '#8dffb0' : '#ffffff', 'left', 800);
      txt(`${court(Math.min(m.t, n))} / ${court(n)}`, 498, 736, 17, '#ffffff', 'right', 800);
      if (!G.pretExamen(id)) { txt('Chaque monstre vaincu le fait avancer, même en ton absence.', W / 2, 796, 16, DOUX, 'center', 600, 460); txt('Un chef compte pour dix.', W / 2, 820, 16, DOUX, 'center', 600); }
    } else { txt('Rang S : le sommet.', 206, 692, 17, COUL_RANG[5], 'left', 800); txt('Son bonus est au maximum, pour toujours.', W / 2, 780, 18, DOUX, 'center', 700); }
  }
  function porte() {
    const p = G.libre() ? S.guilde.porte : null;
    cadre(X0, 556, 492, 298, '#1a1430', p ? '#ffb27a' : '#ffffff30', 14, 2.4);
    if (!p) {
      const s = G.suivant();
      const plein = !G.libre();
      txt(G.nb() === RECRUES.length ? 'La guilde est au complet !' : plein ? 'Plus de place pour l’instant' : 'Personne à la porte', W / 2, 640, 26, '#ffffff', 'center', 900);
      txt(G.nb() === RECRUES.length ? 'Tous les chasseurs t’ont rejoint.' : plein ? `Fais monter tes chasseurs de rang : niveau ${G.niveau() + 1} à ${s} points.` : 'On frappera quand tu auras franchi un portail.', W / 2, 682, 17, DOUX, 'center', 600, 460);
      return;
    }
    txt(p.length > 1 ? 'Qui entre d’abord ? L’autre reviendra.' : RECRUE[p[0]].legende ? 'Un légendaire frappe à ta porte !' : 'On frappe à ta porte', W / 2, 580, 20, '#ffd0a8', 'center', 900);
    p.forEach((id, i) => {
      const r = RECRUE[id];
      const x = p.length > 1 ? 36 + i * 238 : 40;
      const w = p.length > 1 ? 230 : 460;
      cadre(x, 598, w, 188, melange(r.coul, '#0b0814', 0.82), r.coul, 10, 2);
      if (p.length > 1) {
        portrait(id, x + 10, 608, 96, r.coul);
        txt(r.nom, x + 116, 632, 22, '#ffffff', 'left', 900, 106);
        txt(r.metier, x + 116, 660, 15, r.coul, 'left', 800, 106);
        deuxLignes(r.aide(r.v[0]), x + w / 2, 728, w - 20);
      } else {
        portrait(id, x + 16, 612, 156, r.coul);
        txt(r.nom, x + 190, 636, 28, '#ffffff', 'left', 900);
        txt(r.legende ? `${r.metier}  ·  légendaire` : r.metier, x + 190, 666, 17, r.coul, 'left', 800);
        txt(r.aide(r.v[0]), x + 190, 704, 18, '#ffffff', 'left', 700, 254);
        txt(`Au rang S : ${r.aide(r.v[5])}`, x + 190, 736, 15, DOUX, 'left', 600, 254);
      }
    });
  }
  const coupes = new Map();
  function deuxLignes(s, x, y, large) { // coupé une seule fois
    let l = coupes.get(tr(s));
    if (!l) {
      l = [''];
      txt('', x, y, 17, '#ffffff', 'center', 700);
      for (const mot of mots(s)) { const e = l.at(-1) ? `${l.at(-1)} ${mot}` : mot; if (ctx.measureText(e).width > large) l.push(mot); else l[l.length - 1] = e; }
      coupes.set(tr(s), l);
    }
    for (let i = 0; i < l.length; i++) txt(l[i], x, y + i * 21, 17, '#ffffff', 'center', 700);
  }
  function ecran() {
    ctx.fillStyle = '#0c0818'; ctx.fillRect(0, 0, W, H);
    const mur = image('mur'); const sol = image('sol');
    ctx.drawImage(decor.fond(mur.ok ? mur : null, sol.ok ? sol : null), 0, decor.y0, W, 460);
    toc();
    txt('La guilde', 26, 40, 36, PAL.fg, 'left', 900);
    const n = G.niveau();
    txt(`Niveau ${n}`, 514, 34, 24, PAL.secondary, 'right', 900);
    const s = G.suivant();
    const p = G.points();
    const avant = n > 1 ? GUILDE.niveaux[n - 2] : 0;
    jauge(28, 84, 484, 8, s ? (p - avant) / (s - avant) : 1, PAL.secondary);
    txt(s ? `${G.nb()} chasseur${G.nb() > 1 ? 's' : ''}  ·  encore ${s - p} rang${s - p > 1 ? 's' : ''} pour une place de plus` : `${G.nb()} chasseurs sur ${RECRUES.length}`, 28, 70, 16, DOUX, 'left', 600);
    if (B.sel && membres()[B.sel]) fiche(B.sel); else porte();
  }
  function maj(dt) { B.fete = Math.max(0, clamp(B.fete - dt, 0, 1)); }
  return { B, EMET, ouvre, boutons, bouton, ecran, maj, precharge };
}
