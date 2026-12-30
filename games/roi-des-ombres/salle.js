// Le palais à l'écran : la salle qui défile, les meubles, la vie des ombres. Les règles sont dans palais.js, les images dans outils/palais.
import { fx2d, fxRng, juice, sfx, tone, clamp, damp, input } from '@kit/index.js';
import { ESP, ESPECES, MONDES } from './donnees.js';
import { MEUBLES, STYLES, ETAPES, PALAIS } from './palais.js';
import { SIEGE } from './siege.js';
import { melange } from './decor.js';
import { halo, ligne, dur, flammes, TAU } from './trait.js';
import { typeDe, mouvement, ombreSol, effet, dissipe } from './combat.js';
import { enFilm, taille, echelleVraie, largeur, gueule, visage, assise, milieu } from './boss.js';
import { dessineMonstre } from './monstres.js';
import { dessineRoi } from './roi.js';
import { creerTrone, rangTrone, TRONES } from './trone.js';

const W = 540;
const H = 960;
const L = 1440; // largeur de la salle
const BAS = 742; // le panneau commence ici
const MUR = 504; // pied du mur
const K = 0.52; // taille des ombres
const URLS = import.meta.glob(['./assets/palais/*.webp', './assets/decors/chateau-ciel.webp'], { eager: true, query: '?url', import: 'default' });
const LUEUR = ['#a56bff', '#ffa040', '#7ff0ff'];
const BRAISE = ['#a56bff', '#ff3a22', '#7ff0ff']; // le trône royal est celui du démon
// Places : [centre x, pied y, largeur, hauteur] ; un meuble peut être en deux exemplaires. z : ordre de dessin (0 au mur, 1 au sol).
const PLACES = {
  vitrail: { p: [[720, 332, 212, 268]], z: 0, m: [720, 190] },
  tentures: { p: [[533, 330, 110, 226], [907, 330, 110, 226]], z: 0, m: [533, 210] },
  lustre: { p: [[345, 170, 185, 170], [1095, 170, 185, 170]], z: 3, m: [345, 120] },
  armes: { p: [[120, 512, 215, 215]], z: 1, m: [120, 400] },
  cheminee: { p: [[360, 520, 235, 305]], z: 1, m: [360, 400] },
  bibliotheque: { p: [[1080, 516, 200, 304]], z: 1, m: [1080, 380] },
  fontaine: { p: [[1320, 545, 225, 208]], z: 1, m: [1320, 440] },
  tapis: { p: [[720, 742, 600, 184]], z: 0.5, m: [720, 690] },
  statues: { p: [[572, 540, 130, 231], [868, 540, 130, 231]], z: 1, m: [868, 440] },
  trone: { p: [[720, 556, 238, 343]], z: 1, m: [720, 420] },
  coussin: { p: [[205, 690, 290, 111]], z: 1, tri: 650, m: [205, 650] },
  table: { p: [[1000, 672, 225, 158]], z: 1, m: [1000, 610] },
};
// La vie de chacune : [x, y, regard, habitude, ampleur]
const VIE = {
  loup: [150, 668, 1, 'dort'], blanc: [262, 672, -1, 'dort'], croc: [440, 640, -1, 'veille'], gobelin: [560, 724, 1, 'marche', 90], pilleur: [905, 726, 1, 'marche', 80],
  tisseuse: [470, 235, 1, 'pend'], reine: [1210, 640, -1, 'veille'], plainte: [420, 560, 1, 'flotte', 60], veilleur: [1150, 566, -1, 'flotte', 26], garde: [640, 590, 1, 'veille'],
  rouge: [812, 596, -1, 'veille'], colosse: [955, 560, -1, 'veille'], scorie: [66, 590, 1, 'veille'], cendre: [285, 578, 1, 'veille'], seigneur: [495, 584, 1, 'veille'],
  vide: [1090, 712, -1, 'flotte', 40], ver: [1225, 726, 1, 'dort'], neant: [1345, 668, -1, 'dort'],
};
const MEDAILLES = [[240, 128], [240, 214], [450, 128], [990, 128], [1200, 128], [1200, 214]];
const BANNIERES = [42, 108, 174, 1266, 1332, 1398];

export function creerSalle({ ctx, S, M, A, PAL, AURA, look, txt, txtBord, cadre, vue, court, annonce, sauver, coulRang, orInfini }) {
  const P = S.palais;
  const G = M.palais;
  const B = { t: 0, cam: 450, but: null, elan: 0, decore: false, choisi: 'trone', x0: null, cam0: 0, bouge: false, nom: null, nomT: 0, neuf: null, neufT: 0, etape: -1, fondu: 1, reac: {}, pret: false };
  const trone = creerTrone({ ctx, vue });
  const TR = { r: 0, g: 1 }; // rang du trône, et la pousse du dernier morceau
  const o = { t: 0, a: 0, pose: undefined, ombre: true, forme: 0, echelle: 1, flash: 0, leger: true };
  const imgs = new Map();
  /** Image chargée, ou null tant qu'elle arrive. */
  function img(n, dossier = 'palais') {
    let i = imgs.get(n);
    if (!i) { i = new Image(); i.src = URLS[`./assets/${dossier}/${n}.webp`]; imgs.set(n, i); i.ok = false; i.fini = i.decode().then(() => { i.ok = true; }, () => imgs.delete(n)); }
    return i.ok ? i : null;
  }
  const base = () => [`jambes-${S.tenue}`, ...(G.etape() < 1 ? ['sol-ruine'] : ['sol']), ...(G.etape() < 2 ? ['mur-ruine'] : ['mur']), 'gravats', ...Object.entries(P.meubles).map(([k, s]) => `${k}-${s}`)];
  function precharge(tout) { img('chateau-ciel', 'decors'); for (const n of tout ? Object.keys(URLS).filter((u) => u.includes('/palais/')).map((u) => u.slice(16, -5)) : base()) img(n); return Promise.all([...imgs.values()].map((i) => i.fini)); }
  function ouvre() { precharge(); B.etape = G.etape(); B.fondu = 1; B.decore = false; B.but = null; B.elan = 0; B.nomT = 0; fx2d.clear(); majTrone(); }
  /** Un Éveil de plus depuis la dernière visite ? Le trône pousse sous nos yeux. */
  function majTrone() {
    TR.r = rangTrone(S.eveils); TR.g = 1;
    if (P.meubles.trone === undefined || TR.r <= (P.trone ?? 0)) return;
    P.trone = TR.r; TR.g = -0.35; B.cam = borne(720 - W / 2);
    annonce(TRONES[TR.r][1], `${S.eveils} ÉVEIL${S.eveils > 1 ? 'S' : ''}  ·  TON TRÔNE GRANDIT`, PAL.secondary, 2.6);
    tone({ type: 'triangle', freq: 110, to: 440, dur: 1.2, vol: 0.18 }); sfx.powerup();
    sauver();
  }
  const borne = (x) => clamp(x, 0, L - W);
  const va = (x) => { B.but = borne(x - W / 2); B.elan = 0; };
  const presentes = ESPECES.map((e) => e.id).sort((a, b) => VIE[a][1] - VIE[b][1]).filter((id) => VIE[id]);
  const la = G.auRepos; // l'équipe est au combat, les autres vivent ici
  const cadeaux = () => { let n = 0; for (const id of presentes) if (G.cadeau(id)) n++; return n; };

  // ---------- Événements ----------
  const EMET = {
    palaisPose({ id, s }) {
      B.neuf = id; B.neufT = 1;
      if (id === 'trone') { TR.r = P.trone = rangTrone(S.eveils); TR.g = 1; }
      const q = PLACES[id];
      for (const [x, y, w, h] of q.p) fx2d.burst({ x: x - B.cam, y: y - h * 0.4, count: 26, colors: [LUEUR[s], '#ffffff'], speed: [60, 360], size: [2, 6], life: [0.3, 0.8] });
      sfx.powerup(); juice.shake(0.2); tone({ noise: true, freq: 300, to: 70, dur: 0.25, vol: 0.16 });
      sauver();
    },
    palaisEtape({ e, fini }) {
      B.etape = e; B.fondu = 0; precharge();
      annonce(ETAPES[e], fini ? `LE PALAIS EST ACHEVÉ  ·  +${PALAIS.final} ÉCLATS` : 'LE PALAIS SE RELÈVE', PAL.secondary, 2.6);
      juice.flash('#ffe2a0', 0.3, 0.7); juice.shake(0.8); tone({ type: 'triangle', freq: 220, to: 660, dur: 1.1, vol: 0.18 });
    },
    palaisCaresse({ id, don }) {
      B.reac[id] = 0;
      B.nom = id; B.nomT = 2.2;
      const [x, y] = pos(id);
      const c = { loup: [240, 420, 0.35], gobelin: [520, 780, 0.14], araignee: [900, 1300, 0.12], spectre: [420, 300, 0.6], golem: [90, 50, 0.4], chevalier: [700, 640, 0.12], demon: [150, 90, 0.4], dragon: [130, 60, 0.6] }[ESP[id].corps];
      tone({ type: ESP[id].corps === 'spectre' ? 'sine' : 'sawtooth', freq: c[0], to: c[1], dur: c[2], vol: 0.11 });
      if (typeDe(ESP[id]) === 'seisme') juice.after(0.45, () => juice.shake(0.4));
      if (don) {
        const h = haut(id);
        fx2d.burst({ x: x - B.cam, y: y - h, count: 18, colors: don.or ? ['#ffc65c', '#fff0b8'] : ['#8ff0ff', '#ffffff'], speed: [80, 260], gravity: 500, size: [3, 6], life: [0.5, 0.9], shape: 'circle' });
        fx2d.text(clamp(x - B.cam, 70, W - 70), Math.max(150, y - h - 84), don.or ? `+${court(don.or)} or` : '+1 essence', { color: don.or ? '#ffc65c' : '#8ff0ff', size: 25, life: 1.4, rise: 44 });
        sfx.coin();
        sauver();
      }
    },
  };

  // ---------- Ombres ----------
  const res = [0, 0, 1]; // x, y, regard
  function pos(id) {
    const [x, y, r, h, a = 0] = VIE[id];
    const g = x * 0.01;
    res[0] = x; res[1] = h === 'dort' && x < 300 && P.meubles.coussin !== undefined ? y - 26 : y; res[2] = r; // les loups montent sur le coussin
    if (h === 'marche') { const u = B.t * 0.33 + g; const p = Math.sin(u); res[0] = x + clamp(p * 1.5, -1, 1) * a; res[2] = Math.cos(u) > 0 ? 1 : -1; if (Math.abs(p) < 0.667) res[1] = y - Math.abs(Math.sin(B.t * 7)) * 5; } else if (h === 'flotte') { res[0] = x + Math.sin(B.t * 0.4 + g) * a; res[1] = y - 14 - Math.sin(B.t * 1.1 + g) * 8; if (a > 30) res[2] = Math.cos(B.t * 0.4 + g) > 0 ? 1 : -1; } else if (h === 'pend') res[1] = y + Math.sin(B.t * 0.7) * 16;
    return res;
  }
  const prof = (y) => 0.86 + clamp((y - 560) / 180, 0, 1) * 0.2;
  const kO = (id, y) => (echelleVraie(id) ?? 1) * K * prof(y) * (taille(id) < 0.6 ? 1.35 : 1); // les petites un peu plus grandes, pour les voir et les toucher
  const haut = (id) => taille(id) * 283 * K * prof(VIE[id][1]) * (taille(id) < 0.6 ? 1.35 : 1);
  function ombre(id) {
    const [x, y, r] = pos(id);
    if (x - B.cam < -220 || x - B.cam > W + 220) return;
    const h = VIE[id][3];
    const e = ESP[id];
    const type = typeDe(e);
    const u = B.reac[id] === undefined ? null : B.reac[id] * 2 - 1;
    const v = mouvement(type, u, enFilm(id));
    const k = kO(id, VIE[id][1]);
    const dort = h === 'dort' && u === null;
    const souffle = Math.sin(B.t * (dort ? 1.3 : 2.1) + x) * (dort ? 0.025 : 0.012);
    const f = look(id);
    const sx = x - B.cam + v.a * r * 34;
    const enfonce = dort ? haut(id) * (e.corps === 'loup' ? 0.36 : 0.16) : 0; // couchée : les pattes repliées sous le corps
    ctx.save();
    if (dort) { ctx.beginPath(); ctx.rect(sx - 300, y - 500, 600, 502); ctx.clip(); }
    if (h === 'pend') { ctx.drawImage(toile(), x - B.cam - 90, 40, 180, 130); ligne(ctx, '#e8dcff90', 1.6, sx, 0, sx, y - haut(id) * 0.5); ctx.translate(sx, y - haut(id) * 0.5); ctx.rotate(Math.PI + Math.sin(B.t * 0.9) * 0.1); ctx.translate(0, haut(id) * 0.5); } else {
      ombreSol(ctx, sx, y + 2, assise(id) * k, v.alpha, v.h * 0.6 + (h === 'flotte' ? 20 : 0));
      ctx.translate(sx, y - v.h * 0.8 + enfonce);
    }
    ctx.globalAlpha = v.alpha;
    ctx.scale(-k * r * v.sx, k * v.sy * ((dort ? 0.94 : 1) + souffle));
    ctx.rotate(-v.rot);
    ctx.translate(-milieu(id), 0);
    o.t = B.t + x; o.pose = u === null ? undefined : v.pose; o.u = u; o.forme = f; o.echelle = 1 / (e.boss ? 1.5 : 1);
    dessineMonstre(ctx, e, o);
    ctx.restore();
    if (u !== null && (type === 'feu' || type === 'souffle')) { const [tx, ty] = gueule(id); effet(ctx, type, u, sx - (tx - milieu(id)) * k * r, y - ty * k, sx + r * 170, y - haut(id) * 0.9, AURA[f], B.t, 0.5 + taille(id) * 0.2, y); }
    if (dort) halo(ctx, sx, y + 1, assise(id) * k * 1.15, '#000000', 0.001);
    const top = y + enfonce - haut(id) - (h === 'pend' ? -haut(id) - 16 : 14);
    if (dort) for (let i = 0; i < 2; i++) { const p = (B.t * 0.35 + i * 0.5 + x * 0.01) % 1; ctx.globalAlpha = Math.sin(p * Math.PI) * 0.8; txt('z', sx + r * 30 + p * 18, top + 14 - p * 34, 14 + p * 10, '#d9c2ff', 'center', 900); ctx.globalAlpha = 1; }
    if (!B.decore && G.cadeau(id)) { // un cadeau attend
      const yy = top - 10 + Math.sin(B.t * 3 + x) * 4;
      halo(ctx, sx, yy, 26, '#ffc65c', 0.8);
      dur(ctx, [sx - 9, yy - 5, sx + 9, yy - 5, sx + 9, yy + 10, sx - 9, yy + 10]); ctx.fillStyle = '#ffc65c'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#0b0814'; ctx.stroke();
      ctx.fillStyle = '#c4163a'; ctx.fillRect(sx - 2, yy - 5, 4, 15); ctx.fillRect(sx - 9, yy - 1, 18, 3.5);
      dur(ctx, [sx, yy - 5, sx - 8, yy - 12, sx - 2, yy - 13, sx, yy - 8, sx + 2, yy - 13, sx + 8, yy - 12]); ctx.fill();
    }
  }

  // ---------- Meubles ----------
  function meuble(id) {
    const q = PLACES[id];
    const s = P.meubles[id];
    for (let i = 0; i < q.p.length; i++) {
      const [x, y, w, h] = q.p[i];
      const sx = x - B.cam;
      if (sx < -w || sx > W + w) continue;
      if (s === undefined) {
        if (q.z === 1) { const g = img('gravats'); if (g) { const l = id === 'coussin' ? 200 : Math.min(170, w); ctx.drawImage(g, sx - l / 2, y - l * 0.52, l, l * 0.54); } }
        continue;
      }
      const m = img(`${id}-${s}`);
      if (!m) continue;
      const n = B.neuf === id ? B.neufT : 0; // il se pose
      const e = 1 + 0.12 * Math.sin(n * n * Math.PI);
      if (id === 'lustre') halo(ctx, sx, y - 40, 150, LUEUR[s], 0.42 + 0.05 * Math.sin(B.t * 5 + i));
      if (id === 'vitrail') halo(ctx, sx, y - h * 0.55, 210, LUEUR[s], 0.4);
      if (id === 'trone') trone.derriere(sx, y, TR.r, TR.g, B.t, BRAISE[s]);
      if (q.z === 1) ombreSol(ctx, sx, y - 5, w * 0.42, 0.9);
      ctx.save();
      ctx.translate(sx, y - n * n * 60);
      if (id === 'lustre') ctx.rotate(Math.sin(B.t * 0.8 + i) * 0.012);
      ctx.scale(i && id === 'statues' ? -e : e, 2 - e);
      ctx.drawImage(m, -w / 2, -h, w, h + (q.z === 1 ? 6 : 0));
      ctx.restore();
      if (id === 'trone') { trone.devant(sx, y, TR.r, TR.g, B.t, BRAISE[s], m, s); trone.onde(sx, y, TR.g, BRAISE[s]); }
      if (id === 'cheminee') { ctx.save(); ctx.beginPath(); ctx.rect(sx - 49, y - 132, 98, 118); ctx.clip(); ctx.translate(sx, y - 22); flammes(ctx, B.t, 30, 58, LUEUR[s], 0.75, 7); ctx.scale(0.6, 0.6); flammes(ctx, B.t + 3, 34, 50, '#fff0c8', 0.55, 5); ctx.restore(); halo(ctx, sx, y - 50, 150 + 6 * Math.sin(B.t * 9), LUEUR[s], 0.42); halo(ctx, sx, y + 30, 190, LUEUR[s], 0.35, 50); }
      if (id === 'fontaine') for (let j = 0; j < 7; j++) { const p = (B.t * 0.9 + j * 0.143) % 1; halo(ctx, sx + Math.sin(j * 2.6) * 72, y - 42 - Math.sin(p * Math.PI) * 26, 7, LUEUR[s], Math.sin(p * Math.PI)); }
    }
  }
  const toile = () => vue('toile', 180, 130, (g) => {
    g.strokeStyle = '#e8dcff70'; g.lineWidth = 1.3;
    const R = [0.12, 0.6, 1.08, 1.57, 2.06, 2.54, 3.02];
    for (const a of R) { g.beginPath(); g.moveTo(90, 8); g.lineTo(90 + Math.cos(a) * 88, 8 + Math.sin(a) * 118); g.stroke(); }
    for (let k = 1; k < 7; k++) { g.beginPath(); R.forEach((a, i) => { const x = 90 + Math.cos(a) * 14 * k; const y = 8 + Math.sin(a) * 18 * k; if (!i) g.moveTo(x, y); else { const m = (a + R[i - 1]) / 2; g.quadraticCurveTo(90 + Math.cos(m) * 11.5 * k, 8 + Math.sin(m) * 14.5 * k, x, y); } }); g.stroke(); }
  });
  const medaille = (i) => vue(`med${i}`, 64, 64, (g) => {
    const id = M.gardiens[i];
    g.beginPath(); g.arc(32, 32, 28, 0, TAU); g.fillStyle = '#1b1436'; g.fill(); g.save(); g.clip();
    const k = (62 / (taille(id) * 283)) * echelleVraie(id) * 1.5; const [tx, ty] = visage(id);
    g.translate(30 - (tx - 0) * k * 0.55, 36 + ty * k); g.scale(k, k);
    dessineMonstre(g, ESP[id], { t: 0, a: 0, ombre: false, forme: 0, echelle: 1 / 1.5, flash: 0, leger: true });
    g.restore(); g.lineWidth = 5; g.strokeStyle = '#7a4a12'; g.stroke(); g.beginPath(); g.arc(32, 32, 28, 0, TAU); g.lineWidth = 3; g.strokeStyle = '#ffd36b'; g.stroke();
  });
  function souvenirs() {
    for (let i = 0; i < Math.min(6, S.sieges); i++) {
      const x = BANNIERES[i] - B.cam;
      if (x < -40 || x > W + 40) continue;
      const c = MONDES[SIEGE.mondes[i]].lueur;
      const d = Math.sin(B.t * 1.2 + i) * 3;
      dur(ctx, [x - 24, 64, x + 24, 64, x + 24 + d, 172, x + d, 156, x - 24 + d, 172]);
      ctx.fillStyle = melange(c, '#140b28', 0.42); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = c; ctx.stroke();
      const y = 104; const v = x + d * 0.4;
      dur(ctx, [v - 14, y - 6, v - 7, y + 3, v, y - 10, v + 7, y + 3, v + 14, y - 6, v + 11, y + 15, v - 11, y + 15]); ctx.fillStyle = '#ffffffe0'; ctx.fill();
      ligne(ctx, '#7a68a8', 4, x - 30, 64, x + 30, 64);
    }
    M.gardiens.forEach((id, i) => {
      const n = S.duels[id] ?? 0;
      const x = MEDAILLES[i][0] - B.cam;
      if (!n || x < -40 || x > W + 40) return;
      ctx.drawImage(medaille(i), x - 32, MEDAILLES[i][1] - 32, 64, 64);
      for (let j = 0; j < n; j++) { ctx.beginPath(); ctx.arc(x + (j - (n - 1) / 2) * 12, MEDAILLES[i][1] + 34, 4, 0, TAU); ctx.fillStyle = '#ffd36b'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#0b0814'; ctx.stroke(); }
    });
  }

  function fond(nMur, nSol) {
    const m = img(nMur);
    const s = img(nSol);
    if (s) ctx.drawImage(s, -B.cam, MUR - 14, L, 290);
    if (m) ctx.drawImage(m, -B.cam, MUR - 512, L, 520);
  }
  function dessine() {
    const j = juice.offset;
    ctx.fillStyle = '#0d0920'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, BAS); ctx.clip();
    ctx.translate(j.x, j.y);
    const c = img('chateau-ciel', 'decors');
    if (c) ctx.drawImage(c, -10, -10, W + 20, 580);
    const e = B.etape;
    fond(e < 2 ? 'mur-ruine' : 'mur', e < 1 ? 'sol-ruine' : 'sol');
    if (B.fondu < 1) { ctx.globalAlpha = 1 - B.fondu; fond(e <= 2 ? 'mur-ruine' : 'mur', e <= 1 ? 'sol-ruine' : 'sol'); ctx.globalAlpha = 1; }
    const voile = [0.34, 0.24, 0.12, 0.04][e];
    ctx.globalAlpha = voile; ctx.fillStyle = '#0a0620'; ctx.fillRect(-10, -10, W + 20, BAS + 20); ctx.globalAlpha = 1;
    meuble('vitrail');
    meuble('tentures');
    souvenirs();
    meuble('tapis');
    // la lumière du vitrail tombe sur le sol
    const vi = P.meubles.vitrail;
    if (vi !== undefined) {
      const x = 720 - B.cam;
      ctx.globalCompositeOperation = 'lighter';
      const g = vue(`rai${vi}`, 420, 520, (z) => { const d = z.createLinearGradient(0, 0, 0, 520); d.addColorStop(0, `${LUEUR[vi]}50`); d.addColorStop(1, `${LUEUR[vi]}00`); z.fillStyle = d; dur(z, [130, 0, 290, 0, 420, 520, 0, 520]); z.fill(); });
      ctx.globalAlpha = 0.8 + 0.1 * Math.sin(B.t * 0.7);
      ctx.drawImage(g, x - 210, 180, 420, 520);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    // du fond vers l'avant : meubles et ombres mêlés
    let roi = false;
    let m = 0;
    for (let i = 0; i <= presentes.length; i++) {
      const y = i < presentes.length ? VIE[presentes[i]][1] : 1e4;
      while (m < AU_SOL.length && tri(AU_SOL[m]) <= y) meuble(AU_SOL[m++]);
      if (!roi && y > (P.meubles.trone !== undefined ? 556 : 655)) { roi = true; heros(); }
      if (i < presentes.length && la(presentes[i]) && VIE[presentes[i]][3] !== 'pend') ombre(presentes[i]);
    }
    for (const id of presentes) if (VIE[id][3] === 'pend' && la(id)) ombre(id);
    meuble('lustre');
    for (let i = 0; i < 14; i++) { const k = (B.t * 0.05 * (1 + (i % 3) * 0.4) + i * 0.137) % 1; halo(ctx, (((i * 107 - B.cam * 0.8 + Math.sin(B.t * 0.7 + i) * 18) % W) + W) % W, 700 - k * 560, 4 + (i % 4) * 2, e > 2 ? '#ffd98a' : '#a58cff', Math.sin(k * Math.PI) * 0.7); }
    if (B.decore) places();
    fx2d.draw(ctx);
    if (B.nomT > 0 && B.nom && la(B.nom)) nom(B.nom);
    ctx.restore();
    haut_();
    panneau();
  }
  const tri = (k) => PLACES[k].tri ?? PLACES[k].p[0][1];
  const AU_SOL = Object.keys(PLACES).filter((k) => PLACES[k].z === 1).sort((a, b) => tri(a) - tri(b));
  function heros() { // assis dès que le trône est là, debout dans la ruine
    const x = 720 - B.cam;
    if (x < -160 || x > W + 160) return;
    const assis = P.meubles.trone !== undefined;
    ctx.save();
    ctx.translate(x, assis ? 545 : 648);
    halo(ctx, 0, -90, 130, coulRang() ?? '#a56bff', 0.35);
    if (!assis) ombreSol(ctx, 0, 1, 48);
    ctx.scale(0.92, 0.92);
    dessineRoi(ctx, { t: B.t, k: -1, fin: true, aura: null, tenue: S.tenue, assis, jambes: assis ? img(`jambes-${S.tenue}`) : null });
    ctx.restore();
  }
  function nom(id) {
    const [x, y] = pos(id);
    const s = `${ESP[id].nom} · niv. ${S.ombres[id].niv}`;
    const sx = clamp(x - B.cam, 118, W - 118);
    const yy = Math.max(96, y - (VIE[id][3] === 'pend' ? -26 : haut(id) + 52));
    ctx.globalAlpha = Math.min(1, B.nomT * 3);
    cadre(sx - 108, yy - 17, 216, 34, '#0b0814e0', AURA[look(id)], 9, 2);
    txt(s, sx, yy + 1, 16, '#ffffff', 'center', 800, 200);
    ctx.globalAlpha = 1;
  }
  function places() {
    for (const m of MEUBLES) {
      const [x, y] = PLACES[m.id].m;
      const sx = x - B.cam;
      if (sx < -40 || sx > W + 40) continue;
      const a = m.id === B.choisi;
      const vide = P.meubles[m.id] === undefined;
      const r = a ? 25 + Math.sin(B.t * 6) * 2 : 19;
      halo(ctx, sx, y, 46, a ? '#ffffff' : '#a56bff', a ? 0.8 : 0.5);
      ctx.beginPath(); ctx.arc(sx, y, r, 0, TAU); ctx.fillStyle = a ? '#7a3dff' : '#1b1436e0'; ctx.fill(); ctx.lineWidth = a ? 3.5 : 2.4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      if (vide) { ligne(ctx, '#ffffff', 4, sx - 8, y, sx + 8, y); ligne(ctx, '#ffffff', 4, sx, y - 8, sx, y + 8); } else { ligne(ctx, '#ffffff', 3.5, sx - 8, y, sx - 2, y + 7, sx + 9, y - 7); }
    }
  }
  function haut_() {
    const g = vue('palaisHaut', W, 90, (z) => { const d = z.createLinearGradient(0, 0, 0, 90); d.addColorStop(0, '#0b0814e0'); d.addColorStop(1, '#0b081400'); z.fillStyle = d; z.fillRect(0, 0, W, 90); });
    ctx.drawImage(g, 0, 0, W, 90);
    txt(ETAPES[G.etape()], 18, 26, 25, '#ffffff', 'left', 900);
    const n = G.poses();
    txt(n < MEUBLES.length ? `${n} meuble${n > 1 ? 's' : ''} sur ${MEUBLES.length}` : 'Tout est posé', 18, 52, 15, '#d9c2ff', 'left', 700);
    txt(orInfini ? 'Infini' : court(S.or), W - 18, 28, 24, '#ffd36b', 'right', 900);
  }

  // ---------- Panneau ----------
  const DOUX = melange(PAL.fg, PAL.bg, 0.35);
  const QUOI = { sieges: (n) => `${n} siège${n > 1 ? 's' : ''} gagné${n > 1 ? 's' : ''}`, duels: (n) => `${n} étoiles de duel`, tour: (n) => `étage ${n} de la Tour`, ombres: (n) => `${n} ombres` };
  function panneau() {
    ctx.fillStyle = PAL.bg; ctx.fillRect(0, BAS, W, H - BAS);
    ctx.fillStyle = PAL.primary; ctx.fillRect(0, BAS - 1, W, 2.5);
    if (B.decore) { txt(MEUBLES.find((m) => m.id === B.choisi).nom, W / 2, BAS + 22, 20, '#ffffff', 'center', 900); return; }
    const c = cadeaux();
    const n = Object.keys(S.ombres).length;
    txt(c ? `${c} ombre${c > 1 ? 's ont' : ' a'} un cadeau pour toi` : G.reposent().length ? 'Touche une ombre, elle te répondra' : n ? 'Toute ta troupe est au combat' : 'Aucune ombre ici pour l’instant', W / 2, BAS + 30, 21, c ? PAL.secondary : '#ffffff', 'center', 800, 490);
    txt('Glisse pour visiter. Celles au repos gagnent un peu d’XP.', W / 2, BAS + 60, 16, DOUX, 'center', 600, 490);
    const nx = MEUBLES.length - G.poses();
    const p = PALAIS.etapes[Math.min(G.etape() + 1, 3)] - G.poses();
    txt(nx ? `Encore ${p} meuble${p > 1 ? 's' : ''} pour devenir « ${ETAPES[G.etape() + 1]} »` : 'Ton palais est achevé', W / 2, BAS + 82, 16, '#d9c2ff', 'center', 700, 490);
    const su = TRONES[TR.r + 1];
    if (P.meubles.trone !== undefined) txt(su ? `${TRONES[TR.r][1]} : il grandit au ${su[0] > 1 ? `${su[0]}e` : '1er'} Éveil` : `${TRONES[TR.r][1]} : il est à son sommet`, W / 2, BAS + 103, 15, PAL.secondary, 'center', 700, 490);
  }
  /** Carte d'un style, dessinée comme un bouton. */
  function carte({ x, y, w, h, s }) {
    const id = B.choisi;
    const pose = P.meubles[id] === s;
    const eu = G.eu(id, s);
    const ex = s === 2 ? G.exploit(id) : null;
    const ok = eu || (ex ? ex.ok : S.or >= G.prix(id, s));
    cadre(x, y, w, h, pose ? '#33206e' : '#17122e', pose ? '#ffffff' : ok ? LUEUR[s] : '#ffffff30', 10, pose ? 3 : 2);
    const m = img(`${id}-${s}`);
    if (m) { const k = Math.min(62 / m.height, 60 / m.width); ctx.globalAlpha = ok ? 1 : 0.55; ctx.drawImage(m, x + 34 - (m.width * k) / 2, y + h / 2 - (m.height * k) / 2, m.width * k, m.height * k); ctx.globalAlpha = 1; }
    const cx = x + 68 + (w - 72) / 2;
    const l = w - 76;
    txt(STYLES[s], cx, y + 24, 18, LUEUR[s], 'center', 900, l);
    if (pose) txt('Posé', cx, y + 52, 16, '#ffffff', 'center', 800);
    else if (eu) txt('À toi', cx, y + 52, 16, '#8dffb0', 'center', 800);
    else if (ex) {
      if (ex.ok) txt('Gagné !', cx, y + 52, 17, '#8dffb0', 'center', 900);
      else txt(`${ex.a} / ${ex.n}`, cx, y + 52, 18, '#ffffff', 'center', 900);
    } else txt(court(G.prix(id, s)), cx, y + 52, 18, ok ? '#ffd36b' : '#ff8a96', 'center', 900, l);
  }
  function boutons(b, ferme) {
    b('gauche', 6, 340, 44, 74, () => pas(-1), { genre: 'contour', texte: '‹', taille: 30 });
    b('droite', W - 50, 340, 44, 74, () => pas(1), { genre: 'contour', texte: '›', taille: 30 });
    if (!B.decore) {
      b('decore', 24, 858, 252, 68, () => { B.decore = true; choisit(MEUBLES.find((m) => P.meubles[m.id] === undefined)?.id ?? B.choisi); sfx.click(); }, { genre: 'plein', texte: 'Décorer', taille: 25 });
      b('fermer', 288, 858, 156, 68, ferme, { genre: 'fin', texte: 'Fermer' });
      return;
    }
    for (let s = 0; s < 3; s++) b(`style${s}`, 16 + s * 171, BAS + 40, 166, 76, () => A.pose(B.choisi, s), { genre: 'style', s });
    b('fini', 150, 896, 240, 50, () => { B.decore = false; sfx.click(); }, { genre: 'plein', texte: 'Terminé', taille: 20 });
  }
  function exploits() { // sous les cartes : comment obtenir le Cristal
    if (!B.decore) return;
    const ex = G.exploit(B.choisi);
    txt(G.eu(B.choisi, 2) ? 'Touche un style pour changer quand tu veux' : `Cristal : ${QUOI[ex.k](ex.n)}, puis c’est gratuit`, W / 2, BAS + 134, 15, DOUX, 'center', 600, 490);
  }
  function choisit(id) { B.choisi = id; for (let s = 0; s < 3; s++) img(`${id}-${s}`); va(PLACES[id].m[0]); }
  const TOUR = MEUBLES.map((m) => m.id).sort((a, b) => PLACES[a].m[0] - PLACES[b].m[0]);
  function pas(d) { sfx.click(); if (B.decore) choisit(TOUR[(TOUR.indexOf(B.choisi) + d + TOUR.length) % TOUR.length]); else va((B.but ?? B.cam) + W / 2 + d * 300); }

  // ---------- Gestes ----------
  function debut(p) { if (p.y < BAS) { B.x0 = p.x; B.cam0 = B.cam; B.bouge = false; B.but = null; B.elan = 0; B.avant = p.x; } }
  function suit(p, dt) {
    if (B.x0 === null) return;
    if (Math.abs(p.x - B.x0) > 9) B.bouge = true;
    if (B.bouge) { B.cam = borne(B.cam0 - (p.x - B.x0)); if (p.down) B.elan = damp(B.elan, -(p.x - B.avant) / dt, 18, dt); }
    B.avant = p.x;
    if (p.down) return;
    B.x0 = null;
    if (!B.bouge) touche(p.x, p.y);
  }
  function touche(x, y) {
    if (B.decore) {
      let m = null; let d0 = 62;
      for (const q of MEUBLES) { const [a, b] = PLACES[q.id].m; const d = Math.hypot(a - B.cam - x, b - y); if (d < d0) { d0 = d; m = q.id; } }
      if (m) { choisit(m); sfx.click(); }
      return;
    }
    for (let i = presentes.length - 1; i >= 0; i--) { // la plus proche de nous d'abord
      const id = presentes[i];
      if (!la(id)) continue;
      const [a, b] = pos(id);
      const h = haut(id);
      const l = Math.max(34, largeur(id) * kO(id, VIE[id][1]) * 0.36);
      if (Math.abs(a - B.cam - x) < l && y < b + 14 && y > b - Math.max(60, h) - 34) { A.caresse(id); return; }
    }
  }
  /** Clavier : l'ombre au cadeau la plus proche, sinon la plus proche. */
  function caresse() {
    let m = null; let d0 = 1e9;
    for (const id of presentes) if (la(id)) { const d = Math.abs(VIE[id][0] - B.cam - W / 2) + (G.cadeau(id) ? 0 : 5000); if (d < d0) { d0 = d; m = id; } }
    if (m) { va(VIE[m][0]); A.caresse(m); }
  }
  function maj(dt) {
    B.t += dt;
    suit(input.pointer, dt);
    if (B.but !== null) { B.cam = damp(B.cam, B.but, 7, dt); if (Math.abs(B.cam - B.but) < 0.5) B.but = null; } else if (B.x0 === null && Math.abs(B.elan) > 4) { B.cam = borne(B.cam + B.elan * dt); B.elan = damp(B.elan, 0, 4, dt); }
    if (B.neufT > 0) B.neufT = Math.max(0, B.neufT - dt * 2.6);
    if (B.fondu < 1) B.fondu = Math.min(1, B.fondu + dt * 0.7);
    if (TR.g < 1) { const a = TR.g; TR.g = Math.min(1, a + dt * 0.75); if (a < 0 && TR.g >= 0) juice.shake(0.5); }
    if (B.nomT > 0) B.nomT -= dt;
    for (const id in B.reac) if ((B.reac[id] += dt / 1.1) >= 1) delete B.reac[id];
  }
  return { EMET, B, ouvre, precharge, dessine, exploits, boutons, carte, debut, caresse, maj, cadeaux, places: PLACES, vie: VIE, pos };
}
