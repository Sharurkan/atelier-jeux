// La guilde : des chasseurs frappent à la porte, on les recrute, ils travaillent seuls et montent de rang. Règles seulement, sans écran.
// Ils ne se battent jamais : aucune équipe à changer, et aucun choix à regretter (tout le monde finit par venir).
export const GUILDE = {
  portail: 10, // elle ouvre une fois ce portail atteint
  places: 2, // au niveau 1, puis une de plus par niveau
  niveaux: [3, 6, 10, 15, 21, 28, 36, 44, 52], // points de guilde (un par rang de chaque membre) pour passer aux niveaux 2 à 10
  // Prix en or, les mêmes à tous les portails : ce que ça coûte là où on y arrive d'habitude (mesuré avec equilibre.mjs).
  prix: [3500, 6000, 1e5, 1.5e6, 2e9, 1.5e10, 4e11, 1e14, 1e15], // recruter, selon le nombre de chasseurs ordinaires déjà là
  legende: { niveaux: [4, 8], prix: [3e8, 8e11] }, // niveaux où un légendaire se présente
  travail: { base: 1, chef: 10 }, // travail gagné par monstre vaincu
  rangs: [300, 1200, 3600, 9000, 20000], // travail pour chaque examen, d'Étain à Platine
  examen: [35000, 4.5e7, 5e9, 9e11, 5e15], // son prix pour le premier chasseur à l'avoir : payable vers les portails 17, 34, 43, 55 et 75
  fois: 2, // puis il double pour chaque chasseur qui a déjà ce rang
};
export const RANGS_G = ['Bois', 'Étain', 'Bronze', 'Argent', 'Or', 'Platine'];
const p = (x) => `${Math.round(x * 100)} %`;
// v : valeur du bonus, du rang Bois au rang Platine.
export const RECRUES = [
  { id: 'forge', nom: 'Brann', metier: 'Forgeron', coul: '#ff8a3a', v: [0.05, 0.08, 0.12, 0.16, 0.2, 0.25], aide: (x) => `Forger coûte ${p(x)} de moins` },
  { id: 'soin', nom: 'Ysée', metier: 'Guérisseuse', coul: '#5fe08a', v: [0.03, 0.05, 0.08, 0.11, 0.14, 0.18], aide: (x) => `+${p(x)} de vie après chaque monstre` },
  { id: 'eclaireur', nom: 'Tamo', metier: 'Pisteur', coul: '#4fd8d8', v: [0.08, 0.13, 0.18, 0.23, 0.29, 0.35], aide: (x) => `Expéditions ${p(x)} plus courtes` },
  { id: 'marchande', nom: 'Odile', metier: 'Marchande', coul: '#ffc65c', v: [0.1, 0.18, 0.27, 0.37, 0.48, 0.6], aide: (x) => `+${p(x)} d’or en ton absence` },
  { id: 'maitre', nom: 'Aldric', metier: 'Maître d’armes', coul: '#ff6a6a', v: [0.1, 0.18, 0.27, 0.37, 0.48, 0.6], aide: (x) => `Tu gagnes ${p(x)} d’XP en plus` },
  { id: 'dresseuse', nom: 'Lira', metier: 'Dresseuse', coul: '#b58aff', v: [0.05, 0.09, 0.14, 0.2, 0.27, 0.35], aide: (x) => `Tes compagnons gagnent ${p(x)} d’XP en plus` },
  { id: 'alchimiste', nom: 'Nox', metier: 'Alchimiste', coul: '#8dff6a', v: [0.1, 0.17, 0.25, 0.33, 0.41, 0.5], aide: (x) => `${p(x)} de chance de doubler l’essence d’un monstre libéré` },
  { id: 'carto', nom: 'Séla', metier: 'Cartographe', coul: '#6ab8ff', v: [2, 3, 5, 7, 9, 12], aide: (x) => `+${x} s à chaque étage de la Tour` },
  { id: 'runes', nom: 'Doran', metier: 'Graveur de runes', coul: '#5fa8ff', v: [0.05, 0.09, 0.13, 0.18, 0.24, 0.3], aide: (x) => `Ta technique se charge ${p(x)} plus vite` },
  { id: 'astre', nom: 'Célène', metier: 'Astrologue', coul: '#ffe27a', legende: true, v: [0.04, 0.07, 0.1, 0.13, 0.16, 0.2], aide: (x) => `+${p(x)} d’éclats à chaque Éveil` },
  { id: 'lame', nom: 'Sans-Nom', metier: 'Lame errante', coul: '#ff4d74', legende: true, v: [0.08, 0.13, 0.19, 0.26, 0.33, 0.4], aide: (x) => `+${p(x)} de dégâts contre les gardiens` },
];
export const RECRUE = Object.fromEntries(RECRUES.map((r) => [r.id, r]));
const entier = (x, max = Infinity) => (Number.isFinite(x) && x >= 0 ? Math.min(max, Math.floor(x)) : 0);
export const guildeNeuve = () => ({ membres: {}, porte: null });

export function creerGuilde({ S, rng, emet }) {
  const lu = S.guilde ?? {}; // partie ancienne ou abîmée : on garde seulement ce qui est juste
  const G = S.guilde = guildeNeuve();
  for (const [id, m] of Object.entries(lu.membres ?? {})) if (RECRUE[id] && m) G.membres[id] = { r: entier(m.r, 5), t: entier(m.t) };
  if (Array.isArray(lu.porte)) { const l = [...new Set(lu.porte)].filter((id) => RECRUE[id] && !G.membres[id]); if (l.length) G.porte = l.slice(0, 2); }

  const ouverte = () => S.meilleur >= GUILDE.portail;
  const nb = () => Object.keys(G.membres).length;
  const points = () => { let n = 0; for (const id in G.membres) n += G.membres[id].r + 1; return n; };
  const niveau = () => { const n = points(); let k = 1; for (const x of GUILDE.niveaux) if (n >= x) k++; return k; };
  const places = () => Math.min(RECRUES.length, GUILDE.places + niveau() - 1);
  const libre = () => nb() < places();
  /** Bonus d'un métier, 0 s'il n'est pas dans la guilde. */
  const bonus = (id) => { const m = G.membres[id]; return m ? RECRUE[id].v[m.r] : 0; };
  const prix = (id) => { const l = RECRUES.filter((r) => r.legende).findIndex((r) => r.id === id); return l >= 0 ? GUILDE.legende.prix[l] : GUILDE.prix[RECRUES.filter((r) => !r.legende && G.membres[r.id]).length] ?? GUILDE.prix.at(-1); };
  const besoin = (id) => GUILDE.rangs[G.membres[id].r] ?? null; // null : rang Platine
  const pretExamen = (id) => { const b = besoin(id); return b !== null && G.membres[id].t >= b; };
  const prixExamen = (id) => { const { r } = G.membres[id]; let n = 0; for (const k in G.membres) if (G.membres[k].r > r) n++; return GUILDE.examen[r] * GUILDE.fois ** n; };
  const suivant = () => GUILDE.niveaux[niveau() - 1] ?? null;
  /** Le moins cher de ce qui attend (recrue à la porte, examen prêt), ou l'infini. */
  const moinsCher = () => Math.min(...(G.porte && libre() ? G.porte.map(prix) : []), ...Object.keys(G.membres).filter(pretExamen).map(prixExamen));
  const attend = () => ouverte() && S.or >= moinsCher(); // seulement si on peut payer : sinon le point rouge resterait allumé après un Éveil

  /** On frappe à la porte dès qu'une place est libre : deux chasseurs, ou un légendaire. Celui qu'on ne prend pas reviendra. */
  function visite() {
    if (!ouverte() || G.porte || !libre()) return;
    const n = niveau();
    const dehors = RECRUES.filter((r) => !G.membres[r.id]);
    const leg = dehors.filter((r) => r.legende);
    const legendes = RECRUES.filter((r) => r.legende);
    const venu = leg.find((r) => n >= GUILDE.legende.niveaux[legendes.indexOf(r)]);
    const l = dehors.filter((r) => !r.legende);
    if (venu) G.porte = [venu.id];
    else if (l.length) { const a = rng.pick(l); const b = l.filter((x) => x !== a); G.porte = b.length ? [a.id, rng.pick(b).id] : [a.id]; } else return;
    emet('guildePorte', { ids: G.porte, legende: !!venu });
  }
  function recrute(i) {
    const id = G.porte?.[i];
    if (!id || !libre()) return emet('refus');
    const c = prix(id);
    if (S.or < c) return emet('refus');
    const avant = niveau();
    S.or -= c;
    G.membres[id] = { r: 0, t: 0 };
    G.porte = null;
    emet('guildeRecrue', id);
    if (niveau() > avant) emet('guildeNiveau', niveau());
    visite();
  }
  /** L'examen réussit toujours : il suffit d'avoir assez travaillé. */
  function examen(id) {
    const m = G.membres[id];
    if (!m || !pretExamen(id)) return emet('refus');
    const c = prixExamen(id);
    if (S.or < c) return emet('refus');
    const avant = niveau();
    S.or -= c;
    m.t -= besoin(id);
    m.r++;
    emet('guildeRang', { id, r: m.r });
    if (niveau() > avant) emet('guildeNiveau', niveau());
    visite();
  }
  /** Chaque monstre vaincu fait avancer tout le monde. Le travail en trop est gardé pour le rang suivant. */
  function travaille(n) {
    for (const id in G.membres) {
      const m = G.membres[id];
      if (m.r >= 5) continue;
      const avant = m.t >= GUILDE.rangs[m.r];
      m.t += n;
      if (!avant && m.t >= GUILDE.rangs[m.r]) emet('guildeExamen', id);
    }
  }
  return { ouverte, nb, points, niveau, places, libre, bonus, prix, besoin, pretExamen, prixExamen, suivant, moinsCher, attend, visite, recrute, examen, travaille };
}
