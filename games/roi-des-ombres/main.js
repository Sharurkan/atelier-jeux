// Le Roi des ombres : idle façon anime. Règles dans logique.js, contenu dans donnees.js, dessins dans heros.js / monstres.js / decor.js.
import { startGame, createCanvas2D, createUI, input, juice, fx2d, sfx, tone, rng, fxRng, params, pickLook, applyPalette, store, clamp, damp } from '@kit/index.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { creerPartie, court, ARME, TUNING as REGLES } from './logique.js';
import { RANGS, COUL_RANG, ARMES, TENUES, ESPECES, ESP, MONDES } from './donnees.js';
import { dessineArme } from './heros.js';
import { dessineRoi, roiPret } from './roi.js';
import { dessineMonstre } from './monstres.js';
import { bossPrets } from './boss.js';
import { decor, dessineDecor, SOL, HAUT, melange } from './decor.js';
import { halo, rond, ligne, dur, TAU } from './trait.js';

// ---------- Réglages de mise en scène (l'équilibre est dans logique.js) ----------
const TUNING = {
  herosX: 168, herosEchelle: 1.2, ennemiX: 408, courseVitesse: 330,
  cine: 0.8, // plan sur les yeux avant la technique
  tenue: 5, // durée de l'écran « nouvelle tenue »
  arme: 3.2, sauvegarde: 5,
  secousse: { coup: 0.1, crit: 0.28, technique: 0.9, blesse: 0.12, mort: 0.35 },
};

// ---------- Looks ----------
const LOOKS = {
  nocturne: {
    palette: { bg: '#0c0a1e', fg: '#f1eeff', primary: '#9a6bff', secondary: '#ffc65c', accent: '#5fe3ff', danger: '#ff4d74', muted: '#2a2450' },
    teinte: ['#2a1a6e', 0.22], astre: [400, 130, 52],
  },
};
const LOOK = pickLook(LOOKS);
const PAL = applyPalette(LOOK.palette);
const CARTE = melange(PAL.bg, PAL.muted, 0.6);
const DOUX = melange(PAL.fg, PAL.bg, 0.35);

const W = 540;
const H = 960;
const view = createCanvas2D({ width: W, height: H });
const { ctx } = view;
const ui = createUI();
input.bindPointer(view.canvas, view.toLocal);

// ---------- Partie ----------
const anim = {
  t: 0, defile: 0, coup: -1, coupDur: 1, combo: 0, ombres: [-1, -1, -1], ennemi: -1, touche: 0, entree: 0,
  or: 0, vieE: 1, orPop: { s: 1 }, techPop: { s: 1 }, blesse: 0, mort: null, leve: null, cine: 0, repli: 0,
};
const game = { mode: 'title', onglet: 0, arme: 'rouille', curseur: null, clavier: false, tenue: null, bandeau: null, annonce: null, sauve: 0, absent: null };
const tranches = []; // coups de lame visibles
const partie = creerPartie({ rng, emet, sauve: params.test ? null : store.get('partie') });
const { S, R, M, A } = partie;
game.arme = S.arme;

const sauver = () => { if (!params.test && game.mode === 'play') { S.heure = Date.now(); store.set('partie', S); } };
addEventListener('visibilitychange', () => {
  if (document.hidden) sauver();
  else if (game.mode === 'play' && S.heure) retour();
});
addEventListener('pagehide', sauver);

function retour() {
  const s = (Date.now() - S.heure) / 1000;
  if (S.heure && s > 60 && !params.test) game.absent = { ...partie.absence(s), t: 0 };
  S.heure = Date.now();
}

const ex = () => TUNING.ennemiX;
const ey = () => SOL - (R.ennemi?.boss ? 100 : 66);
const coulArme = () => ARME[S.arme].lueur ?? '#ffffff';

function tranche(x, y, coul, angle, taille, dur0 = 0.26) {
  if (tranches.length > 14) tranches.shift();
  tranches.push({ x, y, coul, angle, taille, t: 0, dur: dur0 });
}
function annonce(texte, sous, coul, d = 1.8) { game.annonce = { texte, sous, coul, t: 0, d }; }

const EMET = {
  frappe({ duree, combo }) {
    anim.coup = 0;
    anim.coupDur = duree;
    anim.combo = ARME[S.arme].forme === 'lance' ? 2 : combo;
    tone({ noise: true, freq: 3600, to: 900, dur: 0.09, vol: 0.06 });
  },
  degats({ n, crit, technique, ombre, tape }) {
    anim.touche = 1;
    const x = ex() + fxRng.range(-34, 34);
    const y = ey() + fxRng.range(-40, 10);
    if (technique) {
      for (let i = 0; i < 6; i++) tranche(ex() + fxRng.range(-30, 30), ey() + fxRng.range(-40, 30), i % 2 ? '#ffffff' : coulArme(), fxRng.range(0, TAU), 1.7, 0.3 + i * 0.05);
      juice.shake(TUNING.secousse.technique);
      juice.flash(TENUES[S.tenue].aura ?? '#ffffff', 0.3, 0.55);
      juice.hitstop(0.12);
      sfx.explode();
      fx2d.burst({ x: ex(), y: ey(), count: 70, colors: [coulArme(), '#ffffff', TENUES[S.tenue].aura ?? PAL.accent], speed: [120, 620], size: [2, 7], life: [0.3, 0.9] });
      fx2d.text(ex(), ey() - 70, court(n), { color: '#ffffff', size: 54, life: 1.3 });
      return;
    }
    if (ombre !== undefined) {
      tranche(x, y, '#b98aff', fxRng.range(-0.6, 0.6), 0.6);
      fx2d.text(x, y - 14, court(n), { color: '#d3b4ff', size: 18 });
      return;
    }
    if (tape) {
      tranche(x, y, '#ffffff', fxRng.range(0, TAU), 0.5, 0.18);
      fx2d.text(x, y, court(n), { color: '#ffffff', size: 17, life: 0.5 });
      tone({ type: 'triangle', freq: 760, to: 420, dur: 0.05, vol: 0.09 });
      return;
    }
    tranche(ex() - 12, ey(), coulArme(), [0.5, -0.5, 0][anim.combo], crit ? 1.35 : 1);
    fx2d.burst({ x: ex() - 10, y: ey(), count: crit ? 22 : 9, colors: [coulArme(), '#ffffff'], speed: [90, crit ? 420 : 260], size: [1.5, crit ? 5 : 3.5] });
    fx2d.text(x, y - 20, crit ? `${court(n)} !` : court(n), { color: crit ? '#ffd84d' : '#ffffff', size: crit ? 36 : 24 });
    juice.shake(crit ? TUNING.secousse.crit : TUNING.secousse.coup);
    if (crit) { juice.hitstop(0.05); sfx.hit(); } else tone({ noise: true, freq: 1700, to: 220, dur: 0.1, vol: 0.16 });
  },
  coupOmbre(i) { anim.ombres[i] = 0; },
  blesse() {
    anim.ennemi = 0;
    anim.blesse = 1;
    juice.shake(TUNING.secousse.blesse);
    fx2d.burst({ x: TUNING.herosX + 14, y: SOL - 110, count: 6, colors: [PAL.danger, '#ffffff'], speed: [60, 200] });
  },
  apparait(e) {
    anim.entree = 1;
    anim.vieE = 1;
    anim.mort = null;
    if (e.boss || e.elite) {
      annonce(ESP[e.id].nom, e.boss ? 'GARDIEN DU MONDE' : 'BOSS DU PORTAIL', PAL.danger, 1.7);
      juice.shake(0.5);
      tone({ type: 'sawtooth', freq: 90, to: 45, dur: 0.8, vol: 0.28 });
    }
  },
  mort({ e, or }) {
    anim.mort = { id: e.id, t: 0, chef: e.boss || e.elite, k: echelle(e) };
    juice.shake(TUNING.secousse.mort);
    fx2d.burst({ x: ex(), y: ey(), count: e.boss ? 60 : 22, colors: [...ESP[e.id].p, '#ffffff'], speed: [80, 360], size: [2, 6] });
    fx2d.burst({ x: ex(), y: ey(), count: 8, colors: ['#ffc65c', '#fff0b8'], speed: [120, 280], gravity: 700, size: [3, 5], life: [0.6, 0.9], shape: 'circle' });
    fx2d.text(ex(), ey() + 34, `+${court(or)}`, { color: '#ffc65c', size: 22 });
    juice.punch(anim.orPop, 's', 0.2);
    tone({ type: 'square', freq: 988, to: 1319, dur: 0.1, vol: 0.07 });
  },
  niveau(n) {
    annonce(`Niveau ${n}`, 'PUISSANCE +2 %', PAL.accent, 1.4);
    sfx.powerup();
    fx2d.burst({ x: TUNING.herosX, y: SOL - 60, count: 34, colors: [PAL.accent, '#ffffff'], speed: [80, 330], angle: -Math.PI / 2, spread: 1.4, life: [0.5, 1.1] });
  },
  portail(p) { annonce(`Portail ${p}`, M.monde().nom.toUpperCase(), PAL.primary, 1.8); sauver(); },
  arme({ id, mieux }) { game.arme = id; game.bandeau = { id, mieux, t: 0 }; sfx.powerup(); },
  etoile(id) { fx2d.text(270, 420, `${ARME[id].nom} : +1 étoile`, { color: COUL_RANG[ARME[id].rang], size: 22, life: 1.6, rise: 30 }); sfx.coin(); },
  tenue(i) { game.tenue = { i, t: 0 }; },
  choix() { tone({ type: 'sine', freq: 140, to: 210, dur: 0.9, vol: 0.25 }); },
  leve({ id, et }) {
    anim.leve = { id, t: 0 };
    anim.mort = null;
    juice.shake(0.8);
    juice.flash('#7a3dff', 0.4, 0.6);
    annonce(et > 1 ? `${ESP[id].nom} ${'★'.repeat(Math.min(et, 5))}` : ESP[id].nom, et > 1 ? 'OMBRE RENFORCÉE' : 'NOUVELLE OMBRE', '#c59aff', 2.2);
    fx2d.burst({ x: ex(), y: SOL - 30, count: 80, colors: ['#7a3dff', '#c59aff', '#2a1366'], speed: [60, 460], angle: -Math.PI / 2, spread: 2, life: [0.5, 1.4], size: [2, 7] });
    sfx.powerup();
    tone({ type: 'sawtooth', freq: 60, to: 240, dur: 0.9, vol: 0.22 });
  },
  rate(n) {
    juice.shake(0.4);
    fx2d.text(ex(), SOL - 130, n ? 'Elle résiste…' : 'L’ombre s’échappe', { color: PAL.danger, size: 28, life: 1.2 });
    fx2d.burst({ x: ex(), y: SOL - 40, count: 24, colors: ['#4a2a90', '#ffffff'], speed: [60, 260] });
    tone({ type: 'sawtooth', freq: 240, to: 90, dur: 0.35, vol: 0.18 });
  },
  absorbe({ g }) {
    anim.mort = null;
    fx2d.burst({ x: TUNING.herosX, y: SOL - 110, count: 50, colors: [PAL.accent, '#ffffff', PAL.primary], speed: [40, 320], life: [0.5, 1] });
    fx2d.text(TUNING.herosX, SOL - 240, `+${g} essence`, { color: '#8ff0ff', size: 30, life: 1.5 });
    juice.flash(PAL.accent, 0.3, 0.35);
    sfx.powerup();
  },
  range() { anim.mort = null; sfx.click(); },
  repli() { annonce('Repli !', 'DEVIENS PLUS FORT ET REVIENS', PAL.danger, 1.7); sfx.lose(); juice.shake(0.6); juice.flash(PAL.danger, 0.3, 0.4); },
  ameliore() {
    sfx.select();
    fx2d.burst({ x: TUNING.herosX, y: SOL - 20, count: 14, colors: [PAL.secondary, '#ffffff'], speed: [80, 260], angle: -Math.PI / 2, spread: 0.9 });
  },
  equipe() { sfx.select(); fx2d.burst({ x: TUNING.herosX, y: SOL - 110, count: 18, colors: [coulArme(), '#ffffff'], speed: [60, 220] }); },
  refus() { tone({ type: 'square', freq: 160, to: 110, dur: 0.09, vol: 0.12 }); },
  technique() {},
};
function emet(k, d) { EMET[k]?.(d); }

// ---------- Boutons : une liste refaite à chaque pas, lue par le doigt, le clavier et le dessin ----------
const ONGLETS = ['Héros', 'Armes', 'Ombres', 'Tenues'];
const LIGNES = [['force', 'Force', 'Attaque'], ['vita', 'Vitalité', 'Vie'], ['agi', 'Agilité', 'Coups par seconde'], ['crit', 'Instinct', 'Coup critique']];
let boutons = [];
function b(id, x, y, w, h, agir, plus) { boutons.push({ id, x, y, w, h, agir, ...plus }); }

const lanceTech = () => { if (R.charge >= 1 && R.phase === 'combat' && !anim.cine) { anim.cine = TUNING.cine; tone({ type: 'sawtooth', freq: 200, to: 900, dur: 0.6, vol: 0.16 }); sfx.powerup(); } else emet('refus'); };

function listeBoutons() {
  boutons = [];
  if (game.absent) return b('ok', 150, 600, 240, 64, () => { game.absent = null; sfx.coin(); }, { genre: 'plein', texte: 'Continuer' });
  if (game.tenue) return b('ok', 0, 0, W, H, () => { if (game.tenue.t > 0.8) game.tenue = null; }, { genre: 'rien' });
  if (R.choix) {
    const a = R.choix;
    b('leve', 24, 676, 240, 176, A.leve, { genre: 'leve', a });
    b('absorbe', 276, 676, 240, 176, A.absorbe, { genre: 'absorbe', a });
    b('range', 150, 872, 240, 50, A.range, { genre: 'fin', texte: `Garder pour plus tard (${Math.ceil(a.t)})` });
    return;
  }
  b('tech', 386, 560, 142, 52, lanceTech, { genre: 'tech' });
  if (!R.bossOk) b('defi', 190, 428 - 330, 160, 40, A.defie, { genre: 'plein', texte: 'Défier le boss', coul: PAL.danger });
  for (let i = 0; i < 4; i++) b(`o${i}`, 8 + i * 131, 894, 131, 58, () => { game.onglet = i; sfx.click(); }, { genre: 'onglet', i });
  if (game.onglet === 0) {
    LIGNES.forEach(([k, nom, effet], i) => b(k, 372, 659 + i * 58, 152, 48, () => A.ameliore(k), { genre: 'cout', k, nom, effet, cout: M.cout(k), max: S[k] >= REGLES.maxi[k], repete: true }));
  } else if (game.onglet === 1) {
    ARMES.forEach((a, i) => b(a.id, 14 + (i % 8) * 64.4, 624 + Math.floor(i / 8) * 66, 60, 62, () => { if (S.armes[a.id]) { game.arme = a.id; sfx.click(); } else emet('refus'); }, { genre: 'arme', arme: a }));
    b('forge', 372, 824, 152, 52, () => A.forge(game.arme), { genre: 'cout', cout: M.coutArme(game.arme), repete: true });
    if (S.arme !== game.arme) b('equipe', 212, 824, 152, 52, () => A.equipe(game.arme), { genre: 'plein', texte: 'Équiper' });
  } else if (game.onglet === 2) {
    ESPECES.forEach((e, i) => b(e.id, 14 + (i % 6) * 86, 652 + Math.floor(i / 6) * 78, 82, 74, () => (S.ombres[e.id] ? A.ombre(e.id) : emet('refus')), { genre: 'ombre', e }));
    if (S.ames.length) b('ames', 330, 616, 194, 32, () => A.sort(0), { genre: 'plein', texte: `Âmes à lever : ${S.ames.length}`, taille: 16 });
  } else TENUES.forEach((x, i) => b(`t${i}`, 14 + (i % 4) * 129, 620 + Math.floor(i / 4) * 134, 125, 130, () => A.habille(i), { genre: 'tenue', i }));
}

let tenu = 0;
let tenuId = null;
function commandes(dt) {
  const p = input.pointer;
  if (p.pressed) {
    game.clavier = false;
    const x = boutons.find((q) => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h);
    if (x) { x.agir(); tenuId = x.repete ? x.id : null; tenu = 0.4; } else if (p.y < HAUT && !R.choix) A.tape();
  }
  // Tenir un bouton d'amélioration l'enfonce en continu.
  if (p.down && tenuId) {
    tenu -= dt;
    if (tenu <= 0) { tenu = 0.07; const x = boutons.find((q) => q.id === tenuId); if (x && S.or >= x.cout && !x.max) x.agir(); }
  } else tenuId = null;
  // Clavier : flèches pour choisir, Espace pour valider, X pour la technique.
  const dx = +input.pressed('right') - +input.pressed('left');
  const dy = +input.pressed('down') - +input.pressed('up');
  let c = boutons.find((q) => q.id === game.curseur);
  if (dx || dy) {
    game.clavier = true;
    if (!c) c = boutons.find((q) => q.id === 'force') ?? boutons[0];
    else {
      const cx = c.x + c.w / 2;
      const cy = c.y + c.h / 2;
      let mieux = 1e9;
      for (const q of boutons) {
        const ux = q.x + q.w / 2 - cx;
        const uy = q.y + q.h / 2 - cy;
        const av = ux * dx + uy * dy;
        if (av < 8) continue;
        const note = av + Math.abs(ux * dy + uy * dx) * 2.2;
        if (note < mieux) { mieux = note; c = q; }
      }
    }
    game.curseur = c.id;
    sfx.click();
  }
  if (input.pressed('action')) {
    if (game.absent || game.tenue) boutons[0].agir();
    else if (c && game.clavier) c.agir();
    else if (R.choix) { game.clavier = true; game.curseur = 'leve'; } else A.tape();
  }
  if (input.pressed('action2') && !R.choix) lanceTech();
}

// ---------- Logique ----------
function update(dt) {
  anim.t += dt;
  if (game.mode !== 'play') {
    anim.defile += dt * 60;
    if (input.pressed('action')) commencer();
    return;
  }
  listeBoutons();
  commandes(dt);
  if (game.tenue) {
    const x = game.tenue;
    if (x.t === 0) { sfx.powerup(); tone({ type: 'triangle', freq: 220, to: 880, dur: 1, vol: 0.2 }); }
    x.t += dt;
    if (x.t > TUNING.tenue) game.tenue = null;
    return;
  }
  if (game.absent) { game.absent.t += dt; return; }
  if (anim.cine > 0) {
    anim.cine -= dt;
    if (anim.cine <= 0) { anim.cine = 0; anim.coup = 0.3; anim.coupDur = 0.5; anim.combo = 0; A.technique(); }
    return;
  }
  partie.maj(dt);
  if (anim.coup >= 0) { anim.coup += dt / anim.coupDur; if (anim.coup >= 1) anim.coup = -1; }
  for (let i = 0; i < 3; i++) if (anim.ombres[i] >= 0) { anim.ombres[i] += dt / 0.45; if (anim.ombres[i] >= 1) anim.ombres[i] = -1; }
  if (anim.ennemi >= 0) { anim.ennemi += dt / 0.4; if (anim.ennemi >= 1) anim.ennemi = -1; }
  if (R.phase === 'marche') anim.defile += dt * TUNING.courseVitesse;
  anim.touche = damp(anim.touche, 0, 14, dt);
  anim.blesse = damp(anim.blesse, 0, 8, dt);
  anim.entree = damp(anim.entree, 0, 9, dt);
  anim.repli = damp(anim.repli, R.phase === 'repli' ? 1 : 0, 5, dt);
  anim.or = damp(anim.or, S.or, 10, dt);
  if (R.ennemi) anim.vieE = damp(anim.vieE, Math.max(0, R.ennemi.vie / R.ennemi.max), 7, dt);
  if (anim.mort) { anim.mort.t += dt; if (!anim.mort.chef && anim.mort.t > 0.4) anim.mort = null; }
  if (anim.leve) { anim.leve.t += dt; if (anim.leve.t > 1.5) anim.leve = null; }
  if (game.bandeau) { game.bandeau.t += dt; if (game.bandeau.t > TUNING.arme) game.bandeau = null; }
  if (game.annonce) { game.annonce.t += dt; if (game.annonce.t > game.annonce.d) game.annonce = null; }
  for (let i = tranches.length - 1; i >= 0; i--) { tranches[i].t += dt; if (tranches[i].t > tranches[i].dur) tranches.splice(i, 1); }
  game.sauve += dt;
  if (game.sauve > TUNING.sauvegarde) { game.sauve = 0; sauver(); }
}

// ---------- Dessin : outils ----------
const FONTE = "'Avenir Next Condensed','Roboto Condensed','sans-serif-condensed','Arial Narrow',system-ui,sans-serif";
const fontes = {};
function txt(s, x, y, t, coul = PAL.fg, al = 'left', gras = 700) {
  const k = gras * 1000 + t;
  ctx.font = fontes[k] ??= `${gras} ${t}px ${FONTE}`;
  ctx.textAlign = al;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = coul;
  ctx.fillText(s, x, y);
}
function txtBord(s, x, y, t, coul, al = 'center') {
  ctx.font = fontes[900000 + t] ??= `900 ${t}px ${FONTE}`;
  ctx.textAlign = al;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = t * 0.22;
  ctx.strokeStyle = '#0b0814';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = coul;
  ctx.fillText(s, x, y);
}
// Cadre aux coins coupés, comme une fenêtre de système dans un anime.
function cadre(x, y, w, h, fond, bord, coin = 10, ep = 1.6) {
  ctx.beginPath();
  ctx.moveTo(x + coin, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - coin);
  ctx.lineTo(x + w - coin, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + coin);
  ctx.closePath();
  if (fond) { ctx.fillStyle = fond; ctx.fill(); }
  if (bord) { ctx.lineWidth = ep; ctx.strokeStyle = bord; ctx.stroke(); }
}
function jauge(x, y, w, h, k, coul, fond = '#0b0814b0') {
  ctx.fillStyle = fond;
  ctx.beginPath(); ctx.roundRect(x - 2, y - 2, w + 4, h + 4, h / 2 + 2); ctx.fill();
  if (k > 0.01) { ctx.fillStyle = coul; ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * clamp(k, 0, 1)), h, h / 2); ctx.fill(); }
}
// Vignettes dessinées une fois.
const vues = new Map();
function vue(cle, w, h, f) {
  let v = vues.get(cle);
  if (!v) {
    v = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 });
    const g = v.getContext('2d');
    g.scale(2, 2);
    f(g);
    vues.set(cle, v);
  }
  return v;
}
function silhouette(g, w, h, coul) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1; g.fillStyle = coul; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
const ETENDUE = { dague: [-12, 66], double: [-12, 66], katana: [-28, 126], epee: [-36, 136], lance: [-80, 134], faux: [-72, 122] };
const vueArme = (a, ok, w = 60, h = 62) => vue(`a${a.id}${ok}${w}`, w, h, (g) => {
  const [x0, x1] = ETENDUE[a.forme];
  const k = (Math.hypot(w, h) * 0.8) / (x1 - x0);
  g.translate(w / 2, h / 2);
  g.rotate(-Math.PI / 4);
  g.scale(k, k);
  g.translate(-(x0 + x1) / 2, a.forme === 'faux' ? -26 : 0);
  dessineArme(g, a, 0.4);
  g.setTransform(2, 0, 0, 2, 0, 0);
  if (!ok) silhouette(g, w, h, melange(PAL.muted, PAL.fg, 0.14));
});
const vueOmbre = (e, etat) => vue(`o${e.id}${etat}`, 82, 74, (g) => {
  g.translate(38, 66);
  const k = { dragon: 0.38, araignee: 0.42, loup: 0.42 }[e.corps] ?? 0.4;
  g.scale(-k, k);
  dessineMonstre(g, e, { t: 1, ombre: etat, echelle: 1 / (e.boss ? 1.5 : 1) });
  g.setTransform(2, 0, 0, 2, 0, 0);
  if (!etat) silhouette(g, 82, 74, melange(PAL.muted, PAL.fg, 0.14));
});
const vueTenue = (i, ok) => vue(`t${i}${ok}`, 125, 104, (g) => {
  g.translate(60, 178);
  g.scale(0.72, 0.72);
  dessineRoi(g, { t: 1.2, k: -1, aura: COUL_RANG[i] });
  g.setTransform(2, 0, 0, 2, 0, 0);
  if (!ok) silhouette(g, 125, 104, melange(PAL.muted, PAL.fg, 0.14));
});

const echelle = (e) => (e.boss ? (ESP[e.id].corps === 'dragon' ? 1.0 : 1.12) : e.elite ? 1.5 : 1.05) * ({ dragon: 0.86, araignee: 0.82 }[ESP[e.id].corps] ?? 1);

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

const PLACES = [[142, -34, 0.56], [38, -8, 0.6], [92, 48, 0.6]];
function scene() {
  const o = juice.offset;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, HAUT);
  ctx.clip();
  ctx.translate(W / 2 + o.x, SOL + o.y);
  ctx.rotate(o.angle);
  ctx.scale(1.03, 1.03);
  ctx.translate(-W / 2, -SOL);
  dessineDecor(ctx, decor(M.monde(), LOOK), anim.defile);
  // Poussières de magie
  const lu = M.monde().lueur;
  for (let i = 0; i < 16; i++) {
    const k = (anim.t * 0.07 * (1 + (i % 3) * 0.4) + i * 0.137) % 1;
    halo(ctx, (((i * 97 - anim.defile * 0.8 + Math.sin(anim.t + i) * 14) % W) + W) % W, SOL + 10 - k * 380, 5 + (i % 4) * 2, lu, Math.sin(k * Math.PI) * 0.8);
  }
  const mort = anim.mort;
  // Ombres du joueur
  for (let i = 0; i < S.equipe.length; i++) {
    const e = ESP[S.equipe[i]];
    const [x, y, k] = PLACES[i];
    const at = anim.ombres[i];
    const el = at >= 0 ? Math.sin(at * Math.PI) : 0;
    const marche = R.phase === 'marche' ? Math.abs(Math.sin(anim.t * 11 + i)) * -8 : 0;
    ctx.save();
    ctx.translate(x + el * 170, SOL + y * 0.6 - 4 + marche - el * 24);
    ctx.scale(-k, k);
    dessineMonstre(ctx, e, { t: anim.t + i * 1.7, a: at >= 0 ? at : 0, ombre: true, echelle: (e.boss ? 0.8 : 1) * (e.corps === 'dragon' ? 0.8 : 1) });
    ctx.restore();
  }
  // Ennemi, dépouille ou ombre qui se lève
  if (R.ennemi && R.phase !== 'marche') {
    const e = R.ennemi;
    ctx.save();
    ctx.translate(ex() + anim.entree * 240 + anim.touche * 14 - (anim.ennemi >= 0 ? Math.sin(anim.ennemi * Math.PI) * 60 : 0), SOL + 8);
    ctx.fillStyle = '#00000040';
    rond(ctx, 0, 0, 62 * echelle(e), 9);
    ctx.fill();
    ctx.scale(1 + anim.touche * 0.05, 1 - anim.touche * 0.05);
    dessineMonstre(ctx, ESP[e.id], { t: anim.t, a: anim.ennemi >= 0 ? anim.ennemi : 0, echelle: echelle(e) });
    ctx.restore();
    if (anim.touche > 0.3) halo(ctx, ex(), ey(), 110, '#ffffff', anim.touche * 0.5);
  }
  if (R.choix || (mort && !mort.chef)) {
    const id = R.choix?.id ?? mort.id;
    const k = R.choix ? 0.6 + 0.12 * Math.sin(anim.t * 3) : 1 - mort.t / 0.4;
    ctx.save();
    ctx.translate(ex(), SOL + 10);
    if (R.choix) {
      halo(ctx, 0, -40, 170, '#7a3dff', 0.7);
      ctx.globalAlpha = k;
      ctx.scale(1, 0.86);
    } else { ctx.globalAlpha = Math.max(0, k); ctx.scale(1 + mort.t, 1 - mort.t * 1.6); }
    dessineMonstre(ctx, ESP[id], { t: R.choix ? 0.5 : anim.t, ombre: !!R.choix, echelle: mort?.k ?? (ESP[id].boss ? 1.05 : 1.4) });
    ctx.restore();
  }
  if (anim.leve) {
    const k = Math.min(1, anim.leve.t / 0.6);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, SOL + 12);
    ctx.clip();
    halo(ctx, ex(), SOL, 200, '#7a3dff', 1.2 - anim.leve.t * 0.7, 70);
    ctx.translate(ex() - Math.max(0, anim.leve.t - 0.9) * 560, SOL + 10 + (1 - k) * 190);
    ctx.scale(-1, 1);
    dessineMonstre(ctx, ESP[anim.leve.id], { t: anim.t, ombre: true, a: k < 1 ? 0.5 : 0, echelle: ESP[anim.leve.id].boss ? 1 : 1.3 });
    ctx.restore();
  }
  // Héros
  ctx.save();
  ctx.translate(TUNING.herosX - anim.repli * 260 - anim.blesse * 8, SOL + 14);
  ctx.fillStyle = '#00000048';
  rond(ctx, 4, 0, 52, 8);
  ctx.fill();
  if (R.phase === 'repli') ctx.scale(-1, 1);
  const coup = anim.coup;
  if (coup > 0) ctx.translate(Math.sin(Math.min(1, coup * 1.5) * Math.PI) * 46, 0);
  ctx.scale(TUNING.herosEchelle, TUNING.herosEchelle);
  dessineRoi(ctx, { t: anim.t, k: coup, combo: anim.combo, course: R.phase === 'marche' || R.phase === 'repli' ? 1 : 0, aura: COUL_RANG[S.tenue] });
  ctx.restore();
  for (const s of tranches) dessineTranche(s);
  fx2d.draw(ctx);
  ctx.restore();
}

function haut() {
  // Bandeau du haut
  const g = vue('haut', W, 90, (q) => { const d = q.createLinearGradient(0, 0, 0, 90); d.addColorStop(0, '#0b0814c0'); d.addColorStop(1, '#0b081400'); q.fillStyle = d; q.fillRect(0, 0, W, 90); });
  ctx.drawImage(g, 0, 0, W, 90);
  const rang = TENUES[S.tenue] && Math.max(...S.tenues);
  cadre(12, 12, 44, 44, '#0b0814c0', COUL_RANG[rang], 8, 2);
  txt(RANGS[rang], 34, 35, 26, COUL_RANG[rang], 'center', 900);
  txt(`Niveau ${S.niv}`, 66, 24, 19, '#ffffff', 'left', 800);
  jauge(68, 42, 96, 6, S.xp / M.xpMax(), '#5fe3ff');
  txt(M.monde().nom, W / 2, 24, 17, '#ffffff', 'center', 700);
  const n = REGLES.vagues;
  for (let i = 0; i <= n; i++) {
    const x = W / 2 - n * 8 + i * 16;
    ctx.fillStyle = i < R.vague || (R.choix && i <= n) ? '#ffc65c' : i === R.vague ? '#ffffff' : '#ffffff50';
    if (i === n) { dur(ctx, [x + 2, 36, x + 10, 44, x + 2, 52, x - 6, 44]); ctx.fillStyle = R.vague >= n ? PAL.danger : '#ff4d7490'; ctx.fill(); } else { rond(ctx, x, 44, 4); ctx.fill(); }
  }
  txt(`Portail ${S.portail}${M.cycle() ? ` · cauchemar ${M.cycle()}` : ''}`, W / 2, 64, 15, '#ffffffc0', 'center', 600);
  ctx.save();
  ctx.translate(W - 16, 28);
  ctx.scale(anim.orPop.s, anim.orPop.s);
  txt(court(anim.or), 0, 0, 26, '#ffd36b', 'right', 900);
  const l = ctx.measureText(court(anim.or)).width;
  rond(ctx, -l - 15, -1, 9); ctx.fillStyle = '#ffc03a'; ctx.fill();
  rond(ctx, -l - 15, -1, 5.5); ctx.fillStyle = '#fff0b8'; ctx.fill();
  ctx.restore();
  // Vie de l'ennemi
  if (R.ennemi && R.phase === 'combat' && anim.entree < 0.5) {
    const e = R.ennemi;
    const chef = e.boss || e.elite;
    const w = chef ? 300 : 120;
    const x = chef ? W / 2 - 150 : ex() - 60;
    const y = chef ? 104 : SOL - 176;
    jauge(x, y, w, chef ? 13 : 8, anim.vieE, '#ffffff');
    jauge(x, y, w, chef ? 13 : 8, Math.min(anim.vieE, e.vie / e.max), chef ? PAL.danger : '#ff6a6a', '#00000000');
    if (chef) txtBord(ESP[e.id].nom, W / 2, 90, 18, '#ffffff');
  }
}

function annonces() {
  const a = game.annonce;
  if (a) {
    const e = Math.min(1, a.t / 0.18);
    const s = Math.max(0, (a.t - a.d + 0.25) / 0.25);
    const y = 186;
    ctx.save();
    ctx.globalAlpha = e * (1 - s);
    dur(ctx, [-20, y - 34, W + 20, y - 46, W + 20, y + 34, -20, y + 46]);
    ctx.fillStyle = '#0b0814c4';
    ctx.fill();
    ligne(ctx, a.coul, 3, -20, y - 34, W + 20, y - 46);
    ligne(ctx, a.coul, 3, -20, y + 46, W + 20, y + 34);
    const x = W / 2 + (1 - e) * 220 - s * 200;
    txt(a.sous, x, y - 21, 15, a.coul, 'center', 800);
    txtBord(a.texte, x, y + 9, 38, '#ffffff');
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

// ---------- Dessin : panneau du bas ----------
const pct = (x) => `${Math.round(x * 100)} %`;
const DONS = { or: 'Or', vitesse: 'Vitesse', crit: 'Critique', vie: 'Vie', attaque: 'Attaque', ombre: 'Ombres' };
function valeur(k) {
  return k === 'force' ? court(M.attaque()) : k === 'vita' ? court(M.vieMax()) : k === 'agi' ? M.cadence().toFixed(2).replace('.', ',') : pct(M.crit());
}

function bouton(q) {
  const { x, y, w, h } = q;
  if (q.genre === 'plein' || q.genre === 'fin') {
    const c = q.coul ?? PAL.primary;
    cadre(x, y, w, h, q.genre === 'plein' ? c : null, q.genre === 'fin' ? DOUX : null, 10);
    txt(q.texte, x + w / 2, y + h / 2 + 1, q.taille ?? 20, q.genre === 'fin' ? PAL.fg : '#ffffff', 'center', 800);
  } else if (q.genre === 'cout') {
    const ok = S.or >= q.cout && !q.max;
    cadre(x, y, w, h, ok ? PAL.secondary : CARTE, ok ? null : PAL.muted, 10);
    const c = ok ? '#2a1a08' : DOUX;
    if (q.max) txt('Maximum', x + w / 2, y + h / 2 + 1, 18, c, 'center', 800);
    else {
      txt('Améliorer', x + 14, y + h / 2 + 1, 16, c, 'left', 700);
      txt(court(q.cout), x + w - 12, y + h / 2 + 1, 21, c, 'right', 900);
    }
  } else if (q.genre === 'onglet') {
    const on = game.onglet === q.i;
    cadre(x + 3, y, w - 6, h, on ? PAL.primary : CARTE, on ? null : PAL.muted, 10);
    txt(ONGLETS[q.i], x + w / 2, y + h / 2 + 1, 20, on ? '#ffffff' : PAL.fg, 'center', 800);
    if (q.i === 2 && S.ames.length && !on) { rond(ctx, x + w - 14, y + 12, 7); ctx.fillStyle = PAL.danger; ctx.fill(); }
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
    ctx.drawImage(vueArme(a, !!w0), x, y, w, h);
    if (S.arme === a.id) { rond(ctx, x + w - 9, y + 9, 5); ctx.fillStyle = PAL.accent; ctx.fill(); }
  } else if (q.genre === 'ombre') {
    const o = S.ombres[q.e.id];
    const on = S.equipe.includes(q.e.id);
    cadre(x, y, w, h, CARTE, on ? PAL.accent : o ? PAL.primary : PAL.muted, 8, on ? 2.8 : 1.4);
    ctx.drawImage(vueOmbre(q.e, !!o), x, y, w, h);
    if (o) txt(`★${o.et}`, x + w - 6, y + 12, 15, PAL.secondary, 'right', 900);
  } else if (q.genre === 'tenue') {
    const ok = S.tenues.includes(q.i);
    const on = S.tenue === q.i;
    cadre(x, y, w, h, CARTE, on ? PAL.fg : ok ? COUL_RANG[q.i] : PAL.muted, 10, on ? 2.8 : 1.5);
    ctx.drawImage(vueTenue(q.i, ok), x, y + 1, 125, 104);
    ctx.fillStyle = '#0c0a1ed0';
    ctx.fillRect(x + 2, y + 88, w - 4, h - 100 + 9);
    txt(ok ? TENUES[q.i].nom : `Arme de rang ${RANGS[q.i]}`, x + w / 2, y + 100, 14, ok ? PAL.fg : DOUX, 'center', 800);
    txt(ok ? TENUES[q.i].bonus : 'à trouver', x + w / 2, y + 117, 13, ok ? melange(COUL_RANG[q.i], PAL.fg, 0.1) : DOUX, 'center', 600);
  } else if (q.genre === 'leve' || q.genre === 'absorbe') {
    const l = q.genre === 'leve';
    const c = l ? '#7a3dff' : melange(PAL.accent, '#0b2a40', 0.35);
    halo(ctx, x + w / 2, y + h / 2, 170, c, 0.4);
    cadre(x, y, w, h, melange(c, '#0b0814', 0.35), melange(c, '#ffffff', 0.45), 16, 2.4);
    if (l) {
      txt('En faire une ombre', x + w / 2, y + 30, 23, '#ffffff', 'center', 900);
      txt(`${pct(M.chance(q.a))} de chance`, x + w / 2, y + 62, 20, '#d9c2ff', 'center', 800);
      txt(S.ombres[q.a.id] ? `Déjà à toi : +1 étoile` : 'Elle combat avec toi', x + w / 2, y + 90, 16, '#ffffffd0', 'center', 600);
      const [k, v] = ESP[q.a.id].don;
      txt(`${DONS[k]} +${pct(v)} dans l’équipe`, x + w / 2, y + 112, 16, '#ffffffd0', 'center', 600);
      for (let i = 0; i < REGLES.essais; i++) { const cx = x + w / 2 - 28 + i * 28; dur(ctx, [cx, y + 136, cx + 9, y + 147, cx, y + 158, cx - 9, y + 147]); ctx.fillStyle = i < q.a.essais ? '#d9a8ff' : '#ffffff30'; ctx.fill(); }
    } else {
      txt('Absorber', x + w / 2, y + 30, 23, '#ffffff', 'center', 900);
      txt(`+${M.gainEssence(q.a)} essence`, x + w / 2, y + 62, 20, '#b8f4ff', 'center', 800);
      txt(`Attaque +${pct(M.gainEssence(q.a) * REGLES.essencePas)}`, x + w / 2, y + 90, 16, '#ffffffd0', 'center', 600);
      txt('pour toujours, sans risque', x + w / 2, y + 112, 16, '#ffffffd0', 'center', 600);
    }
  }
}

function panneau() {
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, HAUT - 10, W, H - HAUT + 10);
  ctx.fillStyle = PAL.primary;
  ctx.fillRect(0, HAUT - 11, W, 2.5);
  if (R.choix) {
    txt('Une âme reste sur le champ de bataille', W / 2, 584, 17, DOUX, 'center', 600);
    txt(ESP[R.choix.id].nom, W / 2, 616, 34, PAL.fg, 'center', 900);
    txt('Que fais-tu de son pouvoir ?', W / 2, 648, 18, DOUX, 'center', 600);
  } else {
    jauge(16, 572, 352, 14, R.vie / M.vieMax(), R.vie / M.vieMax() < 0.3 ? PAL.danger : '#46d08a', PAL.muted);
    txt(`${court(R.vie)} / ${court(M.vieMax())}`, 22, 600, 16, DOUX, 'left', 700);
    txt(`Puissance ${court(M.puissance())}`, 366, 600, 18, PAL.fg, 'right', 900);
    if (game.onglet === 0) {
      txt(`Essence ${S.essence}  ·  attaque +${pct(S.essence * REGLES.essencePas)}`, 16, 634, 16, melange(PAL.accent, PAL.fg, 0.2), 'left', 700);
      txt(ARME[S.arme].nom, W - 16, 634, 16, COUL_RANG[ARME[S.arme].rang], 'right', 800);
    } else if (game.onglet === 1) {
      const a = ARME[game.arme];
      const w = S.armes[a.id];
      cadre(14, 762, 512, 122, CARTE, COUL_RANG[a.rang], 12);
      txt(a.nom, 30, 786, 25, PAL.fg, 'left', 900);
      txt(`Rang ${RANGS[a.rang]}  ·  ${'★'.repeat(Math.min(w.et, 8))}`, 510, 786, 18, COUL_RANG[a.rang], 'right', 800);
      txt(`Attaque ×${court(M.multArme(a.id))}`, 30, 834, 21, PAL.fg, 'left', 800);
      txt(`Forge ${w.niv}`, 30, 860, 17, DOUX, 'left', 600);
    } else if (game.onglet === 2) {
      txt(`Équipe ${S.equipe.length} / ${M.places()}`, 16, 634, 20, PAL.fg, 'left', 900);
      if (M.places() < 3 && !S.ames.length) txt(`Place suivante : portail ${REGLES.places[M.places()]}`, W - 16, 634, 16, DOUX, 'right', 600);
    }
  }
  for (const q of boutons) {
    if (q.genre === 'rien') continue;
    if (q.nom) {
      cadre(14, q.y - 4, 512, 56, CARTE, null, 10);
      txt(q.nom, 28, q.y + 14, 21, PAL.fg, 'left', 800);
      txt(q.effet, 28, q.y + 36, 15, DOUX, 'left', 600);
      txt(valeur(q.k), 356, q.y + 14, 23, PAL.fg, 'right', 900);
      txt(`niv. ${S[q.k]}`, 356, q.y + 36, 15, DOUX, 'right', 600);
    }
    bouton(q);
  }
  const c = game.clavier && boutons.find((q) => q.id === game.curseur);
  if (c && c.genre !== 'rien') cadre(c.x - 4, c.y - 4, c.w + 8, c.h + 8, null, PAL.fg, 12, 3);
}

// Traits de vitesse qui partent d'un point.
function rayons(x, y, n, coul, alpha, r0, tourne) {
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

function planYeux() {
  const k = 1 - anim.cine / TUNING.cine;
  const o = juice.ease.outCubic(Math.min(1, k / 0.22)) * (1 - Math.max(0, (k - 0.85) / 0.15));
  const T = TENUES[S.tenue];
  const c = T.aura ?? coulArme();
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
  ctx.translate(W / 2 - 60 + k * 36, y + 4);
  ctx.scale(5, 5);
  ctx.translate(-14, 205);
  dessineRoi(ctx, { t: 1.1, k: -1, lueur: 0.3 });
  ctx.restore();
  ligne(ctx, '#ffffff', 5, 0, y - h + 26, W, y - h - 26);
  ligne(ctx, '#ffffff', 5, 0, y + h + 26, W, y + h - 26);
  ctx.restore();
}

function ecranTenue() {
  const { i, t } = game.tenue;
  const T = TENUES[i];
  const c = COUL_RANG[i];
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
  dessineRoi(ctx, { t: anim.t + t, k: -1, aura: c });
  ctx.restore();
  if (t < 0.35) { ctx.fillStyle = `rgba(255,255,255,${1 - t / 0.35})`; ctx.fillRect(0, 0, W, H); }
  txt(`NOUVELLE TENUE · RANG ${RANGS[i]}`, W / 2, 84, 20, c, 'center', 800);
  txtBord(T.nom, W / 2, 128, 50, '#ffffff');
  cadre(120, 780, 300, 56, '#0b0814c0', c, 12, 2);
  txt(T.bonus, W / 2, 809, 25, '#ffffff', 'center', 900);
  if (t > 0.8) txt('Touche pour continuer', W / 2, 888, 18, `rgba(255,255,255,${0.55 + 0.35 * Math.sin(t * 4)})`, 'center', 600);
}

function ecranAbsence() {
  const a = game.absent;
  ctx.fillStyle = '#0b0814c8';
  ctx.fillRect(0, 0, W, H);
  cadre(50, 330, 440, 360, PAL.bg, PAL.primary, 18, 2.6);
  txt('Tes ombres ont veillé', W / 2, 378, 32, PAL.fg, 'center', 900);
  const h = Math.floor(a.s / 3600);
  txt(`${h ? `${h} h ` : ''}${Math.floor((a.s % 3600) / 60)} min d’absence`, W / 2, 418, 19, DOUX, 'center', 600);
  txt(`+${court(a.or * Math.min(1, a.t / 0.8))} or`, W / 2, 490, 52, PAL.secondary, 'center', 900);
  txt(`${a.n} monstres vaincus`, W / 2, 544, 20, PAL.fg, 'center', 700);
  for (const q of boutons) bouton(q);
}

function ecranTitre() {
  dessineDecor(ctx, decor(MONDES[3], LOOK), anim.defile);
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, HAUT, W, H - HAUT);
  halo(ctx, W / 2, 420, 330, '#7a3dff', 0.6);
  for (const [id, x, k] of [['neant', 96, 0.92], ['rouge', 440, 1.05]]) {
    ctx.save();
    ctx.translate(x, 566);
    ctx.scale(x < 200 ? -k : k, k);
    dessineMonstre(ctx, ESP[id], { t: anim.t, ombre: true });
    ctx.restore();
  }
  ctx.save();
  ctx.translate(W / 2 - 6, 640);
  ctx.scale(1.55, 1.55);
  dessineRoi(ctx, { t: anim.t, k: -1, aura: '#ff4f5e' });
  ctx.restore();
  const g = vue('titre', W, 330, (q) => { const d = q.createLinearGradient(0, 0, 0, 330); d.addColorStop(0, `${PAL.bg}00`); d.addColorStop(0.35, PAL.bg); q.fillStyle = d; q.fillRect(0, 0, W, 330); });
  ctx.drawImage(g, 0, 570, W, 390);
}

function render() {
  view.begin(PAL.bg);
  if (game.mode === 'title') return ecranTitre();
  scene();
  haut();
  if (anim.cine > 0) planYeux();
  annonces();
  if (juice.flashAlpha > 0) { ctx.globalAlpha = juice.flashAlpha; ctx.fillStyle = juice.flashColor; ctx.fillRect(0, 0, W, HAUT); ctx.globalAlpha = 1; }
  panneau();
  if (game.tenue) ecranTenue();
  else if (game.absent) ecranAbsence();
}

// ---------- Lancement ----------
await Promise.all([roiPret, bossPrets]); // les vignettes sont mises en cache : il faut les images avant
const loop = startGame({
  update,
  render,
  state: () => ({
    mode: game.mode, look: LOOK.key, phase: R.phase, portail: S.portail, vague: R.vague, niv: S.niv, or: Math.round(S.or), vie: Math.round(R.vie),
    puissance: M.puissance(), arme: S.arme, armes: Object.keys(S.armes).length, tenue: S.tenue, tenues: S.tenues.length, equipe: S.equipe, ombres: Object.keys(S.ombres).length,
    essence: S.essence, ames: S.ames.length, charge: +R.charge.toFixed(2), onglet: game.onglet, curseur: game.curseur, force: S.force,
    ennemi: R.ennemi && { id: R.ennemi.id, vie: Math.round(R.ennemi.vie) }, choix: R.choix && { id: R.choix.id, essais: R.choix.essais },
  }),
  onPause(p) {
    if (game.mode !== 'play') return;
    loop.pause(p);
    sauver();
    if (p) ui.show({ title: 'Pause', button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } });
    else ui.hide();
  },
});

function commencer() {
  if (game.mode === 'play') return;
  game.mode = 'play';
  anim.or = S.or;
  ui.hide();
  sfx.select();
  retour();
  annonce(`Portail ${S.portail}`, M.monde().nom.toUpperCase(), PAL.primary, 1.8);
}

// Raccourcis de test : ?test&portail=12&onglet=1&montre=tenue|choix|yeux|absence
if (params.test) {
  const p = params.num('portail', 1);
  if (p > 1) {
    S.portail = S.record = p;
    const r = Math.min(7, Math.floor((p - 1) / 4));
    for (const a of ARMES) if (a.rang <= r) S.armes[a.id] = { niv: 3 + r, et: 1 + (a.rang < r ? 1 : 0) };
    S.tenues = TENUES.map((x, i) => i).filter((i) => i <= r);
    S.tenue = params.num('tenue', r);
    S.arme = game.arme = params.get('arme') ?? ARMES.filter((a) => a.rang <= r).pop().id;
    const nb = Math.min(18, Math.floor(p * 0.6));
    ESPECES.slice(0, nb).forEach((e, i) => { S.ombres[e.id] = { et: 1 + (i % 3) }; });
    S.equipe = ESPECES.slice(0, nb).reverse().sort((a, x) => (x.boss ?? 0) - (a.boss ?? 0)).slice(0, M.places()).map((e) => e.id);
    S.force = S.vita = Math.floor(p * 3.6);
    S.agi = p;
    S.crit = p;
    S.niv = p;
    S.essence = p;
    S.or = M.cout('force') * 3;
    R.vie = M.vieMax();
  }
  game.onglet = params.num('onglet', 0);
  R.charge = params.num('charge', 0);
  const m = params.get('montre');
  if (m === 'tenue') game.tenue = { i: S.tenue, t: 0 };
  if (m === 'choix') { R.phase = 'choix'; R.choix = { id: params.get('id') ?? M.monde().boss, essais: 3, t: 20 }; }
  if (m === 'yeux') { R.charge = 1; anim.cine = TUNING.cine; }
  if (m === 'boss') R.vague = REGLES.vagues;
  if (m === 'absence') game.absent = { s: 7260, n: 1240, or: 54200, t: 0 };
}

ui.show({
  title: meta.title,
  text: 'Ton héros se bat tout seul.\nRends-le plus fort, trouve ses armes\net lève ton armée d’ombres.',
  button: S.tues ? 'Reprendre' : 'Commencer',
  onClick: commencer,
});
if (params.test && params.get('screen') !== 'title') commencer();
