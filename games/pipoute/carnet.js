// Le carnet de Pipoute : vœux, constellations, album, lunes. Une page HTML posée sur le jeu, qui continue derrière.
import { fxRng } from '@kit/index.js';
import * as D from './decor.js';
import { imageTete } from './decor-suite.js';
import { ECO, ECO_NOEL, PIECES, PIECES_NOEL, PIECES_MER, TYPE_MER, HABITANTS, CONSTELLATIONS, prixConstellation, debutMonde, nombre } from './economie.js';
import { monde, NB_SOEURS } from './mondes.js';
import { game, ici, merVue, texteVoeu, autreVoeu, niveauCiel, acheterConstellation, casesAlbum, cielAchetable, accorder, nbEtages, nbCartes, nbTirees, nbCartesNoel, lunesEnTout, etagesArbre, noelVisible, tenueNoelOuverte, aCarte, tiragePret, voeuxRestants, tirerCarte,
  lancerJeu, jeuSurprise, partirEnPromenade, veiller, sauver, focus, decoDe, prixMaison, decorer, decorerPartout, changerTenue, journal } from './partie.js';
import { JEUX, ENERGIES, RECETTES } from './jeux.js';
import { QUETES, PROMENADES } from './aventures.js';
import { regleDe } from './regles.js';
import { MOTS, MISE_A_JOUR, imageMiseAJour, imageDoree, imageEnveloppe, imageCoffre } from './motsdoux.js';
import { PAGES_LIVRE, imagePage, imageCouverture, titreDe, texteDe, histoire } from './jeux-livre.js';
import { exporter, lire, resume, quand, remplacer, partieIci, partieAvant } from './transfert.js';
import { pageJournal } from './journal.js';
import { cielDe, lireCiel, MAX_CIEL } from './jeux-nous.js';
import meta from './game.json';
import { PLACES, DECOS, ROBES, CAPES, habiller, imageDeco } from './maison.js';
import { dessinerPipoute, dessinerLoup } from './personnages.js';
import { CARTES, CARTES_NOEL, TIREES, parId, imageCarte, imageDos } from './oracle.js';

const el = (balise, classe, texte) => { const e = document.createElement(balise); if (classe) e.className = classe; if (texte !== undefined) e.textContent = texte; return e; };
const dessin = (im, taille) => { im.c.style.width = im.c.style.height = `${taille}px`; return im.c; };
const ONGLETS = [['voeux', 'Vœux'], ['jeux', 'Jeux'], ['journal', 'Journal'], ['oracle', 'Oracle'], ['maison', 'Maison'], ['ciel', 'Étoiles'], ['album', 'Album'], ['lunes', 'Lunes'], ['coffre', 'Coffre'], ['partie', 'Partie']];

const fond = el('div', 'carnet cache');
const page = el('div', 'carnet-page');
const barre = el('div', 'carnet-barre'), corps = el('div', 'carnet-corps');
page.append(barre, corps);
fond.append(page);
document.body.append(fond);
let onglet = 'voeux', minuterie = 0, feuille = 0;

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
    mode.append(simple('Surprends-moi', () => { fermer(); jeuSurprise(); }, 'surprise'));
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
  },
  journal() {
    const j = journal();
    feuille = Math.min(feuille, j.n - 1);
    const [texte, quoi, note, qui] = pageJournal(feuille), p = el('div', 'journal'), rang = el('div', 'choix-mode'), im = D.imageObjet(quoi).c;
    im.setAttribute('aria-hidden', 'true');
    p.append(el('b', '', `Jour ${feuille + 1}`), im, el('p', '', texte), el('em', '', 'Pipou, loup et témoin'));
    if (note) { const n = el('span', `note ${qui.toLowerCase()}`, `${note} `); n.append(el('i', '', qui)); p.append(n); }
    const avant = bouton('Page d\'avant', () => { feuille--; }, 'discret'), apres = bouton('Page suivante', () => { feuille++; });
    avant.disabled = !feuille; apres.disabled = feuille === j.n - 1;
    rang.append(avant, apres);
    corps.append(p, rang, el('p', 'carnet-note', feuille === j.n - 1 ? 'La suite un autre jour. Pipou taille son crayon.' : `Page ${feuille + 1} sur ${j.n}`));
  },
  maison() {
    const i = ici() < 0 ? nbEtages() - 1 : ici();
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
    if (game.noel) { corps.append(el('h3', 'carnet-titre', 'Tenues'), el('p', 'carnet-note', 'Ici, tout le monde porte sa tenue de Noël. Les autres vous attendent dans l\'arbre de lune.')); return; }
    for (const [cle, nom, liste, f] of [['robe', 'Tenue de Pipoute', ROBES, (c) => dessinerPipoute(c, 45, 92, 0.31, 1, 'repos')], ['cape', 'Cape du loup', CAPES, (c) => dessinerLoup(c, 45, 90, 0.52, 1, 'assis')]]) {
      corps.append(el('h3', 'carnet-titre', nom));
      const g = el('div', 'cartons petits');
      liste.forEach((d, k) => { const cachee = d.noel && !tenueNoelOuverte(); if (cachee && !noelVisible()) return; const im = D.image(90, 98, (c) => habiller(d, () => f(c))).c, prix = prixMaison(cle, k); im.className = 'apercu'; g.append(carton(im, d.nom, cachee ? 'Rejoins le Père Noël' : prixTexte(prix), () => changerTenue(cle, k), { actif: game.maison[cle] === k, gris: cachee || prix > game.poussieres })); });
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
    const n = nbCartes(), fini = nbTirees() >= TIREES.length, reste = voeuxRestants();
    const tete = el('div', 'carnet-ligne'), t = el('div', 'carnet-texte');
    t.append(el('b', '', `L'oracle de Pipoute : ${n} cartes sur ${CARTES.length}`), el('span', '', tiragePret() ? 'Une carte t\'attend !'
      : fini ? (n < CARTES.length ? 'Il ne manque que des cartes de lune.' : 'L\'oracle est complet. Il est à toi.')
        : `Prochain tirage dans ${reste} vœu${reste > 1 ? 'x' : ''} exaucé${reste > 1 ? 's' : ''}. Les cartes cachées ont aussi une petite quête.`), el('em', '', `Chaque carte : toutes les récoltes +${Math.round(ECO.oracle * 100)} %`));
    tete.append(t);
    if (tiragePret()) tete.append(bouton('Tirer une carte', () => tirage(), 'appel'));
    else if (n) tete.append(bouton('Poser une question', () => question(), 'discret'));
    corps.append(tete);
    const groupes = ['La famille', 'La magie et la forêt', 'Les quinze lunes'];
    if (noelVisible()) groupes.splice(game.noel ? 0 : 3, 0, 'Noël'); // ses cartes d'abord quand on y est
    for (const groupe of groupes) {
      corps.append(el('h3', 'carnet-titre', groupe === 'Noël' ? `Noël : ${nbCartesNoel()} cartes sur ${CARTES_NOEL.length}` : groupe));
      if (groupe === 'Noël') corps.append(el('p', 'carnet-note', `À gagner au pays de Noël. Là-bas, chaque carte : toutes les récoltes +${Math.round(ECO_NOEL.carte * 100)} %.`));
      const g = el('div', 'oracle');
      for (const k of groupe === 'Noël' ? CARTES_NOEL : CARTES) {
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
    if (game.noel) corps.append(el('p', 'carnet-note', `Au pays de Noël, chacune aide jusqu'à son niveau ${ECO_NOEL.palierCiel}.`));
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
    const n = casesAlbum(), listes = [[PIECES, 0]];
    if (noelVisible()) listes.splice(game.noel ? 0 : 1, 0, [PIECES_NOEL, PIECES.length]);
    if (merVue()) listes.push([PIECES_MER, TYPE_MER]);
    corps.append(el('p', 'carnet-note', `${n} trésor${n > 1 ? 's' : ''} sur ${listes.reduce((s, [l]) => s + l.length * 4, 0)}. Chaque trésor : ${game.noel ? 'les récoltes de l\'arbre de lune' : 'toutes les récoltes'} +${Math.round(ECO.album * 100)} %. Les rares brillent et t'attendent : cueille-les au doigt.`));
    for (const [liste, base] of listes) {
    const g = el('div', 'album');
    if (listes.length > 1) corps.append(el('h3', 'carnet-titre', base === TYPE_MER ? 'Trésors de la mer' : base ? 'Trésors de Noël' : 'Trésors de l\'arbre'));
    liste.forEach((p, rang) => {
      const type = base + rang;
      for (let k = 0; k < 4; k++) {
        const q = game.album[type]?.[k] ?? 0, c = el('div', `case ${q ? '' : 'vide'}`);
        if (q || k === 0) c.append(dessin(D.imageObjet(p.objet, k), 52));
        else c.append(el('b', 'mystere', '?'));
        c.append(el('span', '', q ? `${p.un}${k ? ` ${accorder(ECO.rares[k].nom, p.f)}` : ''}` : k ? accorder(ECO.rares[k].nom, p.f) : '???'), el('em', '', q ? `x${nombre(q)}` : ''));
        g.append(c);
      }
    });
    corps.append(g);
    }
  },
  coffre() {
    const n = game.mots.length, tete = el('div', 'carnet-ligne coffre'), t = el('div', 'carnet-texte'), im = imageCoffre(n > 0).c;
    im.className = 'coffre-image';
    t.append(el('b', '', 'Ton coffre à souvenirs'), el('span', '', n < MOTS.length ? 'Des mots doux se cachent dans les étoiles dorées, et parfois dans une enveloppe rapportée par le loup.' : 'Tous les mots doux sont là. Relis-les quand tu veux.'));
    tete.append(im, t);
    corps.append(tete, el('h3', 'carnet-titre', `Mots doux de ton loup : ${n} sur ${MOTS.length}`));
    const g = el('div', 'mots');
    MOTS.forEach((m, k) => {
      const ok = game.mots.includes(k), b = el('button', `mot ${ok ? '' : 'cache-mot'}`), e = imageEnveloppe(ok).c;
      b.append(e, el('span', '', ok ? m : 'À découvrir'));
      b.disabled = !ok;
      b.addEventListener('click', () => montrerMot(k, 'coffre'));
      g.append(b);
    });
    corps.append(g, el('h3', 'carnet-titre', game.livres.length ? `Tes livres pour enfants : ${game.livres.length}` : 'Ton livre pour enfants'));
    const b = el('div', 'mots livres');
    game.livres.forEach((l, k) => { const q = el('button', 'mot'); q.append(imageCouverture(l).c, el('span', '', titreDe(l))); q.addEventListener('click', () => lireLivre(k)); b.append(q); });
    const suite = el('button', 'mot suite'), p = game.livre.pages.length;
    if (p) suite.append(imagePage(game.livre.pages[p - 1], 1).c);
    suite.append(el('b', '', `Page ${p + 1} sur ${PAGES_LIVRE}`), el('span', '', game.livre.brouillon ? 'Ton dessin t\'attend' : 'Dessiner cette page'));
    suite.addEventListener('click', () => { fermer(); lancerJeu('livre'); });
    b.append(suite); corps.append(b);
    if (game.souvenirs.length) {
      corps.append(el('h3', 'carnet-titre', `Souvenirs du loup : ${game.souvenirs.length} sur ${PROMENADES.length}`));
      for (const k of game.souvenirs) { const l = el('div', 'carnet-ligne'), t = el('div', 'carnet-texte'); t.append(el('b', '', PROMENADES[k][0]), el('span', '', PROMENADES[k][1])); l.append(t); corps.append(l); }
    }
    else corps.append(el('p', 'carnet-note', 'Envoie le loup en promenade (onglet Jeux) : il rapporte des souvenirs.'));
  },
  lunes() {
    const n = lunesEnTout();
    corps.append(el('p', 'carnet-note', n < NB_SOEURS
      ? `${n} lune${n > 1 ? 's' : ''} sur ${NB_SOEURS} à la maison. Chacune double toutes les récoltes et s'occupe de ses étages.`
      : `Les ${NB_SOEURS} sœurs sont réunies, et ${n - NB_SOEURS} bébé${n - NB_SOEURS > 1 ? 's' : ''} lune${n - NB_SOEURS > 1 ? 's' : ''}. Votre arbre compte ${etagesArbre()} étages.`));
    const g = el('div', 'album lunes');
    for (let m = 0; m < Math.max(NB_SOEURS, n + 1); m++) {
      const M = monde(m), ok = m < n, c = el('div', `case ${ok ? '' : 'vide'}`);
      if (m <= n) c.append(dessin(D.image(90, 90, (x) => D.lune(x, 45, 45, 24, 1, 1, M)), 76));
      else c.append(el('b', 'mystere', '☾'));
      c.append(el('span', '', m <= n ? M.nom : '???'), el('em', '', ok ? (M.qualite ?? 'la grande sœur') : m === n ? (M.mer ? 'au fond du lac' : `étage ${debutMonde(m + 1)}`) : ''));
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
/** Lire un livre fini. Le titre et les phrases se réécrivent en les touchant. */
function lireLivre(k) {
  game.menu = true;
  const l = game.livres[k], n = l.pages.length;
  let i = -1;
  const b = el('div', 'liseuse'), vue = el('div', 'feuille'), rang = el('div', 'choix-mode'), avant = simple('Page d\'avant', () => { i--; montrer(); }, 'discret'), apres = simple('Tourner la page', () => { i++; montrer(); });
  const champ = Object.assign(el('input'), { type: 'text', maxLength: 70, spellcheck: false, autocomplete: 'off' }), aide = el('em', '', 'Touche la phrase pour écrire la tienne.');
  for (const t of ['keydown', 'keyup']) champ.addEventListener(t, (e) => { if (e.code !== 'Escape') e.stopPropagation(); if (e.code === 'Enter') champ.blur(); });
  champ.addEventListener('change', () => {
    const v = champ.value.trim();
    if (i < 0) l.titre = v === histoire(l.recit).titre ? '' : v; else { while (l.textes.length < n) l.textes.push(''); l.textes[i] = v === histoire(l.recit).pages[i][1] ? '' : v; }
    sauver(); if (i < 0) montrer(); else champ.value = texteDe(l, i);
  });
  const montrer = () => {
    const im = i < 0 ? imageCouverture(l).c : imagePage(l.pages[i], 2).c;
    im.setAttribute('role', 'img'); im.setAttribute('aria-label', i < 0 ? 'Couverture' : `Dessin de la page ${i + 1}`); im.className = i < 0 ? 'couverture' : '';
    vue.replaceChildren(im); champ.value = i < 0 ? titreDe(l) : texteDe(l, i); champ.setAttribute('aria-label', i < 0 ? 'Titre du livre' : `Phrase de la page ${i + 1}`);
    avant.disabled = i < 0; apres.disabled = i === n - 1; apres.textContent = i < 0 ? 'Ouvrir' : 'Tourner la page';
  };
  rang.append(avant, apres, simple('Refermer', quitter, 'discret'));
  b.append(vue, champ, aide, rang); montrer();
  scene.replaceChildren(b);
  scene.classList.remove('cache');
}
/** Un mot doux s'ouvre. de : 'etoile' | 'enveloppe' | 'coffre'. nouveau : il vient d'entrer dans le coffre. */
export function montrerMot(k, de, nouveau = false) {
  game.menu = true;
  const b = el('div', 'motdoux'), lettre = el('div', 'lettre'), im = (de === 'etoile' ? imageDoree() : imageEnveloppe(true)).c;
  im.className = `mot-image ${de}`;
  lettre.append(el('p', '', MOTS[k]), el('em', '', 'Ton loup'));
  b.append(im, lettre, simple(nouveau ? 'Garder dans mon coffre' : 'Refermer', quitter));
  scene.replaceChildren(b);
  scene.classList.remove('cache');
}
/** La fenêtre qui s'ouvre une fois par Noël. im : une image, repondre(oui). */
export function miseAJour(lu) {
  game.menu = true;
  const b = el('div', 'invitation maj'), im = imageMiseAJour().c;
  im.setAttribute('role', 'img'); im.setAttribute('aria-label', 'Pipoute et Pipou, entourés de cœurs');
  b.append(im, ...MISE_A_JOUR.textes.map((m) => el('p', `maj-mot${MISE_A_JOUR.textes.length > 1 ? ' long' : ''}`, m)), el('em', '', 'Ton loup'), simple('Découvrir', () => { quitter(); lu(); }, 'fete'));
  scene.replaceChildren(b);
  scene.classList.remove('cache');
}
/** Écrire les étoiles de « Notre ciel » : un nom, et une date si on veut. */
export function editerCiel() {
  game.menu = true;
  const ciel = cielDe(game.vus), b = el('div', 'invitation etoiles'), liste = el('div', 'etoiles-liste'), rang = el('div', 'choix-mode'), plus = simple('Ajouter une étoile', () => { if (ciel.length < MAX_CIEL) { ciel.push({ n: '', d: '' }); lignes(); liste.lastChild.querySelector('input').focus(); } }, 'calme');
  const champ = (type, e, cle, nom) => {
    const i = Object.assign(el('input'), { type, value: e[cle], autocomplete: 'off', spellcheck: false }); i.setAttribute('aria-label', nom);
    if (type === 'text') { i.maxLength = 16; i.placeholder = 'Un nom'; }
    for (const t of ['keydown', 'keyup']) i.addEventListener(t, (x) => { if (x.code !== 'Escape') x.stopPropagation(); if (x.code === 'Enter') i.blur(); });
    i.addEventListener('input', () => { e[cle] = i.value; });
    return i;
  };
  const code = Object.assign(el('input', 'etoile-code'), { type: 'text', placeholder: 'Un code reçu ? Colle-le ici', autocomplete: 'off', spellcheck: false, autocapitalize: 'off' });
  code.setAttribute('aria-label', 'Code reçu par message');
  for (const t of ['keydown', 'keyup']) code.addEventListener(t, (x) => { if (x.code !== 'Escape') x.stopPropagation(); });
  code.addEventListener('input', () => {
    if (!code.value.trim()) return;
    const n = lireCiel(ciel, code.value); code.value = '';
    code.placeholder = n ? `${n} étoiles viennent de s'allumer !` : 'Ce code est incomplet. Recopie-le en entier.';
    if (n) { sauver(); lignes(); }
  });
  const lignes = () => {
    liste.replaceChildren(code, ...ciel.map((e, k) => { const l = el('div', 'etoile-ligne'), x = simple('Retirer', () => { ciel.splice(k, 1); lignes(); }, 'discret'); x.setAttribute('aria-label', `Retirer ${e.n || 'cette étoile'}`); l.append(champ('text', e, 'n', 'Nom'), champ('date', e, 'd', 'Date, si tu veux'), x); return l; }));
    plus.disabled = ciel.length >= MAX_CIEL;
  };
  lignes();
  rang.append(plus, simple('C\'est écrit', () => { for (let k = ciel.length - 1; k >= 0; k--) { ciel[k].n = ciel[k].n.trim(); if (!ciel[k].n) ciel.splice(k, 1); } sauver(); quitter(); }, 'fete'));
  b.append(el('h2', '', 'Nos étoiles'), el('p', 'etoiles-note', 'Un prénom, un jour important. Le jour venu, l\'étoile brille en rose.'), liste, rang, el('em', '', 'Ça reste sur cet appareil.'));
  scene.replaceChildren(b);
  scene.classList.remove('cache');
}
export function inviter(im, repondre) {
  game.menu = true;
  const b = el('div', 'invitation'), rang = el('div', 'choix-mode');
  const dire = (oui) => () => { quitter(); repondre(oui); };
  rang.append(simple('Entrer', dire(true), 'fete'), simple('Plus tard', dire(false), 'calme'));
  im.setAttribute('role', 'img'); im.setAttribute('aria-label', 'Un portail de Noël, avec Pipoute, Pipou, Viggo et Harry');
  b.append(im, el('h2', '', 'Oh ! Un événement de Noël !'), el('p', '', 'Un portail vient de s\'ouvrir vers le pays du Père Noël. Voulez-vous y entrer ?'), rang, el('em', '', 'Tu peux revenir ici quand tu veux. Rien n\'est perdu.'));
  scene.replaceChildren(b);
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
const question = () => choisir('Pense à une question. Puis choisis une carte.', () => { const a = [...CARTES, ...CARTES_NOEL].filter((k) => aCarte(k.id)); montrer(fxRng.pick(a).id, 'L\'oracle te répond'); });

function dessiner() {
  if (onglet === 'journal' && journal().neuf) { const j = journal(); j.neuf = false; feuille = j.n - 1; sauver(); } // la page du jour s'ouvre en premier
  barre.replaceChildren(...ONGLETS.filter(([id]) => game.mode !== 'titre' || id === 'partie').map(([id, nom]) => {
    const b = el('button', `onglet ${id === onglet ? 'actif' : ''}`, nom);
    if ((id === 'ciel' && cielAchetable()) || (id === 'oracle' && tiragePret()) || (id === 'journal' && journal().neuf)) b.append(el('i', 'point'));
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
