// Le carnet de Pipoute : vœux, constellations, album, lunes. Une page HTML posée sur le jeu, qui continue derrière.
import { fxRng } from '@kit/index.js';
import * as D from './decor.js';
import { imageTete } from './decor-suite.js';
import { ECO, PIECES, HABITANTS, CONSTELLATIONS, prixConstellation, debutMonde, nombre } from './economie.js';
import { monde, NB_SOEURS } from './mondes.js';
import { game, texteVoeu, autreVoeu, niveauCiel, acheterConstellation, casesAlbum, cielAchetable, accorder, nbEtages, nbCartes, aCarte, tiragePret, voeuxRestants, tirerCarte } from './partie.js';
import { CARTES, TIREES, parId, imageCarte, imageDos } from './oracle.js';

const el = (balise, classe, texte) => { const e = document.createElement(balise); if (classe) e.className = classe; if (texte !== undefined) e.textContent = texte; return e; };
const dessin = (im, taille) => { im.c.style.width = im.c.style.height = `${taille}px`; return im.c; };
const ONGLETS = [['voeux', 'Vœux'], ['oracle', 'Oracle'], ['ciel', 'Constellations'], ['album', 'Album'], ['lunes', 'Lunes']];

const fond = el('div', 'carnet cache');
const page = el('div', 'carnet-page');
const barre = el('div', 'carnet-barre'), corps = el('div', 'carnet-corps');
page.append(barre, corps);
fond.append(page);
document.body.append(fond);
let onglet = 'voeux', minuterie = 0;

const bouton = (texte, action, classe = '') => {
  const b = el('button', `carnet-btn ${classe}`, texte);
  b.addEventListener('click', () => { action(); b.blur(); dessiner(); });
  return b;
};

const PAGES = {
  voeux() {
    corps.append(el('p', 'carnet-note', `Les habitants de la forêt ont toujours un vœu. Prends ton temps. ${game.exauces ? `Déjà exaucés : ${game.exauces}.` : ''}`));
    game.voeux.forEach((v, k) => {
      const l = el('div', 'carnet-ligne'), t = el('div', 'carnet-texte');
      const jauge = el('div', 'jauge'), plein = el('i');
      plein.style.width = `${(v.fait / v.but) * 100}%`;
      jauge.append(plein);
      t.append(el('b', '', HABITANTS[v.qui]), el('span', '', `${texteVoeu(v)}${v.genre === 'objet' ? ` (étage ${v.etage + 1})` : ''}`), jauge);
      l.append(dessin(imageTete(v.qui), 58), t, el('span', 'poussiere', `+${v.prix}`));
      l.append(v.fini ? el('b', '', 'Merci !') : bouton('Autre vœu', () => autreVoeu(k), 'discret'));
      corps.append(l);
    });
  },
  oracle() {
    const n = nbCartes(), fini = game.oracle.length >= TIREES.length, reste = voeuxRestants();
    const tete = el('div', 'carnet-ligne'), t = el('div', 'carnet-texte');
    t.append(el('b', '', `L'oracle de Pipoute : ${n} cartes sur ${CARTES.length}`), el('span', '', tiragePret() ? 'Une carte t\'attend !'
      : fini ? (n < CARTES.length ? 'Il ne manque que des cartes de lune.' : 'L\'oracle est complet. Il est à toi.')
        : `Prochain tirage dans ${reste} vœu${reste > 1 ? 'x' : ''} exaucé${reste > 1 ? 's' : ''}. Chaque lune apporte aussi sa carte.`), el('em', '', `Chaque carte : toutes les récoltes +${Math.round(ECO.oracle * 100)} %`));
    tete.append(t);
    if (tiragePret()) tete.append(bouton('Tirer une carte', () => tirage(), 'appel'));
    else if (n) tete.append(bouton('Poser une question', () => question(), 'discret'));
    corps.append(tete);
    for (const groupe of ['La famille', 'La magie et la forêt', 'Les quatorze lunes']) {
      corps.append(el('h3', 'carnet-titre', groupe));
      const g = el('div', 'oracle');
      for (const k of CARTES) {
        if (k.groupe !== groupe) continue;
        const ok = aCarte(k.id), b = el('button', `carte ${ok ? '' : 'cachee'}`);
        b.append(vignette(ok ? k.id : null));
        b.setAttribute('aria-label', ok ? k.nom : 'Carte à découvrir');
        if (ok) b.addEventListener('click', () => montrer(k.id)); else b.disabled = true;
        g.append(b);
      }
      corps.append(g);
    }
  },
  ciel() {
    corps.append(el('p', 'carnet-note', 'Allume des étoiles avec tes poussières. Leur effet dure pour toujours.'));
    for (const c of CONSTELLATIONS) {
      const n = niveauCiel(c.id), prix = prixConstellation(c, n), plein = n >= c.max;
      const l = el('div', 'carnet-ligne'), t = el('div', 'carnet-texte');
      t.append(el('b', '', `${c.nom}${n ? ` ${'★'.repeat(Math.min(5, n))}${n > 5 ? ` ${n}` : ''}` : ''}`), el('span', '', n ? c.effet(n) : 'Pas encore allumée'));
      if (!plein) t.append(el('em', '', `Ensuite : ${c.effet(n + 1)}`));
      const b = bouton(plein ? 'Complète' : String(prix), () => acheterConstellation(c.id), plein ? 'discret' : 'achat');
      b.disabled = plein || game.poussieres < prix;
      l.append(t, b);
      corps.append(l);
    }
  },
  album() {
    const n = casesAlbum();
    corps.append(el('p', 'carnet-note', `${n} trésor${n > 1 ? 's' : ''} sur ${PIECES.length * 4}. Chaque trésor : toutes les récoltes +${Math.round(ECO.album * 100)} %. Les rares brillent et t'attendent : cueille-les au doigt.`));
    const g = el('div', 'album');
    PIECES.forEach((p, type) => {
      for (let k = 0; k < 4; k++) {
        const q = game.album[type]?.[k] ?? 0, c = el('div', `case ${q ? '' : 'vide'}`);
        if (q || k === 0) c.append(dessin(D.imageObjet(p.objet, k), 52));
        else c.append(el('b', 'mystere', '?'));
        c.append(el('span', '', q ? `${p.un}${k ? ` ${accorder(ECO.rares[k].nom, p.f)}` : ''}` : k ? accorder(ECO.rares[k].nom, p.f) : '???'), el('em', '', q ? `x${nombre(q)}` : ''));
        g.append(c);
      }
    });
    corps.append(g);
  },
  lunes() {
    const n = game.lunes;
    corps.append(el('p', 'carnet-note', n < NB_SOEURS
      ? `${n} lune${n > 1 ? 's' : ''} sur ${NB_SOEURS} à la maison. Chacune double toutes les récoltes et s'occupe de ses étages.`
      : `Les ${NB_SOEURS} sœurs sont réunies, et ${n - NB_SOEURS} bébé${n - NB_SOEURS > 1 ? 's' : ''} lune${n - NB_SOEURS > 1 ? 's' : ''}. Votre arbre compte ${nbEtages()} étages.`));
    const g = el('div', 'album lunes');
    for (let m = 0; m < Math.max(NB_SOEURS, n + 1); m++) {
      const M = monde(m), ok = m < n, c = el('div', `case ${ok ? '' : 'vide'}`);
      if (m <= n) c.append(dessin(D.image(90, 90, (x) => D.lune(x, 45, 45, 24, 1, 1, M)), 76));
      else c.append(el('b', 'mystere', '☾'));
      c.append(el('span', '', m <= n ? M.nom : '???'), el('em', '', ok ? (M.qualite ?? 'la grande sœur') : m === n ? `étage ${debutMonde(m + 1)}` : ''));
      g.append(c);
    }
    corps.append(g);
  },
};

// ---------- Oracle : vignettes, tirage, lecture ----------
const petites = new Map(); // cartes réduites, gardées en mémoire légère (150 x 240)
function vignette(id) {
  const c = el('canvas');
  c.width = 150; c.height = 240;
  if (!petites.has(id)) {
    const p = el('canvas'), im = id ? imageCarte(id) : imageDos();
    p.width = 150; p.height = 240;
    const x = p.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(im.c, 0, 0, 150, 240);
    im.c.width = 0;
    petites.set(id, p);
  }
  c.getContext('2d').drawImage(petites.get(id), 0, 0);
  return c;
}
const scene = el('div', 'tirage cache');
document.body.append(scene);
const quitter = () => { scene.classList.add('cache'); scene.replaceChildren(); dessiner(); };
scene.addEventListener('pointerdown', (e) => e.stopPropagation());
function montrer(id, titre = '') {
  const k = parId.get(id), b = el('button', 'carnet-btn', 'Garder ce message');
  const lecture = el('div', 'lecture'), t = el('div', 'lecture-texte');
  if (titre) t.append(el('em', '', titre));
  t.append(el('h2', '', k.nom), el('p', '', k.message), b);
  b.addEventListener('click', quitter);
  const im = imageCarte(id).c;
  im.className = 'grande retournee';
  lecture.append(im, t);
  scene.replaceChildren(lecture);
  scene.classList.remove('cache');
}
// Trois cartes face cachée : on choisit celle qui appelle.
function choisir(consigne, quoi) {
  const rang = el('div', 'rang');
  let fait = false;
  for (let i = 0; i < 3; i++) {
    const b = el('button', 'dos');
    b.setAttribute('aria-label', `Carte ${i + 1}`);
    b.style.setProperty('--i', i);
    b.append(imageDos().c);
    b.addEventListener('click', () => {
      if (fait) return;
      fait = true;
      rang.classList.add('choisi');
      b.classList.add('elue');
      setTimeout(quoi, 650);
    });
    rang.append(b);
  }
  scene.replaceChildren(el('p', 'consigne', consigne), rang);
  scene.classList.remove('cache');
}
const tirage = () => choisir('Ferme les yeux une seconde. Choisis la carte qui t\'appelle.', () => { const id = tirerCarte(); if (id) montrer(id, 'Nouvelle carte !'); else quitter(); });
/** Autant de fois qu'on veut : relit une carte déjà trouvée, au hasard. */
const question = () => choisir('Pense à une question. Puis choisis une carte.', () => { const a = CARTES.filter((k) => aCarte(k.id)); montrer(fxRng.pick(a).id, 'L\'oracle te répond'); });

function dessiner() {
  barre.replaceChildren(...ONGLETS.map(([id, nom]) => {
    const b = el('button', `onglet ${id === onglet ? 'actif' : ''}`, nom);
    if ((id === 'ciel' && cielAchetable()) || (id === 'oracle' && tiragePret())) b.append(el('i', 'point'));
    b.addEventListener('click', () => { onglet = id; corps.scrollTop = 0; dessiner(); });
    return b;
  }), el('span', 'poussiere', nombre(game.poussieres)), Object.assign(bouton('Fermer', fermer, 'fermer')));
  const h = corps.scrollTop;
  corps.replaceChildren();
  PAGES[onglet]();
  corps.scrollTop = h;
}
export function ouvrir(quoi) {
  if (quoi) onglet = quoi;
  else if (tiragePret()) onglet = 'oracle';
  else if (cielAchetable()) onglet = 'ciel';
  game.menu = true;
  fond.classList.remove('cache');
  corps.scrollTop = 0;
  dessiner();
  if (onglet === 'oracle' && quoi && tiragePret()) tirage();
  clearInterval(minuterie);
  minuterie = setInterval(() => { if (onglet === 'voeux') dessiner(); }, 1000);
}
export function fermer() {
  scene.classList.add('cache');
  game.menu = false;
  clearInterval(minuterie);
  fond.classList.add('cache');
}
fond.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.target === fond) fermer(); });
// Espace et flèches : pas de clic fantôme dans le jeu pendant la lecture.
addEventListener('keydown', (e) => { if (game.menu && e.code === 'Escape') { e.stopImmediatePropagation(); fermer(); } }, true);
