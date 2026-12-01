// Page sons.html : écouter et choisir le son de chaque événement du jeu.
import { EVENTS, CLIPS, DEFAUTS, choix } from './sons-choix.js';
import { playClip, snd, reloadChoices } from './sounds.js';

const t = document.getElementById('t');
let cur = choix();
const groups = { 'Morsures (Freesound)': 'jaw', 'SuperTuxKart (karts)': 'stk', 'T-rex': 'trex', Moteur: 'moteur', Kenney: 'k:' };
// pour « Synthèse » : la fonction de l'ancien son
const SYNTH = {
  moteur: null, bip: () => snd.countdown(false), go: () => snd.countdown(true), menu: () => snd.select(), clic: () => snd.click(),
  bonbon: () => snd.candy(0), pret: () => snd.ready(), turbo: () => snd.turbo(), mini: () => snd.mini(), derapage: () => snd.drift(1),
  saut: () => snd.jump(), atterrissage: () => snd.land(), choc: () => snd.hit(), rocher: () => snd.rockLand(1), double: () => snd.pass(),
  dents_trex: () => snd.clac(1), dents_requin: () => snd.clac(2), trex: () => snd.roar(1.3), ventre: () => snd.roar(1.5), raptors: () => snd.raptors(3), brachio: () => snd.coucou(),
  ptero: () => snd.ptero(), ailes: () => snd.wings(), coquille: () => snd.crack(), bebe: () => snd.chirp(), tentacule: () => snd.whip(),
  bulles: () => snd.bloop(), plouf: () => snd.splash(1, 1), meteore: () => snd.meteorWhoosh(), boum: () => snd.boom(), volcan: () => snd.rumble(1.4, 0.3),
  arrivee: () => snd.finish(), mosa: () => snd.roar(1.6, 1.2),
};

function options(sel) {
  let h = `<option value="synth"${sel === 'synth' ? ' selected' : ''}>Synthèse (ancien son)</option><option value="aucun"${sel === 'aucun' ? ' selected' : ''}>Aucun</option>`;
  for (const [g, pre] of Object.entries(groups)) {
    h += `<optgroup label="${g}">`;
    for (const [id, c] of Object.entries(CLIPS)) if (id.startsWith(pre)) h += `<option value="${id}"${id === sel ? ' selected' : ''}>${c.label}</option>`;
    h += '</optgroup>';
  }
  return h;
}
function draw() {
  t.innerHTML = Object.entries(EVENTS).map(([ev, label]) => {
    const c = cur[ev];
    return `<tr data-ev="${ev}"><td>${label}</td><td><select>${options(c.clip)}</select></td>` +
      `<td><button class="play">▶</button></td>` +
      `<td>vol <input type="range" class="vol" min="0" max="1" step="0.05" value="${c.vol}"></td>` +
      `<td>hauteur <input type="range" class="rate" min="0.4" max="2.5" step="0.05" value="${c.rate}"> <span class="rv">${(+c.rate).toFixed(2)}</span></td></tr>`;
  }).join('');
}
draw();
t.addEventListener('input', (e) => {
  const tr = e.target.closest('tr'), ev = tr.dataset.ev;
  if (e.target.tagName === 'SELECT') cur[ev].clip = e.target.value;
  if (e.target.classList.contains('vol')) cur[ev].vol = +e.target.value;
  if (e.target.classList.contains('rate')) { cur[ev].rate = +e.target.value; tr.querySelector('.rv').textContent = cur[ev].rate.toFixed(2); }
});
t.addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') play(e.target.closest('tr').dataset.ev); });
t.addEventListener('click', (e) => { if (e.target.classList.contains('play')) play(e.target.closest('tr').dataset.ev); });
let tries = 0;
function play(ev) {
  const c = cur[ev];
  if (c.clip === 'aucun') return;
  if (c.clip === 'synth') { SYNTH[ev]?.(); return; }
  // (premier essai : le fichier se charge, on réessaie un peu plus tard)
  const dur = c.clip.startsWith('moteur') ? 2 : 0;
  if (!playClip(c.clip, { vol: c.vol, rate: c.rate, dur, vary: 0 }) && tries++ < 20) setTimeout(() => play(ev), 150);
  else tries = 0;
}
const msg = (s) => { document.getElementById('msg').textContent = s; setTimeout(() => (document.getElementById('msg').textContent = ''), 2500); };
document.getElementById('save').onclick = () => {
  const diff = {};
  for (const [ev, c] of Object.entries(cur)) if (JSON.stringify(c) !== JSON.stringify(DEFAUTS[ev])) diff[ev] = c;
  localStorage.setItem('td-sons', JSON.stringify(diff));
  reloadChoices();
  msg('Enregistré : recharge la page du jeu pour entendre.');
};
document.getElementById('copy').onclick = async () => {
  const txt = JSON.stringify(cur);
  document.getElementById('out').value = txt;
  try { await navigator.clipboard.writeText(txt); msg('Copié !'); } catch { msg('Texte affiché en bas : copie-le.'); }
};
document.getElementById('reset').onclick = () => {
  localStorage.removeItem('td-sons');
  cur = choix();
  draw();
  reloadChoices();
  msg('Sons par défaut remis.');
};
