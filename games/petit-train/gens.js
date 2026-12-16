// Voyageurs : 16 personnes modelées (blender/gens.py), 3 niveaux de détail, animées sur squelette.
// Les mouvements sont calculés au chargement pour chaque corps (pieds posés au sol, genoux et coudes résolus),
// rangés dans une texture, puis lus par le shader : tout le monde tient dans un seul appel de dessin (BatchedMesh).
import { THREE } from '@kit/three.js';

const FICHIERS = import.meta.glob(['./assets/gens*.{bin,webp}'], { eager: true, query: '?url', import: 'default' });
const url = (f) => FICHIERS[`./assets/${f}`];

// ---------- Chargement ----------
export async function loadGens({ low = false } = {}) {
  const tl = new THREE.TextureLoader();
  const image = async (f, srgb) => { const t = await tl.loadAsync(url(f)); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 2 : 8; return t; };
  const lire = async () => {
    const r = await fetch(url('gens.bin'));
    let b = await r.arrayBuffer();
    const d = new Uint8Array(b, 0, 2); // certains serveurs décompressent eux-mêmes
    if (d[0] === 0x1f && d[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return b;
  };
  const [bin, map, normalMap] = await Promise.all([lire(), image(low ? 'gens-couleur-2k.webp' : 'gens-couleur.webp', true), low ? null : image('gens-normale.webp')]);
  const n = new DataView(bin).getUint32(0, true);
  const tete = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n)));
  const base = Math.ceil((4 + n) / 4) * 4;
  for (const g of tete.gens) {
    g.geos = g.niveaux.map((v) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Int16Array(bin, base + v.pos, v.n * 4), 4, true)); // 4e valeur : matière
      const part = new Uint8Array(v.n); for (let i = 0; i < v.n; i++) part[i] = geo.attributes.position.array[i * 4 + 3];
      geo.setAttribute('aPart', new THREE.BufferAttribute(part, 1));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, base + v.nor, v.n * 4), 4, true));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, base + v.uv, v.n * 2), 2, true));
      geo.setAttribute('aOs', new THREE.BufferAttribute(new Uint8Array(bin, base + v.os, v.n * 4), 4));
      geo.setAttribute('aPoids', new THREE.BufferAttribute(new Uint8Array(bin, base + v.poids, v.n * 4), 4, true));
      geo.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, base + v.idx, v.t), 1));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9 / tete.echelle, 0), 1.3 / tete.echelle);
      geo.boundingBox = new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 0.8, 0.5));
      return geo;
    });
  }
  return { ...tete, map, normalMap };
}

// ---------- Mouvements ----------
// nom : images par cycle. Une image de plus ferme la boucle.
export const CLIPS = { marche: 32, debout: 40, poches: 40, telephone: 40, assis: 24, assisTel: 24, monte: 24, descend: 24 };
const NOMS = Object.keys(CLIPS);
export const PAS = { marche: 1.36, monte: 0.62, descend: 0.62 }; // mètres par cycle (deux pas) ; marches de 31 cm
const DEPART = {}; let LARGEUR = 0;
for (const n of NOMS) { DEPART[n] = LARGEUR; LARGEUR += CLIPS[n] + 1; }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const eul = (x, y = 0, z = 0, o = 'YXZ') => Q().setFromEuler(new THREE.Euler(x, y, z, o));
const mul = (...L) => { const q = Q(); for (const x of L) q.multiply(x); return q; };
const TAU = Math.PI * 2;
const BAS = V(0, -1, 0);

// rotation amenant (bas, devant) sur (dir, avant)
function base(dir, avant) {
  const y = dir.clone().normalize().negate();
  const z = avant.clone().addScaledVector(y, -avant.dot(y)).normalize().negate();
  return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
}
// genou ou coude : renvoie [point du milieu, extrémité atteinte]
function plier(a, b, l1, l2, pole) {
  const d = b.clone().sub(a); let L = d.length(); d.normalize();
  L = Math.min(L, (l1 + l2) * 0.998);
  const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L);
  const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return [a.clone().addScaledVector(d, l1 * c).addScaledVector(p, l1 * Math.sqrt(Math.max(0, 1 - c * c))), a.clone().addScaledVector(d, L)];
}
const hermite = (a, b, ma, mb, t) => { const t2 = t * t; const t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * ma + (-2 * t3 + 3 * t2) * b + (t3 - t2) * mb; };
const courbe = (pts, p) => { for (let i = 1; i < pts.length; i++) if (p <= pts[i][0]) { const [a, x] = pts[i - 1]; const [b, y] = pts[i]; const t = (p - a) / (b - a); return x + (y - x) * t * t * (3 - 2 * t); } return pts[pts.length - 1][1]; };

// matrices (3 lignes de 4) de chaque os, pour chaque image
function animer(g, OS, echelle, ecrire) {
  const I = Object.fromEntries(OS.map((n, i) => [n, i]));
  const J = g.joints.map((p) => V(...p));
  const j = (n) => J[I[n]];
  const k = g.h / 1.75;
  const S = { l: -1, r: 1 }; // gauche = -x
  const R = {};
  for (const c of 'lr') {
    const L = (a, b) => j(`${b}_${c}`).distanceTo(j(`${a}_${c}`));
    const dir = (a, b) => j(`${b}_${c}`).clone().sub(j(`${a}_${c}`)).normalize();
    const vers = (d) => Q().setFromUnitVectors(d, BAS);
    const dm = dir('hand', 'doigts1'); const dp = dir('hand', 'pouce');
    const main = base(dm, dp).invert(); // paume vers le corps, pouce devant
    const avantBras = vers(dir('lowerarm', 'hand'));
    // la torsion de la main se partage avec l'avant-bras
    const tors = mul(main, avantBras.clone().invert());
    const dt = dir('doigts1', 'doigts2');
    R[c] = { bras: vers(dir('upperarm', 'lowerarm')), avant: mul(Q().slerp(tors, 0.5), avantBras), main, doigt2: mul(base(dt, dp).invert()), cuisse: vers(dir('thigh', 'calf')), mollet: vers(dir('calf', 'foot')), l1: L('thigh', 'calf'), l2: L('calf', 'foot'), b1: L('upperarm', 'lowerarm'), b2: L('lowerarm', 'hand'), pied: j(`foot_${c}`).clone(), pointe: j(`ball_${c}`).clone() };
    R[c].avant = mul(Q().setFromUnitVectors(BAS.clone().applyQuaternion(mul(R[c].avant, avantBras.clone().invert())), BAS), R[c].avant);
  }
  const yPied = R.l.pied.y; const avantPied = Math.abs(R.l.pointe.z - R.l.pied.z); const talon = 0.055 * k; const jambe = R.l.l1 + R.l.l2;
  const hanche = (j('thigh_l').y + j('thigh_r').y) / 2;
  const ecart = Math.abs(j('thigh_l').x) * 0.82;
  const M = new THREE.Matrix4(); const M2 = new THREE.Matrix4(); const un = V(1, 1, 1);

  // trajectoire d'un pied. mode plat ou escalier (montée V par cycle). Renvoie {cheville, tangage, pointe à plat ?}
  const appui = 0.62;
  function pied(p, mode, Lc) {
    const esc = mode !== 'marche'; const H = mode === 'monte' ? Lc * 0.62 : mode === 'descend' ? -Lc * 0.62 : 0;
    const a = esc ? 0.3 : 0.32;
    const tang = (x) => (mode === 'marche' ? courbe([[0, 0.3], [0.1, 0], [0.36, 0], [0.62, -0.95], [0.72, -0.7], [0.9, 0.25], [1, 0.3]], x) : mode === 'monte' ? courbe([[0, 0.05], [0.4, 0], [0.62, -0.6], [0.8, 0.1], [1, 0.05]], x) : courbe([[0, -0.4], [0.12, 0], [0.4, 0], [0.62, -0.7], [0.8, -0.1], [1, -0.4]], x));
    const auSol = (x) => { // contact fixe au sol : talon puis avant du pied
      const t = tang(x); const z = -Lc * (a - x); const y = H * (a - x);
      const c = t > 0 ? V(0, -yPied, talon) : V(0, -yPied, -avantPied);
      const r = c.clone().applyQuaternion(eul(t));
      return V(0, y + yPied, z).add(c).sub(r);
    };
    if (p <= appui) return { p: auSol(p), t: tang(p), sol: true };
    const u = (p - appui) / (1 - appui); const A = auSol(appui); const B = auSol(1).add(V(0, H, -Lc)); // prochain contact
    const e = 1e-3; const ma = auSol(appui).sub(auSol(appui - e)).divideScalar(e).multiplyScalar(1 - appui); const mb = auSol(1 + e).sub(auSol(1)).divideScalar(e).multiplyScalar(1 - appui);
    const r = V(0, 0, 0);
    // auSol(1) est à un cycle derrière : on le ramène devant
    const B2 = V(0, 0, 0); B2.z = -Lc * a + (auSol(0).z + Lc * a); B2.y = auSol(0).y; void B;
    r.z = hermite(A.z, B2.z, ma.z * 0.6, mb.z * 0.5, u);
    const bosse = mode === 'marche' ? 0.035 * k : mode === 'monte' ? 0.13 : 0.06;
    r.y = A.y + (B2.y - A.y) * (mode === 'monte' ? Math.min(1, u * 1.5) : mode === 'descend' ? u * u : u) + bosse * Math.sin(Math.PI * u) ** 1.3;
    return { p: r, t: tang(p), sol: false };
  }

  // hauteur du bassin : la plus haute possible sans décoller les pieds, adoucie
  function bassins(mode, Lc, N) {
    const h = [];
    for (let f = 0; f < N; f++) {
      let m = hanche - 0.008 * k;
      for (const d of [0, 0.5]) { const q = pied((f / N + d) % 1, mode, Lc); if (mode !== 'marche' && (f / N + d) % 1 > 0.52) continue; const x = Math.abs(q.p.z); const L = jambe * 0.992; m = Math.min(m, q.p.y + Math.sqrt(Math.max(0.01, L * L - x * x))); }
      h.push(m);
    }
    const doux = h.map((_, f) => { let s = 0; let w = 0; for (let d = -4; d <= 4; d++) { const g1 = Math.exp(-d * d / 8); s += g1 * h[(f + d + N * 2) % N]; w += g1; } return s / w; });
    const exces = Math.max(...doux.map((x, f) => x - h[f]));
    return doux.map((x) => x - Math.max(0, exces));
  }

  for (const clip of NOMS) {
    const N = CLIPS[clip];
    const bouge = clip in PAS; const Lc = bouge ? (clip === 'marche' ? PAS.marche * k : PAS[clip]) : 0;
    const B = bouge ? bassins(clip, Lc, N) : null;
    for (let f = 0; f <= N; f++) {
      const t = (f % N) / N; const w = TAU * t;
      const serre = []; const rot = new Array(OS.length); const pos = new Array(OS.length);
      const met = (n, q, p) => { rot[I[n]] = q; pos[I[n]] = p; };
      const suit = (n, parent, q) => { const p = j(n).clone().sub(j(parent)).applyQuaternion(rot[I[parent]]).add(pos[I[parent]]); met(n, q, p); return p; };
      const s1 = Math.sin(w); const c1 = Math.cos(w); const souffle = Math.sin(w * 2);
      const assis = clip.startsWith('assis'); const tel = clip === 'telephone' || clip === 'assisTel';
      // --- bassin ---
      const P = j('pelvis').clone(); let qb = Q(); let dosX = 0; let dosY = 0; let dosZ = 0;
      if (bouge) {
        const A = clip === 'marche' ? 1 : 0.6;
        P.y += B[f % N] - hanche; P.x += Math.sin(w) * -0.016 * k * A;
        if (clip !== 'marche') P.z += clip === 'monte' ? -0.05 * k : 0.02 * k;
        qb = eul(clip === 'monte' ? -0.1 : -0.02, 0.09 * Math.cos(w) * A, 0.045 * Math.sin(w) * A);
        dosX = clip === 'monte' ? -0.2 : clip === 'descend' ? -0.04 : -0.045; dosY = -0.17 * Math.cos(w) * A; dosZ = -0.05 * Math.sin(w) * A;
      } else if (assis) {
        P.y = 0.5 + 0.085 * k; P.z += 0.1 * k; qb = eul(0.14, 0, 0); dosX = -0.1 + souffle * 0.008 - (tel ? 0.08 : 0);
      } else { // appui qui passe doucement d'une jambe à l'autre
        const sens = clip === 'poches' ? -1 : 1; const d = sens * (0.026 + 0.012 * s1) * k;
        P.x += d; P.y -= 0.012 * k; P.z += 0.006 * c1 * k; qb = eul(0.01, 0.03 * s1, d * 1.5);
        dosX = (tel ? -0.06 : -0.005) + souffle * 0.006; dosZ = -d * 1.9; dosY = 0.04 * Math.sin(w + 1);
      }
      met('pelvis', qb, P);
      const tiers = eul(dosX / 3, dosY / 3, dosZ / 3);
      suit('spine_01', 'pelvis', mul(qb, tiers)); suit('spine_02', 'spine_01', mul(rot[I.spine_01], tiers)); suit('spine_03', 'spine_02', mul(rot[I.spine_02], tiers));
      const torse = rot[I.spine_03];
      // --- tête : regarde devant, le téléphone, ou autour ---
      let tx = 0; let ty = 0;
      if (tel) { tx = -0.5 + 0.03 * s1; ty = 0.05 * c1; } else if (!bouge) { ty = 0.42 * Math.sin(w) * Math.max(0, Math.sin(w * 0.5)) * (clip === 'poches' ? -1 : 1); tx = 0.03 * Math.sin(w * 2 + 1); } else tx = clip === 'marche' ? -0.02 : -0.25;
      suit('neck_01', 'spine_03', mul(torse.clone().slerp(eul(tx, ty), 0.45)));
      suit('head', 'neck_01', mul(torse.clone().slerp(eul(tx, ty), 0.95)));
      // --- jambes ---
      for (const c of 'lr') {
        const r = R[c]; const s = S[c];
        const a = j(`thigh_${c}`).clone().sub(j('pelvis')).applyQuaternion(qb).add(P);
        let cible; let ta = 0; let plat = true; let ouvre = -s * 0.12;
        if (bouge) { const q = pied((t + (c === 'l' ? 0 : 0.5)) % 1, clip, Lc); cible = q.p.clone(); cible.x = s * ecart * (clip === 'marche' ? 0.62 : 0.85); ta = q.t; plat = q.sol; ouvre = -s * 0.07; } else if (assis) { cible = V(s * ecart * 1.25, yPied, P.z - (0.43 + (s > 0 ? 0.05 : 0)) * k); } else { const avance = clip === 'poches' ? (s > 0 ? -0.07 : 0.03) : (s > 0 ? 0.02 : -0.05); cible = V(s * ecart * 1.12, yPied, r.pied.z + avance * k); ouvre = -s * 0.2; }
        const [g1, bt] = plier(a, cible, r.l1, r.l2, V(s * (assis ? 0.1 : 0.06), 0.1, -1));
        const av = V(s * 0.06, 0, -1);
        met(`thigh_${c}`, mul(base(g1.clone().sub(a), assis ? V(0, 1, -0.2) : av), r.cuisse), a);
        met(`calf_${c}`, mul(base(bt.clone().sub(g1), av), r.mollet), g1);
        const qp = eul(ta, ouvre);
        met(`foot_${c}`, qp, bt);
        suit(`ball_${c}`, `foot_${c}`, plat && ta < 0 ? eul(0, ouvre) : mul(qp, eul(ta < 0 ? -ta * 0.35 : 0)));
      }
      // --- bras ---
      for (const c of 'lr') {
        const r = R[c]; const s = S[c];
        suit(`clavicle_${c}`, 'spine_03', mul(torse, eul(0, 0, s * (tel && s > 0 ? 0.03 : -0.02) + souffle * 0.004 * s)));
        const a = suit(`upperarm_${c}`, `clavicle_${c}`, Q());
        const balance = Math.cos(w) * (c === 'l' ? 1 : -1); // opposé à la jambe du même côté
        let coude; let mainP; let pouce = null; let cible = null; let pole = null; let ferme = 0.42;
        const tire = g.valise && s > 0;
        if (tire && clip === 'marche') cible = V(a.x + 0.06 * k, a.y - (r.b1 + r.b2) * 0.9, a.z + 0.24 * k);
        else if (tire && (clip === 'debout' || clip === 'poches')) { cible = V(a.x + 0.13 * k, 0.99, a.z - 0.1 * k); pole = V(0.5, -0.2, 1); }
        if (tire) ferme = 0.95;
        if (tel && s > 0) { cible = a.clone().add(V(-0.1 * k, -0.2 * k, (assis ? -0.31 : -0.3) * k)); pole = V(0.55, -1, 0.15); pouce = V(-0.55, 0.75, -0.2); ferme = 0.75; } else if (clip === 'assisTel') { cible = a.clone().add(V(0.12 * k, -0.27 * k, -0.28 * k)); pole = V(-0.6, -1, 0.2); ferme = 0.5; } else if (assis) { cible = V(s * 0.13 * k, P.y + 0.12 * k, P.z - 0.27 * k); pole = V(s * 0.8, -0.6, 0.6); pouce = V(-s, 0.1, -0.2); ferme = 0.35; } else if (clip === 'poches') { if (!cible) { cible = V(P.x + s * 0.15 * k, P.y + 0.07 * k, P.z - 0.02 * k); pole = V(s * 0.8, -0.1, 1); ferme = 0.5; } }
        if (cible) {
          [coude, mainP] = plier(a, cible, r.b1, r.b2, pole || V(s * 0.3, -0.1, 1));
          const av1 = coude.clone().sub(a); const av2 = mainP.clone().sub(coude);
          const avant = av2.clone().addScaledVector(av1, -av2.dot(av1) / av1.lengthSq());
          if (avant.lengthSq() < 1e-5) avant.set(0, 0, -1);
          met(`upperarm_${c}`, mul(base(av1, avant), r.bras), a);
          const qa = base(av2, pouce || V(-s * 0.25, 0.2, -1));
          met(`lowerarm_${c}`, mul(qa, r.avant), coude);
          met(`hand_${c}`, mul(qa, r.main), mainP);
        } else {
          const A = clip === 'marche' ? 1 : 0.45;
          const flex = bouge ? 0.04 + balance * 0.36 * A : 0.03 + 0.02 * Math.sin(w + s); const ce = bouge ? 0.3 + Math.max(0, balance) * 0.38 * A : 0.2;
          const ecarte = s * (g.manteau === 'doudoune' ? 0.2 : g.manteau ? 0.15 : 0.12) * (g.sac === 'main' && s < 0 ? 1.5 : 1);
          const qc = mul(torse, eul(flex, -s * 0.12, ecarte, 'ZXY'));
          met(`upperarm_${c}`, mul(qc, r.bras), a);
          coude = BAS.clone().multiplyScalar(r.b1).applyQuaternion(qc).add(a);
          const qa = mul(qc, eul(ce, s * 0.25, -ecarte * 0.75, 'ZXY'));
          met(`lowerarm_${c}`, mul(qa, r.avant), coude);
          mainP = BAS.clone().multiplyScalar(r.b2).applyQuaternion(qa).add(coude);
          met(`hand_${c}`, mul(qa, eul(0.06), r.main), mainP);
        }
        // doigts : repliés vers la paume
        const qm = mul(rot[I[`hand_${c}`]], r.main.clone().invert());
        const pli = (x) => eul(0, 0, -s * x);
        suit(`doigts1_${c}`, `hand_${c}`, mul(qm, pli(ferme), r.main));
        suit(`doigts2_${c}`, `doigts1_${c}`, mul(qm, pli(ferme * 2.3), r.doigt2));
        suit(`pouce_${c}`, `hand_${c}`, mul(qm, pli(ferme * 0.7), eul(-0.55), r.main));
      }
      // --- téléphone, valise ---
      const hr = rot[I.hand_r]; const hm = mul(hr, R.r.main.clone().invert());
      const creux = pos[I.hand_r].clone().lerp(pos[I.doigts1_r], 0.95).add(V(-0.028, 0, -0.012).multiplyScalar(k).applyQuaternion(hm));
      const ecran = pos[I.head].clone().add(V(0, 0.08 * k, -0.08 * k)).sub(creux);
      met('telephone', base(V(0, -1, 0).addScaledVector(V(0, 0, 1), 0.35), ecran.negate()), creux);
      if (g.valise) {
        const p = j('valise').clone(); const m = pos[I.hand_r].clone().lerp(pos[I.doigts1_r], 0.8);
        let q = Q(); let vp;
        if (clip === 'marche') { const a1 = Math.acos(Math.min(0.99, m.y / p.y)); q = eul(-a1); vp = m; } else if (clip === 'monte' || clip === 'descend') vp = m.clone().add(V(0.14, 0.25, 0.05)); else if (assis) vp = V(0.42 * k, p.y, P.z - 0.3); else vp = V(m.x, p.y, m.z);
        met('valise', q, vp);
      } else met('valise', Q(), j('valise').clone());
      for (const c of 'lr') for (const d of ['doigts1_', 'doigts2_']) serre[I[d + c]] = R[c].main;
      // --- matrices : pose × repos⁻¹, dans l'espace réduit des sommets ---
      for (let b = 0; b < OS.length; b++) {
        if (serre[b]) { // la main du modèle a les doigts écartés : on les rapproche
          const m0 = serre[b];
          M.makeRotationFromQuaternion(mul(rot[b], m0.clone().invert())).scale(V(1, 1, 0.74)).multiply(M2.makeRotationFromQuaternion(m0));
          const tr = pos[b].clone().sub(J[b].clone().applyMatrix4(M)).divideScalar(echelle); M.setPosition(tr);
        } else M.compose(pos[b].clone().sub(J[b].clone().applyQuaternion(rot[b])).divideScalar(echelle), rot[b], un);
        ecrire(DEPART[clip] + f, b, M.elements);
      }
    }
  }
}

// ---------- Dessin ----------
const TETE = /* glsl */`
attribute vec4 aOs; attribute vec4 aPoids; attribute float aPart;
uniform highp sampler2D uMouv; uniform highp sampler2D uQui; uniform float uNbOs;
varying vec3 vTeinte; varying float vRug;
mat4 osGens(float x, float o, float rang){
  float y = (rang * uNbOs + o) * 3.;
  float H = float(textureSize(uMouv, 0).y); float u = (x + .5) / float(textureSize(uMouv, 0).x);
  vec4 a = textureLod(uMouv, vec2(u, (y + .5) / H), 0.); vec4 b = textureLod(uMouv, vec2(u, (y + 1.5) / H), 0.); vec4 c = textureLod(uMouv, vec2(u, (y + 2.5) / H), 0.);
  return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.);
}
mat4 poseGens(float x, float r){
  mat4 m = osGens(x, aOs.x, r) * aPoids.x;
  if (aPoids.y > .004) m += osGens(x, aOs.y, r) * aPoids.y;
  #ifndef LEGER
  if (aPoids.z > .004) m += osGens(x, aOs.z, r) * aPoids.z;
  if (aPoids.w > .004) m += osGens(x, aOs.w, r) * aPoids.w;
  #else
  m /= max(.01, aPoids.x + aPoids.y);
  #endif
  return m;
}
`;
const POSE = /* glsl */`
  int qui = int(getIndirectIndex(gl_DrawID));
  vec4 g0 = texelFetch(uQui, ivec2(0, qui), 0), g1 = texelFetch(uQui, ivec2(1, qui), 0), g2 = texelFetch(uQui, ivec2(2, qui), 0), g3 = texelFetch(uQui, ivec2(3, qui), 0);
  mat4 mG = poseGens(g0.y, g0.x);
  if (g0.w > .01) mG = mG * (1. - g0.w) + poseGens(g0.z, g0.x) * g0.w;
  vec3 pG = (mG * vec4(position.xyz, 1.)).xyz;
`;

export function createGens({ gens, max, low = false }) {
  const OS = gens.os; const N = gens.gens.length;
  const H = N * OS.length * 3;
  const brut = new Uint16Array(LARGEUR * H * 4);
  const demi = THREE.DataUtils.toHalfFloat;
  gens.gens.forEach((g, r) => animer(g, OS, gens.echelle, (x, b, e) => {
    for (let l = 0; l < 3; l++) { const i = ((r * OS.length + b) * 3 + l) * LARGEUR + x; for (let c = 0; c < 4; c++) brut[i * 4 + c] = demi(e[c * 4 + l]); }
  }));
  const mouv = new THREE.DataTexture(brut, LARGEUR, H, THREE.RGBAFormat, THREE.HalfFloatType);
  mouv.minFilter = mouv.magFilter = THREE.LinearFilter; mouv.needsUpdate = true;
  const D = new Float32Array(4 * max * 4);
  const qui = new THREE.DataTexture(D, 4, max, THREE.RGBAFormat, THREE.FloatType); qui.needsUpdate = true;
  const U = { uMouv: { value: mouv }, uQui: { value: qui }, uNbOs: { value: OS.length } };

  const brancher = (m, ombre) => {
    if (low) m.defines = { ...m.defines, LEGER: 1 };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <batching_pars_vertex>', '#include <batching_pars_vertex>\n' + TETE);
      if (ombre) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', POSE + 'vec3 transformed = pG; float part = aPart; if (part > 8.5 && g1.w < .5) transformed = vec3(0.); vTeinte = vec3(0.); vRug = 0.;'); return; }
      s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', POSE + 'vec3 objectNormal = mat3(mG) * normal.xyz;')
        .replace('#include <begin_vertex>', /* glsl */`vec3 transformed = pG;
  float part = aPart;
  if (part > 8.5 && g1.w < .5) transformed = vec3(0.);
  vTeinte = part < .5 ? vec3(1.) : part < 1.5 ? g1.rgb : part < 2.5 ? g2.rgb : part < 3.5 ? vec3(1.) : part < 4.5 ? vec3(g2.w) : part < 5.5 ? g3.rgb : part < 6.5 ? g3.w * vec3(1., .93, .86) : part < 7.5 ? g3.rgb * .6 + .22 : vec3(1.);
  vRug = part < .5 ? .62 : part < 3.5 && part > 2.5 ? .55 : part < 4.5 && part > 3.5 ? .6 : part > 7.5 ? .25 : .86;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTeinte; varying float vRug;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= vTeinte;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRug;');
    };
    m.customProgramCacheKey = () => 'gens' + (ombre ? 'o' : 'c') + (low ? 'l' : '');
    return m;
  };
  const mat = brancher(new THREE.MeshStandardMaterial({ map: gens.map, normalMap: gens.normalMap, roughness: 1, alphaTest: 0.42, side: THREE.DoubleSide }), false);
  if (gens.normalMap) mat.normalScale.set(1, -1);
  const matOmbre = brancher(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), true);

  let nv = 0; let ni = 0;
  for (const g of gens.gens) for (const geo of g.geos) { nv += geo.attributes.position.count; ni += geo.index.count; }
  const lot = new THREE.BatchedMesh(max, nv, ni, mat);
  lot.customDepthMaterial = matOmbre;
  lot.sortObjects = false; lot.frustumCulled = false; lot.perObjectFrustumCulled = true;
  lot.castShadow = !low; lot.receiveShadow = true;
  const ids = gens.gens.map((g) => g.geos.map((geo) => lot.addGeometry(geo)));
  for (let i = 0; i < max; i++) { lot.addInstance(ids[0][2]); lot.setVisibleAt(i, false); }
  const niv = new Int16Array(max).fill(-1);
  const image = (clip, p) => DEPART[clip] + (p - Math.floor(p)) * CLIPS[clip];
  return {
    lot, nb: N, infos: gens.gens,
    cache: (i) => lot.setVisibleAt(i, false),
    teindre(i, r, t) { const o = i * 16; D[o] = r; D.set(t.manteau, o + 4); D.set(t.pantalon, o + 8); D[o + 11] = t.cheveux; D.set(t.bonnet, o + 12); D[o + 15] = t.sac; niv[i] = -1; },
    // clip a (phase pa) fondu vers b (phase pb) selon m
    poser(i, niveau, matrice, a, pa, b, pb, m) {
      const o = i * 16; const r = D[o];
      if (niv[i] !== niveau) { lot.setGeometryIdAt(i, ids[r][niveau]); niv[i] = niveau; }
      lot.setVisibleAt(i, true); lot.setMatrixAt(i, matrice);
      D[o + 1] = image(a, pa); D[o + 2] = image(b, pb); D[o + 3] = m;
      D[o + 7] = (m < 0.5 ? a : b) === 'telephone' || (m < 0.5 ? a : b) === 'assisTel' ? 1 : 0;
    },
    fin() { qui.needsUpdate = true; },
    echelle: gens.echelle,
  };
}
