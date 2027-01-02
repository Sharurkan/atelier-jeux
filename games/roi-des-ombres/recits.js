// Les petites scènes plein écran : l'ouverture du jeu et le passage au monde suivant.
import { ESP, MONDES, MYTHES, nomEvolue } from './donnees.js';
import { decor, dessineDecor, decorPret, melange } from './decor.js';
import { dessineMonstre } from './monstres.js';
import { dessineRoi } from './roi.js';
import { creerMythes, silhouette, dessineMythe } from './mythes.js';
import { dieuPret, DIEUX } from './pantins-mythes.js';
import { flaque } from './theatre.js';
import { TUNING as REGLES, titre } from './logique.js';
import { halo, ligne, dur, TAU } from './trait.js';

export const DUREE_OUVERTURE = 5.4;
export const DUREE_VOYAGE = 2.1;
export const DUREE_EVOLUTION = 2;
export const DUREE_GLOIRE = 3;
const lisse = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };

export function creerRecits({ ctx, S, M, W, H, LOOK, txt, txtBord, cartes, fonduBas, rayons, AURA }) {
  const voile = (a, c = '#05030c') => { if (a <= 0) return; ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
  const parole = (s, y, a, t = 30) => { if (a <= 0) return; ctx.globalAlpha = Math.min(1, a); txtBord(s, W / 2, y, t, '#ffffff'); ctx.globalAlpha = 1; };
  const entre = (t, a, z, f = 0.3) => Math.min(lisse((t - a) / f), lisse((z - t) / f));
  /** Un dieu dans le noir ; un dompteur minuscule devant lui ; il l'appelle, et le dieu vient en pleine lumière. */
  function ouverture(t) {
    ctx.save();
    const z = 1.12 + t * 0.03;
    ctx.translate(W / 2, 560); ctx.scale(z * 1.5, z * 1.5); ctx.translate(-W / 2, -430);
    dessineDecor(ctx, decor(MONDES[0], LOOK), t * 6);
    ctx.restore();
    voile(t < 1.8 ? 0.72 : 0.6);
    const g = lisse((t - 0.5) / 1.2); // le dieu se dresse derrière lui
    if (g > 0) {
      halo(ctx, W / 2, 470, 380 * g, '#ffae26', 0.5 * g);
      ctx.save();
      ctx.translate(W / 2 + 10, 700 + (1 - g) * 60);
      ctx.scale(1.85, 1.85);
      if (!dieuPret('seraphin')) dessineMonstre(ctx, ESP.neant, { t, echelle: 1 / 1.5 });
      else if (t > 3.7) dessineMythe(ctx, ESP.seraphin, { t, ombre: true, echelle: 1 / 1.5 });
      else {
        ctx.globalAlpha = g; ctx.drawImage(silhouette('seraphin'), -450 / 1.9, -860 / 1.9, 900 / 1.9, 900 / 1.9); ctx.globalAlpha = 1;
        const Q = DIEUX.seraphin; for (const [x, y] of Q.yeux) { const X = (x - Q.pied[0]) * Q.k; const Y = (y - Q.pied[1]) * Q.k; halo(ctx, X, Y, 16, Q.oeil, g, 7); halo(ctx, X, Y, 6, '#ffffff', g, 2.4); }
      }
      ctx.restore();
    }
    // Les yeux des loups autour, qui reculent quand il fait un pas.
    for (let i = 0; i < 7; i++) {
      const c = Math.sin(t * 1.7 + i * 2.3) > -0.94 ? 1 : 0.1;
      const a = Math.min(1, t * 1.6 - i * 0.14) * (1 - lisse((t - 2.1) / 0.6));
      if (a <= 0) continue;
      const x = [44, 128, 470, 398, 70, 500, 446][i]; const y = [430, 372, 398, 340, 560, 540, 610][i];
      ctx.globalAlpha = a;
      halo(ctx, x, y, 26, '#ff2f4f', 0.6);
      for (const d of [-9, 9]) { ctx.beginPath(); ctx.ellipse(x + d, y, 5, 2.6 * c, d * 0.03, 0, TAU); ctx.fillStyle = '#ff5f6f'; ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(fonduBas(), 0, 700, W, 260);
    const roi = t > 3.7;
    ctx.save();
    ctx.translate(roi ? W / 2 - 130 : W / 2 - 6, 790);
    const k = roi ? 1.25 + 0.03 * (t - 3.7) : 1.05;
    ctx.scale(k, k);
    dessineRoi(ctx, roi ? { t, k: -1, fin: true, aura: '#ffd24a' } : { t, k: -1, fin: true, tenue: 0, aura: t > 2 ? '#2fd6c4' : null });
    ctx.restore();
    voile(1 - t / 0.5);
    parole('On ne dompte pas un dieu.', 190, entre(t, 0.4, 1.9));
    parole('Personne ne le lui avait dit.', 190, entre(t, 2, 3.6));
    if (roi) { const a = lisse((t - 3.8) / 0.25); ctx.save(); ctx.translate(W / 2, 190); ctx.scale(1.5 - 0.5 * a, 1.5 - 0.5 * a); ctx.translate(-W / 2, -190); parole('SUIS-MOI', 190, a, 62); ctx.restore(); }
    if (!S.reglages.calme) voile(1 - Math.abs(t - 3.72) / 0.22, '#e8dcff');
    voile((t - DUREE_OUVERTURE + 0.35) / 0.35);
    if (t > 0.6 && t < DUREE_OUVERTURE - 0.5) txt('Touche pour passer', W / 2, 900, 17, '#ffffff90', 'center', 600);
  }
  /** Le roi en gloire : talent doublé, cinq sceaux, couronne. r.roi : { haut, nom, sous, gros, bas, coul }. */
  function gloire(t, r) {
    const q = r.roi;
    const u = Math.min(1, t / 0.75);
    const apres = t >= 0.75;
    ctx.fillStyle = melange(q.coul, '#0a0718', 0.86); ctx.fillRect(0, 0, W, H);
    if (apres) rayons(W / 2, 470, 34, q.coul, 0.34, 120, t * 0.4);
    halo(ctx, W / 2, 470, 260 + 160 * (apres ? 1 : u), q.coul, apres ? 0.7 : 0.25 + 0.5 * u);
    flaque(ctx, W / 2, 690, 220, q.coul, t);
    if (!apres) for (let i = 0; i < 14; i++) { const k = (t * 1.7 + i * 0.37) % 1; const a = i * 2.4; const d = 360 * (1 - k); halo(ctx, W / 2 + Math.cos(a) * d, 480 + Math.sin(a) * d, 9, q.coul, k); }
    if (q.dieux) { // les six autour de toi, qui s'inclinent
      const g = lisse((t - 1.1) / 0.5);
      MYTHES.forEach((id, i) => {
        const c = i % 2 ? 1 : -1; const r = i >> 1;
        ctx.save(); ctx.translate(W / 2 + c * (205 - r * 42), 440 + r * 128 - (r ? 0 : 20)); ctx.scale(-c * 0.62, 0.62); ctx.rotate(-0.16 * g); ctx.scale(1, 1 - 0.08 * g);
        dessineMythe(ctx, ESP[id], { t: t + i, ombre: true, leger: true, echelle: 1 / 1.5 });
        ctx.restore();
      });
    }
    ctx.save();
    ctx.translate(W / 2 - 12, 690);
    const e = 1.75 * (apres ? 1 + 0.16 * Math.max(0, 1 - (t - 0.75) / 0.3) ** 2 : 0.92 + 0.05 * u);
    ctx.scale(e, e);
    dessineRoi(ctx, { tenue: S.tenue, t, k: -1, fin: true, aura: q.coul, lueur: 0.6 });
    ctx.restore();
    if (!apres) voile(u * u * 0.5, q.coul);
    else {
      if (!S.reglages.calme) voile(1 - (t - 0.75) / 0.3, '#ffffff');
      ctx.globalAlpha = lisse((t - 0.85) / 0.2);
      txt(q.haut, W / 2, 96, 22, q.coul, 'center', 800);
      txtBord(q.nom, W / 2, 142, 42, '#ffffff');
      txt(q.sous, W / 2, 190, 22, q.coul, 'center', 800, 500);
      txtBord(q.gros, W / 2, 766, 50, '#ffe9a8');
      txt(q.bas, W / 2, 822, 21, '#ffffff', 'center', 700, 500);
      ctx.globalAlpha = 1;
    }
    voile(1 - t / 0.15); voile((t - r.fin + 0.2) / 0.2);
  }
  /** Le chemin quitte le monde conquis et monte vers le suivant. */
  function voyage(t, p) {
    const de = M.monde(p - 1);
    const a = M.monde(p);
    const q = lisse((t - 0.25) / 1.2);
    const dy = 150 - 170 * q; // la vue monte avec lui
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    const pan = (m, y0, y1, noir) => {
      ctx.save();
      dur(ctx, [0, y0 + 34, W, y0 - 34, W, y1 - 34, 0, y1 + 34]); ctx.clip();
      const v = cartes.fond(m);
      ctx.fillStyle = m.plans[2]; ctx.fillRect(0, y0 - 40, W, y1 - y0 + 80);
      if (v) ctx.drawImage(v, 0, y0 - 40, W, 560);
      ctx.fillStyle = '#0a0718'; ctx.globalAlpha = noir; ctx.fillRect(0, y0 - 40, W, y1 - y0 + 80);
      ctx.restore();
    };
    pan(a, -60 + dy, 420 + dy, 0.75 - 0.6 * q);
    pan(de, 420 + dy, 960 + dy, 0.3 + 0.35 * q);
    ligne(ctx, a.lueur, 5, 0, 454 + dy, W, 386 + dy);
    halo(ctx, 400, 250 + dy, 190, a.lueur, 0.5 * q);
    ctx.drawImage(cartes.gardien(a.boss, false, melange(a.ciel[0], '#08040c', 0.8)), 250, 130 + dy, 306, 218);
    ctx.drawImage(cartes.gardien(de.boss, true), 292, 560 + dy, 252, 180);
    // Chemin en pointillés, du gardien vaincu au premier portail.
    const X = (u) => 150 + 60 * Math.sin(u * 5); const Y = (u) => 700 - 400 * u + dy;
    for (let i = 0; i <= 14; i++) { const u = i / 14; ctx.beginPath(); ctx.arc(X(u), Y(u), 5, 0, TAU); ctx.fillStyle = u <= q ? '#ffc65c' : '#ffffff50'; ctx.fill(); }
    ctx.save();
    ctx.translate(X(q), Y(q) + 6);
    ctx.scale(0.42, 0.42);
    dessineRoi(ctx, { t, k: -1, fin: true, tenue: S.tenue, aura: '#ffffff' });
    ctx.restore();
    ctx.globalAlpha = lisse((t - 0.9) / 0.4);
    txt(`PORTAIL ${p}`, W / 2, 70, 21, a.lueur, 'center', 800);
    txtBord(a.nom, W / 2, 112, 40, '#ffffff');
    ctx.globalAlpha = 1;
    voile(1 - t / 0.2); voile((t - DUREE_VOYAGE + 0.25) / 0.25);
  }
  /** L'ombre tremble, éclate en lumière et réapparaît dans sa nouvelle forme. r : id, forme (0 à 2), corrompue. cent : 100, 200, 300… un palier géant, tout en or, sans changer de corps. */
  function evolution(t, r) {
    const plus = r.corrompue ? 3 : 0;
    const c = r.cent ? '#ffd76a' : AURA[r.forme];
    const u = Math.min(1, t / 0.75);
    const apres = t >= 0.75;
    const e = apres ? 1 + 0.22 * Math.max(0, 1 - (t - 0.75) / 0.3) ** 2 : 0.9 + 0.06 * u;
    ctx.fillStyle = melange(c, '#0a0718', 0.86); ctx.fillRect(0, 0, W, H);
    if (apres) rayons(W / 2, 470, r.cent ? 34 : 22, c, r.cent ? 0.36 : 0.2, 120, t * (r.cent ? 0.5 : 0.25));
    halo(ctx, W / 2, 470, 260 + 160 * (apres ? 1 : u), c, apres ? 0.7 : 0.25 + 0.5 * u);
    flaque(ctx, W / 2, 690, 220, c, t);
    if (!apres) for (let i = 0; i < 14; i++) { // la lumière est aspirée vers elle
      const k = (t * 1.7 + i * 0.37) % 1; const a = i * 2.4; const d = 360 * (1 - k);
      halo(ctx, W / 2 + Math.cos(a) * d, 480 + Math.sin(a) * d, 9, c, k);
    }
    ctx.save();
    ctx.translate(W / 2 + (apres || S.reglages.calme ? 0 : Math.sin(t * 74) * 7 * u), 690);
    ctx.scale(e, e);
    cartes.debout(ctx, r.id, 470, 440, { t, forme: (apres || r.cent ? r.forme : r.forme - 1) + plus });
    ctx.restore();
    if (!apres) voile(u * u * 0.5, c);
    else if (!S.reglages.calme) voile(1 - (t - 0.75) / 0.3, '#ffffff');
    if (apres) {
      const a = lisse((t - 0.85) / 0.2);
      ctx.globalAlpha = a;
      const nb = (x) => String(x).replace('.', ',');
      txt(r.cent ? `NIVEAU ${r.cent}` : 'ÉVOLUTION', W / 2, 96, 22, c, 'center', 800);
      const nom = nomEvolue(r.id, r.forme); const avant = nomEvolue(r.id, r.forme - 1);
      txtBord(nom, W / 2, r.cent ? 142 : 176, nom.length > 18 ? 36 : 44, '#ffffff');
      txt(r.cent ? titre(r.cent) : avant === nom ? 'Son serment grandit' : `${avant} devient`, W / 2, r.cent ? 190 : 134, 23, c, 'center', 900);
      txtBord(r.cent ? `Dégâts ×${nb(REGLES.palier.cent.force)}` : 'Dégâts ×1,3', W / 2, r.cent ? 766 : 772, r.cent ? 58 : 32, r.cent ? '#ffe9a8' : '#ffffff');
      txt(r.cent ? `Son bonus ×${nb(REGLES.palier.cent.don)}  ·  +${REGLES.palier.niveaux} niveaux` : 'et son bonus grandit', W / 2, r.cent ? 822 : 808, r.cent ? 30 : 19, r.cent ? '#ffffff' : '#ffffffc0', 'center', 700);
      ctx.globalAlpha = 1;
    }
    voile(1 - t / 0.15); voile((t - DUREE_EVOLUTION + 0.2) / 0.2);
  }
  return { ouverture, voyage, evolution, gloire, mythe: creerMythes({ ctx, S, W, H, txt, txtBord, rayons }).arrivee, prepare: async (p) => { await decorPret(M.monde(p).fond); await cartes.vignette(M.monde(p - 1)); await cartes.vignette(M.monde(p)); } };
}
