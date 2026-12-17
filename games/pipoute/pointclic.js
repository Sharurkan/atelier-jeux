// Le moteur des point and click : marcher, fouiller, essayer un objet, parler, résoudre une énigme, garder la partie.
// Une histoire H fournit ses lieux, ses textes, ses énigmes et ses dessins (voir enquete.js et chasse.js).
import { clamp } from '@kit/index.js';
import { P } from './personnages.js';
import { imageHabitant } from './decor-suite.js';
import { son } from './sons.js';
import { ligne, etoile, carre, ecrire, poser, bouton, sur, img } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';

const PIEDS = 452, TAILLE = { pipoute: 0.52, loup: 0.75, viggo: 0.56, harry: 0.56 }, HAUT = { pipoute: 154, loup: 130, viggo: 130, harry: 130 }, VITESSE = 430;
const CARNET = { x: 786, y: 472, w: 158, h: 54 }, FERMER = { x: 384, y: 436, w: 192, h: 54 }, CLASSER = { x: 360, y: 472, w: 240, h: 54 }, SLOT = (i) => ({ x: 16 + i * 74, y: 466, w: 66, h: 66 });
const AMIS = ['loup', 'viggo', 'harry'];
export const imageCouac = () => img('couacE', () => imageHabitant(14));
const vrai = (e, si) => !si || si.split(' ').every((q) => (q[0] === '!' ? !e.f[q.slice(1)] : !!e.f[q]));

/** Une énigme à quatre réponses. options : [[texte, ce qu'on répond]], bon : le rang de la bonne, gagne(s, o, jeu). */
export function choix({ id, sous, question, options, bon, gagne }) {
  const B = (i) => ({ x: 170 + (i % 2) * 316, y: 220 + (i >> 1) * 92, w: 304, h: 74 });
  return {
    touche(s, p, o, jeu) { const i = options.findIndex((_, k) => sur(p, B(k))); if (i < 0) return; s.ouvre = ''; if (i === bon) gagne(s, o, jeu); else { son.refus(); jeu.dire(s, options[i][1], id); } },
    dessin(c) { ecrire(c, sous, 480, 128, 17, P.miel); ecrire(c, question, 480, 170, 25); options.forEach(([q], i) => bouton(c, B(i), q)); },
  };
}

export function pointClic(H) {
  const passage = (e, z) => z.sortie || (z.passe && e.f[z.passe]), sombre = (e) => H.sombre && e.lieu === H.sombre.lieu && !e.f[H.sombre.clair];
  const zones = (e) => H.lieux[e.lieu].zones.filter((z) => vrai(e, z.si) && (z.noir ? sombre(e) : !sombre(e) || z.sortie));
  const finie = (s) => s.e.f.revele;
  /** La partie gardée, remise d'aplomb si elle vient d'un vieux code ou d'un code abîmé. */
  const lire = (vus) => {
    const e = vus[H.cle], ok = e && H.lieux[e.lieu] && Array.isArray(e.sac) && e.sac.every((q) => H.objets[q]) && Array.isArray(e.indices) && e.indices.every((i) => H.indices[i]) && e.f && typeof e.f === 'object' && !e.f.classee;
    return ok ? e : (vus[H.cle] = { lieu: H.debut, sac: [...H.sac], f: {}, indices: [], intro: false });
  };
  return {
    nom: H.nom, energie: H.energie, fond: H.fond, consigne: H.consigne,
    creer: (corse, livre, n, vus) => {
      const e = lire(vus), s = { e, x: H.lieux[e.lieu].entree, cible: null, zone: null, file: [], suite: null, t: 0, tenu: '', ouvre: '', carnet: false, bav: { loup: 0, viggo: 0, harry: 0 }, refus: 0, regard: 1, fondu: 0, vers: '', gagne: '', gagneT: 9, idee: 0, ...H.etat() };
      if (!e.intro) { e.intro = true; s.file = H.intro.map((l) => [...l]); }
      return s;
    },
    dire(s, l, suite = null) { s.file = l.map((q) => [...q]); s.suite = suite; s.t = 0; if (l.length) son.voix(l[0][0]); },
    gagner(s, id) { s.gagne = id; s.gagneT = 0; son.palier(); },
    ouvrir(s, id) { s.ouvre = id; s.t = 0; },
    reveler(s, o, lignes, x = 600) { s.e.f.revele = 1; son.lune(); for (const d of [-130, 0, 130]) o.eclat(x + d, 240, 50); this.dire(s, lignes); },
    /** Joue la première règle qui convient à cette zone et à l'objet tenu. */
    fouiller(s, z, o) {
      const e = s.e, tenu = s.tenu; s.tenu = '';
      const r = z.regles.find((q) => vrai(e, q.si) && (tenu ? q.avec === tenu : !q.avec)) ?? (tenu && passage(e, z) ? z.regles.find((q) => vrai(e, q.si) && !q.avec) : null);
      if (!r) { const q = H.refus[s.refus++ % H.refus.length]; son.refus(); this.dire(s, [q]); return; }
      e.f[`vu_${z.id}`] = 1; if (r.va) { s.vers = r.va; s.fondu = 0.01; son.page(); return; }
      if (r.ouvre) { if (H.avant?.[r.ouvre]) this.dire(s, H.avant[r.ouvre], r.ouvre); else { H.enigmes[r.ouvre].debut?.(s); this.ouvrir(s, r.ouvre); son.page(); } return; }
      if (r.fait) e.f[r.fait] = 1; if (r.prend) e.sac = e.sac.filter((q) => q !== r.prend); if (r.donne) e.sac.push(r.donne); if (r.indice && !e.indices.includes(r.indice)) { e.indices.push(r.indice); e.f[r.indice] = 1; }
      if (r.donne || r.indice) { this.gagner(s, r.donne ? `o:${r.donne}` : `i:${r.indice}`); o.eclat(clamp(z.x + z.w / 2, 60, 900), z.y + z.h / 2, 22); } else if (r.bravo) { son.palier(); o.eclat(clamp(z.x + z.w / 2, 60, 900), z.y + z.h / 2, 22); }
      this.dire(s, r.dit ?? [], r.suite ?? null);
    },
    indice(s) { if (s.file.length || s.ouvre || s.carnet || s.fondu || finie(s)) return; const [, quoi] = H.aides.find(([f]) => !f || !s.e.f[f]); this.dire(s, [['loup', quoi]]); s.idee++; },
    maj(s, dt, p, o) {
      const e = s.e, L = H.lieux[e.lieu]; s.t += dt; s.gagneT += dt;
      if (s.fondu) { const a = s.fondu; s.fondu += dt; if (a < 0.28 && s.fondu >= 0.28) { const d = e.lieu; e.lieu = s.vers; const N = H.lieux[e.lieu], z = N.zones.find((q) => (q.sortie || q.passe) && q.regles.some((r) => r.va === d)); s.x = z ? clamp(z.x + z.w / 2 + (z.x < 480 ? 74 : -74), 70, 890) : N.entree; s.cible = null; s.zone = null; } if (s.fondu > 0.56) s.fondu = 0; return; }
      if (s.file.length) { if (p.pressed && s.t > 0.25) { s.file.shift(); s.t = 0; if (s.file.length) son.voix(s.file[0][0]); else if (s.suite) { const q = s.suite; s.suite = null; if (H.suites?.[q]) H.suites[q](s, o, this); else this.ouvrir(s, q); } } return; }
      if (s.carnet) { if (p.pressed && s.t > 0.2) { s.carnet = false; son.page(); } return; }
      if (s.ouvre) { const g = H.enigmes[s.ouvre]; if (p.pressed && s.t > 0.2) { if (!g.sansRetour && sur(p, FERMER)) { s.ouvre = ''; son.page(); return; } g.touche(s, p, o, this); } if (s.ouvre) g.maj?.(s, dt, o, this); return; }
      if (s.cible !== null) { const d = s.cible - s.x, pas = VITESSE * dt; s.regard = d < 0 ? -1 : 1; if (Math.abs(d) <= pas) { s.x = s.cible; s.cible = null; const z = L.zones.find((q) => q.id === s.zone); s.zone = null; if (z) { s.regard = z.x + z.w / 2 < s.x ? -1 : 1; this.fouiller(s, z, o); } } else s.x += Math.sign(d) * pas; }
      if (!p.pressed || s.file.length || s.ouvre || s.fondu) return;
      if (finie(s)) { if (sur(p, CLASSER)) { e.f.classee = 1; s.fini = true; } else if (p.y > 80 && p.y < 450) { o.eclat(p.x, p.y, 10); son.note((s.idee++) % 9); } return; }
      if (sur(p, CARNET)) { s.carnet = true; s.t = 0; s.tenu = ''; son.page(); return; }
      const i = e.sac.findIndex((_, k) => sur(p, SLOT(k)));
      if (i >= 0) { const q = e.sac[i], m = H.melanges?.[[q, s.tenu].sort().join()]; if (m) { const deux = [q, s.tenu]; e.sac = [...e.sac.filter((w) => !deux.includes(w)), m.donne]; e.f[m.fait] = 1; s.tenu = ''; this.gagner(s, `o:${m.donne}`); this.dire(s, m.dit); } else { s.tenu = s.tenu === q ? '' : q; son.note(3); } return; }
      if (p.y > 456) { s.tenu = ''; return; } if (p.y < 80) return;
      if (!sombre(e)) for (const qui of AMIS) if (!s.tenu && Math.abs(p.x - L.amis[qui]) < 34 && p.y > PIEDS - HAUT[qui] + 18) { const B = H.bavardages[qui]; this.dire(s, [[qui, B[s.bav[qui]++ % B.length]]]); return; }
      const z = zones(e).filter((q) => p.x > q.x - 10 && p.x < q.x + q.w + 10 && p.y > q.y - 10 && p.y < q.y + q.h + 10).sort((a, b) => a.w * a.h - b.w * b.h)[0];
      s.zone = z?.id ?? null; s.cible = z ? clamp(z.x + z.w / 2 + (z.sortie ? 0 : z.x + z.w / 2 > s.x ? -56 : 56), 60, 900) : clamp(p.x, 60, 900); if (z) { son.note(2); if (z.noir) s.cible = s.x; }
    },
    dessin(c, s, t) {
      const e = s.e, L = H.lieux[e.lieu], libre = !s.file.length && !s.ouvre && !s.carnet && !finie(s), dit = s.file[0], D = H.dessins; D.lieu(c, e.lieu, e.f, t);
      if (libre) for (const z of zones(e)) { // une petite étoile sur ce qui n'a pas encore été touché, une étiquette sur les passages
        const x = z.x + z.w / 2;
        if (passage(e, z)) { const nom = z.nomPasse ?? z.nom, y = z.y + (z.etiquette ?? -8) + Math.sin(t * 3) * 4, l = nom.length * 8.2 + 18, gx = clamp(x, l / 2 + 6, 954 - l / 2); carre(c, gx - l / 2, y - 28, l, 26, 13, 'rgba(43,30,58,0.78)', null); ecrire(c, nom, gx, y - 14, 14, P.miel); } else if (!e.f[`vu_${z.id}`] && !z.noir && !z.cache) { const k = Math.max(0, Math.sin(t * 1.7 + z.x)); c.globalAlpha = k * 0.9; etoile(c, x + z.w * 0.28, z.y + 14, 5 + k * 5, '#fff6c8', t * 0.6, 0); c.globalAlpha = 1; }
      }
      const saut = (q) => (dit?.[0] === q ? Math.abs(Math.sin(t * 8)) * 5 : 0), joie = finie(s), ou = joie ? H.scene : { ...L.amis, pipoute: s.x };
      for (const q of AMIS) { const x = ou[q]; if (x === undefined) continue; const r = x > s.x ? -1 : 1; if (q === 'loup') D.loup(c, x, PIEDS - saut(q), TAILLE.loup, t, joie ? 'joie' : 'assis', r); else D.garcon(c, q, x, PIEDS - saut(q), TAILLE[q], dit?.[0] === q || joie, r); }
      const V = joie && H.scene.voix ? H.scene.voix : { ...L.voix, ...(dit?.[0] === 'couac' && { couac: L.couac ?? [398, 344] }) }; if (dit?.[0] === 'couac' && !L.couac) poser(c, imageCouac(), 398, 402, 1);
      D.pipoute(c, ou.pipoute, PIEDS + 2 - saut('pipoute'), TAILLE.pipoute, t, joie ? 'salut' : s.cible !== null ? 'marche' : 'repos', s.regard);
      D.devant?.(c, e.lieu, e.f, t);
      if (sombre(e)) D.noir(c, s.x);
      // Le sac
      carre(c, -10, 458, 980, 100, 0, '#4a3226', P.encre, 4); ligne(c, [[0, 463], [960, 463]], '#7c5840', 3);
      if (joie) { if (!dit) bouton(c, CLASSER, H.classer); } else {
        for (let i = 0; i < 7; i++) { const b = SLOT(i), q = e.sac[i], tenu = q && q === s.tenu; carre(c, b.x, b.y - (tenu ? 5 : 0), b.w, b.h, 14, tenu ? P.miel : q ? P.creme : 'rgba(0,0,0,0.22)', q ? P.encre : null, 3.5); if (q) poser(c, D.sac(q), b.x + 33, b.y + 33 - (tenu ? 5 : 0), 0.98); }
        if (!s.tenu) ecrire(c, L.nom, 658, 500, 17, '#e8cfa8'); else { carre(c, 540, 480, 236, 38, 12, 'rgba(0,0,0,0.3)', null); ecrire(c, `${H.objets[s.tenu]} sur…`, 658, 500, 16, P.miel); } bouton(c, CARNET, H.carnet(e));
      }
      if (s.gagneT < 2.6 && s.gagne) { const k = Math.min(1, s.gagneT * 4, (2.6 - s.gagneT) * 3), [genre, id] = s.gagne.split(':'), m = genre === 'o' ? H.objets[id] : H.motIndice(id, e); c.globalAlpha = k; const l = Math.max(230, m.length * 10 + 70); carre(c, 480 - l / 2, 88, l, 44, 22, P.miel, P.encre, 4); ecrire(c, m, 480 + (genre === 'o' ? 16 : 0), 111, 18, P.encre); if (genre === 'o') poser(c, D.sac(id), 480 - l / 2 + 28, 110, 0.6); c.globalAlpha = 1; }
      if (s.ouvre || s.carnet) { c.fillStyle = 'rgba(30,20,44,0.78)'; c.fillRect(0, 76, 960, 464); }
      if (s.ouvre) { const g = H.enigmes[s.ouvre]; g.dessin(c, s, t); if (!g.sansRetour) bouton(c, FERMER, 'Retour'); } if (s.carnet) H.dessinCarnet(c, s, t);
      if (dit) { const [bx, by] = V[dit[0]] ?? [ou[dit[0]] ?? 480, PIEDS - (HAUT[dit[0]] ?? 130) + 2]; dessinerBulle(c, bx, by, t, dit[1], 16); if (s.t > 1.4) { c.globalAlpha = 0.5 + Math.sin(t * 4) * 0.3; ecrire(c, 'Touche pour la suite', 865, 446, 14); c.globalAlpha = 1; } }
      if (s.fondu) { c.globalAlpha = clamp(1 - Math.abs(s.fondu - 0.28) / 0.28, 0, 1); c.fillStyle = P.encre; c.fillRect(0, 0, 960, 540); c.globalAlpha = 1; }
    },
    avance: (s) => (finie(s) ? H.resolu : ''),
  };
}
