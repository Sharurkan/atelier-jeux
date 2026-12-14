// Actions du chapitre 3 (carnaval) et de la salle de jeux.
import { juice, tone, rng } from '@kit/index.js';
import { P } from './dessin.js';
import {
  codeGuichet, reponseGuichet, tirePaires, NIVEAUX_WAGONS, coupsWagons, poserWagon, resoudreWagons, tireRayon, rayon, tireReflets, tireTubes, verser, tubesFinis, lettres, FLACONS,
} from './partie3.js';
import { BUTIN } from './partie.js';

const W = 540;
export const memo3 = () => ({ guichet: null, paires: null, wagons: null, lasers: null, reflets: null, tubes: null, picross: null, coeur: [0, 0, 0, 0] });

export function brancherActions3(g, T) {
  const avant = g.preparer;
  const lus = (id) => g.S.indices[id] || 0;
  g.preparer = (id) => {
    avant(id);
    const m = g.memo;
    if (id === 'guichet') m.guichet ??= { code: codeGuichet(), ligne: [], essais: [] };
    if (id === 'paires') m.paires ??= { cartes: tirePaires(), vue: Array(16).fill(0), trouve: Array(16).fill(false), ouvertes: [], rates: 0, glisse: {}, attend: false, calme: false };
    if (id === 'paires') m.paires.calme = lus('paires') > 2;
    if (id === 'wagons' && !m.wagons) g.remettreWagons(true);
    if (id === 'lasers' && !m.lasers) { m.lasers = tireRayon(); m.lasers.angle = {}; for (const i in m.lasers.miroirs) m.lasers.angle[i] = angle(m.lasers.miroirs[i]); }
    if (id === 'reflets') m.reflets ??= tireReflets();
    if (id === 'tubes') { m.tubes ??= tireTubes(); if (lus('tubes') > 2 && m.tubes.tubes.length < 8) { m.tubes.tubes.push([]); m.tubes.depart.push([]); } }
    if (id === 'picross') m.picross ??= { cases: Array(49).fill(0), mode: 1, fini: false };
  };
  const angle = (k) => (k ? Math.PI / 4 : -Math.PI / 4);

  // ---------- Couleurs volées ----------
  const PROPRE = { boulon: ['orange', 'flaconR'], lichen: ['mousse', 'flaconB'], encre: ['violet', 'flaconJ'] };
  g.rendus = () => FLACONS.filter((f) => g.S.faits[f]).length;
  g.couleurDe = (p) => {
    if (p === 'iris') return g.gris() && g.rendus() < 3 ? P.metal : P.primary;
    return g.gris() && !g.S.faits[PROPRE[p][1]] ? P.metal : P[PROPRE[p][0]];
  };
  g.toucherIris = () => {
    const f = g.tenu;
    if (!FLACONS.includes(f)) { g.ouvrir('iris'); if (g.gris() && g.rendus() < 3) g.dire('Iris essaie de parler... mais sa peau reste grise. Pauvre Iris !', 5); return; }
    g.retirer(f);
    g.S.faits[f] = true;
    g.etincelles(404, 250, [P.rouge, P.bleu, P.jaune, P.creme], 50);
    g.son('gagne');
    juice.punch(g.irisE, 'scale', 0.3, 0.6);
    g.dire(g.rendus() === 3 ? 'Iris retrouve toutes ses couleurs ! Elle te dit quelque chose, tout de suite.' : `Iris frissonne. Encore ${3 - g.rendus()} couleur${g.rendus() === 2 ? '' : 's'} ! Et une amie de la station n'est plus grise.`, 7);
    g.sauver();
  };
  const donner = (f, x, y) => { g.prendre(f); g.vole(f, x, y); };

  // ---------- Guichet ----------
  g.poserCouleur = (i) => { const m = g.memo.guichet; if (m.ligne.length > 3 || m.ligne.includes(i)) { g.son('non'); return; } m.ligne.push(i); g.son('mecanique'); };
  g.effacerCouleur = () => { g.memo.guichet.ligne.pop(); g.son('clic'); };
  g.essayerGuichet = () => {
    const m = g.memo.guichet;
    if (m.ligne.length < 4) { g.son('non'); g.dire('Il faut 4 couleurs.', 2); return; }
    const r = reponseGuichet(m.code, m.ligne);
    m.essais.push({ c: m.ligne, r });
    m.ligne = [];
    if (r[0] === 4) {
      g.fermerTout();
      g.victoire('guichet', 'Ding ! Le guichet crache un ticket, et un peu de poussière.');
      donner('ticket', 80, 480);
    } else if (m.essais.length > 7) { g.memo.guichet = { code: codeGuichet(), ligne: [], essais: [] }; g.rate('Trop d\'essais ! Le guichet change de code, et ricane.'); } else { g.son('indice'); for (let i = 0; i < r[0]; i++) tone({ type: 'sine', freq: 880 + i * 160, dur: 0.12, vol: 0.14, delay: 0.2 + i * 0.09 }); }
  };

  // ---------- Paires ----------
  g.retourner = (i) => {
    const m = g.memo.paires;
    if (m.attend || m.trouve[i] || m.ouvertes.includes(i)) return;
    m.ouvertes.push(i);
    juice.tween(m.vue, { [i]: 1 }, 0.25, juice.ease.outQuad);
    g.son('clic');
    if (m.ouvertes.length < 2) return;
    const [a, b] = m.ouvertes;
    m.attend = true;
    if (m.cartes[a] === m.cartes[b]) {
      juice.after(0.35, () => { m.trouve[a] = m.trouve[b] = true; m.ouvertes = []; m.attend = false; g.son('prend'); if (m.trouve.every(Boolean)) finPaires(); });
      return;
    }
    m.rates++;
    juice.after(0.85, () => {
      juice.tween(m.vue, { [a]: 0, [b]: 0 }, 0.25, juice.ease.outQuad);
      m.ouvertes = [];
      g.son('ferme');
      juice.after(0.3, () => { if (m.rates % 5 === 0 && !m.calme) melanger(m); else m.attend = false; });
    });
  };
  function melanger(m) { // deux cartes cachées changent de place, sous les yeux du joueur
    const la = rng.shuffle(m.cartes.map((_, i) => i).filter((i) => !m.trouve[i])).slice(0, 2);
    const [a, b] = la;
    const d = [((b % 4) - (a % 4)) * 108, (Math.floor(b / 4) - Math.floor(a / 4)) * 112];
    const ga = [0, 0];
    const gb = [0, 0];
    m.glisse = { [a]: ga, [b]: gb };
    g.son('mecanique');
    juice.tween(ga, { 0: d[0], 1: d[1] }, 0.7, juice.ease.outQuad);
    juice.tween(gb, { 0: -d[0], 1: -d[1] }, 0.7, juice.ease.outQuad, () => { [m.cartes[a], m.cartes[b]] = [m.cartes[b], m.cartes[a]]; m.glisse = {}; m.attend = false; });
  }
  function finPaires() {
    juice.after(0.5, () => {
      g.fermerTout();
      g.victoire('paires', 'Un tiroir s\'ouvre sous le jeu : une manivelle ! Elle doit aller quelque part.');
      donner('manivelle', 110, 600);
    });
  }

  // ---------- Wagons ----------
  g.remettreWagons = (muet) => {
    const w = NIVEAUX_WAGONS[g.S.codes3.wagons % NIVEAUX_WAGONS.length].map((c) => [...c]);
    g.memo.wagons = { w, pos: w.map(([x, y]) => [x, y]), sel: -1, fini: false };
    if (!muet) g.son('plouf');
  };
  const occupe = (w, x, y) => w.findIndex(([a, b, l, v]) => (v ? x === a && y >= b && y < b + l : y === b && x >= a && x < a + l));
  g.toucherWagon = (x, y) => {
    const m = g.memo.wagons;
    if (m.fini) return;
    const i = occupe(m.w, x, y);
    if (i >= 0) { m.sel = m.sel === i ? -1 : i; g.son('clic'); return; }
    if (m.sel < 0) { g.son('non'); return; }
    const [a, b, l, v] = m.w[m.sel];
    if (v ? x !== a : y !== b) { m.sel = -1; g.son('ferme'); return; }
    const q = v ? y : x;
    const p0 = v ? b : a;
    const p = q < p0 ? q : q - l + 1;
    if (!coupsWagons(m.w).some(([k, pp]) => k === m.sel && pp === p)) { g.son('non'); return; }
    m.w = poserWagon(m.w, [m.sel, p]);
    juice.tween(m.pos[m.sel], { [v ? 1 : 0]: p }, 0.2, juice.ease.outQuad);
    g.son('mecanique');
    if (m.sel !== 0 || p !== 4) return;
    m.fini = true;
    g.son('tresor');
    juice.after(0.25, () => juice.tween(m.pos[0], { 0: 7 }, 0.6, juice.ease.inQuad));
    juice.after(1, () => {
      g.fermerTout();
      g.victoire('wagons', 'L\'hippocampe file comme une flèche ! Il a laissé un flacon : du rouge tout pur.');
      donner('flaconR', 270, 420);
    });
  };
  let vuW = '';
  let cheminW = [];
  g.cheminWagons = () => { // calculé seulement quand la position change
    if (!g.memo.wagons) return null;
    const k = JSON.stringify(g.memo.wagons.w);
    if (k !== vuW) { vuW = k; cheminW = resoudreWagons(g.memo.wagons.w) || []; }
    return cheminW;
  };
  g.aideWagons = () => {
    const ch = g.cheminWagons();
    if (!ch) return 'Touche d\'abord le manège.';
    let { w } = g.memo.wagons;
    const la = ch.slice(0, 4).map((c) => {
      const [a, b, , v] = w[c[0]];
      const n = c[1] - (v ? b : a);
      w = poserWagon(w, c);
      return `${c[0] ? `wagon en colonne ${a + 1}, ligne ${b + 1}` : "l'hippocampe"} : ${Math.abs(n)} vers ${v ? (n > 0 ? 'le bas' : 'le haut') : n > 0 ? 'la droite' : 'la gauche'}`;
    });
    return `Encore ${ch.length} coups. Les prochains : ${la.join(' ; ')}. Reviens ici pour la suite.`;
  };

  // ---------- Rayon ----------
  g.tournerMiroir = (i) => {
    const r = g.memo.lasers;
    if (r.fini) return;
    r.miroirs[i] = 1 - r.miroirs[i];
    juice.tween(r.angle, { [i]: angle(r.miroirs[i]) }, 0.15, juice.ease.outQuad);
    const k = rayon(r);
    const n = r.cristaux.filter((x) => k.cases.includes(x)).length;
    tone({ type: 'sine', freq: 360 + n * 130, dur: 0.16, vol: 0.2, vary: 0 });
    if (!k.gagne) return;
    r.fini = true;
    g.sale = true;
    g.son('tresor');
    juice.flash(P.lueur, 0.4, 0.4);
    juice.after(1.1, () => { g.fermerTout(); g.victoire('lasers', 'La lumière traverse tout le palais ! Dans le grand miroir, des reflets bougent tout seuls...'); });
  };

  // ---------- Reflets ----------
  g.denoncer = (i) => {
    const m = g.memo.reflets;
    if (m.trouves.includes(i)) return;
    if (!m.faux.includes(i)) { m.trouves.pop(); g.rate('Ce reflet-là dit la vérité. Les autres rigolent, et un menteur se cache à nouveau.'); return; }
    m.trouves.push(i);
    g.son('prend');
    if (m.trouves.length < 5) return;
    juice.after(0.7, () => { g.fermerTout(); g.victoire('reflets', 'Démasqués ! Le grand miroir s\'ouvre comme une porte. Derrière : les coulisses.'); });
  };

  // ---------- Tubes ----------
  g.remettreTubes = () => { const m = g.memo.tubes; m.tubes = m.depart.map((t) => [...t]); m.sel = -1; g.son('plouf'); };
  g.tube = (i) => {
    const m = g.memo.tubes;
    if (m.fini) return;
    if (m.sel < 0) { if (m.tubes[i].length) { m.sel = i; g.son('ouvre'); } else g.son('non'); return; }
    const a = m.sel;
    m.sel = -1;
    if (a === i) { g.son('ferme'); return; }
    const n = verser(m.tubes, a, i);
    if (!n) { if (m.tubes[i].length) { m.sel = i; g.son('clic'); } else g.son('non'); return; }
    for (let k = 0; k < n; k++) tone({ type: 'sine', freq: 300 + k * 70, to: 480 + k * 80, dur: 0.09, vol: 0.18, delay: k * 0.07 });
    if (!tubesFinis(m.tubes)) return;
    m.fini = true;
    g.son('tresor');
    juice.after(0.9, () => {
      g.fermerTout();
      g.victoire('tubes', 'Chaque couleur est rangée ! Sacha remplit un flacon de bleu pour Iris.');
      donner('flaconB', 200, 360);
    });
  };

  // ---------- Vitrail : on peut glisser le doigt ----------
  g.verre = (i, appui) => {
    const m = g.memo.picross;
    if (!m || m.fini || i < 0) return;
    if (appui) m.mode = (m.cases[i] + 1) % 3;
    if (m.cases[i] === m.mode || (!appui && m.mode && m.cases[i])) return; // en glissant, on ne recouvre rien
    m.cases[i] = m.mode;
    tone({ type: 'sine', freq: m.mode === 1 ? 620 : 330, dur: 0.06, vol: 0.14 });
    const but = lettres(g.S.codes3.vitrail);
    if (!m.cases.every((c, k) => (c === 1) === (but[k] === '#'))) return;
    m.fini = true;
    g.sale = true;
    g.son('tresor');
    juice.flash(P.secondary, 0.35, 0.4);
    juice.after(1.4, () => {
      g.fermerTout();
      g.victoire('picross', 'Le vitrail brille, et la cabine s\'ouvre ! Un rayon jaune remplit un flacon.');
      donner('flaconJ', 270, 540);
    });
  };

  // ---------- Cœur ----------
  g.tournerCadran = (i) => { g.memo.coeur[i] = (g.memo.coeur[i] + 1) % 10; g.son('mecanique'); };
  g.essayerCoeur = () => {
    const c = g.S.codes3;
    if (![c.hippos, c.heure, c.nacelle, c.iris].every((v, i) => v === g.memo.coeur[i])) { g.rate('Clonk... Le cœur a un hoquet, puis s\'arrête.'); return; }
    g.fermerTout();
    g.lire('final3');
    g.victoire('coeur', 'Tic, tac, tic, tac ! Le voleur ouvre son œil... et il pleure une goutte d\'huile.');
    juice.shake(0.6);
    juice.after(3, () => { if (g.vue === 'sommet') { g.fermerTout(); g.ouvrir('doc', { doc: 'final3' }); } });
  };

  // ---------- Salle de jeux : les mini-jeux de réparation, pour des perles ----------
  g.arcade = () => {
    const n = g.niveau('jeux');
    const jouets = Object.keys(BUTIN).filter((id) => BUTIN[id].brise).slice(0, 3 + n * 2);
    g.reparer(`${rng.pick(jouets)}*`);
    g.zoom.arcade = true;
  };
  const reparer = g.repare;
  g.repare = (z) => {
    if (!z.arcade) { reparer(z); return; }
    z.fini = true;
    juice.flash(P.lueur, 0.3, 0.3);
    g.gain(T.lots[g.niveau('jeux')], W / 2, 420);
    g.son('gagne');
    g.dire('Gagné ! Les lumières clignotent de partout.', 3);
    juice.after(1, () => { if (g.zoom === z) g.fermer(); });
  };
}
