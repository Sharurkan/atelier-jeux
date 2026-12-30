// Ce qui se passe à l’écran quand la partie annonce quelque chose (EMET), et les fenêtres du Système.
import { sfx, juice, tone, clamp, fx2d, fxRng } from '@kit/index.js';
import { DUREE_RANG } from './vitrines.js';
import { halo, ligne, TAU } from './trait.js';
import { PIED, typeDe } from './combat.js';
import { marque, ENTREES, dureeMort, photographie } from './theatre.js';
import { ARME, court, titre, TUNING as REGLES, FORMES } from './logique.js';
import { TENUES, ESP, COUL_RANG, PALIERS_EVEIL } from './donnees.js';
import { SOL } from './decor.js';
import { dessineMonstre } from './monstres.js';
import { tranches, anim, S, game, M, R, ctx, W, solX, ex, sauver, PAL, ey, chiffreCoup, coulArme, TUNING, arret, texte, chiffres } from './etat.js';
import { BLEU } from './reglages.js';
import { ouvreEcran, propose, couvre } from './navigation.js';
import { revenu } from './suivi.js';
import { presente, traverse, evolutions, allure } from './action.js';
import { serie } from './commandes.js';
import { largeurTexte, txt, echelle } from './outils.js';
import { tour, AURA, look, places, hautO } from './scene.js';
import { NOM_COURT } from './panneau.js';
import { duree } from './ecrans-lieux.js';
import { CORROMPU } from './formes.js';
import { plaie, effacePlaies } from './marques.js';
import { ETOILES_EVEIL } from './auras.js';

function tranche(x, y, coul, angle, taille, dur0 = 0.26) {
  if (tranches.length > 14) tranches.shift();
  tranches.push({ x, y, coul, angle, taille, t: 0, dur: dur0 });
}
// Fenêtres du Système : ce que le jeu t'offre. Elles attendent leur tour, une à la fois, sans jamais couvrir une annonce de combat.
export const fenetres = [];
export function systeme(texte, sous, coul = '#8fdcff', d = 2.3) {
  const deja = fenetres.find((f, i) => i && f.sous === sous && /\d/.test(texte) && f.texte.replace(/\d+/g, '') === texte.replace(/\d+/g, ''));
  if (deja) { deja.texte = texte; return; } // « Niveau 12 » remplace « Niveau 11 » qui attendait encore
  if (fenetres.length < 8) fenetres.push({ texte, sous, coul, t: 0, d });
}
// Le rang : il change quand la tenue est montrée et rangée, sans arrêter le combat.
export const rangVu = { nb: -1, r: 0 };
export function majRang(dt) {
  if (anim.rang && (anim.rang += dt) > DUREE_RANG) anim.rang = 0;
  if (anim.rang || rangVu.nb === S.tenues.length || game.tenue || (rangVu.nb >= 0 && (game.ecran || game.eveil || game.stats || game.absent || game.aide || game.annonce || game.bandeau || anim.rideau || M.occupe()))) return;
  const r = Math.max(...S.tenues);
  if (rangVu.nb >= 0 && r > rangVu.r) { anim.rang = 0.0001; anim.rangDe = rangVu.r; sfx.powerup(); juice.after?.(0.5, () => { sfx.explode(); if (!S.reglages.calme) juice.shake(5, 0.25); }); }
  rangVu.nb = S.tenues.length;
  rangVu.r = r;
}
/** Ce que les Éveils ont ouvert et qu'aucun écran ne montre tout seul : annoncé une fois. */
export function nouveautes() {
  for (const k of [2, 4, 5]) if (S.eveils >= k && S.dit < k) systeme(PALIERS_EVEIL[k][0], PALIERS_EVEIL[k][1], '#8ff0ff', 3.2);
  S.dit = Math.max(S.dit, S.eveils);
}
export function majSysteme(dt) {
  const f = fenetres[0];
  if (!f || anim.nomTech || (!f.t && (game.annonce || anim.rang || game.bandeau || game.parole || anim.rideau || anim.scene || anim.intro > 0 || R.piege || M.occupe() || tour()))) return;
  if (!f.t) tone({ type: 'sine', freq: 880, to: 1320, dur: 0.12, vol: 0.09 });
  f.t += dt * (fenetres.length > 2 ? 1.6 : 1); // s'il y a du monde, on se presse
  if (f.t > f.d) fenetres.shift();
}
export function dessineSysteme() {
  const f = fenetres[0];
  if (!f?.t || game.annonce || anim.nomTech) return; // le nom de la Technique passe devant, la fenêtre reprend ensuite
  const o = Math.min(1, f.t / 0.14) * clamp((f.d - f.t) / 0.16, 0, 1); // s'ouvre et se ferme comme un écran
  f.w ??= Math.max(300, Math.min(480, largeurTexte(f.texte, 27) + 60, 480), largeurTexte(f.sous, 16) + 60);
  const w = Math.min(490, f.w);
  ctx.save();
  ctx.translate(W / 2, 208);
  halo(ctx, 0, 0, w * 0.62, '#2f8fff', 0.4 * o, 80);
  ctx.scale(1, Math.max(0.03, o));
  ctx.fillStyle = '#071a3ce8'; ctx.fillRect(-w / 2, -44, w, 88);
  ctx.fillStyle = '#4fb8ff14'; for (let y = -40; y < 44; y += 6) ctx.fillRect(-w / 2, y, w, 2);
  ctx.lineWidth = 2; ctx.strokeStyle = '#6cc6ff'; ctx.strokeRect(-w / 2, -44, w, 88);
  ctx.lineWidth = 1; ctx.strokeStyle = '#6cc6ff70'; ctx.strokeRect(-w / 2 + 5, -39, w - 10, 78);
  for (const a of [-1, 1]) for (const z of [-1, 1]) ligne(ctx, '#d6f3ff', 4, a * (w / 2 - 14), z * 44, a * w / 2, z * 44), ligne(ctx, '#d6f3ff', 4, a * w / 2, z * 44, a * w / 2, z * 30);
  txt('SYSTÈME', 0, -27, 13, '#8fdcff', 'center', 800);
  const ecrit = (s, y, t, c, gras, t0) => { // le texte apparaît comme s'il se tapait
    const l = largeurTexte(s, t) + 6;
    const u = clamp((f.t - t0) * 620, 0, l);
    if (!u) return;
    ctx.save(); ctx.beginPath(); ctx.rect(-l / 2, y - t, u, t * 2); ctx.clip();
    txt(s, 0, y, t, c, 'center', gras, w - 24); ctx.restore();
    if (u < l) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-l / 2 + u, y - t * 0.4, 7, t * 0.8); }
  };
  ecrit(f.texte, 1, 27, '#ffffff', 900, 0.14);
  ecrit(f.sous, 27, 16, f.coul, 800, 0.32);
  ctx.restore();
}
export function annonce(texte, sous, coul, d = 1.8) { game.annonce = { texte, sous, coul, t: 0, d }; }

// Recul de l'ennemi selon qui frappe.
const POIDS = { bond: 0.35, charge: 0.6, feu: 0.45, souffle: 0.5, fil: 0.2, seisme: 0.85, spectre: 0.3 };
function poussiere(x, n, coul) {
  fx2d.burst({ x, y: PIED + 2, count: n, colors: [coul, '#8a80aa'], speed: [40, 190], angle: -Math.PI / 2, spread: 2.7, gravity: 60, size: [3, 8], life: [0.25, 0.6], drag: 4, shape: 'circle' });
}
function impactOmbre(type, x, y, coul, crit) {
  marque(type, solX(ex() - 20), coul, 74);
  const n = crit ? 1.5 : 1;
  if (type === 'bond') for (let i = -1; i < 2; i++) tranche(x + i * 13, y + i * 6, coul, 0.75, 0.5 * n, 0.24);
  else if (type === 'charge') { tranche(x, y, coul, -0.35, 1.05 * n); poussiere(ex() - 40, 6, coul); } else if (type === 'seisme') {
    poussiere(ex(), 16, '#cfc6ea');
    fx2d.burst({ x: ex(), y: PIED, count: 9, colors: [coul, '#2a2048'], speed: [160, 380], angle: -Math.PI / 2, spread: 1.5, gravity: 900, size: [3, 7], life: [0.4, 0.8] });
    juice.shake(0.2);
  } else if (type === 'feu' || type === 'souffle') fx2d.burst({ x, y, count: crit ? 22 : 13, colors: [coul, '#ffffff', coul], speed: [60, 340], gravity: -160, size: [2, 7], life: [0.25, 0.6], shape: 'circle' });
  else if (type === 'fil') fx2d.burst({ x, y, count: 8, colors: ['#ffffff', coul], speed: [60, 200], size: [1.5, 3] });
  else tranche(x, y, coul, 1.2, 0.85 * n);
}
export const EMET = {
  duelFin(res) { game.duelRes = res; ouvreEcran('duel'); sauver(); },
  siegeFin(res) { game.siegeRes = res; if (res) ouvreEcran('siege'); else { game.siegeRes = null; annonce('Retraite', 'TU NE PERDS RIEN', PAL.danger, 1.4); } sauver(); },
  frappe({ duree, combo }) {
    anim.coup = 0;
    anim.coupDur = duree;
    anim.combo = ARME[S.arme].forme === 'lance' ? 2 : combo;
    tone({ noise: true, freq: 3600, to: 900, dur: 0.09, vol: 0.06 });
  },
  ciel(k) {
    if (k !== 'orage') return;
    anim.eclair = S.reglages.calme ? 0 : 1;
    anim.nEclair++;
    juice.flash('#cfeaff', 0.35, 0.3);
    juice.shake(0.35);
    tone({ noise: true, freq: 1800, to: 60, dur: 0.6, vol: 0.2 });
  },
  degats({ n, crit, technique, ombre, tape, ciel, reserve }) {
    if (ciel) { // foudre ou braises : pas un coup du héros
      const c = ciel === 'orage' ? '#a9dcff' : '#ff9a5e';
      if (ciel === 'orage') anim.touche = 1;
      fx2d.burst({ x: ex(), y: ciel === 'orage' ? ey() : PIED - 30, count: ciel === 'orage' ? 26 : 7, colors: [c, '#ffffff'], speed: [60, ciel === 'orage' ? 420 : 130], angle: -Math.PI / 2, spread: ciel === 'orage' ? 6.3 : 1.2, gravity: ciel === 'orage' ? 0 : -120, size: [2, 5], life: [0.25, 0.7] });
      chiffreCoup(false, ex() + 54, ey() - 34, court(n), { color: c, size: ciel === 'orage' ? 24 : 15, life: 0.7 });
      return;
    }
    anim.touche = 1;
    const x = ex() + fxRng.range(-34, 34);
    const y = ey() + fxRng.range(-40, 10);
    if (reserve) { // l'autre arme : une croix nette, plus courte que la tienne
      const c = COUL_RANG[ARME[reserve].rang];
      for (let i = 0; i < 4; i++) tranche(ex() + (i > 1 ? 14 : -14), ey(), i % 2 ? '#ffffff' : c, i > 1 ? -0.8 : 0.8, i % 2 ? 1.1 : 1.6, 0.34);
      juice.shake(TUNING.secousse.technique * 0.6);
      sfx.hit();
      fx2d.burst({ x: ex(), y: ey(), count: 34, colors: [c, '#ffffff'], speed: [120, 480], size: [2, 6], life: [0.25, 0.7] });
      chiffreCoup(true, ex(), ey() - 60, court(n), { color: c, size: 40, life: 1 });
      return;
    }
    if (technique) {
      for (const a of [0.7, -0.7]) plaie(S.arme, coulArme(), anim.t, a, true);
      for (let i = 0; i < 6; i++) tranche(ex() + fxRng.range(-30, 30), ey() + fxRng.range(-40, 30), i % 2 ? '#ffffff' : coulArme(), fxRng.range(0, TAU), 1.7, 0.3 + i * 0.05);
      juice.shake(TUNING.secousse.technique);
      juice.flash(TENUES[S.tenue].aura ?? '#ffffff', 0.3, 0.55);
      arret(0.12);
      sfx.explode();
      fx2d.burst({ x: ex(), y: ey(), count: 70, colors: [coulArme(), '#ffffff', TENUES[S.tenue].aura ?? PAL.accent], speed: [120, 620], size: [2, 7], life: [0.3, 0.9] });
      chiffreCoup(true, ex(), ey() - 70, court(n), { color: '#ffffff', size: 54, life: 1.3 });
      return;
    }
    anim.recul = Math.min(1, anim.recul + (ombre === undefined ? (tape ? 0.12 : crit ? 0.9 : 0.5) : POIDS[typeDe(ESP[S.equipe[ombre]])]));
    if (ombre !== undefined) {
      impactOmbre(typeDe(ESP[S.equipe[ombre]]), x, y, AURA[look(S.equipe[ombre])], crit);
      // une colonne par ombre, pour que les chiffres ne s'empilent pas
      chiffreCoup(crit, ex() - 96 + (ombre % 3) * 84, ey() + 34 + (ombre > 2 ? 34 : 0), crit ? `${court(n)} !` : court(n), { color: crit ? '#ff9af0' : '#d3b4ff', size: crit ? 21 : 16, life: 0.65 });
      return;
    }
    if (tape) {
      tranche(x, y, '#ffffff', fxRng.range(0, TAU), 0.5, 0.18);
      chiffreCoup(false, x, y, court(n), { color: '#ffffff', size: 17, life: 0.5 });
      tone({ type: 'triangle', freq: 760, to: 420, dur: 0.05, vol: 0.09 });
      return;
    }
    plaie(S.arme, coulArme(), anim.t, [0.5, -0.5, 0][anim.combo], crit);
    tranche(ex() - 12, ey(), coulArme(), [0.5, -0.5, 0][anim.combo], crit ? 1.35 : 1);
    fx2d.burst({ x: ex() - 10, y: ey(), count: crit ? 22 : 9, colors: [coulArme(), '#ffffff'], speed: [90, crit ? 420 : 260], size: [1.5, crit ? 5 : 3.5] });
    chiffreCoup(crit, ex() + [-14, 46, 14][anim.combo], ey() - [18, 44, -6][anim.combo], crit ? `${court(n)} !` : court(n), { color: crit ? '#ffd84d' : '#ffffff', size: crit ? 36 : 24 });
    juice.shake(crit ? TUNING.secousse.crit : TUNING.secousse.coup);
    if (crit) { anim.fige = 0.07; arret(0.05); sfx.hit(); } else tone({ noise: true, freq: 1700, to: 220, dur: 0.1, vol: 0.16 });
  },
  coupOmbre(i) { anim.ombres[i] = 0; },
  blesse() {
    if (!anim.vole) anim.ennemi = 0;
    anim.vole = false;
    anim.blesse = 1;
    const gros = R.ennemi && TUNING.attaques[typeDe(ESP[R.ennemi.id])];
    juice.shake(TUNING.secousse.blesse * (gros ? (R.ennemi.boss ? 3 : 1.8) : 1));
    if (R.ennemi) { const f = ESP[R.ennemi.id]; marque(typeDe(f), solX(TUNING.herosX + 10), f.feu ?? f.oeil, R.ennemi.boss ? 105 : 72); }
    if (gros) tone({ noise: true, freq: 700, to: 70, dur: 0.28, vol: R.ennemi.boss ? 0.16 : 0.09 });
    fx2d.burst({ x: TUNING.herosX + 14, y: SOL - 110, count: 6, colors: [PAL.danger, '#ffffff'], speed: [60, 200] });
  },
  apparait(e) {
    if (game.piegeTest && e.boss) { e.max *= 1e6; e.vie = e.max * 0.58; e.pt = 99; }
    effacePlaies();
    const corps = ESP[e.id].corps;
    const connu = S.ombres[e.id] || S.portail < S.meilleur || S.portail > 30;
    anim.introD = connu ? TUNING.entreeCourte : TUNING.entree;
    anim.intro = e.boss && ENTREES[corps] ? anim.introD : 0; // un gardien soigne son arrivée
    anim.entree = anim.intro > 0 ? 0 : 1;
    anim.vieE = 1;
    anim.recul = 0;
    if (anim.mort?.chef) anim.mort = null; // un monstre ordinaire finit de se dissiper
    if (anim.intro <= 0) presente(e);
  },
  mort({ e, or }) {
    effacePlaies();
    revenu.gagne += or;
    if (e.boss) { anim.tombe = null; game.parole = null; }
    if ((e.boss || e.elite) && !e.special) anim.vu = S.portail; // le décor reste jusqu'à la traversée
    const f = ESP[e.id];
    anim.mort = { id: e.id, x: ex(), t: 0, chef: e.boss || e.elite, k: echelle(e), d: dureeMort(f.corps, e.boss || e.elite) };
    photographie(f.corps, f.feu ?? f.oeil, (c) => dessineMonstre(c, f, { t: 0.5, a: 0, pose: 0, flash: 0.12, echelle: anim.mort.k }));
    if (f.corps === 'dragon') juice.after(anim.mort.d * 0.38, () => { juice.shake(e.boss ? 1 : 0.5); tone({ noise: true, freq: 260, to: 45, dur: 0.6, vol: 0.22 }); }); // il s'écrase
    else if (f.corps === 'golem' || f.corps === 'chevalier') juice.after(anim.mort.d * 0.36, () => { juice.shake(e.boss ? 0.8 : 0.35); tone({ noise: true, freq: f.corps === 'golem' ? 380 : 2400, to: f.corps === 'golem' ? 60 : 500, dur: 0.45, vol: 0.16 }); }); // les morceaux tombent
    juice.shake(TUNING.secousse.mort);
    const gros = e.boss || e.elite;
    fx2d.burst({ x: ex(), y: ey(), count: gros ? 40 : 14, colors: [...ESP[e.id].p, '#ffffff'], speed: [80, 360], size: [2, 6] });
    juice.after(0.3, () => { // il touche le sol et part en fumée noire
      poussiere(ex() + 10, gros ? 26 : 12, '#cfc6ea');
      fx2d.burst({ x: ex() + 10, y: PIED - 40, count: gros ? 26 : 12, colors: ['#8d5af0', '#c59aff'], speed: [20, 110], gravity: -210, size: [1.5, 3.5], life: [0.5, 1.1] });
    });
    fx2d.burst({ x: ex(), y: ey(), count: 8, colors: ['#ffc65c', '#fff0b8'], speed: [120, 280], gravity: 700, size: [3, 5], life: [0.6, 0.9], shape: 'circle' });
    texte(ex(), ey() + 34, `+${court(or)}`, { color: '#ffc65c', size: 22 });
    juice.punch(anim.orPop, 's', 0.2);
    tone({ type: 'square', freq: 988, to: 1319, dur: 0.1, vol: 0.07 });
  },
  niveau(n) {
    systeme(`Niveau ${n}`, 'PUISSANCE +2 %', PAL.accent, 1.7);
    sfx.powerup();
    fx2d.burst({ x: TUNING.herosX, y: SOL - 60, count: 34, colors: [PAL.accent, '#ffffff'], speed: [80, 330], angle: -Math.PI / 2, spread: 1.4, life: [0.5, 1.1] });
  },
  portail(p) {
    sauver();
    if (anim.scene) anim.apres = p; else traverse(p);
  },
  chasse(de) { anim.vu = de; anim.saut = true; anim.apres = 0; anim.scene = null; sauver(); traverse(S.portail); },
  chasseFin(de) { anim.vu = de; anim.saut = true; EMET.portail(S.portail); },
  arrive(p) {
    if (S.chasse) return annonce(ESP[S.chasse.id].nom, `EN CHASSE  ·  PORTAIL ${p}`, PAL.secondary, 2.2);
    const m = M.malediction();
    if (m && p % 30 === 1) { annonce(m.nom, `CAUCHEMAR ${M.cycle()}`, m.coul, 3); juice.flash('#ff1f45', 0.4, 0.8); juice.shake(0.7); tone({ type: 'sawtooth', freq: 120, to: 36, dur: 1.4, vol: 0.26 }); } else annonce(`Portail ${p}`, M.monde().nom.toUpperCase(), PAL.primary, 1.8);
    const ciel = M.meteo();
    if (ciel && !(m && p % 30 === 1)) { annonce(ciel.nom, `PORTAIL ${p}  ·  ${ciel.aide.toUpperCase()}`, ciel.coul, 2.8); tone({ type: 'sine', freq: 180, to: 320, dur: 0.9, vol: 0.14 }); }
    if (M.siegeOuvert() && p % 10 === 1) systeme('Siège en vue !', 'TOUTE TON ARMÉE EST ATTENDUE', PAL.secondary);
  },
  arme({ id, mieux }) { game.arme = id; game.bandeau = { id, mieux, t: 0 }; sfx.powerup(); },
  etoile(id) {
    if (S.armes[id].et === ETOILES_EVEIL) { annonce(ARME[id].nom, 'S’ÉVEILLE : SON ŒIL S’OUVRE', ARME[id].lueur ?? '#dfe8ff', 2.6); sfx.powerup(); return; }
    texte(270, 165, `${ARME[id].nom} : +1 étoile`, { color: COUL_RANG[ARME[id].rang], size: 22, life: 1.6 }); sfx.coin();
  },
  tenue(i) { game.tenue = { i, t: 0 }; },
  choix() { tone({ type: 'sine', freq: 140, to: 210, dur: 0.9, vol: 0.25 }); },
  ombreNiveau({ id, niv }) {
    const i = S.equipe.indexOf(id);
    if (i < 0) return;
    const { x, y } = places[i];
    texte(x, SOL + y - Math.min(380, hautO(i)) - 12, `Niv. ${niv}`, { color: '#c59aff', size: 17, life: 1.1 });
    fx2d.burst({ x, y: SOL + y - 30, count: 10, colors: ['#c59aff', '#ffffff'], speed: [40, 160], life: [0.3, 0.7] });
  },
  palier({ id }) {
    const n = S.ombres[id].niv;
    const c = AURA[look(id)];
    annonce(ESP[id].nom, `${titre(n).toUpperCase()}  ·  +${REGLES.palier.niveaux} NIVEAUX, DÉGÂTS ×${String(REGLES.palier.force).replace('.', ',')}`, c, 2.6);
    juice.flash(c, 0.4, 0.6);
    sfx.powerup();
    sauver();
  },
  evolue({ id, forme }) {
    if (!(R.siege || R.duel || R.donjon || tour())) { evolutions.push({ id, forme, corrompue: !!S.ombres[id].corrompue }); return; } // une scène, dès que le combat souffle
    const c = AURA[forme];
    annonce(ESP[id].nom, `ÉVOLUTION : ${FORMES[forme].toUpperCase()}`, c, 2.4);
    juice.shake(0.7);
    juice.flash(c, 0.35, 0.5);
    const i = S.equipe.indexOf(id);
    const x = i < 0 ? TUNING.herosX : places[i].x;
    const y = i < 0 ? -60 : places[i].y - hautO(i) * 0.4;
    fx2d.burst({ x, y: SOL + y - 30, count: 70, colors: [c, '#ffffff', '#7a3dff'], speed: [60, 420], life: [0.5, 1.3], size: [2, 7] });
    sfx.powerup();
    tone({ type: 'sawtooth', freq: 80, to: 320, dur: 0.9, vol: 0.2 });
  },
  nourrit({ id, n }) {
    anim.mort = null;
    texte(270, 330, `${ESP[id].nom} : +${court(n)} XP`, { color: '#c59aff', size: 26, life: 1.6 });
    fx2d.burst({ x: ex(), y: SOL - 50, count: 50, colors: ['#7a3dff', '#c59aff', '#ffffff'], speed: [60, 340], life: [0.5, 1.1] });
    juice.flash('#7a3dff', 0.25, 0.35);
    sfx.powerup();
  },
  leve({ id, corrompu }) {
    chiffres.vide(); // « Elle résiste… » ne traîne pas sur la nouvelle ombre
    anim.scene = { id, corrompu, t: 0, v: allure(ESP[id].boss ? `leve:${id}${corrompu ? '!' : ''}` : corrompu ? 'corrompu' : 'leve') };
    anim.mort = null;
    game.ombre = id;
  },
  rate(n) {
    juice.shake(0.4);
    texte(ex(), SOL - 130, n ? 'Elle résiste…' : 'L’ombre s’échappe', { color: PAL.danger, size: 28, life: 1.2 });
    fx2d.burst({ x: ex(), y: SOL - 40, count: 24, colors: ['#4a2a90', '#ffffff'], speed: [60, 260] });
    tone({ type: 'sawtooth', freq: 240, to: 90, dur: 0.35, vol: 0.18 });
  },
  absorbe({ g }) {
    anim.mort = null;
    fx2d.burst({ x: TUNING.herosX, y: SOL - 110, count: 50, colors: [PAL.accent, '#ffffff', PAL.primary], speed: [40, 320], life: [0.5, 1] });
    texte(TUNING.herosX, SOL - 240, `+${g} essence`, { color: '#8ff0ff', size: 30, life: 1.5 });
    juice.flash(PAL.accent, 0.3, 0.35);
    sfx.powerup();
  },
  range() { anim.mort = null; sfx.click(); },
  piege(g) {
    annonce(g.nom, (R.ennemi ? ESP[R.ennemi.id].nom : g.aide).toUpperCase(), PAL.danger, 1.5); // la consigne est déjà dans le cadre du haut
    juice.shake(0.5);
    tone({ type: 'sawtooth', freq: 180, to: 70, dur: 0.5, vol: 0.2 });
  },
  finPiege({ gagne }) {
    if (!gagne) return;
    texte(270, 300, 'Bien joué !', { color: '#8dffb0', size: 32, life: 1.1 });
    fx2d.burst({ x: ex(), y: ey(), count: 44, colors: ['#8dffb0', '#ffffff', PAL.accent], speed: [80, 420], life: [0.4, 0.9] });
    juice.shake(0.4);
    sfx.powerup();
  },
  explosion() {
    juice.shake(1);
    juice.flash('#ff7a3a', 0.5, 0.5);
    fx2d.burst({ x: 270, y: SOL - 90, count: 90, colors: ['#ff7a3a', '#ffe27a', '#ffffff'], speed: [80, 620], size: [3, 9], life: [0.4, 1.1] });
    sfx.explode();
  },
  coupVole(i) { anim.ombres[i] = 0; anim.vole = true; tranche(TUNING.herosX, SOL - 120, '#ff5a6e', 0.4, 0.8); },
  rencontre(q) {
    ESP.rival.tenue = S.tenue === 5 ? 3 : 5;
    annonce({ rouge: 'Portail rouge', coffre: 'Un coffre…', marchand: 'Le marchand', rival: 'Ton rival' }[q.type], 'RENCONTRE', { rouge: PAL.danger, coffre: PAL.secondary, marchand: PAL.accent, rival: '#ff5a6e' }[q.type], 1.5);
    tone({ type: 'sine', freq: 330, to: 660, dur: 0.5, vol: 0.2 });
  },
  passe() { sfx.click(); },
  rouge() { annonce('Portail rouge', 'MONSTRES PLUS FORTS, BUTIN ×2,5', PAL.danger, 1.8); juice.flash(PAL.danger, 0.4, 0.5); juice.shake(0.6); tone({ type: 'sawtooth', freq: 110, to: 40, dur: 0.9, vol: 0.25 }); },
  rougeFerme() { annonce('Il se referme', 'TU CONTINUES PAR LE PORTAIL NORMAL', PAL.danger, 1.8); sfx.lose(); juice.shake(0.5); },
  surprise({ type, or, essence }) {
    const t = { mimique: ['Mimique vaincue', `+${court(or ?? 0)} OR ET UNE ÉTOILE`], coffre: ['Trésor !', `+${court(or ?? 0)} OR`], rival: ['Rival battu', '+1 ÉCLAT ET UNE ÉTOILE'], rouge: ['Portail rouge conquis', `ARME EN PLUS, +${essence} ESSENCE`] }[type];
    annonce(t[0], t[1], PAL.secondary, 2);
    if (type === 'coffre') { // il s'ouvre et déborde pendant que le héros repart : rien n'est rallongé
      anim.tresor = { t: 0, x: solX(ex()) };
      tone({ noise: true, freq: 500, to: 160, dur: 0.16, vol: 0.16 });
      for (let i = 0; i < 3; i++) juice.after(0.12 + i * 0.14, () => sfx.coin());
      juice.after(0.12, () => sfx.powerup());
      return;
    }
    fx2d.burst({ x: ex(), y: ey(), count: 70, colors: ['#ffc65c', '#fff0b8', '#ffffff'], speed: [120, 520], gravity: 600, size: [3, 7], life: [0.6, 1.3], shape: 'circle' });
    sfx.powerup();
  },
  achat(x) { texte(270, 165, x.k === 'ame' ? `Âme : ${ESP[x.id].nom}` : x.k === 'etoile' ? `${ARME[S.arme].nom} : +1 étoile` : `+${x.n} essence`, { color: '#ffe2a0', size: 26, life: 1.6 }); sfx.coin(); },
  enregistre(i) { game.note = { s: `Équipe ${i + 1} enregistrée`, t: 0 }; sfx.powerup(); },
  part() { game.butin = null; sfx.powerup(); sauver(); },
  rappel() { sfx.click(); sauver(); },
  rentre({ l, or, benir, ames, niveaux }) {
    const montent = niveaux.filter((q) => q.a > q.de);
    const plus = montent.length ? `${NOM_COURT[montent[0].id] ?? ESP[montent[0].id].nom} niv. ${montent[0].de} → ${montent[0].a}${montent.length > 1 ? `, et ${montent.length - 1} autre${montent.length > 2 ? 's' : ''}` : ''}` : '';
    game.butin = { l, s: [or ? `+${court(or)} or` : benir ? `Ombres +25 % pendant ${duree(S.benie)}` : ames.map((id) => `Âme : ${ESP[id].nom}`).join(', '), plus].filter(Boolean).join('  ·  ') };
    if (benir) systeme('Bénédiction', 'TES OMBRES FRAPPENT 25 % PLUS FORT', '#5fe3ff', 2.6);
    if (game.plan) propose(l); // prêtes à repartir
    sfx.powerup();
    sauver();
  },
  tourGagne(g) { game.tourFin = { ...g, gagne: true, t: 0 }; sfx.powerup(); juice.shake(0.6); sauver(); },
  corrompt(id) {
    anim.leve = { id, t: 0 };
    anim.mort = null;
    game.ombre = id;
    annonce(ESP[id].nom, 'OMBRE CORROMPUE : DÉGÂTS ×1,5', CORROMPU.vif, 2.4);
    juice.shake(0.8);
    juice.flash(CORROMPU.vif, 0.3, 0.5);
    fx2d.burst({ x: ex(), y: SOL - 40, count: 80, colors: [CORROMPU.vif, CORROMPU.clair, '#6a3a08'], angle: -Math.PI / 2, speed: [60, 460], life: [0.5, 1.4], size: [2, 7] });
    sfx.powerup();
    tone({ type: 'sawtooth', freq: 70, to: 210, dur: 1, vol: 0.22 });
  },
  rateCoup() { texte(ex() - 20, ey() - 30, 'Raté', { color: '#9aa0c8', size: 22, life: 0.7 }); tone({ noise: true, freq: 900, to: 300, dur: 0.07, vol: 0.06 }); },
  foudre(i) {
    juice.flash('#bfe6ff', 0.35, 0.25);
    const { x, y } = places[i];
    fx2d.burst({ x, y: SOL + y - 50, count: 30, colors: ['#8fd8ff', '#ffffff'], speed: [60, 340], life: [0.3, 0.8] });
    texte(x, SOL + y - 130, 'Foudroyée', { color: '#bfe6ff', size: 19, life: 1.1 });
    tone({ noise: true, freq: 2600, to: 120, dur: 0.4, vol: 0.16 });
  },
  repli(d) { if (!d?.special && R.ennemi?.boss) anim.tombe = R.ennemi.id; game.parole = null; if (d?.special === 'tour') { game.tourFin = { n: tour().etage, gagne: false, temps: tour().temps <= 0, t: 0 }; annonce('Étage perdu', 'TU NE PERDS RIEN', PAL.danger, 1.5); sfx.lose(); return; } if (d?.special) { annonce(d.special === 'rival' ? 'Il s’en va' : 'Elle s’échappe', 'TU NE PERDS RIEN', PAL.danger, 1.7); sfx.lose(); return; } if (S.equipe.length) anim.rideau = 0.001; // elles le ramènent
    annonce(S.equipe.length ? 'Tes ombres te ramènent' : 'Repli !', 'DEVIENS PLUS FORT ET REVIENS', S.equipe.length ? '#b98cff' : PAL.danger, 1.7); sfx.lose(); juice.shake(0.6); juice.flash(PAL.danger, 0.3, 0.4); },
  ameliore() {
    const vif = serie.n > 2 && serie.pas < 0.1; // achats en rafale : un son sur quelques-uns, de plus en plus aigu, et moins d'étincelles
    if (vif) { if (anim.t - (anim.sonSerie ?? 0) > 0.09 || anim.t < anim.sonSerie) { anim.sonSerie = anim.t; tone({ type: 'triangle', freq: 420 + Math.min(500, serie.n * 6), to: 620 + Math.min(700, serie.n * 8), dur: 0.07, vol: 0.09 }); fx2d.burst({ x: TUNING.herosX, y: SOL - 20, count: 8, colors: [PAL.secondary, '#ffffff'], speed: [80, 300], angle: -Math.PI / 2, spread: 0.9 }); } return; }
    sfx.select();
    fx2d.burst({ x: TUNING.herosX, y: SOL - 20, count: 14, colors: [PAL.secondary, '#ffffff'], speed: [80, 260], angle: -Math.PI / 2, spread: 0.9 });
  },
  equipe() { sfx.select(); fx2d.burst({ x: TUNING.herosX, y: SOL - 110, count: 18, colors: [coulArme(), '#ffffff'], speed: [60, 220] }); },
  refus() { tone({ type: 'square', freq: 160, to: 110, dur: 0.09, vol: 0.12 }); },
  technique() { anim.nomTech = 0.0001; anim.nomArme = null; },
  reserve(id) { anim.nomTech = 0.0001; anim.nomArme = id; },
  astre(e) { let n = 0; for (let i = 0; i < 6; i++) n += (e >> i) & 1; systeme('Une étoile s’allume', `Constellation : ${n} / 6`, '#8ff0ff'); },
  constellation(n) { systeme('Constellation complète !', `Attaque, vie et or : +${Math.round(n * REGLES.constellation.pas * 100)} % pour toujours`, '#8ff0ff', 3); sfx.powerup(); },
  redistribue() { game.redis = false; sfx.powerup(); juice.flash('#8ff0ff', 0.25, 0.35); sauver(); },
  eveilPret() { systeme('L’Éveil', 'NOUVEAU POUVOIR DÉBLOQUÉ', PAL.secondary, 2.8); sfx.powerup(); },
  cicatrice(k) { systeme('Il se souvient de toi', `Encore blessé de ta dernière vie : −${Math.round(k * 100)} %`, '#ff9db0'); },
  plan(n) {
    systeme('Plan de talents', n > 1 ? `${n} talents appris` : 'Un talent appris', '#8ff0ff');
    tone({ type: 'triangle', freq: 330, to: 990, dur: 0.35, vol: 0.14 });
    game.planFait = n;
  },
  talent(id) {
    sfx.powerup();
    tone({ type: 'triangle', freq: 330, to: 990, dur: 0.35, vol: 0.14 });
    game.flashTalent = { id, t: 0 };
  },
  souffle() {
    annonce('Second souffle', 'TU TE RELÈVES', '#ff4f6d', 1.6);
    juice.shake(0.7);
    juice.flash('#ff4f6d', 0.35, 0.5);
    fx2d.burst({ x: TUNING.herosX, y: SOL - 100, count: 60, colors: ['#ff4f6d', '#ffffff'], speed: [60, 420], life: [0.5, 1.2] });
    sfx.powerup();
  },
  eveil(n) {
    game.eveil = null;
    game.reveil = { n, t: 0, plan: game.planFait ?? 0 };
    game.planFait = 0;
    game.arme = S.arme;
    game.onglet = 0;
    fenetres.length = 0;
    nouveautes();
    game.bandeau = game.annonce = anim.mort = anim.leve = anim.scene = anim.passe = null;
    anim.apres = anim.vu = 0; anim.saut = false;
    anim.or = S.or;
    couvre();
    sfx.explode();
    tone({ type: 'sawtooth', freq: 55, to: 440, dur: 1.4, vol: 0.24 });
    sauver();
  },
};
EMET.inconnu = (p) => { annonce(`Portail ${p}`, 'JAMAIS EXPLORÉ  ·  VITESSE NORMALE', PAL.secondary, 2.4); sfx.powerup(); };
EMET.toujours = ({ id, v }) => { annonce(ESP[id].nom, v === 'ame' ? 'ÂME TOUJOURS PRISE' : 'TOUJOURS ABSORBÉE', v === 'ame' ? '#c59aff' : '#8ff0ff', 2.4); sauver(); };
EMET.quetes = () => { if (R.donjon) { sauver(); return; } systeme('Quêtes du jour', 'TROIS NOUVELLES QUÊTES'); sauver(); };
EMET.queteFinie = ({ i, tout }) => { systeme(tout ? 'Coffre prêt !' : 'Quête terminée', M.quetes.nom(S.quetes.liste[i]).toUpperCase(), '#8dffb0'); sfx.powerup(); sauver(); };
EMET.quetePrise = ({ i }) => { game.prise = { i, t: 0 }; sfx.coin(); sauver(); };
EMET.queteChangee = () => { sfx.select(); sauver(); };
EMET.coffreOuvert = (g) => { game.butinCoffre = { ...g, t: 0 }; juice.shake(0.6); juice.flash(g.dore ? '#ffd84d' : BLEU, 0.35, 0.5); sfx.explode(); juice.after(0.35, () => sfx.powerup()); sauver(); };
