// Téléphones allongés : le jeu garde sa taille, le ciel du monde continue au-dessus et l'écran entier est habillé.
// Le ciel vit dans sa propre toile, repeinte seulement quand le lieu change : rien de plus à dessiner à chaque image.
import { ctx, view, game, R, LOOK, W } from './etat.js';
import { decor } from './decor.js';
import { mondeVu } from './action.js';
import { tour } from './scene.js';
import { spectacle } from './mise-en-scene.js';

const PART = 0.6; // part du vide laissée au-dessus : le jeu descend vers le pouce (même valeur dans style.css)
const ciel = Object.assign(document.createElement('canvas'), { className: 'ciel' });
document.getElementById('app').append(ciel);
let cle = '';
let haut = 0; // hauteur du ciel, en pixels d'écran
function mesure() {
  const vide = innerHeight - view.canvas.clientHeight;
  haut = vide > 12 ? Math.round(vide * PART) : 0;
  cle = '';
}
addEventListener('resize', () => requestAnimationFrame(mesure));
mesure();

/** Le combat se voit-il jusqu'en haut de l'écran ? Sinon, un fond uni. */
const enCombat = () => game.mode === 'play' && !game.recit && !R.duel && !R.siege && !R.donjon && !tour() && !game.ecran && !game.eveil && !game.stats && !game.tenue && !game.absent && !game.reveil && !spectacle();
export function marges() {
  if (!haut) { if (cle !== 'rien') { cle = 'rien'; ciel.style.display = 'none'; } return; }
  const libre = enCombat();
  const d = libre ? decor(mondeVu(), LOOK) : null;
  const c = libre ? `${mondeVu().nom}${!!(d.pret ?? true)}` : 'uni';
  if (!libre && (!game.ecran || game.ecran === 'palais') && !game.eveil && !game.stats) { // les scènes en image : leur bord du haut se fond dans la bande
    const l = game.mode === 'title' || game.recit || spectacle() ? 46 : 13; // court s'il y a du texte tout en haut
    const f = ctx.createLinearGradient(0, 0, 0, l);
    f.addColorStop(0, '#0a0718'); f.addColorStop(1, '#0a071800');
    ctx.fillStyle = f;
    ctx.fillRect(0, 0, W, l);
  }
  if (c === cle) return;
  cle = c;
  const k = Math.min(devicePixelRatio || 1, 2);
  const l = view.canvas.clientWidth;
  ciel.style.cssText = `display:block;width:${l}px;height:${haut}px`;
  ciel.width = Math.round(l * k); ciel.height = Math.round(haut * k);
  const g = ciel.getContext('2d');
  g.fillStyle = '#0a0718';
  g.fillRect(0, 0, ciel.width, ciel.height);
  if (!libre) return;
  const z = ciel.width / W;
  const h = ciel.height / z;
  g.setTransform(z, 0, 0, -z, 0, ciel.height); // le ciel en miroir : il se raccorde tout seul
  const s = d.ciel.height / 560;
  const n = Math.min(h, 240);
  g.drawImage(d.ciel, 0, 0, d.ciel.width, n * s, 0, 0, W, n);
  if (d.lumiere) { g.globalAlpha = d.lumiere.voile[1]; g.fillStyle = d.lumiere.voile[0]; g.fillRect(0, 0, W, h); g.globalAlpha = 1; }
  const o = g.createLinearGradient(0, 0, 0, h); // même ombre que sous le bandeau du haut, puis la nuit
  o.addColorStop(0, '#0b0814c0'); o.addColorStop(0.45, '#0b081496'); o.addColorStop(1, '#0a0718e0');
  g.fillStyle = o;
  g.fillRect(0, 0, W, h);
}
