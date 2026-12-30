// Doigt, clavier, glissements et mise en veille.
import { params, input, clamp } from '@kit/index.js';
import { son } from './sons.js';
import { HAUT } from './decor.js';
import { game, anim, S, W, R, A, PAL, M, TUNING } from './etat.js';
import { bascule, aChoisir, aRepondre } from './reglages.js';
import { ouvreEcran, ouvreStats, eveilVisible, ouvreEveil, triArme } from './navigation.js';
import { menuAttend, utile } from './suivi.js';
import { b, boutons, lanceTech } from './boutons.js';
import { vueS, spectacle } from './mise-en-scene.js';
import { arene, salle_, bataille } from './lieux.js';
import { commandesVerrou, verrouille } from './verrou.js';

/** « Jeu à une main » : les boutons du haut rangés dans un tiroir, au bas de la scène, du côté du pouce. */
export function lanceSpectacle() { game.spectacle = anim.t || 0.01; game.tiroir = false; vueS.t = 0; vueS.x = 270; vueS.k = 1; son('clic'); }
export function tiroir() {
  const g = S.reglages.main === 1;
  const bas = 432;
  b('pouce', g ? 10 : W - 70, bas, 60, 48, () => { game.tiroir = !game.tiroir; son('clic'); }, { genre: 'pouce', point: menuAttend || utile });
  if (!R.bossOk) b('defi', g ? 78 : W - 238, bas + 4, 160, 40, A.defie, { genre: 'plein', texte: 'Défier le boss', coul: PAL.danger });
  if (!game.tiroir) return;
  const l = [];
  const ouvre = (v) => () => { ouvreEcran(v); son('clic'); };
  if (S.meilleur > 1 && !R.piege) l.push(['menu', 'Menu', ouvre('menu'), menuAttend]);
  l.push(['reglages', 'Réglages', ouvre('reglages')], ['stats', 'Mes stats', () => { game.tiroir = false; ouvreStats(true); son('clic'); }]);
  if (eveilVisible()) l.push(['eveil', 'Éveil', () => { game.tiroir = false; ouvreEveil('arbre'); son('clic'); }, utile]);
  if (M.connu()) l.push(['vite', S.reglages.vite ? `Vitesse ×${M.vite()}` : 'Vitesse ×1', bascule]);
  l.push(['spectacle', 'Spectacle', lanceSpectacle], ['verrou', 'Verrouiller', verrouille]);
  l.forEach(([id, texte, agir, point], i) => b(id, g ? 10 : W - 190, bas - 56 - i * 56, 180, 50, agir, { genre: 'contour', texte, taille: 21, point }));
}
export const memeEquipe = (i) => { const e = S.equipes[i]; return !!e && e.length === S.equipe.length && e.every((id) => S.equipe.includes(id)); };

let tenu = 0;
let tenuId = null;
// Doigt maintenu sur « Améliorer » : combien de niveaux d'affilée, et le rythme, de plus en plus vif.
export const serie = { id: null, n: 0, t: 0, pas: 0 };
const suiteDe = (q) => { serie.id = q.id; serie.n = q.n && S.or >= q.cout && !q.max ? q.n : 0; serie.t = 1; serie.pas = TUNING.maintien[0]; };
// Personne ne touche l'écran : le jeu s'assombrit et dessine moins souvent. Les règles, elles, gardent leur rythme.
export const eco = { t: 0, dessin: 0, permis: !params.test || !!params.get('eco') };
export const endormi = () => eco.permis && S.reglages.eco && game.mode === 'play' && eco.t > TUNING.eco;
const geste = { on: false, x: 0, y: 0, id: null, t: 0 };
/** Le panneau du bas montre un onglet, et rien d'autre par-dessus. */
const panneauLibre = () => !game.ecran && !game.eveil && !game.stats && !game.tenue && !game.absent && !game.reveil && !game.recit && !game.aide && !game.spectacle && !M.occupe() && !R.piege && R.phase !== 'choix';
export function commandes(dt) {
  const p = input.pointer;
  const reveille = endormi();
  eco.t = p.down || input.anyPressed() ? 0 : eco.t + dt;
  if (game.verrou) return commandesVerrou(dt);
  if (reveille && !eco.t) return; // ce toucher rallume, il n'appuie sur rien
  if (R.duel && !game.ecran) {
    const x = p.pressed && boutons.find((q) => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h);
    if (x) x.agir();
    else arene.gestes(false);
    return;
  }
  if (anim.scene && !game.ecran && ((p.pressed && p.y < HAUT) || input.pressed('action'))) { anim.scene.t = Math.max(anim.scene.t, TUNING.leveToi - 0.02); return; }
  if (p.pressed) {
    game.clavier = false;
    const x = boutons.find((q) => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h);
    if (p.y > 606 && p.y < 890 && panneauLibre()) { geste.on = true; geste.x = p.x; geste.y = p.y; geste.id = x?.id ?? null; geste.t = 0; tenuId = null; } // on attend de savoir si le doigt glisse
    else if (x) { anim.appui = x.id; anim.tAppui = anim.t; if (x.repete) suiteDe(x); x.agir(); tenuId = x.repete ? x.id : null; tenu = 0.4; } else if (game.ecran === 'palais') salle_.debut(p); else if (p.y < HAUT && R.siege) A.siegeTape(); else if (p.y < HAUT && (!M.occupe() || R.donjon?.phase === 'combat')) A.tape();
  }
  if (geste.on) {
    geste.t += dt;
    const gx = p.x - geste.x;
    const gy = Math.abs(p.y - geste.y);
    const q = geste.id && boutons.find((z) => z.id === geste.id);
    if (Math.abs(gx) > 44 && Math.abs(gx) > gy * 1.5) { // glissé : l'onglet d'à côté
      geste.on = false;
      const n = clamp(game.onglet + (gx < 0 ? 1 : -1), 0, 3);
      if (n !== game.onglet) { game.onglet = n; triArme.tour = anim.t; son('clic'); }
    } else if (!p.down) { geste.on = false; if (q && Math.abs(gx) < 24 && gy < 24) { anim.appui = q.id; anim.tAppui = anim.t; q.agir(); } } else if (q?.repete && geste.t > 0.28 && Math.abs(gx) < 14 && gy < 20) { geste.on = false; suiteDe(q); q.agir(); tenuId = q.id; tenu = serie.pas; }
  }
  // Tenir un bouton d'amélioration l'enfonce en continu.
  if (p.down && tenuId) {
    tenu -= dt;
    if (tenu <= 0) {
      tenu += serie.pas = Math.max(TUNING.maintien[1], serie.pas * TUNING.maintien[2]);
      const x = boutons.find((q) => q.id === tenuId);
      if (x && x.n && S.or >= x.cout && !x.max) { serie.n += x.n; x.agir(); }
    }
    serie.t = 1;
  } else { tenuId = null; if (serie.t > 0) serie.t -= dt * 1.4; }
  // Clavier : flèches pour choisir, Espace pour valider, X pour la technique.
  const dx = +input.pressed('right') - +input.pressed('left');
  const dy = +input.pressed('down') - +input.pressed('up');
  let c = boutons.find((q) => q.id === game.curseur);
  if (dx || dy) {
    game.clavier = true;
    if (!c) c = boutons.find((q) => q.id === 'force') ?? boutons[0];
    else {
      const cx = c.x + c.w / 2;
      const cy = c.y + c.h / 2;
      let mieux = 1e9;
      for (const q of boutons) {
        const ux = q.x + q.w / 2 - cx;
        const uy = q.y + q.h / 2 - cy;
        const av = ux * dx + uy * dy;
        if (av < 8) continue;
        const note = av + Math.abs(ux * dy + uy * dx) * 2.2;
        if (note < mieux) { mieux = note; c = q; }
      }
    }
    game.curseur = c.id;
    son('clic');
  }
  if (input.pressed('action')) {
    if (game.absent || game.tenue || game.reveil || game.stats || game.butinCoffre || game.aide || game.recit || spectacle()) (boutons.find((q) => q.id === 'ok') ?? boutons[0]).agir();
    else if (c && game.clavier) c.agir();
    else if (game.ecran === 'palais') salle_.caresse();
    else if (R.siege) A.siegeTape();
    else if (R.donjon && R.donjon.phase !== 'combat') { game.clavier = true; game.curseur = boutons[0].id; } else if (aChoisir()) { game.clavier = true; game.curseur = 'leve'; } else if (aRepondre()) { game.clavier = true; game.curseur = 'rnon'; } else A.tape();
  }
  if (input.pressed('action2') && R.siege && !game.ecran) bataille.lance();
  else if (input.pressed('action2') && (!M.occupe() || R.donjon?.phase === 'combat') && !game.eveil && !game.reveil && !game.ecran) lanceTech();
}
