// Étape 2 des voitures de sport (après pack_sport.py) : soude, allège et compresse.
// Usage : node outils/pack_sport.mjs <dossier d'origine> <dossier préparé> <dossier assets> [id...]
// Sortie : <id>.glb (détaillée : joueur, garage) et <id>-t.glb (allégée : tablette, rivaux).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';

const [SRC, PREP, OUT, ...IDS] = process.argv.slice(2);
// erreur permise en mètres [détaillée, allégée], par famille
const ERREUR = { laque: [0.0004, 0.004], noir: [0.0015, 0.01], mat: [0.003, 0.018], metal: [0.002, 0.012], verre: [0.001, 0.008], optique: [0.0015, 0.01], rouge: [0.0015, 0.01], feu: [0.002, 0.012], tex: [0.0025, 0.014] };
const DOUX = new Set(['spider', 'gt', 'legende', 'retro', 'suv', 'taureau', 'muscle']), uvs = (fam) => fam === 'tex'; // déjà assez légers
const TEXTURE = [1024, 256], LISIBLE = new Set(['police', 'tracteur']); // texture plus fine sur tablette (inscriptions)
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
MeshoptSimplifier.useExperimentalFeatures = true;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder, 'draco3d.decoder': await draco3d.createDecoderModule() });
sharp.concurrency(1);

// Modèles exportés en facettes : refait des normales douces, avec des arêtes vives au-delà de l'angle donné
const LISSER = { spider: 38 };
function lisser(Z, angle) {
  const nF = Z.length / 33, cos = Math.cos(angle * Math.PI / 180), fn = new Float32Array(nF * 4), pts = new Map(), O = new Float32Array(Z);
  for (let f = 0; f < nF; f++) {
    const o = f * 33, u = [0, 1, 2].map((k) => Z[o + 11 + k] - Z[o + k]), v = [0, 1, 2].map((k) => Z[o + 22 + k] - Z[o + k]);
    let x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0]; const l = Math.hypot(x, y, z) || 1;
    fn.set([x / l, y / l, z / l, l], f * 4);
    for (let c = 0; c < 3; c++) { const q = o + c * 11, k = `${Math.round(Z[q] * 5000)},${Math.round(Z[q + 1] * 5000)},${Math.round(Z[q + 2] * 5000)}`; (pts.get(k) ?? pts.set(k, []).get(k)).push(f * 3 + c); }
  }
  for (const L of pts.values()) for (const i of L) {
    const f = i / 3 | 0, s = [0, 0, 0], col = [0, 0, 0]; let w = 0;
    for (const j of L) { const g = j / 3 | 0; if (fn[f * 4] * fn[g * 4] + fn[f * 4 + 1] * fn[g * 4 + 1] + fn[f * 4 + 2] * fn[g * 4 + 2] < cos) continue; const a = fn[g * 4 + 3] + 1e-9; w += a; for (let k = 0; k < 3; k++) { s[k] += fn[g * 4 + k] * a; col[k] += Z[j * 11 + 8 + k] * a; } }
    const l = Math.hypot(...s) || 1; for (let k = 0; k < 3; k++) { O[i * 11 + 3 + k] = s[k] / l; O[i * 11 + 8 + k] = col[k] / w; }
  }
  return O;
}
// faces en double (recto + verso du même triangle) : on n'en garde qu'une
function dedoubler(Z) {
  const vu = new Set(), garde = [], nF = Z.length / 33;
  for (let f = 0; f < nF; f++) {
    const k = [0, 11, 22].map((o) => [0, 1, 2].map((c) => Math.round(Z[f * 33 + o + c] * 5000)).join()); if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) continue;
    const c = k.sort().join('|'); if (!vu.has(c)) { vu.add(c); garde.push(f); }
  }
  const O = new Float32Array(garde.length * 33); garde.forEach((g, i) => O.set(Z.subarray(g * 33, g * 33 + 33), i * 33)); return O;
}
function souder(Z, fin) {
  const N = fin ? 90 : 24; // Z : 11 flottants par coin (position, normale, uv, couleur)
  const n = Z.length / 11, map = new Map(), idx = new Uint32Array(n), out = [];
  for (let i = 0; i < n; i++) {
    const o = i * 11, r = (k, m) => Math.round(Z[o + k] * m);
    const cle = `${r(0, 5000)},${r(1, 5000)},${r(2, 5000)},${r(3, N)},${r(4, N)},${r(5, N)},${r(6, 2000)},${r(7, 2000)},${r(8, 24)},${r(9, 24)},${r(10, 24)}`;
    let v = map.get(cle);
    if (v === undefined) { map.set(cle, v = map.size); for (let k = 0; k < 11; k++) out.push(Z[o + k]); }
    idx[i] = v;
  }
  return { V: new Float32Array(out), idx };
}
// souple : a le droit de fondre les arêtes vives (modèles très lourds)
function alleger({ V, idx }, erreur, uv, fin, k, souple) {
  const n = V.length / 11, A = uv ? 8 : 6, att = new Float32Array(n * A);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { att[i * A + k] = V[i * 11 + 3 + k]; att[i * A + 3 + k] = V[i * 11 + 8 + k]; } if (uv) { att[i * A + 6] = V[i * 11 + 6]; att[i * A + 7] = V[i * 11 + 7]; } }
  const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set(V.subarray(i * 11, i * 11 + 3), i * 3);
  const p = fin ? 0.035 : 0.014, w = [p, p, p, 0.01, 0.01, 0.01, ...(uv ? [0.3, 0.3] : [])].map((x) => x * Math.min(1, erreur / 0.004 + 0.25) / k);
  const [ni] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, att, A, w, null, 0, erreur, souple ? ['ErrorAbsolute', 'Prune', 'Permissive'] : ['ErrorAbsolute', 'Prune']);
  if (!ni.length) return { V: new Float32Array(0), idx: ni };
  // ne garde que les sommets utilisés, dans l'ordre d'apparition
  const nouveau = new Map(), R = [];
  for (let i = 0; i < ni.length; i++) {
    let v = nouveau.get(ni[i]);
    if (v === undefined) { nouveau.set(ni[i], v = nouveau.size); for (let c = 0; c < 11; c++) R.push(V[ni[i] * 11 + c]); }
    ni[i] = v;
  }
  return { V: new Float32Array(R), idx: ni };
}
// marques peintes dans une texture : recouvertes (dessin sur une grille de 1000 x 1000)
const RETOUCHES = { wheels_and_parts: '<ellipse cx="812" cy="524" rx="56" ry="34" fill="#3c3c3c"/><rect x="958" y="216" width="32" height="144" fill="#242424"/>' };
async function retouche(img, nom) {
  if (!RETOUCHES[nom]) return img;
  const { width, height } = await sharp(img).metadata();
  return sharp(img).composite([{ input: await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">${RETOUCHES[nom]}</svg>`)).resize(width, height).png().toBuffer() }]).png().toBuffer();
}
for (const id of IDS.length ? IDS : fs.readdirSync(PREP).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))) {
  const J = JSON.parse(fs.readFileSync(path.join(PREP, id + '.json'))), b = fs.readFileSync(path.join(PREP, id + '.bin')), F = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
  const src = J.lots.some((l) => l.c.startsWith('tex:')) ? await io.read(path.join(SRC, J.src + '.glb')) : null;
  const lots = new Map(); for (const l of J.lots) { const k = l.g + '|' + l.c; (lots.get(k) ?? lots.set(k, []).get(k)).push(F.subarray(l.o * 11, (l.o + l.n) * 11)); }
  const soudes = [...lots].map(([k, a]) => { const Z = new Float32Array(a.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of a) { Z.set(x, o); o += x.length; } const D = dedoubler(Z); if (process.env.DEBUG) console.log(k, Z.length / 33, '->', D.length / 33); return [k.split('|'), souder(LISSER[id] ? lisser(D, LISSER[id]) : D, k.endsWith('laque'))]; });
  for (const niv of [0, 1]) {
    const taille = niv && LISIBLE.has(id) ? 512 : TEXTURE[niv];
    let k = 1, legers;
    do { // la version tablette vise 25 000 triangles au plus
      legers = soudes.map(([[g, c], S]) => { const fam = c.split(':')[0]; // ce qui se voit le plus (carrosserie, roues, pilote) est allégé en dernier
        const kf = DOUX.has(id) ? k : fam === 'laque' ? (niv ? 0.5 : 1) : g === 'pilote' ? Math.min(k, 1.5) : niv && g !== 'corps' && (fam === 'roue' || fam === 'mat') && /moto|cross/.test(id) ? 0.8 : g !== 'corps' ? Math.min(k, id === 'turbo' ? 5 : 2.5)  : k, L = alleger(S, ERREUR[fam][niv] * kf, fam === 'tex', fam === 'laque', kf, !uvs(fam) && g !== 'pilote' && !(id === 'cross' && fam === 'noir') && !DOUX.has(id) && fam !== 'laque');
        // grilles fines : impossibles à alléger proprement, on les remplit grossièrement sur tablette
        if (niv && k > 6 && fam !== 'laque' && fam !== 'tex' && !(id === 'cross' && fam === 'noir') && L.idx.length > 27000) { const n = L.V.length / 11, q = new Float32Array(n * 3); for (let i = 0; i < n; i++) q.set(L.V.subarray(i * 11, i * 11 + 3), i * 3); L.idx = MeshoptSimplifier.simplifySloppy(L.idx, q, 3, null, 12000, 0.05)[0]; }
        return L; }); k *= 1.35;
    } while (k < 20 && legers.reduce((a, x) => a + x.idx.length / 3, 0) > (niv ? (DOUX.has(id) ? 25000 : 38000) : DOUX.has(id) ? Infinity : 110000));
    const doc = new Document(), buf = doc.createBuffer(), sc = doc.createScene(), noeuds = {}, mats = {}, bilan = {};
    doc.createExtension(KHRMeshQuantization).setRequired(true); doc.createExtension(EXTTextureWebP).setRequired(true);
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    for (const [is, [[g, c]]] of soudes.entries()) {
      const fam = c.split(':')[0], uv = fam === 'tex', { V, idx } = legers[is], n = V.length / 11;
      if (!idx.length) continue;
      const pos = new Float32Array(n * 3), nor = new Int16Array(n * 3), col = new Uint8Array(n * 3), tuv = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { // Blender (x, y, z) -> three.js (x, z, -y)
        const s = [0, 2, 1][k], m = k === 2 ? -1 : 1;
        pos[i * 3 + k] = V[i * 11 + s] * m; nor[i * 3 + k] = Math.round(V[i * 11 + 3 + s] * m * 32767); col[i * 3 + k] = Math.round(Math.min(1, V[i * 11 + 8 + k]) * 255); if (k < 2) tuv[i * 2 + k] = V[i * 11 + 6 + k];
      }
      const acc = (t, a, nm) => doc.createAccessor().setType(t).setArray(a).setNormalized(!!nm).setBuffer(buf);
      const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', pos)).setAttribute('NORMAL', acc('VEC3', nor, 1)).setAttribute('COLOR_0', acc('VEC3', col, 1)).setIndices(acc('SCALAR', n < 65535 ? new Uint16Array(idx) : idx));
      if (uv) p.setAttribute('TEXCOORD_0', acc('VEC2', tuv));
      if (!mats[c]) {
        const m = mats[c] = doc.createMaterial(c.replace(':', '_')).setDoubleSided(true);
        if (uv) {
          const o = src.getRoot().listMaterials().find((x) => x.getName() === c.slice(4)), copie = async (t, div = 1) => t && doc.createTexture(t.getName()).setMimeType('image/webp').setImage(new Uint8Array(await sharp(await retouche(t.getImage(), c.slice(4))).resize(taille / div, taille / div, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()));
          m.setBaseColorFactor(o.getBaseColorFactor()).setMetallicFactor(o.getMetallicFactor()).setRoughnessFactor(o.getRoughnessFactor()).setEmissiveFactor(o.getEmissiveFactor()).setAlphaMode(id === 'muscle' || id === 'tracteur' ? 'OPAQUE' : o.getAlphaMode());
          m.setBaseColorTexture(await copie(o.getBaseColorTexture())); m.setMetallicRoughnessTexture(await copie(o.getMetallicRoughnessTexture(), 2)); m.setEmissiveTexture(await copie(o.getEmissiveTexture(), 2)); if (!niv) m.setNormalTexture(await copie(o.getNormalTexture()));
        }
      }
      p.setMaterial(mats[c]);
      const N = noeuds[g] ??= (() => { const pv = J.roues[g]?.pivot ?? [0, 0, 0], x = doc.createNode(g).setMesh(doc.createMesh('piece_' + g)).setTranslation([pv[0], pv[2], -pv[1]]); sc.addChild(x); return x; })();
      N.getMesh().addPrimitive(p); const q = g === 'corps' ? c : 'roues'; bilan[q] = (bilan[q] ?? 0) + idx.length / 3;
    }
    const f = path.join(OUT, id + (niv ? '-t' : '') + '.glb'); await io.write(f, doc);
    console.log(path.basename(f), Object.values(bilan).reduce((a, x) => a + x, 0), 'triangles', (fs.statSync(f).size / 1024 | 0) + ' Ko', JSON.stringify(bilan));
  }
}
