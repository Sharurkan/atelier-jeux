// Joue toute la partie avec de vrais clics et vérifie que le chapitre se termine.
// node games/station-neree/outils/partie.mjs [graines, défaut "1,2,3"] [dossier de captures]
import { createServer } from 'vite';
import { chromium } from 'playwright';

const graines = (process.argv[2] || '1,2,3').split(',');
const dossier = process.argv[3];
// SITE=https://... : teste une version construite ou en ligne au lieu du dossier.
const server = process.env.SITE ? null : await createServer({ logLevel: 'error', server: { port: 5202, hmr: false } });
await server?.listen();
const base = process.env.SITE || server.resolvedUrls.local[0];
const nav = await chromium.launch();
let echec = false;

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
  const baseSta = async () => { await fermer(); while ((await etat()).ecran !== 'base') await toucher('nav', 70); };
  const aller = async (lieu, dedans) => { await baseSta(); await toucher('nav'); await toucher(`va${lieu}`, 80); if (dedans) await toucher(dedans, 80); };
  const ramasser = async () => { for (;;) { const z = (await etat()).zones.find((q) => /^t\d+$/.test(q.id)); if (!z) return; await toucher(z.id); } };
  const reparer = async () => {
    for (;;) {
      const s = await etat();
      if (!s.pieces.atelier || !Object.keys(s.butin).some((b) => b.endsWith('*'))) return;
      await baseSta();
      await toucher('atelier');
      let q = await toucher('reparer');
      if (!q.zones.some((z) => z.id.endsWith('*'))) return fermer(); // Boulon a été plus rapide
      q = await toucher(q.zones.find((z) => /^r.*\*$/.test(z.id)).id);
      const { cases, solution } = q.reseau;
      for (let i = 0; i < cases.length; i++) { let v = cases[i]; while (v !== solution[i]) { if ((await etat()).zoom !== 'tuyaux') break; v = ((v << 1) | (v >> 3)) & 15; await toucher(`c${i}`, 25); } }
      await avance(90);
      await fermer();
    }
  };
  const vendre = async () => { await baseSta(); await toucher('tube'); let s = await etat(); if (s.zones.some((z) => z.id === 'toutvendre')) await toucher('toutvendre'); s = await etat(); for (const z of s.zones.filter((q) => /^v.*\*$/.test(q.id)).reverse()) for (let k = s.butin[z.id.slice(1)]; k > 0; k--) await toucher(z.id); await fermer(); };
  const LIEUX = { epave: 'entrer', grotte: 'passage', module: 'sortie7' };
  let tournees = 0;
  const payer = async (piece, prix) => { // gagner ce qu'il faut puis faire les travaux
    const niveau = (await etat()).pieces[piece];
    for (let k = 0; (await etat()).perles < prix; k++) {
      if (k > 40) throw new Error(`argent impossible pour ${piece}`);
      tournees++;
      for (const l of Object.keys(LIEUX)) {
        const s = await etat();
        if (l === 'epave' ? !s.resolu.includes('vannes') : l === 'grotte' ? s.pieces.labo < 1 : s.pieces.labo < 2) continue;
        await aller(l);
        await ramasser();
        if (await a(LIEUX[l]) && (l !== 'module' || s.resolu.includes('maths'))) { await toucher(LIEUX[l], 80); await ramasser(); }
      }
      await reparer();
      await vendre();
    }
    await baseSta();
    await toucher(piece);
    const s = await toucher('ameliorer', 80);
    if (s.pieces[piece] !== niveau + 1) throw new Error(`travaux refusés : ${piece}`);
    await fermer();
  };
  const photo = async (n) => { if (dossier) await p.screenshot({ path: `${dossier}/partie-${graine}-${n}.png` }); };
  const regler = async (ids, vals, max) => { for (let i = 0; i < vals.length; i++) for (let k = 0; k < vals[i] % max; k++) await toucher(`${ids}${i}`, 20); };
  const verifier = async (id) => { if (!(await etat()).resolu.includes(id)) throw new Error(`énigme non résolue : ${id}`); };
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
    await photo('fin'); await fermer(); await note('FIN');
  } catch (e) { echec = true; console.log(`✗ graine ${graine} : ${e.message}`); await photo('echec'); }
  if (erreurs.length) { echec = true; console.log(`  erreurs : ${erreurs.slice(0, 5).join(' | ')}`); }
  const s = await etat();
  console.log(`graine ${graine} : ${clics} clics, ${tournees} tournées, ${s.perles} perles, +${s.revenu}/min\n  ${etapes.join(', ')}`);
  await c.close();
}
for (const s of graines) await jouer(s);
await nav.close();
await server?.close();
process.exit(echec ? 1 : 0);
