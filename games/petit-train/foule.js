// Foule vivante des gares : chaque voyageur suit un chemin sur le graphe quais ↔ escaliers ↔ souterrain ou passerelle ↔ sortie.
// Il arrive de la rue, attend, regarde son téléphone, s'assied, change de quai, monte et descend des trains (le nôtre et les trains croisés).
// Dessin : silhouettes articulées animées dans le shader, 2 InstancedMesh pour tout le monde.
import { THREE } from '@kit/three.js';
import { H_QUAI } from './gares.js';
import { ORDRE } from './quais.js';

function seeded(s) { return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- Silhouette : tubes à anneaux ; os = articulation, part = matière ----------
// os : 0 tronc, 1 cuisse G, 2 jambe G, 3 cuisse D, 4 jambe D, 5 bras G, 6 avant-bras G, 7 bras D, 8 avant-bras D, 9 tête
// part : 0 peau, 1 manteau, 2 pantalon, 3 chaussure, 4 cheveux, 5 bonnet, 6 sac à main, 7 sac à dos, 8 écharpe, 9 valise, 10 téléphone
function silhouette(long, seg) {
  const p = []; const nor = []; const meta = []; const idx = [];
  const tube = (A, os, part, ferme = true) => { // A : [y, cx, cz, rx, rz]
    const b = p.length / 3;
    A.forEach(([y, cx, cz, rx, rz], i) => {
      const q0 = A[Math.max(0, i - 1)]; const q1 = A[Math.min(A.length - 1, i + 1)];
      const pente = (q1[3] - q0[3]) / ((q1[0] - q0[0]) || 1);
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * Math.PI * 2; const c = Math.cos(a); const s = Math.sin(a);
        p.push(cx + c * rx, y, cz + s * rz);
        const n = new THREE.Vector3(c / Math.max(rx, 0.01), -pente / Math.max((rx + rz) / 2, 0.01), s / Math.max(rz, 0.01)).normalize();
        nor.push(n.x, n.y, n.z); meta.push(os, part);
      }
    });
    const monte = A[A.length - 1][0] > A[0][0];
    for (let i = 0; i < A.length - 1; i++) for (let k = 0; k < seg; k++) {
      const a = b + i * seg + k; const c = b + i * seg + ((k + 1) % seg);
      if (monte) idx.push(a, a + seg, c, c, a + seg, c + seg); else idx.push(a, c, a + seg, c, c + seg, a + seg);
    }
    if (ferme) for (const [r, haut] of [[0, !monte], [A.length - 1, monte]]) {
      const [y, cx, cz] = A[r]; const m = p.length / 3;
      p.push(cx, y, cz); nor.push(0, haut ? 1 : -1, 0); meta.push(os, part);
      for (let k = 0; k < seg; k++) { const a = b + r * seg + k; const c = b + r * seg + ((k + 1) % seg); if (haut) idx.push(m, c, a); else idx.push(m, a, c); }
    }
  };
  const bloc = (w, h, d, x, y, z, os, part) => { const g = new THREE.BoxGeometry(w, h, d); const b = p.length / 3; const P = g.attributes.position; const N = g.attributes.normal; for (let i = 0; i < P.count; i++) { p.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); nor.push(N.getX(i), N.getY(i), N.getZ(i)); meta.push(os, part); } for (const i of g.index.array) idx.push(b + i); };
  // jambes (devant = -z)
  for (const [s, c, j] of [[-1, 1, 2], [1, 3, 4]]) {
    const x = s * 0.093;
    tube([[0.94, x, 0.005, 0.06, 0.06], [0.82, x, 0, long ? 0.05 : 0.072, long ? 0.05 : 0.07], [0.74, x, -0.004, long ? 0.052 : 0.08, long ? 0.054 : 0.088], [0.6, x, -0.008, long ? 0.06 : 0.066, long ? 0.062 : 0.072], [0.49, x, -0.008, 0.058, 0.064]], c, 2, false);
    tube([[0.5, x, -0.006, 0.058, 0.063], [0.36, x, 0.012, 0.056, 0.062], [0.2, x, 0.01, 0.047, 0.052], [0.075, x, 0.008, 0.05, 0.056]], j, 2);
    tube([[0, x, -0.035, 0.046, 0.128], [0.045, x, -0.035, 0.047, 0.13], [0.085, x, -0.01, 0.042, 0.085], [0.12, x, 0.008, 0.038, 0.045]], j, 3);
  }
  // manteau : court ou long
  const bas = long ? [[0.56, 0, 0.005, 0.2, 0.155], [0.75, 0, 0.005, 0.185, 0.145]] : [[0.83, 0, 0.005, 0.192, 0.15]];
  const ep = long ? 0.93 : 1;
  tube([...bas, [0.95, 0, 0, 0.18 * ep, 0.138], [1.08, 0, 0, 0.155 * ep, 0.115], [1.24, 0, -0.005, 0.178 * ep, 0.125], [1.35, 0, 0, 0.195 * ep, 0.115], [1.405, 0, 0.004, 0.188 * ep, 0.098], [1.445, 0, 0.006, 0.13 * ep, 0.082], [1.478, 0, 0.005, 0.072, 0.066]], 0, 1);
  tube([[1.45, 0, 0.005, 0.079, 0.075], [1.49, 0, 0.004, 0.08, 0.077], [1.522, 0, 0.004, 0.068, 0.066]], 0, 8); // col ou écharpe
  // bras
  for (const [s, b1, b2] of [[-1, 5, 6], [1, 7, 8]]) {
    const x = s * 0.19 * (long ? 0.95 : 1);
    tube([[1.425, x - s * 0.03, 0, 0.03, 0.045], [1.4, x - s * 0.008, 0, 0.05, 0.06], [1.35, x + s * 0.012, 0, 0.057, 0.064], [1.24, x + s * 0.035, 0, 0.05, 0.056], [1.11, x + s * 0.045, 0, 0.044, 0.048]], b1, 1);
    tube([[1.12, x + s * 0.045, 0, 0.044, 0.048], [0.99, x + s * 0.05, -0.005, 0.04, 0.043], [0.88, x + s * 0.052, -0.012, 0.037, 0.04]], b2, 1);
    tube([[0.89, x + s * 0.052, -0.012, 0.026, 0.03], [0.83, x + s * 0.05, -0.018, 0.024, 0.042], [0.765, x + s * 0.045, -0.02, 0.015, 0.03]], b2, 0);
  }
  // tête : cou, crâne, menton, nez, oreilles, cheveux
  tube([[1.46, 0, 0.008, 0.05, 0.052], [1.55, 0, 0, 0.047, 0.05]], 9, 0, false);
  tube([[1.522, 0, -0.04, 0.02, 0.026], [1.54, 0, -0.032, 0.04, 0.054], [1.565, 0, -0.02, 0.053, 0.07], [1.6, 0, -0.008, 0.063, 0.082], [1.64, 0, 0, 0.069, 0.09], [1.69, 0, 0.004, 0.07, 0.092], [1.735, 0, 0.006, 0.058, 0.076], [1.762, 0, 0.008, 0.03, 0.04]], 9, 0);
  if (seg > 5) { // visage : nez, bouche, yeux, sourcils, oreilles
    tube([[1.602, 0, -0.092, 0.013, 0.014], [1.612, 0, -0.094, 0.013, 0.018], [1.655, 0, -0.09, 0.006, 0.006]], 9, 0);
    bloc(0.036, 0.007, 0.01, 0, 1.578, -0.0895, 9, 12);
    for (const s of [-1, 1]) {
      bloc(0.019, 0.009, 0.01, s * 0.028, 1.651, -0.0825, 9, 13);
      bloc(0.009, 0.01, 0.011, s * 0.028, 1.651, -0.0835, 9, 11);
      bloc(0.03, 0.006, 0.012, s * 0.029, 1.668, -0.082, 9, 4);
      tube([[1.605, s * 0.067, 0.008, 0.005, 0.01], [1.632, s * 0.073, 0.012, 0.007, 0.016], [1.652, s * 0.071, 0.014, 0.004, 0.01]], 9, 0);
    }
    bloc(0.012, 0.4, 0.006, 0, 1.2, -0.131, 0, 14); // fermeture du manteau
  }
  if (long) tube([[1.42, 0, 0.065, 0.075, 0.03], [1.52, 0, 0.05, 0.082, 0.05], [1.62, 0, 0.03, 0.083, 0.076], [1.7, 0, 0.014, 0.081, 0.094], [1.755, 0, 0.01, 0.062, 0.078], [1.785, 0, 0.01, 0.028, 0.036]], 9, 4);
  else tube([[1.555, 0, 0.046, 0.046, 0.034], [1.6, 0, 0.042, 0.066, 0.052], [1.66, 0, 0.028, 0.077, 0.074], [1.715, 0, 0.01, 0.077, 0.094], [1.757, 0, 0.004, 0.06, 0.078], [1.782, 0, 0.006, 0.028, 0.036]], 9, 4);
  tube([[1.672, 0, 0.005, 0.086, 0.104], [1.715, 0, 0.006, 0.086, 0.104], [1.77, 0, 0.01, 0.068, 0.084], [1.812, 0, 0.014, 0.026, 0.032]], 9, 5);
  // accessoires (masqués selon la personne)
  bloc(0.1, 0.26, 0.32, 0.255, 0.86, 0.02, 0, 6); bloc(0.02, 0.5, 0.025, 0.215, 1.2, 0.02, 0, 6);
  tube([[0.98, 0, 0.185, 0.14, 0.075], [1.15, 0, 0.2, 0.15, 0.09], [1.33, 0, 0.18, 0.13, 0.07], [1.42, 0, 0.15, 0.08, 0.04]], 0, 7);
  bloc(0.36, 0.52, 0.22, -0.28, 0.32, 0.3, 0, 9); bloc(0.2, 0.42, 0.02, -0.28, 0.78, 0.22, 0, 9);
  bloc(0.075, 0.15, 0.012, 0.235, 0.79, -0.055, 8, 10);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aMeta', new THREE.Float32BufferAttribute(meta, 2));
  g.setIndex(idx);
  return g;
}

const TETE = /* glsl */`
attribute vec2 aMeta; attribute vec4 aAnim; attribute vec3 aManteau; attribute vec3 aPantalon; attribute vec3 aPeau; attribute vec4 aDivers;
uniform float uT; varying vec3 vTeinte;
vec3 rx(vec3 v, float a){ float c=cos(a), s=sin(a); return vec3(v.x, c*v.y - s*v.z, s*v.y + c*v.z); }
// aAnim : phase de marche, allure 0..1, posture (0 debout, 1 téléphone, 2 assis), accessoires (bits)
void articuler(inout vec3 p, inout vec3 n){
  float os=aMeta.x, part=aMeta.y, ph=aAnim.x, al=aAnim.y;
  float tel=step(.5,aAnim.z)*step(aAnim.z,1.5), assis=step(1.5,aAnim.z);
  float bits=aAnim.w;
  float cache=0.;
  if(part>4.5){ float b=part<5.5?1.:part<6.5?2.:part<7.5?4.:part<8.5?8.:part<9.5?16.:0.; if(part>10.5) cache=0.; else if(part>9.5) cache=1.-tel; else cache=1.-step(.5,mod(floor(bits/b),2.)); if(part>7.5&&part<8.5) cache=0.; }
  if(cache>.5){ p=vec3(0.,1.,0.); return; }
  float cote=(os<2.5||(os>4.5&&os<6.5))?0.:3.14159;
  float a=0.;
  if(os>1.5&&os<2.5||os>3.5&&os<4.5){ float f=ph+cote; float g=al*(.12+.95*pow(max(0.,sin(f+1.0)),1.5)); g=mix(g,1.5,assis); vec3 pv=vec3(p.x,.5,0.); p=pv+rx(p-pv,-g); n=rx(n,-g); }
  if(os>.5&&os<4.5){ a=al*.46*sin(ph+cote)-al*.04; a=mix(a,-1.5,assis); vec3 pv=vec3(p.x,.93,0.); p=pv+rx(p-pv,-a); n=rx(n,-a); }
  if(os>4.5&&os<8.5){
    float d=step(6.5,os);
    if(os>5.5&&os<6.5||os>7.5){ float g=-(.16+al*.28); g=mix(g,-1.95,tel*d); g=mix(g,-1.1,assis); vec3 pv=vec3(p.x,1.115,0.); p=pv+rx(p-pv,-g); n=rx(n,-g); }
    a=al*.42*sin(ph+3.14159+cote)+.03*sin(uT*1.1+ph); a=mix(a,-.42,tel*d); a=mix(a,-.35,assis); vec3 pv=vec3(p.x,1.39,0.); p=pv+rx(p-pv,-a); n=rx(n,-a);
  }
  if(os>8.5){ a=mix(.02*sin(uT*.6+ph*3.),.42,tel); a=mix(a,.12,assis*(1.-tel)); float y=(1.-tel)*(1.-al*.7)*.55*sin(uT*.23+ph*5.)*smoothstep(.2,.9,sin(uT*.11+ph*2.)); vec3 pv=vec3(0.,1.5,0.); p=pv+rx(p-pv,-a); n=rx(n,-a); float c=cos(y),s=sin(y); p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z); }
  if(os<.5&&part<1.5&&p.y<.9){ // pan du manteau : suit les jambes
    float k=(.95-p.y)/.4; p.z+=al*k*.09*sin(ph)*sign(p.x+.0001)*-1.; if(assis>.5){ p.z-=k*.34; p.y+=k*.3; } }
  p.y+=al*.022*cos(ph*2.)-assis*.44; p.x+=al*.012*sin(ph)+(1.-al)*(1.-assis)*.012*sin(uT*.35+ph*4.)*p.y;
  vTeinte = part<.5?aPeau : part<1.5?aManteau : part<2.5?aPantalon : part<3.5?vec3(.035,.03,.03) : part<4.5?vec3(aDivers.x,aDivers.x*.68,aDivers.x*.42) : part<5.5?aPantalon.zyx*.8+.02 : part<7.5?vec3(aDivers.y,aDivers.y*.6,aDivers.y*.4) : part<8.5?mix(aManteau*.8,aDivers.z>.5?vec3(.4,.05,.06):vec3(.55,.5,.42),1.)*step(.5,mod(floor(bits/8.),2.))+aManteau*.75*(1.-step(.5,mod(floor(bits/8.),2.))) : part<9.5?vec3(.05,.07,.11) : part<11.5?vec3(.02,.025,.03) : part<12.5?aPeau*vec3(.72,.45,.42) : part<13.5?vec3(.62,.6,.57) : aManteau*.35;
}
`;

const MANTEAUX = ['#1d2430', '#2c3746', '#15161a', '#3a3d40', '#5b4632', '#6b2a2a', '#2f4232', '#8c7a5f', '#a58f6c', '#27425f', '#4a2f45', '#777c80', '#b23a2e', '#c69a3a', '#31566e', '#d8d2c4', '#1a1b20', '#3c2f2a'];
const PANTALONS = ['#1b1f2b', '#26324a', '#33415c', '#15161a', '#2e2c2a', '#4a4036', '#5c5f63', '#3b4d6b'];
const PEAUX = ['#e3b79b', '#d9a686', '#eac3a8', '#c58e6a', '#a06a48', '#7a4c33', '#5a3826', '#dcae90'];

export function createFoule({ scene, track, line, gares, decor, rames, low = false }) {
  const MAX = low ? 80 : 220;
  const rnd = seeded(4242);
  const entre = (a, b) => a + rnd() * (b - a);
  const F = {};
  const bords = gares.bords;
  const uT = { value: 0 };
  const PTS = 16;
  const gens = Array.from({ length: MAX }, () => ({ etat: 0, u: 0, l: 0, y: 0, cap: 0, phase: 0, allure: 0, posture: 0, vite: 1.3, n: 0, k: 0, ch: new Float32Array(PTS * 4), suite: 0, quai: -1, bord: 0, t: 0, h: 1, acc: 0, arrive: 0, banc: -1, genre: 0, rang: 0 }));
  // etat : 0 libre, 1 marche, 2 attente ; suite (à l'arrivée) : 0 attendre, 1 disparaître (rue, train)

  // ---------- Dessin : [détaillé près, léger loin] x [veste, manteau long] ----------
  const couleur = new THREE.Color();
  const teinte = (h, k = 1) => { couleur.set(h); return [couleur.r * k, couleur.g * k, couleur.b * k]; };
  for (const [i, g] of gens.entries()) {
    const long = i % 2;
    const age = rnd();
    g.genre = long;
    g.manteau = teinte(MANTEAUX[Math.floor(rnd() * MANTEAUX.length)], entre(0.8, 1.25));
    g.pantalon = teinte(PANTALONS[Math.floor(rnd() * PANTALONS.length)], entre(0.8, 1.2));
    g.peau = teinte(PEAUX[Math.floor(rnd() * PEAUX.length)]);
    g.divers = [age > 0.82 ? entre(0.4, 0.62) : entre(0.02, 0.2), entre(0.03, 0.2), rnd(), 0];
    g.rang = rnd() * 9;
    g.h = rnd() < 0.08 ? entre(0.66, 0.82) : long ? entre(0.9, 0.99) : entre(0.96, 1.07);
    g.vite = age > 0.82 ? entre(0.85, 1.1) : entre(1.2, 1.65);
    g.acc = (rnd() < 0.35 ? 1 : 0) + (rnd() < (long ? 0.5 : 0.12) ? 2 : 0) + (rnd() < 0.28 ? 4 : 0) + (rnd() < 0.5 ? 8 : 0) + (rnd() < 0.12 ? 16 : 0);
    if (g.acc & 4) g.acc &= ~2;
  }
  const brancher = (m, ombre) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = uT;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TETE)
        .replace('#include <begin_vertex>', ombre ? 'vec3 transformed = position; vec3 nB = vec3(0.,1.,0.); articuler(transformed, nB);' : 'vec3 transformed = pA;');
      if (!ombre) {
        s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 pA = position; vec3 objectNormal = normal; articuler(pA, objectNormal);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTeinte;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vTeinte;');
      }
    };
    m.customProgramCacheKey = () => 'foule' + (ombre ? 'o' : 'c');
    return m;
  };
  const matGens = brancher(new THREE.MeshStandardMaterial({ roughness: 0.85 }), false);
  const matOmbre = brancher(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), true);
  const PRES = low ? 10 : 28; // places du niveau détaillé, par silhouette
  const mailles = [0, 1].map((loin) => [0, 1].map((long) => {
    const geo = silhouette(long, loin ? 4 : low ? 6 : 8);
    const n = loin ? MAX >> 1 : PRES;
    const att = (nom, t) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * t), t); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(nom, a); return a; };
    const A = { anim: att('aAnim', 4), manteau: att('aManteau', 3), pantalon: att('aPantalon', 3), peau: att('aPeau', 3), divers: att('aDivers', 4) };
    const im = new THREE.InstancedMesh(geo, matGens, n);
    im.customDepthMaterial = matOmbre;
    im.renderOrder = ORDRE.gens; // après les fosses d'escalier, avant leur couvercle
    im.frustumCulled = false;
    im.castShadow = !low && !loin;
    im.receiveShadow = true;
    im.count = 0;
    scene.add(im);
    return { im, A, n };
  }));

  // ---------- Chemins ----------
  const ajoute = (g, u, l, y, vite = 1) => { if (g.n >= PTS) return; const i = g.n * 4; g.ch[i] = u; g.ch[i + 1] = l; g.ch[i + 2] = y; g.ch[i + 3] = vite; g.n++; };
  let R = null; // réseau de la gare active
  let gare = -1;
  let cibles = [];
  let flux = 2;
  let places = []; // bancs
  const couloirY = () => (R.type === 'passerelle' ? H_QUAI + 6.75 : H_QUAI - 3.9);
  const quaiEn = (i, u) => { const q = R.quais[i].q; const P = q.pts; const v = Math.min(P[P.length - 1][0] - 0.5, Math.max(P[0][0] + 0.5, u)); return [v, ...bords(q, v)]; };
  // couloir de marche le long du quai, côté b (-1 gauche, 1 droite), à l'écart des escaliers et des poteaux
  const couloir = (i, u, b, ecart = 1.65) => { const [, a, c] = quaiEn(i, u); return b < 0 ? Math.min(a + ecart, (a + c) / 2 - 0.3) : Math.max(c - ecart, (a + c) / 2 + 0.3); };
  function volee(i, u) { let m = null; let d = 1e9; for (const v of R.quais[i].volees) { const e = Math.abs(v.u - u) + rnd() * 14; if (e < d) { d = e; m = v; } } return m; }

  // du quai i, position actuelle, jusqu'au couloir (haut ou bas)
  function versCouloir(g, i, v) {
    const cote = Math.sign(g.l - v.l) || 1;
    const u1 = v.u - v.dir * entre(1.4, 2.4);
    const dx = entre(-0.45, 0.45);
    const dehors = (g.u - v.u) * v.dir > 0; // de l'autre côté de la trémie : on la longe
    if (dehors || Math.abs(g.u - u1) > 6) { ajoute(g, g.u + Math.sign(u1 - g.u) * 1.2, couloir(i, g.u, cote), H_QUAI); ajoute(g, u1, couloir(i, u1, cote), H_QUAI); }
    ajoute(g, u1, v.l + dx, H_QUAI);
    ajoute(g, v.u, v.l + dx, H_QUAI);
    ajoute(g, v.ua, v.l + dx, couloirY(), v.meca ? 0.42 : 0.6);
  }
  function duCouloir(g, v) {
    const dx = entre(-0.45, 0.45);
    ajoute(g, v.ua, v.l + dx, couloirY());
    ajoute(g, v.u, v.l + dx, H_QUAI, v.meca ? 0.42 : 0.6);
    ajoute(g, v.u - v.dir * entre(1.2, 2.2), v.l + dx, H_QUAI);
  }
  // la façade donne-t-elle sur ce quai ? (le quai s'élargit jusqu'à elle)
  const devantFacade = (i) => { const f = R.facade; if (!f || Math.abs(f.lat) >= 22) return false; const q = R.quais[i].q; const c = (f.u0 + f.u1) / 2; return !q.bords[f.s > 0 ? 1 : 0] && c > q.pts[0][0] + 10 && c < q.pts[q.pts.length - 1][0] - 10; };
  function place(g, i, b, u) { // arrivée à une place d'attente
    const l = couloir(i, u, b, entre(1.35, 2.5));
    ajoute(g, u, l, H_QUAI);
    g.quai = i; g.bord = b; g.suite = 0;
  }
  const sortieAxe = () => { const c = R.sortie.length ? R.sortie[Math.floor(rnd() * R.sortie.length)] : null; const l = c ? c.l : rnd() < 0.5 && R.facade ? R.facade.lat : R.axe.l1 + 6; return [R.axe.u, l]; };

  function depart(g, u, l, y) { g.u = u; g.l = l; g.y = y; g.n = 0; g.k = 0; g.etat = 1; g.posture = 0; g.allure = 1; if (g.banc >= 0) { if (places[g.banc]) places[g.banc].pris = false; g.banc = -1; } ajoute(g, u, l, y); g.k = 1; }
  function libreG() { for (const g of gens) if (!g.etat) return g; return null; }
  const compte = (i) => { let n = 0; for (const g of gens) if (g.etat && g.quai === i && !g.suite) n++; return n; };

  // place d'attente au hasard sur le quai i
  function coin(i) {
    const c = cibles[i];
    const q = R.quais[i].q;
    const b = q.bords[0] && q.bords[1] ? (c.notre && rnd() < 0.65 ? c.notre : rnd() < 0.5 ? -1 : 1) : q.bords[0] ? -1 : 1;
    let u = entre(c.u0, c.u1);
    if (rnd() < 0.35) u = Math.round(u / 9) * 9 + entre(-1, 1); // petits groupes
    return [b, Math.max(q.pts[0][0] + 2, Math.min(q.pts[q.pts.length - 1][0] - 2, u))];
  }
  // quai du bâtiment relié au souterrain : on passe par le hall, puis par l'escalier du premier quai
  const hall = () => { if (!R.axe || R.type === 'passerelle') return -1; return R.quais.findIndex((x, j) => x.volees.length && devantFacade(j)); };
  const porteHall = () => (R.facade.u0 + R.facade.u1) / 2 + entre(-1, 1) * Math.min(14, (R.facade.u1 - R.facade.u0) / 2 - 6);
  function entrer(i) { // de la rue jusqu'au quai
    const g = libreG();
    if (!g) return null;
    const [b, u] = coin(i);
    const h = hall();
    if (h >= 0 && h !== i && R.quais[i].volees.length && rnd() < 0.8) {
      const c = porteHall(); const l = couloir(h, c, R.facade.s, 2.2);
      const w = volee(h, c);
      const v = volee(i, u);
      depart(g, c, R.facade.lat, H_QUAI);
      ajoute(g, c, l, H_QUAI);
      g.u = c; g.l = l; versCouloir(g, h, w); g.u = c; g.l = R.facade.lat;
      ajoute(g, R.axe.u, w.la, couloirY()); ajoute(g, R.axe.u, v.la, couloirY());
      duCouloir(g, v);
      ajoute(g, v.u - v.dir * 2.6, couloir(i, v.u, b), H_QUAI);
      place(g, i, b, u);
      return g;
    }
    if (h === i && rnd() < 0.8) { // quai du bâtiment : simplement la porte
      const c = porteHall();
      depart(g, c, R.facade.lat, H_QUAI);
      ajoute(g, c + entre(-1, 1), couloir(i, c, b), H_QUAI);
      place(g, i, b, u);
      return g;
    }
    if (R.axe && R.quais[i].volees.length) {
      const v = volee(i, u);
      const [su, sl] = sortieAxe();
      depart(g, su, sl, couloirY());
      ajoute(g, R.axe.u, v.la, couloirY());
      duCouloir(g, v);
      ajoute(g, v.u - v.dir * 2.6, couloir(i, v.u, b), H_QUAI);
    } else if (devantFacade(i)) {
      const c = (R.facade.u0 + R.facade.u1) / 2 + entre(-6, 6);
      depart(g, c, R.facade.lat, H_QUAI);
      ajoute(g, c + entre(-1, 1), couloir(i, c, b), H_QUAI);
    } else { const P = R.quais[i].q.pts; const [e, a, c] = quaiEn(i, rnd() < 0.5 ? P[0][0] : P[P.length - 1][0]); depart(g, e, (a + c) / 2, H_QUAI); }
    ajoute(g, u + Math.sign(g.ch[(g.n - 1) * 4] - u) * 2, couloir(i, u, b), H_QUAI);
    place(g, i, b, u);
    return g;
  }
  function partir(g, vers = -1) { // quitte le quai : sortie (-1) ou autre quai
    const i = g.quai;
    depart(g, g.u, g.l, g.y);
    const vol = R.quais[i].volees;
    if (vers < 0 && hall() === i && rnd() < 0.8) {
      const c = porteHall();
      ajoute(g, c, couloir(i, c, -R.facade.s, 2), H_QUAI);
      ajoute(g, c, R.facade.lat, H_QUAI);
    } else if (R.axe && vol.length) {
      const v = volee(i, g.u);
      versCouloir(g, i, v);
      ajoute(g, R.axe.u, v.la, couloirY());
      if (vers >= 0 && R.quais[vers].volees.length) {
        const [b, u] = coin(vers);
        const w = volee(vers, u);
        ajoute(g, R.axe.u, w.la, couloirY());
        duCouloir(g, w);
        ajoute(g, w.u - w.dir * 2.6, couloir(vers, w.u, b), H_QUAI);
        place(g, vers, b, u);
        return;
      }
      const h = hall();
      if (h >= 0 && h !== i && rnd() < 0.8) { // sortie par l'escalier du premier quai, puis le hall
        const w = volee(h, g.u); const c = porteHall();
        ajoute(g, R.axe.u, w.la, couloirY());
        duCouloir(g, w);
        ajoute(g, c, couloir(h, c, R.facade.s, 2.2), H_QUAI);
        ajoute(g, c, R.facade.lat, H_QUAI);
      } else { const [su, sl] = sortieAxe(); ajoute(g, su, sl, couloirY()); }
    } else if (devantFacade(i)) {
      const c = (R.facade.u0 + R.facade.u1) / 2 + entre(-8, 8);
      ajoute(g, c, couloir(i, c, -R.facade.s, 2), H_QUAI);
      ajoute(g, c + 1, R.facade.lat, H_QUAI);
    } else {
      const P = R.quais[i].q.pts;
      const bout = rnd() < 0.5 ? P[0][0] : P[P.length - 1][0];
      const [e, a, c] = quaiEn(i, bout);
      ajoute(g, e, (a + c) / 2, H_QUAI);
    }
    g.suite = 1; g.quai = i;
  }

  function activer(k, arret) {
    for (const g of gens) { g.etat = 0; g.banc = -1; }
    gare = k;
    R = k >= 0 ? gares.reseau[k] : null;
    if (!R) return;
    const st = line.stations[k];
    const grande = R.quais.length > 2;
    places = R.bancs ? R.bancs.map((b) => ({ ...b, pris: false })) : [];
    cibles = R.quais.map(({ q, volees }) => {
      const notre = q === line.quais[st.quaiId];
      const c = volees.length ? volees.reduce((s, v) => s + v.u, 0) / volees.length : (q.pts[0][0] + q.pts[q.pts.length - 1][0]) / 2;
      const dessus = notre && arret;
      return { notre: notre ? ((st.side || 1) > 0 ? -1 : 1) : 0, n: Math.round((grande ? (dessus ? 32 : volees.length ? 30 : 8) : dessus ? 12 : 7) * (low ? 0.45 : 1)), u0: dessus ? Math.min(c - 20, st.u - 85) : c - (grande ? 75 : 45), u1: dessus ? st.u - 3 : c + (grande ? 75 : 45) };
    });
    // la gare vit déjà quand on arrive : gens en place, d'autres en route
    cibles.forEach((c, i) => { for (let n = 0; n < c.n; n++) { const g = entrer(i); if (!g) return; if (n % 4) { const d = (g.n - 1) * 4; g.k = g.n; g.u = g.ch[d]; g.l = g.ch[d + 1]; g.y = g.ch[d + 2]; arrivee(g); g.t *= rnd(); } else { avancer(g, entre(5, 70)); } } });
  }
  function arrivee(g) {
    if (g.suite) { g.etat = 0; return; }
    g.etat = 2; g.allure = 0; g.t = entre(8, 50);
    g.posture = rnd() < 0.4 ? 1 : 0;
    g.cap = (g.bord < 0 ? Math.PI / 2 : -Math.PI / 2) + entre(-0.7, 0.7); // face à la voie
    g.capV = g.cap;
    if (rnd() < 0.3) for (let i = 0; i < places.length; i++) { const p = places[i]; if (!p.pris && p.quai === g.quai && Math.abs(p.u - g.u) < 25) { p.pris = true; g.banc = i; g.u = p.u; g.l = p.l; g.cap = g.capV = p.cap; g.posture = 2; g.t = entre(40, 120); break; } }
  }
  function avancer(g, d) { // d : distance à parcourir (m)
    while (d > 0 && g.k < g.n) {
      const i = g.k * 4;
      const du = g.ch[i] - g.u; const dl = g.ch[i + 1] - g.l; const dy = g.ch[i + 2] - g.y;
      const L = Math.hypot(du, dl);
      const v = g.ch[i + 3];
      const pas = d * v;
      if (Math.abs(du) + Math.abs(dl) > 0.02) g.capV = -Math.atan2(dl, du);
      if (L <= pas) { g.u = g.ch[i]; g.l = g.ch[i + 1]; g.y = g.ch[i + 2]; g.k++; d -= L / v + 1e-3; } else { const t = pas / L; g.u += du * t; g.l += dl * t; g.y += dy * t; g.vK = v; return; }
    }
    if (g.k >= g.n) arrivee(g);
  }

  // ---------- Trains : montée et descente ----------
  // porte la plus proche d'un train (tête en ut, n voitures vers u croissant si s = 1, décroissant si s = -1)
  const surQuai = (q, x) => x > q.pts[0][0] + 1 && x < q.pts[q.pts.length - 1][0] - 1;
  const porte = (ut, n, s, u, q) => { let m = 0; let d = 1e9; for (let c = 0; c < n; c++) for (const p of [6.2, 20.2]) { const x = ut + s * (c * 26.4 + p); if (surQuai(q, x) && Math.abs(x - u) < d) { d = Math.abs(x - u); m = x; } } return m; };
  const quais = { notre: { actif: false, t: 0, desc: 0 }, croise: { actif: false, t: 0, desc: 0 } };
  function echange(dt, E, i, b, voie, ut, n, s, combien) {
    if (!E.actif) { E.actif = true; E.t = 0.6; E.desc = Math.round(combien * (low ? 0.5 : 1)); }
    E.t -= dt;
    if (E.t > 0) return;
    E.t = entre(0.18, 0.5);
    const q = R.quais[i].q;
    if (E.desc > 0) { // un voyageur descend
      E.desc--;
      const x = ut + s * (Math.floor(rnd() * n) * 26.4 + (rnd() < 0.5 ? 6.2 : 20.2));
      const g = surQuai(q, x) ? libreG() : null; // une porte hors du quai reste fermée
      if (g) {
        g.quai = i;
        depart(g, x, voie + b * -1 * 0.9, H_QUAI);
        g.u = x; g.l = couloir(i, x, b, 0.1); g.ch[0] = g.u; g.ch[1] = g.l;
        g.l = couloir(i, x, b, 0.15);
        const autre = rnd() < 0.45 ? Math.floor(rnd() * R.quais.length) : -1;
        g.n = 0; g.k = 0;
        partir(g, autre !== i ? autre : -1);
      }
      return;
    }
    let best = null; let bd = 1e9; // un voyageur monte
    for (const g of gens) if (g.etat === 2 && g.quai === i && g.bord === b) { const d = Math.abs(porte(ut, n, s, g.u, q) - g.u); if (d < bd && d < 40) { bd = d; best = g; } }
    if (best) {
      const g = best; const x = porte(ut, n, s, g.u, q);
      depart(g, g.u, g.l, g.y);
      ajoute(g, x, couloir(i, x, b, 1.1), H_QUAI);
      ajoute(g, x, couloir(i, x, b, -0.55), H_QUAI);
      g.suite = 1;
    }
  }

  function update(dt, camU, jeu) {
    uT.value = (uT.value + dt) % 3600;
    // gare active : celle qu'on approche ou qu'on traverse
    let k = -1;
    for (const s of gares.groupes) if (camU > s.u0 - 900 && camU < s.u1 + 80) { k = s.i; break; }
    if (k !== gare) activer(k, k >= 0 && jeu.dessert(line.stations[k].name));
    rames.update(gare);
    if (!R) return;
    const st = line.stations[gare];
    // trains à quai
    const iN = R.quais.findIndex((x) => x.q === line.quais[st.quaiId]);
    if (jeu.portes && iN >= 0 && Math.abs(jeu.u - st.u) < 60) echange(dt, quais.notre, iN, (st.side || 1) > 0 ? -1 : 1, 0, jeu.u, jeu.voitures, -1, 22);
    else quais.notre.actif = false;
    const T = decor.traffic;
    if (T.active && T.portes) {
      const v2 = track.lat2(T.u + 20);
      let i = -1; let b = 0;
      R.quais.forEach((x, j) => { const e = bords(x.q, T.u + 20); if (!e) return; if (Math.abs(e[0] - v2) < 2.4) { i = j; b = -1; } else if (Math.abs(e[1] - v2) < 2.4) { i = j; b = 1; } });
      if (i >= 0) echange(dt, quais.croise, i, b, v2, T.u, T.cars, 1, 18);
    } else quais.croise.actif = false;
    for (const t of rames.liste) if (t.gare === gare) { // trains à quai : descente et montée par vagues
      const E = (t.E ||= { actif: false, t: entre(2, 30), desc: 0, duree: 0 });
      E.duree -= dt;
      if (E.duree < 0) { E.actif = !E.actif; E.duree = E.actif ? 24 : entre(25, 60); if (E.actif) { E.t = 0.5; E.desc = low ? 5 : 11; } }
      if (E.actif) echange(dt, E, t.quai, t.bord, t.lat(t.u + 20), t.u, t.n, 1, 0);
    }
    // arrivées, départs, changements de quai
    flux -= dt;
    if (flux <= 0) {
      const grande = R.quais.length > 2;
      flux = grande ? entre(0.3, 1.1) : entre(4, 9);
      const i = Math.floor(rnd() * R.quais.length);
      if (compte(i) < cibles[i].n * 1.15) entrer(i);
    }
    for (const g of gens) {
      if (!g.etat) continue;
      if (g.etat === 1) {
        const lent = g.k < g.n ? g.ch[g.k * 4 + 3] : 1;
        g.allure += ((lent === 0.42 ? 0 : Math.min(1, g.vite / 1.35)) - g.allure) * Math.min(1, dt * 8); // immobile sur l'escalier mécanique
        g.phase += dt * g.vite * (lent < 1 ? 3.4 : 4.4);
        avancer(g, g.vite * dt);
        if (g.etat === 1) { let d = g.capV - g.cap; d = Math.atan2(Math.sin(d), Math.cos(d)); g.cap += d * Math.min(1, dt * 7); }
      } else {
        g.t -= dt;
        if (g.t <= 0) {
          const r = rnd();
          if (g.posture === 2) { g.t = entre(20, 60); } else if (r < 0.28 && R.quais.length > 1 && R.axe) { // change de quai
            let j = Math.floor(rnd() * R.quais.length);
            if (j === g.quai) j = (j + 1) % R.quais.length;
            partir(g, j);
          } else if (r < 0.45) { // fait quelques pas
            const u = g.u + entre(-9, 9); const b = g.bord; const i = g.quai;
            depart(g, g.u, g.l, g.y); place(g, i, b, quaiEn(i, u)[0]);
          } else { g.posture = g.posture === 1 ? 0 : 1; g.t = entre(10, 40); }
        }
      }
    }
  }

  // ---------- Rendu ----------
  const m4 = new THREE.Matrix4(); const q4 = new THREE.Quaternion(); const p3 = new THREE.Vector3(); const s3 = new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0);
  const fosseProche = (g) => R.type === 'passerelle' || R.quais.some((x) => x.volees.some((v) => Math.abs(g.l - v.l) < 6 && (g.u - v.u) * v.dir > -1 && (g.u - v.ua) * v.dir < 2.5));
  function render(camU = 0) {
    for (const m of mailles) for (const { im } of m) im.count = 0;
    for (const g of gens) {
      if (!g.etat || (g.y < H_QUAI - 0.3 && !fosseProche(g))) continue; // au fond du couloir : invisible
      const d = g.u - camU;
      if (d < -60 || d > 330) continue;
      let m = mailles[d < 45 && d > -25 ? 0 : 1][g.genre];
      if (m.im.count >= m.n) m = mailles[1][g.genre];
      const { im, A } = m;
      if (im.count >= m.n) continue;
      const i = im.count++;
      track.frame(g.u, F);
      im.setMatrixAt(i, m4.compose(p3.set(F.x + F.rx * g.l, g.y, F.z + F.rz * g.l), q4.setFromAxisAngle(UP, F.yaw + g.cap), s3.set(g.h, g.h, g.h)));
      A.anim.setXYZW(i, g.phase + g.rang, g.allure, g.etat === 1 ? 0 : g.posture, g.acc);
      A.manteau.setXYZ(i, g.manteau[0], g.manteau[1], g.manteau[2]);
      A.pantalon.setXYZ(i, g.pantalon[0], g.pantalon[1], g.pantalon[2]);
      A.peau.setXYZ(i, g.peau[0], g.peau[1], g.peau[2]);
      A.divers.setXYZW(i, g.divers[0], g.divers[1], g.divers[2], 0);
    }
    for (const n of mailles) for (const { im, A } of n) { im.visible = im.count > 0; if (im.visible) { im.instanceMatrix.needsUpdate = true; A.anim.needsUpdate = A.manteau.needsUpdate = A.pantalon.needsUpdate = A.peau.needsUpdate = A.divers.needsUpdate = true; } }
  }
  // animation de la gare autour de la cabine (0..1), pour le son
  function presence(camU) {
    if (!R) return 0;
    let n = 0;
    for (const g of gens) if (g.etat && g.y > 0.5 && Math.abs(g.u - camU - 10) < 45) n++;
    return Math.min(1, n / 40);
  }
  return { update, render, presence, gens, etat: () => { const e = { gare: R ? R.nom : null, marche: 0, attente: 0, assis: 0, dessous: 0 }; for (const g of gens) { if (g.etat === 1) e.marche++; if (g.etat === 2) e.attente++; if (g.etat && g.posture === 2) e.assis++; if (g.etat && Math.abs(g.y - H_QUAI) > 0.5) e.dessous++; } return e; } };
}
