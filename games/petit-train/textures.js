// Textures procédurales (canvas) : aucune image téléchargée.
// Tout est généré une fois au chargement, avec un aléatoire local à graine fixe (rendu identique à chaque partie).
import { THREE } from '@kit/three.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c, { repeat = true, srgb = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  return t;
}

// Ballast : cailloux gris anguleux
export function ballastTexture() {
  const [c, g] = canvas(256, 256);
  const r = seeded(11);
  g.fillStyle = '#6f6a63';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const x = r() * 256;
    const y = r() * 256;
    const s = 2 + r() * 5;
    const l = 70 + r() * 90;
    g.fillStyle = `rgb(${l},${l - 4 + r() * 6},${l - 10 + r() * 8})`;
    g.beginPath();
    g.moveTo(x, y - s);
    g.lineTo(x + s, y - s * 0.2);
    g.lineTo(x + s * 0.4, y + s);
    g.lineTo(x - s, y + s * 0.3);
    g.closePath();
    g.fill();
  }
  // traces de rouille au milieu (freinage, poussière de rail)
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.3, 'rgba(90,55,30,0.18)');
  grad.addColorStop(0.7, 'rgba(90,55,30,0.18)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return toTexture(c);
}

// Herbe / talus
export function grassTexture() {
  const [c, g] = canvas(256, 256);
  const r = seeded(23);
  g.fillStyle = '#4c6e2f';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const x = r() * 256;
    const y = r() * 256;
    const v = r();
    g.fillStyle = v < 0.5 ? `rgba(40,70,25,${0.25 + r() * 0.3})` : v < 0.9 ? `rgba(95,135,55,${0.2 + r() * 0.3})` : `rgba(110,120,60,0.25)`;
    g.fillRect(x, y, 1 + r() * 2, 2 + r() * 4);
  }
  return toTexture(c);
}

// Béton (quais, traverses)
export function concreteTexture(base = '#9c9a94', seed = 37) {
  const [c, g] = canvas(256, 256);
  const r = seeded(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const l = r() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${l},${l},${l},${r() * 0.07})`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3);
  }
  // dalles
  g.strokeStyle = 'rgba(0,0,0,0.18)';
  g.lineWidth = 2;
  for (let y = 0; y <= 256; y += 64) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
  }
  return toTexture(c);
}

// Bord de quai : bande blanche + bande jaune de sécurité à picots
export function platformEdgeTexture() {
  const [c, g] = canvas(64, 256);
  g.fillStyle = '#a6a39b';
  g.fillRect(0, 0, 64, 256);
  g.fillStyle = '#e9e6dc';
  g.fillRect(0, 0, 10, 256);
  g.fillStyle = '#e1b62a';
  g.fillRect(22, 0, 14, 256);
  g.fillStyle = 'rgba(0,0,0,0.15)';
  for (let y = 4; y < 256; y += 8) for (let x = 24; x < 36; x += 6) g.fillRect(x, y, 2, 2);
  return toTexture(c);
}

// Saleté / poussière du pare-brise (alpha)
export function dirtTexture() {
  const [c, g] = canvas(512, 256);
  const r = seeded(51);
  g.clearRect(0, 0, 512, 256);
  // voile sur les bords et en bas
  const grad = g.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, 'rgba(120,110,95,0.35)');
  grad.addColorStop(0.25, 'rgba(120,110,95,0.08)');
  grad.addColorStop(1, 'rgba(120,110,95,0.12)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  // moucherons et points
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(60,55,45,${0.08 + r() * 0.22})`;
    const s = r() < 0.95 ? 0.35 + r() * 0.6 : 1 + r() * 1.2;
    g.beginPath();
    g.arc(r() * 512, r() * 256, s, 0, Math.PI * 2);
    g.fill();
  }
  // traces d'essuie-glace (arcs propres plus clairs)
  g.globalCompositeOperation = 'destination-out';
  for (const cx of [170, 342]) {
    g.lineWidth = 120;
    g.strokeStyle = 'rgba(0,0,0,0.55)';
    g.beginPath();
    g.arc(cx, 262, 150, Math.PI * 1.08, Math.PI * 1.92);
    g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  return toTexture(c, { repeat: false });
}

// Cadran à aiguille : graduations de min à max sur 270°
export function dialTexture({ max, step, major, label, unit, red = null }) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#0d0f12';
  g.beginPath();
  g.arc(128, 128, 126, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#6b7077';
  g.lineWidth = 4;
  g.stroke();
  const a0 = Math.PI * 0.75;
  const span = Math.PI * 1.5;
  if (red) {
    g.strokeStyle = '#c62828';
    g.lineWidth = 8;
    g.beginPath();
    g.arc(128, 128, 104, a0 + (red / max) * span, a0 + span);
    g.stroke();
  }
  g.fillStyle = '#e8e8e8';
  g.strokeStyle = '#e8e8e8';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let v = 0; v <= max + 1e-6; v += step) {
    const a = a0 + (v / max) * span;
    const big = Math.abs(v / major - Math.round(v / major)) < 1e-6;
    const r1 = big ? 92 : 100;
    g.lineWidth = big ? 4 : 2;
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    g.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
    g.stroke();
    if (big) {
      g.font = 'bold 20px Arial, sans-serif';
      g.fillText(String(Math.round(v * 10) / 10), 128 + Math.cos(a) * 74, 128 + Math.sin(a) * 74);
    }
  }
  g.font = '16px Arial, sans-serif';
  g.fillStyle = '#9aa0a6';
  g.fillText(label, 128, 178);
  if (unit) g.fillText(unit, 128, 198);
  return toTexture(c, { repeat: false });
}

// Panneau de vitesse (plaque blanche, chiffres noirs, cadre noir)
const speedCache = new Map();
export function speedSignTexture(kmh) {
  if (speedCache.has(kmh)) return speedCache.get(kmh);
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#111';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#f2f2ee';
  g.fillRect(8, 8, 112, 112);
  g.fillStyle = '#111';
  g.font = 'bold 64px Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(kmh / 10), 64, 68);
  const t = toTexture(c, { repeat: false });
  speedCache.set(kmh, t);
  return t;
}

// Plaque générique (nom de gare, repère d'arrêt...)
export function plateTexture(text, { w = 512, h = 128, bg = '#1d3a6e', fg = '#ffffff', font = 'bold 64px Arial, sans-serif', border = null } = {}) {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  if (border) {
    g.strokeStyle = border;
    g.lineWidth = h * 0.08;
    g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
  }
  g.fillStyle = fg;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 4);
  return { tex: toTexture(c, { repeat: false }), canvas: c, ctx: g };
}

// Cadran d'horloge de quai
export function clockFaceTexture() {
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#f4f4f0';
  g.beginPath();
  g.arc(64, 64, 62, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#111';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.save();
    g.translate(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50);
    g.rotate(a);
    g.fillRect(-2, -6, 4, 12);
    g.restore();
  }
  return toTexture(c, { repeat: false });
}

// Façade de brique (maisons belges)
export function brickTexture(base = '#8a4a36') {
  const [c, g] = canvas(128, 128);
  const r = seeded(77);
  g.fillStyle = '#b8ab98';
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    const off = (y / 8) % 2 ? 8 : 0;
    for (let x = -16; x < 128; x += 16) {
      const k = 0.85 + r() * 0.3;
      const col = new THREE.Color(base).multiplyScalar(k);
      g.fillStyle = `#${col.getHexString()}`;
      g.fillRect(x + off + 1, y + 1, 14, 6);
    }
  }
  return toTexture(c);
}

// Textures PBR photo (Poly Haven, CC0) : couleur + normale + ARM (R = occlusion, G = rugosité, B = métal)
const loader = new THREE.TextureLoader();
const asset = (f) => new URL(`./assets/${f}`, import.meta.url).href;
export function pbrMaterial(name, { repeat = [1, 1], color = '#ffffff', normalScale = 1, metal = false, ...opts } = {}) {
  const load = (kind, srgb) => {
    const t = loader.load(asset(`${name}-${kind}.webp`));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const arm = load('arm', false);
  return new THREE.MeshStandardMaterial({
    color,
    map: load('couleur', true),
    normalMap: load('normale', false),
    normalScale: new THREE.Vector2(normalScale, normalScale),
    roughnessMap: arm,
    metalnessMap: metal ? arm : null,
    metalness: metal ? 1 : 0,
    aoMap: arm,
    ...opts,
  });
}

// Reflet du pupitre et du ciel dans le pare-brise (calque additif très léger)
export function reflectionTexture() {
  const [c, g] = canvas(512, 256);
  g.clearRect(0, 0, 512, 256);
  // bas de la vitre : reflet sombre/clair du pupitre (formes floues)
  const grad = g.createLinearGradient(0, 256, 0, 120);
  grad.addColorStop(0, 'rgba(150,160,170,0.55)');
  grad.addColorStop(1, 'rgba(150,160,170,0)');
  g.fillStyle = grad;
  g.fillRect(0, 120, 512, 136);
  g.filter = 'blur(6px)';
  g.fillStyle = 'rgba(210,215,220,0.5)';
  for (const [x, w] of [[90, 60], [190, 46], [300, 120]]) g.fillRect(x, 200, w, 34);
  g.beginPath();
  g.arc(250, 214, 26, 0, Math.PI * 2);
  g.fill();
  g.filter = 'none';
  // reflets obliques (lumière du ciel sur la vitre)
  for (const [x, w, a] of [[60, 70, 0.22], [150, 22, 0.15], [380, 90, 0.18], [470, 18, 0.12]]) {
    const s = g.createLinearGradient(x, 0, x + w, 0);
    s.addColorStop(0, 'rgba(255,255,255,0)');
    s.addColorStop(0.5, `rgba(255,255,255,${a})`);
    s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + w, 0);
    g.lineTo(x + w - 90, 256);
    g.lineTo(x - 90, 256);
    g.closePath();
    g.fill();
  }
  return toTexture(c, { repeat: false });
}

// Route : enrobé gris avec lignes blanches de rive
export function asphaltTexture() {
  const [c, g] = canvas(128, 256);
  const r = seeded(91);
  g.fillStyle = '#4a4b4d';
  g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 2500; i++) {
    const v = 55 + r() * 40;
    g.fillStyle = `rgb(${v},${v},${v + 2})`;
    g.fillRect(r() * 128, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
  g.fillStyle = '#d8d8d2';
  g.fillRect(6, 0, 4, 256);
  g.fillRect(118, 0, 4, 256);
  for (let y = 0; y < 256; y += 64) g.fillRect(62, y, 4, 32);
  return toTexture(c);
}

// Façades : fenêtres (2 étages) et porte, sur fond transparent
export function facadeTexture() {
  const [c, g] = canvas(256, 256);
  g.clearRect(0, 0, 256, 256);
  const win = (x, y, w, h) => {
    g.fillStyle = '#e9e6dc';
    g.fillRect(x - 3, y - 3, w + 6, h + 6);
    const gr = g.createLinearGradient(x, y, x + w, y + h);
    gr.addColorStop(0, '#3d4f5e');
    gr.addColorStop(0.6, '#24303a');
    gr.addColorStop(1, '#55697a');
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    g.fillStyle = '#e9e6dc';
    g.fillRect(x + w / 2 - 1.5, y, 3, h);
    g.fillRect(x, y + h * 0.35, w, 3);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(x - 4, y + h + 3, w + 8, 4); // appui
  };
  // étage
  for (const x of [28, 108, 188]) win(x, 52, 40, 52);
  // rez : fenêtres + porte
  win(28, 150, 40, 56);
  win(188, 150, 40, 56);
  g.fillStyle = '#5a3a26';
  g.fillRect(112, 146, 32, 110);
  g.fillStyle = '#e9e6dc';
  g.fillRect(108, 142, 40, 4);
  return toTexture(c, { repeat: false });
}

// Lisse de barrière : bandes rouges et blanches
export function barrierTexture() {
  const [c, g] = canvas(256, 16);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#f3f3f0' : '#d42a22';
    g.fillRect(i * 32, 0, 32, 16);
  }
  return toTexture(c, { repeat: false });
}
