// Monte assets/sons.webm (un seul fichier opus) + assets/sons.json à partir des enregistrements libres (voir CREDITS.txt).
// node games/petit-train/outils/sons.mjs <dossier des .ogg> ; tourne en temps réel (environ 2 min)
import { chromium } from 'playwright';
import fs from 'node:fs';
const src = process.argv[2];
const dest = new URL('../assets/', import.meta.url);
// nom, fichier, début (s), durée, boucle ?, niveau visé (dB RMS), passe-haut, passe-bas
const CLIPS = [
  ['roulement', 's_323239', 205, 14, true, -18, 35, 9000],
  ['roulementLent', 's_323239', 598, 10, true, -20, 35, 8000],
  ['rails', '_.ogg', 60, 12, true, -19, 60, 9000],
  ['compresseur', 'WWS_Air', 20, 6, true, -20, 60, 5000],
  ['pluie', 'Rain_1_', 8, 12, true, -22, 250, 14000],
  ['gare', 'WWS_TheStation', 22, 14, true, -22, 90, 9000],
  ['tonnerre1', 'Rhumphries', 3.2, 9, false, -17, 25, 12000],
  ['tonnerre2', 'Rhumphries', 43.2, 10, false, -17, 25, 12000],
  ['tonnerre3', 'Rhumphries', 152.5, 11, false, -18, 25, 12000],
  ['porteOuvre', 'Tram_doors', 0.2, 2.2, false, -20, 80, 12000],
  ['porteFerme', 'Tram_doors', 9.5, 2.4, false, -19, 80, 12000],
];
const files = fs.readdirSync(src);
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage();
await p.route('**/son/*', (r) => r.fulfill({ path: src + '/' + decodeURIComponent(r.request().url().split('/').pop()) }));
await p.route('http://x.test/', (r) => r.fulfill({ contentType: 'text/html', body: '<p>' }));
await p.goto('http://x.test/');
const out = await p.evaluate(async (CLIPS) => {
  const R = 48000, MARGE = 0.35;
  const cache = {}, morceaux = [], table = {};
  let t = 0.3;
  for (const [nom, f, d0, dur, boucle, db, ph, pb] of CLIPS) {
    cache[f] ||= await new OfflineAudioContext(1, 1, R).decodeAudioData(await (await fetch('/son/' + encodeURIComponent(f))).arrayBuffer());
    const fondu = boucle ? 1.2 : 0;
    const c = new OfflineAudioContext(1, Math.ceil((dur + fondu) * R), R);
    const s = c.createBufferSource(); s.buffer = cache[f];
    const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = ph;
    const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = pb;
    s.connect(h).connect(l).connect(c.destination); s.start(0, d0);
    const x = (await c.startRendering()).getChannelData(0);
    const n = Math.round(dur * R), y = new Float32Array(n);
    y.set(x.subarray(0, n));
    if (boucle) for (let i = 0, m = Math.round(fondu * R); i < m; i++) { const k = i / m; y[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k); }
    else for (let i = 0, m = Math.round(0.8 * R); i < m; i++) { y[n - 1 - i] *= i / m; if (i < 500) y[i] *= i / 500; }
    let e = 0, pic = 0; for (const v of y) { e += v * v; pic = Math.max(pic, Math.abs(v)); }
    const g = Math.min(10 ** (db / 20) / Math.sqrt(e / n), 0.95 / pic);
    for (let i = 0; i < n; i++) y[i] *= g;
    const m = boucle ? Math.round(MARGE * R) : 0;
    const z = new Float32Array(n + 2 * m);
    z.set(y.subarray(n - m), 0); z.set(y, m); z.set(y.subarray(0, m), n + m);
    if (!boucle) z.set(y);
    morceaux.push([t, z]);
    table[nom] = { t: +(t + (boucle ? MARGE / 2 : -0.05)).toFixed(3), d: dur, boucle };
    t += z.length / R + 0.25;
  }
  const a = new AudioContext({ sampleRate: R });
  const buf = a.createBuffer(1, Math.ceil(t * R), R);
  for (const [d, z] of morceaux) buf.copyToChannel(z, 0, Math.round(d * R));
  const dst = a.createMediaStreamDestination(); dst.channelCount = 1;
  const s = a.createBufferSource(); s.buffer = buf; s.connect(dst);
  const rec = new MediaRecorder(dst.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 56000 });
  const parts = []; rec.ondataavailable = (e) => parts.push(e.data);
  const fini = new Promise((r) => { rec.onstop = r; });
  rec.start(); s.start(); s.onended = () => rec.stop();
  await fini;
  const o = new Uint8Array(await new Blob(parts).arrayBuffer());
  // contrôle : décalage entre l'original et le fichier relu (démarrage de l'enregistreur), niveau par clip
  const relu = await a.decodeAudioData(o.slice().buffer);
  const q = relu.getChannelData(0), w = buf.getChannelData(0);
  const env = (v, i) => { let e = 0; for (let k = 0; k < 480; k++) e += Math.abs(v[i * 480 + k] || 0); return e; };
  const A = [], B = []; for (let i = 0; i < t * 100 - 1; i++) { A.push(env(w, i)); B.push(env(q, i)); }
  let best = 0, bs = -1; for (let d = -60; d <= 60; d++) { let c = 0; for (let i = 60; i < A.length - 60; i++) c += A[i] * B[i + d]; if (c > bs) { bs = c; best = d; } }
  for (const k of Object.values(table)) k.t = +(k.t + best / 100).toFixed(3);
  const niv = Object.entries(table).map(([k, c]) => { let e = 0; const i0 = Math.round(c.t * R), n = Math.round(c.d * R); for (let i = i0; i < i0 + n; i++) e += q[i] ** 2; const bord = Math.abs(q[i0] - q[i0 + n]); return `${k} ${(10 * Math.log10(e / n)).toFixed(1)} dB, raccord ${bord.toFixed(3)}`; });
  let s2 = ''; for (let i = 0; i < o.length; i += 8192) s2 += String.fromCharCode(...o.subarray(i, i + 8192));
  return { b64: btoa(s2), table, niv, decal: best * 10, duree: t };
}, CLIPS.map((c) => [c[0], files.find((f) => f.startsWith(c[1])), ...c.slice(2)]));
await b.close();
const o = Buffer.from(out.b64, 'base64');
fs.writeFileSync(new URL('sons.webm', dest), o);
fs.writeFileSync(new URL('sons.json', dest), JSON.stringify(out.table));
console.log((o.length / 1024).toFixed(0) + ' ko,', out.duree.toFixed(0) + ' s, décalage', out.decal, 'ms');
console.log(out.niv.join('\n'));
