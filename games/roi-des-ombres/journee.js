// Ma journée : ce que tu as fait aujourd'hui, comparé à hier. Le compte est tenu tout seul, jour après jour.
import { ESP, MONDES } from './donnees.js';
import { icone } from './parure.js';
import { melange } from './decor.js';
import { halo } from './trait.js';

const NOMBRES = ['portails', 'tues', 'gardiens', 'niveaux', 'armes', 'or', 'joue'];
const minuit = (t) => { const d = new Date(t); return Math.floor((t - d.getTimezoneOffset() * 60000) / 86400000); };
const vide = (j) => ({ j, portails: 0, tues: 0, gardiens: 0, niveaux: 0, armes: 0, or: 0, joue: 0, ombres: [], top: null });
const propre = (q) => {
  if (!q || typeof q !== 'object' || !Number.isFinite(q.j)) return null;
  const v = vide(q.j);
  for (const k of NOMBRES) v[k] = Math.max(0, +q[k] || 0);
  v.ombres = Array.isArray(q.ombres) ? q.ombres.filter((id) => ESP[id]) : [];
  v.top = q.top && typeof q.top.s === 'string' && typeof q.top.k === 'string' ? q.top : null;
  return v;
};

export function creerJournee({ ctx, S, M, o, horloge = Date.now }) {
  const { txt, cadre, court, W, H, PAL, CARTE, DOUX, cartes, notes } = o;
  let orVu = NaN;
  S.jour = propre(S.jour);
  S.hier = propre(S.hier);
  /** Le jour en cours. À minuit, il devient « hier » ; si l'horloge recule, on garde le jour ouvert. */
  function ici() {
    const j = minuit(horloge());
    if (!S.jour) S.jour = vide(j);
    else if (j > S.jour.j) { S.hier = S.jour.j === j - 1 ? S.jour : null; S.jour = vide(j); }
    return S.jour;
  }
  // Le plus beau moment : le plus fort gagne, le plus récent à égalité.
  const POIDS = {
    eveil: () => 9, siegeGagne: () => 7, leve: ({ id }) => 3 + ESP[id].rar * 1.5, donjonFini: (r) => (r.gagne ? 5 : 0), duelFini: (r) => (r.gagne ? 5 : 0),
    evolue: () => 4, corrompt: () => 4, portail: (p) => ((p - 1) % 5 ? 0 : 3.5), tenue: () => 3.4, tourGagne: () => 3.2, arme: (d) => (d.mieux ? 2.5 : 2), niveau: (n) => (n % 10 ? 0 : 1),
  };
  function note(k, d) {
    const q = ici();
    if (k === 'mort') { q.tues++; if (d.e.boss && !d.e.special) q.gardiens++; } else if (k === 'portail') { if (d > 1) q.portails++; } else if (k === 'niveau') q.niveaux++; else if (k === 'arme') q.armes++; else if (k === 'leve') { if (!q.ombres.includes(d.id)) q.ombres.push(d.id); } else if (k === 'absence') { q.or += d.or; orVu = S.or; }
    const p = POIDS[k]?.(d) ?? 0;
    if (!p || (q.top && q.top.p > p)) return;
    const l = notes[k]?.(d);
    if (l) q.top = { p, k: l[0], s: l[1] };
  }
  let attend = 0;
  let q = null;
  /** À chaque pas : le temps joué, et l'or qui entre (ce qu'on dépense ne compte pas). */
  function maj(dt) {
    if (!q || (attend -= dt) <= 0) { attend = 1; q = ici(); }
    q.joue += dt;
    if (S.or > orVu) q.or += S.or - orVu;
    orVu = S.or;
  }

  // ---------- L'écran ----------
  const duree = (s) => (s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`);
  const entier = (n) => court(n);
  const CASES = [
    ['Portails passés', 'portails', 'carte', entier], ['Monstres vaincus', 'tues', 'armes', entier],
    ['Gardiens vaincus', 'gardiens', 'duel', entier], ['Niveaux gagnés', 'niveaux', 'heros', entier],
    ['Armes trouvées', 'armes', 'armes', entier], ['Or gagné', 'or', 'album', entier],
    ['Temps de jeu', 'joue', 'journal', duree], ['Compagnons apprivoisés', 'ombres', 'ombres', (l) => String(l.length)],
  ];
  const nb = (v) => (Array.isArray(v) ? v.length : v);
  function ecran(t) {
    const a = ici(); const z = S.hier;
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    halo(ctx, W / 2, 250, 420, PAL.primary, 0.22);
    txt('Ma journée', 26, 44, 36, PAL.fg, 'left', 900);
    txt(z ? 'En vert : mieux qu’hier' : 'Reviens demain pour comparer avec aujourd’hui', 26, 80, 17, z ? '#8dffb0' : DOUX, 'left', 700);
    CASES.forEach(([nom, k, ic, ecrit], i) => {
      const x = 24 + (i % 2) * 250; const y = 100 + Math.floor(i / 2) * 88;
      const mieux = !!z && nb(a[k]) > nb(z[k]) && ecrit(a[k]) !== ecrit(z[k]);
      cadre(x, y, 242, 80, CARTE, mieux ? '#8dffb0' : '#ffffff28', 11, mieux ? 2.2 : 1.5);
      icone(ctx, ic, x + 31, y + 40, 31, mieux ? '#8dffb0' : '#8f84c0');
      txt(nom, x + 58, y + 18, 15, DOUX, 'left', 700, 176);
      txt(ecrit(a[k]), x + 58, y + 45, 27, mieux ? '#8dffb0' : '#ffffff', 'left', 900, 176);
      if (z) txt(`hier : ${ecrit(z[k])}`, x + 232, y + 66, 14, DOUX, 'right', 700, 170);
    });
    txt('Ton plus beau moment', 26, 474, 19, PAL.secondary, 'left', 900);
    cadre(24, 490, 492, 62, CARTE, PAL.secondary, 11, 2.2);
    if (a.top) { icone(ctx, a.top.k, 56, 521, 30, PAL.secondary); txt(a.top.s, 84, 522, 21, '#ffffff', 'left', 800, 418); } else txt('Il est encore à écrire', W / 2, 522, 20, DOUX, 'center', 700);
    txt('Compagnons apprivoisés aujourd’hui', 26, 584, 19, '#8ff0e4', 'left', 900);
    const l = a.ombres.slice(-4);
    if (!l.length) { cadre(24, 600, 492, 62, CARTE, '#ffffff28', 11, 1.5); txt('Aucun pour l’instant. Le bestiaire te dit où chercher.', W / 2, 632, 18, DOUX, 'center', 700, 470); return; }
    l.forEach((id, i) => {
      const n = l.length; const x = W / 2 + (i - (n - 1) / 2) * 124; const h = 2.5 * Math.sin(t * 1.8 + i);
      halo(ctx, x, 720, 90, melange(MONDES[M.chasse.lieu(id)].lueur, '#139c90', 0.5), 0.4);
      ctx.drawImage(cartes().mini(ESP[id], !!S.ombres[id]), x - 57, 606 + h, 114, 172);
      txt(ESP[id].nom, x, 758 + h, 13, '#ffffff', 'center', 900, 104);
    });
    if (a.ombres.length > 4) txt(`et ${a.ombres.length - 4} de plus`, W / 2, 800, 17, DOUX, 'center', 700);
  }
  return { note, maj, ecran, ici };
}
