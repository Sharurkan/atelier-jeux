// Le bon moment pour l'Éveil : la première défaite au portail le plus haut. Règle choisie en simulant des parties entières (DESIGN.md, « Quand s'éveiller »).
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
  /** { v: 'oui' | 'non', titre, raison, reste }, ou null si l'Éveil n'est pas encore ouvert. reste : éclats estimés avant le bon moment (0 : on ne sait plus, tu dépasses ton record). */
  function conseil() {
    const n = M.eclats();
    if (!n) return null;
    const { p, chutes } = S.vie;
    if (chutes >= T.moment.chutes) return { v: 'oui', titre: 'C’est le bon moment', raison: `Tu es tombé au portail ${S.portail} : t’éveiller maintenant te fait avancer plus vite.`, reste: 0 };
    if (p.length && S.joue - p.at(-1) > T.moment.bloque) return { v: 'oui', titre: 'C’est le bon moment', raison: 'Tes portails ralentissent : recommencer te rendra plus fort, plus vite.', reste: 0 };
    const but = S.explore + T.moment.loin; // on tombe d'habitude un peu après le record des vies d'avant
    const reste = S.explore ? Math.max(0, M.eclats(but) - n) : 0;
    return { v: 'non', titre: 'Pousse encore un peu', raison: reste ? `Encore environ ${reste} éclat${reste > 1 ? 's' : ''} à gagner, vers le portail ${but}.` : 'Continue jusqu’à ta première défaite : c’est là que l’Éveil rapporte le plus.', reste };
  }
  return { note, conseil };
}
