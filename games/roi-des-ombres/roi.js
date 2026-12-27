// Le roi : illustration en deux calques (corps, épée) animée par le code.
// Même repère que l'ancien dessin : origine aux pieds, regard vers la droite, yeux à y = -205.
import { halo, flammes } from './trait.js';
import { fxRng } from '@kit/index.js';
import urlCorps from './assets/roi-corps.webp';
import urlEpee from './assets/roi-epee.webp';

const charge = (u) => { const i = new Image(); i.src = u; return i; };
const corps = charge(urlCorps);
const epee = charge(urlEpee);
export const roiPret = Promise.all([corps.decode(), epee.decode()]);

const K = 0.24; // pixels de l'image → unités du jeu
const PX = 420; // milieu des pieds dans l'image
const PY = 992;
const MAIN = [486, 538]; // la main tient l'épée ici
const SOUPLE = 262; // à gauche de cette colonne : cape et cheveux, qui flottent
const PAS = 2;

const braises = Array.from({ length: 12 }, () => ({ x: fxRng.range(-70, 90), v: fxRng.range(0.25, 0.6), d: fxRng.range(0, 1), r: fxRng.range(2, 5) }));

// Angle de l'épée : repos, armé, frappe, retour. Trois frappes différentes à la suite.
const COUPS = [[-2.1, 0.2], [0.45, -1.7], [-2.6, 0.35]];
const doux = (k) => k * k * (3 - 2 * k);
function angle(combo, k) {
  if (k < 0) return 0;
  const [a, b] = COUPS[combo % COUPS.length];
  if (k < 0.28) return a * doux(k / 0.28);
  if (k < 0.5) return a + (b - a) * doux((k - 0.28) / 0.22);
  return b * (1 - doux((k - 0.5) / 0.5));
}

/** o : { t, k (coup 0..1 ou <0), combo, course (0..1), aura (couleur), lueur } */
export function dessineRoi(c, o) {
  const { t, k, course = 0, aura = null } = o;
  const frappe = k >= 0 ? Math.sin(Math.min(1, k * 1.4) * Math.PI) : 0;
  const pas = course * Math.abs(Math.sin(t * 9));
  if (aura) {
    halo(c, 0, -120, 125, aura, 0.4 + 0.06 * Math.sin(t * 2.2), 160);
    c.save(); c.translate(-4, 6); flammes(c, t, 62, 190, aura, 0.3, 9); c.restore();
  }
  c.save();
  c.translate(0, -pas * 7);
  c.rotate(frappe * 0.09 + course * 0.07);
  c.scale(-K, K * (1 + Math.sin(t * 2.4) * 0.006 - frappe * 0.02)); // l'image regarde à gauche
  c.translate(-PX, -PY);

  // cape et cheveux par colonnes : l'onde grandit vers l'extérieur
  const vent = 1 + course * 1.1 + frappe * 1.2;
  for (let x = 0; x < SOUPLE; x += PAS) {
    const e = 1 - x / SOUPLE;
    const dy = Math.sin(t * 2.7 + x * 0.021) * 26 * e * e * vent - course * 40 * e * e;
    const l = Math.min(PAS + 1, SOUPLE - x);
    c.drawImage(corps, x, 0, l, 700, x, dy, l, 700);
  }
  c.drawImage(corps, 0, 700, SOUPLE, corps.height - 700, 0, 700, SOUPLE, corps.height - 700);
  c.drawImage(corps, SOUPLE, 0, corps.width - SOUPLE, corps.height, SOUPLE, 0, corps.width - SOUPLE, corps.height);

  // épée, puis la main par-dessus
  c.save();
  c.translate(MAIN[0], MAIN[1]);
  c.rotate(-angle(o.combo ?? 0, k) + Math.sin(t * 2.4) * 0.008);
  c.translate(-MAIN[0], -MAIN[1]);
  c.drawImage(epee, 0, 0);
  halo(c, 433, 587, 75, '#ff3226', 0.55 + 0.25 * Math.sin(t * 3.1));
  halo(c, 110, 925, 120, '#ff4a1e', 0.35 + 0.2 * Math.sin(t * 2.3 + 1) + frappe * 0.4);
  c.restore();
  c.drawImage(corps, 446, 478, 74, 108, 446, 478, 74, 108);

  // regard
  const y = 0.6 + 0.2 * Math.sin(t * 1.9) + frappe * 0.5 + (o.lueur ?? 0);
  halo(c, 369, 133, 26, '#ff2a2a', y, 14);
  halo(c, 339, 143, 20, '#ff2a2a', y * 0.8, 11);
  c.restore();

  for (const b of braises) {
    const q = (t * b.v + b.d) % 1;
    halo(c, b.x + Math.sin(t * 2 + b.d * 9) * 8, -q * 230, b.r, '#ff7a3a', Math.sin(q * Math.PI) * 0.9);
  }
}
