// Deux écrans à regarder : la carte des mondes et les ombres en cartes à collectionner.
import { MONDES, ESPECES, MYTHES, PANTHEON, mondeDe, ESP, RARETES, ELEMENTS, nomEvolue } from './donnees.js';
import { decor, decorPret, dessineDecor, melange } from './decor.js';
import { dessineMonstre } from './monstres.js';
import { halo, ligne, dur, TAU } from './trait.js';
import { icone, rarete } from './parure.js';
import { taille, largeur, milieu, echelleVraie, HEROS } from './boss.js';
import { TUNING } from './logique.js';
import { decorDieu, FACES } from './decors-dieux.js';
import { dieuPret } from './pantins-mythes.js';

const HB = 124; // hauteur d'un monde sur la carte
const Y0 = 92;

export function creerCartes({ ctx, S, M, W, H, LOOK, PAL, AURA, look, txt, txtBord, vue, court, pct, nomForme, DONS }) {
  // ---------- Carte des mondes ----------
  const vignettes = new Map();
  let charge = false;
  /** Les décors sont chargés un par un, le monde en cours en dernier pour qu'il reste prêt à jouer. */
  async function vignette(m) {
    if (vignettes.has(m)) return;
    await decorPret(m.fond);
    const v = Object.assign(document.createElement('canvas'), { width: W, height: 560 });
    dessineDecor(v.getContext('2d'), decor(m, LOOK), 0);
    vignettes.set(m, v);
  }
  async function ouvre() {
    if (charge) return;
    charge = true;
    const ici = M.monde(S.portail);
    for (const m of [...MONDES.filter((x) => x !== ici), ici]) await vignette(m);
    await decorPret(ici.fond);
    charge = false;
  }
  function etoile(x, y, on, t) {
    if (on) halo(ctx, x, y, 34, '#8ff0ff', 0.7 + 0.2 * Math.sin(t * 2.4));
    const r = 15;
    dur(ctx, [x, y - r, x + 4, y - 4, x + r, y, x + 4, y + 4, x, y + r, x - 4, y + 4, x - r, y, x - 4, y - 4]);
    if (on) { ctx.fillStyle = '#e9fdff'; ctx.fill(); } else { ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff60'; ctx.stroke(); }
  }
  function carte(t) {
    ctx.fillStyle = '#0a0718';
    ctx.fillRect(0, 0, W, H);
    const base = M.cycle(S.portail) * 30;
    const loin = Math.max(S.meilleur, S.portail);
    txt('Carte des mondes', 26, 40, 36, PAL.fg, 'left', 900);
    const ciel = S.eveils >= TUNING.constellation.eveils;
    let nb = 0; for (let i = 0; i < 6; i++) nb += (S.ciel.e >> i) & 1;
    txt(ciel ? (S.ciel.n ? `Constellation ${nb} / 6  ·  attaque, vie et or +${Math.round(S.ciel.n * M.pasCiel() * 100)} %` : `Constellation ${nb} / 6  ·  un gardien, une étoile`) : base ? `Voyage ${base / 30 + 1}  ·  les gardiens sont revenus plus forts` : 'Six mondes, six gardiens', 26, 72, 17, '#b9b0d8', 'left', 600, 296);
    let hx = 0; let hy = 0;
    for (let i = 0; i < 6; i++) { // le premier monde en bas, on grimpe
      const m = MONDES[i];
      const y = Y0 + (5 - i) * HB;
      const p0 = base + i * 5 + 1;
      const vu = loin >= p0;
      const ici = S.portail >= p0 && S.portail < p0 + 5;
      const fini = loin >= p0 + 5;
      ctx.save();
      dur(ctx, [0, y + 18, W, y - 10, W, y + HB - 14, 0, y + HB + 14]);
      ctx.clip();
      const v = vignettes.get(m);
      ctx.fillStyle = m.plans[2];
      ctx.fillRect(0, y - 20, W, HB + 40);
      if (v) ctx.drawImage(v, 0, 250, W, HB + 40, 0, y - 20, W, HB + 40);
      ctx.fillStyle = vu ? (ici ? '#0a071838' : '#0a071870') : '#0a0718e0';
      ctx.fillRect(0, y - 20, W, HB + 40);
      if (!vu) for (let k = 0; k < 5; k++) halo(ctx, 60 + k * 110 + Math.sin(t * 0.4 + k + i) * 30, y + 60 + 20 * Math.sin(k * 2 + t * 0.3), 90, '#4a3d80', 0.5, 34); // brume
      if (vu) halo(ctx, 440, y + 58, 86, fini ? '#139c90' : m.lueur, 0.55);
      ctx.drawImage(gardien(m.boss, vu), 350, y - 14, 180, 128);
      ctx.restore();
      ligne(ctx, ici ? m.lueur : '#0a0718', ici ? 4 : 6, 0, y + 18, W, y - 10);
      if (ici) ligne(ctx, m.lueur, 4, 0, y + HB + 14, W, y + HB - 14);
      txtBord(vu ? m.nom : 'Monde inconnu', 24, y + 48, vu ? 26 : 23, vu ? '#ffffff' : '#8a80b0', 'left');
      txt(`Portails ${p0} à ${p0 + 4}`, 25, y + 74, 16, vu ? '#ffffffd0' : '#8a80b0', 'left', 700);
      if (ciel) etoile(262, y + 92, (S.ciel.e >> i) & 1, t + i);
      for (let k = 0; k < 5; k++) { // cinq portails, le dernier au gardien
        const x = 34 + k * 40;
        const f = loin > p0 + k;
        const n = S.portail === p0 + k;
        ctx.beginPath(); ctx.arc(x, y + 98, n ? 9 : 6, 0, TAU);
        ctx.fillStyle = n ? '#ffffff' : f ? '#ffc65c' : '#ffffff30'; ctx.fill();
        if (k < 4) ligne(ctx, f ? '#ffc65c' : '#ffffff30', 2.5, x + 9, y + 98, x + 31, y + 98);
        if (n) { hx = x; hy = y + 98; }
      }
      const e = ESP[m.boss];
      if (vu) txtBord(e.nom, 440, y + 106, 16, '#ffffff');
      if (fini) { cadreVaincu(500, y + 26); }
    }
    if (hx) { const r = 14 + 5 * Math.sin(t * 4); ctx.beginPath(); ctx.arc(hx, hy, r, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = PAL.secondary; ctx.stroke(); }
  }
  const pret = (id) => (ESP[id].mythe ? dieuPret(id) : ''); // l'image d'un dieu arrive après : sa vignette est alors refaite
  /** Dessine l'ombre entière dans une case, les pieds en (0, 0). */
  function pose1(c, id, w, h, o) {
    const e = ESP[id];
    const v = echelleVraie(id) || 1;
    const k = Math.min(w / (largeur(id) * v), h / (HEROS * taille(id)));
    c.save();
    c.scale(-k, k);
    c.translate(-milieu(id) * v, 0);
    dessineMonstre(c, e, { t: 1, a: 0, ombre: true, forme: 0, ...o, echelle: v / (e.boss ? 1.5 : 1) });
    c.restore();
  }
  const gardien = (id, vu, coul = '#4a4170') => vue(`carte${id}${vu}${coul}${pret(id)}`, 180, 128, (g) => {
    g.translate(90, 124);
    pose1(g, id, 168, 112, { sansRuban: true });
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!vu) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = coul; g.fillRect(0, 0, 400, 300); }
  });
  function cadreVaincu(x, y) {
    ctx.beginPath(); ctx.arc(x, y, 13, 0, TAU); ctx.fillStyle = '#2f8f5b'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ligne(ctx, '#ffffff', 3.5, x - 6, y, x - 1, y + 5, x + 6, y - 5);
  }

  // ---------- Une ombre en carte ----------
  const CW = 400; const CH = 610; const CX = W / 2; const CY = 402;
  const pose = { x: 0, y: 0 };
  // Ce qui la fait vivre : elle cligne des yeux, et rugit quand on la montre ou qu'on la touche.
  const vie = { id: '', t: 0, clin: 2, u: -1, appui: -1, x: 0, y: 0 };
  const RUGIT = 1; // secondes
  /** id : l'ombre montrée. Dit vrai au moment où elle se met à rugir. */
  function anime(dt, p, id) {
    if (vie.id !== id) { vie.id = id; vie.t = 0; vie.clin = 1.8; vie.u = -1; vie.appui = -1; }
    const avant = vie.t;
    vie.t += dt;
    vie.clin -= dt;
    if (vie.clin < -0.17) vie.clin = 1.6 + 2.6 * Math.abs(Math.sin(vie.t * 7.3)); // jamais au même rythme
    let part = avant < 0.45 && vie.t >= 0.45; // elle se présente
    if (p.pressed && p.y > 100 && p.y < 710) { vie.appui = 0; vie.x = p.x; vie.y = p.y; } else if (vie.appui >= 0) {
      vie.appui += dt;
      if (Math.abs(p.x - vie.x) + Math.abs(p.y - vie.y) > 18 || vie.appui > 0.35) vie.appui = -1; // le doigt penche la carte
      else if (!p.down) { vie.appui = -1; part = true; }
    }
    if (part && vie.u >= 0) part = false;
    if (part) vie.u = 0;
    else if (vie.u >= 0 && (vie.u += dt / RUGIT) >= 1) vie.u = -1;
    return part;
  }
  /** Le doigt penche la carte ; sans lui, elle respire. */
  function maj(dt, p, t) {
    const v = p.down && p.y < 760;
    const x = v ? Math.max(-1, Math.min(1, (p.x - CX) / 200)) : Math.sin(t * 0.9) * 0.28;
    const y = v ? Math.max(-1, Math.min(1, (p.y - CY) / 300)) : Math.cos(t * 0.7) * 0.2;
    const k = 1 - Math.exp(-dt * 9);
    pose.x += (x - pose.x) * k;
    pose.y += (y - pose.y) * k;
  }
  function chemin(m) { const x = -CW / 2 + m; const y = -CH / 2 + m; const w = CW - 2 * m; const h = CH - 2 * m; const c = 30 - m * 0.6; dur(ctx, [x + c, y, x + w, y, x + w, y + h - c, x + w - c, y + h, x, y + h, x, y + c]); }
  function ombre(id, t) {
    const e = ESP[id];
    const o = S.ombres[id];
    const r = RARETES[e.rar];
    const D = FACES[id]; // un dieu a son décor, sa couleur et son titre
    const a = D ? D.coul : AURA[look(id)];
    const monde = mondeDe(id);
    const v = vignettes.get(monde);
    const signes = S.reglages.symboles;
    ctx.fillStyle = '#0a0718';
    ctx.fillRect(0, 0, W, H);
    halo(ctx, CX, CY, 420, r.coul, 0.4);
    ctx.save();
    ctx.translate(CX, CY);
    ctx.transform(1 - Math.abs(pose.x) * 0.07, pose.x * 0.05, -pose.y * pose.x * 0.05, 1 - Math.abs(pose.y) * 0.05, 0, 0);
    ctx.save(); ctx.translate(-pose.x * 16, 16 - pose.y * 12); chemin(-3); ctx.fillStyle = '#00000080'; ctx.fill(); ctx.restore();
    chemin(0); ctx.fillStyle = r.coul; ctx.fill();
    chemin(5); ctx.fillStyle = melange(r.coul, '#0b0814', 0.55); ctx.fill();
    chemin(10); ctx.fillStyle = melange(r.coul, '#ffffff', 0.45); ctx.fill();
    ctx.save();
    chemin(13);
    ctx.clip();
    ctx.fillStyle = melange(monde.plans[2], '#0b0814', 0.3);
    ctx.fillRect(-CW / 2, -CH / 2, CW, CH);
    if (D) ctx.drawImage(decorDieu(id), -CW / 2 - 20 - pose.x * 14, -CH / 2 - 10 - pose.y * 8, CW + 40, 471);
    else if (v) ctx.drawImage(v, 60, 60, 420, 450, -CW / 2 - 20 - pose.x * 14, -CH / 2 - 10 - pose.y * 8, CW + 40, 471); // le fond glisse moins vite que l'ombre
    if (!D) { ctx.fillStyle = '#0a071860'; ctx.fillRect(-CW / 2, -CH / 2, CW, CH); }
    const cri = vie.u >= 0 ? Math.sin(vie.u * Math.PI) : 0;
    halo(ctx, 0, -40, 230 + 14 * Math.sin(t * 1.7) + 50 * cri, a, (D ? 0.16 : 0.68) + 0.1 * Math.sin(t * 1.7) + 0.2 * cri);
    for (let i = 0; i < 16; i++) { // braises d'aura qui montent, plus vite quand elle rugit
      const v = (t * (0.13 + 0.05 * (i % 4)) + i * 0.377) % 1;
      const z = (3 + (i % 3) * 1.4) * (1 - v * 0.7) * (1 + cri * 0.6);
      ctx.globalAlpha = Math.sin(v * Math.PI) * 0.85;
      ctx.fillStyle = i % 4 ? a : '#ffffff';
      const x = ((i * 97) % 360) - 180 + 16 * Math.sin(t * 1.3 + i * 2) - pose.x * 10;
      ctx.beginPath(); ctx.arc(x, 130 - v * 400, z, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(pose.x * 16, 128 + pose.y * 10);
    const recul = Math.min(1, cri * 1.6); // elle s'élance : on recule d'un pas pour garder la gueule dans le cadre
    ctx.translate(-34 * recul, 0);
    ctx.scale(1 - 0.12 * recul, 1 - 0.12 * recul);
    pose1(ctx, id, 372, 350, { t, forme: look(id), clin: vie.clin < 0 ? Math.sin(Math.min(1, -vie.clin / 0.16) * Math.PI) : 0, u: vie.u >= 0 ? vie.u : null, a: Math.max(0, vie.u) });
    ctx.restore();
    // Bandeau du bas
    dur(ctx, [-CW / 2, 142, CW / 2, 122, CW / 2, CH / 2, -CW / 2, CH / 2]); ctx.fillStyle = '#0d0920f0'; ctx.fill();
    ligne(ctx, r.coul, 4, -CW / 2, 142, CW / 2, 122);
    // Reflets : des bandes qui balaient la carte quand elle penche, plus vives avec la rareté.
    ctx.globalCompositeOperation = 'lighter';
    const b = pose.x * 260 + pose.y * 120;
    for (let i = 0; i < 2 + e.rar * 2; i++) {
      const x = ((b + i * 170 + 1200) % 760) - 380;
      ctx.globalAlpha = (D ? 0.07 : 0.07 + 0.05 * e.rar) * (i % 2 ? 0.7 : 1); // sur un dieu, les reflets ne voilent rien
      ctx.fillStyle = e.rar >= 2 ? ['#ffb04a', '#ff5fa8', '#7fd4ff', '#b98cff', '#8dffb0', '#ffd84d'][i % 6] : i % 2 ? '#ffffff' : r.coul;
      dur(ctx, [x, -CH / 2, x + 46 + i * 8, -CH / 2, x - 130 + i * 8, CH / 2, x - 190, CH / 2]); ctx.fill();
    }
    if (e.rar) for (let i = 0; i < 9 * e.rar; i++) { // paillettes
      const s = Math.max(0, Math.sin(b * 0.03 + i * 2.1 + t * 1.6)) ** 6;
      if (s < 0.05) continue;
      const x = ((i * 137) % (CW - 60)) - CW / 2 + 30; const y = ((i * 211) % 400) - CH / 2 + 30; const z = 9 * s;
      ctx.globalAlpha = s; ctx.fillStyle = '#ffffff';
      dur(ctx, [x, y - z, x + z * 0.2, y - z * 0.2, x + z, y, x + z * 0.2, y + z * 0.2, x, y + z, x - z * 0.2, y + z * 0.2, x - z, y, x - z * 0.2, y - z * 0.2]); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
    // Textes
    { const n = nomEvolue(id, M.forme(id)); txtBord(n, -CW / 2 + 32, 168, n.length > 20 ? 26 : 31, '#ffffff', 'left'); }
    txt(D ? D.titre : `${r.nom}  ·  ${ELEMENTS[e.el].nom}`, -CW / 2 + 33, 196, 17, melange(r.coul, '#ffffff', 0.35), 'left', 800);
    if (signes) { ctx.beginPath(); ctx.arc(-CW / 2 + 48, -CH / 2 + 50, 24, 0, TAU); ctx.fillStyle = '#0d0920'; ctx.fill(); icone(ctx, e.el, -CW / 2 + 48, -CH / 2 + 50, 28, ELEMENTS[e.el].coul); rarete(ctx, e.rar, -CW / 2 + 50, -CH / 2 + 90, 17); }
    if (e.pouvoir) {
      dur(ctx, [-CW / 2 + 13, 82, CW / 2 - 13, 82, CW / 2 - 13, 124, -CW / 2 + 13, 144]); ctx.fillStyle = '#0d0920d0'; ctx.fill();
      txt(e.pouvoir[0], -CW / 2 + 32, 98, 19, '#ffd24a', 'left', 900);
      txt(e.pouvoir[1], -CW / 2 + 32, 119, 14, '#ffffff', 'left', 700, CW - 64);
    }
    txt(D ? `${r.nom}  ·  ${ELEMENTS[e.el].nom}` : nomForme(id), CW / 2 - 28, 196, 17, melange(a, '#ffffff', 0.35), 'right', 800);
    ctx.beginPath(); ctx.arc(CW / 2 - 52, -CH / 2 + 54, 31, 0, TAU); ctx.fillStyle = '#0d0920'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = r.coul; ctx.stroke();
    txt(String(o.niv), CW / 2 - 52, -CH / 2 + 56, 27, '#ffffff', 'center', 900, 50);
    [['Attaque', court(M.degatOmbre(id))], ['Coups/s', e.vit.toFixed(2).replace('.', ',')], ['Critique', pct(e.crit)], [`Bonus ${DONS[e.don[0]].toLowerCase()}`, `+${pct(M.donOmbre(id))}`]].forEach(([n, val], i) => {
      const x = -CW / 2 + 68 + i * 90;
      txt(n, x, 232, 15, '#b9b0d8', 'center', 700, 84);
      txt(val, x, 260, 24, i === 3 ? '#ffc65c' : '#ffffff', 'center', 900, 84);
    });
    ctx.restore();
  }
  // ---------- L'album : une page par rareté, six cartes ----------
  const MW = 156; const MH = 236;
  const place = (i) => [24 + (i % 3) * 168, 118 + Math.floor(i / 3) * 252];
  const RARS = [2, 1, 0, 3]; // la dernière page : les dieux
  const TOUTES = [...ESPECES, ...MYTHES.map((id) => ESP[id])];
  const page = (n) => TOUTES.filter((e) => e.rar === RARS[n]);
  const mini = (e, eu) => {
    const m = mondeDe(e.id);
    const v = vignettes.get(m);
    const r = RARETES[e.rar].coul;
    return vue(`mini${e.id}${eu ? look(e.id) : 'x'}${!!v}${pret(e.id)}`, MW, MH, (g) => {
      const forme = (d) => { const c = 14 - d * 0.6; dur(g, [d + c, d, MW - d, d, MW - d, MH - d - c, MW - d - c, MH - d, d, MH - d, d, d + c]); };
      forme(0); g.fillStyle = eu ? r : melange(r, '#0b0814', 0.75); g.fill();
      forme(4); g.fillStyle = eu ? melange(r, '#ffffff', 0.45) : '#0b0814'; g.fill();
      g.save();
      forme(6); g.clip();
      g.fillStyle = eu ? melange(m.plans[2], '#0b0814', 0.3) : '#0d0a1c'; g.fillRect(0, 0, MW, MH);
      const D = eu && decorDieu(e.id);
      if (D) g.drawImage(D, 60, 0, 520, 706, 0, 0, MW, 212);
      else if (v && eu) g.drawImage(v, 120, 60, 300, 420, 0, 0, MW, 218);
      if (eu) halo(g, MW / 2, 110, 90, D ? FACES[e.id].coul : AURA[look(e.id)], D ? 0.25 : 0.7);
      if (eu) { g.save(); g.translate(MW / 2, 176); pose1(g, e.id, 138, 132, { forme: look(e.id) }); g.restore(); } else g.drawImage(gardien(e.id, false, melange(r, '#0d0a1c', 0.68)), 0, 66, MW, 111);
      dur(g, [0, 182, MW, 174, MW, MH, 0, MH]); g.fillStyle = '#0d0920f0'; g.fill();
      if (eu && e.rar) { g.globalAlpha = 0.16; g.fillStyle = '#ffffff'; dur(g, [70, 0, 104, 0, 40, MH, 0, MH]); g.fill(); g.globalAlpha = 1; }
      g.restore();
    });
  };
  function album(n) {
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    const r = RARETES[RARS[n]];
    halo(ctx, W / 2, 360, 420, r.coul, 0.3);
    const eus = TOUTES.filter((e) => S.ombres[e.id]).length;
    txt('Bestiaire', 26, 44, 36, PAL.fg, 'left', 900);
    txt(`${eus} / ${TOUTES.length}`, 514, 44, 26, eus === TOUTES.length ? '#ffc65c' : '#b9b0d8', 'right', 900);
    const l = page(n);
    txt(`${r.nom}s`, 26, 88, 22, melange(r.coul, '#ffffff', 0.35), 'left', 900);
    txt(`${l.filter((e) => S.ombres[e.id]).length} / ${l.length}`, 514, 88, 20, melange(r.coul, '#ffffff', 0.35), 'right', 800);
    l.forEach((e, i) => {
      const [x, y] = place(i);
      const o = S.ombres[e.id];
      ctx.drawImage(mini(e, !!o), x, y, MW, MH);
      if (o) {
        txt(nomEvolue(e.id, M.forme(e.id)), x + MW / 2, y + 197, 17, '#ffffff', 'center', 900, MW - 20);
        const D = FACES[e.id];
        txt(D ? D.titre : nomForme(e.id), x + MW / 2, y + 218, 14, melange(D ? D.coul : AURA[look(e.id)], '#ffffff', 0.35), 'center', 800, MW - 16);
        ctx.beginPath(); ctx.arc(x + MW - 24, y + 25, 15, 0, TAU); ctx.fillStyle = '#0d0920'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = r.coul; ctx.stroke();
        txt(String(o.niv), x + MW - 24, y + 26, 16, '#ffffff', 'center', 900, 26);
        if (S.reglages.symboles) { ctx.beginPath(); ctx.arc(x + 24, y + 26, 14, 0, TAU); ctx.fillStyle = '#0d0920'; ctx.fill(); icone(ctx, e.el, x + 24, y + 26, 17, ELEMENTS[e.el].coul); }
      } else {
        const w = MONDES.indexOf(mondeDe(e.id));
        const vu = Math.max(S.meilleur, S.explore, S.portail) > (e.mythe ? e.mythe - 1 : w * 5);
        txt(vu ? e.nom : '???', x + MW / 2, y + 197, 17, '#8a80b0', 'center', 900, MW - 20);
        txt(e.mythe ? `Portail ${e.mythe}` : MONDES[w].boss === e.id ? `Portail ${w * 5 + 5}` : `Portails ${w * 5 + 1} à ${w * 5 + 5}`, x + MW / 2, y + 218, 14, '#8a80b0', 'center', 700);
      }
    });
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(W / 2 + (i - 1.5) * 26, 804, i === n ? 8 : 5, 0, TAU); ctx.fillStyle = i === n ? r.coul : '#ffffff40'; ctx.fill(); }
    const m = eus === TOUTES.length ? 'Bestiaire complet !' : n === 3 ? PANTHEON.effet : l.every((e) => S.ombres[e.id]) ? 'Page complète !' : 'Touche une carte vide pour savoir où la trouver.';
    txt(m, W / 2, 690, 19, m.endsWith('!') || n === 3 ? '#ffc65c' : '#b9b0d8', 'center', 700, 480);
  }
  /** Les ombres possédées, les plus rares d'abord. */
  const suite = () => Object.keys(S.ombres).filter((id) => ESP[id]).sort((a, z) => ESP[z].rar - ESP[a].rar || S.ombres[z].niv - S.ombres[a].niv);
  return { ouvre, vignette, fond: (m) => vignettes.get(m), gardien, debout: pose1, carte, maj, anime, rugit: () => vie.u >= 0, cligne: () => vie.clin < 0, pose, ombre, suite, album, page, place, mini, MW, MH };
}
