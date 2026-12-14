// Vie des rues : passants sur les trottoirs (seuls ou par deux), cyclistes sur la chaussée, clients assis aux terrasses.
// Mêmes personnes modelées que dans les gares (gens.js), dessinées dans le même lot. Position calculée d'après l'heure : rien à simuler.
import { THREE } from '@kit/three.js';
import { pointRue } from './abords.js';
import { PAS } from './gens.js';
import { velo } from './vehicules.js';
import { ORDRE } from './quais.js';

const graine = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const H_TROTTOIR = 0.17, H_RUE = 0.07;

// G : lot de gens.js ; debut : première place libre du lot ; habiller(i, rnd) : habits d'une personne, rend sa fiche
export function createPassants({ scene, track, abords, sol, G, debut, nombre, habiller, sieges, dansBat, matiere, low }) {
  const N = nombre, gens = Array.from({ length: N }, (_, i) => { const r = graine(900 + i); return { i: debut + i, p: habiller(debut + i, r), e: null, mode: 0, t0: r() * 600, rang: r() * 9, h: 0.96 + r() * 0.08 }; });
  const bicy = new THREE.InstancedMesh(velo(), matiere, low ? 3 : 12);
  bicy.geometry.setAttribute('tour', new THREE.InstancedBufferAttribute(new Float32Array(bicy.instanceMatrix.count), 1));
  bicy.frustumCulled = false; bicy.count = 0; bicy.receiveShadow = true; bicy.renderOrder = ORDRE.gens;
  bicy.setColorAt(0, new THREE.Color('#fff'));
  scene.add(bicy);
  const C = new THREE.Color(), CADRES = ['#23303f', '#6d2422', '#1f2123', '#3f5a48', '#b9b9b2'];
  let temps = 0, cle = '', attente = 0;

  function placer(A) { // qui marche où, pour les quartiers actifs
    const R = graine(A.reduce((s, g) => s * 31 + g.si, 7)), L = [];
    for (const g of A) for (const e of g.aretes) {
      if (e.l < 22 || e.v > 22) continue;
      if (e.ecart === undefined) { const m = e.P[e.P.length >> 1]; track.locate(m[0], m[1], LOC); e.ecart = Math.abs(LOC.lat); }
      if (e.ecart < 190) L.push({ g, e, poids: e.l * (e.tr ? 1 : 0.15) * (1.1 - e.ecart / 200) }); // d'abord ceux qu'on voit du train
    }
    const tot = L.reduce((s, a) => s + a.poids, 0), nb = Math.min(N, Math.ceil(tot / 55));
    gens.forEach((q, k) => {
      if (q.mode === 3) return; // assis : voir terrasses()
      q.e = null;
      if (k >= nb || !L.length) return;
      const suit = k % 5 === 4 && gens[k - 1].e && gens[k - 1].mode === 1; // à deux, côte à côte
      if (suit) { const a = gens[k - 1]; Object.assign(q, { e: a.e, g: a.g, mode: 1, cote: a.cote, v: a.v, s0: a.s0, ec: a.ec + 0.62, a: a.a, b: a.b }); return; }
      let x = R() * tot, c = L[0];
      for (const a of L) { x -= a.poids; if (x <= 0) { c = a; break; } }
      const e = c.e, roule = k % 9 === 5 && (q.p.age ?? 0.5) < 0.85;
      // portion de rue sans passage à niveau
      let a = 2, b = e.l - 2;
      for (const [p, r] of e.pn) { if (p - a > b - r) b = Math.min(b, p - 7); else a = Math.max(a, r + 7); }
      if (b - a < 8) return;
      Object.assign(q, { e, g: c.g, a, b, mode: roule ? 2 : 1, cote: R() < 0.5 ? 1 : -1, v: roule ? 3.6 + R() * 1.6 : q.p.age > 0.8 ? 0.95 : 1.15 + R() * 0.4, s0: R() * 2 * (b - a), ec: 0.55 + R() * 0.25 });
    });
  }
  function terrasses(x, z) { // quelques clients, même en hiver
    const L = [...sieges.values()].filter((s) => s.pris < 0.3 && Math.hypot(s.x - x, s.z - z) < 260).slice(0, Math.floor(N * 0.22));
    for (let k = 0; k < N; k++) { const q = gens[N - 1 - k], s = L[k]; if (s) { q.mode = 3; q.s = s; } else if (q.mode === 3) { q.mode = 0; q.e = null; } }
  }
  const LOC = { u: 0, lat: 0, d: 0 }, P = [0, 0, 0], m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const PRES = low ? 4 : 15, LOIN = low ? 11 : 70, VUE = low ? 130 : 320;
  function update(dt) { temps += dt; attente -= dt; }
  function render(cx, cz) { // rend le nombre de personnes visibles
    const A = abords.actifs(), k = A.map((g) => g.si).join();
    if (k !== cle) { cle = k; placer(A); }
    if (attente <= 0) { attente = 1; terrasses(cx, cz); }
    let vus = 0;
    bicy.count = 0;
    for (const q of gens) {
      let x, z, y, dx, dz, clip = 'marche', phase = 0;
      if (q.mode === 3) { ({ x, z, y, dx, dz } = q.s); clip = q.rang < 3 ? 'assisTel' : 'assis'; phase = temps / 10 + q.rang; } else if (q.e) {
        const l = q.b - q.a, s = (q.s0 + temps * q.v) % (2 * l), va = s < l; // aller, puis retour
        pointRue(q.e, q.a + (va ? s : 2 * l - s), P);
        const c = Math.cos(P[2]), n = -Math.sin(P[2]), sg = va ? 1 : -1, cote = q.mode === 2 ? sg : q.cote; // à vélo : à droite
        const o = cote * (q.mode === 2 ? q.e.w / 2 - 0.75 : q.e.w / 2 + (q.e.tr ? q.ec : -0.5));
        x = P[0] - n * o; z = P[1] + c * o; dx = c * sg; dz = n * sg;
        y = (q.g.haut || sol.hauteur)(x, z) + (q.mode === 2 ? H_RUE : q.e.tr ? H_TROTTOIR : H_RUE);
        phase = q.mode === 2 ? q.rang : q.rang + (temps * q.v) / (PAS.marche * (q.p.h / 1.75) * q.h);
        if (q.mode === 2) clip = 'assis';
      } else { G.cache(q.i); continue; }
      const D = Math.hypot(x - cx, z - cz);
      if (D > VUE || (q.mode === 1 && sol.distVoie(x, z) < 4) || dansBat(x, z, 0) >= 0) { G.cache(q.i); continue; }
      const e = q.h * G.echelle;
      m4.compose(p3.set(x, y + (q.mode === 2 ? 0.44 : 0), z), q4.setFromAxisAngle(UP, Math.atan2(-dx, -dz)), s3.set(e, e, e));
      if (q.mode === 2) { p3.x -= dx * 0.12; p3.z -= dz * 0.12; m4.setPosition(p3); }
      G.poser(q.i, D < PRES ? 0 : D < LOIN ? 1 : 2, m4, clip, phase, clip, phase, 0);
      vus++;
      if (q.mode === 2 && bicy.count < bicy.instanceMatrix.count) {
        bicy.geometry.attributes.tour.array[bicy.count] = (temps * q.v) / 0.33 % 6.28319;
        bicy.setMatrixAt(bicy.count, m4.compose(p3.set(x, y, z), q4.setFromAxisAngle(UP, Math.atan2(-dz, dx)), s3.set(1, 1, 1)));
        bicy.setColorAt(bicy.count++, C.set(CADRES[q.i % CADRES.length]));
      }
    }
    bicy.visible = bicy.count > 0; bicy.instanceMatrix.needsUpdate = true; bicy.instanceColor.needsUpdate = true; bicy.geometry.attributes.tour.needsUpdate = true;
    return vus;
  }
  return { update, render, gens };
}
