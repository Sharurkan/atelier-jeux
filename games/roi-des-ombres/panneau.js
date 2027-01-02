// Le bas de l’écran : les quatre onglets et le dessin de tous les boutons.
import { TUNING as REGLES, nivPalier, paliers, court, ARME, titre } from './logique.js';
import { ligne, rond, halo, dur } from './trait.js';
import { melange, HAUT } from './decor.js';
import { icone, chevron } from './parure.js';
import { RARETES, ESP, TENUES, COUL_RANG, RANGS, ELEMENTS, SIGLES, nomEvolue } from './donnees.js';
import { TECHNIQUES } from './tableaux.js';
import { M, anim, ctx, S, PAL, CARTE, DOUX, game, R, W, H } from './etat.js';
import { autoDe, estNeuf, aChoisir, aRepondre } from './reglages.js';
import { TRIS, ONGLETS, missionPrete } from './navigation.js';
import { place, compteur, attente, mieux, auRepos } from './suivi.js';
import { ombreVue, boutons } from './boutons.js';
import { pointe, ecart, signe, VERT, ROUGE, avisAme } from './comparaisons.js';
import { memeEquipe, serie } from './commandes.js';
import { cadre, txt, vueOmbre, vuePortrait, vueArme, jauge, vueTenue } from './outils.js';
import { look, AURA, nomForme, nomDe } from './scene.js';
import { boutonsDessus } from './ecrans.js';
import { bataille, salle_, hall, descente } from './lieux.js';
import { ETOILES_EVEIL } from './auras.js';
import { CORROMPU, medaille } from './formes.js';

// ---------- Dessin : panneau du bas ----------
export const NOM_COURT = { seraphin: 'Séraphin', sylve: 'Sylve', abysse: 'Abysses', brasier: 'Brasier', faucheuse: 'Faucheuse', aurore: 'Aurore', gobelin: 'Gobelin', loup: 'Loup', croc: 'Vieux Croc', tisseuse: 'Tisseuse', pilleur: 'Pilleur', reine: 'Reine', blanc: 'Loup neiges', plainte: 'Plainte', colosse: 'Colosse', garde: 'Garde', veilleur: 'Veilleur', rouge: 'Chevalier', scorie: 'Scorie', cendre: 'Diablotin', seigneur: 'Seigneur', vide: 'Rôdeur', ver: 'J. dragon', neant: 'Dragon' };
const NOMS_BONUS = { or: 'Or', crit: 'Critique', vie: 'Vie', attaque: 'Attaque', critD: 'Dégâts critiques', ombre: 'Compagnons', tout: 'Presque tout' };
/** Le bonus d'une tenue, tel qu'il est en ce moment. */
export const texteBonus = (i) => { const [k, v] = M.bonusTenue(i); return NOMS_BONUS[k] ? `${NOMS_BONUS[k]} +${pct(v)}` : TENUES[i].bonus; };
export const pct = (x) => `${x < 100 ? Math.round(x * 100) : court(x * 100)} %`;
export const DONS = { or: 'Or', vitesse: 'Vitesse', crit: 'Critique', vie: 'Vie', attaque: 'Attaque', ombre: 'Compagnons' };
const evolution = (id, niv) => { const n = REGLES.evolutions.find((x) => x > niv); if (n) return `Niv. ${n} : ${nomEvolue(id, REGLES.evolutions.indexOf(n) + 1)}`; const p = nivPalier(paliers(niv) + 1); return `Niv. ${p} : +${REGLES.palier.niveaux} niveaux, dégâts ×${String((p % 100 ? REGLES.palier : REGLES.palier.cent).force).replace('.', ',')}`; };
function valeur(k) {
  return k === 'force' ? court(M.attaque()) : k === 'vita' ? court(M.vieMax()) : k === 'agi' ? M.cadence().toFixed(2).replace('.', ',') : pct(M.crit());
}

/** Le bouton touché s'enfonce un instant. */
export function bouton(q) {
  const k = q.id === anim.appui && anim.t - anim.tAppui < 0.14 ? 0.95 : 1;
  if (k === 1) return dessineBouton(q);
  ctx.save();
  ctx.translate(q.x + q.w / 2, q.y + q.h / 2);
  ctx.scale(k, k);
  ctx.translate(-q.x - q.w / 2, -q.y - q.h / 2);
  dessineBouton(q);
  ctx.restore();
}
function marqueNeuf(x, y) { cadre(x, y, 52, 15, '#ffd84d', '#0b0814', 4, 1.4); txt('Nouveau', x + 26, y + 8, 12, '#2a1a08', 'center', 900, 48); }
function dessineBouton(q) {
  const { x, y, w, h } = q;
  if (q.genre === 'zone') return; // dessiné par son écran
  if (q.genre === 'assaut') return bataille.boutonAssaut(q);
  if (q.genre === 'style') return salle_.carte(q);
  if (q.genre === 'membre' || q.genre === 'vide') return hall.bouton(q);
  if (q.genre === 'pouvoir' || q.genre === 'porte') return descente.bouton(q);
  if (q.genre === 'vite') { // chevrons et ×3, allumé ou éteint
    const on = S.reglages.vite;
    cadre(x, y, w, h, on ? '#7a3dff' : '#0b0814c0', on ? '#ffffff' : '#ffffff70', 8, 2);
    for (let i = 0; i < 2; i++) ligne(ctx, on ? '#ffffff' : '#ffffff90', 3.5, x + 13 + i * 10, y + 11, x + 20 + i * 10, y + h / 2, x + 13 + i * 10, y + h - 11);
    return txt(on ? `×${M.vite()}` : '×1', x + w - 24, y + h / 2 + 1, 20, '#ffffff', 'center', 900);
  }
  if (q.genre === 'roue') {
    const cx = x + w / 2; const cy = y + h / 2;
    cadre(x, y, w, h, '#0b0814c0', '#ffffff70', 8);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; ligne(ctx, '#ffffff', 5, cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, cx + Math.cos(a) * 16, cy + Math.sin(a) * 16); }
    rond(ctx, cx, cy, 9); ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    return;
  }
  if (q.genre === 'lot') {
    cadre(x, y, w, h, q.on ? PAL.primary : CARTE, q.on ? '#ffffff' : PAL.muted, 8, q.on ? 2 : 1.6);
    return txt(q.texte, x + w / 2, y + h / 2 + 1, 18, q.on ? '#ffffff' : PAL.fg, 'center', 900);
  }
  if (q.genre === 'auto') {
    const o = S.ombres[q.e.id];
    const [v, nom, coul] = autoDe(q.e.id);
    cadre(x, y, w, h, CARTE, v ? melange(coul, '#ffffff', 0.35) : '#ffffff30', 10, 2);
    ctx.drawImage(vueOmbre(q.e, !!o, o ? look(q.e.id) : 0), x + 4, y + 1, 74, 67);
    txt(q.e.nom, x + 82, y + 18, 17, PAL.fg, 'left', 800, w - 90);
    cadre(x + 82, y + 33, 96, 28, coul, null, 7);
    txt(nom, x + 130, y + 48, 16, '#ffffff', 'center', 800);
    return txt(o ? `niv. ${o.niv}` : 'à apprivoiser', x + w - 8, y + 48, 14, DOUX, 'right', 600);
  }
  if (q.genre === 'reglage') {
    const on = q.q.val() || q.q.ouvre;
    cadre(x, y, w, h, CARTE, on ? PAL.primary : '#ffffff30', 12, 2.2);
    txt(q.q.nom, x + 20, y + h * 0.36, 25, PAL.fg, 'left', 900);
    txt(q.q.aide(), x + 20, y + h * 0.71, 17, DOUX, 'left', 600, 350);
    cadre(x + w - 100, y + h / 2 - 20, 80, 40, q.q.ouvre || q.q.mot?.() ? PAL.primary : on ? '#2f8f5b' : '#0b0814', q.q.ouvre || q.q.mot?.() ? '#ffffff' : on ? '#8dffb0' : '#ffffff50', 9, 2);
    return txt(q.q.mot?.() ? q.q.mot() : q.q.ouvre ? 'Ouvrir' : on ? 'Oui' : 'Non', x + w - 60, y + h / 2 + 1, 20, on ? '#ffffff' : '#ffffff90', 'center', 900, 74);
  }
  if (q.genre === 'place1') { // une place vide dans l'équipe
    const k = 0.5 + 0.5 * Math.sin(anim.t * 4);
    halo(ctx, x + w / 2, y + h / 2, 150, '#2fd07a', 0.2 + 0.25 * k, 44);
    cadre(x, y, w, h, '#176b43', melange('#8dffb0', '#ffffff', k), 9, 2.2);
    return txt(game.onglet === 2 ? 'Touche un compagnon, puis Sortir' : place.libres > 1 ? `${place.libres} places libres : sors tes compagnons` : 'Place libre : sors un compagnon', x + w / 2, y + h / 2 + 1, 18, '#ffffff', 'center', 900, w - 16);
  }
  if (q.genre === 'retour') { // une expédition est rentrée : un doigt, et elle repart
    const k = 0.5 + 0.5 * Math.sin(anim.t * 4);
    halo(ctx, x + w / 2, y + h / 2, 170, '#ffc65c', 0.16 + 0.2 * k, 44);
    cadre(x, y, w, h, '#6a4312', melange('#ffc65c', '#ffffff', k), 9, 2.2);
    return txt(place.rentrees > 1 ? `${place.rentrees} expéditions rentrées : touche ici` : 'Expédition rentrée : touche ici', x + w / 2, y + h / 2 + 1, 18, '#ffffff', 'center', 900, w - 16);
  }
  if (q.genre === 'oeil') { cadre(x, y, w, h, '#0b0814c0', '#ffffff70', 8); return icone(ctx, 'oeil', x + w / 2, y + h / 2, 27, '#ffffff'); }
  if (q.genre === 'coeur') {
    const on = S.favoris.includes(ombreVue());
    cadre(x, y, w, h, on ? '#5a1838' : CARTE, on ? '#ff8ab8' : '#ffffff50', 10, 2);
    icone(ctx, 'coeur', x + 26, y + h / 2, 24, on ? '#ff5f9a' : '#ffffff70');
    return txt('Favorite', x + 44 + (w - 50) / 2, y + h / 2 + 1, 19, '#ffffff', 'center', 800, w - 52);
  }
  if (q.genre === 'pouce') { cadre(x, y, w, h, game.tiroir ? PAL.primary : '#0b0814d0', '#ffffff90', 12, 2.2); for (let i = -1; i < 2; i++) ligne(ctx, '#ffffff', 4, x + 15, y + h / 2 + i * 10, x + w - 15, y + h / 2 + i * 10); if (q.point) { rond(ctx, x + w - 5, y + 5, 7); ctx.fillStyle = '#ff4a5e'; ctx.fill(); } return; }
  if (q.genre === 'fleche') { cadre(x, y, w, h, CARTE, PAL.primary, 12, 2.2); return chevron(ctx, x + w / 2, y + h / 2, q.s, '#ffffff'); }
  if (q.genre === 'lieu') {
    const point = q.q.point();
    cadre(x, y, w, h, CARTE, point ? PAL.primary : '#ffffff40', 12, 2.2);
    if (w < 300) {
      icone(ctx, q.id, x + 28, y + h / 2, 29, '#8f84c0');
      txt(q.q.nom, x + 52, y + 24, 21, PAL.fg, 'left', 900, w - 62);
      return txt(q.q.aide(), x + 52, y + 47, 16, DOUX, 'left', 600, w - 62);
    }
    icone(ctx, q.id, x + 38, y + h / 2, 34, point ? '#c59aff' : '#8f84c0');
    txt(q.q.nom, x + 72, y + 24, 24, PAL.fg, 'left', 900);
    txt(q.q.aide(), x + 72, y + 48, 18, point ? '#d9c6ff' : DOUX, 'left', 600, 330);
    ligne(ctx, '#ffffff', 4, x + w - 34, y + h / 2 - 11, x + w - 23, y + h / 2, x + w - 34, y + h / 2 + 11);
    if (point) { rond(ctx, x + w - 62, y + h / 2, 8); ctx.fillStyle = PAL.danger; ctx.fill(); }
    return;
  }
  if (q.genre === 'plein' || q.genre === 'fin') {
    const c = q.coul ?? PAL.primary;
    cadre(x, y, w, h, q.genre === 'plein' ? c : null, q.genre === 'fin' ? DOUX : null, 10);
    txt(q.texte, x + w / 2, y + h / 2 + 1, q.taille ?? 20, q.genre === 'fin' ? PAL.fg : '#ffffff', 'center', 800);
  } else if (q.genre === 'contour') {
    cadre(x, y, w, h, q.vert ? '#176b43' : '#0b0814c0', q.vert ? '#8dffb0' : '#ffffff70', 8);
    txt(q.texte, x + w / 2, y + h / 2 + 1, q.taille ?? 17, '#ffffff', 'center', 800);
    if (q.point) { rond(ctx, x + w - 4, y + 5, 7); ctx.fillStyle = PAL.danger; ctx.fill(); }
  } else if (q.genre === 'tri') { // rangement : deux pointes, haut et bas
    cadre(x, y, w, h, '#0b0814c0', (q.texte ? S.reglages.triArme : S.reglages.tri) ? PAL.primary : '#ffffff70', 8);
    dur(ctx, [x + 11, y + 8, x + 16, y + 14.5, x + 6, y + 14.5]); ctx.fillStyle = '#ffffff'; ctx.fill();
    dur(ctx, [x + 11, y + h - 8, x + 16, y + h - 14.5, x + 6, y + h - 14.5]); ctx.fill();
    txt(q.texte ?? TRIS[S.reglages.tri], x + 20 + (w - 24) / 2, y + h / 2 + 1, 15, '#ffffff', 'center', 800, w - 26);
  } else if (q.genre === 'equipe') {
    const e = S.equipes[q.i];
    const on = memeEquipe(q.i);
    cadre(x, y, w, h, on ? PAL.primary : '#0b0814c0', e ? (on ? '#ffffff' : PAL.primary) : '#ffffff30', 7);
    txt(String(q.i + 1), x + w / 2, y + h / 2 + 1, 18, e ? '#ffffff' : '#ffffff60', 'center', 900);
  } else if (q.genre === 'place') {
    const id = game.plan[q.l].ids[q.i];
    cadre(x, y, w, h, id ? '#241d4a' : '#0b0814a0', id ? RARETES[ESP[id].rar].coul : '#ffffff40', 9, 2);
    if (!id) { txt('+', x + w / 2, y + h / 2, 30, '#ffffff80', 'center', 700); return; }
    ctx.drawImage(vueOmbre(ESP[id], true, look(id)), x + 4, y - 2, 76, 69);
    txt(String(S.ombres[id].niv), x + w - 6, y + 13, 16, '#ffffff', 'right', 900);
    if (M.aise(id, q.l)) { cadre(x + 4, y + h - 21, 40, 17, '#2f8f5b', null, 4); txt('×1,5', x + 24, y + h - 12, 13, '#ffffff', 'center', 900); }
  } else if (q.genre === 'offre') {
    const o = q.offre;
    const ok = S.or >= o.prix;
    cadre(x, y, w, h, '#2a2035', ok ? '#ffc65c' : '#ffffff30', 14, 2.2);
    txt({ ame: 'Un lien', etoile: 'Une étoile', essence: 'Essence' }[o.k], x + w / 2, y + 26, 21, '#ffffff', 'center', 900);
    if (o.k === 'ame') { ctx.drawImage(vueOmbre(ESP[o.id], true, 0), x + w / 2 - 41, y + 36, 82, 74); txt(ESP[o.id].nom, x + w / 2, y + 115, 15, '#d9c2ff', 'center', 700);
      const mien = S.ombres[o.id];
      const apres = mien && M.niveauApres(o.id, M.xpRepas(o));
      txt(!mien ? 'Nouvelle, à capturer' : apres > mien.niv ? `Déjà à toi : niv. ${mien.niv} → ${apres}` : 'Déjà à toi : la nourrit', x + w / 2, y + 132, 13, mien ? '#ffe2ad' : '#ffffffd0', 'center', 700);
    }
    if (o.k === 'etoile') { txt('★', x + w / 2, y + 74, 50, '#ffd84d', 'center', 900); txt(ARME[S.arme].nom, x + w / 2, y + 115, 15, '#ffe2a0', 'center', 700); txt(`Arme +${pct(REGLES.armeEtoile / (1 + REGLES.armeEtoile * (S.armes[S.arme].et - 1)))}`, x + w / 2, y + 132, 13, '#ffffffd0', 'center', 700); }
    if (o.k === 'essence') { txt(`+${o.n}`, x + w / 2, y + 74, 46, '#8ff0ff', 'center', 900); txt(`Attaque +${pct(o.n * REGLES.essencePas)}`, x + w / 2, y + 115, 15, '#b8f4ff', 'center', 700); txt('pour toujours', x + w / 2, y + 132, 13, '#ffffffd0', 'center', 700); }
    cadre(x + 14, y + 142, w - 28, 36, ok ? PAL.secondary : PAL.muted, null, 8);
    txt(`${court(o.prix)} or`, x + w / 2, y + 161, 18, ok ? '#2a1a08' : DOUX, 'center', 900);
  } else if (q.genre === 'compteur') {
    // replié : le total et les trois plus forts, en grand. Un toucher : tout le monde, sur deux lignes.
    const tout = game.compteur;
    const n = tout ? compteur.n : Math.min(3, compteur.n);
    const lc = 131;
    const hc = tout ? h / 2 : 32;
    const T = tout ? [13, 13, 17] : [14, 17, 20];
    cadre(x, y, w, n > 3 ? h : hc, '#0b0814c8', '#ffffff30', 6, 1);
    txt('Dégâts/s', x + 7, y + hc / 2 + 1, 13, '#ffffffc0', 'left', 700);
    txt(court(compteur.total), x + lc - 17, y + hc / 2 + 1, T[2], '#ffd84d', 'right', 900, 58);
    const f = tout ? 3.5 : -3.5;
    dur(ctx, [x + lc - 13, y + hc / 2 - f / 2, x + lc - 5, y + hc / 2 - f / 2, x + lc - 9, y + hc / 2 + f]);
    ctx.fillStyle = '#ffffffa0'; ctx.fill();
    for (let i = 0; i < n; i++) {
      const l = compteur.lignes[i];
      const xx = x + ((i + 1) % 4) * lc;
      const yy = y + (i > 2 ? hc : 0);
      ctx.fillStyle = l.id ? `${RARETES[ESP[l.id].rar].coul}90` : '#e8455aa0';
      ctx.fillRect(xx + 3, yy + 2, Math.max(2, (lc - 6) * (l.v / compteur.max)), hc - 4);
      txt(court(l.v), xx + lc - 7, yy + hc / 2 + 1, T[1], '#ffffff', 'right', 900, 54);
      txt(l.id ? NOM_COURT[l.id] : 'Toi', xx + 8, yy + hc / 2 + 1, T[0], '#ffffff', 'left', l.id ? 700 : 900, 62);
    }
  } else if (q.genre === 'cout') {
    const ok = S.or >= q.cout && !q.max;
    cadre(x, y, w, h, ok ? PAL.secondary : CARTE, ok ? null : PAL.muted, 10);
    const c = ok ? '#2a1a08' : DOUX;
    if (q.max) txt('Maximum', x + w / 2, y + h / 2 + 1, 18, c, 'center', 800);
    else {
      const d = ok ? null : attente(q.cout); // l'or manque : dans combien de temps
      txt(d ? `dans ${d}` : q.n > 1 ? `+${q.n}` : 'Améliorer', x + 12, y + h / 2 + 1, 16, d ? '#c5a8ff' : c, 'left', 700, 70);
      txt(court(q.cout), x + w - 12, y + h / 2 + 1, 21, c, 'right', 900, 62);
    }
    if (serie.id === q.id && serie.t > 0 && serie.n > (q.n || 1)) { // à gauche du doigt, entre le nom et la valeur
      ctx.globalAlpha = Math.min(1, serie.t * 2);
      cadre(x - 198, y + 7, 106, 34, '#2f8f5b', '#8dffb0', 9, 2.2);
      txt(`+${serie.n} niv.`, x - 145, y + 25, 20, '#ffffff', 'center', 900, 96);
      ctx.globalAlpha = 1;
    }
  } else if (q.genre === 'onglet') {
    const on = game.onglet === q.i;
    cadre(x + 3, y, w - 6, h, on ? PAL.primary : CARTE, on ? '#ffffff' : PAL.muted, 10);
    icone(ctx, ['heros', 'armes', 'ombres', 'tenues'][q.i], x + w / 2, y + 20, 25, on ? '#ffffff' : '#9d8fd6');
    txt(ONGLETS[q.i], x + w / 2, y + 44, 17, on ? '#ffffff' : PAL.fg, 'center', 800);
    if (!on && q.i && S.neufs.some((k) => k[0] === ' aot'[q.i])) { rond(ctx, x + 15, y + 12, 7); ctx.fillStyle = '#ffd84d'; ctx.fill(); } // jaune : quelque chose de nouveau
    if (q.i === 2 && place.libres > 0) { cadre(x + w / 2 + 14, y + 4, 34, 21, '#2f8f5b', '#8dffb0', 6, 1.6); txt(`+${place.libres}`, x + w / 2 + 31, y + 15, 16, '#ffffff', 'center', 900); }
    if ((q.i === 1 && mieux.arme) || (q.i === 2 && mieux.equipe > 0 && place.libres < 1) || (q.i === 3 && mieux.tenue)) { cadre(x + w / 2 + 16, y + 4, 26, 21, '#2f8f5b', '#8dffb0', 6, 1.6); dur(ctx, [x + w / 2 + 29, y + 8, x + w / 2 + 36, y + 19, x + w / 2 + 22, y + 19]); ctx.fillStyle = '#ffffff'; ctx.fill(); }
    if (q.i === 2 && (S.ames.length > S.amesVues || missionPrete()) && !on) { rond(ctx, x + w - 14, y + 12, 7); ctx.fillStyle = PAL.danger; ctx.fill(); }
  } else if (q.genre === 'tech') {
    const ok = R.charge >= 1;
    const c = TENUES[S.tenue].aura ?? PAL.primary;
    if (ok) halo(ctx, x + w / 2, y + h / 2, 120, c, 0.6 + 0.25 * Math.sin(anim.t * 7), 60);
    cadre(x, y, w, h, CARTE, ok ? '#ffffff' : PAL.muted, 12, 2);
    ctx.save();
    cadre(x, y, w, h, null, null, 12);
    ctx.clip();
    ctx.fillStyle = ok ? c : melange(PAL.primary, CARTE, 0.4);
    ctx.fillRect(x, y, w * R.charge, h);
    ctx.restore();
    txt('Technique', x + w / 2, y + h / 2 + 1, 21, R.charge > 0.5 ? '#ffffff' : PAL.fg, 'center', 900);
  } else if (q.genre === 'arme') {
    const a = q.arme;
    const w0 = S.armes[a.id];
    cadre(x, y, w, h, CARTE, game.arme === a.id ? PAL.fg : w0 ? COUL_RANG[a.rang] : PAL.muted, 8, game.arme === a.id ? 2.6 : 1.6);
    ctx.drawImage(vueArme(a, !!w0), x + (w - h) / 2, y, h, h);
    if (w0 && S.reglages.triArme === 2) txt(`★${w0.et}`, x + w - 5, y + h - 10, 14, '#ffd84d', 'right', 900);
    if (S.reglages.symboles) txt(SIGLES[a.rang], x + 6, y + h - 11, 15, '#ffffff', 'left', 900);
    if (estNeuf(`a:${a.id}`)) marqueNeuf(x + 4, y + h - 17);
    if (w0 && M.multArme(a.id) > M.multArme(S.arme) * 1.005) pointe(x + 11, y + 12, true, 7); // plus forte que la tienne
    if (w0 && M.reserve() === a.id) { rond(ctx, x + w - 9, y + 9, 5); ctx.lineWidth = 2.4; ctx.strokeStyle = PAL.accent; ctx.stroke(); }
    if (S.arme === a.id) { rond(ctx, x + w - 9, y + 9, 5); ctx.fillStyle = PAL.accent; ctx.fill(); }
  } else if (q.genre === 'ombre') {
    const e = q.e;
    const o = S.ombres[e.id];
    const c = RARETES[e.rar].coul;
    const leg = e.rar >= 2;
    const f = o ? M.forme(e.id) : 0;
    if (leg && o) halo(ctx, x + w / 2, y + h / 2, 62, c, 0.28 + 0.1 * Math.sin(anim.t * 2.4 + x), 34);
    cadre(x, y, w, h, o ? (f === 2 ? '#39407c' : leg ? '#241d4a' : melange(c, '#0b0814', 0.8)) : CARTE, o ? c : melange(c, PAL.bg, 0.68), 8, leg ? 3 : 1.8);
    ctx.save();
    cadre(x, y, w, h, null, null, 8);
    ctx.clip();
    const k = leg ? 0.78 : 0.62;
    if (o) ctx.drawImage(vuePortrait(e, f, w, h), x, y, w, h);
    else ctx.drawImage(vueOmbre(e, false), x + 41 - 41 * k, y - 1, 82 * k, 74 * k);
    ctx.restore();
    if (leg && o) { // coins pleins
      dur(ctx, [x + w - 15, y - 1.5, x + w + 1.5, y - 1.5, x + w + 1.5, y + 15]); ctx.fillStyle = c; ctx.fill();
      dur(ctx, [x - 1.5, y + h - 15, x - 1.5, y + h + 1.5, x + 15, y + h + 1.5]); ctx.fill();
    }
    if (o) {
      if (w < 70) txt(String(o.niv), x + w - 5, y + h - 17, 15, '#ffffff', 'right', 900); // huit par ligne : le visage d'abord
      else txt(String(o.niv), x + w - (leg ? 14 : 8), y + h / 2 - 2, leg ? 21 : 18, '#ffffff', 'right', 900);
      jauge(x + w - 34, y + h - 9, 26, 3, o.xp / M.xpOmbreMax(o.niv), AURA[look(e.id)]);
      if (M.affin(e.id)) { dur(ctx, [x + w - 14, y + h / 2 + 8, x + w - 8, y + h / 2 + 16, x + w - 20, y + h / 2 + 16]); ctx.fillStyle = '#8dffb0'; ctx.fill(); }
      const sortie = S.equipe.includes(e.id);
      if (!sortie && !M.enMission(e.id) && ombreVue() !== e.id) cadre(x, y, w, h, '#0b081490', null, 8); // au repos : dans l'ombre, sauf celle qu'on regarde
      if (M.enMission(e.id)) { cadre(x, y, w, h, '#0b0814b0', null, 8); txt('en mission', x + w / 2, y + h / 2, 14, '#ffe2a0', 'center', 800); }
      if (o.corrompue) medaille(ctx, x + 11, y + h - 11, leg ? 12 : 10);
      if (S.reglages.symboles) { const sx = x + (o.corrompue ? 32 : 11); rond(ctx, sx, y + h - 11, 9); ctx.fillStyle = '#0b0814d0'; ctx.fill(); icone(ctx, e.el, sx, y + h - 11, 14, ELEMENTS[e.el].coul); }
      if (sortie) { // cadre clair et pastille cochée
        cadre(x + 1, y + 1, w - 2, h - 2, null, PAL.accent, 8, 3.6);
        rond(ctx, x + 10, y + 10, 8); ctx.fillStyle = PAL.accent; ctx.fill();
        ligne(ctx, '#06222b', 2.4, x + 6.5, y + 10, x + 9.2, y + 13, x + 14, y + 7);
      }
    }
    if (o && place.libres > 0 && auRepos(e.id)) { ctx.globalAlpha = 0.45 + 0.45 * Math.sin(anim.t * 4); cadre(x - 1, y - 1, w + 2, h + 2, null, '#8dffb0', 8, 3); ctx.globalAlpha = 1; } // à sortir
    if (S.favoris.includes(e.id)) icone(ctx, 'coeur', x + w - 11, y + 10, 14, '#ff5f9a');
    if (estNeuf(`o:${e.id}`)) marqueNeuf(x + 2, y + h - 16);
    if (ombreVue() === e.id) cadre(x - 2, y - 2, w + 4, h + 4, null, '#ffffff', 9, 2.4);
  } else if (q.genre === 'tenue') {
    const ok = S.tenues.includes(q.i);
    const on = (game.garde ? S.bonus : S.tenue) === q.i;
    cadre(x, y, w, h, CARTE, on ? PAL.fg : ok ? COUL_RANG[q.i] : PAL.muted, 10, on ? 2.8 : 1.5);
    ctx.drawImage(vueTenue(q.i, ok), 0, 0, 250, 166, x, y + 1, 125, 83);
    if (on) { rond(ctx, x + w - 21, y + 20, 7); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke(); ligne(ctx, '#ffffff', 3.5, x + w - 16, y + 25, x + w - 9, y + 32); }
    if (estNeuf(`t:${q.i}`)) marqueNeuf(x + 5, y + 6);
    const d = ecart.t[q.i];
    if (ok && q.i === S.bonus) { cadre(x + 5, y + 63, 50, 18, '#2f8f5b', '#8dffb0', 5, 1.2); txt('Bonus', x + 30, y + 73, 13, '#ffffff', 'center', 800, 44); }
    if (ok && game.garde && !on && Math.abs(d) >= 0.005) {
      const s = signe(d);
      cadre(x + w - 65, y + 5, 60, 23, '#0b0814e0', null, 6);
      pointe(x + w - 55, y + 16, d > 0, 5);
      txt(s, x + w - 9, y + 17, 15, d > 0 ? VERT : ROUGE, 'right', 900, 42);
    }
    ctx.fillStyle = '#0c0a1ed0';
    ctx.fillRect(x + 2, y + 81, w - 4, h - 84);
    txt(ok ? TENUES[q.i].nom : `Arme de rang ${RANGS[q.i]}`, x + w / 2, y + 91, 14, ok ? PAL.fg : DOUX, 'center', 800, w - 8);
    txt(ok ? texteBonus(q.i) : 'à trouver', x + w / 2, y + 105, 13, ok ? (game.garde ? '#8dffb0' : melange(COUL_RANG[q.i], PAL.fg, 0.1)) : DOUX, 'center', game.garde ? 800 : 600, w - 8);
  } else if (q.genre === 'leve' || q.genre === 'absorbe') {
    const l = q.genre === 'leve';
    const mute = l && q.a.corrompu && !S.ombres[q.a.id]?.corrompue; // corrompre ou lever une ombre corrompue
    const c = l ? (S.ombres[q.a.id] && !mute ? '#c9781a' : '#7a3dff') : melange(PAL.accent, '#0b2a40', 0.35); // or : nourrir, violet : capturer
    halo(ctx, x + w / 2, y + h / 2, 170, c, 0.4);
    cadre(x, y, w, h, melange(c, '#0b0814', 0.35), mute ? CORROMPU.vif : melange(c, '#ffffff', 0.45), 16, mute ? 3.6 : 2.4);
    if (mute) medaille(ctx, x + w - 8, y + 6, 17);
    if (l) {
      const o = S.ombres[q.a.id];
      if (o && mute) {
        txt('Dorer le tien', x + w / 2, y + 30, 23, '#ffffff', 'center', 900);
        txt('Plus forte, pour toujours', x + w / 2, y + 60, 18, CORROMPU.clair, 'center', 800);
        txt('Dégâts ×1,5', x + w / 2, y + 96, 27, '#ffffff', 'center', 900);
        txt(`Son bonus ${DONS[ESP[q.a.id].don[0]].toLowerCase()} ×1,25`, x + w / 2, y + 126, 17, '#ffffff', 'center', 700);
        txt(`Niv. ${o.niv}, et continue de monter`, x + w / 2, y + 152, 16, '#ffffffd0', 'center', 600, w - 20);
        return;
      }
      if (o) {
        const gain = M.xpRepas(q.a);
        const apres = M.niveauApres(q.a.id, gain);
        txt('Nourrir la tienne', x + w / 2, y + 30, 23, '#ffffff', 'center', 900);
        txt(`+${court(gain)} XP, sans risque`, x + w / 2, y + 60, 18, '#ffe2ad', 'center', 800);
        txt(apres > o.niv ? `Niv. ${o.niv} → ${apres}` : `Niv. ${o.niv}`, x + w / 2, y + 94, 26, '#ffffff', 'center', 900);
        jauge(x + 30, y + 116, w - 60, 8, apres > o.niv ? 1 : (o.xp + gain) / M.xpOmbreMax(o.niv), '#ffe2ad', '#ffffff30');
        jauge(x + 30, y + 116, w - 60, 8, o.xp / M.xpOmbreMax(o.niv), PAL.secondary, '#00000000');
        txt(paliers(apres) > paliers(o.niv) ? `Devient ${titre(apres)} !` : M.forme(q.a.id, apres) > M.forme(q.a.id) ? `Devient ${nomEvolue(q.a.id, M.forme(q.a.id, apres))} !` : evolution(q.a.id, apres), x + w / 2, y + 146, 16, '#ffffffd0', 'center', 600);
        return;
      }
      txt('L’apprivoiser', x + w / 2, y + 30, 23, '#ffffff', 'center', 900);
      txt(`${pct(M.chance(q.a))} de chance`, x + w / 2, y + 62, 20, '#d9c2ff', 'center', 800);
      txt(mute ? 'Lignée d’or : dégâts ×1,5' : 'Elle combat avec toi', x + w / 2, y + 90, 16, '#ffffffd0', 'center', 600);
      const [k, v] = ESP[q.a.id].don;
      txt(`${DONS[k]} +${pct(v)} dans l’équipe`, x + w / 2, y + 112, 16, '#ffffffd0', 'center', 600);
      for (let i = 0; i < REGLES.essais; i++) { const cx = x + w / 2 - 28 + i * 28; dur(ctx, [cx, y + 136, cx + 9, y + 147, cx, y + 158, cx - 9, y + 147]); ctx.fillStyle = i < q.a.essais ? '#d9a8ff' : '#ffffff30'; ctx.fill(); }
    } else {
      txt('Libérer', x + w / 2, y + 30, 23, '#ffffff', 'center', 900);
      txt(`+${M.gainEssence(q.a)} essence`, x + w / 2, y + 62, 20, '#b8f4ff', 'center', 800);
      txt(`Attaque +${pct(M.gainEssence(q.a) * REGLES.essencePas)}`, x + w / 2, y + 90, 16, '#ffffffd0', 'center', 600);
      txt('pour toujours, sans risque', x + w / 2, y + 112, 16, '#ffffffd0', 'center', 600);
    }
  }
}

export function panneau() {
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, HAUT - 10, W, H - HAUT + 10);
  ctx.fillStyle = PAL.primary;
  ctx.fillRect(0, HAUT - 11, W, 2.5);
  if (R.siege) { bataille.panneau(); boutonsDessus(); return; }
  if (R.donjon) { descente.panneau(); boutonsDessus(); return; }
  if (aRepondre()) {
    const T2 = {
      rouge: ['Un portail fêlé', 'Des monstres bien plus forts jusqu’au bout de ce portail.', 'Or ×2,5, XP des compagnons ×2, une arme et 3 essences au boss.', 'Si tu tombes, il se referme et tu ne perds rien.'],
      coffre: ['Un coffre abandonné', 'Le plus souvent, il déborde d’or.', 'Mais une fois sur trois, c’est une Mimique…', 'Bats-la et elle laisse de l’or et une étoile.'],
      rival: [`Ton rival${S.rivaux ? ` · tu mènes ${S.rivaux} à 0` : ''}`, 'Il veut un duel, sans tes compagnons.', 'Gagne : 1 éclat et une étoile d’arme.', 'Perds : il s’en va, rien de plus.'],
      marchand: ['Le marchand des limbes', 'Un seul achat, puis il disparaît.'],
    }[R.rencontre.type];
    txt(T2[0], W / 2, 596, 32, PAL.fg, 'center', 900);
    T2.slice(1).forEach((l, i) => txt(l, W / 2, 636 + i * 36, 19, i === 1 ? PAL.secondary : DOUX, 'center', 600));
  } else if (aChoisir()) {
    const deja = !!S.ombres[R.choix.id];
    const co = R.choix.corrompu;
    txt(co ? (deja && S.ombres[R.choix.id].corrompue ? 'Tu l’as déjà, et de la lignée d’or' : 'Une lignée d’or !') : deja ? 'Tu as déjà ce compagnon' : 'Il veut te suivre', W / 2, 584, 18, co ? CORROMPU.clair : deja ? PAL.secondary : '#c59aff', 'center', 800);
    txt(ESP[R.choix.id].nom, W / 2, 616, 34, PAL.fg, 'center', 900);
    const v = avisAme();
    if (v) txt(v.texte, W / 2, 648, 18, v.coul ?? DOUX, 'center', v.coul ? 800 : 600, 500);
  } else {
    jauge(16, 572, 352, 14, R.vie / M.vieMax(), R.vie / M.vieMax() < 0.3 ? PAL.danger : '#46d08a', PAL.muted);
    txt(`${court(R.vie)} / ${court(M.vieMax())}`, 22, 600, 16, DOUX, 'left', 700);
    txt(`Puissance ${court(M.puissance())}`, 366, 600, 18, PAL.fg, 'right', 900);
    if (game.onglet === 0) {
      txt(`Essence ${S.essence}  ·  attaque +${pct(S.essence * REGLES.essencePas)}`, 16, 634, 16, melange(PAL.accent, PAL.fg, 0.2), 'left', 700, S.record > 1 ? 266 : 346);
    } else if (game.onglet === 1) {
      const a = ARME[game.arme];
      const w = S.armes[a.id];
      cadre(14, 762, 512, 122, CARTE, COUL_RANG[a.rang], 12);
      txt(a.nom, 30, 786, 25, PAL.fg, 'left', 900);
      txt(`Rang ${RANGS[a.rang]}  ·  ${w.et > 4 ? `${w.et} ★` : '★'.repeat(w.et)}`, 510, 786, 18, COUL_RANG[a.rang], 'right', 800);
      if (S.arme === a.id) txt(`Technique : ${TECHNIQUES[a.id]}`, 30, 812, 17, '#d9c8ff', 'left', 800);
      else {
        const d = M.multArme(a.id) / M.multArme(S.arme) - 1;
        pointe(37, 811, d >= 0, 6);
        txt(M.reserve() === a.id ? `En réserve  ·  si tu l’équipes : attaque ${signe(d)}` : `Si tu l’équipes : attaque ${signe(d)}`, 50, 812, 17, d >= 0 ? VERT : ROUGE, 'left', 800);
      }
      txt(`Attaque ×${court(M.multArme(a.id))}`, 30, 837, 21, PAL.fg, 'left', 800);
      txt(`Forge ${w.niv}${S.reglages.achats.arme && S.arme === a.id ? ' · auto' : ''}  ·  ${w.et >= ETOILES_EVEIL ? 'Éveillée' : `Éveil à ${ETOILES_EVEIL} ★`}`, 30, 860, 17, S.reglages.achats.arme && S.arme === a.id ? '#8dffb0' : DOUX, 'left', 600);
    } else if (game.onglet === 2) {
      const id = ombreVue();
      cadre(14, 780, 512, 104, CARTE, id ? RARETES[ESP[id].rar].coul : PAL.muted, 12, 2.2);
      if (!id) txt('Bats un gardien pour avoir ton premier compagnon', W / 2, 832, 18, DOUX, 'center', 600);
      else {
        const e = ESP[id];
        const o = S.ombres[id];
        const f = M.forme(id);
        txt(nomDe(id), 28, 800, 22, PAL.fg, 'left', 900);
        txt(`${nomForme(id)} · niv. ${o.niv}`, 512, 800, 18, melange(AURA[look(id)], PAL.fg, 0.35), 'right', 800);
        txt(RARETES[e.rar].nom, 28, 819, 15, melange(RARETES[e.rar].coul, '#ffffff', 0.2), 'left', 800);
        if (S.reglages.symboles) icone(ctx, e.el, 113, 818, 15, ELEMENTS[e.el].coul);
        txt(ELEMENTS[e.el].nom, S.reglages.symboles ? 125 : 106, 819, 15, ELEMENTS[e.el].coul, 'left', 800);
        jauge(158, 815, 140, 6, o.xp / M.xpOmbreMax(o.niv), AURA[look(id)], PAL.muted);
        txt(e.pouvoir ? e.pouvoir[0] : evolution(id, o.niv), 512, 818, 14, e.pouvoir ? '#ffd24a' : DOUX, 'right', e.pouvoir ? 800 : 600);
        [[M.affin(id) ? `Attaque ×${M.affinite().toFixed(1).replace('.', ',')}` : 'Attaque', court(M.degatOmbre(id))], ['Coups/s', e.vit.toFixed(2).replace('.', ',')], ['Critique', pct(e.crit)], [`Bonus ${DONS[e.don[0]].toLowerCase()}`, `+${pct(M.donOmbre(id))}`]].forEach(([n, v], i) => {
          txt(n, 28 + i * 90, 841, 14, i === 0 && M.affin(id) ? '#8dffb0' : i === 3 ? melange(PAL.secondary, PAL.fg, 0.2) : DOUX, 'left', 600);
          txt(v, 28 + i * 90, 864, 20, i === 3 ? PAL.secondary : PAL.fg, 'left', 900);
        });
      }
    }
  }
  for (const q of boutons) {
    if (q.genre === 'rien' || game.eveil || game.ecran) continue;
    if (q.nom) {
      cadre(14, q.y - 4, 512, 56, CARTE, null, 10);
      txt(q.nom, 28, q.y + 14, 21, PAL.fg, 'left', 800);
      txt(S.reglages.achats[q.k] ? `${q.effet} · auto` : q.effet, 28, q.y + 36, 15, S.reglages.achats[q.k] ? '#8dffb0' : DOUX, 'left', 600);
      txt(valeur(q.k), 356, q.y + 14, 23, PAL.fg, 'right', 900);
      txt(`niv. ${S[q.k]}`, 356, q.y + 36, 15, DOUX, 'right', 600);
    }
    bouton(q);
  }
  const c = game.clavier && boutons.find((q) => q.id === game.curseur);
  if (c && c.genre !== 'rien') cadre(c.x - 4, c.y - 4, c.w + 8, c.h + 8, null, PAL.fg, 12, 3);
}
