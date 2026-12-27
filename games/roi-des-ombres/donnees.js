// Contenu du jeu : rangs, armes, tenues, monstres, mondes. Aucune logique ici.
export const RANGS = ['E', 'D', 'C', 'B', 'A', 'S', 'SS', '✦'];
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
  { id: 'braise', nom: 'Katana de braise', rang: 5, forme: 'katana', c1: '#ff4b52', c2: '#ffe3c9', c3: '#3a0d1a', lueur: '#ff4f5e' },
  { id: 'tyran', nom: 'Croc du tyran', rang: 5, forme: 'epee', c1: '#d12a4e', c2: '#ffd4dc', c3: '#2a0813', lueur: '#ff4f7b' },
  { id: 'eclipse', nom: 'Éclipse', rang: 6, forme: 'faux', c1: '#2a1840', c2: '#ffc768', c3: '#140a22', lueur: '#ffb03a' },
  { id: 'nuits', nom: 'Les Mille nuits', rang: 6, forme: 'double', c1: '#33205c', c2: '#ffd68a', c3: '#120a22', lueur: '#c58bff' },
  { id: 'aube', nom: 'Lance de l’aube', rang: 7, forme: 'lance', c1: '#ffe9a8', c2: '#ffffff', c3: '#b98a34', lueur: '#fff0b0' },
  { id: 'dernier', nom: 'Dernier soleil', rang: 7, forme: 'epee', c1: '#ffdf8a', c2: '#ffffff', c3: '#8a5a1c', lueur: '#ffe39a' },
];

// Une tenue par rang d'arme. Elle se débloque avec la première arme de ce rang.
// tissu : o clair, s ombre, l liseré. coiffe : court, long, pique, queue.
export const TENUES = [
  { nom: 'Sans-grade', coiffe: 'court', cheveux: ['#2a2733', '#17151f', '#4b465c'], yeux: '#8a6b52', peau: ['#f3cdb0', '#d9a486'], haut: ['#77808f', '#555d6c', '#9aa3b2'], bas: ['#39465f', '#28324a'], bottes: '#d8dbe2', style: 'sweat', bonus: 'Un début à tout' },
  { nom: 'Éclaireur', coiffe: 'court', cheveux: ['#23273a', '#141726', '#4a567a'], yeux: '#5fc48a', peau: ['#f3cdb0', '#d9a486'], haut: ['#3f6b57', '#29483b', '#7fd1a4'], bas: ['#2b3040', '#1d212e'], bottes: '#4a3b34', style: 'veste', echarpe: ['#c9d8c2', '#93a58f'], bonus: 'Or +10 %' },
  { nom: 'Lame de brume', coiffe: 'queue', cheveux: ['#1d2740', '#101728', '#4f7fc0'], yeux: '#4fc3ff', peau: ['#f4d2b8', '#d8a68c'], haut: ['#22385c', '#15243f', '#58b8ff'], bas: ['#1b2338', '#111727'], bottes: '#10172a', style: 'manteau', long: 0.62, doublure: '#2f6fae', bonus: 'Critique +5 %' },
  { nom: 'Loup de givre', coiffe: 'pique', cheveux: ['#cdd9f2', '#8f9fcb', '#ffffff'], yeux: '#6f9bff', peau: ['#f6dccb', '#d5aaa0'], haut: ['#2a3170', '#1a1f4b', '#9fb8ff'], bas: ['#1b1f42', '#11142d'], bottes: '#d7e2ff', style: 'manteau', long: 0.8, doublure: '#7a92f0', fourrure: ['#eef3ff', '#b4c2ea'], bonus: 'Vie +20 %' },
  { nom: 'Chasseur nocturne', coiffe: 'pique', cheveux: ['#2b2340', '#171226', '#8d63e0'], yeux: '#b46bff', peau: ['#f2d0bb', '#cfa08f'], haut: ['#332a4d', '#1c162c', '#a263ff'], bas: ['#282239', '#171322'], bottes: '#1f192e', style: 'manteau', long: 1, doublure: '#6a2fd0', epaule: ['#4a3a70', '#8d5af0'], aura: '#8b4dff', bonus: 'Attaque +20 %' },
  { nom: 'Duelliste écarlate', coiffe: 'long', cheveux: ['#e8e6ee', '#aaa5bd', '#ffffff'], yeux: '#ff3f5f', peau: ['#f7dccd', '#d6a79c'], haut: ['#a31432', '#650a20', '#ffb0a0'], bas: ['#33222c', '#20151b'], bottes: '#2c1a22', style: 'manteau', long: 1.05, doublure: '#2a0b16', epaule: ['#3a1420', '#ffb25e'], echarpe: ['#1f1319', '#120a0e'], aura: '#ff3f5f', bonus: 'Attaque +35 %' },
  { nom: 'Général des ombres', coiffe: 'long', cheveux: ['#2e2150', '#1a1230', '#a070ff'], yeux: '#c78bff', peau: ['#f0d2c4', '#c99c96'], haut: ['#2f2358', '#191232', '#ffbf55'], bas: ['#251c42', '#151028'], bottes: '#1d1638', style: 'armure', long: 1.1, doublure: '#4d1fb0', epaule: ['#3d2d74', '#ffbf55'], couronne: '#ffbf55', cape: ['#2c1266', '#150830', '#9a5cff'], aura: '#9a5cff', bonus: 'Ombres +60 %' },
  { nom: 'Roi des ombres', coiffe: 'long', cheveux: ['#fff2cf', '#dcb878', '#ffffff'], yeux: '#ffc23d', peau: ['#fbe3d3', '#dcb0a0'], haut: ['#f3efe6', '#b9b3c4', '#ffc85a'], bas: ['#e4deea', '#a9a2bd'], bottes: '#ffd57a', style: 'armure', long: 1.1, doublure: '#e2a63c', epaule: ['#ffffff', '#ffc85a'], couronne: '#ffd977', cape: ['#ffffff', '#c9bfe0', '#ffd977'], ailes: '#ffe9ad', aura: '#ffdf8a', bonus: 'Presque tout +50 %' },
];

// Raretés : 6 rares (mondes 1 à 3), 6 épiques (mondes 4 à 6), 6 légendaires (les gardiens).
export const RARETES = [{ nom: 'Rare', coul: '#4f9dff' }, { nom: 'Épique', coul: '#b45cff' }, { nom: 'Légendaire', coul: '#ff5a1c' }];

// corps : dessin utilisé. p : [clair, base, ombre, détail]. don : bonus donné par l'ombre.
// Stats de l'ombre : att (part de l'attaque du héros), vit (coups par seconde), crit (chance).
export const ESPECES = [
  { id: 'gobelin', nom: 'Gobelin du tunnel', corps: 'gobelin', p: ['#9fcf7a', '#6c9c52', '#3f6338', '#7a4c34'], oeil: '#ffe14d', don: ['or', 0.1], att: 0.07, vit: 1.4, crit: 0.05 },
  { id: 'loup', nom: 'Loup de fer', corps: 'loup', p: ['#a9b6cc', '#6d7b95', '#434e66', '#cfd8e6'], oeil: '#ff5a4d', don: ['vitesse', 0.05], att: 0.06, vit: 1.8, crit: 0.1 },
  { id: 'croc', nom: 'Vieux Croc', corps: 'loup', boss: 1, p: ['#d5dcec', '#8b96b5', '#4a5273', '#ff6d5a'], oeil: '#ff3d3d', don: ['vitesse', 0.12], att: 0.12, vit: 1.7, crit: 0.15 },
  { id: 'tisseuse', nom: 'Tisseuse', corps: 'araignee', p: ['#b886d8', '#7b4aa3', '#472765', '#ff9ad0'], oeil: '#ff6bd0', don: ['crit', 0.03], att: 0.08, vit: 1.1, crit: 0.25 },
  { id: 'pilleur', nom: 'Pilleur des bois', corps: 'gobelin', p: ['#d59ac0', '#a35f8d', '#653459', '#3f5b46'], oeil: '#baff6b', don: ['or', 0.15], att: 0.08, vit: 1.3, crit: 0.08 },
  { id: 'reine', nom: 'Reine des fils', corps: 'araignee', boss: 1, p: ['#ff9ac7', '#b0386f', '#5c1540', '#ffe0a0'], oeil: '#ffd84d', don: ['crit', 0.08], att: 0.17, vit: 1.1, crit: 0.3 },
  { id: 'blanc', nom: 'Loup des neiges', corps: 'loup', p: ['#ffffff', '#cfe0f5', '#8aa6cf', '#7fd0ff'], oeil: '#3fb4ff', don: ['vitesse', 0.07], att: 0.07, vit: 1.8, crit: 0.12 },
  { id: 'plainte', nom: 'Plainte gelée', corps: 'spectre', p: ['#d8f4ff', '#7fbfe0', '#3b6c9c', '#ffffff'], oeil: '#ffffff', don: ['crit', 0.04], att: 0.12, vit: 0.8, crit: 0.15 },
  { id: 'colosse', nom: 'Colosse de givre', corps: 'golem', boss: 1, p: ['#d9f1ff', '#7fb1dd', '#3f6699', '#6ff0ff'], oeil: '#6ff0ff', don: ['vie', 0.35], att: 0.42, vit: 0.5, crit: 0.05 },
  { id: 'garde', nom: 'Garde creux', corps: 'chevalier', p: ['#a7a9bd', '#686a85', '#3b3c55', '#a63a4a'], oeil: '#ff5d6c', don: ['vie', 0.12], att: 0.12, vit: 0.9, crit: 0.05 },
  { id: 'veilleur', nom: 'Veilleur blême', corps: 'spectre', p: ['#e9d8ff', '#9d7fd0', '#56408a', '#ffd98a'], oeil: '#ffd98a', don: ['ombre', 0.1], att: 0.11, vit: 0.9, crit: 0.18 },
  { id: 'rouge', nom: 'Le Chevalier rouge', corps: 'chevalier', boss: 1, p: ['#ff8a78', '#c22a3c', '#6a0f26', '#ffcf6b'], oeil: '#ffe07a', don: ['attaque', 0.25], att: 0.24, vit: 0.95, crit: 0.12 },
  { id: 'scorie', nom: 'Golem de scorie', corps: 'golem', p: ['#8d7a78', '#574848', '#2f2529', '#ff8a2b'], oeil: '#ffb52b', don: ['vie', 0.15], att: 0.24, vit: 0.5, crit: 0.03 },
  { id: 'cendre', nom: 'Démon de cendre', corps: 'demon', p: ['#e8785a', '#a83a34', '#5a1a26', '#ffcf5a'], oeil: '#ffe14d', don: ['attaque', 0.1], att: 0.13, vit: 1.0, crit: 0.1 },
  { id: 'seigneur', nom: 'Seigneur du brasier', corps: 'demon', boss: 1, p: ['#ff9a4d', '#c8301f', '#5f0d1c', '#ffe27a'], oeil: '#fff2a0', don: ['attaque', 0.3], att: 0.27, vit: 0.95, crit: 0.12 },
  { id: 'vide', nom: 'Rôdeur du vide', corps: 'demon', p: ['#8f8cff', '#4b43b8', '#241d66', '#6ffff0'], oeil: '#6ffff0', don: ['ombre', 0.15], att: 0.11, vit: 1.3, crit: 0.15 },
  { id: 'ver', nom: 'Jeune dragon', corps: 'dragon', p: ['#8fe0e8', '#3a8fae', '#1c4a6e', '#ffd36b'], oeil: '#ffe14d', don: ['attaque', 0.12], att: 0.22, vit: 0.7, crit: 0.08 },
  { id: 'neant', nom: 'Dragon du néant', corps: 'dragon', boss: 1, p: ['#d58cff', '#6a2fb8', '#2c1060', '#ff7ae0'], oeil: '#ff9af0', don: ['ombre', 0.5], att: 0.45, vit: 0.65, crit: 0.15 },
];
const EPIQUES = ['garde', 'veilleur', 'scorie', 'cendre', 'vide', 'ver'];
for (const e of ESPECES) e.rar = e.boss ? 2 : EPIQUES.includes(e.id) ? 1 : 0;
export const ESP = Object.fromEntries(ESPECES.map((e) => [e.id, e]));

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
export const VOIES = [
  { nom: 'Voie de la lame', coul: '#ff4f6d', talents: [
    { id: 'lame', nom: 'Tranchant', max: 10, pas: 0.2, cout: (r) => 1 + Math.floor(r / 2), effet: (r, t) => `Attaque +${p(r * t.pas)}` },
    { id: 'precision', nom: 'Précision', max: 5, pas: 0.2, cout: (r) => 2 + Math.floor(r / 2), effet: (r, t) => `Coups critiques ×${(2.4 + r * t.pas).toFixed(1).replace('.', ',')}, pour toi et tes ombres` },
    { id: 'charge', nom: 'Concentration', max: 3, pas: 0.25, cout: (r) => 2 + r, effet: (r, t) => `La Technique charge ${p(r * t.pas)} plus vite` },
    { id: 'souffle', nom: 'Second souffle', max: 1, pas: 0.5, cout: () => 6, effet: (r, t) => (r ? `Une fois par portail, tu te relèves avec ${p(t.pas)} de ta vie` : 'Tomber, c’est se replier') },
  ] },
  { nom: 'Voie des ombres', coul: '#a56bff', talents: [
    { id: 'serment', nom: 'Serment', max: 10, pas: 0.25, cout: (r) => 1 + Math.floor(r / 2), effet: (r, t) => `Dégâts des ombres +${p(r * t.pas)}` },
    { id: 'memoire', nom: 'Mémoire', max: 5, pas: 0.3, cout: (r) => 2 + Math.floor(r / 2), effet: (r, t) => `XP des ombres +${p(r * t.pas)}` },
    { id: 'cour', nom: 'La cour', max: 2, pas: 1, cout: (r) => 4 + r * 3, effet: (r) => (r ? `${r} place${r > 1 ? 's' : ''} d’ombre en plus, dès le départ (6\u00a0au\u00a0plus)` : 'Une place d’ombre au départ') },
    { id: 'jumelle', nom: 'Ombre jumelle', max: 1, pas: 1, cout: () => 8, effet: (r) => (r ? 'La première ombre de l’équipe frappe deux fois' : 'Chaque ombre frappe une fois') },
  ] },
  { nom: 'Voie du butin', coul: '#ffc65c', talents: [
    { id: 'butin', nom: 'Pillage', max: 10, pas: 0.3, cout: (r) => 1 + Math.floor(r / 2), effet: (r, t) => `Or gagné +${p(r * t.pas)}` },
    { id: 'rabais', nom: 'Marchandage', max: 5, pas: 0.06, cout: (r) => 2 + Math.floor(r / 2), effet: (r, t) => `Améliorations et forge : prix −${p(r * t.pas)}` },
    { id: 'traque', nom: 'Traque', max: 3, pas: 1, cout: (r) => 3 + r, effet: (r) => `${8 - r} monstres avant le boss d’un portail` },
    { id: 'heritage', nom: 'Héritage', max: 1, pas: 1, cout: () => 7, effet: (r) => (r ? 'Tu gardes ton arme équipée à chaque Éveil' : 'Tu repars avec le couteau rouillé') },
  ] },
];
export const TALENTS = Object.fromEntries(VOIES.flatMap((v) => v.talents.map((t, i) => [t.id, Object.assign(t, { avant: v.talents[i - 1]?.id ?? null, coul: v.coul })])));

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
  reine: { k: 'cocon', nom: 'Cocon', aide: 'Tape pour libérer ton ombre', periode: 9, duree: 7, tapes: 5 },
  colosse: { k: 'glace', nom: 'Armure de glace', aide: 'Brise-la avec la Technique', seuils: [0.7, 0.35], duree: 9 },
  rouge: { k: 'duel', nom: 'Duel', aide: 'Toi seul : tes coups font ×1,5', seuils: [0.6], duree: 8 },
  seigneur: { k: 'explosion', nom: 'Explosion', aide: 'Tape ou lance la Technique pour l’arrêter', periode: 11, duree: 4.5, tapes: 8 },
  neant: { k: 'vol', nom: 'Ombre volée', aide: 'Tape pour la reprendre', seuils: [0.6, 0.25], duree: 8, tapes: 6 },
};

// Rencontres : hors de la liste des ombres, elles ne se capturent pas.
ESP.mimique = { id: 'mimique', nom: 'Mimique', corps: 'coffre', p: ['#d99a4e', '#8f5a2c', '#4f2d18', '#ffd257'], oeil: '#ff4a3d' };
ESP.rival = { id: 'rival', nom: 'Le Rival', corps: 'rival', p: ['#d9dcec', '#8a2036', '#3d0d1a', '#ff5a6e'], oeil: '#ff4a5e' };
ESP.marchand = { id: 'marchand', nom: 'Marchand des limbes', corps: 'spectre', p: ['#ffe2a0', '#b07a2c', '#5e3a16', '#8ff0ff'], oeil: '#fff3c0' };

// Expéditions : dons = les bonus d'ombre qui y sont à l'aise (×1,5).
export const LIEUX = [
  { nom: 'La mine d’or', gain: 'or', dons: ['or', 'vitesse'], coul: '#ffc65c' },
  { nom: 'Le sanctuaire', gain: 'essence', dons: ['crit', 'ombre'], coul: '#5fe3ff' },
  { nom: 'Le champ des morts', gain: 'ames', dons: ['attaque', 'vie'], coul: '#a56bff' },
];
export const DUREES = [1, 4, 8];

// Cauchemars : après le portail 30, chaque tour des six mondes a sa malédiction.
export const MALEDICTIONS = [
  { k: 'nuit', nom: 'Nuit noire', aide: 'Tape pour éclairer, sinon tu rates', coul: '#ffe27a' },
  { k: 'jumeaux', nom: 'Gardiens jumeaux', aide: 'Un second boss suit le premier', coul: '#ff9ad8' },
  { k: 'sang', nom: 'Lune de sang', aide: 'Les monstres se soignent', coul: '#ff6a7e' },
  { k: 'tempete', nom: 'Tempête noire', aide: 'La foudre endort tes ombres', coul: '#8fd8ff' },
  { k: 'ronces', nom: 'Ronces', aide: 'Tes critiques te blessent', coul: '#8dffb0' },
];

// Météo : elle dure un portail. els : ces ombres frappent plus fort. Rien n'affaiblit une équipe, donc jamais besoin d'en changer.
export const METEOS = [
  { k: 'orage', nom: 'Orage', aide: 'La foudre frappe les monstres', coul: '#8fd8ff', els: ['acier'] },
  { k: 'eclipse', nom: 'Éclipse', aide: 'Tes ombres et les monstres enragent', coul: '#ffc27a', els: ['vide'] },
  { k: 'cendres', nom: 'Pluie de cendres', aide: 'Les monstres brûlent', coul: '#ff9a5e', els: ['feu'] },
  { k: 'aurore', nom: 'Aurore', aide: 'XP des ombres ×2', coul: '#7dffce', els: ['givre'] },
  { k: 'brouillard', nom: 'Brouillard', aide: 'Monstres coriaces, or ×2', coul: '#d5deef', els: ['bete', 'toile'] },
];

// La Tour : une règle par étage. vie : compense la règle pour garder un défi du même ordre.
export const REGLES_TOUR = [
  { k: 'silence', nom: 'Silence', aide: 'Pas de Technique', vie: 1 },
  { k: 'duo', nom: 'Petit comité', aide: 'Seules tes 2 premières ombres combattent', vie: 0.5 },
  { k: 'doigt', nom: 'À la main', aide: 'Tape : tes touches font ×5, le reste moitié moins', vie: 0.8 },
  { k: 'chrono', nom: 'Sablier', aide: 'Deux fois moins de temps', vie: 0.6 },
  { k: 'critique', nom: 'Tout ou rien', aide: 'Seuls les coups critiques blessent vraiment', vie: 0.45 },
  { k: 'seul', nom: 'Face à face', aide: 'Toi seul, sans tes ombres', vie: 0.35 },
  { k: 'verre', nom: 'Peau de verre', aide: 'Tu reçois deux fois plus de dégâts', vie: 0.8 },
  { k: 'ombres', nom: 'Marionnettiste', aide: 'Seules tes ombres blessent l’ennemi', vie: 0.6 },
  { k: 'soin', nom: 'Sève', aide: 'L’ennemi se soigne sans arrêt', vie: 0.75 },
];

// Reliques : une tous les 10 étages, gardées pour toujours. don : [stat, bonus].
export const RELIQUES = [
  { nom: 'Anneau du veilleur', don: { attaque: 0.15 }, effet: 'Attaque +15\u00a0%', coul: '#ffd257' },
  { nom: 'Cœur de pierre', don: { vie: 0.2 }, effet: 'Vie +20\u00a0%', coul: '#8fd6a0' },
  { nom: 'Bourse sans fond', don: { or: 0.25 }, effet: 'Or +25\u00a0%', coul: '#ffb04a' },
  { nom: 'Masque des ombres', don: { ombre: 0.2 }, effet: 'Dégâts des ombres +20\u00a0%', coul: '#a56bff' },
  { nom: 'Œil du faucon', don: { critique: 0.3 }, effet: 'Dégâts critiques +0,3', coul: '#ff5a6e' },
  { nom: 'Sablier fêlé', don: { charge: 0.25 }, effet: 'Technique 25\u00a0% plus rapide', coul: '#7fe3ff' },
  { nom: 'Lanterne des âmes', don: { xp: 0.4 }, effet: 'XP des ombres +40\u00a0%', coul: '#c9f0ff' },
  { nom: 'Griffe du dragon', don: { attaque: 0.3 }, effet: 'Attaque +30\u00a0%', coul: '#ff7a3a' },
  { nom: 'Sceau royal', don: { ombre: 0.4 }, effet: 'Dégâts des ombres +40\u00a0%', coul: '#8f7bff' },
  { nom: 'Couronne brisée', don: { attaque: 0.5, vie: 0.5, or: 0.5 }, effet: 'Attaque, vie et or +50\u00a0%', coul: '#fff0b8' },
];
