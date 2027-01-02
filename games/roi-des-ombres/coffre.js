// Panneau « Sauvegarde » : exporter, importer, revenir en arrière.
// En vraie page (pas en canvas) : partage, presse-papiers et choix de fichier demandent un vrai bouton.
import { tr, enAnglais } from './anglais.js';
import { encode, decode, nomFichier, resume } from './sauvegarde.js';

const el = (tag, cls = '', texte = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = tr(texte); return e; };
const jour = (d) => (d ? new Date(d).toLocaleString(enAnglais() ? 'en-GB' : 'fr-BE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'date inconnue');

/** lire() : partie en cours. avant() : { partie, date } remplacée au dernier import, ou null. remplace(partie) : vrai si enregistrée.
 *  nouvelle() : une partie neuve ; si elle est donnée, le panneau s'ouvre sur « Nouvelle partie ». */
export function ouvreCoffre({ lire, avant, remplace, ferme, nouvelle }) {
  const fond = el('div', 'coffre');
  const boite = el('div', 'coffre-boite');
  fond.setAttribute('role', 'dialog');
  fond.setAttribute('aria-label', tr('Sauvegarde'));
  fond.append(boite);
  // Rien ne passe au jeu derrière : ni doigt, ni touche.
  for (const k of ['pointerdown', 'pointerup', 'pointermove', 'click', 'keyup']) fond.addEventListener(k, (e) => e.stopPropagation());
  fond.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') quitte(); });
  const quitte = () => { fond.remove(); ferme(); };
  const bouton = (texte, cls, agir) => { const b = el('button', `coffre-btn ${cls}`, texte); b.type = 'button'; b.addEventListener('click', agir); return b; };
  const info = el('p', 'coffre-info');
  info.setAttribute('role', 'status');
  const dis = (texte, mal = false) => { info.textContent = tr(texte); info.classList.toggle('mal', mal); };

  function accueil() {
    const p = lire();
    const code = encode(p);
    const nom = nomFichier(p);
    const fichier = new File([code], nom, { type: 'text/plain' });
    dis('');
    const actions = el('div', 'coffre-actions');
    if (navigator.canShare?.({ files: [fichier] })) {
      actions.append(bouton('Partager', 'fort', async () => {
        try { await navigator.share({ files: [fichier], title: tr('Dompteur de dieux') }); dis('Sauvegarde partagée.'); } catch (e) { if (e.name !== 'AbortError') dis('Le partage n’a pas marché. Enregistre plutôt le fichier.', true); }
      }));
    }
    actions.append(bouton('Enregistrer le fichier', actions.children.length ? '' : 'fort', () => {
      const a = el('a');
      a.href = URL.createObjectURL(fichier);
      a.download = nom;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      dis(`Fichier « ${nom} » envoyé dans tes téléchargements.`);
    }), bouton('Copier le code', '', async () => {
      try { await navigator.clipboard.writeText(code); dis('Code copié. Colle-le dans un message ou une note.'); } catch {
        zone.value = code; zone.focus(); zone.select(); // presse-papiers refusé : le code est prêt à copier à la main
        dis('Copie impossible ici : le code est affiché en bas, copie-le à la main.', true);
      }
    }));

    const zone = el('textarea', 'coffre-zone');
    Object.assign(zone, { placeholder: tr('Colle le code ici'), rows: 3, spellcheck: false, autocomplete: 'off' });
    zone.setAttribute('aria-label', tr('Code de sauvegarde'));
    const lis = (texte) => { const r = decode(texte); if (r.erreur) dis(r.erreur, true); else compare(r); };
    const choix = el('input');
    Object.assign(choix, { type: 'file', hidden: true }); // sans filtre : certaines tablettes grisent les .txt reçus par message
    choix.addEventListener('change', async () => {
      const f = choix.files[0];
      choix.value = '';
      if (!f) return;
      if (f.size > 1e6) return dis('Ce fichier est trop gros pour être une sauvegarde.', true);
      try { lis(await f.text()); } catch { dis('Impossible de lire ce fichier.', true); }
    });
    const importe = el('div', 'coffre-actions');
    importe.append(bouton('Choisir un fichier', '', () => choix.click()), choix, zone, bouton('Lire le code', '', () => lis(zone.value)));

    boite.replaceChildren(el('h2', '', 'Sauvegarde'), el('h3', '', 'Exporter ta partie'), actions, el('h3', '', 'Importer une partie'), importe, info);
    const v = avant();
    if (v) boite.append(bouton(`Reprendre la partie d’avant (portail ${v.partie.portail})`, 'fin', () => compare(v)));
    boite.append(bouton('Fermer', 'fin', quitte));
    boite.scrollTop = 0;
  }

  function compare({ partie, date }) {
    const t = el('table', 'coffre-table');
    const ligne = (a, b, c, tag = 'td') => { const r = el('tr'); r.append(el('th', '', a), el(tag, '', String(b)), el(tag, '', String(c))); t.append(r); };
    ligne('', 'En ce moment', 'À importer', 'th');
    const ici = resume(lire());
    resume(partie).forEach(([nom, val], i) => ligne(nom, ici[i][1], val));
    dis('');
    const oui = bouton('Remplacer ma partie', 'fort', () => {
      oui.disabled = true;
      if (remplace(partie)) return;
      oui.disabled = false;
      dis('Pas assez de place sur l’appareil. Ta partie n’a pas changé.', true);
    });
    boite.replaceChildren(el('h2', '', 'Remplacer ta partie ?'), el('p', 'coffre-date', `${tr('Sauvegarde du')} ${jour(date)}`), t,
      el('p', 'coffre-date', 'Ta partie actuelle est gardée de côté : tu pourras la reprendre depuis cet écran.'), info, oui, bouton('Annuler', 'fin', accueil));
    boite.scrollTop = 0;
  }

  // Nouvelle partie : deux écrans, et le second bouton attend un peu, pour qu'un double toucher n'efface rien.
  function recommence() {
    const p = lire();
    const v = avant();
    const t = el('table', 'coffre-table');
    for (const [nom, val] of resume(p)) { const r = el('tr'); r.append(el('th', '', nom), el('td', '', String(val))); t.append(r); }
    dis('');
    boite.replaceChildren(el('h2', '', 'Nouvelle partie ?'), el('p', 'coffre-date', 'Tout repart de zéro : portail, or, armes, tenues, compagnons, refuge et guilde. Voici ta partie en ce moment :'), t,
      el('p', 'coffre-date', 'Elle est gardée de côté : tu pourras la reprendre dans Réglages, Sauvegarde.'));
    if (v) boite.append(el('p', 'coffre-info mal', `Une seule partie est gardée. Celle du portail ${v.partie.portail}, déjà de côté, sera perdue.`));
    boite.append(bouton('Garder ma partie', 'fort', quitte), bouton('Continuer', 'fin', certain));
    boite.scrollTop = 0;
  }
  function certain() {
    dis('');
    const oui = bouton('Oui, tout recommencer', '', () => {
      oui.disabled = true;
      if (remplace(nouvelle(), 'Nouvelle partie')) return;
      oui.disabled = false;
      dis('Pas assez de place sur l’appareil. Ta partie n’a pas changé.', true);
    });
    oui.disabled = true;
    setTimeout(() => { oui.disabled = false; }, 900);
    boite.replaceChildren(el('h2', '', 'Vraiment tout recommencer ?'), el('p', 'coffre-date', `Tu es au portail ${lire().portail}. Tu vas revenir au portail 1, sans rien.`), info, oui, bouton('Non, garder ma partie', 'fort', quitte));
    boite.scrollTop = 0;
  }

  if (nouvelle) recommence(); else accueil();
  document.body.append(fond);
  boite.style.pointerEvents = 'none'; // le doigt qui vient d'ouvrir le panneau ne doit rien toucher dedans en se relevant
  setTimeout(() => { boite.style.pointerEvents = ''; }, 350);
  boite.querySelector('button').focus({ preventScroll: true });
}
