// Actions du chapitre 2 et mini-jeux de réparation. g.victoire, g.rate, g.gain, g.etincelles viennent de main.js.
import { juice, tone, rng } from '@kit/index.js';
import { P } from './dessin.js';
import { BUTIN } from './partie.js';
import { BIDONS, TENUS, ENDROITS, grilleLueurs, voisins, notePartition, tournerAnneaux } from './partie2.js';
import { nouveauReseau, allumees } from './zooms.js';
import { imageObjet, imageAffiche } from './zooms2.js';

const GAMME6 = [262, 294, 330, 392, 440, 523];
const GAMME5 = [262, 330, 392, 494, 587];
const W = 540;
export const JEUX = ['tuyaux', 'morceaux', 'accords', 'vis'];

export const memo2 = () => ({ adresse: [], bidons: null, balance: null, affiche: null, partition: [], noteJouee: -1, temoins: [[null, null, null, null], [null, null, null, null]], lueurs: null });

export function brancherActions(g, T) {
  const note = (f, d = 0.5) => { tone({ type: 'sine', freq: f, dur: d, vol: 0.28, vary: 0 }); tone({ type: 'triangle', freq: f * 2, dur: d * 0.6, vol: 0.09, vary: 0 }); };

  // Prépare une énigme quand sa fenêtre s'ouvre.
  g.preparer = (id) => {
    const m = g.memo;
    if (id === 'bidons' && !m.bidons) g.viderBidons(true);
    if (id === 'balance' && !m.balance) nouvelleBalance();
    if (id === 'affiche') { imageAffiche(); if (!m.affiche) melangerAffiche(); }
    if (id === 'lueurs' && !m.lueurs) m.lueurs = { ...grilleLueurs(0), n: 0 };
    if (id === 'anneaux') g.poserAnneaux();
  };

  // ---------- Place ----------
  g.toucheAdresse = (s) => {
    const m = g.memo.adresse;
    if (s === '<') { m.pop(); g.son('clic'); return; }
    if (s !== 'OK') { if (m.length < 2) { m.push(s); g.son('mecanique'); } return; }
    const n = Number(m.join(''));
    g.memo.adresse = [];
    if (n === g.S.codes2.habitants[2]) {
      g.fermerTout();
      g.lire('maren3');
      g.victoire('adresse', 'Ding dong ! Quelqu\'un descend l\'escalier en courant...');
      juice.after(1.6, () => { if (g.vue === 'place' && !g.zoom) g.ouvrir('doc', { doc: 'maren3' }); });
    } else {
      const i = g.S.codes2.habitants.indexOf(n);
      g.rate(i >= 0 ? `${['Barnabé', 'Dame Nacre', '', 'Le Maestro', 'Tante Sépia'][i]} : « Ce n'est pas ici, voyons ! »` : 'Personne à ce numéro. Un volet claque.');
    }
  };

  // ---------- Bidons ----------
  g.viderBidons = (muet) => {
    const [caps] = BIDONS[g.S.codes2.bidons];
    const e = [caps[0], 0, 0];
    g.memo.bidons = { e, vu: [...e], sel: -1, coups: 0 };
    if (!muet) g.son('plouf');
  };
  g.bidon = (i) => {
    const m = g.memo.bidons;
    const [caps, but] = BIDONS[g.S.codes2.bidons];
    if (m.sel < 0) { if (m.e[i]) { m.sel = i; g.son('ouvre'); } else g.son('non'); return; }
    const a = m.sel;
    m.sel = -1;
    const v = a === i ? 0 : Math.min(m.e[a], caps[i] - m.e[i]);
    if (!v) { g.son('ferme'); return; }
    m.e[a] -= v;
    m.e[i] += v;
    m.coups++;
    juice.tween(m.vu, { [a]: m.e[a], [i]: m.e[i] }, 0.4, juice.ease.outQuad);
    for (let k = 0; k < Math.min(v, 5); k++) tone({ type: 'sine', freq: 240 + k * 60, to: 420 + k * 70, dur: 0.09, vol: 0.18, delay: k * 0.07 });
    if (!m.e.includes(but)) return;
    juice.after(0.6, () => {
      if (g.S.resolu.huile) return;
      g.fermerTout();
      g.prendre('huile');
      g.victoire('huile', 'Abel : « Pile poil. Garde cette huile, elle éclaire très fort. Et... merci. »');
      g.vole('huile', 96, 600);
    });
  };

  // ---------- Balance : la fausse perle n'est fixée qu'à la fin, la chance n'aide pas ----------
  function nouvelleBalance() { g.memo.balance = { place: Array(9).fill(0), reste: [0, 1, 2, 3, 4, 5, 6, 7, 8], pesees: [], penche: 0 }; }
  g.perle = (i) => {
    const m = g.memo.balance;
    if (m.pesees.length < 2) { m.place[i] = m.place[i] === 0 ? -1 : m.place[i] < 0 ? 1 : 0; g.son('clic'); return; }
    if (m.reste.length === 1 && m.reste[0] === i) {
      g.fermerTout();
      g.prendre('billet');
      g.victoire('balance', 'Tante Sépia : « Tu as l\'œil ! Tiens, un billet de théâtre. Moi, j\'ai trop peur du fantôme. »');
      g.vole('billet', 440, 420);
    } else {
      const vraie = m.reste.find((x) => x !== i);
      nouvelleBalance();
      g.rate(`Raté ! C'était la ${vraie + 1}. Tante Sépia mélange et recommence.`);
    }
  };
  g.peser = () => {
    const m = g.memo.balance;
    const cote = (k) => m.place.map((p, i) => (p === k ? i : -1)).filter((i) => i >= 0);
    const la = [cote(-1), cote(1)];
    if (!la[0].length || la[0].length !== la[1].length) { g.son('non'); g.dire('Mets autant de perles à gauche qu\'à droite.', 3); return; }
    const cas = [[-1, m.reste.filter((i) => la[0].includes(i))], [1, m.reste.filter((i) => la[1].includes(i))], [0, m.reste.filter((i) => m.place[i] === 0)]];
    const max = Math.max(...cas.map(([, c]) => c.length));
    const [leger, reste] = rng.pick(cas.filter(([, c]) => c.length === max));
    m.reste = reste;
    const s = (x) => x.map((i) => i + 1).join(' ');
    m.pesees.push(leger ? `${s(la[leger < 0 ? 0 : 1])} plus léger que ${s(la[leger < 0 ? 1 : 0])}` : `${s(la[0])} pareil que ${s(la[1])}`);
    juice.tween(m, { penche: -leger }, 0.6, juice.ease.outBack); // le côté léger monte
    g.son(leger ? 'mecanique' : 'indice');
    g.sale = true;
  };

  // ---------- Affiche : taquin ----------
  function melangerAffiche() {
    const cases = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    const coups = [];
    let t = 8;
    let avant = -1;
    while (coups.length < T.melangeAffiche || t === 8) {
      const j = rng.pick(voisins(t, 3, 3).filter((x) => x !== avant));
      cases[t] = cases[j];
      cases[j] = 8;
      coups.push(t);
      avant = t;
      t = j;
    }
    g.memo.affiche = { cases, solution: coups.reverse(), fini: false };
  }
  g.glisser = (i) => {
    const m = g.memo.affiche;
    const t = m.cases.indexOf(8);
    if (m.fini || !voisins(t, 3, 3).includes(i)) { g.son('non'); return; }
    m.cases[t] = m.cases[i];
    m.cases[i] = 8;
    g.son('mecanique');
    if (!m.cases.every((p, k) => p === k)) return;
    m.fini = true;
    g.sale = true;
    g.son('tresor');
    juice.after(1.1, () => {
      g.fermerTout();
      g.victoire('affiche', g.S.faits.billet ? 'Une clé tombe de derrière l\'affiche ! La porte du théâtre s\'ouvre en grinçant.' : 'Une clé tombe de derrière l\'affiche ! Reste à convaincre Barnabé, le portier.');
    });
  };

  // ---------- Orgue ----------
  g.jouerLigne = (l) => {
    const la = l < 3 ? [0, 1, 2, 3].map((i) => notePartition(g.S.codes2.partition, l * 4 + i)) : g.memo.partition;
    la.forEach((v, i) => juice.after(0.05 + i * 0.32, () => { note(GAMME6[v], 0.45); g.memo.noteJouee = l * 4 + i; juice.after(0.28, () => { if (g.memo.noteJouee === l * 4 + i) g.memo.noteJouee = -1; }); }));
  };
  g.noter = (i) => {
    const m = g.memo;
    if (m.partition.length > 3) return;
    m.partition.push(i);
    note(GAMME6[i]);
    if (m.partition.length < 4) return;
    const juste = m.partition.every((v, k) => v === notePartition(g.S.codes2.partition, 12 + k));
    juice.after(0.6, () => {
      if (juste) {
        g.fermerTout();
        g.victoire('partition', 'L\'orgue tonne ! La trappe s\'ouvre... et Lou en sort en chantant. Le fantôme a laissé tomber quelque chose.');
        juice.shake(0.7, 14);
      } else { m.partition = []; g.rate('Couac ! Le Maestro se bouche les oreilles, avec ses huit bras.'); }
    });
  };

  // ---------- Suspects ----------
  g.choisir = (k, s) => { // passe au choix libre suivant, puis revient à « ? »
    const la = g.memo.temoins[k];
    let v = la[s] === null ? 0 : la[s] + 1;
    while (v < 4 && la.includes(v)) v++;
    la[s] = v > 3 ? null : v;
    g.son('mecanique');
  };
  g.accuser = () => {
    const [l, o] = g.memo.temoins;
    if (l.includes(null) || o.includes(null)) { g.son('non'); g.dire(`Il manque des réponses. Chaque endroit (${ENDROITS.length}) et chaque objet (${TENUS.length}) sert une fois.`, 4); return; }
    const s = g.S.codes2.temoins;
    const faux = l.filter((v, i) => v !== s.l[i]).length + o.filter((v, i) => v !== s.o[i]).length;
    if (faux) { g.rate('Les témoins secouent la tête. Quelque chose ne colle pas.'); return; }
    g.fermerTout();
    g.victoire('temoins', 'Tout colle : personne ne ment ! Alors qui ? De toutes petites traces mènent au vieux puits...');
  };

  // ---------- Anneaux ----------
  g.poserAnneaux = () => { g.S.anneaux ??= [...g.S.codes2.anneauxDepart]; if (!g.anneauPose) { g.anneauPose = true; g.anneauA = [...g.S.anneaux]; g.anneauCible = [...g.S.anneaux]; } };
  g.tournerAnneau = (b) => {
    const avant = g.S.anneaux;
    g.S.anneaux = tournerAnneaux(avant, b);
    g.S.anneaux.forEach((v, k) => { const d = (v - avant[k] + 6) % 6; g.anneauCible[k] += d > 3 ? d - 6 : d; });
    g.son('mecanique');
    tone({ noise: true, freq: 400, to: 150, dur: 0.35, vol: 0.2 });
    if (!g.S.anneaux.every((v, k) => v === g.S.codes2.anneaux[k])) return;
    juice.after(0.7, () => {
      if (g.S.resolu.anneaux) return;
      g.fermerTout();
      g.victoire('anneaux', 'Grrrrrr... Les anneaux s\'écartent. Tout en bas, quelqu\'un renifle.');
      juice.shake(0.9, 18);
    });
  };

  // ---------- Lanternes du nid ----------
  g.lueur = (i, appui) => {
    const m = g.memo.lueurs;
    if (!m || m.fini || i < 0) return;
    const k = m.trace.indexOf(i);
    const fin = m.trace.length - 1;
    if (k === fin) return;
    if (k >= 0) { // revenir en arrière : d'un pas en glissant, ou directement en touchant
      if (!appui && k !== fin - 1) return;
      m.trace.length = k + 1;
      g.son('ferme');
      return;
    }
    if (!voisins(m.trace[fin], m.w, m.h).includes(i)) return;
    m.trace.push(i);
    tone({ type: 'sine', freq: 300 + m.trace.length * 26, dur: 0.14, vol: 0.2, vary: 0 });
    if (m.trace.length < m.cases.length) return;
    m.fini = true;
    g.sale = true;
    g.son('tresor');
    juice.flash(P.secondary, 0.35, 0.4);
    juice.after(1, () => {
      if (m.n < 2) { g.memo.lueurs = { ...grilleLueurs(m.n + 1), n: m.n + 1 }; g.sale = true; g.son('indice'); return; }
      if (g.S.resolu.lueurs) return;
      g.fermerTout();
      g.lire('final2');
      g.victoire('lueurs', 'Toute la grotte brille ! Le drap tombe... Ce n\'est qu\'un tout petit kraken !');
      juice.shake(0.6);
      juice.after(3.2, () => { if (g.vue === 'nid') { g.fermerTout(); g.ouvrir('doc', { doc: 'final2' }); } });
    });
  };

  // ---------- Réparations : un mini-jeu différent à chaque fois ----------
  const niveau = (id) => { const [a, b] = BUTIN[id.slice(0, -1)].t; return [9, 12, 16, 20, 25].indexOf(a * b); }; // 0 à 4
  g.reparer = (id, jeu) => {
    const n = niveau(id);
    const j = jeu || rng.pick(JEUX.filter((x) => x !== g.S.dernierJeu));
    g.S.dernierJeu = j;
    if (j === 'tuyaux') { const r = nouveauReseau(BUTIN[id.slice(0, -1)].t); g.ouvrir('tuyaux', { r, on: allumees(r), objet: id }); }
    if (j === 'morceaux') {
      const [w, h] = [[3, 2], [3, 3], [3, 3], [3, 4], [4, 4]][n];
      const cases = Array.from({ length: w * h }, (_, i) => i);
      do rng.shuffle(cases); while (cases.filter((p, i) => p === i).length > 1);
      imageObjet(id.slice(0, -1));
      g.ouvrir('morceaux', { w, h, cases, sel: -1, objet: id });
    }
    if (j === 'accords') {
      const seq = [];
      while (seq.length < [3, 4, 4, 5, 6][n]) { const x = rng.int(0, 4); if (x !== seq[seq.length - 1]) seq.push(x); }
      const z = { seq, saisi: 0, eclat: [0, 0, 0, 0, 0], joue: false, jeton: 0, objet: id };
      g.ouvrir('accords', z);
      juice.after(0.4, () => g.jouerAccords(g.zoom));
    }
    if (j === 'vis') {
      g.ouvrir('vis', { a: rng.range(0, 6), sens: 1, vitesse: T.vis.vitesse + n * T.vis.parNiveau, large: T.vis.large, cible: rng.range(0, 6.28), n: [3, 3, 4, 4, 5][n], faites: 0, objet: id });
    }
  };
  g.repare = (z) => {
    z.fini = true;
    const ok = z.objet.slice(0, -1);
    g.reparerObjet(z.objet);
    g.son('tresor');
    juice.flash(P.lueur, 0.3, 0.3);
    g.etincelles(W / 2, 480, [P.lueur, P.secondary, P.creme], 46);
    g.dire(`Réparé ! ${BUTIN[ok].nom} : ${g.prix(ok)} perles au tube.`, 4);
    juice.after(1, () => { if (g.zoom === z) g.fermer(); });
  };
  g.echanger = (z, i) => {
    if (z.fini) return;
    if (z.sel < 0) { z.sel = i; g.son('clic'); return; }
    if (z.sel !== i) { [z.cases[i], z.cases[z.sel]] = [z.cases[z.sel], z.cases[i]]; g.son('mecanique'); } else g.son('ferme');
    z.sel = -1;
    if (z.cases.every((p, k) => p === k)) g.repare(z);
  };
  const eclat = (z, i) => { z.eclat[i] = 1; juice.tween(z.eclat, { [i]: 0 }, 0.45, juice.ease.outQuad); note(GAMME5[i]); };
  g.jouerAccords = (z) => {
    if (!z || z.joue || z.fini || z.id !== 'accords') return;
    z.joue = true;
    z.saisi = 0;
    z.seq.forEach((x, i) => juice.after(0.2 + i * T.noteDuree, () => { if (g.zoom === z) eclat(z, x); }));
    juice.after(0.3 + z.seq.length * T.noteDuree, () => { z.joue = false; });
  };
  g.accord = (z, i) => {
    if (z.joue || z.fini) return;
    eclat(z, i);
    if (z.seq[z.saisi] !== i) { z.saisi = 0; g.son('non'); juice.after(0.7, () => { if (g.zoom === z) g.jouerAccords(z); }); return; }
    if (++z.saisi === z.seq.length) juice.after(0.3, () => { if (!z.fini) g.repare(z); });
  };
  const ecart = (a, b) => Math.abs(((a - b) % 6.2832 + 9.4248) % 6.2832 - 3.1416);
  g.visser = (z) => {
    if (z.fini) return;
    if (ecart(z.a, z.cible) > z.large + 0.06) { g.son('non'); juice.shake(0.2); return; } // raté : on réessaie, sans rien perdre
    z.faites++;
    z.sens *= -1;
    g.son('mecanique');
    tone({ type: 'triangle', freq: 440 + z.faites * 110, dur: 0.2, vol: 0.22, vary: 0 });
    z.cible = (z.cible + rng.range(1.6, 4.6)) % 6.2832;
    if (z.faites >= z.n) g.repare(z);
  };
}
