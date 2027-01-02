// Écrans du héros : yeux de la Technique, tenue, stats, aide, héros, retours.
import { juice, clamp } from '@kit/index.js';
import { TAU, dur, ligne, halo, rond } from './trait.js';
import { TENUES, COUL_RANG, RANGS, ARMES } from './donnees.js';
import { HAUT, melange, visage } from './decor.js';
import { VISAGES } from './visages.js';
import { dessineRoi, auraTenue, yeuxDe } from './roi.js';
import { court, ARME, TUNING as REGLES } from './logique.js';
import { AIDES } from './aide.js';
import { ctx, anim, TUNING, S, coulArme, W, game, H, M, PAL, DOUX, CARTE } from './etat.js';
import { boutons } from './boutons.js';
import { ecart, VERT, ROUGE, pointe } from './comparaisons.js';
import { txt, txtBord, cadre, jauge, FONTE, vueArme } from './outils.js';
import { texteBonus, pct, bouton } from './panneau.js';
import { lignes, dessineTalent, dessineVoie, eclat } from './eveil.js';
import { fonduBas } from './accueil.js';
import { cartes, journal } from './lieux.js';

// Traits de vitesse qui partent d'un point.
export function rayons(x, y, n, coul, alpha, r0, tourne) {
  ctx.fillStyle = coul;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + tourne;
    const l = (0.35 + ((i * 7) % 5) / 6) * (TAU / n) * 0.5;
    const r = r0 * (0.8 + ((i * 3) % 4) * 0.12);
    ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a - l) * 1200, y + Math.sin(a - l) * 1200);
    ctx.lineTo(x + Math.cos(a + l) * 1200, y + Math.sin(a + l) * 1200);
  }
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function planYeux() {
  const k = 1 - anim.cine / TUNING.cine;
  const o = juice.ease.outCubic(Math.min(1, k / 0.22)) * (1 - Math.max(0, (k - 0.85) / 0.15));
  const T = TENUES[S.tenue];
  const c = T.aura ? auraTenue(S.tenue, COUL_RANG) : coulArme();
  const [ox, oy] = yeuxDe(S.tenue);
  ctx.fillStyle = `rgba(8,5,18,${0.6 * o})`;
  ctx.fillRect(0, 0, W, HAUT);
  ctx.save();
  const y = 270;
  const h = 96 * o;
  dur(ctx, [0, y - h + 26, W, y - h - 26, W, y + h - 26, 0, y + h + 26]);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = melange(c, '#0b0814', 0.62);
  ctx.fillRect(0, 0, W, HAUT);
  for (let i = 0; i < 22; i++) { const x = ((i * 131 + anim.t * 1900 * (1 + (i % 3) * 0.3)) % 900) - 200; ctx.fillStyle = i % 3 ? c : '#ffffff'; ctx.globalAlpha = 0.35; ctx.fillRect(W - x, y - 120 + ((i * 53) % 240), 180, 2 + (i % 3) * 2); }
  ctx.globalAlpha = 1;
  ctx.translate(W / 2 - 20 + k * 36, y + 14); // les yeux toujours au milieu du bandeau
  ctx.scale(4.7, 4.7);
  ctx.translate(-ox, -oy);
  dessineRoi(ctx, { tenue: S.tenue, t: 1.1, k: -1, fin: true, net: true, lueur: 0.3 });
  ctx.restore();
  ligne(ctx, '#ffffff', 5, 0, y - h + 26, W, y - h - 26);
  ligne(ctx, '#ffffff', 5, 0, y + h + 26, W, y + h - 26);
  ctx.restore();
}

export function ecranTenue() {
  const { i, t } = game.tenue;
  const T = TENUES[i];
  const c = auraTenue(i, COUL_RANG);
  const e = juice.ease.outBack(clamp(t / 0.5, 0, 1));
  ctx.fillStyle = melange(c, '#0b0814', 0.82);
  ctx.fillRect(0, 0, W, H);
  rayons(W / 2, 430, 26, c, 0.22, 90, t * 0.12);
  halo(ctx, W / 2, 440, 420, c, 0.75);
  for (let j = 0; j < 22; j++) { const k = (t * 0.3 + j * 0.137) % 1; halo(ctx, (j * 97) % W, 820 - k * 760, 6 + (j % 4) * 3, c, Math.sin(k * Math.PI)); }
  ctx.save();
  ctx.translate(W / 2 - 14, 722);
  ctx.scale(2.05 * e, 2.05 * e);
  rond(ctx, 0, 0, 90, 12);
  ctx.fillStyle = '#00000060';
  ctx.fill();
  dessineRoi(ctx, { tenue: i, t: anim.t + t, k: -1, fin: true, aura: c });
  ctx.restore();
  if (t < 0.35) { ctx.fillStyle = `rgba(255,255,255,${1 - t / 0.35})`; ctx.fillRect(0, 0, W, H); }
  txt(`NOUVELLE TENUE · RANG ${RANGS[i]}`, W / 2, 84, 20, c, 'center', 800);
  txtBord(T.nom, W / 2, 128, 50, '#ffffff');
  cadre(120, 780, 300, 56, '#0b0814c0', c, 12, 2);
  txt(texteBonus(i), W / 2, 809, 25, '#ffffff', 'center', 900);
  if (S.bonus !== i) txt(`Tu gardes le bonus : ${texteBonus(S.bonus)}`, W / 2, 856, 17, '#8dffb0', 'center', 800);
  if (t > 0.8) txt('Touche pour continuer', W / 2, 888, 18, `rgba(255,255,255,${0.55 + 0.35 * Math.sin(t * 4)})`, 'center', 600);
}

// Fiche complète du héros : le total de chaque stat, et d'où il vient.
const detail = (k) => M.sources(k).filter(([, v, g]) => (g === 'x' ? v > 1 : v > 0.0005)).map(([n, v, g]) => (g === 'x' ? `${n} ×${v < 100 ? v.toFixed(1).replace('.', ',') : court(v)}` : `${n} +${pct(v)}`)).join('   ') || 'Aucun bonus pour l’instant';
// Quelle stat détailler, dans l'ordre de l'écran ; null : rien à détailler.
export const SOURCES = ['attaque', 'vie', 'vitesse', 'crit', null, null, 'ombre', 'or', null];
const TITRES_STATS = { attaque: 'Attaque', vie: 'Vie', vitesse: 'Coups par seconde', crit: 'Chance de critique', ombre: 'Dégâts des compagnons', or: 'Or gagné' };
const CONSEILS = {
  Constellation: 'Six gardiens de monde vaincus, et un bonus pour toujours',
  Faveur: 'Le bonus choisi à ton dernier Éveil', 'Vœu': 'La contrainte que tu as acceptée pour cette vie',
  Force: 'Onglet Héros : améliore la Force', Vitalité: 'Onglet Héros : améliore la Vitalité', Agilité: 'Onglet Héros : améliore l’Agilité', Instinct: 'Onglet Héros : améliore l’Instinct', Arme: 'Onglet Armes : forge et étoiles', Niveau: 'Monte tout seul en battant des monstres',
  Essence: 'Libère des monstres', Ombres: 'Le bonus des compagnons que tu sors', Tenue: 'Une tenue par rang d’arme', Éveil: 'Talents achetés avec des éclats', Tour: 'Reliques, tous les dix étages', Bénédiction: 'Expédition au sanctuaire', Base: 'Ce que tu as depuis le début',
};
/** D'où vient une stat : une barre par source, la plus forte en premier, puis ce qui manque. */
export function ecranSource(k) {
  ctx.fillStyle = '#0b0814f0'; ctx.fillRect(0, 0, W, H);
  cadre(20, 60, 500, 840, PAL.bg, PAL.primary, 18, 2.6);
  txt(TITRES_STATS[k], 44, 98, 32, PAL.fg, 'left', 900);
  txt({ attaque: () => court(M.attaque()), vie: () => court(M.vieMax()), vitesse: () => M.cadence().toFixed(2).replace('.', ','), crit: () => pct(M.crit()), ombre: () => `×${M.multOmbre().toFixed(2).replace('.', ',')}`, or: () => `×${M.multOr().toFixed(2).replace('.', ',')}` }[k](), 496, 98, 30, PAL.secondary, 'right', 900);
  const poids = (v, g) => (k === 'crit' ? v : Math.log(g === 'x' ? Math.max(1, v) : 1 + Math.max(0, v))); // ce qui multiplie se compare en puissance, le reste s'additionne
  const l = M.sources(k).map(([n, v, g]) => ({ n, v, g, p: poids(v, g) })).sort((a, z) => z.p - a.p);
  const total = l.reduce((s, q) => s + q.p, 0) || 1;
  txt('Ce qui compte le plus en premier', 44, 132, 17, DOUX, 'left', 600);
  l.forEach((q, i) => {
    const y = 156 + i * 84;
    const moins = q.v < 0; // la contrainte d'un vœu
    const on = q.p > 0.0005 || moins;
    const c = moins ? '#ff6d8a' : on ? ['#ffc65c', '#8ff0e4', '#5fe3ff', '#8dffb0', '#ff9ab8', '#9fb8ff', '#ffb27a', '#d9d2f0'][i % 8] : '#6a6390';
    cadre(36, y, 468, 78, CARTE, on ? c : '#ffffff20', 10, 1.8);
    txt(q.n, 52, y + 23, 21, on ? PAL.fg : DOUX, 'left', 800);
    txt(on ? (q.g === 'x' ? `×${q.v < 100 ? q.v.toFixed(1).replace('.', ',') : court(q.v)}` : moins ? `−${pct(-q.v)}` : `+${pct(q.v)}`) : 'Rien pour l’instant', 488, y + 23, on ? 22 : 17, c, 'right', 900);
    jauge(52, y + 38, 380, 9, q.p / total, c, '#00000080');
    txt(on && !moins ? `${Math.max(1, Math.round((100 * q.p) / total))} %` : '', 488, y + 43, 16, DOUX, 'right', 800);
    txt(CONSEILS[q.n] ?? '', 52, y + 63, 15, DOUX, 'left', 600, 436);
  });
  txt('Touche pour revenir', W / 2, 874, 18, DOUX, 'center', 600);
}
export function ecranStats() {
  ctx.fillStyle = '#0b0814e0';
  ctx.fillRect(0, 0, W, H);
  const c = COUL_RANG[S.tenue];
  cadre(20, 60, 500, 840, PAL.bg, c, 18, 2.6);
  txt('Mes stats', 44, 98, 34, PAL.fg, 'left', 900);
  txt(`Niveau ${S.niv}`, 496, 98, 24, PAL.accent, 'right', 900);
  txt(`Tenue : ${TENUES[S.tenue].nom}`, 44, 134, 18, c, 'left', 800);
  txt(texteBonus(S.bonus), 496, 134, 18, COUL_RANG[S.bonus], 'right', 800);
  const ombres = S.equipe.reduce((s, id) => s + M.dpsOmbre(id), 0);
  [
    ['Attaque', court(M.attaque()), detail('attaque')],
    ['Vie', court(M.vieMax()), detail('vie')],
    ['Coups par seconde', M.cadence().toFixed(2).replace('.', ','), detail('vitesse')],
    ['Chance de critique', pct(M.crit()), detail('crit')],
    ['Dégâts d’un critique', `×${M.critDegats().toFixed(1).replace('.', ',')}`, `soit ${court(M.attaque() * M.critDegats())} par coup critique`],
    ['Technique', court(M.technique()), `${(M.technique() / M.attaque()).toFixed(1).replace(".0", "").replace(".", ",")} fois ton attaque, en un seul coup`],
    ['Dégâts des compagnons', `×${M.multOmbre().toFixed(2).replace('.', ',')}`, detail('ombre')],
    ['Or gagné', `×${M.multOr().toFixed(2).replace('.', ',')}`, detail('or')],
    ['Dégâts/s en moyenne', court(M.dpsHeros() + ombres), `Toi ${court(M.dpsHeros())}   Compagnons ${court(ombres)}`],
  ].forEach(([n, v, d], i) => {
    const y = 158 + i * 75;
    const fin = i === 8;
    cadre(36, y, 468, 69, CARTE, fin ? PAL.secondary : null, 10);
    txt(n, 52, y + 24, 21, PAL.fg, 'left', 800);
    if (SOURCES[i]) { dur(ctx, [480, y + 17, 488, y + 25, 480, y + 33]); ctx.lineWidth = 3; ctx.strokeStyle = PAL.primary; ctx.beginPath(); ctx.moveTo(480, y + 17); ctx.lineTo(488, y + 25); ctx.lineTo(480, y + 33); ctx.stroke(); }
    txt(v, SOURCES[i] ? 470 : 488, y + 25, 27, i === 3 || fin ? PAL.secondary : PAL.fg, 'right', 900);
    ctx.font = `600 15px ${FONTE}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = DOUX;
    ctx.fillText(d, 52, y + 51, 436);
  });
  txt('Touche une stat pour voir d’où elle vient, ailleurs pour fermer', W / 2, 866, 16, DOUX, 'center', 600, 470);
}
export function ecranAide() {
  const [titre, a, z] = AIDES[game.aide];
  ctx.fillStyle = '#05030cd0';
  ctx.fillRect(0, 0, W, H);
  cadre(36, 290, 468, 340, '#1a1438', PAL.primary, 16, 3);
  txtBord(titre, W / 2, 336, 30, '#ffffff');
  lignes(a, 64, 388, 412, 21, PAL.fg, 28);
  lignes(z, 64, 494, 412, 21, melange(PAL.primary, '#ffffff', 0.6), 28);
  txt('Touche pour fermer', W / 2, 604, 17, DOUX, 'center', 600);
  boutonsDessus();
}
/** Le héros en grand, avec la tenue choisie et son arme. */
export function ecranHeros() {
  const i = game.pose;
  const c = COUL_RANG[i];
  const feu = auraTenue(i, COUL_RANG);
  const { x, y } = cartes.pose;
  const v = cartes.fond(M.monde());
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  if (v) ctx.drawImage(v, -190 - x * 26, -30 - y * 10, 916, 950);
  ctx.fillStyle = '#0a071890';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, W / 2, 400, 360 + 14 * Math.sin(anim.t * 2), i > 1 ? feu : '#7fb8ff', 0.7);
  if (i > 3) rayons(W / 2, 400, 16, feu, 0.1, 170, anim.t * 0.08);
  socle(W / 2, 664);
  ctx.save();
  ctx.translate(W / 2 - 6 + x * 14, 668);
  ctx.scale(2.15, 2.15);
  dessineRoi(ctx, { tenue: i, t: anim.t, k: -1, fin: true, aura: feu, plante: i === S.tenue ? anim.plante : 0 });
  ctx.restore();
  const g = fonduBas();
  ctx.drawImage(g, 0, 610, W, 350);
  txtBord(TENUES[i].nom, W / 2, 48, 38, '#ffffff');
  txt(`Rang ${RANGS[i]}  ·  ${texteBonus(i)}`, W / 2, 86, 20, melange(c, '#ffffff', 0.4), 'center', 800);
  if (i !== S.bonus) { // avant / après
    const l = ecart.l;
    const h = 40 + Math.max(1, Math.ceil(l.length / 2)) * 46;
    const y0 = 772 - h;
    cadre(24, y0, 492, h, '#0d0920e8', c, 12, 2.2);
    txt('Si tu prends son bonus', 42, y0 + 21, 17, '#c5a8ff', 'left', 800);
    if (!l.length) txt('Rien ne change', 42, y0 + 54, 20, PAL.fg, 'left', 700);
    l.forEach((q, k) => {
      const xx = 42 + (k % 2) * 240;
      const yy = y0 + 44 + (k >> 1) * 46;
      txt(q.nom, xx, yy, 15, DOUX, 'left', 700);
      txt(`${q.de} → ${q.a}`, xx + 16, yy + 21, 20, q.mieux ? VERT : ROUGE, 'left', 900, 205);
      pointe(xx + 5, yy + 20, q.mieux, 6);
    });
    return;
  }
  const a = ARMES.find((q) => q.id === S.arme);
  cadre(24, 690, 492, 80, '#0d0920e0', COUL_RANG[a.rang], 12, 2.2);
  ctx.drawImage(vueArme(a, true, 88, 88), 34, 688, 84, 84);
  txt(a.nom, 130, 718, 23, PAL.fg, 'left', 900);
  txt(`Rang ${RANGS[a.rang]}  ·  Attaque ×${court(M.multArme(a.id))}`, 130, 746, 17, melange(COUL_RANG[a.rang], '#ffffff', 0.35), 'left', 700);
}
const socle = (x, y) => { ctx.beginPath(); ctx.ellipse(x, y, 150, 20, 0, 0, TAU); ctx.fillStyle = '#00000070'; ctx.fill(); };
export function boutonsDessus() {
  for (const q of boutons) if (q.genre === 'talent') dessineTalent(q); else if (q.genre === 'voie') dessineVoie(q); else if (q.genre !== 'rien') bouton(q);
  const c = game.clavier && boutons.find((q) => q.id === game.curseur);
  if (c && c.genre !== 'rien') cadre(c.x - 6, c.y - 6, c.w + 12, c.h + 12, null, PAL.accent, 13, 3);
}
export function ecranRecu() {
  const g = game.recu;
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, W / 2, 330, 330, PAL.secondary, 0.22);
  txt('Tout est à toi !', W / 2, 150, 44, PAL.fg, 'center', 900);
  txt(g.source, W / 2, 196, 19, DOUX, 'center', 700, 490);
  g.gains.forEach(([t, c], i) => { // une ligne après l'autre
    const k = clamp((g.t - 0.12 - i * 0.12) / 0.18, 0, 1);
    if (!k) return;
    ctx.globalAlpha = k;
    cadre(60, 244 + i * 82 + (1 - k) * 20, 420, 68, CARTE, c, 12, 2.4);
    txt(t, W / 2, 279 + i * 82 + (1 - k) * 20, 30, c, 'center', 900, 400);
    ctx.globalAlpha = 1;
  });
  boutonsDessus();
}
const COUL_MOMENT = { oui: '#5fe39a', non: '#ffc65c' };
/** Les sceaux vers la prochaine récompense : une rangée de losanges, le dernier brille. */
function sceaux(n, y, t) {
  const pas = REGLES.sceaux.pas;
  for (let i = 0; i < pas; i++) { const x = W / 2 + (i - (pas - 1) / 2) * 34; if (i === n - 1) halo(ctx, x, y, 26 + 4 * Math.sin((t || anim.t) * 5), '#8ff0ff', 0.8); ctx.globalAlpha = i < n ? 1 : 0.22; eclat(x, y, 13); ctx.globalAlpha = 1; }
  txt(n < pas ? `Sceau ${n} sur ${pas}  ·  à ${pas} : attaque, vie et or ×${REGLES.sceaux.fois}` : `Sceau ${n} sur ${pas} : attaque, vie et or ×${REGLES.sceaux.fois} !`, W / 2, y + 25, 15, '#8ff0ff', 'center', 800);
}
/** Le Couronnement : ce qu'on donne, ce qu'on reçoit. */
export function ecranCouronne() {
  ctx.fillStyle = '#140d05';
  ctx.fillRect(0, 0, W, H);
  const c = REGLES.couronne;
  const pret = M.couronnable();
  rayons(W / 2, 250, 26, '#ffc65c', 0.16, 70, anim.t * 0.12);
  halo(ctx, W / 2, 250, 340, '#ffc65c', 0.5);
  ctx.save(); ctx.translate(W / 2 - 8, 372); ctx.scale(1.02, 1.02);
  dessineRoi(ctx, { tenue: S.tenue, t: anim.t, k: -1, fin: true, aura: '#ffc65c', lueur: 0.6 });
  ctx.restore();
  txtBord('Le Couronnement', W / 2, 66, 46, '#ffffff');
  txt(`Couronne n° ${S.couronnes + 1}  ·  record demandé : portail ${M.seuilCouronne()}`, W / 2, 108, 18, '#ffd9a0', 'center', 800);
  const garde = c.garde === 0.5 ? 'la moitié' : `${Math.round(c.garde * 100)} %`;
  [['Tu reçois, pour toujours', '#ffc65c', [`Attaque, vie et or ×${c.force}`, `Éclats ×${String(M.multCouronne(S.couronnes + 1)).replace('.', ',')} à chaque Éveil`, 'Et tout ce que donne un Éveil']],
    ['Tu donnes', PAL.danger, [`Talents sans limite : ${garde} des rangs`, `Éclats non placés : ${garde}`, 'Et tu repars du portail 1']],
    ['Tu gardes', '#46d08a', ['Tous tes autres talents', 'Tes compagnons, tes tenues, tes sceaux']]].forEach(([titre, k, l], i) => {
    const y = [392, 538, 684][i];
    cadre(44, y, 452, [136, 136, 108][i], '#150f1cee', k, 14, 2.2);
    txt(titre, 66, y + 26, 21, k, 'left', 900);
    l.forEach((s, j) => { rond(ctx, 72, y + 56 + j * 28, 4); ctx.fillStyle = k; ctx.fill(); txt(s, 88, y + 56 + j * 28, 18, PAL.fg, 'left', 600, 396); });
  });
  if (!pret) txt(`Il manque ${Math.max(1, M.seuilCouronne() - S.meilleur)} portails à ton record`, W / 2, 824, 18, '#ffc65c', 'center', 800);
  boutonsDessus();
}
export function ecranConfirme() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  const n = M.eclats();
  halo(ctx, W / 2, 200, 360, '#c9402a', 0.4 + 0.08 * Math.sin(anim.t * 2));
  txtBord('T’éveiller ?', W / 2, 110, 52, '#ffffff');
  txt(`+${n}`, W / 2 + 12, 212, 70, '#8ff0ff', 'left', 900);
  eclat(W / 2 - 24, 210, 34);
  const pas = REGLES.sceaux.pas;
  if (!S.eveils) txt(`Portail ${S.portail}. Plus tu vas loin, plus tu gagnes d’éclats.`, W / 2, 278, 18, DOUX, 'center', 600);
  else if (M.sceauPret()) sceaux(S.sceaux % pas + 1, 262, 0);
  else txt(`Un sceau en plus dès le portail ${Math.ceil(REGLES.sceaux.part * S.meilleur)}`, W / 2, 278, 18, '#ffc65c', 'center', 700);
  const m = journal.moment.conseil();
  if (m) {
    const c = COUL_MOMENT[m.v];
    cadre(44, 302, 452, 74, melange(c, '#0a0718', 0.82), c, 12, 2.2);
    txt(m.titre, 62, 322, 20, c, 'left', 900);
    lignes(m.raison, 62, 344, 420, 16, PAL.fg, 19);
  }
  [['Tu gardes', '#46d08a', ['Tes compagnons et leurs niveaux', 'Tes tenues', 'Tes éclats et tes talents', ...(S.talents.heritage ? [`Ton arme : ${ARME[S.arme].nom}`] : [])]],
    ['Tu recommences', PAL.danger, ['Portail 1, niveau 1', 'L’or et les améliorations', S.talents.heritage ? 'Tes autres armes, l’essence' : 'Tes armes et l’essence', ...(S.ames.length ? [`Tes ${S.ames.length} liens en attente : perdus`] : []), ...(S.equipe.length > 1 ? ['Les places de compagnon, à rouvrir'] : [])]]].forEach(([titre, c, l], i) => {
    const y = 384 + i * 208;
    cadre(44, y, 452, 198, CARTE, c, 14, 2.2);
    txt(titre, 66, y + 32, 24, c, 'left', 900);
    l.forEach((s, j) => { rond(ctx, 72, y + 68 + j * 27, 4); ctx.fillStyle = c; ctx.fill(); txt(s, 88, y + 68 + j * 27, 19, PAL.fg, 'left', 600); });
  });
  boutonsDessus();
}
export function ecranReveil() {
  const { n, t } = game.reveil;
  const e = juice.ease.outBack(clamp((t - 0.25) / 0.6, 0, 1));
  ctx.fillStyle = '#1a0a26';
  ctx.fillRect(0, 0, W, H);
  rayons(W / 2, 430, 28, '#8ff0ff', 0.2, 80, -t * 0.2);
  halo(ctx, W / 2, 430, 440, '#2fd6c4', 0.8);
  for (let j = 0; j < 26; j++) { const k = (t * 0.35 + j * 0.137) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); eclat((j * 97) % W, 860 - k * 800, 6 + (j % 4) * 3); }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(W / 2 - 14, 716);
  ctx.scale(1.95 * e, 1.95 * e);
  dessineRoi(ctx, { tenue: S.tenue, t: anim.t + t, k: -1, fin: true, aura: '#8ff0ff', lueur: 0.6 });
  ctx.restore();
  txt(`ÉVEIL N° ${S.eveils}`, W / 2, 84, 21, '#8ff0ff', 'center', 800);
  txtBord(game.reveil.couronne ? 'Te voilà couronné' : 'Tu renais plus fort', W / 2, 130, 46, '#ffffff');
  if (game.reveil.sceau) sceaux(game.reveil.jalon ? REGLES.sceaux.pas : S.sceaux % REGLES.sceaux.pas, 206, t);
  txt(`Les mondes ont changé : ${VISAGES[visage()].nom}`, W / 2, 172, 21, '#ffd9a0', 'center', 800);
  cadre(150, 776, 240, 62, '#0b0814c0', '#8ff0ff', 12, 2);
  if (game.reveil.plan) txt(game.reveil.plan > 1 ? `Ton plan : ${game.reveil.plan} talents appris` : 'Ton plan : un talent appris', W / 2, 856, 19, '#8ff0ff', 'center', 800);
  txt(`+${n} éclat${n > 1 ? 's' : ''}`, W / 2, 808, 28, '#ffffff', 'center', 900);
  if (t < 0.6) { ctx.fillStyle = `rgba(255,255,255,${1 - t / 0.6})`; ctx.fillRect(0, 0, W, H); }
  if (t > 1.2) txt('Touche pour choisir ta Faveur', W / 2, 888, 18, `rgba(255,255,255,${0.55 + 0.35 * Math.sin(t * 4)})`, 'center', 600);
}

/** Au retour : ce qui s'est passé, puis la chose la plus utile à faire. */
export const RIDEAU = 2.3; // le repli dure 1,8 s : le rideau s'ouvre quand la marche reprend, sans rien ajouter
