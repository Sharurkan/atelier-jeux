// Anime l'image d'un dieu sur ce PC, avec ComfyUI et Wan 2.2 (image vers vidéo). ComfyUI doit tourner sur http://127.0.0.1:8188.
// Depuis la racine : node games/roi-des-ombres/outils/mythes/anime.mjs <image.jpg> <dossier de sortie> "<mouvement, en anglais>" [graine] [images, 4n+1] [taille] [image de fin]
// Écrit les images 000.png, 001.png… et planche.png : toutes les images d'un coup d'œil.
import sharp from 'sharp'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { basename } from 'node:path';
const [, , image, dossier, mouvement, graine = '7', nb = '41', taille = '640', fin] = process.argv, U = 'http://127.0.0.1:8188', T = +taille;
const EVITE = '色调艳丽，过曝，静态，细节模糊不清，字幕，风格，作品，画作，画面，静止，整体发灰，最差质量，低质量，JPEG压缩残留，丑陋的，残缺的，多余的手指，画得不好的手部，画得不好的脸部，畸形的，毁容的，形态畸形的肢体，手指融合，静止不动的画面，杂乱的背景，三条腿，背景人很多，倒着走';
const depose = async (f) => { const envoi = new FormData(); envoi.append('image', new Blob([readFileSync(f)]), `dieu-${process.pid}-${basename(f)}`); envoi.append('overwrite', 'true'); return (await (await fetch(U + '/upload/image', { method: 'POST', body: envoi })).json()).name; };
const name = await depose(image), nomFin = fin && await depose(fin);
const n = (class_type, inputs) => ({ class_type, inputs }), F = 'wan2.2_i2v_', L = F + 'lightx2v_4steps_lora_v1_';
const passe = (model, latent, de, a, bruit) => n('KSamplerAdvanced', { model: [model, 0], add_noise: bruit ? 'enable' : 'disable', noise_seed: bruit ? +graine : 0, steps: 4, cfg: 1, sampler_name: 'euler', scheduler: 'simple', positive: ['i2v', 0], negative: ['i2v', 1], latent_image: latent, start_at_step: de, end_at_step: a, return_with_leftover_noise: bruit ? 'enable' : 'disable' });
const prompt = {
  haut: n('UNETLoader', { unet_name: F + 'high_noise_14B_fp8_scaled.safetensors', weight_dtype: 'default' }), bas: n('UNETLoader', { unet_name: F + 'low_noise_14B_fp8_scaled.safetensors', weight_dtype: 'default' }),
  hautL: n('LoraLoaderModelOnly', { model: ['haut', 0], lora_name: L + 'high_noise.safetensors', strength_model: 1 }), basL: n('LoraLoaderModelOnly', { model: ['bas', 0], lora_name: L + 'low_noise.safetensors', strength_model: 1 }),
  hautS: n('ModelSamplingSD3', { model: ['hautL', 0], shift: 5 }), basS: n('ModelSamplingSD3', { model: ['basL', 0], shift: 5 }),
  clip: n('CLIPLoader', { clip_name: 'umt5_xxl_fp8_e4m3fn_scaled.safetensors', type: 'wan' }), oui: n('CLIPTextEncode', { clip: ['clip', 0], text: mouvement }), non: n('CLIPTextEncode', { clip: ['clip', 0], text: EVITE }),
  vae: n('VAELoader', { vae_name: 'wan_2.1_vae.safetensors' }), img: n('LoadImage', { image: name }),
  ...(fin && { img2: n('LoadImage', { image: nomFin }) }),
  i2v: n(fin ? 'WanFirstLastFrameToVideo' : 'WanImageToVideo', { ...(fin && { end_image: ['img2', 0] }), positive: ['oui', 0], negative: ['non', 0], vae: ['vae', 0], start_image: ['img', 0], width: T, height: T, length: +nb, batch_size: 1 }),
  un: passe('hautS', ['i2v', 2], 0, 2, true), deux: passe('basS', ['un', 0], 2, 4, false),
  dec: n('VAEDecode', { samples: ['deux', 0], vae: ['vae', 0] }), fin: n('SaveImage', { images: ['dec', 0], filename_prefix: 'dieux/film' }),
};
const debut = Date.now(), r = await (await fetch(U + '/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt }) })).json();
if (!r.prompt_id) { console.error(JSON.stringify(r, null, 1)); process.exit(1); }
let h; for (;;) { await new Promise((ok) => setTimeout(ok, 2000)); h = (await (await fetch(`${U}/history/${r.prompt_id}`)).json())[r.prompt_id]; if (h?.status?.completed || h?.status?.status_str === 'error') break; }
if (h.status.status_str === 'error') { console.error(JSON.stringify(h.status.messages.at(-1), null, 1).slice(0, 3000)); process.exit(1); }
mkdirSync(dossier, { recursive: true }); const I = [];
for (const [i, f] of h.outputs.fin.images.entries()) { const b = Buffer.from(await (await fetch(`${U}/view?${new URLSearchParams(f)}`)).arrayBuffer()); writeFileSync(`${dossier}/${String(i).padStart(3, '0')}.png`, b); I.push(b); }
const col = 7, C = 270; await sharp({ create: { width: col * C, height: Math.ceil(I.length / col) * C, channels: 3, background: '#000' } }).composite(await Promise.all(I.map(async (b, i) => ({ input: await sharp(b).resize(C, C).toBuffer(), left: (i % col) * C, top: Math.floor(i / col) * C })))).png().toFile(`${dossier}/planche.png`);
console.log(I.length, 'images en', Math.round((Date.now() - debut) / 1000), 's');
