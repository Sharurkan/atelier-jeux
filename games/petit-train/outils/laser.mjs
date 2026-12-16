// Relevé laser du SPW (MNS et MNT 1 m, 2021-2022, CC-BY 4.0) : lit le couloir de la ligne dans les grands fichiers de la province
// au fil de l'eau, sans les décompresser sur le disque. Garde hauteur = MNS - MNT (arbres, toits) et le MNT.
//   node games/petit-train/outils/laser.mjs mns|mnt [--plan]   ->  outils/brut/spw/laser/<nom>.bin (Int16, dm) + cadre.json
import fs from 'node:fs';
import zlib from 'node:zlib';
const D = new URL('./brut/spw/laser/', import.meta.url);
// ---------- Lambert belge 2008 (EPSG:3812) ----------
const r = Math.PI / 180, a = 6378137, f = 1 / 298.257222101, e = Math.sqrt(2 * f - f * f);
const mm = (p) => Math.cos(p) / Math.sqrt(1 - (e * Math.sin(p)) ** 2), tt = (p) => Math.tan(Math.PI / 4 - p / 2) / ((1 - e * Math.sin(p)) / (1 + e * Math.sin(p))) ** (e / 2);
const p1 = (49 + 50 / 60) * r, p2 = (51 + 10 / 60) * r, p0 = 50.797815 * r, l0 = 4.359215833333333 * r;
const n = (Math.log(mm(p1)) - Math.log(mm(p2))) / (Math.log(tt(p1)) - Math.log(tt(p2))), F = mm(p1) / (n * tt(p1) ** n), R0 = a * F * tt(p0) ** n;
export function lambert(la, lo) { const R = a * F * tt(la * r) ** n, t = n * (lo * r - l0); return [649328 + R * Math.sin(t), 665262 + R0 - R * Math.cos(t)]; }
export const cadre = () => JSON.parse(fs.readFileSync(new URL('cadre.json', D)));

function lzw(src, out) { // LZW des TIFF (bits de poids fort d'abord)
  const pre = lzw.pre ||= new Uint16Array(4097), suf = lzw.suf ||= new Uint8Array(4097), len = lzw.len ||= new Uint16Array(4097);
  let pos = 0, acc = 0, nb = 0, w = 9, nx = 258, old = -1, o = 0;
  const pile = lzw.pile ||= new Uint8Array(8192);
  const premier = (c) => { while (c >= 258) c = pre[c]; return c; };
  const ecrire = (c) => { let L = c < 256 ? 1 : len[c], q = o + L; while (c >= 258) { if (--q < out.length) out[q] = suf[c]; c = pre[c]; } out[q - 1] = c; o += L; };
  while (o < out.length) {
    while (nb < w) { if (pos >= src.length) return o; acc = ((acc << 8) | src[pos++]) >>> 0; nb += 8; if (nb > 24) break; }
    const c = (acc >>> (nb - w)) & ((1 << w) - 1);
    nb -= w; acc &= (1 << nb) - 1;
    if (c === 257) break;
    if (c === 256) { w = 9; nx = 258; old = -1; continue; }
    if (old < 0) { ecrire(c); old = c; continue; }
    pre[nx] = old; len[nx] = (old < 256 ? 1 : len[old]) + 1; suf[nx] = premier(c < nx ? c : old);
    nx++;
    ecrire(c); old = c;
    if (nx >= (1 << w) - 1 && w < 12) w++;
  }
  return o;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('outils/laser.mjs')) {
  const quoi = process.argv[2], plan = process.argv.includes('--plan');
  const ch = JSON.parse(fs.readFileSync(new URL('../chemin.json', D))).map(([la, lo]) => lambert(la, lo));
  const X = ch.map((p) => p[0]), Y = ch.map((p) => p[1]), B = 1000;
  const z = new URL(quoi + '.zip', D);
  // fichier .tif dans le zip
  const fd = fs.openSync(z); let o = 0, debut = 0;
  for (;;) { const b = Buffer.alloc(400); fs.readSync(fd, b, 0, 400, o); const nl = b.readUInt16LE(26), xl = b.readUInt16LE(28), nom = b.toString('utf8', 30, 30 + nl); if (nom.endsWith('.tif')) { debut = o + 30 + nl + xl; break; } o += 30 + nl + xl + b.readUInt32LE(18); }
  const inf = zlib.createInflateRaw({ chunkSize: 1 << 18 });
  let pos = 0, tete = [], lu = 0, T = null, morceau = null, courant = 0, fini = false;
  const t0 = Date.now();
  const entete = (b) => {
    const c = Number(b.readBigUInt64LE(16)), t = {};
    for (let i = 0; i < c; i++) { const p = 24 + i * 20; t[b.readUInt16LE(p)] = [b.readUInt16LE(p + 2), Number(b.readBigUInt64LE(p + 4)), Number(b.readBigUInt64LE(p + 12)), p + 12]; }
    const W = t[256][2], H = t[257][2], rp = t[278][2], k = t[273][1], off = [], nb = [];
    for (let i = 0; i < k; i++) { off.push(Number(b.readBigUInt64LE(t[273][2] + i * 8))); nb.push(t[279][0] === 16 ? Number(b.readBigUInt64LE(t[279][2] + i * 8)) : b.readUInt32LE(t[279][2] + i * 4)); }
    const pas = b.readDoubleLE(t[33550][2]), x0 = b.readDoubleLE(t[33922][2] + 24), y0 = b.readDoubleLE(t[33922][2] + 32);
    const i0 = Math.floor((Math.min(...X) - B - x0) / pas), i1 = Math.ceil((Math.max(...X) + B - x0) / pas), j0 = Math.floor((y0 - Math.max(...Y) - B) / pas), j1 = Math.ceil((y0 - Math.min(...Y) + B) / pas);
    const s0 = Math.floor(j0 / rp), s1 = Math.min(k - 1, Math.floor(j1 / rp));
    T = { W, H, rp, off, nb, pas, x0, y0, i0: Math.max(0, i0), i1: Math.min(W, i1), j0: s0 * rp, j1: (s1 + 1) * rp, s0, s1 };
    T.w = T.i1 - T.i0; T.h = T.j1 - T.j0; T.fin = off[s1] + nb[s1];
    console.log(W, H, 'pas', pas, 'coin', x0, y0, 'fenêtre', T.i0, T.i1, T.j0, T.j1, 'à lire', (T.fin / 1e9).toFixed(2), 'Go sur', ((off[k - 1] + nb[k - 1]) / 1e9).toFixed(2), 'début', (off[s0] / 1e9).toFixed(2));
    if (plan) process.exit();
    // seulement les carrés de 256 m à moins de 900 m de la voie
    const C = new Map();
    for (let q = 0; q < X.length; q++) for (let a = -4; a <= 4; a++) for (let b2 = -4; b2 <= 4; b2++) { const i = Math.floor((X[q] - x0) / 256) + a, j = Math.floor((y0 - Y[q]) / 256) + b2; if (Math.hypot((i + 0.5) * 256 - X[q] + x0, (j + 0.5) * 256 - y0 + Y[q]) < 1000) C.set(i + j * 1000, 0); }
    [...C.keys()].sort((a, b2) => a - b2).forEach((k2, q) => C.set(k2, q));
    T.C = C;
    fs.writeFileSync(new URL('cadre.json', D), JSON.stringify({ x0, y0, pas, carres: [...C.keys()].sort((a, b2) => a - b2) })); // dans l'ordre d'écriture
    console.log(C.size, 'carrés');
    T.out = new Int16Array(C.size * 65536).fill(-32768); courant = s0;
    T.ligne = new Uint8Array(W * 4 * rp);
  };
  const bande = (s, b) => {
    T.ligne.fill(0);
    lzw(b, T.ligne);
    const v = new Float32Array(T.ligne.buffer);
    for (let j = 0; j < T.rp; j++) {
      const Y2 = s * T.rp + j, cj = Y2 >> 8;
      for (let ci = T.i0 >> 8; ci <= T.i1 >> 8; ci++) {
        const q = T.C.get(ci + cj * 1000);
        if (q === undefined) continue;
        for (let i = 0; i < 256; i++) { const h = v[j * T.W + ci * 256 + i]; if (h > -500 && h < 900) T.out[q * 65536 + (Y2 & 255) * 256 + i] = Math.round(h * 10); }
      }
    }
  };
  let reste = [];
  let resteDe = 0; // position du début de reste
  let taille = 0;
  inf.on('data', (d) => {
    if (fini) return;
    lu += d.length;
    reste.push(d); taille += d.length;
    if (!T) { if (taille < 400000) return; const b = Buffer.concat(reste); reste = [b]; entete(b); }
    while (courant <= T.s1 && resteDe + taille >= T.off[courant] + T.nb[courant]) {
      const b = reste.length > 1 ? Buffer.concat(reste) : reste[0], q = T.off[courant] - resteDe;
      bande(courant, b.subarray(q, q + T.nb[courant]));
      const fin = q + T.nb[courant];
      reste = [b.subarray(fin)]; resteDe += fin; taille = b.length - fin; courant++;
      if ((courant - T.s0) % 200 === 0) console.log(courant - T.s0, '/', T.s1 - T.s0 + 1, Math.round((Date.now() - t0) / 1000), 's');
    }
    // rien à garder avant la prochaine bande utile
    if (courant <= T.s1 && resteDe + taille < T.off[courant]) { resteDe += taille; reste = []; taille = 0; }
    if (courant > T.s1) { fini = true; fs.writeFileSync(new URL(quoi + '.bin', D), Buffer.from(T.out.buffer)); console.log('écrit', quoi, T.w, T.h, Math.round((Date.now() - t0) / 1000), 's'); process.exit(); }
  });
  fs.createReadStream(z, { start: debut, highWaterMark: 1 << 20 }).pipe(inf);
}
