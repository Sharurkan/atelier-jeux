// Foule vivante des gares : chaque voyageur suit un chemin sur le graphe quais ↔ escaliers ↔ souterrain ou passerelle ↔ sortie.
// Il arrive de la rue, attend, regarde son téléphone, s'assied, change de quai, monte et descend des trains (le nôtre et les trains croisés).
// Dessin et mouvements : gens.js (16 personnes modelées, un seul appel de dessin).
import { THREE } from '@kit/three.js';
import { H_QUAI } from './gares.js';
import { ORDRE } from './quais.js';
import { createGens, PAS } from './gens.js';
import { createPassants } from './passants.js';

function seeded(s) { return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const VIFS = ['#b23a2e', '#2a62a0', '#d0a02c', '#3c7a4a', '#7a3f86', '#1f7f8c'];
const BONNETS = ['#8a2f35', '#22262e', '#c9c2b2', '#2c4a6a', '#6a6f74', '#b8862c', '#3e5a44'];
const MANTEAUX = ['#1d2430', '#2c3746', '#15161a', '#3a3d40', '#5b4632', '#6b2a2a', '#2f4232', '#8c7a5f', '#a58f6c', '#27425f', '#4a2f45', '#777c80', '#b23a2e', '#c69a3a', '#31566e', '#d8d2c4', '#1a1b20', '#3c2f2a'];
// qui croise-t-on le plus souvent (numéros de gens.py) ; l'enfant est plus rare
const POIDS = [1, 1, 1, 1, 0.8, 0.8, 1, 1, 0.7, 0.9, 0.7, 0.7, 0.45, 1, 0.9, 0.7];

export function createFoule({ scene, track, line, gares, decor, rames, modele, rue = null, low = false }) {
  const MAX = low ? 80 : 220;
  const rnd = seeded(4242);
  const entre = (a, b) => a + rnd() * (b - a);
  const F = {};
  const bords = gares.bords;
  const uT = { value: 0 };
  const PTS = 16;
  const gens = Array.from({ length: MAX }, () => ({ etat: 0, u: 0, l: 0, y: 0, cap: 0, phase: 0, allure: 0, posture: 0, vite: 1.3, n: 0, k: 0, ch: new Float32Array(PTS * 4), suite: 0, quai: -1, bord: 0, t: 0, h: 1, acc: 0, arrive: 0, banc: -1, rang: 0, r: 0, clip: 'debout', avant: 'debout', fondu: 1, pente: 0, dy: 0 }));
  // etat : 0 libre, 1 marche, 2 attente ; suite (à l'arrivée) : 0 attendre, 1 disparaître (rue, train)

  // ---------- Dessin : qui est qui, couleurs des habits ----------
  const RUE = rue ? (low ? 12 : 90) : 0; // places pour les passants des rues (passants.js)
  const G = createGens({ gens: modele, max: MAX + RUE, low });
  G.lot.renderOrder = ORDRE.gens; // après les fosses d'escalier, avant leur couvercle
  scene.add(G.lot);
  const couleur = new THREE.Color();
  const teinte = (h, k = 1) => { couleur.set(h); return [(couleur.r * k) / 0.6, (couleur.g * k) / 0.6, (couleur.b * k) / 0.6]; }; // tissu cuit à 0,6
  let somme = 0; const cumul = G.infos.map((_, i) => (somme += POIDS[i] ?? 1));
  function habiller(i, rnd, choix = -1) { // habits d'une personne ; rend son numéro de modèle
    const entre = (a, b) => a + rnd() * (b - a), gris = (a, b) => { const v = entre(a, b); return [v, v, v]; }, tirage = (L) => L[Math.floor(rnd() * L.length)];
    const x = rnd() * somme, r = choix >= 0 ? choix : cumul.findIndex((c) => x < c), p = G.infos[r], petit = p.age < 0.25;
    G.teindre(i, r, {
      manteau: p.manteau ? teinte(tirage(petit ? VIFS : MANTEAUX), entre(0.85, 1.25)) : gris(0.75, 1.15),
      pantalon: gris(0.55, 1.1),
      cheveux: entre(0.7, 1.25),
      bonnet: p.manteau && p.age < 0.8 ? teinte(tirage(BONNETS), entre(0.8, 1.2)) : gris(0.35, 0.8),
      sac: entre(0.04, 0.4),
    });
    return r;
  }
  const passants = rue ? createPassants({ scene, track, ...rue, G, debut: MAX, nombre: RUE, low, habiller: (i, r) => G.infos[habiller(i, r)] }) : null;
  for (const [i, g] of gens.entries()) {
    // les premiers sont tous différents, ensuite au hasard
    g.r = habiller(i, rnd, i < G.nb ? (i * 7) % G.nb : -1);
    const p = G.infos[g.r];
    const vieux = p.age > 0.8; const petit = p.age < 0.25;
    g.rang = rnd() * 9;
    g.h = petit ? entre(0.92, 1.1) : entre(0.955, 1.045);
    g.vite = vieux ? entre(0.85, 1.05) : petit ? entre(1.05, 1.25) : entre(1.2, 1.6);
    g.pas = PAS.marche * (p.h / 1.75) * g.h;
    g.mains = rnd() < 0.5 ? 'poches' : 'debout';
  }

  // ---------- Chemins ----------
  const ajoute = (g, u, l, y, vite = 1) => { if (g.n >= PTS) return; const i = g.n * 4; g.ch[i] = u; g.ch[i + 1] = l; g.ch[i + 2] = y; g.ch[i + 3] = vite; g.n++; };
  let R = null; // réseau de la gare active
  let gare = -1;
  let cibles = [];
  let flux = 2;
  let places = []; // bancs
  const couloirY = () => (R.type === 'passerelle' ? H_QUAI + 6.75 : H_QUAI - 3.9);
  const quaiEn = (i, u) => { const q = R.quais[i].q; const P = q.pts; const v = Math.min(P[P.length - 1][0] - 0.5, Math.max(P[0][0] + 0.5, u)); return [v, ...bords(q, v)]; };
  // couloir de marche le long du quai, côté b (-1 gauche, 1 droite), à l'écart des escaliers et des poteaux
  const couloir = (i, u, b, ecart = 1.65) => { const [, a, c] = quaiEn(i, u); return b < 0 ? Math.min(a + ecart, (a + c) / 2 - 0.3) : Math.max(c - ecart, (a + c) / 2 + 0.3); };
  function volee(i, u) { let m = null; let d = 1e9; for (const v of R.quais[i].volees) { const e = Math.abs(v.u - u) + rnd() * 14; if (e < d) { d = e; m = v; } } return m; }

  // du quai i, position actuelle, jusqu'au couloir (haut ou bas)
  function versCouloir(g, i, v) {
    const cote = Math.sign(g.l - v.l) || 1;
    const u1 = v.u - v.dir * entre(1.4, 2.4);
    const dx = entre(-0.45, 0.45);
    const dehors = (g.u - v.u) * v.dir > 0; // de l'autre côté de la trémie : on la longe
    if (dehors || Math.abs(g.u - u1) > 6) { ajoute(g, g.u + Math.sign(u1 - g.u) * 1.2, couloir(i, g.u, cote), H_QUAI); ajoute(g, u1, couloir(i, u1, cote), H_QUAI); }
    ajoute(g, u1, v.l + dx, H_QUAI);
    ajoute(g, v.u, v.l + dx, H_QUAI);
    ajoute(g, v.ua, v.l + dx, couloirY(), v.meca ? 0.42 : 0.6);
  }
  function duCouloir(g, v) {
    const dx = entre(-0.45, 0.45);
    ajoute(g, v.ua, v.l + dx, couloirY());
    ajoute(g, v.u, v.l + dx, H_QUAI, v.meca ? 0.42 : 0.6);
    ajoute(g, v.u - v.dir * entre(1.2, 2.2), v.l + dx, H_QUAI);
  }
  // la façade donne-t-elle sur ce quai ? (le quai s'élargit jusqu'à elle)
  const devantFacade = (i) => { const f = R.facade; if (!f || Math.abs(f.lat) >= 22) return false; const q = R.quais[i].q; const c = (f.u0 + f.u1) / 2; return !q.bords[f.s > 0 ? 1 : 0] && c > q.pts[0][0] + 10 && c < q.pts[q.pts.length - 1][0] - 10; };
  function place(g, i, b, u) { // arrivée à une place d'attente
    const l = couloir(i, u, b, entre(1.35, 2.5));
    ajoute(g, u, l, H_QUAI);
    g.quai = i; g.bord = b; g.suite = 0;
  }
  const sortieAxe = () => { const l = rnd() < 0.5 && R.facade ? R.facade.lat : R.axe.l1 + 6; return [R.axe.u, l]; };
  const uneSortie = () => R.sorties[Math.floor(rnd() * R.sorties.length)];
  // de la rue au couloir (par l'escalier extérieur s'il existe), et l'inverse
  function rueCouloir(g) {
    if (!R.sorties.length) { const [u, l] = sortieAxe(); depart(g, u, l, couloirY()); return; }
    const s = uneSortie(), dx = entre(-0.5, 0.5);
    depart(g, s.u - s.dir * entre(5, 9), s.l + entre(-2, 2), s.y);
    ajoute(g, s.u - s.dir * 1.2, s.l + dx, s.y); ajoute(g, s.u, s.l + dx, s.y); ajoute(g, s.ub, s.l + dx, s.yb, 0.6);
    ajoute(g, R.axe.u, s.l, s.yb);
  }
  function couloirRue(g) {
    if (!R.sorties.length) { const [u, l] = sortieAxe(); ajoute(g, u, l, couloirY()); return; }
    const s = uneSortie(), dx = entre(-0.5, 0.5);
    ajoute(g, R.axe.u, s.l, s.yb); ajoute(g, s.ub, s.l + dx, s.yb); ajoute(g, s.u, s.l + dx, s.y, 0.6);
    ajoute(g, s.u - s.dir * 1.5, s.l + dx, s.y); ajoute(g, s.u - s.dir * entre(5, 9), s.l + entre(-2, 2), s.y);
  }
  // de la place au premier quai : porte du hall, ou petit tunnel à côté du bâtiment ; rend l'abscisse d'arrivée
  const cotePassage = () => R.passage && rnd() < 0.45;
  function rueQuai(g) {
    if (cotePassage()) {
      const p = R.passage, dx = entre(-0.7, 0.7);
      depart(g, p.u + dx * 3, p.l0 - p.s * entre(3, 8), p.yr);
      ajoute(g, p.u + dx, p.l0, p.yr); ajoute(g, p.u + dx, p.l0 + p.s * 2.4, H_QUAI, 0.6); ajoute(g, p.u + dx, p.l1, H_QUAI);
      return [p.u + dx, p.l1];
    }
    const c = porteHall();
    depart(g, c, R.facade.lat, H_QUAI);
    return [c, R.facade.lat];
  }
  function quaiRue(g, i) {
    if (cotePassage()) {
      const p = R.passage, dx = entre(-0.7, 0.7);
      ajoute(g, p.u + dx, couloir(i, p.u, -p.s, 2), H_QUAI); ajoute(g, p.u + dx, p.l0 + p.s * 2.4, H_QUAI);
      ajoute(g, p.u + dx, p.l0, p.yr, 0.6); ajoute(g, p.u + dx * 3, p.l0 - p.s * entre(3, 8), p.yr);
      return;
    }
    const c = porteHall();
    ajoute(g, c, couloir(i, c, -R.facade.s, 2), H_QUAI);
    ajoute(g, c, R.facade.lat, H_QUAI);
  }
  // bout du quai : rampe d'accès si elle existe
  const boutQuai = (i) => { const X = R.quais[i].rampes; if (X.length) return X[Math.floor(rnd() * X.length)]; const P = R.quais[i].q.pts; const [e, a, c] = quaiEn(i, rnd() < 0.5 ? P[0][0] : P[P.length - 1][0]); return { u: e, l: (a + c) / 2, pied: null }; };

  function depart(g, u, l, y) { g.u = u; g.l = l; g.y = y; g.n = 0; g.k = 0; g.etat = 1; g.posture = 0; g.allure = 1; if (g.banc >= 0) { if (places[g.banc]) places[g.banc].pris = false; g.banc = -1; } ajoute(g, u, l, y); g.k = 1; }
  function libreG() { for (const g of gens) if (!g.etat) return g; return null; }
  const compte = (i) => { let n = 0; for (const g of gens) if (g.etat && g.quai === i && !g.suite) n++; return n; };

  // place d'attente au hasard sur le quai i
  function coin(i) {
    const c = cibles[i];
    const q = R.quais[i].q;
    const b = q.bords[0] && q.bords[1] ? (c.notre && rnd() < 0.65 ? c.notre : rnd() < 0.5 ? -1 : 1) : q.bords[0] ? -1 : 1;
    let u = entre(c.u0, c.u1);
    if (rnd() < 0.35) u = Math.round(u / 9) * 9 + entre(-1, 1); // petits groupes
    return [b, Math.max(q.pts[0][0] + 2, Math.min(q.pts[q.pts.length - 1][0] - 2, u))];
  }
  // quai du bâtiment relié au souterrain : on passe par le hall, puis par l'escalier du premier quai
  const hall = () => { if (!R.axe || R.type === 'passerelle') return -1; return R.quais.findIndex((x, j) => x.volees.length && devantFacade(j)); };
  const porteHall = () => (R.facade.u0 + R.facade.u1) / 2 + entre(-1, 1) * Math.min(14, (R.facade.u1 - R.facade.u0) / 2 - 6);
  function entrer(i) { // de la rue jusqu'au quai
    const g = libreG();
    if (!g) return null;
    const [b, u] = coin(i);
    const h = hall();
    if (h >= 0 && h !== i && R.quais[i].volees.length && rnd() < 0.8) {
      const [c] = rueQuai(g); const l = couloir(h, c, R.facade.s, 2.2);
      const w = volee(h, c);
      const v = volee(i, u);
      ajoute(g, c, l, H_QUAI);
      const o = [g.u, g.l];
      g.u = c; g.l = l; versCouloir(g, h, w); [g.u, g.l] = o;
      ajoute(g, R.axe.u, w.la, couloirY()); ajoute(g, R.axe.u, v.la, couloirY());
      duCouloir(g, v);
      ajoute(g, v.u - v.dir * 2.6, couloir(i, v.u, b), H_QUAI);
      place(g, i, b, u);
      return g;
    }
    if (h === i && rnd() < 0.8) { // quai du bâtiment : simplement la porte
      const [c] = rueQuai(g);
      ajoute(g, c + entre(-1, 1), couloir(i, c, b), H_QUAI);
      place(g, i, b, u);
      return g;
    }
    if (R.axe && R.quais[i].volees.length) {
      const v = volee(i, u);
      rueCouloir(g);
      ajoute(g, R.axe.u, v.la, couloirY());
      duCouloir(g, v);
      ajoute(g, v.u - v.dir * 2.6, couloir(i, v.u, b), H_QUAI);
    } else if (devantFacade(i)) {
      const c = (R.facade.u0 + R.facade.u1) / 2 + entre(-6, 6);
      depart(g, c, R.facade.lat, H_QUAI);
      ajoute(g, c + entre(-1, 1), couloir(i, c, b), H_QUAI);
    } else { const r = boutQuai(i); if (r.pied !== null) { depart(g, r.pied, r.l, r.y); ajoute(g, r.u, r.l, H_QUAI); } else depart(g, r.u, r.l, H_QUAI); }
    ajoute(g, u + Math.sign(g.ch[(g.n - 1) * 4] - u) * 2, couloir(i, u, b), H_QUAI);
    place(g, i, b, u);
    return g;
  }
  function partir(g, vers = -1) { // quitte le quai : sortie (-1) ou autre quai
    const i = g.quai;
    depart(g, g.u, g.l, g.y);
    const vol = R.quais[i].volees;
    if (vers < 0 && hall() === i && rnd() < 0.8) {
      quaiRue(g, i);
    } else if (R.axe && vol.length) {
      const v = volee(i, g.u);
      versCouloir(g, i, v);
      ajoute(g, R.axe.u, v.la, couloirY());
      if (vers >= 0 && R.quais[vers].volees.length) {
        const [b, u] = coin(vers);
        const w = volee(vers, u);
        ajoute(g, R.axe.u, w.la, couloirY());
        duCouloir(g, w);
        ajoute(g, w.u - w.dir * 2.6, couloir(vers, w.u, b), H_QUAI);
        place(g, vers, b, u);
        return;
      }
      const h = hall();
      if (h >= 0 && h !== i && rnd() < 0.8) { // sortie par l'escalier du premier quai, puis le hall
        const w = volee(h, g.u);
        ajoute(g, R.axe.u, w.la, couloirY());
        duCouloir(g, w);
        quaiRue(g, h);
      } else couloirRue(g);
    } else if (devantFacade(i)) {
      const c = (R.facade.u0 + R.facade.u1) / 2 + entre(-8, 8);
      ajoute(g, c, couloir(i, c, -R.facade.s, 2), H_QUAI);
      ajoute(g, c + 1, R.facade.lat, H_QUAI);
    } else {
      const r = boutQuai(i);
      ajoute(g, r.u, r.l, H_QUAI);
      if (r.pied !== null) ajoute(g, r.pied, r.l, r.y);
    }
    g.suite = 1; g.quai = i;
  }

  function activer(k, arret) {
    for (const g of gens) { g.etat = 0; g.banc = -1; }
    gare = k;
    R = k >= 0 ? gares.reseau[k] : null;
    if (!R) return;
    const st = line.stations[k];
    const grande = R.quais.length > 2;
    places = R.bancs ? R.bancs.map((b) => ({ ...b, pris: false })) : [];
    cibles = R.quais.map(({ q, volees }) => {
      const notre = q === line.quais[st.quaiId];
      const c = volees.length ? volees.reduce((s, v) => s + v.u, 0) / volees.length : (q.pts[0][0] + q.pts[q.pts.length - 1][0]) / 2;
      const dessus = notre && arret;
      return { notre: notre ? ((st.side || 1) > 0 ? -1 : 1) : 0, n: Math.round((grande ? (dessus ? 32 : volees.length ? 30 : 8) : dessus ? 12 : 7) * (low ? 0.45 : 1)), u0: dessus ? Math.min(c - 20, st.u - 85) : c - (grande ? 75 : 45), u1: dessus ? st.u - 3 : c + (grande ? 75 : 45) };
    });
    // la gare vit déjà quand on arrive : gens en place, d'autres en route
    cibles.forEach((c, i) => { for (let n = 0; n < c.n; n++) { const g = entrer(i); if (!g) return; if (n % 4) { const d = (g.n - 1) * 4; g.k = g.n; g.u = g.ch[d]; g.l = g.ch[d + 1]; g.y = g.ch[d + 2]; arrivee(g); g.t *= rnd(); } else { avancer(g, entre(5, 70)); } } });
  }
  function arrivee(g) {
    if (g.suite) { g.etat = 0; return; }
    g.etat = 2; g.allure = 0; g.t = entre(8, 50);
    g.posture = rnd() < 0.4 ? 1 : 0;
    g.cap = (g.bord < 0 ? Math.PI / 2 : -Math.PI / 2) + entre(-0.7, 0.7); // face à la voie
    g.capV = g.cap;
    if (rnd() < 0.3) for (let i = 0; i < places.length; i++) { const p = places[i]; if (!p.pris && p.quai === g.quai && Math.abs(p.u - g.u) < 25) { p.pris = true; g.banc = i; g.u = p.u; g.l = p.l; g.cap = g.capV = p.cap; g.posture = 2; g.t = entre(40, 120); break; } }
  }
  function avancer(g, d) { // d : distance à parcourir (m)
    while (d > 0 && g.k < g.n) {
      const i = g.k * 4;
      const du = g.ch[i] - g.u; const dl = g.ch[i + 1] - g.l; const dy = g.ch[i + 2] - g.y;
      const L = Math.hypot(du, dl);
      const v = g.ch[i + 3];
      const pas = d * v;
      if (Math.abs(du) + Math.abs(dl) > 0.02) g.capV = -Math.atan2(dl, du);
      if (L <= pas) { g.u = g.ch[i]; g.l = g.ch[i + 1]; g.y = g.ch[i + 2]; g.k++; d -= L / v + 1e-3; } else { const t = pas / L; g.u += du * t; g.l += dl * t; g.y += dy * t; g.vK = v; return; }
    }
    if (g.k >= g.n) arrivee(g);
  }

  // ---------- Trains : montée et descente ----------
  // porte la plus proche d'un train (tête en ut, n voitures vers u croissant si s = 1, décroissant si s = -1)
  const surQuai = (q, x) => x > q.pts[0][0] + 1 && x < q.pts[q.pts.length - 1][0] - 1;
  const porte = (ut, n, s, u, q) => { let m = 0; let d = 1e9; for (let c = 0; c < n; c++) for (const p of [6.2, 20.2]) { const x = ut + s * (c * 26.4 + p); if (surQuai(q, x) && Math.abs(x - u) < d) { d = Math.abs(x - u); m = x; } } return m; };
  const quais = { notre: { actif: false, t: 0, desc: 0 }, croise: { actif: false, t: 0, desc: 0 } };
  function echange(dt, E, i, b, voie, ut, n, s, combien) {
    if (!E.actif) { E.actif = true; E.t = 0.6; E.desc = Math.round(combien * (low ? 0.5 : 1)); }
    E.t -= dt;
    if (E.t > 0) return;
    E.t = entre(0.18, 0.5);
    const q = R.quais[i].q;
    if (E.desc > 0) { // un voyageur descend
      E.desc--;
      const x = ut + s * (Math.floor(rnd() * n) * 26.4 + (rnd() < 0.5 ? 6.2 : 20.2));
      const g = surQuai(q, x) ? libreG() : null; // une porte hors du quai reste fermée
      if (g) {
        g.quai = i;
        depart(g, x, voie + b * -1 * 0.9, H_QUAI);
        g.u = x; g.l = couloir(i, x, b, 0.1); g.ch[0] = g.u; g.ch[1] = g.l;
        g.l = couloir(i, x, b, 0.15);
        const autre = rnd() < 0.45 ? Math.floor(rnd() * R.quais.length) : -1;
        g.n = 0; g.k = 0;
        partir(g, autre !== i ? autre : -1);
      }
      return;
    }
    let best = null; let bd = 1e9; // un voyageur monte
    for (const g of gens) if (g.etat === 2 && g.quai === i && g.bord === b) { const d = Math.abs(porte(ut, n, s, g.u, q) - g.u); if (d < bd && d < 40) { bd = d; best = g; } }
    if (best) {
      const g = best; const x = porte(ut, n, s, g.u, q);
      depart(g, g.u, g.l, g.y);
      ajoute(g, x, couloir(i, x, b, 1.1), H_QUAI);
      ajoute(g, x, couloir(i, x, b, -0.55), H_QUAI);
      g.suite = 1;
    }
  }

  function update(dt, camU, jeu) {
    uT.value = (uT.value + dt) % 3600;
    passants?.update(dt);
    // gare active : celle qu'on approche ou qu'on traverse
    let k = -1;
    for (const s of gares.groupes) if (camU > s.u0 - 900 && camU < s.u1 + 80) { k = s.i; break; }
    if (k !== gare) activer(k, k >= 0 && jeu.dessert(line.stations[k].name));
    rames.update(gare);
    if (!R) return;
    const st = line.stations[gare];
    // trains à quai
    const iN = R.quais.findIndex((x) => x.q === line.quais[st.quaiId]);
    if (jeu.portes && iN >= 0 && Math.abs(jeu.u - st.u) < 60) echange(dt, quais.notre, iN, (st.side || 1) > 0 ? -1 : 1, 0, jeu.u, jeu.voitures, -1, 22);
    else quais.notre.actif = false;
    const T = decor.traffic;
    if (T.active && T.portes) {
      const v2 = track.lat2(T.u + 20);
      let i = -1; let b = 0;
      R.quais.forEach((x, j) => { const e = bords(x.q, T.u + 20); if (!e) return; if (Math.abs(e[0] - v2) < 2.4) { i = j; b = -1; } else if (Math.abs(e[1] - v2) < 2.4) { i = j; b = 1; } });
      if (i >= 0) echange(dt, quais.croise, i, b, v2, T.u, T.cars, 1, 18);
    } else quais.croise.actif = false;
    for (const t of rames.liste) if (t.gare === gare) { // trains à quai : descente et montée par vagues
      const E = (t.E ||= { actif: false, t: entre(2, 30), desc: 0, duree: 0 });
      E.duree -= dt;
      if (E.duree < 0) { E.actif = !E.actif; E.duree = E.actif ? 24 : entre(25, 60); if (E.actif) { E.t = 0.5; E.desc = low ? 5 : 11; } }
      if (E.actif) echange(dt, E, t.quai, t.bord, t.lat(t.u + 20), t.u, t.n, 1, 0);
    }
    // arrivées, départs, changements de quai
    flux -= dt;
    if (flux <= 0) {
      const grande = R.quais.length > 2;
      flux = grande ? entre(0.3, 1.1) : entre(4, 9);
      const i = Math.floor(rnd() * R.quais.length);
      if (compte(i) < cibles[i].n * 1.15) entrer(i);
    }
    for (const g of gens) {
      if (!g.etat) continue;
      const c = g.etat === 1 ? (g.pente ? (g.pente > 0 ? 'monte' : 'descend') : g.allure < 0.3 ? 'debout' : 'marche') : g.posture === 2 ? (g.rang < 4 ? 'assisTel' : 'assis') : g.posture ? 'telephone' : g.mains;
      if (c !== g.clip) { g.avant = g.clip; g.clip = c; g.fondu = 0; }
      g.fondu = Math.min(1, g.fondu + dt * 3.2);
      if (g.etat === 1) {
        const lent = g.k < g.n ? g.ch[g.k * 4 + 3] : 1;
        g.allure += ((lent === 0.42 ? 0 : Math.min(1, g.vite / 1.35)) - g.allure) * Math.min(1, dt * 8); // immobile sur l'escalier mécanique
        const esc = g.k < g.n && g.k > 0 && Math.abs(g.ch[g.k * 4 + 2] - g.ch[(g.k - 1) * 4 + 2]) > 1 ? (g.ch[g.k * 4 + 2] > g.ch[(g.k - 1) * 4 + 2] ? 1 : -1) : 0;
        g.pente = lent === 0.42 ? 0 : esc;
        if (g.pente) { // un pied par marche, posé au milieu
          const a = g.ch[(g.k - 1) * 4]; const b = g.ch[g.k * 4]; const x = Math.abs(g.u - a);
          g.phase = x / PAS.monte + 0.147;
          g.dy = (R.type === 'passerelle' ? 0.08 : -0.12) * Math.min(1, x / 0.4, Math.abs(b - g.u) / 0.4);
        } else { g.phase += (dt * g.vite) / g.pas; g.dy = 0; }
        avancer(g, g.vite * dt);
        if (g.etat === 1) { let d = g.capV - g.cap; d = Math.atan2(Math.sin(d), Math.cos(d)); g.cap += d * Math.min(1, dt * 7); }
      } else {
        g.t -= dt;
        if (g.t <= 0) {
          const r = rnd();
          if (g.posture === 2) { g.t = entre(20, 60); } else if (r < 0.28 && R.quais.length > 1 && R.axe) { // change de quai
            let j = Math.floor(rnd() * R.quais.length);
            if (j === g.quai) j = (j + 1) % R.quais.length;
            partir(g, j);
          } else if (r < 0.45) { // fait quelques pas
            const u = g.u + entre(-9, 9); const b = g.bord; const i = g.quai;
            depart(g, g.u, g.l, g.y); place(g, i, b, quaiEn(i, u)[0]);
          } else { g.posture = g.posture === 1 ? 0 : 1; g.t = entre(10, 40); }
        }
      }
    }
  }

  // ---------- Rendu ----------
  const m4 = new THREE.Matrix4(); const q4 = new THREE.Quaternion(); const p3 = new THREE.Vector3(); const s3 = new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0);
  const fosseProche = (g) => R.type === 'passerelle' || R.sorties.some((s) => Math.abs(g.l - s.l) < 6 && (g.u - s.u) * s.dir > -1 && (g.u - s.ub) * s.dir < 1) || R.quais.some((x) => x.volees.some((v) => Math.abs(g.l - v.l) < 6 && (g.u - v.u) * v.dir > -1 && (g.u - v.ua) * v.dir < 2.5));
  const PRES = low ? 4 : 15; const LOIN = low ? 11 : 70; // seuils de détail (m)
  const phaseDe = (g, c) => (c in PAS ? g.phase : uT.value / (c === 'telephone' ? 8 : 10) + g.rang);
  function render(camU = 0) {
    let vus = 0;
    for (let i = 0; i < MAX; i++) {
      const g = gens[i];
      const d = g.u - camU;
      if (!g.etat || d < -60 || d > 330 || (g.y < -1.2 && !fosseProche(g))) { G.cache(i); continue; } // au fond du couloir : invisible
      track.frame(g.u, F);
      const e = g.h * G.echelle;
      m4.compose(p3.set(F.x + F.rx * g.l, g.y + (g.etat === 1 ? g.dy : 0), F.z + F.rz * g.l), q4.setFromAxisAngle(UP, F.yaw + g.cap), s3.set(e, e, e));
      const D = Math.hypot(d, g.l);
      G.poser(i, D < PRES ? 0 : D < LOIN ? 1 : 2, m4, g.clip, phaseDe(g, g.clip), g.avant, phaseDe(g, g.avant), g.fondu >= 1 ? 0 : 1 - g.fondu * g.fondu * (3 - 2 * g.fondu));
      vus++;
    }
    track.frame(camU, F);
    if (passants) vus += passants.render(F.x, F.z);
    G.lot.visible = vus > 0;
    if (vus) G.fin();
  }
  // animation de la gare autour de la cabine (0..1), pour le son
  function presence(camU) {
    if (!R) return 0;
    let n = 0;
    for (const g of gens) if (g.etat && g.y > 0.5 && Math.abs(g.u - camU - 10) < 45) n++;
    return Math.min(1, n / 40);
  }
  return { update, render, presence, gens, passants, etat: () => { const e = { gare: R ? R.nom : null, marche: 0, attente: 0, assis: 0, dessous: 0 }; for (const g of gens) { if (g.etat === 1) e.marche++; if (g.etat === 2) e.attente++; if (g.etat && g.posture === 2) e.assis++; if (g.etat && Math.abs(g.y - H_QUAI) > 0.5) e.dessous++; } return e; } };
}
