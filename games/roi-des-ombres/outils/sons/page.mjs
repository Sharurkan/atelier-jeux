// Page d'écoute avant / après, en un seul fichier : .snaps/sons-ombres/ecoute.html
// Depuis la racine : fabriquer.mjs, partie.mjs, puis node games/roi-des-ombres/outils/sons/page.mjs
// Après des retours : page.mjs rugitLoup,attSouffle met ces sons en tête, comparés à ceux du dernier commit.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { RECETTES } from './recettes.mjs';
const b64 = (f) => fs.readFileSync(f).toString('base64');
const T = '.snaps/sons-ombres/';
const n = (freq, to, dur, vol) => ({ noise: true, freq, to, dur, vol }); const o = (type, freq, to, dur, vol) => ({ type, freq, to, dur, vol });
const PU = o('triangle', 300, 1400, 0.35, 0.25); const EX = n(1400, 50, 0.6, 0.5); const PIECE = [o('square', 988, 988, 0.07, 0.14), { ...o('square', 1319, 1319, 0.16, 0.14), delay: 0.07 }]; const SEL = o('square', 520, 780, 0.08, 0.15); const HIT = n(2400, 200, 0.16, 0.4); const LOSE = o('sawtooth', 420, 70, 0.7, 0.2); const RUGIT = o('sawtooth', 150, 52, 0.6, 0.18);
const entre = (f1, f2, d, g1, g2) => [n(f1, f2, d, 0.24), o('sawtooth', g1, g2, d, 0.16)]; const att = (f1, f2, d, g1, g2) => [n(f1, f2, d, 0.2), o('sawtooth', g1, g2, d * 0.85, 0.12)]; const car = (a, b, d, t = 'sawtooth') => [o(t, a, b, d, 0.11)];
// Ce que l'ancienne version jouait au même moment.
const AVANT = {
  clic: [o('sine', 700, 700, 0.04, 0.2)], valide: [SEL], refus: [o('square', 160, 110, 0.09, 0.12)], fenetre: [o('sine', 880, 1320, 0.12, 0.09)], piece: PIECE, ameliore: [SEL], serie: [o('triangle', 460, 680, 0.07, 0.09)], tresor: [n(500, 160, 0.16, 0.16), PU, ...PIECE], etoile: PIECE,
  tenue: [PU, o('triangle', 220, 880, 1, 0.2)], rang: [PU, { ...EX, delay: 0.5 }], talent: [PU, o('triangle', 330, 990, 0.35, 0.14)], victoire: [PU, o('triangle', 260, 1040, 1, 0.2)], defaite: [LOSE], lame: [n(3600, 900, 0.09, 0.06)], coup: [n(1700, 220, 0.1, 0.16)], critique: [HIT], tape: [o('triangle', 760, 420, 0.05, 0.09)], vide: [n(900, 300, 0.07, 0.06)], blesse: [n(700, 70, 0.28, 0.16)],
  techCharge: [o('sawtooth', 200, 900, 0.6, 0.16), PU], techCoup: [EX], explosion: [EX], foudre: [n(1800, 60, 0.6, 0.2)], mort: [o('square', 988, 1319, 0.1, 0.07)], ecroule: [n(260, 45, 0.6, 0.22)], pierres: [n(380, 60, 0.45, 0.16)], ferraille: [n(2400, 500, 0.45, 0.16)],
  attSouffle: att(1500, 130, 0.95, 105, 48), attFeu: att(900, 90, 0.8, 80, 40), attFil: att(3200, 900, 0.3, 420, 160), attSeisme: att(240, 60, 0.4, 60, 38), attSpectre: att(5200, 1800, 0.6, 640, 210), chef: [o('sawtooth', 90, 45, 0.8, 0.28)],
  entreLoup: entre(420, 80, 0.4, 190, 70), entreAraignee: entre(2600, 500, 0.4, 330, 90), entreGolem: entre(260, 50, 1, 58, 36), entreChevalier: entre(1400, 160, 0.7, 130, 55), entreDemon: entre(900, 70, 1, 85, 40), entreDragon: entre(300, 40, 0.9, 72, 30), entreSpectre: entre(4200, 700, 0.8, 520, 90),
  choix: [o('sine', 140, 210, 0.9, 0.25)], leveAppel: [o('sawtooth', 52, 44, 1.2, 0.26), n(300, 60, 0.8, 0.16)], leveSort: [PU, o('sawtooth', 60, 240, 0.9, 0.2)], resiste: [o('sawtooth', 240, 90, 0.35, 0.18)], evolueMonte: [o('sawtooth', 70, 420, 0.75, 0.18)], corrompt: [PU, o('sawtooth', 70, 210, 1, 0.22)],
  portail: [o('sine', 140, 520, 0.7, 0.16)], portailSort: [n(2600, 300, 0.4, 0.16)], portailRouge: [o('sawtooth', 110, 40, 0.9, 0.25)], rencontre: [o('sine', 330, 660, 0.5, 0.2)], ciel: [o('sine', 180, 320, 0.9, 0.14)], piege: [o('sawtooth', 180, 70, 0.5, 0.2)], eveil: [EX, o('sawtooth', 55, 440, 1.4, 0.24)],
  duelHaut: [o('triangle', 520, 620, 0.12, 0.12)], duelBas: [o('triangle', 210, 150, 0.12, 0.12)], garde: [n(2600, 1400, 0.05, 0.05)], glisse: [n(900, 2400, 0.12, 0.09)], pare: [o('square', 980, 700, 0.1, 0.13), n(5200, 1800, 0.12, 0.12)], parfait: [o('square', 1500, 2100, 0.22, 0.13), n(5200, 1800, 0.12, 0.12)], duelTouche: [HIT],
  cor: [PU, o('sawtooth', 60, 130, 1.6, 0.2)], vague: [o('sawtooth', 150, 220, 0.5, 0.13)], melee: [n(1100, 200, 0.07, 0.06)], assaut: [o('sawtooth', 120, 700, 0.45, 0.2)], cartes: [o('sine', 440, 660, 0.3, 0.13)], autel: [o('sawtooth', 120, 80, 0.7, 0.14)], toc: [o('square', 150, 110, 0.09, 0.16), { ...o('square', 150, 110, 0.09, 0.16), delay: 0.22 }], pose: [PU, n(300, 70, 0.25, 0.16)], palais: [o('triangle', 220, 660, 1.1, 0.18)],
  carLoup: car(240, 420, 0.35), carGobelin: car(520, 780, 0.14), carAraignee: car(900, 1300, 0.12), carSpectre: car(420, 300, 0.6, 'sine'), carGolem: car(90, 50, 0.4), carChevalier: car(700, 640, 0.12), carDemon: car(150, 90, 0.4), carDragon: car(130, 60, 0.6),
};
const GROUPES = { 'Menus': 'clic', 'L’or et les progrès': 'piece', 'Le combat': 'lame', 'Les attaques des monstres': 'attSouffle', 'Entrées et cris': 'chef', 'Les ombres': 'choix', 'Portails et surprises': 'portail', 'Duels': 'duelHaut', 'Le siège': 'cor', 'Donjon, guilde, palais': 'cartes' };
const lignes = []; let g = null;
for (const [nom, q] of Object.entries(RECETTES)) { const t = Object.entries(GROUPES).find(([, d]) => d === nom)?.[0]; if (t) lignes.push({ titre: t }); g = AVANT[nom] ?? (nom.startsWith('rugit') ? [RUGIT] : [PU]); lignes.push({ nom, t: q.t, nb: q.nb, avant: g }); }
const refaits = (process.argv[2] ?? '').split(',').filter(Boolean); const vieux = {};
if (refaits.length) { const git = (f) => execFileSync('git', ['show', 'HEAD:games/roi-des-ombres/assets/' + f], { maxBuffer: 1e8 }); const t = JSON.parse(git('sons.json')); const o = git('sons.bin'); for (const k of refaits) { const [de, l] = t[k].v[0]; vieux[k] = o.subarray(de, de + l).toString('base64'); } }
const SCENES = [['combat', 'Un combat ordinaire'], ['gardien', 'Le Dragon du néant'], ['siege', 'Un siège'], ['duel', 'Un duel (perdu exprès)'], ['rapide', 'Vitesse ×3']];
const sons = {}; const table = JSON.parse(fs.readFileSync('games/roi-des-ombres/assets/sons.json'));
for (const [k, q] of Object.entries(table)) sons[k] = q.v.map((x) => x.slice(0, 2));
const scenes = {}; for (const [k] of SCENES) for (const c of ['avant', 'apres']) scenes[`${k}-${c}`] = b64(`${T}parties/${k}-${c}.ogg`);
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Roi des Ombres : les nouveaux sons</title><style>
:root{color-scheme:dark;--fond:#0c0a1e;--carte:#17132f;--trait:#342c5c;--texte:#f1eeff;--doux:#b0a8d0;--or:#ffc65c;--violet:#9a6bff}
*{box-sizing:border-box}body{margin:0;background:var(--fond);color:var(--texte);font:17px/1.45 system-ui,sans-serif}
main{max-width:720px;margin:auto;padding:24px 16px 120px}h1{font-size:28px;line-height:1.15;margin:0 0 8px}h2{font-size:19px;margin:34px 0 8px;color:var(--or)}p{color:var(--doux);margin:0 0 12px}
.l{display:grid;grid-template-columns:1fr auto auto auto;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--trait)}
button{font:600 15px system-ui,sans-serif;min-height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--trait);background:var(--carte);color:var(--doux);cursor:pointer}
button.n{background:#5a34c9;border-color:var(--violet);color:#fff}button:focus-visible{outline:3px solid var(--or);outline-offset:2px}button.joue{border-color:var(--or);box-shadow:0 0 0 2px var(--or)}
button.r{padding:0 10px}button.r[aria-pressed=true]{background:#a3213f;border-color:#ff4d74;color:#fff}
#bas{position:fixed;left:0;right:0;bottom:0;background:#120e27;border-top:1px solid var(--trait);padding:10px 16px calc(10px + env(safe-area-inset-bottom));display:none}#bas div{max-width:720px;margin:auto;display:flex;gap:10px;align-items:center}#bas span{flex:1;min-width:0;overflow-wrap:anywhere;user-select:text;max-height:88px;overflow:auto}
@media(max-width:480px){.l{grid-template-columns:1fr 1fr auto}.l>span{grid-column:1/-1}}
</style></head><body><main><h1>Les nouveaux sons du Roi des Ombres</h1><p>Mets le son, puis compare. « Refaire » note un son qui ne te plaît pas : la liste s’affiche en bas, tu peux la copier.</p>
${refaits.length ? '<h2>Refaits après ton écoute</h2><div id="r"></div>' : ''}<h2>De vrais combats du jeu, 22 secondes</h2><div id="s"></div><div id="l"></div></main><div id="bas"><div><span id="liste"></span><button id="copie">Copier</button></div></div><script>
const REFAITS=${JSON.stringify(refaits)},VIEUX=${JSON.stringify(vieux)},LIGNES=${JSON.stringify(lignes)},SCENES=${JSON.stringify(SCENES)},SONS=${JSON.stringify(sons)},PARTIES=${JSON.stringify(scenes)},BANQUE="${b64('games/roi-des-ombres/assets/sons.bin')}";
const oct=(s)=>Uint8Array.from(atob(s),(c)=>c.charCodeAt(0));let banque,c,enCours=[],bouton,fin;const pret={},tour={};
const ctx=()=>{c??=new AudioContext();if(c.state!=='running')c.resume();return c;};
function stop(){enCours.forEach((s)=>{try{s.stop();}catch{}});enCours=[];clearTimeout(fin);bouton?.classList.remove('joue');bouton=null;}
function marque(b,d){bouton=b;b.classList.add('joue');fin=setTimeout(()=>{b.classList.remove('joue');if(bouton===b)bouton=null;},d*1000);}
let jeton=0;
async function joue(cle,donnees,b,vol){const meme=bouton===b&&cle.includes('-');stop();const j=++jeton;if(meme)return;const a=ctx();pret[cle]??=await a.decodeAudioData(donnees());if(j!==jeton)return;const s=a.createBufferSource(),g=a.createGain();g.gain.value=vol;s.buffer=pret[cle];s.connect(g).connect(a.destination);s.start();enCours.push(s);marque(b,s.buffer.duration);}
let bruit;function ancien(l,b){stop();++jeton;const a=ctx();if(!bruit){bruit=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=bruit.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
const m=a.createGain();m.gain.value=.5;m.connect(a.destination);let max=0;for(const q of l){const t=a.currentTime+.02+(q.delay||0),g=a.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(q.vol,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+q.dur);let s;if(q.noise){s=a.createBufferSource();s.buffer=bruit;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(q.freq,t);f.frequency.exponentialRampToValueAtTime(Math.max(40,q.to),t+q.dur);s.connect(f).connect(g);}else{s=a.createOscillator();s.type=q.type;s.frequency.setValueAtTime(q.freq,t);s.frequency.exponentialRampToValueAtTime(Math.max(20,q.to),t+q.dur);s.connect(g);}g.connect(m);s.start(t);s.stop(t+q.dur+.05);enCours.push(s);max=Math.max(max,q.dur+(q.delay||0));}marque(b,max);}
const el=(t,x,k)=>{const e=document.createElement(t);if(x)e.textContent=x;if(k)e.className=k;return e;};
const B=(x,k,nom,f)=>{const b=el('button',x,k);b.setAttribute('aria-label',x+' : '+nom);b.onclick=()=>f(b);return b;};
for(const [k,t] of SCENES){const l=el('div',null,'l');l.append(el('span',t),B('Avant','',t,(b)=>joue(k+'-avant',()=>oct(PARTIES[k+'-avant']).buffer,b,1)),B('Après','n',t,(b)=>joue(k+'-apres',()=>oct(PARTIES[k+'-apres']).buffer,b,1)));document.getElementById('s').append(l);}
const refus=new Set();
for(const q of [...REFAITS.map((k)=>({...LIGNES.find((x)=>x.nom===k),vieux:VIEUX[k]})),...LIGNES.filter((x)=>!REFAITS.includes(x.nom))]){const L=document.getElementById(q.vieux?'r':'l');if(q.titre){L.append(el('h2',q.titre));continue;}const l=el('div',null,'l');const r=B('Refaire','r',q.t,(b)=>{refus.has(q.t)?refus.delete(q.t):refus.add(q.t);b.setAttribute('aria-pressed',refus.has(q.t));document.getElementById('bas').style.display=refus.size?'block':'none';document.getElementById('liste').textContent='À refaire : '+[...refus].join(' ; ');});r.setAttribute('aria-pressed','false');
l.append(el('span',q.t),B('Avant','',q.t,(b)=>q.vieux?joue(q.nom+'vieux',()=>oct(q.vieux).buffer,b,1):ancien(q.avant,b)),B('Après','n',q.t,(b)=>{const v=tour[q.nom]=((tour[q.nom]??-1)+1)%q.nb;banque??=oct(BANQUE);const [de,n]=SONS[q.nom][v];joue(q.nom+v,()=>banque.slice(de,de+n).buffer,b,1);}),r);L.append(l);}
document.getElementById('copie').onclick=async(e)=>{const t=document.getElementById('liste');try{await navigator.clipboard.writeText(t.textContent);e.target.textContent='Copié';}catch{getSelection().selectAllChildren(t);e.target.textContent='Sélectionné';}setTimeout(()=>{e.target.textContent='Copier';},1500);};
</script></body></html>`;
fs.writeFileSync(T + 'ecoute.html', html);
console.log(`ecoute.html : ${(html.length / 1048576).toFixed(1)} Mo, ${Object.keys(RECETTES).length} sons`);
