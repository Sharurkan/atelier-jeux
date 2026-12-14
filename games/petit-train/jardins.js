// Jardins à l'arrière des maisons et jardinets côté rue : clôtures, haies, terrasses, abris, potagers, linge, jeux d'enfants, allées.
// sol(x, z) : hauteur du terrain ; libre(x, z) : ni voie, ni rue, ni autre objet.
import { COUCHE as K, Mur, ton } from './facades.js';
import { un, toit, PIERRE, ZINC } from './maisons.js';

const poser = (E, N, sol) => (a, e) => { const p = N.P(a, 0, e); p[1] = sol(p[0], p[2]); return p; };
const TOURS = (n, f) => { for (let i = 0; i < n; i++) f((i / n) * 6.2832, ((i + 1) / n) * 6.2832, i); };

// buisson rond
export function boule(M, a, y, e, R, t) {
  const V = (i, j) => { const u = (i / 7) * 6.2832, v = (j / 4 - 0.5) * Math.PI, k = R * (0.9 + 0.16 * Math.sin((i % 7) * 3.1 + j * 5.7 + R * 90)); return [a + Math.cos(u) * Math.cos(v) * k, y + Math.sin(v) * k, e - Math.sin(u) * Math.cos(v) * k]; };
  for (let j = 1; j < 4; j++) for (let i = 0; i < 7; i++) M.pan(V(i, j), V(i + 1, j), j < 3 ? V(i + 1, j + 1) : V(i, j + 1), j < 3 ? V(i, j + 1) : null, K.haie, t, 0.5 + j * 0.13, 0.65 + j * 0.11);
}

// clôture entre deux points du terrain, posée par tronçons qui suivent la pente
function troncon(E, p, q, genre, h, r, niv) {
  const d = Math.hypot(q[0] - p[0], q[2] - p[2]);
  if (d < 0.1) return;
  const M = new Mur(E, p[0], p[2], -(q[2] - p[2]) / d, (q[0] - p[0]) / d, Math.min(p[1], q[1]));
  if (genre === 'haie') M.boite(-0.1, d + 0.1, -0.1, h + r() * 0.15, -0.32, 0.32, K.haie, ton(un(r, ['#ffffff', '#e4e0cc', '#d2d0bc', '#f0cfa4', '#d8b48c'])), 'ahgdr');
  else if (genre === 'beton') { const n = niv > 1 ? 4 : 1; for (let k = 0; k < n; k++) M.boite(0, d, (h * k) / n + 0.01, (h * (k + 1)) / n - 0.015, -0.025, 0.025, K.beton, ton('#c9c6bd'), 'ahr'); M.boite(-0.06, 0.06, -0.1, h + 0.08, -0.06, 0.06, K.beton, ton('#bdbab1'), 'ahgdr'); } else if (genre === 'bois') { M.boite(0, d, 0.05, h, -0.02, 0.02, K.planches, ton('#a58a66'), 'ahr'); M.boite(-0.05, 0.05, -0.1, h + 0.06, -0.05, 0.05, K.bois, ton('#ffffff'), 'ahgdr'); } else if (genre === 'mur') { M.boite(0, d, -0.3, h, -0.11, 0.11, K.rouge, ton('#e8d4ca'), 'agdr'); M.boite(0, d, h, h + 0.07, -0.15, 0.15, K.beton, ton('#b9b5ab'), 'ahr'); } else {
    const v = ton('#4f6b56'); // treillis vert
    M.boite(-0.03, 0.03, -0.1, h, -0.03, 0.03, K.uni, ton('#3f5a46'), 'ahgdr');
    if (niv > 1) { const B = M.arriere(d, 0); for (const y of [0.1, h * 0.35, h * 0.65, h - 0.05]) { M.plan(0, d, y, y + 0.018, 0, K.uni, v); B.plan(0, d, y, y + 0.018, 0, K.uni, v); } }
  }
}

// N : mur arrière de la parcelle (a vers la droite, e vers le fond) ; fermeD : clôture aussi du côté a = L
export function jardin(E, N, L, prof, r, niv, sol, libre, fermeD) {
  const P = poser(E, N, sol), lib = (a, e) => { const p = N.P(a, 0, e); return libre(p[0], p[2]); };
  const large = (a, e, l, d) => [[0, 0], [-l, -d], [l, -d], [l, d], [-l, d]].every(([x, y]) => lib(a + x, e + y));
  const pied = (a, e) => { const p = P(a, e); return new Mur(E, p[0], p[2], N.nx, N.nz, p[1]); };
  const bloc = (a, e, l, d, h, t, y = 0, c = K.uni) => pied(a, e).boite(-l / 2, l / 2, y ? y : -0.1, y + h, -d / 2, d / 2, c, t, y ? 'ahgdrb' : 'ahgdr');
  const genre = un(r, ['haie', 'haie', 'beton', 'bois', 'treillis', 'mur', 'treillis']), h = genre === 'treillis' ? 1.3 : genre === 'haie' ? 1.35 + r() * 0.6 : 1.8;
  const cloture = (a0, e0, a1, e1, g) => {
    const n = Math.max(1, Math.round(Math.hypot(a1 - a0, e1 - e0) / (g === 'haie' ? 3 : 2.2)));
    for (let i = 0; i < n; i++) { const A = [a0 + ((a1 - a0) * i) / n, e0 + ((e1 - e0) * i) / n], B = [a0 + ((a1 - a0) * (i + 1)) / n, e0 + ((e1 - e0) * (i + 1)) / n]; if (lib(...A) && lib(...B) && lib((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)) troncon(E, P(...A), P(...B), g, h, r, niv); }
  };
  cloture(0, 0.2, 0, prof, genre);
  if (fermeD) cloture(L, 0.2, L, prof, genre);
  cloture(0, prof, L, prof, genre === 'treillis' || r() < 0.5 ? 'haie' : genre);
  if (niv < 2 || L < 2.5) return;
  const tp = Math.min(3.4, prof * 0.4); // terrasse contre la maison
  if (large(L / 2, tp / 2 + 0.2, L / 2 - 0.3, tp / 2 - 0.1)) for (let i = 0; i < 2; i++) {
    const e0 = (tp * i) / 2, e1 = e0 + tp / 2, w = L - 0.4, q = [P(0.2, e0), P(0.2, e1), P(L - 0.2, e1), P(L - 0.2, e0)];
    for (const p of q) p[1] += 0.06;
    E.face(...q, [0, e0 / 2, 0, e1 / 2, w / 2, e1 / 2, w / 2, e0 / 2], K.paves, ton('#c9c0b2'));
  }
  if (prof > 5 && r() < 0.6 && large(L / 2, tp / 2 + 0.4, 1, 1.1)) { // table, chaises, parasol
    const a = L / 2, e = tp / 2 + 0.4, b = ton(un(r, ['#f0f0ec', '#3b3f44', '#8a6a48']));
    bloc(a, e, 1.3, 0.8, 0.06, b, 0.72); bloc(a, e, 0.1, 0.1, 0.72, b);
    for (const [x, y] of [[-0.35, 0.75], [0.35, 0.75], [-0.35, -0.75], [0.35, -0.75]]) { bloc(a + x, e + y, 0.42, 0.42, 0.05, b, 0.45); bloc(a + x, e + y + Math.sign(y) * 0.2, 0.42, 0.04, 0.5, b, 0.48); for (const s of [-0.18, 0.18]) bloc(a + x + s, e + y, 0.04, 0.36, 0.45, b); }
    if (r() < 0.5) parasol(pied(a, e), ton(un(r, ['#b5342c', '#e6ddc6', '#2f6a4a', '#d9862c', '#34567a'])));
  }
  if (prof < 7) return;
  const cote = r() < 0.5, abri = L > 3.6 && r() < 0.62;
  if (abri && large(cote ? 1.7 : L - 1.7, prof - 1.9, 1.3, 1.1)) { // abri de jardin, porte vers la maison
    const w = 2.4, d = 2, q = P(cote ? 0.5 + w : L - 0.5, prof - 0.9 - d), M = new Mur(E, q[0], q[2], -N.nx, -N.nz, q[1]), t = ton(un(r, ['#9a7a54', '#7c6a52', '#6e7f6a', '#b3a58c', '#59534b']));
    for (const [m, l] of [[M, w], [M.droite(w), d], [M.arriere(w, d), w], [M.gauche(d), d]]) m.plan(0, l, -0.2, 1.95, 0, K.planches, t, 0.7);
    M.plan(0.75, 1.65, 0.05, 1.8, 0.03, K.planches, t.map((v) => v * 0.75));
    toit(M, w, d, 1.95, 0.6, { mur: K.planches, murT: t, toit: r() < 0.5 ? K.toiture : K.bardage, toitT: ton('#c9ccce'), gouttiere: ZINC, corniche: '#8a7558', r }, 0, { ov: 0.15 });
  }
  const q = r(), pp = Math.min(5, prof - tp - 3), m = prof * 0.58;
  if (q < 0.4 && pp > 2) { // potager : terre, rangs de légumes
    const w = Math.min(4.5, abri ? L - 3.8 : L - 1), b = cote ? L - 0.5 - w : 0.5, e0 = prof - 1 - pp, n = Math.floor(pp / 0.75);
    if (w > 1.2 && large(b + w / 2, e0 + pp / 2, w / 2, pp / 2)) {
      const k = [P(b, e0), P(b, e0 + pp), P(b + w, e0 + pp), P(b + w, e0)];
      for (const p of k) p[1] += 0.08;
      E.face(...k, [0, 0, 0, pp / 2, w / 2, pp / 2, w / 2, 0], K.terre, ton('#d8c8b8'));
      for (let i = 0; i < n; i++) { const e = e0 + (i + 0.5) * (pp / n), hh = un(r, [0.18, 0.28, 0.45, 1.5]); if (lib(b + w / 2, e)) bloc(b + w / 2, e, w - 0.4, hh > 1 ? 0.12 : 0.34, hh, ton(un(r, ['#e2e4c8', '#b3b98e', '#e8dcc4', '#9aa585'])), 0, K.haie); }
    }
  } else if (q < 0.62 && prof > 9 && large(L / 2, m, L / 2 - 0.6, 0.6)) { // corde à linge
    const g = ton('#8f969b');
    for (const x of [0.8, L - 0.8]) { bloc(x, m, 0.06, 0.06, 2.05, g); bloc(x, m, 0.06, 1.1, 0.06, g, 2); }
    for (const s of [-0.45, 0.45]) {
      let x = 1.1;
      while (x < L - 1.6) {
        const w = 0.35 + r() * 0.75, hh = 0.5 + r() * 0.75, M = pied(x, m + s), t = ton(un(r, ['#f4f4f0', '#f4f4f0', '#7f9fc4', '#c94a44', '#e8d27a', '#33435a', '#d9b7c4', '#4a4f55']));
        if (r() < 0.8) { M.plan(0, w, 2 - hh, 2, 0, K.uni, t, 0.85, 1); M.arriere(w, 0).plan(0, w, 2 - hh, 2, 0, K.uni, t, 0.85, 1); }
        x += w + 0.12;
      }
    }
  } else if (q < 0.74 && L > 4.5 && prof > 9 && large(L / 2, m, Math.min(1.7, L / 2 - 0.6), 1.7)) { // trampoline
    const M = pied(L / 2, m), R = Math.min(1.7, L / 2 - 0.6), c = (z, k, y) => [Math.cos(z) * k, y, -Math.sin(z) * k];
    TOURS(12, (u, v, i) => { M.pan([0, 0.72, 0], c(u, R * 0.84, 0.75), c(v, R * 0.84, 0.75), null, K.uni, ton('#1c1e21')); M.pan(c(u, R * 0.84, 0.76), c(u, R, 0.76), c(v, R, 0.76), c(v, R * 0.84, 0.76), K.uni, ton('#2a5fa8')); if (i % 2) { const k = c(u, R, 0); M.boite(k[0] - 0.03, k[0] + 0.03, 0, 2.4, k[2] - 0.03, k[2] + 0.03, K.uni, ton('#9aa0a5'), 'agdr'); } });
  } else if (q < 0.86 && L > 3.6 && large(L / 2, m, 1.5, 0.6)) { // portique
    const g = ton('#b5483a');
    for (const x of [-1.4, 1.4]) for (const s of [-0.5, 0.5]) bloc(L / 2 + x, m + s, 0.07, 0.07, 2.1, g);
    bloc(L / 2, m, 2.9, 0.07, 0.07, g, 2.08); for (const x of [-1.4, 1.4]) bloc(L / 2 + x, m, 0.07, 1.05, 0.07, g, 2.06);
    for (const x of [-0.6, 0.6]) { bloc(L / 2 + x, m, 0.45, 0.2, 0.05, ton('#2b2e33'), 0.45); for (const s of [-0.2, 0.2]) bloc(L / 2 + x + s, m, 0.02, 0.02, 1.6, ton('#777777'), 0.48); }
  }
  for (let i = 0; i < 4; i++) if (r() < 0.55) { const a = 0.8 + r() * (L - 1.6), e = tp + 0.8 + r() * (prof - tp - 1.6), R = 0.35 + r() * 0.5; if (lib(a, e)) boule(pied(a, e), 0, R * 0.85, 0, R, ton(un(r, ['#e9e0cc', '#cfd0b0', '#b4b898', '#dcc9a4']))); }
}
export function parasol(M, c, R = 1.4) {
  M.boite(-0.025, 0.025, 0, 2.5, -0.025, 0.025, K.uni, ton('#d8d8d4'), 'agdr');
  const V = (u, y) => [Math.cos(u) * R, y, -Math.sin(u) * R];
  TOURS(8, (u, v) => { M.pan([0, 2.6, 0], V(u, 2.12), V(v, 2.12), null, K.uni, c); M.pan([0, 2.55, 0], V(v, 2.1), V(u, 2.1), null, K.uni, c, 0.5, 0.5); });
}

// jardinet, allée et muret entre la façade M (largeur L) et la rue ; rend la place de voiture dans l'allée s'il y en a une
export function devant(E, M, L, recul, r, niv, sol, libre, ag, ad) {
  const P = poser(E, M, sol), ok = (p) => libre(p[0], p[2]);
  const bord = Math.max(0.6, recul - 1.9), g = Math.min(3, ag), d = Math.min(3, ad), genre = r(), la = Math.min(2.7, L * 0.45), xA = r() < 0.5 ? 0.5 : L - 0.5 - la, n = Math.max(1, Math.ceil(bord / 4)), tp = ton(genre < 0.5 ? '#b9b2a6' : '#a59a90');
  for (let i = 0; i < n; i++) { // allée pavée
    const e0 = (bord * i) / n, e1 = (bord * (i + 1)) / n, q = [P(xA, e0), P(xA, e1), P(xA + la, e1), P(xA + la, e0)];
    if (!q.every(ok)) continue;
    for (const p of q) p[1] += 0.05;
    E.face(...q, [0, e0 / 2, 0, e1 / 2, la / 2, e1 / 2, la / 2, e0 / 2], K.paves, tp);
  }
  const auto = la > 2.3 && bord > 5.2 && r() < 0.5 ? P(xA + la / 2, bord - 2.6) : null;
  if (genre > 0.82) return auto;
  const seg = (a0, a1) => {
    for (let a = a0; a < a1 - 0.2; a += 2.5) {
      const b = Math.min(a1, a + 2.5), p = P(a, bord), q = P(b, bord), l = b - a;
      if (!ok(p) || !ok(q)) continue;
      const N = new Mur(E, p[0], p[2], M.nx, M.nz, Math.min(p[1], q[1]));
      if (genre < 0.34) N.boite(0, l, -0.1, 0.95, -0.3, 0.3, K.haie, ton(r() < 0.4 ? '#e8c8a0' : '#f0eee0'), 'ahgdr');
      else if (genre < 0.6) { N.boite(0, l, -0.2, 0.55, -0.1, 0.1, K.rouge, ton('#ecd8cc'), 'agdr'); N.boite(0, l, 0.55, 0.62, -0.14, 0.14, K.pierre, ton(PIERRE), 'ahgdr'); } else { const f = ton('#2b2e32'); N.boite(0, l, -0.2, 0.3, -0.1, 0.1, K.beton, ton('#c9c5bb'), 'ahgdr'); if (niv > 1) { N.boite(0, l, 0.95, 1, -0.02, 0.02, K.uni, f, 'ahbr'); for (let x = 0.06; x < l; x += 0.16) N.boite(x, x + 0.02, 0.3, 0.97, -0.01, 0.01, K.uni, f, 'ar'); } }
    }
  };
  seg(-g, xA - 0.1); seg(xA + la + 0.1, L + d);
  if (niv > 1) for (let i = 0; i < 5; i++) { const a = r() * L, e = 0.7 + r() * Math.max(0, bord - 1.2); if (a > xA - 0.5 && a < xA + la + 0.5) continue; const p = P(a, e), R = 0.3 + r() * 0.35; if (ok(p)) boule(new Mur(E, p[0], p[2], M.nx, M.nz, p[1]), 0, R * 0.8, 0, R, ton(un(r, ['#ffffff', '#d3d4b4', '#bcc09c', '#f0c9c9']))); }
  return auto;
}
