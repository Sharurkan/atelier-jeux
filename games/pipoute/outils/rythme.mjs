// Simule un long voyage pour régler le rythme : node games/pipoute/outils/rythme.mjs [lunes]
// Joueuse qui achète au mieux, fait environ un vœu par minute et améliore « La Grande Lune » et « La Main douce ».
globalThis.location = { search: '', pathname: '' }; // le kit attend un navigateur
const noel = process.argv[2] === 'noel'; // node …/rythme.mjs noel : le sapin de 24 étages
const { evenement, ECO_NOEL, ECO, debutMonde, etage, prixNiveau, prixLune, gainObjet, recolteAide, parSeconde, nouvelEtage, nombre, CONSTELLATIONS, prixConstellation } = await import('../economie.js');
evenement.noel = noel;
const but = noel ? 1 : +(process.argv[2] ?? 16);
for (const [nom, main, voeux] of [['active', 0.8, 1], ['tranquille', 0.3, 0.4]]) {
  const e = [nouvelEtage()];
  const ciel = { lune: 0, main: 0 };
  let or = 0, t = 0, dernier = 0, lunes = 0, pous = 0, long = 0, dernierEtage = 0;
  const lignes = [];
  while (t < 200 * 3600 && lunes < but) {
    t++;
    pous += (voeux * 3 * (1 + lunes * 0.35)) / 60;
    for (const id of ['lune', 'main']) { const p = prixConstellation(CONSTELLATIONS.find((c) => c.id === id), ciel[id]); if (pous >= p) { pous -= p; ciel[id]++; } }
    const mult = ECO.parLune ** lunes * 1.2 ** ciel.lune * (1 + Math.min(60, t / 1200) * ECO.album) * (1 + ECO.oracle * (lunes + Math.min(30, Math.sqrt(2 * voeux * t / 60))));
    const haut = e.length - 1, jalon = noel && e.length % 4 === 0 && !lignes.some((l) => l.startsWith(`${e.length}:`)) && lignes.push(`${e.length}: ${(t / 60).toFixed(0)} min`), mainK = main * (1 + ciel.main * 0.5) * 1.5; // 1,5 : rares et étoiles filantes
    or += parSeconde(e, mult) + gainObjet(haut, e[haut].niveau, mult) * (mainK + 0.3);
    for (let k = 0; k < 12; k++) {
      const lune = e.length === debutMonde(lunes + 1);
      const cible = lune ? prixLune(lunes) : etage(e.length).pousse;
      if (or >= cible) {
        or -= cible;
        long = Math.max(long, t - dernierEtage); dernierEtage = t;
        if (lune) { lignes.push(`${((t - dernier) / 60).toFixed(0)}(max ${(long / 60).toFixed(0)})`); dernier = t; long = 0; lunes++; break; }
        e.push(nouvelEtage());
        continue;
      }
      let best = null;
      for (let i = Math.max(0, haut - 9); i < e.length; i++) {
        const x = e[i], taux = (x.aide ? 1 / ECO.periodeAide : 0) + (i === haut ? mainK + 0.3 : 0);
        const p = prixNiveau(i, x.niveau), g = (gainObjet(i, x.niveau + 1, mult) - gainObjet(i, x.niveau, mult)) * taux;
        if (g && (!best || p / g < best.r)) best = { r: p / g, p, f: () => x.niveau++ };
        if (!x.aide) { const pa = etage(i).aide, r = pa / recolteAide(i, { niveau: x.niveau, aide: true }, mult); if (!best || r < best.r) best = { r, p: pa, f: () => { x.aide = true; } }; }
      }
      if (best && or >= best.p && best.r < 400) { or -= best.p; best.f(); } else break;
    }
  }
  console.log(`${nom} : ${lunes} lunes en ${(t / 3600).toFixed(1)} h, minutes par lune : ${lignes.join(' ')}`);
  console.log(`   niveaux du haut ${e.slice(-8).map((x) => x.niveau)}, ciel ${JSON.stringify(ciel)}, ${nombre(or)}`);
}
