// Joue de vraies parties sans écran, note chaque son demandé par le jeu, puis mélange le tout comme le jeu le ferait : on mesure ce qu'on entend vraiment.
// Depuis la racine : node games/roi-des-ombres/outils/sons/partie.mjs [scène,scène]
// Avec .snaps/avant (une copie de l'ancienne version), fait aussi le mélange d'avant, avec la même graine donc les mêmes coups.
import fs from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { ressenti } from './bibli.mjs';
import { encode } from './encode.mjs';
const S = 22; // secondes par scène
const SCENES = {
  combat: 'portail=13&equipe=croc:12,loup:9,tisseuse:8',
  gardien: 'portail=30&niv=40&equipe=croc:27,colosse:22,rouge:20,loup:18',
  siege: 'portail=31&niv=90&siege=2&charge=1&equipe=croc:40,colosse:40,rouge:40,loup:35,seigneur:40,reine:38',
  dieux: 'portail=710&meilleur=710&niv=300&equipe=seraphin:300,sylve:300,abysse:300,brasier:300,faucheuse:300,aurore:300',
  dieu: 'portail=400&meilleur=400&niv=300&equipe=seraphin:300,croc:27',
  duel: 'portail=31&duel=neant&rang=2',
  rapide: 'portail=5&explore=24&niv=12&equipe=croc:12,loup:9',
};
const choix = process.argv[2]?.split(',') ?? Object.keys(SCENES);
const D = '.snaps/sons-ombres/parties/'; fs.mkdirSync(D, { recursive: true });
const TEMOIN = `export const sfx={},appels=globalThis.__appels=[];export function tone(o={}){appels.push([globalThis.__game?.frame/60,o]);}
const q=(...l)=>()=>l.forEach(tone);Object.assign(sfx,{jump:q({freq:280,to:640,dur:.14,vol:.18}),coin:q({freq:988,dur:.07,vol:.14,vary:.02},{freq:1319,dur:.16,vol:.14,vary:.02,delay:.07}),hit:q({noise:true,freq:2400,to:200,dur:.16,vol:.4}),explode:q({noise:true,freq:1400,to:50,dur:.6,vol:.5}),click:q({type:'sine',freq:700,dur:.04,vol:.2}),select:q({freq:520,to:780,dur:.08,vol:.15}),powerup:q({type:'triangle',freq:300,to:1400,dur:.35,vol:.25}),lose:q({type:'sawtooth',freq:420,to:70,dur:.7,vol:.2})});
export const setMuted=()=>{},toggleMute=()=>{},isMuted=()=>false;`;
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const mesures = []; const aEncoder = [];
for (const cote of ['apres', ...(fs.existsSync('.snaps/avant') ? ['avant'] : [])]) {
  const racine = cote === 'avant' ? process.cwd().replaceAll('\\', '/') + '/.snaps/avant' : process.cwd();
  const v = await createServer({ root: racine, configFile: false, resolve: { alias: { '@kit': racine + '/kit' } }, logLevel: 'error', server: { port: cote === 'avant' ? 5298 : 5297, hmr: false, watch: null } });
  await v.listen();
  for (const nom of choix) {
    if (cote === 'avant' && fs.existsSync(`${D}${nom}-avant.ogg`)) continue; // l'ancienne version ne change plus
    const p = await b.newPage({ viewport: { width: 540, height: 960 } });
    const erreurs = []; p.on('pageerror', (e) => erreurs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !m.location()?.url?.endsWith('favicon.ico')) erreurs.push(m.text()); });
    if (cote === 'avant') await p.route('**/kit/audio.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: TEMOIN }));
    await p.goto(`${v.resolvedUrls.local[0]}games/roi-des-ombres/?test&seed=1&${SCENES[nom]}`);
    await p.waitForFunction(() => window.__game?.ready, null, { timeout: 60000 });
    const l = [];
    for (let i = 0; i < S; i++) {
      const n = await p.evaluate(({ i, cote }) => { const g = window.__game; g.step(30); if (i % 4 === 3) g.tap('action2'); g.step(30); const q = g.state(); if (q.choix && q.boutons.leve) { const c = document.querySelector('canvas'); const z = c.getBoundingClientRect(); const o = { bubbles: true, pointerId: 1, button: 0, buttons: 1, clientX: z.x + (q.boutons.leve[0] * z.width) / 540, clientY: z.y + (q.boutons.leve[1] * z.height) / 960 }; c.dispatchEvent(new PointerEvent('pointerdown', o)); g.step(2); c.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0 })); g.step(2); } return cote === 'avant' ? globalThis.__appels.splice(0) : g.state().sons; }, { i, cote });
      for (const x of n) if (cote === 'avant' || !l.some((y) => y[0] === x[0] && y[2] === x[2] && y[1] === x[1])) l.push(x);
    }
    await p.screenshot({ path: `${D}${nom}-${cote}.png` });
    await p.close();
    if (erreurs.length) console.log(`ERREURS ${nom} ${cote} :`, erreurs.slice(0, 5));
    // mélange
    const m = await b.newPage();
    await m.route('http://localhost:1/**', (r) => (r.request().url().endsWith('bin') ? r.fulfill({ path: 'games/roi-des-ombres/assets/sons.bin' }) : r.fulfill({ contentType: 'text/html', body: '<p>' })));
    await m.goto('http://localhost:1/');
    const o = await m.evaluate(async ({ l, cote, S, table }) => {
      const c = new OfflineAudioContext(2, (S + 1) * 48000, 48000);
      if (cote === 'avant') {
        const g0 = c.createGain(); g0.gain.value = 0.5; g0.connect(c.destination);
        const nb = c.createBuffer(1, 48000, 48000); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        for (const [t0, { type = 'square', freq = 440, to = freq, dur = 0.15, vol = 0.3, attack = 0.005, vary = 0.05, noise, delay = 0 }] of l) {
          const t = Math.max(0, t0 + delay); const k = 1 + (Math.random() * 2 - 1) * vary; const g = c.createGain();
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          let s; if (noise) { s = c.createBufferSource(); s.buffer = nb; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq * k, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, to * k), t + dur); s.connect(f).connect(g); } else { s = c.createOscillator(); s.type = type; s.frequency.setValueAtTime(freq * k, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, to * k), t + dur); s.connect(g); }
          g.connect(g0); s.start(t); s.stop(t + dur + 0.05);
        }
      } else { // même chaîne que sons.js
        const oct = await (await fetch('/bin')).arrayBuffer(); const petits = c.createGain(); const sortie = c.createGain(); sortie.gain.value = 0.95;
        const z = c.createDynamicsCompressor(); z.threshold.value = -16; z.knee.value = 10; z.ratio.value = 5; z.attack.value = 0.004; z.release.value = 0.16;
        petits.connect(sortie); const fin = c.createGain(); fin.gain.value = 0.5; sortie.connect(z).connect(fin).connect(c.destination); const buf = {};
        for (const [nom, v, t0, vol, h, delai] of l) {
          const q = table[nom]; const [de, n] = q.v[v]; const b = (buf[nom + v] ??= await c.decodeAudioData(oct.slice(de, de + n)));
          const t = Math.max(0, t0 + delai); const s = c.createBufferSource(); const g = c.createGain(); s.buffer = b; s.playbackRate.value = h * (q.v.length > 1 ? 0.96 + Math.random() * 0.08 : 1); g.gain.value = vol; s.connect(g).connect(q.g ? sortie : petits);
          if (q.g) { const p = petits.gain; p.setTargetAtTime(0.5, t, 0.02); p.setTargetAtTime(1, t + 0.45, 0.25); }
          s.start(t);
        }
      }
      const r = await c.startRendering(); let s = '';
      for (const k of [0, 1]) { const u = new Uint8Array(r.getChannelData(k).buffer); for (let i = 0; i < u.length; i += 8190) s += btoa(String.fromCharCode(...u.subarray(i, i + 8190))) + '|'; }
      return s;
    }, { l, cote, S, table: JSON.parse(fs.readFileSync('games/roi-des-ombres/assets/sons.json')) });
    await m.close();
    const brut = Buffer.concat(o.split('|').filter(Boolean).map((x) => Buffer.from(x, 'base64')));
    const f = `${D}${nom}-${cote}`; fs.writeFileSync(f + '.f32', brut); aEncoder.push(f);
    const x = new Float32Array(brut.buffer.slice(brut.byteOffset, brut.byteOffset + brut.length)); const n = x.length / 2; const s = { g: x.slice(0, n), d: x.slice(n) };
    const tr = []; for (let i = 0; i + 48000 <= n; i += 24000) tr.push(ressenti({ g: s.g.slice(i, i + 48000), d: s.d.slice(i, i + 48000) }, 0.4)); tr.sort((a, z) => a - z);
    let pic = 0; for (const y of x) pic = Math.max(pic, Math.abs(y));
    const par = {}; if (cote === 'apres') for (const [k] of l) par[k] = (par[k] ?? 0) + 1;
    mesures.push({ nom, cote, nb: l.length, median: +tr[tr.length >> 1].toFixed(1), fort: +tr[tr.length - 1].toFixed(1), crete: +(20 * Math.log10(pic + 1e-9)).toFixed(1), erreurs });
    console.log(`${nom} ${cote} : ${(l.length / S).toFixed(1)} sons/s, volume médian ${mesures.at(-1).median} dB, au plus fort ${mesures.at(-1).fort} dB, crête ${mesures.at(-1).crete} dB${cote === 'apres' ? '\n   ' + Object.entries(par).sort((a, z) => z[1] - a[1]).map(([k, q]) => `${k} ${q}`).join(', ') : ''}`);
  }
  await v.close();
}
await b.close();
const ogg = await encode(aEncoder.map((f) => f + '.f32'), 96000); aEncoder.forEach((f, i) => fs.writeFileSync(f + '.ogg', ogg[i]));

process.exit(0);
