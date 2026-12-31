// Le combat dessiné : héros, ombres, monstres, pièges et rencontres.
import { clamp, juice, fx2d } from '@kit/index.js';
import { taille, HEROS, echelleVraie, milieu, enFilm, largeur, assise, gueule } from './boss.js';
import { FORMES_OMBRE, CORROMPU, sceauSol, graveSceau } from './formes.js';
import { titre } from './logique.js';
import { PLACES } from './places.js';
import { solY, solK, typeDe, mouvement, PIED, ombreSol, effet, deLoin } from './combat.js';
import { SOL, HAUT, precharge, suitEveils, decor, dessineDecor, dessineAvant, melange } from './decor.js';
import { dessineMonstre } from './monstres.js';
import { ESP, COUL_RANG } from './donnees.js';
import { depart, dieuFilme } from './pantins-mythes.js';
import { flaque, TRAINEES, dessineMarques, entree, entreeFond, entreeDevant, dessineMort } from './theatre.js';
import { halo, ligne, rond, TAU, dur, flammes } from './trait.js';
import { eclaire } from './lumiere.js';
import { meteoFond, meteoDevant, eclair } from './meteo.js';
import { elan, dessineRoi, auraTenue } from './roi.js';
import { devant } from './attaques.js';
import { ctx, S, M, R, anim, TUNING, ex, W, ey, coulArme, LOOK, cam, hautE, tranches, enX, enY } from './etat.js';
import { absente, mondeVu, dessinePasse, groupe, dessineScene } from './action.js';
import { vue, echelle } from './outils.js';
import { doux } from './mise-en-scene.js';
import { bataille } from './lieux.js';
import { FAVEURS } from './donnees.js';
import { dessinePlaies } from './marques.js';
import { porteRouge } from './portes.js';
import { marchand, autel } from './objets.js';

const COUL_FAVEUR = Object.fromEntries(FAVEURS.map((f) => [f.k, f.coul])); // en combat, il porte la couleur de sa Faveur

suitEveils(() => S.eveils);

// ---------- Dessin : scène ----------
function dessineTranche(s) {
  const k = s.t / s.dur;
  const av = Math.min(1, k * 2.6);
  const fin = Math.max(0, (k - 0.35) / 0.65);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.scale(s.taille, s.taille);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) {
    const e = (i ? 7 : 17) * (1 - fin);
    ctx.globalAlpha = i ? 1 : 0.6;
    ctx.fillStyle = i ? '#ffffff' : s.coul;
    const l = 96 * av;
    ctx.beginPath();
    ctx.moveTo(-96 + fin * 80, 22 - fin * 10);
    ctx.quadraticCurveTo(-96 + l, -30 - e, -96 + l * 2, 22);
    ctx.quadraticCurveTo(-96 + l, -30 + e, -96 + fin * 80, 22 - fin * 10);
    ctx.fill();
  }
  ctx.restore();
}

// Formation calculée par outils/formation : la plus grande au fond, la plus petite devant, et la tête de chacune visible.
const RETRAIT = [1, 1, 0.94, 0.87, 0.79, 0.72]; // plusieurs géants : un peu plus petits pour tous les voir
const classe = (id) => (taille(id) > 1.05 ? 0 : taille(id) > 0.7 ? 1 : 2);
export const hautO = (i) => taille(S.equipe[i]) * HEROS * 0.85;
export const AURA = FORMES_OMBRE.map((f) => f.aura);
export const look = (id) => M.forme(id) + (S.ombres[id]?.corrompue ? 3 : 0); // habillage : 3 à 5 pour une ombre corrompue
export const nomForme = (id) => `${titre(S.ombres[id]?.niv ?? 1)}${S.ombres[id]?.corrompue ? ' corrompu' : ''}`;
export const tour = () => (R.ennemi?.special === 'tour' ? R.ennemi : null);
export const places = Array.from({ length: 6 }, () => ({ x: 0, y: 0, k: 1, z: 0 }));
const rangs = []; // indices des ombres, du fond vers l'avant
/** Les dieux : seul, il tient tout entier dans l'image ; à plusieurs, plus petits et sur deux étages, derrière les autres ombres. Ceux qui volent restent en haut, les autres au sol ; chacun grandit quand c'est son tour. */
const VOLE = new Set(['seraphin', 'faucheuse', 'aurore']);
const DE_GAUCHE = ['sylve', 'faucheuse', 'abysse', 'seraphin', 'brasier', 'aurore'];
const EN_HAUT = [[90], [-30, 170], [-70, 95, 255]], AU_SOL = [[30], [-70, 110], [-88, 40, 165]];
const grandeur = (g) => (g > 3 ? 0.53 : g > 2 ? 0.6 : g > 1 ? 0.68 : 0.74);
const placeDieux = (g) => {
  let haut = 0; let sol = 0; let h = 0; let b = 0; const s = grandeur(g); const monte = g < 2 ? 0 : Math.max(0, 455 - 2 * HEROS * s);
  for (const id of S.equipe) if (ESP[id].mythe) { if (VOLE.has(id)) haut++; else sol++; }
  for (const id of DE_GAUCHE) {
    const i = S.equipe.indexOf(id); if (i < 0) continue;
    const vol = VOLE.has(id); const q = places[i]; const n = vol ? h++ : b++;
    q.x = vol ? EN_HAUT[haut - 1][n] : AU_SOL[sol - 1][n]; q.z = (g < S.equipe.length ? 1.2 : 0) + (vol ? 0.85 : id === 'sylve' ? 0.5 : id === 'abysse' ? 0.6 : 0.55); q.vol = vol ? monte + (n % 2 ? 26 : 0) : 0; q.y = solY(vol ? 0.2 : 0.35) - SOL - q.vol - (g < S.equipe.length && !vol ? 46 : 0); // devant lui, les autres ombres
    if (haut === 1 && sol === 1) q.x += vol ? 85 : -85; // un en haut, un au sol : côte à côte
    q.k = (echelleVraie(id) ?? 1) * s * (g < 2 && dieuFilme(id) ? 0.84 : 1); /* seul, il lui faut la place de lever son arme */ q.plus = Math.min(0.32, 0.77 / s - 1);
  }
};
function placer() {
  const n = S.equipe.length;
  if (!n) { rangs.length = 0; return; }
  let dieux = 0; for (const id of S.equipe) if (ESP[id].mythe) dieux++;
  const deCote = (id) => ESP[id].mythe;
  let geants = 0;
  let moyens = 0;
  for (const id of S.equipe) { if (deCote(id)) continue; const c = classe(id); if (c === 0) geants++; else if (c === 1) moyens++; }
  const formation = PLACES[`${geants}${moyens}${n - dieux - geants - moyens}`];
  for (let i = 0; i < n; i++) {
    const id = S.equipe[i];
    places[i].vol = 0;
    if (deCote(id)) continue;
    const c = classe(id);
    let rang = c === 0 ? 0 : c === 1 ? geants : geants + moyens; // dans sa classe, le plus grand d'abord
    for (let j = 0; j < n; j++) { const o = S.equipe[j]; if (j !== i && !deCote(o) && classe(o) === c && (taille(o) > taille(id) || (taille(o) === taille(id) && j < i))) rang++; }
    const q = formation[rang];
    places[i].x = q[0];
    places[i].z = q[1];
    places[i].y = solY(q[1]) - SOL;
    places[i].k = (echelleVraie(id) ?? 1) * (c ? 1 : RETRAIT[geants - 1]) * (1 + M.forme(id) * 0.04) * solK(q[1]);
  }
  if (dieux) placeDieux(dieux);
  rangs.length = 0;
  for (let i = 0; i < S.equipe.length; i++) { let j = rangs.length; while (j > 0 && places[rangs[j - 1]].z < places[i].z) { rangs[j] = rangs[j - 1]; j--; } rangs[j] = i; }
}
// Un voile sombre entre l'armée et le héros : il se détache toujours, même devant une ombre dorée.
function voileHeros(m) {
  const coul = melange(m.ciel[0], '#0b0814', 0.6);
  const img = vue(`voile${m.nom}`, 256, 256, (g) => { const d = g.createRadialGradient(128, 128, 12, 128, 128, 128); d.addColorStop(0, coul); d.addColorStop(0.45, `${coul}d0`); d.addColorStop(1, `${coul}00`); g.fillStyle = d; g.fillRect(0, 0, 256, 256); });
  ctx.save();
  ctx.globalAlpha = TUNING.degage.voile;
  const x = TUNING.herosX + elan(anim.coup) * 98;
  ctx.drawImage(img, x - 140, PIED - 330, 280, 390);
  ctx.restore();
}
function dessineMonstreOmbre(e, i, px, y, kk, v, court, u) {
  ctx.translate(px, y);
  ctx.scale(-kk * v.sx, kk * v.sy);
  ctx.rotate(-v.rot);
  ctx.translate(-milieu(e.id), 0);
  dessineMonstre(ctx, e, { t: anim.t + i * 1.7, a: 0, pose: v.pose, u, court, ombre: true, forme: look(e.id), grave: anim.leve?.id === e.id ? anim.leve.t / TUNING.grave : 1, echelle: 1 / (e.boss ? 1.5 : 1), calme: u === null });
}
const lames = Array.from({ length: 6 }, () => ({ type: null, u: 0, x: 0, y: 0, x2: 0, y2: 0, coul: '', k: 1 })); // les attaques des dieux passent devant tout le monde
function dessineOmbre(i) {
  const e = ESP[S.equipe[i]];
  const { x, y, k, z } = places[i];
  const type = typeDe(e);
  const u = anim.uo[i];
  const v = mouvement(type, u, enFilm(e.id));
  const pris = R.piege?.cible === i;
  const dort = R.foudre.i === i && R.phase === 'combat';
  const vole = pris && R.piege.k === 'vol';
  const contact = vole ? TUNING.herosX - 70 : ex() - 52 - Math.min(150, largeur(e.id) * k * 0.34);
  const acte = e.mythe && anim.relais && u !== null ? doux(clamp((u + 1) / 0.4, 0, 1)) * (1 - doux(clamp((u - 0.55) / 0.45, 0, 1))) : 0; // c'est son tour : il grandit et descend un peu
  const px = x + v.a * (contact - x) + acte * (1 - v.a) * 26;
  const proche = Math.max(0, v.a); // en allant au contact, elle rejoint la ligne de combat
  const py = SOL + y + (PIED - 4 - SOL - y) * proche + acte * (1 - proche) * places[i].vol * 0.4;
  const kk = k * (1 + (e.mythe ? places[i].plus * acte : (1 / solK(z) - 1) * proche));
  const court = R.phase === 'marche';
  const pas = R.phase === 'marche' && !enFilm(e.id) && !e.mythe ? Math.abs(Math.sin(anim.t * (e.boss ? 7 : 11) + i)) * 7 : 0;
  const h = v.h * (e.boss ? 1.25 : 1) + pas;
  if (anim.scene?.id === e.id) return; // elle est en train de naître
  const q = anim.intro > 0 && !R.donjon ? 1 - anim.intro / anim.introD : 1; // devant un gardien, elles sortent une à une de l'ombre du héros
  const s0 = clamp((q - 0.22 - Math.max(0, rangs.indexOf(i)) * 0.07) / 0.3, 0, 1);
  const s = q < 0.12 ? 1 - q / 0.12 : s0;
  if (s < 1) {
    const va = q < 0.12 ? 1 : clamp((q - 0.12) / 0.14, 0, 1);
    const fx = TUNING.herosX + (x - TUNING.herosX) * va;
    const large = assise(e.id) * k * (e.boss ? 1.5 : 1);
    flaque(ctx, fx, PIED + (SOL + y - PIED) * va + 3, large * (0.5 + 0.6 * va) * Math.min(1, (1 - s) * 5), AURA[look(e.id)], anim.t);
    if (s <= 0) return;
    const haut = hautO(i) * 1.25 + 20;
    ctx.save();
    ctx.beginPath(); ctx.rect(-W * 2, -W * 2, W * 6, W * 2 + py + 5); ctx.clip();
    ctx.translate(0, haut * (1 - s) ** 1.6);
    dessineMonstreOmbre(e, i, px, py, kk, v, court, u);
    ctx.restore();
    halo(ctx, px, py - haut * 0.4 * s, haut * 0.5, AURA[look(e.id)], (1 - s) * 0.9);
    return;
  }
  ctx.save();
  if (R.phase === 'combat' && absente(i)) ctx.globalAlpha = 0.45;
  if (pris) halo(ctx, x, SOL + y - hautO(i) * 0.45, 90 + hautO(i) * 0.4, R.piege.k === 'vol' ? '#ff2a4a' : '#ffffff', 0.9);
  if (places[i].vol) ombreSol(ctx, px, PIED - 14, assise(e.id) * kk * 0.8, v.alpha * 0.7, 40); else ombreSol(ctx, px, py + 2, assise(e.id) * kk * (e.boss ? 1 : 1.05), v.alpha, h);
  ctx.save();
  ctx.globalAlpha *= v.alpha;
  dessineMonstreOmbre(e, i, px, py - h, kk, v, court, u);
  ctx.restore();
  if (u !== null) {
    const [tx, ty] = e.mythe ? depart(e.id) : gueule(e.id, u);
    const sol = type === 'seisme';
    const bx = px - (tx - milieu(e.id)) * kk;
    const by = sol ? PIED : type === 'charge' ? py - 70 * kk : py - h - ty * kk;
    if (e.mythe) { const l = lames[i]; l.type = type; l.u = u; l.x = bx; l.y = by; l.x2 = vole ? TUNING.herosX : ex() - 14; l.y2 = vole ? SOL - 110 : ey(); l.coul = AURA[look(e.id)]; l.k = type === 'vent' ? (anim.relais ? 1.15 : 1.4) : clamp(0.62 + 0.42 * hautE() / HEROS, 0.8, 1.3) * (anim.relais ? 0.85 : 1); } else effet(ctx, type, u, type === 'charge' || type === 'spectre' ? px : sol ? px + 30 : bx, by, vole ? TUNING.herosX : ex() - 14, vole ? SOL - 110 : ey(), AURA[look(e.id)], anim.t, 0.7 + taille(e.id) * 0.5);
  }
  if (dort) for (let j = 0; j < 3; j++) { const h = 40 + j * 34; ligne(ctx, j % 2 ? '#ffffff' : '#8fd8ff', 3, x - 30, SOL + y - h, x - 8, SOL + y - h - 14, x + 4, SOL + y - h + 8, x + 28, SOL + y - h - 8 + Math.sin(anim.t * 30 + j) * 6); }
  if (pris && R.piege.k === 'cocon') {
    const hh = Math.max(58, taille(e.id) * 120);
    rond(ctx, x, SOL + y - hh, hh * 0.72, hh * 1.05); ctx.fillStyle = '#f4ecffd8'; ctx.fill();
    for (let j = 0; j < 7; j++) ligne(ctx, '#b9a6d8', 2, x - hh * 0.66, SOL + y - hh * 1.7 + j * hh * 0.24, x + hh * 0.66, SOL + y - hh * 1.6 + ((j * 3) % 7) * hh * 0.22);
  }
  ctx.restore();
}
// Ce que le piège change autour du gardien.
function dessinePiege() {
  const g = R.piege;
  if (!g) return;
  const k = 1 - g.t / g.max;
  if (g.k === 'meute') for (let i = 0; i < Math.ceil(g.tapes / 2); i++) {
    ctx.save();
    ctx.translate(ex() - 96 + i * 62, SOL + 22 + (i % 2) * 14 - Math.abs(Math.sin(anim.t * 8 + i)) * 7);
    dessineMonstre(ctx, ESP.loup, { t: anim.t + i, echelle: 0.8 });
    ctx.restore();
  }
  if (g.k === 'glace') {
    halo(ctx, ex(), SOL - 170, 270, '#7fe3ff', 0.8);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const x = ex() + Math.cos(a) * 140; const y = SOL - 180 + Math.sin(a) * 180; dur(ctx, [x, y - 44, x + 20, y, x, y + 40, x - 20, y]); ctx.fillStyle = i % 2 ? '#d8f6ffb0' : '#8fdcffa0'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
  }
  if (g.k === 'explosion') {
    halo(ctx, ex(), ey(), 90 + k * 190, '#ff7a3a', 0.6 + 0.4 * Math.sin(anim.t * (10 + k * 26)));
    rond(ctx, ex(), ey(), 170 - k * 110); ctx.lineWidth = 6; ctx.strokeStyle = '#ffe27a'; ctx.stroke();
  }
  if (g.k === 'sceau') { // un cercle vert se referme sur le héros
    const r = 190 - 120 * k;
    halo(ctx, TUNING.herosX, SOL - 110, 170, '#4affa0', 0.5);
    ctx.lineWidth = 5; ctx.strokeStyle = '#8dffb0'; rond(ctx, TUNING.herosX, SOL - 110, r); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + anim.t * 1.6; const x = TUNING.herosX + Math.cos(a) * r; const y = SOL - 110 + Math.sin(a) * r; dur(ctx, [x, y - 11, x + 7, y, x, y + 11, x - 7, y]); ctx.fillStyle = '#eafff2'; ctx.fill(); }
  }
  if (g.k === 'duel') { const mx = (ex() + TUNING.herosX) / 2; halo(ctx, mx, SOL, 330, '#ff3f5f', 0.5, 70); rond(ctx, mx, SOL + 10, 270, 30); ctx.lineWidth = 4; ctx.strokeStyle = '#ff5a6e'; ctx.stroke(); }
}
// Les pièces qui jaillissent du coffre : elles montent, tournent sur elles-mêmes et rebondissent au sol. Tout vient de t.
function jaillit(c, t) {
  c.lineWidth = 2.4; c.strokeStyle = '#3a1c10';
  for (let i = 0; i < 38; i++) {
    const u = t - 0.08 - (i % 19) * 0.022; if (u < 0) continue;
    const h = 0.5 + 0.5 * Math.sin(i * 12.9); const vx = Math.sin(i * 4.7) * (90 + 130 * h); const v0 = 420 + 260 * (0.5 + 0.5 * Math.sin(i * 7.3)); const sol = 4 + (i % 5) * 5;
    let y = -96 - v0 * u + 900 * u * u; let tombe = 0; // 900 : la moitié de la pesanteur
    if (y > sol) { const t1 = (v0 + Math.sqrt(v0 * v0 + 3600 * (96 + sol))) / 1800; tombe = u - t1; y = Math.min(sol, sol - 190 * tombe + 900 * tombe * tombe); }
    const x = vx * (u - Math.max(0, tombe - 0.21)); const pose = tombe > 0.21; const r = 8 + 3 * h;
    const plat = pose ? 0.35 : 0.25 + 0.75 * Math.abs(Math.sin(u * (9 + i % 5) + i));
    c.beginPath(); c.ellipse(x, y, r, r * plat, pose ? 0 : Math.sin(i + u * 5) * 0.6, 0, TAU); c.fillStyle = i % 3 ? '#ffc23a' : '#ffe48a'; c.fill(); c.stroke();
    if (plat > 0.6) { c.beginPath(); c.ellipse(x, y, r * 0.5, r * 0.5 * plat, 0, 0, TAU); c.fillStyle = '#fff3bd'; c.fill(); }
  }
}
// Ce qui attend le héros pendant une rencontre.
function dessineRencontre() {
  const o = anim.tresor; // le coffre ouvert reste sur place, le héros le dépasse
  if (o) {
    const x = o.x - anim.defile / cam(); const a = Math.min(1, (TUNING.tresor - o.t) / 0.35); const s = 1 + 0.12 * Math.max(0, 1 - o.t / 0.22);
    ctx.save();
    ctx.globalAlpha = a;
    ombreSol(ctx, x, PIED, 86, a, 0);
    halo(ctx, x, PIED - 90, 190, '#ffc65c', a * Math.min(1, o.t * 6));
    ctx.translate(x, PIED); ctx.scale(2 - s, s);
    dessineMonstre(ctx, ESP.mimique, { t: anim.t, ferme: o.t < 0.07 ? 6 : o.t < 0.14 ? 7 : 8, echelle: echelle({ id: 'mimique', special: 'mimique' }) });
    jaillit(ctx, o.t);
    ctx.restore();
  }
  if (R.donjon?.phase === 'autel') { ctx.save(); ctx.translate(ex() + 6, PIED + 8); autel(ctx, anim.t); ctx.restore(); return; }
  const q = R.rencontre;
  if (!q) return;
  ctx.save();
  ctx.translate(ex() - 10, SOL + 10);
  if (q.type === 'rouge') {
    ombreSol(ctx, 0, PIED - SOL - 10, 74, 1, 0);
    porteRouge(ctx, -6, -146 + 4 * Math.sin(anim.t * 1.6), 0.66, anim.t);
  } else if (q.type === 'rival') dessineMonstre(ctx, ESP.rival, { t: anim.t, echelle: 1.15 });
  else if (q.type === 'marchand') { ombreSol(ctx, -16, PIED - SOL - 10, 80, 1, 6); ctx.translate(-16, PIED - SOL - 10); marchand(ctx, anim.t); } else { // coffre fermé
    halo(ctx, 0, -50, 170, '#ffc65c', 0.6 + 0.15 * Math.sin(anim.t * 3));
    ctx.translate(10, PIED - SOL - 10); // même place et même taille que la Mimique : rien ne la trahit
    dessineMonstre(ctx, ESP.mimique, { t: anim.t, ferme: true, echelle: echelle({ id: 'mimique', special: 'mimique' }) });
  }
  ctx.restore();
}
// La Tour vue de l'intérieur : deux colonnes et leurs torches.
function salleTour() {
  ctx.fillStyle = '#0d081eb0';
  ctx.fillRect(-20, -20, W + 40, HAUT + 40);
  for (const x of [10, W - 74]) {
    ctx.fillStyle = '#2b2350'; ctx.fillRect(x, -20, 64, SOL + 20);
    ctx.fillStyle = '#3d3370'; ctx.fillRect(x + 6, -20, 16, SOL + 20);
    ctx.fillStyle = '#191236'; ctx.fillRect(x + 48, -20, 16, SOL + 20);
    ctx.fillStyle = '#4a3f86'; ctx.fillRect(x - 10, SOL - 26, 84, 26); ctx.fillRect(x - 10, 96, 84, 20);
    halo(ctx, x + 32, 250, 90 + 6 * Math.sin(anim.t * 9 + x), '#ffa53d', 0.8);
    dur(ctx, [x + 22, 254, x + 32 + Math.sin(anim.t * 11 + x) * 4, 214, x + 42, 254]); ctx.fillStyle = '#ffd27a'; ctx.fill();
    ctx.fillStyle = '#120c26'; ctx.fillRect(x + 24, 254, 16, 30);
  }
}
const semence = { type: null, coul: '#ffffff' };
const armeVue = () => { semence.type = TRAINEES[S.arme] ?? null; semence.coul = coulArme(); return semence; };
export function scene() {
  const o = juice.offset;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, HAUT);
  ctx.clip();
  ctx.translate(W / 2 + o.x, SOL + o.y);
  ctx.rotate(o.angle);
  ctx.scale(1.03, 1.03);
  ctx.translate(-W / 2, -SOL);
  const salle = tour() && precharge('tour');
  const vuM = mondeVu();
  const lieu = salle || decor(vuM, LOOK);
  precharge(M.monde((anim.passe?.de ?? (vuM === M.monde() ? S.portail : anim.vu)) + 5).fond); // le monde suivant, pour qu'il soit prêt à temps
  eclaire(tour() && !salle ? null : lieu.lumiere ?? null);
  dessineDecor(ctx, lieu, anim.defile, anim.t);
  if (salle) for (let x = ((135 - anim.defile * 0.32) % 270 + 270) % 270 - 270; x < W + 90; x += 270) halo(ctx, x, 214, 74 + 5 * Math.sin(anim.t * 9 + Math.floor(x / 270)), '#ffa53d', 0.55); // les vasques vacillent
  else if (tour()) salleTour();
  const temps = vuM === M.monde() ? M.meteo()?.k : null;
  if (temps) meteoFond(ctx, temps, anim.t, anim.defile);
  if (M.malediction()?.k === 'sang') { ctx.fillStyle = '#ff102838'; ctx.fillRect(-20, -20, W + 40, HAUT + 40); }
  // Poussières de magie
  const lu = vuM.lueur;
  for (let i = 0; i < 16; i++) {
    const k = (anim.t * 0.07 * (1 + (i % 3) * 0.4) + i * 0.137) % 1;
    halo(ctx, (((i * 97 - anim.defile * 0.8 + Math.sin(anim.t + i) * 14) % W) + W) % W, SOL + 10 - k * 380, 5 + (i % 4) * 2, lu, Math.sin(k * Math.PI) * 0.8);
  }
  if (R.siege) { // la bataille a sa propre mise en scène
    bataille.dessine();
    dessineAvant(ctx, lieu, anim.defile, anim.t);
    ctx.restore();
    return;
  }
  const mort = anim.mort;
  const camera = () => { ctx.save(); ctx.translate(W / 2, PIED); ctx.scale(cam(), cam()); ctx.translate(-W / 2, -PIED); };
  camera();
  dessineMarques(ctx, anim.defile / cam(), anim.t);
  if (anim.passe) dessinePasse();
  // Ombres du joueur
  placer();
  groupe();
  for (const i of rangs) if (places[i].z > 0.9) dessineOmbre(i);
  ctx.restore();
  // brume : le fond s'éloigne
  ctx.globalAlpha = lieu.lumiere ? 0.16 : 0.34;
  ctx.drawImage(vue(`brume${vuM.nom}`, W + 40, 190, (g) => { const c = melange(vuM.ciel[1], '#0b0814', 0.35); const d = g.createLinearGradient(0, 0, 0, 190); d.addColorStop(0, `${c}00`); d.addColorStop(0.62, c); d.addColorStop(1, `${c}00`); g.fillStyle = d; g.fillRect(0, 0, W + 40, 190); }), -130, SOL - 200, W + 260, 220);
  ctx.globalAlpha = 1;
  groupe();
  for (const i of rangs) if (places[i].z <= 0.9 && places[i].z >= 0) dessineOmbre(i);
  ctx.restore();
  if (rangs.length) voileHeros(vuM);
  // Ennemi, dépouille ou ombre qui se lève
  if (R.ennemi && R.phase !== 'marche') {
    const e = R.ennemi;
    ctx.save();
    const f = ESP[e.id];
    const type = typeDe(f);
    const v = mouvement(type, anim.ue, enFilm(e.id));
    const chef = e.boss || e.elite;
    const kE = echelle(e) * (e.boss ? 1.5 : 1);
    const recul = anim.recul * (chef ? 15 : 30);
    const piege = e.id === 'mimique'; // elle était déjà là : elle s'ouvre sur place
    const place = TUNING.attaques[type] && anim.ue !== null ? (anim.ue < 0 ? clamp((anim.ue + 0.6) * 4, 0, 1) : clamp((1 - anim.ue) * 3, 0, 1)) * TUNING.attaques[type].place * (e.boss ? 1 : 0.37) : 0; // il recule pour laisser de la place
    const q = anim.intro > 0 ? 1 - anim.intro / anim.introD : -1;
    const E = q >= 0 ? entree(f.corps, q, hautE(), anim.t) : null;
    if (E) { ctx.restore(); entreeFond(ctx, f.corps, q, ex(), hautE(), E.h, f.feu ?? f.oeil, anim.t); ctx.save(); }
    const x = ex() + (E ? E.x : 0) + place + (piege ? 0 : anim.entree * 320) + recul - v.a * (ex() - TUNING.herosX - 60 - Math.min(130, largeur(e.id) * kE * 0.32));
    const h = v.h * (chef ? 1.2 : 1) + (E ? E.h : 0);
    if (!E?.sous) ombreSol(ctx, x, PIED, assise(e.id) * kE, v.alpha * (E ? E.alpha : 1), h);
    if (E?.sous) { ctx.beginPath(); ctx.rect(-W, -W, W * 3, W + PIED + 6); ctx.clip(); } // il sort du sol
    ctx.globalAlpha = v.alpha * (E ? E.alpha : 1);
    ctx.translate(x, PIED - h + (E ? E.sous : 0));
    if (E) { ctx.rotate(E.rot); ctx.scale(E.sx, E.sy); }
    ctx.scale(v.sx * (1 + anim.touche * 0.04), v.sy * (1 - anim.touche * 0.05));
    ctx.rotate(anim.recul * (chef ? 0.05 : 0.11) - v.rot);
    if (e.corrompu) { sceauSol(ctx, largeur(e.id) * kE * 0.42, anim.t); halo(ctx, 0, -90, 210, CORROMPU.vif, 0.75 + 0.15 * Math.sin(anim.t * 4)); flammes(ctx, anim.t, 90, 230, CORROMPU.vif, 0.6, 9); }
    dessineMonstre(ctx, f, { t: anim.t, a: anim.ue !== null && anim.ue >= 0 ? 0.5 + anim.ue / 2 : anim.ue !== null ? (1 + anim.ue) / 2 : 0, pose: v.pose, u: E ? E.u : anim.ue, court: anim.entree > 0.04, ferme: piege && anim.entree > 0.3, flash: anim.touche, echelle: echelle(e) });
    ctx.restore();
    if (E) entreeDevant(ctx, f.corps, q, ex(), hautE(), f.feu ?? f.oeil, anim.t);
    if (anim.ue !== null) {
      const t = f.mythe ? depart(e.id) : gueule(e.id, anim.ue);
      const s0 = type === 'seisme';
      const loin = deLoin(type) && !s0;
      effet(ctx, type, anim.ue, loin ? x + t[0] * kE : s0 ? x - 30 : x, loin ? PIED - h - t[1] * kE : s0 ? PIED : PIED - 80, TUNING.herosX + 10, SOL - 110, f.feu ?? f.oeil ?? '#ff5a6e', anim.t, 0.7 + (hautE() / HEROS) * 0.5);
    }
    if (R.ennemi) dessinePlaies(ctx, ex(), ey(), 0.7 + (hautE() / HEROS) * 0.35, anim.t);
    if (anim.touche > 0.3) halo(ctx, ex(), ey(), 70, '#ffffff', anim.touche * 0.4);
  }
  dessinePiege();
  dessineRencontre();
  if (mort && mort.t < mort.d) { const f = ESP[mort.id]; dessineMort(ctx, f.corps, mort.t, mort.d, mort.x + 14, assise(mort.id) * mort.k * (f.boss ? 1.5 : 1), f.feu ?? f.oeil, anim.t); }
  if (R.choix && !(mort && mort.t < mort.d * 0.62)) {
    const id = R.choix.id;
    const k = 0.6 + 0.12 * Math.sin(anim.t * 3);
    ctx.save();
    ctx.translate(ex(), SOL + 10);
    ombreSol(ctx, 0, 4, 90);
    halo(ctx, 0, -40, 170, '#7a3dff', 0.7);
    ctx.globalAlpha = k;
    ctx.scale(1, 0.86);
    dessineMonstre(ctx, ESP[id], { t: 0.5, ombre: true, forme: R.choix.corrompu ? 3 : 0, echelle: mort?.k ?? echelle({ id }) });
    ctx.restore();
  }
  if (anim.leve && !S.equipe.includes(anim.leve.id)) { // au repos : elle vient montrer son sceau, puis repart. Dans l'équipe, il se grave sous elle.
    const { id, t } = anim.leve;
    const k = Math.min(1, t / 0.6);
    const l = largeur(id) * 0.42 * echelle({ id }) * (ESP[id].boss ? 1.5 : 1);
    const x = ex() - Math.max(0, t - TUNING.grave) * 560;
    halo(ctx, ex(), SOL, 200, CORROMPU.vif, 1.2 - t * 0.7, 70);
    ctx.save();
    ctx.translate(x, SOL + 10);
    if (t < TUNING.grave) graveSceau(ctx, l, anim.t, t / TUNING.grave); else sceauSol(ctx, l, anim.t);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-W, -W, W * 3, W + SOL + 12);
    ctx.clip();
    ctx.translate(x, SOL + 10 + (1 - k) * (40 + taille(id) * HEROS));
    ctx.scale(-1, 1);
    dessineMonstre(ctx, ESP[id], { t: anim.t, ombre: true, forme: look(id), sansSceau: true, a: k < 1 ? 0.5 : 0, echelle: echelle({ id }) });
    ctx.restore();
  }
  if (anim.scene) dessineScene();
  // Héros
  groupe();
  ctx.save();
  const coup = anim.coup;
  const fuit = R.phase === 'repli' && !anim.rideau;
  if (anim.rideau && R.phase === 'repli') { // il s'enfonce dans l'ombre, au milieu des siennes
    flaque(ctx, TUNING.herosX, PIED, 120 * doux(anim.rideau / 0.25), '#7a3dff', anim.t);
    ctx.beginPath(); ctx.rect(-W, -W, W * 3, W + PIED + 4); ctx.clip();
    ctx.translate(0, 190 * doux((anim.rideau - 0.2) / 0.7));
  }
  ctx.translate(TUNING.herosX - anim.repli * 260 - anim.blesse * 14 + (fuit ? -1 : 1) * elan(coup) * 98, PIED);
  if (!anim.rideau || R.phase !== 'repli') ombreSol(ctx, 2, 1, 62);
  if (fuit) ctx.scale(-1, 1);
  ctx.rotate(-anim.blesse * 0.06);
  ctx.scale(TUNING.herosEchelle, TUNING.herosEchelle);
  dessineRoi(ctx, { t: anim.t, k: coup, combo: anim.combo, course: R.phase === 'marche' || fuit ? 1 : 0, aura: COUL_FAVEUR[S.faveur] ?? (S.tenue > 1 ? auraTenue(S.tenue, COUL_RANG) : null), aura2: COUL_FAVEUR[S.faveur2], tenue: S.tenue, scene: true, ailes: anim.ailes, charge: R.charge, arme: armeVue(), appel: !!anim.scene && anim.scene.t < TUNING.leveToi * 0.9 });
  ctx.restore();
  if (anim.ue !== null && R.ennemi) { // par-dessus lui ; la toile et la glace le suivent quand il frappe
    const f = ESP[R.ennemi.id];
    const type = typeDe(f);
    devant(ctx, type, anim.ue, TUNING.herosX + (type === 'fil' || type === 'spectre' ? elan(coup) * 98 : 0), PIED, f.feu ?? f.oeil, anim.t, R.ennemi.boss ? 1.3 : 1);
  }
  if (!anim.scene) for (const i of rangs) if (places[i].z < 0) dessineOmbre(i); // devant le héros
  for (const l of lames) if (l.type) { effet(ctx, l.type, l.u, l.x, l.y, l.x2, l.y2, l.coul, anim.t, l.k); l.type = null; }
  ctx.restore(); // fin du groupe
  for (const s of tranches) dessineTranche(s);
  ctx.restore(); // fin de la caméra
  if (!tour() || salle) dessineAvant(ctx, lieu, anim.defile, anim.t);
  if (temps) meteoDevant(ctx, temps, anim.t, anim.defile);
  if (anim.eclair > 0) eclair(ctx, enX(ex()), enY(ey()), anim.eclair, anim.nEclair);
  const mal = M.malediction()?.k;
  if (mal === 'ronces') for (let i = 0; i < 14; i++) { const x = ((i * 46 - anim.defile * 0.9) % (W + 60) + W + 60) % (W + 60) - 30; const h = 26 + (i * 7) % 18; ligne(ctx, '#1d3a26', 6, x - 26, SOL + 22, x, SOL + 14 - h * 0.3, x + 26, SOL + 22); dur(ctx, [x - 6, SOL + 14, x + (i % 2 ? 6 : -6), SOL + 14 - h, x + 7, SOL + 14]); ctx.fillStyle = '#4fae72'; ctx.fill(); }
  if (mal === 'nuit') {
    anim.nuit = R.lumiere > 0 ? 0.25 : 1;
    ctx.globalAlpha = anim.nuit;
    ctx.drawImage(vue('nuit', W + 40, HAUT + 40, (g) => { const d = g.createRadialGradient(enX(TUNING.herosX) + 30, SOL - 70, 60, enX(TUNING.herosX) + 30, SOL - 70, 330); d.addColorStop(0, '#03020a00'); d.addColorStop(0.45, '#03020aa0'); d.addColorStop(1, '#03020aee'); g.fillStyle = d; g.fillRect(0, 0, W + 40, HAUT + 40); }), -20, -20, W + 40, HAUT + 40);
    ctx.globalAlpha = 1;
  }
  if (R.rouge) { ctx.fillStyle = '#ff103026'; ctx.fillRect(-20, -20, W + 40, HAUT + 40); }
  camera();
  fx2d.draw(ctx);
  ctx.restore();
  ctx.restore();
}
