// Pilote automatique : joue derrière l'écran titre, et sert à vérifier que chaque niveau est faisable (?pilote).
const COPIE = {};

// Écrit la commande dans cmd { x: -1..1, gaz: -1..1 }
export function piloter(monde, b, t, cmd, vmax = 16, game = null) {
  const { piste } = monde;
  const w = piste.largeur(b.s) / 2 - 0.9, w2 = piste.largeur(b.s + 5) / 2 - 0.9, lim = Math.max(0.2, Math.min(w, w2));
  let cible = 0, mieux = Infinity;
  const pres = monde.trouvailles.liste.filter((g) => b.s > g.s - Math.max(18, g.portee) && b.s < g.s + Math.min(g.long, 200) + 1.5);
  for (let i = -6; i <= 6; i++) {
    const u = (i / 6) * lim;
    let cout = Math.abs(u) * 0.25 + Math.abs(u - b.u) * 0.35;
    for (const o of monde.obstacles) {
      const loin = (o.t === 'roule' ? o.s0 + o.L : o.s) - b.s;
      if (loin < -1.5 || (o.t === 'roule' ? b.s < o.s0 - 14 : loin > 20)) continue;
      Object.assign(COPIE, o);
      if (o.t === 'roule') {
        const d = o.s - b.s;
        if (!o.actif || d < -1 || d > 24) continue;
        if (Math.abs(u - o.u) < 2.1) cout += 60 / (1 + d * 0.1);
        continue;
      }
      const dt = Math.max(0, loin) / Math.max(5, b.vs);
      monde.bouge(COPIE, t + dt);
      const e = Math.abs(u - COPIE.u);
      if (o.t === 'bloc') cout += e < o.hu + 0.95 ? 80 - e * 4 : 0;
      else if (o.t === 'pilon') cout += COPIE.h < 1.9 && e < o.hu + 0.95 ? 80 - e * 4 : 0;
      else if (o.t === 'barre') {
        // on passe du côté où la barre s'éloigne
        cout += e < 1.4 ? 60 : 0;
        cout += Math.sign(u) === Math.sign(o.w) ? 0 : 6;
      } else cout += e < 2.1 ? (2.1 - e) * 30 : 0;
    }
    for (const g of pres) if (g.cout) cout += g.cout(u, t + Math.max(0, g.s - b.s) / Math.max(5, b.vs));
    for (const p of monde.pieces) {
      const d = p.s - b.s;
      if (!p.prise && d > 0 && d < 9 && Math.abs(u - p.u) < 0.7) cout -= 1.2;
    }
    if (cout < mieux) { mieux = cout; cible = u; }
  }
  let allure = 99;
  for (const g of pres) { const c = g.cible?.(b, t, game); if (c !== null && c !== undefined) cible = c; if (g.vmax) allure = Math.min(allure, g.vmax(b, t)); }
  let surPont = false;
  for (const o of monde.ponts) {
    const d = o.s - o.hl - b.s;
    if (!surPont && d < 14 && d > -o.hl * 2 + 1.5) {
      surPont = true;
      Object.assign(COPIE, o);
      monde.bouge(COPIE, t + Math.max(0.15, d / Math.max(5, b.vs)));
      cible = COPIE.u;
    }
  }
  // viser le champignon s'il y a un trou derrière
  for (const o of monde.pads) if (o.t === 'saut' && o.s > b.s && o.s - b.s < 16 && piste.trous.some(([d]) => d - o.s > 0 && d - o.s < 4)) cible = o.u;
  const derive = piste.courbure(b.s + 2) * b.vs * b.vs * 0.03;
  cmd.x = Math.max(-1, Math.min(1, (cible - b.u) * 0.9 - b.vu * 0.16 + derive));
  let elan = false;
  for (const [d] of piste.trous) if (d - b.s > -2 && d - b.s < 22 && !monde.ponts.some((o) => Math.abs(o.s - o.hl - d) < 2)) elan = true;
  const fuite = pres.some((g) => g.t === 'avalanche' && b.s > g.s);
  const v = allure < 90 ? allure : fuite ? 99 : elan ? 99 : surPont ? 9 : piste.largeur(b.s + 4) < 5.5 ? 11 : vmax;
  cmd.gaz = b.vs < v ? 1 : b.vs > v + 2 ? -0.6 : 0;
}
