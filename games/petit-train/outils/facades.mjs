// Matières des façades, toits et jardins : une bande de carreaux 512 × 512 (une couche de texture chacun).
//   node facades.mjs   (depuis outils/) : télécharge une fois dans brut/mat/ puis écrit ../assets/facades-couleur.webp et facades-relief.webp
// Sources : Poly Haven, CC0. La haie, l'uni, les rideaux et les intérieurs de magasins sont dessinés ici.
import fs from 'node:fs';
import sharp from 'sharp';
sharp.concurrency(2);
const T = 512;
// couleur moyenne visée (la photo garde son contraste), matières à aplanir (taches trop visibles en répétition)
const VISE = { rouge: [130, 82, 64], rose: [150, 104, 86], brune: [118, 84, 68], tuile: [176, 128, 106] }, DOUX = { brune: 0.55, rose: 0.8 }, PLAT = new Set(['bardage', 'beton']);
// [nom, modèle Poly Haven, teintable (ramené à un gris clair), luminosité]. L'ordre est celui de COUCHE dans facades.js
const L = [
  ['rouge', 'red_bricks_04', 0, 1.1], ['brune', 'brick_wall_001', 0, 1.25], ['claire', 'yellow_brick', 0, 1.12], ['rose', 'brick_wall_09', 0, 1],
  ['peinte', 'whitewashed_brick', 1], ['enduit', 'painted_plaster_wall', 1], ['pierre', 'white_plaster_02', 1], ['beton', 'concrete_wall_004', 1],
  ['tuile', 'roof_tiles', 0, 1], ['tuileVieille', 'roof_07', 0, 1.25], ['ardoise', 'roof_slates_03', 0, 1], ['toiture', 'tarred_gravel', 0, 1.15],
  ['planches', 'white_planks_clean', 1], ['bardage', 'factory_wall', 1], ['bois', 'brown_planks_03', 0, 1.1], ['paves', 'concrete_pavers_02', 1],
  ['terre', 'brown_mud_leaves_01', 0, 1], ['haie', null], ['uni', null], ['etal1', null], ['etal2', null], ['rideaux', null],
];
fs.mkdirSync('brut/mat', { recursive: true });
const UA = { headers: { 'User-Agent': 'atelier-jeux/1.0' } };
async function prendre(id, k) {
  const f = `brut/mat/${id}-${k}.jpg`;
  if (!fs.existsSync(f)) {
    const j = await (await fetch(`https://api.polyhaven.com/files/${id}`, UA)).json();
    const cle = { couleur: ['Diffuse', 'diffuse', 'diff'], normale: ['nor_gl'], rugueux: ['Rough'], ao: ['AO'] }[k].find((q) => j[q]);
    if (!cle) return null;
    const r = await fetch(j[cle]['1k'].jpg.url, UA);
    if (!r.ok) throw new Error(id + ' ' + r.status);
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    console.log('pris', f);
  }
  return f;
}
const brut = (f, c) => sharp(f).resize(T, T, { kernel: 'lanczos3' }).removeAlpha().toColourspace('srgb').raw().toBuffer().then((b) => (b.length === T * T * 3 ? b : Buffer.from(Array.from({ length: T * T * 3 }, (_, i) => b[Math.floor(i / 3) * (b.length / T / T)])))).then((b) => (c === undefined ? b : Buffer.from(b.filter((_, i) => i % 3 === c))));
let g = 11;
const rnd = () => { g = (g + 0x6d2b79f5) >>> 0; let t = g; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const entre = (a, b) => a + rnd() * (b - a);
const un = (l) => l[Math.floor(rnd() * l.length)];
const svg = (s) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}">${s}</svg>`);

// feuillage serré, raccordé sur les bords
function haie() {
  const c = ['<rect width="512" height="512" fill="#1b2a14"/>'], n = ['<rect width="512" height="512" fill="#8080d0"/>'];
  for (let i = 0; i < 5200; i++) {
    const x = entre(0, T), y = entre(0, T), a = entre(0, 360), l = entre(5, 11), t = i / 5200, v = t * entre(0.7, 1.15);
    const col = `rgb(${Math.round(38 + 62 * v)},${Math.round(58 + 84 * v)},${Math.round(24 + 30 * v)})`, nc = `rgb(${Math.round(entre(70, 185))},${Math.round(entre(90, 200))},215)`;
    for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) if (x + dx > -14 && x + dx < T + 14 && y + dy > -14 && y + dy < T + 14) { const e = `<ellipse cx="${(x + dx).toFixed(1)}" cy="${(y + dy).toFixed(1)}" rx="${l.toFixed(1)}" ry="${(l * 0.5).toFixed(1)}" transform="rotate(${a.toFixed(0)} ${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)})" fill="`; c.push(e + col + '"/>'); n.push(e + nc + '"/>'); }
  }
  return [svg(c.join('')), svg(n.join(''))];
}
// intérieurs vus par les vitrines : 4 cases de 256 px par couche (mur du fond, 4 m × 2,8 m)
const R = (x, y, w, h, f, r = 0) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${f}" rx="${r}"/>`;
const rayons = (bois, pas, objet) => { let s = ''; for (let y = 60; y < 235; y += pas) { for (let x = 10; x < 246;) x += objet(x, y + pas - 8, (q) => { s += q; }); s += R(6, y + pas - 8, 244, 5, bois); } return s; };
const ETALS = {
  pain: () => R(0, 0, 256, 256, '#e9d3ad') + R(0, 0, 256, 48, '#8a5a30') + rayons('#7a4c26', 38, (x, y, p) => { const w = entre(14, 30), h = entre(8, 15); p(R(x, y - h, w, h, un(['#c98a3f', '#b87428', '#dba758', '#a5601f']), 6)); return w + 4; }) + R(0, 205, 256, 51, '#5d3a1f') + R(0, 198, 256, 8, '#e8e2d4'),
  pharmacie: () => R(0, 0, 256, 256, '#f3f7f4') + R(0, 0, 256, 40, '#d9efe0') + rayons('#c7d2cb', 27, (x, y, p) => { const w = entre(6, 13), h = entre(11, 18); p(R(x, y - h, w, h, un(['#ffffff', '#e7eef6', '#3b8fcf', '#f29b38', '#d64c4c', '#4bb07a', '#f2e6a0', '#b7d7ee']))); return w + 2; }) + R(60, 190, 136, 66, '#ffffff') + R(60, 184, 136, 7, '#46a06c'),
  epicerie: () => R(0, 0, 256, 256, '#e9e7de') + R(0, 0, 256, 44, '#cfd6d2') + rayons('#8f979b', 32, (x, y, p) => { const w = entre(7, 16), h = entre(13, 22); p(R(x, y - h, w, h, un(['#c93a2c', '#e2b32c', '#2f7fb8', '#3b8e4e', '#f0efe9', '#e07b27', '#7b3f92', '#274b7a']), 2)); return w + 2; }),
  vetements: () => { let s = R(0, 0, 256, 256, '#ece6dc') + R(0, 0, 256, 44, '#fbf8f2') + R(8, 88, 240, 4, '#5a5a5c'); for (let x = 12; x < 238; x += entre(8, 14)) s += R(x, 92, entre(9, 15), entre(52, 92), un(['#2d3340', '#7d3440', '#d8c9b0', '#9fb3c4', '#4b5a45', '#e7e2da', '#c98f54', '#3c2b3a']), 3); for (const x of [52, 190]) s += `<circle cx="${x}" cy="120" r="10" fill="#e8d7c6"/>` + R(x - 17, 131, 34, 62, un(['#a53a3a', '#33506e', '#e3ded2']), 8) + R(x - 12, 190, 10, 56, '#2c2f36') + R(x + 2, 190, 10, 56, '#2c2f36'); return s; },
  coiffeur: () => { let s = R(0, 0, 256, 256, '#e3e1df') + R(0, 190, 256, 66, '#9b958e'); for (const x of [22, 104, 186]) s += R(x, 52, 50, 84, '#56616a', 4) + R(x + 4, 56, 42, 76, '#c9d8df', 3) + R(x - 4, 146, 58, 7, '#2b2b2d') + R(x + 10, 168, 30, 34, '#26272b', 6) + R(x + 21, 200, 8, 34, '#b9bcc0'); return s; },
  cafe: () => { let s = R(0, 0, 256, 256, '#4c3222') + R(0, 0, 256, 50, '#2e1f16') + rayons('#2a1b12', 44, (x, y, p) => { const w = entre(5, 8), h = entre(18, 28); if (y > 150) return 20; p(R(x, y - h, w, h, un(['#2f5a35', '#8a5a1e', '#d9d2b8', '#6d1f1f', '#b98a3a']), 2)); return w + 4; }) + R(0, 168, 256, 88, '#6d4426') + R(0, 160, 256, 10, '#c79a5c'); for (let i = 0; i < 5; i++) s += `<circle cx="${30 + i * 50}" cy="44" r="9" fill="#ffdf9a"/>`; return s; },
  fleurs: () => { let s = R(0, 0, 256, 256, '#dfe6d6'); for (let i = 0; i < 620; i++) s += `<circle cx="${entre(0, 256).toFixed(0)}" cy="${entre(70, 256).toFixed(0)}" r="${entre(3, 9).toFixed(1)}" fill="${un(['#2f5e2c', '#3f7a38', '#58913f', '#d9436a', '#f2c230', '#ffffff', '#e8722c', '#8a4bb0', '#e58fb0'])}"/>`; return s; },
  bureau: () => { let s = R(0, 0, 256, 256, '#eef0f1') + R(0, 186, 256, 70, '#8b9299') + R(20, 48, 90, 60, '#2f6fae') + R(128, 48, 108, 60, '#dfe6ea'); for (const x of [20, 100, 180]) s += R(x, 168, 60, 9, '#d8c8ae') + R(x + 18, 138, 26, 22, '#23272c', 2) + R(x + 5, 177, 5, 40, '#777'); return s; },
};
// voilages (moitié gauche) et tentures (moitié droite) : clair = tissu
const rideaux = () => { let s = R(0, 0, 512, 512, '#e8e6df'); for (let x = 0; x < 512; x += 4) { const v = Math.round(205 + 40 * Math.sin(x * 0.19) + entre(-8, 8)); s += R(x, 0, 4, 512, `rgb(${v},${v},${Math.round(v * 0.97)})`); } return svg(s); };

const couleur = [], relief = [];
for (const [nom, id, gris, lum = 1] of L) {
  let c, n, r, ao = null;
  if (id) {
    c = await brut(await prendre(id, 'couleur'));
    n = await brut(await prendre(id, 'normale'));
    r = await brut(await prendre(id, 'rugueux'), 0);
    const f = await prendre(id, 'ao');
    if (f) ao = await brut(f, 0);
  } else {
    let img, rel = null;
    if (nom === 'haie') [img, rel] = haie();
    else if (nom === 'etal1' || nom === 'etal2') { const k = (nom === 'etal1' ? ['pain', 'pharmacie', 'epicerie', 'vetements'] : ['coiffeur', 'cafe', 'fleurs', 'bureau']); img = svg(k.map((q, i) => `<g transform="translate(${(i % 2) * 256} ${(i >> 1) * 256})"><svg width="256" height="256">${ETALS[q]()}</svg></g>`).join('')); } else if (nom === 'rideaux') img = rideaux();
    else img = svg(R(0, 0, 512, 512, '#e6e6e6'));
    c = await brut(img);
    n = rel ? await brut(rel) : Buffer.alloc(T * T * 3, Buffer.from([128, 128, 255]));
    r = Buffer.alloc(T * T, nom === 'haie' ? 225 : 150);
  }
  let moy = [0, 0, 0];
  for (let i = 0; i < c.length; i++) moy[i % 3] += c[i] / (T * T);
  if (VISE[nom]) for (let i = 0; i < c.length; i++) c[i] = Math.max(0, Math.min(255, (c[i] * 0.55 + (((c[i - (i % 3)] + c[i - (i % 3) + 1] + c[i - (i % 3) + 2]) / (moy[0] + moy[1] + moy[2])) * moy[i % 3]) * 0.45) * (VISE[nom][i % 3] / moy[i % 3])));
  if (DOUX[nom]) for (let i = 0; i < c.length; i++) c[i] = c[i] * DOUX[nom] + VISE[nom][i % 3] * (1 - DOUX[nom]);
  if (PLAT.has(nom)) { const f = await brut(await sharp(c, { raw: { width: T, height: T, channels: 3 } }).greyscale().blur(40).png().toBuffer()), k = (moy[0] + moy[1] + moy[2]) / 3; for (let i = 0; i < T * T; i++) { let y = ((c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2]) / 3) * (k / Math.max(20, f[i * 3])); if (nom === 'bardage') y = y * 0.4 + k * 0.6; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = Math.min(255, y); } moy = [k, k, k]; }
  if (VISE[nom]) moy = VISE[nom];
  const m = (moy[0] + moy[1] + moy[2]) / 3, o = Buffer.alloc(c.length), q = Buffer.alloc(c.length);
  for (let i = 0; i < T * T; i++) {
    const a = ao ? 0.35 + (0.65 * ao[i]) / 255 : 1;
    const y = (c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2]) / 3;
    for (let k = 0; k < 3; k++) o[i * 3 + k] = Math.max(0, Math.min(255, (gris ? ((y * 0.7 + (c[i * 3 + k] * m) / moy[k] * 0.3) * 214) / m : c[i * 3 + k] * lum) * a));
    q[i * 3] = n[i * 3]; q[i * 3 + 1] = n[i * 3 + 1]; q[i * 3 + 2] = r[i];
  }
  couleur.push(o); relief.push(q);
  console.log(nom, moy.map(Math.round).join(' '));
}
for (const [nom, l, q] of [['couleur', couleur, 84], ['relief', relief, 80]]) {
  const i = await sharp(Buffer.concat(l), { raw: { width: T, height: T * L.length, channels: 3 } }).webp({ quality: q, smartSubsample: true, effort: 5 }).toFile(`../assets/facades-${nom}.webp`);
  console.log('ecrit', nom, i.size);
}
await sharp(Buffer.concat(couleur), { raw: { width: T, height: T * L.length, channels: 3 } }).resize(256).toFile('../../../.snaps/tex/bande.png');
