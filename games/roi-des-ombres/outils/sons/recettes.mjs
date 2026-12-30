// Les recettes des sons du Roi des ombres. Chaque recette rend un son (mono ou stéréo) ; v = numéro de variante.
// Règles : ce qui revient tout le temps est court, doux et varié ; ce qui est rare est ample. Toutes les notes sont en ré mineur, pour que les sons s'accordent entre eux.
import fs from 'node:fs';
import { graine, courbe, chute, bosse, sinus, scie, bruit, resonne, filtre, env, gain, chaud, vitesse, coupe, envers, niveau, mele, scene, lieu, reverbe, tambour, sousSol, air, metal, cristal, cloche, choeur, cuivres } from './bibli.mjs';

const BRUT = '.snaps/sons-ombres/brut/'; // rempli par decode.mjs
const lus = new Map();
/** Un enregistrement : nom, vitesse de lecture, morceau [départ, durée]. Toujours remis à la même force. */
function pris(nom, v = 1, morceau = null) {
  if (!lus.has(nom)) { const b = fs.readFileSync(`${BRUT}${nom}.f32`); lus.set(nom, new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); }
  let x = lus.get(nom);
  if (morceau) x = coupe(x, ...morceau);
  return niveau(v === 1 ? x : vitesse(x, v), 0.9);
}
const i3 = (k) => String(k).padStart(3, '0');
const TREX = { grogne: [0.22, 1.32], long: [4.16, 4.9], gronde: [10.42, 4], gronde2: [14.4, 4.4], mugit: [19.46, 2.6], rugitA: [26.18, 4.2], rugitB: [36.58, 4.2] };
// Notes
const D2 = 73.42; const F2 = 87.31; const A2 = 110; const C3 = 130.81; const D3 = 146.83; const F3 = 174.61; const G3 = 196; const A3 = 220; const C4 = 261.63; const D4 = 293.66; const E4 = 329.63; const F4 = 349.23; const G4 = 392; const A4 = 440; const C5 = 523.25; const D5 = 587.33; const F5 = 698.46; const G5 = 783.99; const A5 = 880; const D6 = 1174.66;
// Lieux
const SALLE = lieu(1.3); const PETITE = lieu(0.45, { aigus: 0.5, avance: 0.004, s: 2 }); const CRYPTE = lieu(2.6, { sombre: 3800, avance: 0.022, s: 3 });

// ---------- Briques communes ----------
const arpege = (notes, pas, inst, pan = 0.35) => scene(...notes.map((f, k) => [inst(f, k), 1, k * pas, notes.length > 1 ? -pan + (2 * pan * k) / (notes.length - 1) : 0]));
/** Entaille : la lame passe, tranche, et le corps encaisse. */
function entaille(r, k, { grave = 1, eclat = 1 } = {}) {
  const fend = env(filtre(pris(`scratch_${i3([1, 2, 4, 5][k % 4])}`, r.entre(0.8, 1)), 'bande', 3400, 0.6), chute(0.001, 0.05));
  const corps = pris(`impactPunch_medium_${i3(k % 5)}`, r.entre(1.05, 1.3) * grave);
  const chair = pris(`impactSoft_medium_${i3(k % 5)}`, 1.5);
  const fil = metal(r, r.entre(1500, 1900), 0.3, 0.05, 0.9);
  return mele([air(r, 0.12, 900, 4200, { pic: 0.6, q: 0.9 }), 0.35], [fend, 0.42 * eclat, 0.045], [corps, 0.9, 0.05], [chair, 0.5, 0.05], [fil, 0.1 * eclat, 0.045]);
}
/** Vague d'ombre : souffle grave qui enfle, comme une fumée lourde. */
const ombre = (r, d, haut = 900) => { const b = bruit(d, r); return mele([env(filtre(b, 'bande', courbe([[0, 120], [d * 0.55, haut], [d, 160]], true), 1.6), bosse(d * 0.5, d * 0.08, d * 0.42)), 1], [env(filtre(b, 'bas', 240), bosse(d * 0.4, d * 0.1, d * 0.5)), 1.1]); };
const murmures = (r, d) => { const b = bruit(d, r); const o = []; for (let t = 0; t < d - 0.2; t += r.entre(0.07, 0.16)) { const l = r.entre(0.08, 0.2); o.push([env(filtre(coupe(b, t, l), 'bande', r.entre(900, 3200), 5), bosse(l * 0.4, 0, l * 0.6)), r.entre(0.3, 1), t, r.entre(-0.9, 0.9)]); } return scene(...o); };
/** Chute de débris : une poignée de vrais chocs qui se tassent. */
const debris = (r, noms, d, nb, v = [0.8, 1.3]) => scene(...Array.from({ length: nb }, (_, k) => { const t = d * (k / nb) ** 1.4 + r() * 0.03; return [pris(noms[Math.floor(r() * noms.length)], r.entre(...v)), (1 - (0.75 * k) / nb) * r.entre(0.5, 1), t, r.entre(-0.8, 0.8)]; }));
const famille = (nom, nb = 5) => Array.from({ length: nb }, (_, k) => `${nom}_${i3(k)}`);
const feu = (r, d) => { const b = bruit(d, r); const crepite = new Float32Array(b.length); for (let i = 0; i < b.length; i++) if (r() < 0.0011) crepite[i] = r.entre(-1, 1) * 6; return mele([filtre(b, 'bas', courbe([[0, 300], [d * 0.3, 1900], [d, 260]], true)), 1.3], [filtre(b, 'bande', 170, 1.4), 1.2], [filtre(crepite, 'bande', 2300, 0.8), 0.7]); };
const crepite = (r, d, f = 2600) => { const x = bruit(d, r); let g = 0; for (let i = 0; i < x.length; i++) { if (i % 90 === 0) g = r() < 0.35 ? r() : 0.05; x[i] *= g; } return filtre(x, 'bande', f, 0.7); };
const tonne = (k, d, v = 1) => { const [de, l] = [[73.96, 9], [83.21, 10], [93.46, 11]][k]; return pris('tonnerres', v, [de, Math.min(l, d)]); };
/** Petite fanfare sombre : cuivres et chœur sur un accord, coup de tambour au départ. */
function triomphe(r, accords, pas, fin) {
  const c = [];
  accords.forEach((notes, k) => { const dernier = k === accords.length - 1; const d = dernier ? fin : pas * 1.15; const e = bosse(0.03, dernier ? fin * 0.35 : pas * 0.6, dernier ? fin * 0.6 : pas * 0.5); c.push([cuivres(r, notes, d, e, 2400), 0.5, k * pas], [tambour(r, { f: dernier ? 55 : 72, d: 1 }), dernier ? 0.9 : 0.5, k * pas]); if (dernier) c.push([choeur(r, notes.map((f) => f), fin, bosse(0.12, fin * 0.3, fin * 0.55), 'a'), 0.9, k * pas]); });
  return scene(...c);
}

// ---------- Les sons ----------
// db : volume ressenti visé. nb : nombre de variantes.
export const RECETTES = {
  // --- Menus : le bois et le cristal, jamais de bip
  clic: { t: 'Toucher un bouton', db: -35, nb: 3, f: (r, v) => reverbe(mele([pris('impactWood_light_' + i3(v), 1.7), 0.5], [pris('drop_002', 1.5 + v * 0.06), 0.3], [cristal(A5, 0.12, 0.03, 0.3), 0.1]), PETITE, 0.1) },
  valide: { t: 'Choisir, équiper', db: -30, nb: 2, f: (r, v) => reverbe(scene([pris('impactWood_light_' + i3(v + 2), 1.4), 0.5], [cristal(D5, 0.7, 0.16), 0.34, 0.01, -0.2], [cristal(A5, 0.7, 0.2), 0.3, 0.07, 0.2]), PETITE, 0.25) },
  refus: { t: 'Impossible', db: -33, nb: 1, f: () => reverbe(mele([pris('impactWood_heavy_000', 1.25), 0.8], [pris('impactWood_heavy_003', 1.05), 0.7, 0.1]), PETITE, 0.12) },
  fenetre: { t: 'Fenêtre du Système', db: -29, nb: 1, f: (r) => reverbe(scene([air(r, 0.22, 700, 5200, { pic: 0.7, q: 2 }), 0.25], [cristal(A5, 1, 0.22, 0.8), 0.4, 0.09, -0.4], [cristal(D6, 1.1, 0.3, 0.8), 0.42, 0.17, 0.4], [sinus(0.5, D3, chute(0.01, 0.13)), 0.35, 0.09]), SALLE, 0.32) },
  deverrouille: { t: 'Cadenas ouvert', db: -26, nb: 1, f: (r) => reverbe(scene([pris('impactMetal_medium_001', 1.2), 0.6], [pris('impactMetal_light_004', 0.9), 0.4, 0.11, 0.2], [metal(r, 640, 0.6, 0.12, 0.85), 0.2, 0.11], [cristal(D5, 0.8, 0.25), 0.3, 0.2]), SALLE, 0.25) },

  // --- L'or et les progrès
  piece: { t: 'Pièces ramassées', db: -34, nb: 4, f: (r, v) => { const f = [1975, 2217, 1760, 2093][v]; const tin = (k) => resonne(0.4, [[f * k, 1, 0.07], [f * k * 1.342, 0.7, 0.05], [f * k * 2.11, 0.35, 0.03], [f * k * 2.93, 0.2, 0.016]], 0.0005); return reverbe(scene([tin(1), 0.4, 0, -0.25], [tin(1.122), 0.45, 0.055 + v * 0.006, 0.25], [pris('impactTin_medium_' + i3(v), 2.2), 0.25]), PETITE, 0.22); } },
  ameliore: { t: 'Améliorer une force', db: -30, nb: 3, f: (r, v) => reverbe(scene([pris('impactMetal_light_' + i3([1, 4, 1][v]), 0.72 + v * 0.05), 0.45], [pris('impactPlate_medium_' + i3(v), 1.35), 0.4], [cristal([D4, F4, A4][v], 0.6, 0.15), 0.35, 0.01], [sousSol(150, 80, 0.2, 0.05), 0.35]), PETITE, 0.22) },
  serie: { t: 'Achats en rafale (de plus en plus aigu)', db: -33, nb: 2, f: (r, v) => reverbe(mele([cristal(D4, 0.35, 0.08, 0.7), 0.6], [pris('impactMetal_light_' + i3(v ? 4 : 1), 1), 0.22]), PETITE, 0.15) },
  tresor: { t: 'Coffre au trésor', db: -21, nb: 1, f: (r) => reverbe(scene([pris('impactPlank_medium_001', 0.8), 0.6], [pris('impactWood_heavy_001', 0.7), 0.7, 0.02], ...Array.from({ length: 16 }, (_, k) => { const f = r.entre(1650, 2700); return [resonne(0.35, [[f, 1, 0.06], [f * 1.342, 0.6, 0.045], [f * 2.11, 0.3, 0.025]], 0.0005), 0.16 + 0.2 * r(), 0.14 + 0.72 * (k / 16) + r() * 0.03, r.entre(-0.8, 0.8)]; }), [arpege([D4, F4, A4, D5, A5], 0.075, (f) => cristal(f, 1.5, 0.45, 0.6)), 0.4, 0.2], [choeur(r, [D3, A3], 1.6, bosse(0.3, 0.3, 0.9), 'a'), 0.4, 0.15]), SALLE, 0.3) },
  niveau: { t: 'Niveau gagné', db: -23, nb: 1, f: (r) => reverbe(scene([sousSol(130, 55, 0.6, 0.16), 0.5], [ombre(r, 0.6, 1800), 0.3], [arpege([D4, A4, D5, F5], 0.07, (f) => cristal(f, 1.4, 0.42, 0.6)), 0.5, 0.04], [choeur(r, [D3, A3, D4], 1.3, bosse(0.12, 0.2, 0.9), 'a'), 0.5, 0.03]), SALLE, 0.3) },
  succes: { t: 'Bonne nouvelle (quête, plan, retour)', db: -25, nb: 1, f: () => reverbe(scene([arpege([A4, D5, F5], 0.085, (f) => cristal(f, 1.2, 0.34, 0.6)), 0.6], [cristal(D4, 1.2, 0.4, 0.3), 0.4, 0.01]), SALLE, 0.3) },
  arme: { t: 'Nouvelle arme', db: -20, nb: 1, f: (r) => { const fil = env(filtre(bruit(0.5, r), 'bande', courbe([[0, 2200], [0.35, 5200], [0.5, 6200]], true), 3), bosse(0.33, 0.02, 0.12)); return reverbe(scene([fil, 0.3, 0, -0.3], [metal(r, 1180, 1.4, 0.4, 0.84), 0.22, 0.36, 0.2], [pris('impactPlate_light_001', 1.1), 0.4, 0.35], [sousSol(120, 48, 0.7, 0.18), 0.6, 0.36], [cuivres(r, [D3, A3], 1.3, bosse(0.04, 0.3, 0.9), 1800), 0.4, 0.36], [cristal(D5, 1.6, 0.6), 0.25, 0.42, 0.3]), SALLE, 0.32); } },
  etoile: { t: 'Étoile sur une arme', db: -26, nb: 1, f: (r) => reverbe(scene([metal(r, 1760, 0.9, 0.22, 0.8), 0.18], [cristal(A5, 1.2, 0.35, 0.8), 0.45, 0.02, -0.2], [cristal(D6, 1.3, 0.42, 0.8), 0.4, 0.1, 0.2]), SALLE, 0.35) },
  tenue: { t: 'Nouvelle tenue', db: -18, nb: 1, f: (r) => reverbe(scene([ombre(r, 1, 1300), 0.6], [tambour(r, { f: 58 }), 0.8, 0.5], [cuivres(r, [D3, F3, A3], 1, bosse(0.05, 0.3, 0.6), 2000), 0.4, 0.5], [cuivres(r, [D3, A3, D4], 1.9, bosse(0.05, 0.6, 1.2), 2600), 0.45, 1], [tambour(r, { f: 50, d: 1.4 }), 0.9, 1], [choeur(r, [D3, A3, D4, F4], 2.2, bosse(0.3, 0.6, 1.2), 'a'), 0.8, 0.9], [metal(r, 1180, 1.2, 0.3, 0.8), 0.12, 1]), CRYPTE, 0.28) },
  rang: { t: 'Nouveau rang de chasseur', db: -15, nb: 1, f: (r) => reverbe(scene([air(r, 0.55, 200, 2600, { pic: 0.9, q: 1 }), 0.5], [tonne(0, 2.4, 1.2), 0.5, 0.48], [triomphe(r, [[D3, A3, D4], [F3, C4, F4], [D3, A3, D4, A4]], 0.34, 2.3), 0.9, 0.5]), CRYPTE, 0.28) },
  talent: { t: 'Talent appris', db: -21, nb: 1, f: (r) => reverbe(scene([envers(cristal(D4, 0.4, 0.13, 0.5)), 0.5], [arpege([D5, F5, A5, D6], 0.06, (f) => cristal(f, 1.7, 0.5, 0.7), 0.7), 0.5, 0.36], [sousSol(110, 55, 0.6, 0.18), 0.5, 0.37], [choeur(r, [D4, A4], 1.5, bosse(0.1, 0.3, 1), 'ou'), 0.6, 0.35]), CRYPTE, 0.26) },
  palier: { t: 'Grand palier d’une ombre', db: -19, nb: 1, f: (r) => reverbe(scene([ombre(r, 0.7, 1100), 0.6], [tambour(r, { f: 54, d: 1.3 }), 0.9, 0.42], [choeur(r, [D3, A3, D4], 1.9, bosse(0.08, 0.5, 1.2), 'o'), 1, 0.42], [cuivres(r, [D2 * 2, A2 * 2], 1.6, bosse(0.05, 0.4, 1), 1700), 0.4, 0.42]), CRYPTE, 0.26) },
  victoire: { t: 'Grande victoire (siège, duel, donjon, Tour)', db: -16, nb: 1, f: (r) => reverbe(triomphe(r, [[D3, A3], [F3, C4], [G3, D4], [D3, A3, D4, F4]], 0.24, 2.4), CRYPTE, 0.28) },
  butin: { t: 'Récompense reçue', db: -21, nb: 1, f: (r) => reverbe(scene([tambour(r, { f: 66, d: 0.9 }), 0.5], [cuivres(r, [D3, A3, D4], 1.1, bosse(0.04, 0.25, 0.75), 2200), 0.4], [arpege([D4, A4, D5, A5], 0.07, (f) => cristal(f, 1.5, 0.45, 0.6)), 0.45, 0.08]), SALLE, 0.3) },
  defaite: { t: 'Repli, défaite', db: -21, nb: 1, f: (r) => reverbe(scene([tambour(r, { f: 48, d: 1.4, claque: 0.2 }), 0.8], [cuivres(r, [D3, F3], 0.7, bosse(0.05, 0.2, 0.42), 1100), 0.45], [cuivres(r, [A2, C3], 1.7, bosse(0.06, 0.4, 1.2), 900), 0.5, 0.42], [choeur(r, [A2, D3], 1.9, bosse(0.4, 0.3, 1.2), 'ou'), 0.8, 0.35], [ombre(r, 1.3, 500), 0.4, 0.2]), CRYPTE, 0.28) },

  // --- Le combat du héros
  lame: { t: 'La lame passe', db: -39, nb: 4, f: (r, v) => air(r, 0.17 + v * 0.012, 500 + v * 60, 2500 + v * 280, { pic: 0.5, q: 1 }) },
  coup: { t: 'Coup porté', db: -31, nb: 6, f: (r, v) => reverbe(entaille(r, v), PETITE, 0.14) },
  critique: { t: 'Coup critique', db: -24, nb: 4, f: (r, v) => reverbe(scene([entaille(r, v, { grave: 0.82, eclat: 1.7 }), 0.9], [pris('impactPunch_heavy_' + i3(v), 1), 0.7, 0.05], [sousSol(150, 48, 0.4, 0.09), 0.6, 0.05], [metal(r, 1250 + v * 90, 0.7, 0.16, 0.85), 0.13, 0.05, 0.25]), SALLE, 0.16) },
  tape: { t: 'Frapper du doigt', db: -32, nb: 4, f: (r, v) => reverbe(mele([pris('impactGeneric_light_' + i3(v), 1.25 + v * 0.07), 0.7], [pris('impactSoft_medium_' + i3(v), 1.8), 0.45], [air(r, 0.07, 1500, 3600, { q: 0.8 }), 0.2]), PETITE, 0.1) },
  vide: { t: 'Raté', db: -36, nb: 2, f: (r, v) => air(r, 0.24, 380 + v * 50, 1500, { pic: 0.35, q: 0.9 }) },
  blesse: { t: 'Le héros est touché (gros monstre)', db: -27, nb: 3, f: (r, v) => reverbe(mele([pris('impactPunch_heavy_' + i3(v + 1), 0.85), 0.9], [pris('impactPlate_heavy_' + i3([1, 3, 1][v]), 0.9), 0.4], [sousSol(120, 45, 0.4, 0.1), 0.5]), SALLE, 0.14) },
  techCharge: { t: 'La Technique se prépare', db: -20, nb: 1, f: (r) => reverbe(scene([env(ombre(r, 0.85, 2600), (t) => (t < 0.8 ? 1 : 0)), 0.6], [choeur(r, [D3, A3, D4], 0.85, bosse(0.7, 0.06, 0.08), 'o'), 1], [env(metal(r, 700, 0.85, 0.9, 0.8), (t) => (t / 0.85) ** 2), 0.14], [sousSol(90, 45, 0.6, 0.18), 0.6]), SALLE, 0.25) },
  techCoup: { t: 'La Technique frappe', db: -13.5, nb: 2, f: (r, v) => reverbe(scene([entaille(r, v, { grave: 0.6, eclat: 2 }), 0.8], [entaille(r, v + 2, { grave: 0.7, eclat: 2 }), 0.6, 0.07, 0.4], [sousSol(170, 38, 1.1, 0.3), 1.1, 0.04], [tonne(1 + v, 1.8, 1.4), 0.55, 0.05], [pris('impactPunch_heavy_000', 0.65), 0.9, 0.04], [metal(r, 980, 1.6, 0.42, 0.86), 0.16, 0.05, -0.3], [filtre(bruit(0.5, r, chute(0.002, 0.09)), 'bas', 5200), 0.4, 0.04]), CRYPTE, 0.24) },
  explosion: { t: 'Explosion', db: -15, nb: 2, f: (r, v) => reverbe(scene([sousSol(140, 32, 1.2, 0.34), 1], [env(filtre(bruit(1.5, r), 'bas', courbe([[0, 7000], [0.12, 1700], [1.5, 160]], true)), chute(0.002, 0.3)), 0.9], [tonne(v, 1.8, 1.25), 0.5], [debris(r, famille('impactMining'), 0.9, 8, [0.8, 1.5]), 0.25, 0.18]), CRYPTE, 0.18) },
  foudre: { t: 'La foudre tombe', db: -18, nb: 2, f: (r, v) => reverbe(scene([crepite(r, 0.16, 4200), 0.7], [env(filtre(bruit(0.35, r), 'haut', 900), chute(0.001, 0.04)), 0.7, 0.03], [tonne(v, 2.6, 1.15), 0.85, 0.04], [sousSol(120, 40, 0.8, 0.2), 0.6, 0.04]), SALLE, 0.15) },
  mort: { t: 'Un monstre tombe et part en fumée', db: -32, nb: 4, f: (r, v) => reverbe(scene([pris('impactSoft_heavy_' + i3(v), 1.25), 0.6], [ombre(r, 0.62, 1000 + v * 180), 0.5, 0.03], [cristal([A4, C5, D5, F5][v], 0.7, 0.16, 0.4), 0.09, 0.1, 0.3]), SALLE, 0.25) },
  ecroule: { t: 'Un géant s’écrase', db: -18, nb: 2, f: (r, v) => reverbe(scene([sousSol(95, 32, 1, 0.26), 0.9], [pris('impactPunch_heavy_' + i3(v), 0.55), 0.8], [debris(r, famille('impactMining'), 0.6, 7, [0.5, 0.9]), 0.5, 0.03]), CRYPTE, 0.16) },
  pierres: { t: 'Un golem se brise', db: -20, nb: 2, f: (r) => reverbe(scene([debris(r, famille('impactMining'), 0.75, 13, [0.6, 1.4]), 0.8], [sousSol(90, 38, 0.6, 0.14), 0.6]), SALLE, 0.16) },
  ferraille: { t: 'Une armure s’éparpille', db: -22, nb: 2, f: (r) => reverbe(scene([debris(r, [...famille('impactPlate_medium'), ...famille('impactMetal_medium'), ...famille('impactPlate_heavy')], 0.75, 12, [0.75, 1.25]), 0.8], [pris('impactPunch_medium_001', 0.8), 0.6]), SALLE, 0.16) },

  // --- Les attaques des grands monstres
  attSouffle: { t: 'Souffle de dragon', db: -18, nb: 1, f: (r) => reverbe(scene([env(ombre(r, 0.4, 700), 1), 0.4], [env(feu(r, 1.35), bosse(0.28, 0.45, 0.6)), 0.9, 0.12], [env(pris('trex', 0.8, [10.6, 1.4]), bosse(0.15, 0.5, 0.8)), 0.5, 0.1]), SALLE, 0.16) },
  attFeu: { t: 'Vague de lave', db: -19, nb: 1, f: (r) => reverbe(scene([env(feu(r, 1.1), bosse(0.12, 0.35, 0.6)), 0.9], [sousSol(130, 50, 0.6, 0.16), 0.7, 0.05], [debris(r, famille('impactMining'), 0.5, 5, [0.6, 1]), 0.3, 0.1]), SALLE, 0.16) },
  attFil: { t: 'Toile lancée', db: -25, nb: 1, f: (r) => reverbe(scene([air(r, 0.32, 900, 5200, { pic: 0.3, q: 1.6, grain: 0.5 }), 0.7], [env(pris('scratch_004', 0.8), chute(0.002, 0.13)), 0.35, 0.08], [pris('impactSoft_medium_002', 1.6), 0.7, 0.3], [env(pris('scratch_005', 0.55), bosse(0.05, 0.1, 0.35)), 0.2, 0.3]), PETITE, 0.18) },
  attSeisme: { t: 'Pics de roche', db: -18, nb: 1, f: (r) => reverbe(scene([sousSol(100, 36, 0.9, 0.22), 0.9], [debris(r, famille('impactMining'), 0.5, 9, [0.55, 1]), 0.8], [env(filtre(bruit(0.9, r), 'bas', 420), bosse(0.05, 0.3, 0.5)), 1]), SALLE, 0.15) },
  attSpectre: { t: 'Ronde des âmes', db: -22, nb: 1, f: (r) => reverbe(scene([murmures(r, 0.95), 1], [choeur(r, [F4, A4 * 1.06], 1, bosse(0.35, 0.15, 0.5), 'ou'), 0.7], [env(filtre(bruit(1, r), 'bande', courbe([[0, 700], [0.5, 2600], [1, 500]], true), 6), bosse(0.45, 0.05, 0.5)), 0.7]), CRYPTE, 0.4) },

  // --- Entrées et cris
  chef: { t: 'Un chef apparaît (son nom s’affiche)', db: -17, nb: 1, f: (r) => reverbe(scene([tambour(r, { f: 46, d: 1.6 }), 1], [tambour(r, { f: 46, d: 1.6 }), 0.7, 0.17], [cuivres(r, [D2, A2, D3], 1.7, bosse(0.03, 0.35, 1.2), 1500), 0.55, 0.17], [cuivres(r, [D3 * 1.0595], 1.2, bosse(0.05, 0.2, 0.9), 900), 0.16, 0.17]), CRYPTE, 0.26) },
  entreLoup: { t: 'Entrée : Vieux Croc bondit', db: -18, nb: 1, f: (r) => reverbe(scene([air(r, 0.25, 250, 1100, { pic: 0.6, q: 0.8 }), 0.4], [pris('impactPunch_heavy_003', 0.8), 0.8, 0.12], [pris('trex', 1.75, TREX.grogne), 0.7, 0.16]), SALLE, 0.18) },
  entreAraignee: { t: 'Entrée : la Reine descend', db: -20, nb: 1, f: (r) => reverbe(scene(...Array.from({ length: 16 }, (_, k) => [pris(['tick_001', 'tick_002', 'impactWood_light_003', 'impactGeneric_light_002'][k % 4], r.entre(0.5, 1)), r.entre(0.35, 0.8), k * 0.042 + r() * 0.02, r.entre(-0.9, 0.9)]), [pris('impactSoft_heavy_001', 0.9), 0.8, 0.05], [env(vitesse(pris('scratch_005'), 0.45), bosse(0.1, 0.2, 0.4)), 0.4, 0.3]), SALLE, 0.25) },
  entreGolem: { t: 'Entrée : le Colosse sort du sol', db: -16, nb: 1, f: (r) => reverbe(scene([env(filtre(bruit(1.4, r), 'bas', 380), bosse(0.1, 0.5, 0.8)), 1.1], [sousSol(85, 30, 1.2, 0.32), 0.9], [debris(r, famille('impactMining'), 1, 15, [0.45, 1]), 0.7], [debris(r, famille('glass').slice(1, 4).concat('impactGlass_medium_001'), 0.8, 5, [0.5, 0.8]), 0.14, 0.1]), CRYPTE, 0.15) },
  entreChevalier: { t: 'Entrée : le Chevalier noir', db: -18, nb: 1, f: (r) => reverbe(scene([pris('impactPlate_heavy_004', 0.7), 0.9], [pris('impactPunch_heavy_002', 0.7), 0.8], [pris('impactPlate_medium_003', 0.85), 0.5, 0.3, -0.2], [env(feu(r, 1.1), bosse(0.1, 0.3, 0.7)), 0.4, 0.05], [metal(r, 520, 1.3, 0.35, 0.8), 0.14, 0.02]), CRYPTE, 0.2) },
  entreDemon: { t: 'Entrée : le Seigneur du brasier', db: -16, nb: 1, f: (r) => reverbe(scene([env(feu(r, 1.6), bosse(0.06, 0.5, 1)), 0.9], [sousSol(120, 36, 1, 0.26), 0.9], [chaud(pris('trex', 0.72, [10.42, 1.3]), 1.6), 0.6, 0.15]), CRYPTE, 0.15) },
  entreDragon: { t: 'Entrée : le Dragon tombe du ciel', db: -15, nb: 1, f: (r) => reverbe(scene([sousSol(110, 28, 1.3, 0.36), 1], [pris('impactPunch_heavy_000', 0.5), 0.9], [debris(r, famille('impactMining'), 0.8, 9, [0.5, 0.9]), 0.4, 0.04], [air(r, 0.5, 120, 520, { pic: 0.4, q: 0.7 }), 0.7, 0.1]), CRYPTE, 0.16) },
  entreSpectre: { t: 'Entrée : la ronde d’âmes', db: -19, nb: 1, f: (r) => reverbe(scene([murmures(r, 1.2), 0.9], [choeur(r, [D3, D3 * 1.0595, A3], 1.6, bosse(0.25, 0.4, 0.9), 'ou'), 1], [sousSol(80, 40, 0.8, 0.22), 0.6, 0.1]), CRYPTE, 0.42) },
  rugitLoup: { t: 'Cri : loup', db: -18, nb: 1, f: () => reverbe(chaud(pris('trex', 1.62, [26.3, 2]), 1.3), SALLE, 0.2) },
  rugitAraignee: { t: 'Cri : araignée', db: -21, nb: 1, f: (r) => reverbe(scene([env(pris('trex', 3.1, [36.6, 2.6]), (t) => 0.55 + 0.45 * Math.sin(t * 210)), 0.6], [env(filtre(bruit(0.8, r), 'bande', 3000, 1.6), (t) => bosse(0.08, 0.3, 0.4)(t) * (0.5 + 0.5 * Math.sin(t * 170))), 0.5]), SALLE, 0.2) },
  rugitGolem: { t: 'Cri : golem', db: -17, nb: 1, f: (r) => reverbe(scene([chaud(pris('trex', 0.55, [19.46, 0.95]), 1.8), 0.9], [env(filtre(bruit(1.6, r), 'bas', 300), bosse(0.2, 0.7, 0.6)), 0.8]), CRYPTE, 0.16) },
  rugitChevalier: { t: 'Cri : chevalier', db: -19, nb: 1, f: (r) => reverbe(scene([metal(r, 890, 1.4, 0.4, 0.86), 0.24], [pris('impactPlate_heavy_002', 0.8), 0.7], [choeur(r, [D2, A2], 1.2, bosse(0.08, 0.3, 0.7), 'o'), 0.9]), CRYPTE, 0.25) },
  rugitDemon: { t: 'Cri : démon', db: -16, nb: 1, f: () => reverbe(chaud(mele([pris('trex', 0.92, [36.58, 1.9]), 0.8], [pris('trex', 0.62, [36.58, 1.3]), 0.6]), 1.9), CRYPTE, 0.16) },
  rugitDragon: { t: 'Cri : dragon', db: -15, nb: 1, f: () => reverbe(chaud(mele([pris('trex', 0.86, [26.18, 2.4]), 0.9], [pris('trex', 0.5, [26.18, 1.4]), 0.55], [pris('trex', 1.3, [30.4, 2.4]), 0.25, 0.2]), 1.5), CRYPTE, 0.2) },
  rugitSpectre: { t: 'Cri : spectre', db: -19, nb: 1, f: (r) => { const f = (k) => (t) => k * (1 + 0.45 * Math.sin(Math.min(1, t / 1.1) * Math.PI)) * (1 + 0.02 * Math.sin(t * 36)); return reverbe(scene([env(filtre(mele([scie(1.3, f(330), 1, 2600), 0.5], [bruit(1.3, r), 0.5]), 'bande', (t) => f(1050)(t), 5), bosse(0.3, 0.2, 0.75)), 0.9, 0, -0.3], [env(filtre(mele([scie(1.3, f(349), 1, 2600), 0.5], [bruit(1.3, r), 0.5]), 'bande', (t) => f(1500)(t), 6), bosse(0.35, 0.2, 0.7)), 0.6, 0.03, 0.4]), CRYPTE, 0.5); } },

  // --- Les ombres
  choix: { t: 'Une âme attend ton choix', db: -22, nb: 1, f: (r) => reverbe(scene([choeur(r, [D3, F3, A3], 2.4, bosse(0.6, 0.5, 1.2), 'ou'), 1], [murmures(r, 1.7), 0.35, 0.2], [cloche(D4, 2, 0.6), 0.16, 0.05], [sinus(1.8, D2, bosse(0.3, 0.4, 1)), 0.4]), CRYPTE, 0.4) },
  leveAppel: { t: '« Lève-toi » : le sol gronde', db: -17, nb: 1, f: (r) => reverbe(scene([tambour(r, { f: 42, d: 1.6 }), 0.9], [env(filtre(bruit(1.5, r), 'bas', 300), bosse(0.3, 0.5, 0.7)), 1], [choeur(r, [D2, A2, D3], 1.7, bosse(0.12, 0.6, 0.9), 'o'), 1.2], [murmures(r, 1.2), 0.4, 0.1]), CRYPTE, 0.32) },
  leveSort: { t: '« Lève-toi » : l’ombre surgit', db: -14.5, nb: 1, f: (r) => reverbe(scene([air(r, 0.5, 150, 1900, { pic: 0.35, q: 0.7 }), 0.8], [sousSol(130, 34, 1.2, 0.32), 1, 0.04], [tambour(r, { f: 52, d: 1.4 }), 0.8, 0.04], [choeur(r, [D3, A3, D4, F4], 2.2, bosse(0.06, 0.6, 1.4), 'a'), 1.1, 0.05], [cuivres(r, [D2, D3, A3], 1.9, bosse(0.05, 0.5, 1.2), 2100), 0.45, 0.05]), CRYPTE, 0.3) },
  resiste: { t: 'L’âme résiste ou s’échappe', db: -22, nb: 1, f: (r) => reverbe(scene([murmures(r, 0.7), 0.7], [env(filtre(bruit(0.8, r), 'bande', courbe([[0, 1900], [0.8, 260]], true), 4), chute(0.03, 0.26)), 0.9], [choeur(r, [D3 * 1.0595, D3], 0.8, bosse(0.05, 0.15, 0.55), 'ou'), 0.8]), CRYPTE, 0.35) },
  absorbe: { t: 'Absorber une âme', db: -21, nb: 1, f: (r) => reverbe(scene([envers(env(filtre(bruit(0.75, r), 'bande', 1500, 1.2), chute(0.01, 0.22))), 0.8], [envers(cristal(A4, 0.75, 0.25)), 0.4], [sousSol(120, 60, 0.6, 0.16), 0.7, 0.72], [cristal(D5, 1.5, 0.5, 0.6), 0.45, 0.72], [cristal(A5, 1.4, 0.4, 0.6), 0.3, 0.76, 0.3]), SALLE, 0.32) },
  nourrit: { t: 'Nourrir une ombre', db: -22, nb: 1, f: (r) => reverbe(scene([ombre(r, 0.75, 1400), 0.7], [arpege([D3, A3, D4], 0.09, (f) => cristal(f, 1.2, 0.4, 0.5)), 0.6, 0.18], [choeur(r, [D3, A3], 1.3, bosse(0.25, 0.25, 0.7), 'o'), 0.8, 0.1]), CRYPTE, 0.28) },
  evolueMonte: { t: 'Évolution : l’ombre se transforme', db: -20, nb: 1, f: (r) => reverbe(scene([env(filtre(bruit(0.8, r), 'bande', courbe([[0, 200], [0.78, 3400]], true), 1.3), (t) => (t / 0.8) ** 2), 0.8], [choeur(r, [D3, A3], 0.8, (t) => (t / 0.8) ** 1.5 * (t > 0.76 ? (0.8 - t) / 0.04 : 1), 'o'), 1.1]), SALLE, 0.2) },
  corrompt: { t: 'Ombre corrompue', db: -16, nb: 1, f: (r) => reverbe(scene([cloche(D3, 2.6, 0.9), 0.5], [choeur(r, [D3, D3 * 1.0595, A3], 2, bosse(0.1, 0.5, 1.2), 'o'), 1.1], [sousSol(110, 34, 1.1, 0.3), 0.9], [env(feu(r, 1.2), bosse(0.1, 0.3, 0.8)), 0.4]), CRYPTE, 0.32) },

  // --- Portails et lieux
  portail: { t: 'Entrer dans un portail', db: -21, nb: 1, f: (r) => reverbe(scene([env(filtre(bruit(0.85, r), 'bande', courbe([[0, 180], [0.7, 1500], [0.85, 2200]], true), 2), bosse(0.62, 0.05, 0.18)), 1], [choeur(r, [D3, A3], 0.9, bosse(0.6, 0.05, 0.25), 'ou'), 0.8]), SALLE, 0.28) },
  portailSort: { t: 'Ressortir dans un autre monde', db: -20, nb: 1, f: (r) => reverbe(scene([sousSol(120, 42, 0.7, 0.18), 0.8], [env(filtre(bruit(0.8, r), 'bas', courbe([[0, 4200], [0.8, 260]], true)), chute(0.004, 0.2)), 0.6], [cristal(D5, 1.5, 0.5, 0.4), 0.18, 0.02, 0.3], [cristal(A4, 1.5, 0.5, 0.4), 0.2, 0.05, -0.3]), CRYPTE, 0.28) },
  portailRouge: { t: 'Portail rouge, malédiction', db: -17, nb: 1, f: (r) => reverbe(scene([tambour(r, { f: 44, d: 1.6 }), 1], [cuivres(r, [D2, D2 * 1.0595 * 2, A2], 2, bosse(0.04, 0.6, 1.3), 1700), 0.55], [choeur(r, [D3, D3 * 1.0595], 2, bosse(0.3, 0.5, 1.1), 'o'), 0.9], [env(feu(r, 1.5), bosse(0.2, 0.4, 0.9)), 0.35]), CRYPTE, 0.28) },
  rencontre: { t: 'Une rencontre', db: -24, nb: 1, f: () => reverbe(scene([cloche(A4, 1.8, 0.45), 0.4, 0, -0.2], [cloche(D5, 1.8, 0.45), 0.35, 0.18, 0.2], [cristal(D4, 1.5, 0.5, 0.3), 0.4]), CRYPTE, 0.32) },
  ciel: { t: 'Le temps change', db: -25, nb: 1, f: (r) => reverbe(scene([env(filtre(bruit(1.7, r), 'bande', courbe([[0, 260], [0.8, 720], [1.7, 300]], true), 2.2), bosse(0.7, 0.2, 0.8)), 1, 0, -0.4], [env(filtre(bruit(1.7, r), 'bande', courbe([[0, 400], [1, 980], [1.7, 380]], true), 3), bosse(0.9, 0.1, 0.7)), 0.7, 0, 0.5], [cristal(D4, 1.6, 0.6, 0.3), 0.14, 0.4]), CRYPTE, 0.35) },
  piege: { t: 'Un piège se déclenche', db: -19, nb: 1, f: (r) => reverbe(scene([pris('impactPlate_heavy_001', 0.7), 0.9], [cuivres(r, [D3, D3 * 1.0595], 0.7, bosse(0.02, 0.2, 0.45), 2000), 0.5, 0.02], [cuivres(r, [D3, D3 * 1.0595], 0.9, bosse(0.02, 0.2, 0.6), 2200), 0.5, 0.24], [tambour(r, { f: 56, d: 0.9 }), 0.8, 0.24]), SALLE, 0.22) },
  bravo: { t: 'Piège déjoué, garde brisée', db: -20, nb: 1, f: (r) => reverbe(scene([pris('impactGlass_medium_004', 0.8), 0.45], [pris('glass_004', 0.8), 0.14], [sousSol(130, 52, 0.5, 0.13), 0.6], [arpege([D4, A4, D5], 0.06, (f) => cristal(f, 1.3, 0.38, 0.6)), 0.5, 0.05]), SALLE, 0.28) },
  souffle: { t: 'Second souffle', db: -17, nb: 1, f: (r) => reverbe(scene([sousSol(75, 48, 0.25, 0.07), 0.9], [sousSol(75, 45, 0.3, 0.08), 0.8, 0.17], [air(r, 0.7, 200, 1700, { pic: 0.5, q: 0.8 }), 0.5, 0.25], [cuivres(r, [D3, A3, D4], 1.6, bosse(0.12, 0.4, 1), 2300), 0.5, 0.42], [choeur(r, [D3, A3, D4], 1.7, bosse(0.15, 0.4, 1), 'a'), 0.9, 0.42]), CRYPTE, 0.26) },
  eveil: { t: 'L’Éveil', db: -13.5, nb: 1, f: (r) => reverbe(scene([env(filtre(bruit(1.1, r), 'bande', courbe([[0, 120], [1.05, 2600]], true), 1), (t) => (t / 1.1) ** 2), 0.8], [choeur(r, [D2, A2, D3], 1.15, bosse(1, 0.05, 0.1), 'ou'), 1], [sousSol(150, 28, 1.8, 0.5), 1.1, 1.08], [tonne(2, 3, 1.1), 0.5, 1.08], [choeur(r, [D3, A3, D4, F4, A4], 3.4, bosse(0.05, 1.2, 2.1), 'a'), 1.4, 1.08], [cuivres(r, [D2, A2, D3, A3], 3, bosse(0.05, 1, 1.9), 2300), 0.6, 1.08], [cloche(D4, 3, 1), 0.18, 1.08], [arpege([D5, F5, A5, D6], 0.13, (f) => cristal(f, 2, 0.7, 0.6), 0.8), 0.25, 1.35]), CRYPTE, 0.32) },

  // --- Duels
  duelHaut: { t: 'Duel : il va frapper', db: -27, nb: 2, f: (r, v) => reverbe(scene([air(r, 0.2, 700, 2700, { pic: 0.75, q: 1.4 }), 0.5], [metal(r, 1500 + v * 130, 0.4, 0.08, 0.8), 0.18, 0.02]), PETITE, 0.2) },
  duelBas: { t: 'Duel : zone dangereuse', db: -25, nb: 2, f: (r, v) => reverbe(scene([air(r, 0.3, 150, 600, { pic: 0.75, q: 1 }), 0.8], [tambour(r, { f: 78 + v * 8, d: 0.5, claque: 0.25, tau: 0.1 }), 0.6]), PETITE, 0.2) },
  garde: { t: 'Duel : lever sa garde', db: -33, nb: 2, f: (r, v) => reverbe(mele([pris('impactPlate_light_' + i3(v), 1.7), 0.4], [air(r, 0.09, 900, 2600), 0.25]), PETITE, 0.1) },
  glisse: { t: 'Duel : esquiver', db: -28, nb: 3, f: (r, v) => mele([air(r, 0.26, 280, 1700 + v * 200, { pic: 0.3, q: 0.8 }), 0.8], [pris('footstep_concrete_' + i3(v), 1.1), 0.4, 0.02]) },
  pare: { t: 'Duel : paré', db: -22, nb: 4, f: (r, v) => reverbe(scene([pris('impactPlate_light_' + i3(v), 1.25), 0.6], [pris('impactMetal_medium_' + i3(v), 1.1), 0.5], [metal(r, 1350 + v * 110, 0.9, 0.2, 0.86), 0.24, 0, 0.15], [sousSol(170, 80, 0.2, 0.05), 0.4]), SALLE, 0.2) },
  parfait: { t: 'Duel : parade parfaite', db: -18, nb: 2, f: (r, v) => reverbe(scene([pris('impactPlate_light_' + i3(v + 2), 1), 0.7], [pris('impactMetal_heavy_' + i3(v), 1), 0.6], [metal(r, 1175, 2, 0.6, 0.86), 0.32, 0, 0.2], [sousSol(160, 48, 0.6, 0.15), 0.7], [cristal(D6, 1.6, 0.5, 0.7), 0.22, 0.03, -0.3], [cristal(A5, 1.6, 0.5, 0.6), 0.25, 0.03, 0.3]), SALLE, 0.32) },
  duelTouche: { t: 'Duel : tu es touché', db: -18, nb: 2, f: (r, v) => reverbe(scene([pris('impactPunch_heavy_' + i3(v + 1), 0.8), 1], [entaille(r, v, { grave: 0.8 }), 0.5], [sousSol(140, 40, 0.5, 0.13), 0.7]), SALLE, 0.16) },

  // --- Le siège
  cor: { t: 'Siège : le cor de guerre', db: -17, nb: 1, f: (r) => reverbe(scene([cuivres(r, [D2, D3, A3], 1.1, bosse(0.1, 0.55, 0.4), 1500), 0.6], [cuivres(r, [D2, D3, D4], 1.9, bosse(0.08, 0.9, 0.85), 1900), 0.65, 0.85], ...[0, 0.42, 0.85, 1.06, 1.27, 1.7].map((t, k) => [tambour(r, { f: 56 + (k % 2) * 7, d: 0.9 }), 0.55, t, k % 2 ? 0.3 : -0.3])), CRYPTE, 0.32) },
  vague: { t: 'Siège : une vague arrive', db: -20, nb: 1, f: (r) => reverbe(scene(...[0, 0.16, 0.32, 0.64].map((t, k) => [tambour(r, { f: 60 + (k % 2) * 8, d: 0.9 }), 0.6 + k * 0.1, t, k % 2 ? 0.35 : -0.35]), [cuivres(r, [D2, A2], 1.1, bosse(0.06, 0.3, 0.7), 1300), 0.45, 0.3]), CRYPTE, 0.24) },
  melee: { t: 'Siège : mêlée', db: -33, nb: 5, f: (r, v) => reverbe(scene([v % 2 ? pris('impactPlate_light_' + i3(v), 1.3) : pris('impactPunch_medium_' + i3(v), 1.2), 0.6, 0, r.entre(-0.5, 0.5)], [air(r, 0.12, 700, 2600, { q: 0.9 }), 0.3]), SALLE, 0.22) },
  assaut: { t: 'Siège : l’armée s’élance', db: -18, nb: 1, f: (r) => reverbe(scene([ombre(r, 0.55, 2400), 0.8], [choeur(r, [D3, A3, D4], 0.6, bosse(0.3, 0.15, 0.12), 'a'), 1.2], ...[0, 0.1, 0.2, 0.3, 0.4].map((t, k) => [tambour(r, { f: 64 + k * 5, d: 0.5, tau: 0.12 }), 0.4 + k * 0.1, t])), SALLE, 0.25) },

  // --- Donjon, guilde, palais
  cartes: { t: 'Donjon : trois pouvoirs', db: -26, nb: 1, f: (r) => reverbe(scene(...[0, 1, 2].flatMap((k) => [[air(r, 0.13, 800, 3000, { q: 0.9 }), 0.4, k * 0.11, k * 0.5 - 0.5], [cristal([D4, F4, A4][k], 1, 0.3, 0.5), 0.35, 0.05 + k * 0.11, k * 0.5 - 0.5]])), SALLE, 0.3) },
  autel: { t: 'Donjon : l’autel', db: -22, nb: 1, f: (r) => reverbe(scene([cloche(D3, 2.6, 0.9), 0.6], [choeur(r, [D3, F3], 1.9, bosse(0.5, 0.3, 1), 'ou'), 0.8, 0.1], [murmures(r, 1.2), 0.3, 0.2]), CRYPTE, 0.4) },
  soin: { t: 'Se soigner', db: -24, nb: 1, f: (r) => reverbe(scene([arpege([F4, A4, C5, F5], 0.1, (f) => cristal(f, 1.6, 0.55, 0.35), 0.5), 0.6], [choeur(r, [F3, A3, C4], 1.5, bosse(0.35, 0.3, 0.8), 'a'), 0.6]), SALLE, 0.36) },
  toc: { t: 'On frappe à la porte', db: -22, nb: 1, f: () => reverbe(scene([pris('impactWood_heavy_000', 0.85), 0.9], [pris('impactPlank_medium_000', 1), 0.4], [pris('impactWood_heavy_003', 0.82), 0.9, 0.2], [pris('impactWood_heavy_001', 0.85), 1, 0.4], [pris('impactPlank_medium_002', 1), 0.4, 0.4]), SALLE, 0.22) },
  pose: { t: 'Palais : poser un meuble', db: -21, nb: 1, f: () => reverbe(scene([pris('impactWood_heavy_002', 0.65), 0.9], [pris('impactPlank_medium_003', 0.8), 0.5, 0.01], [pris('impactPunch_medium_002', 0.7), 0.5], [arpege([D4, A4, D5], 0.08, (f) => cristal(f, 1.3, 0.4, 0.5)), 0.4, 0.16]), SALLE, 0.3) },
  palais: { t: 'Palais : il se relève', db: -17, nb: 1, f: (r) => reverbe(scene([env(filtre(bruit(1.3, r), 'bas', 320), bosse(0.3, 0.4, 0.6)), 0.7], [debris(r, famille('impactMining'), 0.9, 6, [0.5, 0.8]), 0.25], [triomphe(r, [[D3, A3], [D3, A3, D4, F4]], 0.4, 2.2), 0.9, 0.45]), CRYPTE, 0.3) },
  carLoup: { t: 'Caresser : loup', db: -26, nb: 1, f: () => reverbe(env(pris('trex', 2, [0.3, 1]), bosse(0.05, 0.25, 0.2)), PETITE, 0.2) },
  carGobelin: { t: 'Caresser : gobelin', db: -27, nb: 1, f: () => reverbe(scene([env(pris('trex', 3.4, [19.6, 0.7]), bosse(0.02, 0.07, 0.1)), 0.8], [env(pris('trex', 4, [19.7, 0.8]), bosse(0.02, 0.07, 0.11)), 0.8, 0.17]), PETITE, 0.2) },
  carAraignee: { t: 'Caresser : araignée', db: -29, nb: 1, f: (r) => reverbe(scene(...Array.from({ length: 7 }, (_, k) => [pris(k % 2 ? 'tick_001' : 'impactWood_light_002', 1.2 + r() * 0.5), 0.6, k * 0.045 + r() * 0.012, r.entre(-0.5, 0.5)])), PETITE, 0.25) },
  carSpectre: { t: 'Caresser : spectre', db: -26, nb: 1, f: (r) => reverbe(scene([choeur(r, [A4, D5], 0.9, bosse(0.25, 0.15, 0.5), 'ou'), 1], [murmures(r, 0.6), 0.3]), CRYPTE, 0.4) },
  carGolem: { t: 'Caresser : golem', db: -24, nb: 1, f: () => reverbe(scene([pris('impactMining_002', 0.6), 0.8], [pris('impactMining_004', 0.7), 0.6, 0.2]), SALLE, 0.18) },
  carChevalier: { t: 'Caresser : chevalier', db: -26, nb: 1, f: (r) => reverbe(scene([pris('impactPlate_medium_001', 1.1), 0.7], [metal(r, 1050, 0.6, 0.14, 0.8), 0.12]), SALLE, 0.2) },
  carDemon: { t: 'Caresser : démon', db: -24, nb: 1, f: () => reverbe(chaud(env(pris('trex', 1.05, [10.6, 1]), bosse(0.08, 0.35, 0.45)), 1.4), SALLE, 0.18) },
  carDragon: { t: 'Caresser : dragon', db: -23, nb: 1, f: () => reverbe(env(pris('trex', 0.75, [4.3, 1.1]), bosse(0.15, 0.6, 0.6)), SALLE, 0.2) },
};
export const recette = (nom, v) => { const q = RECETTES[nom]; let h = 7; for (const c of nom) h = (h * 31 + c.charCodeAt(0)) >>> 0; return q.f(graine(h + v * 977), v); };
