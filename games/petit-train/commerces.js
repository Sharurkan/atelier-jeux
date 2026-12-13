// Vitrines et enseignes des commerces : nom réel (OpenStreetMap) écrit en lettres génériques, couleurs proches, aucun logo.
import { THREE } from '@kit/three.js';
import { box } from './decor.js';

// [fond, texte]
const PAR_NOM = [
  [/carrefour/i, '#f4f5f6', '#1c4e9d'], [/panos/i, '#6b1f2b', '#f6ead2'], [/relay/i, '#c8102e', '#ffffff'], [/monop/i, '#f3f3f1', '#b3202c'],
  [/starbucks/i, '#0c5a3c', '#ffffff'], [/domino/i, '#1b5f98', '#ffffff'], [/decathlon/i, '#2a50c8', '#ffffff'], [/ladbrokes/i, '#c41c20', '#ffffff'],
  [/beobank/i, '#e8eef4', '#12467f'], [/cph/i, '#0d5c48', '#ffffff'], [/dreamland/i, '#e4322e', '#ffe14d'], [/prink/i, '#f2c400', '#20242a'],
  [/epilia/i, '#efe9ee', '#7a2464'], [/lapperre/i, '#f4f4f4', '#cf2030'],
];
const PAR_TYPE = {
  pharmacy: ['#f4f7f4', '#0c8a3e'], bakery: ['#6d4323', '#f7e6c4'], butcher: ['#8c1b1e', '#ffffff'], florist: ['#2f6a3c', '#f3f0dc'],
  greengrocer: ['#4c7d2c', '#ffffff'], bank: ['#1a3560', '#ffffff'], fast_food: ['#b3271d', '#ffe9a8'], restaurant: ['#2b2320', '#e9c983'],
  cafe: ['#3a2a1e', '#f0dfbf'], pub: ['#23352b', '#e6cf8d'], bar: ['#23252b', '#e6cf8d'], kiosk: ['#c9201f', '#ffffff'],
  newsagent: ['#c9201f', '#ffffff'], hairdresser: ['#1e1f23', '#f1f1f1'], beauty: ['#dfcfd8', '#5c2348'], clothes: ['#e9e6df', '#26282c'],
  convenience: ['#1d7a43', '#ffffff'], supermarket: ['#1c4e9d', '#ffffff'], bicycle: ['#27536b', '#ffffff'],
};
const DIVERS = [['#24405c', '#ffffff'], ['#e6e2d6', '#2b2b2b'], ['#5d2a2e', '#f5ead4'], ['#30443a', '#f0ead2'], ['#e8c34a', '#1d1d1d'], ['#7a7f86', '#ffffff']];
export function teintes(nom, type, i) {
  const n = PAR_NOM.find((p) => p[0].test(nom));
  return n ? [n[1], n[2]] : PAR_TYPE[type] || DIVERS[i % DIVERS.length];
}

const STORE = /restaurant|cafe|bakery|florist|greengrocer|butcher|pub|bar/;
const SERIF = /restaurant|cafe|pub|bar|bakery|florist/;

// Repère local : x le long de la façade, y = 0 au plancher, +z vers la rue. k : case de l'atlas (2 x 16).
export function vitrine({ toile, k, nom, type, couleurs: [fond, texte], larg, haut, grand }) {
  const hv = grand ? 3 : 2.45; // vitrine
  const hs = grand ? 1.5 : 0.72; // enseigne
  const ys = Math.min(haut - hs / 2 - 0.1, hv + 0.35 + hs / 2 + (grand ? 0.6 : 0));
  const nb = Math.max(2, Math.round(larg / 1.7));
  const bout = -larg / 2 + 0.3;
  const pieces = [
    box(larg, hv + 0.3, 0.22, 0, (hv + 0.3) / 2, 0.08, fond),
    box(larg - 0.3, hv - 0.45, 0.08, 0, 0.45 + (hv - 0.45) / 2, 0.18, '#182027'), // verre
    box(larg - 0.3, 0.3, 0.05, 0, hv - 0.45, 0.2, '#f3dfae'), // éclairage intérieur
    box(1, hv - 0.05, 0.06, larg / 2 - 0.85, (hv - 0.05) / 2, 0.21, '#0f151a'), // porte
    box(larg, hs + 0.08, 0.2, 0, ys, 0.1, fond),
  ];
  for (let i = 0; i <= nb; i++) pieces.push(box(0.07, hv, 0.06, -larg / 2 + 0.15 + (i * (larg - 0.3)) / nb, hv / 2, 0.23, fond));
  if (!grand && STORE.test(type)) pieces.push(box(larg - 0.2, 0.05, 1.3, 0, hv + 0.12, 0.8, fond, 0.3), box(larg - 0.2, 0.2, 0.03, 0, hv - 0.16, 1.42, texte));
  if (type === 'pharmacy') { // croix verte en drapeau
    pieces.push(box(0.05, 0.9, 0.3, bout, ys + 0.4, 0.85, '#15b955'), box(0.05, 0.3, 0.9, bout, ys + 0.4, 0.85, '#15b955'), box(0.04, 0.05, 0.6, bout, ys + 0.4, 0.3, '#444444'));
  } else if (!grand) pieces.push(box(0.06, 0.65, 0.65, bout, ys + 0.75, 0.65, fond), box(0.07, 0.4, 0.4, bout, ys + 0.75, 0.65, texte));

  const px = (k % 2) * 512, py = (k >> 1) * 64;
  const cx = toile.getContext('2d');
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  cx.fillStyle = fond;
  cx.fillRect(px, py, 512, 64);
  cx.fillStyle = texte;
  let f = 48;
  do {
    f -= 2;
    cx.font = SERIF.test(type) ? `italic 700 ${f}px Georgia, serif` : `800 ${f}px "Arial Narrow", Arial, sans-serif`;
  } while (f > 16 && cx.measureText(nom).width > 488);
  cx.fillText(nom, px + 256, py + 34);
  const signe = new THREE.PlaneGeometry(Math.min(larg, hs * 8), hs).translate(0, ys, 0.23);
  const uv = signe.attributes.uv;
  for (let i = 0; i < 4; i++) uv.setXY(i, (px + 2 + uv.getX(i) * 508) / 1024, 1 - (py + 1 + (1 - uv.getY(i)) * 62) / 1024);
  return { pieces, signe };
}
