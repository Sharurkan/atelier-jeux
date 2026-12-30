// Chiffres et petits mots du combat. Chacun prend une place libre à sa naissance, puis ils montent tous
// à la même vitesse : deux chiffres ne se recouvrent donc jamais. Le jeu en crée un pour chaque caméra.
import { fx2d } from '@kit/index.js';

const VITESSE = 44; // montée, en pixels d'écran par seconde
const TOTAL = 24;
// Places essayées autour du point voulu, le haut et la droite d'abord (à gauche, il y a le visage du héros) : [largeurs, hauteurs]
const PLACES = [[0, 0], [0, -1.05], [0.55, -1.05], [0, 1.05], [0.55, 1.05], [0, -2.1], [0.6, -2.1], [1.05, 0], [0, 2.1], [0.6, 2.1], [0, -3.15], [0, 3.15], [-0.55, -1.05], [-0.55, 1.05], [-0.6, -2.1], [-0.6, 2.1], [-1.05, 0], [1.1, -2.1], [-1.1, -2.1]];

/** ctx : pour mesurer. cadre(b) remplit b.g, b.d, b.h, b.b (bords permis, repère de la caméra) et b.k (taille d'un pixel d'écran). */
export function creeChiffres(ctx, cadre) {
  const liste = Array.from({ length: TOTAL }, () => ({ v: 0, max: 1, x: 0, y: 0, l: 0, h: 0, s: '', coul: '', taille: 0, poids: 0 }));
  const B = { g: 0, d: 0, h: 0, b: 0, k: 1 };
  const garde = { x: 0, y: 0, l: 0, h: 0 }; // place réservée à une consigne : aucun chiffre n'y naît ni n'y monte
  const reserve = (x, y, l, h) => { garde.x = x; garde.y = y; garde.l = l; garde.h = h; };
  const consigne = (x, y, l, h) => garde.l > 0 && Math.abs(garde.x - x) < (garde.l + l) / 2 && Math.abs(garde.y - y) < (garde.h + h) / 2;
  const gene = (t, x, y, l, h) => t.v > 0 && Math.abs(t.x - x) < (t.l + l) / 2 && Math.abs(t.y - y) < (t.h + h) / 2;

  /** size : hauteur à l'écran. Sans place libre, les plus petits cèdent ; s'il n'y a que de plus gros, on ne l'affiche pas. */
  function ajoute(x, y, s, { color, size, life = 0.8 }) {
    cadre(B);
    const taille = size * B.k;
    ctx.font = `bold ${Math.round(taille)}px ${fx2d.font}`;
    const l = ctx.measureText(s).width + 8 * B.k;
    const h = taille * 1.02;
    const poids = life >= 1 ? 1000 + size : size; // un message passe avant un chiffre
    let px = 0;
    let py = 0;
    let libre = false;
    for (let i = 0; i <= PLACES.length && !libre; i++) {
      const p = PLACES[i % PLACES.length]; // le dernier tour revient au point voulu
      px = Math.max(B.g + l / 2, Math.min(B.d - l / 2, x + p[0] * l));
      py = Math.max(B.h + h / 2, Math.min(B.b - h / 2, y + p[1] * h));
      libre = !consigne(px, py, l, h);
      if (libre) for (const t of liste) if (gene(t, px, py, l, h)) { libre = false; break; }
    }
    if (!libre) {
      if (consigne(px, py, l, h)) return;
      for (const t of liste) if (gene(t, px, py, l, h) && t.poids > poids) return;
      for (const t of liste) if (gene(t, px, py, l, h)) t.v = 0;
    }
    let o = liste[0];
    for (const t of liste) { if (t.v <= 0) { o = t; break; } if (t.v < o.v) o = t; }
    o.v = o.max = life; o.x = px; o.y = py; o.l = l; o.h = h; o.s = s; o.coul = color; o.taille = taille; o.poids = poids;
  }
  function maj(dt) {
    for (const t of liste) if (t.v > 0) { t.v -= dt; t.y -= VITESSE * B.k * dt; if (t.v > 0.12 && consigne(t.x, t.y, t.l, t.h)) t.v = 0.12; } // sous une consigne, il s'efface vite
  }
  function dessine(c) {
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.strokeStyle = '#0b0618';
    for (const t of liste) {
      if (t.v <= 0) continue;
      const age = t.max - t.v;
      const k = 0.55 + 0.45 * Math.min(1, age / 0.08); // il jaillit, sans déborder de sa place
      c.globalAlpha = Math.min(1, t.v / 0.22);
      c.font = `bold ${Math.round(t.taille * k)}px ${fx2d.font}`;
      c.lineWidth = t.taille * 0.2;
      c.strokeText(t.s, t.x, t.y);
      c.fillStyle = t.coul;
      c.fillText(t.s, t.x, t.y);
    }
    c.restore();
  }
  return { ajoute, reserve, maj, dessine, vide() { for (const t of liste) t.v = 0; }, liste };
}
