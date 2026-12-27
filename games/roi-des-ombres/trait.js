// Outils de dessin partagés : formes, membres, lueurs. Points = [x, y, x, y, ...].
export const TAU = Math.PI * 2;
export const STYLE = { contour: '#0b0814', epais: 1.7 };

export function dur(c, p) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
}
// Forme fermée et douce (passe par le milieu de chaque côté).
export function doux(c, p) {
  const n = p.length;
  c.beginPath();
  c.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2);
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2);
  }
  c.closePath();
}
export function plein(c, coul, e = STYLE.epais) {
  if (e) {
    c.lineWidth = e * 2;
    c.lineJoin = 'round';
    c.strokeStyle = STYLE.contour;
    c.stroke();
  }
  c.fillStyle = coul;
  c.fill();
}
export function rond(c, x, y, rx, ry = rx, a = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
}
export function ligne(c, coul, w, ...p) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = coul;
  c.stroke();
}
// Segment qui s'affine, avec une bande d'ombre d'un côté.
export function segment(c, x1, y1, x2, y2, w1, w2, clair, ombre, cote = 1) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const nx = -Math.sin(a);
  const ny = Math.cos(a);
  c.beginPath();
  c.arc(x1, y1, w1, a + Math.PI / 2, a - Math.PI / 2);
  c.arc(x2, y2, w2, a - Math.PI / 2, a + Math.PI / 2);
  c.closePath();
  plein(c, clair);
  c.beginPath();
  c.moveTo(x1 + nx * w1 * cote, y1 + ny * w1 * cote);
  c.lineTo(x2 + nx * w2 * cote, y2 + ny * w2 * cote);
  c.lineTo(x2 + nx * w2 * 0.1 * cote, y2 + ny * w2 * 0.1 * cote);
  c.lineTo(x1 + nx * w1 * 0.1 * cote, y1 + ny * w1 * 0.1 * cote);
  c.fillStyle = ombre;
  c.fill();
}
// Membre en deux segments, avec un seul contour (pas de rond au coude).
export function membre(c, x1, y1, x2, y2, x3, y3, w1, w2, w3, clair, ombre, cote = 1) {
  const e = STYLE.epais;
  STYLE.epais = 0;
  ligne(c, STYLE.contour, (w2 + e) * 2, x2, y2, x2, y2);
  const k = STYLE.contour;
  segment(c, x1, y1, x2, y2, w1 + e, w2 + e, k, k, cote);
  segment(c, x2, y2, x3, y3, w2 + e, w3 + e, k, k, cote);
  segment(c, x1, y1, x2, y2, w1, w2, clair, ombre, cote);
  segment(c, x2, y2, x3, y3, w2, w3, clair, ombre, cote);
  STYLE.epais = e;
}
// Coude ou genou : renvoie dans J pour ne rien allouer.
export const J = { x: 0, y: 0 };
export function pli(ax, ay, bx, by, l1, l2, sens) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.min(Math.hypot(dx, dy) || 1, l1 + l2 - 0.5);
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * sens;
  const a = Math.atan2(dy, dx);
  J.x = ax + Math.cos(a) * k - Math.sin(a) * h;
  J.y = ay + Math.sin(a) * k + Math.cos(a) * h;
  return J;
}

// Halo doux pré-dessiné par couleur : bien moins cher que shadowBlur.
const halos = new Map();
export function halo(c, x, y, r, coul, alpha = 1, ry = r) {
  let s = halos.get(coul);
  if (!s) {
    s = document.createElement('canvas');
    s.width = s.height = 128;
    const g = s.getContext('2d');
    const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    d.addColorStop(0, coul);
    d.addColorStop(0.25, coul + '99');
    d.addColorStop(0.6, coul + '2e');
    d.addColorStop(1, coul + '00');
    g.fillStyle = d;
    g.fillRect(0, 0, 128, 128);
    halos.set(coul, s);
  }
  const a = c.globalAlpha;
  const o = c.globalCompositeOperation;
  c.globalAlpha = a * alpha;
  c.globalCompositeOperation = 'lighter';
  c.drawImage(s, x - r, y - ry, r * 2, ry * 2);
  c.globalAlpha = a;
  c.globalCompositeOperation = o;
}
// Langue de feu vaporeuse, peinte une fois par couleur : large et douce en bas, effilée et ondulée en haut.
const langues = new Map();
function langue(coul) {
  let s = langues.get(coul);
  if (s) return s;
  s = document.createElement('canvas');
  s.width = 64; s.height = 160;
  const g = s.getContext('2d');
  g.globalCompositeOperation = 'lighter';
  for (const [f, al] of [[1, 0.075], [0.5, 0.11]]) for (let i = 0; i < 60; i++) {
    const k = i / 59;
    const r = (3 + 23 * (1 - k) ** 1.3 * Math.min(1, k * 7 + 0.35)) * f;
    const x = 32 + Math.sin(k * 6.5) * 9 * k;
    const y = 134 - k * 126;
    const d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, coul);
    d.addColorStop(1, `${coul}00`);
    g.globalAlpha = al * (1.15 - k * 0.6);
    g.fillStyle = d;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  langues.set(coul, s);
  return s;
}
// Flamme d'aura : langues qui montent.
export function flammes(c, t, w, h, coul, alpha, n = 7) {
  n = Math.round(n * 1.5);
  const o = c.globalCompositeOperation;
  const a = c.globalAlpha;
  const s = langue(coul);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const k = (t * (0.55 + (i % 3) * 0.13) + i * 0.377) % 1;
    const x = Math.sin(i * 2.4) * w * (1 - k * 0.3) + Math.sin(t * 3 + i) * 5;
    const v = Math.sin(k * Math.PI);
    const l = (20 + (i % 4) * 7) * (0.6 + 0.4 * v) * (i % 2 ? 1 : -1); // une sur deux est retournée
    const q = (62 + (i % 3) * 26) * (0.55 + 0.45 * v);
    c.globalAlpha = a * Math.min(1, alpha * 1.7) * v;
    c.save();
    c.translate(x, -k * h * 0.8);
    c.scale(l / 32, 1);
    c.drawImage(s, -32, -q * 0.84, 64, q);
    c.restore();
  }
  c.globalAlpha = a;
  c.globalCompositeOperation = o;
}
