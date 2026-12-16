// Signalisation réelle du bord de voie (OpenStreetMap, assets/bord.json) : grands et petits signaux des autres voies, signaux nains,
// panneaux de vitesse, repères d'arrêt le long des quais, fins de caténaire. Point kilométrique officiel, calé sur les bornes relevées.
// Les signaux et limitations qui commandent notre train sont dessinés par world.js ; ici, ceux des autres voies.
import { THREE } from '@kit/three.js';
import { box, cyl, merge } from './decor.js';

import { H_QUAI } from './gares.js';

export function createSignalisation({ scene, track, line, voies, data, gares, ambiance, low }) {
  const { fe, fn } = line.rot, O = line.origin, L = { u: 0, lat: 0, d: 0 }, F = {};
  const jeu = (e, n) => { const E = e - (O.e || 0), N = n - (O.n || 0); return [E * fn - N * fe, -E * fe - N * fn]; };

  // ---------- Point kilométrique ----------
  // trois lignes se suivent : 96 (gare de Mons, km 60), 97 (Mons – Saint-Ghislain, km 41 à 49), 78 (Saint-Ghislain – Tournai, dès le km 49,6)
  const ancre = (km) => { let m = null; for (const [e, n, k] of data.pk) if (k === km) { track.locate(...jeu(e, n), L); if (!m || Math.abs(L.lat) < Math.abs(m.lat)) m = { u: L.u, lat: L.lat }; } return m.u; };
  const s0 = Math.sign(ancre(50.2) - ancre(49.7)); // +1 : kilomètres croissants dans notre sens
  const coupe = (a, b) => (a + b) / 2, uSG = coupe(ancre(49.1), ancre(49.7)), uMons = ancre(41.5) - s0 * 560;
  const pk = (u) => { const x = u * s0; return x > uSG * s0 ? 50.2 + ((u - ancre(50.2)) * s0) / 1000 : x > uMons * s0 ? 41.5 + ((u - ancre(41.5)) * 7.6 * s0) / Math.abs(ancre(49.1) - ancre(41.5)) : 60 + ((u - ancre(60)) * s0) / 1000; };
  const bornes = []; // { u, km, hm }
  for (let u = line.u0 + 5, p = Math.floor(pk(u) * 10); u < line.u0 + line.n * line.step - 20; u += 2) { const q = Math.floor(pk(u) * 10); if (q !== p && Math.abs(q - p) === 1) { const k = Math.max(p, q); bornes.push({ u, km: Math.floor(k / 10), hm: k % 10 }); } p = q; }

  // ---------- Éléments ----------
  const S = [];
  for (const [t, txt, e, n, cap, cote] of data.s) {
    track.locate(...jeu(e, n), L);
    if (Math.abs(L.lat) > 60 || L.u < 3 || L.u > track.length - 3) continue; // au-delà du bout de la ligne : pas de position exacte
    track.frame(L.u, F);
    const a = (cap * Math.PI) / 180, dx = Math.cos(a) * fn - Math.sin(a) * fe, dz = -Math.cos(a) * fe - Math.sin(a) * fn, dir = dx * F.fx + dz * F.fz > 0 ? 1 : -1;
    S.push({ t, txt, u: L.u, voie: L.lat, dir, cote: cote * dir, notre: dir > 0 && Math.abs(L.lat) < 2.6 });
  }
  S.sort((a, b) => a.u - b.u);
  const fixes = S.filter((s) => !(s.notre && 'GVA'.includes(s.t)));

  // ---------- Plaques : une case de l'atlas par texte ----------
  const cases = new Map(), N = 10, PX = low ? 64 : 112, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = N * PX;
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = low ? 2 : 8;
  function plaque(t, txt) {
    const cle = t + txt;
    if (cases.has(cle)) return cases.get(cle);
    const k = cases.size; if (k >= N * N) return 0;
    cases.set(cle, k);
    g.save(); g.translate((k % N) * PX, Math.floor(k / N) * PX); g.scale(PX / 100, PX / 100);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fond = (a, b) => { g.fillStyle = a; g.fillRect(0, 0, 100, 100); if (b) { g.strokeStyle = b; g.lineWidth = 7; g.strokeRect(5, 5, 90, 90); } };
    const ecrire = (s, y, h, col) => { g.fillStyle = col; g.font = `bold ${h}px Arial, sans-serif`; g.fillText(s, 50, y, 88); };
    if (t === 'V') { fond('#e8c21c', '#17181a'); ecrire(String(+txt / 10), 54, 66, '#17181a'); } // vitesse en dizaines de km/h
    else if (t === 'A') { fond('#e9e9e2', '#17181a'); ecrire(String(+txt / 10), 54, 60, '#17181a'); } else if (t === 'Q') { fond('#f1f1ec', '#1c3f7a'); ecrire(txt, 54, 64, '#1c3f7a'); } else if (t === 'C') { fond('#1d4f9c', '#f1f1ec'); g.fillStyle = '#f1f1ec'; g.fillRect(22, 44, 56, 12); g.fillRect(22, 26, 12, 48); g.fillRect(66, 26, 12, 48); } else { fond('#e9e9e2'); const [a, b] = txt.includes('-') ? txt.split('-') : [txt, '']; ecrire(a || '–', b ? 34 : 52, b ? 46 : 40, '#17181a'); if (b) ecrire(b, 74, 40, '#17181a'); }
    g.restore();
    texture.needsUpdate = true;
    return k;
  }

  // ---------- Dessin en instances ----------
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 });
  const lot = (geo, mat, max) => { const m = new THREE.InstancedMesh(geo, mat, max); m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = !low && mat === vc; scene.add(m); return m; };
  const NOIR = '#16181a', BORD = '#dcdcd4', MAT = '#8d9399';
  // face vers -z local (vers le train qui arrive), comme dans world.js
  const grand = lot(merge([cyl(0.08, 0.1, 5, 0, 2.5, 0.06, MAT, 7), box(0.5, 0.35, 0.5, 0, 0.02, 0.06, '#a09c92'), box(0.66, 1.62, 0.03, 0, 5.5, -0.02, BORD), box(0.58, 1.54, 0.05, 0, 5.5, -0.04, NOIR), box(0.4, 1.3, 0.2, 0, 5.5, 0.1, NOIR),
    ...[6.0, 5.62, 5.24, 4.95].map((y) => box(0.22, 0.03, 0.2, 0, y + 0.12, -0.15, NOIR)), box(0.05, 4.6, 0.3, 0.2, 2.4, 0.2, '#6d7378'), box(0.5, 0.06, 0.6, 0, 4.3, 0.35, '#6d7378')]), vc, 46);
  const petit = lot(merge([cyl(0.06, 0.07, 3.4, 0, 1.7, 0.05, MAT, 6), box(0.5, 0.6, 0.05, 0, 3.6, -0.03, NOIR), box(0.54, 0.64, 0.02, 0, 3.6, 0, BORD)]), vc, 16);
  const nain = lot(merge([box(0.4, 0.55, 0.3, 0, 0.35, 0, NOIR), box(0.5, 0.12, 0.4, 0, 0.04, 0, '#8f8b82')]), vc, 8);
  const poteau = lot(merge([cyl(0.035, 0.035, 2.3, 0, 1.15, 0.04, MAT, 6)]), vc, 60);
  const geoP = new THREE.PlaneGeometry(1, 1).rotateY(Math.PI);
  geoP.setAttribute('aCase', new THREE.InstancedBufferAttribute(new Float32Array(120), 1));
  const matP = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55 });
  matP.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCase;').replace('#include <uv_vertex>', `#include <uv_vertex>\n  vMapUv = ( vec2( mod( aCase, ${N}.0 ), ${N - 1}.0 - floor( aCase / ${N}.0 ) ) + vMapUv * 0.96 + 0.02 ) / ${N}.0;`); };
  matP.customProgramCacheKey = () => 'plaques';
  const plaques = lot(geoP, matP, 120);
  const feux = lot(new THREE.CircleGeometry(0.1, 12).rotateY(Math.PI), new THREE.MeshBasicMaterial(), 60);
  feux.setColorAt(0, new THREE.Color('#fff'));
  const lueur = document.createElement('canvas'); lueur.width = lueur.height = 64;
  { const h = lueur.getContext('2d'), d = h.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,0.9)'); d.addColorStop(0.25, 'rgba(255,255,255,0.35)'); d.addColorStop(1, 'rgba(255,255,255,0)'); h.fillStyle = d; h.fillRect(0, 0, 64, 64); }
  const halos = lot(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lueur), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85, fog: false }), 60);
  halos.setColorAt(0, new THREE.Color('#fff'));
  const tous = [grand, petit, nain, poteau, plaques, feux, halos];
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  const pose = (m, s, y, e = 1, dz = 0, dx = 0) => {
    if (m.count >= m.instanceMatrix.count) return -1;
    const a = s.yaw, sx = Math.cos(a), sz = -Math.sin(a), zx = Math.sin(a), zz = Math.cos(a); // axes locaux x et z
    m.setMatrixAt(m.count, m4.compose(p3.set(s.x + sx * dx + zx * dz, y, s.z + sz * dx + zz * dz), q4.setFromAxisAngle(UP, a), s3.set(e, e, e)));
    return m.count++;
  };
  const etiquette = (s, y, e, t = s.t, dz = -0.07) => { const i = pose(plaques, s, y, e, dz); if (i >= 0) geoP.attributes.aCase.array[i] = plaque(t, s.txt); };
  const quaiA = (u) => line.quais.filter((q) => u > q.pts[0][0] && u < q.pts[q.pts.length - 1][0]);
  function placer(s) { // à côté de sa voie, hors des autres ; sur le quai pour les repères d'arrêt
    const c = s.cote;
    if (s.t === 'Q') { let m = null; for (const q of quaiA(s.u)) { const b = gares.bords(q, s.u); for (const l of b ? [[b[0], 1], [b[1], -1]] : []) if (!m || Math.abs(l[0] - s.voie) < Math.abs(m[0] - s.voie)) m = l; } if (!m || Math.abs(m[0] - s.voie) > 3) { s.l = null; return; } s.l = m[0] + m[1] * 0.55; s.y = H_QUAI; } else {
      s.l = voies.libre(s.u, [c * 2.5, c * 2.2, -c * 2.5, -c * 2.2, c * 3.1].map((d) => s.voie + d), 1.8) ?? null; s.y = quaiA(s.u).some((q) => { const b = gares.bords(q, s.u); return b && s.l > b[0] - 0.2 && s.l < b[1] + 0.2; }) ? H_QUAI : -0.1;
    }
    if (s.l === null) return;
    track.frame(s.u, F);
    s.x = F.x + F.rx * s.l; s.z = F.z + F.rz * s.l; s.yaw = F.yaw + (s.dir > 0 ? Math.PI : 0); // le dos au sens de marche
  }
  let der = -1e9, actifs = [];
  function update(u) {
    if (Math.abs(u - der) > 25) {
      der = u;
      for (const m of tous) m.count = 0;
      actifs = [];
      for (const s of fixes) {
        if (s.u < u - 120 || s.u > u + (low ? 400 : 1100)) continue;
        if (s.l === undefined) placer(s);
        if (s.l === null) continue;
        if (s.t === 'G') { pose(grand, s, s.y); etiquette(s, s.y + 4.35, 0.36); actifs.push(s); } else if (s.t === 'P') { pose(petit, s, s.y); etiquette(s, s.y + 3.05, 0.3); actifs.push(s); } else if (s.t === 'N') { pose(nain, s, s.y); actifs.push(s); } else { pose(poteau, s, s.y); etiquette(s, s.y + 2.3, s.t === 'Q' ? 0.42 : 0.62, s.t, -0.02); }
        if ('GPN'.includes(s.t)) { // rouge partout ailleurs que sur notre itinéraire ; le halo se voit surtout de nuit
          const h = s.y + (s.t === 'G' ? 5.24 : s.t === 'P' ? 3.6 : 0.4), i = pose(feux, s, h, s.t === 'G' ? 1 : 0.7, s.t === 'N' ? -0.16 : -0.075), j = pose(halos, s, h, s.t === 'G' ? 2.4 : 1.5, -0.3);
          if (i >= 0) feux.setColorAt(i, C.set('#ff2b1f'));
          if (j >= 0) halos.setColorAt(j, C);
        }
      }
      for (const m of tous) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      geoP.attributes.aCase.needsUpdate = true;
    }
  }
  return { update, pk, bornes, elements: S, fixes, plaque: (t, txt) => ({ texture, case: plaque(t, txt), n: N }) };
}
