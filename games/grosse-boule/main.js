// Roule ma boule : une boule, une piste, des obstacles, dix quilles à l'arrivée.
// La physique se fait dans le repère de la piste : s = distance, u = écart au centre, y = hauteur.
import { dessinerToile } from './heros.js';
import { jouerPas, jouerDalle, NEONS } from './concert.js';
import { BPS } from './matieres.js';
import { rng, fxRng, startGame, input, isTouch, juice, sfx, tone, params, applyPalette, store, damp, clamp, createUI } from '@kit/index.js';
import { THREE, createThree, createParticles3D } from '@kit/three.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { NIVEAUX } from './niveaux.js';
import { chargerFaune, faunePrete } from './faune.js';
import { LOOKS, THEMES } from './looks.js';
import { creerMonde } from './monde.js';
import { creerCiel, reglerOmbres } from './lumiere.js';
import { piloter } from './pilote.js';

const PAR_MONDE = 5;

// ---------- Réglages ----------
const TUNING = {
  rayon: 0.65,
  vmax: 18, vloop: 18, vcanon: 36, // m/s sans turbo (multipliés par `vite` du niveau)
  vboost: 26,
  accel: 12,
  frein: 26,
  roueLibre: 0.35, // ralentissement sans toucher
  recul: -3.5,
  virage: 9, // vitesse de côté
  derive: 0.4, // force qui pousse vers l'extérieur des virages
  pente: 0.35,
  saut: 11.5,
  vies: 5,
  intro: 5.2, // secondes de vue de loin (toucher pour passer)
  vAide: 6.5, // avec barrières, la boule avance au moins à cette vitesse
  bloqueApres: 3.5, // avec barrières, on traverse les obstacles si on reste coincé
  camRecul: 8, camHaut: 4.4, camFuite: [11, 8], // recul et hauteur en plus quand on est poursuivi
   camDevant: 7, fov: 58,
};
const R = TUNING.rayon;

// Le style change avec le niveau (?look=xxx pour forcer)
const cleLook = (i) => (LOOKS[params.look] ? params.look : NIVEAUX[i].look);
applyPalette({ bg: '#1b2350', fg: '#ffffff', primary: '#1f6feb', secondary: '#ffc928', accent: '#ff7fb2', danger: '#ef3b4f', muted: '#46508a' });

// ---------- Mise en place ----------
const three = createThree({ background: '#4db8f0', fog: [60, 250], fov: TUNING.fov, far: 700 });
const { scene, camera, renderer } = three;
const ui = createUI();
const particles = createParticles3D(scene, { max: 700, size: 0.32 });
input.bindPointer(renderer.domElement);

reglerOmbres(three.sun);
const ciel = creerCiel(scene, renderer);

// La boule : rayures et étoiles, pour bien la voir rouler
function textureBoule([a, b, c], toile) {
  const cv = Object.assign(document.createElement('canvas'), { width: 512, height: 256 }), x = cv.getContext('2d');
  if (toile) dessinerToile(x, 512, 256);
  else {
  x.fillStyle = a; x.fillRect(0, 0, 512, 256);
  x.fillStyle = b; x.fillRect(0, 104, 512, 48);
  x.fillStyle = c; x.fillRect(0, 116, 512, 24);
  x.fillStyle = b;
  for (const [cx, cy] of [[64, 60], [192, 60], [320, 60], [448, 60], [0, 196], [128, 196], [256, 196], [384, 196], [512, 196]]) {
    x.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 25, t = (i * Math.PI) / 5 - Math.PI / 2; x.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); }
    x.fill();
  }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const socle = new THREE.Group(); // écrasement (axes du monde)
const mBoule = new THREE.Mesh();
// Une boule par style, fabriquée une seule fois
const boules = {};
function habiller(cle) {
  const L = LOOKS[cle];
  if (!boules[cle]) {
    const map = textureBoule(L.boule, L.toile);
    boules[cle] = {
      geo: L.plat ? new THREE.IcosahedronGeometry(R, 3) : new THREE.SphereGeometry(R, 32, 22),
      mat: new THREE.MeshStandardMaterial({ map, roughness: L.plat ? 0.9 : 0.22, flatShading: L.plat, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.12 + L.lueur * 0.4 }),
    };
  }
  mBoule.geometry = boules[cle].geo;
  mBoule.material = boules[cle].mat;
  return L;
}
mBoule.castShadow = true;
socle.add(mBoule);
scene.add(socle);

// Éléments d'écran
const div = (cls, parent = document.body) => parent.appendChild(Object.assign(document.createElement('div'), { className: cls }));
const menu = div('rmb cache');
const annonce = div('annonce');
const doigt = div('doigt');
const point = doigt.appendChild(document.createElement('i'));
const btnPause = document.body.appendChild(Object.assign(document.createElement('button'), { className: 'pausebtn', textContent: 'II', title: 'Pause' }));

// ---------- État ----------
const qualite = { ratio: renderer.getPixelRatio(), avant: 0, n: 0, somme: 0, ombres: true };
const game = {
  mode: 'title', // title | play | fin | bilan | perdu
  barrieres: store.get('barrieres', true),
  niveau: 0, demo: false, t: 0, temps: 0, vies: TUNING.vies, chutes: 0, chocs: 0,
  pieces: 0, quilles: 0, etoiles: 0, cp: 0, finT: 0, annonceT: 0, squash: 1, coince: 0, sMax: 0, fantome: 0, intro: 0, clicT: 0, murs: 0, notes: 0, feux: 0, pas: -1, bebes: 0, demons: 0, couleur: null,
};
const b = { s: 0, u: 0, y: 0, vs: 0, vu: 0, vy: 0, vyPrec: 0, sol: true, boost: 0, tombe: 0, esquive: 0, esquiveT: 0, chocT: 0, bruit: 0 };
const cam = { s: 0, u: 0, y: 0, fuite: 0, fov: TUNING.fov };
const cmd = { x: 0, gaz: 0 };
const manche = { x0: 0, y0: 0 };
let monde = null;

const v3 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0), rot = new THREE.Quaternion();
const posBoule = new THREE.Vector3();

function dire(texte, duree = 1.4, petit = false) {
  if (game.demo) return;
  annonce.textContent = texte;
  annonce.className = petit ? 'annonce petit' : 'annonce';
  game.annonceT = duree;
}
// Rien ne sonne pendant la démo derrière le menu
const son = (f) => { if (!game.demo) f(); };
const gerbe = (count, colors, speed = [2, 6], lift = 3) => particles.burst({ position: posBoule, count, colors, speed, lift });

// ---------- Niveaux ----------
function charger(i, demo = false) {
  monde?.jeter();
  juice.clear();
  game.niveau = i;
  game.demo = demo;
  const N = NIVEAUX[i];
  monde = creerMonde(scene, habiller(cleLook(i)), N, demo || game.barrieres, ciel.uniforms);
  if (!qualite.ombres) monde.ombresLegeres();
  if (monde.faune) monde.faune.evt.plouf = (d) => { if (!game.demo) son(() => tone({ noise: true, freq: 1500, to: 260, dur: 0.7, vol: 0.16 * (1 - d / 80) })); };
  if (monde.faune) monde.faune.evt.rugir = () => { juice.shake(0.3); son(() => { tone({ type: 'sawtooth', freq: 95, to: 42, dur: 1.3, vol: 0.3 }); tone({ noise: true, freq: 700, to: 140, dur: 1.2, vol: 0.4 }); }); };
  ciel.regler(three, N.theme, monde.couleurs, cleLook(i) === 'neon', N.lum);
  Object.assign(game, { t: 0, temps: 0, vies: TUNING.vies, chutes: 0, chocs: 0, pieces: 0, quilles: 0, etoiles: 0, cp: 10, finT: 0, squash: 1, coince: 0, sMax: 0, fantome: 0, intro: 0, clicT: 0, murs: 0, notes: 0, feux: 0, pas: -1, bebes: 0, demons: 0, couleur: null });
  teinter(null);
  placer(10);
  monde.maj(0);
}

// Démo derrière le menu : passe les dinosaures tant qu'ils ne sont pas chargés
const DANS = { mine: 'Dans la mine !', bille: 'Dans le tube !', verre: 'Sous la mer !', glace: 'La grotte de glace !', tuyau: 'Dans le tuyau !' };
const suivantDemo = (i) => { const k = i % NIVEAUX.length; return faunePrete(NIVEAUX[k].theme) ? k : 0; };

function placer(s) {
  Object.assign(b, { s, u: 0, y: monde.piste.y(s) + R + 2.5, vs: 0, vu: 0, vy: 0, vyPrec: 0, sol: false, boost: 0, tombe: 0, esquiveT: 0, wagon: 0, toile: 0, vol: null, flotte: 0, metro: 0, mouille: 0, k: 1 });
  monde.trouvailles.remise();
  Object.assign(cam, { s, u: 0, y: monde.piste.y(s) });
  manche.x0 = input.pointer.x;
  manche.y0 = input.pointer.y;
}

function jouer(i) {
  const { theme } = NIVEAUX[i];
  if (!faunePrete(theme)) {
    ecran(theme === 'dino' ? '<h1>Les dinosaures arrivent…</h1>' : '<h1>Les baleines arrivent…</h1>', {});
    chargerFaune(theme).then(() => jouer(i), () => titre());
    return;
  }
  loop.timeScale = 1;
  charger(i);
  game.mode = 'play';
  menu.classList.add('cache');
  sfx.select();
  dire(NIVEAUX[i].nom, 1.8);
  // Vue de loin : on découvre toute la construction, puis la caméra plonge vers la boule
  if (NIVEAUX[i].vue && (!params.test || params.get('vue') !== null)) game.intro = TUNING.intro;
  if (!store.get('aide', false)) {
    juice.after(1.7 + game.intro, () => dire(isTouch ? 'Pose le doigt : avancer\nGlisse de côté : tourner\nTire vers le bas : freiner' : 'Flèche haut : avancer, bas : freiner\nGauche et droite : tourner', 4.5, true));
    store.set('aide', true);
  }
}

// m : numéro d'un monde, pour revenir à ses niveaux
function titre(m = null) {
  loop.timeScale = 1;
  charger(suivantDemo(game.niveau + (game.demo ? 7 : 0)), true);
  game.mode = 'title';
  if (m === null) menuTitre(); else menuMonde(m);
}

// ---------- Écrans ----------
// Les parcours d'origine (dernier niveau de chaque monde) gardent leur ancienne clé : les étoiles déjà gagnées restent
const cle = (i, bar = game.barrieres) => { const m = Math.floor(i / PAR_MONDE), k = i % PAR_MONDE; return `${k === PAR_MONDE - 1 ? `n${m}` : `m${m}-${k}`}-${bar ? 'avec' : 'sans'}`; };
const reussi = (i) => [true, false].some((bar) => store.get(cle(i, bar), {}).etoiles > 0);
// Tous les mondes sont ouverts ; dans un monde, finir un niveau ouvre le suivant
const ouvert = (i) => i % PAR_MONDE === 0 || reussi(i) || reussi(i - 1);
const gagnees = (i) => store.get(cle(i), {}).etoiles || 0;
const fondDe = (n) => `background:linear-gradient(${n.tons?.ciel || THEMES[n.theme].ciel}, ${THEMES[n.theme].sol || THEMES[n.theme].horizon})`;
const etoiles = (n, cls = '') => `<span class="etoiles ${cls}">${[0, 1, 2].map((k) => (k < n ? '★' : '<i>★</i>')).join('')}</span>`;

function ecran(html, actions) {
  menu.innerHTML = `<div class="carte">${html}</div>`;
  menu.classList.remove('cache');
  annonce.style.opacity = 0;
  menu.querySelectorAll('button').forEach((e) => e.addEventListener('click', () => {
    input.endStep();
    actions[e.dataset.a](e.dataset.v);
  }));
}

const boutonsMode = () => `<div class="modes">
      <button data-a="mode" data-v="1" class="${game.barrieres ? 'on' : ''}">Avec barrières<small>on gagne toujours</small></button>
      <button data-a="mode" data-v="" class="${game.barrieres ? '' : 'on'}">Sans barrières<small>${TUNING.vies} boules, gare au vide</small></button>
    </div>`;
const choisirMode = (v, encore) => { game.barrieres = !!v; store.set('barrieres', !!v); sfx.click(); encore(); };

// D'abord les mondes, puis les niveaux du monde choisi
function menuTitre() {
  ecran(
    `<h1>${meta.title}</h1>${boutonsMode()}
    <div class="niveaux">${NIVEAUX.filter((n) => n.etape === 0).map((n) => {
    let e = 0;
    for (let k = 0; k < PAR_MONDE; k++) e += gagnees(n.monde * PAR_MONDE + k);
    return `<button data-a="monde" data-v="${n.monde}" style="${fondDe(n)}"><b>${n.monde + 1}</b>${n.nomMonde}<span class="etoiles">★ ${e} / ${PAR_MONDE * 3}</span></button>`;
  }).join('')}</div>`,
    { mode: (v) => choisirMode(v, menuTitre), monde: (v) => { sfx.click(); menuMonde(+v); } },
  );
}

function menuMonde(m) {
  const L = NIVEAUX.map((n, i) => [n, i]).filter(([n]) => n.monde === m);
  ecran(
    `<h1 class="petit">${L[0][0].nomMonde}</h1>${boutonsMode()}
    <div class="niveaux etapes">${L.map(([n, i]) => {
    const o = ouvert(i);
    return `<button data-a="niveau" data-v="${i}" ${o ? '' : 'disabled'} class="${n.final ? 'final' : ''}" style="${fondDe(n)}"><b>${o ? n.etape + 1 : '🔒'}</b>${n.nom}${etoiles(gagnees(i))}</button>`;
  }).join('')}</div>
    <div class="suite"><button data-a="retour">Tous les mondes</button></div>`,
    { mode: (v) => choisirMode(v, () => menuMonde(m)), niveau: (v) => jouer(+v), retour: () => { sfx.click(); menuTitre(); } },
  );
}

const monMonde = () => NIVEAUX[game.niveau].monde;
function bilan() {
  game.mode = 'bilan';
  const n = monde.pieces.length, k = game.pieces / n;
  game.etoiles = game.barrieres ? 1 + (k >= 0.5) + (k >= 0.85) : 1 + (k >= 0.6) + (game.chutes === 0);
  const avant = store.get(cle(game.niveau), {}), temps = +game.temps.toFixed(1);
  const record = !avant.temps2 || temps < avant.temps2;
  store.set(cle(game.niveau), { etoiles: Math.max(game.etoiles, avant.etoiles || 0), temps2: record ? temps : avant.temps2 });
  sfx.powerup();
  const but = game.barrieres
    ? `Pièces : ${game.pieces} / ${n}   (★★ dès ${Math.ceil(n * 0.5)}, ★★★ dès ${Math.ceil(n * 0.85)})`
    : `Pièces : ${game.pieces} / ${n}   (une ★ dès ${Math.ceil(n * 0.6)})\n${game.chutes ? `Chutes : ${game.chutes}   (une ★ sans tomber)` : 'Aucune chute !'}`;
  const dernier = game.niveau === NIVEAUX.length - 1;
  ecran(
    `<h1>${game.quilles === 10 ? 'Strike !' : 'Arrivée !'}</h1>${etoiles(game.etoiles, 'grand')}
    <p>Quilles : ${game.quilles} / 10\n${but}\nTemps : ${temps} s${record ? '   Nouveau record !' : `   (record : ${avant.temps2} s)`}</p>
    <div class="suite"><button data-a="menu">Niveaux</button><button data-a="encore">Rejouer</button>${dernier ? '' : `<button class="fort" data-a="suivant">${NIVEAUX[game.niveau].final ? 'Monde suivant' : 'Suivant'}</button>`}</div>`,
    { menu: () => titre(monMonde()), encore: () => jouer(game.niveau), suivant: () => jouer(game.niveau + 1) },
  );
}

function perdu() {
  game.mode = 'perdu';
  sfx.lose();
  ecran(
    `<h1>Plus de boules !</h1><p>Tu as fait ${Math.round((100 * game.sMax) / monde.piste.ligne)} % du chemin.</p>
    <div class="suite"><button data-a="menu">Niveaux</button><button data-a="barrieres">Mettre les barrières</button><button class="fort" data-a="encore">Réessayer</button></div>`,
    { menu: () => titre(monMonde()), encore: () => jouer(game.niveau), barrieres: () => { game.barrieres = true; store.set('barrieres', true); jouer(game.niveau); } },
  );
}

function pause(oui) {
  if (game.mode !== 'play') return;
  loop.pause(oui);
  if (!oui) { menu.classList.add('cache'); return; }
  const reprendre = () => { loop.pause(false); menu.classList.add('cache'); };
  ecran('<h1>Pause</h1><div class="suite"><button data-a="menu">Niveaux</button><button data-a="encore">Recommencer</button><button class="fort" data-a="reprendre">Reprendre</button></div>',
    { reprendre, menu: () => { loop.pause(false); titre(monMonde()); }, encore: () => { loop.pause(false); jouer(game.niveau); } });
}
btnPause.addEventListener('click', () => pause(true));

// ---------- Logique ----------
function lireCommandes() {
  if (game.demo || params.get('pilote') !== null) { piloter(monde, b, game.t, cmd, 16 * (NIVEAUX[game.niveau].vite || 1), game); return; }
  cmd.x = input.axis('left', 'right');
  cmd.gaz = input.axis('down', 'up');
  const p = input.pointer;
  if (p.pressed) { manche.x0 = p.x; manche.y0 = p.y; }
  if (p.down) {
    const dx = p.x - manche.x0, dy = p.y - manche.y0, max = 62;
    // le centre suit le doigt : revenir en arrière répond tout de suite
    if (Math.abs(dx) > max) manche.x0 = p.x - Math.sign(dx) * max;
    if (dy < -20) manche.y0 = p.y + 20;
    if (dy > max) manche.y0 = p.y - max;
    const k = clamp(dx / max, -1, 1);
    cmd.x = Math.sign(k) * Math.max(0, (Math.abs(k) - 0.08) / 0.92);
    cmd.gaz = dy > 34 ? -1 : 1;
  }
}

// Hauteur du sol sous la boule (-Infinity = vide)
function solSous(s, u) {
  const P = monde.piste;
  if (P.estTrou(s)) {
    for (const o of monde.ponts) if (o.bas !== false && Math.abs(s - o.s) <= o.hl + 0.4 && Math.abs(u - o.u) <= o.hw + 0.15) { b.pont = o; return P.y(s); }
    return -Infinity;
  }
  return Math.abs(u) <= P.largeur(s) / 2 + 0.12 ? P.y(s) : -Infinity;
}

// Choc contre un obstacle : normale (ns, nu), enfoncement, vitesse de l'obstacle
function choc(ns, nu, pen, os, ou, rebond, centreU) {
  b.s += ns * pen;
  b.u += nu * pen;
  const vn = (b.vs - os) * ns + (b.vu - ou) * nu;
  if (vn >= 0) return;
  b.vs -= (1 + rebond) * vn * ns;
  b.vu -= (1 + rebond) * vn * nu;
  b.vs = clamp(b.vs, -9, TUNING.vboost);
  b.vu = clamp(b.vu, -11, 11);
  b.boost = 0;
  if (game.barrieres || game.demo) {
    // aide : la boule contourne toute seule, du côté où il y a de la place
    b.esquive = Math.abs(centreU) > 0.6 ? -Math.sign(centreU) : b.u >= centreU ? 1 : -1;
    b.esquiveT = 0.7;
  }
  if (b.chocT > 0 || vn > -1.5) return;
  b.chocT = 0.25;
  game.chocs++;
  const k = clamp(-vn / 14, 0.2, 1);
  juice.shake(0.35 + 0.35 * k);
  if (!game.demo) juice.hitstop(0.03 + 0.04 * k);
  juice.punch(game, 'squash', -0.3 * k);
  son(() => { sfx.hit(); tone({ type: 'sine', freq: 190, to: 70, dur: 0.18, vol: 0.4 * k }); });
  gerbe(10 + 14 * k, [monde.couleurs.danger, '#ffffff', monde.couleurs.piece]);
}

// Planches dressées : la boule les percute, elles basculent et font un pont. Même un tout petit choc suffit.
function planches(dt) {
  for (const o of monde.ponts) {
    if (o.t !== 'planche') continue;
    if (!o.bas && b.tombe <= 0 && b.s > o.s0 - R - 0.25 && b.s < o.s0 + 3) {
      b.s = o.s0 - R - 0.25;
      if (!o.touche) {
        o.touche = true;
        o.va = -0.9 - Math.min(1, b.vs * 0.05);
        dire('Badaboum !', 1.1);
        juice.shake(0.3);
        son(() => { tone({ type: 'triangle', freq: 190, to: 80, dur: 0.16, vol: 0.5 }); tone({ type: 'sawtooth', freq: 140, to: 75, dur: 0.6, vol: 0.06, delay: 0.1 }); });
        gerbe(14, ['#c08a52', '#ffffff'], [2, 5], 3);
      }
      b.vs = Math.min(b.vs, 1.5); // elle attend que le passage s'ouvre
    }
    if (!o.touche || (o.bas && o.angle === 0)) continue;
    o.va -= 9 * Math.cos(o.angle) * dt;
    o.angle += o.va * dt;
    if (o.angle > 0) continue;
    o.angle = 0;
    if (!o.bas) {
      o.bas = true;
      juice.shake(0.55);
      son(() => { tone({ type: 'sine', freq: 120, to: 45, dur: 0.25, vol: 0.6 }); tone({ noise: true, freq: 700, to: 120, dur: 0.2, vol: 0.35 }); });
      monde.piste.pos(o.s0 + o.hl * 2, 0, 0.3, v2);
      particles.burst({ position: v2, count: 26, colors: ['#d8c3a0', '#ffffff', '#b9986c'], speed: [2, 6], lift: 2 });
    }
    o.va = o.va < -0.5 ? -o.va * 0.22 : 0;
  }
}
// Murs de briques : la boule passe au travers, les briques volent partout
function majMurs(dt, P) {
  const { liste, briques } = monde.casse;
  for (const w of liste) {
    if (w.casse || b.s < w.s - R - 0.5 || b.s > w.s + 3 || b.tombe > 0) continue;
    w.casse = true;
    const v = Math.max(9, b.vs), h = b.y - P.y(b.s);
    for (const o of briques) {
      if (o.mur !== w) continue;
      const du = o.u - b.u, dh = o.h - h, d = Math.hypot(du, dh), f = 1 / (1 + d * 0.28);
      o.vs = v * (0.55 + 0.75 * f) * rng.range(0.75, 1.2);
      o.vu = (du / (d + 0.4)) * v * 0.5 * f + rng.range(-1.5, 1.5);
      o.vh = 3 + 6 * f + dh * 0.7 + rng.range(-1, 2);
      o.x = rng.range(-1, 1); o.y = rng.range(-1, 1); o.z = rng.range(-1, 1);
      const n = Math.hypot(o.x, o.y, o.z) || 1;
      o.x /= n; o.y /= n; o.z /= n;
      o.va = rng.range(4, 11);
    }
    b.vs *= 0.9;
    game.murs++;
    dire(w.n > 25 ? 'PATATRAS !' : 'Crac !', 1);
    juice.shake(w.n > 25 ? 0.9 : 0.55);
    juice.hitstop(w.n > 25 ? 0.09 : 0.05);
    gerbe(w.n > 25 ? 60 : 30, ['#e23b32', '#f7c325', '#2f7fd8', '#ffffff'], [4, 11], 6);
    son(() => { sfx.explode(); for (let i = 0; i < 9; i++) tone({ type: 'square', freq: 500 + 90 * ((i * 5) % 7), to: 240, dur: 0.05, vol: 0.07, delay: 0.06 + i * 0.055 }); });
  }
  for (const o of briques) {
    if (!o.mur.casse || o.fini) continue;
    o.vh -= 24 * dt;
    o.s += o.vs * dt; o.u += o.vu * dt; o.h += o.vh * dt; o.a += o.va * dt;
    const dedans = Math.abs(o.u) < P.largeur(o.s) / 2 + 0.3 && !P.estTrou(o.s);
    if (o.h < 0.5 && dedans && o.h > -0.8) {
      o.h = 0.5;
      o.vh = o.vh < -3 ? -o.vh * 0.4 : 0;
      o.vs *= 0.72; o.vu *= 0.8; o.va *= 0.6;
      // la boule pousse les briques couchées sur le côté : jamais de blocage
      if (Math.abs(o.s - b.s) < 1.4 && Math.abs(o.u - b.u) < 1.6) { o.vu += (o.u >= b.u ? 1 : -1) * 7; o.vh = 4; o.va = 6; }
    }
    if (o.s < b.s - 14) o.k = Math.max(0, o.k - dt * 2);
    if (o.h < -16 || o.k <= 0) { o.fini = true; o.k = 0; }
  }
}
// Atterrissage sur une cible : bravo, et des pièces en plus
function viser() {
  for (const o of monde.cibles) {
    const d = Math.hypot(o.s - b.s, o.u - b.u);
    if (o.prise || d > o.r + 0.3) continue;
    o.prise = true;
    const mille = d < o.r * 0.5;
    game.pieces = Math.min(monde.pieces.length, game.pieces + (mille ? 5 : 2));
    dire(mille ? 'En plein dans le mille !' : 'Dans la cible !', 1.1);
    son(() => sfx.powerup());
    gerbe(mille ? 40 : 18, [monde.couleurs.piece, '#ffffff', monde.couleurs.danger], [3, 8], 5);
  }
}
// ---------- Trouvailles : ce que chaque obstacle spécial peut faire à la boule ----------
const COUL = new THREE.Color();
function teinter(hex) {
  mBoule.material.color.set(hex ? COUL.set(hex) : '#ffffff');
  mBoule.material.emissive.set(hex ? COUL.set(hex) : '#ffffff');
}
const J = {
  b, game, juice, sfx, tone, son, dire, gerbe, choc, tomber, teinte: teinter, P: null, haut: 0, libre: true, aide: true, gravite: 30,
  gerbeEn(s, u, h, count, colors, speed = [2, 6], lift = 3) { J.P.pos(s, u, h, v2); particles.burst({ position: v2, count, colors, speed, lift }); },
  // Transport : la boule suit un chemin tout tracé pendant T secondes. pos(f, o) remplit o.s, o.u, o.y (o.k = taille)
  porter(o) { b.vol = { ...o, t: 0, o: { s: b.s, u: b.u, y: b.y, k: 1 } }; b.sol = false; b.boost = 0; b.vu = 0; },
  sauter(s, u) { b.s = s; b.u = u; b.vu = 0; b.y = J.P.y(s) + R + 0.6; b.sol = false; b.vy = b.vyPrec = 0; cam.s = s; cam.u = u; cam.y = J.P.y(s); },
  bonus(n) { game.pieces = Math.min(monde.pieces.length, game.pieces + n); },
};
function majVol(dt, P) {
  const V = b.vol, s = b.s, u = b.u;
  V.t += dt;
  const f = Math.min(1, V.t / V.T);
  V.pos(f, V.o);
  b.vs = clamp((V.o.s - s) / dt, -30, 45); b.vu = (V.o.u - u) / dt;
  b.s = V.o.s; b.u = V.o.u; b.y = V.o.y; b.k = V.o.k;
  game.coince = 0; b.pont = null;
  if (f < 1) return;
  Object.assign(b, { vol: null, k: 1, vs: V.vs ?? 12, vu: 0, vy: 0, vyPrec: 0, sol: false });
  b.y = Math.max(b.y, P.y(b.s) + R);
  juice.shake(0.2);
  V.fin?.();
}

function collisions(P) {
  const haut = b.y - R - P.y(b.s); // hauteur sous la boule
  if (game.fantome > 0) return;
  for (const o of monde.obstacles) {
    if (Math.abs(o.s - b.s) > 5) continue;
    if (o.t === 'bloc' || o.t === 'pilon') {
      if (haut > 1.2 || o.h > 1.35) continue;
      const ds = b.s - clamp(b.s, o.s - o.hs, o.s + o.hs), du = b.u - clamp(b.u, o.u - o.hu, o.u + o.hu), d = Math.hypot(ds, du);
      if (d >= R) continue;
      if (d > 0.001) choc(ds / d, du / d, R - d, 0, 0, 0.45, o.u);
      else choc(-1, 0, b.s - (o.s - o.hs) + R, 0, 0, 0.45, o.u);
    } else if (o.t === 'barre') {
      if (haut > 0.8) continue;
      // direction de la barre dans (s, u) ; rotation.y = -cap + angle : +x tourne vers l'avant (-z)
      const cu = Math.cos(o.angle), cs = Math.sin(o.angle), rs = b.s - o.s, ru = b.u - o.u;
      const k = clamp(rs * cs + ru * cu, -o.L, o.L), ds = rs - cs * k, du = ru - cu * k, d = Math.hypot(ds, du), min = R + 0.25;
      if (d >= min || d < 0.0001) continue;
      choc(ds / d, du / d, min - d, cu * o.w * k, -cs * o.w * k, 0.7, 0);
    } else {
      if (o.t === 'roule' && !o.actif) continue;
      const ds = b.s - o.s, du = b.u - o.u, dh = o.t === 'pend' ? haut + R - o.h : Math.max(0, haut - 1.0);
      const min = R + o.r, d3 = Math.hypot(ds, du, dh), d = Math.hypot(ds, du) || 0.001;
      if (d3 >= min) continue;
      if (o.t === 'bumper') { juice.punch(o, 'k', 0.45, 0.45); son(() => tone({ type: 'square', freq: 330, to: 880, dur: 0.14, vol: 0.16 })); }
      choc(ds / d, du / d, min - d3, o.vs || 0, o.vu || 0, o.t === 'mob' ? 0.4 : o.t === 'bumper' ? 1.1 : 0.6, o.t === 'pend' ? 0 : o.u);
    }
  }
}

function majQuilles(dt, P) {
  const L = monde.quilles, haut = b.y - R - P.y(b.s);
  for (const o of L) {
    if (!o.tombe) {
      if (haut > 1 || Math.abs(o.s - b.s) > 2) continue;
      const ds = o.s - b.s, du = o.u - b.u, d = Math.hypot(ds, du) || 0.01;
      if (d < R + 0.2) renverser(o, ds / d, du / d, Math.max(4, Math.hypot(b.vs, b.vu)) * 0.75, true);
      continue;
    }
    if (o.fini) continue;
    // la quille vole, tape ses voisines, puis se couche
    o.vh -= 20 * dt;
    o.s += o.vs * dt; o.u += o.vu * dt; o.h += o.vh * dt;
    o.angle = Math.min(Math.PI / 2, o.angle + dt * 7);
    const dehors = Math.abs(o.u) > P.largeur(o.s) / 2 + 0.2 || P.estTrou(o.s);
    if (o.h <= 0 && !dehors) {
      o.h = 0;
      o.vh = o.vh < -2 ? -o.vh * 0.35 : 0;
      const f = Math.exp(-3 * dt);
      o.vs *= f; o.vu *= f;
      if (Math.abs(o.vs) + Math.abs(o.vu) < 0.15 && o.angle > 1.5) o.fini = true;
    }
    if (o.h < -14) o.fini = true;
    if (Math.abs(o.vs) + Math.abs(o.vu) > 1.5 && o.h > -0.5 && o.h < 1) for (const a of L) {
      if (a.tombe) continue;
      const ds = a.s - o.s, du = a.u - o.u, d = Math.hypot(ds, du);
      if (d < 0.75 && d > 0.01) renverser(a, ds / d, du / d, Math.hypot(o.vs, o.vu) * 0.75, false);
    }
  }
}

function renverser(o, ds, du, force, boule) {
  Object.assign(o, { tombe: true, ds, du, vs: ds * force, vu: du * force, vh: 1.5 + force * 0.22 });
  if (o.finale) game.quilles++;
  if (boule) { b.vs *= 0.985; juice.shake(0.12); }
  son(() => tone({ type: 'triangle', freq: 900, to: 420, dur: 0.09, vol: 0.28, vary: 0.25 }));
  if (o.finale && game.quilles === 10) {
    dire('STRIKE !', 2);
    juice.flash('#ffffff', 0.25, 0.5);
    if (!game.demo) { loop.timeScale = 0.35; juice.after(0.45, () => { loop.timeScale = 1; }); }
    son(() => { sfx.powerup(); sfx.explode(); });
    gerbe(70, [monde.couleurs.piece, monde.couleurs.fleur, '#ffffff'], [4, 11], 6);
  }
}

function tomber() {
  b.tombe = 0.9;
  son(() => tone({ type: 'sine', freq: 720, to: 110, dur: 0.8, vol: 0.28 }));
}

function apresChute() {
  if (monde.couleurs.sol) {
    son(() => tone({ noise: true, freq: 900, to: 120, dur: 0.4, vol: 0.4 }));
    gerbe(26, ['#ffffff', monde.couleurs.sol], [3, 7], 6);
  }
  if (!game.barrieres && !game.demo && game.mode === 'play') {
    game.vies--;
    game.chutes++;
    if (game.vies <= 0) return perdu();
    dire(game.vies === 1 ? 'Dernière boule !' : `Encore ${game.vies} boules`, 1.3);
  }
  placer(game.cp);
}

function update(dt) {
  if (game.annonceT > 0) game.annonceT -= dt;
  if (game.mode === 'bilan' || game.mode === 'perdu') {
    if (input.pressed('action')) menu.querySelector('.fort')?.click();
    monde.maj((game.t += dt));
    return;
  }
  if (game.mode === 'title' && input.pressed('action')) { jouer(0); return; }

  const P = monde.piste, N = NIVEAUX[game.niveau], aide = game.barrieres || game.demo;
  game.t += dt;
  monde.maj(game.t);
  if (monde.aimantee?.maj(b.s) && game.t - game.clicT > 0.07) { game.clicT = game.t; son(() => { tone({ type: 'square', freq: 1500, to: 900, dur: 0.03, vol: 0.05 }); tone({ type: 'triangle', freq: 520, dur: 0.05, vol: 0.16 }); }); }
  if (monde.concert) {
    // la musique avance avec le jeu : elle s'arrête en pause
    const pas = Math.floor(game.t * BPS * 4);
    if (pas !== game.pas) {
      game.pas = pas;
      son(() => jouerPas(pas));
      // feux d'artifice : un par mesure, une salve pour un « Bravo » et à l'arrivée
      if (b.s > monde.piste.ligne - 30) game.feux = 2;
      if (pas % 32 === 0 || (game.feux > 0 && pas % 2 === 0)) {
        if (game.feux > 0) game.feux--;
        monde.piste.pos(b.s + fxRng.range(26, 42), fxRng.sign() * fxRng.range(5, 17), fxRng.range(9, 17), v2);
        particles.burst({ position: v2, count: 34, colors: [NEONS[pas % 4], NEONS[(pas >> 1) % 4], '#ffffff'], speed: [5, 11], lift: 1 });
      }
    }
  }
  if (monde.fragile?.maj(b.s, dt) && game.t - game.clicT > 0.09) { game.clicT = game.t; son(() => tone({ noise: true, freq: 420, to: 90, dur: 0.16, vol: 0.2 })); }
  if (game.intro > 0) {
    game.intro -= dt;
    if (game.intro < TUNING.intro - 0.4 && game.intro > 0.9 && (input.pressed('action') || input.pressed('up') || input.pointer.pressed)) game.intro = 0.9;
    if (game.intro > 0) return;
    placer(10);
  }
  if (game.mode === 'play') game.temps += dt;
  for (const o of monde.pads) { if (o.repos > 0) o.repos -= dt; }
  for (const o of monde.pieces) if (o.prise > 0 && o.prise < 1) o.prise = Math.min(1, o.prise + dt * 4);
  if (b.chocT > 0) b.chocT -= dt;
  if (game.fantome > 0) game.fantome -= dt;
  lireCommandes();

  const fini = b.s > P.ligne;
  if (fini) {
    // Après la ligne : la boule file droit sur les quilles, puis freine
    cmd.gaz = b.s < P.ligne + 22 ? (b.vs < 12 ? 1 : 0) : -1;
    if (b.s > P.ligne + 16) cmd.x = 0;
    if (game.finT === 0) {
      dire('Arrivée !', 1.2);
      son(() => sfx.powerup());
      gerbe(50, [monde.couleurs.piece, monde.couleurs.fleur, monde.couleurs.bar1, '#ffffff'], [4, 9], 5);
      if (!game.demo) game.mode = 'fin';
    }
    game.finT += dt;
    if (game.finT > 4.4) { if (game.demo) charger(suivantDemo(game.niveau + 7), true); else bilan(); return; }
  }

  J.P = P; J.aide = aide; J.gravite = N.gravite;
  if (b.vol) {
    majVol(dt, P);
    ramasser(b.y - P.y(b.s));
    rouler(dt, P);
    return;
  }

  // Avancer, freiner, pente, turbo
  const vite = N.vite || 1, vmax = (b.boost > 0 ? TUNING.vboost : TUNING.vmax) * vite;
  if (b.boost > 0) { b.boost -= dt; b.vs = damp(b.vs, vmax, 4, dt); }
  if (b.tombe <= 0) {
    if (cmd.gaz > 0 && b.vs < vmax) b.vs += TUNING.accel * vite * cmd.gaz * dt;
    else if (cmd.gaz < 0) b.vs = Math.max(fini || aide ? 0 : TUNING.recul, b.vs - (b.vs > 0 ? TUNING.frein : 6) * dt);
    else b.vs -= b.vs * TUNING.roueLibre * dt;
    if (b.vs > vmax) b.vs = damp(b.vs, vmax, 1.6, dt);
    if (aide && cmd.gaz >= 0 && b.vs < TUNING.vAide) b.vs += TUNING.accel * dt;
    if (b.sol) b.vs -= N.gravite * TUNING.pente * (P.y(b.s + 0.5) - P.y(b.s - 0.5)) * dt;
  }

  // Tourner : la boule glisse vers la vitesse voulue, les virages poussent dehors
  let dir = cmd.x;
  if (b.esquiveT > 0) { b.esquiveT -= dt; if (dir === 0 || game.demo) dir = b.esquive; }
  const prise = b.sol ? N.grip : N.grip * 0.45;
  const vise = dir * TUNING.virage * clamp(0.45 + Math.abs(b.vs) / 16, 0.45, 1);
  if (b.tombe <= 0) b.vu = damp(b.vu, vise, prise, dt);
  const kap = P.courbure(b.s);
  if (b.sol) b.vu -= kap * b.vs * b.vs * TUNING.derive * dt * (aide ? 0.6 : 1) * (N.grip < 3 ? 0.6 : 1);
  // Looping : la boule y passe toute seule, toujours assez vite et bien au milieu
  const boucle = P.boucleA(b.s);
  if (boucle?.fil && b.tombe <= 0) {
    // Balancier : pendue au fil, la boule descend vite, remonte en ralentissant
    const f = (b.s - boucle.s0) / (boucle.s1 - boucle.s0);
    b.u = damp(b.u, 0, 8, dt); b.vu = 0; b.boost = 0;
    if (b.boucle !== boucle) { b.boucle = boucle; b.sol = true; b.y = P.y(b.s) + R; dire('Accroche-toi !', 1.2); son(() => { tone({ noise: true, freq: 2600, to: 700, dur: 0.18, vol: 0.25 }); tone({ type: 'sine', freq: 260, to: 620, dur: 1, vol: 0.18, delay: 0.1 }); tone({ type: 'sine', freq: 620, to: 300, dur: 0.9, vol: 0.14, delay: 1.1 }); }); gerbe(14, ['#ffffff'], [2, 5], 3); }
    b.vs = damp(b.vs, 14 + 13 * Math.sin(Math.PI * f), 6, dt);
  } else if (boucle?.canon && b.tombe <= 0) {
    // Canon : la boule se cale au fond, attend, et BOUM
    b.u = damp(b.u, 0, 10, dt); b.vu = 0;
    if (b.boucle !== boucle) { b.boucle = boucle; b.canonT = 0.7; b.sol = true; b.y = P.y(b.s) + R; son(() => tone({ type: 'square', freq: 120, to: 420, dur: 0.65, vol: 0.1 })); }
    if (b.canonT > 0) {
      b.vs = 0;
      b.canonT -= dt;
      juice.shake(0.05);
      if (b.canonT <= 0) { dire('BOUM !', 1); juice.shake(0.8); juice.flash('#fff2c0', 0.35, 0.3); son(() => sfx.explode()); gerbe(60, ['#ffffff', '#ffcf5a', '#ff8a3c', '#8d8480'], [4, 13], 6); }
    } else b.vs = TUNING.vcanon;
  } else if (boucle && b.tombe <= 0) {
    b.vs = damp(b.vs, TUNING.vloop * vite, 6, dt);
    b.vu -= b.u * 14 * dt;
    if (b.boucle !== boucle) {
      b.boucle = boucle;
      dire('Looping !', 1.4);
      son(() => tone({ type: 'sawtooth', freq: 200, to: 900, dur: 0.9, vol: 0.12 }));
    }
  } else if (!boucle) b.boucle = null;
  // Wagonnet : la boule saute dedans, il roule tout seul ; accélérer et freiner changent un peu l'allure
  const rails = b.tombe <= 0 && P.wagonA(b.s), assis = rails && b.s < rails[1] - 3;
  if (assis) {
    if (!b.wagon) { b.wagon = 0.001; dire('En wagonnet !', 1.3); son(() => { sfx.jump(); tone({ type: 'square', freq: 240, to: 180, dur: 0.12, vol: 0.12, delay: 0.35 }); }); }
    b.wagon += dt;
    b.u = damp(b.u, 0, 12, dt); b.vu = 0;
    b.vs = damp(b.vs, 21 + cmd.gaz * 4, 2.5, dt);
    // tac-tac des rails, étincelles dans les virages
    if (Math.floor(b.s / 4) !== Math.floor((b.s - b.vs * dt) / 4)) {
      son(() => { tone({ type: 'square', freq: 170, to: 90, dur: 0.04, vol: 0.09 }); tone({ type: 'square', freq: 150, to: 80, dur: 0.04, vol: 0.07, delay: 0.07 }); });
      if (Math.abs(P.courbure(b.s)) > 0.012) gerbe(6, ['#ffd23a', '#ff8a3c', '#ffffff'], [2, 5], 1);
    }
  } else if (b.wagon) {
    // au bout, il freine d'un coup et la boule est éjectée devant
    b.wagon = 0;
    if (b.tombe <= 0 && rails) { b.sol = false; b.vy = 6; juice.shake(0.35); son(sfx.jump); }
  }
  b.pont = null;
  const ySol0 = solSous(b.s, b.u);
  if (b.sol && b.pont) b.u += b.pont.vu * dt; // la plateforme emporte la boule
  b.s += (b.vs / (1 - kap * b.u)) * dt;
  b.u += b.vu * dt;
  planches(dt);
  if (b.s < 1) { b.s = 1; b.vs = Math.max(0, b.vs); }
  if (b.s > P.total - 2) { b.s = P.total - 2; b.vs = 0; }

  // Barrières
  if (aide || fini || boucle || P.tunnelA(b.s)) {
    const lim = P.largeur(b.s) / 2 - R + 0.05;
    if (Math.abs(b.u) > lim) {
      const k = Math.sign(b.u);
      b.u = k * lim;
      if (b.vu * k > 2.5) {
        son(() => tone({ type: 'triangle', freq: 260, to: 180, dur: 0.1, vol: 0.3 }));
        gerbe(6, [monde.couleurs.bar1, '#ffffff'], [1, 4], 1);
      }
      if (b.vu * k > 0) b.vu *= -0.35;
    }
  }

  if (b.tombe <= 0) collisions(P);
  J.haut = b.y - R - P.y(b.s);
  J.libre = game.fantome <= 0 && b.tombe <= 0;
  monde.trouvailles.maj(J, dt, game.t);
  if (b.vol) { rouler(dt, P); return; }
  majQuilles(dt, P);
  if (monde.casse) majMurs(dt, P);

  // Hauteur : coller au sol, décoller sur les tremplins, retomber
  const ySol = b.tombe > 0 ? -Infinity : solSous(b.s, b.u);
  // Pont de toile : la boule y rebondit sans arrêt. Foule : les fans la font sauter de main en main
  const foule = P.fouleA(b.s);
  if (b.sol && foule) {
    if (!b.toile) { dire('La foule te porte !', 1.5); son(() => tone({ noise: true, freq: 1400, to: 2600, dur: 1.6, vol: 0.14, attack: 0.3 })); }
    b.toile = 1; b.sol = false; b.vy = 5.5;
    son(() => tone({ type: 'triangle', freq: 330, to: 440, dur: 0.09, vol: 0.16 }));
    gerbe(5, NEONS, [2, 4], 2);
  } else if (b.sol && !boucle && P.toileA(b.s)) {
    if (!b.toile) dire('Boing ! Boing !', 1.2);
    b.toile = 1; b.sol = false; b.vy = 10;
    juice.punch(game, 'squash', 0.4);
    son(() => tone({ type: 'sine', freq: 190, to: 520, dur: 0.22, vol: 0.4 }));
    gerbe(8, ['#ffffff', '#ff3148'], [2, 4], 2);
  } else if (b.sol) b.toile = 0;
  if (assis) {
    b.sol = true; b.vy = b.vyPrec = 0;
    b.y = ySol + R + 1.05 * Math.min(1, b.wagon / 0.25) + 1.3 * Math.sin(Math.PI * Math.min(1, b.wagon / 0.4));
  } else if (b.sol) {
    const vySol = ySol === -Infinity || ySol0 === -Infinity ? -Infinity : (ySol - ySol0) / dt;
    if (ySol === -Infinity || vySol < b.vyPrec - N.gravite * dt - 2.2) { b.sol = false; b.vy = Math.max(0, b.vyPrec); }
    else { b.y = ySol + R; b.vyPrec = vySol; }
  }
  if (!b.sol) {
    b.vy -= N.gravite * (b.flotte ? 0.2 : 1) * dt;
    b.y += b.vy * dt;
    if (ySol !== -Infinity && b.y - R <= ySol) {
      if (b.y - R < ySol - 0.75) { b.vs = Math.min(0, b.vs) - 1; tomber(); } // pris le bord en pleine face
      else {
        const impact = -b.vy;
        b.y = ySol + R;
        b.vyPrec = 0;
        if (impact > 4) viser();
        if (impact > 7) b.vy = impact * 0.22;
        else { b.sol = true; b.vy = 0; }
        if (impact > 3.5) {
          juice.punch(game, 'squash', -Math.min(0.4, impact * 0.035));
          juice.shake(Math.min(0.35, impact * 0.025));
          son(() => tone({ type: 'sine', freq: 150, to: 60, dur: 0.14, vol: 0.45 }));
          gerbe(8, ['#ffffff', monde.couleurs.piste2], [1.5, 4], 1);
        }
      }
    } else if (b.tombe <= 0 && b.y - R < P.y(b.s) - 1) tomber();
  }
  if (b.tombe > 0) {
    b.tombe -= dt;
    if (b.y < monde.ySol + R || b.tombe <= 0) { apresChute(); return; }
  }

  // Pièces, champignons, turbos, points de passage
  const h = b.y - P.y(b.s);
  ramasser(h);
  // Dalles à musique : chacune joue la note suivante ; huit d'affilée = feu d'artifice
  for (const o of monde.dalles) {
    if (o.k > 0) o.k = Math.max(0, o.k - dt * 2);
    if (o.jouee || h > R + 0.6 || Math.abs(o.s - b.s) > 1.3 || Math.abs(o.u - b.u) > 1.7) continue;
    o.jouee = true; o.k = 1;
    son(() => jouerDalle(game.notes));
    game.notes++;
    gerbe(12, NEONS, [2, 6], 4);
    if (game.notes % 8 === 0) { dire('Bravo !', 1); game.feux = 5; son(() => sfx.powerup()); }
  }
  for (const o of monde.pads) {
    if (o.repos > 0 || h > R + 0.4 || Math.hypot(o.s - b.s, o.u - b.u) > 1.75) continue;
    o.repos = 0.8;
    if (o.t === 'saut') {
      Object.assign(b, { vy: TUNING.saut, sol: false, vs: Math.max(b.vs, 11) });
      juice.punch(o, 'k', 2.5, 0.7);
      juice.punch(game, 'squash', 0.35);
      son(sfx.jump);
      gerbe(16, [monde.couleurs.fleur, '#ffffff'], [2, 5], 2);
    } else {
      b.boost = 1.1;
      juice.shake(0.2);
      son(() => { tone({ type: 'sawtooth', freq: 180, to: 760, dur: 0.4, vol: 0.14 }); tone({ noise: true, freq: 700, to: 3500, dur: 0.45, vol: 0.2 }); });
      gerbe(20, [monde.couleurs.piece, '#ffffff'], [3, 7], 1);
    }
  }
  for (const o of monde.cps) {
    if (o.pris || b.s < o.s || !b.sol) continue;
    o.pris = true;
    game.cp = o.s + 1;
    o.k = 1;
    juice.tween(o, { k: 0 }, 0.8);
    if (!aide) dire('Point de passage', 0.9, true);
    son(() => [523, 659, 784].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.12, vol: 0.2, vary: 0, delay: i * 0.07 })));
  }

  // Coincé avec barrières : on passe à travers, pour gagner à coup sûr
  if (b.s > game.sMax + 1) { game.sMax = b.s; game.coince = 0; }
  else if (aide && cmd.gaz >= 0 && !fini && (game.coince += dt) > TUNING.bloqueApres) { game.fantome = 1.6; game.coince = 0; }

  rouler(dt, P);
}

function ramasser(h) {
  for (const o of monde.pieces) {
    if (o.prise || Math.abs(o.s - b.s) > 1.3 || Math.abs(o.u - b.u) > 1.15 || Math.abs(o.h - h) > 1.35) continue;
    o.prise = 0.01;
    game.pieces = Math.min(monde.pieces.length, game.pieces + 1);
    son(() => { const f = 780 * 2 ** ((game.pieces % 8) / 12); tone({ type: 'triangle', freq: f, dur: 0.07, vol: 0.22, vary: 0 }); tone({ type: 'triangle', freq: f * 1.5, dur: 0.16, vol: 0.2, vary: 0, delay: 0.06 }); });
    gerbe(9, [monde.couleurs.piece, '#ffffff'], [2, 5], 2);
  }
}

function rouler(dt, P) {
  // Rotation, bruit de roulement, traînée
  const cap = P.cap(b.s);
  v1.set(Math.sin(cap) * b.vs + Math.cos(cap) * b.vu, 0, -Math.cos(cap) * b.vs + Math.sin(cap) * b.vu);
  const vit = v1.length();
  if (vit > 0.01) {
    v2.crossVectors(HAUT, v1).normalize();
    mBoule.quaternion.premultiply(rot.setFromAxisAngle(v2, (vit * dt) / R));
  }
  P.pos(b.s, b.u, b.y - P.y(b.s), posBoule);
  b.bruit += vit * dt;
  if (b.bruit > 2) {
    b.bruit = 0;
    if (b.sol) {
      son(() => tone({ noise: true, freq: 160 + vit * 22, to: 90, dur: 0.16, vol: 0.05 + vit * 0.004 }));
      if (vit > 15) { v2.copy(posBoule).y -= R * 0.8; particles.burst({ position: v2, count: 3, colors: [monde.couleurs.piece, '#ffffff'], speed: [0.5, 2], lift: 1 }); }
    }
  }
  majCamera(dt);
}

const smoothstep = (x, a, c) => { const t = clamp((x - a) / (c - a), 0, 1); return t * t * (3 - 2 * t); };
function majCamera(dt) {
  if (b.tombe <= 0) {
    cam.s = damp(cam.s, b.s, 12, dt);
    cam.u = damp(cam.u, b.u, 6, dt);
    cam.y = damp(cam.y, Math.max(b.y - R, monde.piste.y(b.s) - 0.5), b.sol ? 9 : 3.5, dt);
  }
  let fuite = 0;
  for (const g of monde.trouvailles.liste) if (g.poursuit?.()) fuite = 1;
  cam.fuite = damp(cam.fuite, fuite, 2.5, dt);
  cam.fov = damp(cam.fov, TUNING.fov + clamp(b.vs - 9, 0, 17) * 1.2, 4, dt);
}

// ---------- Dessin ----------
// Qualité adaptative : si l'appareil peine, on baisse la finesse de l'image, puis les ombres du décor
function adapter() {
  if (params.test) return;
  const t = performance.now(), d = t - qualite.avant;
  qualite.avant = t;
  if (d > 200) return; // pause, onglet caché, chargement
  qualite.somme += d;
  if (++qualite.n < 90) return;
  const moyenne = qualite.somme / qualite.n;
  qualite.n = qualite.somme = 0;
  if (moyenne < 21) return;
  if (qualite.ratio > 0.8) {
    qualite.ratio = Math.max(0.75, qualite.ratio * 0.85);
    renderer.setPixelRatio(qualite.ratio);
    three.resize();
  } else if (qualite.ombres) {
    qualite.ombres = false;
    monde.ombresLegeres();
  }
}

let hudCle = '';
function render() {
  adapter();
  const P = monde.piste, portrait = camera.aspect < 1, o = juice.offset;
  P.pos(b.s, b.u, b.y - P.y(b.s), socle.position);
  const q = game.squash;
  socle.scale.set(1 + (1 - q) * 0.5, q, 1 + (1 - q) * 0.5).multiplyScalar(b.k ?? 1);
  monde.dessine(game.t, b.s, socle.position);

  const recul = TUNING.camRecul * (portrait ? 1.2 : 1) + cam.fuite * TUNING.camFuite[0];
  P.pos(cam.s - recul, cam.u * 0.75, 0, camera.position, true).y = cam.y + P.arc(cam.s) * 0.9 + TUNING.camHaut * (portrait ? 1.15 : 1) + cam.fuite * TUNING.camFuite[1];
  P.pos(cam.s + TUNING.camDevant, cam.u * 0.55, 0, v2, true);
  v2.y = P.arc(cam.s) + damp(cam.y, P.y(cam.s + TUNING.camDevant), 1, 0.6) + 0.3;
  // Looping : la caméra recule sur le côté et regarde la boule faire le tour
  for (const l of P.boucles) {
    if (l.canon) continue;
    const k = smoothstep(cam.s, l.s0 - 16, l.s0 + 8) * (1 - smoothstep(cam.s, l.s1 - 10, l.s1 + 10));
    if (k <= 0) continue;
    const c = l.r * (portrait ? -2.6 : -2.05), a = l.r * (portrait ? 1.3 : 0.85);
    v1.set(l.x + l.cos * c - l.sin * a, l.y + l.r * 0.8, l.z + l.sin * c + l.cos * a);
    camera.position.lerp(v1, k);
    v1.set(l.x + l.cos * l.ecart * 0.5, l.y + l.r, l.z + l.sin * l.ecart * 0.5).lerp(socle.position, portrait ? 0.7 : 0.35);
    v2.lerp(v1, k);
  }
  if (game.intro > 0) {
    // De loin, en tournant lentement ; puis la caméra descend vers la boule
    const t = TUNING.intro - game.intro, k = smoothstep(game.intro, 2.3, 0), V = monde.vue, a = V.a + (t - 2) * 0.1, r = V.r * (portrait ? 1.45 : 1);
    v1.set(V.x + Math.cos(a) * r, V.y + r * 0.4, V.z + Math.sin(a) * r);
    camera.position.lerpVectors(v1, v3.copy(camera.position), k);
    v2.lerpVectors(v1.set(V.x, V.y - r * 0.04, V.z), v3.copy(v2), k);
    scene.fog.near = 60 + 190 * (1 - k);
    scene.fog.far = 250 + 380 * (1 - k);
  }
  camera.position.x += o.x * 0.03;
  camera.position.y += o.y * 0.03;
  camera.lookAt(v2);
  const fov = cam.fov + (portrait ? 10 : 0);
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  P.pos(cam.s + 22, 0, 0, v2, true);
  monde.trier(camera);
  // la caméra passe dans le portique d'arrivée : on le cache avant qu'il bouche la vue
  monde.portique.visible = Math.abs(cam.s - recul - P.ligne) > 4;
  if (monde.sVolcan) {
    // Dans le volcan : sombre, éclairé d'en bas par la lave
    const k = smoothstep(b.s, monde.sVolcan.s0 - 66, monde.sVolcan.s0 - 44) * (1 - smoothstep(b.s, monde.sVolcan.s1 + 66, monde.sVolcan.s1 + 92));
    ciel.grotte(three, k);
    if (k > 0.05 && !game.grotte) { game.grotte = true; dire('Dans le volcan !', 1.6); juice.shake(0.5); son(() => tone({ noise: true, freq: 190, to: 60, dur: 2.2, vol: 0.5 })); } else if (k === 0) game.grotte = false;
  }
  for (const t of P.tunnels) {
    const sous = t.sous, k = sous ? +(camera.position.y < monde.ySol) : smoothstep(b.s, t.s0 - 4, t.s0 + 10) * (1 - smoothstep(b.s, t.s1 - 4, t.s1 + 10));
    if (b.s < t.s0 - 20 || b.s > t.s1 + 30) continue;
    ciel.grotte(three, k, monde.genreTunnel);
    if (k > 0.4 && !game.grotte) { game.grotte = true; dire(DANS[monde.genreTunnel], 1.6); son(() => tone({ type: 'sine', freq: sous ? 520 : 240, to: sous ? 120 : 480, dur: 0.9, vol: 0.25 })); } else if (k === 0) game.grotte = false;
  }
  monde.fond?.dessine(game.t, b.s);
  monde.faune?.dessine(game.t, camera, b.s);
  ciel.suivre(three, camera, v2, game.t);
  three.render();

  ui.syncFlash();
  annonce.style.opacity = menu.classList.contains('cache') ? clamp(game.annonceT * 4, 0, 1) : 0;
  const jeu = game.mode === 'play' || game.mode === 'fin';
  btnPause.style.display = game.mode === 'play' ? '' : 'none';
  const av = Math.round(clamp(b.s / P.ligne, 0, 1) * 50) * 2;
  const k = jeu ? `${game.pieces}|${game.vies}|${av}|${game.barrieres}` : '';
  if (k !== hudCle) {
    hudCle = k;
    ui.setHud(jeu ? `<span>Pièces ${game.pieces}</span><span class="jauge"><i style="width:${av}%"></i></span><span class="vies">${game.barrieres ? 'Barrières' : `${'●'.repeat(game.vies)}<i>${'●'.repeat(TUNING.vies - game.vies)}</i>`}</span>` : '');
  }
  const p = input.pointer, montre = game.mode === 'play' && p.down;
  doigt.style.display = montre ? 'block' : 'none';
  if (montre) {
    doigt.style.transform = `translate(${manche.x0}px, ${manche.y0}px)`;
    point.style.transform = `translate(${clamp(p.x - manche.x0, -62, 62)}px, ${clamp(p.y - manche.y0, -62, 62)}px)`;
  }
}

// ---------- Lancement ----------
// Les animaux (6 Mo) se chargent en fond, un monde après l'autre ; les tests attendent les leurs
// Tests : ?monde=1..12&niv=1..5  &barrieres=0|1  &pilote (joue tout seul)
const demande = (clamp(params.num('monde', 1), 1, NIVEAUX.length / PAR_MONDE) - 1) * PAR_MONDE + clamp(params.num('niv', 1), 1, PAR_MONDE) - 1;
if (params.test) await chargerFaune(NIVEAUX[demande].theme);
else (async () => { for (const t of ['plage', 'banquise', 'dino']) await chargerFaune(t).catch(() => {}); })();
charger(0, true);
const loop = startGame({
  update,
  render,
  debugInfo: () => ({ ...three.info(), finesse: +renderer.getPixelRatio().toFixed(2) }),
  state: () => ({
    mode: game.mode, look: cleLook(game.niveau), niveau: `${monMonde() + 1}-${NIVEAUX[game.niveau].etape + 1}`, barrieres: game.barrieres,
    s: +b.s.toFixed(1), u: +b.u.toFixed(2), h: +(b.y - R - monde.piste.y(b.s)).toFixed(2), v: +b.vs.toFixed(1),
    ligne: monde.piste.ligne, temps: +game.temps.toFixed(1), vies: game.vies, chutes: game.chutes, chocs: game.chocs,
    murs: game.murs, bebes: game.bebes, demons: game.demons, couleur: game.couleur, vol: !!b.vol, notes: `${game.notes}/${monde.dalles.length}`, planches: monde.ponts.filter((o) => o.bas).length, cibles: monde.cibles.filter((o) => o.prise).length,
    pieces: `${game.pieces}/${monde.pieces.length}`, quilles: game.quilles, etoiles: game.etoiles,
  }),
  onPause: pause,
});

if (params.test && params.get('screen') !== 'title') {
  game.barrieres = params.num('barrieres', 0) === 1;
  jouer(demande);
  if (params.get('s')) { game.cp = params.num('s', 10); placer(game.cp); } // &s=320 : commence à cet endroit
} else {
  game.mode = 'title';
  menuTitre();
}
