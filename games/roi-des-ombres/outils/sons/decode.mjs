// Décode les enregistrements libres déjà présents dans le dépôt vers un dossier de travail (mono, 48 kHz, nombres bruts).
// node games/roi-des-ombres/outils/sons/decode.mjs   (depuis la racine du dépôt)
import { chromium } from 'playwright';
import fs from 'node:fs';
const DEST = '.snaps/sons-ombres/brut/';
const K = 'games/turbo-dino/assets/sons/';
const sources = fs.readdirSync(K + 'kenney').filter((f) => /^(impact|footstep|glass|click|select|switch|drop|pluck|tick|toggle|open|close|scratch|confirmation|bong|back|error|maximize|minimize)/.test(f)).map((f) => [f.replace('.ogg', ''), K + 'kenney/' + f]);
sources.push(['trex', K + 't-rex-calls.mp3'], ['dents', K + 'morsure-air.mp3'], ['tonnerres', 'games/petit-train/assets/sons.webm']);
const LIBRES = '.snaps/sons-ombres/libres/';
if (fs.existsSync(LIBRES)) for (const f of fs.readdirSync(LIBRES)) sources.push([f.replace('.mp3', ''), LIBRES + f]);
fs.mkdirSync(DEST, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage();
await p.route('http://x.test/**', (r) => { const u = decodeURIComponent(new URL(r.request().url()).pathname.slice(1)); return u ? r.fulfill({ path: u }) : r.fulfill({ contentType: 'text/html', body: '<p>' }); });
await p.goto('http://x.test/');
for (const [nom, f] of sources) {
  if (fs.existsSync(DEST + nom + '.f32')) continue;
  const b64 = await p.evaluate(async (u) => {
    const a = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await (await fetch(u)).arrayBuffer());
    const x = new Float32Array(a.length); for (let c = 0; c < a.numberOfChannels; c++) { const d = a.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] += d[i] / a.numberOfChannels; }
    const o = new Uint8Array(x.buffer); let s = ''; for (let i = 0; i < o.length; i += 8190) s += btoa(String.fromCharCode(...o.subarray(i, i + 8190))); return s;
  }, 'http://x.test/' + f);
  fs.writeFileSync(DEST + nom + '.f32', Buffer.from(b64, 'base64'));
}
await b.close();
console.log(sources.length + ' enregistrements décodés');
