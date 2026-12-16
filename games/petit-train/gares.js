// Gares réelles : quais OpenStreetMap calés au bord des rails, marquises, abris, panneaux, bâtiments voyageurs
// modélisés d'après photos (blender/gares.py, blaton.py), parvis. Tout est fixe : un groupe par gare.
import { THREE } from '@kit/three.js';
import { lampe as allumer, lumineux } from './ambiance.js';
import { box, cyl, merge } from './decor.js';
import { poserAcces } from './acces.js';
import { styleDe, materiauxQuai, TRAVEES, coupeVent, tremieReelle, passage, auvent, fosse, materiauFosse, ORDRE, escalierHaut, ascenseur, mobilier, DEMI } from './quais.js';

export const H_QUAI = 1.1; // 38 cm au-dessus des rails : quais bas de la ligne
// modèle du bâtiment voyageurs ; les autres arrêts n'ont que des abris (comme en vrai)
const MODELES = { 'Saint-Ghislain': 'saint_ghislain', Péruwelz: 'peruwelz', Jemappes: 'jemappes', Quaregnon: 'quaregnon', Blaton: 'blaton', Antoing: 'antoing' };
// longueur et profondeur des modèles (m), enseigne : hauteur et avancée sur la façade côté quai
const TAILLE = { saint_ghislain: [78.4, 12.8, 4.75, 0.7], peruwelz: [65, 13.7, 4.7, 0.9], jemappes: [58.7, 12.7, 4.6, 0.6], quaregnon: [34.5, 7.4, 4.38, 1.75], blaton: [39.2, 8.2, 2.62, 0.1, 6.2, 1.9, 0.42], antoing: [41.1, 11.8, 2.7, 0.35] };
const H_PONT = 6.75; // plancher de la passerelle de Mons au-dessus du quai

export function createGares({ scene, track, line, M, modeles, voies, sol, opts }) {
  const LOC = { u: 0, lat: 0, d: 0 };
  const F = {};
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.4 });
  const verre = M.glass;
  const groupes = [];
  // bord des quais hors du gabarit de chaque voie voisine
  const degager = (p) => { for (const v of voies.coupe(p[0])) if (v < (p[1] + p[2]) / 2) p[1] = Math.max(p[1], v + 1.64); else p[2] = Math.min(p[2], v - 1.64); return p; };
  for (const q of line.quais) q.pts.forEach(degager);

  // bords du quai q à l'abscisse u : [gauche, droite]
  function bords(q, u) {
    const P = q.pts;
    if (u < P[0][0] || u > P[P.length - 1][0]) return null;
    let i = 1;
    while (i < P.length - 1 && P[i][0] < u) i++;
    const t = (u - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
    return [P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, P[i - 1][2] + (P[i][2] - P[i - 1][2]) * t];
  }
  // quai élargi jusqu'à la façade du bâtiment voyageurs
  const facade = (st) => {
    const b = st.bat;
    if (!b || Math.abs(b.lat) > 40 || st.name === 'Mons') return null;
    const s = Math.sign(b.lat);
    return { s, u0: b.u - Math.max(b.w, b.d) / 2 - 5, u1: b.u + Math.max(b.w, b.d) / 2 + 5, lat: b.lat - s * (Math.min(b.w, b.d) / 2 - 0.8) };
  };

  // talus d'herbe derrière un quai latéral, sauf contre une maison
  const B = line.arr.buildings;
  // places de parking au pied des quais : le talus s'arrête avant (mur de soutènement)
  const garees = new Set();
  for (const st of line.stations) {
    const A = opts.abords && opts.abords[st.name], { fe, fn } = line.rot;
    if (!A || !A.cases) continue;
    const O = line.origin, ce = (A.o[1] - O.lon) * Math.cos((O.lat * Math.PI) / 180) * 111320 - O.e, cn = (A.o[0] - O.lat) * 110540 - O.n;
    for (let i = 0; i < A.cases.length; i += 5) {
      const e = ce + A.cases[i] / 10, n = cn + A.cases[i + 1] / 10, x = e * fn - n * fe, z = -(e * fe + n * fn);
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b < 10) garees.add(`${Math.round(x + a)},${Math.round(z + b)}`);
    }
  }
  const placeTalus = (x, z, rx, rz) => { for (let d = 0.2; d < 4.4; d += 0.4) if (garees.has(`${Math.round(x + rx * d)},${Math.round(z + rz * d)}`)) return Math.max(0.12, d - 0.3); return 4.2; };
  const maisonPres = (x, z, u) => { for (let i = 0; i < B.length; i += 8) if (Math.abs(B[i] - u) < 60 && Math.hypot(B[i + 1] - x, B[i + 2] - z) < Math.hypot(B[i + 3], B[i + 4]) / 2 + 3.5) return true; return false; };
  function quaiGeo(q, fac, S, trous, ext, plat, mur, bord, talus) {
    const face = (dst, a, b, c, d, nx, ny, nz, uvs) => {
      const k = dst.p.length / 3;
      dst.p.push(...a, ...b, ...c, ...d);
      for (let i = 0; i < 4; i++) dst.n.push(nx, ny, nz);
      dst.t.push(...uvs);
      dst.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    // points du quai, plus les bords des trous et des élargissements
    const [p0, p1] = [q.pts[0][0], q.pts[q.pts.length - 1][0]];
    const us = new Set(q.pts.map((p) => p[0]));
    for (const t of trous) us.add(t.u0).add(t.u1);
    for (const e of ext) for (const d of [0, 0.02]) us.add(e.u0 - d).add(e.u1 + d);
    const liste = [...us].filter((u) => u >= p0 && u <= p1).sort((x, y) => x - y);
    const sec = liste.map((u, n) => {
      const [a, b] = bords(q, u);
      const large = n && n < liste.length - 1 ? 4.2 : 0.2; // le talus se referme aux deux bouts
      track.frame(u, F);
      const { x, z, rx, rz, fx, fz } = F;
      let l0 = a;
      let l1 = b;
      if (fac && u > fac.u0 && u < fac.u1) {
        if (fac.s > 0 && !q.bords[1] && fac.lat > b && fac.lat - b < 16) l1 = fac.lat;
        if (fac.s < 0 && !q.bords[0] && fac.lat < a && a - fac.lat < 16) l0 = fac.lat;
      }
      for (const e of ext) if (u >= e.u0 && u <= e.u1) { l0 = Math.min(l0, e.l - DEMI - 0.5); l1 = Math.max(l1, e.l + DEMI + 0.5); }
      const at = (l, y) => [x + rx * l, y, z + rz * l], at2 = (l) => [x + rx * l, z + rz * l];
      const V = track.voies(u);
      const t0 = !q.bords[0] && l0 === a && !V.some((v) => v < a && v > a - 7) && !maisonPres(x + rx * (a - 3), z + rz * (a - 3), u);
      const t1 = !q.bords[1] && l1 === b && !V.some((v) => v > b && v < b + 7) && !maisonPres(x + rx * (b + 3), z + rz * (b + 3), u);
      const e = H_QUAI + 0.006;
      return { u, l0, l1, t0, t1, haut: at, at: { h0: at(l0, H_QUAI - 0.12), p0: at(l0 - Math.min(large, placeTalus(...at2(l0), -rx, -rz)), -0.85), h1: at(l1, H_QUAI - 0.12), p1: at(l1 + Math.min(large, placeTalus(...at2(l1), rx, rz)), -0.85), g: at(l0, H_QUAI), d: at(l1, H_QUAI), gb: at(l0, -0.75), db: at(l1, -0.75), g1: at(a, e), g2: at(a + S.bande, e), d1: at(b, e), d2: at(b - S.bande, e) }, r: [rx, rz], f: [fx, fz] };
    });
    for (let i = 1; i < sec.length; i++) {
      const A = sec[i - 1];
      const B = sec[i];
      const [ua, ub] = [A.u * 0.25, B.u * 0.25];
      const m = (A.u + B.u) / 2;
      const T = trous.filter((t) => m > t.u0 && m < t.u1).sort((x, y) => x.l - y.l);
      let ga = A.l0;
      let gb = B.l0;
      const bande = (a1, b1) => { if (a1 - ga > 0.02) face(plat, A.haut(ga, H_QUAI), A.haut(a1, H_QUAI), B.haut(b1, H_QUAI), B.haut(gb, H_QUAI), 0, 1, 0, [ga * 0.25, ua, a1 * 0.25, ua, b1 * 0.25, ub, gb * 0.25, ub]); };
      for (const t of T) { bande(t.l - DEMI, t.l - DEMI); ga = gb = t.l + DEMI; }
      bande(A.l1, B.l1);
      face(mur, A.at.gb, A.at.g, B.at.g, B.at.gb, -A.r[0], 0, -A.r[1], [0, ua, 0.55, ua, 0.55, ub, 0, ub]);
      face(mur, A.at.d, A.at.db, B.at.db, B.at.d, A.r[0], 0, A.r[1], [0.55, ua, 0, ua, 0, ub, 0.55, ub]);
      if (A.t0 && B.t0) face(talus, A.at.p0, A.at.h0, B.at.h0, B.at.p0, -A.r[0] * 0.45, 0.89, -A.r[1] * 0.45, [0, ua * 0.8, 0.9, ua * 0.8, 0.9, ub * 0.8, 0, ub * 0.8]);
      if (A.t1 && B.t1) face(talus, A.at.h1, A.at.p1, B.at.p1, B.at.h1, A.r[0] * 0.45, 0.89, A.r[1] * 0.45, [0.9, ua * 0.8, 0, ua * 0.8, 0, ub * 0.8, 0.9, ub * 0.8]);
      if (q.bords[0]) face(bord, A.at.g1, A.at.g2, B.at.g2, B.at.g1, 0, 1, 0, [0, ua, 1, ua, 1, ub, 0, ub]);
      if (q.bords[1]) face(bord, A.at.d2, A.at.d1, B.at.d1, B.at.d2, 0, 1, 0, [1, ua, 0, ua, 0, ub, 1, ub]);
    }
    for (const [S1, k] of [[sec[0], -1], [sec[sec.length - 1], 1]]) {
      const pente = boutPente(S1.u, k, S1.l0, S1.l1);
      if (pente) {
        let A = { u: S1.u, a: S1.l0, b: S1.l1, y: H_QUAI };
        const P = (c, l, y) => { track.frame(c.u, F); return [F.x + F.rx * l, y, F.z + F.rz * l]; };
        for (const B of pente) {
          const [p, q] = k > 0 ? [A, B] : [B, A], ua = p.u * 0.25, ub = q.u * 0.25; track.frame(A.u, F); const { rx, rz } = F;
          face(plat, P(p, p.a, p.y), P(p, p.b, p.y), P(q, q.b, q.y), P(q, q.a, q.y), 0, 1, 0, [p.a * 0.25, ua, p.b * 0.25, ua, q.b * 0.25, ub, q.a * 0.25, ub]);
          face(mur, P(p, p.a, -0.9), P(p, p.a, p.y), P(q, q.a, q.y), P(q, q.a, -0.9), -rx, 0, -rz, [0, ua, p.y * 0.25 + 0.22, ua, q.y * 0.25 + 0.22, ub, 0, ub]);
          face(mur, P(p, p.b, p.y), P(p, p.b, -0.9), P(q, q.b, -0.9), P(q, q.b, q.y), rx, 0, rz, [p.y * 0.25 + 0.22, ua, 0, ua, 0, ub, q.y * 0.25 + 0.22, ub]);
          A = B;
        }
        continue;
      }
      const w = (S1.l1 - S1.l0) * 0.25;
      const p = k < 0 ? [S1.at.db, S1.at.d, S1.at.g, S1.at.gb] : [S1.at.gb, S1.at.g, S1.at.d, S1.at.db];
      face(mur, ...p, S1.f[0] * k, 0, S1.f[1] * k, [0, 0, 0, 0.55, w, 0.55, w, 0]);
    }
  }
  // bout de quai : rampe de 9 m arrondie jusqu'au sol, entre les voies ; null s'il n'y a pas la place (voie, passage à niveau)
  const PENTE = 9;
  function boutPente(ub, k, a, b) {
    if (Math.min(...line.crossings.map((c) => (c - ub) * k).filter((d) => d > 0)) < PENTE + 5) return null;
    const out = [];
    for (let i = 1; i <= 6; i++) {
      const u = ub + (k * PENTE * i) / 6;
      if (u < 5 || u > track.length - 5) return null;
      for (const v of voies.coupe(u)) if (v > a - 1.6 && v < b + 1.6) { if (v < (a + b) / 2) a = Math.max(a, v + 1.64); else b = Math.min(b, v - 1.64); }
      if (b - a < 1) return null;
      out.push({ u, a, b, t: i / 6 });
    }
    const e = out[5]; track.frame(e.u, F);
    const m = (e.a + e.b) / 2, bas = Math.min(0.5, Math.max(-0.16, sol.hauteur(F.x + F.rx * m, F.z + F.rz * m))) - 0.04;
    for (const p of out) p.y = H_QUAI + (bas - H_QUAI) * p.t * p.t * (3 - 2 * p.t);
    return out;
  }
  const vide = () => ({ p: [], n: [], t: [], i: [] });
  function maille(d, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(d.t, 2));
    g.setIndex(d.i);
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    return m;
  }

  // ---------- Mobilier (couleurs de sommets, repère : x = latéral, z = vers l'arrière du train) ----------
  const ACIER = '#3b4046';
  const ROUGE = '#a3262a';
  const abri = merge([ // abri SNCB à cadre rouge, dos vers +x
    box(1.9, 0.1, 6, 0, 2.55, 0, '#8b8f90'), box(0.08, 0.2, 6.04, -0.95, 2.5, 0, ROUGE), box(0.08, 0.2, 6.04, 0.95, 2.5, 0, ROUGE),
    ...[-3, -1, 1, 3].map((z) => box(0.08, 2.5, 0.08, 0.85, 1.25, z, ROUGE)), box(0.08, 2.5, 0.08, -0.85, 1.25, -3, ROUGE), box(0.08, 2.5, 0.08, -0.85, 1.25, 3, ROUGE),
    box(0.06, 0.08, 6, 0.85, 0.45, 0, ROUGE), box(0.42, 0.06, 3.6, 0.5, 0.5, 0, '#b63a34'), box(0.3, 0.45, 0.08, 0.5, 0.22, -1.4, ACIER), box(0.3, 0.45, 0.08, 0.5, 0.22, 1.4, ACIER),
  ]);
  // abri à toit voûté brun translucide, montants blancs (Blaton et petites gares)
  const abriVoute = (() => {
    const BL = '#e2e3df', L = 5.2, P = [];
    for (const x of [-0.95, 0.95]) for (const z of [-L / 2, -L / 6, L / 6, L / 2]) if (x > 0 || Math.abs(z) > 2) P.push(cyl(0.045, 0.045, 2.3, x, 1.15, z, BL, 10));
    for (const x of [-0.98, 0.98]) P.push(box(0.09, 0.12, L + 0.2, x, 2.33, 0, BL));
    const n = opts.low ? 6 : 14, r = 1.28, y = (t) => 2.36 + 0.5 * Math.cos(t), xx = (t) => r * Math.sin(t) / Math.sin(1.25) * 0.86;
    for (let i = 0; i < n; i++) { const a = -1.25 + (2.5 * i) / n, b = -1.25 + (2.5 * (i + 1)) / n, w = Math.hypot(xx(b) - xx(a), y(b) - y(a)); P.push(box(w + 0.015, 0.025, L + 0.5, (xx(a) + xx(b)) / 2, (y(a) + y(b)) / 2 + 0.02, 0, '#4f443d', 0, 0, Math.atan2(y(b) - y(a), xx(b) - xx(a)))); }
    for (const z of [-L / 2 - 0.2, -L / 6, L / 6, L / 2 + 0.2]) for (let i = 0; i < n; i++) { const a = -1.25 + (2.5 * i) / n, b = -1.25 + (2.5 * (i + 1)) / n, w = Math.hypot(xx(b) - xx(a), y(b) - y(a)); P.push(box(w + 0.02, 0.06, 0.05, (xx(a) + xx(b)) / 2, (y(a) + y(b)) / 2 + 0.05, z, '#5f3a34', 0, 0, Math.atan2(y(b) - y(a), xx(b) - xx(a)))); }
    for (const z of [-0.9, -0.3, 0.3, 0.9]) P.push(box(0.46, 0.07, 0.5, 0.55, 0.47, z, '#7d2f35'), box(0.07, 0.42, 0.5, 0.78, 0.72, z, '#7d2f35', 0, 0, -0.15));
    P.push(box(0.08, 0.08, 2.4, 0.6, 0.4, 0, '#3b4046'), box(0.08, 0.42, 0.08, 0.6, 0.2, -0.9, '#3b4046'), box(0.08, 0.42, 0.08, 0.6, 0.2, 0.9, '#3b4046'));
    const v2 = new THREE.BoxGeometry(0.025, 1.85, L - 0.1).translate(0.95, 1.25, 0), b1 = new THREE.BoxGeometry(1.75, 1.85, 0.025).translate(0, 1.25, -L / 2), b2 = new THREE.BoxGeometry(1.75, 1.85, 0.025).translate(0, 1.25, L / 2);
    return { plein: merge(P), verre: merge([v2, b1, b2]) };
  })();
  // abri à soubassement et montants blancs, vitré, toit plat (Harchies, Callenelle)
  const abriBlanc = (() => {
    const BL = '#d9dad5', L = 4.6, W = 1.7, P = [box(W + 0.5, 0.1, L + 0.5, 0, 2.42, 0, '#c3c4bf'), box(W + 0.54, 0.05, L + 0.54, 0, 2.49, 0, '#7f807c'), box(0.06, 0.85, L, W / 2, 0.43, 0, BL)];
    for (const z of [-L / 2, L / 2]) P.push(box(W, 0.85, 0.06, 0, 0.43, z, BL));
    for (let i = 0; i <= 5; i++) P.push(box(0.07, 2.4, 0.07, W / 2, 1.2, -L / 2 + (L * i) / 5, BL));
    for (const z of [-L / 2, L / 2]) for (const x of [-W / 2, 0]) P.push(box(0.07, 2.4, 0.07, x, 1.2, z, BL));
    P.push(box(0.08, 0.1, L, W / 2, 2.32, 0, BL), box(0.08, 0.1, L, -W / 2, 2.32, 0, BL), box(0.4, 0.06, L - 0.5, 0.5, 0.48, 0, '#8a6a4a'), box(0.3, 0.45, 0.08, 0.5, 0.22, -1.5, '#3b4046'), box(0.3, 0.45, 0.08, 0.5, 0.22, 1.5, '#3b4046'));
    return { plein: merge(P), verre: merge([new THREE.BoxGeometry(0.025, 1.45, L).translate(W / 2, 1.58, 0), ...[-L / 2, L / 2].map((z) => new THREE.BoxGeometry(W, 1.45, 0.025).translate(0, 1.58, z))]) };
  })();
  // abri en panneaux de béton gris, toit plat débordant (Jemappes, Ville-Pommeroeul)
  const abriBeton = (() => {
    const B1 = '#8c8f8f', B2 = '#7d8080', L = 4, W = 1.7, P = [box(W + 0.5, 0.12, L + 0.6, -0.05, 2.5, 0, '#9b9c99', 0, 0, 0.03), box(W + 0.56, 0.05, L + 0.66, -0.05, 2.59, 0, '#5f605e', 0, 0, 0.03)];
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) P.push(box(0.07, 0.795, L / 4 - 0.02, W / 2, 0.4 + k * 0.81, -L / 2 + (i + 0.5) * (L / 4), (i + k) % 2 ? B1 : B2));
    for (const z of [-L / 2, L / 2]) { P.push(box(W, 1.1, 0.07, 0, 0.55, z, B1)); for (const x of [-W / 2, 0, W / 2]) P.push(box(0.09, 2.45, 0.09, x, 1.22, z, '#a3a5a2')); }
    P.push(box(0.4, 0.06, L - 0.6, 0.5, 0.48, 0, '#8a6a4a'), box(0.3, 0.45, 0.08, 0.5, 0.22, -1.2, '#3b4046'), box(0.3, 0.45, 0.08, 0.5, 0.22, 1.2, '#3b4046'));
    return { plein: merge(P), verre: merge([-L / 2, L / 2].map((z) => new THREE.BoxGeometry(W, 1.25, 0.025).translate(0, 1.75, z))) };
  })();
  // clôtures de fond de quai, une longueur : palissade de béton blanc, bornes, treillis vert, garde-corps brun à croisillons
  const CLOTURES = {
    palis: (p) => merge([box(0.14, 1.25, 0.14, 0, 0.6, p / 2, '#cfcdc2'), ...[0.35, 0.9].map((y) => box(0.05, 0.1, p, 0.03, y, 0, '#cfcdc2')), ...Array.from({ length: opts.low ? 6 : 14 }, (_, i, a) => { const n = opts.low ? 6 : 14, z = -p / 2 + ((i + 0.5) * p) / n, h = 1.02 + ((i * 7) % 3) * 0.012; return box(0.035, h, (p / n) * 0.56, -0.01, h / 2 + 0.08, z, i % 5 === 2 ? '#bdbbae' : '#d8d6cc'); })]),
    bornes: (p) => merge([cyl(0.085, 0.1, 1.05, 0, 0.5, 0, '#d8d6cc', 10), cyl(0.02, 0.085, 0.07, 0, 1.06, 0, '#bdbbae', 10)]),
    verte: (p) => merge([cyl(0.035, 0.035, 1.5, 0, 0.75, p / 2, '#25503a', 8), ...(opts.low ? [0.2, 0.8, 1.4] : [0.15, 0.35, 0.55, 0.75, 0.95, 1.15, 1.4]).map((y) => box(0.012, 0.014, p, 0, y, 0, '#25503a')), ...Array.from({ length: opts.low ? 5 : 22 }, (_, i) => box(0.009, 1.3, 0.009, 0, 0.78, -p / 2 + ((i + 0.5) * p) / (opts.low ? 5 : 22), '#25503a'))]),
    brune: (p) => { const n = opts.low ? 2 : 4, w = p / n, C = '#4b2b27', L = []; for (let i = 0; i < n; i++) { const z = -p / 2 + (i + 0.5) * w, t = Math.atan2(0.78, w); L.push(box(0.05, 1.08, 0.05, 0, 0.54, z + w / 2, C)); for (const s of [-1, 1]) L.push(box(0.02, 0.022, Math.hypot(0.78, w), 0, 0.6, z, C, s * t)); } for (const y of [0.18, 1.02]) L.push(box(0.045, 0.045, p, 0, y, 0, C)); return merge(L); },
  };
  const abriVerre = new THREE.BoxGeometry(0.03, 1.9, 5.8).translate(0.85, 1.5, 0);
  const poteaux = (l) => merge([cyl(0.045, 0.045, 2.9, 0, 1.45, -l / 2, '#d8dad8', 6), cyl(0.045, 0.045, 2.9, 0, 1.45, l / 2, '#d8dad8', 6)]);
  const mat = cyl(0.05, 0.05, 3.3, 0, 1.65, 0, '#3a3f45', 6); // mât d'horloge
  const poteau = cyl(0.04, 0.04, 2.5, 0, 1.25, 0, '#8d9399', 6);
  const lampe = mobilier.lampe();

  const q4 = new THREE.Quaternion();
  const p3 = new THREE.Vector3();
  const UN = new THREE.Vector3(1, 1, 1);
  const UP = new THREE.Vector3(0, 1, 0);
  const pose = (u, l, y, tour = 0) => { track.frame(u, F); return new THREE.Matrix4().compose(p3.set(F.x + F.rx * l, y, F.z + F.rz * l), q4.setFromAxisAngle(UP, F.yaw + tour), UN); };
  const couleurs = (g, c) => { // recolorie la carrosserie (sommets blancs)
    const o = g.clone();
    const a = o.attributes.color.array;
    const k = new THREE.Color(c);
    for (let i = 0; i < a.length; i += 3) if (a[i] > 0.95 && a[i + 1] > 0.95) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; }
    return o;
  };

  // ---------- Accès : escaliers, ascenseurs, élargissements du quai ----------
  const ACC = poserAcces(line, track);
  function preparer(st, S, Q) {
    const A = ACC[st.name];
    // un escalier débouche juste avant le quai : on prolonge le quai jusqu'à lui (Antoing)
    if (A && A.type === 'souterrain') for (const e of A.esc) for (const q of Q) {
      const P = q.pts, D = P[0], E = P[P.length - 1];
      for (const [B, k] of [[D, -1], [E, 1]]) {
        const d = (e.b.u - B[0]) * k;
        if (d > 0 && d < 12 && e.b.l > B[1] - 5 && e.b.l < B[2] + 5) { const fin = e.a.u + Math.sign(e.a.u - e.b.u) * 3.4; for (let u = B[0] + k * 4; (fin - u) * k > 2; u += k * 4) { const p = degager([u, B[1], B[2]]); if (k < 0) P.unshift(p); else P.push(p); } const p = degager([fin, B[1], B[2]]); if (k < 0) P.unshift(p); else P.push(p); e.bout = true; }
      }
    }
    const infos = Q.map((q) => ({ q, volees: [], trous: [], ext: [], asc: [] }));
    if (!A) return { infos, acc: null };
    const pont = A.type === 'passerelle';
    const trouver = (p) => { // quai le plus proche de ce point
      let m = null;
      let dm = 9;
      for (const i of infos) {
        const b = bords(i.q, p.u);
        if (!b) continue;
        const d = p.l < b[0] ? b[0] - p.l : p.l > b[1] ? p.l - b[1] : 0;
        if (d < dm) { dm = d; m = i; }
      }
      return m;
    };
    for (const e of A.esc) {
      const i = trouver(e.b);
      if (!i) continue;
      const [a, b] = bords(i.q, e.b.u);
      let l = e.b.l;
      // jamais sur la bande d'arrêt ni sur une voie
      if (i.q.bords[0]) l = Math.max(l, a + 0.95 + DEMI);
      if (i.q.bords[1]) l = Math.min(l, b - 0.95 - DEMI);
      const dir = Math.sign(e.a.u - e.b.u) || 1;
      const run = Math.max(6, Math.abs(e.a.u - e.b.u));
      const v = { u: e.b.u, l, dir, run, pont, meca: e.meca, ua: e.b.u + dir * run, la: e.a.l, H: pont ? H_PONT : -Math.min(3.9, run * 0.65) };
      if (!pont) {
        const long = run - Math.min(2.9, run * 0.4);
        v.trou = { u0: Math.min(v.u, v.u + dir * long), u1: Math.max(v.u, v.u + dir * long), l, long };
        i.trous.push(v.trou);
        if ((l - DEMI < a && !i.q.bords[0]) || (l + DEMI > b && !i.q.bords[1])) { const f = [v.trou.u0, v.trou.u1, v.u - dir * 4, ...(e.bout ? [v.ua + dir * 3.2] : [])]; i.ext.push({ u0: Math.min(...f), u1: Math.max(...f), l }); }
      }
      i.volees.push(v);
    }
    for (const p of A.asc) { const i = trouver(p); if (i) i.asc.push(p); }
    return { infos, acc: A };
  }

  // panneaux d'une gare : une seule image (nom, voies, direction, départs)
  function planche(st, Q, acc) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const x = c.getContext('2d');
    const cell = {};
    const ecrit = (nom, X, Y, W, H, txt, o = {}) => {
      cell[nom] = [X / 1024, 1 - (Y + H) / 512, (X + W) / 1024, 1 - Y / 512];
      x.fillStyle = o.bg || '#1b2f55'; x.fillRect(X, Y, W, H);
      if (o.cadre !== false) { x.strokeStyle = o.fg || '#fff'; x.lineWidth = 5; x.strokeRect(X + 5, Y + 5, W - 10, H - 10); }
      x.fillStyle = o.fg || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let t = o.t || H * 0.6;
      x.font = `bold ${t}px Arial, sans-serif`;
      const l = x.measureText(txt).width;
      if (l > W - 36) { t *= (W - 36) / l; x.font = `bold ${t}px Arial, sans-serif`; }
      x.fillText(txt, X + W / 2, Y + H / 2 + 2);
    };
    const petit = styleDe(st.name).min; // petites haltes : nom en minuscules, sans cadre
    ecrit('nom', 0, 0, 640, 120, petit ? st.name : st.name.toUpperCase(), petit ? { cadre: false, t: 58, bg: '#22459a' } : {});
    ecrit('arret', 644, 0, 160, 120, 'ARRÊT', { bg: '#f2f2ee', fg: '#111', t: 40 });
    const V = Q.map((q) => q.ref).filter(Boolean);
    const n = V.join(' – ').split(/[ –]+/).filter((s) => /^\d+$/.test(s)).map(Number).sort((a, b) => a - b);
    const plage = n.length > 1 ? `Voies ${n[0]} à ${n[n.length - 1]}` : 'Voies';
    ecrit('dir', 0, 124, 640, 100, `${acc && acc.type === 'passerelle' ? '↑' : '↓'}  ${plage}   ·   Sortie`, { cadre: false });
    ecrit('acces', 644, 124, 186, 100, 'GARE · VOIES', { cadre: false, t: 30 });
    ecrit('sortie', 834, 124, 186, 100, 'SORTIE →', { cadre: false, t: 34 });
    V.forEach((r, i) => ecrit('q' + r, (i % 6) * 170, 228 + Math.floor(i / 6) * 4, 166, 100, r, { t: 72 }));
    cell.ecran = [0, 0, 1, (512 - 332) / 512 - 0.004];
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const autres = line.stations.filter((s) => s.name !== st.name);
    let vue = -1;
    // écran des départs : heure du jeu, vrai prochain départ du service s'il y en a un
    function departs(clock, depart) {
      const min = Math.floor(clock / 60);
      if (min === vue) return;
      vue = min;
      x.fillStyle = '#0b1322'; x.fillRect(0, 332, 1024, 180);
      const hm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      const bouts = [line.stations[line.stations.length - 1].name, line.stations[0].name];
      const L = [];
      const k = Math.round(st.u / 1300);
      for (const [d, p, cat] of [[0, k % 60, 'IC'], [1, (k * 7 + 22) % 60, 'IC'], [0, (k + 30) % 60, 'L'], [1, (k * 7 + 49) % 60, 'L']]) {
        if (bouts[d] === st.name) continue;
        let m = Math.floor(min / 60) * 60 + p;
        if (m < min) m += 60;
        L.push([m, cat, bouts[d], n.length ? n[(p + d) % n.length] : '']);
      }
      if (depart && depart.m >= min) L.push([depart.m, depart.cat, bouts[0] === st.name ? autres[0].name : bouts[0], depart.voie]);
      L.sort((a, b) => a[0] - b[0]);
      x.textBaseline = 'middle';
      x.font = 'bold 30px Arial, sans-serif';
      x.fillStyle = '#8fb4e8'; x.textAlign = 'left'; x.fillText('Départs', 18, 352); x.textAlign = 'right'; x.fillStyle = '#fff'; x.fillText(hm(min), 1006, 352);
      x.font = 'bold 38px Arial, sans-serif';
      L.slice(0, 3).forEach((r, i) => {
        const y = 394 + i * 45;
        x.fillStyle = i % 2 ? '#14213a' : '#101a2e'; x.fillRect(0, y - 22, 1024, 44);
        x.textAlign = 'left'; x.fillStyle = '#ffd35a'; x.fillText(hm(r[0]), 18, y);
        x.fillStyle = '#fff'; x.fillText(r[2], 160, y); x.fillText(r[1], 790, y);
        x.textAlign = 'right'; x.fillText(String(r[3]), 1000, y);
      });
      t.needsUpdate = true;
    }
    departs(0);
    return { cell, t, departs };
  }
  const uvs = (g, c) => { const a = g.attributes.uv.array; for (let i = 0; i < a.length; i += 2) { a[i] = c[0] + (c[2] - c[0]) * a[i]; a[i + 1] = c[1] + (c[3] - c[1]) * a[i + 1]; } return g; };
  // panneau recto verso ; rot 0 = face au train
  const pancarte = (w, h, y, m, cell, rot = 0) => [rot, rot + Math.PI].map((a) => uvs(new THREE.PlaneGeometry(w, h), cell).rotateY(a).translate(Math.sin(a) * 0.045, y, Math.cos(a) * 0.045).applyMatrix4(m));

  const objets = []; // horloges : posées par world.js avec le modèle chargé après coup
  const reseau = []; // pour la foule : quais, escaliers, couloirs et sorties de chaque gare
  line.stations.forEach((st, si) => {
    if (st.u == null) return;
    const S = styleDe(st.name);
    const matQ = materiauxQuai(S);
    const g = new THREE.Group();
    const plat = vide();
    const mur = vide();
    const bord = vide();
    const talus = vide();
    const piece = [];
    const glaces = [];
    const signes = [];
    const fosses = []; const couvercles = []; const trappes = [];
    const add = (geo, m) => piece.push(geo.clone().applyMatrix4(m));
    const glace = (geo, m) => glaces.push(geo.clone().applyMatrix4(m));
    const fac = facade(st);
    const Q = line.quais.filter((q) => q.gare === st.name);
    const { infos, acc } = preparer(st, S, Q);
    const P = planche(st, Q, acc);
    const trousTous = infos.flatMap((i) => [...i.trous, ...i.volees.filter((v) => v.pont).map((v) => ({ u0: Math.min(v.u, v.ua) - 1.2, u1: Math.max(v.u, v.ua) + 1.2, l: v.l })), ...i.asc.map((p) => ({ u0: p.u - 1.5, u1: p.u + 1.5, l: p.l }))]);
    // décale une abscisse qui tomberait sur un escalier ou un ascenseur
    const libre = (u, l, r = 1) => !trousTous.some((t) => u > t.u0 - r - 1 && u < t.u1 + r + 1 && Math.abs(l - t.l) < DEMI + r);
    reseau[si] = { nom: st.name, type: acc ? acc.type : 'surface', axe: acc ? { u: acc.axe.reduce((s, p) => s + p.u, 0) / acc.axe.length, l0: Math.min(...acc.axe.map((p) => p.l)), l1: Math.max(...acc.axe.map((p) => p.l)) } : null, sorties: [], passage: null, facade: fac, quais: infos.map((i) => ({ q: i.q, volees: i.volees, rampes: [] })), poteaux: [], bancs: [] };
    const R = reseau[si];
    for (const info of infos) {
      const { q, volees, trous, ext } = info;
      quaiGeo(q, fac, S, trous, ext, plat, mur, bord, talus);
      const u0 = q.pts[0][0];
      const u1 = q.pts[q.pts.length - 1][0];
      const long = u1 - u0;
      const central = (q.bords[0] && q.bords[1]) || st.name === 'Mons';
      // côté sans voie (dos des abris) : +1 = droite
      const dos = central ? 0 : q.bords[0] ? 1 : -1;
      const devant = fac && !central && Math.sign(fac.s) === dos ? fac : null;
      const enFace = (u) => devant && st.name !== 'Tournai' && u > devant.u0 - 2 && u < devant.u1 + 2;
      const lat = (u, marge) => { const [a, b] = bords(q, u); return central ? (a + b) / 2 : dos > 0 ? Math.max((a + b) / 2, b - marge) : Math.min((a + b) / 2, a + marge); };
      const placer = (u, marge, r = 1) => { for (const d of [0, 5, -5, 10, -10, 15, -15, 20, -20]) { const v = u + d; if (v < u0 + 2 || v > u1 - 2) continue; const l = lat(v, marge); if (!enFace(v) && libre(v, l, r)) return [v, l]; } return null; };

      // escaliers et ascenseurs
      for (const v of volees) {
        const m = pose(v.u, v.l, H_QUAI, v.dir > 0 ? 0 : Math.PI);
        if (v.pont) {
          const e = escalierHaut(v.run, v.H, v.meca, opts.low);
          add(e.plein, m); glace(e.verre, m);
        } else {
          add(tremieReelle(v.trou.long, -v.H / v.run, S), m);
          const f = fosse(v.run, -v.H, v.trou.long, volees.some((w) => w !== v && w.dir !== v.dir && Math.abs(w.ua - v.ua) < 4 && Math.abs(w.l - v.l) < 1.5), Math.min(v.ua - u0, u1 - v.ua) < 5 ? DEMI + 0.05 : 7);
          fosses.push(f.plein.applyMatrix4(m)); couvercles.push(f.couvercle.applyMatrix4(m)); trappes.push(m.clone().invert(), v.trou.long);
          // panneau de direction au-dessus de la première marche
          add(merge([cyl(0.04, 0.04, 2.75, -DEMI - 0.12, 1.37, 0.1, S.rampe, 6), cyl(0.04, 0.04, 2.75, DEMI + 0.12, 1.37, 0.1, S.rampe, 6), box(2.4, 0.46, 0.06, 0, 2.55, 0.1, '#1b2f55')]), m);
          signes.push(...pancarte(2.3, 0.36, 2.55, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.1)), P.cell.dir));
        }
      }
      for (const p of info.asc) { const pont = acc.type === 'passerelle'; const e = ascenseur(pont ? 5.7 : 3.2, S); const m = pose(p.u, p.l, H_QUAI); add(e.plein, m); glace(e.verre, m); }

      // marquises
      const couvert = []; // abscisses des poteaux
      const sieges = []; // bancs intégrés aux marquises : abscisse, écart, places
      const trav = (type, w, uc, i, pied = true, long = 1) => {
        const [a, b] = bords(q, uc) || [];
        if (a == null) return;
        const T = TRAVEES[type](Math.min(w, b - a - 0.7), opts.low, i);
        const m = pose(uc, (a + b) / 2, H_QUAI).scale(new THREE.Vector3(1, 1, long));
        add(T.plein, m);
        if (T.verre) glace(T.verre, m);
        if (pied) couvert.push(uc);
        for (const z of type === 'mons' ? [-4, 4] : [0]) { p3.set(0, type === 'mons' ? 4.1 : 3.3, z).applyMatrix4(m); allumer(p3.x, p3.y, p3.z, { type: 'quai', rayon: 12, force: type === 'mons' ? 0.8 : 0.7, halo: 0.45 }); }
      };
      if (S.marquise === 'mons' && volees.length) {
        const bas = volees.map((v) => v.u);
        for (const s of [-1, 1]) { const d = (s < 0 ? Math.min(...bas) : Math.max(...bas)) + s * 10.5; for (let i = 0; i < 8; i++) { const uc = d + s * i * 16; if (uc > u0 + 10 && uc < u1 - 10) { trav('mons', 8, uc, i); sieges.push([uc - 2.35, 0.5, 4], [uc + 2.35, 0.5, 4]); } } }
      }
      if (S.marquise === 'ghislain' && volees.length && !devant) { // 33 m au-dessus des deux volées (emprise OSM)
        const c = acc.axe[1].u;
        for (const k of [-2, -1, 0, 1, 2]) trav('ghislain', 7.2, c + k * 8, k);
      }
      if (S.marquise === 'tournai' && volees.length && !devant) {
        const c = acc.axe[1].u;
        for (let k = -7; k <= 3; k++) trav('tournai', 6.6, c + k * 11, k + 20, true, 11 / 9); // un pied entre les escaliers, les autres à 4 m
        const cv = coupeVent();
        for (const k of [-6, -4, -2, 2]) { const uc = c + k * 11 + 5.5; const b = bords(q, uc); if (!b) continue; const m = pose(uc, (b[0] + b[1]) / 2, H_QUAI); add(cv.plein, m); glace(cv.verre, m); couvert.push(uc); sieges.push([uc, 0.3, 8]); }
      }
      R.poteaux.push(...couvert);

      // abris : hors des trois grandes gares
      if (!S.marquise) for (const t of long > 170 ? [0.3, 0.68] : [0.55]) {
        const pl = placer(u0 + long * t, 1.15, 3.5);
        if (!pl) continue;
        const [aa, bb] = bords(q, pl[0]);
        if (bb - aa < 3.2) continue;
        const M1 = pose(pl[0], pl[1], H_QUAI, dos < 0 ? Math.PI : 0);
        const A = { voute: abriVoute, vouteR: abriVoute, blanc: abriBlanc, beton: abriBeton }[S.abri];
        if (A) { add(A.plein, M1); if (A.verre) glace(A.verre, M1); } else { add(abri, M1); glace(abriVerre, M1); }
        p3.set(0, 2.4, 0).applyMatrix4(M1); allumer(p3.x, p3.y, p3.z, { type: 'quai', rayon: 8, force: 0.5, halo: 0.35 });
        couvert.push(pl[0]);
      }
      // clôture à l'arrière du quai et rampes d'accès aux deux bouts (petites gares, quais latéraux)
      if (!S.marquise && S.cloture !== null && dos) {
        const arr = (u) => { const [a, b] = bords(q, u); return dos > 0 ? b + 0.04 : a - 0.04; };
        const pas = opts.low ? 5 : 2.5;
        for (let u = u0 + 0.3; u + pas < u1 - 0.2; u += pas) {
          if (enFace(u) || enFace(u + pas) || ext.some((e) => u + pas > e.u0 - 0.4 && u < e.u1 + 0.4)) continue;
          const [la, lb] = [arr(u), arr(u + pas)];
          if (S.cloture && S.cloture !== 'blanche') { add(CLOTURES[S.cloture](pas).rotateY(Math.atan2(lb - la, pas)), pose(u + pas / 2, (la + lb) / 2, H_QUAI)); continue; }
          if (S.cloture === 'blanche') { // barrière de béton peinte en blanc : poteaux et deux lisses rondes
            add(merge([box(0.16, 1.05, 0.14, 0, 0.5, pas / 2, '#dcdad2'), box(0.16, 0.07, 0.14, 0, 1.06, pas / 2, '#c9c6bc', 0, Math.PI / 4), ...[0.42, 0.84].map((y) => cyl(0.045, 0.045, pas, 0, 0, 0, '#d8d6ce', 8).rotateX(Math.PI / 2).translate(0, y, 0))]).rotateY(Math.atan2(lb - la, pas)), pose(u + pas / 2, (la + lb) / 2, H_QUAI));
            continue;
          }
          const c = merge([box(0.06, 1.15, 0.06, 0, 0.57, pas / 2, S.acier), ...[0.12, 0.6, 1.12].map((y) => box(0.045, 0.045, pas, 0, y, 0, S.acier)), ...(opts.low ? [] : Array.from({ length: 8 }, (_, i) => box(0.018, 1.0, 0.018, 0, 0.62, pas / 2 - (i + 0.5) * (pas / 8), S.acier)))]);
          add(c.rotateY(Math.atan2(lb - la, pas)), pose(u + pas / 2, (la + lb) / 2, H_QUAI));
        }
        for (const [ub, k] of [[u0, -1], [u1, 1]]) {
          const [a, b] = bords(q, ub), l = dos > 0 ? b - 0.9 : a + 0.9;
          const route = Math.min(...line.crossings.map((c) => (c - ub) * k).filter((d) => d > 0)); // passage à niveau voisin
          const pente = boutPente(ub, k, a, b);
          if (pente) { R.quais[infos.indexOf(info)].rampes.push({ u: ub, pied: ub + k * PENTE, l: (pente[5].a + pente[5].b) / 2, y: pente[5].y }); continue; }
          const long = Math.min(13, route - 5.5);
          const bon = long > 5 && [0, 0.3, 0.6, 1].every((d) => track.voies(ub + k * d * long).every((v) => Math.abs(v - l) > 2.62));
          if (!bon) continue;
          track.frame(ub + k * long, F);
          const y = sol.hauteur(F.x + F.rx * l, F.z + F.rz * l) + 0.05, d = H_QUAI - y, p = -Math.atan2(d, long), L = Math.hypot(d, long), m = pose(ub + (k * long) / 2, l, (H_QUAI + y) / 2, k > 0 ? 0 : Math.PI);
          const t = [box(1.75, 0.5, L, 0, -0.25, 0, '#a7a196', p)];
          for (const s of [-1, 1]) { for (const h of [0.55, 1]) t.push(box(0.045, 0.045, L, s * 0.84, h, 0, S.rampe, p)); for (let i = 0; i <= 5; i++) { const z = -long / 2 + (i * long) / 5; t.push(box(0.05, 1, 0.05, s * 0.84, 0.5 + (z / long) * d, z, S.rampe)); } }
          add(merge(t), m);
          R.quais[infos.indexOf(info)].rampes.push({ u: ub, pied: ub + k * long, l, y });
        }
      }
      const degage = (u, r = 2) => !couvert.some((c) => Math.abs(c - u) < r);
      const sous = (u) => couvert.some((c) => Math.abs(c - u) < 9);
      const pris = []; // mobilier déjà posé : abscisse, écart, demi-longueur
      const pl2 = (t, marge, r) => {
        for (const d of [0, 3, -3, 6, -6, 9, -9, 12, -12, 15]) {
          const p = placer(u0 + long * t + d, marge, r);
          if (!p || !degage(p[0]) || sieges.some((q) => Math.abs(q[0] - p[0]) < q[2] * 0.3 + r + 0.4) || pris.some((q) => Math.abs(q[0] - p[0]) < q[2] + r + 0.5 && Math.abs(q[1] - p[1]) < 1.6)) continue;
          pris.push([p[0], p[1], r]);
          return p;
        }
        return null;
      };

      // lampes : pas sous les marquises
      const lampeQ = mobilier.lampe(S.marquise ? S.rampe : '#8d9399');
      for (let u = u0 + 12; u < u1 - 6; u += 28) if (!enFace(u) && !(S.marquise && sous(u)) && libre(u, lat(u, 0.5), 0.4)) { const m = pose(u, lat(u, 0.5), H_QUAI); add(lampeQ, m); for (const s of [-0.8, 0.8]) { p3.set(s, 5.25, 0).applyMatrix4(m); allumer(p3.x, p3.y, p3.z, { type: 'quai', rayon: 14, force: 0.36, halo: 0.9 }); } }
      // nom de la gare : parallèle au quai
      for (const t of [0.12, 0.34, 0.58, 0.82]) {
        const p = pl2(t, 0.35, 1.4);
        if (!p) continue;
        const m = pose(p[0], p[1], H_QUAI);
        add(poteaux(2.7), m);
        signes.push(...pancarte(2.7, 0.5, 2.5, m, P.cell.nom, Math.PI / 2));
      }
      // numéros de voie, face au train, à plusieurs endroits
      if (q.ref) for (const t of [0.2, 0.5, 0.91]) {
        const p = pl2(t, 1.1, 0.6);
        if (!p) continue;
        const m = pose(p[0], p[1], H_QUAI);
        add(poteau, m);
        signes.push(...pancarte(1, 0.6, 2.6, m, P.cell['q' + q.ref]));
      }
      // écrans des départs
      if (st.bat || acc) for (const t of S.marquise ? [0.4, 0.66] : [0.52]) {
        const p = pl2(t, 0.9, 1);
        if (!p) continue;
        const m = pose(p[0], p[1], H_QUAI);
        add(merge([cyl(0.045, 0.045, 2.9, 0, 1.45, 0, S.acier, 6), box(1.9, 0.42, 0.07, 0, 2.75, 0, '#20262c')]), m);
        signes.push(...pancarte(1.82, 0.36, 2.75, m, P.cell.ecran));
      }
      // bancs, corbeilles de tri, affiches, distributeurs
      const iQ = infos.indexOf(info);
      // places assises : s = côté regardé (-1 gauche)
      const assise = (u, l, s, n = 3) => { for (let k = 0; k < n; k++) R.bancs.push({ quai: iQ, u: u + (k - (n - 1) / 2) * 0.58, l: l + s * 0.04, cap: s < 0 ? Math.PI / 2 : -Math.PI / 2 }); };
      for (const [uc, d, n] of sieges) for (const s of [-1, 1]) { const b = bords(q, uc); assise(uc, (b[0] + b[1]) / 2 + s * d, s, n); }
      const banc = mobilier[S.banc]();
      const tourB = dos < 0 ? Math.PI : 0;
      if (S.marquise !== 'mons') for (const t of [0.18, 0.27, 0.46, 0.62, 0.74, 0.88]) { const p = pl2(t, 0.7, central ? 2.6 : 1.2); if (!p) continue; add(banc, pose(p[0], p[1], H_QUAI, tourB)); assise(p[0], p[1], tourB ? 1 : -1); if (central) { add(banc, pose(p[0] + 2.6, p[1], H_QUAI, Math.PI)); assise(p[0] + 2.6, p[1], 1); } }
      for (const t of [0.22, 0.44, 0.7, 0.86]) { const p = pl2(t, 0.6, 0.9); if (p && !S.marquise) add(merge([cyl(0.2, 0.17, 0.72, 0, 0.5, 0, '#33383b', 14), cyl(0.22, 0.22, 0.05, 0, 0.88, 0, '#9aa0a2', 14), cyl(0.03, 0.03, 0.3, 0, 0.1, 0, '#33383b', 6)]), pose(p[0] + 0.6, p[1], H_QUAI)); else if (p) add(mobilier.tri(), pose(p[0] + 0.6, p[1], H_QUAI, Math.PI / 2)); }
      for (const t of [0.3, 0.64]) { const p = pl2(t, 0.6, 0.9); if (p) add(mobilier.affiche(), pose(p[0], p[1], H_QUAI)); }
      if (st.bat || acc) {
        let t = volees.length ? Math.min(0.9, Math.max(0.1, (volees[0].u - volees[0].dir * 8 - u0) / long)) : 0.5;
        for (let k = 0; k < 8 && sieges.some((q) => Math.abs(q[0] - u0 - t * long) < 3.4); k++) t += 1.2 / long; // pas dans un banc
        const p = pl2(t, 1, 1);
        if (p) add(mobilier.billets(), pose(p[0], p[1], H_QUAI, dos > 0 ? -Math.PI / 2 : Math.PI / 2)); }
      const pH = pl2(0.56, 0.6, 1);
      if (pH) { objets.push({ gare: si, type: 'horloge', u: pH[0], l: pH[1], tour: 0 }); add(mat, pose(pH[0], pH[1], H_QUAI)); }
    }
    // sortie du souterrain vers la rue, de l'autre côté des voies : escalier sous un auvent de verre
    if (acc && acc.type === 'souterrain') for (const s of acc.sortie) {
      const [a, b] = s;
      const dir = Math.sign(a.u - b.u) || 1;
      track.frame(b.u, F);
      const y = sol.hauteur(F.x + F.rx * b.l, F.z + F.rz * b.l) + 0.16;
      const run = Math.max(7.4, Math.abs(a.u - b.u)), H = Math.max(3.6, y - H_QUAI + 3.9), long = run - 2.9;
      const m = pose(b.u, b.l, y, dir > 0 ? 0 : Math.PI);
      add(tremieReelle(long, H / run, S), m);
      const f = fosse(run, H, long, false);
      fosses.push(f.plein.applyMatrix4(m)); couvercles.push(f.couvercle.applyMatrix4(m));
      const V = auvent(long, S);
      add(V.plein, m); glace(V.verre, m);
      signes.push(...pancarte(2.7, 0.42, 2.62, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.75)), P.cell.acces));
      R.sorties.push({ u: b.u, l: b.l, y, ub: b.u + dir * run, yb: y - H, dir });
    }
    // passage de plain-pied dans le bâtiment, du premier quai à la place (Tournai : sous le grand arc du pavillon d'angle, blender/tournai.py)
    if (acc && acc.passage) {
      const [r, q] = acc.passage;
      const s = Math.sign(q.l - r.l), b = infos.map((i) => bords(i.q, q.u)).filter(Boolean).sort((x, y) => Math.abs(x[0] - q.l) - Math.abs(y[0] - q.l))[0];
      const bord = s > 0 ? b[0] : b[1], long = Math.abs(q.l - r.l);
      track.frame(q.u, F);
      const l0 = r.l - s * 2.6, yr = sol.hauteur(F.x + F.rx * l0, F.z + F.rz * l0) + 0.1;
      const T = passage(long, H_QUAI - yr);
      const m = pose(q.u, (q.l + r.l) / 2, H_QUAI, s > 0 ? 0 : Math.PI);
      add(T.plein, m);
      for (const e of [-1, 1]) signes.push(uvs(new THREE.PlaneGeometry(2.3, 0.36).rotateY((e * Math.PI) / 2).translate(e * (long / 2 + 0.3), 4.6, 0), e > 0 ? P.cell.sortie : P.cell.acces).applyMatrix4(m));
      R.passage = { u: q.u, l0, l1: bord, yr, s };
    }
    // repère d'arrêt au bout de notre quai
    {
      const m = pose(st.u, (st.side || 1) * 2.4, H_QUAI);
      add(poteau, m);
      signes.push(...pancarte(0.6, 0.45, 2.5, m, P.cell.arret));
    }
    // passerelle de Mons : coursives entre le hall et les escaliers
    if (acc && acc.type === 'passerelle') for (const info of infos) for (const v of info.volees) {
      const bout = acc.axe[0].u + Math.sign(v.ua - acc.axe[0].u) * 9;
      const L = Math.abs(v.ua - bout) + 0.4;
      const m = pose((v.ua + bout) / 2, v.l, H_QUAI);
      add(merge([box(3.1, 0.5, L, 0, H_PONT - 0.25, 0, '#dcdedb'), ...[-1, 1].map((s) => box(0.1, 0.08, L, s * 1.5, H_PONT + 1.05, 0, '#c9ced1'))]), m);
      for (const s of [-1, 1]) glace(new THREE.BoxGeometry(0.03, 1, L).translate(s * 1.5, H_PONT + 0.5, 0), m);
    }
    // bâtiment voyageurs
    const bat = st.bat;
    let enseigne = null;
    if (bat && MODELES[st.name]) {
      const lot = modeles.blaton.geo[MODELES[st.name]] ? modeles.blaton : modeles.gares;
      const geo = lot.geo[MODELES[st.name]];
      const T = TAILLE[MODELES[st.name]];
      const m = new THREE.Mesh(geo, lot.mat);
      const along = bat.w >= bat.d;
      const W = along ? bat.w : bat.d;
      const D = along ? bat.d : bat.w;
      m.scale.set(D / T[1], 1, W / T[0]);
      // façade « quai » (+x du modèle) tournée vers nos voies
      const ax = along ? -Math.sin(bat.ang) : Math.cos(bat.ang);
      const az = along ? Math.cos(bat.ang) : Math.sin(bat.ang);
      track.frame(bat.u, F);
      const s = (F.x - bat.x) * ax + (F.z - bat.z) * az >= 0 ? 1 : -1;
      m.rotation.y = Math.atan2(-az * s, ax * s);
      m.position.set(bat.x, H_QUAI - 0.02, bat.z);
      m.castShadow = true;
      m.receiveShadow = true;
      sansPoteaux(m);
      g.add(m);
      enseigne = new THREE.PlaneGeometry(T[5] || 4.4, T[6] || 0.9).rotateY(Math.PI / 2).translate(D / 2 + T[3], T[2] + (T[6] || 0.9) / 2, T[4] || 0).applyMatrix4(new THREE.Matrix4().makeRotationY(m.rotation.y).setPosition(m.position));
      place(m, bat, W, D, si);
    }
    // bâtiments voisins qui ont leur modèle (cabine de signalisation, local technique)
    for (const b of st.annexes || []) {
      const m = new THREE.Mesh(modeles.blaton.geo[b.modele], modeles.blaton.mat);
      track.frame(b.u, F);
      const s = (F.x - b.x) * -Math.sin(b.ang) + (F.z - b.z) * Math.cos(b.ang) >= 0 ? 1 : -1;
      m.rotation.y = Math.atan2(-Math.cos(b.ang) * s, -Math.sin(b.ang) * s);
      m.position.set(b.x, sol.sous(b.x, b.z, b.w, b.d, b.ang, [0, 0])[1] + 0.04, b.z);
      m.castShadow = m.receiveShadow = true;
      add(box(b.d - 0.1, 2, b.w - 0.1, 0, -1.01, 0, '#77736b'), new THREE.Matrix4().makeRotationY(m.rotation.y).setPosition(m.position));
      g.add(m);
    }
    // les auvents ont des poteaux réguliers : pas de poteau au milieu de l'escalier
    function sansPoteaux(m) {
      if (!trappes.length) return;
      m.updateMatrixWorld(true);
      const geo = m.geometry.clone(); const A = geo.attributes.position; const I = geo.index; const n = I ? I.count : A.count;
      const Z = new THREE.Vector3();
      for (let h = 0; h < trappes.length; h += 2) {
        const T = trappes[h].clone().multiply(m.matrixWorld);
        for (let i = 0; i < n; i += 3) {
          let dans = 0;
          for (let j = 0; j < 3; j++) { Z.fromBufferAttribute(A, I ? I.getX(i + j) : i + j).applyMatrix4(T); if (Math.abs(Z.x) < DEMI + 0.35 && Z.z < 1.6 && Z.z > -trappes[h + 1] - 0.3 && Z.y < 4) dans++; }
          if (dans === 3) { if (I) { I.setX(i + 1, I.getX(i)); I.setX(i + 2, I.getX(i)); } else for (const j of [1, 2]) A.setXYZ(i + j, A.getX(i), A.getY(i), A.getZ(i)); }
        }
      }
      m.geometry = geo;
    }
    // retire les appuis du modèle qui tombent sur une voie
    function horsGabarit(m) {
      m.updateMatrixWorld(true);
      const geo = m.geometry.clone(), A = geo.attributes.position, I = geo.index, n = I ? I.count : A.count, Z = new THREE.Vector3(), L = {};
      const S = Array.from({ length: A.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(A, i).applyMatrix4(m.matrixWorld));
      const dans = (p) => { if (p.y < 0.8 || p.y > 5.5) return false; track.locate(p.x, p.z, L); return voies.coupe(L.u).some((v) => Math.abs(v - L.lat) < 1.75); };
      for (let i = 0; i < n; i += 3) {
        const T = [0, 1, 2].map((j) => (I ? I.getX(i + j) : i + j));
        const [a, b, c] = T.map((k) => S[k]);
        if (Math.max(a.y, b.y, c.y) < 0.8 || Math.min(a.y, b.y, c.y) > 5.5) continue;
        let mal = false;
        for (let s = 0; s <= 6 && !mal; s++) for (let t = 0; t <= 6 - s && !mal; t++) mal = dans(Z.copy(a).multiplyScalar(s / 6).addScaledVector(b, t / 6).addScaledVector(c, (6 - s - t) / 6));
        if (!mal) continue;
        if (I) { I.setX(i + 1, T[0]); I.setX(i + 2, T[0]); } else for (const j of [1, 2]) A.setXYZ(i + j, A.getX(i), A.getY(i), A.getZ(i));
      }
      m.geometry = geo;
    }
    function place(m, bat, W, D, si) {
      // soubassement, parvis et parking côté rue
      const bm = new THREE.Matrix4().makeRotationY(m.rotation.y).setPosition(m.position);
      add(box(D - 0.1, 2.4, W - 0.1, 0, -1.2, 0, '#77736b'), bm);
      if (bat.parvis > 4) {
        const P = bat.parvis;
        const L = W + 12;
        const pm = new THREE.Matrix4().makeRotationY(m.rotation.y).setPosition(m.position);
        const at = (x, y, z, r = 0) => new THREE.Matrix4().makeRotationY(r).setPosition(x, y, z).premultiply(pm);
        // terrasse au pied du bâtiment, puis marches jusqu'à la rue réelle (abords.js dessine rues et parkings)
        add(box(3.4, 2.4, L, 0, -1.2, 0, '#7a756b'), at(-D / 2 - 1.4, -0.02, 0));
        p3.set(-D / 2 - 4, 0, 0).applyMatrix4(pm);
        const marches = Math.max(0, Math.min(8, Math.round((H_QUAI - 0.03 - sol.hauteur(p3.x, p3.z)) / 0.17) - 1));
        for (let i = 0; i < marches; i++) add(box(0.36, 2.2, L - 4, 0, -1.1, 0, i % 2 ? '#a29c90' : '#979185'), at(-D / 2 - 3.28 - i * 0.34, -0.2 - i * 0.17, 0));
        if (marches > 3) for (const e of [-1, 0, 1]) add(box(2.9, 0.06, 0.06, 0, 0, 0, '#5b6168', 0, 0, 0.46), at(-D / 2 - 4.4, 0.35, (e * (L - 5)) / 2));
      }
    }
    if (st.name === 'Tournai' && bat) {
      const m = new THREE.Mesh(modeles.tournai.geo.tournai, modeles.tournai.mat);
      m.position.set(bat.x, H_QUAI - 0.1, bat.z);
      m.rotation.y = -bat.ang - Math.PI / 2;
      // le côté -x du modèle doit donner sur la place
      if (-Math.cos(m.rotation.y) * bat.rue[0] + Math.sin(m.rotation.y) * bat.rue[1] < 0) m.rotation.y += Math.PI;
      place(m, bat, bat.w, bat.d, si);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      // marquise continue du premier quai, de la façade presque jusqu'au bord
      const bm = new THREE.Matrix4().makeRotationY(m.rotation.y).setPosition(m.position), AC = '#59666c';
      const prof = 5, x0 = bat.d / 2, n = 12, pas = (bat.w - 4) / n;
      for (let i = 0; i < n; i++) {
        const z = (i + 0.5 - n / 2) * pas;
        add(merge([
          box(prof, 0.1, pas, x0 + prof / 2, 4.5, z, '#b4b9ba', 0, 0, 0.03), box(prof, 0.05, pas, x0 + prof / 2, 4.36, z, '#e6e3d9', 0, 0, 0.03), // tôle, sous-face claire
          box(0.14, 0.42, pas, x0 + prof, 4.5, z, AC), box(prof, 0.26, 0.14, x0 + prof / 2, 4.2, z, AC),
          box(0.1, 0.06, 1.5, x0 + prof * 0.6, 4.3, z + pas / 2 - 0.1, '#fffdf0'),
        ]), bm);
        // poteau, décalé devant le passage et les escaliers
        for (const d of i === 0 ? [-4.4] : i === n - 1 ? [4.4] : [0, 2.5, -2.5, 4.5, -4.5]) {
          p3.set(x0 + 2.5, 0, z + d).applyMatrix4(bm); track.locate(p3.x, p3.z, LOC);
          if (!libre(LOC.u, LOC.lat, 0.4)) continue;
          add(merge([cyl(0.09, 0.11, 4.2, x0 + 2.5, 2.1, z + d, AC, 8), box(0.34, 0.5, 0.34, x0 + 2.5, 0.25, z + d, '#8d8a82')]), bm);
          break;
        }
        p3.set(x0 + prof * 0.6, 4.1, z + pas / 2).applyMatrix4(bm);
        allumer(p3.x, p3.y, p3.z, { type: 'quai', rayon: 12, force: 0.7, halo: 0.45 });
      }
      // lampadaires de la place, devant la façade
      for (const z of [-44, -24, -8, 8, 24, 44]) {
        add(merge([cyl(0.06, 0.1, 5.4, -x0 - 9, 2.7, z, '#3c4347', 8), box(0.5, 0.12, 0.3, -x0 - 8.8, 5.4, z, '#3c4347'), box(0.36, 0.04, 0.24, -x0 - 8.8, 5.33, z, '#fffdf0')]), bm);
        p3.set(-x0 - 8.8, 5.2, z).applyMatrix4(bm);
        allumer(p3.x, p3.y, p3.z, { type: 'rue', rayon: 18, force: 0.9, halo: 0.6 });
      }
    }
    if (st.name === 'Mons' && bat) {
      const m = new THREE.Mesh(modeles.gares.geo.mons, modeles.gares.mat);
      m.position.set(bat.x, 0, bat.z);
      m.rotation.y = -bat.ang;
      horsGabarit(m);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      // piles : sur les quais, entre les voies
      for (const du of [-17, 0, 17]) for (const q of Q) { const b = bords(q, bat.u + du); if (b && b[1] - b[0] > 4) add(merge([box(0.9, 7.2, 1.5, 0, 3, 0, '#e8e8e4'), box(3.4, 0.5, 1.3, 0, 6.5, 0, '#e8e8e4')]), pose(bat.u + du, (b[0] + b[1]) / 2, H_QUAI - 0.3)); }
    }
    if (talus.i.length) g.add(maille(talus, M.bank));
    g.add(maille(plat, matQ.sol), maille(mur, M.platform), maille(bord, matQ.bord));
    const meuble = new THREE.Mesh(merge(piece), vc);
    meuble.castShadow = !opts.low;
    meuble.receiveShadow = true;
    g.add(meuble);
    if (fosses.length) {
      const M2 = materiauFosse();
      const a = new THREE.Mesh(merge(fosses), M2.mat); a.renderOrder = ORDRE.fosse;
      const b = new THREE.Mesh(merge(couvercles), M2.cache); b.renderOrder = ORDRE.couvercle;
      g.add(a, b);
    }
    if (glaces.length) g.add(new THREE.Mesh(merge(glaces), verre));
    if (enseigne) signes.push(uvs(enseigne, P.cell.nom));
    g.add(new THREE.Mesh(merge(signes), lumineux(new THREE.MeshStandardMaterial({ map: P.t, roughness: 0.5 }), 0.8)));
    g.visible = false;
    scene.add(g);
    groupes.push({ g, u0: Math.min(...Q.map((q) => q.pts[0][0])), u1: Math.max(...Q.map((q) => q.pts[q.pts.length - 1][0])), i: si, departs: P.departs, nom: st.name });
  });

  let cle = '';
  function update(u, porteeAvant, clock = 0, route = null) {
    for (const s of groupes) if (s.g.visible && s.u0 < u + 500) { const r = route && route.stations.find((q) => q.name === s.nom); s.departs(clock, r && r.dep ? { m: Math.round(r.dep / 60), cat: 'L', voie: r.quai || '' } : null); }
    for (const s of groupes) s.g.visible = s.u1 > u - 350 && s.u0 < u + porteeAvant;
    const pres = groupes.filter((s) => s.u1 > u - 60 && s.u0 < u + 700).map((s) => s.i);
    const k = pres.join();
    const change = k !== cle;
    cle = k;
    return change ? pres : null;
  }
  return { update, objets, bords, reseau, groupes, batiments: line.stations.flatMap((s) => [s.bat, ...(s.annexes || [])]).filter(Boolean) };
}
