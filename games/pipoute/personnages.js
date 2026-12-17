// Pipoute (petite sorcière) et le loup, dessinés en code (Canvas 2D).
// Origine = les pieds, y vers le haut négatif. Pipoute mesure ~300 avec le chapeau, le loup ~165.
// Tout dépend de `t` (secondes) et de la pose : aucun état interne, aucun hasard.

export const P = {
  encre: '#2b1e3a',
  nuit: '#1f2b45',
  canard: '#07686a',
  canardPale: '#45a597',
  canardFonce: '#04464b',
  sapin: '#2f6165',
  sapinFonce: '#21474f',
  mousse: '#7fae72',
  miel: '#f7bb4f',
  mielFonce: '#d58a35',
  creme: '#fff3dc',
  cremeFonce: '#e8cfb0',
  rose: '#f0909c',
  peau: '#ffdcc0',
  peauOmbre: '#f2b99b',
  bois: '#9a6440',
  boisFonce: '#6d4330',
  lueur: '#a8f0d0',
  cape: '#06393d',
  capeFonce: '#04282d',
  oeilLoup: '#3d9be0',
  fourrure: '#4b3530',
  fourrureClair: '#73554a',
  argent: '#cdd2da',
  argentFonce: '#8b90a0',
  monture: '#1c1622',
};

// D'après l'image de référence du couple : cheveux roux cuivré ; loup tout roux, barbe et chignon plus foncés. Bout de queue sombre : en blanc, il fait renard.
const CHEVEUX = { base: '#cf5424', ombre: '#8f3319', clair: '#f58a3c' };
const PELAGE = {
  base: '#cb8044', ombre: '#8f4d27', clair: '#f8ddb6', patte: '#e9b47c', oreille: '#e7a98a', boutQueue: '#8a431f',
  barbe: '#b04e1e', barbeFonce: '#74300f', barbeClair: '#ea8d45',
};

const TAU = Math.PI * 2;

// Courbe lisse fermée qui passe par tous les points. [x, y, 1] = coin pointu.
function lisse(pts, ferme = true) {
  const p = new Path2D();
  const n = pts.length;
  const at = (i) => (ferme ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (ferme ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const k = 1 / 6;
    p.bezierCurveTo(
      b[2] ? b[0] : b[0] + (c[0] - a[0]) * k, b[2] ? b[1] : b[1] + (c[1] - a[1]) * k,
      c[2] ? c[0] : c[0] - (d[0] - b[0]) * k, c[2] ? c[1] : c[1] - (d[1] - b[1]) * k,
      c[0], c[1],
    );
  }
  if (ferme) p.closePath();
  return p;
}
// Moitié droite (de haut en bas) → forme symétrique.
function sym(droite) {
  const gauche = droite.filter((q) => q[0] !== 0).map(([x, y, c]) => [-x, y, c]).reverse();
  return lisse([...droite, ...gauche]);
}
function rond(x, y, rx, ry = rx, rot = 0) {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, TAU);
  return p;
}

const TRAIT = 3.2;
function peindre(c, path, fond, trait = P.encre, lw = TRAIT) {
  if (trait) {
    c.lineWidth = lw;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = trait;
    c.stroke(path);
  }
  if (fond) { c.fillStyle = fond; c.fill(path); }
}
// Forme + ombres / motifs découpés à l'intérieur.
function ombrer(c, path, fond, dedans) {
  c.fillStyle = fond;
  c.fill(path);
  c.save();
  c.clip(path);
  dedans();
  c.restore();
  c.lineWidth = TRAIT;
  c.lineJoin = 'round';
  c.strokeStyle = P.encre;
  c.stroke(path);
}
function ligne(c, pts, couleur, lw) {
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = couleur;
  c.stroke(lisse(pts, false));
}
function remplir(c, path, couleur) { c.fillStyle = couleur; c.fill(path); }

function etoile(c, x, y, r, couleur, rot = 0, trait = TRAIT) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.52 : r;
    c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  c.closePath();
  c.lineJoin = 'round';
  if (trait) { c.lineWidth = trait + 2; c.strokeStyle = P.encre; c.stroke(); }
  c.lineWidth = 2;
  c.strokeStyle = couleur;
  c.stroke();
  c.fillStyle = couleur;
  c.fill();
  c.restore();
}
const LUNE = (() => {
  const p = new Path2D();
  p.arc(0, 0, 8, 0.75, TAU - 0.75);
  p.arc(4.6, 0, 5.6, TAU - 1.35, 1.35, true);
  p.closePath();
  return p;
})();

function clignement(t, decal = 0) {
  const k = (t + decal) % 3.7;
  return k < 0.13 ? 1 : 0;
}

// ---------- Accessoires ----------
function champignon(c, x, y, s = 1, couleur = P.rose) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  peindre(c, lisse([[-5, 0], [-4, -12], [4, -12], [5, 0]]), P.creme);
  const tete = lisse([[-14, -10, 1], [-11, -22], [0, -28], [11, -22], [14, -10, 1], [0, -7]]);
  peindre(c, tete, couleur);
  remplir(c, rond(-5, -19, 2.8, 2.4), P.creme);
  remplir(c, rond(5, -15, 2.2, 1.9), P.creme);
  remplir(c, rond(3, -23, 1.8, 1.5), P.creme);
  c.restore();
}
function panier(c, x, y, s = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  champignon(c, -11, -4, 0.8);
  champignon(c, 11, -3, 0.75, P.miel);
  remplir(c, lisse([[0, -2], [-5, -22], [2, -30, 1], [7, -18]]), P.mousse);
  const corps = lisse([[-25, -6, 1], [-21, 16], [-14, 21], [14, 21], [21, 16], [25, -6, 1]]);
  ombrer(c, corps, P.mielFonce, () => {
    c.strokeStyle = P.bois;
    c.lineWidth = 2;
    for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(i * 8 - 12, -8); c.lineTo(i * 8 - 20, 24); c.moveTo(i * 8 - 20, -8); c.lineTo(i * 8 - 12, 24); c.stroke(); }
  });
  peindre(c, lisse([[-27, -9], [27, -9], [27, -2], [-27, -2]]), P.miel);
  c.restore();
}
function fiole(c, x, y, couleur, t, s = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const verre = lisse([[-4, -22, 1], [-4, -12], [-14, 2], [-9, 14], [9, 14], [14, 2], [4, -12], [4, -22, 1]]);
  ombrer(c, verre, P.creme, () => {
    c.fillStyle = couleur;
    c.beginPath();
    c.moveTo(-20, 20);
    c.lineTo(-20, -3 + Math.sin(t * 3) * 1.5);
    c.lineTo(20, -3 - Math.sin(t * 3) * 1.5);
    c.lineTo(20, 20);
    c.fill();
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.6 + i * 0.37) % 1;
      remplir(c, rond(-5 + i * 5, 12 - k * 14, 1.8 * (1 - k * 0.4)), P.creme);
    }
  });
  remplir(c, rond(-7, 1, 2, 4.5, 0.4), P.creme);
  peindre(c, lisse([[-5, -28], [5, -28], [5, -21], [-5, -21]]), P.bois);
  c.restore();
}
/** Pour le jeu des loulous (games/jeux-loulous). dessin : qui joue à la place de Pipoute ; qui : le loulou dont elle prend la place, dessinée par garcon ; dire : changer une phrase. Vide ici. */
export const HEROS = { dessin: null, qui: null, garcon: null, dire: null, joueur: null };
/** joueur : le loulou qui joue. Il fait l'action lui-même (polochons, spectacle, Spitolet). Son frère : */
export const leFrere = () => (HEROS.joueur === 'viggo' ? 'harry' : 'viggo');
export function balai(c, x, y, rot, s = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  ligne(c, [[-88, 0], [-20, 3], [100, -4]], P.encre, 12);
  ligne(c, [[-88, 0], [-20, 3], [100, -4]], P.bois, 6.5);
  const crins = lisse([[-82, -9, 1], [-112, -24], [-152, -22, 1], [-146, -9], [-160, -2, 1], [-147, 6], [-154, 20, 1], [-112, 24], [-82, 10, 1]]);
  ombrer(c, crins, P.miel, () => {
    remplir(c, lisse([[-80, 4], [-120, 8], [-165, 4], [-160, 30], [-80, 20]]), P.mielFonce);
    ligne(c, [[-90, -2], [-116, -8], [-140, -11]], P.mielFonce, 2.5);
  });
  peindre(c, lisse([[-92, -12], [-80, -10], [-80, 11], [-92, 13]]), P.rose);
  c.restore();
}
function baguette(c, x, y, rot, t) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  ligne(c, [[0, 8], [0, -36]], P.encre, 8);
  ligne(c, [[0, 8], [0, -36]], P.bois, 3.6);
  const halo = c.createRadialGradient(0, -46, 2, 0, -46, 36);
  halo.addColorStop(0, 'rgba(255,243,220,0.85)');
  halo.addColorStop(1, 'rgba(247,187,79,0)');
  remplir(c, rond(0, -46, 36), halo);
  etoile(c, 0, -46, 14 + Math.sin(t * 6), P.miel, Math.sin(t * 2) * 0.25);
  c.restore();
}

// Broche ronde à entrelacs.
function broche(c, x, y, q, clair, fonce) {
  peindre(c, rond(x, y, q), clair);
  c.lineWidth = q * 0.17;
  c.strokeStyle = fonce;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.78;
    c.stroke(rond(x + Math.cos(a) * q * 0.36, y + Math.sin(a) * q * 0.36, q * 0.38));
  }
}
function marteau(c, x, y, s = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const p = lisse([[-2.8, -12, 1], [2.8, -12, 1], [3, -1, 1], [10, 0, 1], [11, 7, 1], [4, 8, 1], [0, 12, 1], [-4, 8, 1], [-11, 7, 1], [-10, 0, 1], [-3, -1, 1]]);
  peindre(c, p, P.argent, P.encre, 4);
  ligne(c, [[-6, 4], [0, 6.5], [6, 4]], P.argentFonce, 1.6);
  peindre(c, rond(0, -13, 2.4), P.argent, P.encre, 3);
  c.restore();
}

// Bonnet de Noël, posé sur une tête centrée en (0, 0), large de ~105. Le pompon se balance.
const BONNET = lisse([[-50, -40, 1], [-46, -82], [-18, -120], [26, -128], [62, -108], [82, -74, 1], [60, -84], [47, -74], [50, -40, 1], [0, -56]]);
function bonnet(c, t = 0, houx = false) {
  const b = Math.sin(t * 2.6) * 0.12;
  ombrer(c, BONNET, '#c8323c', () => { remplir(c, lisse([[20, -140], [26, -100], [22, -30], [80, -30], [110, -110]]), '#8f1f2c'); ligne(c, [[-36, -84], [-18, -108], [8, -118]], '#e8606a', 4.5); });
  c.save(); c.translate(80, -78); c.rotate(b); peindre(c, rond(2, 13, 13.5), '#ffffff'); remplir(c, rond(6, 17, 8), '#e4e8f2'); c.restore();
  ligne(c, [[-55, -35], [-30, -47], [0, -51], [30, -47], [55, -35]], P.encre, 25);
  ligne(c, [[-55, -35], [-30, -47], [0, -51], [30, -47], [55, -35]], '#ffffff', 19);
  for (const x of [-42, -18, 8, 34]) ligne(c, [[x, -43], [x + 8, -47]], '#dde3ee', 3);
  if (!houx) return;
  for (const r of [-1.1, 0.5]) { c.save(); c.translate(-32, -52); c.rotate(r); peindre(c, lisse([[0, 0, 1], [-8, -8], [-6, -16, 1], [0, -27, 1], [6, -16, 1], [8, -8]]), '#3f8a5c'); c.restore(); }
  for (const [x, y] of [[-37, -52], [-28, -50], [-33, -59]]) peindre(c, rond(x, y, 4.6), '#e0444c', P.encre, 2);
}

// Casquette de détective, à carreaux, sur la même tête que le bonnet. Les oreilles sont nouées sur le dessus.
const DOME = lisse([[-55, -36, 1], [-54, -68], [-32, -94], [0, -101], [32, -94], [54, -68], [55, -36, 1], [0, -54]]);
function casquette(c) {
  ombrer(c, DOME, '#b98a58', () => { for (let i = -3; i < 4; i++) { ligne(c, [[i * 18, -110], [i * 20, -30]], '#9a6c40', 4); ligne(c, [[-64, -62 + i * 15], [64, -62 + i * 15]], '#d4a874', 2.5); } });
  for (const k of [-1, 1]) ombrer(c, lisse([[k * 8, -100], [k * 34, -98], [k * 48, -70], [k * 34, -54], [k * 18, -70]]), '#a8784c', () => {});
  for (const k of [-1, 1]) peindre(c, lisse([[0, -102, 1], [k * 17, -114], [k * 18, -96]]), '#b0583c', P.encre, 3);
  peindre(c, rond(0, -103, 5), '#b0583c', P.encre, 3);
  ombrer(c, lisse([[-62, -33], [-34, -50], [0, -55], [34, -50], [62, -33], [40, -27], [0, -36], [-40, -27]]), '#8f6641', () => ligne(c, [[-50, -36], [0, -48], [50, -36]], '#b98a58', 3));
}

// Pirates : tricorne de capitaine, et foulard noué (k : sa couleur).
const ROUGE_P = '#c8323c';
function tricorne(c) {
  ombrer(c, lisse([[-88, -44, 1], [-70, -84], [-34, -82], [0, -116], [34, -82], [70, -84], [88, -44, 1], [44, -36], [0, -50], [-44, -36]]), '#2c3350', () => ligne(c, [[-84, -46], [-42, -42], [0, -56], [42, -42], [84, -46]], '#454f78', 6));
  ligne(c, [[-88, -44], [-70, -84], [-34, -82], [0, -116], [34, -82], [70, -84], [88, -44]], P.miel, 4);
  peindre(c, rond(0, -79, 12, 11), P.creme, P.encre, 2.5); peindre(c, lisse([[-6, -70, 1], [6, -70, 1], [5, -62, 1], [-5, -62, 1]]), P.creme, P.encre, 2);
  for (const k of [-1, 1]) { c.save(); c.translate(k * 4.6, -79); c.scale(0.36, 0.36); remplir(c, lisse([[0, 10, 1], [-11, -1], [-9, -10], [0, -5, 1], [9, -10], [11, -1]]), ROUGE_P); c.restore(); }
}
function foulard(c, k = ROUGE_P) {
  for (const a of [0.2, 0.9]) { c.save(); c.translate(54, -36); c.rotate(a); peindre(c, lisse([[0, -5, 1], [30, -10, 1], [26, 8, 1], [0, 5, 1]]), k, P.encre, 3); c.restore(); }
  ombrer(c, lisse([[-58, -24, 1], [-54, -62], [0, -84], [54, -62], [58, -24, 1], [0, -44]]), k, () => { for (const [x, y] of [[-38, -52], [-14, -66], [12, -56], [36, -60], [-24, -42], [34, -40]]) remplir(c, rond(x, y, 5), P.creme); });
  peindre(c, rond(55, -35, 7), k, P.encre, 3);
}

// ---------- Pipoute ----------
const VISAGE = sym([[0, -56], [40, -44], [51, -10], [49, 15], [35, 38], [15, 48], [0, 50]]);
const BOUCLES_DOS = [];
for (const k of [-1, 1]) {
  for (const [x, y, q] of [[50, -32, 19], [62, -10, 20], [69, 15, 21], [75, 41, 22], [79, 68, 22], [76, 94, 21], [62, 112, 19], [42, 119, 18], [18, 114, 18]]) BOUCLES_DOS.push([k * x, y, q]);
}
const FRANGE = [[-54, -6, 11], [-47, -18, 13], [-34, -25, 13], [-19, -28, 13], [-4, -30, 12], [10, -34, 12], [25, -30, 13], [39, -24, 13], [50, -15, 13], [55, -3, 10]];
// Masse de boucles : contour commun, puis remplissage.
function masse(c, ronds, couleur, coeur) {
  c.fillStyle = P.encre;
  for (const [x, y, q] of ronds) c.fill(rond(x, y, q + TRAIT / 2 + 0.4));
  c.fillStyle = couleur;
  for (const [x, y, q] of ronds) c.fill(rond(x, y, q));
  if (coeur) c.fill(coeur);
}
function spirale(c, x, y, q, sens, couleur, lw) {
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.strokeStyle = couleur;
  c.beginPath();
  c.arc(x, y, q, sens > 0 ? 2.6 : 0.5, sens > 0 ? 6.1 : -2.96, sens < 0);
  c.stroke();
}
// Mèche bouclée : un ruban ondulé qui s'affine vers la pointe.
function boucle(c, x, y, long, larg, k, phase, t) {
  const axe = [], g = [], d = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const px = x + k * (u * long * 0.14 + Math.sin(u * 10 + phase) * (4 + u * 2.5)) + Math.sin(t * 2 - u * 2.5) * u * 3;
    const py = y + u * long;
    const w = (larg / 2) * (1 - u * u * 0.7);
    axe.push([px - w * 0.2, py]);
    g.push([px - w, py]);
    d.push([px + w, py, i === n ? 1 : 0]);
  }
  ombrer(c, lisse([...d, ...g.reverse()]), CHEVEUX.base, () => {
    ligne(c, axe.map(([a, b]) => [a + larg * 0.36, b]), CHEVEUX.ombre, 3);
    ligne(c, axe, CHEVEUX.clair, 2.8);
  });
}

const BORD = lisse([[-100, -34, 1], [-64, -58], [0, -72], [64, -58], [100, -34, 1], [58, -32], [0, -27], [-58, -32]]);
const CONE = lisse([[-52, -50, 1], [-44, -84], [-28, -120], [0, -148], [34, -156], [66, -138, 1], [42, -132], [36, -112], [44, -82], [52, -50, 1], [0, -40]]);
const ROBE = lisse([[-17, -100], [-25, -80], [-36, -55], [-50, -28, 1], [-26, -21], [0, -19], [26, -21], [50, -28, 1], [36, -55], [25, -80], [17, -100]]);
const JUPON = lisse([[-48, -30, 1], [-44, -18], [-33, -20, 1], [-24, -10], [-12, -15, 1], [0, -7], [12, -15, 1], [24, -10], [33, -20, 1], [44, -18], [48, -30, 1]]);
const CAPE = lisse([[-16, -106], [-36, -88], [-44, -66, 1], [-22, -70], [0, -62], [22, -70], [44, -66, 1], [36, -88], [16, -106]]);
const BOTTE = lisse([[-9, -18, 1], [-9, -4], [-8, 1, 1], [16, 1, 1], [19, -6], [10, -11], [9, -18, 1]]);

function oeil(c, x, y, rx, ry, iris, regard) {
  remplir(c, rond(x, y, rx, ry), P.encre);
  c.save();
  c.clip(rond(x, y, rx - 1.4, ry - 1.4));
  remplir(c, rond(x + regard * 1.5, y + ry * 0.55, rx * 0.95, ry * 0.8), iris);
  c.restore();
  remplir(c, rond(x - rx * 0.28 + regard, y - ry * 0.4, rx * 0.42, ry * 0.36), '#ffffff');
  remplir(c, rond(x + rx * 0.36 + regard, y + ry * 0.36, rx * 0.2, ry * 0.17), '#ffffff');
}

// Iris brun doré : cœur sombre, couronne dorée, rayons et reflets.
function oeilDore(c, x, y, rx, ry, regard) {
  const ix = x + regard * 1.5, iy = y + 1;
  remplir(c, rond(x, y, rx, ry), P.encre);
  c.save();
  c.clip(rond(x, y, rx - 1.2, ry - 1.2));
  const d = c.createRadialGradient(ix, iy + ry * 0.45, 1, ix, iy, ry);
  d.addColorStop(0, '#f5c257');
  d.addColorStop(0.36, '#b87328');
  d.addColorStop(0.72, '#74401c');
  d.addColorStop(1, '#432312');
  remplir(c, rond(ix, iy, rx, ry), d);
  c.lineWidth = 1.1;
  c.strokeStyle = '#ffe08a';
  c.beginPath();
  for (let i = 0; i < 9; i++) { // rayons dorés, en bas de l'iris
    const a = 0.2 + (i / 8) * (Math.PI - 0.4);
    c.moveTo(ix + Math.cos(a) * rx * 0.5, iy + Math.sin(a) * ry * 0.48);
    c.lineTo(ix + Math.cos(a) * rx * 0.78, iy + Math.sin(a) * ry * 0.76);
  }
  c.stroke();
  remplir(c, rond(ix, iy - 0.5, rx * 0.4, ry * 0.42), '#2a1510');
  remplir(c, rond(x, y - ry, rx * 1.2, ry * 0.42), P.encre); // ombre de la paupière
  c.restore();
  remplir(c, rond(x - rx * 0.32 + regard, y - ry * 0.38, rx * 0.36, ry * 0.3), '#ffffff');
  remplir(c, rond(x + rx * 0.42 + regard, y + ry * 0.36, rx * 0.17, ry * 0.14), '#fff6d8');
}

function visagePipoute(c, t, humeur, regard) {
  const ferme = humeur === 'joie' || humeur === 'dodo' || clignement(t);
  for (const s of [-1, 1]) {
    const x = s * 23;
    if (ferme) {
      const b = humeur === 'joie' ? -7 : 6; // arc vers le haut (rire) ou vers le bas (dodo)
      ligne(c, [[x - 10, 13], [x, 13 + b], [x + 10, 13]], P.encre, 4);
      if (humeur !== 'joie') ligne(c, [[x + s * 10, 13], [x + s * 14, 16]], P.encre, 3);
    } else {
      oeilDore(c, x, 12, 10.5, 13.5, regard);
      ligne(c, [[x - s * 7, 1.5], [x + s * 1, -2.5], [x + s * 9, 3], [x + s * 12.5, 8]], P.encre, 3.4);
      ligne(c, [[x + s * 10, 4], [x + s * 15.5, 1.5]], P.encre, 2.8);
      ligne(c, [[x + s * 12, 8.5], [x + s * 17, 7.5]], P.encre, 2.6);
    }
    c.globalAlpha = 0.55;
    remplir(c, rond(s * 36, 32, 9, 5.5), P.rose);
    c.globalAlpha = 1;
    for (const [dx, dy] of [[28, 31], [33, 35], [38, 31], [42, 35], [9, 21]]) remplir(c, rond(s * dx, dy, 1.25), '#c97a50');
  }
  remplir(c, rond(0, 20, 2.6, 1.7), P.peauOmbre);
  // Lunettes
  for (const s of [-1, 1]) {
    const verre = new Path2D();
    verre.roundRect(s * 23 - 18, -5, 36, 32, 9);
    c.lineWidth = 3.6;
    c.strokeStyle = P.monture;
    c.stroke(verre);
    ligne(c, [[s * 23 - 13, -5], [s * 23 + 13, -5]], P.monture, 4.6);
    ligne(c, [[s * 41, 1], [s * 50, -1]], P.monture, 4.5);
    c.globalAlpha = 0.5;
    ligne(c, [[s * 23 + 8, 23], [s * 23 + 14, 16]], '#ffffff', 2.2);
    c.globalAlpha = 1;
  }
  ligne(c, [[-5, 5], [0, 2.5], [5, 5]], P.monture, 3.8);
  // Anneau au nez, puis deux petites billes sous la lèvre
  c.lineWidth = 4.2; c.strokeStyle = P.encre;
  c.beginPath(); c.arc(0, 23, 3.7, -0.5, Math.PI + 0.5); c.stroke();
  c.lineWidth = 2; c.strokeStyle = P.miel; c.stroke();
  for (const s of [-1, 1]) peindre(c, rond(s * 6.5, 42, 1.5), P.miel, P.encre, 1.8);
  if (humeur === 'joie') {
    const b = lisse([[-8, 30.5, 1], [0, 32], [8, 30.5, 1], [4, 38.5], [-4, 38.5]]);
    peindre(c, b, '#b04a5e', P.encre, 2.6);
  } else if (humeur === 'oh') peindre(c, rond(0, 34, 3.4, 3.8), '#b04a5e', P.encre, 2.4);
  else ligne(c, [[-7, 32], [0, 35.5], [7, 32]], P.encre, 2.6);
}

function bras(c, cote, main, coude) {
  const ep = main[1] < -80 ? [cote * 30, -82] : [cote * 23, -88];
  const m = [ep, coude ?? [(ep[0] + main[0]) / 2 + cote * 6, (ep[1] + main[1]) / 2 + 5], main];
  peindre(c, rond(main[0], main[1], 7.5), P.peau);
  const reste = Math.hypot(main[0] - m[1][0], main[1] - m[1][1]) || 1;
  const k = Math.max(0.1, 1 - 12 / reste); // la manche s'arrête juste avant la main
  const bout = [m[1][0] + (main[0] - m[1][0]) * k, m[1][1] + (main[1] - m[1][1]) * k];
  const manche = [ep, m[1], bout];
  ligne(c, manche, P.encre, 21);
  ligne(c, manche, P.canard, 15);
  ligne(c, [bout, [bout[0] + 0.1, bout[1]]], P.encre, 24);
  ligne(c, [bout, [bout[0] + 0.1, bout[1]]], P.canardPale, 17.5);
}

/**
 * @param pose  repos | salut | magie | panier | potion | balai | marche | dodo
 * @param opts  { regard -1..1, loupSurBalai }
 */
export function dessinerPipoute(c, x, y, s, t, pose = 'repos', opts = {}) {
  if (HEROS.dessin) { HEROS.dessin(c, x, y, s, t, pose, opts); return; }
  const ch = CHEVEUX;
  const regard = opts.regard ?? 0;
  const vol = pose === 'balai';
  const marche = pose === 'marche';
  const pas = t * 9;
  const souffle = Math.sin(t * 2.2);
  const rebond = marche ? -Math.abs(Math.sin(pas)) * 5 : 0;
  const humeur = pose === 'salut' || pose === 'panier' || vol ? 'joie' : pose === 'dodo' ? 'dodo' : pose === 'potion' ? 'oh' : 'calme';

  c.save();
  c.translate(x, y);
  c.scale(s * (opts.miroir ? -1 : 1), s);
  if (!vol) {
    c.globalAlpha = 0.28;
    remplir(c, rond(0, 2, 48, 9), P.encre);
    c.globalAlpha = 1;
  } else {
    c.translate(0, -34 + Math.sin(t * 2.4) * 6);
    c.rotate(-0.06 + Math.sin(t * 1.7) * 0.03);
  }
  c.translate(0, rebond);

  const HAUT = -25; // hauteur ajoutée au-dessus des jambes
  // Position de la tête : tout ce qui est « tête » partage ce repère
  const teteY = -146 + HAUT + souffle * 1.1 + (pose === 'dodo' ? 5 : 0);
  const teteR = (pose === 'dodo' ? 0.1 : 0) + Math.sin(t * 1.3) * 0.02 + (pose === 'salut' ? -0.06 : 0) + (marche ? Math.sin(pas) * 0.025 : 0);
  const enTete = (f) => { c.save(); c.translate(0, teteY); c.rotate(teteR); f(); c.restore(); };

  enTete(() => {
    c.rotate(Math.sin(t * 1.9 - 0.8) * 0.018 + (vol ? 0.09 : 0));
    masse(c, BOUCLES_DOS, ch.ombre, rond(0, 35, 72, 88));
    BOUCLES_DOS.forEach(([x, y, q], i) => {
      spirale(c, x, y, q * 0.62, i % 2 ? 1 : -1, ch.base, 6);
      spirale(c, x * 0.97, y + 2, q * 0.28, i % 2 ? -1 : 1, ch.base, 4);
    });
  });

  // Jambes
  for (const k of [-1, 1]) {
    c.save();
    c.translate(k * 13, 0);
    if (marche) c.translate(Math.sin(pas) * k * 9, Math.min(0, Math.cos(pas) * k * -8));
    if (vol) { c.translate(k * 3, 5); c.rotate(-0.16 + Math.sin(t * 3 + k) * 0.1); }
    const jambe = lisse([[-7, -66], [7, -66], [6.5, -12], [-6.5, -12]]);
    ombrer(c, jambe, P.creme, () => {
      c.fillStyle = P.raies ?? P.canardPale;
      for (let i = 0; i < 6; i++) c.fillRect(-12, -59 + i * 9, 24, 4.5);
    });
    ombrer(c, BOTTE, P.boisFonce, () => remplir(c, rond(12, -8, 5, 2.4), P.bois));
    peindre(c, lisse([[-10, -20], [10, -20], [10, -14], [-10, -14]]), P.bois);
    c.restore();
  }
  c.save();
  c.translate(0, HAUT);
  if (vol) balai(c, 0, -27, -0.03);

  // Robe
  peindre(c, JUPON, P.creme);
  ombrer(c, ROBE, P.canard, () => {
    remplir(c, lisse([[14, -100], [20, -60], [24, -15], [70, -10], [50, -80]]), P.canardFonce);
    ligne(c, [[-14, -60], [-22, -42], [-27, -24]], P.canardFonce, 3);
    ligne(c, [[2, -62], [3, -42], [2, -22]], P.canardFonce, 3);
    etoile(c, -32, -36, 4, P.miel, 0.2, 0);
    etoile(c, -11, -34, 3.4, P.miel, -0.2, 0);
    etoile(c, 15, -31, 4, P.miel, 0.1, 0);
    etoile(c, 33, -39, 3.4, P.miel, 0.3, 0);
    c.fillStyle = P.boisFonce;
    c.fillRect(-40, -69, 80, 8);
  });
  fiole(c, 20, -54, P.lueur, t, 0.5);

  // Bras, selon la pose
  let g = [-52, -48 + souffle];
  let d = [52, -48 + souffle];
  if (pose === 'salut') d = [88 + Math.sin(t * 8) * 7, -124 - Math.cos(t * 16) * 1.5];
  if (pose === 'magie') d = [86, -104 + Math.sin(t * 3) * 5];
  if (pose === 'panier') { g = [-18, -54 + souffle]; d = [18, -54 + souffle]; }
  if (pose === 'potion') { d = [84, -94 + Math.sin(t * 2) * 2]; }
  if (pose === 'dodo') { g = [-12, -58 + souffle]; d = [12, -58 + souffle]; }
  if (vol) { g = [26, -28]; d = [50, -30]; }
  if (marche) { g = [-51 - Math.sin(pas) * 6, -50]; d = [51 - Math.sin(pas) * 6, -50]; }
  const leve = pose === 'salut' || pose === 'magie' || pose === 'potion';
  bras(c, -1, g, vol ? [-20, -50] : undefined);
  if (!leve) bras(c, 1, d);
  if (pose === 'panier') {
    panier(c, 0, -48 + souffle, 1);
    peindre(c, rond(-23, -45 + souffle, 7), P.peau);
    peindre(c, rond(23, -45 + souffle, 7), P.peau);
  }

  // Petite cape et fermoir lune
  ombrer(c, CAPE, P.cape, () => {
    remplir(c, lisse([[10, -110], [20, -80], [18, -60], [60, -60], [40, -100]]), P.capeFonce);
  });
  masse(c, [[-27, -88, 8], [-16, -84, 8.5], [-5, -81, 8.5], [6, -81, 8.5], [17, -84, 8.5], [27, -88, 8]], P.fourrure);
  for (const x of [-24, -13, -2, 9, 20]) ligne(c, [[x, -86], [x + 2, -80]], P.fourrureClair, 2.4);
  broche(c, 0, -72, 9, P.miel, P.mielFonce);
  c.restore();

  // Tête
  enTete(() => {
    ombrer(c, VISAGE, P.peau, () => {
      remplir(c, lisse([[-60, -70], [60, -70], [56, 2], [40, -1], [0, -6], [-40, -1], [-56, 2]]), P.peauOmbre);
    });
    visagePipoute(c, t, humeur, regard);
    for (const k of [-1, 1]) {
      boucle(c, k * 71, -8, 112, 23, k, 0.4, t + k);
      boucle(c, k * 60, -12, 98, 22, k, 2.4, t + 1 + k);
      boucle(c, k * 52, -14, 68, 18, k, 4.4, t + 2 + k);
    }
    masse(c, FRANGE, ch.base, rond(0, -44, 50, 14));
    FRANGE.forEach(([x, y, q], i) => spirale(c, x, y + 1, q * 0.58, i % 2 ? 1 : -1, i % 2 ? ch.clair : ch.ombre, 3));
    // Chapeau
    if (P.pirate) { c.save(); c.rotate(-0.05); tricorne(c); c.restore(); return; }
    if (P.casquette) { c.save(); c.rotate(-0.05); casquette(c); c.restore(); return; }
    if (P.bonnet) { c.save(); c.rotate(-0.05); bonnet(c, t, true); c.restore(); return; }
    c.save();
    c.translate(0, 1);
    c.rotate(-0.05 + Math.sin(t * 1.3 - 0.5) * 0.012);
    c.scale(1, 0.9);
    ombrer(c, BORD, P.canard, () => remplir(c, lisse([[-110, -32], [0, -42], [110, -32], [60, -15], [-60, -15]]), P.canardFonce));
    ombrer(c, CONE, P.canard, () => {
      remplir(c, lisse([[10, -150], [22, -110], [22, -30], [80, -30], [70, -160]]), P.canardFonce);
      ligne(c, [[-34, -98], [-16, -94], [2, -98]], P.canardFonce, 3);
      ligne(c, [[-40, -82], [-28, -77], [-18, -78]], P.canardFonce, 3);
      ligne(c, [[-34, -108], [-18, -130], [2, -143]], P.canardPale, 4);
      ligne(c, [[-60, -58], [0, -50], [60, -58]], P.encre, 19);
      ligne(c, [[-60, -58], [0, -50], [60, -58]], P.miel, 13);
    });
    // Étoile suspendue au bout du chapeau
    const b = Math.sin(t * 2.6) * 0.22;
    const ex = 64 + Math.sin(b) * 24;
    const ey = -138 + Math.cos(b) * 24;
    ligne(c, [[64, -138], [ex, ey]], P.encre, 2.4);
    etoile(c, ex, ey + 6, 9.5, P.miel, b);
    // Fleur et feuilles sur le ruban
    for (const r of [-0.7, 0.75]) {
      c.save();
      c.translate(-35, -52);
      c.rotate(r);
      peindre(c, lisse([[0, 0, 1], [-7, -13], [0, -27, 1], [7, -13]]), P.mousse);
      c.restore();
    }
    c.save();
    c.translate(-35, -52);
    for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); peindre(c, rond(0, -8, 6, 7), null); }
    for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); remplir(c, rond(0, -8, 6, 7), P.creme); }
    remplir(c, rond(0, 0, 5), P.mielFonce);
    c.restore();
    c.restore();
  });
  if (leve) { // bras levé : devant les cheveux
    c.save();
    c.translate(0, HAUT);
    if (pose === 'magie') baguette(c, d[0], d[1], 0.28 + Math.sin(t * 3) * 0.14, t);
    bras(c, 1, d, [60, -72]);
    if (pose === 'potion') { fiole(c, d[0] + 2, d[1] - 14, P.rose, t, 1.2); peindre(c, rond(d[0], d[1] + 4, 7), P.peau); }
    c.restore();
  }
  if (vol && opts.loupSurBalai) dessinerLoup(c, -62, -27 + HAUT, 0.62, t + 0.4, 'assis', { joie: true, sansOmbre: true });
  c.restore();
}

// ---------- Le loup ----------
const L_TETE = sym([[0, -41], [26, -37], [44, -14], [50, 4], [52, 18], [44, 31], [22, 40], [0, 42]]);
const L_MASQUE = sym([[0, 6], [10, -6], [22, -12], [36, -6], [44, 8], [70, 14], [60, 40], [0, 50]]);
const L_OREILLE = lisse([[10, -32, 1], [20, -55], [40, -74, 1], [50, -50], [43, -10, 1]]);
const L_OREILLE_IN = lisse([[22, -36], [28, -52], [38.5, -62, 1], [43, -46], [39, -26]]);
const L_BARBE = sym([[0, 19], [10, 15], [21, 19], [31, 19], [39, 10], [44, 0], [47, -8, 1], [52, 4], [55, 18], [60, 27, 1], [52, 32], [53, 43, 1], [41, 43], [38, 54, 1], [25, 51], [14, 59, 1], [0, 54]]);
const L_CORPS = sym([[0, -56], [22, -52], [34, -28], [38, -8], [26, 0], [0, 0]]);
const L_PLASTRON = lisse([[-20, -54], [-23, -34], [-15, -33, 1], [-13, -22], [-5, -25, 1], [0, -12, 1], [5, -25, 1], [13, -22], [15, -33, 1], [23, -34], [20, -54]]);
const L_QUEUE = lisse([[0, 2], [30, 8], [56, -8], [66, -36], [56, -68, 1], [40, -50], [30, -30], [14, -18], [0, -14]]);
const L_QUEUE_BOUT = lisse([[80, -42], [60, -40, 1], [53, -31], [48, -40, 1], [39, -34], [34, -44, 1], [40, -80], [80, -80]]);
const L_FLANC = lisse([[-40, -50], [-10, -56], [24, -56], [38, -40], [32, -22], [0, -16], [-34, -18], [-47, -32]]);

// ---------- Le salon de coiffure : barbes et accessoires, gardés dans P.coiffure = { b, o: [[lequel, x, y]] } ----------
export const BARBES = ['Nature', 'Couettes', 'Tresse', 'Bouclée', 'En pointe', 'Arc-en-ciel'];
const noeud = (c, k = '#f0707c') => { for (const a of [-1, 1]) peindre(c, lisse([[0, 0, 1], [a * 13, -8], [a * 12, 7]]), k, P.encre, 2.2); peindre(c, rond(0, 0, 3.6), k, P.encre, 2); };
function coeurP(c, r, k) { peindre(c, lisse([[0, r, 1], [-r, -r * 0.1], [-r * 0.85, -r * 0.9], [0, -r * 0.45, 1], [r * 0.85, -r * 0.9], [r, -r * 0.1]]), k, P.encre, 2.2); }
export const ACCESSOIRES_BARBE = [
  ['Un nœud', (c) => noeud(c)],
  ['Une fleur', (c) => { for (let i = 0; i < 5; i++) { const a = i * 1.257; peindre(c, rond(Math.cos(a) * 7, Math.sin(a) * 7, 5), '#ffffff', P.encre, 1.8); } peindre(c, rond(0, 0, 4.5), P.miel, P.encre, 1.8); }],
  ['Un cœur', (c) => coeurP(c, 9, '#e8486a')],
  ['Une étoile', (c, t) => etoile(c, 0, 0, 10, P.miel, Math.sin(t * 2) * 0.2, 2.2)],
  ['Un papillon', (c, t) => { const b = 0.55 + Math.abs(Math.sin(t * 5)) * 0.45; for (const a of [-1, 1]) { peindre(c, rond(a * 7 * b, -4, 7 * b, 7), '#8ac8f0', P.encre, 2); peindre(c, rond(a * 6 * b, 6, 5 * b, 5), '#b592dc', P.encre, 2); } ligne(c, [[0, -7], [0, 9]], P.encre, 3.5); }],
  ['Un bigoudi', (c) => { peindre(c, lisse([[-12, -6, 1], [12, -6, 1], [12, 6, 1], [-12, 6, 1]]), '#f0909c', P.encre, 2.4); for (const x of [-6, 0, 6]) ligne(c, [[x, -5], [x, 5]], '#b8505c', 1.8); }],
  ['Une barrette', (c) => { peindre(c, lisse([[-14, -4], [12, -5], [15, 0], [12, 5], [-14, 4]]), '#4fa864', P.encre, 2.2); for (const x of [-8, 0, 8]) remplir(c, rond(x, 0, 2.2), P.creme); }],
  ['Des lunettes', (c) => { for (const a of [-1, 1]) { c.globalAlpha = 0.8; peindre(c, rond(a * 22, 0, 16, 14), '#2c2438', P.encre, 3); c.globalAlpha = 1; ligne(c, [[a * 22 - 8, -4], [a * 22 - 2, -9]], '#ffffff', 2.6); } ligne(c, [[-7, -2], [0, -5], [7, -2]], P.encre, 3.5); }, 0.55],
  ['Une moustache', (c) => { for (const a of [-1, 1]) peindre(c, lisse([[0, -2, 1], [a * 11, -6], [a * 24, 0], [a * 29, -8, 1], [a * 24, 7], [a * 10, 6], [0, 3, 1]]), '#3a2430', P.encre, 2); }, 0.62],
  ['Une couronne', (c) => { peindre(c, lisse([[-17, 8, 1], [-20, -10, 1], [-9, -2, 1], [0, -15, 1], [9, -2, 1], [20, -10, 1], [17, 8, 1]]), P.miel, P.encre, 2.4); for (const [x, k] of [[-9, '#e0444c'], [0, '#4f8ad0'], [9, '#4fa864']]) peindre(c, rond(x, 3, 2.6), k, P.encre, 1.4); }, 0.9],
  ['Une plume', (c) => { c.rotate(0.35); peindre(c, lisse([[0, 14, 1], [-7, 2], [-3, -16], [4, -20, 1], [8, -8], [5, 6]]), '#07807e', P.encre, 2.2); ligne(c, [[0, 14], [2, -12]], P.creme, 1.8); }],
  ['Des paillettes', (c, t) => { for (let i = 0; i < 7; i++) etoile(c, Math.cos(i * 2.4) * (4 + i * 1.6), Math.sin(i * 2.4) * (4 + i * 1.6), 2 + Math.abs(Math.sin(t * 3 + i)) * 3, ['#fff3c0', '#ffc4d4', '#c4ecff'][i % 3], i, 0); }],
];
function barbeCoiffee(c, b, t, pel) {
  const v = Math.sin(t * 2.2) * 0.07;
  if (b === 1) for (const a of [-1, 1]) { c.save(); c.translate(a * 34, 42); c.rotate(-a * 0.35 + v); ombrer(c, lisse([[-9, 0], [9, 0], [13, 18], [6, 36], [0, 42, 1], [-7, 34], [-13, 18]]), pel.barbe, () => { for (const x of [-4, 3]) ligne(c, [[x, 6], [x * 1.4, 32]], pel.barbeClair, 2.4); }, 3); noeud(c); c.restore(); }
  if (b === 2) { c.save(); c.translate(0, 50); c.rotate(v); for (let i = 0; i < 4; i++) ombrer(c, rond(i % 2 ? 2 : -2, 6 + i * 10, 10 - i * 1.4, 8), pel.barbe, () => ligne(c, [[-8, 2 + i * 10], [4, 10 + i * 10]], pel.barbeClair, 2.2), 2.8); c.translate(0, 44); noeud(c, '#4f9a94'); c.restore(); }
  if (b === 3) { const R = [[-46, 22, 10], [-40, 38, 11], [-26, 49, 11], [-9, 55, 11], [9, 55, 11], [26, 49, 11], [40, 38, 11], [46, 22, 10]]; masse(c, R, pel.barbe); R.forEach(([x, y, q], i) => spirale(c, x, y, q * 0.6, i % 2 ? 1 : -1, pel.barbeClair, 2.4)); }
  if (b === 4) ombrer(c, lisse([[-36, 42, 1], [-18, 50], [0, 47], [18, 50], [36, 42, 1], [20, 70], [0, 100, 1], [-20, 70]]), pel.barbe, () => { for (const x of [-12, 0, 12]) ligne(c, [[x, 52], [x * 0.4, 84]], pel.barbeClair, 2.4); }, 3);
  if (b === 5) { c.save(); c.clip(L_BARBE); c.globalAlpha = 0.62; ['#e0444c', '#f08a3c', '#f7c94f', '#4fa864', '#4f8ad0', '#9a74d0'].forEach((k, i) => { c.fillStyle = k; c.fillRect(-64 + i * 21.4, 18 + Math.abs(i - 2.5) * -5, 21.6, 60); }); c.restore(); }
}
/** hautCouvert : il porte un chapeau, on ne garde que le bas. */
function coiffure(c, q, t, hautCouvert) { for (const [k, x, y] of q.o) { if (hautCouvert && y < -10) continue; c.save(); c.translate(x, y); ACCESSOIRES_BARBE[k][1](c, t); c.restore(); } }
function teteLoup(c, pel, t, humeur, regard) {
  const tic = (t % 4.3) < 0.18 ? 0.12 : 0;
  for (const k of [-1, 1]) {
    c.save();
    c.scale(k, 1);
    c.rotate(Math.sin(t * 2) * 0.015 + (k > 0 ? tic : 0) + (humeur === 'dodo' ? 0.16 : 0));
    peindre(c, L_OREILLE, pel.base);
    remplir(c, L_OREILLE_IN, pel.oreille);
    c.restore();
  }
  // Chignon
  ligne(c, [[-9, -62], [-17, -69], [-15, -75]], P.encre, 5);
  ligne(c, [[-9, -62], [-17, -69], [-15, -75]], pel.barbeClair, 2.2);
  ombrer(c, lisse([[0, -71], [13, -66], [15, -54], [8, -45], [-8, -45], [-15, -54], [-13, -66]]), pel.barbe, () => {
    ligne(c, [[-11, -52], [-2, -64], [10, -62]], pel.barbeClair, 3);
    ligne(c, [[-3, -48], [4, -56], [13, -53]], pel.barbeClair, 2.4);
  });
  peindre(c, lisse([[-10, -46], [10, -46], [10, -39], [-10, -39]]), P.boisFonce);
  peindre(c, L_BARBE, pel.barbe, P.encre, TRAIT * 1.6); // contour extérieur, sous la tête
  ombrer(c, L_TETE, pel.base, () => {
    remplir(c, L_MASQUE, pel.clair);
    // cheveux tirés en arrière
    remplir(c, lisse([[-40, -50], [40, -50], [30, -27], [12, -22], [0, -17, 1], [-12, -22], [-30, -27]]), pel.barbe);
    for (const x of [-22, -11, 0, 11, 22]) ligne(c, [[x, -24], [x * 0.75, -33], [x * 0.35, -44]], pel.barbeClair, 2.4);
  });
  peindre(c, L_BARBE, null, pel.barbeFonce, 1.8);
  remplir(c, L_BARBE, pel.barbe);
  c.save();
  c.clip(L_BARBE);
  {
    for (const k of [-1, 1]) {
      ligne(c, [[k * 46, 16], [k * 47, 26], [k * 43, 38]], pel.barbeClair, 3);
      ligne(c, [[k * 34, 22], [k * 34, 34], [k * 30, 48]], pel.barbeClair, 3);
      ligne(c, [[k * 20, 34], [k * 18, 44], [k * 13, 54]], pel.barbeClair, 3);
      ligne(c, [[k * 6, 19], [k * 14, 19], [k * 24, 24]], pel.barbeClair, 2.6);
    }
    ligne(c, [[0, 40], [1, 46], [0, 53]], pel.barbeClair, 2.6);
    for (const k of [-1, 1]) ligne(c, [[k * 2, 23], [k * 13, 24], [k * 24, 29]], pel.barbeFonce, 2); // moustache
  }
  c.restore();
  if (P.coiffure?.b) barbeCoiffee(c, P.coiffure.b, t, pel);
  for (const k of [-1, 1]) {
    ligne(c, [[k * 14, -15], [k * 22, -18], [k * 31, -13]], pel.barbe, 4.5); // sourcils
    if (humeur !== 'calme' || clignement(t, 1.7)) {
      const b = humeur === 'joie' ? -6 : 5;
      ligne(c, [[k * 22 - 8, 4], [k * 22, 4 + b], [k * 22 + 8, 4]], P.encre, 3.8);
    } else oeil(c, k * 22, 3, 8.5, 11, P.oeilLoup, regard);
    c.globalAlpha = 0.55;
    remplir(c, rond(k * 33, 13, 5.5, 3.4), P.rose);
    c.globalAlpha = 1;
  }
  if (humeur === 'joie') {
    const g = lisse([[-9, 24, 1], [0, 22], [9, 24, 1], [6, 35], [-6, 35]]);
    ombrer(c, g, '#b04a5e', () => remplir(c, rond(0, 35, 6, 6), P.rose));
  } else {
    ligne(c, [[-8, 24], [-4, 28], [0, 24]], P.encre, 2.6);
    ligne(c, [[0, 24], [4, 28], [8, 24]], P.encre, 2.6);
  }
  remplir(c, lisse([[-7.5, 11], [0, 9.5], [7.5, 11], [4, 17.5], [0, 20], [-4, 17.5]]), P.encre);
  remplir(c, rond(-2.4, 12.6, 2.2, 1.3), P.creme);
  if (P.coiffure?.o.length) coiffure(c, P.coiffure, t, P.bonnet || P.pirate || P.casquette);
  if (P.bonnet) { c.save(); c.translate(2, -17); c.rotate(0.1); c.scale(0.5, 0.52); bonnet(c, t); c.restore(); }
  if (P.pirate) { c.save(); c.translate(0, -13); c.scale(0.62, 0.5); foulard(c); c.restore(); ligne(c, [[-42, -14], [-22, -6], [40, 12]], P.encre, 3.5); peindre(c, lisse([[-33, -8, 1], [-11, -6, 1], [-12, 8], [-22, 14], [-32, 6]]), '#2c2438', P.encre, 2.5); }
  if (P.casquette) { c.save(); c.translate(0, -13); c.scale(0.62, 0.56); casquette(c); c.restore(); }
}
function tenue(c, t, x = 0) {
  // sangle en cuir et boucle
  ligne(c, [[x - 24, -46], [x - 4, -26], [x + 20, -12]], P.encre, 11);
  ligne(c, [[x - 24, -46], [x - 4, -26], [x + 20, -12]], P.boisFonce, 6);
  // cape de fourrure
  const f = [];
  for (const k of [-1, 1]) for (const [dx, dy, q] of [[10, -47, 10], [23, -46, 11], [34, -38, 11], [38, -26, 9]]) f.push([x + k * dx, dy, q]);
  masse(c, f, P.fourrure);
  for (const [dx, dy] of [[-36, -30], [-30, -40], [-18, -42], [18, -42], [30, -40], [36, -30]]) ligne(c, [[x + dx, dy], [x + dx * 1.06, dy + 8]], P.fourrureClair, 2.6);
  broche(c, x - 31, -31, 8, P.argent, P.argentFonce);
  const b = Math.sin(t * 2.4) * 1.6;
  ligne(c, [[x - 10, -44], [x + b * 0.5, -32], [x + 10, -44]], P.encre, 2.4);
  marteau(c, x + b, -19, 0.85);
}
function queueLoup(c, pel, t, x, y, vite, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot + Math.sin(t * (vite ? 11 : 3)) * (vite ? 0.2 : 0.1));
  ombrer(c, L_QUEUE, pel.base, () => remplir(c, L_QUEUE_BOUT, pel.boutQueue));
  c.restore();
}
function patte(c, x, y, pel, rx = 10.5) {
  peindre(c, rond(x, y - 6, rx, 7.5), pel.patte);
  ligne(c, [[x - 3, y - 3], [x - 3, y - 5]], P.encre, 2);
  ligne(c, [[x + 3, y - 3], [x + 3, y - 5]], P.encre, 2);
}

/**
 * @param pose  assis | joie | marche | aide (porte le panier) | dodo
 * @param opts  { regard -1..1, miroir }
 */
export function dessinerLoup(c, x, y, s, t, pose = 'assis', opts = {}) {
  const pel = PELAGE;
  const humeur = pose === 'dodo' ? 'dodo' : pose === 'joie' || pose === 'aide' || opts.joie ? 'joie' : 'calme';
  const regard = opts.regard ?? 0;
  const souffle = Math.sin(t * 2.5);
  c.save();
  c.translate(x, y);
  c.scale(s * (opts.miroir ? -1 : 1), s);
  if (!opts.sansOmbre) {
    c.globalAlpha = 0.28;
    remplir(c, rond(pose === 'dodo' ? 4 : 0, 2, pose === 'dodo' ? 64 : 50, 9), P.encre);
    c.globalAlpha = 1;
  }

  if (pose === 'dodo') {
    const corps = lisse([[-40, 0], [-54, -20], [-36, -46], [4, -54], [44, -40], [58, -16], [44, 0]]);
    c.save();
    c.scale(1, 1 + souffle * 0.02);
    ombrer(c, corps, pel.base, () => remplir(c, lisse([[-60, 4], [0, -12], [64, 0], [60, 14], [-60, 14]]), pel.ombre));
    c.restore();
    c.save();
    c.translate(-18, -45 + souffle * 0.8);
    c.rotate(-0.1);
    c.scale(0.86, 0.86);
    teteLoup(c, pel, t, humeur, 0);
    c.restore();
    c.save();
    c.translate(62, -10);
    c.rotate(0.06);
    c.scale(0.72, 0.8);
    c.scale(-1, -1);
    c.rotate(-0.1 + souffle * 0.015);
    ombrer(c, lisse([[0, 6], [26, 14], [58, 8], [80, -8, 1], [56, -14], [24, -14], [2, -10]]), pel.base, () => remplir(c, lisse([[90, 20], [52, 14, 1], [58, 2], [50, -4, 1], [56, -20], [90, -20]]), pel.boutQueue));
    c.restore();
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.35 + i / 3) % 1;
      c.globalAlpha = Math.sin(k * Math.PI);
      c.fillStyle = P.creme;
      c.font = `800 ${13 + k * 13}px ui-rounded, "Trebuchet MS", sans-serif`;
      c.fillText('z', 26 + k * 24 + Math.sin(k * 6) * 4, -80 - k * 46);
    }
    c.globalAlpha = 1;
  } else if (pose === 'marche' || pose === 'aide') {
    const pas = t * 9;
    c.translate(0, -Math.abs(Math.sin(pas)) * 4);
    queueLoup(c, pel, t, -38, -40, true, -0.15 - Math.PI / 2);
    const jambe = (px, ph, fond) => {
      const dx = Math.sin(pas + ph) * 8;
      const dy = Math.min(0, Math.cos(pas + ph) * 7);
      peindre(c, lisse([[px - 9, -32], [px + 9, -32], [px + dx + 8, -4 + dy], [px + dx - 8, -4 + dy]]), fond);
      patte(c, px + dx + 2, dy + 1, pel, 9.5);
    };
    jambe(-19, Math.PI, pel.ombre);
    jambe(29, 0, pel.ombre);
    ombrer(c, L_FLANC, pel.base, () => remplir(c, lisse([[-40, -22], [0, -26], [40, -26], [40, 0], [-40, 0]]), pel.clair));
    jambe(-31, 0, pel.base);
    jambe(17, Math.PI, pel.base);
    if (pose === 'aide') {
      ligne(c, [[-30, -56], [-33, -38], [-28, -19]], P.encre, 8);
      ligne(c, [[-30, -56], [-33, -38], [-28, -19]], P.rose, 3.5);
      panier(c, -32, -74 + Math.sin(pas * 2) * 1.5, 0.95);
    }
    c.save();
    c.translate(pose === 'aide' ? 32 : 26, 2);
    tenue(c, t);
    c.translate(5, -95 + souffle);
    c.rotate(Math.sin(pas) * 0.03);
    teteLoup(c, pel, t, humeur, regard);
    c.restore();
  } else {
    if (pose === 'joie' && !opts.fige) c.translate(0, -Math.abs(Math.sin(t * 5.5)) * 13);
    if (!opts.sansQueue) queueLoup(c, pel, t, 24, -10, humeur === 'joie');
    for (const k of [-1, 1]) patte(c, k * 33, 1, pel, 12);
    ombrer(c, L_CORPS, pel.base, () => {
      remplir(c, L_PLASTRON, pel.clair);
      for (const k of [-1, 1]) ligne(c, [[k * 21, -24], [k * 23, -10], [k * 20, 0]], pel.ombre, 3);
    });
    for (const k of [-1, 1]) patte(c, k * 11, 1, pel);
    tenue(c, t);
    c.save();
    c.translate(0, -98 + souffle * 1.2);
    c.rotate(opts.fige ? 0 : Math.sin(t * 1.1) * 0.035 + (opts.penche ?? 0));
    teteLoup(c, pel, t, humeur, regard);
    c.restore();
  }
  c.restore();
}

export const accessoires = { bonnet, casquette, foulard, champignon, panier, fiole, etoile, rond, lisse, peindre, remplir, ombrer, ligne, oeil, balai, baguette, VISAGE };
