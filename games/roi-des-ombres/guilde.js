// La guilde : des chasseurs frappent à la porte, on les recrute, ils travaillent seuls et montent de rang. Règles seulement, sans écran.
// Ils ne se battent jamais : aucune équipe à changer, et aucun choix à regretter (tout le monde finit par venir).
export const GUILDE = {
  portail: 10, // elle ouvre une fois ce portail atteint
  places: 2, // au niveau 1, puis une de plus par niveau
  niveaux: [3, 6, 10, 15, 21, 28, 36, 44, 52], // points de guilde (un par rang de chaque membre) pour passer aux niveaux 2 à 10
  prix: 25, prixPas: 15, // recruter, en monstres : premier, puis de plus en plus
  legende: { niveaux: [4, 8], prix: [200, 400] }, // niveaux où un légendaire se présente
  travail: { base: 1, chef: 10 }, // travail gagné par monstre vaincu
  rangs: [300, 1200, 3600, 9000, 20000], // travail pour l'examen de D, C, B, A, S
  examen: [20, 45, 90, 170, 300], // son prix, en monstres
};
export const RANGS_G = ['E', 'D', 'C', 'B', 'A', 'S'];
const p = (x) => `${Math.round(x * 100)} %`;
// v : valeur du bonus, du rang E au rang S.
export const RECRUES = [
  { id: 'forge', nom: 'Brann', metier: 'Forgeron', coul: '#ff8a3a', v: [0.05, 0.08, 0.12, 0.16, 0.2, 0.25], aide: (x) => `Forger coûte ${p(x)} de moins` },
  { id: 'soin', nom: 'Ysée', metier: 'Guérisseuse', coul: '#5fe08a', v: [0.03, 0.05, 0.08, 0.11, 0.14, 0.18], aide: (x) => `+${p(x)} de vie après chaque monstre` },
  { id: 'eclaireur', nom: 'Tamo', metier: 'Éclaireur', coul: '#4fd8d8', v: [0.08, 0.13, 0.18, 0.23, 0.29, 0.35], aide: (x) => `Expéditions ${p(x)} plus courtes` },
  { id: 'marchande', nom: 'Odile', metier: 'Marchande', coul: '#ffc65c', v: [0.1, 0.18, 0.27, 0.37, 0.48, 0.6], aide: (x) => `+${p(x)} d’or en ton absence` },
  { id: 'maitre', nom: 'Garen', metier: 'Maître d’armes', coul: '#ff6a6a', v: [0.1, 0.18, 0.27, 0.37, 0.48, 0.6], aide: (x) => `Tu gagnes ${p(x)} d’XP en plus` },
  { id: 'dresseuse', nom: 'Lira', metier: 'Dresseuse', coul: '#b58aff', v: [0.05, 0.09, 0.14, 0.2, 0.27, 0.35], aide: (x) => `Tes ombres gagnent ${p(x)} d’XP en plus` },
  { id: 'alchimiste', nom: 'Nox', metier: 'Alchimiste', coul: '#8dff6a', v: [0.1, 0.17, 0.25, 0.33, 0.41, 0.5], aide: (x) => `${p(x)} de chance de doubler l’essence d’une âme` },
  { id: 'carto', nom: 'Séla', metier: 'Cartographe', coul: '#6ab8ff', v: [2, 3, 5, 7, 9, 12], aide: (x) => `+${x} s à chaque étage de la Tour` },
  { id: 'runes', nom: 'Doran', metier: 'Graveur de runes', coul: '#5fa8ff', v: [0.05, 0.09, 0.13, 0.18, 0.24, 0.3], aide: (x) => `Ta technique se charge ${p(x)} plus vite` },
  { id: 'astre', nom: 'Célène', metier: 'Astrologue', coul: '#ffe27a', legende: true, v: [0.04, 0.07, 0.1, 0.13, 0.16, 0.2], aide: (x) => `+${p(x)} d’éclats à chaque Éveil` },
  { id: 'lame', nom: 'Sans-Nom', metier: 'Lame errante', coul: '#ff4d74', legende: true, v: [0.08, 0.13, 0.19, 0.26, 0.33, 0.4], aide: (x) => `+${p(x)} de dégâts contre les gardiens` },
];
export const RECRUE = Object.fromEntries(RECRUES.map((r) => [r.id, r]));
const entier = (x, max = Infinity) => (Number.isFinite(x) && x >= 0 ? Math.min(max, Math.floor(x)) : 0);
export const guildeNeuve = () => ({ membres: {}, porte: null, prix: {} }); // prix : or demandé par chasseur (à la porte, ou prêt pour l'examen), fixé une fois pour toutes

export function creerGuilde({ S, M, rng, emet }) {
  const lu = S.guilde ?? {}; // partie ancienne ou abîmée : on garde seulement ce qui est juste
  const G = S.guilde = guildeNeuve();
  for (const [id, m] of Object.entries(lu.membres ?? {})) if (RECRUE[id] && m) G.membres[id] = { r: entier(m.r, 5), t: entier(m.t) };
  if (Array.isArray(lu.porte)) { const l = [...new Set(lu.porte)].filter((id) => RECRUE[id] && !G.membres[id]); if (l.length) G.porte = l.slice(0, 2); }
  for (const [id, c] of Object.entries(lu.prix ?? {})) if (RECRUE[id] && Number.isFinite(c) && c >= 1) G.prix[id] = Math.floor(c);

  const ouverte = () => S.meilleur >= GUILDE.portail;
  const nb = () => Object.keys(G.membres).length;
  const points = () => { let n = 0; for (const id in G.membres) n += G.membres[id].r + 1; return n; };
  const niveau = () => { const n = points(); let k = 1; for (const x of GUILDE.niveaux) if (n >= x) k++; return k; };
  const places = () => Math.min(RECRUES.length, GUILDE.places + niveau() - 1);
  const libre = () => nb() < places();
  const monstres = (n) => Math.ceil(n * M.orMonstre(S.chasse ? S.chasse.de : S.portail) * M.multOr()); // en chasse, le vrai portail compte
  /** Bonus d'un métier, 0 s'il n'est pas dans la guilde. */
  const bonus = (id) => { const m = G.membres[id]; return m ? RECRUE[id].v[m.r] : 0; };
  const prixPorte = (id) => { const l = RECRUES.filter((r) => r.legende).findIndex((r) => r.id === id); return monstres(l >= 0 ? GUILDE.legende.prix[l] : GUILDE.prix + GUILDE.prixPas * nb()); };
  const besoin = (id) => GUILDE.rangs[G.membres[id].r] ?? null; // null : rang S
  const pretExamen = (id) => { const b = besoin(id); return b !== null && G.membres[id].t >= b; };
  const duJour = (id) => (G.membres[id] ? monstres(GUILDE.examen[G.membres[id].r]) : prixPorte(id));
  const prix = (id) => G.prix[id] ?? duJour(id); // recrue à la porte, ou examen d'un membre
  /** Fixe le prix de ceux qui viennent de frapper ou d'être prêts, oublie les autres. Un prix fixé ne bouge plus. */
  function fixe() {
    const l = [...(G.porte ?? []), ...Object.keys(G.membres).filter(pretExamen)];
    for (const id in G.prix) if (!l.includes(id)) delete G.prix[id];
    for (const id of l) G.prix[id] ??= duJour(id);
  }
  /** À l'Éveil, l'or repart de zéro : les prix en attente sont refixés au premier portail, jamais plus haut. */
  function eveil() { for (const id in G.prix) G.prix[id] = Math.min(G.prix[id], duJour(id)); }
  const suivant = () => GUILDE.niveaux[niveau() - 1] ?? null;
  const attend = () => ouverte() && ((!!G.porte && libre()) || Object.keys(G.membres).some(pretExamen));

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
    fixe();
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
    fixe();
    emet('guildeRecrue', id);
    if (niveau() > avant) emet('guildeNiveau', niveau());
    visite();
  }
  /** L'examen réussit toujours : il suffit d'avoir assez travaillé. */
  function examen(id) {
    const m = G.membres[id];
    if (!m || !pretExamen(id)) return emet('refus');
    const c = prix(id);
    if (S.or < c) return emet('refus');
    const avant = niveau();
    S.or -= c;
    m.t -= besoin(id);
    m.r++;
    delete G.prix[id]; // s'il a déjà assez travaillé, le rang suivant a son propre prix
    fixe();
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
      if (!avant && m.t >= GUILDE.rangs[m.r]) { fixe(); emet('guildeExamen', id); }
    }
  }
  fixe(); // partie d'avant les prix fixes : ceux qui attendent déjà prennent le prix d'aujourd'hui
  return { ouverte, nb, points, niveau, places, libre, bonus, prix, besoin, pretExamen, fixe, eveil, suivant, attend, visite, recrute, examen, travaille };
}
