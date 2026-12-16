// Assemble les voyageurs sortis de blender/gens.py : un fichier compact (gens.bin.gz) et deux atlas (couleur, relief).
//   node games/petit-train/outils/gens.mjs <dossier de sortie Blender>
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

sharp.concurrency(2);
const ici = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(ici, '../assets');
const src = process.argv[2];
const noms = fs.readdirSync(src).filter((f) => /^p\d\d\.json$/.test(f)).sort();
const T = 1024; const GRILLE = 4;
const ECHELLE = 2.4; // positions rangées entre -1 et 1

// ---------- Géométrie : flux d'attributs, repère du jeu (x droite, y haut, -z devant) ----------
const tetes = []; const flux = []; let pos = 0;
const depose = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); while (pos % 4) { flux.push(Buffer.alloc(1)); pos++; } const o = pos; flux.push(b); pos += b.length; return o; };
const jeu = (p) => [-p[0], p[2], p[1]];
const r16 = (v) => Math.max(-32767, Math.min(32767, Math.round(v * 32767)));
const couleurs = []; const reliefs = [];
for (const [k, f] of noms.entries()) {
  const j = JSON.parse(fs.readFileSync(path.join(src, f)));
  const bin = fs.readFileSync(path.join(src, f.replace('.json', '.bin')));
  const tab = (n) => { const [o, s, t] = j.tableaux[n]; const c = s.reduce((a, b) => a * b, 1); const b = bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + c * 4); return t === 'f4' ? new Float32Array(b) : new Int32Array(b); };
  const tx = k % GRILLE; const ty = Math.floor(k / GRILLE);
  const niveaux = [];
  for (let n = 0; n < 3; n++) {
    const P = tab('pos' + n); const N = tab('nor' + n); const U = tab('uv' + n); const J = tab('jo' + n); const W = tab('po' + n); const Q = tab('part' + n); const I = tab('idx' + n);
    const nb = Q.length;
    const p = new Int16Array(nb * 4); const no = new Int8Array(nb * 4); const uv = new Uint16Array(nb * 2); const jo = new Uint8Array(nb * 4); const po = new Uint8Array(nb * 4);
    for (let i = 0; i < nb; i++) {
      const a = jeu([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); const b = jeu([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]);
      for (let c = 0; c < 3; c++) { p[i * 4 + c] = r16(a[c] / ECHELLE); no[i * 4 + c] = Math.round(b[c] * 127); }
      p[i * 4 + 3] = Q[i];
      uv[i * 2] = Math.round((tx + U[i * 2]) / GRILLE * 65535); uv[i * 2 + 1] = Math.round((ty + U[i * 2 + 1]) / GRILLE * 65535);
      let s = 0; let m = 0;
      for (let c = 0; c < 4; c++) { jo[i * 4 + c] = J[i * 4 + c]; const w = Math.round(W[i * 4 + c] * 255); po[i * 4 + c] = w; s += w; if (w > po[i * 4 + m]) m = c; }
      po[i * 4 + m] += 255 - s;
    }
    niveaux.push({ n: nb, t: I.length, pos: depose(p), nor: depose(no), uv: depose(uv), os: depose(jo), poids: depose(po), idx: depose(Uint16Array.from(I)) });
  }
  const rond = (p) => jeu(p).map((v) => +v.toFixed(4));
  tetes.push({ nom: j.nom, g: j.g, age: j.age, h: +j.hauteur.toFixed(3), joints: j.joints.map(rond), bout: { l: rond(j.bout.l), r: rond(j.bout.r) }, valise: j.valise, sac: j.sac, manteau: j.manteau, niveaux });
  var OS = j.os;
  // ---------- Textures : seule la surface réellement portée par le modèle est gardée, le reste devient une teinte unie ----------
  const masquer = async (png, t) => {
    const w = t.w; const h = t.h; const [x0, y0, x1, y1] = t.cadre;
    const X = (u) => (4 + (u - x0) / (x1 - x0) * (w - 8)).toFixed(1); const Y = (v) => (4 + (y1 - v) / (y1 - y0) * (h - 8)).toFixed(1);
    const d = t.contours.map((q) => { let s = ''; for (let i = 0; i < q.length; i += 2) s += (i ? 'L' : 'M') + X(q[i]) + ' ' + Y(q[i + 1]); return s + 'Z'; }).join('');
    const m = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="${d}" fill="#fff" stroke="#fff" stroke-width="0.6"/></svg>`), { unlimited: true }).extractChannel('red').raw().toBuffer();
    const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true }); const c = info.channels;
    let plein = new Uint8Array(w * h); const s = [0, 0, 0]; let n = 0;
    for (let i = 0; i < w * h; i++) if (m[i] > 200 && (c < 4 || data[i * c + 3] > 60)) { plein[i] = 1; n++; for (let k = 0; k < 3; k++) s[k] += data[i * c + k]; }
    for (let i = 0; i < w * h; i++) if (!plein[i]) { for (let k = 0; k < 3; k++) data[i * c + k] = s[k] / Math.max(1, n); if (c > 3 && m[i] < 128) data[i * c + 3] = 0; }
    for (let e = 0; e < 12; e++) { // les bords débordent : pas de liseré quand la texture est vue de loin
      const p2 = plein.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (plein[i]) continue;
        let a = 0; const q = [0, 0, 0];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X2 = x + dx; const Y2 = y + dy; if (X2 < 0 || Y2 < 0 || X2 >= w || Y2 >= h) continue; const o = Y2 * w + X2; if (plein[o]) { a++; for (let k = 0; k < 3; k++) q[k] += data[o * c + k]; } }
        if (a) { p2[i] = 1; for (let k = 0; k < 3; k++) data[i * c + k] = q[k] / a; }
      }
      plein = p2;
    }
    return sharp(data, { raw: { width: w, height: h, channels: c } }).png().toBuffer();
  };
  for (const t of j.textures) {
    const w = t.w - 8; const h = t.h - 8;
    const coupe = async (fichier, gris) => {
      const im = sharp(fichier, { limitInputPixels: false }); const { width: L, height: H } = await im.metadata();
      const x0 = Math.floor(t.cadre[0] * L); const y0 = Math.floor((1 - t.cadre[3]) * H);
      const x1 = Math.min(L, Math.ceil(t.cadre[2] * L)); const y1 = Math.min(H, Math.ceil((1 - t.cadre[1]) * H));
      let s = im.extract({ left: x0, top: y0, width: Math.max(1, x1 - x0), height: Math.max(1, y1 - y0) }).resize(w, h, { fit: 'fill', kernel: 'lanczos3' });
      s = gris ? s.greyscale() : s;
      return s;
    };
    const fini = async (s) => (await s.extend({ top: 4, bottom: 4, left: 4, right: 4, extendWith: 'copy' }).png().toBuffer());
    let c = await coupe(t.diffuse);
    c = t.alpha ? c.ensureAlpha() : c.removeAlpha();
    if (j.gris && (t.nom === 'cheveux' || t.nom === 'sourcils')) { // cheveux blancs
      const { data, info } = await sharp(await c.png().toBuffer()).raw().toBuffer({ resolveWithObject: true });
      for (let i = 0; i < data.length; i += 4) { const g = Math.min(190, 80 + 1.2 * (0.3 * data[i] + 0.6 * data[i + 1] + 0.1 * data[i + 2])); data[i] = g; data[i + 1] = g * 0.985; data[i + 2] = g * 0.95; }
      c = sharp(data, { raw: info });
    }
    if (t.ao) { const ao = await (await coupe(t.ao)).removeAlpha().toColourspace('srgb').png().toBuffer(); c = sharp(await c.png().toBuffer()).composite([{ input: ao, blend: 'multiply' }]).removeAlpha(); }
    couleurs.push({ input: await masquer(await fini(sharp(await c.png().toBuffer())), t), left: tx * T + t.x, top: ty * T + t.y });
    if (t.normale) reliefs.push({ input: await masquer(await fini(sharp(await (await coupe(t.normale)).removeAlpha().png().toBuffer())), t), left: tx * T + t.x, top: ty * T + t.y });
  }
}
const tete = Buffer.from(JSON.stringify({ echelle: ECHELLE, os: OS, gens: tetes }));
const n4 = Buffer.alloc(4); n4.writeUInt32LE(tete.length);
const bourre = Buffer.alloc((4 - ((4 + tete.length) % 4)) % 4);
const gz = zlib.gzipSync(Buffer.concat([n4, tete, bourre, ...flux]), { level: 9 });
fs.writeFileSync(path.join(ASSETS, 'gens.bin'), gz);
const S = T * GRILLE;
const brut = await sharp({ create: { width: S, height: S, channels: 4, background: { r: 90, g: 80, b: 70, alpha: 0 } } }).composite(couleurs).raw().toBuffer();
const couleur = () => sharp(brut, { raw: { width: S, height: S, channels: 4 } });
await couleur().webp({ quality: 82, alphaQuality: 80, effort: 5 }).toFile(path.join(ASSETS, 'gens-couleur.webp'));
await couleur().resize(S / 2).webp({ quality: 80, alphaQuality: 75, effort: 5 }).toFile(path.join(ASSETS, 'gens-couleur-2k.webp'));
const rel = await sharp({ create: { width: S, height: S, channels: 3, background: { r: 128, g: 128, b: 255 } } }).composite(reliefs).removeAlpha().raw().toBuffer();
await sharp(rel, { raw: { width: S, height: S, channels: 3 } }).resize(S / 2).webp({ quality: 80, effort: 5 }).toFile(path.join(ASSETS, 'gens-normale.webp'));
for (const f of ['gens.bin', 'gens-couleur.webp', 'gens-couleur-2k.webp', 'gens-normale.webp']) console.log(f, Math.round(fs.statSync(path.join(ASSETS, f)).size / 1024), 'Ko');
console.log(tetes.length, 'personnes');
