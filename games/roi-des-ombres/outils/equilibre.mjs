// Joue la partie toute seule et dit quand chaque portail tombe : node games/roi-des-ombres/outils/equilibre.mjs [heures] [portails des Éveils, ex : 25,32,40 ; ou auto : quand on n'avance plus depuis 12 min] [tour]
// JOUR=2 : heures de jeu par jour, avec les quêtes du Système finies et leur coffre ouvert. GRAINE=3 : un autre tirage (toujours comparer plusieurs graines).
// Le temps affiché est le temps réel du joueur : la vitesse ×3 le raccourcit. BILAN=1 : une ligne par demi-heure seulement.
const D = process.env.VERSION ?? '..'; // dossier d'une autre version à comparer
const { creerPartie, TUNING } = await import(`${D}/logique.js`);
const { MEUBLES } = await import(`${D}/palais.js`);
const { TALENTS } = await import(`${D}/donnees.js`);
// Essayer d'autres réglages sans toucher au jeu : REGLAGE='{"tour":{"pasDoux":0.4},"sf":[5,3]}' (sf : coût des talents sans limite)
const { sf, ...reglage } = JSON.parse(process.env.REGLAGE ?? '{}');
for (const [k, v] of Object.entries(reglage)) Object.assign(TUNING[k], v);
if (sf) for (const x of Object.values(TALENTS)) if (x.max === Infinity) x.cout = (r) => Math.round(sf[0] + sf[1] * r ** (sf[2] ?? 1));
const BILAN = !!process.env.BILAN;
const dire = (x) => { if (!BILAN) console.log(x); };
const AUTO = process.argv[3] === 'auto';
const eveils = (AUTO ? '' : process.argv[3] ?? '').split(',').filter(Boolean).map(Number);
let debut = 0;
let g = +process.env.GRAINE || 7;
const next = () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rng = { next, range: (a, b) => a + (b - a) * next(), pick: (a) => a[Math.floor(next() * a.length)], chance: (p) => next() < p };
let replis = 0;
let meuble = null; // le prochain meuble du palais
let essaiTour = 0; // la Tour : un essai toutes les 90 s, dit quand chaque dizaine tombe
const TOUR = process.argv[4] === 'tour';
let t = 0;
let progres = 0; // dernier portail neuf de cette vie
let ligne = 0;
const JOUR = +process.env.JOUR || 0;
const EXPE = +process.env.EXPE || 0; // EXPE=1 : relance les trois expéditions, de tant d'heures
const P = creerPartie({ rng, ...(EXPE && { horloge: () => 1.7e12 + t * 1000 }), ...(JOUR && { horloge: () => 1.7e12 + (t * 24000) / JOUR }), emet: (k, d) => {
  if (k === 'repli') replis++;
  if (k === 'tourGagne' && d.n % 10 === 0) dire(`   ${(t / 60).toFixed(1)} min  TOUR ${d.n}  (portail ${P.S.portail})`);
  if (k === 'arme') dire(`   ${(t / 60).toFixed(1)} min  arme ${d.id}`);
  if (k === 'mythe') console.log(`   ${(t / 3600).toFixed(2)} h  DIEU ${d.id}, niveau ${d.niv}  (portail ${P.S.portail})`);
  if (k === 'portail') progres = t;
  if (k === 'portail') dire(`${(t / 60).toFixed(1).padStart(7)} min  portail ${d}  niv ${P.S.niv}  force ${P.S.force} vita ${P.S.vita} agi ${P.S.agi}  replis ${replis}  ombres ${Object.keys(P.S.ombres).length}  essence ${P.S.essence}  équipe ${P.S.equipe.map((i) => i + P.S.ombres[i].niv).join(' ')}`);
} });
const fin = (+process.argv[2] || 3) * 3600;
let pas = 0;
for (; t < fin; t += 1 / 20 / (P.M.vitesse?.() ?? 1)) {
  pas++;
  if (BILAN && t >= ligne) { ligne += +process.env.BILAN * 1800; const S = P.S; console.log(`${(t / 3600).toFixed(1).padStart(5)} h  record ${S.meilleur}  tour ${S.tour}  éveils ${S.eveils}  rangs ${Object.values(S.talents).reduce((x, y) => x + y, 0)}  ombres ${S.equipe.map((i) => S.ombres[i].niv).join(' ')}  attaque ${P.M.attaque().toExponential(1)}${process.env.GUILDE ? `  guilde niv ${P.M.guilde.niveau()} ${Object.values(S.guilde.membres).map((m) => 'EDCBAS'[m.r]).join('')}` : ''}`); }
  P.maj(1 / 20);
  if (EXPE && pas % 200 === 0) for (let l = 0; l < 3; l++) { if (P.S.missions[l] && P.M.reste(l) <= 0) P.A.rentre(l); if (!P.S.missions[l]) { const L = Object.keys(P.S.ombres).filter((id) => !P.S.equipe.includes(id) && !P.M.enMission(id)).sort((a, z) => P.M.force([z], l) - P.M.force([a], l)).slice(0, 3); if (L.length) P.A.part(l, EXPE, L); } }
  if (JOUR && pas % 200 === 0) { for (let i = 0; i < 3; i++) if (P.S.quetes.liste[i]?.fait >= P.S.quetes.liste[i]?.but && !P.S.quetes.liste[i].prise) P.A.prendQuete(i); if (P.S.quetes.prets) P.A.ouvreCoffre(); }
  if (process.env.GUILDE && pas % 200 === 0) { // GUILDE=1 : recrute et fait passer les examens dès que l'or le permet
    const G = P.S.guilde;
    if (G.porte && P.M.guilde.libre() && P.S.or >= P.M.guilde.prix(G.porte[0])) P.A.recrute(0);
    for (const id in G.membres) if (P.M.guilde.pretExamen(id) && P.S.or >= P.M.guilde.prixExamen(id)) P.A.examen(id);
  }
  if (process.env.PALAIS && pas % 200 === 0 && P.M.palais.ouvert()) { // PALAIS=1 : achète les meubles Nuit et Royal, du moins cher au plus cher
    meuble = MEUBLES.flatMap((m) => [0, 1].filter((s) => !P.M.palais.eu(m.id, s)).map((s) => [m.id, s, P.M.palais.prix(m.id, s)])).sort((a, b) => a[2] - b[2])[0];
    if (meuble && P.S.or >= meuble[2]) { P.A.pose(meuble[0], meuble[1]); dire(`   ${(t / 3600).toFixed(2)} h  portail ${P.S.portail}  palais ${meuble.join(' ')}`); meuble = null; }
  }
  if (P.R.choix && !(P.R.choix.pause > 0)) P.S.ombres[P.R.choix.id] ? (P.S.portail % 2 ? P.A.nourrit() : P.A.absorbe()) : P.A.leve();
  if (P.R.rencontre) P.A.repond(P.R.rencontre.type === 'marchand' ? -1 : 0);
  if (TOUR && P.S.meilleur >= 8 && t > essaiTour && P.R.phase === 'combat' && !P.R.ennemi.special) { P.A.monte(); essaiTour = t + 90; }
  if (P.R.ennemi?.regle === 'doigt') P.A.tape();
  if (pas % 20 === 0) {
    if ((AUTO ? t - progres > 720 && P.S.portail >= 20 && P.M.eclats() > 0 : eveils.length && P.S.portail >= eveils[0]) && !P.R.choix) {
      progres = t;
      eveils.shift();
      P.A.eveille();
      if (process.env.FAVEUR) P.A.faveur(process.env.FAVEUR); // FAVEUR=lame VOEU=trio
      if (process.env.VOEU) P.A.voeu(process.env.VOEU);
      P.A.repart();
      for (let ok = true; ok;) { // achète toujours le talent accessible le moins cher
        const [id] = Object.keys(TALENTS).filter((i) => P.M.ouvert(i) && (P.M.prixTalent(i) ?? 1e9) <= P.S.eclats).sort((a, b) => P.M.prixTalent(a) - P.M.prixTalent(b));
        ok = !!id;
        if (id) P.A.apprend(id);
      }
      dire(`=== Éveil ${P.S.eveils} à ${(t / 60).toFixed(0)} min (tour de ${((t - debut) / 60).toFixed(0)} min), talents ${JSON.stringify(P.S.talents)}`);
      debut = t;
    }
    if (P.R.charge >= 1) P.A.technique();
    const c = ['force', 'vita', 'agi', 'crit'].filter((k) => P.S[k] < 50 || k === 'force' || k === 'vita').map((k) => [P.M.cout(k), () => P.A.ameliore(k)]);
    c.push([P.M.coutArme(P.S.arme), () => P.A.forge()]);
    const portee = 400 * P.M.orMonstre() * P.M.multOr();
    const garde = (meuble && meuble[2] < portee / 4) || (process.env.GUILDE && P.M.guilde.moinsCher() < portee); // il économise pour la guilde ou un meuble, si c'est à sa portée
    for (let i = 0; i < 5 && !garde; i++) { c.sort((a, b) => a[0] - b[0]); if (P.S.or >= c[0][0]) { c[0][1](); c[0][0] *= 1.15; } }
  }
}
