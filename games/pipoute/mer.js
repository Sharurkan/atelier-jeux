// La lune de mer : le seul monde où l'on descend. Couleurs, histoire, choix d'un ami. Même forme que les mondes de mondes.js.
export const MER = {
  nom: 'Nacre', qualite: 'la plongeuse', mer: true, lune: ['#ffe4ef', '#e2bcd6'], deco: 'coquillage', feuille: ['#3fa58a', '#22705f', '#9fe0c8'], ciel: [[10, 24, 66], [26, 92, 138], [104, 200, 200]], mur: null,
  arrivee: [
    ['blanche', 'Chut… Cette voix ne vient pas du ciel. Elle vient du lac, sous les racines !'],
    ['loup', 'Elle fait « bloup ».'],
    ['blanche', 'C\'est Nacre, ma sœur plongeuse. La nuit du grand vent, elle est tombée à l\'eau. Tout au fond.'],
    ['pipoute', 'Alors, pour une fois, on descend. J\'ai une bulle magique pour deux.'],
    ['loup', 'Deux dans une bulle fermée, avec ton balai ? Courage, mon nez.'],
  ],
  milieu: [['loup', 'Un bébé phoque s\'est endormi sur ma queue.'], ['pipoute', 'Tu n\'as pas bougé depuis combien de temps ?'], ['loup', 'Une heure. Je n\'oserai plus jamais bouger.']],
  rencontre: [
    ['lune', 'Bloup ? Des visiteurs ? Ici, tout au fond ?'],
    ['blanche', 'Nacre ! On t\'a cherchée dans tout le ciel !'],
    ['lune', 'J\'éclaire les bébés phoques, la nuit. Je ne peux pas les laisser dans le noir.'],
    ['pipoute', 'L\'arbre a les racines dans ton lac. De là-haut, tu brilleras pour eux aussi.'],
    ['loup', 'Et on descendra leur dire bonsoir. Promesse de loup.'],
    ['lune', 'Alors d\'accord. Mais je garde mon coquillage !'],
    ['pipoute', 'Un, deux…'], ['loup', '… ensemble ! Et on retient sa respiration.'],
  ],
  retour: [['blanche', 'Bienvenue à la maison, petite sœur. Tu es encore toute mouillée.'], ['loup', 'Moi aussi. Je vais sentir le chien mouillé pendant trois étages.'], ['pipoute', 'Le lac reste ouvert. On redescendra voir les bébés phoques quand on voudra.']],
};
/** Pour une partie qui avait déjà des étages à cet endroit : ils sont maintenant sous l'eau. */
export const GLISSADE = [
  ['loup', 'Pipoute, viens voir ! Nos derniers étages ont glissé dans le lac, sous les racines !'],
  ['pipoute', 'Rien n\'est cassé, et tout récolte encore. Mais… il y a un phoque dans le salon ?'],
];
export const CHOIX_MER = { q: ['loup', 'Qui nous aide à bercer les bébés phoques ?'], a: ['Ploc', ['loup', 'Elle nage, elle chante, elle éclabousse. Ils l\'adorent déjà.'], 2], b: ['Coton', ['loup', 'Il a mis une bouée. Il ne la quittera plus.'], 4] };
export const REGLE_MER = { id: 'banc', nom: 'Les copains', mot: 'Caresses-en un : parfois, toute sa bande arrive' };
export const MESSAGE_MER = 'Descends sans crainte. Au plus profond de toi aussi, il y a une lumière.';
