// Petits jeux faciles : un geste, un sourire. On ne peut jamais perdre. Même forme que dans jeux.js.
import { rng, clamp, lerp } from '@kit/index.js';
import { P, dessinerPipoute, dessinerLoup, HEROS } from './personnages.js';
import { image, lune } from './decor.js';
import { imageHabitant } from './decor-suite.js';
import { dessinerGarcon } from './oracle.js';
import { PIECES } from './economie.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, TAU, dist, img, poser, objet, ecrire, carre, lueur } from './jeux-outils.js';

const habitant = (i) => img(`hab${i}`, () => imageHabitant(i));
const tirer = (n, sauf = []) => rng.shuffle(PIECES.map((_, k) => k).filter((k) => !sauf.includes(k))).slice(0, n);

const melange = (a, b, k) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`;
const CREU = [255, 248, 236], DORE = [240, 176, 84], GRILLE = [112, 66, 46];
const guimauve = {
  nom: 'Les guimauves', energie: 1, fond: ['#141a3c', '#4c3a5c'], consigne: 'Garde-la près du feu. Lâche quand elle est dorée.',
  creer: (corse) => ({ n: 0, but: corse ? 9 : 4, x: 480, y: 200, c: 0, mange: 0, feu: 0 }),
  maj(s, dt, p, o) {
    s.mange = Math.max(0, s.mange - dt);
    if (p.down) { s.x = lerp(s.x, clamp(p.x, 250, 710), 1 - Math.exp(-9 * dt)); s.y = lerp(s.y, clamp(p.y, 130, 400), 1 - Math.exp(-9 * dt)); const avant = s.c; s.c = Math.min(1.4, s.c + dt * clamp(1 - Math.hypot(s.x - 480, s.y - 370) / 220, 0, 0.75) * 0.75); if (avant < 0.6 && s.c >= 0.6) son.note(6); return; }
    if (s.c < 0.6) return;
    s.n++; s.mange = 1.2; o.mot(480, 150, s.c < 1.1 ? 'Dorée à point !' : 'Le loup l\'adore comme ça !'); o.eclat(s.x, s.y, 18); son.achat();
    Object.assign(s, { x: 480, y: 200, c: 0 });
    s.fini = s.n >= s.but;
  },
  dessin(c, s, t) {
    for (let i = 0; i < 50; i++) { c.globalAlpha = 0.6; remplir(c, rond((i * 197) % 960, 84 + ((i * 71) % 260), 1 + (i % 3) * 0.6), P.creme); } c.globalAlpha = 1;
    remplir(c, lisse([[-40, 410], [480, 396], [1000, 410], [1000, 600, 1], [-40, 600, 1]]), '#34506a');
    lueur(c, 480, 400, 340 + Math.sin(t * 7) * 12, 0.75);
    for (const [a, b] of [[[400, 476], [560, 446]], [[400, 446], [560, 476]]]) { ligne(c, [a, b], P.encre, 26); ligne(c, [a, b], P.bois, 18); }
    for (const [k, w, h] of [['#f0703c', 62, 130], [P.miel, 42, 92], ['#fff0b0', 22, 52]]) { const q = Math.sin(t * 9 + w) * 7; remplir(c, lisse([[480 - w, 440], [480 - w * 0.7, 440 - h * 0.5], [480 + q, 440 - h, 1], [480 + w * 0.7, 440 - h * 0.45], [480 + w, 440], [480, 462]]), k); }
    dessinerPipoute(c, 170, 500, 0.72, t, s.mange > 0 ? 'salut' : 'repos', { regard: 1 }); dessinerLoup(c, 790, 500, 1.2, t, s.mange > 0 ? 'joie' : 'assis', { miroir: true });
    ligne(c, [[222, 440], [s.x, s.y + 4]], P.encre, 8); ligne(c, [[222, 440], [s.x, s.y + 4]], P.bois, 4);
    const k = s.c < 0.8 ? melange(CREU, DORE, s.c / 0.8) : melange(DORE, GRILLE, (s.c - 0.8) / 0.6);
    if (s.c >= 0.6 && s.c < 1.1) lueur(c, s.x, s.y, 80, 0.7 + Math.sin(t * 6) * 0.2);
    carre(c, s.x - 27, s.y - 24, 54, 48, 15, k, P.encre, 4); for (const q of [-1, 1]) remplir(c, rond(s.x + q * 9, s.y - 3, 3, 4), P.encre); ligne(c, [[s.x - 6, s.y + 7], [s.x, s.y + 11], [s.x + 6, s.y + 7]], P.encre, 2.6);
    if (s.c >= 0.6) ecrire(c, s.c < 1.1 ? 'Lâche !' : 'Bien grillée !', s.x, s.y - 46, 21, P.miel);
  },
  avance: (s) => `${s.n} / ${s.but}`,
};

const intrus = {
  nom: 'L\'intrus', energie: 1, fond: ['#2c5a6c', '#78a888'], consigne: 'Un seul n\'est pas comme les autres. Touche-le.',
  creer(corse) { return { m: 1, total: corse ? 10 : 5, corse, ...this.grille(1, corse), pause: 0, non: -1, nonT: 0, aide: 0 }; },
  grille(m, corse) {
    const nb = Math.min(24, (corse ? 12 : 6) + m * 2), col = nb > 14 ? 8 : nb > 8 ? 5 : 4, [a, b] = tirer(2), i = rng.int(0, nb - 1), genre = m % 3;
    return { g: Array.from({ length: nb }, (_, k) => ({ o: k === i && genre === 1 ? b : a, rare: k === i && genre === 2 ? 1 : 0, tete: k === i && !genre ? Math.PI : 0, x: 480 + ((k % col) - (Math.min(col, nb) - 1) / 2) * 104, y: 300 + (Math.floor(k / col) - (Math.ceil(nb / col) - 1) / 2) * 108, f: rng.range(0, 6) })), i };
  },
  indice(s) { s.aide = 3; },
  maj(s, dt, p, o) {
    s.nonT = Math.max(0, s.nonT - dt); s.aide = Math.max(0, s.aide - dt);
    if (s.pause > 0) { if ((s.pause -= dt) <= 0) { if (s.m >= s.total) s.fini = true; else { s.m++; Object.assign(s, this.grille(s.m, s.corse)); } } return; }
    if (!p.pressed) return;
    const k = s.g.findIndex((q) => dist(q, p) < 48);
    if (k < 0) return;
    if (k === s.i) { s.pause = 1; s.aide = 0; son.palier(); o.eclat(s.g[k].x, s.g[k].y, 24); o.mot(s.g[k].x, s.g[k].y - 50, 'Trouvé !'); } else { s.non = k; s.nonT = 0.5; son.page(); }
  },
  dessin(c, s, t) {
    s.g.forEach((q, k) => {
      const x = q.x + (k === s.non ? Math.sin(t * 40) * s.nonT * 14 : 0), bon = k === s.i && (s.pause > 0 || s.aide > 0);
      carre(c, x - 45, q.y - 45, 90, 90, 20, bon ? P.miel : 'rgba(255,243,220,0.9)', P.encre, 4);
      c.save(); c.translate(x, q.y); c.rotate(q.tete + Math.sin(t * 2 + q.f) * 0.06); poser(c, objet(PIECES[q.o].objet, q.rare), 0, 0, 1.12); c.restore();
    });
  },
  avance: (s) => `${s.m} / ${s.total}`,
};

const differences = {
  nom: 'Les différences', energie: 1, fond: ['#5c3e5c', '#b08078'], consigne: 'Les deux étagères se ressemblent. Touche ce qui change.',
  creer(corse) {
    const nb = corse ? 8 : 5, g = tirer(12), d = rng.shuffle(g.map((_, i) => i)).slice(0, nb), autres = tirer(4, g);
    return { a: g.map((o) => ({ o, r: 0 })), b: g.map((o, i) => { const k = d.indexOf(i); return k < 0 ? { o, r: 0 } : k % 3 === 0 ? { o: autres[(k / 3) | 0], r: 0 } : k % 3 === 1 ? null : { o, r: 1 + (k % 2) }; }), d, vus: [], aide: 0, rate: 0, fin: 0 };
  },
  place: (i, cote) => ({ x: 122 + (i % 4) * 98 + cote * 466, y: 172 + Math.floor(i / 4) * 124 }),
  indice(s) { s.aide = 2.5; },
  maj(s, dt, p, o) {
    s.aide = Math.max(0, s.aide - dt); s.rate = Math.max(0, s.rate - dt);
    if (s.vus.length === s.d.length) { if ((s.fin += dt) > 1) s.fini = true; return; }
    if (!p.pressed) return;
    for (let i = 0; i < 12; i++) for (const k of [0, 1]) if (dist(this.place(i, k), p) < 50 && !s.vus.includes(i)) {
      if (s.d.includes(i)) { s.vus.push(i); s.aide = 0; son.achat(); for (const q of [0, 1]) { const z = this.place(i, q); o.eclat(z.x, z.y, 12); } } else { s.rate = 0.4; son.page(); }
      return;
    }
  },
  dessin(c, s, t) {
    const cache = s.d.find((i) => !s.vus.includes(i));
    for (const k of [0, 1]) {
      carre(c, 58 + k * 466, 100, 420, 400, 22, k ? '#8a6a8c' : '#7c6a94', P.encre, 5);
      for (let r = 0; r < 3; r++) carre(c, 68 + k * 466, 210 + r * 124, 400, 13, 5, P.bois, P.encre, 4);
      (k ? s.b : s.a).forEach((q, i) => {
        const z = this.place(i, k), y = z.y + 5;
        if (q) { c.save(); c.translate(z.x, y); c.rotate(Math.sin(t * 2 + i) * 0.04); poser(c, objet(PIECES[q.o].objet, q.r), 0, 0, 1.12); c.restore(); }
        if (s.vus.includes(i)) peindre(c, rond(z.x, y, 45), null, P.lueur, 6); else if (s.aide && i === cache) peindre(c, rond(z.x, y, 45 + Math.sin(t * 8) * 4), null, P.miel, 5);
      });
    }
  },
  avance: (s) => `${s.vus.length} / ${s.d.length}`,
};

const RANGS = [440, 368, 296, 224, 152];
const nenuphars = {
  nom: 'Ploc traverse l\'étang', energie: 1, fond: ['#1f5a78', '#4a9c94'], consigne: 'Touche un nénuphar proche. Ploc saute dessus.',
  creer(corse) { return { p: [1, 2, 3].flatMap((r) => Array.from({ length: 3 }, (_, i) => ({ r, bx: 190 + i * 290 + rng.range(-30, 30), a: rng.range(60, 115), v: rng.range(0.35, 0.6), f: rng.range(0, 6), fleur: rng.chance(0.4), x: 0 }))), r: 0, sens: 1, sur: null, x: 480, y: RANGS[0], saut: null, n: 0, but: corse ? 6 : 3, t: 0, dit: 0 }; },
  maj(s, dt, p, o) {
    s.t += dt; s.dit = Math.max(0, s.dit - dt);
    for (const q of s.p) q.x = q.bx + Math.sin(s.t * q.v + q.f) * q.a;
    if (s.saut) {
      const j = s.saut; j.t += dt / 0.5;
      const bx = j.q ? j.q.x : j.x1;
      s.x = lerp(j.x0, bx, Math.min(1, j.t)); s.y = lerp(j.y0, RANGS[j.r], Math.min(1, j.t));
      if (j.t < 1) return;
      s.r = j.r; s.sur = j.q; s.saut = null; son.note(s.r * 2); o.eclat(s.x, s.y + 10, 8);
      if (s.sur?.fleur) { s.sur.fleur = false; o.mot(s.x, s.y - 60, 'Une fleur !'); son.achat(); }
      if (s.r === (s.sens > 0 ? 4 : 0)) { s.sens *= -1; s.n++; son.palier(); o.eclat(s.x, s.y, 30); for (const q of s.p) if (rng.chance(0.4)) q.fleur = true; s.fini = s.n >= s.but; }
      return;
    }
    if (s.sur) s.x = s.sur.x;
    if (!p.pressed) return;
    const part = (r, q, x1) => { s.saut = { r, q, x1, x0: s.x, y0: s.y, t: 0 }; son.page(); };
    const q = s.p.find((z) => z !== s.sur && Math.abs(z.r - s.r) <= 1 && Math.hypot(p.x - z.x, (p.y - RANGS[z.r]) * 1.4) < 72);
    if (q) { if (Math.abs(q.x - s.x) < 270) part(q.r, q); else if (!s.dit) { s.dit = 1.2; o.mot(q.x, RANGS[q.r] - 40, 'Un peu loin, attends'); } return; }
    if (s.r === 3 && p.y < 190) part(4, null, clamp(p.x, 120, 840)); else if (s.r === 1 && p.y > 405) part(0, null, clamp(p.x, 120, 840));
  },
  dessin(c, s, t) {
    c.globalAlpha = 0.3; for (let i = 0; i < 12; i++) { const x = (i * 97 + t * 9) % 980, y = 200 + (i % 5) * 52; ligne(c, [[x - 20, y], [x, y - 4], [x + 20, y]], '#ffffff', 3); } c.globalAlpha = 1;
    remplir(c, lisse([[-40, 78, 1], [1000, 78, 1], [1000, 168], [700, 178], [300, 166], [-40, 176]]), '#6fa86a'); remplir(c, lisse([[-40, 432], [300, 422], [700, 430], [1000, 420], [1000, 600, 1], [-40, 600, 1]]), '#6fa86a');
    for (let i = 0; i < 7; i++) poser(c, objet('fleur'), 60 + i * 140, i % 2 ? 108 : 500, 0.7);
    for (const q of s.p) {
      const y = RANGS[q.r] + 14 + Math.sin(t * 1.6 + q.f) * 2, proche = !s.saut && q !== s.sur && Math.abs(q.r - s.r) === 1 && Math.abs(q.x - s.x) < 270;
      if (proche) { c.globalAlpha = 0.4 + Math.sin(t * 4) * 0.15; peindre(c, rond(q.x, y, 68, 29), null, P.miel, 6); c.globalAlpha = 1; }
      ombrer(c, lisse([[q.x, y, 1], [q.x + 56, y - 12], [q.x + 40, y + 17], [q.x, y + 23], [q.x - 46, y + 16], [q.x - 54, y - 8], [q.x - 14, y - 22], [q.x + 34, y - 20, 1]]), '#57a06c', () => remplir(c, rond(q.x, y + 22, 60, 12), '#3f7f58'));
      if (q.fleur) { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; peindre(c, rond(q.x - 26 + Math.cos(a) * 9, y - 8 + Math.sin(a) * 6, 8, 5, a), P.rose, P.encre, 2.4); } remplir(c, rond(q.x - 26, y - 8, 5), P.miel); }
    }
    const h = s.saut ? Math.sin(Math.min(1, s.saut.t) * Math.PI) * 62 : 0;
    poser(c, habitant(2), s.x, s.y - 34 - h + Math.sin(t * 3) * (h ? 0 : 1.5), 0.9);
  },
  avance: (s) => `${s.n} / ${s.but} traversées`,
};

const crepes = {
  nom: 'La pile de crêpes', energie: 1, fond: ['#6c4a5c', '#e0a880'], consigne: 'Touche pour lâcher la crêpe. Même de travers, c\'est bon.',
  creer: (corse) => ({ p: [], but: corse ? 16 : 9, h: corse ? 18 : 26, t: 0, chute: null, miam: 0 }),
  x: (s) => 480 + Math.sin(s.t * (0.9 + s.p.length * 0.05)) * 230,
  maj(s, dt, p, o) {
    s.miam = Math.max(0, s.miam - dt);
    if (s.chute) {
      const k = s.chute, sol = 462 - s.p.length * s.h; k.v += 1500 * dt; k.y += k.v * dt;
      if (k.y < sol) return;
      const d = k.x - 480;
      if (Math.abs(d) > 130) { s.miam = 1.2; o.mot(k.x, 400, 'Miam ! Une pour le loup'); son.calin(); } else { s.p.push({ x: k.x, k: s.p.length % 3 }); o.eclat(k.x, sol, 10); son.note(Math.min(8, s.p.length)); if (Math.abs(d) < 16) { o.mot(480, sol - 40, 'Pile au milieu !'); son.achat(); } }
      s.chute = null; s.fini = s.p.length >= s.but;
      return;
    }
    s.t += dt;
    if (p.pressed) { s.chute = { x: this.x(s), y: 150, v: 0 }; son.page(); }
  },
  crepe(c, x, y, k) { ombrer(c, rond(x, y, 104, 19), ['#f0bc6c', '#e8ac58', '#f4c880'][k], () => remplir(c, rond(x, y + 11, 106, 13), '#c8843c')); c.globalAlpha = 0.35; remplir(c, rond(x - 34, y - 4, 22, 5), '#b87434'); remplir(c, rond(x + 30, y + 1, 28, 5), '#b87434'); c.globalAlpha = 1; },
  dessin(c, s, t) {
    carre(c, -10, 492, 980, 70, 4, P.bois, P.encre, 5); peindre(c, rond(480, 484, 190, 20), P.creme, P.encre, 5);
    dessinerLoup(c, 820, 500, 1.3, t, s.miam ? 'joie' : 'assis', { miroir: true }); dessinerPipoute(c, 130, 500, 0.74, t, 'salut', { regard: 1 });
    s.p.forEach((q, i) => this.crepe(c, q.x + Math.sin(t * 2) * i * 0.35, 462 - i * s.h, q.k));
    if (s.p.length) { const q = s.p.at(-1), y = 462 - (s.p.length - 1) * s.h - 12; if (s.p.length >= s.but - 1) { carre(c, q.x - 15, y - 14, 30, 18, 5, '#fff0a0', P.encre, 3); } }
    if (s.chute) this.crepe(c, s.chute.x, s.chute.y, s.p.length % 3);
    else { const x = this.x(s); ligne(c, [[x + 90, 138], [x + 190, 116]], P.encre, 20); ligne(c, [[x + 90, 138], [x + 190, 116]], P.bois, 12); ombrer(c, lisse([[x - 112, 134, 1], [x + 112, 134, 1], [x + 84, 164], [x - 84, 164]]), '#5c5370', () => {}); this.crepe(c, x, 132, s.p.length % 3); c.globalAlpha = 0.25; ligne(c, [[x, 180], [x, 452 - s.p.length * s.h]], P.creme, 3); c.globalAlpha = 1; }
  },
  avance: (s) => `${s.p.length} / ${s.but}`,
};

// Les trois chapeaux ont toujours la même couleur, sinon elle suffit à gagner. Elle change à chaque manche.
const CHAPEAUX = [P.canard, '#8a5aa8', '#b04a5e'];
const chapeaux = {
  nom: 'Les trois chapeaux', energie: 1, fond: ['#3c2c5c', '#8a6a98'], consigne: 'Suis le chapeau qui cache la petite lune.',
  creer(corse) { return { c: [0, 1, 2], l: rng.int(0, 2), m: 1, total: corse ? 7 : 4, corse, etat: 'montre', t: 0, reste: 0, ech: null, choix: -1, sur: 0 }; },
  indice(s) { if (s.etat === 'choix') s.sur = 2.5; },
  x: (s, i) => { const e = s.ech, k = e ? Math.min(1, e.t) : 0, u = k * k * (3 - 2 * k), bx = (j) => 230 + j * 250; if (!e || (i !== e.a && i !== e.b)) return [bx(s.c[i]), 0]; const o = i === e.a ? e.b : e.a; return [lerp(bx(s.c[i]), bx(s.c[o]), u), Math.sin(u * Math.PI) * (i === e.a ? 46 : -34)]; },
  maj(s, dt, p, o) {
    s.t += dt; s.sur = Math.max(0, s.sur - dt);
    if (s.etat === 'montre' && s.t > 1.7) Object.assign(s, { etat: 'melange', t: 0, reste: 2 + s.m + (s.corse ? 2 : 0), choix: -1 });
    if (s.etat === 'melange') {
      if (!s.ech) { if (s.reste-- > 0) { const [a, b] = rng.shuffle([0, 1, 2]); s.ech = { a, b, t: 0 }; son.page(); } else s.etat = 'choix'; return; }
      if ((s.ech.t += dt / Math.max(0.5, 0.85 - s.m * 0.05)) >= 1) { const { a, b } = s.ech; [s.c[a], s.c[b]] = [s.c[b], s.c[a]]; s.ech = null; }
      return;
    }
    if (s.etat === 'bon' && s.t > 1.5) { if (s.m >= s.total) s.fini = true; else Object.assign(s, { m: s.m + 1, etat: 'montre', t: 0, l: rng.int(0, 2), choix: -1 }); }
    if (s.etat === 'rate' && s.t > 1.8) Object.assign(s, { etat: 'montre', t: 0, choix: -1 });
    if (s.etat !== 'choix' || !p.pressed || p.y < 190) return;
    const i = [0, 1, 2].find((j) => Math.abs(p.x - this.x(s, j)[0]) < 100);
    if (i === undefined) return;
    s.choix = i; s.t = 0;
    if (i === s.l) { s.etat = 'bon'; son.palier(); o.eclat(this.x(s, i)[0], 400, 30); o.mot(this.x(s, i)[0], 200, 'Coucou !'); } else { s.etat = 'rate'; son.note(1); o.mot(this.x(s, i)[0], 230, 'Vide ! Regarde bien'); }
  },
  dessin(c, s, t) {
    dessinerGarcon(c, 330, 330, 0.95, 'viggo', { joie: s.etat === 'bon', baguetteA: -1 }); dessinerGarcon(c, 630, 330, 0.95, 'harry', { joie: s.etat === 'bon' });
    carre(c, 60, 426, 840, 130, 20, P.bois, P.encre, 6); remplir(c, rond(480, 440, 390, 16), '#8a5638');
    const leve = (i) => ((s.etat === 'montre' && i === s.l) || (s.etat === 'bon' && i === s.l) ? Math.min(1, s.t * 3) * (s.etat === 'montre' ? Math.min(1, Math.max(0, (1.7 - s.t) * 3)) : 1) : s.etat === 'rate' ? (i === s.choix ? Math.min(1, s.t * 3) : i === s.l ? clamp((s.t - 0.7) * 3, 0, 1) : 0) : 0);
    for (const i of [0, 1, 2].sort((a, b) => this.x(s, a)[1] - this.x(s, b)[1])) {
      const [x, dy] = this.x(s, i), h = leve(i), y = 440 + dy * 0.5;
      if (h && i === s.l) lune(c, x, y - 34, 30, t, 1);
      c.save(); c.translate(x, y - h * 120); c.rotate(h * 0.16); ombrer(c, lisse([[-58, -10, 1], [-34, -86], [8, -150, 1], [24, -132], [34, -80], [58, -10, 1]]), CHAPEAUX[(s.m - 1) % 3], () => remplir(c, rond(48, -40, 26, 90), 'rgba(43,30,58,0.25)')); peindre(c, rond(0, -8, 98, 17), CHAPEAUX[(s.m - 1) % 3], P.encre, 5); ligne(c, [[-49, -30], [0, -24], [49, -30]], P.miel, 9); etoile(c, 0, -28, 14, P.creme, 0.1, 3); c.restore();
      if (s.sur && i === s.l) etoile(c, x, y - 178, 15 + Math.sin(t * 8) * 4, P.lueur, t, 3);
    }
    ecrire(c, { montre: 'Elle est là !', melange: 'Suis-la des yeux…', choix: 'Où est-elle ?', bon: '', rate: '' }[s.etat], 480, 120, 26, P.creme);
  },
  avance: (s) => `${s.m} / ${s.total}`,
};

const DEPART = { x: 190, y: 372 }, G = 760;
const panier = {
  nom: 'Les chaussettes du loup', energie: 1, fond: ['#34607c', '#c8a488'], consigne: 'Tire vers l\'arrière, puis lâche pour lancer dans le panier.',
  creer: (corse) => ({ n: 0, but: corse ? 9 : 4, b: null, tire: null, px: 690, aide: 0, rebond: 0 }),
  vitesse: (s, p) => { const v = { x: (s.tire.x - p.x) * 4.4, y: (s.tire.y - p.y) * 4.4 }, m = Math.hypot(v.x, v.y); if (m > 950) { v.x *= 950 / m; v.y *= 950 / m; } return v; },
  maj(s, dt, p, o) {
    s.rebond = Math.max(0, s.rebond - dt);
    const b = s.b;
    if (b) {
      const y0 = b.y; b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 6;
      if (b.vy > 0 && y0 < 372 && b.y >= 372 && Math.abs(b.x - s.px) < 66 + s.aide) { s.n++; s.aide = 0; s.b = null; s.rebond = 0.8; son.palier(); o.eclat(s.px, 370, 26); o.mot(s.px, 270, 'Dedans !'); s.px = rng.range(470, 780); s.fini = s.n >= s.but; return; }
      if (b.y > 500 || b.x > 1010 || b.x < -50) { s.b = null; s.aide = Math.min(60, s.aide + 14); son.page(); o.mot(clamp(b.x, 140, 820), 440, 'Encore une !'); }
      return;
    }
    if (p.pressed && p.y > 80) s.tire = { x: p.x, y: p.y, dx: p.x, dy: p.y };
    if (!s.tire) return;
    if (p.down) { s.tire.dx = p.x; s.tire.dy = p.y; return; }
    const v = this.vitesse(s, { x: s.tire.dx, y: s.tire.dy });
    s.tire = null;
    if (Math.hypot(v.x, v.y) > 180) { s.b = { ...DEPART, vx: v.x, vy: v.y, a: 0 }; son.note(4); }
  },
  chaussette(c, x, y, a) { c.save(); c.translate(x, y); c.rotate(a); peindre(c, lisse([[-12, -24, 1], [12, -24, 1], [12, 2], [26, 10], [22, 24], [-4, 22], [-12, 8]]), P.rose, P.encre, 4); ligne(c, [[-11, -12], [11, -12]], P.creme, 5); peindre(c, lisse([[14, 8], [26, 12], [20, 23], [10, 20]]), P.canardPale, P.encre, 3); c.restore(); },
  dessin(c, s, t) {
    remplir(c, lisse([[-40, 470], [480, 460], [1000, 470], [1000, 600, 1], [-40, 600, 1]]), '#b87868');
    dessinerPipoute(c, 120, 490, 0.78, t, s.tire ? 'magie' : 'repos', { regard: 1 });
    dessinerLoup(c, s.px + 122, 500, 1.2, t, s.rebond ? 'joie' : 'assis', { miroir: true });
    const bx = s.px, w = 66 + s.aide * 0.6;
    ombrer(c, lisse([[bx - w, 372, 1], [bx + w, 372, 1], [bx + w - 18, 436], [bx - w + 18, 436]]), P.bois, () => { for (let i = -3; i < 4; i++) ligne(c, [[bx + i * 22 - 10, 372], [bx + i * 22 + 10, 440]], P.boisFonce, 4); }); peindre(c, rond(bx, 372, w, 11), P.boisFonce, P.encre, 4);
    if (s.tire) { const v = this.vitesse(s, { x: s.tire.dx, y: s.tire.dy }); for (let i = 1; i < 15; i++) { const k = i * 0.075; c.globalAlpha = 1 - i / 17; remplir(c, rond(DEPART.x + v.x * k, DEPART.y + v.y * k + (G * k * k) / 2, 6 - i * 0.2), P.creme); } c.globalAlpha = 1; }
    if (s.b) this.chaussette(c, s.b.x, s.b.y, s.b.a); else { const v = s.tire && this.vitesse(s, { x: s.tire.dx, y: s.tire.dy }); this.chaussette(c, DEPART.x - (v ? v.x * 0.05 : 0), DEPART.y - (v ? v.y * 0.05 : 0) + (v ? 0 : Math.sin(t * 3) * 4), 0); }
  },
  avance: (s) => `${s.n} / ${s.but}`,
};

// Les images du puzzle, 480 x 360
const SCENES = [
  (c) => { lueur(c, 350, 100, 170, 0.8); lune(c, 350, 100, 56, 1, 1); remplir(c, rond(240, 400, 380, 120), '#57966f'); dessinerPipoute(c, 170, 335, 0.95, 1, 'salut'); dessinerLoup(c, 340, 335, 1.3, 1, 'joie'); },
  (c) => { for (const [x, y, s] of [[70, 70, 1.4], [410, 60, 1.2], [240, 40, 1.6]]) poser(c, objet('etoile'), x, y, s); remplir(c, rond(240, 400, 380, 110), '#8a6a5c'); dessinerGarcon(c, 130, 335, 1.1, 'viggo', { joie: true, baguetteA: -1 }); dessinerGarcon(c, 350, 335, 1.1, 'harry', { joie: true }); poser(c, objet('champignon'), 240, 310, 1.3); },
  (c) => { lune(c, 90, 90, 50, 1, 1); for (const [x, y] of [[300, 60], [420, 120], [240, 130]]) poser(c, objet('nuage'), x, y, 1.6); dessinerPipoute(c, 270, 310, 1.15, 1, 'balai', { loupSurBalai: true }); },
  (c) => { remplir(c, rond(240, 400, 380, 130), '#7fae72'); for (let i = 0; i < 6; i++) poser(c, habitant(i), 80 + (i % 3) * 160, 130 + (i > 2 ? 150 : 0), 1.15); },
];
const imageScene = (i) => img(`scene${i}${HEROS.qui ?? ''}`, () => image(480, 360, (c) => { const g = c.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, ['#2c3a78', '#5a3c70', '#3c3070', '#78b0c0'][i]); g.addColorStop(1, ['#b08ab0', '#e0a088', '#e09a9c', '#f0e0a8'][i]); c.fillStyle = g; c.fillRect(0, 0, 480, 360); SCENES[i](c); }, 2));
const puzzle = {
  nom: 'Le puzzle', energie: 1, fond: ['#4c4468', '#a88a94'], consigne: 'Fais glisser chaque morceau à sa place.',
  creer(corse) {
    const col = corse ? 6 : 4, lig = corse ? 4 : 3, w = 480 / col, h = 360 / lig, bords = corse ? 3 : 2, places = [];
    for (const x0 of [4, 716 + 4]) for (let y = 0; y < lig; y++) for (let x = 0; x < bords; x++) places.push({ x: x0 + (x + 0.5) * (232 / bords), y: 116 + (y + 0.5) * h });
    const ordre = rng.shuffle(places);
    return { scene: rng.int(0, SCENES.length - 1), w, h, col, m: Array.from({ length: col * lig }, (_, i) => ({ i, bx: 240 + ((i % col) + 0.5) * w, by: 116 + (Math.floor(i / col) + 0.5) * h, ...ordre[i], mis: false })), pris: null, dx: 0, dy: 0, aide: 0, fin: 0 };
  },
  indice(s) { s.aide = 3; },
  maj(s, dt, p, o) {
    s.aide = Math.max(0, s.aide - dt);
    if (s.m.every((q) => q.mis)) { if ((s.fin += dt) > 1.2) s.fini = true; return; }
    if (p.pressed) { for (let k = s.m.length - 1; k >= 0 && !s.pris; k--) { const q = s.m[k]; if (!q.mis && Math.abs(p.x - q.x) < s.w / 2 && Math.abs(p.y - q.y) < s.h / 2) { s.pris = q; s.dx = q.x - p.x; s.dy = q.y - p.y; s.m.splice(k, 1); s.m.push(q); son.page(); } } return; }
    const q = s.pris;
    if (!q) return;
    if (p.down) { q.x = clamp(p.x + s.dx, 30, 930); q.y = clamp(p.y + s.dy, 100, 510); return; }
    s.pris = null;
    if (Math.hypot(q.x - q.bx, q.y - q.by) < Math.min(s.w, s.h) * 0.45) { q.x = q.bx; q.y = q.by; q.mis = true; son.note(s.m.filter((z) => z.mis).length); o.eclat(q.x, q.y, 12); s.m.sort((a, b) => b.mis - a.mis); if (s.m.every((z) => z.mis)) son.lune(); }
  },
  dessin(c, s, t) {
    const im = imageScene(s.scene), f = im.c.width / 480;
    carre(c, 232, 108, 496, 376, 12, '#2b2444', P.encre, 5);
    c.globalAlpha = s.aide ? 0.5 : 0.13; c.drawImage(im.c, 240, 116, 480, 360); c.globalAlpha = 1;
    for (const q of s.m) {
      const g = q === s.pris ? 1.06 : 1, w = s.w * g, h = s.h * g, sx = (q.i % s.col) * s.w, sy = Math.floor(q.i / s.col) * s.h;
      if (q === s.pris) { c.fillStyle = 'rgba(20,14,40,0.35)'; c.fillRect(q.x - w / 2 + 8, q.y - h / 2 + 10, w, h); }
      c.drawImage(im.c, sx * f, sy * f, s.w * f, s.h * f, q.x - w / 2, q.y - h / 2, w, h);
      if (!s.fin) { c.lineWidth = q.mis ? 1.5 : 4; c.strokeStyle = q.mis ? 'rgba(43,30,58,0.4)' : q === s.pris ? P.miel : P.creme; c.strokeRect(q.x - w / 2, q.y - h / 2, w, h); }
    }
    if (s.fin) lueur(c, 480, 296, 330, Math.sin(Math.min(1, s.fin) * Math.PI) * 0.5);
  },
  avance: (s) => `${s.m.filter((q) => q.mis).length} / ${s.m.length}`,
};

const GC = 11, GL = 6, GQ = 68;
const familles = {
  nom: 'Les familles', energie: 1, fond: ['#24506c', '#8a7ab0'], consigne: 'Touche les objets pareils qui se touchent. Ils partent ensemble.',
  creer(corse) { const s = { k: tirer(corse ? 5 : 4), g: [], n: 0, but: corse ? 160 : 70, gros: 0 }; s.g = Array.from({ length: GC * GL }, () => ({ o: rng.int(0, s.k.length - 1), dy: 0 })); this.melanger(s); return s; },
  groupe(s, i) { const o = s.g[i].o, vu = new Set([i]), f = [i]; for (const a of f) { const x = a % GC, v = []; if (x) v.push(a - 1); if (x < GC - 1) v.push(a + 1); if (a >= GC) v.push(a - GC); if (a < GC * (GL - 1)) v.push(a + GC); for (const b of v) if (!vu.has(b) && s.g[b].o === o) { vu.add(b); f.push(b); } } return f; },
  melanger(s) { while (!s.g.some((_, i) => this.groupe(s, i).length > 2)) for (const q of s.g) q.o = rng.int(0, s.k.length - 1); },
  maj(s, dt, p, o) {
    for (const q of s.g) if (q.dy < 0) q.dy = Math.min(0, q.dy + dt * 620);
    if (!p.pressed) return;
    const x = Math.floor((p.x - 480) / GQ + GC / 2), y = Math.floor((p.y - 300) / GQ + GL / 2);
    if (x < 0 || y < 0 || x >= GC || y >= GL) return;
    const f = this.groupe(s, x + y * GC);
    if (f.length < 2) { son.page(); return; }
    for (const i of f) o.eclat(480 + ((i % GC) - (GC - 1) / 2) * GQ, 300 + (Math.floor(i / GC) - (GL - 1) / 2) * GQ, 4);
    s.n += f.length; son.note(Math.min(8, f.length)); if (f.length > 7) { o.mot(p.x, p.y - 40, `Famille de ${f.length} !`); son.achat(); }
    const part = new Set(f);
    for (let cx = 0; cx < GC; cx++) {
      const reste = []; for (let cy = GL - 1; cy >= 0; cy--) if (!part.has(cx + cy * GC)) reste.push([s.g[cx + cy * GC], cy]);
      for (let cy = GL - 1, k = 0; cy >= 0; cy--, k++) { const [q, de] = reste[k] ?? [{ o: rng.int(0, s.k.length - 1), dy: 0 }, reste.length - k - 1]; q.dy = Math.min(q.dy, 0) - (cy - de) * GQ; s.g[cx + cy * GC] = q; }
    }
    this.melanger(s);
    s.fini = s.n >= s.but;
  },
  dessin(c, s, t) {
    const x0 = 480 - (GC * GQ) / 2, y0 = 300 - (GL * GQ) / 2;
    carre(c, x0 - 10, y0 - 8, GC * GQ + 20, GL * GQ + 16, 22, 'rgba(43,30,58,0.45)', P.encre, 5);
    c.save(); c.beginPath(); c.rect(x0 - 8, y0 - 4, GC * GQ + 16, GL * GQ + 8); c.clip();
    s.g.forEach((q, i) => { const x = x0 + ((i % GC) + 0.5) * GQ, y = y0 + (Math.floor(i / GC) + 0.5) * GQ + q.dy; remplir(c, rond(x, y, 30), ['rgba(240,144,156,0.35)', 'rgba(247,187,79,0.35)', 'rgba(168,240,208,0.35)', 'rgba(181,146,220,0.4)', 'rgba(95,178,198,0.4)'][q.o]); poser(c, objet(PIECES[s.k[q.o]].objet), x, y, 0.86); });
    c.restore();
  },
  avance: (s) => `${Math.min(s.n, s.but)} / ${s.but}`,
};

export const FACILES = { guimauve, intrus, differences, nenuphars, crepes, chapeaux, panier, puzzle, familles };
