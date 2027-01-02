// Raccourcis de test : ?test&portail=12&onglet=1&montre=tenue|choix|yeux|absence
import { traverse } from './action.js';
import { params } from '@kit/index.js';
import { ARMES, TENUES, ESPECES, TALENTS } from './donnees.js';
import { DUREE_OUVERTURE, DUREE_EVOLUTION } from './recits.js';
import { DUREE_MYTHE } from './mythes.js';
import { S, game, M, R, anim, TUNING, A, PAL } from './etat.js';
import { EMET, systeme, rangVu, nouveautes } from './effets.js';
import { ouvreEcran, ouvreEveil, couvre, ouvreStats } from './navigation.js';
import { listeBoutons } from './boutons.js';
import { lanceSpectacle } from './commandes.js';
import { oublieAccueil } from './accueil.js';
import { salle_, recits, journal } from './lieux.js';
import { verrouille } from './verrou.js';

export async function raccourcis() {
  const p = params.num('portail', 1);
  if (p > 1) {
    S.portail = S.record = p;
    const r = Math.min(7, Math.floor((p - 1) / 4));
    for (const a of ARMES) if (a.rang <= r) S.armes[a.id] = { niv: 3 + r, et: 1 + (a.rang < r ? 1 : 0) };
    S.tenues = TENUES.map((x, i) => i).filter((i) => i <= r);
    S.tenue = params.num('tenue', r); S.bonus = params.num('bonus', S.tenue); S.choix.bonus = !!params.get('bonus'); game.garde = !!params.get('garde'); // &bonus=1&garde=1 : l'onglet côté bonus
    S.arme = game.arme = params.get('arme') ?? ARMES.filter((a) => a.rang <= r).pop().id;
    const nb = Math.min(18, Math.floor(p * 0.6));
    ESPECES.slice(0, nb).forEach((e, i) => { S.ombres[e.id] = { niv: [3, 12, 27][i % 3], xp: 3 }; });
    if (params.get('etoiles')) S.armes[S.arme].et = params.num('etoiles', 1); // &etoiles=8 : arme éveillée
    S.niv = params.num('niv', p);
    S.equipe = ESPECES.slice(0, nb).reverse().sort((a, x) => (x.boss ?? 0) - (a.boss ?? 0)).slice(0, M.places()).map((e) => e.id);
    S.force = S.vita = Math.floor(p * 3.6);
    S.agi = p;
    S.crit = p;
    S.essence = p;
    S.or = M.cout('force') * 3;
    R.vie = M.vieMax();
  }
  game.onglet = params.num('onglet', 0);
  R.charge = params.num('charge', 0);
  const m = params.get('montre');
  if (m === 'tenue') game.tenue = { i: S.tenue, t: 0 };
  if (m === 'choix') { R.phase = 'choix'; R.choix = { id: params.get('id') ?? M.monde().boss, essais: 3, t: 20 }; }
  if (m === 'capture') { const id = params.get('id') ?? M.monde().boss; R.phase = 'butin'; R.ennemi = null; EMET.leve({ id, corrompu: !!params.get('dore') }); } // ?montre=capture&id=colosse&dore=1 : la clochette
  // ?equipe=croc:27,loup:12 : équipe et niveaux imposés
  if (params.get('equipe')) { S.equipe = params.get('equipe').split(',').map((q) => { const [id, n] = q.split(':'); S.ombres[id] = { niv: +n || 1, xp: 3 }; return id; }); }
  if (m === 'yeux') { R.charge = 1; anim.cine = TUNING.cine; }
  if (params.get('eclats')) { S.eclats = params.num('eclats', 0); S.eveils = 1; S.meilleur = Math.max(S.meilleur, S.portail); }
  if (params.get('eveils')) { S.eveils = params.num('eveils', 0); if (!params.get('grandit')) S.palais.trone = 9; } // ?eveils=6&palais=12, &grandit=1 : on le voit pousser
  if (params.get('explore')) { S.explore = params.num('explore', 0); S.eveils = Math.max(1, S.eveils); }
  if (params.get('achats')) for (const k of params.get('achats').split(',')) A.regleAchat(k); // ?achats=force,arme&garde=0.25
  if (params.get('garde')) A.regleGarde(+params.get('garde'));
  if (params.get('coffres')) S.quetes.ouverts = params.num('coffres', 0);
  if (['menu', 'carte', 'horizon', 'fiche', 'album', 'fresque', 'mur', 'journal', 'jour', 'chasseur', 'heros', 'confort', 'reglages', 'ames', 'achats', 'rencontres', 'quetes', 'coffre'].includes(m)) { S.meilleur = Math.max(S.meilleur, S.portail); ouvreEcran(m === 'coffre' ? 'quetes' : m); }
  if (params.get('bourse')) S.or = params.num('bourse', 0);
  if (params.get('meilleur')) S.meilleur = params.num('meilleur', 1); // comme dans une vraie partie : le bouton Menu est là
  for (const id of (params.get('sans') ?? '').split(',').filter(Boolean)) { delete S.ombres[id]; S.equipe = S.equipe.filter((x) => x !== id); } // ?sans=colosse : une ombre à chercher
  if (params.get('marques')) { S.neufs = ['o:croc', `a:${ARMES[5].id}`]; S.ames = ['loup']; }
  if (params.get('fini')) for (let i = 0; i < params.num('fini', 0); i++) S.quetes.liste[i].fait = S.quetes.liste[i].but;
  if (params.num('fini', 0) > 2 || m === 'coffre') S.quetes.prets = 1;
  if (m === 'coffre') A.ouvreCoffre(); // ?montre=coffre&coffres=6 : le doré
  if (params.get('lot')) S.reglages.lot = +params.get('lot') || 'max';
  if (params.get('auto')) for (const q of params.get('auto').split(',')) { const [id, v] = q.split(':'); A.regleAme(id, v); } // ?auto=croc:ame,loup:absorbe
  if (params.get('rencontres')) for (const q of params.get('rencontres').split(',')) { const [k, v] = q.split(':'); A.regleRencontre(k, v); } // ?rencontres=marchand:etoile,rouge:pret,coffre:ouvre
  if (params.get('evt')) R.evt = { type: params.get('evt'), vague: 0 }; // ?evt=marchand (rouge, coffre, rival) : la rencontre arrive tout de suite
  if (params.get('talents')) for (const q of params.get('talents').split(',')) { const [id, n] = q.split(':'); S.talents[id] = +n; }
  if (m === 'eveil') { game.talent = params.get('talent') ?? 'lame'; game.voie = TALENTS[game.talent].voie; ouvreEveil('arbre'); }
  if (m === 'equipes' || m === 'expe') { S.equipes[0] = [...S.equipe]; S.equipes[1] = ['loup', 'croc', 'tisseuse'].filter((i) => S.ombres[i]); if (params.get('mission')) { S.missions[0] = { ids: ['gobelin', 'loup'].filter((i) => S.ombres[i]), h: 4, fin: Date.now() + 5e6 }; S.missions[1] = { ids: ['tisseuse'], h: 1, fin: Date.now() - 1 }; } ouvreEcran(m); }
  if (params.get('tour')) { S.tour = params.num('tour', 0); S.meilleur = Math.max(S.meilleur, 30); }
  if (params.get('corrompues')) for (const i of params.get('corrompues').split(',')) (S.ombres[i] ??= { niv: 12, xp: 0 }).corrompue = true;
  if (params.get('corrompu') && R.choix) R.choix.corrompu = true;
  if (m === 'tour') ouvreEcran('tour');
  if (params.get('monte')) { R.phase = 'marche'; A.monte(); R.ennemi.max *= 1e6; R.ennemi.vie = R.ennemi.max; }
  if (params.get('siege')) { // ?siege=2&portail=22 : ce siège, tout de suite (ou montre=siege : son écran). &vague=3 : droit au chef
    S.sieges = params.num('siege', 1) - 1;
    S.meilleur = Math.max(S.meilleur, S.sieges * 10 + 11);
    if (m === 'siege') ouvreEcran('siege');
    else { A.siege(); if (params.get('vague')) R.siege.vague = params.num('vague', 0) - 1; if (params.get('charge')) R.siege.charge = 1; }
  }
  if (m === 'guilde') { // &membres=forge:3,soin:0 &porte=astre ou marchande,maitre &pret=forge
    S.meilleur = Math.max(S.meilleur, 10, S.portail);
    for (const q of (params.get('membres') ?? '').split(',').filter(Boolean)) { const [id, r] = q.split(':'); S.guilde.membres[id] = { r: +r || 0, t: 120 }; }
    S.guilde.porte = params.get('porte')?.split(',') ?? null;
    if (params.get('pret')) S.guilde.membres[params.get('pret')].t = 99999;
    ouvreEcran('guilde');
  }
  if (m === 'donjon') { S.meilleur = Math.max(S.meilleur, 12, S.portail); S.donjon.max = params.num('difficulte', 1) - 1; ouvreEcran('donjon'); }
  if (params.get('donjon')) { // ?donjon=3&difficulte=2&pouvoirs=lame:2,soif : à la salle 3. &phase=pouvoirs|portes|autel|gagne|perdu
    S.meilleur = Math.max(S.meilleur, 12);
    S.donjon.max = params.num('difficulte', 1) - 1;
    A.donjon(params.num('difficulte', 1));
    const d = R.donjon;
    const ph = params.get('phase');
    for (const q of (params.get('pouvoirs') ?? '').split(',').filter(Boolean)) { const [id, n] = q.split(':'); for (let i = 0; i < (+n || 1); i++) { d.phase = 'pouvoirs'; d.cartes = [id]; A.donjonPouvoir(0); } }
    d.salle = params.num('donjon', 1) - 1;
    d.phase = 'portes';
    d.portes = [ph === 'autel' ? 'autel' : d.salle === 9 ? 'chef' : d.salle === 4 ? 'garde' : 'combat'];
    A.donjonPorte(0);
    if (ph === 'perdu') A.donjonQuitte();
    if (ph === 'sceau') { R.ennemi.max *= 1e4; R.ennemi.vie = R.ennemi.max * 0.69; }
    if (['pouvoirs', 'portes', 'gagne'].includes(ph)) { R.ennemi.vie = 0; A.tape(); }
    if (ph === 'portes') A.donjonPouvoir(0);
  }
  if (params.get('duel')) { // ?duel=neant&rang=2 : ce duel, tout de suite (ou montre=duel : la liste)
    S.meilleur = Math.max(S.meilleur, 31);
    const id = params.get('duel');
    const rg = params.num('rang', 1);
    if (rg > 1) S.duels[id] = rg - 1;
    if (m === 'duel') ouvreEcran('duel'); else { A.duel(id, rg); couvre(); }
  }
  if (params.get('palais')) { // ?palais=7&style=1 : sept meubles déjà posés (style 3 : mélangés). &cam=600 &decore=1
    S.meilleur = Math.max(S.meilleur, 31);
    const st = params.num('style', 3);
    ['tapis', 'coussin', 'trone', 'cheminee', 'tentures', 'statues', 'lustre', 'vitrail', 'table', 'bibliotheque', 'armes', 'fontaine'].slice(0, params.num('palais', 0)).forEach((id, i) => { const x = st > 2 ? i % 3 : st; S.palais.meubles[id] = x; S.palais.eus[id] = [x]; });
    if (params.get('trophees')) { S.sieges = 6; S.tour = 40; M.gardiens.forEach((id, i) => { S.duels[id] = 1 + (i % 3); }); }
    ouvreEcran('palais');
    salle_.B.cam = params.num('cam', 450);
    if (params.get('decore')) salle_.B.decore = true;
  }
  if (params.get('meteo')) S.meteo = { k: params.get('meteo'), p: S.portail }; // ?meteo=orage|eclipse|cendres|aurore|brouillard
  if (params.get('evt')) { S.sansSurprise = 9; R.evt = { type: params.get('evt'), vague: 0 }; }
  if (params.get('rouge')) R.rouge = true;
  if (params.get('piege')) { R.evt = null; R.vague = M.vagues(); R.t = 0.1; game.piegeTest = true; } // gardien déjà sous son premier seuil
  if (m === 'confirme') { S.meilleur = Math.max(S.meilleur, S.portail); ouvreEveil('confirme'); }
  if (m === 'reveil') { S.meilleur = S.portail; A.eveille(); }
  if (m === 'stats') ouvreStats(true);
  if (m === 'boss' || m === 'tombe') R.vague = M.vagues();
  if (m === 'tombe') { S.force = S.vita = 0; R.vie = M.vieMax(); }
  oublieAccueil();
  if (params.get('main')) S.reglages.main = params.num('main', 0); // ?main=1 gauche, 2 droite
  if (params.get('symboles')) S.reglages.symboles = true;
  if (params.get('degats')) S.reglages.degats = params.num('degats', 0); // ?degats=1 gros, 2 aucun
  if (m === 'ouverture') game.recit = { t: 0, p: 0, fin: DUREE_OUVERTURE };
  if (m === 'evolution') game.recit = { t: 0, p: -1, fin: DUREE_EVOLUTION, id: params.get('id') ?? 'croc', forme: params.num('forme', params.get('cent') ? 2 : 1), corrompue: false, cent: params.num('cent', 0) }; // &cent=200 : la scène d'un palier géant
  if (m === 'systeme') { systeme('Niveau 17', 'PUISSANCE +2 %', PAL.accent, 1.7); systeme('Une place de plus !', 'TU PEUX SORTIR 5 COMPAGNONS', '#8dffb0', 2.6); systeme('L’Éveil', 'NOUVEAU POUVOIR DÉBLOQUÉ', PAL.secondary, 2.8); }
  if (m === 'spectacle') lanceSpectacle();
  if (params.get('rentree')) ['gobelin', 'loup', 'plainte'].slice(0, params.num('rentree', 1)).forEach((id, l) => { if (S.ombres[id] && !S.equipe.includes(id)) { S.missions[l] = { ids: [id], h: 1, fin: Date.now() - 1000 }; S.relances[l] = { ids: [id], h: 1 }; } }); // ?rentree=2 : expéditions finies
  if (params.get('rangde')) { rangVu.nb = 0; rangVu.r = params.num('rangde', 0); } // ?rangde=1 : le rang monte tout de suite
  if (params.get('benie')) S.benie = params.num('benie', 0) * 60; // ?benie=42 minutes
  if (params.get('journee')) { // ?journee=1&montre=jour : une journée bien remplie, et hier
    const j = journal.journee.ici().j;
    S.hier = { j: j - 1, portails: 9, tues: 412, gardiens: 2, niveaux: 6, armes: 3, or: 84000, joue: 2500, ombres: ['loup'], top: null };
    Object.assign(S.jour, { portails: 14, tues: 655, gardiens: 3, niveaux: 5, armes: 4, or: 1.2e6, joue: 4380 });
    journal.note('leve', { id: 'blanc' }); journal.note('leve', { id: 'pilleur' }); journal.note('leve', { id: 'reine' });
  }
  if (params.get('sceaux')) S.sceaux = params.num('sceaux', 0);
  if (params.get('couronnes')) S.couronnes = params.num('couronnes', 0);
  if (params.get('sf')) for (const id of ['orSF', 'destinSF', 'ombreSF', 'lameSF', 'vieSF']) S.talents[id] = params.num('sf', 0); // ?sf=9 : rang des talents sans limite
  if (m === 'couronne') { S.meilleur = Math.max(S.meilleur, S.portail); ouvreEveil('couronne'); }
  if (params.get('mythe')) { const id = params.get('mythe'); S.ombres[id] = { niv: 30, xp: 0 }; S.equipe = [id, ...S.equipe].slice(0, 6); } // ?mythe=seraphin : dans l'équipe
  if (m === 'mythe') game.recit = { t: 0, p: -1, fin: DUREE_MYTHE, mythe: 1, id: params.get('quoi') ?? 'seraphin' }; // ?montre=mythe : son arrivée
  if (m === 'pantheon') game.recit = { t: 0, p: -1, fin: 4.5, cent: 1, k: 'pantheon', roi: { haut: 'LE PANTHÉON', nom: 'Dompteur de dieux', sous: 'Les six dieux s’inclinent devant toi', gros: 'Tout ×20', bas: 'Attaque, vie et or, pour toujours', coul: '#ffd24a', dieux: true } };
  if (m === 'gloire') { nouveautes(); } // ?sceaux=15&montre=gloire
  if (params.get('eclats')) S.eclats = params.num('eclats', 0);
  if (params.get('plan')) { A.plan.conseille(); if (params.get('plan') === 'on') A.plan.active(); } // ?plan=on&eclats=30
  if (m === 'plan') ouvreEveil('plan');
  if (params.get('faveur')) S.faveur = params.get('faveur');
  if (params.get('faveur2')) S.faveur2 = params.get('faveur2');
  if (params.get('ciel')) S.ciel = { e: params.num('ciel', 0), n: params.num('constellations', 0) };
  if (params.get('voeu')) S.voeu = params.get('voeu');
  if (m === 'renait') { S.renait = params.num('renait', 2); ouvreEveil('renait'); }
  if (m === 'verrou') verrouille();
  if (m === 'porte') { game.annonce = game.bandeau = null; anim.vu = S.portail - 1; traverse(S.portail); } // ?portail=11&montre=porte : la traversée vers ce monde
  if (m === 'neuf') { S.neufs = ['o:croc', 'o:blanc', `a:${ARMES[5].id}`, `a:${ARMES[9].id}`, 't:2']; S.or = 200; }
  if (m === 'voyage') { S.voyage = 0; await recits.prepare(S.portail); }
  if (m === 'journal') for (const [k, d] of [['portail', 11], ['arme', { id: ARMES[4].id }], ['leve', { id: 'blanc' }], ['niveau', 40], ['repli', null], ['repli', null], ['evolue', { id: 'croc', forme: 2 }], ['absorbe', { a: { id: 'gobelin' } }], ['absorbe', { a: { id: 'gobelin' } }], ['nourrit', { id: 'loup' }], ['tourGagne', { n: 12 }], ['duelFini', { gagne: true, id: 'croc' }], ['rentre', { or: 0, benir: 1800, ames: [], niveaux: [] }], ['quetePrise'], ['eveil', 2], ['tenue', 3]]) journal.note(k, d);
  if (m === 'surprise') { const k = params.get('quoi') ?? 'or'; game.absent = { s: 7260, n: 1240, or: 54200, t: 0, montees: [], cadeau: { id: S.equipe[0], k, v: { or: 16260, essence: 9, benie: 20 }[k] } }; listeBoutons(); }
  if (m === 'absence') { game.absent = { s: 7260, n: 1240, or: 54200, t: 0, montees: S.equipe.map((id, i) => ({ id, de: S.ombres[id].niv - 1 - i, a: S.ombres[id].niv })) }; listeBoutons(); }
}
