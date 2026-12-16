// Le carnet de Pipoute : vœux, constellations, album, lunes. Une page HTML posée sur le jeu, qui continue derrière.
import { fxRng } from '@kit/index.js';
import * as D from './decor.js';
import { imageTete } from './decor-suite.js';
import { ECO, PIECES, HABITANTS, CONSTELLATIONS, prixConstellation, debutMonde, nombre } from './economie.js';
import { monde, NB_SOEURS } from './mondes.js';
import { game, texteVoeu, autreVoeu, niveauCiel, acheterConstellation, casesAlbum, cielAchetable, accorder, nbEtages, nbCartes, aCarte, tiragePret, voeuxRestants, tirerCarte,
  lancerJeu, partirEnPromenade, veiller, focus, decoDe, prixMaison, decorer, decorerPartout, changerTenue } from './partie.js';
import { JEUX, ENERGIES, RECETTES } from './jeux.js';
import { QUETES, PROMENADES } from './aventures.js';
import { regleDe } from './regles.js';
import { exporter, lire, resume, quand, remplacer, partieIci, partieAvant } from './transfert.js';
import meta from './game.json';
import { PLACES, DECOS, ROBES, CAPES, habiller, imageDeco } from './maison.js';
import { dessinerPipoute, dessinerLoup } from './personnages.js';
import { CARTES, TIREES, parId, imageCarte, imageDos } from './oracle.js';

const el = (balise, classe, texte) => { const e = document.createElement(balise); if (classe) e.className = classe; if (texte !== undefined) e.textContent = texte; return e; };
const dessin = (im, taille) => { im.c.style.width = im.c.style.height = `${taille}px`; return im.c; };
const ONGLETS = [['voeux', 'Vœux'], ['jeux', 'Jeux'], ['oracle', 'Oracle'], ['maison', 'Maison'], ['ciel', 'Étoiles'], ['album', 'Album'], ['lunes', 'Lunes'], ['partie', 'Partie']];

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

const carton = (im, titre, sous, action, { actif = false, gris = false, bas = '' } = {}) => {
  const b = el('button', `carton ${actif ? 'actif' : ''}`);
  if (im) b.append(im);
  b.append(el('b', '', titre));
  if (sous) b.append(el('span', '', sous));
  if (bas) b.append(el('em', '', bas));
  b.disabled = gris;
  b.addEventListener('click', () => { action(); b.blur(); if (game.menu) dessiner(); });
  return b;
};
const prixTexte = (n) => (n ? `✦ ${n}` : '');
/** La prochaine carte d'oracle à gagner avec ce jeu. */
const queteDe = (id) => { const c = Object.keys(QUETES).find((k) => QUETES[k].jeu === id && !game.oracle.includes(k)); return c ? `Carte : ${progres(c)}` : ''; };
const progres = (id) => { const q = QUETES[id], n = Math.min(q.but, Math.floor(game.faits[q.cle] ?? 0)); return q.temps ? `${n} s / ${q.but} s` : `${n} / ${q.but}`; };

const pave = (titre, texte) => { const l = el('div', 'transfert'); l.append(el('b', '', titre), el('span', '', texte)); return l; };
// Boutons sans redessiner la page : le code collé reste en place.
const simple = (texte, action, classe = '') => { const b = el('button', `carnet-btn ${classe}`, texte); b.addEventListener('click', action); return b; };

const PAGES = {
  partie() {
    const ici = partieIci();
    if (ici) {
      const a = pave('Exporter ma partie', `${resume(ici)}. Envoie-toi le code ou le fichier, puis importe-le sur l'autre appareil.`), rang = el('div', 'choix-mode'), dit = el('em', '', '');
      let code = '';
      const pret = exporter().then((c) => { code = c; }).catch(() => { dit.textContent = 'Export impossible avec ce navigateur.'; });
      const zone = Object.assign(el('textarea'), { readOnly: true, rows: 3 }); zone.hidden = true; zone.setAttribute('aria-label', 'Code de la partie');
      rang.append(simple('Copier le code', async () => {
        await pret; if (!code) return;
        try { await navigator.clipboard.writeText(code); dit.textContent = 'Code copié. Colle-le dans un message.'; } catch { zone.hidden = false; zone.value = code; zone.focus(); zone.select(); dit.textContent = 'Copie ce texte en entier.'; }
      }), simple('Enregistrer un fichier', async () => {
        await pret; if (!code) return;
        const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' })); l.download = `pipoute-${new Date().toLocaleDateString('sv')}.txt`; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5000);
        dit.textContent = `Fichier ${l.download} enregistré dans les téléchargements.`;
      }, 'discret'));
      a.append(rang, zone, dit); corps.append(a);
    }
    const b = pave('Importer une partie', 'Colle le code, ou choisis le fichier enregistré sur l\'autre appareil.'), zone = Object.assign(el('textarea'), { rows: 3, placeholder: 'PIPOUTE1.…', spellcheck: false, autocapitalize: 'off' }), suite = el('div', 'transfert-suite'), rang = el('div', 'choix-mode');
    zone.setAttribute('aria-label', 'Code à importer');
    const verifier = async () => {
      const s = await lire(zone.value);
      suite.replaceChildren();
      if (!s) { suite.append(el('em', 'souci', zone.value.trim() ? 'Ce code n\'est pas complet. Recopie-le en entier.' : 'Colle d\'abord un code.')); return; }
      suite.append(el('b', '', `Partie trouvée : ${resume(s)}`), el('span', '', `Enregistrée le ${quand(s)}.${ici ? ` Elle remplacera celle d'ici (${resume(ici)}), qui restera gardée de côté.` : ''}`));
      const q = el('div', 'choix-mode'); q.append(simple(ici ? 'Remplacer ma partie' : 'Jouer cette partie', () => remplacer(s)), simple('Annuler', () => { zone.value = ''; suite.replaceChildren(); }, 'discret')); suite.append(q);
      suite.scrollIntoView({ block: 'nearest' });
    };
    const fichier = Object.assign(el('input'), { type: 'file', accept: '.txt,text/plain' }); fichier.hidden = true;
    fichier.addEventListener('change', async () => { const x = fichier.files[0]; fichier.value = ''; if (x && x.size < 2e6) { zone.value = await x.text(); verifier(); } });
    for (const t of ['keydown', 'keyup']) zone.addEventListener(t, (e) => { if (e.code !== 'Escape') e.stopPropagation(); });
    zone.addEventListener('input', () => suite.replaceChildren());
    rang.append(simple('Importer ce code', verifier), simple('Choisir un fichier', () => fichier.click(), 'discret'));
    b.append(zone, rang, fichier, suite); corps.append(b);
    const avant = partieAvant();
    if (avant) { const c = pave('Partie gardée de côté', `${resume(avant)}, du ${quand(avant)}.`), q = el('div', 'choix-mode'); q.append(simple('Reprendre celle-là', () => remplacer(avant), 'discret')); c.append(q); corps.append(c); }
    corps.append(el('p', 'version', `Version ${meta.version}`));
  },
  jeux() {
    corps.append(el('p', 'carnet-note', 'Tout est facultatif, sans chrono. Tu peux sortir quand tu veux.'));
    const mode = el('div', 'choix-mode');
    for (const [v, nom] of [[false, 'Doux'], [true, 'Plus corsé (récompense double)']]) mode.append(bouton(nom, () => { game.corse = v; }, game.corse === v ? '' : 'discret'));
    corps.append(mode);
    ENERGIES.forEach((nom, e) => {
      corps.append(el('h3', 'carnet-titre', nom));
      const g = el('div', 'cartons');
      if (!e) {
        g.append(carton(null, 'Veillée', 'Ne rien faire du tout. L\'arbre continue.', () => { fermer(); veiller(); }, { bas: game.oracle.includes('bougie') ? '' : `Carte : ${progres('bougie')}` }));
        const parti = game.promenade > 0;
        g.append(carton(null, 'Promenade du loup', parti ? 'Il est en chemin. Il revient tout seul.' : 'Il rapporte un souvenir et une histoire.', () => { fermer(); partirEnPromenade(); }, { gris: parti, bas: game.oracle.includes('oeuf') ? '' : `Carte : ${progres('oeuf')}` }));
      }
      for (const id in JEUX) if (JEUX[id].energie === e) g.append(carton(null, JEUX[id].nom, game.faits[id] ? `Réussi ${game.faits[id]} fois` : 'À découvrir', () => { fermer(); lancerJeu(id); }, { bas: queteDe(id) }));
      corps.append(g);
    });
    const n = Object.keys(game.recettes).length;
    if (n) corps.append(el('h3', 'carnet-titre', `Grimoire de recettes : ${n} sur ${RECETTES.length}`), el('p', 'carnet-note', Object.keys(game.recettes).map((k) => RECETTES[k]).join(', ')));
    if (game.souvenirs.length) {
      corps.append(el('h3', 'carnet-titre', `Souvenirs du loup : ${game.souvenirs.length} sur ${PROMENADES.length}`));
      for (const k of game.souvenirs) { const l = el('div', 'carnet-ligne'), t = el('div', 'carnet-texte'); t.append(el('b', '', PROMENADES[k][0]), el('span', '', PROMENADES[k][1])); l.append(t); corps.append(l); }
    }
  },
  maison() {
    const i = Math.min(focus(), nbEtages() - 1);
    const tete = el('div', 'carnet-ligne'), t = el('div', 'carnet-texte');
    t.append(el('b', '', `Étage ${i + 1} : décore-le à ton goût`), el('span', '', 'Une décoration achetée sert à tous les étages.'));
    tete.append(t, bouton('Mettre partout', () => decorerPartout(i), 'discret'));
    corps.append(tete);
    for (const place in PLACES) {
      corps.append(el('h3', 'carnet-titre', PLACES[place].nom));
      const g = el('div', 'cartons petits'), ici = decoDe(i, place);
      g.append(carton(null, 'Rien', '', () => decorer(i, place, -1), { actif: ici < 0 }));
      DECOS[place].forEach((d, k) => {
        const im = imageDeco(place, k, game.vitrail).c, prix = prixMaison(place, k), sans = d.vitrail && !game.vitrail;
        im.className = 'apercu';
        g.append(carton(im, d.nom, sans ? 'Peins-le dans Jeux' : prixTexte(prix), () => decorer(i, place, k), { actif: ici === k, gris: sans || prix > game.poussieres }));
      });
      corps.append(g);
    }
    for (const [cle, nom, liste, f] of [['robe', 'Tenue de Pipoute', ROBES, (c) => dessinerPipoute(c, 45, 92, 0.31, 1, 'repos')], ['cape', 'Cape du loup', CAPES, (c) => dessinerLoup(c, 45, 90, 0.52, 1, 'assis')]]) {
      corps.append(el('h3', 'carnet-titre', nom));
      const g = el('div', 'cartons petits');
      liste.forEach((d, k) => { const im = D.image(90, 98, (c) => habiller(d, () => f(c))).c, prix = prixMaison(cle, k); im.className = 'apercu'; g.append(carton(im, d.nom, prixTexte(prix), () => changerTenue(cle, k), { actif: game.maison[cle] === k, gris: prix > game.poussieres })); });
      corps.append(g);
    }
  },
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
        : `Prochain tirage dans ${reste} vœu${reste > 1 ? 'x' : ''} exaucé${reste > 1 ? 's' : ''}. Les cartes cachées ont aussi une petite quête.`), el('em', '', `Chaque carte : toutes les récoltes +${Math.round(ECO.oracle * 100)} %`));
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
        const q = QUETES[k.id];
        if (!ok && q) { const t = el('span', 'quete', q.texte); t.append(el('b', '', progres(k.id))); b.append(t); }
        if (ok) b.addEventListener('click', () => montrer(k.id)); else if (q?.jeu) b.addEventListener('click', () => { fermer(); lancerJeu(q.jeu); }); else b.disabled = true;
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
      if (m && m <= n) c.append(el('em', 'magie', regleDe(m).nom));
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
const quitter = () => { scene.classList.add('cache'); scene.replaceChildren(); if (fond.classList.contains('cache')) game.menu = false; else dessiner(); };
/** Une carte gagnée en jouant, montrée par-dessus l'arbre. */
export function montrerCarte(id, titre) { game.menu = true; montrer(id, titre); }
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
  barre.replaceChildren(...ONGLETS.filter(([id]) => game.mode !== 'titre' || id === 'partie').map(([id, nom]) => {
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
