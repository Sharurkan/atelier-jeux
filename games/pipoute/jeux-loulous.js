// La bataille de polochons : Viggo et Harry contre Pipou. Rien à rater, des plumes partout, et tout le monde finit au lit.
import { rng, clamp } from '@kit/index.js';
import { P, HEROS, leFrere, dessinerPipoute, dessinerLoup } from './personnages.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ligne, etoile, carre, ecrire, TAU } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';
import { coeur } from './enquete-decors.js';

/** Qui se bat. Chez Pipoute : les loulous contre Pipou. Chez les loulous : celui qui joue (toujours le premier) contre tous les autres. */
const COTE = { viggo: 170, harry: 790, loup: 480 };
const equipe = () => (HEROS.joueur ? [[HEROS.joueur, 130], ['loup', 375], ['pipoute', 630], [leFrere(), 838]] : ['viggo', 'harry', 'loup'].map((q) => [q, COTE[q]])).map(([id, x]) => ({ id, x, y: id === 'loup' ? 486 : 500 }));
const CRIS = { pipoute: ['Mon chapeau !', 'Une plume dans le nez !', 'Attends un peu, toi !'], viggo: ['Raté ! Ah non.', 'Mes cheveux !', 'Hé hé !'], harry: ['Encore !', 'Hi hi hi !', 'Même pas mal !'], loup: ['Ouf !', 'J\'en ai dans la barbe.', 'C\'est la guerre !', 'Qui a lancé ça ?', 'Je suis un loup, pas une cible !'] };
const COULEURS = { viggo: P.miel, harry: '#9fd4ea', loup: P.rose, pipoute: '#b592dc' };
const polochon = (c, x, y, a, k) => { c.save(); c.translate(x, y); c.rotate(a); peindre(c, lisse([[-42, -24, 1], [0, -20], [42, -24, 1], [37, 0], [42, 24, 1], [0, 20], [-42, 24, 1], [-37, 0]]), k, P.encre, 4.5); for (const q of [-18, 0, 18]) remplir(c, rond(q, 0, 4), 'rgba(255,255,255,0.75)'); c.restore(); };
const plume = (c, x, y, a, s = 1) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); peindre(c, lisse([[-12, 0, 1], [-2, -6], [12, 0, 1], [-2, 6]]), '#ffffff', '#b9aecb', 1.6); ligne(c, [[-15, 0], [7, 0]], '#b9aecb', 1.2); c.restore(); };

export const polochons = {
  nom: 'La bataille de polochons', energie: 0, fond: ['#3c3468', '#b0809c'], consigne: 'Touche Viggo, Harry ou Pipou : il lance son polochon.',
  creer: (corse) => ({ qui: equipe(), n: 0, but: corse ? 30 : 15, v: [], touche: [0, 0, 0, 0], repos: [0, 0, 0, 0], plumes: [], sol: [], tete: 0, auto: 2.5, cri: 0, dit: null, fin: 0 }),
  lancer(s, i, vers = -1) {
    if (s.repos[i] > 0 || s.fin) return;
    const autres = s.qui.map((_, k) => k).filter((k) => k !== i), loup = s.qui.findIndex((q) => q.id === 'loup');
    const j = vers >= 0 ? vers : i !== loup && rng.chance(0.75) && !HEROS.joueur ? loup : rng.pick(i !== loup && !HEROS.joueur ? autres.filter((k) => k !== loup) : autres);
    s.repos[i] = HEROS.joueur && !i ? 0.4 : 0.8; s.v.push({ i, j, t: 0, a: rng.range(0, 6), h: rng.range(130, 190) }); son.filante();
  },
  maj(s, dt, p, o) {
    for (let i = 0; i < s.qui.length; i++) { s.touche[i] = Math.max(0, s.touche[i] - dt); s.repos[i] = Math.max(0, s.repos[i] - dt); }
    if (s.dit && (s.dit.t -= dt) <= 0) s.dit = null;
    for (const q of s.plumes) { q.t += dt; q.vy = Math.min(48, q.vy + 190 * dt); q.vx *= 1 - dt * 1.6; q.x += (q.vx + Math.sin(q.t * 3 + q.a) * 34) * dt; q.y += q.vy * dt; if (q.y > q.sol && s.sol.length < 70) s.sol.push({ x: q.x, y: q.sol, a: q.a }); }
    s.plumes = s.plumes.filter((q) => q.y <= q.sol);
    if (s.fin) { const avant = s.fin; s.fin += dt; if (avant < 1.6 && s.fin >= 1.6) son.motDoux(); if (s.fin > 6.5) s.fini = true; return; }
    for (const v of s.v) {
      if ((v.t += dt / 0.6) < 1) continue;
      const q = s.qui[v.j]; s.touche[v.j] = 0.5; s.n++; son.note(rng.int(0, 5)); if (q.id === 'loup') { s.tete = Math.min(9, s.tete + 1); son.voix('loup'); }
      for (let i = 0; i < 12; i++) s.plumes.push({ x: q.x, y: q.y - 130, vx: rng.range(-190, 190), vy: rng.range(-210, -30), a: rng.range(0, 6), t: 0, sol: rng.range(494, 534) });
      if (!s.dit && s.cri++ % 2 === 0) s.dit = { i: v.j, texte: rng.pick(CRIS[q.id]), t: 1.5 };
    }
    s.v = s.v.filter((v) => v.t < 1);
    if (s.n >= s.but) { if (!s.v.length) { s.fin = 0.01; o.eclat(480, 260, 40); } return; }
    if ((s.auto -= dt) <= 0) { s.auto = rng.range(2.6, 4.2); this.lancer(s, rng.int(HEROS.joueur ? 1 : 0, s.qui.length - 1)); }
    if (!p.pressed || p.y < 90) return;
    const i = s.qui.findIndex((q) => Math.abs(p.x - q.x) < (q.id === 'loup' ? 140 : 110));
    if (HEROS.joueur) this.lancer(s, 0, i > 0 ? i : -1); else if (i >= 0) this.lancer(s, i);
  },
  dessin(c, s, t) {
    // La chambre : fenêtre, guirlande, tapis
    carre(c, 400, 92, 160, 150, 26, '#141a44', P.encre, 6); remplir(c, rond(505, 150, 30), '#fff1c4'); for (const [x, y] of [[430, 130], [452, 196], [530, 212]]) etoile(c, x, y, 5, P.creme, 0.1, 0); ligne(c, [[480, 92], [480, 242]], P.bois, 7); ligne(c, [[400, 167], [560, 167]], P.bois, 7);
    for (let i = 0; i < 9; i++) { const x = 40 + i * 110, y = 96 + Math.sin(i * 1.4) * 8; if (x > 380 && x < 580) continue; remplir(c, rond(x, y, 16), 'rgba(255,220,130,0.3)'); etoile(c, x, y, 9, P.miel, t * 0.3 + i, 2.5); }
    remplir(c, lisse([[-40, 440], [480, 430], [1000, 440], [1000, 600, 1], [-40, 600, 1]]), '#7c5578'); peindre(c, rond(480, 500, 330, 34), '#c8708c', P.encre, 5); c.lineWidth = 4; c.strokeStyle = '#f2b8c8'; c.stroke(rond(480, 500, 292, 25));
    for (const q of s.sol) plume(c, q.x, q.y, q.a);
    if (s.fin > 1) { this.dodo(c, s, t); return; }
    for (let i = 0; i < s.qui.length; i++) { const k = s.touche[i], q = s.qui[i], g = q.x > 480, L = HEROS.joueur && i ? 0.94 : 1.05; if (q.id === 'loup') continue; const lance = s.repos[i] > 0.5; c.save(); c.translate(q.x, q.y - Math.abs(Math.sin(t * 5 + i * 2)) * 8); c.rotate((k ? Math.sin(k * 30) * 0.16 : 0) + (lance ? (g ? -0.18 : 0.18) : 0)); if (q.id === 'pipoute') dessinerPipoute(c, 0, 0, 0.8, t, k > 0 || lance ? 'salut' : 'repos', { regard: -1 }); else loulou(c, q.id, 0, 0, L, k > 0 || lance, g ? -1 : 1); if (!lance && !s.v.some((v) => v.i === i)) polochon(c, g ? -62 : 62, -92, g ? 0.5 : -0.5, COULEURS[q.id]); c.restore(); }
    const l = s.qui.findIndex((q) => q.id === 'loup'), k = s.touche[l]; c.save(); c.translate(s.qui[l].x, s.qui[l].y); c.rotate(k ? Math.sin(k * 28) * 0.1 : 0); c.scale(1 + k * 0.1, 1 - k * 0.16); dessinerLoup(c, 0, 0, HEROS.joueur ? 1.5 : 1.75, t, k || s.repos[l] > 0.5 ? 'joie' : 'assis', { sansOmbre: true, regard: Math.sin(t) > 0 ? 1 : -1 });
    for (let i = 0; i < s.tete; i++) plume(c, (i % 2 ? 1 : -1) * (18 + (i * 37) % 70), -110 - (i * 53) % 130, i * 1.3, 1.1); c.restore();
    for (const v of s.v) { const a = s.qui[v.i], b = s.qui[v.j], u = v.t, x = a.x + (b.x - a.x) * u, y = a.y - 130 + (b.y - a.y) * u - Math.sin(u * Math.PI) * v.h; polochon(c, x, y, v.a + u * TAU, COULEURS[a.id]); }
    for (const q of s.plumes) plume(c, q.x, q.y, q.a + Math.sin(q.t * 3) * 0.6);
    if (s.dit) dessinerBulle(c, s.qui[s.dit.i].x, s.qui[s.dit.i].id === 'loup' ? 236 : 262, t, s.dit.texte, 40);
  },
  dodo(c, s, t) {
    const k = clamp(s.fin - 1, 0, 1); c.globalAlpha = k;
    carre(c, 170, 250, 620, 190, 30, P.boisFonce, P.encre, 6); for (const x of [320, 640]) peindre(c, rond(x, 352, 92, 46), P.creme, P.encre, 4.5);
    const penche = (x, a, f) => { c.save(); c.translate(x, 496); c.rotate(a + Math.sin(t * 1.6) * 0.012); f(); c.restore(); }, J = HEROS.joueur;
    if (J) { // tout le monde au lit : celui qui joue au milieu du câlin, entre Pipoute et Pipou
      penche(228, 0.08, () => dessinerPipoute(c, 0, 0, 0.8, t, 'dodo', { sansOmbre: true })); penche(672, -0.1, () => loulou(c, leFrere(), 0, 0, 0.98, true, -1)); penche(372, 0.1, () => loulou(c, J, 0, -10, 1.06, true, 1));
    } else { loulou(c, 'viggo', 320, 496, 0.98, true); loulou(c, 'harry', 640, 496, 0.98, true, -1); }
    carre(c, 178, 412, 604, 116, 26, P.canard, P.encre, 6); ligne(c, [[184, 436], [776, 436]], P.creme, 14); for (let i = 0; i < 8; i++) etoile(c, 222 + i * 74, 482 + (i % 2) * 18, 9, P.miel, i, 0);
    dessinerLoup(c, J ? 520 : 480, 452, 1.35, t, 'dodo', { sansOmbre: true }); if (!J) dessinerPipoute(c, 878, 520, 0.82, t, 'salut', { regard: -1 });
    if (J) for (let i = 0; i < 5; i++) { const u = (t * 0.22 + i / 5) % 1; c.globalAlpha = k * Math.sin(u * Math.PI); coeur(c, [300, 430, 560, 370, 500][i] + Math.sin(t + i) * 10, 330 - u * 120, 1 + (i % 2) * 0.4, '#f0708c'); }
    c.globalAlpha = k;
    for (let i = 0; i < 6; i++) { const u = (t * 0.35 + i / 6) % 1, x = [350, 520, 670][i % 3]; c.globalAlpha = k * Math.sin(u * Math.PI); ecrire(c, 'z', x + u * 26, 290 - u * 90, 20 + u * 16, P.creme); }
    c.globalAlpha = 1; if (s.fin > 2.2) dessinerBulle(c, s.fin > 4.6 ? (J ? 540 : 480) : J ? 228 : 850, J ? 268 : s.fin > 4.6 ? 330 : 318, t, s.fin > 4.6 ? 'Dernière fois… zzz… que je gagne.' : 'Bonne nuit, mes loulous.', 30);
  },
  avance: (s) => `${Math.min(s.n, s.but)} / ${s.but} poufs`,
};
