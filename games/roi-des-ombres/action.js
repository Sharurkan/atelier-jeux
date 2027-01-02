// La logique de chaque pas : attaques, portails, entrées, morts. update() est ici.
import { juice, fx2d, clamp, damp, input } from '@kit/index.js';
import { dieuFilme } from './pantins-mythes.js';
import { son, sonAttaque, sonCloche, sonEntree, sonCri, sonArrivee, prepareArrivee, surveilleSon } from './sons.js';
import { ESP } from './donnees.js';
import { typeDe, PIED } from './combat.js';
import { effaceMarques, ENTREES, marque, majMarques } from './theatre.js';
import { decor, dessineDecor, precharge, SOL } from './decor.js';
import { devance } from './lumiere.js';
import { taille, HEROS, largeur } from './boss.js';
import { dessineMonstre } from './monstres.js';
import { halo } from './trait.js';
import { porte, preparePorte } from './portes.js';
import { parole } from './paroles.js';
import { DUREE_EVOLUTION, DUREE_VOYAGE, DUREE_GLOIRE } from './recits.js';
import { DUREE_NOM } from './tableaux.js';
import { R, anim, S, TUNING, PAL, M, LOOK, ctx, W, cam, ex, chiffres, solX, game, A, partie, sauver, OR_INFINI, tranches } from './etat.js';
import { annonce, EMET, majSysteme, majRang } from './effets.js';
import { ouvreEcran } from './navigation.js';
import { majCompteur } from './suivi.js';
import { listeBoutons, ombreVue, grimpe } from './boutons.js';
import { commandes } from './commandes.js';
import { echelle, txtBord, txt } from './outils.js';
import { tour, look } from './scene.js';
import { RIDEAU } from './ecrans.js';
import { majSpectacle } from './mise-en-scene.js';
import { arene, bataille, recits, cartes, salle_, descente, hall, journal, tableaux } from './lieux.js';
import { commencer, salue } from './accueil.js';
import { enMain } from './objets.js';
import { ETOILES_EVEIL } from './auras.js';
import { CORROMPU, sceauSol, graveSceau, cloche } from './formes.js';

// ---------- Logique ----------
export const absente = (i) => R.piege?.k === 'duel' || R.ennemi?.special === 'rival' || R.ennemi?.regle === 'seul' || (R.ennemi?.regle === 'duo' && i > 1) || R.foudre.i === i;
/** L'élan part juste avant le coup que la logique va donner : l'image touche quand les dégâts tombent. */
export function avance(u, retour, reste, elan, pret) {
  if (retour >= 0) return retour;
  if (pret && reste < elan) return -Math.max(0, reste) / elan;
  return u !== null && u < 0 && u > -0.6 ? 0.45 : null; // cible perdue en plein élan : on revient
}
let jouent = 0; // dieux en plein geste : 2 pendant l'élan, 1 pendant le retour
/** Un dieu va toujours au bout de son geste, même quand ses coups tombent plus vite. À plusieurs, le suivant part quand le premier a frappé, et c'est au tour de qui attend depuis le plus longtemps. */
function majDieu(i, dt, pret) {
  const r = anim.relais; let u = anim.uo[i];
  if (u === null) {
    if (!pret || R.coupsOmbres[i] > (r ? 9 : 0.46)) return;
    if (r) { if (jouent > 1) return; for (let j = 0; j < 6; j++) if (j !== i && ESP[S.equipe[j]]?.mythe && anim.uo[j] === null && (anim.joue[j] < anim.joue[i] || (anim.joue[j] === anim.joue[i] && j < i))) return; }
    u = -1; anim.joue[i] = anim.t; jouent += 2;
    sonAttaque(typeDe(ESP[S.equipe[i]]), { vol: r ? 0.8 : 0.9, hauteur: dieuFilme(S.equipe[i]) ? 1 : 1.3 }); // le coup est à 0,72 s dans le son, comme dans le geste
  } else if (u < 0) { u = pret ? Math.min(0, u + dt / (dieuFilme(S.equipe[i]) ? 0.72 : 0.46)) : 0.45; } else u += dt / (dieuFilme(S.equipe[i]) ? 0.95 : r ? 0.8 : 0.56);
  anim.ombres[i] = u >= 0 && u < 1 ? u : -1; anim.uo[i] = u >= 1 ? null : u;
}
function majAttaques(dt) {
  const combat = R.phase === 'combat' && !!R.ennemi;
  let dieux = 0; jouent = 0;
  for (let i = 0; i < anim.ombres.length; i++) if (ESP[S.equipe[i]]?.mythe) { dieux++; if (anim.uo[i] !== null) jouent += anim.uo[i] < 0 ? 2 : 1; }
  anim.relais = dieux > 1;
  for (let i = 0; i < anim.ombres.length; i++) {
    const e = ESP[S.equipe[i]];
    if (!e) { anim.ombres[i] = -1; anim.uo[i] = null; continue; }
    if (e.mythe) { majDieu(i, dt, combat && !absente(i) && !(R.piege?.k === 'cocon' && R.piege.cible === i)); continue; }
    if (anim.ombres[i] >= 0) { anim.ombres[i] += dt / Math.min(0.55, 0.52 / e.vit); if (anim.ombres[i] >= 1) anim.ombres[i] = -1; }
    const u = avance(anim.uo[i], anim.ombres[i], R.coupsOmbres[i], Math.min(0.42, 0.44 / e.vit), combat && !absente(i) && !(R.piege?.k === 'cocon' && R.piege.cible === i));
    if (u === 0.45 && anim.ombres[i] < 0) anim.ombres[i] = u;
    anim.uo[i] = u;
  }
  const gros = combat && TUNING.attaques[typeDe(ESP[R.ennemi.id])]; // ces attaques durent plus longtemps qu'un coup de griffe ; les dégâts tombent au même moment
  if (anim.ennemi >= 0) { anim.ennemi += dt / (gros ? gros.retour : 0.5); if (anim.ennemi >= 1) anim.ennemi = -1; }
  const avant = anim.ue;
  anim.ue = combat ? avance(null, anim.ennemi, R.attE, gros ? gros.elan : 0.45, true) : null;
  const dieu = combat && ESP[R.ennemi.id].mythe;
  if (dieu && gros && avant === null && anim.ue !== null && anim.ue < 0) sonAttaque(typeDe(ESP[R.ennemi.id]), { vol: 1.3, hauteur: 0.72 / gros.elan });
  if (gros && avant !== null && avant < -0.44 && anim.ue >= -0.44) { // l'attaque part
    const b = R.ennemi.boss ? 1 : 0.6;
    if (!dieu) sonAttaque(typeDe(ESP[R.ennemi.id]), { vol: b });
    juice.shake(0.35 * b);
  }
}

/** Le nom d'un chef s'affiche, le sol tremble. */
export function presente(e, vol = 1) {
  if (e.boss || e.elite) {
    annonce(ESP[e.id].nom, e.mythe ? ESP[e.id].titre.toUpperCase() : e.special === 'tour' ? `LA TOUR, ÉTAGE ${e.etage}` : e.special === 'donjon' ? { chef: 'MAÎTRE DU DONJON', garde: 'GARDIEN DU DONJON', tresor: 'C’ÉTAIT UN PIÈGE', elite: 'CHAMPION' }[e.type] : e.second ? 'LE JUMEAU ARRIVE' : e.corrompu ? 'LIGNÉE D’OR' : e.boss ? 'GARDIEN DU MONDE' : 'BOSS DU PORTAIL', e.special === 'tour' ? PAL.secondary : PAL.danger, 1.7);
    juice.shake(0.5);
    son('chef', { vol });
  }
}

/** Le monde affiché : celui du portail qu'on quitte, jusqu'au milieu de la traversée. */
export const mondeVu = () => (anim.vu && (anim.saut || S.portail === anim.vu + 1) && !tour() && !R.siege && (R.phase === 'choix' || anim.scene || (anim.passe && anim.passe.t < TUNING.portail / 2)) ? M.monde(anim.vu) : M.monde());
// Le monde d'après se prépare pendant la fin du combat : un petit travail à la fois, une image sur deux.
const suite = { pour: null, n: 0 };
function prepareSuite() {
  if (tour() || R.siege || R.donjon) return;
  const m = anim.vu && M.monde() !== mondeVu() ? M.monde() : S.portail % 5 === 0 && !S.chasse && R.vague >= M.vagues() - 2 ? M.monde(S.portail + 1) : null;
  if (!m) return;
  if (suite.pour !== m) { suite.pour = m; suite.n = 0; }
  if (++suite.n % 2) return;
  if (suite.n === 2) return preparePorte(m);
  devance(precharge(m.fond)?.lumiere);
}
/** Portail suivant. Si le monde change, on traverse, sans que rien n'attende. */
export function traverse(p) {
  anim.apres = 0;
  if (tour() || R.siege || R.donjon || !anim.vu || (!anim.saut && p !== anim.vu + 1) || M.monde(anim.vu) === M.monde(p)) { anim.vu = 0; anim.saut = false; EMET.arrive(p); return; }
  preparePorte(M.monde(p));
  anim.passe = { t: 0, p, de: anim.vu };
  son('portail');
}
function majPasse(dt) {
  const a = anim.passe;
  const avant = a.t;
  a.t += dt;
  const mi = TUNING.portail / 2;
  if (avant < mi && a.t >= mi) {
    effaceMarques();
    juice.flash(M.monde().lueur, 0.45, 0.35);
    son('portailSort');
    EMET.arrive(a.p);
  }
  if (a.t >= TUNING.portail || R.siege || tour()) { if (a.t < mi) EMET.arrive(a.p); anim.passe = null; anim.vu = 0; anim.saut = false; }
}
const passeX = () => { const q = anim.passe.t / TUNING.portail; return q < 0.5 ? 480 : 60 - 620 * ((q - 0.5) / 0.5) ** 2; };
export function dessinePasse() {
  const q = anim.passe.t / TUNING.portail;
  const autre = decor(q < 0.5 ? M.monde(anim.passe.p) : M.monde(anim.passe.de), LOOK);
  porte(ctx, passeX(), PIED - 178, q < 0.5 ? Math.min(1, q / 0.2) : 1 - Math.max(0, (q - 0.8) / 0.2), M.monde(anim.passe.p), (q < 0.5 ? M.monde(anim.passe.p) : M.monde(anim.passe.de)).lueur, anim.t, (c) => {
    c.translate(W / 2, PIED); c.scale(1 / cam(), 1 / cam()); c.translate(-W / 2, -PIED);
    dessineDecor(c, autre, anim.defile);
  });
}
/** Pendant la traversée, le groupe s'enfonce dans le portail puis en ressort. Finir par ctx.restore(). */
export function groupe() {
  ctx.save();
  if (!anim.passe) return;
  const q = anim.passe.t / TUNING.portail;
  ctx.beginPath();
  if (q < 0.5) { ctx.rect(-2000, -1000, 2000 + passeX(), 3000); ctx.clip(); ctx.translate(820 * (q / 0.5) ** 2, 0); } else { ctx.rect(passeX(), -1000, 3000, 3000); ctx.clip(); ctx.translate(-420 * (1 - (q - 0.5) / 0.5) ** 2, 0); }
}

/** « Suis-moi » : il fait sonner sa clochette ; le monstre vaincu se calme, reçoit son ruban et s'incline. Les règles attendent, un toucher passe la scène. */
const NOUE = 0.46; // l'instant où le ruban se noue
function majScene(dt) {
  const a = anim.scene;
  dt *= a.v ?? 1;
  const avant = a.t;
  a.t += dt;
  const passe = (q) => avant < q * TUNING.leveToi && a.t >= q * TUNING.leveToi;
  if (passe(0.1)) sonCloche();
  if (passe(0.24)) sonCloche({ vol: 0.8, hauteur: 1.12 });
  if (passe(NOUE)) { fx2d.burst({ x: ex(), y: PIED - taille(a.id) * HEROS * 0.6, count: 46, colors: a.corrompu ? [CORROMPU.vif, CORROMPU.clair, '#ffffff'] : ['#2fd6c4', '#c4fbf3', '#ffe07a'], speed: [60, 320], life: [0.5, 1.2], size: [2, 6] }); son('succes', { vol: 0.7 }); sonCloche({ vol: 0.9, hauteur: 1.5 }); }
  chiffres.maj(dt);
  if (a.t >= TUNING.leveToi) { anim.scene = null; if (anim.apres) traverse(anim.apres); }
}
export function dessineScene() {
  const a = anim.scene;
  const q = a.t / TUNING.leveToi;
  const fin = clamp((q - 0.88) / 0.12, 0, 1);
  const coul = a.corrompu ? CORROMPU.vif : '#2fd6c4';
  ctx.globalAlpha = 0.55 * Math.min(1, q / 0.12) * (1 - fin); // tout s'assombrit, sauf eux
  ctx.fillStyle = '#0a1830';
  ctx.fillRect(-W, -W, W * 3, W * 3);
  ctx.globalAlpha = 1;
  const x = ex() - 10;
  const haut = taille(a.id) * HEROS * 1.1;
  halo(ctx, x, PIED - haut * 0.4, haut * 0.9 + 60, coul, 0.5 * clamp((q - 0.2) / 0.25, 0, 1) * (1 - fin));
  if (a.corrompu && !fin) { // le sceau se grave, puis elle en sort
    const p = (q - 0.08) / (TUNING.grave / TUNING.leveToi);
    const r = largeur(a.id) * 0.42 * echelle({ id: a.id }) * (ESP[a.id].boss ? 1.5 : 1);
    ctx.save(); ctx.translate(x, PIED + 2);
    if (p < 1) graveSceau(ctx, r, anim.t, p); else sceauSol(ctx, r, anim.t);
    ctx.restore();
  }
  const noue = q >= NOUE;
  const genou = clamp((q - 0.62) / 0.14, 0, 1) ** 0.7 * (1 - fin);
  const recule = (1 - clamp((q - 0.2) / 0.22, 0, 1)) * 0.06; // d'abord sur ses gardes
  ctx.save();
  ctx.translate(x + recule * 260 - (q < 0.34 ? Math.sin(anim.t * 40) * 1.6 * (1 - q / 0.34) : 0), PIED + 2);
  ctx.rotate(recule - 0.13 * genou); // il s'incline devant son dompteur
  ctx.scale(1, 1 - 0.13 * genou);
  dessineMonstre(ctx, ESP[a.id], { t: anim.t, a: 0, ombre: true, forme: a.corrompu ? 3 : look(a.id), sansSceau: true, sansRuban: !noue, echelle: echelle({ id: a.id }) });
  ctx.restore();
  // la clochette dans sa main, et les ondes qu'elle envoie
  const mx = TUNING.herosX + 72; const my = PIED - 196;
  const sonne = q < 0.42 ? 1 : Math.max(0, 1 - (q - 0.42) / 0.2);
  for (const d of [0.1, 0.17, 0.24, 0.31]) {
    const o = (q - d) / 0.3;
    if (o <= 0 || o >= 1) continue;
    ctx.globalAlpha = (1 - o) * 0.9; ctx.strokeStyle = coul; ctx.lineWidth = 7 * (1 - o) + 1.5;
    ctx.beginPath(); ctx.arc(mx, my + 14, 18 + o * 270, -0.75, 0.95); ctx.stroke();
  }
  ctx.globalAlpha = clamp(q / 0.06, 0, 1) * (1 - fin);
  halo(ctx, mx, my + 12, 46, '#ffe07a', 0.7);
  cloche(ctx, mx, my + 14, 17, Math.sin(anim.t * 17) * 0.55 * sonne);
  ctx.globalAlpha = 1;
}
export function texteScene() {
  const a = anim.scene;
  const q = a.t / TUNING.leveToi;
  const fin = clamp((q - 0.88) / 0.12, 0, 1);
  const e = clamp((q - 0.12) / 0.06, 0, 1);
  if (e <= 0) return;
  const nom = q > 0.6;
  ctx.save();
  ctx.globalAlpha = e * (1 - fin);
  ctx.translate(W / 2, 150);
  const k = 1 + 0.7 * (1 - e) ** 2;
  ctx.scale(k, k);
  halo(ctx, 0, 0, 230, a.corrompu ? CORROMPU.vif : '#139c90', 0.7, 60);
  txtBord('SUIS-MOI', 0, 0, 62, '#ffffff');
  ctx.restore();
  if (nom) { ctx.globalAlpha = clamp((q - 0.6) / 0.06, 0, 1) * (1 - fin); txtBord(ESP[a.id].nom, 142, 212, 30, a.corrompu ? CORROMPU.clair : '#c4fbf3'); txt(a.corrompu ? 'LIGNÉE D’OR APPRIVOISÉE' : 'NOUVEAU COMPAGNON', 142, 238, 16, '#ffffff', 'center', 800); if (Object.keys(S.ombres).length === 1) { txt('Il ne te craint plus.', 142, 266, 17, '#ffe9a8', 'center', 800); txt('Il te suit.', 142, 288, 17, '#ffe9a8', 'center', 800); } ctx.globalAlpha = 1; }
}

function majMort(dt) {
  if (anim.mort) { anim.mort.t += dt; if (!anim.mort.chef && anim.mort.t > anim.mort.d) anim.mort = null; }
}

/** L'arrivée d'un gardien : au choc, son nom, le son et la secousse. */
function majEntree(dt) {
  const e = R.ennemi;
  if (!e) { anim.intro = 0; return; }
  const { corps } = ESP[e.id];
  const { choc } = ENTREES[corps];
  const fort = anim.introD < TUNING.entree ? 0.75 : 1; // déjà connu : plus discret
  const avant = 1 - anim.intro / anim.introD;
  anim.intro = Math.max(0, anim.intro - dt);
  const q = 1 - anim.intro / anim.introD;
  if (avant < choc && q >= choc) {
    if (ESP[e.id].corps === 'dragon') marque('seisme', solX(ex()), '#ff9a5a', 170);
    presente(e, 0.6);
    game.annonce.d = Math.max(1.1, anim.intro + 0.3); game.annonce.y = 134; // au-dessus de sa tête, à la place de sa barre de vie
    const s = e.special ? null : parole(e.id, { encore: anim.tombe === e.id, retour: M.cycle() > 0, ombre: !!S.ombres[e.id] });
    if (s) game.parole = { s, t: 0, d: 2.2 };
    juice.shake(1);
    sonEntree(corps, { vol: fort });
  }
  if (avant < 0.72 && q >= 0.72) { juice.shake(0.7); if (ESP[e.id].mythe) { sonAttaque(typeDe(ESP[e.id]), { vol: 1.5 * fort }); prepareArrivee(e.id); } else sonCri(corps, { vol: fort }); } // il rugit
}

/** Un pas de combat : règles et animations ensemble. */
function avanceCombat(dt) {
  anim.ailes = damp(anim.ailes, S.tenue === 7 && R.charge >= 1 ? 1 : 0, 6, dt);
  if (anim.cine > 0) {
    anim.cine -= dt;
    if (anim.cine <= 0) { anim.cine = 0; anim.coup = 0.3; anim.coupDur = 0.5; anim.combo = 0; A.technique(); }
    return;
  }
  if (R.duel) { arene.maj(dt); partie.maj(dt); return; }
  if (anim.scene) { majScene(dt); return; }
  if (anim.intro > 0 && !R.siege) {
    majEntree(dt);
    if (anim.coup >= 0) { anim.coup += dt / anim.coupDur; if (anim.coup >= 1) anim.coup = -1; }
    for (let i = 0; i < anim.ombres.length; i++) { // les ombres finissent leur geste
      if (anim.ombres[i] >= 0) { anim.ombres[i] += dt / 0.5; if (anim.ombres[i] >= 1) anim.ombres[i] = -1; }
      anim.uo[i] = anim.ombres[i] >= 0 ? anim.ombres[i] : null;
    }
    majMort(dt);
    chiffres.maj(dt);
    return;
  }
  if (!R.siege || bataille.maj(dt)) partie.maj(dt);
  if (!R.siege) majCompteur(dt);
  if (anim.fige > 0) anim.fige -= dt; // critique : la pose tient un instant, sans toucher aux règles
  else if (anim.coup >= 0) { anim.coup += dt / anim.coupDur; if (anim.coup >= 1) anim.coup = -1; }
  if (!R.siege) majAttaques(dt);
  if (R.phase === 'marche' && !R.siege) anim.defile += dt * TUNING.courseVitesse;
  chiffres.maj(dt);
  majMarques(dt);
  prepareSuite();
  if (anim.passe) majPasse(dt);
  anim.touche = damp(anim.touche, 0, 14, dt);
  anim.recul = damp(anim.recul, 0, 9, dt);
  anim.blesse = damp(anim.blesse, 0, 8, dt);
  anim.entree = damp(anim.entree, 0, 9, dt);
  if (anim.eclair > 0) anim.eclair -= dt * 3.2;
  if (anim.rideau) { anim.rideau += dt; if (anim.rideau > RIDEAU) anim.rideau = 0; }
  anim.repli = damp(anim.repli, R.phase === 'repli' && !anim.rideau ? 1 : 0, 5, dt);
  anim.or = damp(anim.or, S.or, 10, dt);
  if (R.ennemi) anim.vieE = damp(anim.vieE, Math.max(0, R.ennemi.vie / R.ennemi.max), 7, dt);
  majMort(dt);
  if (anim.tresor && (anim.tresor.t += dt) > TUNING.tresor) anim.tresor = null;
  if (anim.leve) { anim.leve.t += dt; if (anim.leve.t > 1.5) anim.leve = null; }
}

export const evolutions = []; // en attente de leur scène
/** Vitesse d'une scène : entière la première fois, plus rapide ensuite. */
export function allure(k) { if (S.scenes.includes(k)) return TUNING.dejaVue; S.scenes.push(k); return 1; }
function montreEvolution() { const e = evolutions.shift(); if (e.roi) { game.recit = { t: 0, p: -1, fin: e.roi.dieux ? DUREE_GLOIRE + 1.5 : DUREE_GLOIRE, v: allure(`gloire:${e.k}`), cent: 1, ...e }; sauver(); return; } game.recit = { t: 0, p: -1, fin: DUREE_EVOLUTION, v: allure(e.cent ? `cent:${e.cent}` : ESP[e.id].boss ? `evo:${e.id}${e.forme}` : `evo:${e.forme}`), ...e }; sauver(); }
/** Première arrivée dans un monde : deux secondes de carte, une seule fois. */
let pretPour = 0;
function decouvre() {
  const p = S.portail;
  S.voyage = p;
  if (p < 2 || (p - 1) % 5 || p <= S.explore) return;
  game.recit = { t: 0, p, fin: DUREE_VOYAGE };
  sauver();
}
export function update(dt) {
  enMain.id = S.arme; enMain.calme = S.reglages.calme; enMain.eveil = S.armes[S.arme]?.et >= ETOILES_EVEIL;
  anim.t += dt;
  surveilleSon(dt);
  anim.repos = (game.mode === 'play' && game.ecran !== 'heros') || input.pointer.down || input.anyPressed() ? 0 : anim.repos + dt;
  anim.plante = damp(anim.plante, anim.repos > TUNING.plante ? 1 : 0, 5, dt);
  if (game.mode !== 'play') {
    anim.defile += dt * 60;
    if (input.pressed('action')) commencer();
    return;
  }
  S.joue += dt;
  journal.journee.maj(dt);
  majSpectacle(dt);
  listeBoutons();
  commandes(dt);
  if (game.recit) {
    const r = game.recit;
    const t0 = r.t;
    r.t += dt * (r.v ?? 1);
    if (r.mythe) { if (!t0) sonArrivee(r.id, { delai: 0.25 }); if (t0 < 2.7 && r.t >= 2.7) juice.shake(1); } else if (r.p < 0) { if (!t0) son('evolueMonte'); if (t0 < 0.75 && r.t >= 0.75) { son('leveSort'); if (r.cent) son('palier'); juice.shake(r.cent ? 1 : 0.7); } } else if (r.p === 0) { if (t0 < 1.9 && r.t >= 1.9) son('leveAppel', { vol: 0.8 }); if (t0 < 3.7 && r.t >= 3.7) { son('leveSort', { vol: 0.8 }); } } else if (t0 < 0.3 && r.t >= 0.3) son('portailSort', { vol: 0.8 });
    if (r.t >= r.fin) { game.recit = null; if (!r.p) salue(); }
    return;
  }
  if (S.portail % 5 === 0 && S.portail >= S.voyage && S.portail > S.explore - 1 && pretPour !== S.portail) { pretPour = S.portail; recits.prepare(S.portail + 1); } // les deux images de la carte, avant d'en avoir besoin
  if ((S.portail > S.voyage || evolutions.length) && !anim.passe && !anim.scene && !game.ecran && !game.eveil && !game.stats && !game.tenue && !game.absent && !game.reveil && !M.occupe() && !tour() && R.phase !== 'choix') { if (evolutions.length) montreEvolution(); else decouvre(); }
  if (game.tenue) {
    const x = game.tenue;
    if (x.t === 0) { son('tenue'); }
    x.t += dt;
    if (x.t > TUNING.tenue) game.tenue = null;
    return;
  }
  if (game.recu) game.recu.t += dt;
  if (game.ecran === 'fiche' || game.ecran === 'heros') cartes.maj(dt, input.pointer, anim.t);
  if (game.ecran === 'fiche' && !game.aide && cartes.anime(dt, input.pointer, ombreVue())) { const e = ESP[ombreVue()]; if (e.mythe) sonAttaque(typeDe(e), { vol: 1.2 }); else sonCri(e.corps, { vol: e.boss ? 0.8 : 0.6 }); }
  if (game.absent) { game.absent.t += dt; return; }
  if (game.reveil) { game.reveil.t += dt; return; }
  if (game.flashTalent && (game.flashTalent.t += dt) > 0.6) game.flashTalent = null;
  if (game.note && (game.note.t += dt) > 1.8) game.note = null;
  if (game.tourFin && (game.tourFin.t += dt) > (game.tourFin.gagne ? 1.1 : 1.7) && !M.occupe()) { game.tourRes = game.tourFin; game.tourFin = null; ouvreEcran('tour'); }
  if (game.versTour && !game.ecran && !game.eveil && !M.occupe() && !R.ennemi?.special) grimpe();
  if (OR_INFINI) S.or = 1e300;
  if (game.ecran === 'palais') salle_.maj(dt);
  descente.maj(dt);
  hall.maj(dt);
  if (game.butinCoffre) game.butinCoffre.t += dt;
  if (game.prise && (game.prise.t += dt) > 0.6) game.prise = null;
  if (game.eveil || game.ecran) return; // ces écrans mettent le combat en pause
  for (let n = M.vitesse(); n > 0 && !game.ecran && !game.tenue; n--) { avanceCombat(dt); if (n > M.vitesse()) break; } // ×3 : trois pas entiers, la règle du jeu reste la même
  if (R.duel || anim.cine > 0) return;
  if (game.bandeau) { game.bandeau.t += dt; if (game.bandeau.t > TUNING.arme) game.bandeau = null; }
  majSysteme(dt);
  if (anim.objectifDe !== S.portail) { anim.objectifDe = S.portail; anim.objectif = 0; } else anim.objectif += dt;
  majRang(dt);
  if (anim.nomTech && (anim.nomTech += dt) > DUREE_NOM) anim.nomTech = 0;
  if (game.parole && (game.parole.t += dt) > game.parole.d) game.parole = null;
  if (R.piege?.besoin) chiffres.reserve(ex() - 10 / cam(), PIED + (SOL - 34 - PIED) / cam(), 190 / cam(), 78 / cam()); else chiffres.reserve(0, 0, 0, 0);
  if (game.annonce && !anim.nomTech) { game.annonce.t += dt; if (game.annonce.t > game.annonce.d) game.annonce = null; }
  for (let i = tranches.length - 1; i >= 0; i--) { tranches[i].t += dt; if (tranches[i].t > tranches[i].dur) tranches.splice(i, 1); }
  game.sauve += dt;
  if (game.sauve > TUNING.sauvegarde) { game.sauve = 0; sauver(); }
}
