// Simule une partie pour régler le rythme : node games/pipoute/outils/rythme.mjs [lunes]
import { ECO, ETAGES, prixNiveau, prixLune, gainObjet, parSeconde, nouvelEtage, nombre } from '../economie.js';
const lunes = +(process.argv[2] ?? 0);
for (const [nom, main] of [['actif', 0.7], ['tranquille', 0.3]]) {
  const e = [nouvelEtage()];
  let or = 0, t = 0, dernier = 0, achats = 0;
  const lignes = [];
  while (t < 6 * 3600) {
    t++;
    const haut = e.length - 1;
    or += parSeconde(e, lunes) + gainObjet(haut, e[haut].niveau, lunes) * (main + 1 / ECO.periodeLoup * 0.7);
    for (let k = 0; k < 3; k++) {
      const cible = e.length < ETAGES.length ? ETAGES[e.length].pousse : prixLune(lunes);
      if (or >= cible) {
        or -= cible;
        lignes.push(`${((t - dernier) / 60).toFixed(1)}`);
        dernier = t;
        if (e.length === ETAGES.length) { console.log(`${nom} : total ${(t / 60).toFixed(0)} min, achats ${achats}, étapes (min) ${lignes.join(' ')}, niveaux ${e.map((x) => x.niveau)}, ${nombre(parSeconde(e, lunes))}/s`); t = 1e9; break; }
        e.push(nouvelEtage());
        continue;
      }
      // meilleur achat : temps de retour le plus court, s'il se rembourse avant l'étape
      let best = null;
      e.forEach((x, i) => {
        const taux = (x.aide ? 1 / ECO.periodeAide : 0) + (i === haut ? main + 0.3 : 0);
        const p = prixNiveau(i, x.niveau), g = (gainObjet(i, x.niveau + 1, lunes) - gainObjet(i, x.niveau, lunes)) * taux;
        if (g && (!best || p / g < best.r)) best = { r: p / g, p, f: () => x.niveau++ };
        if (!x.aide) { const ga = gainObjet(i, x.niveau, lunes) / ECO.periodeAide, pa = ETAGES[i].aide; if (!best || pa / ga < best.r) best = { r: pa / ga, p: pa, f: () => { x.aide = true; } }; }
      });
      if (best && or >= best.p && best.r < 400) { or -= best.p; best.f(); achats++; } else break;
    }
  }
}
