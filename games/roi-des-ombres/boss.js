// Boss en illustrations, animés par le code. L'ombre d'un boss est la même image, recolorée une fois au chargement.
// Un boss absent d'ici garde son dessin de monstres.js.
import { halo } from './trait.js';
import urlCroc from './assets/croc.webp';

// k : échelle ; pied : point posé au sol sous l'origine ; yeux ; souple : [début, fin] de la partie qui ondule ;
// bond : pixels parcourus vers le héros quand il attaque.
const FICHES = {
  croc: { url: urlCroc, k: 0.33, pied: [232, 386], yeux: [[88, 135, 16]], souple: [545, 720], onde: 16, bond: 60 },
};

// Rampe des ombres : noir violacé dans les creux, violet vif dans les lumières.
const RAMPE = [[0, [7, 4, 18]], [0.35, [30, 18, 66]], [0.7, [92, 58, 190]], [1, [214, 176, 255]]];
function enOmbre(img) {
  const s = document.createElement('canvas');
  s.width = img.width; s.height = img.height;
  const g = s.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, s.width, s.height);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const l = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255;
    let n = 1;
    while (n < RAMPE.length - 1 && l > RAMPE[n][0]) n++;
    const [a, A] = RAMPE[n - 1];
    const [b, B] = RAMPE[n];
    const q = (l - a) / (b - a);
    for (let j = 0; j < 3; j++) p[i + j] = A[j] + (B[j] - A[j]) * q;
  }
  g.putImageData(d, 0, 0);
  return s;
}

export const bossPrets = Promise.all(Object.values(FICHES).map(async (f) => {
  f.img = new Image();
  f.img.src = f.url;
  await f.img.decode();
  f.ombre = enOmbre(f.img);
}));

export const enImage = (id) => !!FICHES[id];

/** Même repère que dessineMonstre : origine au sol, regard vers la gauche. o : { t, a, ombre } */
export function dessineBoss(c, id, o) {
  const f = FICHES[id];
  const img = o.ombre ? f.ombre : f.img;
  const { t } = o;
  const w = img.width;
  const h = img.height;
  const a = Math.sin((o.a ?? 0) * Math.PI); // élan 0..1..0
  const [s0, s1] = f.souple;
  c.save();
  c.scale(f.k, f.k);
  c.translate(-a * f.bond, 0);
  c.rotate(-a * 0.05);
  c.scale(1 + a * 0.05, 1 + Math.sin(t * 2.1) * 0.012 - a * 0.04);
  c.translate(-f.pied[0], -f.pied[1]);
  c.drawImage(img, 0, 0, s0, h, 0, 0, s0, h);
  for (let x = s0; x < w; x += 2) {
    const e = Math.min(1, (x - s0) / (s1 - s0));
    const l = Math.min(3, w - x);
    c.drawImage(img, x, 0, l, h, x, Math.sin(t * 2.8 - x * 0.018) * f.onde * e * e, l, h);
  }
  const v = 0.75 + 0.2 * Math.sin(t * 2.4) + a * 0.5;
  for (const [x, y, r] of f.yeux) { halo(c, x, y, r * 2.4, '#ff2a2a', v, r * 1.6); halo(c, x, y, r * 0.7, '#ffd0c0', v); }
  c.restore();
}
