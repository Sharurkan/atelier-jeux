// Quai utilisé par les trains Mons -> Tournai (API ouverte iRail), sur la journée : voie la plus fréquente par gare.
import fs from 'node:fs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (u) => { for (let t = 0; t < 4; t++) { try { const r = await fetch(u, { headers: { 'User-Agent': 'atelier-jeux/1.0' } }); if (r.ok) return r.json(); } catch {} await wait(1500 * (t + 1)); } return null; };
const RET = process.env.SENS === 'retour'; // trains Tournai -> Mons
const [FROM, TO] = RET ? ['Tournai', 'Mons'] : ['Mons', 'Tournai'];
const date = process.argv[2] || '';
const seen = new Map();
for (let h = 5; h <= 22; h += 1) {
  const t = String(h).padStart(2, '0') + '00';
  const lb = await get(`https://api.irail.be/v1/liveboard/?station=${FROM}&format=json&arrdep=departure&lang=fr&time=${t}${date ? '&date=' + date : ''}`);
  await wait(400);
  for (const d of lb?.departures?.departure || []) if (!seen.has(d.vehicle)) seen.set(d.vehicle, d.station);
}
const res = {}; const trains = [];
for (const [veh, dest] of seen) {
  const v = await get(`https://api.irail.be/v1/vehicle/?id=${veh}&format=json&lang=fr${date ? '&date=' + date : ''}`);
  await wait(400);
  const stops = v?.stops?.stop || [];
  const iM = stops.findIndex((s) => s.station === FROM), iT = stops.findIndex((s) => s.station === TO);
  if (iM < 0 || iT < iM) continue;
  trains.push({ veh, dest, stops: stops.slice(iM, iT + 1).map((s) => s.station), quais: stops.slice(iM, iT + 1).map((s) => s.platform) });
  if (/^BE.NMBS.(L|P)/.test(veh)) for (const s of stops.slice(iM, iT + 1)) { res[s.station] ??= {}; res[s.station][s.platform] = (res[s.station][s.platform] || 0) + 1; }
}
fs.writeFileSync(RET ? 'brut/irail-quais-retour.json' : 'brut/irail-quais.json', JSON.stringify({ date: date || 'aujourd’hui', trains, quais: res }, null, 1));
console.log(trains.length, 'trains'); for (const t of trains) console.log(t.veh, t.dest, t.stops.length); console.log(res);
