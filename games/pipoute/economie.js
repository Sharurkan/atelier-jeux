// Règles et nombres du jeu, sans dessin : lus par partie.js, main.js et le réglage du rythme.
import { createRng } from '../../kit/rng.js'; // (rythme.mjs le charge aussi, hors navigateur)

export const ECO = {
  lunes: 15,            // les sœurs à retrouver ; ensuite, des bébés lunes sans fin
  etagesMonde: [8, 21], // 8 étages pour la première lune, un de plus à chaque lune, 21 au plus
  pousseObjet: 0.85,    // un objet apparaît toutes les N secondes par étage
  maxObjets: 7,
  periodeAide: 2.6,     // une aide cueille un objet toutes les N secondes
  periodeLoup: 2.2,     // le loup, à l'étage où se trouvent les deux
  croissanceNiveau: 1.16,
  niveauMax: 50,        // première étape du bouton « max » ; ensuite il va de palier en palier (100, 150, 200…)
  paliers: [10, 25, 50, 100, 150, 200], // récolte doublée à chaque palier, puis tous les 50 niveaux
  parLune: 2,           // chaque lune décrochée double toutes les récoltes
  calin: { gain: 2, duree: 15, recharge: 45 },
  absenceMax: 8 * 3600, // secondes de récolte pendant l'absence
  absencePart: 0.15,    // à petite vitesse, pour ne pas sauter des chapitres
  // D'un étage au suivant, après le premier monde
  suite: 4.4,           // valeur des objets
  forceAttendue: 2.4,   // les prix suivent la force de la joueuse (constellations, album) : (lunes) ** forceAttendue
  longueur: [1, 1.1],   // prix des étages : de plus en plus longs, à chaque lune
  prixLune: 5,          // en nombre de fois le prix du dernier étage du monde
  gardienne: 0.01,      // les lunes décrochées améliorent leurs étages si ça coûte moins que cette part de la bourse
  // Objets rares : une chance sur N, gain multiplié, poussières à la première trouvaille
  rares: [null, { nom: 'argenté', chance: 45, gain: 10, poussieres: 2 }, { nom: 'doré', chance: 220, gain: 50, poussieres: 6 }, { nom: 'arc-en-ciel', chance: 1200, gain: 300, poussieres: 20 }],
  album: 0.03,          // +3 % sur toutes les récoltes par case remplie
  oracle: 0.02,         // +2 % sur toutes les récoltes par carte d'oracle
  filante: [35, 60],    // secondes entre deux étoiles filantes
};

// Les 16 sortes de pièces. mouvement : façon dont l'objet bouge.
export const PIECES = [
  { id: 'potager', nom: 'Le potager', objet: 'champignon', un: 'champignon', des: 'champignons', aideNom: 'Panier' },
  { id: 'chaudron', nom: 'Le chaudron', objet: 'bulle', un: 'bulle', des: 'bulles', aideNom: 'Cuillère', f: true },
  { id: 'serre', nom: 'La serre', objet: 'fleur', un: 'fleur', des: 'fleurs', aideNom: 'Arrosoir', f: true },
  { id: 'lucioles', nom: 'Le salon des lucioles', objet: 'luciole', un: 'luciole', des: 'lucioles', aideNom: 'Lanterne', f: true },
  { id: 'livres', nom: 'La bibliothèque', objet: 'page', un: 'page', des: 'pages', aideNom: 'Hibou', f: true },
  { id: 'nuages', nom: "L'atelier des nuages", objet: 'nuage', un: 'nuage', des: 'nuages', aideNom: 'Parapluie' },
  { id: 'etoiles', nom: "L'observatoire", objet: 'etoile', un: 'étoile', des: 'étoiles', aideNom: 'Longue-vue', f: true },
  { id: 'ponton', nom: 'Le ponton de lune', objet: 'poussiere', un: 'éclat de lune', des: 'éclats de lune', aideNom: 'Plume' },
  { id: 'cuisine', nom: 'La cuisine', objet: 'biscuit', un: 'biscuit', des: 'biscuits', aideNom: 'Rouleau' },
  { id: 'musique', nom: 'Le salon de musique', objet: 'note', un: 'note', des: 'notes', aideNom: 'Clochette', f: true },
  { id: 'couture', nom: "L'atelier de laine", objet: 'pelote', un: 'pelote', des: 'pelotes', aideNom: 'Bobine', f: true },
  { id: 'bassin', nom: 'Le bassin suspendu', objet: 'poisson', un: 'poisson-lune', des: 'poissons-lunes', aideNom: 'Épuisette' },
  { id: 'cristaux', nom: 'La grotte de cristal', objet: 'cristal', un: 'cristal', des: 'cristaux', aideNom: 'Pioche' },
  { id: 'ruche', nom: 'La ruche dorée', objet: 'goutte', un: 'goutte de miel', des: 'gouttes de miel', aideNom: 'Abeille', f: true },
  { id: 'the', nom: 'Le salon de thé', objet: 'tasse', un: 'tasse', des: 'tasses', aideNom: 'Théière', f: true },
  { id: 'reves', nom: 'La chambre des rêves', objet: 'reve', un: 'rêve', des: 'rêves', aideNom: 'Oreiller' },
];

// ---------- Noël : un sapin à part, de 24 étages comme un calendrier de l'Avent ----------
export const evenement = { noel: false }; // vrai quand c'est le monde de Noël qui est à l'écran
export const ECO_NOEL = { etages: 24, suite: 4.4, longueur: 2, palierCiel: 4, carte: 0.05, perenoel: 3 };
export const PIECES_NOEL = [
  { id: 'neige', nom: 'Le jardin de neige', objet: 'flocon', un: 'flocon', des: 'flocons', aideNom: 'Pelle' },
  { id: 'sapin', nom: 'Le salon du sapin', objet: 'boule', un: 'boule de Noël', des: 'boules de Noël', aideNom: 'Escabeau', f: true },
  { id: 'cheminee', nom: 'Le coin du feu', objet: 'chaussette', un: 'chaussette', des: 'chaussettes', aideNom: 'Bûche', f: true },
  { id: 'chocolat', nom: 'Le bar à chocolat', objet: 'chocolat', un: 'chocolat chaud', des: 'chocolats chauds', aideNom: 'Fouet' },
  { id: 'epices', nom: "La maison d'épices", objet: 'epice', un: "bonhomme d'épices", des: "bonshommes d'épices", aideNom: 'Moufle' },
  { id: 'jouets', nom: "L'atelier des lutins", objet: 'cadeau', un: 'cadeau', des: 'cadeaux', aideNom: 'Petit train' },
  { id: 'sucres', nom: "Les sucres d'orge", objet: 'sucre', un: "sucre d'orge", des: "sucres d'orge", aideNom: 'Bocal' },
  { id: 'rennes', nom: "L'écurie des rennes", objet: 'grelot', un: 'grelot', des: 'grelots', aideNom: 'Seau' },
];
// ---------- La lune de mer : un monde sous l'eau, où l'on descend ----------
/** mer : numéro du monde sous l'eau dans ce voyage. 4 (la 5e lune), ou plus loin pour une partie qui avait déjà dépassé. */
export const voyage = { mer: 4 };
export const PIECES_MER = [
  { id: 'lagon', nom: 'Le lagon', objet: 'coquillage', un: 'coquillage', des: 'coquillages', aideNom: 'Bernard' },
  { id: 'corail', nom: 'Le jardin de corail', objet: 'clown', un: 'poisson-clown', des: 'poissons-clowns', aideNom: 'Étoile de mer' },
  { id: 'manege', nom: 'Le manège marin', objet: 'hippocampe', un: 'hippocampe', des: 'hippocampes', aideNom: 'Algue' },
  { id: 'creche', nom: 'La crèche des phoques', objet: 'phoque', un: 'bébé phoque', des: 'bébés phoques', aideNom: 'Maman phoque' },
  { id: 'bal', nom: 'Le bal des méduses', objet: 'meduse', un: 'méduse', des: 'méduses', aideNom: 'Grosse bulle', f: true },
  { id: 'poulpes', nom: 'Le salon des pieuvres', objet: 'pieuvre', un: 'bébé pieuvre', des: 'bébés pieuvres', aideNom: 'Tonton poulpe' },
  { id: 'epave', nom: "L'épave aux perles", objet: 'perle', un: 'perle', des: 'perles', aideNom: 'Crabe', f: true },
  { id: 'abysses', nom: 'Les abysses', objet: 'lanterne', un: 'poisson-lanterne', des: 'poissons-lanternes', aideNom: 'Baleineau' },
];
export const TYPE_MER = PIECES.length + PIECES_NOEL.length;
const ORDRE_MER = [0, 1, 3, 2, 4, 5, 6, 3, 4, 2, 5, 7]; // de la surface au fond
/** La sœur du monde m, dans l'ordre d'origine ; 'mer' pour le monde sous l'eau. Et l'inverse. */
export const sorte = (m) => (m === voyage.mer ? 'mer' : m > voyage.mer ? m - 1 : m);
export const rangDe = (s) => (s === 'mer' ? voyage.mer : s >= voyage.mer ? s + 1 : s);
export function placerMer(m) { voyage.mer = m; fiches.length = 0; }
export const piece = (type) => PIECES[type] ?? PIECES_NOEL[type - PIECES.length] ?? PIECES_MER[type - TYPE_MER];

// Premier monde, réglé à la main. valeur : lueurs par objet au niveau 1. pousse : prix de l'étage.
const DEBUT = [
  { valeur: 1, niveau: 6, pousse: 0, aide: 30 },
  { valeur: 6, niveau: 50, pousse: 60, aide: 320 },
  { valeur: 34, niveau: 420, pousse: 900, aide: 3200 },
  { valeur: 190, niveau: 3200, pousse: 9000, aide: 26000 },
  { valeur: 1050, niveau: 24000, pousse: 75000, aide: 210000 },
  { valeur: 5800, niveau: 170000, pousse: 900000, aide: 2.2e6 },
  { valeur: 32000, niveau: 1.2e6, pousse: 1e7, aide: 2.4e7 },
  { valeur: 180000, niveau: 8.5e6, pousse: 9e7, aide: 2e8 },
];
// Départ de la suite (étage 9).
const RELAIS = { valeur: 900000, niveau: 20, aide: 700, pousse: 4000 }; // prix : en nombre d'objets de base

/** Nombre d'étages d'un monde, et numéro de son premier étage. */
export const tailleMonde = (m) => (evenement.noel ? ECO_NOEL.etages : Math.min(ECO.etagesMonde[1], ECO.etagesMonde[0] + m));
const debuts = [0];
export function debutMonde(m) {
  if (evenement.noel) return m * ECO_NOEL.etages;
  while (debuts.length <= m) debuts.push(debuts.at(-1) + tailleMonde(debuts.length - 1));
  return debuts[m];
}
export function mondeDe(i) { let m = 0; while (debutMonde(m + 1) <= i) m++; return m; }

// Les mondes 1 et 2 montrent les 16 pièces dans l'ordre, les suivants les mélangent.
const ordres = new Map();
function ordre(monde) {
  if (monde < 2) return null;
  if (!ordres.has(monde)) ordres.set(monde, createRng(900 + monde).shuffle(PIECES.map((_, k) => k)));
  return ordres.get(monde);
}
const fiches = [], fichesNoel = [];
function etageNoel(i) {
  if (fichesNoel[i]) return fichesNoel[i];
  const k = i % PIECES_NOEL.length, j = i - DEBUT.length, v = RELAIS.valeur * ECO_NOEL.suite ** j, l = 1 + ECO_NOEL.longueur * j;
  const nombres = DEBUT[i] ?? { valeur: v, niveau: RELAIS.niveau * v, aide: RELAIS.aide * v, pousse: RELAIS.pousse * v * l };
  return (fichesNoel[i] = { ...PIECES_NOEL[k], type: PIECES.length + k, monde: 0, rang: i, ...nombres });
}
/** Tout ce qu'il faut savoir d'un étage, quel que soit son numéro. */
export function etage(i) {
  if (evenement.noel) return etageNoel(i);
  if (fiches[i]) return fiches[i];
  const monde = mondeDe(i), k = i - debutMonde(monde);
  const s = sorte(monde), type = s === 'mer' ? TYPE_MER + (k === tailleMonde(monde) - 1 ? 7 : ORDRE_MER[k % 11]) : monde < 2 ? i % PIECES.length : ordre(s)[k % PIECES.length];
  let nombres = DEBUT[i];
  if (!nombres) {
    // p : lunes décrochées, avec la fraction du monde en cours. force : récoltes attendues à ce moment.
    const p = monde + k / tailleMonde(monde);
    const valeur = RELAIS.valeur * ECO.suite ** (i - DEBUT.length);
    const force = valeur * ECO.parLune ** (p - 1) * p ** ECO.forceAttendue;
    nombres = { valeur, niveau: RELAIS.niveau * force, aide: RELAIS.aide * force, pousse: RELAIS.pousse * force * (ECO.longueur[0] + ECO.longueur[1] * (p - 1)) };
  }
  return (fiches[i] = { ...piece(type), type, monde, rang: k, ...nombres });
}

export const nouvelEtage = () => ({ niveau: 1, aide: false });
export const prixLune = (lunes) => (evenement.noel ? etage(ECO_NOEL.etages - 1).pousse * ECO_NOEL.perenoel : lunes === 0 ? 1.2e9 : etage(debutMonde(lunes + 1) - 1).pousse * ECO.prixLune);
const DERNIER = ECO.paliers.at(-1);
const paliersPasses = (n) => (n >= DERNIER ? ECO.paliers.length + Math.floor((n - DERNIER) / 50) : ECO.paliers.filter((p) => n >= p).length);
export const prochainPalier = (n) => ECO.paliers.find((p) => p > n) ?? DERNIER + 50 * (Math.floor((n - DERNIER) / 50) + 1);
export const prixNiveau = (i, n) => Math.ceil(etage(i).niveau * ECO.croissanceNiveau ** (n - 1));
/** Prix pour passer du niveau a au niveau b. */
export function prixNiveaux(i, a, b) { let s = 0; for (let n = a; n < b; n++) s += prixNiveau(i, n); return s; }
/** Le niveau le plus haut qu'on peut se payer, sans dépasser ECO.niveauMax, puis le prochain palier. */
export function niveauPossible(i, n, bourse) {
  const but = n < ECO.niveauMax ? ECO.niveauMax : prochainPalier(n);
  while (n < but && (bourse -= prixNiveau(i, n)) >= 0) n++;
  return n;
}
/** Lueurs par objet. mult : lunes, constellations et album réunis. */
export const gainObjet = (i, n, mult = 1) => etage(i).valeur * n * 2 ** paliersPasses(n) * mult;
export const periodeAide = (n) => ECO.periodeAide / (1 + 0.2 * Math.min(6, paliersPasses(n)));
export const recolteAide = (i, e, mult) => (e.aide ? gainObjet(i, e.niveau, mult) / periodeAide(e.niveau) : 0);
export function parSeconde(etages, mult) {
  let s = 0;
  for (let i = 0; i < etages.length; i++) s += recolteAide(i, etages[i], mult);
  return s;
}

// ---------- Constellations : améliorations pour toujours, payées en poussières d'étoile ----------
export const CONSTELLATIONS = [
  { id: 'lune', nom: 'La Grande Lune', effet: (n) => `Toutes les récoltes x${(1.2 ** n).toFixed(2).replace('.', ',')}`, prix: 6, max: Infinity },
  { id: 'main', nom: 'La Main douce', effet: (n) => `Récolte à la main +${n * 50} %`, prix: 4, max: Infinity },
  { id: 'loup', nom: 'Le Grand Loup', effet: (n) => `Le loup cueille ${n * 20} % plus vite`, prix: 4, max: 10 },
  { id: 'filet', nom: 'Le Filet', effet: (n) => `Cueille plus loin autour du doigt (+${n * 12} %)`, prix: 5, max: 6 },
  { id: 'trefle', nom: 'Le Trèfle', effet: (n) => `Trésors rares +${n * 20} %`, prix: 6, max: 15 },
  { id: 'comete', nom: 'La Comète', effet: (n) => `Étoiles filantes ${n * 10} % plus fréquentes`, prix: 5, max: 10 },
  { id: 'coeur', nom: 'Le Cœur', effet: (n) => `Câlins : ${15 + n * 3} s, prêts plus vite`, prix: 5, max: 10 },
  { id: 'echo', nom: "L'Écho", effet: (n) => `Les aides comptent pour les vœux (${n * 8} %)`, prix: 8, max: 10 },
  { id: 'sommeil', nom: 'Le Sommeil', effet: (n) => `Récolte en ton absence : ${15 + n * 5} %`, prix: 6, max: 10 },
];
export const prixConstellation = (c, n) => Math.ceil(c.prix * 1.32 ** n);

// ---------- Vœux des habitants de la forêt : il y en a toujours trois ----------
export const HABITANTS = ['Noisette', 'Ronron', 'Ploc', 'Piquette', 'Coton', 'Hulotte', 'Mollo', 'Octave', 'Paprika', 'Biquette', 'Pâquerette', 'Crumble', 'Bandit', 'Mirette', 'Couac', 'Carlos', 'Pirouette', 'Turbo'];
/** Un nouveau vœu. etages : nombre d'étages de l'arbre. vus : les derniers venus, qui laissent la place. */
export function creerVoeu(rng, etages, lunes, autres = [], vus = []) {
  const genre = rng.pick(['objet', 'objet', 'objet', 'objet', 'objet', 'serie', 'serie', 'filante', 'niveau', 'calin']);
  const libre = HABITANTS.map((_, k) => k).filter((k) => !vus.includes(k) && !autres.some((v) => v.qui === k));
  const v = { qui: rng.pick(libre), genre: !autres.some((a) => a.genre === 'objet') || autres.some((a) => a.genre === genre) ? 'objet' : genre, fait: 0, mot: rng.int(0, 99) };
  if (v.genre === 'objet') {
    // Surtout les étages du haut, parfois un vieux voyage vers le bas.
    v.etage = rng.chance(0.7) ? rng.int(Math.max(0, etages - 4), etages - 1) : rng.int(0, etages - 1);
    for (let k = 0; k < etages && autres.some((a) => a.etage === v.etage); k++) v.etage = (v.etage + etages - 1) % etages;
    if (autres.some((a) => a.etage === v.etage)) { // arbre trop petit : un vœu d'un autre genre
      delete v.etage;
      v.genre = ['serie', 'niveau', 'calin'].find((g) => !autres.some((a) => a.genre === g)) ?? 'filante';
    }
  }
  if (v.genre === 'objet') {
    v.but = rng.pick([20, 30, 40]);
    v.prix = v.but / 10;
  } else if (v.genre === 'serie') { v.but = rng.pick([8, 12, 16]); v.prix = 3; }
  else if (v.genre === 'filante') { v.but = 2; v.prix = 4; }
  else if (v.genre === 'niveau') { v.but = rng.pick([15, 25]); v.prix = 3; }
  else { v.but = 1; v.prix = 2; }
  v.prix = Math.round(v.prix * (1 + lunes * 0.35));
  return v;
}

// ---------- Nombres ----------
const UNITES = ['', ' k', ' M', ' Md', ' Bn', ' Bd', ' Tn', ' Td'];
const unite = (u) => UNITES[u] ?? ` ${String.fromCharCode(97 + Math.floor((u - 8) / 26))}${String.fromCharCode(97 + ((u - 8) % 26))}`;
export function nombre(v) {
  if (v < 1000) return String(Math.floor(v));
  let u = 0;
  while (v >= 1000) { v /= 1000; u++; }
  const c = v >= 100 ? 1 : v >= 10 ? 10 : 100; // 3 chiffres, arrondis vers le bas
  return (Math.floor(v * c) / c).toString().replace('.', ',') + unite(u);
}
