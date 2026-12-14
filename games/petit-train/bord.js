// Bord de voie : caniveaux à câbles, bornes hectométriques, armoires et loges de passage à niveau, clôtures, hautes herbes,
// buissons, crocodile et balises devant les signaux. Tout est déduit du tracé, donc identique à chaque partie.
// Kilométrage officiel des lignes 96, 97 et 78, calé sur les bornes relevées (signalisation.js).
import { THREE } from '@kit/three.js';
import { box, cyl, merge } from './decor.js';
import { hash2, vnoise } from './sol.js';
import { ESSENCES } from './trees.js';
import { noter } from './tags.js';

const UV_BALLAST = 1.5; // mètres par répétition de l'image
const BUISSONS = ESSENCES.talus;

const pick = (l, r) => { let t = r * l.reduce((s, e) => s + e[3], 0); for (const e of l) if ((t -= e[3]) <= 0) return e; return l[0]; };

export function createBord({ scene, track, line, voies, sol, creux, abords, pk, ballast, low }) {
  const F = {};
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.1 });
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), teinte = new THREE.Color();
  const lot = (geo, mat, max, ombre = false) => {
    const m = new THREE.InstancedMesh(geo, mat, max);
    m.frustumCulled = false; m.count = 0; m.receiveShadow = true; m.castShadow = ombre && !low;
    scene.add(m);
    return m;
  };
  const finir = (m, n) => { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  const poser = (m, n, u, l, y, tour = 0, ex = 1, ey = 1, ez = 1) => { track.frame(u, F); m.setMatrixAt(n, m4.compose(p3.set(F.x + F.rx * l, y, F.z + F.rz * l), q4.setFromAxisAngle(UP, F.yaw + tour), s3.set(ex, ey, ez))); };

  // ---------- Place libre ----------
  const maisons = new Set(); // cases de 5 m prises par un bâtiment, près de la ligne
  const B = line.arr.buildings;
  for (let i = 0; i < B.length; i += 8) {
    if (!B[i + 6]) continue;
    track.locate(B[i + 1], B[i + 2], F);
    if (Math.abs(F.lat) > 45) continue;
    const r = Math.hypot(B[i + 3], B[i + 4]) / 2 + 1.5;
    for (let a = -r; a <= r; a += 4) for (let b = -r; b <= r; b += 4) if (a * a + b * b <= r * r) maisons.add(`${Math.round((B[i + 1] + a) / 5)},${Math.round((B[i + 2] + b) / 5)}`);
  }
  const quaiA = (u, m) => line.quais.some((q) => u > q.pts[0][0] - m && u < q.pts[q.pts.length - 1][0] + m);
  const passage = (u, m) => line.crossings.some((c) => { const p = abords.passages?.liste.find((q) => q.u === c); return p ? Math.abs(c + p.ecart - u) < m - 4 + (p.h + p.tr + 1 + 7 * Math.abs(p.sin)) / p.cos : Math.abs(c - u) < m; }); // rue de biais : place libre plus longue
  const bords = (u) => { let a = 0, b = 0; for (const l of voies.coupe(u)) { if (l < a && l > -40) a = l; if (l > b && l < 40) b = l; } return [a, b]; }; // voies extrêmes
  function libre(u, l, r = 5.5) {
    track.frame(u, F);
    const x = F.x + F.rx * l, z = F.z + F.rz * l;
    return sol.distVoie(x, z) > r && !maisons.has(`${Math.round(x / 5)},${Math.round(z / 5)}`) && !abords.occupe(x, z) && !creux.occupe(x, z);
  }
  const hauteurEn = (u, l) => { track.frame(u, F); return sol.hauteur(F.x + F.rx * l, F.z + F.rz * l); };

  // ---------- Modèles ----------
  const caniveau = lot(merge([box(0.36, 0.12, 2, 0, -0.02, 0, '#5d5a53'), box(0.38, 0.05, 0.93, 0, 0.04, -0.49, '#7d7a71'), box(0.38, 0.05, 0.93, 0, 0.037, 0.49, '#75726a'), box(0.2, 0.012, 0.06, 0, 0.066, 0.3, '#4f4c46')]), vc, low ? 130 : 420);
  const cloture = lot(merge([box(0.11, 1.35, 0.11, 0, 0.6, 1.5, '#aaa69b'), ...[0.15, 0.5, 0.85, 1.18].map((y) => box(0.018, 0.018, 3, 0, y, 0, '#6d7275'))]), vc, low ? 90 : 360);
  const armoire = lot(merge([
    box(0.62, 0.14, 1.5, 0, 0, 0, '#8f8b82'), box(0.5, 1.35, 1.35, 0, 0.74, 0, '#aeb4b3'), box(0.58, 0.06, 1.45, 0, 1.45, 0, '#8e9594'),
    ...[-1, 1].flatMap((s) => [box(0.02, 1.2, 0.62, s * 0.26, 0.74, -0.33, '#b9bfbe'), box(0.02, 1.2, 0.62, s * 0.26, 0.74, 0.33, '#b9bfbe'), box(0.03, 0.14, 0.03, s * 0.275, 0.8, 0.06, '#3a3d40')]),
  ]), vc, 24, true);
  const loge = lot(merge([ // loge de passage à niveau : petit bâtiment technique
    box(2.5, 0.3, 3.1, 0, -0.1, 0, '#8f8b82'), box(2.2, 2.35, 2.8, 0, 1.15, 0, '#cbc6b8'), box(2.5, 0.14, 3.1, 0, 2.38, 0, '#77746c'), box(0.04, 1.95, 0.85, -1.11, 1.05, 0.5, '#4d6b5a'), box(0.04, 0.3, 0.5, -1.11, 1.9, -0.7, '#5b6063'),
    box(0.04, 0.3, 0.3, -1.135, 1.5, 0.5, '#e8c53a'),
  ]), vc, 6, true);
  const croco = lot(merge([box(0.16, 0.05, 2, 0, 0.12, 0, '#b08a4a'), ...[-0.8, 0, 0.8].map((z) => box(0.3, 0.1, 0.12, 0, 0.05, z, '#4a3d30'))]), vc, 8);
  const balise = lot(merge([box(0.34, 0.06, 0.5, 0, 0.05, 0, '#d9b32a'), box(0.1, 0.02, 0.1, 0, 0.09, 0, '#33363a')]), vc, 16);

  const bruit = (g, amp) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), h = hash2(Math.round(x * 50) + 7, Math.round(z * 50) + Math.round(y * 50) * 3); P.setXYZ(i, x * (1 + (h - 0.5) * amp), Math.max(-0.1, y * (1 + (h - 0.5) * amp)), z * (1 + (h - 0.5) * amp)); } g.computeVertexNormals(); return g; };
  const depots = [
    lot((() => { const g = bruit(new THREE.ConeGeometry(1, 1, 30, 8, true).translate(0, 0.46, 0).scale(1.25, 1, 2.4), 0.1), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / UV_BALLAST, P.getZ(i) / UV_BALLAST); return g; })(), ballast, 4, true),
    lot(merge([...Array.from({ length: 11 }, (_, i) => { const e = Math.floor(i / 4); return box(0.26, 0.17, 2.5, (i % 4) * 0.31 - 0.46 + e * 0.05, 0.09 + e * 0.19, (hash2(i, 4) - 0.5) * 0.22, ['#4a3d31', '#564738', '#3d332a', '#61523f'][i % 4], 0, (hash2(i, 5) - 0.5) * 0.05); })]), vc, 4, true),
    lot(merge([-0.12, 0.1].flatMap((x, i) => [box(0.14, 0.03, 17, x, 0.02, 0.3 * i, '#5a3a28'), box(0.03, 0.14, 17, x, 0.1, 0.3 * i, '#54372a'), box(0.07, 0.04, 17, x, 0.18, 0.3 * i, '#6a4630')])), vc, 5),
    lot(merge([...[-0.42, 0.42].map((x) => cyl(0.68, 0.68, 0.06, 0, 0, 0, '#8a6f4d', 16).rotateZ(Math.PI / 2).translate(x, 0.68, 0)), cyl(0.42, 0.42, 0.8, 0, 0, 0, '#1b1c1e', 14).rotateZ(Math.PI / 2).translate(0, 0.68, 0)]), vc, 4, true),
  ];

  // hautes herbes : deux plans croisés (recto et verso, éclairés par le ciel), texture peinte
  const herbes = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    for (let i = 0; i < 190; i++) {
      const h = hash2(i, 3), x = 10 + hash2(i, 7) * 236, H = 35 + h * 85 * (1 - Math.abs(x - 128) / 190), p = (hash2(i, 11) - 0.5) * 46, v = hash2(i, 13);
      g.strokeStyle = `hsl(${36 + v * 22},${14 + v * 12}%,${36 + hash2(i, 17) * 28}%)`;
      g.lineWidth = 1.6 + hash2(i, 19) * 2;
      g.beginPath(); g.moveTo(x, 130); g.quadraticCurveTo(x + p * 0.2, 128 - H * 0.6, x + p, 128 - H); g.stroke();
      if (v > 0.8) { g.fillStyle = '#b9a673'; g.beginPath(); g.ellipse(x + p, 128 - H, 2.4, 7, p * 0.02, 0, 7); g.fill(); }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const plan = (a) => new THREE.PlaneGeometry(1.7, 0.85).translate(0, 0.36, 0).rotateY(a);
    const geo = merge([0, 1, 2, 3].map((i) => plan(0.4 + (i * Math.PI) / 2)).map((o) => { const N = o.attributes.normal.array; for (let i = 0; i < N.length; i += 3) { N[i] = 0; N[i + 1] = 1; N[i + 2] = 0; } return o; }));
    const m = lot(geo, new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.35 }), low ? 260 : 1150);
    m.setColorAt(0, teinte.set('#fff'));
    return m;
  })();

  // bornes hectométriques : une plaque blanche, kilomètre au-dessus, hectomètre en dessous
  const chiffres = (() => {
    const c = document.createElement('canvas');
    c.width = 704; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#f2f2ec'; g.fillRect(0, 0, 704, 64);
    g.fillStyle = '#16181a'; g.font = 'bold 60px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 10; i++) g.fillText(String(i), i * 64 + 32, 35);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  })();
  const bornes = new THREE.Mesh(new THREE.BufferGeometry(), chiffres);
  bornes.frustumCulled = false; bornes.visible = false;
  scene.add(bornes);
  const mats = lot(merge([cyl(0.035, 0.035, 1.5, 0, 0.75, -0.05, '#8d9399', 6)]), vc, 8);
  const carre = (x, y, w, h, k) => { // k : chiffre, 10 = fond blanc
    const o = new THREE.PlaneGeometry(w, h).rotateY(0).translate(x, y, k === 10 ? 0.0 : 0.006), U = o.attributes.uv.array;
    for (let i = 0; i < U.length; i += 2) U[i] = (k + 0.04 + U[i] * 0.92) / 11;
    return o;
  };
  function plaque(u, l, y, b) {
    const km = String(b.km), hm = b.hm, G = [carre(0, 1.55, 0.46, 0.56, 10)];
    [...km].forEach((d, i) => G.push(carre((i - (km.length - 1) / 2) * 0.18, 1.68, 0.2, 0.22, +d)));
    G.push(carre(0, 1.43, 0.2, 0.22, hm));
    track.frame(u, F);
    m4.compose(p3.set(F.x + F.rx * l, y, F.z + F.rz * l), q4.setFromAxisAngle(UP, F.yaw), s3.set(1, 1, 1));
    return G.map((o) => o.applyMatrix4(m4));
  }

  // ---------- Fenêtre glissante ----------
  let dernier = -1e9, cle = '';
  function update(u, route) {
    const s0 = Math.floor(u / 30) * 30;
    if (s0 === dernier) return;
    dernier = s0;
    const a = s0 - 30;
    let n = 0;
    // caniveau à câbles, côté extérieur gauche, sur la piste
    const porte = low ? 130 : 380;
    for (let v = Math.floor(a / 2) * 2; v < a + porte * 1.0 && n < caniveau.instanceMatrix.count; v += 2) {
      if (quaiA(v, 16) || passage(v, 7)) continue;
      const l = bords(v)[0] - 4.02;
      if (!libre(v, l, 3.6)) continue;
      const l2 = bords(v + 2)[0] - 4.02;
      poser(caniveau, n++, v + 1, (l + l2) / 2, -0.09, Math.abs(l2 - l) < 0.6 ? Math.atan2(l2 - l, 2) * -1 : 0);
    }
    finir(caniveau, n);
    // clôtures : par morceaux de 90 m, plus souvent près des maisons
    n = 0;
    for (let v = Math.floor(a / 3) * 3; v < a + (low ? 130 : 330); v += 3) for (const c of [-1, 1]) {
      const k = Math.floor(v / 90), d = Math.abs(hash2(k, c * 5 + 40));
      const pres = line.quais.some((q) => Math.abs(q.pts[0][0] - v) < 600);
      if (d > (pres ? 0.7 : 0.22) || quaiA(v, 18) || passage(v, 9) || n >= cloture.instanceMatrix.count) continue;
      const B0 = bords(v), B1 = bords(v + 3), l = c < 0 ? B0[0] - 8.4 : B0[1] + 8.4, l1 = c < 0 ? B1[0] - 8.4 : B1[1] + 8.4;
      if (Math.abs(l1 - l) > 0.8 || !libre(v, l, 7.5) || !libre(v + 3, l1, 7.5)) continue;
      poser(cloture, n++, v + 1.5, (l + l1) / 2, hauteurEn(v + 1.5, (l + l1) / 2) - 0.03, -Math.atan2(l1 - l, 3));
    }
    finir(cloture, n);
    // hautes herbes au bord de la piste
    n = 0;
    const pas = low ? 1.5 : 0.62;
    for (let i = Math.floor(a / pas); i * pas < a + (low ? 100 : 190) && n < herbes.instanceMatrix.count; i++) {
      const v = i * pas;
      if (quaiA(v, 3) || passage(v, 8)) continue;
      const [g, d] = bords(v);
      for (const c of [-1, 1]) {
        const h = hash2(i, c * 31 + 70), touffe = vnoise(v / 17, c * 9 + 4);
        if (h > 0.25 + touffe * 0.9) continue;
        const l = (c < 0 ? g : d) + c * (5.5 + hash2(i, c * 17 + 90) * 2.6);
        if (!libre(v, l, 5.2)) continue;
        const e = 0.55 + hash2(i, c + 110) * 0.75 * (0.5 + touffe);
        if (n >= herbes.instanceMatrix.count) break;
        herbes.setColorAt(n, teinte.setHSL(0.11 + touffe * 0.07, 0.1, 0.45 + h * 0.22));
        poser(herbes, n++, v, l, hauteurEn(v, l) - 0.04, h * 6.28, e * 1.1, e, e * 1.1);
      }
    }
    finir(herbes, n);
    // bornes, armoires, loges : liste proche
    const G = [];
    n = 0;
    for (const b of pk.bornes) {
      const v = b.u;
      if (v < a || v > a + 420 || quaiA(v, 2) || passage(v, 6)) continue;
      const l = voies.libre(v, [bords(v)[0] - 3.35, bords(v)[1] + 3.35], 3.2);
      if (l === undefined || !libre(v, l, 3) || n >= 8) continue;
      poser(mats, n++, v, l, -0.14);
      G.push(...plaque(v, l, -0.14, b));
    }
    finir(mats, n);
    bornes.geometry.dispose();
    bornes.visible = G.length > 0;
    if (G.length) bornes.geometry = merge(G);
    n = 0;
    let nl = 0;
    for (const c of line.crossings) if (c > a - 40 && c < a + 900 && nl < 6) {
      for (const [d, s] of [[-11, -1], [12, 1], [-13, 1], [13, -1]]) { const l = s < 0 ? bords(c + d)[0] - 6.9 : bords(c + d)[1] + 6.9; if (quaiA(c + d, 3) || !libre(c + d, l, 5.6)) continue; poser(loge, nl++, c + d, l, hauteurEn(c + d, l) + 0.1, s < 0 ? Math.PI : 0); break; }
    }
    for (let k = Math.floor(a / 460); k * 460 < a + 700 && n < 22; k++) {
      const v = k * 460 + hash2(k, 5) * 300, s = hash2(k, 6) < 0.6 ? -1 : 1;
      for (let i = 0, f = 1 + Math.floor(hash2(k, 8) * 3); i < f && n < 24; i++) { const w = v + i * 1.6, l = s < 0 ? bords(w)[0] - 5 : bords(w)[1] + 5; if (quaiA(w, 4) || passage(w, 16) || !libre(w, l, 4.4)) continue; poser(armoire, n++, w, l, -0.3); if (hash2(Math.round(w), 31) < 0.45) { track.frame(w, F); const x = F.x + F.rx * (l - s * 0.3), z = F.z + F.rz * (l - s * 0.3); noter('a' + Math.round(w), { x, y: 0.02, z, nx: -F.rx * s, nz: -F.rz * s, w: 1.15, h: 1, k: Math.round(w) }); } }
    }
    finir(loge, nl); finir(armoire, n);
    // restes de chantier : tas de ballast, vieilles traverses, rails déposés le long de la voie, tourets de câble
    const nd = depots.map(() => 0);
    for (let k = Math.floor(a / 130); k * 130 < a + (low ? 260 : 700); k++) {
      const t = hash2(k, 301), v = k * 130 + hash2(k, 302) * 90, c = hash2(k, 303) < 0.5 ? -1 : 1;
      if (t > 0.3 || quaiA(v, 12) || passage(v, 16)) continue;
      const i = Math.floor(t * 13.3), m = depots[i], l = (c < 0 ? bords(v)[0] : bords(v)[1]) + c * (i === 2 ? 3.55 : 5.1 + hash2(k, 304) * 0.8);
      if (nd[i] >= m.instanceMatrix.count || !libre(v, l, i === 2 ? 3.2 : 4.7) || (i === 2 && !libre(v + 8, l, 3.2))) continue;
      poser(m, nd[i]++, v, l, i === 2 ? -0.13 : hauteurEn(v, l) - 0.06, i === 2 ? 0 : (hash2(k, 305) - 0.5) * 0.3, i ? 1 : 0.8 + hash2(k, 306) * 0.5);
    }
    depots.forEach((m, i) => finir(m, nd[i]));
    // crocodile et balises avant chaque signal de notre voie
    let nc = 0, nb = 0;
    for (const s of route.signals) if (s.u > a && s.u < a + 420 && nc < 8) {
      if (passage(s.u - 2, 8)) continue;
      poser(croco, nc++, s.u - 1.5, 0, 0.54);
      for (const d of [5, 8]) poser(balise, nb++, s.u - d, 0, 0.54);
    }
    finir(croco, nc); finir(balise, nb);
  }

  // ---------- Buissons : ajoutés à la forêt (même dessin, aucun appel de plus) ----------
  // suivant(x, y, z, essence, taille 0..1, tour, lumière)
  function buissons(camU, dens, suivant) {
    const portee = low ? 450 : 1000;
    for (let i = Math.floor((camU - 120) / 4); i * 4 < camU + portee; i++) {
      const v = i * 4 + hash2(i, 201) * 4;
      if (quaiA(v, 22) || passage(v, 24)) continue;
      const [g, d] = bords(v);
      for (const c of [-1, 1]) {
        const h = hash2(i, c * 13 + 220), touffe = vnoise(v / 60, c * 7 + 30);
        const l = (c < 0 ? g : d) + c * (9.6 + hash2(i, c + 240) * 5.5);
        if (h > Math.max(0, touffe - 0.42) * 1.5 + dens(v, l) * 0.35 || !libre(v, l, 8.6)) continue;
        const t = hash2(i, c + 260), E = pick(BUISSONS, hash2(i, c * 3 + 270));
        track.frame(v, F);
        const x = F.x + F.rx * l, z = F.z + F.rz * l;
        suivant(x, sol.hauteur(x, z), z, E, t, h * 40, 0.9 + t * 0.15);
      }
    }
  }
  return { update, buissons, herbes, refaire: () => { dernier = -1e9; } };
}
