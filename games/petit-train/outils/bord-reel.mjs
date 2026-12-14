// Signaux, panneaux de vitesse, repères d'arrêt et bornes réels du bord de voie (OpenStreetMap, ODbL).
//   node games/petit-train/outils/bord-reel.mjs  ->  assets/bord.json
// s : [type, texte, est, nord, cap (degrés, sens de marche du train visé), côté (-1 gauche, 1 droite)]
//   types : G grand signal, P petit signal haut, N signal nain, V vitesse, A annonce de vitesse, Q repère d'arrêt à quai, C fin de caténaire
// pk : bornes hectométriques relevées, [est, nord, km]
import fs from 'node:fs';
const B = new URL('./brut/', import.meta.url), noeuds = new Map(), voies = new Map();
const lire = (f) => { try { return JSON.parse(fs.readFileSync(new URL(f, B))).elements || []; } catch { return []; } };
for (const f of fs.readdirSync(B).filter((f) => /^(abords-|bloc\d|voie|rails)/.test(f) && f.endsWith('.json'))) for (const e of lire(f)) {
  if (e.type === 'node' && e.tags && (/^(signal|milestone)$/.test(e.tags.railway) || e.tags['railway:position'])) noeuds.set(e.id, e);
  if (e.type === 'way' && e.tags?.railway === 'rail' && e.nodes && e.geometry) voies.set(e.id, e);
}
const O = JSON.parse(fs.readFileSync(new URL('../assets/ligne.json', import.meta.url))).origin, KX = Math.cos((O.lat * Math.PI) / 180) * 111320;
const EN = (p) => [(p.lon - O.lon) * KX, (p.lat - O.lat) * 110540];
const sens = new Map(); // cap du rail à chaque nœud
for (const w of voies.values()) w.nodes.forEach((k, i) => { if (!noeuds.has(k)) return; const a = EN(w.geometry[Math.max(0, i - 1)]), b = EN(w.geometry[Math.min(w.nodes.length - 1, i + 1)]); sens.set(k, Math.atan2(b[1] - a[1], b[0] - a[0])); });
const s = [], pk = [], vus = new Set(), stat = {};
for (const [id, n] of noeuds) {
  const t = n.tags, [e, o] = EN(n).map((v) => Math.round(v * 10) / 10), g = (k) => t['railway:signal:' + k];
  if (t.railway === 'milestone') { const c = `${t['railway:position']},${Math.round(e)}`; if (!vus.has(c)) { vus.add(c); pk.push([e, o, +t['railway:position']]); } continue; }
  if (t.railway !== 'signal' || !sens.has(id)) { stat.perdu = (stat.perdu || 0) + 1; continue; }
  let cap = sens.get(id); if (g('direction') === 'backward') cap += Math.PI;
  const c = Math.round((cap * 180) / Math.PI + 720) % 360, cote = g('position') === 'right' ? 1 : -1;
  const v = (k) => g(k + ':speed')?.split(';')[0];
  const ty = g('main') ? ['G', t.ref || ''] : g('minor') ? ['P', t.ref || ''] : g('shunting') ? ['N', t.ref || ''] : g('electricity') ? ['C', ''] : g('speed_limit:form') === 'sign' && v('speed_limit') ? ['V', v('speed_limit')] : v('speed_limit_distant') ? ['A', v('speed_limit_distant')] : /^\d{1,2}$/.test(t.ref || '') ? ['Q', t.ref] : null;
  if (!ty) { stat.autre = (stat.autre || 0) + 1; continue; }
  stat[ty[0]] = (stat[ty[0]] || 0) + 1;
  s.push([...ty, e, o, c, cote]);
}
fs.writeFileSync(new URL('../assets/bord.json', import.meta.url), JSON.stringify({ source: '© contributeurs OpenStreetMap, ODbL', s, pk }));
console.log(stat, pk.length, 'bornes', fs.statSync(new URL('../assets/bord.json', import.meta.url)).size, 'octets');
