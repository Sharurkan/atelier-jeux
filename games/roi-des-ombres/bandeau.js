// Le haut de l’écran pendant le combat, et les annonces.
import { juice, clamp } from '@kit/index.js';
import { COUL_RANG, RANGS, SIGLES, REGLES_TOUR, ELEMENTS, ESP } from './donnees.js';
import { dur, rond, ligne, halo } from './trait.js';
import { POUVOIR } from './donjon.js';
import { SOL } from './decor.js';
import { court, ARME } from './logique.js';
import { PIED } from './combat.js';
import { barreStylee, barreGardien } from './barres.js';
import { W, ctx, R, anim, S, M, PAL, enX, ex, OR_INFINI, enY, hautE, cam, chiffres, game, TUNING } from './etat.js';
import { dessineSysteme } from './effets.js';
import { prochain } from './navigation.js';
import { place } from './suivi.js';
import { pointe } from './comparaisons.js';
import { mondeVu, texteScene } from './action.js';
import { vue, cadre, txt, jauge, txtBord, largeurTexte, vueArme, txtFixe } from './outils.js';
import { tour } from './scene.js';
import { NOM_COURT } from './panneau.js';
import { duree } from './ecrans-lieux.js';
import { bataille, descente } from './lieux.js';
import { CORROMPU } from './formes.js';

export function haut() {
  // Bandeau du haut
  const g = vue('haut', W, 90, (q) => { const d = q.createLinearGradient(0, 0, 0, 90); d.addColorStop(0, '#0b0814c0'); d.addColorStop(1, '#0b081400'); q.fillStyle = d; q.fillRect(0, 0, W, 90); });
  ctx.drawImage(g, 0, 0, W, 90);
  if (R.siege) return bataille.haut();
  const rang = anim.rang ? anim.rangDe : Math.max(...S.tenues);
  cadre(12, 12, 44, 44, '#0b0814c0', COUL_RANG[rang], 8, 2);
  txt(SIGLES[rang], 34, 35, 20, COUL_RANG[rang], 'center', 900);
  txt(`Niveau ${S.niv}`, 66, 24, 19, '#ffffff', 'left', 800);
  jauge(68, 42, 96, 6, S.xp / M.xpMax(), '#5fe3ff');
  const et = tour();
  const mau = M.malediction();
  if (R.donjon) descente.haut();
  else txt(et ? `La Tour · étage ${et.etage}` : mondeVu().nom, W / 2, 24, 17, et ? PAL.secondary : '#ffffff', 'center', et ? 900 : 700);
  const n = M.vagues();
  if (et) jauge(W / 2 - 74, 40, 148, 8, et.temps / et.duree, et.temps < 8 ? PAL.danger : PAL.secondary);
  else if (!R.donjon) for (let i = 0; i <= n; i++) {
    const x = W / 2 - n * 8 + i * 16;
    ctx.fillStyle = i < R.vague || (R.choix && i <= n) ? '#ffc65c' : i === R.vague ? '#ffffff' : '#ffffff50';
    if (i === n) { dur(ctx, [x + 2, 36, x + 10, 44, x + 2, 52, x - 6, 44]); ctx.fillStyle = R.vague >= n ? PAL.danger : '#ff4d7490'; ctx.fill(); } else { rond(ctx, x, 44, 4); ctx.fill(); }
  }
  if (et) txt(REGLES_TOUR.find((x) => x.k === et.regle).aide, 278, 64, 17, '#ffffff', 'center', 800, 356);
  else if (!R.donjon) txt(`${R.rouge ? 'Portail fêlé' : 'Portail'} ${S.portail}${mau ? ` · cauchemar ${M.cycle()}` : ''}`, W / 2, 64, 15, R.rouge ? '#ff8a96' : '#ffffffc0', 'center', R.rouge ? 900 : 600);
  if (!(R.ennemi?.boss || R.ennemi?.elite) && !(R.donjon && R.donjon.phase !== 'combat') && Object.keys(S.ombres).length > 1) { const f = ELEMENTS[M.monde().faible]; txt(`Craint : ${f.nom}`, W / 2, 84, 15, f.coul, 'center', 800); if (mau) { cadre(146, 104, 248, 50, '#0b0814d0', mau.coul, 9, 1.8); txt(mau.nom, 270, 119, 17, mau.coul, 'center', 900); txt(mau.aide, 270, 140, 16, '#ffffff', 'center', 700, 232); } }
  if (!et && !M.occupe() && !R.piege && !anim.rideau && place.libres < 1 && !place.rentrees && anim.objectif < TUNING.objectif) { ctx.save(); ctx.globalAlpha = clamp((TUNING.objectif - anim.objectif) / 0.6, 0, 1); cadre(W / 2 - 128, 484, 256, 25, '#0b0814a8', null, 7); txt(prochain(), W / 2, 497, 16, '#ffe2a8', 'center', 800, 240); ctx.restore(); }
  const ciel = et ? null : M.meteo();
  if (ciel) {
    const l2 = `${ciel.els.map((x) => ELEMENTS[x].nom).join(', ')} +25 %`;
    cadre(396, 46, 132, 40, '#0b0814c8', ciel.coul, 8, 1.8);
    txt(ciel.nom, 462, 59, 15, ciel.coul, 'center', 900, 122);
    txt(l2, 462, 76, 13, '#ffffff', 'center', 700, 122);
  }
  if (S.benie > 0 && !et && !R.donjon) { // bénédiction du sanctuaire : ce qu'il en reste
    cadre(12, 164, 78, 28, '#0b0814c8', '#5fe3ff', 7, 1.8);
    pointe(25, 179, true, 6);
    txt(duree(S.benie), 58, 179, 15, '#bff4ff', 'center', 800, 54);
  }
  const g2 = R.piege;
  if (g2) {
    cadre(114, 126, 312, 60, '#1a0612e0', PAL.danger, 10, 2.4);
    txt(g2.k === 'vol' ? `Tape pour reprendre : ${NOM_COURT[S.equipe[g2.cible]] ?? ''}` : g2.k === 'sceau' ? `Il scelle « ${POUVOIR[g2.pouvoir].nom} » : tape !` : g2.aide, 270, 148, 17, '#ffffff', 'center', 800);
    jauge(130, 170, 280, 6, g2.t / g2.max, PAL.danger);
  }
  ctx.save();
  ctx.translate(W - 16, 28);
  ctx.scale(anim.orPop.s, anim.orPop.s);
  const montant = OR_INFINI ? 'Infini' : court(anim.or);
  const l = Math.max(OR_INFINI ? 0 : 58, txtFixe(montant, 0, 0, 26, '#ffd36b')); // la pièce garde sa place, même pour un petit montant
  rond(ctx, -l - 15, -1, 9); ctx.fillStyle = '#ffc03a'; ctx.fill();
  rond(ctx, -l - 15, -1, 5.5); ctx.fillStyle = '#fff0b8'; ctx.fill();
  ctx.restore();
  // Vie de l'ennemi
  if (R.ennemi && R.phase === 'combat' && anim.entree < 0.5 && anim.intro <= 0) {
    const e = R.ennemi;
    const chef = e.boss || e.elite;
    const w = chef ? 300 : 120;
    const x = chef ? W / 2 - 150 : enX(ex()) - 60;
    const y = chef ? 104 : enY(PIED - hautE()) - 20;
    if (e.boss && barreStylee(e.id)) barreGardien(ctx, vue, e.id, x, y, e.vie / e.max, anim.vieE, anim.t);
    else jauge(x, y, w, chef ? 13 : 8, anim.vieE, '#ffffff');
    if (!(e.boss && barreStylee(e.id))) jauge(x, y, w, chef ? 13 : 8, Math.min(anim.vieE, e.vie / e.max), chef ? PAL.danger : '#ff6a6a', '#00000000');
    if (chef) txtBord(`${ESP[e.id].nom}${e.corrompu ? ' doré' : ''}`, W / 2, e.boss ? 82 : 90, 18, e.corrompu ? CORROMPU.clair : '#ffffff');
  }
  ctx.save(); // les chiffres passent devant la barre de vie, dans le repère du combat
  ctx.translate(W / 2, PIED);
  ctx.scale(cam(), cam());
  ctx.translate(-W / 2, -PIED);
  chiffres.dessine(ctx);
  ctx.restore();
  if (g2?.besoin) { const s = 1 + 0.1 * Math.sin(anim.t * 16); ctx.save(); ctx.translate(enX(ex()) - 10, SOL - 46); ctx.scale(s, s); txtBord(`Tape ! ${g2.tapes}`, 0, 0, 34, '#ffe27a'); ctx.restore(); } // devant les chiffres
}

export function annonces() {
  if (!R.duel && !R.siege && !R.donjon) dessineSysteme();
  if (anim.scene) texteScene();
  const a = game.annonce;
  if (a && !anim.nomTech) { // le nom de la Technique passe devant, l'annonce attend son tour
    const e = Math.min(1, a.t / 0.18);
    const s = Math.max(0, (a.t - a.d + 0.25) / 0.25);
    const y = a.y ?? (R.piege ? 242 : 186); // sous la consigne du piège, qui doit rester lisible
    ctx.save();
    ctx.globalAlpha = e * (1 - s);
    dur(ctx, [-20, y - 34, W + 20, y - 46, W + 20, y + 34, -20, y + 46]);
    ctx.fillStyle = '#0b0814c4';
    ctx.fill();
    ligne(ctx, a.coul, 3, -20, y - 34, W + 20, y - 46);
    ligne(ctx, a.coul, 3, -20, y + 46, W + 20, y + 34);
    const x = W / 2 + (1 - e) * 220 - s * 60;
    txt(a.sous, x, y - 21, 15, a.coul, 'center', 800, 500);
    txtBord(a.texte, x, y + 9, Math.min(38, Math.round(900 / a.texte.length)), '#ffffff');
    ctx.restore();
  }
  const p = game.parole;
  if (p && !(a && R.piege) && !anim.nomTech) { // bulle de manga, sa pointe vers le gardien
    const e = juice.ease.outBack(Math.min(1, p.t / 0.16));
    ctx.save();
    ctx.globalAlpha = clamp((p.d - p.t) / 0.25, 0, 1);
    p.w ??= largeurTexte(p.s, 21) / 2 + 24;
    ctx.translate(Math.max(205, p.w + 12), 214); // à gauche de sa tête, qui doit rester visible
    ctx.scale(e, e);
    const w = p.w;
    dur(ctx, [-w, -17, -w + 12, -25, w - 6, -22, w + 6, -12, w - 2, 20, w - 34, 23, w - 22, 46, w - 66, 22, -w + 6, 24, -w - 6, 12]);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#0b0814'; ctx.stroke();
    txt(p.s, 0, 1, 21, '#140c26', 'center', 900);
    ctx.restore();
  }
  const d = game.bandeau;
  if (d && !game.tenue) {
    const e = juice.ease.outBack(Math.min(1, d.t / 0.35));
    const s = Math.max(0, (d.t - TUNING.arme + 0.3) / 0.3);
    const w = ARME[d.id];
    ctx.save();
    ctx.globalAlpha = 1 - s;
    ctx.translate(0, 242 - (1 - e) * 60);
    halo(ctx, W / 2, 44, 240, COUL_RANG[w.rang], 0.4, 90);
    cadre(80, 0, 380, 88, '#0e0b20e8', COUL_RANG[w.rang], 14, 2.4);
    ctx.drawImage(vueArme(w, true, 88, 88), 88, 0, 88, 88);
    txt(`Arme trouvée · rang ${RANGS[w.rang]}`, 188, 22, 16, COUL_RANG[w.rang], 'left', 800);
    txt(w.nom, 188, 46, 26, '#ffffff', 'left', 900);
    txt(d.mieux ? 'Équipée' : 'Rangée dans tes armes', 188, 69, 15, '#ffffffb0', 'left', 600);
    ctx.restore();
  }
}
