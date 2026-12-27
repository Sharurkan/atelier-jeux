/**
 * Contrats partagés entre modules. Toute modification doit passer par l'orchestrateur.
 * Repère : X = est, Y = haut, Z = sud. Un bloc occupe [x, x+1) × [y, y+1) × [z, z+1).
 */
// ---------- Blocs ----------
export var BlockId;
(function (BlockId) {
  BlockId[(BlockId['Air'] = 0)] = 'Air';
  BlockId[(BlockId['Grass'] = 1)] = 'Grass';
  BlockId[(BlockId['Dirt'] = 2)] = 'Dirt';
  BlockId[(BlockId['Stone'] = 3)] = 'Stone';
  BlockId[(BlockId['Cobblestone'] = 4)] = 'Cobblestone';
  BlockId[(BlockId['Log'] = 5)] = 'Log';
  BlockId[(BlockId['Planks'] = 6)] = 'Planks';
  BlockId[(BlockId['Leaves'] = 7)] = 'Leaves';
  BlockId[(BlockId['Brick'] = 8)] = 'Brick';
  BlockId[(BlockId['Glass'] = 9)] = 'Glass';
  BlockId[(BlockId['Sand'] = 10)] = 'Sand';
  /** Bloc PLEIN de diamant (tuile Kenney recolorée, voir game/atlas.ts). Le minerai = DiamondOre. */
  BlockId[(BlockId['Diamond'] = 11)] = 'Diamond';
  /** Bloc PLEIN d'or (tuile Kenney recolorée, voir game/atlas.ts). Le minerai = GoldOre. */
  BlockId[(BlockId['Gold'] = 12)] = 'Gold';
  BlockId[(BlockId['WoolWhite'] = 13)] = 'WoolWhite';
  BlockId[(BlockId['WoolRed'] = 14)] = 'WoolRed';
  BlockId[(BlockId['WoolOrange'] = 15)] = 'WoolOrange';
  BlockId[(BlockId['WoolYellow'] = 16)] = 'WoolYellow';
  BlockId[(BlockId['WoolGreen'] = 17)] = 'WoolGreen';
  BlockId[(BlockId['WoolBlue'] = 18)] = 'WoolBlue';
  BlockId[(BlockId['WoolPurple'] = 19)] = 'WoolPurple';
  BlockId[(BlockId['WoolPink'] = 20)] = 'WoolPink';
  BlockId[(BlockId['WoolBlack'] = 21)] = 'WoolBlack';
  /** Socle indestructible au fond du monde (y = 0). Non présent dans la palette. */
  BlockId[(BlockId['Bedrock'] = 22)] = 'Bedrock';
  // Nouveaux blocs : TOUJOURS ajoutés à la fin (les numéros sont stockés dans les sauvegardes).
  /** Minerais du Voxel Pack (pierre avec éclats). */
  BlockId[(BlockId['DiamondOre'] = 23)] = 'DiamondOre';
  BlockId[(BlockId['GoldOre'] = 24)] = 'GoldOre';
  BlockId[(BlockId['EmeraldOre'] = 25)] = 'EmeraldOre';
  BlockId[(BlockId['RubyOre'] = 26)] = 'RubyOre';
  BlockId[(BlockId['CoalOre'] = 27)] = 'CoalOre';
  BlockId[(BlockId['IronOre'] = 28)] = 'IronOre';
  BlockId[(BlockId['SilverOre'] = 29)] = 'SilverOre';
  /** Bloc PLEIN d'émeraude (tuile Kenney recolorée, voir game/atlas.ts). Le minerai = EmeraldOre. */
  BlockId[(BlockId['EmeraldBlock'] = 30)] = 'EmeraldBlock';
  /**
   * Eau (id 31) : non solide (on la traverse en nageant), semi-transparente, posable et cassable.
   * Aucun écoulement : elle reste là où elle est posée / générée.
   */
  BlockId[(BlockId['Water'] = 31)] = 'Water';
  // ---------- Meubles et portes (style « Blocs ») : ids 32 à 51, AJOUTÉS À LA FIN ----------
  // Chaque case d'un meuble porte l'id du meuble ; son état (orientation, ouvert, case partie…)
  // est dans le tableau d'états parallèle du monde (voir engine/furniture.ts).
  BlockId[(BlockId['BedRed'] = 32)] = 'BedRed';
  BlockId[(BlockId['BedBlue'] = 33)] = 'BedBlue';
  BlockId[(BlockId['Wardrobe'] = 34)] = 'Wardrobe';
  BlockId[(BlockId['Table'] = 35)] = 'Table';
  BlockId[(BlockId['ChairRed'] = 36)] = 'ChairRed';
  BlockId[(BlockId['ChairYellow'] = 37)] = 'ChairYellow';
  BlockId[(BlockId['ChairGreen'] = 38)] = 'ChairGreen';
  BlockId[(BlockId['ChairBlue'] = 39)] = 'ChairBlue';
  BlockId[(BlockId['Bookshelf'] = 40)] = 'Bookshelf';
  BlockId[(BlockId['SofaRed'] = 41)] = 'SofaRed';
  BlockId[(BlockId['SofaBlue'] = 42)] = 'SofaBlue';
  BlockId[(BlockId['Lamp'] = 43)] = 'Lamp';
  BlockId[(BlockId['Chest'] = 44)] = 'Chest';
  BlockId[(BlockId['Plant'] = 45)] = 'Plant';
  BlockId[(BlockId['Rug'] = 46)] = 'Rug';
  BlockId[(BlockId['DoorWood'] = 47)] = 'DoorWood';
  BlockId[(BlockId['DoorGlass'] = 48)] = 'DoorGlass';
  BlockId[(BlockId['Trapdoor'] = 49)] = 'Trapdoor';
  BlockId[(BlockId['Gate'] = 50)] = 'Gate';
  BlockId[(BlockId['Fence'] = 51)] = 'Fence';
  /**
   * Lave (id 52) : bloc PLEIN (solide, on ne s'y enfonce jamais), lumineux et animé. Ne coule
   * pas, ne brûle rien. Marcher dessus fait rebondir l'enfant (aucun dégât) ; un monstre y fait
   * « pouf » et réapparaît plus loin. Jamais générée : seulement posée par le joueur.
   */
  BlockId[(BlockId['Lava'] = 52)] = 'Lava';
  /** Tabouret (id 53) : meuble d'une case, sans dossier, on s'y assoit (voir player/seat.ts). */
  BlockId[(BlockId['Stool'] = 53)] = 'Stool';
  /** Échelle (id 54) : meuble d'une case, contre un mur ; on y grimpe (voir player/player.ts). */
  BlockId[(BlockId['Ladder'] = 54)] = 'Ladder';
  /** Drapeaux (ids 55 à 58) : repères de couleur, affichés sur la carte. On les traverse. */
  BlockId[(BlockId['FlagRed'] = 55)] = 'FlagRed';
  BlockId[(BlockId['FlagBlue'] = 56)] = 'FlagBlue';
  BlockId[(BlockId['FlagYellow'] = 57)] = 'FlagYellow';
  BlockId[(BlockId['FlagGreen'] = 58)] = 'FlagGreen';
  /**
   * Potager (ids 59 à 61) : cultures d'une case, traversables, qui poussent en 4 étapes
   * (étape dans l'état du meuble, voir cropStage dans engine/furniture.ts).
   */
  BlockId[(BlockId['Wheat'] = 59)] = 'Wheat';
  BlockId[(BlockId['Carrot'] = 60)] = 'Carrot';
  BlockId[(BlockId['Flowers'] = 61)] = 'Flowers';
})(BlockId || (BlockId = {}));
// ---------- Monde ----------
export const CHUNK_SIZE = 16;
/**
 * Monde : 12 × 3 × 12 chunks = 192 × 48 × 192 blocs (96 × 48 × 96 avant décembre 2026 : une
 * ancienne sauvegarde plus petite est placée au centre du nouveau monde, voir engine/resize.ts).
 */
export const WORLD_SIZE_X = 192;
export const WORLD_SIZE_Y = 48;
export const WORLD_SIZE_Z = 192;
// ---------- Sauvegarde ----------
/**
 * v1 : blocs seuls. v2 : + tableau d'états des meubles (`states`). Une sauvegarde v1 est migrée
 * au chargement (états à zéro).
 */
export const SAVE_VERSION = 2;
