// Équipes, expéditions, achats, quêtes et Tour.
import { clamp } from '@kit/index.js';
import { RARETES, ESP, ELEMENTS, DUOS, LIEUX, RELIQUES, MONDES, GRACES, relique as laRelique } from './donnees.js';
import { rarete } from './parure.js';
import { rond, halo, dur } from './trait.js';
import { court, ARME, TUNING as REGLES } from './logique.js';
import { melange } from './decor.js';
import { DIFFICULTES, QUETES } from './quetes.js';
import { dessineMonstre } from './monstres.js';
import { ctx, S, PAL, W, H, DOUX, M, game, anim, CARTE } from './etat.js';
import { RENCONTRES } from './reglages.js';
import { memeEquipe } from './commandes.js';
import { cadre, vueOmbre, txt, jauge } from './outils.js';
import { look } from './scene.js';
import { DONS, pct, NOM_COURT } from './panneau.js';
import { boutonsDessus, rayons } from './ecrans.js';
import { lignes } from './eveil.js';
import { objet } from './objets.js';
import { CORROMPU } from './formes.js';

// ---------- Équipes et expéditions ----------
export const duree = (s) => (s >= 5400 ? `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, '0')}` : `${Math.max(1, Math.round(s / 60))} min`);
const heures = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}` : s >= 60 ? `${Math.floor(s / 60)} min` : `${Math.ceil(s)} s`);
export function vignette(id, x, y, t) {
  cadre(x, y, t, t, '#241d4a', RARETES[ESP[id].rar].coul, 7, 1.8);
  ctx.drawImage(vueOmbre(ESP[id], true, look(id)), x + 1, y + 2, t - 2, (t - 2) * 0.9);
  if (S.reglages.symboles) rarete(ctx, ESP[id].rar, x + t / 2, y + t - 7, 9);
  if (S.equipe.includes(id)) { rond(ctx, x + 8, y + 8, 4.5); ctx.fillStyle = PAL.accent; ctx.fill(); }
}
export function ecranAchats() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  txt('Dès que tu as l’or, le jeu achète la moins chère', 26, 92, 17, DOUX, 'left', 600);
  txt('des améliorations cochées. Tes choix restent après un Éveil.', 26, 116, 17, DOUX, 'left', 600);
  txt('Or mis de côté, pour le marchand', 26, 590, 20, PAL.fg, 'left', 900);
  txt('Une part de tout l’or gagné. Tu peux le dépenser à la main.', 26, 613, 15, DOUX, 'left', 600);
  const r = S.reglages.reserve;
  txt('Réserve : l’or que le jeu ne touche jamais', 26, 722, 20, PAL.fg, 'left', 900);
  txt('Il n’achète qu’avec le reste. Revient à zéro après un Éveil.', 26, 746, 15, DOUX, 'left', 600);
  cadre(92, 772, 188, 50, '#0b0814', r ? PAL.secondary : '#ffffff30', 9, 2);
  txt(r ? court(r) : 'Aucune', 186, 798, 24, r ? PAL.secondary : DOUX, 'center', 900, 170);
  const garde = Math.min(S.or, Math.max(S.cote, r)); // la plus grande des deux compte
  txt(garde ? `Protégé : ${court(garde)} or sur ${court(S.or)}` : `Tu as ${court(S.or)} or`, W / 2, 846, 18, garde ? PAL.secondary : DOUX, 'center', 800);
  boutonsDessus();
}

// Ce que le jeu répond tout seul au marchand, aux portails rouges, aux coffres et au rival.
export function ecranRencontres() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  txt('Le jeu répond à ta place aux rencontres d’un portail.', 26, 92, 17, DOUX, 'left', 600);
  txt('Tes choix restent après un Éveil.', 26, 116, 17, DOUX, 'left', 600);
  RENCONTRES.forEach(([, nom, l], i) => {
    const y = 166 + i * 170;
    txt(nom, 26, y, 24, PAL.fg, 'left', 900);
    l.forEach((x, j) => txt(x, 26, y + 27 + j * 21, 16, DOUX, 'left', 600, 490));
  });
  boutonsDessus();
}

// Fenêtre du Système : bleue, comme un écran de jeu dans le jeu.
function dessineCoffre(x, y, k, dore, ouvert) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  if (ouvert) halo(ctx, 0, -14, 120, dore ? '#ffd84d' : CUIR, 0.9);
  const im = objet((dore ? 'dore' : 'coffre') + (ouvert ? '-ouvert' : ''));
  if (im) ctx.drawImage(im, -68, -84, 136, 136);
  ctx.restore();
}
function dureeAvant(s) { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, '0')}` : `${Math.max(1, m)} min`; }
const CUIR = '#e8bd72'; // Le Carnet : cuir et laiton
export function ecranQuetes() {
  const Q = S.quetes;
  const dore = M.quetes.dore();
  ctx.fillStyle = '#140c06';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, W / 2, 60, 330, '#b5742a', 0.45);
  cadre(12, 14, 516, 838, '#2b1c10e0', CUIR, 16, 2.4);
  cadre(18, 20, 504, 826, null, '#e0b56a40', 13, 1);
  txt('LE CARNET', W / 2, 54, 34, '#fff0d2', 'center', 900);
  txt(Q.garde ? 'Quêtes d’hier, gardées pour toi' : `Quêtes du jour  ·  nouvelles dans ${dureeAvant(M.quetes.reste())}`, W / 2, 92, 18, CUIR, 'center', 700);
  txt(Q.garde ? 'Prends-les toutes : celles d’aujourd’hui arrivent aussitôt' : Q.change ? 'Quête déjà changée aujourd’hui' : 'Tu peux en changer une par jour', W / 2, 122, 16, DOUX, 'center', 600);
  Q.liste.forEach((q, i) => {
    const y = 156 + i * 136;
    const fini = M.quetes.finie(q);
    const k = game.prise?.i === i ? 1 - game.prise.t / 0.6 : 0;
    cadre(28, y, 484, 126, k ? melange('#8dffb0', '#432e1b', 1 - k * 0.5) : '#432e1b', fini ? '#8dffb0' : '#e0b56a70', 12, 2);
    txt(DIFFICULTES[i], 44, y + 22, 15, fini ? '#8dffb0' : CUIR, 'left', 800);
    const g = M.quetes.gain(i);
    txt(g.or ? `+${court(g.or)} or` : `+${g.essence} essence`, 498, y + 22, 18, g.or ? PAL.secondary : '#8ff0ff', 'right', 900);
    txt(M.quetes.nom(q), 44, y + 50, 23, '#ffffff', 'left', 900, 454);
    jauge(46, y + 90, 210, 12, q.fait / q.but, fini ? '#8dffb0' : CUIR, '#140c06');
    txt(`${q.fait} / ${q.but}`, 268, y + 97, 17, '#ffffff', 'left', 800, 82);
    if (q.prise) txt('Prise', 428, y + 92, 20, '#8dffb0', 'center', 900);
  });
  const fait = Q.liste.filter(M.quetes.finie).length;
  cadre(28, 566, 484, 278, dore ? '#33260c' : '#432e1b', dore ? '#ffd84d' : CUIR, 12, 2.2);
  txt(dore ? 'Coffre doré : tout en double' : 'Coffre du Carnet', 44, 592, 23, dore ? '#ffe9a0' : '#ffffff', 'left', 900);
  txt(Q.prets ? 'Prêt !' : `${fait} / 3 quêtes`, 498, 592, 19, Q.prets ? '#8dffb0' : DOUX, 'right', 800);
  const x = dore ? 2 : 1;
  [[`${M.quetes.eclats() * x} éclats`, '#ffb0c0'], [`${court(M.quetes.or() * x)} or`, PAL.secondary], [`${QUETES.coffre.essence * x} essences`, '#8ff0ff']].forEach(([t, c], i) => txt(t, 44 + [0, 150, 330][i], 626, 20, c, 'left', 900));
  txt(dore ? 'Une lignée d’or, et une surprise :' : 'Et une surprise :', 44, 658, 17, '#ffffff', 'left', 700);
  txt('étoile d’arme 50 %  ·  lien de gardien 30 %', 44, 682, 16, DOUX, 'left', 600);
  txt('lignée d’or 15 %  ·  pluie d’éclats 5 %', 44, 704, 16, DOUX, 'left', 600);
  const n = Q.ouverts % QUETES.coffre.dore; // vers le coffre doré
  for (let i = 0; i < QUETES.coffre.dore; i++) { const cx = 186 + i * 27; const der = i === QUETES.coffre.dore - 1; dur(ctx, [cx, 734, cx + 9, 744, cx, 754, cx - 9, 744]); ctx.fillStyle = i < n ? CUIR : '#140c06'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = der ? '#ffd84d' : '#e0b56a90'; ctx.stroke(); }
  txt(dore ? 'Le doré !' : `Doré dans ${QUETES.coffre.dore - 1 - n}`, 498, 745, 15, '#ffe9a0', 'right', 700);
  dessineCoffre(100, 786, Q.prets ? 1.1 + 0.05 * Math.sin(anim.t * 6) : 1, dore, false);
  boutonsDessus();
  const g = game.butinCoffre;
  if (g) ecranButin(g);
}
/** Ce que contenait le coffre, une ligne après l'autre. */
function ecranButin(g) {
  const c = g.dore ? '#ffd84d' : CUIR;
  ctx.fillStyle = '#120a05f0';
  ctx.fillRect(0, 0, W, H);
  rayons(W / 2, 270, 16, c, 0.1, 60, anim.t * 0.2);
  txt(g.dore ? 'Coffre doré' : 'Coffre du Carnet', W / 2, 78, 38, '#ffffff', 'center', 900);
  dessineCoffre(W / 2, 270, 1.9 + 0.5 * Math.max(0, 0.25 - g.t), g.dore, g.t > 0.2);
  const lignes = [[`+${g.eclats} éclats`, '#ffb0c0'], [`+${court(g.or)} or`, PAL.secondary], [`+${g.essence} essences`, '#8ff0ff']];
  if (g.etoiles) lignes.push([`${ARME[S.arme].nom} : +${g.etoiles} étoile${g.etoiles > 1 ? 's' : ''}`, '#ffd84d']);
  if (g.jackpot) lignes.push([`Pluie d’éclats : +${g.jackpot} !`, '#ff8aa4']);
  const ames = [g.ame && [g.ame, false], g.corrompue && [g.corrompue, true]].filter(Boolean);
  lignes.forEach(([t, k], i) => { const a = clamp((g.t - 0.3 - i * 0.14) * 6, 0, 1); ctx.globalAlpha = a; txt(t, W / 2, 400 + i * 44 + (1 - a) * 14, 28, k, 'center', 900, 480); });
  ames.forEach(([id, co], i) => {
    const y = 594 + i * 100;
    ctx.globalAlpha = clamp((g.t - 0.9 - i * 0.2) * 5, 0, 1);
    cadre(70, y, 400, 90, '#432e1b', co ? CORROMPU.vif : '#8ff0e4', 12, 2.4);
    ctx.drawImage(vueOmbre(ESP[id], true, co ? 3 : 0), 82, y + 8, 82, 74);
    txt(ESP[id].nom, 180, y + 32, 23, '#ffffff', 'left', 900, 280);
    txt(co ? 'Lignée d’or, dans ta réserve' : 'Lien, dans ta réserve', 180, y + 62, 17, co ? CORROMPU.clair : '#d9c2ff', 'left', 700);
  });
  ctx.globalAlpha = g.t > 0.9 ? 0.6 + 0.4 * Math.sin(anim.t * 5) : 0;
  txt('Touche pour continuer', W / 2, 880, 20, '#ffffff', 'center', 700);
  ctx.globalAlpha = 1;
}

export function ecranEquipes() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  txt('Mes équipes', 26, 46, 36, PAL.fg, 'left', 900);
  const f = ELEMENTS[M.monde().faible];
  txt(`${M.monde().nom} craint l’élément ${f.nom} : dégâts ×${M.affinite().toFixed(1).replace('.', ',')}`, 26, 88, 18, f.coul, 'left', 700);
  if (game.note) { ctx.globalAlpha = Math.min(1, (1.8 - game.note.t) * 3); txt(game.note.s, 514, 46, 19, '#8dffb0', 'right', 800); ctx.globalAlpha = 1; }
  for (let i = 0; i < 4; i++) {
    const y = 126 + i * 116;
    const e = S.equipes[i];
    cadre(24, y, 492, 108, CARTE, memeEquipe(i) ? PAL.primary : null, 12, 2.4);
    txt(`Équipe ${i + 1}`, 40, y + 29, 22, PAL.fg, 'left', 900);
    if (e) e.forEach((id, j) => vignette(id, 40 + j * 54, y + 54, 48)); else txt('Vide. Enregistre ici ton équipe du moment.', 40, y + 78, 17, DOUX, 'left', 600);
  }
  txt('Duos : sors les deux ensemble', 26, 612, 20, PAL.secondary, 'left', 900);
  DUOS.forEach((d, i) => {
    const x = 24 + (i % 2) * 250;
    const y = 630 + Math.floor(i / 2) * 57;
    const on = M.duos().includes(d);
    cadre(x, y, 242, 52, on ? '#1d4a34' : CARTE, on ? '#8dffb0' : null, 8, 2);
    const ok = (id) => !!S.ombres[id];
    txt(d.nom, x + 12, y + 17, 16, on ? '#8dffb0' : PAL.fg, 'left', 800);
    txt(`${DONS[d.don[0]]} +${pct(d.don[1])}`, x + 231, y + 17, 15, on ? '#8dffb0' : PAL.secondary, 'right', 800);
    txt(d.ids.map((id) => (ok(id) ? NOM_COURT[id] : '???')).join(' + '), x + 12, y + 38, 15, DOUX, 'left', 600);
  });
  boutonsDessus();
}
let voiles = null;
/** Ce que rapporte un lieu lointain, en clair ; null pour les autres. */
export const gainLieu = (g) => (g.eclats ? `+${g.eclats} éclat${g.eclats > 1 ? 's' : ''}` : g.etoiles ? `${ARME[S.arme].nom} : +${g.etoiles} étoile${g.etoiles > 1 ? 's' : ''}` : g.dieux ? `Tous tes dieux : +${g.dieux} niveau${g.dieux > 1 ? 'x' : ''}` : null);
export function ecranExpe() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  txt('Expéditions', 26, 44, 36, PAL.fg, 'left', 900);
  txt(S.benie > 0 ? `Bénédiction : compagnons +25 % encore ${duree(S.benie)}` : 'Envoie tes compagnons au repos, même quand tu ne joues pas', 26, 86, 17, S.benie > 0 ? '#5fe3ff' : DOUX, 'left', S.benie > 0 ? 800 : 600);
  LIEUX.forEach((L, l) => {
    if ((l > 2) !== !!game.pageExpe) return;
    const y = 104 + (l % 3) * 252;
    const m = S.missions[l];
    const pret = m && M.reste(l) <= 0;
    if (pret) halo(ctx, W / 2, y + 120, 300, L.coul, 0.35 + 0.1 * Math.sin(anim.t * 3), 150);
    cadre(24, y, 492, 240, CARTE, null, 14);
    const im = objet(`lieu-${L.image}`);
    if (im) { // le lieu en fond, éteint sous les textes
      ctx.save();
      ctx.beginPath(); ctx.moveTo(38, y); ctx.lineTo(516, y); ctx.lineTo(516, y + 226); ctx.lineTo(502, y + 240); ctx.lineTo(24, y + 240); ctx.lineTo(24, y + 14); ctx.closePath(); ctx.clip();
      ctx.globalAlpha = m || game.plan[l]?.ids.some(Boolean) ? 0.85 : 0.5;
      halo(ctx, 330, y + 90, 240, L.coul, 0.5, 130);
      ctx.drawImage(im, -92, y - 44, 610, 298); // le sujet du lieu tombe entre les ombres et les boutons
      ctx.globalAlpha = 1;
      ctx.translate(0, y);
      const g = voiles ??= [[0, 30, 0, 100, 'd8', '20'], [0, 225, 0, 150, 'e8', '20']].map(([x0, y0, x1, y1, a, z]) => { const v = ctx.createLinearGradient(x0, y0, x1, y1); v.addColorStop(0, `#0d0a20${a}`); v.addColorStop(1, `#0d0a20${z}`); return v; });
      ctx.fillStyle = g[0]; ctx.fillRect(24, 0, 492, 120);
      ctx.fillStyle = g[1]; ctx.fillRect(24, 120, 492, 120);
      ctx.restore();
    }
    cadre(24, y, 492, 240, null, L.coul, 14, pret ? 3.4 : 2);
    if (m && !pret) cadre(330, y + 89, 172, 50, '#0b0814c8', null, 10); // « Rappeler » se lit devant le décor
    txt(L.nom, 42, y + 29, 25, L.coul, 'left', 900);
    txt(L.but, 42, y + 57, 16, DOUX, 'left', 600, 456);
    txt(`À l’aise : ${L.dons.map((d) => DONS[d].toLowerCase()).join(' ou ')}`, 498, y + 29, 14, DOUX, 'right', 600, 210);
    const p = game.plan[l];
    const ids = m ? m.ids : p?.ids.filter(Boolean) ?? [];
    if (m) {
      ids.forEach((id, i) => vignette(id, 40 + i * 92, y + 80, 78));
      const s = m.h * 3600;
      jauge(44, y + 190, 452, 10, 1 - M.reste(l) / s, L.coul, '#00000080');
      const pris = !pret && game.butins?.find((q) => q.l === l);
      txt(pret ? 'Elles sont revenues !' : `Encore ${heures(M.reste(l))}`, 42, y + 217, 18, pret ? '#8dffb0' : PAL.fg, 'left', 800);
      if (pris) txt(pris.s, 498, y + 217, 16, '#8dffb0', 'right', 800, 320);
    } else if (!M.lieuOuvert(l)) txt('S’ouvre avec ton premier dieu, au portail 200', 42, y + 196, 18, DOUX, 'left', 700);
    else if (game.butin?.l === l) {
      lignes(game.butin.s, 42, y + 192, 440, 18, '#8dffb0');
    } else if (ids.length) {
      const g = M.gainMission(l, p.h, ids);
      txt(gainLieu(g) ?? (g.or ? `+${court(g.or)} or` : g.benir ? `Compagnons +25 % pendant ${duree(g.benir)}` : `${g.ames} lien${g.ames > 1 ? 's' : ''}${g.neuve ? `, ${pct(g.neuve)} d’en avoir un nouveau` : ''}`), 42, y + 184, 20, L.coul, 'left', 900, 456);
      const m0 = g.vers ? ids.map((id, i) => [id, S.ombres[id].niv, g.vers[i]]).sort((a, z) => z[2] - z[1] - a[2] + a[1])[0] : null;
      txt(g.or ? `Autant que ${duree(g.temps)} de tes combats` : m0 && m0[2] > m0[1] ? `${NOM_COURT[m0[0]] ?? ESP[m0[0]].nom} passe du niveau ${m0[1]} au ${m0[2]}` : `+${court(g.xp)} XP pour chaque compagnon`, 42, y + 212, 17, PAL.fg, 'left', 600, 456);
    } else txt('Aucun compagnon au repos disponible', 42, y + 196, 18, DOUX, 'left', 600);
  });
  boutonsDessus();
}

// ---------- La Tour ----------
function relique(i, x, y, r) {
  const q = RELIQUES[i % 10];
  const ok = i < M.reliques();
  if (ok) halo(ctx, x, y, r * 2, q.coul, 0.45);
  dur(ctx, [x, y - r, x + r * 0.85, y - r * 0.4, x + r * 0.85, y + r * 0.4, x, y + r, x - r * 0.85, y + r * 0.4, x - r * 0.85, y - r * 0.4]);
  ctx.fillStyle = ok ? q.coul : '#0b0814'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = ok ? '#ffffff' : '#ffffff40'; ctx.stroke();
  if (ok) { dur(ctx, [x, y - r * 0.7, x + r * 0.5, y - r * 0.2, x, y, x - r * 0.5, y - r * 0.2]); ctx.fillStyle = '#ffffff90'; ctx.fill(); } else txt(String((i + 1) * 10), x, y + 1, 14, DOUX, 'center', 800);
}
export function ecranTour() {
  const fin = REGLES.tour.etages;
  const n = Math.min(fin, S.tour + 1);
  const E = M.etage(n);
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  // La tour, l'étage à tenter au deuxième rang. Les fenêtres sont percées : la lumière est derrière la pierre.
  const bas = Math.max(1, Math.min(fin - 8, n - 1));
  halo(ctx, 104, 250, 250, '#139c90', 0.45, 330);
  halo(ctx, 104, 760, 230, '#b03a6a', 0.3, 200);
  let cadreIci = null;
  for (let i = 0; i < 9; i++) {
    const k = bas + i;
    const y = 862 - i * 80; // le bas de l'étage
    const boss = k % 10 === 0;
    const grand = k % REGLES.tour.grand === 0;
    const w = grand ? 170 : boss ? 152 : 132;
    const fait = k <= S.tour;
    const ici = k === n && !fait;
    const c = fait ? '#ffb84a' : ici ? '#8dffb0' : boss ? '#7a1530' : '#0b0818';
    if (bas + 8 < fin) ctx.globalAlpha = [1, 0.8, 0.45][Math.max(0, i - 6)]; // le haut se perd dans la nuit
    ctx.fillStyle = c; ctx.fillRect(82, y - 68, 44, 60);
    if (fait || ici) halo(ctx, 104, y - 26, 34, '#ffffff', fait ? 0.35 + 0.08 * Math.sin(anim.t * 5 + k * 2) : 0.4 + 0.2 * Math.sin(anim.t * 4));
    const im = objet(grand ? 'tour-grand' : boss ? 'tour-gardien' : 'tour-etage');
    if (im) ctx.drawImage(im, 4, y - 96, 200, 98);
    if (fait || ici) halo(ctx, 104, y - 34, 62, c, 0.42);
    txt(String(k), 104, y - 26, 21, fait || ici ? '#1a1030' : '#ffffffc0', 'center', 900);
    if (ici) cadreIci = [104 - w / 2 - 4, y - 83, w + 8, 84];
    ctx.globalAlpha = 1;
  }
  if (cadreIci) cadre(...cadreIci, null, '#8dffb0', 8, 3);
  txt('La Tour', 26, 46, 38, PAL.fg, 'left', 900);
  txt(`${S.tour} / ${fin}`, 514, 46, 28, PAL.secondary, 'right', 900);
  txt('Un combat par étage, une règle par combat', 26, 84, 17, DOUX, 'left', 600);
  // L'étage suivant
  cadre(206, 112, 310, 372, CARTE, E.boss ? PAL.danger : PAL.primary, 14, 2.4);
  if (S.tour >= fin) { txt('Sommet atteint', 361, 260, 30, PAL.secondary, 'center', 900); txt('La Tour est à toi', 361, 300, 20, PAL.fg, 'center', 700); } else {
    txt(E.boss ? `Étage ${n} · ${E.grand ? 'grand ' : ''}gardien` : `Étage ${n}`, 224, 138, 22, PAL.fg, 'left', 900, 222);
    txt(`${Math.round(E.temps)} s`, 500, 138, 20, DOUX, 'right', 800);
    ctx.save();
    ctx.beginPath(); ctx.rect(210, 154, 302, 158); ctx.clip();
    halo(ctx, 361, 250, 130, MONDES[E.monde].lueur, 0.35);
    ctx.translate(361, 304);
    dessineMonstre(ctx, ESP[E.id], { t: anim.t, echelle: E.boss ? 0.58 : 0.98 });
    ctx.restore();
    const f = ELEMENTS[MONDES[E.monde].faible];
    txt(ESP[E.id].nom, 224, 332, 20, PAL.fg, 'left', 800);
    txt(`Craint : ${f.nom}`, 500, 332, 17, f.coul, 'right', 800);
    cadre(218, 350, 286, 68, '#0b0814c0', PAL.secondary, 9, 1.8);
    txt(E.regle.nom, 361, 370, 21, PAL.secondary, 'center', 900);
    txt(E.regle.aide, 361, 397, 16, PAL.fg, 'center', 600, 272);
    const gain = [`+${court(M.orMonstre() * M.multOr() * REGLES.tour.or * (E.boss ? 3 : 1))} or`];
    if (E.essence) gain.push(`${E.essence} essence${E.essence > 1 ? 's' : ''}`);
    if (E.eclats) gain.push(`${E.eclats} éclat${E.eclats > 1 ? 's' : ''}`);
    txt('Gain', 224, 440, 16, DOUX, 'left', 600);
    txt(gain.join(', '), 500, 440, 17, PAL.fg, 'right', 800, 212);
    if (E.grand) { const G = GRACES[n / REGLES.tour.grand - 1]; txt(`Relique et ${G.nom} : ${G.effet}`, 500, 465, 17, PAL.secondary, 'right', 800, 276); } else if (E.boss) txt(`Relique : ${laRelique(n / 10 - 1).effet}`, 500, 465, 17, laRelique(n / 10 - 1).coul, 'right', 800, 276);
    else txt('XP pour tes compagnons', 500, 465, 16, DOUX, 'right', 600);
  }
  txt('Ton équipe', 206, 508, 18, PAL.fg, 'left', 900);
  S.equipe.forEach((id, i) => vignette(id, 206 + i * 52.5, 528, 48));
  if (!S.equipe.length) txt('Aucun compagnon sorti', 206, 552, 17, DOUX, 'left', 600);
  const m = M.reliques();
  const der = fin / 10;
  const serie = Math.floor(Math.min(m, der - 1) / 10); // la série de dix en cours
  txt(`Reliques ${m}`, 206, 656, 18, PAL.fg, 'left', 900);
  txt(m < der ? `étage ${(m + 1) * 10} : ${laRelique(m).effet}` : 'toutes trouvées', 516, 656, 15, m < der ? laRelique(m).coul : '#8dffb0', 'right', 700, 205);
  for (let i = 0; i < 10; i++) relique(serie * 10 + i, 236 + (i % 5) * 62, 696 + Math.floor(i / 5) * 48, 19);
  const g = game.tourRes;
  if (g) {
    const c = g.gagne ? '#8dffb0' : '#ff8a96';
    cadre(206, 112, 310, 40, '#0b0814', c, 10, 2.4);
    txt(g.gagne ? (g.grace ? `${g.grace.nom} !` : g.relique ? `${g.relique.nom} !` : `Étage ${g.n} conquis !`) : g.temps ? 'Temps écoulé, retente !' : 'Tu es tombé, retente !', 361, 133, 20, c, 'center', 900, 296);
  }
  boutonsDessus();
}
