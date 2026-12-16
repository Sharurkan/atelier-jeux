// La magie de chaque monde : une façon différente de cueillir. Toujours un bonus, jamais une obligation.
// Les aides et le loup cueillent comme d'habitude ; seule la cueillette au doigt change.
import { rng, clamp } from '@kit/index.js';
import { P, accessoires } from './personnages.js';
import { ET, image } from './decor.js';
import { son } from './sons.js';
import { sorte } from './economie.js';
import { REGLE_MER } from './mer.js';

const { rond, remplir, ligne, etoile, peindre } = accessoires;
const G = 180, D = 780, TONS = ['#f0909c', '#5fb2c6', '#f7bb4f'];

// nom et explication ; l'ordre suit les mondes 1 à 13, puis les bébés lunes reprennent la liste.
export const REGLES = [null,
  { id: 'gros', nom: 'Les gros gourmands', mot: 'Tapote les énormes : ils débordent de trésors' },
  { id: 'aimant', nom: 'Les timides', mot: 'Laisse ton doigt immobile, ils viennent à toi' },
  { id: 'givre', nom: 'Le givre', mot: 'Frotte la pièce pour la dégivrer' },
  { id: 'rayon', nom: 'Le rayon de soleil', mot: 'Dans la lumière, tout vaut 3 fois plus' },
  { id: 'onde', nom: 'Les ondes', mot: 'Touche la pièce : l\'onde cueille pour toi' },
  { id: 'dodo', nom: 'Les endormis', mot: 'Plus ils dorment, plus ils valent' },
  { id: 'farce', nom: 'Les farceurs', mot: 'Ils s\'échappent ? Rattrape-les, ils valent 3 fois plus' },
  { id: 'fil', nom: 'Le fil', mot: 'Garde le doigt posé : la ligne grandit, le gain aussi' },
  { id: 'danse', nom: 'La danse', mot: 'Cueille quand ils gonflent : 3 fois plus' },
  { id: 'braise', nom: 'Les braises', mot: 'Touche une braise, elle cueille ses voisins' },
  { id: 'couleur', nom: 'Les couleurs', mot: 'La même couleur à la suite vaut de plus en plus' },
  { id: 'nuit', nom: 'La lanterne', mot: 'Ton doigt éclaire la nuit : tout vaut double' },
  { id: 'douze', nom: 'La petite pluie', mot: 'Douze cueillettes font pleuvoir des trésors' },
];
export const regleDe = (monde) => { const m = sorte(monde); return m === 'mer' ? REGLE_MER : m ? REGLES[1 + ((m - 1) % 13)] : null; };
export const battement = (t) => Math.max(0, Math.cos((t / 1.7) * Math.PI * 2)); // 0..1

const CX = 12, CY = 4;
/** Mémoire d'une pièce, recréée à chaque lancement. */
export const memoire = () => ({ givre: new Float32Array(CX * CY).fill(1), degivre: 0, onde: null, fil: [], calme: 0, px: 0, py: 0, coul: -1, suite: 0, n: 0, pluie: 0 });

export function naitre(r, o, piece) {
  if (!r || o.rare) return;
  if (r.id === 'gros' && rng.chance(0.09) && !piece.objets.some((q) => q.gros)) { o.gros = 5; o.bloque = true; }
  if (r.id === 'braise' && rng.chance(0.22)) o.braise = true;
  if (r.id === 'couleur') o.coul = rng.int(0, 2);
}
/** Le doigt touche un objet. Renvoie le multiplicateur, ou 0 si l'objet n'est pas encore pris. */
export function prendre(r, o, piece, e) {
  if (!r || o.rare) return 1;
  const m = piece.magie;
  switch (r.id) {
    case 'gros':
      if (!o.gros) return 1;
      if (e.t < (o.cd ?? 0)) return 0;
      o.cd = e.t + 0.16;
      if (--o.gros > 0) { son.note(6 - o.gros); o.choc = e.t; return 0; }
      son.palier(); e.semer(7); e.magie();
      return 10;
    case 'aimant': return o.attire ? 2 : 1;
    case 'rayon': { const k = Math.abs(o.x - rayonX(e.t)) < 62; if (k) e.magie(); return k ? 3 : 1; }
    case 'dodo': { const k = 1 + Math.min(4, o.age / 4); if (k > 2) e.magie(); return k; }
    case 'farce':
      if (o.farce) { if (e.t < o.cd) return 0; e.magie(); return 3; }
      if (o.sage || !rng.chance(0.35)) { o.sage = true; return 1; }
      o.farce = true; o.cd = e.t + 0.45;
      o.x = o.bx = clamp(o.x + rng.sign() * rng.range(110, 220), 210, 750); o.f = rng.range(0, 6); o.but = o.x;
      son.note(8);
      return 0;
    case 'fil': m.suite++; if (m.suite === 4) e.magie(); return Math.min(5, 1 + m.suite * 0.25);
    case 'danse': { const k = battement(e.t) > 0.55; if (k) e.magie(); return k ? 3 : 1; }
    case 'braise':
      if (!o.braise) return 1;
      e.magie();
      piece.objets.filter((q) => q !== o && !q.rare && !q.allume && Math.hypot(q.x - o.x, q.y - o.y) < 190).forEach((q, i) => { q.allume = true; e.plusTard(0.12 + i * 0.09, () => e.cueillir(q)); });
      return 3;
    case 'couleur': if (o.coul === m.coul) { m.suite++; if (m.suite === 3) e.magie(); } else { m.coul = o.coul; m.suite = 1; } return 1 + (Math.min(m.suite, 7) - 1) * 0.6;
    case 'nuit': if (++m.n % 6 === 0) e.magie(); return 2;
    case 'banc': if (piece.objets.length < 12 && rng.chance(0.22)) { e.semer(3); e.magie(); son.note(6); } return 1.5; // ses copains arrivent
    case 'douze': if (++m.n >= 12) { m.n = 0; e.magie(); e.pluie(6); } return 1;
    default: return 1;
  }
}
const rayonX = (t) => 480 + Math.sin(t * 0.35) * 220;

/** p : doigt en repère de pièce ({ x, y au-dessus du sol, down, pressed }) ou null s'il est ailleurs. */
export function majRegle(r, piece, dt, p, e) {
  const m = piece.magie;
  if (!r) return;
  if (r.id === 'fil') { if (!p?.down) { m.suite = 0; m.fil.length = 0; } else { m.fil.push([p.x, p.y]); if (m.fil.length > 50) m.fil.shift(); } }
  if (r.id === 'aimant') {
    m.calme = p?.down && Math.hypot(p.x - m.px, p.y - m.py) < 5 ? m.calme + dt : 0;
    if (p) { m.px = p.x; m.py = p.y; }
    for (const o of piece.objets) {
      if (o.rare) continue;
      o.attire = m.calme > 0.35;
      if (o.attire) { const d = Math.hypot(p.x - o.x, p.y - o.y) || 1, v = Math.min(d, 190 * dt); o.x += ((p.x - o.x) / d) * v; o.y += ((p.y - o.y) / d) * v; if (d < 42) { e.cueillir(o); e.magie(); } }
    }
  }
  if (r.id === 'onde') {
    if (p?.pressed && !m.onde) { m.onde = { x: p.x, y: p.y, r: 10 }; son.note(2); }
    if (m.onde) { m.onde.r += 190 * dt; for (const o of [...piece.objets]) if (!o.rare && Math.abs(Math.hypot(o.x - m.onde.x, o.y - m.onde.y) - m.onde.r) < 16) { if (!m.onde.n) e.magie(); m.onde.n = 1; e.cueillir(o); } if (m.onde.r > 330) m.onde = null; }
  }
  if (r.id === 'givre') {
    if (m.degivre > 0) { if ((m.degivre -= dt) <= 0) m.givre.fill(1); return; }
    if (!p?.down) return;
    let reste = 0;
    for (let i = 0; i < m.givre.length; i++) { const x = G + ((i % CX) + 0.5) * ((D - G) / CX), y = -172 + (((i / CX) | 0) + 0.5) * 43; if (Math.hypot(x - p.x, y - p.y) < 62) m.givre[i] = Math.max(0, m.givre[i] - dt * 9); reste += m.givre[i]; }
    if (reste < m.givre.length * 0.12) { m.givre.fill(0); m.degivre = 40; son.palier(); e.magie(5); e.mot('Dégivré !'); e.pluie(7); }
  }
}

// Trois carreaux de givre peints une fois : 48 par pièce, redessinés à chaque image.
const carreaux = [];
const carreau = (n) => (carreaux[n] ??= image(64, 56, (c) => {
  c.globalAlpha = 0.5; remplir(c, rond(32, 28, 31, 27), '#eaf8ff');
  c.globalAlpha = 0.9; for (let k = 0; k < 3; k++) { const a = k * 1.047 + n, q = 7 + n * 3; ligne(c, [[32 - Math.cos(a) * q, 28 - Math.sin(a) * q], [32 + Math.cos(a) * q, 28 + Math.sin(a) * q]], '#ffffff', 2); }
}, 1.5));

// ---------- Dessin : par-dessus la pièce. y : sol à l'écran ----------
export function autourObjet(c, r, o, x, y, t) { // avant l'objet ; renvoie son échelle
  if (!r || o.rare) return 1;
  if (r.id === 'gros' && o.gros) return 2.3 + (t - (o.choc ?? -9) < 0.15 ? 0.35 : 0) - (5 - o.gros) * 0.1;
  if (r.id === 'danse') return 0.85 + battement(t) * 0.5;
  if (r.id === 'braise' && o.braise) { c.globalAlpha = 0.6 + Math.sin(t * 6 + o.f) * 0.25; remplir(c, rond(x, y, 27), '#ff8a4c'); c.globalAlpha = 1; }
  if (r.id === 'couleur') { c.globalAlpha = 0.8; remplir(c, rond(x, y, 25), TONS[o.coul]); c.globalAlpha = 1; }
  if (r.id === 'farce' && o.farce) return 1.15;
  if (r.id === 'dodo') { const k = Math.min(4, o.age / 4); c.globalAlpha = 0.18 * k; remplir(c, rond(x, y, 20 + k * 4), '#e6d8ff'); c.globalAlpha = 1; return 0.85 + k * 0.1; }
  return 1;
}
export function dessusPiece(c, r, piece, y, t, p) {
  if (!r) return;
  const m = piece.magie;
  if (r.id === 'rayon') { const x = rayonX(t), g = c.createLinearGradient(x - 70, 0, x + 70, 0); g.addColorStop(0, 'rgba(255,230,130,0)'); g.addColorStop(0.5, 'rgba(255,236,150,0.5)'); g.addColorStop(1, 'rgba(255,230,130,0)'); c.fillStyle = g; c.fillRect(x - 70, y - 174, 140, 174); }
  if (r.id === 'onde' && m.onde) { c.save(); c.beginPath(); c.rect(G - 4, y - 174, D - G + 8, 174); c.clip(); for (const k of [0, 18]) { c.globalAlpha = (1 - m.onde.r / 340) * (k ? 0.5 : 1); if (m.onde.r > k) peindre(c, rond(m.onde.x, y + m.onde.y, m.onde.r - k), null, '#d8f6ff', 6); } c.restore(); }
  if (r.id === 'aimant' && m.calme > 0.35) { c.globalAlpha = 0.5; peindre(c, rond(m.px, y + m.py, 40 + Math.sin(t * 6) * 5), null, P.rose, 4); c.globalAlpha = 1; }
  if (r.id === 'fil' && m.fil.length > 2) { c.globalAlpha = 0.8; ligne(c, m.fil.filter((_, i) => i % 3 === 0).map(([a, b]) => [a, y + b]), '#e0c4ff', 5); c.globalAlpha = 1; }
  if (r.id === 'givre' && m.degivre <= 0) for (let i = 0; i < m.givre.length; i++) if (m.givre[i] > 0.03) {
    const w = (D - G) / CX, x = G + ((i % CX) + 0.5) * w, yy = y - 172 + (((i / CX) | 0) + 0.5) * 43;
    c.globalAlpha = m.givre[i];
    c.drawImage(carreau(i % 3).c, x - 32, yy - 28, 64, 56);
  }
  if (r.id === 'nuit') { const dans = p && p.y < 20 && p.y > -ET && p.down, x = dans ? p.x : 480 + Math.sin(t * 0.5) * 150, yy = dans ? y + p.y : y - 70, g = c.createRadialGradient(x, yy, 30, x, yy, 190); g.addColorStop(0, 'rgba(12,8,30,0)'); g.addColorStop(1, 'rgba(12,8,30,0.74)'); c.fillStyle = g; c.fillRect(170, y - 174, 620, 174); }
  if (r.id === 'douze') for (let i = 0; i < 12; i++) { const x = 370 + i * 20; if (i < m.n) etoile(c, x, y - 160, 6, P.miel, 0, 1.5); else { c.globalAlpha = 0.45; remplir(c, rond(x, y - 160, 3), P.creme); } c.globalAlpha = 1; }
  c.globalAlpha = 1;
}
