// Les auras des armes : ce qui brûle, flotte ou crépite autour de la lame. Plus le rang monte, plus elle est forte.
// Tout est peint une fois par arme (halo et langue de feu), puis seulement posé : rien n'est calculé ni alloué en combat.
import { ARMES } from './donnees.js';

// n : langues qui montent. h : leur hauteur. l : leur largeur. noir : cœur de flamme noire. halo : force de la lueur.
// eclats : étincelles ; tombe : elles tombent (givre). ames : esprits qui s'échappent. foudre : arcs sur la lame.
const AURAS = {
  croc: { halo: 0.3 }, jumelles: { halo: 0.34, eclats: 3 },
  brume: { halo: 0.36, n: 5, h: 130, l: 46, a: 0.34 }, soie: { halo: 0.38, eclats: 5 },
  givre: { halo: 0.42, n: 5, h: 120, l: 50, a: 0.3, eclats: 9, tombe: true }, orage: { halo: 0.42, foudre: 2, eclats: 4 },
  serment: { halo: 0.5, n: 8, h: 210, l: 54, a: 0.6 }, veuve: { halo: 0.5, n: 8, h: 190, l: 50, a: 0.6, eclats: 4 },
  braise: { halo: 0.55, n: 11, h: 260, l: 58, a: 0.9, eclats: 8 }, tyran: { halo: 0.6, n: 11, h: 290, l: 72, a: 0.92, noir: true, eclats: 6 },
  eclipse: { halo: 0.62, n: 10, h: 230, l: 58, a: 0.8, noir: true, ames: 5 }, nuits: { halo: 0.62, n: 9, h: 300, l: 72, a: 0.9, noir: true, eclats: 5 },
  aube: { halo: 0.66, n: 12, h: 290, l: 66, a: 0.92, noir: true, eclats: 8 }, dernier: { halo: 0.75, n: 16, h: 380, l: 86, a: 0.95, noir: true, eclats: 12, foudre: 1 },
  rival: { halo: 0.6, n: 9, h: 250, l: 62, a: 0.85, eclats: 6 },
};
// D'où part l'aura, le long de la lame (repère de l'image : garde en 0,0, pointe en haut).
const LIGNES = { droite: (b) => [[0, -b * 0.06], [0, -b * 0.95]], lance: (b) => [[0, -b * 0.5], [0, -b * 0.98]], faux: () => [[-96, -396], [-20, -416], [66, -384], [124, -300], [150, -196]] };
const TAU = Math.PI * 2;
const hasard = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** La lame en lumière, floue : posée derrière l'arme. Deux fois plus petite que l'image. */
function lueur(img, coul) {
  const s = toile(240, 400), g = s.getContext('2d'); // 160 × 320, et 40 de marge
  g.shadowColor = coul;
  g.shadowOffsetX = 1000; // l'image reste dehors, seule son ombre colorée se pose
  for (const b of [34, 20, 9]) { g.shadowBlur = b; g.drawImage(img, 40 - 1000, 40, 160, 320); }
  return s;
}
const goutte = (g, k, x = 32) => { // flamme pointue, penchée, base en bas
  g.beginPath(); g.moveTo(x + 7 * k, 126 - 122 * k);
  g.bezierCurveTo(x - 3 * k, 126 - 78 * k, x + 28 * k, 126 - 62 * k, x + 23 * k, 126 - 28 * k);
  g.bezierCurveTo(x + 19 * k, 128, x - 19 * k, 128, x - 23 * k, 126 - 28 * k);
  g.bezierCurveTo(x - 26 * k, 126 - 60 * k, x - 2 * k, 126 - 74 * k, x + 7 * k, 126 - 122 * k);
};
function langue(coul, noir) {
  const s = toile(64, 128), g = s.getContext('2d');
  const d = g.createLinearGradient(0, 0, 0, 128);
  d.addColorStop(0, coul); d.addColorStop(0.75, coul); d.addColorStop(1, `${coul}00`);
  g.fillStyle = d; goutte(g, 1); g.fill();
  const e = g.createLinearGradient(0, 30, 0, 124);
  e.addColorStop(0, noir ? '#07030a' : '#ffffffd0'); e.addColorStop(0.7, noir ? '#07030ae0' : '#ffffff70'); e.addColorStop(1, noir ? '#07030a00' : '#ffffff00');
  g.fillStyle = e; goutte(g, noir ? 0.72 : 0.5); g.fill();
  return s;
}
/** Un esprit : une tête, deux yeux vides, une traîne. */
function esprit(coul) {
  const s = toile(64, 96), g = s.getContext('2d');
  const d = g.createLinearGradient(0, 0, 0, 96);
  d.addColorStop(0, '#eafff8'); d.addColorStop(0.35, coul); d.addColorStop(1, `${coul}00`);
  g.fillStyle = d;
  g.beginPath(); g.arc(32, 24, 18, Math.PI, 0); g.bezierCurveTo(50, 52, 34, 62, 40, 94); g.bezierCurveTo(24, 78, 14, 54, 14, 24); g.fill();
  g.fillStyle = '#04140f';
  for (const x of [25, 39]) { g.beginPath(); g.ellipse(x, 24, 4, 6, 0, 0, TAU); g.fill(); }
  g.beginPath(); g.ellipse(32, 37, 3.4, 5.4, 0, 0, TAU); g.fill();
  return s;
}

const pretes = {}, eveils = {};
// Une arme éveillée (étoiles au maximum) brûle deux fois plus fort, et un œil s'ouvre sur sa lame.
export const ETOILES_EVEIL = 8;
const eveillee = (q) => ({ ...q, halo: Math.min(1, q.halo * 1.5), n: Math.round((q.n ?? 4) * 1.6), h: (q.h ?? 150) * 1.12, l: (q.l ?? 46) * 1.15, a: Math.min(1, (q.a ?? 0.55) * 1.1), eclats: Math.max(6, (q.eclats ?? 0) * 2) });
function prepare(a, eveil) {
  const coul = a.lueur ?? '#dfe8ff'; // éveillées, même les deux premières brûlent
  if (!AURAS[a.id] && !eveil) return null;
  const q = eveil ? eveillee(AURAS[a.id] ?? { halo: 0.3 }) : AURAS[a.id];
  const type = a.prise === 'lourd' && a.miroir ? 'faux' : a.prise === 'deux' ? 'lance' : 'droite';
  // du repère de l'image à celui de la main : la lame part vers +x
  const pts = LIGNES[type](a.bout).map(([x, y]) => [(a.main[1] - y) * a.taille, (x - a.main[0]) * a.taille * (a.miroir ? -1 : 1)]);
  return { q, pts, coul, oeil: eveil ? [(a.main[1] + (type === 'droite' ? a.bout * 0.24 : a.bout * 0.62)) * a.taille, type === 'faux' ? -(20 - a.main[0]) * a.taille : 0] : null, lueur: lueur(a.img, coul), langue: q.n ? langue(coul, q.noir) : null, esprit: q.ames ? esprit(coul) : null };
}
const P = [0, 0];
function sur(pts, u) { // un point de la ligne, u de 0 à 1
  const v = Math.min(0.9999, Math.max(0, u)) * (pts.length - 1), i = Math.floor(v), f = v - i;
  P[0] = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f; P[1] = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
}

/**
 * Aura d'une arme, main en (0,0), lame vers +x. angle : rotation de la lame, pour que tout monte vers le haut de l'écran.
 * devant : false avant de dessiner l'arme, true après. o : { t, frappe (0..1), calme (moins d'effets), feu (0..1 : elle grandit au repos) }
 */
export function auraArme(c, a, angle, devant, { t, frappe = 0, calme = false, eveil = false, feu = 0 }) {
  const file = eveil ? eveils : pretes;
  const e = file[a.id] === undefined ? (file[a.id] = prepare(a, eveil)) : file[a.id];
  if (!e) return;
  const { q, pts } = e, k = a.taille, mode = c.globalCompositeOperation, alpha = c.globalAlpha;
  if (!devant) {
    c.save();
    c.rotate(Math.PI / 2); if (a.miroir) c.scale(-1, 1);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = alpha * Math.min(1, q.halo * (0.85 + 0.15 * Math.sin(t * 3.1)) + frappe * 0.35);
    c.drawImage(e.lueur, (-240 - a.main[0]) * k, -(530 + a.main[1]) * k, 480 * k, 800 * k);
    c.restore();
  }
  const n = calme ? 0 : q.n ?? 0;
  for (let i = devant ? 1 : 0; i < n; i += devant ? 3 : 1) { // une sur trois passe devant la lame
    if (!devant && i % 3 === 1) continue;
    const vie = t * (0.85 + 0.5 * hasard(i)) + hasard(i, 2), f = vie - Math.floor(vie), tour = Math.floor(vie);
    sur(pts, (i + hasard(i + tour, 3)) / n);
    const g = Math.sin(Math.min(1, f * 1.6 + 0.12) * Math.PI * 0.5) * (1 - f * f), L = q.l * k * (0.6 + 0.6 * hasard(i, 4)) * (0.5 + 0.5 * g), H = q.h * k * (1 + 0.45 * feu) * (0.55 + 0.6 * hasard(i, 5)) * g;
    c.save();
    c.translate(P[0], P[1]); c.rotate(-angle); // debout, quel que soit le geste
    c.translate(Math.sin(t * 5 + i * 2) * 5, -f * q.h * k * 0.35);
    c.rotate(Math.sin(t * 3.3 + i) * 0.16); if (i % 2) c.scale(-1, 1);
    c.globalAlpha = alpha * q.a * (devant ? 0.7 : 1) * (1 - f) ** 0.6;
    c.drawImage(e.langue, -L, -H, L * 2, H * 1.08);
    c.restore();
  }
  if (devant && !calme) {
    c.save(); c.rotate(-angle);
    const ca = Math.cos(angle), sa = Math.sin(angle);
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = e.coul;
    for (let i = 0; i < (q.eclats ?? 0); i++) { // étincelles, ou neige
      const vie = t * (0.5 + 0.5 * hasard(i, 6)) + hasard(i, 7), f = vie - Math.floor(vie);
      sur(pts, hasard(i + Math.floor(vie), 8));
      const x = P[0] * ca - P[1] * sa + Math.sin(t * 4 + i * 3) * 16 + (hasard(i, 9) - 0.5) * 60 * k, y = P[0] * sa + P[1] * ca + (q.tombe ? 1 : -2.4) * f * 130 * k, r = (8 + 10 * hasard(i, 10)) * (1 - f);
      c.globalAlpha = alpha * Math.min(1, (1 - f) * 1.5);
      c.beginPath(); c.moveTo(x, y - r * 1.7); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.7); c.lineTo(x - r, y); c.fill();
    }
    c.globalCompositeOperation = mode;
    for (let i = 0; i < (q.ames ?? 0); i++) {
      const vie = t * 0.42 + i / q.ames, f = vie - Math.floor(vie);
      sur(pts, hasard(i + Math.floor(vie), 11));
      const x = P[0] * ca - P[1] * sa + Math.sin(t * 2.4 + i * 2) * 24, y = P[0] * sa + P[1] * ca - f * 260 * k, r = 36 * k * Math.min(1, f * 5);
      c.globalAlpha = alpha * 0.9 * Math.sin(Math.PI * Math.min(1, f * 1.05));
      c.drawImage(e.esprit, x - r, y - r, r * 2, r * 3);
    }
    c.restore();
    for (let i = 0; i < (q.foudre ?? 0); i++) { // un arc court sur la lame, par à-coups
      const top = Math.floor(t * 11 + i * 0.5), v = hasard(top, 20 + i);
      if (v > 0.5) continue;
      c.globalCompositeOperation = 'lighter';
      for (let p = 0; p < 2; p++) {
        c.beginPath();
        for (let j = 0; j <= 6; j++) { sur(pts, v * 1.2 + j * 0.07); c.lineTo(P[0], P[1] + (hasard(top + j, 30 + i) - 0.5) * 86 * k); }
        c.globalAlpha = alpha * (p ? 0.95 : 0.5); c.strokeStyle = p ? '#ffffff' : e.coul; c.lineWidth = p ? 3 : 10; c.lineJoin = 'bevel'; c.stroke();
      }
    }
  }
  if (devant && e.oeil) oeil(c, e.oeil[0], e.oeil[1], angle, 34 * Math.max(0.7, k), e.coul, t, alpha);
  c.globalAlpha = alpha; c.globalCompositeOperation = mode;
}
/** L'œil d'une arme éveillée : il cligne, et suit l'ennemi. */
function oeil(c, x, y, angle, r, coul, t, alpha) {
  const f = (t * 0.31) % 1, ouvert = f > 0.95 ? Math.abs(f - 0.975) / 0.025 : 1;
  c.save(); c.translate(x, y); c.rotate(-angle * 0.35);
  c.globalAlpha = alpha; c.globalCompositeOperation = 'source-over';
  const amande = (k) => { c.beginPath(); c.moveTo(-r * k, 0); c.quadraticCurveTo(0, -r * 1.15 * k * ouvert, r * k, 0); c.quadraticCurveTo(0, r * 1.15 * k * ouvert, -r * k, 0); };
  amande(1.32); c.fillStyle = '#07030a'; c.fill();
  amande(1); c.fillStyle = coul; c.fill();
  amande(0.62); c.fillStyle = '#ffffff'; c.globalAlpha = alpha * 0.75; c.fill();
  c.globalAlpha = alpha;
  c.beginPath(); c.ellipse(Math.sin(t * 1.3) * r * 0.16, 0, r * 0.13, r * 0.5 * ouvert, 0, 0, TAU); c.fillStyle = '#07030a'; c.fill();
  c.restore();
}
