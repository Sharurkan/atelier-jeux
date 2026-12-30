// Opus dans un fichier Ogg, avec l'encodeur du navigateur (WebCodecs), puis relecture pour vérifier que rien n'a bougé.
import fs from 'node:fs';
import { chromium } from 'playwright';
const CRC = Array.from({ length: 256 }, (_, i) => { let c = i << 24; for (let k = 0; k < 8; k++) c = c & 0x80000000 ? (c << 1) ^ 0x04c11db7 : c << 1; return c >>> 0; });
const crc = (b) => { let c = 0; for (const x of b) c = ((c << 8) ^ CRC[((c >>> 24) ^ x) & 255]) >>> 0; return c; };
function page(paquets, pos, type, seq) {
  const seg = []; for (const p of paquets) { let l = p.length; while (l >= 255) { seg.push(255); l -= 255; } seg.push(l); }
  const h = Buffer.alloc(27 + seg.length); h.write('OggS', 0); h[5] = type; h.writeBigInt64LE(BigInt(pos), 6); h.writeUInt32LE(0x524f4921, 14); h.writeUInt32LE(seq, 18); h[26] = seg.length; Buffer.from(seg).copy(h, 27);
  const o = Buffer.concat([h, ...paquets]); o.writeUInt32LE(crc(o), 22); return o;
}
/** fichiers : nombres bruts, canal gauche puis droit. Rend un Ogg par fichier. */
export async function encode(fichiers, debit = 104000) {
  const b = await chromium.launch();
  const p = await b.newPage();
  let relu = null;
  await p.route('http://localhost/**', (r) => { const u = new URL(r.request().url()).pathname; return u === '/' ? r.fulfill({ contentType: 'text/html', body: '<p>' }) : r.fulfill({ body: u === '/ogg' ? relu : fs.readFileSync(fichiers[+u.slice(1)]), contentType: 'application/octet-stream' }); });
  await p.goto('http://localhost/');
  const rendus = []; let pire = -99;
  for (let k = 0; k < fichiers.length; k++) {
    const l = fs.statSync(fichiers[k]).size / 8;
    const { paquets, saut } = await p.evaluate(async ([k, debit]) => {
      const x = new Float32Array(await (await fetch('/' + k)).arrayBuffer()); const l = x.length / 2;
      const g = x.subarray(0, l); const d = x.subarray(l); window.g = g;
      const paquets = []; let saut = 312;
      const e = new AudioEncoder({ error: (z) => { throw z; }, output: (c, m) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); paquets.push(btoa(String.fromCharCode(...u))); const q = m?.decoderConfig?.description; if (q) saut = new DataView(q.buffer ?? q, q.byteOffset ?? 0).getUint16(10, true); } });
      e.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: debit });
      const N = 960;
      for (let i = 0; i < l + N; i += N) { const y = new Float32Array(2 * N); y.set(g.subarray(i, i + N), 0); y.set(d.subarray(i, i + N), N); const a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: N, numberOfChannels: 2, timestamp: (i / 48000) * 1e6, data: y }); e.encode(a); a.close(); }
      await e.flush(); e.close(); return { paquets, saut };
    }, [k, debit]);
    const tete = Buffer.alloc(19); tete.write('OpusHead', 0); tete[8] = 1; tete[9] = 2; tete.writeUInt16LE(saut, 10); tete.writeUInt32LE(48000, 12);
    const mots = Buffer.alloc(19); mots.write('OpusTags', 0); mots.writeUInt32LE(3, 8); mots.write('roi', 12);
    const o = [page([tete], 0, 2, 0), page([mots], 0, 0, 1)];
    const P = paquets.map((x) => Buffer.from(x, 'base64'));
    for (let i = 0; i < P.length; i += 40) { const fin = i + 40 >= P.length; o.push(page(P.slice(i, i + 40), fin ? l + saut : (i + 40) * 960, fin ? 4 : 0, o.length)); }
    relu = Buffer.concat(o); rendus.push(relu);
    const [erreur, longueur] = await p.evaluate(async () => {
      const a = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await (await fetch('/ogg?' + Math.random())).arrayBuffer()); const x = a.getChannelData(0);
      let e = 0; let q = 0; for (let i = 0; i < g.length; i++) { e += (g[i] - (x[i] || 0)) ** 2; q += g[i] ** 2; }
      return [10 * Math.log10(e / q), a.length - g.length];
    });
    pire = Math.max(pire, erreur);
    if (erreur > -8 || Math.abs(longueur) > 960) console.log(`relecture ${fichiers[k]} : erreur ${erreur.toFixed(0)} dB, longueur ${longueur}`);
  }
  await b.close();
  console.log(`relecture des ${fichiers.length} fichiers : pire erreur ${pire.toFixed(0)} dB`);
  return rendus;
}
