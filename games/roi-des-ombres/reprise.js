// L'iPhone recharge parfois la page en pleine partie (mémoire). Un vrai départ prévient (page cachée ou quittée) ; une coupure, non : on reprend alors sans repasser par l'écran titre.
const CLE = 'roi:en-jeu';
const DELAI = 2 * 60e3; // au-delà, ce n'est plus la même partie
const ENCORE = 60e3; // deux coupures si proches : on s'arrête à l'écran titre, pour ne pas tourner en rond

/** enJeu() : vrai si la partie tourne. coupure() : vrai si la page vient d'être coupée en pleine partie. */
export function creerReprise(enJeu, stock = localStorage, doc = document, fenetre = window, heure = Date.now) {
  const lis = (k) => { try { return +stock.getItem(k) || 0; } catch { return 0; } };
  const ecris = (k, v) => { try { if (v) stock.setItem(k, v); else stock.removeItem(k); } catch { /* stockage fermé */ } };
  const vu = lis(CLE), derniere = lis(`${CLE}:coupure`), t = heure();
  const coupee = vu > 0 && t - vu < DELAI;
  const reprend = coupee && t - derniere > ENCORE;
  ecris(CLE, 0);
  if (coupee) ecris(`${CLE}:coupure`, t);
  const note = () => ecris(CLE, enJeu() && doc.visibilityState === 'visible' ? heure() : 0);
  doc.addEventListener('visibilitychange', note);
  fenetre.addEventListener('pagehide', () => ecris(CLE, 0));
  return { note, coupure: () => reprend };
}
