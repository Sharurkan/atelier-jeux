// Le bon moment pour l'Éveil : on compare ce que rapportent les prochains portails à ce que cette vie a rapporté jusqu'ici.
/** S.vie : début de cette vie et derniers portails passés, en temps joué ; h : portail le plus haut ; chutes : défaites au portail en cours. */
export function creerMoment({ S, M, T }) {
  const bon = (x) => Number.isFinite(x) && x >= 0;
  const v = S.vie;
  if (!v || typeof v !== 'object' || !Array.isArray(v.p) || !v.p.every(bon) || !bon(v.h) || !bon(v.chutes) || !(v.d === null || bon(v.d))) S.vie = { d: S.joue ? null : 0, p: [], h: S.portail, chutes: 0 }; // ancienne partie : début inconnu
  else S.vie = { d: v.d, p: v.p.slice(-T.moment.portails), h: v.h, chutes: v.chutes };
  function note(k, d) {
    const w = S.vie;
    if (k === 'eveil') S.vie = { d: S.joue, p: [], h: S.portail, chutes: 0 };
    else if (k === 'repli' && !d?.special && S.portail >= w.h) w.chutes++;
    else if (k === 'portail' && d > w.h) { w.h = d; w.chutes = 0; w.p.push(S.joue); if (w.p.length > T.moment.portails) w.p.shift(); }
  }
  const brut = (p) => Math.max(0, (p - T.eveil.base) / T.eveil.pas) ** T.eveil.puissance;
  /** { v: 'oui' | 'libre' | 'non', titre, raison }, ou null si l'Éveil n'est pas encore ouvert. */
  function conseil() {
    const n = M.eclats();
    if (!n) return null;
    const { d, p, chutes } = S.vie;
    const base = p.length > 1 ? (p.at(-1) - p[0]) / (p.length - 1) : 0;
    const pas = Math.max(base, p.length ? S.joue - p.at(-1) : 0); // bloqué depuis longtemps : le portail en cours compte
    if (chutes >= T.moment.chutes) return { v: 'oui', titre: 'C’est le bon moment', raison: `Tu es tombé ${chutes} fois au portail ${S.portail} : des talents t’aideront à passer.` };
    let but = S.portail + 1;
    while (M.eclats(but) <= n) but++;
    const e = M.eclats(but) - n;
    const gain = `Encore +${e} éclat${e > 1 ? 's' : ''} au portail ${but}`;
    if (p.length < 2) return { v: 'libre', titre: 'Comme tu veux', raison: `${gain}. Passe quelques portails pour un avis plus précis.` };
    const vecu = Math.max(1, d === null ? base * S.portail * 0.7 : S.joue - d);
    const rapport = (brut(S.portail + 5) - brut(S.portail)) / 5 / Math.max(0.1, pas) / (brut(S.portail) / vecu);
    if (rapport < 0.85) return { v: 'oui', titre: 'C’est le bon moment', raison: 'Tes portails ralentissent : recommencer te rendra plus fort, plus vite.' };
    const min = Math.max(1, Math.round(((but - S.portail) * pas) / 60));
    return rapport < 1.2 ? { v: 'libre', titre: 'Comme tu veux', raison: `${gain}, dans environ ${min} min. Les deux se valent.` } : { v: 'non', titre: 'Pousse encore un peu', raison: `Tu avances vite. ${gain}, dans environ ${min} min.` };
  }
  return { note, conseil };
}
