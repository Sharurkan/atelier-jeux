// Le siège à l'écran : l'armée en rangs, la horde, le chef géant. Les règles sont dans siege.js.
import { fx2d, fxRng, juice, sfx, tone, clamp, damp } from '@kit/index.js';
import { ESP, MONDES } from './donnees.js';
import { SIEGE } from './siege.js';
import { SOL, HAUT, melange, decor, dessineDecor } from './decor.js';
import { creeChiffres } from './chiffres.js';
import { halo, ligne, dur, TAU } from './trait.js';
import { PIED, typeDe, deLoin, mouvement, ombreSol, effet, dissipe, solY, solK } from './combat.js';
import { enFilm, taille, echelleVraie, largeur, gueule, assise, milieu } from './boss.js';
import { dessineMonstre } from './monstres.js';
import { ENTREES, entree, entreeFond, entreeDevant, photographie, dessineMort } from './theatre.js';
import { dessineRoi, elan } from './roi.js';

const Z = 0.46; // recul de la caméra : l'armée entière tient à l'écran
const W = 540;
const HEROS_X = 330;
const ELAN = 0.42; // course de l'armée avant l'assaut
const PHOTO = 0.6; // la photo d'un chef est réduite, sinon il n'y tient pas
const CHEF = 1.4; // le chef est encore plus grand que d'habitude
const ecran = (x) => W / 2 + (x - W / 2) * Z;

/** o : les outils de dessin de main.js (txt, txtBord, cadre, jauge, vueOmbre, look, anim…). */
export function creerBataille({ ctx, S, R, M, A, PAL, AURA, look, echelle, avance, txt, txtBord, cadre, jauge, vueOmbre, court, annonce, coulArme, LOOK, coulRang }) {
  const B = { soldats: [], ennemis: [], morts: [], ordre: [], coup: -1, coupDur: 1, combo: 0, elan: 0, t: 0, vie: 1, horde: 1, blesse: 0, chaud: 0 };

  function range(q) {
    // les plus grands derrière, les petits devant ; rangs décalés pour voir toutes les têtes
    const ids = q.soldats.map((s) => s.i).sort((a, b) => taille(q.soldats[b].id) - taille(q.soldats[a].id));
    const n = ids.length;
    const rangs = Math.max(1, Math.ceil(n / 5));
    B.soldats = q.soldats.map(() => ({ x: 0, z: 0, k: 1, r: -1, u: null, app: 0, poids: 0 }));
    let j = 0;
    for (let r = 0; r < rangs; r++) {
      const c = Math.ceil((n - j) / (rangs - r));
      const z = rangs === 1 ? 0.8 : 3 - (r / (rangs - 1)) * 2.8;
      const large = 500 - r * 14;
      for (let i = 0; i < c; i++, j++) {
        const s = B.soldats[ids[j]];
        s.x = -270 + (c === 1 ? large / 2 : (i / (c - 1)) * large) + (r % 2 ? 48 : 0);
        s.z = z + (i % 2) * 0.22;
        s.k = (echelleVraie(q.soldats[ids[j]].id) ?? 1) * solK(s.z);
        s.app = -j * 0.07;
      }
    }
    B.ennemis = q.ennemis.map(() => ({ r: -1, u: null, touche: 0, entree: 1, vu: false }));
    B.morts.length = 0;
    Object.assign(B, { coup: -1, elan: 0, vie: 1, horde: 1, blesse: 0, t: 0 });
    B.ordre = [...B.soldats.map((s, i) => ({ g: 's', i, z: 0 })), ...B.ennemis.map((e, i) => ({ g: 'e', i, z: 0 })), { g: 'h', i: 0, z: 0.05 }];
  }

  const kE = (e) => echelle({ id: e.id }) * solK(e.z) * (e.chef ? CHEF : 1);
  const hautE = (e) => Math.min(300, taille(e.id) * 283 * (e.chef ? CHEF : 1) * solK(e.z));
  // Tout le monde tient dans l'écran : un géant s'avance, sans marcher sur le héros.
  const BORD = W / 2 + (W / 2 - 14) / Z;
  const xE = (e) => { const k = (echelleVraie(e.id) ?? 1.3) * solK(e.z) * (e.chef ? CHEF : 1), d = largeur(e.id) / 2, m = milieu(e.id); return Math.min(e.x, Math.max(HEROS_X + 110 + (d - m) * k, BORD - (d + m) * k)); };
  const yE = (e) => solY(e.z) - hautE(e) * 0.5;
  const chiffres = creeChiffres(ctx, (b) => { b.k = 1 / Z; b.g = W / 2 - (W / 2 - 8) * b.k; b.d = W / 2 + (W / 2 - 8) * b.k; b.h = PIED + (130 - PIED) * b.k; b.b = PIED + (520 - PIED) * b.k; });
  const chiffre = (fort, e, n, coul, t) => { if (S.reglages.degats ? S.reglages.degats === 1 && fort : true) chiffres.ajoute(xE(e) + fxRng.range(-50, 40), yE(e) + fxRng.range(-60, 20), court(n), { color: coul, size: t, life: 0.7 }); };
  const eclat = (x, y, n, coul, v = 420) => fx2d.burst({ x, y, count: n, colors: [coul, '#ffffff'], speed: [90, v], size: [4, 11], life: [0.25, 0.6] });

  const EMET = {
    siegeCommence(q) { range(q); annonce(`Siège n° ${q.n}`, 'TOUTE TON ARMÉE SE LÈVE', PAL.secondary, 1.8); sfx.powerup(); tone({ type: 'sawtooth', freq: 60, to: 130, dur: 1.6, vol: 0.2 }); },
    siegeVague(v) {
      for (const e of B.ennemis) e.entree = 1;
      B.arrive = v < 3 ? -1 : 0; // le chef fait son entrée pendant que la bataille continue
      if (v < 3) annonce(`Vague ${v + 1}`, `${SIEGE.vagues[v]} ENNEMIS`, PAL.danger, 1.1);
      else { annonce(ESP[R.siege.chef].nom, 'LE CHEF DU SIÈGE', PAL.danger, 1.8); juice.shake(0.8); tone({ type: 'sawtooth', freq: 90, to: 38, dur: 1.2, vol: 0.28 }); }
      tone({ type: 'sawtooth', freq: 150, to: 220, dur: 0.5, vol: 0.13 });
    },
    siegeFrappe({ duree, combo }) { B.coup = 0; B.coupDur = duree; B.combo = combo; },
    siegeDegats({ e, n, crit, gros }) {
      B.ennemis[e.i].touche = 1;
      chiffre(gros || crit, e, n, gros ? '#ffffff' : crit ? '#ffd84d' : '#ffffff', gros ? 34 : crit ? 26 : 18);
      eclat(xE(e), yE(e), gros ? 26 : crit ? 12 : 5, coulArme(), gros ? 800 : 420);
      if (!gros) tone({ noise: true, freq: 1700, to: 220, dur: 0.08, vol: crit ? 0.14 : 0.07 });
    },
    siegeCoup({ s, e, n, crit }) {
      B.soldats[s.i].r = 0;
      B.ennemis[e.i].touche = 1;
      eclat(xE(e), yE(e), crit ? 9 : 4, AURA[look(s.id)]);
      if (crit || fxRng.next() < 0.3) chiffre(crit, e, n, crit ? '#ff9af0' : '#d3b4ff', crit ? 19 : 14);
      if (typeDe(ESP[s.id]) === 'seisme') juice.shake(0.12);
      if (B.chaud <= 0) { B.chaud = 0.09; tone({ noise: true, freq: fxRng.range(700, 1500), to: 200, dur: 0.07, vol: 0.06 }); }
    },
    siegeTape({ e, n }) { B.ennemis[e.i].touche = 1; chiffre(false, e, n, '#ffffff', 15); eclat(xE(e), yE(e), 5, '#ffffff'); tone({ type: 'triangle', freq: 760, to: 420, dur: 0.05, vol: 0.09 }); },
    siegeVole(s) { B.soldats[s.i].r = 0; B.blesse = 1; },
    siegeBlesse(e) { B.ennemis[e.i].r = 0; B.blesse = 1; if (e.chef) juice.shake(0.3); },
    siegeMort(e) {
      if (e.chef) { const f = ESP[e.id]; const k = kE(e); photographie(f.corps, f.feu ?? f.oeil, (c) => dessineMonstre(c, f, { t: 0.5, a: 0, pose: 0, flash: 0.3, echelle: k }), PHOTO); }
      if (B.morts.length > 10) B.morts.shift();
      B.morts.push({ id: e.id, x: xE(e), z: e.z, k: kE(e), chef: e.chef, t: 0 });
      Object.assign(B.ennemis[e.i], { entree: 1, r: -1, u: null, touche: 0 });
      eclat(xE(e), yE(e), e.chef ? 90 : 10, '#a56bff', e.chef ? 900 : 380);
      tone({ noise: true, freq: 500, to: 80, dur: 0.18, vol: 0.1 });
    },
    siegePiege(g) { for (const e of B.ennemis) if (g.k === 'meute') e.entree = 1; juice.shake(0.5); tone({ type: 'square', freq: 190, to: 90, dur: 0.5, vol: 0.14 }); },
    siegeFinPiege({ k, brise }) {
      if (brise) { sfx.powerup(); juice.flash('#ffffff', 0.25, 0.3); } else if (k === 'explosion') { juice.flash('#ff7a3a', 0.6, 0.6); juice.shake(1); sfx.explode(); }
    },
    siegeAssaut() {
      for (const s of B.soldats) s.r = 0;
      juice.flash('#c59aff', 0.55, 0.6);
      juice.shake(1);
      juice.hitstop(0.14);
      sfx.explode();
      for (let i = 0; i < 5; i++) eclat(520 + i * 80, PIED - 60 - (i % 2) * 120, 16, i % 2 ? '#c59aff' : '#5fe3ff', 900);
    },
    siegeGagne() { annonce('Siège brisé !', 'TON ARMÉE TRIOMPHE', PAL.secondary, 2.6); juice.flash('#ffe2a0', 0.7, 0.9); juice.shake(1); sfx.powerup(); tone({ type: 'triangle', freq: 260, to: 1040, dur: 1, vol: 0.2 }); },
    siegePerdu() { annonce('L’armée recule', 'TU NE PERDS RIEN', PAL.danger, 1.9); sfx.lose(); },
  };

  /** Bouton « À l'assaut ! » : l'armée s'élance, puis les règles donnent le coup. */
  function lance() {
    const q = R.siege;
    if (!q || q.phase !== 'combat' || q.charge < 1 || B.elan > 0) return tone({ type: 'square', freq: 160, to: 110, dur: 0.09, vol: 0.12 });
    B.elan = ELAN;
    tone({ type: 'sawtooth', freq: 120, to: 700, dur: 0.45, vol: 0.2 });
  }

  /** Renvoie vrai quand les règles doivent avancer. */
  function maj(dt) {
    chiffres.maj(dt);
    const q = R.siege;
    B.t += dt;
    B.chaud -= dt;
    B.vie = damp(B.vie, q.vie / q.max, 6, dt);
    B.horde = damp(B.horde, horde(q), 7, dt);
    B.blesse = damp(B.blesse, 0, 7, dt);
    if (B.coup >= 0 && (B.coup += dt / B.coupDur) >= 1) B.coup = -1;
    for (let i = B.morts.length - 1; i >= 0; i--) if ((B.morts[i].t += dt / (B.morts[i].chef ? 1.8 : 0.8)) >= 1) B.morts.splice(i, 1);
    const enCombat = q.phase === 'combat';
    for (const s of q.soldats) {
      const b = B.soldats[s.i];
      b.app = Math.min(1, b.app + dt * 2.6);
      if (b.r >= 0 && (b.r += dt / 0.5) >= 1) b.r = -1;
      const arret = s.pris && q.piege?.k === 'cocon';
      const u = avance(b.u, b.r, s.t, 0.4, enCombat && s.cible >= 0 && !arret && q.piege?.k !== 'duel');
      if (u === 0.45 && b.r < 0) b.r = u;
      b.u = B.elan > 0 && !arret ? Math.max(-1, -B.elan / ELAN) : u;
    }
    if (B.arrive >= 0 && q.ennemis[0].chef && q.ennemis[0].ne <= 0) {
      const { choc, son } = ENTREES[ESP[q.ennemis[0].id].corps];
      const avant = B.arrive;
      B.arrive += dt / 1.2;
      if (avant < choc && B.arrive >= choc) { juice.shake(1); tone({ noise: true, freq: son[0], to: son[1], dur: son[2], vol: 0.24 }); }
      if (B.arrive >= 1) B.arrive = -1;
    }
    for (const e of q.ennemis) {
      const b = B.ennemis[e.i];
      b.touche = damp(b.touche, 0, 12, dt);
      if (e.vivant && e.ne <= 0) b.entree = damp(b.entree, 0, 6, dt);
      if (b.r >= 0 && (b.r += dt / 0.5) >= 1) b.r = -1;
      b.u = e.vivant && e.ne <= 0 ? avance(null, b.r, e.t, 0.45, enCombat) : null;
    }
    if (B.elan > 0) { B.elan -= dt; if (B.elan <= 0) A.assaut(); return false; }
    return true;
  }
  const horde = (q) => {
    if (q.vague < 0) return 1;
    let v = 0;
    if (q.vague === 3) return Math.max(0, q.ennemis[0].chef ? q.ennemis[0].vie / q.ennemis[0].max : 0);
    for (const e of q.ennemis) if (e.vivant) v += e.vie;
    return (v + q.reserve * q.vieMonstre) / (SIEGE.vagues[q.vague] * q.vieMonstre);
  };

  // ---------- Dessin ----------
  const o = { t: 0, a: 0, pose: 0, ombre: true, forme: 0, echelle: 1, flash: 0, leger: true };
  function soldat(q, i) {
    const s = q.soldats[i];
    const b = B.soldats[i];
    if (b.app <= 0) return;
    const e = ESP[s.id];
    const type = typeDe(e);
    const v = mouvement(type, b.u, enFilm(s.id));
    const but = B.elan > 0 || !s.cible || s.cible < 0 ? q.ennemis[i % 6] : q.ennemis[s.cible];
    const vole = s.pris && q.piege?.k === 'vol';
    const contact = vole ? HEROS_X - 80 : but.x - 40 - Math.min(150, largeur(s.id) * b.k * 0.34);
    const px = b.x + v.a * (contact - b.x);
    const av = clamp(v.a, 0, 1);
    const z = b.z + (but.z - b.z) * av;
    const h = v.h * 1.3 + (1 - b.app) * -40;
    const y = solY(z);
    const k = b.k * (solK(z) / solK(b.z));
    ctx.save();
    ctx.globalAlpha = b.app * (q.piege?.k === 'duel' ? 0.45 : 1);
    ombreSol(ctx, px, y + 2, assise(s.id) * k, v.alpha, Math.max(0, h));
    if (vole) halo(ctx, px, y - 90, 150, '#ff2a4a', 0.8);
    ctx.save();
    ctx.globalAlpha *= v.alpha;
    ctx.translate(px, y - h);
    ctx.scale(-k * v.sx, k * v.sy * (0.3 + 0.7 * b.app));
    ctx.rotate(-v.rot);
    ctx.translate(-milieu(s.id), 0);
    o.t = B.t + i * 1.7; o.pose = v.pose; o.u = b.u; o.court = b.app < 1; o.ombre = true; o.forme = look(s.id); o.echelle = 1 / (e.boss ? 1.5 : 1); o.flash = 0;
    dessineMonstre(ctx, e, o);
    ctx.restore();
    if (b.u !== null) {
      const [tx, ty] = gueule(s.id, b.u);
      const loin = deLoin(type);
      effet(ctx, type, b.u, loin && type !== 'seisme' ? px - (tx - milieu(s.id)) * k : px, type === 'seisme' ? PIED : loin ? y - h - ty * k : y - 70 * k, vole ? HEROS_X : but.x, vole ? PIED - 110 : solY(but.z) - 90, AURA[look(s.id)], B.t, 0.8 + taille(s.id) * 0.5, y, vole ? PIED : solY(but.z));
    }
    if (s.pris && q.piege?.k === 'cocon') {
      const hh = Math.max(70, taille(s.id) * 130) * solK(b.z);
      ctx.beginPath(); ctx.ellipse(px, y - hh, hh * 0.72, hh * 1.05, 0, 0, TAU); ctx.fillStyle = '#f4ecffd8'; ctx.fill();
      for (let j = 0; j < 6; j++) ligne(ctx, '#b9a6d8', 3, px - hh * 0.66, y - hh * 1.7 + j * hh * 0.27, px + hh * 0.66, y - hh * 1.6 + ((j * 3) % 6) * hh * 0.25);
    }
    ctx.restore();
  }
  function ennemi(q, i) {
    const e = q.ennemis[i];
    const b = B.ennemis[i];
    if (!e.vivant || e.ne > 0) return;
    const f = ESP[e.id];
    const type = typeDe(f);
    const v = mouvement(type, b.u, enFilm(e.id));
    const q0 = e.chef && B.arrive >= 0 ? B.arrive : -1;
    const haut = hautE(e);
    const E = q0 >= 0 ? entree(f.corps, q0, haut, B.t) : null;
    const x = xE(e) + (E ? E.x : b.entree * 420) - v.a * (xE(e) - HEROS_X - 60) * 0.85;
    const y = solY(e.z);
    const k = kE(e);
    if (E) { ctx.save(); ctx.translate(0, y - PIED); entreeFond(ctx, f.corps, q0, xE(e), haut, E.h, f.feu ?? f.oeil, B.t); ctx.restore(); }
    ctx.save();
    if (!E?.sous) ombreSol(ctx, x, y, assise(e.id) * k * (f.boss ? 1.5 : 1), v.alpha, v.h + (E ? E.h : 0));
    if (E?.sous) { ctx.beginPath(); ctx.rect(-2000, -2000, 5000, 2000 + y + 6); ctx.clip(); }
    if (e.chef && !E) halo(ctx, x, y - 200, 330, q.piege ? '#ff7a3a' : PAL.danger, 0.4 + 0.1 * Math.sin(B.t * 4));
    ctx.globalAlpha = v.alpha * (E ? E.alpha : 1);
    ctx.translate(x, y - v.h + (E ? E.sous - E.h : 0));
    if (E) { ctx.rotate(E.rot); ctx.scale(E.sx, E.sy); }
    ctx.scale(v.sx, v.sy * (1 - b.touche * 0.04));
    ctx.rotate(-v.rot + b.touche * 0.04);
    o.t = B.t + i; o.pose = v.pose; o.u = E?.u ?? b.u; o.court = !E && b.entree > 0.04; o.ombre = false; o.forme = 0; o.echelle = k; o.flash = b.touche * 0.8;
    dessineMonstre(ctx, f, o);
    ctx.restore();
    if (E) { ctx.save(); ctx.translate(0, y - PIED); entreeDevant(ctx, f.corps, q0, xE(e), haut, f.feu ?? f.oeil, B.t); ctx.restore(); }
    if (b.u !== null) { const [tx, ty] = gueule(e.id, b.u); const kk = k * (f.boss ? 1.5 : 1); effet(ctx, type, b.u, deLoin(type) && type !== 'seisme' ? x + tx * kk : x, type === 'seisme' ? PIED : y - v.h - ty * kk, HEROS_X - 60, PIED - 110, f.feu ?? f.oeil, B.t, e.chef ? 2 : 0.9, y, PIED); }
    if (e.chef && q.piege?.k === 'glace') { halo(ctx, x, y - 220, 380, '#7fe3ff', 0.8); for (let j = 0; j < 9; j++) { const a = (j / 9) * TAU; const gx = x + Math.cos(a) * 210; const gy = y - 230 + Math.sin(a) * 240; dur(ctx, [gx, gy - 60, gx + 28, gy, gx, gy + 56, gx - 28, gy]); ctx.fillStyle = j % 2 ? '#d8f6ffb0' : '#8fdcffa0'; ctx.fill(); } }
    if (!e.chef && b.entree < 0.3 && e.vie < e.max) jauge(x - 50, y - hautE(e) - 34, 100, 11, e.vie / e.max, '#ff6a6a');
  }
  function mort(m) {
    const y = solY(m.z);
    ctx.save();
    ctx.translate(0, y - PIED);
    if (m.chef) { // le chef a droit à sa vraie mort ; pour la foule, une fumée suffit
      const f = ESP[m.id];
      ctx.translate(m.x, PIED); ctx.scale(1 / PHOTO, 1 / PHOTO); ctx.translate(-m.x, -PIED);
      dessineMort(ctx, f.corps, m.t * 1.6, 1.6, m.x, assise(m.id) * m.k * 1.5 * PHOTO, f.feu ?? f.oeil, B.t);
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - m.t * 1.5);
    ctx.translate(m.x + m.t * 40, PIED);
    ctx.rotate(m.t * 0.5);
    o.t = B.t; o.pose = 0; o.u = null; o.court = false; o.ombre = false; o.echelle = m.k; o.flash = 0;
    dessineMonstre(ctx, ESP[m.id], o);
    ctx.restore();
    dissipe(ctx, m.x, m.t, 70 * m.k * (m.chef ? 2.4 : 1));
    ctx.restore();
  }
  function banniere(i, x, z, coul, k = 1) {
    const y = solY(z);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(solK(z) * k, solK(z) * k);
    ligne(ctx, '#1a1230', 11, 0, 0, 0, -450);
    ligne(ctx, '#7a68a8', 4, -2, 0, -2, -450);
    ctx.beginPath();
    ctx.moveTo(4, -444);
    for (let j = 1; j <= 6; j++) ctx.lineTo(4 + j * 19, -444 + Math.sin(B.t * 3 + i + j * 0.7) * 2.2 * j);
    for (let j = 6; j >= 0; j--) ctx.lineTo(4 + j * 19 - (j === 6 ? 0 : 0), (j === 3 ? -250 : -290) + Math.sin(B.t * 3 + i + j * 0.7) * 2.2 * j);
    ctx.closePath();
    ctx.fillStyle = melange(coul, '#140b28', 0.45); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = coul; ctx.stroke();
    const d = Math.sin(B.t * 3 + i + 2) * 6;
    dur(ctx, [38, -392 + d, 50, -368 + d, 62, -400 + d, 74, -368 + d, 86, -392 + d, 80, -338 + d, 44, -338 + d]); // une couronne
    ctx.fillStyle = '#ffffffd0'; ctx.fill();
    ctx.restore();
  }
  const bannieres = (n) => Math.min(6, n);

  /** Dans le repère de la scène, décor déjà dessiné. */
  function dessine() {
    const q = R.siege;
    ctx.save();
    ctx.translate(W / 2, PIED);
    ctx.scale(Z, Z);
    ctx.translate(-W / 2, -PIED);
    const nb = bannieres(S.sieges + (q.phase === 'fin' && q.res?.gagne ? 0 : 1));
    for (let i = 0; i < nb; i++) banniere(i, -260 + i * 118, 3.3, MONDES[SIEGE.mondes[i]].lueur);
    for (const m of B.morts) mort(m);
    for (const r of B.ordre) {
      if (r.g === 's') { const b = B.soldats[r.i]; const but = q.ennemis[Math.max(0, q.soldats[r.i].cible)]; const av = b.u === null || deLoin(typeDe(ESP[q.soldats[r.i].id])) ? 0 : 1 - Math.abs(b.u); r.z = b.z + (but.z - b.z) * av; } else if (r.g === 'e') r.z = q.ennemis[r.i].z;
    }
    // tri par insertion : la liste est presque toujours déjà dans l'ordre
    const l = B.ordre;
    for (let i = 1; i < l.length; i++) { const r = l[i]; let j = i; while (j > 0 && l[j - 1].z < r.z) { l[j] = l[j - 1]; j--; } l[j] = r; }
    for (const r of l) {
      if (r.g === 's') soldat(q, r.i);
      else if (r.g === 'e') ennemi(q, r.i);
      else {
        const fente = elan(B.coup);
        const x = HEROS_X + fente * 90 + (B.elan > 0 ? (1 - B.elan / ELAN) * 160 : 0);
        ctx.save();
        ctx.translate(x, PIED);
        halo(ctx, 0, -130, 190, coulRang() ?? '#a56bff', 0.45);
        ombreSol(ctx, 2, 1, 62);
        ctx.scale(1.35, 1.35);
        dessineRoi(ctx, { t: B.t, k: B.coup, combo: B.combo, course: B.elan > 0 ? 1 : 0, aura: null, tenue: S.tenue, scene: true });
        ctx.restore();
      }
    }
    if (q.piege?.k === 'explosion') {
      const k = 1 - q.piege.t / q.piege.max;
      for (let i = 0; i < 7; i++) { const x = -230 + i * 92; const y = PIED - 560 + k * (380 + (i % 3) * 50); halo(ctx, x + 60, y - 70, 60, '#ff7a3a', 0.6); halo(ctx, x, y, 74, '#ff7a3a', 1); halo(ctx, x, y, 34, '#fff0b8', 1); }
    }
    fx2d.draw(ctx);
    chiffres.dessine(ctx);
    ctx.restore();
    if (B.blesse > 0.05) { ctx.globalAlpha = B.blesse * 0.16; ctx.fillStyle = PAL.danger; ctx.fillRect(-20, -20, W + 40, HAUT + 40); ctx.globalAlpha = 1; }
  }

  function haut() {
    const q = R.siege;
    txt(`Siège n° ${q.n}`, W / 2, 24, 20, PAL.secondary, 'center', 900);
    for (let i = 0; i < 4; i++) {
      const x = W / 2 - 54 + i * 36;
      const c = i < q.vague ? PAL.secondary : i === q.vague ? '#ffffff' : '#ffffff40';
      if (i === 3) { dur(ctx, [x, 38, x + 9, 47, x, 56, x - 9, 47]); ctx.fillStyle = i === q.vague ? PAL.danger : c; ctx.fill(); } else { ctx.beginPath(); ctx.arc(x, 47, 5.5, 0, TAU); ctx.fillStyle = c; ctx.fill(); }
    }
    if (q.vague >= 0 && q.phase !== 'fin') {
      const chef = q.vague === 3;
      txt(chef ? ESP[q.chef].nom : `Vague ${q.vague + 1} sur 3`, W / 2, 74, 16, '#ffffff', 'center', 800);
      jauge(W / 2 - 160, 88, 320, 13, B.horde, PAL.danger);
    }
    const g = q.piege;
    if (g) {
      cadre(110, 112, 320, 62, '#0b0814e0', '#ff9a4d', 12, 2.4);
      txt(g.nom, W / 2, 130, 20, '#ffffff', 'center', 900);
      txt(g.tapes > 0 ? `${g.aide} (${g.tapes})` : g.aide, W / 2, 151, 15, '#ffd2a8', 'center', 700, 300);
      jauge(126, 164, 288, 4, g.t / g.max, '#ff9a4d');
    }
  }

  /** Le bas de l'écran : vie de l'armée, puis qui fait quoi. */
  function panneau() {
    const q = R.siege;
    txt('Ton armée', 24, 582, 19, PAL.fg, 'left', 900);
    txt(`${q.soldats.length} ombre${q.soldats.length > 1 ? 's' : ''}`, 516, 582, 17, PAL.primary, 'right', 800);
    jauge(24, 600, 492, 14, B.vie, B.vie > 0.35 ? '#46d08a' : PAL.danger);
    let max = 1;
    for (const s of q.soldats) max = Math.max(max, s.degats);
    q.soldats.forEach((s, i) => {
      const x = 25 + (i % 9) * 55;
      const y = 734 + Math.floor(i / 9) * 66;
      cadre(x, y, 50, 60, s.pris ? '#4a1428' : '#17122e', s.degats === max && max > 1 ? PAL.secondary : '#ffffff28', 6, 1.6);
      ctx.drawImage(vueOmbre(ESP[s.id], true, look(s.id)), x + 1, y + 1, 48, 43);
      jauge(x + 6, y + 49, 38, 5, s.degats / max, AURA[look(s.id)]);
    });
  }
  function boutonAssaut({ x, y, w, h }) {
    const q = R.siege;
    if (!q) return; // la bataille vient de finir : la liste des boutons date de l'image d'avant
    const pret = q.charge >= 1 && q.phase === 'combat';
    const p = pret ? 1 + 0.02 * Math.sin(B.t * 9) : 1;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(p, p);
    ctx.translate(-x - w / 2, -y - h / 2);
    if (pret) halo(ctx, x + w / 2, y + h / 2, 280, '#a56bff', 0.7, 80);
    cadre(x, y, w, h, '#1b1436', pret ? '#ffffff' : '#6a55b0', 16, pret ? 3.4 : 2);
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 3, y + 3, (w - 6) * q.charge, h - 6); ctx.clip();
    cadre(x + 3, y + 3, w - 6, h - 6, pret ? '#7a3dff' : '#4a2f9c', null, 14);
    ctx.restore();
    txtBord('À l’assaut !', x + w / 2, y + h / 2 - (pret ? 9 : 0), pret ? 38 : 32, pret ? '#ffffff' : '#b9a8e8');
    if (pret) txt('toute l’armée frappe d’un coup', x + w / 2, y + h - 18, 15, '#ffffffd0', 'center', 700);
    ctx.restore();
  }

  /** L'écran avant (ou après) la bataille. */
  function affiche(res) {
    const ok = M.siegeOuvert();
    const f = M.siege(res ? res.n : undefined);
    const m = MONDES[f.monde];
    ctx.fillStyle = '#0a0718';
    ctx.fillRect(0, 0, W, 960);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, 520); ctx.clip();
    dessineDecor(ctx, decor(m, LOOK), 0);
    ctx.fillStyle = '#0a071860'; ctx.fillRect(0, 0, W, 520);
    const vaincu = res?.gagne;
    halo(ctx, 350, 300, 330, vaincu ? '#7a3dff' : PAL.danger, 0.55);
    ctx.translate(360, 508);
    ctx.scale(0.92, 0.92);
    o.t = B.t; o.pose = undefined; o.ombre = !!vaincu; o.forme = 0; o.echelle = echelle({ id: f.chef }) * 0.95; o.flash = 0;
    ombreSol(ctx, 0, 0, 120);
    dessineMonstre(ctx, ESP[f.chef], o);
    ctx.restore();
    o.pose = 0;
    const g = ctx.createLinearGradient(0, 400, 0, 522);
    g.addColorStop(0, '#0a071800'); g.addColorStop(1, '#0a0718');
    ctx.fillStyle = g; ctx.fillRect(0, 400, W, 124);
    txtBord(res ? (vaincu ? 'Siège brisé !' : 'L’armée a reculé') : `Siège n° ${f.n}`, W / 2, 52, 42, '#ffffff');
    txt(`${m.nom}  ·  ${ESP[f.chef].nom}`, W / 2, 92, 18, '#ffffffd0', 'center', 700);
    if (res) {
      cadre(44, 536, 452, 132, '#0b0814', vaincu ? '#8dffb0' : '#ff8a96', 14, 2.4);
      if (vaincu) {
        txt(`+${court(res.or)} or`, W / 2, 566, 28, PAL.secondary, 'center', 900);
        txt(res.montees ? `${res.montees} ombre${res.montees > 1 ? 's ont gagné' : ' a gagné'} au moins un niveau` : 'XP pour toutes tes ombres', W / 2, 600, 19, PAL.fg, 'center', 700);
        txt(`Une nouvelle bannière flotte dans ton armée  ·  ${Math.round(res.duree)} s`, W / 2, 636, 16, '#d9c2ff', 'center', 600, 430);
      } else {
        txt(res.vague === 3 ? `Il restait ${Math.max(1, Math.round(res.reste * 100))} % de vie au chef` : `Tombée à la vague ${res.vague + 1}`, W / 2, 570, 22, '#ffffff', 'center', 800);
        txt('Tu n’as rien perdu.', W / 2, 602, 18, DOUX, 'center', 600);
        txt('Fais monter tes ombres, puis retente quand tu veux.', W / 2, 634, 17, DOUX, 'center', 600);
      }
    } else {
      const n = Object.keys(S.ombres).length;
      const r = f.total / M.dpsArmee();
      const [avis, coul] = r < 60 ? ['Ton armée est prête', '#8dffb0'] : r < 100 ? ['Ce sera serré', PAL.secondary] : ['Trop tôt, renforce tes ombres', '#ff8a96'];
      cadre(44, 536, 452, 132, '#0b0814', coul, 14, 2.4);
      txt(ok ? avis : `Prochain siège : passe le portail ${f.p}`, W / 2, 564, 25, ok ? coul : PAL.fg, 'center', 900, 430);
      txt(`Tes ${n} ombres se battent toutes ensemble`, W / 2, 598, 18, PAL.fg, 'center', 700);
      txt('3 vagues, puis un chef géant. Rien à perdre.', W / 2, 624, 16, DOUX, 'center', 600);
      txt('Gains : or, XP pour toutes, une bannière', W / 2, 648, 16, DOUX, 'center', 600);
    }
    txt('Bannières', 44, 716, 18, PAL.fg, 'left', 900);
    for (let i = 0; i < 6; i++) {
      const x = 170 + i * 56;
      const a = i < S.sieges;
      const c = a ? MONDES[SIEGE.mondes[i]].lueur : '#ffffff30';
      dur(ctx, [x, 694, x + 36, 694, x + 36, 740, x + 18, 728, x, 740]);
      ctx.fillStyle = a ? melange(c, '#140b28', 0.4) : '#17122e'; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = c; ctx.stroke();
      if (a) { dur(ctx, [x + 9, 704, x + 14, 711, x + 18, 702, x + 22, 711, x + 27, 704, x + 25, 720, x + 11, 720]); ctx.fillStyle = '#ffffff'; ctx.fill(); }
    }
  }
  const DOUX = melange(PAL.fg, PAL.bg, 0.35);
  return { EMET, B, maj, lance, dessine, haut, panneau, boutonAssaut, affiche };
}
