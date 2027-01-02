// Ce que dit un gardien en arrivant. Une phrase courte, lue pendant son entrée : elle n'ajoute aucune attente.
// neuf : première rencontre. encore : tu viens de tomber contre lui. ombre : tu as déjà la sienne. retour : un autre voyage.
export const PAROLES = {
  croc: { neuf: 'Je sens ta peur d’ici.', encore: 'Encore toi ? Ma meute a faim.', ombre: 'Rends-moi mon frère !', retour: 'Mes crocs ont repoussé.' },
  reine: { neuf: 'Approche… ma toile est douce.', encore: 'Tu es revenu t’y prendre.', ombre: 'Tu tires mes propres fils ?', retour: 'J’ai tissé plus solide.' },
  colosse: { neuf: 'Trop… petit.', encore: 'Encore… petit.', ombre: 'Pourquoi… mon frère… te suit ?', retour: 'La glace… n’oublie pas.' },
  rouge: { neuf: 'Montre-moi ta garde.', encore: 'Debout. On recommence.', ombre: 'Mon frère a choisi un bon maître.', retour: 'J’attendais ce combat.' },
  seigneur: { neuf: 'Tu vas finir en cendres.', encore: 'Il restait des braises de toi.', ombre: 'Ma flamme, entre tes mains ?', retour: 'On n’éteint pas un volcan.' },
  neant: { neuf: 'Un dompteur ? Je ne vois qu’une proie.', encore: 'Le vide te rappelle.', ombre: 'Deux dragons. Un seul ciel.', retour: 'J’ai dévoré des mondes, depuis.' },
};
export const parole = (id, { encore, ombre, retour }) => { const p = PAROLES[id]; return p ? (encore ? p.encore : retour ? p.retour : ombre ? p.ombre : p.neuf) : null; };
