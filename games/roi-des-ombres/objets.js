// Les objets sculptés (outils/arme, outils/armes, outils/coffre, outils/mimique, outils/marchand) : armes, coffres, marchand.
import { ARMES } from './donnees.js';
import { halo } from './trait.js';
const URLS = import.meta.glob('./assets/objets/*.webp', { eager: true, query: '?url', import: 'default' });
const imgs = {};
export const objetsPrets = Promise.all(Object.entries(URLS).map(([u, url]) => {
  const i = new Image();
  i.src = url;
  return i.decode().then(() => { imgs[u.match(/([^/]+)\.webp$/)[1]] = i; }, () => {});
}));
export const objet = (nom) => imgs[nom];
/** Le marchand des limbes, sol en (0,0), tourné vers la gauche : il flotte, sa lanterne vacille, ses yeux aussi. */
export function marchand(c, t) {
  const img = imgs.marchand;
  if (!img) return;
  const h = 296, l = (h * img.width) / img.height, y = -h - 5 + 5 * Math.sin(t * 1.8);
  c.save();
  c.rotate(0.012 * Math.sin(t * 1.3));
  c.scale(-1, 1);
  c.drawImage(img, -l / 2, y, l, h);
  c.restore();
  const f = 0.75 + 0.12 * Math.sin(t * 11) + 0.08 * Math.sin(t * 17.3);
  halo(c, -l * 0.18, y + h * 0.7, 74, '#4fd8ff', f);
  halo(c, -l * 0.135, y + h * 0.305, 26, '#8ff0ff', 0.5 + 0.2 * Math.sin(t * 2.6));
}
/** L'autel de sang, sol en (0,0) : la vasque bat comme un cœur, les bougies tremblent, une goutte remonte. */
export function autel(c, t) {
  const img = imgs.autel;
  if (!img) return;
  const l = 216, h = (l * img.height) / img.width, b = Math.max(0, Math.sin(t * 2.4)) ** 4;
  halo(c, 0, -h * 0.5, 170, '#c4123a', 0.35 + 0.2 * b);
  c.drawImage(img, -l / 2, -h, l, h);
  halo(c, 0, -h * 0.8, 48 + 12 * b, '#ff2f52', 0.25 + 0.3 * b);
  for (let i = 0; i < 5; i++) { // les gouttes montent vers le plafond
    const u = (t * 0.32 + i * 0.2) % 1;
    c.globalAlpha = Math.sin(u * Math.PI);
    c.fillStyle = '#ff4a66';
    c.beginPath(); c.ellipse(Math.sin(i * 2.4 + t) * 20, -h * 0.86 - u * 120, 3.4 - u, 5.5 - 2 * u, 0, 0, 6.283); c.fill();
  }
  c.globalAlpha = 1;
}
/** La Mimique, pieds en (0,0). i : 0 fermée (le coffre abandonné) … 5 gueule grande ouverte. 6 à 8 : le vrai coffre s'ouvre, plein d'or. */
export function mimique(c, i) {
  const img = imgs.mimique;
  if (!img) return;
  const l = img.width / 3, h = img.height / 3; // planche de 3 × 3
  c.drawImage(img, (i % 3) * l, (i / 3 | 0) * h, l, h, -84, -144, 168, 156);
}

// L'image d'une arme couvre 320 sur 640, pointe en haut, garde en (160, 450). Tout est donné depuis la garde.
// main : où la main la tient. taille : dans l'illustration du héros. bout : la pointe. cadre : centre et hauteur, pour les vignettes.
// prise : comment il frappe (articule.js). ecart : distance entre ses deux mains. miroir : la lame d'une faux part devant lui.
const FORMES = {
  dague: { main: [0, 58], taille: 0.5, bout: 334, cadre: [0, -98, 470], prise: 'une', ecart: 25 },
  double: { main: [0, 54], taille: 0.54, bout: 352, cadre: [0, -108, 490], prise: 'dagues', ecart: 25 },
  katana: { main: [0, 62], taille: 0.8, bout: 426, cadre: [18, -130, 620], prise: 'une', ecart: 40 },
  epee: { main: [0, 66], taille: 0.92, bout: 434, cadre: [0, -128, 610], prise: 'lourd', ecart: 46 },
  lance: { main: [0, 30], taille: 1.02, bout: 440, cadre: [0, -124, 640], prise: 'deux', ecart: 100 },
  faux: { main: [-88, 40], taille: 0.92, bout: 420, cadre: [30, -124, 650], prise: 'lourd', ecart: 100, miroir: true },
};
const GEANTES = { tyran: 1, dernier: 1.12 }; // plus grandes que leur forme : elles doivent impressionner
const FORME = Object.fromEntries(ARMES.map((a) => [a.id, { ...FORMES[a.forme], ...(GEANTES[a.id] && { taille: GEANTES[a.id] }) }]));
/** La lame du Rival : elle n'est pas à gagner. */
const RIVALE = { id: 'rival', forme: 'epee', lueur: '#ff2f52' };
FORME.rival = FORMES.epee;
/** Ce que le héros tient en ce moment : mis à jour par le jeu, lu par tous les dessins du héros. */
export const enMain = { id: null, calme: false, eveil: false }; // calme : « Moins d'effets », l'aura se réduit à une lueur
/** Prise et image d'une arme, ou null si elle n'est pas chargée. */
const tenues = {};
export function arme(id) {
  const img = imgs[`arme-${id}`];
  if (!img) return null;
  const f = FORME[id];
  return tenues[id] ??= { id, img, ...f, lueur: (ARMES.find((a) => a.id === id) ?? RIVALE).lueur, long: (f.bout + f.main[1]) * f.taille };
}
/** Dessine l'arme, main en (0,0), lame vers +x. k : taille. */
export function poseArme(c, a, k, img = a.img) {
  c.save();
  c.rotate(Math.PI / 2);
  if (a.miroir) c.scale(-1, 1);
  c.drawImage(img, (-160 - a.main[0]) * k, -(450 + a.main[1]) * k, 320 * k, 640 * k);
  c.restore();
}
/** Vignette : l'arme en biais dans un carré w × h ; les dagues par paire se croisent. */
export function vignetteArme(g, id, w, h) {
  const a = arme(id);
  if (!a) return false;
  const [cx, cy, haut] = a.cadre;
  const paire = a.prise === 'dagues';
  const k = (Math.hypot(w, h) * (paire ? 0.78 : 0.9)) / haut;
  for (const s of paire ? [-1, 1] : [1]) {
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate((s * Math.PI) / 4);
    if (a.lueur) { g.shadowColor = a.lueur; g.shadowBlur = w * 0.12; } // une lame noire se détache du fond
    g.drawImage(a.img, (-160 - cx) * k, (-450 - cy) * k, 320 * k, 640 * k);
    g.restore();
  }
  return true;
}
