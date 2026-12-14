// Contrôle des devantures, dans la page du jeu (?test) : pas d'herbe entre un magasin et sa rue.
// Pour chaque commerce dessiné, une caméra regarde le sol à la verticale, sous la hauteur des genoux : le terrain y est peint en rose, tout rose est un défaut.
// Lancé par outils/verifier-gabarit.mjs, ou à la main : (await import('/games/petit-train/outils/defauts.js')).herbe()
import { createEmprises } from '../emprises.js';

export async function herbe({ seuil = 0.03, ecart = 220, seuls = null } = {}) {
  const T = window.__THREE, W = window.__world, r = window.__three.renderer, sc = window.__three.scene, B = window.__ligne.arr.buildings, I = window.__modeles.infos;
  const n = 32, rt = new T.WebGLRenderTarget(n, n), px = new Uint8Array(n * n * 4), rose = new T.MeshBasicMaterial({ color: 0xff00ff, fog: false, toneMapped: false });
  const c = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 6), etat = [sc.background, sc.fog, r.shadowMap.enabled, window.__cam.visible], herbes = [];
  const sol = sc.getObjectByName('terrain'), mat = sol.material;
  const dansBat = createEmprises(B);
  let vus = 0, der = -1e9;
  for (let i = 0; i < B.length / 8; i++) {
    const o = i * 8;
    if (Math.abs(W.buildings.lat[i]) > ecart || !W.buildings.boutique(i) || W.buildings.passe[i] || (seuls && !seuls.includes(i))) continue;
    const u = Math.max(0, B[o] - 60);
    if (u - der > 60 || der < 0) { W.decor.traffic.active = false; W.update(u, window.__route(), 43000, 0.016, 0); W.decor.traffic.active = false; der = u; for (let t = 0; t < 400 && !W.buildings.pret(u); t++) W.buildings.update(u); await new Promise((f) => setTimeout(f, 0)); }
    const a = B[o + 5], k = Math.cos(a), s = Math.sin(a), cap = (I[o + 2] / 256) * 6.28319, p = Math.sin(cap) * k + Math.cos(cap) * s, q = -Math.sin(cap) * s + Math.cos(cap) * k, enW = Math.abs(p) > Math.abs(q), g = Math.sign(enW ? p : q);
    const nx = enW ? k * g : -s * g, nz = enW ? s * g : k * g, D = enW ? B[o + 3] : B[o + 4], L = enW ? B[o + 4] : B[o + 3], recul = I[o + 3] & 8 ? I[o + 5] / 5 : 1.2, e = Math.max(0.6, Math.min(4, recul - 0.1)), l = Math.min(L, 8);
    const x = B[o + 1] + nx * (D / 2 + 0.1 + e / 2), z = B[o + 2] + nz * (D / 2 + 0.1 + e / 2), y = Math.max(...[[0, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]].map(([f, h]) => W.sol.hauteur(x + (nx * f * e - nz * h * l) / 2, z + (nz * f * e + nx * h * l) / 2))); // au-dessus du point le plus haut, sinon le pavé sort du champ avant le terrain
    c.left = -l / 2; c.right = l / 2; c.top = e / 2; c.bottom = -e / 2; c.updateProjectionMatrix();
    c.position.set(x, y + 0.55, z); c.up.set(nx, 0, nz); c.lookAt(x, y - 1, z);
    sc.background = null; sc.fog = null; r.shadowMap.enabled = false; window.__cam.visible = false; sol.material = rose;
    r.setRenderTarget(rt); r.clear(); r.render(sc, c); r.readRenderTargetPixels(rt, 0, 0, n, n, px);
    let m = 0;
    for (let j = 0; j < n * n; j++) if (px[j * 4] > 200 && px[j * 4 + 1] < 60 && px[j * 4 + 2] > 200) {
      const v = ((Math.floor(j / n) + 0.5) / n - 0.5) * e, h = (((j % n) + 0.5) / n - 0.5) * l; // sol sous une maison voisine : invisible
      if (dansBat(x + nx * v - nz * h, z + nz * v + nx * h, 0.05, i) < 0 && dansBat(x + nx * v + nz * h, z + nz * v - nx * h, 0.05, i) < 0) m++;
    }
    vus++;
    if (m / (n * n) > seuil) herbes.push({ i, u: Math.round(B[o]), nom: W.buildings.boutique(i).nom, part: +(m / (n * n)).toFixed(2), recul: +recul.toFixed(1), carte: seuls ? Array.from({ length: n / 2 }, (_, v) => Array.from({ length: n }, (_, h) => { const j = (n - 1 - v * 2) * n + h; return px[j * 4] > 200 && px[j * 4 + 1] < 60 ? '#' : '.'; }).join('')) : undefined });
    r.setRenderTarget(null); sol.material = mat;
    [sc.background, sc.fog, r.shadowMap.enabled, window.__cam.visible] = etat;
  }
  rt.dispose(); rose.dispose();
  return { magasins: vus, herbes };
}

// Rien ne traverse une maison : voitures garées, vélos, arbres des abords, et axe des rues où roulent les voitures.
export function dedans() {
  const W = window.__world, B = window.__ligne.arr.buildings, dansBat = createEmprises(B), G = W.abords.groupes, fautes = {}, fait = new Set();
  const noter = (nom, x, z, b) => { const k = `${nom} ${Math.round(x)} ${Math.round(z)}`; if (b < 0 || fait.has(k)) return; fait.add(k); (fautes[nom] ||= []).push([Math.round(B[b * 8]), b, Math.round(x), Math.round(z)]); };
  const vus = { voitures: 0, velos: 0, arbres: 0, rues: 0 };
  for (const g of G) {
    for (const [x, z, c] of g.garees) { vus.voitures++; for (const t of [-2, 0, 2]) noter('voiture garée dans une maison', x, z, dansBat(x + Math.cos(c) * t, z - Math.sin(c) * t, 0.4)); }
    for (const [x, z] of g.velos) { vus.velos++; noter('vélo dans une maison', x, z, dansBat(x, z, 0.2)); }
    for (let i = 0; i < g.arbres.length; i += 2) { vus.arbres++; noter('arbre dans une maison', g.arbres[i], g.arbres[i + 1], dansBat(g.arbres[i], g.arbres[i + 1], 0.5)); }
    for (const e of g.aretes) for (let i = 1; i < e.P.length; i++) {
      const [a, b] = [e.P[i - 1], e.P[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s < l; s += 2) { vus.rues++; const x = a[0] + ((b[0] - a[0]) * s) / l, z = a[1] + ((b[1] - a[1]) * s) / l; noter('rue qui traverse une maison', x, z, dansBat(x, z, 0)); }
    }
  }
  return { vus, groupes: G.length, fautes };
}

// Passages à niveau : vraie rue, continue, à fleur des rails, sans bosse ni trou ; barrières hors de la chaussée et loin des trains, rien de planté dessus, voitures arrêtées quand c'est fermé.
export async function passages({ circulation = true, pas = 0.5 } = {}) {
  const T = window.__THREE, W = window.__world, P = W.abords.passages, A = window.__ligne.arr.mats, L = {}, F = {}, fautes = {}, track = window.__track;
  const noter = (nom, c, ...d) => (fautes[nom] ||= []).push([Math.round(c.u), ...d.map((v) => (typeof v === 'number' ? +v.toFixed(2) : v))]);
  const ray = new T.Raycaster(), O = new T.Vector3(), BAS = new T.Vector3(0, -1, 0), HAUT = 0.07;
  for (const u of P.u0) if (!P.liste.some((c) => c.u === u)) noter('passage sans route', { u });
  for (const c of P.liste) {
    const M = []; // sols des abords (sans les objets), rendus visibles pour le lancer de rayons
    for (const g of W.abords.groupes) if (c.u > g.u0 - 700 && c.u < g.u1 + 700) for (const m of g.g.children) if (m.material.polygonOffset || m.material.side === T.DoubleSide) { m.updateMatrixWorld(); M.push(m); }
    const h = W.abords.groupes.find((g) => g.haut)?.haut;
    for (const G of c.axes) {
    const S = [0]; for (let i = 1; i < G.length; i++) S.push(S[i - 1] + Math.hypot(G[i][0] - G[i - 1][0], G[i][1] - G[i - 1][1]));
    let s0 = 0, m = 1e9;
    const en = (s) => { let i = 1; while (i < G.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]), dx = G[i][0] - G[i - 1][0], dz = G[i][1] - G[i - 1][1], l = Math.hypot(dx, dz); return [G[i - 1][0] + dx * t, G[i - 1][1] + dz * t, -dz / l, dx / l]; };
    for (let s = 0; s <= S[S.length - 1]; s += 0.25) { const p = en(s), d = Math.hypot(p[0] - c.x, p[1] - c.z); if (d < m) { m = d; s0 = s; } }
    for (const e of [-0.7, 0, 0.7]) {
      let av = null;
      for (let t = -38; t <= 38; t += pas) {
        if (s0 + t < 0 || s0 + t > S[S.length - 1]) { av = null; continue; }
        const p = en(s0 + t), x = p[0] + p[2] * e * c.h, z = p[1] + p[3] * e * c.h;
        track.locate(x, z, L);
        const ecart = c.T.map((v) => Math.abs(L.lat - v)), rail = ecart.some((v) => v > 0.63 && v < 0.83);
        if (rail) continue; // ornière : le rail passe là
        ray.set(O.set(x, 5, z), BAS);
        const q = ray.intersectObjects(M, false)[0] || (ray.set(O.set(x + 0.11, 5, z + 0.07), BAS), ray.intersectObjects(M, false)[0]), y = q ? q.point.y : null;
        if (y === null) { noter('route interrompue', c, t, e); av = null; continue; }
        if (W.sol.hauteur(x, z) > y + 0.01) noter('herbe par-dessus la route', c, t, e);
        if (ecart.some((v) => v < 1.9) && (y > 0.721 || y < 0.66)) noter('route pas à fleur des rails', c, t, y);
        if (av && Math.abs(y - av[1]) > (t - av[0]) * 0.2 + 0.03) noter('marche ou bosse', c, t, y - av[1]);
        if (!e && h && Math.abs(h(x, z) + HAUT - y) > 0.12) noter('voitures enfoncées ou qui flottent', c, t, h(x, z) + HAUT - y);
        av = [t, y];
      }
    }
    }
    for (const k of [1, -1]) { // barrières
      const { o, x, z, dedans } = c.cotes[k > 0 ? 0 : 1], en2 = (r, e) => [x + o[0] * r + o[1] * e, z + o[1] * r - o[0] * e];
      for (const e of [dedans, c.bout, c.bout + 0.5]) { const p = en2(0.6, e); track.locate(p[0], p[1], L); const d = Math.min(...W.voies.coupe(L.u).map((v) => Math.abs(v - L.lat))); if (d < 3) noter('barrière trop près des trains', c, k, d); }
      const p = en2(0, c.bout);
      if (P.distAxe(c, p[0], p[1]) < c.h + c.tr + 0.2) noter('barrière sur la route', c, k, P.distAxe(c, p[0], p[1]) - c.h);
    }
    for (let i = 0; i < A.length; i += 6) if (Math.abs(A[i + 1] - c.x) < 40 && Math.abs(A[i + 3] - c.z) < 40) { const d = P.distAxe(c, A[i + 1], A[i + 3]) - c.h; if (d < Math.max(0.6, c.tr)) noter('poteau électrique sur la route', c, d); }
    for (const g of W.abords.groupes) for (let i = 0; i < g.arbres.length; i += 2) if (Math.abs(g.arbres[i] - c.x) < 60 && Math.abs(g.arbres[i + 1] - c.z) < 60 && P.distAxe(c, g.arbres[i], g.arbres[i + 1]) < c.h + c.tr + 0.4) noter('arbre sur la route', c);
    if (!circulation) continue;
    let ferme = 0; // un train arrive : aucune voiture ne reste ni n'entre sur les voies
    for (let d = 1100; d > -60; d -= 3) {
      W.update(Math.max(0, c.u - d), window.__route(), 43000, 0.1, 30);
      ferme = W.decor.ferme(c.u) > 0.9 ? ferme + 0.1 : 0;
      if (ferme < 6) continue;
      for (const v of W.abords.roule) if (Math.abs(v.x - c.x) < 30 && Math.abs(v.z - c.z) < 30 && P.distAxe(c, v.x, v.z) < c.h) { track.locate(v.x, v.z, L); if (L.lat > c.g0 - 0.5 && L.lat < c.g1 + 0.5) { noter('voiture sur les voies, barrières fermées', c, d); d = -99; break; } }
    }
    await new Promise((f) => setTimeout(f, 0));
  }
  for (const u of W.abords.places()) noter('voiture garée sur le ballast', { u });
  return { passages: P.liste.length, fautes };
}
