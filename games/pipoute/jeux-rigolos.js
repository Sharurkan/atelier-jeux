// Petits jeux pour rire avec Pipou. Aucun chrono, rien à rater, et il se vexe à peine.
import { rng, clamp } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, TAU, dist, poser, objet, carre, lueur, bouton, sur } from './jeux-outils.js';
import { dessinerPet, dessinerBulle, DUREE_PET } from './pets.js';

const FINI = { x: 784, y: 446, w: 152, h: 54 }, DEFAIRE = { x: 784, y: 382, w: 152, h: 50 };
const hasard = (i) => { const v = Math.sin(i * 12.9898) * 43758.5; return v - Math.floor(v); };
/** Dessine dans le repère de la tête de Pipou assis (0, 0 au milieu du visage). */
const surTete = (c, x, y, s, t, f) => { c.save(); c.translate(x, y); c.scale(s, s); c.translate(0, -98 + Math.sin(t * 2.5) * 1.2); c.rotate(Math.sin(t * 1.1) * 0.035); f(c); c.restore(); };

// ---------- La machine à bulles ----------
const HABITANTS = ['loup', 'meduse', 'pieuvre', 'clown', 'loup', 'biscuit', 'etoile', 'chaussette', 'phoque', 'tasse'];
const TUYAU = { x: 766, y: 388, dx: -0.69, dy: -0.72 }; // la sortie du tuyau, à l'écran, et sa direction
/** La bulle gonfle collée au tuyau. */
const auTuyau = (b) => { b.x = TUYAU.x + TUYAU.dx * b.r * 0.94; b.y = TUYAU.y + TUYAU.dy * b.r * 0.94; };
const savon = {
  nom: 'La machine à bulles', energie: 0, fond: ['#5a70b4', '#f0b8c8'], consigne: 'Garde le doigt appuyé pour souffler. Lâche : la bulle s\'envole. Éclate-la !',
  creer: (corse) => ({ b: [], g: null, n: 0, but: corse ? 30 : 12, chute: [], tour: 0 }),
  maj(s, dt, p, o) {
    s.tour += dt * (s.g ? 11 : 2);
    if (p.pressed) {
      const b = s.b.findLast((q) => dist(q, p) < q.r + 8);
      if (b) { s.b.splice(s.b.indexOf(b), 1); s.n++; son.note(Math.round(clamp(9 - b.r / 11, 0, 8))); o.eclat(b.x, b.y, 10 + b.r / 4); if (b.q !== null) { s.chute.push({ x: b.x, y: b.y, vy: -50, q: b.q, s: b.r / 46, t: 0 }); if (HABITANTS[b.q] === 'loup') { son.voix('loup'); o.mot(b.x, Math.max(130, b.y - b.r), ['Je vole !', 'Encore !', 'Plus haut !'][s.n % 3]); } } }
      else if (p.y > 90 && s.b.length < 14) s.g = { x: 0, y: 0, tx: p.x, ty: p.y, vol: 0, r: 10, q: rng.int(0, HABITANTS.length - 1), f: rng.range(0, 6) };
    }
    if (s.g) {
      s.g.r += dt * (s.g.r < 50 ? 46 : 26); auTuyau(s.g); if (p.down) { s.g.tx = p.x; s.g.ty = p.y; }
      if (!p.down || s.g.r > 104) { const b = s.g; s.g = null; if (b.r < 34) b.q = null; b.tx = clamp(b.tx, b.r, 960 - b.r); b.ty = clamp(Math.min(b.ty, b.y - 70), 90 + b.r, 440); b.vol = 1.8; s.b.push(b); son.note(clamp(Math.round(8 - b.r / 13), 0, 8)); }
    }
    for (const b of s.b) { b.f += dt; if ((b.vol -= dt) > 0) { const k = 1 - Math.exp(-2.4 * dt); b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k; continue; } b.y += Math.min(0, 92 + b.r + hasard(b.q ?? 3) * 60 - b.y) * dt * 0.25; /* toujours vers le haut */ b.x = clamp(b.x + Math.sin(b.f * 0.7) * 14 * dt, b.r, 960 - b.r); }
    for (const q of s.chute) { q.t += dt; q.vy = Math.max(-230, q.vy - 190 * dt); q.y += q.vy * dt; q.x += Math.sin(q.t * 3) * 34 * dt; } // l'habitant s'envole, pendu à son ballon
    s.chute = s.chute.filter((q) => q.y > -60 * q.s);
    s.fini = s.n >= s.but && !s.chute.length;
  },
  bulle(c, b, t) {
    const r = b.r + Math.sin(t * 3 + b.f) * b.r * 0.025;
    if (b.q !== null && b.r > 22) { const h = HABITANTS[b.q]; c.globalAlpha = clamp((b.r - 22) / 16, 0, 1); if (h === 'loup') dessinerLoup(c, b.x, b.y + r * 0.56, r / 104, t, 'joie', { sansOmbre: true }); else poser(c, objet(h), b.x, b.y, r / 46); c.globalAlpha = 1; }
    const g = c.createRadialGradient(b.x - r * 0.3, b.y - r * 0.3, r * 0.2, b.x, b.y, r); g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(0.75, 'rgba(200,240,255,0.16)'); g.addColorStop(0.9, 'rgba(255,190,230,0.4)'); g.addColorStop(1, 'rgba(180,220,255,0.6)'); c.fillStyle = g; c.fill(rond(b.x, b.y, r)); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.stroke(rond(b.x, b.y, r)); remplir(c, rond(b.x - r * 0.45, b.y - r * 0.5, r * 0.2, r * 0.11, -0.7), '#ffffff');
  },
  dessin(c, s, t) {
    remplir(c, lisse([[-40, 480], [300, 462], [700, 478], [1000, 462], [1000, 600, 1], [-40, 600, 1]]), P.mousse);
    c.save(); c.translate(840, 500); if (s.g) c.translate(Math.sin(t * 40) * 1.5, 0); for (let i = 0; i < 5; i++) { const k = (t * 0.5 + i / 5) % 1; c.globalAlpha = 1 - k; c.lineWidth = 2.5; c.strokeStyle = '#ffffff'; if (!s.g) c.stroke(rond(-78 - k * 80 + Math.sin(i + t) * 9 * k, -116 - k * 120, (3 + i * 2) * (0.4 + k * 0.6))); } c.globalAlpha = 1; peindre(c, lisse([[-40, -50, 1], [-60, -84, 1], [-90, -97, 1], [-58, -127, 1], [-44, -98, 1], [-12, -70, 1]]), P.argent, P.encre, 5); peindre(c, rond(-74, -112, 23, 10, -0.76), '#3a4a72', P.encre, 5); carre(c, -56, -74, 112, 74, 18, P.canard, P.encre, 5); peindre(c, rond(0, -38, 24), P.miel, P.encre, 4); ligne(c, [[0, -38], [Math.cos(s.tour) * 20, -38 + Math.sin(s.tour) * 20]], P.encre, 6); c.restore();
    for (const q of s.chute) {
      c.save(); c.translate(q.x, q.y); c.scale(q.s, q.s); c.rotate(Math.sin(q.t * 3) * 0.16); const g = Math.min(1, q.t * 5); ligne(c, [[0, -16], [3, -34], [0, -46 * g]], P.encre, 2.5); ombrer(c, rond(0, -46 - 20 * g, 18 * g, 21 * g), [P.rose, P.miel, P.canardPale][q.q % 3], () => {}, 3.5); remplir(c, rond(-6, -53 - 20 * g, 4 * g, 6 * g, 0.4), 'rgba(255,255,255,0.8)');
      if (HABITANTS[q.q] === 'loup') dessinerLoup(c, 0, 40, 0.5, t, 'joie', { sansOmbre: true }); else poser(c, objet(HABITANTS[q.q]), 0, 0, 1); c.restore();
    }
    for (const b of s.b) this.bulle(c, b, t);
    if (s.g) this.bulle(c, s.g, t);
    dessinerPipoute(c, 100, 516, 0.6, t, 'magie', { regard: 1 });
  },
  avance: (s) => `${Math.min(s.n, s.but)} / ${s.but} éclatées`,
};

// ---------- Les chatouilles ----------
const COINS = [[480, 400, 62, 'Pas le ventre !'], [360, 240, 48, 'Pas l\'oreille !'], [480, 330, 46, 'Pas la barbe !'], [400, 480, 40, 'Pas les pieds !'], [625, 400, 60, 'Pas la queue !']];
const RIRES = ['Hi hi !', 'Ha ha !', 'Hou hou !', 'Aïe aïe aïe !', 'Arrêêête !', 'Hi hi hi !'];
const chatouilles = {
  nom: 'Les chatouilles', energie: 0, fond: ['#7c5484', '#f4b890'], consigne: 'Chatouille Pipou. Cherche son coin préféré.',
  creer: (corse) => ({ r: 0, v: 0, x: 0, y: 0, mot: 1.2, but: corse ? 9000 : 4200, coin: rng.int(0, COINS.length - 1), su: 0, roule: 0, pets: [], gaz: 0, k: 0 }),
  maj(s, dt, p, o) {
    for (const q of s.pets) { q.t += dt; q.x += q.vx * dt; } s.pets = s.pets.filter((q) => q.t < DUREE_PET);
    s.su = Math.max(0, s.su - dt);
    if (s.roule) { s.roule += dt; if (s.roule < 2.4 && (s.gaz -= dt) <= 0) { s.gaz = 0.28; son.prout(); s.pets.push({ x: 480 + Math.sin(s.roule * 5) * 120, y: 430, t: 0, k: s.k++, vx: s.k % 2 ? 60 : -60 }); } if (s.roule > 5.2) s.fini = true; return; }
    const d = p.down && !p.pressed ? Math.hypot(p.x - s.x, p.y - s.y) : 0; s.x = p.x; s.y = p.y;
    const touche = d > 1 && Math.hypot((p.x - 490) / 170, (p.y - 340) / 190) < 1;
    s.v = Math.max(0, s.v - dt * 1.6);
    if (!touche) return;
    const c = COINS[s.coin], la = Math.hypot(p.x - c[0], p.y - c[1]) < c[2];
    if (la && !s.su) { s.su = 4; o.mot(480, 110, c[3]); son.palier(); }
    s.r += Math.min(d, 60) * (la ? 2.4 : 1); s.v = Math.min(1, s.v + d / 240);
    if ((s.mot -= dt) <= 0) { s.mot = 0.55; son.voix('loup'); son.note(rng.int(3, 8)); if (!la) o.mot(p.x + rng.range(-70, 70), p.y - 70, rng.pick(RIRES)); }
    if (s.r >= s.but) { s.roule = 0.01; son.palier(); o.eclat(480, 300, 40); }
  },
  dessin(c, s, t) {
    peindre(c, rond(480, 506, 300, 30), '#c86a84', P.encre, 5); c.lineWidth = 4; c.strokeStyle = '#f7c0cc'; c.stroke(rond(480, 506, 270, 22));
    if (s.roule && s.roule < 2.6) { const a = Math.sin(s.roule * 5); c.save(); c.translate(480 + a * 120, 400); c.rotate(a * Math.PI); dessinerLoup(c, 0, 150, 2, t, 'joie', { sansOmbre: true }); c.restore(); } else {
      const v = s.roule ? 0 : s.v; c.save(); c.translate(480, 500); c.rotate(Math.sin(t * 30) * 0.05 * v); c.scale(1 + Math.sin(t * 26) * 0.03 * v, 1 - Math.sin(t * 26) * 0.04 * v); dessinerLoup(c, 0, 0, 2.5, s.roule ? t : t * (1 + v * 0.001), v > 0.05 ? 'joie' : 'assis', { sansOmbre: true, joie: v > 0.05 }); c.restore();
      if (v > 0.5) for (const k of [-1, 1]) for (let i = 0; i < 2; i++) { const q = (t * 1.4 + i * 0.5) % 1; remplir(c, rond(480 + k * (120 + q * 70), 250 - Math.sin(q * Math.PI) * 40 + q * 60, 7, 10, k * 0.5), '#9fe0ff'); }
    }
    for (const q of s.pets) dessinerPet(c, q.x, q.y, q.t, q.k);
    if (s.roule > 2.8) dessinerBulle(c, 480, 160, t, 'Ça, c\'était pas moi.');
    const k = s.roule ? 1 : s.r / s.but; carre(c, 858, 130, 40, 340, 20, 'rgba(43,30,58,0.5)', P.encre, 4); if (k > 0.02) carre(c, 863, 465 - 330 * k, 30, 330 * k, 15, P.rose, null); peindre(c, rond(878, 108, 24), P.miel, P.encre, 4); for (const q of [-1, 1]) ligne(c, [[878 + q * 9 - 4, 105], [878 + q * 9, 100], [878 + q * 9 + 4, 105]], P.encre, 3); peindre(c, lisse([[868, 111, 1], [888, 111, 1], [878, 122]]), '#b04a5e', P.encre, 2.4);
    dessinerPipoute(c, 120, 512, 0.75, t, 'salut', { regard: 1 });
  },
  avance: (s) => `${Math.min(100, Math.round((s.r / s.but) * 100))} % de rire`,
};

// ---------- Le salon de Pipou ----------
const POILS = ['#b04e1e', '#f58fb8', '#5fc2c6', '#b592dc', '#ffd05c', '#8fd08a'];
// Dans le repère de la tête : le haut du crâne est vers y = -42, le chignon entre -45 et -75.
const COUPES = [
  (c, k) => { for (const [x, y, r] of [[-44, -40, 24], [44, -40, 24], [-54, -66, 22], [54, -66, 22], [-34, -90, 26], [34, -90, 26], [0, -100, 28], [0, -60, 36]]) peindre(c, rond(x, y, r), k, P.encre, 4); for (const [x, y, r] of [[-30, -66, 30], [30, -66, 30], [0, -74, 34], [0, -44, 26]]) remplir(c, rond(x, y, r), k); for (const [x, y] of [[-30, -84], [10, -96], [36, -70], [-8, -62], [-46, -54]]) ligne(c, [[x - 7, y], [x, y - 6], [x + 6, y], [x, y + 5]], 'rgba(255,255,255,0.45)', 3); }, // afro
  (c, k) => { for (const [x, h, a] of [[-26, 50, -14], [-13, 62, -8], [0, 72, 0], [13, 62, 8], [26, 50, 14]]) peindre(c, lisse([[x - 13, -34, 1], [x + a, -34 - h, 1], [x + 13, -34, 1]]), k, P.encre, 4); }, // crête
  (c, k) => { peindre(c, lisse([[-28, -34, 1], [-34, -64], [-18, -108], [10, -124], [36, -112], [40, -88], [20, -84], [28, -60], [28, -34, 1], [0, -26]]), k, P.encre, 4); for (const q of [0, 12, 24]) ligne(c, [[-20 + q, -42], [-22 + q, -72], [-6 + q, -104 + q * 0.4]], 'rgba(255,255,255,0.4)', 3); }, // banane
  (c, k) => { remplir(c, lisse([[-34, -40], [0, -62], [34, -40], [0, -28]]), k); peindre(c, lisse([[-36, -36], [-20, -56], [0, -78], [20, -56], [36, -36], [0, -26]]), k, P.encre, 4); for (const q of [-1, 1]) { for (let i = 0; i < 5; i++) peindre(c, rond(q * (54 + Math.sin(i * 1.3) * 5), -34 + i * 19, 13 - i), k, P.encre, 4); peindre(c, rond(q * 52, -50, 8), P.rose, P.encre, 3); } }, // couettes
  (c, k) => { let y = -42; for (const [r, h] of [[34, 16], [28, 15], [22, 14], [16, 13], [10, 11]]) { peindre(c, rond(0, y, r, h), k, P.encre, 4); y -= h * 1.35; } etoile(c, 0, y - 6, 13, P.miel, 0.1, 3); }, // pièce montée
  (c, k) => { peindre(c, lisse([[-54, 0, 1], [-56, -34], [-30, -70], [0, -80], [30, -70], [56, -34], [54, 0, 1], [38, -14, 1], [0, -18], [-38, -14, 1]]), k, P.encre, 4); for (const x of [-30, -15, 0, 15, 30]) ligne(c, [[x * 0.6, -66], [x, -44], [x * 1.1, -24]], 'rgba(255,255,255,0.35)', 3); }, // coupe au bol
];
const ATOURS = [
  () => {},
  (c) => { for (const k of [-1, 1]) { peindre(c, lisse([[k * 24, 2], [k * 12, -10], [k * 34, -20], [k * 46, 0], [k * 34, 18], [k * 14, 12]]), '#ff7fa8', P.encre, 4); remplir(c, rond(k * 26, 2, 11, 9), 'rgba(43,30,58,0.8)'); remplir(c, rond(k * 26 - 4, -2, 3.4), '#ffffff'); } ligne(c, [[-10, 0], [10, 0]], P.encre, 5); }, // lunettes de star
  (c) => { peindre(c, lisse([[0, 24], [16, 20], [34, 26], [54, 12, 1], [50, 34], [26, 42], [0, 32], [-26, 42], [-50, 34], [-54, 12, 1], [-34, 26], [-16, 20]]), '#3a2c34', P.encre, 3); }, // moustache
  (c) => { for (const k of [-1, 1]) peindre(c, lisse([[0, 62, 1], [k * 34, 44], [k * 38, 82], [0, 64, 1]]), '#ef5a70', P.encre, 4); peindre(c, rond(0, 63, 9), P.miel, P.encre, 4); }, // nœud papillon
  (c) => { for (const k of [-1, 1]) { for (const [x, y] of [[-8, -4], [8, -4], [0, 8]]) remplir(c, rond(k * 35 + x * 0.7, 12 + y * 0.7, 5), '#ff7fa0'); for (const i of [-1, 0, 1]) ligne(c, [[k * (22 + i * 6), -8], [k * (24 + i * 9), -18]], P.encre, 3); } peindre(c, lisse([[-11, 24, 1], [0, 20], [11, 24, 1], [0, 34]]), '#e0405c', P.encre, 2.6); }, // maquillé
];
const AVIS = ['Je suis sublime. Évidemment.', 'Même ma mère va pleurer.', 'On dirait Harry au réveil.', 'J\'ai froid aux oreilles.', 'Personne ne doit savoir.', 'C\'est moi, ou je vole ?'];
const salon = {
  nom: 'Le salon de Pipou', energie: 0, fond: ['#8c4c78', '#f4b4b4'], consigne: 'Coiffe Pipou comme tu veux. Le ridicule est conseillé.',
  creer: () => ({ c: 0, k: rng.int(1, 5), a: 0, n: 0, ciseaux: 0, fin: 0, avis: rng.int(0, AVIS.length - 1) }),
  coupe: (i) => ({ x: 78 + (i % 2) * 92, y: 146 + (i >> 1) * 94 }), teinte: (i) => ({ x: 40 + i * 37, y: 462 }), atour: (i) => ({ x: 736 + (i % 2) * 100, y: 146 + (i >> 1) * 94 }),
  maj(s, dt, p, o) {
    s.ciseaux = Math.max(0, s.ciseaux - dt);
    if (s.fin) { if ((s.fin += dt) > 4.6) s.fini = true; return; }
    if (!p.pressed) return;
    const change = () => { s.n++; s.ciseaux = 0.5; son.note(s.n % 9); o.eclat(450, 170, 14); };
    for (let i = 0; i < 6; i++) { if (dist(this.coupe(i), p) < 44) { s.c = i; change(); return; } if (dist(this.teinte(i), p) < 20) { s.k = i; change(); return; } }
    for (let i = 0; i < 5; i++) if (dist(this.atour(i), p) < 44) { s.a = i; change(); return; }
    if (sur(p, DEFAIRE)) { s.c = (s.c + rng.int(1, 5)) % 6; s.k = rng.int(0, 5); s.a = rng.int(0, 4); change(); return; }
    if (sur(p, FINI) && s.n > 1) { s.fin = 0.01; son.palier(); o.eclat(450, 250, 50); }
  },
  dessin(c, s, t) {
    peindre(c, rond(450, 290, 196, 208), P.miel, P.encre, 6); peindre(c, rond(450, 290, 174, 186), '#cfeaf4', P.encre, 4); remplir(c, rond(370, 180, 40, 12, -0.7), 'rgba(255,255,255,0.7)');
    if (s.fin) for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * 0.4; etoile(c, 450 + Math.cos(a) * 200, 290 + Math.sin(a) * 206, 12, i % 2 ? P.creme : P.rose, t + i, 3); }
    const v = s.ciseaux ? Math.sin(s.ciseaux * 40) * 4 : 0, x = 450 + v, y = 486;
    dessinerLoup(c, x, y, 2.05, t, 'assis', { sansOmbre: true, joie: s.fin > 0 });
    surTete(c, x, y, 2.05, t, () => { COUPES[s.c](c, POILS[s.k]); ATOURS[s.a](c); });
    peindre(c, lisse([[250, 540, 1], [290, 470], [380, 448], [520, 448], [610, 470], [650, 540, 1]]), '#fff3dc', P.encre, 5); for (let i = 0; i < 9; i++) remplir(c, rond(310 + i * 35, 480 + (i % 2) * 24, 6), P.rose);
    if (s.fin) { dessinerBulle(c, 450, 148, t, AVIS[s.avis]); dessinerPipoute(c, 790, 512, 0.9, t, 'salut', { regard: -1 }); return; }
    for (let i = 0; i < 6; i++) { const q = this.coupe(i); peindre(c, rond(q.x, q.y, 40), i === s.c ? P.miel : P.creme, P.encre, i === s.c ? 6 : 4); c.save(); c.translate(q.x, q.y + 30); c.scale(0.5, 0.5); COUPES[i](c, POILS[s.k]); c.restore(); const z = this.teinte(i); peindre(c, rond(z.x, z.y, 15), POILS[i], P.encre, i === s.k ? 6 : 3); }
    for (let i = 0; i < 5; i++) { const q = this.atour(i); peindre(c, rond(q.x, q.y, 40), i === s.a ? P.miel : P.creme, P.encre, i === s.a ? 6 : 4); c.save(); c.translate(q.x, q.y - [0, 0, 18, 40, 2][i]); c.scale(0.62, 0.62); if (i) ATOURS[i](c); else { ligne(c, [[-18, -18], [18, 18]], P.encre, 8); ligne(c, [[18, -18], [-18, 18]], P.encre, 8); } c.restore(); }
    bouton(c, DEFAIRE, 'Au hasard !'); bouton(c, FINI, 'Et voilà !', s.n > 1);
  },
  avance: () => '',
};

// ---------- Les bulles de chewing-gum ----------
const GOMMES = ['#ff8fc0', '#8fd8f0', '#c8f08c', '#ffc46c', '#c89cf0'];
const chewing = {
  nom: 'Le chewing-gum', energie: 0, fond: ['#3f6c9c', '#f4c8a8'], consigne: 'Garde le doigt appuyé : la bulle gonfle. Jusqu\'à ce que…',
  creer: (corse) => ({ r: 0, max: rng.range(90, 170), n: 0, but: corse ? 10 : 5, k: rng.int(0, 4), colle: [], boum: 0, plus: 0 }),
  maj(s, dt, p, o) {
    if (s.boum) {
      if ((s.boum += dt) < 2.2) return;
      s.boum = 0; s.r = 0; s.max = rng.range(80, 190); s.k = (s.k + 1) % 5;
      if (s.n >= s.but) s.fini = true;
      return;
    }
    if (p.down && p.y > 80) {
      const avant = s.r; s.r += dt * (52 + s.r * 0.25);
      if (Math.floor(avant / 16) !== Math.floor(s.r / 16)) son.note(clamp(Math.floor(s.r / 20), 0, 8));
      if (s.r >= s.max) {
        s.boum = 0.01; s.n++; s.plus = Math.max(s.plus, Math.round(s.r)); son.prout(); son.palier(); o.eclat(480, 300, 60); o.mot(480, 130, s.r > 160 ? 'ÉNORME !' : s.r > 120 ? 'SPLASH !' : 'Plop !');
        for (let i = 0; i < 4 + s.r / 30; i++) s.colle.push({ x: rng.range(-52, 52), y: rng.range(-46, 44), r: rng.range(6, 13) * (0.7 + s.r / 200), k: s.k }); if (s.colle.length > 44) s.colle.splice(0, s.colle.length - 44);
      }
    } else if (s.r > 0) { const avant = s.r; s.r = Math.max(0, s.r - dt * 120); if (Math.floor(avant / 30) !== Math.floor(s.r / 30)) son.prout(); }
  },
  dessin(c, s, t) {
    for (let i = 0; i < 9; i++) { c.save(); c.translate(480, 300); c.rotate(i * TAU / 9 + t * 0.06); c.globalAlpha = 0.1; remplir(c, lisse([[0, 0, 1], [700, -120, 1], [700, 120, 1]]), '#ffffff'); c.restore(); } c.globalAlpha = 1;
    const v = s.boum && s.boum < 0.5 ? Math.sin(s.boum * 50) * 8 : 0, tend = s.r / s.max, tr = tend > 0.75 ? Math.sin(t * 50) * 2 * tend : 0;
    dessinerLoup(c, 480 + v + tr, 520, 2.6, t, 'assis', { joie: s.boum > 1 });
    surTete(c, 480 + v + tr, 520, 2.6, t, () => {
      for (const q of s.colle) peindre(c, rond(q.x, q.y, q.r, q.r * 0.8), GOMMES[q.k], P.encre, 1.6);
      for (const q of s.colle) remplir(c, rond(q.x - q.r * 0.3, q.y - q.r * 0.3, q.r * 0.25), 'rgba(255,255,255,0.8)');
      if (s.boum && s.boum < 2.2) { for (let i = 0; i < 8; i++) { const a = i * TAU / 8; peindre(c, rond(Math.cos(a) * 34, 8 + Math.sin(a) * 28, 17 + (i % 3) * 4), GOMMES[s.k], P.encre, 2); } remplir(c, rond(0, 8, 44, 36), GOMMES[s.k]); for (const k of [-1, 1]) { peindre(c, rond(k * 20, 2, 11, 13), '#ffffff', P.encre, 2.4); remplir(c, rond(k * 20, 2, 4, 5), P.encre); } remplir(c, rond(0, 15, 8, 6), P.encre); ligne(c, [[-10, 30], [0, 26], [10, 30]], P.encre, 3); }
    });
    if (s.r > 3 && !s.boum) { const X = 480 + tr, Y = 342 + s.r * 0.3, r = s.r + Math.sin(t * 8) * 1.5; peindre(c, rond(X, Y, r, r * 0.96), GOMMES[s.k], P.encre, 5); c.globalAlpha = 0.5; remplir(c, rond(X - r * 0.35, Y - r * 0.4, r * 0.24, r * 0.15, -0.6), '#ffffff'); remplir(c, rond(X + r * 0.3, Y + r * 0.35, r * 0.3, r * 0.2, -0.6), 'rgba(255,255,255,0.35)'); c.globalAlpha = 1; }
    if (s.boum > 0.9) dessinerBulle(c, 480, 170, t, ['J\'ai rien vu venir.', 'Ma barbe ! Ma belle barbe !', 'Encore une !', 'Ça colle aux yeux.', 'Goût fraise. Et moustache.'][s.n % 5]);
    dessinerPipoute(c, 120, 516, 0.8, t, s.boum ? 'salut' : 'repos', { regard: 1 });
  },
  avance: (s) => `${s.n} / ${s.but} explosions`,
};

// ---------- Le château de sable ----------
const SABLE = '#f0cf8c', SABLE_F = '#cfa45c';
const MOULES = [
  { h: 62, l: 46, solide: true, d: (c) => { ombrer(c, lisse([[-44, 0, 1], [-36, -50, 1], [36, -50, 1], [44, 0, 1]]), SABLE, () => remplir(c, rond(44, -10, 26, 50), SABLE_F)); for (const x of [-27, 0, 27]) carre(c, x - 9, -64, 18, 18, 3, SABLE, P.encre, 4); remplir(c, rond(0, -24, 8, 11), P.encre); } }, // tour
  { h: 44, l: 66, solide: true, d: (c) => { ombrer(c, lisse([[-66, 0, 1], [-60, -44, 1], [60, -44, 1], [66, 0, 1]]), SABLE, () => remplir(c, rond(0, 4, 70, 12), SABLE_F)); peindre(c, lisse([[-16, 0, 1], [-16, -20], [0, -32], [16, -20], [16, 0, 1]]), P.bois, P.encre, 4); } }, // mur
  { h: 74, l: 30, solide: true, d: (c) => { ombrer(c, lisse([[-32, 0, 1], [0, -78], [32, 0, 1]]), SABLE, () => remplir(c, rond(26, -10, 20, 50), SABLE_F)); for (const y of [-18, -40]) ligne(c, [[-18 - y * 0.2, y], [0, y + 6], [18 + y * 0.2, y]], SABLE_F, 4); } }, // cône
  { h: 60, l: 10, d: (c, t) => { ligne(c, [[0, 0], [0, -62]], P.encre, 8); ligne(c, [[0, 0], [0, -62]], P.creme, 3.4); peindre(c, lisse([[2, -62, 1], [26, -56 + Math.sin(t * 5) * 4], [46, -48 + Math.sin(t * 5 + 1) * 5, 1], [2, -34, 1]]), P.rose, P.encre, 4); } }, // drapeau
  { h: 0, l: 10, d: (c) => poser(c, objet('coquillage'), 0, -16, 1) },
  { h: 0, l: 10, d: (c) => { etoile(c, 0, -20, 22, '#ff9f70', 0.15, 4); for (const k of [-1, 1]) remplir(c, rond(k * 6, -21, 2.4, 3.2), P.encre); } },
];
const FARCES = [(c) => poser(c, objet('chaussette'), 0, -20, 1), (c) => { for (const k of [-1, 1]) { peindre(c, rond(k * 11, -14, 10), '#ffffff', P.encre, 3); remplir(c, rond(k * 11 + 2, -13, 4), P.encre); } }, (c) => { peindre(c, lisse([[-30, 0, 1], [-18, -20], [0, -26], [18, -20], [30, 0, 1]]), '#4fb08c', P.encre, 4); ligne(c, [[-20, -4], [-26, 22]], '#4fb08c', 7); ligne(c, [[16, -4], [22, 26]], '#4fb08c', 7); }, (c) => peindre(c, lisse([[0, -14], [16, -18], [40, -26, 1], [30, -4], [0, -4], [-30, -4], [-40, -26, 1], [-16, -18]]), '#3a2c34', P.encre, 3)];
const crabe = (c, t, rire) => { const b = Math.sin(t * 16) * 3; for (const s of [-1, 1]) { for (const d of [0, 10, 20]) ligne(c, [[s * 20, -14], [s * (36 + d * 0.3), -10 + b * (d % 20 ? 1 : -1)], [s * (42 - d * 0.3), 0]], P.encre, 5); ligne(c, [[s * 26, -26], [s * 42, -44 - (rire ? 14 + b * 2 : 0)]], P.encre, 7); peindre(c, lisse([[s * 40, -42 - (rire ? 14 : 0)], [s * 30, -62 - (rire ? 14 : 0)], [s * 44, -72 - (rire ? 14 : 0), 1], [s * 46, -58 - (rire ? 14 : 0), 1], [s * 58, -68 - (rire ? 14 : 0), 1], [s * 58, -48 - (rire ? 14 : 0)]]), '#ff7f6a', P.encre, 4); ligne(c, [[s * 9, -36], [s * 10, -50]], P.encre, 5); peindre(c, rond(s * 10, -54, 8), '#ffffff', P.encre, 3); remplir(c, rond(s * 10, -54, 3.4), P.encre); } peindre(c, rond(0, -22, 32, 20), '#ff7f6a', P.encre, 4.4); peindre(c, lisse([[-10, -22, 1], [10, -22, 1], [0, rire ? -6 : -14]]), '#8c2c44', P.encre, 3); };
const plage = {
  nom: 'Le château de sable', energie: 0, fond: ['#2c7ca8', '#d4f0e8'], consigne: 'Choisis un moule, touche la plage. Et surveille le crabe !',
  creer: () => ({ b: [], k: 0, crabe: null, n: 0, farce: 0, fin: 0 }),
  moule: (i) => ({ x: 78 + (i % 2) * 88, y: 150 + (i >> 1) * 94 }),
  maj(s, dt, p, o) {
    for (const b of s.b) if (b.y < b.sol) { b.v += 1500 * dt; b.y += b.v * dt; if (b.y >= b.sol) { b.y = b.sol; b.plop = 0.3; son.note(b.k); o.eclat(b.x, b.y, 8); } } else b.plop = Math.max(0, b.plop - dt);
    if (s.fin) { if ((s.fin += dt) > 4.6) s.fini = true; return; }
    const q = s.crabe;
    if (q) {
      const but = q.etat ? (q.sens > 0 ? 1040 : 210) : q.b.x, d = but - q.x; q.t += dt; q.rire = Math.max(0, q.rire - dt);
      if (!q.rire) q.x += Math.sign(d) * Math.min(Math.abs(d), (q.etat ? 190 : 110) * dt);
      if (!q.etat && Math.abs(d) < 3) { q.etat = 1; q.rire = 1; q.b.f = s.farce++ % FARCES.length; son.prout(); o.mot(q.x, 330, 'Hé hé hé !'); } else if (q.etat && !q.rire && Math.abs(d) < 3) s.crabe = null;
      if (p.pressed && Math.hypot(p.x - q.x, p.y - 474) < 52) { o.mot(q.x, 390, q.etat ? 'C\'est de l\'art !' : 'Repéré !'); son.palier(); o.eclat(q.x, 460, 20); q.etat = 1; q.rire = 0.7; return; }
    } else if (s.n >= 4 && s.n % 4 === 0 && s.b.some((b) => MOULES[b.k].solide && b.f === undefined)) { s.n++; s.crabe = { x: 1040, sens: 1, etat: 0, t: 0, rire: 0, b: rng.pick(s.b.filter((b) => MOULES[b.k].solide && b.f === undefined)) }; }
    if (!p.pressed) return;
    for (let i = 0; i < 6; i++) if (dist(this.moule(i), p) < 42) { s.k = i; son.page(); return; }
    if (sur(p, FINI) && s.b.length > 4) { s.fin = 0.01; son.palier(); o.eclat(490, 260, 60); return; }
    if (sur(p, DEFAIRE)) { if (s.b.length && s.crabe?.b !== s.b.at(-1)) s.b.pop(); son.page(); return; }
    if (p.x < 260 || p.x > 750 || p.y < 90 || s.b.length > 60) return;
    const m = MOULES[s.k]; let sol = 488, x = clamp(p.x, 310, 710);
    for (const b of s.b) { const z = MOULES[b.k]; if (z.solide && Math.abs(b.x - x) < (z.l + m.l) * 0.55) sol = Math.min(sol, b.sol - z.h + 4); }
    if (sol < 180) { o.mot(p.x, 130, 'Ça touche le ciel !'); son.refus(); return; }
    s.b.push({ x, y: Math.min(sol - 30, Math.max(100, p.y)), sol, v: 0, k: s.k, plop: 0 }); s.n++;
  },
  dessin(c, s, t) {
    lueur(c, 700, 130, 110, 0.9); peindre(c, rond(700, 130, 40), P.miel, P.encre, 5); for (const k of [-1, 1]) remplir(c, rond(700 + k * 12, 126, 4, 5), P.encre); ligne(c, [[690, 140], [700, 146], [710, 140]], P.encre, 3.4);
    for (const [y, k, v] of [[330, '#3f9cc0', 1], [366, '#5cb8cc', -1], [400, '#9fe0dc', 1.4]]) { c.beginPath(); c.moveTo(0, 560); for (let x = 0; x <= 960; x += 30) c.lineTo(x, y + Math.sin(x * 0.02 + t * v) * 7); c.lineTo(960, 560); c.fillStyle = k; c.fill(); }
    remplir(c, lisse([[-40, 450], [250, 426], [600, 432], [1000, 446], [1000, 600, 1], [-40, 600, 1]]), '#f7e0a8'); for (let i = 0; i < 40; i++) remplir(c, rond(hasard(i) * 960, 450 + hasard(i + 60) * 86, 2), '#e0bc78');
    for (const b of s.b) { const m = MOULES[b.k], e = b.plop ? Math.sin(b.plop * 22) * b.plop * 0.5 : 0; c.save(); c.translate(b.x, b.y); c.scale(1 + e, 1 - e); m.d(c, t + b.x); c.restore(); }
    for (const b of s.b) if (b.f !== undefined) { c.save(); c.translate(b.x, b.y - MOULES[b.k].h * (b.f === 1 ? 0.55 : b.f === 3 ? 0.3 : 1)); FARCES[b.f](c); c.restore(); }
    if (s.crabe) { c.save(); c.translate(s.crabe.x, 512 - (s.crabe.rire ? Math.abs(Math.sin(s.crabe.rire * 12)) * 18 : 0)); crabe(c, t, s.crabe.rire > 0 || s.crabe.etat); c.restore(); }
    if (s.fin) { const k = Math.min(1, s.fin); dessinerPipoute(c, 150 * k - 20, 516, 0.85, t, 'salut', { regard: 1 }); dessinerLoup(c, 960 - 110 * k, 516, 1.3, t, 'joie', { regard: -1 }); c.save(); c.translate(760, 530); c.scale(0.8, 0.8); crabe(c, t, true); c.restore(); dessinerBulle(c, 830, 300, t, s.farce ? 'Qui a mis une chaussette ?' : 'On emménage quand ?'); return; }
    for (let i = 0; i < 6; i++) { const q = this.moule(i); peindre(c, rond(q.x, q.y, 40), i === s.k ? P.miel : P.creme, P.encre, i === s.k ? 6 : 4); c.save(); c.translate(q.x, q.y + [18, 14, 20, 20, 14, 18][i]); c.scale(0.55, 0.55); MOULES[i].d(c, t); c.restore(); }
    dessinerLoup(c, 866, 362, 0.95, t, s.crabe ? 'joie' : 'assis', { regard: -1 });
    bouton(c, DEFAIRE, 'Retirer', s.b.length > 0); bouton(c, FINI, 'Admirer !', s.b.length > 4);
  },
  avance: () => '',
};

// ---------- La queue de Pipou ----------
const TOUFFES = 36, MERCIS_QUEUE = ['Encore.', 'Un peu à gauche.', 'Là. Juste là.', 'Je ne ronronne pas.', 'Ne le dis à personne.', 'Pas arrêter.'];
const queue = {
  nom: 'La queue de Pipou', energie: 0, fond: ['#5c4468', '#e8a884'], consigne: 'Caresse sa queue tout doucement, jusqu\'à ce qu\'elle soit toute douce.',
  creer: (corse) => ({ v: Array(TOUFFES).fill(0), tour: corse ? 2.2 : 1.1, t: 0, x: 0, y: 0, bien: 0, mot: 2, m: rng.int(0, MERCIS_QUEUE.length - 1), dit: null, ditT: 0, fin: 0 }),
  /** Un point de la queue : u le long (0 à 1), w en travers (-1 à 1). */
  point(s, u, w = 0) {
    const b = Math.sin(s.t * (1.6 + s.bien * 1.2) - u * 2.4) * (8 + s.bien * 16) * u, f = s.fin ? Math.min(1, s.fin / 1.4) : 0;
    const x = 300 + u * 520 - f * u * u * 130, y = 462 - Math.sin(u * 2.5) * 190 + u * 20 + b - f * u * 60, r = (30 + 66 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1))) * (u > 0.93 ? 1 - (u - 0.93) * 7 : 1);
    const dx = 520, dy = -Math.cos(u * 2.5) * 475 + 20, l = Math.hypot(dx, dy);
    return { x: x - (dy / l) * r * w, y: y + (dx / l) * r * w, r, a: Math.atan2(dy, dx) };
  },
  touffe: (i) => ({ u: 0.09 + (i / TOUFFES) * 0.84, w: [-0.55, 0.05, 0.6][i % 3] }),
  maj(s, dt, p, o) {
    s.t += dt; s.bien = Math.max(0, s.bien - dt * 0.35); s.ditT = Math.max(0, s.ditT - dt);
    if (s.fin) { if ((s.fin += dt) > 5) s.fini = true; return; }
    const d = p.down && !p.pressed ? Math.hypot(p.x - s.x, p.y - s.y) : 0; s.x = p.x; s.y = p.y;
    if (d < 1) return;
    let touche = false;
    for (let i = 0; i < TOUFFES; i++) { const z = this.touffe(i), q = this.point(s, z.u, z.w); if (Math.hypot(q.x - p.x, q.y - p.y) > 62) continue; touche = true; const avant = s.v[i]; s.v[i] = Math.min(1, avant + Math.min(d, 40) / (95 * s.tour)); if (avant < 1 && s.v[i] === 1) { son.note(i % 9); o.eclat(q.x, q.y, 4); } }
    if (!touche) return;
    s.bien = Math.min(1, s.bien + d / 900);
    if ((s.mot -= dt) <= 0) { s.mot = 2.6; s.dit = MERCIS_QUEUE[s.m++ % MERCIS_QUEUE.length]; s.ditT = 2.2; son.voix('loup'); }
    if (s.v.every((v) => v >= 1)) { s.fin = 0.01; s.ditT = 0; son.calin(); son.palier(); o.eclat(560, 300, 50); }
  },
  dessin(c, s, t) {
    remplir(c, rond(480, 520, 560, 70), '#8c4c5c'); peindre(c, rond(470, 504, 410, 30), '#f2c4b4', P.encre, 5);
    const tout = s.v.reduce((a, b) => a + b, 0) / TOUFFES, pts = []; for (let i = 0; i <= 44; i++) pts.push(this.point(s, i / 44));
    if (tout > 0.4) lueur(c, 580, 320, 320, (tout - 0.4) * 0.7);
    for (const q of pts) remplir(c, rond(q.x, q.y, q.r + 5), P.encre);
    const bout = this.point(s, 1); peindre(c, lisse([[bout.x - 6, bout.y - bout.r, 1], [bout.x + 62, bout.y + 8, 1], [bout.x - 6, bout.y + bout.r, 1]]), '#8a431f', P.encre, 5);
    for (let i = 44; i > 28; i--) remplir(c, rond(pts[i].x, pts[i].y, pts[i].r), '#8a431f');
    for (let i = 0; i < 32; i++) remplir(c, rond(pts[i].x, pts[i].y, i > 20 ? Math.min(pts[i].r, Math.hypot(pts[33].x - pts[i].x, pts[33].y - pts[i].y)) : pts[i].r), '#cb8044');
    const dents = []; for (let i = 0; i <= 8; i++) { const q = this.point(s, i % 2 ? 0.82 : 0.71, -0.99 + i * 0.2475); dents.push([q.x, q.y, 1]); } for (const w of [0.99, -0.99]) { const q = this.point(s, 0.5, w); dents.push([q.x, q.y, 1]); } remplir(c, lisse(dents), '#cb8044');
    for (let i = 0; i < TOUFFES; i++) {
      const z = this.touffe(i), q = this.point(s, z.u, z.w), v = s.v[i], sombre = z.u > 0.76;
      c.save(); c.translate(q.x, q.y); c.rotate(q.a + (1 - v) * Math.sin(i * 7.3) * 1.5);
      if (v < 0.96) { c.globalAlpha = 1 - v * 0.7; for (const k of [-1, 0, 1]) ligne(c, [[-8, k * 7], [8, k * 9 - 5], [20 + (i % 3) * 3, k * 15 - 11]], sombre ? '#5c2a12' : '#8f4d27', 4); }
      c.globalAlpha = v; for (const k of [-1, 0, 1]) ligne(c, [[-18, k * 8], [0, k * 8 + 3], [20, k * 8]], sombre ? '#b0643a' : '#eeb078', 3.4); c.restore();
      if (v >= 1 && (Math.floor(t * 1.5) + i) % 9 === 0) etoile(c, q.x, q.y - 8, 7, P.creme, t + i, 1.6);
    }
    dessinerLoup(c, 236, 500, 1.95, t, 'assis', { regard: 1, joie: s.bien > 0.25 || s.fin > 0, sansQueue: true, sansOmbre: true });
    if (s.bien > 0.3 || s.fin) for (let i = 0; i < 5; i++) { const k = (t * 0.4 + i / 5) % 1; c.globalAlpha = Math.sin(k * Math.PI); c.save(); c.translate(210 + i * 34 + Math.sin(t * 2 + i) * 10, 190 - k * 80); c.scale(1.1, 1.1); peindre(c, lisse([[0, 10, 1], [-11, -1], [-10, -10], [-3, -10], [0, -4, 1], [3, -10], [10, -10], [11, -1]]), P.rose, P.encre, 2.6); c.restore(); } c.globalAlpha = 1;
    dessinerPipoute(c, 872, 514, 0.75, t, s.fin ? 'salut' : 'repos', { regard: -1 });
    if (s.fin > 1) dessinerBulle(c, 290, 176, t, 'La plus douce de la forêt.'); else if (s.ditT > 0) dessinerBulle(c, 290, 176, t, s.dit);
  },
  avance: (s) => `${Math.round((s.v.reduce((a, b) => a + b, 0) / TOUFFES) * 100)} % douce`,
};

export const RIGOLOS = { savon, queue, chatouilles, salon, chewing, plage };
