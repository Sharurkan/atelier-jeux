// Petits outils de dessin partagés par tous les petits jeux.
import { accessoires, P, HEROS } from './personnages.js';
import { image, imageObjet } from './decor.js';

export const { rond, lisse, peindre, remplir, ombrer, ligne, etoile, fiole } = accessoires;
export const W = 960, H = 540, TAU = Math.PI * 2;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const cache = new Map();
export const img = (cle, f) => { if (!cache.has(cle)) cache.set(cle, f()); return cache.get(cle); };
export const poser = (c, im, x, y, s = 1) => c.drawImage(im.c, x - (im.w * s) / 2, y - (im.h * s) / 2, im.w * s, im.h * s);
export const objet = (nom, rare = 0) => img(`${nom}${rare}`, () => imageObjet(nom, rare));
export const ecrire = (c, s, x, y, t, k = P.creme, a = 'center') => { if (HEROS.dire) s = HEROS.dire(s); c.font = `800 ${t}px ui-rounded, "Trebuchet MS", sans-serif`; c.textAlign = a; c.textBaseline = 'middle'; c.fillStyle = k; c.fillText(s, x, y); };
export const carre = (c, x, y, w, h, r, k, trait = P.encre, lw = 3) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = k; c.fill(); if (trait) { c.lineWidth = lw; c.strokeStyle = trait; c.stroke(); } };
/** Une lueur ronde, gardée en image. */
export const lueur = (c, x, y, r, a = 1) => { c.globalAlpha = a; poser(c, img('lueur', () => image(128, 128, (g) => { const h = g.createRadialGradient(64, 64, 4, 64, 64, 64); h.addColorStop(0, 'rgba(255,231,160,0.95)'); h.addColorStop(1, 'rgba(255,231,160,0)'); g.fillStyle = h; g.fillRect(0, 0, 128, 128); })), x, y, r / 64); c.globalAlpha = 1; };
/** Un bouton de jeu. */
export const bouton = (c, b, texte, actif = true) => { carre(c, b.x, b.y, b.w, b.h, 18, actif ? P.miel : '#6d6784'); ecrire(c, texte, b.x + b.w / 2, b.y + b.h / 2 + 1, 18, actif ? P.encre : P.creme); };
export const sur = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
