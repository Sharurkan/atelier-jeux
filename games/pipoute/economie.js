// Règles et nombres du jeu, sans dessin : lus par main.js et par le réglage du rythme.
export const ECO = {
  pousseObjet: 0.85,    // un objet apparaît toutes les N secondes par étage
  maxObjets: 7,
  periodeAide: 2.6,     // une aide cueille un objet toutes les N secondes
  periodeLoup: 2.2,     // le loup, à l'étage où se trouvent les deux
  croissanceNiveau: 1.16,
  paliers: [10, 25, 50, 100, 150, 200], // récolte doublée à chaque palier
  calin: { gain: 2, duree: 15, recharge: 45 },
  absenceMax: 8 * 3600, // secondes de récolte pendant l'absence
  absencePart: 0.15,    // à petite vitesse, pour ne pas sauter des chapitres
};

// valeur : lueurs par objet au niveau 1. pousse : prix pour faire pousser l'étage. aide : prix de l'aide.
export const ETAGES = [
  { id: 'potager', nom: 'Le potager', objet: 'champignon', aideNom: 'Panier', valeur: 1, niveau: 6, pousse: 0, aide: 30 },
  { id: 'chaudron', nom: 'Le chaudron', objet: 'bulle', aideNom: 'Cuillère', valeur: 6, niveau: 50, pousse: 60, aide: 320 },
  { id: 'serre', nom: 'La serre', objet: 'fleur', aideNom: 'Arrosoir', valeur: 34, niveau: 420, pousse: 900, aide: 3200 },
  { id: 'lucioles', nom: 'Le salon des lucioles', objet: 'luciole', aideNom: 'Lanterne', valeur: 190, niveau: 3200, pousse: 9000, aide: 26000 },
  { id: 'livres', nom: 'La bibliothèque', objet: 'page', aideNom: 'Hibou', valeur: 1050, niveau: 24000, pousse: 75000, aide: 210000 },
  { id: 'nuages', nom: "L'atelier des nuages", objet: 'nuage', aideNom: 'Parapluie', valeur: 5800, niveau: 170000, pousse: 900000, aide: 2.2e6 },
  { id: 'etoiles', nom: "L'observatoire", objet: 'etoile', aideNom: 'Longue-vue', valeur: 32000, niveau: 1.2e6, pousse: 1e7, aide: 2.4e7 },
  { id: 'ponton', nom: 'Le ponton de lune', objet: 'poussiere', aideNom: 'Plume', valeur: 180000, niveau: 8.5e6, pousse: 9e7, aide: 2e8 },
];
export const PRIX_LUNE = 1.2e9;

export const nouvelEtage = () => ({ niveau: 1, aide: false });
export const multLunes = (lunes) => 1 + lunes;
export const prixLune = (lunes) => PRIX_LUNE * 8 ** lunes;
const paliersPasses = (n) => ECO.paliers.filter((p) => n >= p).length;
export const prochainPalier = (n) => ECO.paliers.find((p) => p > n) ?? null;
export const prixNiveau = (i, n) => Math.ceil(ETAGES[i].niveau * ECO.croissanceNiveau ** (n - 1));
export const gainObjet = (i, n, lunes = 0) => ETAGES[i].valeur * n * 2 ** paliersPasses(n) * multLunes(lunes);
export const periodeAide = (n) => ECO.periodeAide / (1 + 0.2 * paliersPasses(n));
export function parSeconde(etages, lunes) {
  let s = 0;
  etages.forEach((e, i) => { if (e.aide) s += gainObjet(i, e.niveau, lunes) / periodeAide(e.niveau); });
  return s;
}

const UNITES = ['', ' k', ' M', ' Md', ' Bn', ' Bd', ' Tn'];
export function nombre(v) {
  if (v < 1000) return String(Math.floor(v));
  let u = 0;
  while (v >= 1000 && u < UNITES.length - 1) { v /= 1000; u++; }
  const c = v >= 100 ? 1 : v >= 10 ? 10 : 100; // 3 chiffres, arrondis vers le bas
  return (Math.floor(v * c) / c).toString().replace('.', ',') + UNITES[u];
}
