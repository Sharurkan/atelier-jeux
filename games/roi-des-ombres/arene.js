// Le duel à l'écran : gardien en gros plan, zones au sol, anneau de parade, gestes au doigt. Les règles sont dans duel.js.
import { fx2d, fxRng, juice, sfx, tone, clamp, damp, input } from '@kit/index.js';
import { ESP, MONDES } from './donnees.js';
import { DUEL, TITRES, aideDuel } from './duel.js';
import { decor, dessineDecor, precharge, melange } from './decor.js';
import { eclaire } from './lumiere.js';
import { halo, ligne, dur, TAU } from './trait.js';
import { typeDe, mouvement, ombreSol, effet } from './combat.js';
import { devant } from './attaques.js';
import { enFilm, taille, echelleVraie, largeur, gueule, assise, milieu } from './boss.js';
import { dessineMonstre } from './monstres.js';
import { dessineRoi } from './roi.js';

const W = 540;
const H = 960;
const ZOOM = 1.72; // le décor remplit tout l'écran
const VOIES = [112, 270, 428]; // gauche, centre, droite
const SOL_H = 884; // pieds du héros
const SOL_B = 716; // pieds du gardien
const CIBLE = [270, SOL_H - 118]; // là où se ferme l'anneau
const GLISSE = 26; // pixels pour qu'un toucher devienne une esquive
const ROUGE = '#ff3048';
const OR = '#ffd84d';

export function creerArene({ ctx, S, R, M, A, PAL, LOOK, txt, txtBord, cadre, jauge, vue, annonce, coulArme, coulRang }) {
  const B = { t: 0, x: 270, y: SOL_H, coup: -1, combo: 0, r: -1, touche: 0, blesse: 0, vie: 1, garde: 0, posture: 0, ouvert: 0, eclat: 0, mot: '', motT: 0, motC: '#fff', type: 'charge', x0: null, chute: 0, recul: 0, zone: null, zoneT: 0, feu: 0 };
  const o = { t: 0, a: 0, pose: 0, ombre: false, forme: 0, echelle: 1 / 1.5, flash: 0 };
  // Tous les gardiens remplissent le cadre, le dragon un peu plus que les autres.
  const kB = (id) => { const k = echelleVraie(id) ?? 1.4; return Math.min((400 + 34 * taille(id)) / (taille(id) * 283), 560 / (largeur(id) * k)) * k; };
  const mot = (s, c) => { B.mot = s; B.motC = c; B.motT = 0.7; };
  const eclats = (x, y, n, c, v = 420) => fx2d.burst({ x, y, count: n, colors: [c, '#ffffff'], speed: [80, v], size: [3, 8], life: [0.2, 0.55] });
  const coulB = () => MONDES[R.duel.monde].lueur;

  const EMET = {
    duelCommence(q) {
      Object.assign(B, { x: 270, y: SOL_H, coup: -1, r: -1, touche: 0, blesse: 0, vie: 1, garde: 0, posture: 0, ouvert: 0, motT: 0, x0: null, chute: 0, recul: 0, zoneT: 0, feu: 0, type: typeDe(ESP[q.id]) });
      fx2d.clear();
      annonce(ESP[q.id].nom, `DUEL  ·  RANG ${q.rang}`, PAL.danger, 1.5);
      tone({ type: 'sawtooth', freq: 80, to: 40, dur: 1.1, vol: 0.26 });
      juice.shake(0.5);
    },
    duelPrepare(c) { B.r = -1; tone({ type: 'triangle', freq: c.zones ? 210 : 520, to: c.zones ? 150 : 620, dur: 0.12, vol: 0.12 }); },
    duelGarde() { B.garde = 1; tone({ noise: true, freq: 2600, to: 1400, dur: 0.05, vol: 0.05 }); },
    duelGlisse(v) { eclats(B.x, SOL_H - 6, 8, '#cfc4ff', 220); tone({ noise: true, freq: 900, to: 2400, dur: 0.12, vol: 0.09 }); B.x0 = null; B.sens = v; },
    duelParade({ parfaite }) {
      B.r = 0; B.eclat = 1; B.zone = null;
      eclats(CIBLE[0] + 26, CIBLE[1], parfaite ? 34 : 14, parfaite ? OR : '#9fd8ff', parfaite ? 760 : 460);
      tone({ type: 'square', freq: parfaite ? 1500 : 980, to: parfaite ? 2100 : 700, dur: parfaite ? 0.22 : 0.1, vol: 0.13 });
      tone({ noise: true, freq: 5200, to: 1800, dur: 0.12, vol: 0.12 });
      mot(parfaite ? 'Parfait !' : 'Paré !', parfaite ? OR : '#bfe6ff');
      juice.hitstop(parfaite ? 0.13 : 0.05);
      juice.shake(parfaite ? 0.5 : 0.25);
      if (parfaite) juice.flash('#fff3c0', 0.35, 0.25);
    },
    duelEsquive(c) { frappeZone(c); mot('Esquivé !', '#8dffb0'); },
    duelTouche(c) {
      frappeZone(c);
      B.blesse = 1;
      eclats(B.x, SOL_H - 110, 22, ROUGE, 520);
      mot(c.k === 'L' ? '−2 vies' : 'Touché', '#ff8a96');
      juice.hitstop(0.08);
      juice.shake(c.k === 'L' ? 1 : 0.65);
      sfx.hit();
    },
    duelOuvert({ parfaite }) { B.ouvert = 1; B.coupN = 0; if (!parfaite) { mot('Garde brisée !', OR); juice.flash('#ffffff', 0.4, 0.3); juice.shake(0.7); sfx.powerup(); } },
    duelFrappe() {
      B.coup = 0; B.combo = (B.combo + 1) % 3; B.touche = 1;
      const y = SOL_B - 190 + fxRng.range(-70, 60);
      eclats(290 + fxRng.range(-60, 60), y, 9, coulArme(), 520);
      tone({ noise: true, freq: 2100, to: 260, dur: 0.09, vol: 0.13 });
      juice.shake(0.12);
    },
    duelFini(r) {
      if (r.gagne) { annonce('Vaincu !', TITRES[r.id].toUpperCase(), PAL.secondary, 2.2); juice.flash('#ffe2a0', 0.7, 0.8); juice.shake(1); juice.hitstop(0.25); sfx.powerup(); eclats(290, SOL_B - 180, 80, '#a56bff', 900); } else { annonce('Tu tombes', 'TU NE PERDS RIEN', PAL.danger, 1.7); sfx.lose(); }
    },
  };
  function frappeZone(c) {
    B.r = 0;
    if (!c.zones) { B.zone = null; return; }
    B.zone = c.zones; B.zoneT = 1; B.feu = 1;
    for (let i = 0; i < 3; i++) if (c.zones[i]) eclats(VOIES[i], SOL_H - 20, 12, coulB(), 520);
    juice.shake(c.k === 'L' ? 0.7 : 0.35);
    tone({ noise: true, freq: c.k === 'L' ? 260 : 520, to: 60, dur: 0.24, vol: 0.18 });
  }

  /** Doigt et clavier. surBouton : le toucher est déjà pris. */
  function gestes(surBouton) {
    const p = input.pointer;
    if (p.pressed && !surBouton) { B.x0 = p.x; A.duelTouche(); }
    if (B.x0 !== null && Math.abs(p.x - B.x0) > GLISSE) { const d = p.x - B.x0; B.x0 = null; A.duelEsquive(d); }
    if (!p.down) B.x0 = null;
    if (input.pressed('left')) A.duelEsquive(-1);
    if (input.pressed('right')) A.duelEsquive(1);
    if (input.pressed('action')) A.duelTouche();
  }

  function maj(dt) {
    const q = R.duel;
    if (!q) return;
    B.t += dt;
    const assaut = q.phase === 'ouvert';
    B.x = damp(B.x, assaut ? 232 : VOIES[q.voie + 1], 22, dt);
    B.y = damp(B.y, assaut ? SOL_H - 74 : SOL_H, 14, dt);
    B.ouvert = damp(B.ouvert, assaut ? 1 : 0, 9, dt);
    B.touche = damp(B.touche, 0, 11, dt);
    B.blesse = damp(B.blesse, 0, 5, dt);
    B.garde = damp(B.garde, 0, 7, dt);
    B.eclat = damp(B.eclat, 0, 8, dt);
    B.vie = damp(B.vie, q.vie, 12, dt);
    B.posture = damp(B.posture, q.posture, 10, dt);
    if (B.motT > 0) B.motT -= dt;
    if (B.zoneT > 0) B.zoneT -= dt * 3;
    if (B.feu > 0) B.feu -= dt * 1.15; // les cases touchées brûlent un moment
    if (B.coup >= 0 && (B.coup += dt / 0.2) >= 1) B.coup = -1;
    if (B.r >= 0 && (B.r += dt / (B.type === 'charge' || B.type === 'bond' ? 0.4 : 0.7)) >= 1) B.r = -1;
    if (q.phase === 'fin') B.chute = Math.min(1, B.chute + dt * (q.res.gagne ? 0.8 : 1.6));
  }

  // Avancée du coup, 0..1. Une feinte s'arrête en route, puis repart de zéro.
  const FEINTE = 0.48;
  function avancee(c) {
    const p = 1 - c.t / c.prep;
    if (!c.feinte) return p;
    if (p < FEINTE) return (p / FEINTE) * 0.74;
    const k = (p - FEINTE) / (1 - FEINTE);
    return k < 0.14 ? 0.74 * (1 - k / 0.14) : (k - 0.14) / 0.86;
  }

  const brule = (q, x, y, i) => devant(ctx, B.type, (1 - B.feu) * 0.95, x, y, ESP[q.id].feu ?? ESP[q.id].oeil, B.t + i, 1.3);
  function zones(q) {
    const c = q.coup;
    const actif = q.phase === 'attaque' && c.zones;
    for (let i = 0; i < 3; i++) {
      const x = VOIES[i];
      ctx.save();
      ctx.translate(x, SOL_H);
      ctx.beginPath(); ctx.ellipse(0, 0, 70, 21, 0, 0, TAU);
      ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff30'; ctx.stroke();
      if (actif && c.zones[i]) {
        const p = 1 - c.t / c.prep;
        const g = vue(`zone${c.k === 'L'}`, 140, 520, (z) => { const d = z.createLinearGradient(0, 0, 0, 520); d.addColorStop(0, `${ROUGE}00`); d.addColorStop(1, c.k === 'L' ? '#ff7a20c0' : `${ROUGE}a0`); z.fillStyle = d; z.fillRect(0, 0, 140, 520); });
        ctx.globalAlpha = 0.4 + 0.6 * p;
        ctx.drawImage(g, -70, -520, 140, 520);
        ctx.globalAlpha = 0.5; ctx.fillStyle = ROUGE;
        ctx.beginPath(); ctx.ellipse(0, 0, 76, 24, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.ellipse(0, 0, 76 * p, 24 * p, 0, 0, TAU); ctx.fillStyle = c.k === 'L' ? '#ffb03a' : '#ff8a96'; ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, 0, 76, 24, 0, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      } else if (actif) {
        halo(ctx, 0, -10, 90, '#46ff9a', 0.55 + 0.25 * Math.sin(B.t * 14), 34);
        ctx.beginPath(); ctx.ellipse(0, 0, 70, 21, 0, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = '#8dffb0'; ctx.stroke();
      }
      if (B.feu > 0 && B.zone?.[i] && i !== q.voie + 1) brule(q, 0, 0, i);
      if (B.zoneT > 0 && B.zone?.[i]) { halo(ctx, 0, -130, 130, coulB(), B.zoneT, 330); halo(ctx, 0, -60, 60, '#ffffff', B.zoneT, 220); }
      ctx.restore();
    }
  }
  function gardien(q) {
    const f = ESP[q.id];
    const c = q.coup;
    const u = q.phase === 'attaque' && B.r < 0 ? avancee(c) - 1 : B.r >= 0 ? B.r : null;
    const v = mouvement(B.type, u, enFilm(q.id));
    const k = kB(q.id);
    const pres = clamp(v.a, -0.2, 1);
    const cede = q.phase === 'fin' && q.res.gagne ? B.chute : 0;
    const x = 300 + pres * (enFilm(q.id) ? 84 : -44) + // dans les images, il se jette déjà en avant : on recule pour garder son arme à l'écran
      (B.type === 'feu' && u !== null && enFilm(q.id) ? 74 * clamp(u < 0 ? (u + 0.95) * 2.2 : 1 - u * 1.1, 0, 1) : 0) + // le grand marteau aussi
      B.ouvert * 26 + Math.sin(B.t * 40) * B.touche * 5;
    const y = SOL_B + pres * 62 - v.h * 1.4;
    const e = k * (1 + pres * 0.16);
    ctx.save();
    halo(ctx, 300, SOL_B - 190, 330, B.ouvert > 0.5 ? OR : coulB(), 0.32 + 0.05 * Math.sin(B.t * 3));
    ombreSol(ctx, x, SOL_B + pres * 62, assise(q.id) * e * 1.25, 1 - cede, v.h);
    ctx.globalAlpha = 1 - cede;
    ctx.translate(x, y + cede * 40);
    ctx.scale(e * v.sx, e * v.sy * (1 - B.ouvert * 0.05 - B.touche * 0.03));
    ctx.rotate(-v.rot * 0.8 + B.ouvert * 0.09 + cede * 0.25);
    ctx.translate(milieu(q.id) * -0.6, 0);
    o.t = B.t; o.pose = q.phase === 'salut' && q.t < 1 && q.t > 0.4 ? 1 : v.pose; o.u = u; o.court = false; o.ombre = false; o.flash = B.touche * 0.7; o.echelle = 1 / 1.5;
    dessineMonstre(ctx, f, o);
    ctx.restore();
    const zo = u !== null && u >= 0 ? B.zone : c.zones; // après le coup, le souffle reste sur les cases touchées
    if (u !== null) { const [tx, ty] = gueule(q.id, u); effet(ctx, B.type, u, x + tx * e, B.type === 'seisme' ? SOL_B : y - ty * e, zo ? VOIES[zo[1] ? 1 : zo[0] ? 0 : 2] : B.x, SOL_H - 90, f.feu ?? f.oeil, B.t, 1.7, SOL_B + 16, SOL_H); }
  }
  function heros(q) {
    const tombe = q.phase === 'fin' && !q.res.gagne ? B.chute : 0;
    const penche = (VOIES[q.voie + 1] - B.x) * 0.0016;
    ctx.save();
    ctx.translate(B.x, B.y);
    halo(ctx, 0, -120, 150, coulRang() ?? '#a56bff', 0.4);
    ombreSol(ctx, 0, 1, 62);
    if (tombe) { ctx.globalAlpha = 1 - tombe * 0.6; ctx.translate(0, tombe * 16); }
    ctx.rotate(penche - tombe * 0.5);
    ctx.scale(1.2, 1.2);
    // parade : l'épée se lève devant lui
    dessineRoi(ctx, { t: B.t, k: B.coup >= 0 ? B.coup : B.garde > 0.12 ? 0.27 : -1, combo: B.coup >= 0 ? B.combo : 2, course: 0, aura: null, tenue: S.tenue, scene: true });
    ctx.restore();
    if (B.eclat > 0.05) {
      const [x, y] = CIBLE;
      halo(ctx, x + 26, y, 130 * (1.3 - B.eclat * 0.4), '#ffffff', B.eclat);
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3; const l = 60 + (1 - B.eclat) * 120; ligne(ctx, '#ffffff', 5 * B.eclat, x + 26 + Math.cos(a) * l * 0.4, y + Math.sin(a) * l * 0.4, x + 26 + Math.cos(a) * l, y + Math.sin(a) * l); }
    }
  }
  function anneau(q) {
    const c = q.coup;
    if (q.phase !== 'attaque' || c.zones) return;
    const p = avancee(c);
    const [x, y] = CIBLE;
    const r = 62 + (1 - p) * 175;
    const pret = c.t < 0.2 && p > 0.7;
    ctx.beginPath(); ctx.arc(x, y, 62, 0, TAU);
    ctx.lineWidth = 9; ctx.strokeStyle = '#0b081490'; ctx.stroke();
    ctx.lineWidth = 4; ctx.strokeStyle = pret ? '#ffffff' : '#ffffffb0'; ctx.stroke();
    ctx.globalAlpha = 0.35 + 0.65 * p;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.lineWidth = 13; ctx.strokeStyle = '#0b081470'; ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = pret ? '#ffffff' : OR; ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function dessine() {
    const q = R.duel;
    const j = juice.offset;
    const lieu = decor(MONDES[q.monde], LOOK);
    ctx.save();
    ctx.translate(W / 2 + j.x, H / 2 + j.y);
    ctx.rotate(j.angle);
    ctx.scale(1.03, 1.03);
    ctx.translate(-W / 2, -H / 2);
    ctx.save();
    ctx.translate(W / 2 - (B.x - 270) * 0.06, 0); // la caméra suit un peu l'esquive
    ctx.scale(ZOOM, ZOOM);
    ctx.translate(-W / 2, 0);
    eclaire(lieu.lumiere ?? null);
    dessineDecor(ctx, lieu, 0);
    ctx.restore();
    const bas = vue('duelBas', W, 260, (g) => { const d = g.createLinearGradient(0, 0, 0, 260); d.addColorStop(0, '#0a071800'); d.addColorStop(1, '#0a0718d0'); g.fillStyle = d; g.fillRect(0, 0, W, 260); });
    ctx.drawImage(bas, -20, H - 250, W + 40, 270);
    gardien(q);
    zones(q);
    heros(q);
    if (B.feu > 0 && B.zone?.[q.voie + 1]) brule(q, VOIES[q.voie + 1], SOL_H, 0); // touché : il est pris dedans
    anneau(q);
    fx2d.draw(ctx);
    ctx.restore();
    if (B.blesse > 0.03) { ctx.globalAlpha = B.blesse * 0.38; ctx.fillStyle = ROUGE; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    interfaceDuel(q);
  }
  function coeur(x, y, plein) {
    ctx.save(); ctx.translate(x, y);
    dur(ctx, [0, 12, -13, -1, -12, -9, -6, -12, 0, -6, 6, -12, 12, -9, 13, -1]);
    ctx.lineWidth = 5; ctx.strokeStyle = '#0b0814'; ctx.stroke();
    ctx.fillStyle = plein ? '#ff4f6a' : '#3a2c50'; ctx.fill();
    ctx.restore();
  }
  function interfaceDuel(q) {
    const g = vue('duelHaut', W, 130, (z) => { const d = z.createLinearGradient(0, 0, 0, 130); d.addColorStop(0, '#0b0814d0'); d.addColorStop(1, '#0b081400'); z.fillStyle = d; z.fillRect(0, 0, W, 130); });
    ctx.drawImage(g, 0, 0, W, 130);
    txt(ESP[q.id].nom, 24, 26, 23, '#ffffff', 'left', 900);
    txt(`Rang ${q.rang}`, 516, 26, 18, PAL.secondary, 'right', 800);
    jauge(24, 46, 492, 17, B.vie, PAL.danger);
    jauge(24, 70, 492, 8, B.posture, OR);
    txt('Remplis la jauge jaune pour briser sa garde', 24, 92, 14, '#ffffffc0', 'left', 600);
    for (let i = 0; i < q.max; i++) coeur(36 + i * 32, 932, i < q.coeurs);
    if (q.phase === 'ouvert') {
      const p = 1 + 0.05 * Math.sin(B.t * 22);
      ctx.save(); ctx.translate(W / 2, 178); ctx.scale(p, p); txtBord('Frappe !', 0, 0, 54, OR); ctx.restore();
      jauge(W / 2 - 110, 214, 220, 9, clamp(q.t / DUEL.ouvert.posture, 0, 1), OR);
    } else if (B.motT > 0 && q.phase !== 'fin') {
      ctx.globalAlpha = Math.min(1, B.motT * 4);
      txtBord(B.mot, W / 2, 190 - (0.7 - B.motT) * 26, 38, B.motC);
      ctx.globalAlpha = 1;
    }
    // Aide au geste, au premier rang seulement
    if (q.rang === 1 && q.phase === 'attaque') {
      const c = q.coup;
      const s = !c.zones ? 'Touche quand l’anneau se ferme' : c.zones[0] && c.zones[1] ? 'Glisse à droite' : c.zones[2] && c.zones[1] ? 'Glisse à gauche' : 'Glisse sur le côté';
      cadre(96, 112, 348, 40, '#0b0814c8', c.zones ? '#ff8a96' : OR, 10, 2);
      txt(s, W / 2, 133, 19, '#ffffff', 'center', 800);
    }
  }

  // ---------- L'écran des gardiens ----------
  const DOUX = melange(PAL.fg, PAL.bg, 0.35);
  let choisi = null;
  let rang = 1;
  function ouvre(id) {
    const l = M.gardiens.filter(M.gardienVaincu);
    choisi = id ?? (l.includes(choisi) ? choisi : l.find((x) => (S.duels[x] ?? 0) < 3) ?? l[0] ?? null);
    if (choisi) { rang = M.duelRang(choisi); precharge(MONDES[M.gardiens.indexOf(choisi)].fond); }
  }
  function boutons(b, res, vu, lance) {
    if (res) { b('encore', 24, 776, 492, 78, () => { if (res.gagne) { vu(); ouvre(res.id); sfx.click(); } else lance(res.id, res.rang); }, { genre: 'plein', texte: res.gagne ? 'Continuer' : 'Reprendre le duel', coul: res.gagne ? '#2f8f5b' : '#c9402a', taille: 26 }); return; }
    M.gardiens.forEach((id, i) => { if (M.gardienVaincu(id)) b(`g${i}`, 24 + (i % 3) * 168, 112 + Math.floor(i / 3) * 214, 156, 200, () => { ouvre(id); sfx.click(); }, { genre: 'rien' }); });
    if (!choisi) return;
    for (let r = 1; r <= M.duelRang(choisi); r++) b(`rang${r}`, 24 + (r - 1) * 168, 690, 156, 54, () => { rang = r; sfx.click(); }, { genre: 'plein', texte: `Rang ${r}`, coul: rang === r ? PAL.primary : PAL.muted, taille: 20 });
    b('defie', 24, 776, 492, 78, () => lance(choisi, rang), { genre: 'plein', texte: 'Défier', coul: '#c9402a', taille: 28 });
  }
  const etoile = (x, y, r, plein) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const l = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } ctx.closePath(); ctx.fillStyle = plein ? OR : '#ffffff22'; ctx.fill(); };
  const portrait = (id, w, h, noir) => vue(`duel${id}${w}${noir}`, w, h, (g) => {
    const k = Math.min((h * 0.82) / (taille(id) * 283), (w * 0.95) / (largeur(id) * echelleVraie(id))) * echelleVraie(id);
    halo(g, w / 2, h * 0.52, w * 0.49, noir ? '#4a3d70' : MONDES[M.gardiens.indexOf(id)].lueur, 0.55, h * 0.47);
    g.save(); g.translate(w / 2, h - 8); g.scale(k, k); g.translate(-milieu(id), 0);
    eclaire(null);
    dessineMonstre(g, ESP[id], { t: 0, a: 0, ombre: false, forme: 0, echelle: 1 / 1.5, flash: 0, leger: true });
    g.restore();
    if (noir) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#1a1430'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
  });
  function affiche(res) {
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    halo(ctx, W / 2, 300, 420, res && !res.gagne ? '#8a1f3a' : '#5a2fd0', 0.45);
    if (res) {
      txtBord(res.gagne ? 'Duel gagné !' : 'Il t’a eu', W / 2, 66, 46, '#ffffff');
      txt(`${ESP[res.id].nom}  ·  rang ${res.rang}`, W / 2, 110, 19, '#ffffffd0', 'center', 700);
      ctx.drawImage(portrait(res.id, 440, 380, false), 50, 130, 440, 380);
      cadre(44, 536, 452, 176, '#0b0814', res.gagne ? '#8dffb0' : '#ff8a96', 14, 2.4);
      if (res.gagne) {
        for (let i = 0; i < 3; i++) etoile(W / 2 - 46 + i * 46, 568, 18, i < (S.duels[res.id] ?? 0));
        txt(res.neuf ? '+1 éclat d’Éveil' : 'Déjà gagné : pour le plaisir', W / 2, 610, 25, res.neuf ? PAL.secondary : PAL.fg, 'center', 900);
        if (res.titre) txt(`Nouveau titre : ${res.titre}`, W / 2, 642, 19, '#d9c2ff', 'center', 800);
        txt(`${Math.round(res.duree)} s  ·  ${res.parfaites} parade${res.parfaites > 1 ? 's' : ''} parfaite${res.parfaites > 1 ? 's' : ''}  ·  ${res.coeurs} vie${res.coeurs > 1 ? 's' : ''} en reste`, W / 2, 678, 17, DOUX, 'center', 600, 430);
      } else {
        txt(`Il lui restait ${Math.max(1, Math.round(res.vie * 100))} % de vie`, W / 2, 580, 23, '#ffffff', 'center', 800);
        txt(aideDuel(res.id), W / 2, 618, 19, PAL.secondary, 'center', 700);
        txt('Tu n’as rien perdu.', W / 2, 654, 17, DOUX, 'center', 600);
      }
      return;
    }
    txt('Duels', 24, 44, 34, '#ffffff', 'left', 900);
    txt('Seul face à un gardien. Ta force ne compte pas, seule ton adresse.', 24, 82, 16, DOUX, 'left', 600, 492);
    M.gardiens.forEach((id, i) => {
      const x = 24 + (i % 3) * 168;
      const y = 112 + Math.floor(i / 3) * 214;
      const ok = M.gardienVaincu(id);
      cadre(x, y, 156, 200, id === choisi ? '#2a1f52' : '#15102a', id === choisi ? '#ffffff' : '#ffffff28', 12, id === choisi ? 3 : 1.6);
      ctx.drawImage(portrait(id, 148, 124, !ok), x + 4, y + 6, 148, 124);
      txt(ok ? ESP[id].nom : `Portail ${(i + 1) * 5}`, x + 78, y + 146, 16, ok ? '#ffffff' : DOUX, 'center', 800, 146);
      if (ok) for (let s = 0; s < 3; s++) etoile(x + 48 + s * 30, y + 176, 11, s < (S.duels[id] ?? 0));
      else txt('à vaincre d’abord', x + 78, y + 174, 14, DOUX, 'center', 600);
    });
    if (!choisi) return;
    txt(aideDuel(choisi), 24, 566, 21, PAL.secondary, 'left', 800);
    const n = S.duels[choisi] ?? 0;
    txt(n >= rang ? 'Déjà gagné à ce rang' : rang === 1 ? `Gain : 1 éclat d’Éveil et le titre « ${TITRES[choisi]} »` : 'Gain : 1 éclat d’Éveil', 24, 598, 17, PAL.fg, 'left', 600, 492);
    txt(`${DUEL.coeurs[rang - 1]} vies. ${['Coups lents, gestes expliqués.', 'Plus rapide, nouveaux enchaînements.', 'Très rapide. Pour les meilleurs.'][rang - 1]}`, 24, 626, 17, DOUX, 'left', 600, 492);
    txt('Glisse pour esquiver, touche pour parer et frapper.', 24, 656, 17, DOUX, 'left', 600, 492);
  }
  return { EMET, B, maj, gestes, dessine, ouvre, boutons, affiche };
}
