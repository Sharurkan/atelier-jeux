// Télécharge les enregistrements libres de freesound.org (versions d'écoute). Licences et auteurs : assets/CREDITS.txt.
// node games/roi-des-ombres/outils/sons/telecharger.mjs   (une fois, avant decode.mjs)
import fs from 'node:fs';
fs.mkdirSync('.snaps/sons-ombres/libres', { recursive: true });
const L = { alaska: 'people/betchkal/sounds/500646', refuge: 'people/Paresh/sounds/158780', gronde: 'people/newagesoup/sounds/338674', lion1: 's/488348', lion2: 'people/Bidone/sounds/69572', tigre1: 'people/lauramellis/sounds/263115', tigre2: 'people/videog/sounds/149190', flamme1: 'people/marlarhouse/sounds/770004', flamme2: 'people/SamsterBirdies/sounds/490166' };
await Promise.all(Object.entries(L).map(async ([k, u]) => { const h = await (await fetch(`https://freesound.org/${u}/`)).text(); const f = h.match(/https:\/\/cdn\.freesound\.org\/previews\/[^"]+-hq\.mp3/)[0]; const b = Buffer.from(await (await fetch(f)).arrayBuffer()); fs.writeFileSync(`.snaps/sons-ombres/libres/${k}.mp3`, b); console.log(k, f, b.length, b.subarray(0, 3).toString('latin1')); }));
