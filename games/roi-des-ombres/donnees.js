// Contenu du jeu : rangs, armes, tenues, monstres, mondes. Aucune logique ici.
export const RANGS = ['Bois', 'Étain', 'Bronze', 'Argent', 'Or', 'Platine', 'Astral', 'Divin'];
export const SIGLES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']; // le même rang, là où la place manque
export const COUL_RANG = ['#9aa4b8', '#6fd08c', '#4fb7ff', '#6a7dff', '#b46bff', '#ff4f7b', '#ffb03a', '#fff3c4'];

// forme : dague, katana, epee, lance, faux, double. c1 lame, c2 tranchant, c3 garde, lueur : aura de la lame.
export const ARMES = [
  { id: 'rouille', nom: 'Couteau rouillé', rang: 0, forme: 'dague', c1: '#8d8078', c2: '#b9aca0', c3: '#5a4236', lueur: null },
  { id: 'service', nom: 'Dague de service', rang: 0, forme: 'dague', c1: '#8fa0b5', c2: '#e2ebf5', c3: '#2f3a4d', lueur: null },
  { id: 'croc', nom: 'Croc du loup', rang: 1, forme: 'dague', c1: '#cfd9c4', c2: '#ffffff', c3: '#3f6b4c', lueur: '#6fd08c' },
  { id: 'jumelles', nom: 'Les Jumelles', rang: 1, forme: 'double', c1: '#7fa593', c2: '#dcffec', c3: '#26443a', lueur: '#6fd08c' },
  { id: 'brume', nom: 'Katana de brume', rang: 2, forme: 'katana', c1: '#7fb2d6', c2: '#e6f8ff', c3: '#1d3550', lueur: '#4fb7ff' },
  { id: 'soie', nom: 'Lance de soie', rang: 2, forme: 'lance', c1: '#8a8fe0', c2: '#e9e6ff', c3: '#7a68b8', lueur: '#4fb7ff' },
  { id: 'givre', nom: 'Fendeur de givre', rang: 3, forme: 'epee', c1: '#6f93ff', c2: '#eaf2ff', c3: '#24306b', lueur: '#7fa4ff' },
  { id: 'orage', nom: 'Crocs de l’orage', rang: 3, forme: 'double', c1: '#5a6cff', c2: '#f2f0ff', c3: '#1e2250', lueur: '#7d8bff' },
  { id: 'serment', nom: 'Serment brisé', rang: 4, forme: 'epee', c1: '#7a4bc4', c2: '#f0ddff', c3: '#2c1650', lueur: '#b46bff' },
  { id: 'veuve', nom: 'Faux de la veuve', rang: 4, forme: 'faux', c1: '#8a4fd8', c2: '#f4e4ff', c3: '#281446', lueur: '#b46bff' },
  { id: 'braise', nom: 'Katana de braise', rang: 5, forme: 'katana', c1: '#1e1218', c2: '#ff3a22', c3: '#0f070a', lueur: '#ff3b2e' },
  { id: 'tyran', nom: 'La Dévoreuse', rang: 5, forme: 'epee', c1: '#341022', c2: '#f02a50', c3: '#16070f', lueur: '#ff2f5c' },
  { id: 'eclipse', nom: 'Faux de minuit', rang: 6, forme: 'faux', c1: '#17242c', c2: '#3df0c0', c3: '#0a1216', lueur: '#3dffc8' },
  { id: 'nuits', nom: 'Griffes des abysses', rang: 6, forme: 'double', c1: '#241840', c2: '#a050ff', c3: '#100a1e', lueur: '#b06bff' },
  { id: 'aube', nom: 'Trident des enfers', rang: 7, forme: 'lance', c1: '#22102a', c2: '#ff1e6c', c3: '#100814', lueur: '#ff2f7a' },
  { id: 'dernier', nom: 'Épée du dernier volcan', rang: 7, forme: 'epee', c1: '#1c1016', c2: '#ff1626', c3: '#0a0508', lueur: '#ff2430' },
];

// Une tenue par rang d'arme. Elle se débloque avec la première arme de ce rang.
// tissu : o clair, s ombre, l liseré. coiffe : court, long, pique, queue.
export const TENUES = [
  { nom: 'Apprenti', coiffe: 'court', cheveux: ['#2a2733', '#17151f', '#4b465c'], yeux: '#8a6b52', peau: ['#f3cdb0', '#d9a486'], haut: ['#77808f', '#555d6c', '#9aa3b2'], bas: ['#39465f', '#28324a'], bottes: '#d8dbe2', style: 'sweat', bonus: 'Un début à tout' },
  { nom: 'Pisteur', coiffe: 'court', cheveux: ['#23273a', '#141726', '#4a567a'], yeux: '#5fc48a', peau: ['#f3cdb0', '#d9a486'], haut: ['#3f6b57', '#29483b', '#7fd1a4'], bas: ['#2b3040', '#1d212e'], bottes: '#4a3b34', style: 'veste', echarpe: ['#c9d8c2', '#93a58f'], bonus: 'Or +10 %' },
  { nom: 'Gardien des brumes', coiffe: 'queue', cheveux: ['#1d2740', '#101728', '#4f7fc0'], yeux: '#4fc3ff', peau: ['#f4d2b8', '#d8a68c'], haut: ['#22385c', '#15243f', '#58b8ff'], bas: ['#1b2338', '#111727'], bottes: '#10172a', style: 'manteau', long: 0.62, doublure: '#2f6fae', bonus: 'Critique +5 %' },
  { nom: 'Meneur de meute', coiffe: 'pique', cheveux: ['#cdd9f2', '#8f9fcb', '#ffffff'], yeux: '#6f9bff', peau: ['#f6dccb', '#d5aaa0'], haut: ['#2a3170', '#1a1f4b', '#9fb8ff'], bas: ['#1b1f42', '#11142d'], bottes: '#d7e2ff', style: 'manteau', long: 0.8, doublure: '#7a92f0', fourrure: ['#eef3ff', '#b4c2ea'], bonus: 'Vie +20 %' },
  { nom: 'Dompteur d’orage', coiffe: 'pique', cheveux: ['#2b2340', '#171226', '#8d63e0'], yeux: '#b46bff', peau: ['#f2d0bb', '#cfa08f'], haut: ['#332a4d', '#1c162c', '#a263ff'], bas: ['#282239', '#171322'], bottes: '#1f192e', style: 'manteau', long: 1, doublure: '#6a2fd0', epaule: ['#4a3a70', '#1fb9a9'], aura: '#8b4dff', bonus: 'Attaque +20 %' },
  { nom: 'Dompteur de braise', coiffe: 'long', cheveux: ['#e8e6ee', '#aaa5bd', '#ffffff'], yeux: '#ff3f5f', peau: ['#f7dccd', '#d6a79c'], haut: ['#a31432', '#650a20', '#ffb0a0'], bas: ['#33222c', '#20151b'], bottes: '#2c1a22', style: 'manteau', long: 1.05, doublure: '#2a0b16', epaule: ['#3a1420', '#ffb25e'], echarpe: ['#1f1319', '#120a0e'], aura: '#ff3f5f', bonus: 'Attaque +35 %' },
  { nom: 'Maître des bêtes', coiffe: 'long', cheveux: ['#2e2150', '#1a1230', '#a070ff'], yeux: '#c78bff', peau: ['#f0d2c4', '#c99c96'], haut: ['#2f2358', '#191232', '#ffbf55'], bas: ['#251c42', '#151028'], bottes: '#1d1638', style: 'armure', long: 1.1, doublure: '#4d1fb0', epaule: ['#3d2d74', '#ffbf55'], couronne: '#ffbf55', cape: ['#2c1266', '#150830', '#9a5cff'], aura: '#9a5cff', bonus: 'Compagnons +60 %' },
  { nom: 'Dompteur de dieux', coiffe: 'long', cheveux: ['#fff2cf', '#dcb878', '#ffffff'], yeux: '#ffc23d', peau: ['#fbe3d3', '#dcb0a0'], haut: ['#f3efe6', '#b9b3c4', '#ffc85a'], bas: ['#e4deea', '#a9a2bd'], bottes: '#ffd57a', style: 'armure', long: 1.1, doublure: '#e2a63c', epaule: ['#ffffff', '#ffc85a'], couronne: '#ffd977', cape: ['#ffffff', '#c9bfe0', '#ffd977'], ailes: '#ffe9ad', aura: '#ffdf8a', bonus: 'Presque tout +50 %' },
];

// Raretés : 6 rares (mondes 1 à 3), 6 épiques (mondes 4 à 6), 6 légendaires (les gardiens).
export const RARETES = [{ nom: 'Rare', coul: '#4f9dff' }, { nom: 'Épique', coul: '#b45cff' }, { nom: 'Légendaire', coul: '#ff5a1c' }, { nom: 'Mythique', coul: '#ffd24a' }];

// corps : dessin utilisé. p : [clair, base, ombre, détail]. don : bonus donné par l'ombre.
// Stats de l'ombre : att (part de l'attaque du héros), vit (coups par seconde), crit (chance).
export const ESPECES = [
  { id: 'gobelin', nom: 'Gobelin du tunnel', corps: 'gobelin', p: ['#9fcf7a', '#6c9c52', '#3f6338', '#7a4c34'], oeil: '#ffe14d', don: ['or', 0.1], att: 0.07, vit: 1.4, crit: 0.05 },
  { id: 'loup', nom: 'Loup de rouille', corps: 'loup', p: ['#a9b6cc', '#6d7b95', '#434e66', '#cfd8e6'], oeil: '#ff5a4d', don: ['vitesse', 0.05], att: 0.06, vit: 1.8, crit: 0.1 },
  { id: 'croc', nom: 'Vieux Croc', corps: 'loup', boss: 1, p: ['#d5dcec', '#8b96b5', '#4a5273', '#ff6d5a'], oeil: '#ff3d3d', don: ['vitesse', 0.12], att: 0.12, vit: 1.7, crit: 0.15 },
  { id: 'tisseuse', nom: 'Tisseuse', corps: 'araignee', p: ['#b886d8', '#7b4aa3', '#472765', '#ff9ad0'], oeil: '#ff6bd0', don: ['crit', 0.03], att: 0.08, vit: 1.1, crit: 0.25 },
  { id: 'pilleur', nom: 'Pilleur des bois', corps: 'gobelin', p: ['#bdb88c', '#8c8c68', '#4c4c3c', '#6e2740'], oeil: '#ffb03a', don: ['or', 0.15], att: 0.08, vit: 1.3, crit: 0.08 },
  { id: 'reine', nom: 'Reine des fils', corps: 'araignee', boss: 1, p: ['#ff9ac7', '#b0386f', '#5c1540', '#ffe0a0'], oeil: '#ffd84d', don: ['crit', 0.08], att: 0.17, vit: 1.1, crit: 0.3 },
  { id: 'blanc', nom: 'Loup des neiges', corps: 'loup', p: ['#ffffff', '#cfe0f5', '#8aa6cf', '#7fd0ff'], oeil: '#3fb4ff', don: ['vitesse', 0.07], att: 0.07, vit: 1.8, crit: 0.12 },
  { id: 'plainte', nom: 'Plainte gelée', corps: 'spectre', p: ['#e4f4ff', '#a9d6ee', '#2f62a8', '#ffffff'], oeil: '#8feaff', don: ['crit', 0.04], att: 0.12, vit: 0.8, crit: 0.15 },
  { id: 'colosse', nom: 'Colosse de givre', corps: 'golem', boss: 1, p: ['#d9f1ff', '#7fb1dd', '#3f6699', '#6ff0ff'], oeil: '#6ff0ff', don: ['vie', 0.35], att: 0.42, vit: 0.5, crit: 0.05 },
  { id: 'garde', nom: 'Garde creux', corps: 'chevalier', p: ['#a7a9bd', '#686a85', '#3b3c55', '#a63a4a'], oeil: '#ff5d6c', don: ['vie', 0.12], att: 0.12, vit: 0.9, crit: 0.05 },
  { id: 'veilleur', nom: 'Veilleur blême', corps: 'spectre', p: ['#e9d8ff', '#9d7fd0', '#56408a', '#ffd98a'], oeil: '#ffd98a', don: ['ombre', 0.1], att: 0.11, vit: 0.9, crit: 0.18 },
  { id: 'rouge', nom: 'Le Chevalier-cerf', corps: 'chevalier', boss: 1, p: ['#c9a0ff', '#4a4860', '#1c1a28', '#a63cff'], oeil: '#d9a8ff', don: ['attaque', 0.25], att: 0.24, vit: 0.95, crit: 0.12 },
  { id: 'scorie', nom: 'Golem de scorie', corps: 'golem', p: ['#8d7a78', '#574848', '#2f2529', '#ff8a2b'], oeil: '#ffb52b', don: ['vie', 0.15], att: 0.24, vit: 0.5, crit: 0.03 },
  { id: 'cendre', nom: 'Diablotin de cendre', corps: 'demon', p: ['#e8785a', '#a83a34', '#5a1a26', '#ffcf5a'], oeil: '#ffe14d', feu: '#ff5a1a', don: ['attaque', 0.1], att: 0.13, vit: 1.0, crit: 0.1 },
  { id: 'seigneur', nom: 'Seigneur du brasier', corps: 'demon', boss: 1, p: ['#ff9a4d', '#c8301f', '#5f0d1c', '#ffe27a'], oeil: '#fff2a0', feu: '#ff4310', don: ['attaque', 0.3], att: 0.27, vit: 0.95, crit: 0.12 },
  { id: 'vide', nom: 'Rôdeur du vide', corps: 'demon', p: ['#8f8cff', '#4b43b8', '#241d66', '#6ffff0'], oeil: '#6ffff0', feu: '#1fb4ff', don: ['ombre', 0.15], att: 0.11, vit: 1.3, crit: 0.15 },
  { id: 'ver', nom: 'Jeune dragon', corps: 'dragon', p: ['#8fe0e8', '#3a8fae', '#1c4a6e', '#ffd36b'], oeil: '#ffe14d', feu: '#ff6418', don: ['attaque', 0.12], att: 0.22, vit: 0.7, crit: 0.08 },
  { id: 'neant', nom: 'Dragon du néant', corps: 'dragon', boss: 1, p: ['#d58cff', '#6a2fb8', '#2c1060', '#ff7ae0'], oeil: '#ff9af0', feu: '#ff3fd0', don: ['ombre', 0.5], att: 0.45, vit: 0.65, crit: 0.15 },
];
const EPIQUES = ['garde', 'veilleur', 'scorie', 'cendre', 'vide', 'ver'];
for (const e of ESPECES) e.rar = e.boss ? 2 : EPIQUES.includes(e.id) ? 1 : 0;
export const ESP = Object.fromEntries(ESPECES.map((e) => [e.id, e]));
// Le nom change à chaque évolution (niveaux 10 et 25). Les dieux n'évoluent pas.
const EVOLUTIONS = {
  gobelin: ['Gobelin ferrailleur', 'Baron des rails'], loup: ['Loup d’acier', 'Fenrage'], croc: ['Croc de guerre', 'Père des meutes'],
  pilleur: ['Rôdeur masqué', 'Prince des voleurs'], tisseuse: ['Fileuse de lune', 'Dame aux mille fils'], reine: ['Reine pourpre', 'Impératrice des fils'],
  blanc: ['Loup du blizzard', 'Roi du blizzard'], plainte: ['Chanteuse du gel', 'Diva de l’hiver'], colosse: ['Colosse des cimes', 'Montagne qui marche'],
  garde: ['Garde d’honneur', 'Rempart vivant'], veilleur: ['Veilleur aux lanternes', 'Phare des égarés'], rouge: ['Chevalier aux grands bois', 'Seigneur-cerf'],
  scorie: ['Golem de forge', 'Haut-fourneau'], cendre: ['Danseur de cendre', 'Phénix noirci'], seigneur: ['Forgeron des enfers', 'Cœur de volcan'],
  vide: ['Faucheur d’étoiles', 'Mante des nébuleuses'], ver: ['Dragon des vents', 'Dragon tempête'], neant: ['Dragon à deux têtes', 'Dragon des trois néants'],
};
/** Son nom à cette forme (0 : sauvage ou jeune, 1 et 2 : évolué). */
export const nomEvolue = (id, forme) => EVOLUTIONS[id]?.[forme - 1] ?? ESP[id].nom;

// Un monde = 5 portails. ciel : haut, bas. plans : du plus loin au plus près. sol : dessus, face.
export const MONDES = [
  { nom: 'Le métro englouti', decor: 'ville', fond: 'metro', ciel: ['#141b3f', '#4a6fb0'], astre: '#cfe6ff', plans: ['#33508a', '#22386a', '#152347'], sol: ['#3a4c78', '#10182f'], lueur: '#7fd4ff', monstres: ['gobelin', 'loup'], boss: 'croc' },
  { nom: 'La forêt pourpre', decor: 'foret', fond: 'foret', ciel: ['#2a1048', '#c0538f'], astre: '#ffd0e6', plans: ['#7a3380', '#4f1f63', '#2b0f3e'], sol: ['#6b2f70', '#1d0a2b'], lueur: '#ff9ad8', monstres: ['pilleur', 'tisseuse'], boss: 'reine' },
  { nom: 'Le col blanc', decor: 'monts', fond: 'col', ciel: ['#1b3a78', '#a9dcf5'], astre: '#ffffff', plans: ['#7fb0dc', '#4f80b8', '#2c5088'], sol: ['#e3f3ff', '#4a74a8'], lueur: '#ffffff', monstres: ['blanc', 'plainte'], boss: 'colosse' },
  { nom: 'Le château vide', decor: 'chateau', fond: 'chateau', ciel: ['#160f33', '#7a4a9a'], astre: '#ff8f8f', plans: ['#4b3274', '#301f52', '#1a1033'], sol: ['#54407e', '#150c2a'], lueur: '#ffc98a', monstres: ['garde', 'veilleur'], boss: 'rouge' },
  { nom: 'La gorge de braise', decor: 'monts', fond: 'braise', ciel: ['#2a0c1e', '#f0602f'], astre: '#ffe08a', plans: ['#8f2c34', '#5a1a2a', '#2e0d1b'], sol: ['#6a2430', '#1c0710'], lueur: '#ffb04a', monstres: ['scorie', 'cendre'], boss: 'seigneur' },
  { nom: 'La faille', decor: 'faille', fond: 'faille', ciel: ['#0a0628', '#5a2fc0'], astre: '#e6b0ff', plans: ['#3f2590', '#28156a', '#130a3a'], sol: ['#4a2fa0', '#0d0626'], lueur: '#8ffff0', monstres: ['vide', 'ver'], boss: 'neant' },
];

// Talents de l'Éveil : gardés pour toujours. Chaque talent demande un rang dans celui du dessus.
// cout(rang déjà acquis) en éclats. effet(rang) : texte de ce que donne ce rang.
const p = (x) => `${Math.round(x * 100)}\u00a0%`; // espace insécable
// place : [colonne, ligne] dans l'écran de la branche. avant : talent à avoir pour l'ouvrir. max Infinity : sans limite, le gain se multiplie à chaque rang.
const fois = (x) => `×${(x < 10 ? x.toFixed(2) : x < 1000 ? x.toFixed(1) : Math.round(x).toLocaleString('fr-FR')).replace('.', ',')}`;
const cher = (r) => Math.round(2 + 0.35 * r ** 1.4); // prix d'un talent sans limite
export const ancienCher = (r) => Math.round(5 + 2 * r ** 1.3); // son prix avant la v2.0 : la différence est rendue
export const PALIER_SF = { pas: 10, fois: 2 }; // tous les dix rangs, un talent sans limite double
/** Tout ce que multiplie un talent sans limite à ce rang. */
export const multSF = (t, r) => (1 + t.pas) ** r * PALIER_SF.fois ** Math.floor(r / PALIER_SF.pas);
const infini = (id, nom, avant, pas, quoi) => ({ id, nom, avant, place: [1, 3], max: Infinity, pas, cout: cher, quoi, effet: (r, t) => `${quoi} ${fois(multSF(t, r))}` });
// Choisis à chaque Éveil : un bonus pour cette vie, et une contrainte facultative (valeurs dans TUNING.faveur et TUNING.voeu).
export const FAVEURS = [
  { k: 'lame', nom: 'Lame', aide: 'Tes coups à toi', coul: '#ff4f6d' },
  { k: 'ombres', nom: 'Compagnons', aide: 'Dégâts des compagnons', coul: '#2fd6c4' },
  { k: 'or', nom: 'Or', aide: 'Or gagné', coul: '#ffc65c' },
];
/** Ce que chaque Éveil ouvre, une seule chose à la fois. */
export const PALIERS_EVEIL = {
  1: ['La Faveur', 'Un bonus à choisir pour ta nouvelle vie'],
  2: ['L’arme de réserve', 'Sa Technique part juste après la tienne'],
  3: ['Le Vœu', 'Une contrainte, contre plus d’éclats'],
  4: ['La Constellation', 'Chaque gardien vaincu allume une étoile'],
  5: ['Deux Faveurs', 'Tu en choisis deux à chaque vie'],
};
/** Tous les cinq sceaux : attaque, vie et or ×2, et parfois une surprise de plus. */
export const SURPRISES_SCEAU = {
  2: ['Faveurs doublées', 'Tes Faveurs donnent deux fois plus'],
  4: ['Ciel doublé', 'Tes constellations donnent deux fois plus'],
  6: ['Vœux doublés', 'Tes Vœux rapportent deux fois plus d’éclats'],
};
export const VOEUX = [
  { k: 'trio', nom: 'Vœu du trio', aide: 'Trois compagnons sortis au plus' },
  { k: 'fragile', nom: 'Vœu de verre', aide: 'Ta vie est réduite de moitié' },
  { k: 'pauvre', nom: 'Vœu de pauvreté', aide: 'Tu gagnes un tiers d’or en moins' },
];
export const VOIES = [
  { nom: 'Lame', coul: '#ff4f6d', talents: [
    { id: 'lame', nom: 'Tranchant', place: [1, 0], max: 10, pas: 0.2, cout: (r) => 1 + Math.floor(r / 2), effet: (r, t) => `Attaque +${p(r * t.pas)}` },
    { id: 'precision', nom: 'Précision', avant: 'lame', place: [0, 1], max: 5, pas: 0.2, cout: (r) => 2 + Math.floor(r / 2), effet: (r, t) => `Coups critiques ×${(2.4 + r * t.pas).toFixed(1).replace('.', ',')}, pour toi et tes compagnons` },
    { id: 'rafale', nom: 'Rafale', avant: 'lame', place: [1, 1], max: 5, pas: 0.06, cout: (r) => 2 + r, effet: (r, t) => `Tu frappes ${p(r * t.pas)} plus vite` },
    { id: 'charge', nom: 'Concentration', avant: 'lame', place: [2, 1], max: 3, pas: 0.25, cout: (r) => 2 + r, effet: (r, t) => `La Technique charge ${p(r * t.pas)} plus vite` },
    { id: 'oeil', nom: 'Œil vif', avant: 'precision', place: [0, 2], max: 5, pas: 0.03, cout: (r) => 3 + r, effet: (r, t) => `Chance de critique +${p(r * t.pas)}` },
    { id: 'bourreau', nom: 'Bourreau', avant: 'rafale', place: [1, 2], max: 5, pas: 0.12, cout: (r) => 3 + r, effet: (r, t) => `Tes coups contre les chefs et les gardiens +${p(r * t.pas)}` },
    { id: 'deferlante', nom: 'Déferlante', avant: 'charge', place: [2, 2], max: 5, pas: 0.25, cout: (r) => 2 + r, effet: (r, t) => `Dégâts de la Technique +${p(r * t.pas)}` },
    infini('lameSF', 'Lame éternelle', 'bourreau', 0.1, 'Attaque'),
  ] },
  { nom: 'Compagnons', coul: '#2fd6c4', talents: [
    { id: 'serment', nom: 'Serment', place: [1, 0], max: 10, pas: 0.25, cout: (r) => 1 + Math.floor(r / 2), effet: (r, t) => `Dégâts des compagnons +${p(r * t.pas)}` },
    { id: 'memoire', nom: 'Mémoire', avant: 'serment', place: [0, 1], max: 5, pas: 0.3, cout: (r) => 2 + Math.floor(r / 2), effet: (r, t) => `XP des compagnons +${p(r * t.pas)}` },
    { id: 'meute', nom: 'Meute', avant: 'serment', place: [1, 1], max: 5, pas: 0.005, cout: (r) => 3 + r, effet: (r, t) => `Dégâts des compagnons +${(r * t.pas * 100).toFixed(1).replace('.', ',')}\u00a0% par compagnon apprivoisé` },
    { id: 'cour', nom: 'La cour', avant: 'serment', place: [2, 1], max: 5, pas: 1, cout: (r) => 4 + r * 3, effet: (r) => (r ? `${r} place${r > 1 ? 's' : ''} de compagnon en plus, dès le départ (6\u00a0au\u00a0plus)` : 'Une place de compagnon au départ') },
    { id: 'veillee', nom: 'Veillée', avant: 'memoire', place: [0, 2], max: 3, pas: 0.1, cout: (r) => 3 + r, effet: (r, t) => `Au refuge, les compagnons au repos gagnent ${p(0.15 + r * t.pas)} de l’XP` },
    { id: 'lien', nom: 'Lien du sang', avant: 'meute', place: [1, 2], max: 5, pas: 0.1, cout: (r) => 3 + r, effet: (r, t) => `Compagnons de l’élément craint : dégâts ×${(1.4 + r * t.pas).toFixed(1).replace('.', ',')}` },
    { id: 'jumelle', nom: 'Compagnon jumeau', avant: 'cour', place: [2, 2], max: 1, pas: 1, cout: () => 8, effet: (r) => (r ? 'Le premier compagnon de l’équipe frappe deux fois' : 'Chaque compagnon frappe une fois') },
    infini('ombreSF', 'Légion éternelle', 'lien', 0.12, 'Dégâts des compagnons'),
  ] },
  { nom: 'Butin', coul: '#ffc65c', talents: [
    { id: 'butin', nom: 'Pillage', place: [1, 0], max: 10, pas: 0.3, cout: (r) => 1 + Math.floor(r / 2), effet: (r, t) => `Or gagné +${p(r * t.pas)}` },
    { id: 'rabais', nom: 'Marchandage', avant: 'butin', place: [0, 1], max: 5, pas: 0.06, cout: (r) => 2 + Math.floor(r / 2), effet: (r, t) => `Améliorations et forge : prix −${p(r * t.pas)}` },
    { id: 'primes', nom: 'Primes', avant: 'butin', place: [1, 1], max: 5, pas: 0.25, cout: (r) => 2 + r, effet: (r, t) => `Or des chefs et des gardiens +${p(r * t.pas)}` },
    { id: 'traque', nom: 'Traque', avant: 'butin', place: [2, 1], max: 7, pas: 1, cout: (r) => 3 + r, effet: (r) => `${8 - r} monstre${r < 7 ? 's' : ''} avant le boss d’un portail` },
    { id: 'flair', nom: 'Flair', avant: 'rabais', place: [0, 2], max: 5, pas: 0.01, cout: (r) => 2 + r, effet: (r, t) => `${p(0.03 + r * t.pas)} de chance de trouver une arme sur un monstre` },
    { id: 'dormeur', nom: 'Dormeur', avant: 'primes', place: [1, 2], max: 5, pas: 0.06, cout: (r) => 2 + r, effet: (r, t) => `Gains pendant ton absence : ${p(0.7 + r * t.pas)} du rythme normal` },
    { id: 'heritage', nom: 'Héritage', avant: 'traque', place: [2, 2], max: 1, pas: 1, cout: () => 7, effet: (r) => (r ? 'Tu gardes ton arme équipée à chaque Éveil' : 'Tu repars avec le couteau rouillé') },
    infini('orSF', 'Trésor sans fond', 'dormeur', 0.15, 'Or gagné'),
  ] },
  { nom: 'Survie', coul: '#55d98a', talents: [
    { id: 'cuir', nom: 'Cuir épais', place: [1, 0], max: 10, pas: 0.2, cout: (r) => 1 + Math.floor(r / 2), effet: (r, t) => `Vie +${p(r * t.pas)}` },
    { id: 'garde', nom: 'Garde haute', avant: 'cuir', place: [0, 1], max: 5, pas: 0.05, cout: (r) => 2 + r, effet: (r, t) => `Dégâts reçus −${p(r * t.pas)}` },
    { id: 'seve', nom: 'Sève', avant: 'cuir', place: [1, 1], max: 5, pas: 0.05, cout: (r) => 2 + r, effet: (r, t) => `Chaque monstre vaincu te rend ${p(0.15 + r * t.pas)} de ta vie` },
    { id: 'souffle', nom: 'Second souffle', avant: 'cuir', place: [2, 1], max: 1, pas: 0.5, cout: () => 6, effet: (r, t) => (r ? `Une fois par portail, tu te relèves avec ${p(t.pas)} de ta vie` : 'Tomber, c’est se replier') },
    { id: 'epines', nom: 'Épines', avant: 'garde', place: [0, 2], max: 5, pas: 0.3, cout: (r) => 3 + r, effet: (r, t) => `Quand on te touche, tu renvoies ${p(r * t.pas)} de ton attaque` },
    { id: 'sangfroid', nom: 'Sang-froid', avant: 'seve', place: [1, 2], max: 3, pas: 0.2, cout: (r) => 3 + r, effet: (r, t) => `Pièges des gardiens : dégâts −${p(r * t.pas)}` },
    { id: 'revanche', nom: 'Revanche', avant: 'souffle', place: [2, 2], max: 4, pas: 2, cout: (r) => 2 + r, effet: (r, t) => `Après une défaite, ${12 - r * t.pas} monstres avant de revoir le chef` },
    infini('vieSF', 'Cœur éternel', 'sangfroid', 0.1, 'Vie'),
  ] },
  { nom: 'Éveil', coul: '#5fe3ff', talents: [
    { id: 'moisson', nom: 'Moisson', place: [1, 0], max: 10, pas: 0.05, cout: (r) => 2 + r, effet: (r, t) => `Éclats gagnés à chaque Éveil +${p(r * t.pas)}` },
    { id: 'elan', nom: 'Élan', avant: 'moisson', place: [0, 1], max: 5, pas: 8, cout: (r) => 2 + r, effet: (r, t) => `Tu repars avec ${r * t.pas} niveaux de Force et de Vitalité` },
    { id: 'savoir', nom: 'Savoir ancien', avant: 'moisson', place: [1, 1], max: 5, pas: 0.25, cout: (r) => 2 + r, effet: (r, t) => `XP du héros +${p(r * t.pas)}` },
    { id: 'sillage', nom: 'Sillage', avant: 'moisson', place: [2, 1], max: 5, pas: 0.1, cout: (r) => 2 + r, effet: (r, t) => `À l’Éveil, tu gardes ${p(r * t.pas)} de ton essence` },
    { id: 'grimpeur', nom: 'Grimpeur', avant: 'elan', place: [0, 2], max: 5, pas: 3, cout: (r) => 3 + r, effet: (r, t) => `La Tour : ${r * t.pas} secondes de plus par étage` },
    { id: 'corrupteur', nom: 'Chercheur d’or', avant: 'savoir', place: [1, 2], max: 4, pas: 0.05, cout: (r) => 3 + r, effet: (r, t) => `Lignées d’or dans les Cauchemars : +${p(r * t.pas)} de chance` },
    { id: 'etoile', nom: 'Bonne étoile', avant: 'sillage', place: [2, 2], max: 3, pas: 1, cout: (r) => 3 + 2 * r, effet: (r) => `Libérer un monstre rapporte ${r} essence${r > 1 ? 's' : ''} de plus` },
    infini('destinSF', 'Destin', 'corrupteur', 0.06, 'Attaque, vie et or'),
  ] },
];
export const TALENTS = Object.fromEntries(VOIES.flatMap((v, voie) => v.talents.map((t) => [t.id, Object.assign(t, { avant: t.avant ?? null, coul: v.coul, voie })])));

// Éléments : un par monde. Chaque monde craint un élément : bonus pour ces ombres, jamais de malus.
export const ELEMENTS = {
  bete: { nom: 'Bête', coul: '#c9d4e6' }, toile: { nom: 'Toile', coul: '#ff8fd0' }, givre: { nom: 'Givre', coul: '#7fe3ff' },
  acier: { nom: 'Acier', coul: '#b4b9d8' }, feu: { nom: 'Feu', coul: '#ff7a3a' }, vide: { nom: 'Vide', coul: '#a58cff' },
};
[['bete', 'givre'], ['toile', 'bete'], ['givre', 'feu'], ['acier', 'toile'], ['feu', 'vide'], ['vide', 'acier']].forEach(([el, faible], i) => {
  Object.assign(MONDES[i], { el, faible });
  for (const id of [...MONDES[i].monstres, MONDES[i].boss]) ESP[id].el = el;
});

// Duos : bonus quand les deux ombres sont sorties ensemble.
export const DUOS = [
  { nom: 'La meute', ids: ['loup', 'croc'], don: ['vitesse', 0.1] },
  { nom: 'Le nid', ids: ['tisseuse', 'reine'], don: ['crit', 0.06] },
  { nom: 'Grand hiver', ids: ['blanc', 'colosse'], don: ['vie', 0.25] },
  { nom: 'Garde royale', ids: ['garde', 'rouge'], don: ['attaque', 0.15] },
  { nom: 'Le brasier', ids: ['cendre', 'seigneur'], don: ['attaque', 0.15] },
  { nom: 'Sang de dragon', ids: ['ver', 'neant'], don: ['ombre', 0.2] },
  { nom: 'Les voleurs', ids: ['gobelin', 'pilleur'], don: ['or', 0.3] },
  { nom: 'Voix des morts', ids: ['plainte', 'veilleur'], don: ['crit', 0.05] },
];

// Piège de chaque gardien. seuils : part de vie qui le déclenche ; periode : toutes les n secondes. tapes : pour s'en sortir plus tôt.
export const PIEGES = {
  croc: { k: 'meute', nom: 'La meute', aide: 'Tape pour chasser les loups', seuils: [0.66, 0.33], duree: 9, tapes: 6 },
  reine: { k: 'cocon', nom: 'Cocon', aide: 'Tape pour délivrer ton compagnon', periode: 9, duree: 7, tapes: 5 },
  colosse: { k: 'glace', nom: 'Armure de glace', aide: 'Brise-la avec la Technique', seuils: [0.7, 0.35], duree: 9 },
  rouge: { k: 'duel', nom: 'Duel', aide: 'Toi seul : tes coups font ×1,5', seuils: [0.6], duree: 8 },
  seigneur: { k: 'explosion', nom: 'Explosion', aide: 'Tape ou lance la Technique pour l’arrêter', periode: 11, duree: 4.5, tapes: 8 },
  creux: { k: 'sceau', nom: 'Sceau du vide', aide: 'Tape pour garder ton pouvoir', seuils: [0.7, 0.35], duree: 6, tapes: 10 }, // le maître du donjon
  neant: { k: 'vol', nom: 'Compagnon volé', aide: 'Tape pour la reprendre', seuils: [0.6, 0.25], duree: 8, tapes: 6 },
};

// Rencontres : hors de la liste des ombres, elles ne se capturent pas.
ESP.mimique = { id: 'mimique', nom: 'Mimique', corps: 'coffre', p: ['#824a56', '#54303f', '#2c1828', '#dca03a'], oeil: '#ff4a3d' };
ESP.creux = { id: 'creux', nom: 'Le Roi creux', corps: 'spectre', boss: 1, p: ['#e8dcc0', '#7d6a4a', '#2a2018', '#8dffb0'], oeil: '#8dffb0' };
// Les ombres mythiques : hors de l'album et des tirages, chacune garde un portail et se gagne une seule fois, en la battant.
// att : une dizaine de fois celle d'un gardien ; pouvoir : [nom, ce qu'il fait], ses chiffres sont dans TUNING.mythe.
const dieu = (id, mythe, nom, titre, oeil, el, don, reste) => { ESP[id] = { id, mythe, nom, titre, corps: 'ange', boss: 1, rar: 3, p: ['#ece6f4', '#2a2358', '#100c28', '#f2b233'], oeil, el, don, att: 3, vit: 0.95, crit: 0.12, ...reste }; };
dieu('seraphin', 200, 'Le Séraphin', 'Celui qui a éteint l’aube', '#ffd98a', 'acier', ['vitesse', 0.3], { serment: ['« Mes ailes n’obéissaient qu’au vent.', 'Elles t’obéiront. »'], vit: 2.4, attaque: 'vent', pouvoir: ['Lames de vent', 'Frappe de loin, plus de deux fois plus vite que les autres dieux'] });
dieu('sylve', 300, 'La Sylve', 'Celle dont les racines tiennent le monde', '#7dffa0', 'bete', ['vie', 0.8], { serment: ['« Mes racines tiennent le monde.', 'Elles te tiendront debout. »'], attaque: 'ronces', pouvoir: ['Rempart', 'Tu reçois quatre fois moins de dégâts'] });
dieu('abysse', 400, 'Le Roi des abysses', 'Celui que toutes les mers écoutent', '#7df6ff', 'givre', ['or', 0.8], { serment: ['« Toutes les mers m’écoutent.', 'Moi, je t’écoute. »'], attaque: 'serpent', pouvoir: ['Raz-de-marée', 'Sa vague touche tous les ennemis : ils arrivent avec la moitié de leur vie'] });
dieu('brasier', 500, 'Le Brasier', 'Celui qui a allumé les volcans', '#ff8a2a', 'feu', ['attaque', 0.6], { serment: ['« Personne ne m’avait éteint.', 'Ordonne, et je brûle. »'], attaque: 'sabres', pouvoir: ['Brûlure', 'Ses coups brûlent, et font encore deux fois leurs dégâts'] });
dieu('faucheuse', 600, 'La Faucheuse', 'Celle qui vient à la fin', '#d07bff', 'vide', ['crit', 0.2], { serment: ['« Je viens pour tout le monde.', 'Pour toi, j’attendrai. »'], attaque: 'faux', pouvoir: ['Fauche', 'Achève tout ennemi qui n’a plus qu’un quart de sa vie'] });
dieu('aurore', 700, 'L’Aurore', 'Celle qui rallume le jour', '#fff0a0', 'toile', ['ombre', 1], { serment: ['« Je rallume le jour.', 'Désormais, c’est toi qui le commandes. »'], attaque: 'lumiere', pouvoir: ['Lumière', 'Tous tes compagnons frappent trois fois plus fort, et ta vie remonte'] });
export const MYTHES = ['seraphin', 'sylve', 'abysse', 'brasier', 'faucheuse', 'aurore'];
/** Le monde où vit une ombre ; pour un dieu, celui de son portail. */
export const mondeDe = (id) => (ESP[id].mythe ? MONDES[Math.floor((ESP[id].mythe - 1) / 5) % MONDES.length] : MONDES.find((m) => m.boss === id || m.monstres.includes(id)));
/** Les six dieux ensemble. */
export const PANTHEON = { nom: 'Le Panthéon', effet: 'Les six dieux ensemble : attaque, vie et or ×20' };
Object.assign(PIEGES, {
  seraphin: { k: 'explosion', nom: 'Tempête', aide: 'Tape ou lance la Technique pour l’arrêter', periode: 11, duree: 4.5, tapes: 8 },
  sylve: { k: 'cocon', nom: 'Racines', aide: 'Tape pour délivrer ton compagnon', periode: 9, duree: 7, tapes: 6 },
  abysse: { k: 'glace', nom: 'Mur d’eau', aide: 'Brise-le avec la Technique', seuils: [0.7, 0.35], duree: 9 },
  brasier: { k: 'explosion', nom: 'Éruption', aide: 'Tape ou lance la Technique pour l’arrêter', periode: 9, duree: 4.5, tapes: 9 },
  faucheuse: { k: 'vol', nom: 'Dernier souffle', aide: 'Tape pour la reprendre', seuils: [0.7, 0.4], duree: 8, tapes: 7 },
  aurore: { k: 'duel', nom: 'Jugement', aide: 'Toi seul : tes coups font ×1,5', seuils: [0.6, 0.3], duree: 7 },
});
ESP.rival = { id: 'rival', nom: 'Le Rival', corps: 'rival', p: ['#d9dcec', '#8a2036', '#3d0d1a', '#ff5a6e'], oeil: '#ff4a5e' };

// Expéditions : dons = les bonus d'ombre qui y sont à l'aise (×1,5).
export const LIEUX = [
  { nom: 'La mine d’or', image: 'mine', gain: 'or', but: 'De l’or, comme si tu combattais à deux endroits', dons: ['or', 'vitesse'], coul: '#ffc65c' },
  { nom: 'Le sanctuaire', image: 'sanctuaire', gain: 'benir', but: 'Une bénédiction pour tous tes compagnons', dons: ['crit', 'ombre'], coul: '#5fe3ff' },
  { nom: 'Le champ des morts', image: 'morts', gain: 'ames', but: 'Ils rattrapent ton équipe et ramènent un lien', dons: ['attaque', 'vie'], coul: '#2fd6c4' },
  // Deuxième page, pour les ombres qui restent au repos quand les dieux prennent leur place
  { nom: 'La faille', image: 'faille', gain: 'eclats', but: 'Des éclats, sans faire d’Éveil', dons: ['ombre', 'crit'], coul: '#ff8aa4' },
  { nom: 'La forge perdue', image: 'forge', gain: 'etoiles', but: 'Des étoiles pour ton arme', dons: ['attaque', 'vitesse'], coul: '#ff9a4d' },
  { nom: 'Le temple', image: 'temple', gain: 'dieux', but: 'Des niveaux pour tous tes dieux', dons: ['vie', 'or'], coul: '#ffd24a' },
];
export const DUREES = [0.25, 1, 4]; // heures

// Cauchemars : après le portail 30, chaque tour des six mondes a sa malédiction.
export const MALEDICTIONS = [
  { k: 'nuit', nom: 'Nuit noire', aide: 'Tape pour éclairer, sinon tu rates', coul: '#ffe27a' },
  { k: 'jumeaux', nom: 'Gardiens jumeaux', aide: 'Un second boss suit le premier', coul: '#ff9ad8' },
  { k: 'sang', nom: 'Lune de sang', aide: 'Les monstres se soignent', coul: '#ff6a7e' },
  { k: 'tempete', nom: 'Tempête noire', aide: 'La foudre endort tes compagnons', coul: '#8fd8ff' },
  { k: 'ronces', nom: 'Ronces', aide: 'Tes critiques te blessent', coul: '#8dffb0' },
];

// Météo : elle dure un portail. els : ces ombres frappent plus fort. Rien n'affaiblit une équipe, donc jamais besoin d'en changer.
export const METEOS = [
  { k: 'orage', nom: 'Orage', aide: 'La foudre frappe les monstres', coul: '#8fd8ff', els: ['acier'] },
  { k: 'eclipse', nom: 'Éclipse', aide: 'Tes compagnons et les monstres enragent', coul: '#ffc27a', els: ['vide'] },
  { k: 'cendres', nom: 'Pluie de cendres', aide: 'Les monstres brûlent', coul: '#ff9a5e', els: ['feu'] },
  { k: 'aurore', nom: 'Aurore', aide: 'XP des compagnons ×2', coul: '#7dffce', els: ['givre'] },
  { k: 'brouillard', nom: 'Brouillard', aide: 'Monstres coriaces, or ×2', coul: '#d5deef', els: ['bete', 'toile'] },
];

// La Tour : une règle par étage. vie : compense la règle pour garder un défi du même ordre.
export const REGLES_TOUR = [
  { k: 'silence', nom: 'Silence', aide: 'Pas de Technique', vie: 1 },
  { k: 'duo', nom: 'Petit comité', aide: 'Seuls tes 2 premiers compagnons combattent', vie: 0.5 },
  { k: 'doigt', nom: 'À la main', aide: 'Tape : tes touches font ×5, le reste moitié moins', vie: 0.8 },
  { k: 'chrono', nom: 'Sablier', aide: 'Deux fois moins de temps', vie: 0.6 },
  { k: 'critique', nom: 'Tout ou rien', aide: 'Seuls les coups critiques blessent vraiment', vie: 0.45 },
  { k: 'seul', nom: 'Face à face', aide: 'Toi seul, sans tes compagnons', vie: 0.35 },
  { k: 'verre', nom: 'Peau de verre', aide: 'Tu reçois deux fois plus de dégâts', vie: 0.8 },
  { k: 'ombres', nom: 'Marionnettiste', aide: 'Seuls tes compagnons blessent l’ennemi', vie: 0.6 },
  { k: 'soin', nom: 'Sève', aide: 'L’ennemi se soigne sans arrêt', vie: 0.75 },
];

// Reliques : une tous les 10 étages, gardées pour toujours. don : [stat, bonus].
export const RELIQUES = [
  { nom: 'Anneau du veilleur', don: { attaque: 0.15 }, effet: 'Attaque +15\u00a0%', coul: '#ffd257' },
  { nom: 'Cœur de pierre', don: { vie: 0.2 }, effet: 'Vie +20\u00a0%', coul: '#8fd6a0' },
  { nom: 'Bourse sans fond', don: { or: 0.25 }, effet: 'Or +25\u00a0%', coul: '#ffb04a' },
  { nom: 'Masque de la meute', don: { ombre: 0.2 }, effet: 'Dégâts des compagnons +20\u00a0%', coul: '#2fd6c4' },
  { nom: 'Œil du faucon', don: { critique: 0.3 }, effet: 'Dégâts critiques +0,3', coul: '#ff5a6e' },
  { nom: 'Sablier fêlé', don: { charge: 0.25 }, effet: 'Technique 25\u00a0% plus rapide', coul: '#7fe3ff' },
  { nom: 'Lanterne des liens', don: { xp: 0.4 }, effet: 'XP des compagnons +40\u00a0%', coul: '#c9f0ff' },
  { nom: 'Griffe du dragon', don: { attaque: 0.3 }, effet: 'Attaque +30\u00a0%', coul: '#ff7a3a' },
  { nom: 'Sceau royal', don: { ombre: 0.4 }, effet: 'Dégâts des compagnons +40\u00a0%', coul: '#8f7bff' },
  { nom: 'Couronne brisée', don: { attaque: 0.5, vie: 0.5, or: 0.5 }, effet: 'Attaque, vie et or +50\u00a0%', coul: '#fff0b8' },
];
const ROMAINS = ['', ' II', ' III', ' IV', ' V'];
/** Relique numéro i (0 : étage 10). Après la dixième, la série recommence et s'ajoute à la première. */
export const relique = (i) => ({ ...RELIQUES[i % 10], nom: RELIQUES[i % 10].nom + (ROMAINS[Math.floor(i / 10)] ?? '') });
// Grâces : une tous les 50 étages, au grand gardien. don : [stat, multiplicateur]; celle du temps est lue dans M.vite().
export const GRACES = [
  { nom: 'Grâce du guerrier', don: { attaque: 1.3 }, effet: 'Attaque ×1,3' },
  { nom: 'Grâce de la meute', don: { ombre: 1.4 }, effet: 'Dégâts des compagnons ×1,4' },
  { nom: 'Grâce du temps', don: {}, effet: 'Vitesse ×4 au lieu de ×3' },
  { nom: 'Grâce du dragon', don: { attaque: 1.5 }, effet: 'Attaque ×1,5' },
  { nom: 'Grâce des liens', don: { xp: 2 }, effet: 'XP des compagnons ×2' },
  { nom: 'Grâce du géant', don: { vie: 2 }, effet: 'Vie ×2' },
  { nom: 'Grâce du trésor', don: { or: 2 }, effet: 'Or ×2' },
  { nom: 'Grâce de la nuit', don: { ombre: 2 }, effet: 'Dégâts des compagnons ×2' },
  { nom: 'Grâce des dieux', don: { attaque: 2 }, effet: 'Attaque ×2' },
  { nom: 'Couronne du sommet', don: { attaque: 2, vie: 2, or: 2, ombre: 2 }, effet: 'Attaque, vie, or et compagnons ×2' },
];
