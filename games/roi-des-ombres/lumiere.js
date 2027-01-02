// Accorde un personnage au lieu : teinte du monde, reflet du sol en bas, liseré de lumière côté astre.
// Fait une seule fois par image et par monde, puis gardé tant qu'on reste dans ce monde.
let lieu = null;
let faits = new Map();
// Le monde suivant : les personnages déjà à l'écran y sont accordés d'avance, un par un, pour ne pas figer la traversée.
let suite = null;
let prets = new Map();

/** l : { teinte, bas, contre, sol }, ou null pour laisser les images telles quelles. */
export function eclaire(l) {
  if (l === lieu) return;
  lieu = l;
  faits = l && l === suite ? prets : new Map();
  suite = null;
  prets = new Map();
}
/** Accorde une image de plus au lieu l. Rend faux quand tout est prêt. Seulement le héros et ses ombres : les monstres d'ici ne nous suivent pas. */
export function devance(l) {
  if (!l || l === lieu) return false;
  if (l !== suite) { suite = l; prets = new Map(); }
  for (const [img, f] of faits) {
    if (!f[1] || prets.has(img)) continue;
    prets.set(img, [null, peint(img, true, f[2], l), f[2]]);
    return true;
  }
  return false;
}

/** L'image n'existe plus : ses versions éclairées non plus. */
export function oublie(img) {
  for (const l of [faits, prets]) { const f = l.get(img); if (!f) continue; for (const c of [f[0], f[1]]) if (c) c.width = c.height = 0; l.delete(img); }
}

const calque = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

/** Le lieu où l'on est, et la même lumière sur une image que l'appelant garde lui-même (films du héros). */
export const ici = () => lieu;
export const eclairee = (img) => (lieu ? peint(img, true, 1, lieu) : img);

/** miroir : l'image est retournée à l'écran, donc la lumière vient de l'autre côté. */
export function accorde(img, miroir, force = 1) {
  if (!lieu) return img;
  let f = faits.get(img);
  if (!f) faits.set(img, f = [null, null, force]);
  const n = miroir ? 1 : 0;
  return f[n] ??= peint(img, miroir, force, lieu);
}
function peint(img, miroir, force, lieu) {
  const w = img.width;
  const h = img.height;
  const [c, g] = calque(w, h);
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = 0.42 * force;
  g.fillStyle = lieu.teinte;
  g.fillRect(0, 0, w, h);
  // la lumière du sol remonte, puis les pieds se fondent dans la poussière
  g.globalCompositeOperation = 'screen';
  g.globalAlpha = 0.34 * force;
  const d = g.createLinearGradient(0, h, 0, h * 0.35);
  d.addColorStop(0, lieu.bas);
  d.addColorStop(1, '#000000');
  g.fillStyle = d;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.55;
  const p = g.createLinearGradient(0, h, 0, h * 0.86);
  p.addColorStop(0, lieu.sol);
  p.addColorStop(1, `${lieu.sol}00`);
  g.fillStyle = p;
  g.fillRect(0, h * 0.86, w, h * 0.14);
  // liseré : l'image moins elle-même décalée à l'opposé de l'astre
  const [r, q] = calque(w, h);
  const e = Math.max(2, h * 0.0042);
  for (const [k, a] of [[1, 0.6], [3, 0.2]]) {
    q.globalCompositeOperation = 'source-over';
    q.clearRect(0, 0, w, h);
    q.drawImage(img, 0, 0);
    q.globalCompositeOperation = 'destination-out';
    q.drawImage(img, miroir ? e * k : -e * k, e * k * 0.8);
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = lieu.contre;
    q.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = a;
    g.drawImage(r, 0, 0);
  }
  r.width = r.height = 0; // rendue tout de suite : l'iPhone tarde à le faire
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(img, 0, 0);
  return c;
}
