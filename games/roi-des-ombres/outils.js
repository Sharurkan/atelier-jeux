// Outils de dessin : textes, cadres, jauges et images gardées.
import { clamp } from '@kit/index.js';
import { relief } from './parure.js';
import { dessineArme } from './heros.js';
import { melange } from './decor.js';
import { dessineMonstre } from './monstres.js';
import { dessineRoi, auraTenue } from './roi.js';
import { COUL_RANG, ESP } from './donnees.js';
import { echelleVraie, visage, hauteur } from './boss.js';
import { PAL, ctx, GARDIEN_DIVIN } from './etat.js';
import { vignetteArme } from './objets.js';
import { medaille } from './formes.js';

// ---------- Dessin : outils ----------
export const FONTE = "'Avenir Next Condensed','Roboto Condensed','sans-serif-condensed','Arial Narrow',system-ui,sans-serif";
const fontes = {};
export function txt(s, x, y, t, coul = PAL.fg, al = 'left', gras = 700, large = undefined) { // large : largeur maximale, le texte se serre
  const k = gras * 1000 + t;
  ctx.font = fontes[k] ??= `${gras} ${t}px ${FONTE}`;
  ctx.textAlign = al;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = coul;
  ctx.fillText(s, x, y, large);
}
// Un montant qui ne tremble pas : chaque chiffre a la même place. Aligné à droite ; rend la largeur.
const cases = {};
export function txtFixe(s, x, y, t, coul) {
  ctx.font = fontes[900000 + t] ??= `900 ${t}px ${FONTE}`;
  const c = cases[t] ??= { chiffre: Math.max(...'0123456789'.split('').map((q) => ctx.measureText(q).width)) };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = coul;
  let l = 0;
  for (let i = s.length - 1; i >= 0; i--) {
    const q = s[i];
    const w = q >= '0' && q <= '9' ? c.chiffre : (c[q] ??= ctx.measureText(q).width);
    ctx.fillText(q, x - l - w / 2, y);
    l += w;
  }
  return l;
}
export function largeurTexte(s, t) { ctx.font = `900 ${t}px ${FONTE}`; return ctx.measureText(s).width; }
export function txtBord(s, x, y, t, coul, al = 'center') {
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
export function cadre(x, y, w, h, fond, bord, coin = 10, ep = 1.6) {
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
  if (fond && h >= 28) relief(ctx, x, y, w, h, bord, coin);
}
export function jauge(x, y, w, h, k, coul, fond = '#0b0814b0') {
  ctx.fillStyle = fond;
  ctx.beginPath(); ctx.roundRect(x - 2, y - 2, w + 4, h + 4, h / 2 + 2); ctx.fill();
  if (k > 0.01) { ctx.fillStyle = coul; ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * clamp(k, 0, 1)), h, h / 2); ctx.fill(); }
}
// Vignettes dessinées une fois.
const vues = new Map();
export function vue(cle, w, h, f) {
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
export const vueArme = (a, ok, w = 60, h = 62) => vue(`a${a.id}${ok}${w}`, w, h, (g) => {
  if (vignetteArme(g, a.id, w, h)) { g.setTransform(2, 0, 0, 2, 0, 0); if (!ok) silhouette(g, w, h, melange(PAL.muted, PAL.fg, 0.14)); return; }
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
export const vueOmbre = (e, etat, forme = 0) => vue(`o${e.id}${etat}${forme}`, 82, 74, (g) => {
  g.translate(41, 68);
  const k = { dragon: 0.38, araignee: 0.42, loup: 0.42 }[e.corps] ?? 0.4;
  g.scale(-k, k);
  dessineMonstre(g, e, { t: 1, ombre: etat, forme, sansSceau: true, echelle: 1 / (e.boss ? 1.5 : 1) });
  g.setTransform(2, 0, 0, 2, 0, 0);
  if (forme > 2) medaille(g, 14, 60, 13);
  if (!etat) silhouette(g, 82, 74, melange(PAL.muted, PAL.fg, 0.14));
});
// Portrait serré sur la tête, pour une petite case : le visage à gauche, la droite libre pour le niveau.
const SERRE = { loup: 0.95, araignee: 0.8, dragon: 0.62, reine: 0.55, neant: 0.46 };
export const vuePortrait = (e, forme, w, h) => vue(`p${e.id}${forme}${w}x${h}`, w, h, (g) => {
  const k = h / (hauteur(e.id) * (SERRE[e.id] ?? SERRE[e.corps] ?? 0.55));
  const [x, y] = visage(e.id);
  g.translate(w * 0.4, h * 0.5);
  g.scale(-k, k);
  g.translate(-x, y);
  dessineMonstre(g, e, { t: 1, ombre: true, forme, sansSceau: true, leger: true, echelle: 1 / (e.boss ? 1.5 : 1) });
});
export const vueTenue = (i, ok) => vue(`t${i}${ok}`, 125, 104, (g) => {
  g.translate(60, 178);
  g.scale(0.72, 0.72);
  dessineRoi(g, { tenue: i, sienne: true, t: 1.2, k: -1, aura: i > 1 ? auraTenue(i, COUL_RANG) : null });
  g.setTransform(2, 0, 0, 2, 0, 0);
  if (!ok) silhouette(g, 125, 104, melange(PAL.muted, PAL.fg, 0.14));
});

const echelleDessin = (e) => e.special === 'rival' ? 1.15 : e.special && e.special !== 'tour' ? 1.35 : (e.boss ? (ESP[e.id].corps === 'dragon' ? 1.0 : 1.12) : e.elite ? 1.5 : 1.05) * ({ dragon: 0.86, araignee: 0.82 }[ESP[e.id].corps] ?? 1);

// Échelle passée à dessineMonstre, qui grandit déjà les boss de moitié.
export const echelle = (e) => { const k = echelleVraie(e.id); return k ? (k * (e.elite ? 1.2 : 1) * (e.mythe ? GARDIEN_DIVIN : 1)) / (ESP[e.id].boss ? 1.5 : 1) : echelleDessin(e); };
