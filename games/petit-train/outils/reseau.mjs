// Réseau ferré réel (OpenStreetMap) -> voies continues et raccordées.
// Chaque voie est une suite de points ; une voie déviée part du rail de la voie qu'elle quitte, tangente à elle.
// Repère : coordonnées du jeu (x, z), hauteur y relative à la plateforme de notre voie (0).
export const ECART = 1.435, DEMI = 0.7175;
const hyp = Math.hypot;

export function construireReseau({ rails, versMonde, P, locate, noeudsNous, noeudsAutre, largeur, hauteur }) {
  // ---------- graphe ----------
  const pos = new Map(), adj = new Map(), wayOf = new Map();
  const cle = (a, b) => (a < b ? a + ':' + b : b + ':' + a);
  for (const w of rails) {
    w.nodes.forEach((id, i) => {
      if (!pos.has(id)) { const [x, z] = versMonde(w.geometry[i]); const L = locate(x, z); pos.set(id, { x, z, u: L.u, lat: L.lat, d: L.d }); }
    });
    for (let i = 1; i < w.nodes.length; i++) {
      const a = w.nodes[i - 1], b = w.nodes[i]; if (a === b) continue;
      const A = pos.get(a), B = pos.get(b);
      if (Math.min(A.d, B.d) > largeur) continue; // hors du couloir
      for (const [p, q] of [[a, b], [b, a]]) { if (!adj.has(p)) adj.set(p, new Set()); adj.get(p).add(q); }
      wayOf.set(cle(a, b), w);
    }
  }
  // degré réel (avant coupe du couloir) : pour reconnaître les bouts de voie réels
  const degre = new Map();
  for (const w of rails) for (let i = 1; i < w.nodes.length; i++) { const a = w.nodes[i - 1], b = w.nodes[i]; for (const [p, q] of [[a, b], [b, a]]) { if (!degre.has(p)) degre.set(p, new Set()); degre.get(p).add(q); } }

  // ---------- appariement des branches à chaque nœud ----------
  const suite = new Map(); // nœud -> Map(voisin -> voisin opposé)
  const apparier = (n, a, b) => { if (!suite.has(n)) suite.set(n, new Map()); const s = suite.get(n); if (s.has(a) || s.has(b)) return; s.set(a, b); s.set(b, a); };
  const proprietaire = new Map();
  const chemin = (noeuds, nom) => {
    for (let i = 1; i < noeuds.length; i++) { const k = cle(noeuds[i - 1], noeuds[i]); if (!proprietaire.has(k)) proprietaire.set(k, nom); }
    for (let i = 1; i < noeuds.length - 1; i++) if (adj.get(noeuds[i])?.has(noeuds[i - 1]) && adj.get(noeuds[i]).has(noeuds[i + 1])) apparier(noeuds[i], noeuds[i - 1], noeuds[i + 1]);
  };
  chemin(noeudsNous, 'nous'); chemin(noeudsAutre, 'autre');
  const dir = (a, b) => { const A = pos.get(a), B = pos.get(b); const l = hyp(B.x - A.x, B.z - A.z) || 1; return [(B.x - A.x) / l, (B.z - A.z) / l]; };
  for (const [n, v] of adj) {
    const s = suite.get(n); const impose = s ? [...s][0] : null; const libres = [...v].filter((m) => !s?.has(m)); const paires = [];
    for (let i = 0; i < libres.length; i++) for (let j = i + 1; j < libres.length; j++) {
      const a = dir(libres[i], n), b = dir(n, libres[j]); const c = a[0] * b[0] + a[1] * b[1];
      if (impose) { // traversée-jonction que notre chemin prend en biais : les deux autres branches restent du même côté,
        // ce sont deux branches d'aiguillage et pas une voie qui rebondit
        const t = dir(impose[0], impose[1]); const cote = (m) => { const d = dir(n, m); return Math.sign(d[0] * t[1] - d[1] * t[0]); };
        if (cote(libres[i]) === cote(libres[j])) continue;
      }
      if (c > 0.9) paires.push([c, libres[i], libres[j]]);
    }
    if (!impose && libres.length === 4) { // traversée : les deux voies passent d'un côté à l'autre
      const cos = (a, b) => { const d = dir(a, n), e = dir(n, b); return d[0] * e[0] + d[1] * e[1]; };
      const bon = [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]].map((k) => k.map((i) => libres[i])).find(([a, b, c, d]) => { if (cos(a, b) < 0.9 || cos(c, d) < 0.9) return false; const t = dir(a, b); const cote = (m) => { const e = dir(n, m); return e[0] * t[1] - e[1] * t[0]; }; return cote(c) * cote(d) < 0; });
      if (bon) { apparier(n, bon[0], bon[1]); apparier(n, bon[2], bon[3]); continue; }
    }
    paires.sort((a, b) => b[0] - a[0]);
    for (const [, a, b] of paires) apparier(n, a, b);
  }

  // ---------- voies : on suit les paires ----------
  const vu = new Set(); const voies = [];
  const suivre = (a, b) => { const out = [a, b]; vu.add(cle(a, b)); for (;;) { const n = suite.get(b)?.get(a); if (n == null || vu.has(cle(b, n))) break; vu.add(cle(b, n)); out.push(n); a = b; b = n; } return out; };
  const ajoute = (a, b) => {
    const av = suivre(a, b); const n = suite.get(a)?.get(b); let liste = av;
    if (n != null && !vu.has(cle(a, n))) liste = suivre(a, n).slice(1).reverse().concat(av);
    const ways = liste.slice(1).map((m, i) => wayOf.get(cle(liste[i], m)));
    voies.push({ id: voies.length, noeuds: liste, nom: proprietaire.get(cle(a, b)) || (ways.some((w) => w.tags.usage === 'main') ? 'principale' : 'service'), elec: ways.filter((w) => w.tags.electrified === 'contact_line').length > ways.length / 2 });
  };
  {
    const i = noeudsNous.findIndex((m, k) => k && adj.get(m)?.has(noeudsNous[k - 1])); ajoute(noeudsNous[i - 1], noeudsNous[i]);
    for (let k = 1; k < noeudsAutre.length; k++) { const [a, b] = [noeudsAutre[k - 1], noeudsAutre[k]]; if (adj.get(a)?.has(b) && !vu.has(cle(a, b))) ajoute(a, b); }
    for (const [a, v] of adj) for (const b of v) if (!vu.has(cle(a, b))) ajoute(a, b);
  }
  voies[0].elec = true;

  // ---------- géométrie de base : rééchantillonnage (4 m) et lissage, bouts fixes ----------
  const PAS = 4;
  for (const v of voies) {
    if (v.id === 0) { v.base = P.map(([x, z]) => [x, z]); v.g = v.base; continue; }
    const q = v.noeuds.map((n) => [pos.get(n).x, pos.get(n).z]);
    const cum = [0]; for (let i = 1; i < q.length; i++) cum.push(cum[i - 1] + hyp(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const L = cum[cum.length - 1], n = Math.max(2, Math.round(L / PAS)); let s = []; let k = 0;
    for (let i = 0; i <= n; i++) { const t = (L * i) / n; while (k < q.length - 2 && cum[k + 1] < t) k++; const f = (t - cum[k]) / (cum[k + 1] - cum[k] || 1); s.push([q[k][0] + (q[k + 1][0] - q[k][0]) * f, q[k][1] + (q[k + 1][1] - q[k][1]) * f]); }
    const r0 = v.nom === 'service' ? 3 : 6;
    for (let p = 0; p < 2; p++) s = s.map((c, i) => { const r = Math.min(r0, i, s.length - 1 - i); let x = 0, z = 0; for (let j = -r; j <= r; j++) { x += s[i + j][0]; z += s[i + j][1]; } return [x / (2 * r + 1), z / (2 * r + 1)]; });
    v.base = s; v.g = s; v.long = L;
  }

  // ---------- outils : point le plus proche et position le long d'une voie ----------
  const abscisses = (g) => { const c = [0]; for (let i = 1; i < g.length; i++) c.push(c[i - 1] + hyp(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1])); return c; };
  const enS = (g, c, s) => {
    let a = 0, b = g.length - 2; const t0 = Math.max(0, Math.min(c[c.length - 1], s));
    while (a < b) { const m = (a + b + 1) >> 1; if (c[m] <= t0) a = m; else b = m - 1; }
    const l = c[a + 1] - c[a] || 1, f = (t0 - c[a]) / l;
    return { x: g[a][0] + (g[a + 1][0] - g[a][0]) * f, z: g[a][1] + (g[a + 1][1] - g[a][1]) * f, dx: (g[a + 1][0] - g[a][0]) / l, dz: (g[a + 1][1] - g[a][1]) / l };
  };
  // tangente moyenne sur ±3 m (évite les cassures des polylignes)
  const tangente = (g, c, s) => { const A = enS(g, c, s - 3), B = enS(g, c, s + 3); const l = hyp(B.x - A.x, B.z - A.z) || 1; return [(B.x - A.x) / l, (B.z - A.z) / l]; };
  const proche = (g, c, x, z) => {
    let bd = 1e18, bs = 0;
    for (let i = 1; i < g.length; i++) {
      const [ax, az] = g[i - 1], dx = g[i][0] - ax, dz = g[i][1] - az; const l2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2; if (d < bd) { bd = d; bs = c[i - 1] + t * Math.sqrt(l2); }
    }
    return { s: bs, d: Math.sqrt(bd) };
  };

  // ---------- raccordements : chaque bout posé sur la voie qui traverse le nœud ----------
  const traverse = new Map(); // nœud -> voies qui le traversent
  for (const v of voies) v.noeuds.forEach((n, i) => { if (i && i < v.noeuds.length - 1) { if (!traverse.has(n)) traverse.set(n, []); traverse.get(n).push(v); } });
  const boutsEn = new Map(); for (const v of voies) for (const n of [v.noeuds[0], v.noeuds[v.noeuds.length - 1]]) { if (!boutsEn.has(n)) boutsEn.set(n, []); boutsEn.get(n).push(v); }
  const attaches = []; const bouts = [];
  for (const v of voies) for (const fin of [0, 1]) {
    if (v.id === 0) { bouts.push({ v, fin, type: 'limite' }); continue; }
    const n = v.noeuds[fin ? v.noeuds.length - 1 : 0], m = v.noeuds[fin ? v.noeuds.length - 2 : 1];
    let meres = (traverse.get(n) || []).filter((o) => o !== v);
    if (!meres.length) { // deux voies bout à bout avec un angle vif, ou bout presque posé sur une autre voie
      const autres = (boutsEn.get(n) || []).filter((o) => o !== v);
      if (autres.length) { if (autres.some((o) => attaches.some((a) => a.v === o && a.mere === v))) { bouts.push({ v, fin, type: 'jointe' }); continue; } meres = [autres[0]]; }
    }
    if (!meres.length && degre.get(n).size === 1) {
      const p = pos.get(n); const d = dir(m, n); let best = null;
      for (const o of voies) { if (o === v) continue; const c = o.cum || (o.cum = abscisses(o.base)); const q = proche(o.base, c, p.x, p.z); if (q.d < 3.5) { const t = tangente(o.base, c, q.s); if (Math.abs(t[0] * d[0] + t[1] * d[1]) > 0.9 && (!best || q.d < best.d)) best = { o, d: q.d }; } }
      if (best) meres = [best.o];
    }
    if (meres.length) {
      const d = dir(m, n); let best = null;
      for (const o of meres) { const c = o.cum || (o.cum = abscisses(o.base)); const q = proche(o.base, c, pos.get(n).x, pos.get(n).z); const t = tangente(o.base, c, q.s); const k = Math.abs(t[0] * d[0] + t[1] * d[1]); if (!best || k > best.k) best = { o, k }; }
      attaches.push({ v, fin, mere: best.o, n }); bouts.push({ v, fin, type: 'aiguillage' });
    } else {
      const p = pos.get(n); const bord = degre.get(n).size > 1 || p.d > largeur - 20 || p.u < 25 || p.u > (P.length - 1) * 5 - 25;
      bouts.push({ v, fin, type: bord ? 'limite' : 'heurtoir' });
    }
  }
  for (let passe = 0; passe < 4; passe++) {
    for (const v of voies) v.cum = abscisses(v.g);
    const neuf = new Map();
    for (const v of voies) {
      const mes = attaches.filter((a) => a.v === v); if (!mes.length) continue;
      let g = v.base; let c = abscisses(g); const L = c[c.length - 1]; const pts = []; let s0 = 0, s1 = L; const tetes = {};
      for (const a of mes) {
        const o = a.mere; const bout = a.fin ? g[g.length - 1] : g[0]; const q = proche(o.g, o.cum, bout[0], bout[1]);
        const l = Math.min(16, L * (mes.length > 1 ? 0.46 : 0.8)); // longueur reprise de chaque côté du nœud
        const tv = tangente(g, c, a.fin ? L - l : l); const dv = a.fin ? [-tv[0], -tv[1]] : tv; // sens : du nœud vers la voie déviée
        const tm = tangente(o.g, o.cum, q.s); const sens = tm[0] * dv[0] + tm[1] * dv[1] >= 0 ? 1 : -1;
        const recul = Math.min(l, 16); const sp = Math.max(0, Math.min(o.cum[o.cum.length - 1], q.s - sens * recul));
        const p0 = enS(o.g, o.cum, sp), t0 = tangente(o.g, o.cum, sp); const p1 = enS(g, c, a.fin ? L - l : l);
        const d = hyp(p1.x - p0.x, p1.z - p0.z); const T0 = [t0[0] * sens * d, t0[1] * sens * d], T1 = [dv[0] * d, dv[1] * d]; const h = []; const N = Math.max(6, Math.round(d / 1.5));
        for (let i = 0; i < N; i++) { const t = i / N, t2 = t * t, t3 = t2 * t; const A = 2 * t3 - 3 * t2 + 1, B = t3 - 2 * t2 + t, C = -2 * t3 + 3 * t2, D = t3 - t2; h.push([A * p0.x + B * T0[0] + C * p1.x + D * T1[0], A * p0.z + B * T0[1] + C * p1.z + D * T1[1]]); }
        tetes[a.fin] = h; if (a.fin) s1 = L - l; else s0 = l;
        a.sp = sp; a.sens = sens;
      }
      if (tetes[0]) pts.push(...tetes[0]);
      const n = Math.max(1, Math.round((s1 - s0) / PAS)); for (let i = 0; i <= n; i++) { const q = enS(g, c, s0 + ((s1 - s0) * i) / n); pts.push([q.x, q.z]); }
      if (tetes[1]) pts.push(...tetes[1].reverse());
      neuf.set(v, pts);
    }
    for (const [v, g] of neuf) v.g = g;
  }
  for (const v of voies) v.cum = abscisses(v.g);

  // ---------- points finaux : (x, z, y, décalage rail gauche, rail droit), (u, lat) pour les coupes ----------
  // aiguillages : position de la pointe et du cœur, lame ouverte de 13 cm du côté non tracé
  const aiguilles = [];
  for (const a of attaches) {
    const v = a.v, o = a.mere; const Lv = v.cum[v.cum.length - 1]; const sv = (t) => (a.fin ? Lv - t : t);
    const tip = enS(v.g, v.cum, sv(0)); const tg = tangente(o.g, o.cum, a.sp); const fx = tg[0] * a.sens, fz = tg[1] * a.sens; // sens pointe -> cœur
    let coeur = null, cote = 0;
    for (let t = 1; t < Math.min(170, Lv); t += 0.25) {
      const p = enS(v.g, v.cum, sv(t)); const q = proche(o.g, o.cum, p.x, p.z);
      if (q.d >= ECART) { const m = enS(o.g, o.cum, q.s); cote = Math.sign((p.x - m.x) * -fz + (p.z - m.z) * fx); coeur = { t, so: q.s }; break; }
    }
    aiguilles.push({ v, mere: o, fin: a.fin, x: tip.x, z: tip.z, fx, fz, sp: a.sp, sens: a.sens, cote, coeur });
  }
  return { voies, bouts, attaches, aiguilles, abscisses, enS, tangente, proche, pos };
}
