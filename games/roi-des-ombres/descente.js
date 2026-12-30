// Le donjon à étapes, à l'écran : cartes de pouvoirs, portes, panneau de combat, écran d'entrée et de fin.
import { mots, enAnglais } from './anglais.js';
import { fx2d, juice, sfx, tone, clamp } from '@kit/index.js';
import { ESP, MONDES } from './donnees.js';
import { DONJON, FAMILLES, RARES, POUVOIR, PORTES } from './donjon.js';
import { SOL, melange, precharge } from './decor.js';
import { halo, ligne, dur, rond, TAU } from './trait.js';
import { dessineMonstre } from './monstres.js';

const COUL_RARE = ['#9fb0d8', '#5fb8ff', '#ffb02e'];

export function creerDescente({ ctx, S, R, M, A, o }) {
  const { txt, cadre, jauge, annonce, texte, court, sauver, ouvreEcran, ex, ey, herosX, W, PAL, CARTE, DOUX, pct, anim } = o;
  const B = { diff: 0, quitte: 0, t: 0, relu: 0 }; // difficulté choisie, confirmation pour quitter, temps depuis le dernier écran, prochaine relecture des effets
  const chemin = new Array(DONJON.salles + 1).fill(null); // la porte prise à chaque salle, pour l'affichage
  const effets = []; // effet cumulé des pouvoirs : [nom, valeur]

  // Texte sur plusieurs lignes, coupé une seule fois.
  const coupes = new Map();
  function lignes(s, x, y, large, t, coul, pas = t + 4, gras = 600) {
    const cle = `${enAnglais()}${s}|${large}|${t}`;
    let l = coupes.get(cle);
    if (!l) {
      l = [''];
      txt('', x, y, t, coul, 'center', gras);
      for (const mot of mots(s)) { const e = l.at(-1) ? `${l.at(-1)} ${mot}` : mot; if (ctx.measureText(e).width > large) l.push(mot); else l[l.length - 1] = e; }
      coupes.set(cle, l);
    }
    for (let i = 0; i < l.length; i++) txt(l[i], x, y + i * pas, t, coul, 'center', gras);
  }

  /** Signe d'une famille. */
  function signe(f, x, y, k, c = FAMILLES[f].coul) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.fillStyle = c;
    if (f === 'sang') { ctx.beginPath(); ctx.moveTo(0, -20); ctx.bezierCurveTo(6, -8, 15, 0, 15, 8); ctx.arc(0, 8, 15, 0, Math.PI); ctx.bezierCurveTo(-15, 0, -6, -8, 0, -20); ctx.fill(); ctx.fillStyle = '#ffffff90'; rond(ctx, -5, 9, 3, 5); ctx.fill(); }
    if (f === 'foudre') { dur(ctx, [4, -22, -13, 3, -2, 3, -6, 22, 14, -5, 2, -5]); ctx.fill(); }
    if (f === 'ombre') { ctx.beginPath(); ctx.moveTo(-15, 20); ctx.lineTo(-15, -4); ctx.arc(0, -4, 15, Math.PI, 0); ctx.lineTo(15, 20); ctx.lineTo(8, 13); ctx.lineTo(0, 20); ctx.lineTo(-8, 13); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#0b0814'; dur(ctx, [-9, -7, -2, -3, -9, 0]); ctx.fill(); dur(ctx, [9, -7, 2, -3, 9, 0]); ctx.fill(); }
    if (f === 'or') { rond(ctx, 0, 0, 18); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff3c4'; rond(ctx, 0, 0, 12); ctx.stroke(); dur(ctx, [0, -8, 6, 0, 0, 8, -6, 0]); ctx.fillStyle = '#fff3c4'; ctx.fill(); }
    ctx.restore();
  }

  /** Le signe d'une salle, fait pour l'arche d'une porte (une quarantaine de points autour de X, Y). */
  function embleme(type, X, Y) {
    ctx.fillStyle = '#ffffff';
    if (type === 'combat' || type === 'elite') for (const s of type === 'elite' ? [-1, 1, 0] : [-1, 1]) { ctx.save(); ctx.translate(X, Y); ctx.rotate(s * 0.7); ctx.fillStyle = s ? '#e8ecff' : '#ffd84d'; dur(ctx, [0, -40, 6, -30, 5, 14, -5, 14, -6, -30]); ctx.fill(); ctx.fillRect(-12, 14, 24, 5); ctx.fillRect(-3, 19, 6, 13); ctx.restore(); }
    if (type === 'repos') { ctx.fillStyle = '#9dffc4'; ctx.fillRect(X - 9, Y - 28, 18, 56); ctx.fillRect(X - 28, Y - 9, 56, 18); }
    if (type === 'autel') signe('sang', X, Y, 1.7);
    if (type === 'tresor') signe('or', X, Y, 1.7);
    if (type === 'garde' || type === 'chef') { ctx.fillStyle = type === 'chef' ? '#ffd257' : '#ff9aaa'; dur(ctx, [X - 34, Y + 20, X - 40, Y - 22, X - 18, Y - 2, X, Y - 34, X + 18, Y - 2, X + 40, Y - 22, X + 34, Y + 20]); ctx.fill(); }
  }
  function dessinePorte(type, x, y, w, h) { // une arche, et ce qui brille derrière
    const c = PORTES[type].coul;
    halo(ctx, x + w / 2, y + h / 2, w * 0.8, c, 0.55 + 0.12 * Math.sin(anim.t * 3 + x));
    const arche = (m) => { ctx.beginPath(); ctx.moveTo(x + m, y + h); ctx.lineTo(x + m, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2 - m, Math.PI, 0); ctx.lineTo(x + w - m, y + h); ctx.closePath(); };
    arche(0); ctx.fillStyle = '#3b3560'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#0b0814'; ctx.stroke();
    arche(12); ctx.fillStyle = melange(c, '#0b0814', 0.68); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = c; ctx.stroke();
    ctx.save();
    arche(12); ctx.clip();
    const X = x + w / 2; const Y = y + h * 0.56;
    halo(ctx, X, Y, 60, c, 0.8);
    embleme(type, X, Y);
    ctx.restore();
  }

  const EMET = {
    donjonCommence() { B.quitte = 0; B.relu = 0; chemin.fill(null); for (const m of R.donjon.mondes) precharge(MONDES[m].fond); annonce('Le donjon', `DIFFICULTÉ ${R.donjon.diff}  ·  ${DONJON.salles} SALLES`, PAL.secondary, 1.8); sfx.explode(); tone({ type: 'sawtooth', freq: 70, to: 40, dur: 1.2, vol: 0.2 }); juice.shake(0.6); },
    donjonCartes() { B.t = 0; anim.mort = anim.mort && { ...anim.mort, chef: false }; tone({ type: 'sine', freq: 440, to: 660, dur: 0.3, vol: 0.13 }); },
    donjonPortes() { B.t = 0; },
    donjonAutel() { B.t = 0; tone({ type: 'sawtooth', freq: 120, to: 80, dur: 0.7, vol: 0.14 }); },
    donjonPouvoir({ id, famille }) {
      const p = POUVOIR[id];
      const c = FAMILLES[p.f].coul;
      if (famille) { annonce(`Pacte : ${FAMILLES[famille].nom}`, FAMILLES[famille].bonus.toUpperCase(), c, 2.6); juice.flash(c, 0.4, 0.6); juice.shake(0.6); } else annonce(p.nom, p.aide.toUpperCase(), c, 1.4);
      fx2d.burst({ x: herosX, y: SOL - 110, count: famille ? 80 : 40, colors: [c, '#ffffff'], speed: [60, famille ? 460 : 320], life: [0.4, 1.1] });
      sfx.powerup();
    },
    donjonRepos(v) { texte(herosX, SOL - 240, `+${court(v)} vie`, { color: '#8dffb0', size: 30, life: 1.4 }); fx2d.burst({ x: herosX, y: SOL - 90, count: 40, colors: ['#8dffb0', '#ffffff'], speed: [40, 240], gravity: -160, life: [0.6, 1.2] }); sfx.powerup(); },
    donjonTresor(or) { texte(270, 300, `+${court(or)} or`, { color: '#ffc65c', size: 36, life: 1.5 }); fx2d.burst({ x: ex(), y: ey(), count: 70, colors: ['#ffc65c', '#fff0b8'], speed: [120, 520], gravity: 600, size: [3, 7], life: [0.6, 1.3], shape: 'circle' }); sfx.coin(); },
    donjonBloque(s) { texte(herosX, SOL - 190, s, { color: '#ffe9a0', size: 21, life: 0.7 }); tone({ type: 'triangle', freq: 900, to: 500, dur: 0.08, vol: 0.09 }); },
    donjonFantome() { fx2d.burst({ x: ex(), y: ey(), count: 12, colors: ['#b58aff', '#ffffff'], speed: [60, 260], life: [0.25, 0.5] }); },
    donjonFini(r) {
      B.t = 0;
      anim.mort = anim.mort && { ...anim.mort, chef: false };
      annonce(r.gagne ? 'Donjon vaincu !' : 'Fin de la descente', r.gagne ? `DIFFICULTÉ ${r.diff}` : 'TU GARDES TOUT CE QUE TU AS GAGNÉ', r.gagne ? PAL.secondary : PAL.danger, 2.2);
      if (r.gagne) { juice.flash('#ffd84d', 0.45, 0.7); sfx.powerup(); } else sfx.lose();
      juice.shake(0.7);
      sauver();
    },
    donjonSort() { sfx.click(); sauver(); },
  };

  // ---------- Boutons ----------
  const pret = () => B.t > 0.35; // le doigt qui finissait de taper ne choisit pas une carte par accident
  function boutons(b, lanceTech) {
    const d = R.donjon;
    const quitter = () => b('fuite', 150, 912, 240, 40, () => { if (B.quitte > 0) A.donjonQuitte(); else { B.quitte = 2.5; sfx.click(); } }, { genre: 'fin', texte: B.quitte > 0 ? 'Arrêter la descente ?' : 'Arrêter', taille: 17 });
    if (d.phase === 'combat') { b('tech', 386, 560, 142, 52, lanceTech, { genre: 'tech' }); quitter(); return; }
    if (d.phase === 'pouvoirs') { d.cartes.forEach((id, i) => b(`p${i}`, 16 + i * 171, 640, 166, 254, () => { if (pret()) A.donjonPouvoir(i); }, { genre: 'pouvoir', carte: id })); quitter(); return; }
    if (d.phase === 'autel') {
      b('oui', 280, 800, 236, 70, () => { if (pret()) A.donjonAutel(true); }, { genre: 'plein', texte: 'Accepter', coul: '#c4163a', taille: 23 });
      b('non', 24, 800, 236, 70, () => { if (pret()) A.donjonAutel(false); }, { genre: 'fin', texte: 'Refuser' });
      quitter();
      return;
    }
    if (d.phase === 'portes') { const n = d.portes.length; d.portes.forEach((type, i) => b(`g${i}`, n === 1 ? 151 : 24 + i * 254, 636, 238, 262, () => { if (pret()) { sfx.select(); A.donjonPorte(i); } }, { genre: 'porte', type })); quitter(); return; }
    if (d.phase === 'fin') {
      const suivante = d.res.gagne;
      b('sortir', 24, 868, 236, 64, () => { if (pret()) A.donjonQuitte(); }, { genre: 'fin', texte: 'Revenir à l’aventure' });
      b('encore', 280, 868, 236, 64, () => { if (!pret()) return; const n = suivante ? d.diff + 1 : d.diff; A.donjonQuitte(); A.donjon(Math.min(n, M.donjonMax())); }, { genre: 'plein', texte: suivante ? `Difficulté ${d.diff + 1}` : 'Recommencer', coul: '#c9402a', taille: 22 });
    }
  }
  function boutonsEntree(b) {
    const max = M.donjonMax();
    if (!B.diff || B.diff > max) B.diff = max;
    if (B.diff > 1) b('moins', 40, 472, 84, 64, () => { B.diff--; sfx.click(); }, { genre: 'fin', texte: '−', taille: 34 });
    if (B.diff < max) b('plus', 416, 472, 84, 64, () => { B.diff++; sfx.click(); }, { genre: 'fin', texte: '+', taille: 34 });
    b('descendre', 24, 780, 492, 74, () => { A.donjon(B.diff); if (R.donjon) ouvreEcran(null); }, { genre: 'plein', texte: 'Descendre', coul: '#c9402a', taille: 28 });
  }

  // ---------- Cartes ----------
  function bouton(q) {
    const { x, y, w, h } = q;
    const e = clamp(B.t * 5, 0, 1);
    if (q.genre === 'porte') {
      const p = PORTES[q.type];
      cadre(x, y, w, h, CARTE, p.coul, 16, 2.6);
      dessinePorte(q.type, x + w / 2 - 58, y + 16, 116, 146);
      txt(p.nom, x + w / 2, y + 190, 25, '#ffffff', 'center', 900, w - 20);
      lignes(p.aide, x + w / 2, y + 218, w - 28, 16, '#ffffffd0', 20);
      return;
    }
    carte(q.carte, x, y + (1 - e) * 26, w, h);
  }
  function carte(id, x, y, w, h) {
    const d = R.donjon;
    const p = POUVOIR[id];
    const F = FAMILLES[p.f];
    const n = d.pouvoirs[id] ?? 0;
    if (p.r) halo(ctx, x + w / 2, y + h / 2, 150, COUL_RARE[p.r], p.r === 2 ? 0.6 + 0.15 * Math.sin(anim.t * 5) : 0.3);
    cadre(x, y, w, h, melange(F.coul, '#0b0814', 0.8), COUL_RARE[p.r], 14, p.r === 2 ? 4 : 2.6);
    txt(RARES[p.r], x + w / 2, y + 20, 14, COUL_RARE[p.r], 'center', 900);
    halo(ctx, x + w / 2, y + 62, 46, F.coul, 0.5);
    signe(p.f, x + w / 2, y + 62, 1.25);
    txt(p.nom, x + w / 2, y + 108, 20, '#ffffff', 'center', 900, w - 14);
    lignes(p.aide, x + w / 2, y + 134, w - 20, 16, '#ffffffe0', 20);
    const f = Math.min(DONJON.bonus, d.fam[p.f] + 1);
    for (let i = 0; i < DONJON.bonus; i++) { rond(ctx, x + w / 2 - 16 + i * 16, y + h - 34, 5.5); ctx.fillStyle = i < f ? F.coul : '#ffffff28'; ctx.fill(); }
    txt(d.fam[p.f] === DONJON.bonus - 1 ? 'Déclenche le pacte !' : n ? `Tu en as ${n}` : `Famille ${F.nom}`, x + w / 2, y + h - 14, 14, d.fam[p.f] === DONJON.bonus - 1 ? '#ffe27a' : DOUX, 'center', 800);
  }

  // ---------- Chemin et effets, pendant le combat ----------
  const fois = (v) => `×${v.toFixed(v < 10 ? 1 : 0).replace('.', ',').replace(',0', '')}`;
  const fin = (v) => `${(v * 100).toFixed(1).replace('.', ',').replace(',0', '')} %`; // les soins sont sous 1 %
  const plus = (v) => `+${pct(v)}`;
  /** Force, vie et critique : mesurées avec puis sans le donjon, par les vraies formules. Le reste vient des dons déjà comptés. */
  function relis() {
    const d = R.donjon;
    const mesure = () => [M.attaque(), M.multOmbre(), M.vieMax(), M.crit()];
    const [a1, o1, v1, c1] = mesure();
    let sans;
    try { R.donjon = null; sans = mesure(); } finally { R.donjon = d; }
    const [a0, o0, v0, c0] = sans;
    const q = d.dons;
    const g = POUVOIR.peau.don.garde;
    const v = POUVOIR.voile.don.esquive;
    effets.length = 0;
    const note = (nom, val, dit) => { if (val > 0.0005) effets.push([nom, dit(val)]); };
    note('Attaque', a1 / a0 - 1, plus);
    if (S.equipe.length) note('Dégâts des ombres', o1 / o0 - 1, plus);
    note('Vie maximum', v1 / v0 - 1, plus);
    note('Coup critique', c1 - c0, plus);
    note('Vitesse d’attaque', q.vitesse, plus);
    note('Dégâts critiques', q.critD, plus);
    note('Dégâts reçus', 1 - (1 - g) ** ((q.garde ?? 0) / g), (x) => `−${pct(x)}`);
    note('Coups évités', 1 - (1 - v) ** ((q.esquive ?? 0) / v), pct);
    note('Vie par seconde', q.regen, fin);
    note('Vie par critique', q.vol, fin);
    note('Technique', q.technique, plus);
    note('Charge', q.charge, (x) => fois(1 + x));
    note('Critique des ombres', q.critO, plus);
    note('Ombres : coup double', Math.min(1, q.double ?? 0), pct);
    note('Coups rendus', q.epines, pct);
    note('Arc électrique', q.arc, pct);
    note('Frappes au doigt', q.tape, (x) => fois(1 + x));
    note('Coups annulés', d.bouclier, String);
    note('Vie par porte', q.route, pct);
    note('Or des salles', M.donjonMultOr() - 1, plus);
  }
  function dessineChemin(y) {
    const d = R.donjon;
    const pas = 51;
    const x0 = W / 2 - (pas * (DONJON.salles - 1)) / 2;
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff20'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + pas * (DONJON.salles - 1), y); ctx.stroke();
    if (d.salle > 1) { ctx.strokeStyle = '#ffc65c'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + pas * (d.salle - 1), y); ctx.stroke(); }
    ctx.lineCap = 'butt';
    for (let i = 1; i <= DONJON.salles; i++) {
      const x = x0 + (i - 1) * pas;
      const type = i === DONJON.salles ? 'chef' : i === DONJON.gardien ? 'garde' : chemin[i];
      const gros = i === DONJON.salles || i === DONJON.gardien;
      const ici = i === d.salle;
      const fait = i < d.salle;
      const c = type ? PORTES[type].coul : '#8f86c8';
      const t = (gros ? 23 : 19) + (ici ? 2 + Math.sin(anim.t * 4) : 0);
      if (ici) halo(ctx, x, y, 40, c, 0.7);
      if (gros) dur(ctx, [x, y - t, x + t, y, x, y + t, x - t, y]); else rond(ctx, x, y, t);
      ctx.fillStyle = fait || ici ? melange(c, '#0b0814', ici ? 0.45 : 0.72) : CARTE; ctx.fill();
      ctx.lineWidth = ici ? 3 : 2; ctx.strokeStyle = ici ? '#ffffff' : fait ? '#ffc65c' : gros ? '#ff4d74' : '#ffffff40'; ctx.stroke();
      if (type) {
        ctx.save(); ctx.globalAlpha = ici ? 1 : fait ? 0.85 : 0.5;
        ctx.translate(x, y + (gros ? 2 : 0)); ctx.scale(gros ? 0.3 : 0.36, gros ? 0.3 : 0.36);
        embleme(type, 0, 0);
        ctx.restore();
      } else txt(String(i), x, y + 1, 16, fait || ici ? '#ffffff' : '#ffffff90', 'center', 800);
    }
  }
  /** Les effets cumulés remplissent la place qui reste : en cases s'il y a de l'air, sinon en lignes serrées. */
  function dessineEffets(y0, y1) {
    const n = Math.min(9, effets.length);
    if (!n) return;
    const rangs = Math.ceil(n / 3);
    const large = (y1 - y0) / rangs >= 36;
    const pas = Math.min(large ? 50 : 24, (y1 - y0) / rangs);
    for (let i = 0; i < n; i++) {
      const [nom, val] = effets[i];
      const x = 16 + (i % 3) * 171;
      const y = y0 + Math.floor(i / 3) * pas;
      if (large) {
        cadre(x, y, 166, pas - 5, '#0b0814a0', '#ffffff25', 8, 1.4);
        txt(val, x + 83, y + (pas - 5) * 0.36, 19, '#8dffb0', 'center', 900, 150);
        txt(nom, x + 83, y + (pas - 5) * 0.76, 13, '#ffffffc0', 'center', 700, 154);
      } else {
        txt(nom, x + 2, y + pas / 2, 13, '#ffffffc0', 'left', 700, 108);
        txt(val, x + 164, y + pas / 2, 15, '#8dffb0', 'right', 900, 52);
      }
    }
  }

  // ---------- Panneau du bas ----------
  function vie(y) { const k = R.vie / M.vieMax(); jauge(24, y - 4, 492, 18, k, k < 0.3 ? PAL.danger : '#46d08a', PAL.muted); txt(`Vie ${pct(k)}`, W / 2, y + 6.5, 16, k > 0.56 ? '#06281a' : '#ffffff', 'center', 900); }
  function panneau() {
    const d = R.donjon;
    if (d.phase === 'combat') {
      const k = R.vie / M.vieMax();
      jauge(16, 572, 352, 14, k, k < 0.3 ? PAL.danger : '#46d08a', PAL.muted);
      txt(`${court(R.vie)} / ${court(M.vieMax())}`, 22, 600, 16, DOUX, 'left', 700);
      txt(`Vie ${pct(k)}`, 366, 600, 18, PAL.fg, 'right', 900);
      Object.entries(FAMILLES).forEach(([f, F], i) => {
        const x = 16 + i * 128;
        const on = M.donjonFamille(f);
        cadre(x, 626, 122, 44, on ? melange(F.coul, '#0b0814', 0.6) : CARTE, on ? F.coul : '#ffffff25', 9, 2);
        signe(f, x + 22, 648, 0.72, d.fam[f] ? F.coul : '#ffffff40');
        txt(F.nom, x + 42, 641, 15, d.fam[f] ? '#ffffff' : DOUX, 'left', 800);
        txt(on ? 'Pacte actif' : `${d.fam[f]} / ${DONJON.bonus}`, x + 42, 659, 13, on ? F.coul : DOUX, 'left', 700);
      });
      const l = Object.entries(d.pouvoirs);
      dessineChemin(704);
      if (!l.length) { txt('Bats ce monstre pour gagner ton premier pouvoir.', W / 2, 794, 18, DOUX, 'center', 600); txt('Tape sur l’ennemi et garde ta technique pour les durs.', W / 2, 822, 16, DOUX, 'center', 600); }
      l.forEach(([id, n], i) => {
        const x = 16 + (i % 3) * 171;
        const y = 738 + Math.floor(i / 3) * 39;
        const p = POUVOIR[id];
        const perdu = d.scelle === id;
        cadre(x, y, 166, 36, melange(FAMILLES[p.f].coul, '#0b0814', perdu ? 0.94 : 0.8), perdu ? '#ffffff30' : COUL_RARE[p.r], 7, 1.6);
        signe(p.f, x + 18, y + 18, 0.52, perdu ? '#ffffff50' : FAMILLES[p.f].coul);
        txt(p.nom, x + 34, y + 19, 15, perdu ? '#ffffff70' : '#ffffff', 'left', 800, n > 1 ? 100 : 126);
        if (n > 1) txt(`×${n}`, x + 158, y + 19, 16, '#ffe27a', 'right', 900);
      });
      if (l.length) dessineEffets(738 + Math.ceil(l.length / 3) * 39 + 4, 906);
    } else if (d.phase === 'pouvoirs') {
      txt('Choisis un pouvoir', W / 2, 584, 30, PAL.fg, 'center', 900);
      vie(608);
    } else if (d.phase === 'autel') {
      const p = POUVOIR[d.autel];
      txt('L’autel de sang', W / 2, 584, 30, '#ff8a96', 'center', 900);
      vie(608);
      cadre(24, 634, 492, 150, melange(FAMILLES[p.f].coul, '#0b0814', 0.8), COUL_RARE[p.r], 14, 3);
      signe(p.f, 80, 708, 1.6);
      txt(RARES[p.r], 140, 660, 15, COUL_RARE[p.r], 'left', 900);
      txt(p.nom, 140, 688, 25, '#ffffff', 'left', 900);
      txt(p.aide, 140, 718, 17, '#ffffffe0', 'left', 600, 364);
      txt(`Prix : ${pct(DONJON.autel)} de la vie qu’il te reste`, 140, 752, 18, '#ff8a96', 'left', 800);
    } else if (d.phase === 'portes') {
      const s = d.salle + 1;
      txt(d.portes.length === 1 ? (s === DONJON.salles ? 'La dernière porte' : 'Un gardien t’attend') : `Salle ${s} : choisis une porte`, W / 2, 584, 28, PAL.fg, 'center', 900);
      vie(608);
    } else if (d.phase === 'fin') {
      const r = d.res;
      txt(r.gagne ? 'Donjon vaincu !' : `Salle ${r.salle} atteinte`, W / 2, 590, 34, r.gagne ? PAL.secondary : '#ff8a96', 'center', 900);
      const l = [[`+${court(r.or)} or`, PAL.secondary]];
      if (r.essence) l.push([`+${r.essence} essence${r.essence > 1 ? 's' : ''}`, '#8ff0ff']);
      if (r.eclats) l.push([`+${r.eclats} éclats`, '#ffb0c0']);
      l.forEach(([t, c], i) => txt(t, W / 2 + (i - (l.length - 1) / 2) * 164, 636, 23, c, 'center', 900, 158));
      txt(r.premiere ? `Première victoire en difficulté ${r.diff} : la suivante est ouverte` : r.jour ? 'Première victoire du jour' : r.gagne ? 'Les éclats du jour sont déjà pris' : 'Tout ce que tu as gagné est à toi', W / 2, 672, 17, DOUX, 'center', 700, 500);
      const p = Object.entries(r.pouvoirs);
      txt(p.length ? 'Tes pouvoirs' : 'Aucun pouvoir cette fois', W / 2, 706, 17, PAL.fg, 'center', 800);
      p.slice(0, 9).forEach(([id, n], i) => { const x = 16 + (i % 3) * 171; const y = 724 + Math.floor(i / 3) * 42; const q = POUVOIR[id]; cadre(x, y, 166, 36, melange(FAMILLES[q.f].coul, '#0b0814', 0.8), COUL_RARE[q.r], 7, 1.6); signe(q.f, x + 18, y + 18, 0.52); txt(q.nom, x + 34, y + 19, 15, '#ffffff', 'left', 800, n > 1 ? 100 : 126); if (n > 1) txt(`×${n}`, x + 158, y + 19, 16, '#ffe27a', 'right', 900); });
    }
  }

  /** En haut de l'écran : la salle et le chemin. */
  function haut() {
    const d = R.donjon;
    txt(`Donjon · difficulté ${d.diff}`, W / 2, 24, 17, PAL.secondary, 'center', 900);
    for (let i = 1; i <= DONJON.salles; i++) {
      const x = W / 2 + (i - (DONJON.salles + 1) / 2) * 17;
      const gros = i === DONJON.gardien || i === DONJON.salles;
      const fait = i < d.salle || (i === d.salle && d.phase !== 'combat');
      ctx.fillStyle = fait ? '#ffc65c' : i === d.salle ? '#ffffff' : gros ? '#ff4d74a0' : '#ffffff50';
      if (gros) dur(ctx, [x, 36, x + 8, 44, x, 52, x - 8, 44]); else rond(ctx, x, 44, 4.5);
      ctx.fill();
    }
    txt(`Salle ${d.salle} sur ${DONJON.salles}`, W / 2, 64, 15, '#ffffffd0', 'center', 700);
  }

  function ecran() {
    const H = 960;
    ctx.fillStyle = '#080614';
    ctx.fillRect(0, 0, W, H);
    halo(ctx, W / 2, 250, 330, '#2f9f6c', 0.45);
    // une grande arche, le maître du donjon derrière
    ctx.save();
    ctx.beginPath(); ctx.moveTo(70, 440); ctx.lineTo(70, 250); ctx.arc(W / 2, 250, 200, Math.PI, 0); ctx.lineTo(470, 440); ctx.closePath();
    ctx.fillStyle = '#0f1a1c'; ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = '#332d58'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#8dffb080'; ctx.stroke();
    ctx.clip();
    halo(ctx, W / 2, 250, 220, '#4affa0', 0.4 + 0.08 * Math.sin(anim.t * 2));
    ctx.translate(W / 2 + 6, 432);
    dessineMonstre(ctx, ESP.creux, { t: anim.t, echelle: 1.08 });
    ctx.restore();
    ctx.fillStyle = '#080614a0'; ctx.fillRect(0, 0, W, 66);
    txt('Le donjon', 26, 40, 36, PAL.fg, 'left', 900);
    txt(S.donjon.max ? `Difficulté ${S.donjon.max} vaincue` : 'Jamais vaincu', 514, 42, 18, PAL.secondary, 'right', 800);
    cadre(24, 456, 492, 96, CARTE, PAL.secondary, 14, 2.2);
    txt(`Difficulté ${B.diff}`, W / 2, 492, 30, '#ffffff', 'center', 900);
    txt(B.diff > S.donjon.max ? 'Pas encore vaincue' : 'Déjà vaincue', W / 2, 526, 16, B.diff > S.donjon.max ? '#ffb0a0' : '#8dffb0', 'center', 700);
    const g = M.donjonEclats;
    [['Dix salles. Ta vie ne remonte pas entre elles.', PAL.fg], ['Chaque combat gagné : un pouvoir au choix parmi trois.', PAL.fg], ['Trois pouvoirs d’une même famille scellent un pacte.', PAL.fg], ['Les monstres sont à ta force : ce sont tes choix qui comptent.', DOUX]].forEach(([t, c], i) => { dur(ctx, [36, 588 + i * 28, 41, 593 + i * 28, 36, 598 + i * 28, 31, 593 + i * 28]); ctx.fillStyle = PAL.secondary; ctx.fill(); txt(t, 52, 593 + i * 28, 17, c, 'left', 600, 460); });
    const e = (B.diff > S.donjon.max ? g.premiere(B.diff) : 0) + (g.pris() ? 0 : g.jour());
    cadre(24, 706, 492, 60, '#241a10', '#ffc65c80', 10, 1.8);
    txt(e ? `Victoire : +${e} éclats` : 'Éclats du jour déjà pris', 42, 726, 19, e ? '#ffb0c0' : DOUX, 'left', 900);
    txt('De l’or et de l’essence à chaque salle, gardés même si tu perds', 42, 749, 15, DOUX, 'left', 600, 456);
  }
  function maj(dt) { B.t += dt; if (B.quitte > 0) B.quitte -= dt;
    const d = R.donjon;
    if (!d) return;
    chemin[d.salle] = d.porte;
    if ((B.relu -= dt) <= 0) { B.relu = 0.25; relis(); }
  }
  return { B, EMET, boutons, boutonsEntree, bouton, panneau, haut, ecran, maj };
}
