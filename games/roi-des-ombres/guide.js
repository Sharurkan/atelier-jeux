// « Chercher dans l'aide » : on tape un mot, on tombe sur la bonne explication. En vraie page : il faut le clavier du téléphone.
import { tr } from './anglais.js';
import { AIDES } from './aide.js';

/** Ce qu'aucun écran n'explique seul : [titre, texte, mots proches]. */
export const LEXIQUE = [
  ['Essence', 'Libérer un monstre donne de l’essence, et chaque essence rend ton attaque plus forte pour toujours.', 'libérer attaque bleu'],
  ['Liens', 'Un gardien vaincu peut te suivre. Apprivoise-le pour en faire un compagnon, ou libère-le pour gagner de l’essence.', 'capturer boss gardien apprivoiser'],
  ['Technique', 'La jauge se remplit au combat. Quand elle est pleine, touche le bouton : un énorme coup, avec un nom différent pour chaque arme.', 'coup special jauge bouton'],
  ['Forge et étoiles', 'La forge s’achète avec de l’or. Une étoile se gagne en trouvant une arme que tu as déjà. À 8 étoiles, l’arme s’éveille : son aura double et un œil s’ouvre.', 'arme ameliorer double'],
  ['Éléments', '« Craint » en haut de l’écran dit quel élément fait plus de dégâts dans ce monde. Sors un compagnon de cet élément.', 'craint faiblesse feu givre acier vide toile bete'],
  ['Évolutions', 'Un compagnon évolue aux niveaux 10 et 25. Il change de nom et devient bien plus fort à chaque fois.', 'niveau general soldat xp'],
  ['Un compagnon en double', 'Apprivoiser un monstre que tu as déjà nourrit le tien : il gagne beaucoup d’XP.', 'deja nourrir doublon'],
  ['Paliers des compagnons', 'Au niveau 50, puis tous les 25 niveaux : dégâts ×1,5 et 5 niveaux offerts. Aux niveaux 100, 200, 300… : dégâts ×10 et bonus ×5 !', 'niveau 100 200 fidèle vaillant éternel ancestral divin titre'],
  ['Critique et vitesse au maximum', 'Au-delà de 100 % de critique, le surplus augmente les dégâts des critiques. Au-delà de 20 coups par seconde, il augmente tes dégâts.', 'plafond limite cent bonus perdu'],
  ['Lignée d’or', 'Un monstre marqué d’un sceau d’or, plus rare. Il frappe plus fort que les autres de son espèce.', 'sceau or doré lignée rare'],
  ['Favorite', 'Le cœur sur la carte d’un compagnon. « Meilleure » et le mode automatique ne le rangent jamais.', 'coeur garder equipe'],
  ['Acheter vite', 'Garde le doigt sur « Améliorer » : les niveaux s’enchaînent, de plus en plus vite. Lâche pour arrêter.', 'maintenir ameliorer achat force niveau doigt rapide'],
  ['Trône', 'Une fois posé au refuge, il grandit avec tes Éveils : au 1er, au 3e, au 6e et au 10e.', 'refuge eveil trone ailes'],
  ['Bon moment pour l’Éveil', 'Avant de t’éveiller, le jeu te dit s’il vaut mieux le faire maintenant ou pousser encore, et pourquoi.', 'quand eveil recommencer conseil prestige'],
  ['Réserve d’or', 'Dans Automatique, « Réserve » garde une somme que les achats automatiques ne touchent jamais.', 'economiser cote achat automatique garder'],
  ['Rencontres automatiques', 'Dans Automatique, « Rencontres » répond pour toi au marchand, aux portails fêlés, aux coffres abandonnés et au rival.', 'rival duel marchand limbes portail fêlé coffre mimique auto seul'],
  ['Gardien blessé', 'Le gardien qui arrête ta vie garde ses blessures après l’Éveil : il revient plus faible, jusqu’à 60 % en moins.', 'bloque dur boss eveil mur'],
  ['Absence', 'Jeu fermé, tes compagnons continuent : 70 % des gains, pendant 12 heures au plus. Après une demi-heure, l’un d’eux t’attend avec une surprise.', 'ferme retour nuit cadeau'],
  ['Ce qui t’attend', 'Dans la Carte des mondes : les prochaines nouveautés, dans l’ordre.', 'suite prochain debloquer'],
  ['Faveur', 'À chaque Éveil, choisis un bonus gratuit : tes coups, tes compagnons ou ton or. Il dure jusqu’au prochain Éveil. Dès le 5e, tu en choisis deux. Tes talents restent tous ouverts.', 'bonus lame compagnons or eveil choisir'],
  ['Sceaux', 'Chaque Éveil fait aux trois quarts de ton record, ou plus loin, donne un sceau. Tous les cinq sceaux : attaque, vie et or ×2 pour toujours.', 'sceau eveil recompense double toujours'],
  ['Talents sans limite', 'Tous les dix rangs, leur effet double. « Mon plan » achète d’abord le moins cher.', 'infini sans fin rang double palier'],
  ['Éclats de record', 'Chaque nouveau portail record te donne des éclats tout de suite, sans attendre l’Éveil.', 'eclat record portail gagner'],
  ['Couronnement', 'Au portail record 300 : attaque, vie et or ×1000 pour toujours, et plus d’éclats. En échange, la moitié des rangs sans limite et des éclats non placés.', 'couronne prestige eveil'],
  ['Vœu', 'Dès le 3e Éveil : accepte une contrainte au début d’une vie pour gagner plus d’éclats. Tu peux y renoncer à tout moment.', 'contrainte eclats eveil trio verre pauvrete'],
  ['Arme de réserve', 'Dès le 2e Éveil, ta meilleure autre arme lance sa Technique juste après la tienne. Rien à régler.', 'seconde deuxieme technique arme'],
  ['Constellation', 'Dès le 4e Éveil, chaque gardien de monde vaincu allume une étoile sur la Carte. Six étoiles : attaque, vie et or +5 % pour toujours, puis on recommence.', 'etoile carte bonus gardien'],
  ['Reprendre ses éclats', 'Au début d’une vie, l’écran Faveur rend tous les éclats placés dans les talents, pour les replacer autrement.', 'redistribuer talents changer reset'],
  ['Une arme qui manque', 'Touche une arme ou une tenue grisée : le jeu dit quel boss la donnera.', 'arme tenue trouver grise rang'],
  ['Plan de talents', 'Dans l’Éveil, « Mon plan » achète tes talents tout seul, dans l’ordre que tu as choisi.', 'automatique eclats ordre liste'],
  ['Mondes changés', 'Après chaque Éveil, les mondes prennent un autre visage : lune rouge, grand hiver, monde brisé, nuit d’étoiles.', 'decor neige lune etoiles eveil'],
  ['Verrou d’écran', 'Dans les réglages, « Verrouiller » laisse le jeu tourner seul sans que les touches comptent. Garde le doigt sur le cadenas pour revenir.', 'bloquer poche cadenas verrouiller toucher'],
  ['Ma journée', 'Dans le menu, ouvre le Journal puis « Ma journée » : tout ce que tu as fait aujourd’hui, comparé à hier.', 'bilan resume jour hier statistiques temps'],
  ['Compagnon manquant', 'Dans le bestiaire ou la fresque, touche un compagnon qu’il te manque : le jeu te dit où il vit et peut t’y emmener.', 'trouver chercher chasse capturer bestiaire album fresque'],
  ['Dieux domptés', 'Six dieux gardent les portails 200, 300, 400, 500, 600 et 700. Bats-les : ils te jurent fidélité, au niveau de ton meilleur compagnon. Chacun a son pouvoir, et les six ensemble donnent attaque, vie et or ×20.', 'dieu dieux seraphin sylve abysse brasier faucheuse aurore pantheon mythique'],
  ['Lieux lointains', 'Dès le portail 100, la flèche en haut des expéditions mène à la faille, à la forge perdue et au temple : éclats, étoiles d’arme, niveaux des dieux.', 'expedition faille forge temple eclats etoile'],
  ['Comparer', 'Ouvre la carte d’un compagnon, puis « Comparer ». Le vert montre le meilleur.', 'deux compagnons mieux'],
  ['Bénédiction', 'Le sanctuaire la donne : tous tes compagnons frappent 25 % plus fort. Elle ne s’use que quand tu joues.', 'expedition sanctuaire bonus'],
  ['Portail trop dur', 'Rien n’est perdu quand tu tombes. Améliore Force et Vitalité, sors ta meilleure équipe, ou envoie des compagnons en expédition.', 'perdu mort bloque difficile coince'],
  ['Gagner de l’or', 'Chaque monstre en donne, même jeu fermé. La mine d’or et les compagnons avec un bonus d’or en rapportent plus.', 'argent piece riche'],
  ['Jeu fermé', 'Tes compagnons continuent sans toi. Au retour, un bilan montre ce qu’ils ont gagné.', 'absence hors ligne quitter'],
  ['Changer de téléphone', 'Réglages, puis Sauvegarde : copie le code ici et colle-le sur l’autre appareil.', 'sauvegarde exporter importer tablette code'],
  ['Batterie et chaleur', 'Réglages, puis Affichage et confort : l’économie de batterie assombrit l’écran, « Moins d’effets » allège l’image.', 'rame lent chauffe effets'],
];
const plat = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, '\'').toLowerCase();
let fiches = null;
function toutes() {
  const l = [...LEXIQUE.map(([t, a, m]) => ({ t, a, m })), ...Object.values(AIDES).map(([t, a, z]) => ({ t, a, z, m: '' }))];
  return l.map((f) => ({ ...f, titre: plat(tr(f.t)), corps: plat([tr(f.t), tr(f.a), f.z ? tr(f.z) : '', f.t, f.a, f.z ?? '', f.m].join(' ')) }));
}
/** Les fiches où tous les mots se retrouvent, celles dont le titre répond d'abord. */
export function cherche(texte) {
  fiches ??= toutes();
  const l = plat(texte).split(/[^a-z0-9]+/).filter((m) => m.length > 1);
  if (!l.length) return [];
  const racine = (m) => (m.length > 4 ? m.replace(/(es|s|x)$/, '') : m);
  const r = l.map(racine);
  const note = (f) => r.reduce((n, m) => n + (f.titre.startsWith(m) ? 3 : f.titre.includes(m) ? 2 : 0), 0);
  return fiches.filter((f) => r.every((m) => f.corps.includes(m))).sort((a, z) => note(z) - note(a)).slice(0, 8);
}
const el = (tag, cls = '', texte = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = tr(texte); return e; };
export function ouvreGuide({ ferme }) {
  fiches = null; // la langue a pu changer
  const fond = el('div', 'coffre');
  const boite = el('div', 'coffre-boite');
  fond.setAttribute('role', 'dialog');
  fond.setAttribute('aria-label', tr('Chercher dans l’aide'));
  fond.append(boite);
  const quitte = () => { fond.remove(); ferme(); };
  for (const k of ['pointerdown', 'pointerup', 'pointermove', 'click', 'keyup']) fond.addEventListener(k, (e) => e.stopPropagation());
  fond.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') quitte(); });
  const champ = el('input', 'coffre-zone');
  Object.assign(champ, { type: 'search', placeholder: tr('Un mot : essence, éveil, or…'), autocomplete: 'off', spellcheck: false, enterKeyHint: 'search' });
  champ.setAttribute('aria-label', tr('Mot à chercher'));
  fond.style.placeItems = 'start center'; // la liste change de taille : le champ ne bouge pas
  champ.style.fontFamily = 'inherit'; champ.style.fontSize = '19px'; // en dessous de 16, le téléphone zoome tout seul
  const liste = el('div', 'guide-liste');
  liste.setAttribute('aria-live', 'polite');
  liste.style.cssText = 'display:grid;gap:10px;margin:12px 0;text-align:left';
  const montre = () => {
    const l = cherche(champ.value);
    if (!l.length) {
      const vide = champ.value.trim().length > 1;
      const mots = el('div');
      mots.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
      for (const m of ['Essence', 'Technique', 'Éléments', 'Évolutions', 'Les expéditions', 'L’Éveil', 'Portail trop dur', 'Gagner de l’or']) {
        const b = el('button', 'coffre-btn', m); b.type = 'button'; b.style.cssText = 'width:auto;flex:1 1 40%;margin:0';
        b.addEventListener('click', () => { champ.value = tr(m); montre(); });
        mots.append(b);
      }
      return liste.replaceChildren(el('p', 'coffre-date', vide ? 'Rien trouvé. Essaie un autre mot, ou touche un sujet :' : 'Ou touche un sujet :'), mots);
    }
    liste.replaceChildren(...l.map((f) => {
      const c = el('div', 'guide-fiche');
      c.style.cssText = 'background:#241a45;border-left:4px solid #9a6bff;border-radius:8px;padding:10px 14px';
      const h = el('h3', '', f.t); h.style.margin = '0 0 4px';
      const p = el('p', '', f.a); p.style.margin = '0';
      c.append(h, p);
      if (f.z) { const q = el('p', '', f.z); q.style.margin = '6px 0 0'; c.append(q); }
      return c;
    }));
    boite.scrollTop = 0;
  };
  champ.addEventListener('input', montre);
  const fin = el('button', 'coffre-btn fin', 'Fermer'); fin.type = 'button'; fin.addEventListener('click', quitte);
  boite.append(el('h2', '', 'Chercher dans l’aide'), champ, liste, fin);
  montre();
  document.body.append(fond);
  boite.style.pointerEvents = 'none'; // le doigt qui vient d'ouvrir ne doit rien toucher en se relevant
  setTimeout(() => { boite.style.pointerEvents = ''; }, 350);
}
