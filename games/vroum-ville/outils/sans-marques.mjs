// Efface les marques peintes dans les textures de la F1 et de la supercar (noms de sponsors, écussons).
// Usage : node games/vroum-ville/outils/sans-marques.mjs   (réécrit assets/f1.glb et assets/supercar.glb)
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const D = new URL('../assets/', import.meta.url), J = '#ffee0a', N = '#000';
// retouches dessinées sur une grille de 900 x 900 ; miroir haut / bas pour la livrée de la F1
const r = (c, x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`, p = (c, s) => `<polygon points="${s}" fill="${c}"/>`;
const demi = r(N, 475, 50, 112, 28) + r(N, 476, 134, 118, 72) + p(N, '596,158 640,165 708,188 708,214 596,192') + r(N, 325, 108, 40, 26) + r(N, 283, 128, 34, 22) + r(N, 292, 168, 50, 38) + r(N, 288, 230, 38, 18) + r(N, 232, 266, 88, 28)
  + r(N, 222, 155, 26, 48) + r(N, 28, 158, 26, 48) + r(N, 522, 284, 106, 76) + r(N, 788, 289, 50, 18) + r(N, 850, 262, 38, 48) + r(N, 850, 314, 32, 48) + p(N, '283,366 412,316 420,346 292,390') + r(N, 846, 38, 34, 110) + r(N, 280, 0, 115, 14)
  + r(N, 616, 254, 146, 42) + p(J, '612,264 764,274 764,290 612,282') + r(J, 636, 30, 30, 95) + r(J, 408, 400, 30, 22) + r(N, 680, 196, 22, 30);
const livree = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900">${r(J, 13, 55, 211, 59)}${r(J, 26, 424, 186, 52)}${r(J, 216, 430, 142, 40)}${r(N, 806, 428, 26, 44)}${demi}<g transform="translate(0 900) scale(1 -1)">${demi}</g></svg>`;
const pneu = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900"><circle cx="450" cy="449" r="328" fill="none" stroke="#1b1b1b" stroke-width="136"/><circle cx="450" cy="449" r="376" fill="none" stroke="#b9b9b2" stroke-width="20"/></svg>`;
const supercar = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900">${r('#ffbf00', 206, 840, 22, 30)}</svg>`;
for (const [f, retouches] of [['f1', { Material__1: livree, Explorer_Default: pneu }], ['supercar', { Lamborginhi_base_phong: supercar }]]) {
  const u = new URL(f + '.glb', D), doc = await io.readBinary(await (await import('node:fs/promises')).readFile(u));
  for (const m of doc.getRoot().listMaterials()) {
    const svg = retouches[m.getName()], t = m.getBaseColorTexture(); if (!svg || !t) continue;
    const { width, height } = await sharp(t.getImage()).metadata();
    t.setImage(new Uint8Array(await sharp(t.getImage()).composite([{ input: await sharp(Buffer.from(svg)).resize(width, height).png().toBuffer() }]).webp({ quality: 88 }).toBuffer())).setMimeType('image/webp');
  }
  await (await import('node:fs/promises')).writeFile(u, await io.writeBinary(doc)); console.log(f, 'nettoyé');
}
