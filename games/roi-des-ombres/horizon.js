// Ce qui t'attend : la suite du voyage, du plus proche au plus lointain. Et la surprise d'une ombre, au retour.
import { SURPRISES_SCEAU, PALIERS_EVEIL, MONDES, MALEDICTIONS, GRACES, ESP, MYTHES } from './donnees.js';
import { TUNING, court } from './logique.js';
import { VISAGES, visageDe } from './visages.js';
import { halo, rond, dur } from './trait.js';
import { dessineMonstre } from './monstres.js';
import { S, M, game, ctx, W, H, PAL, DOUX, CARTE, anim } from './etat.js';
import { cadre, txt } from './outils.js';
import { cartes } from './lieux.js';
import { look } from './scene.js';
import { boutons } from './boutons.js';
import { bouton } from './panneau.js';

const LIEUX = [[3, 'Les Quêtes', 'Trois quêtes et un coffre par jour'], [6, 'Les Duels', 'Toi seul contre un gardien'], [TUNING.tour.portail, 'La Tour', 'Des étages de plus en plus durs'], [9, 'Le Refuge', 'Tes compagnons s’y reposent'], [10, 'La Guilde', 'D’autres dompteurs te rejoignent'], [12, 'Le Donjon', 'Dix salles à la suite'], [TUNING.eveil.portail, 'L’Éveil', 'Tout recommencer, en plus fort']];
const CLAIRS = 3; // au-delà, seulement une silhouette
/** Les prochaines nouveautés après ce record : { p, nom, aide, coul, boss, secret }. */
export function horizon(meilleur, eveils, tour) {
  const l = LIEUX.filter(([p]) => p > meilleur).map(([p, nom, aide]) => ({ p, nom, aide, coul: '#ffc65c' }));
  for (let p = Math.floor((meilleur - 1) / 5) * 5 + 6; l.length < 12; p += 5) {
    const m = MONDES[((p - 1) / 5) % MONDES.length];
    const c = Math.floor((p - 1) / 30);
    if (!c) l.push({ p, nom: m.nom, aide: 'Un nouveau monde et son gardien', coul: m.lueur, boss: m.boss });
    else if ((p - 1) % 30 === 0) { const x = MALEDICTIONS[(c - 1) % MALEDICTIONS.length]; l.push({ p, nom: `Voyage ${c + 1}`, aide: `Cauchemar : ${x.nom}`, coul: '#ff6d8a', boss: m.boss }); }
    else if (p <= meilleur + 5) l.push({ p, nom: m.nom, aide: 'Son gardien revient, plus fort', coul: m.lueur, boss: m.boss });
    if (p > meilleur + 200) break;
  }
  const d = MYTHES.find((id) => ESP[id].mythe > meilleur);
  if (d && ESP[d].mythe <= meilleur + 100) l.push({ p: ESP[d].mythe, nom: ESP[d].nom, aide: 'Un dieu garde ce portail. À toi de le gagner', coul: '#ffd24a', boss: d, clair: true });
  l.sort((a, z) => a.p - z.p);

  const couronne = meilleur >= 100;
  const etage = meilleur >= TUNING.tour.portail && (Math.floor(tour / 50) + 1) * 50 <= TUNING.tour.etages;
  const n = 7 - 1 - (eveils ? 1 : 0) - (couronne ? 1 : 0) - (etage ? 1 : 0);
  const i = l.findIndex((x) => x.clair);
  if (i >= n) l.splice(n - 1, 0, ...l.splice(i, 1)); // le dieu reste toujours en vue
  const suite = l.slice(0, n).map((x, i) => ({ ...x, quand: `Portail ${x.p}`, secret: i >= CLAIRS && !x.clair }));
  if (meilleur >= TUNING.eveil.portail || eveils) suite.push({ quand: `Éveil n° ${eveils + 1}`, ...(PALIERS_EVEIL[eveils + 1] ? { nom: PALIERS_EVEIL[eveils + 1][0], aide: PALIERS_EVEIL[eveils + 1][1] } : { nom: VISAGES[visageDe(eveils + 1)].nom, aide: 'Les mondes changent de visage' }), coul: '#8ff0ff' });
  const { pas, fois } = TUNING.sceaux;
  const j = Math.floor(S.sceaux / pas) + 1;
  if (eveils) suite.push({ quand: `${j * pas} sceaux  ·  il en reste ${j * pas - S.sceaux}`, nom: `Attaque, vie, or ×${fois}`, aide: SURPRISES_SCEAU[j]?.[1] ?? 'Un sceau par Éveil, si tu vas assez loin', coul: '#8ff0ff' });
  if (couronne) suite.push({ quand: `Record : portail ${M.seuilCouronne()}`, nom: 'Le Couronnement', aide: `Attaque, vie et or ×${TUNING.couronne.force}, et plus d’éclats`, coul: '#ffc65c' });
  const e = (Math.floor(tour / 50) + 1) * 50;
  if (meilleur >= TUNING.tour.portail && e <= TUNING.tour.etages) suite.push({ quand: `Étage ${e}`, nom: GRACES[e / 50 - 1].nom, aide: GRACES[e / 50 - 1].effet, coul: '#c5a8ff' });
  return suite;
}
let cle = '';
let liste = [];
export function ecranHorizon(t) {
  const k = `${S.meilleur}|${S.eveils}|${S.tour}|${S.sceaux}|${S.couronnes}`;
  if (k !== cle) { cle = k; liste = horizon(Math.max(S.meilleur, S.portail), S.eveils, S.tour); }
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  txt('Ce qui t’attend', 26, 44, 36, PAL.fg, 'left', 900);
  txt(`Record : portail ${Math.max(S.meilleur, S.portail)}`, 26, 78, 17, DOUX, 'left', 700);
  const h = 104;
  const bas = 112 + (liste.length - 1) * h + 46;
  ctx.fillStyle = '#4a3d80'; ctx.fillRect(49, 158, 4, bas - 158);
  liste.forEach((x, i) => {
    const y = 112 + i * h;
    const coul = x.secret ? '#6d6399' : x.coul;
    halo(ctx, 51, y + 46, i ? 24 : 34 + 4 * Math.sin(t * 3), coul, i ? 0.6 : 0.95);
    rond(ctx, 51, y + 46, i ? 8 : 11); ctx.fillStyle = coul; ctx.fill();
    cadre(88, y, 428, 92, CARTE, i ? `${coul}90` : coul, 10, i ? 1.6 : 2.8);
    if (x.boss) { ctx.save(); ctx.beginPath(); ctx.rect(90, y + 2, 424, 88); ctx.clip(); halo(ctx, 440, y + 52, 74, coul, 0.5); ctx.drawImage(cartes.gardien(x.boss, false, x.secret ? '#241c48' : '#0a0718'), 360, y - 24, 160, 114); ctx.restore(); }
    txt(x.quand, 106, y + 22, 16, coul, 'left', 800);
    txt(x.secret ? '? ? ?' : x.nom, 106, y + 48, 24, x.secret ? '#a79fce' : '#ffffff', 'left', 900, 270);
    txt(x.secret ? 'Avance encore pour le découvrir' : x.aide, 106, y + 74, 15, DOUX, 'left', 700, x.boss ? 262 : 390);
  });
}

// ---------- La surprise du retour ----------
const TROUVE = { or: ['Un sac oublié', (v) => `+${court(v)} or`, '#ffc65c'], essence: ['Une fiole d’essence', (v) => `+${v} essence`, '#c08bff'], benie: ['Une prière ancienne', (v) => `${v} min de bénédiction`, '#5fe3ff'] };
export function objet(k, x, y, coul) {
  halo(ctx, x, y, 90, coul, 0.8);
  if (k === 'or') for (const [dx, dy] of [[-20, 12], [20, 12], [0, -12]]) { rond(ctx, x + dx, y + dy, 19); ctx.fillStyle = '#ffc03a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#6b3f00'; ctx.stroke(); rond(ctx, x + dx, y + dy, 10); ctx.fillStyle = '#fff0b8'; ctx.fill(); }
  else if (k === 'essence') { dur(ctx, [x - 9, y - 34, x + 9, y - 34, x + 9, y - 14, x + 26, y + 24, x + 16, y + 34, x - 16, y + 34, x - 26, y + 24, x - 9, y - 14]); ctx.fillStyle = '#e9dcff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a5a'; ctx.stroke(); dur(ctx, [x - 17, y + 4, x + 17, y + 4, x + 22, y + 23, x + 14, y + 30, x - 14, y + 30, x - 22, y + 23]); ctx.fillStyle = coul; ctx.fill(); }
  else { dur(ctx, [x, y - 38, x + 9, y - 9, x + 38, y, x + 9, y + 9, x, y + 38, x - 9, y + 9, x - 38, y, x - 9, y - 9]); ctx.fillStyle = '#dffaff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#14506b'; ctx.stroke(); }
}
export function ecranSurprise() {
  const { cadeau: q, t } = game.absent;
  const e = ESP[q.id];
  const [nom, texte, coul] = TROUVE[q.k];
  ctx.fillStyle = '#0a0718e8';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, W / 2, 470, 300, '#139c90', 0.55);
  txt(`${e.nom} t’attendait`, W / 2, 150, 34, PAL.fg, 'center', 900, 480);
  txt('Pendant ton absence, ce compagnon a trouvé quelque chose', W / 2, 192, 18, DOUX, 'center', 700, 480);
  const a = 1 - (1 - Math.min(1, t / 0.45)) ** 3;
  ctx.save();
  ctx.translate(W / 2 - 130 * (1 - a), 560 + Math.sin(anim.t * 1.4) * 3);
  ctx.globalAlpha = a;
  ctx.scale(1.7, 1.7);
  dessineMonstre(ctx, e, { t: anim.t, ombre: true, forme: look(q.id), echelle: 1 / (e.boss ? 1.5 : 1) });
  ctx.restore();
  const b = Math.min(1, Math.max(0, (t - 0.45) / 0.3));
  if (b > 0) {
    const s = b < 1 ? 1.25 * b : 1 + 0.03 * Math.sin(anim.t * 3);
    ctx.save(); ctx.translate(W / 2, 636); ctx.scale(s, s); objet(q.k, 0, 0, coul); ctx.restore();
    txt(nom, W / 2, 706, 20, DOUX, 'center', 800);
    txt(texte(q.v), W / 2, 742, 32, coul, 'center', 900);
  }
  for (const w of boutons) bouton(w);
}
