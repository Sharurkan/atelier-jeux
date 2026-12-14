// Joue toute la partie avec de vrais clics et vérifie que le chapitre se termine.
// node games/station-neree/outils/partie.mjs [graines, défaut "1,2,3"] [dossier de captures]
import { createServer } from 'vite';
import { chromium } from 'playwright';

const BIDONS = [[[8, 5, 3], 4], [[10, 7, 3], 5], [[12, 8, 5], 6], [[9, 7, 4], 6], [[11, 7, 4], 2]]; // copie de partie2.js
function cheminBidons([caps, but]) {
  const file = [[[caps[0], 0, 0], []]];
  const vu = new Set([file[0][0].join()]);
  while (file.length) {
    const [e, ch] = file.shift();
    if (e.includes(but)) return ch;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const v = a === b ? 0 : Math.min(e[a], caps[b] - e[b]);
      const n = [...e]; n[a] -= v; n[b] += v;
      if (v && !vu.has(n.join())) { vu.add(n.join()); file.push([n, [...ch, [a, b]]]); }
    }
  }
  throw new Error('bidons impossibles');
}

const graines = (process.argv[2] || '1,2,3').split(',');
const dossier = process.argv[3];
// SITE=https://... : teste une version construite ou en ligne au lieu du dossier.
const server = process.env.SITE ? null : await createServer({ logLevel: 'error', server: { port: 5202, hmr: false } });
await server?.listen();
const base = process.env.SITE || server.resolvedUrls.local[0];
const nav = await chromium.launch();
let echec = false;

const compte = {}; // mini-jeux de réparation rencontrés
async function jouer(graine) {
  const c = await nav.newContext({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  const erreurs = [];
  p.on('pageerror', (e) => erreurs.push(e.message));
  await p.goto(`${base}games/station-neree/?test&touch&solutions&seed=${graine}`);
  await p.waitForFunction(() => window.__game?.ready);
  const r = await p.evaluate(() => { const b = document.querySelector('canvas').getBoundingClientRect(); return { x: b.x, y: b.y, k: b.width / 540 }; });
  const etat = () => p.evaluate(() => window.__game.state());
  const pas = (n) => p.evaluate((k) => window.__game.step(k), n);
  let clics = 0;
  let images = 0;
  const avance = async (n) => { images += n; await pas(n); };
  const toucher = async (id, attente = 50) => { // environ un clic par seconde
    let s = await etat();
    if (s.rideau) { await avance(60); s = await etat(); }
    const z = s.zones.find((q) => q.id === id);
    if (!z) throw new Error(`zone absente : ${id} (écran ${s.ecran} ${s.vue} ${s.zoom}) parmi ${s.zones.map((q) => q.id)}`);
    await p.mouse.move(r.x + z.x * r.k, r.y + z.y * r.k);
    await p.mouse.down();
    await avance(3);
    await p.mouse.up();
    await avance(attente);
    clics++;
    return etat();
  };
  const a = async (id) => (await etat()).zones.some((z) => z.id === id);
  const fermer = async () => { while ((await etat()).zoom) await toucher('fermer'); };
  const baseSta = async (aile = 0) => { await fermer(); while ((await etat()).ecran !== 'base') { await toucher('nav', 70); await fermer(); } const s = await etat(); if (s.aile === aile) return; if (s.aile) await toucher('trappe', 70); if (aile) await toucher(aile === 2 ? 'echelle' : 'trappe', 70); };
  const aller = async (lieu, dedans) => { await baseSta(['ville', 'theatre', 'puits'].includes(lieu) ? 1 : ['carnaval', 'palais', 'granderoue'].includes(lieu) ? 2 : 0); await toucher('nav'); await toucher(`va${lieu}`, 80); if (dedans) await toucher(dedans, 80); };
  const ramasser = async () => { for (;;) { const z = (await etat()).zones.find((q) => /^t\d+$/.test(q.id)); if (!z) return; await toucher(z.id); } };
  const jouerReparation = async (q) => {
    compte[q.zoom] = (compte[q.zoom] || 0) + 1;
    if (q.zoom === 'tuyaux') {
      const { cases, solution } = q.z.r;
      for (let i = 0; i < cases.length; i++) { let v = cases[i]; while (v !== solution[i]) { if ((await etat()).z?.r?.fini) return; v = ((v << 1) | (v >> 3)) & 15; await toucher(`c${i}`, 25); } }
    } else if (q.zoom === 'morceaux') {
      const la = [...q.z.cases];
      for (let i = 0; i < la.length; i++) if (la[i] !== i) { const j = la.indexOf(i); await toucher(`m${i}`, 15); await toucher(`m${j}`, 25); [la[i], la[j]] = [la[j], la[i]]; }
    } else if (q.zoom === 'accords') {
      await avance(40);
      while ((await etat()).z.joue) await avance(10);
      for (const n of q.z.seq) await toucher(`acc${n}`, 25);
    } else if (q.zoom === 'vis') {
      for (let k = 0; k < 400; k++) {
        const { z } = await etat();
        if (!z || z.fini) return;
        const d = Math.abs(((z.a + z.sens * z.vitesse * 0.02 - z.cible) % 6.2832 + 15.708) % 6.2832 - 3.1416);
        if (d < z.large * 0.6) await toucher('visser', 10); else await avance(4);
      }
    } else throw new Error(`mini-jeu inconnu : ${q.zoom}`);
  };
  const reparer = async () => {
    for (;;) {
      const s = await etat();
      if (!s.pieces.atelier || !Object.keys(s.butin).some((b) => b.endsWith('*'))) return;
      await baseSta();
      await toucher('atelier');
      let q = await toucher('reparer');
      if (!q.zones.some((z) => z.id.endsWith('*'))) return fermer(); // Boulon a été plus rapide
      q = await toucher(q.zones.find((z) => /^r.*\*$/.test(z.id)).id);
      await jouerReparation(q);
      await avance(90);
      await fermer();
    }
  };
  const vendre = async () => { await baseSta(); await toucher('tube'); let s = await etat(); if (s.zones.some((z) => z.id === 'toutvendre')) await toucher('toutvendre'); s = await etat(); for (const z of s.zones.filter((q) => /^v.*\*$/.test(q.id)).reverse()) for (let k = s.butin[z.id.slice(1)]; k > 0; k--) await toucher(z.id); await fermer(); };
  const LIEUX = { epave: 'entrer', grotte: 'passage', module: 'sortie7', ville: 'entrerM', theatre: 'porteT', puits: 'descendre', carnaval: 'entrerC', palais: 'grandM', granderoue: 'vitrail' };
  let tournees = 0;
  const payer = async (piece, prix) => { // gagner ce qu'il faut puis faire les travaux
    const niveau = (await etat()).pieces[piece];
    for (let k = 0; (await etat()).perles < prix; k++) {
      if (k > 40) throw new Error(`argent impossible pour ${piece}`);
      tournees++;
      for (const l of Object.keys(LIEUX)) {
        const s = await etat();
        if (l === 'epave' ? !s.resolu.includes('vannes') : l === 'grotte' ? s.pieces.labo < 1 : l === 'module' ? s.pieces.labo < 2 : ['ville', 'theatre', 'puits'].includes(l) ? s.pieces.hangar < { ville: 1, theatre: 2, puits: 3 }[l] : s.pieces.quai < { carnaval: 1, palais: 2, granderoue: 3 }[l]) continue;
        if (l === 'epave' && s.pieces.quai) continue; // plus rentable ailleurs
        await aller(l);
        await ramasser();
        if (await a(LIEUX[l]) && (l !== 'module' || s.resolu.includes('maths')) && (l !== 'theatre' || (s.resolu.includes('affiche') && s.faits.billet)) && (l !== 'palais' || s.resolu.includes('reflets')) && (l !== 'granderoue' || s.resolu.includes('picross'))) { await toucher(LIEUX[l], 80); await ramasser(); }
      }
      await reparer();
      await vendre();
    }
    await baseSta(['hangar', 'cuisine', 'musique', 'dortoir'].includes(piece) ? 1 : ['quai', 'jeux', 'boutique', 'nurserie'].includes(piece) ? 2 : 0);
    await toucher(piece);
    const s = await toucher('ameliorer', 80);
    if (s.pieces[piece] !== niveau + 1) throw new Error(`travaux refusés : ${piece}`);
    await fermer();
  };
  const photo = async (n) => { if (dossier) await p.screenshot({ path: `${dossier}/partie-${graine}-${n}.png` }); };
  const regler = async (ids, vals, max) => { for (let i = 0; i < vals.length; i++) for (let k = 0; k < vals[i] % max; k++) await toucher(`${ids}${i}`, 20); };
  const verifier = async (id) => { if (!(await etat()).resolu.includes(id)) throw new Error(`énigme non résolue : ${id}`); };
  // INDICES=1 : achète les 3 indices de l'énigme en cours, puis rouvre sa fenêtre.
  const indices = async (id) => { if (!process.env.INDICES) return; await fermer(); const { objectif } = await etat(); await toucher('aide'); for (let i = 0; i < 3; i++) await toucher('indice'); await photo(`indice-${objectif}`); await fermer(); await toucher(id); };
  const etapes = [];
  const note = async (n) => { etapes.push(`${n} ${(images / 3600).toFixed(1)} min`); await photo(etapes.length); };

  try {
    const { codes } = await etat();
    await toucher('carnet1'); await fermer();
    await toucher('vannes'); await toucher('levier');
    if ((await etat()).resolu.length) throw new Error('mauvais code accepté');
    await regler('vanne', codes.vannes, 6); await toucher('levier', 90); await verifier('vannes'); await note('vannes');
    await aller('epave'); await toucher('statue'); await fermer(); await toucher('tonneau'); await toucher('serrure');
    await regler('roue', codes.porte.perm.map((v, i) => (v - i + 5) % 5), 5); await toucher('ouvrirp', 90); await verifier('porte'); await note('porte');
    await payer('atelier', 60);
    await aller('epave', 'entrer'); await toucher('journal'); await fermer(); await toucher('tiroir'); await toucher('coffre');
    const code = `${codes.heure[0]}${String(codes.heure[1]).padStart(2, '0')}${24 - codes.brasPerdus}`;
    for (const k of code) await toucher(`k${k}`, 20);
    await toucher('kOK', 160); await verifier('coffre'); await fermer(); await note('coffre');
    await baseSta(); await toucher('atelier'); await toucher('assembler');
    for (const o of ['manche', 'ressort', 'lame']) await toucher(`o${o}`, 50);
    await avance(60); await verifier('pince');
    await aller('epave'); await toucher('sacpince'); await toucher('filet', 90);
    if (!(await etat()).pieuvres.includes('boulon')) throw new Error('Boulon toujours au filet');
    await note('Boulon');
    await payer('aquarium', 120);
    await payer('labo', 190); await note('lampe');
    await aller('grotte'); await toucher('masque', 60);
    for (let t = 0; t < 3; t++) {
      let s = await etat();
      while (s.joue || !s.melodie) { await avance(30); s = await etat(); }
      for (const n of [...s.melodie].reverse()) await toucher(`cristal${n}`, 25);
      await avance(120);
    }
    await verifier('echo'); await note('masque');
    await toucher('passage', 80);
    for (const i of (await etat()).meduses) await toucher(`meduse${i}`);
    await avance(150); await verifier('meduses');
    await toucher('bouteille'); await fermer(); await toucher('sacpince'); await toucher('glace');
    if (!(await etat()).objets.includes('cristal')) throw new Error('cristal non pris');
    await note('cristal');
    await payer('labo', 520); await note('scaphandre');
    await aller('module'); await toucher('sacbadge'); await toucher('lecteur', 90); await toucher('vitre');
    for (let t = 0; t < 3; t++) await toucher(`rep${(await etat()).maths}`);
    await avance(60); await verifier('maths'); await note('Encre');
    await toucher('sortie7', 80); await toucher('consigne'); await fermer(); await toucher('radio');
    await regler('bouton', [codes.cloche, codes.fresque, 5, codes.irisRadio], 10); await toucher('emettre', 160); await verifier('radio');
    await toucher('fermer'); if ((await etat()).zoom !== 'fin') throw new Error('écran de fin absent');
    await photo('fin'); await fermer(); await note('FIN 1');

    // ---------- Chapitre 2 ----------
    const { codes2 } = await etat();
    await aller('epave'); await toucher('tonneau'); await toucher('entrer', 80); await toucher('tiroir');
    await payer('hangar', 300); await note('Nautile');
    await aller('ville'); await toucher('croquis'); await fermer(); await toucher('annuaire'); await fermer(); await toucher('sonnette');
    for (const k of String(codes2.habitants[2])) await toucher(`k${k}`, 20);
    await toucher('kOK', 160); await verifier('adresse'); await fermer();
    await toucher('entrerM', 80); await toucher('sacbouchon'); await toucher('baril'); await toucher('baril');
    for (const [a, b] of cheminBidons(BIDONS[codes2.bidons])) { await toucher(`bidon${a}`, 15); await toucher(`bidon${b}`, 30); }
    await avance(80); await verifier('huile'); await note('huile');
    await toucher('sepia');
    for (const i of [0, 1, 2]) await toucher(`perle${i}`, 10);
    for (const i of [3, 4, 5]) { await toucher(`perle${i}`, 10); await toucher(`perle${i}`, 10); }
    await toucher('peser');
    let reste = (await etat()).memo.balance.reste;
    for (let i = 0; i < 9; i++) { // replacer : reste[0] à gauche, reste[1] à droite
      const but = i === reste[0] ? -1 : i === reste[1] ? 1 : 0;
      while ((await etat()).memo.balance.place[i] !== but) await toucher(`perle${i}`, 10);
    }
    await toucher('peser');
    reste = (await etat()).memo.balance.reste;
    if (reste.length !== 1) throw new Error('balance : il reste plusieurs perles');
    await toucher(`perle${reste[0]}`, 60); await verifier('balance'); await note('balance');
    await payer('hangar', 1100); await note('phares');
    await aller('theatre'); await toucher('sachuile'); await toucher('lanterne'); await toucher('sacbillet'); await toucher('portier');
    await toucher('affiche');
    for (const i of (await etat()).memo.affiche.solution) await toucher(`a${i}`, 8);
    await avance(120); await verifier('affiche'); await note('affiche');
    await toucher('porteT', 80); await toucher('saccuillere'); await toucher('maestro'); await toucher('orgue');
    for (const i of [12, 13, 14, 15]) await toucher(`n${(codes2.partition.mesure[i % 4] + codes2.partition.saut * Math.floor(i / 4)) % 6}`, 25);
    await avance(80); await verifier('partition'); await toucher('trappe'); await fermer(); await note('orgue');
    await aller('ville'); await toucher('suspects'); await photo('temoignages'); await toucher('fermer');
    for (const [k, vals] of [[0, codes2.temoins.l], [1, codes2.temoins.o]]) for (let i = 0; i < 4; i++) for (let n = 0; (await etat()).memo.temoins[k][i] !== vals[i]; n++) { if (n > 5) throw new Error('témoins : choix impossible'); await toucher(`q${k}${i}`, 8); }
    await toucher('accuser', 90); await verifier('temoins'); await note('suspects');
    await payer('hangar', 2200); await note('treuil');
    await aller('puits'); await toucher('oriolP'); await fermer(); await toucher('sacpince'); await toucher('chaine'); await toucher('anneaux');
    const { tours } = await etat();
    for (let b = 0; b < 3; b++) for (let n = 0; n < tours[b]; n++) await toucher(`tour${b}`, 15);
    await avance(90); await verifier('anneaux'); await note('anneaux');
    await toucher('descendre', 80); await toucher('fantome'); await toucher('tas');
    for (let n = 0; n < 3; n++) { for (const i of (await etat()).memo.lueurs.solution.slice(1)) await toucher(`l${i}`, 8); await avance(90); }
    await verifier('lueurs'); await avance(220); await toucher('fermer');
    if ((await etat()).zoom !== 'fin2') throw new Error('écran de fin 2 absent');
    await photo('fin2'); await fermer(); await note('FIN 2');

    // ---------- Chapitre 3 ----------
    const { codes3 } = await etat();
    await toucher('nav', 70); await toucher('nav', 90);
    if ((await etat()).zoom !== 'doc') throw new Error('lettre de Maren absente');
    await baseSta(); await toucher('iris'); await fermer();
    await payer('quai', 900); await note('méduse');
    await aller('carnaval'); await toucher('reglement'); await fermer(); await toucher('tickets'); await indices('tickets');
    const libres = []; // joue comme une personne : seulement des codes encore possibles
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) for (let d = 0; d < 6; d++) if (new Set([a, b, c, d]).size === 4) libres.push([a, b, c, d]);
    for (let n = 0; !(await etat()).resolu.includes('guichet'); n++) {
      const m = (await etat()).memo.guichet;
      const rep = (code, e) => { const b = e.filter((c, i) => c === code[i]).length; return [b, e.filter((c) => code.includes(c)).length - b].join(); };
      const choix = libres.find((c) => m.essais.every((e) => rep(c, e.c) === e.r.join()));
      for (const c of choix) await toucher(`g${c}`, 15);
      await toucher('essayer', 60);
      if (n > 7) throw new Error('guichet : trop d\'essais');
    }
    await toucher('sacticket'); await toucher('crabe'); await toucher('entrerC', 80); await note('guichet');
    await toucher('paires');
    { // une erreur de plus de 5 pour voir les cartes changer de place, puis les vraies paires
      for (let k = 0; k < 5; k++) { const { cartes } = (await etat()).memo.paires; const j = cartes.findIndex((c) => c !== cartes[0]); await toucher('p0', 10); await toucher(`p${j}`, 150); }
      while (!(await etat()).resolu.includes('paires')) {
        const m = (await etat()).memo.paires;
        if (m.attend) { await avance(20); continue; }
        const i = m.trouve.indexOf(false);
        if (i < 0) { await avance(30); continue; }
        await toucher(`p${i}`, 12); await toucher(`p${m.cartes.findIndex((c, k) => k > i && c === m.cartes[i])}`, 40);
      }
    }
    await avance(60); await note('paires');
    await toucher('sacmanivelle'); await toucher('mecanisme', 70); await toucher('chevaux'); await indices('chevaux');
    for (let n = 0; !(await etat()).memo.wagons.fini; n++) {
      const s = await etat();
      const [i, q] = s.wagons[0];
      const [x, y, l, v] = s.memo.wagons.w[i];
      const but = q > (v ? y : x) ? q + l - 1 : q;
      await toucher(`w${y * 6 + x}`, 10); await toucher(`w${v ? but * 6 + x : y * 6 + but}`, 20);
      if (n > 30) throw new Error('wagons : trop de coups');
    }
    await avance(120); await verifier('wagons'); await note('hippocampe');
    await baseSta(); await toucher('sacflaconR'); await toucher('iris', 60); if (!(await etat()).faits.flaconR) throw new Error('flacon refusé');
    for (const q of ['jeux', 'boutique', 'nurserie']) await payer(q, { jeux: 700, boutique: 800, nurserie: 900 }[q]);
    await baseSta(2); const avant = (await etat()).perles; await jouerReparation(await toucher('jouer')); await avance(100); await fermer();
    if ((await etat()).perles < avant + 60) throw new Error('salle de jeux : rien gagné');
    await payer('quai', 2600); await note('boussole');
    await aller('palais'); await toucher('pendule'); await fermer(); await toucher('lampeL'); await indices('lampeL');
    { const r3 = (await etat()).memo.lasers; for (const i in r3.solution) if (!(await etat()).memo.lasers.fini && r3.miroirs[i] !== r3.solution[i]) await toucher(`r${i}`, 20); }
    await avance(100); await verifier('lasers'); await note('rayon');
    await toucher('grandM'); await indices('grandM'); for (const i of (await etat()).memo.reflets.faux) await toucher(`f${i}`, 20);
    await avance(80); await verifier('reflets'); await note('reflets');
    await toucher('grandM', 80); await toucher('journalR'); await fermer(); await toucher('machine'); await indices('machine');
    for (const [a, b] of (await etat()).memo.tubes.solution) { await toucher(`u${a}`, 10); await toucher(`u${b}`, 20); }
    await avance(90); await verifier('tubes'); await note('tubes');
    await payer('quai', 4800); await note('ailes');
    await aller('granderoue'); await toucher('sacmanivelle'); await toucher('boitier'); await toucher('vitrail'); await indices('vitrail');
    { const V = ['.##.##.#####################.#####...###.....#...', '..###...#####..#.#.#..#####...###...#####.#.#.#.#', '..##..#.####.###.###########.####.#..##..#...#...', '...#.....###...#####.#######...#....#.#....###...', '..###....#.#....###.....#...#..#..###.#.##.#####.'][codes3.vitrail]; for (let i = 0; i < 49; i++) if (V[i] === '#') await toucher(`v${i}`, 6); }
    await avance(120); await verifier('picross'); await note('vitrail');
    await baseSta(); for (const f of ['flaconB', 'flaconJ']) { await toucher(`sac${f}`); await toucher('iris', 60); }
    await toucher('iris'); await photo('iris3'); await fermer();
    await aller('granderoue', 'vitrail'); await toucher('rouage'); await toucher('rouage');
    for (const [i, v] of [codes3.hippos, codes3.heure, codes3.nacelle, codes3.iris].entries()) for (let n = 0; n < v; n++) await toucher(`cad${i}`, 15);
    await toucher('battre', 230); await verifier('coeur'); await toucher('fermer');
    if ((await etat()).zoom !== 'fin3') throw new Error('écran de fin 3 absent');
    await photo('fin3'); await fermer(); await note('FIN 3');
    if ((await etat()).objectif !== 'libre') throw new Error('il reste un objectif après la fin');
  } catch (e) { echec = true; console.log(`✗ graine ${graine} : ${e.message}`); await photo('echec'); }
  if (erreurs.length) { echec = true; console.log(`  erreurs : ${erreurs.slice(0, 5).join(' | ')}`); }
  const s = await etat();
  console.log(`graine ${graine} : ${clics} clics, ${tournees} tournées, ${s.perles} perles, +${s.revenu}/min\n  ${etapes.join(', ')}`);
  await c.close();
}
if (process.env.DEBUG) console.log(BIDONS.map(cheminBidons).map((x) => x.length));
for (const s of graines) await jouer(s);
console.log('réparations :', JSON.stringify(compte));
await nav.close();
await server?.close();
process.exit(echec ? 1 : 0);
