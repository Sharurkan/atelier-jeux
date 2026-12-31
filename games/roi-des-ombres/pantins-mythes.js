// Les dieux mythiques : une vraie illustration qu'une petite carte de zones fait vivre. Tout se passe dans la carte graphique :
// une image par dieu en mémoire. Un dieu qui a un film (planche d'images tirée d'une vidéo, outils/mythes/planche-film.mjs) bouge pour de vrai : on montre ses images au lieu de plier l'illustration. Sans WebGL, l'image reste fixe.
import { halo } from './trait.js';

const URLS = import.meta.glob('./assets/mythes/*.webp', { eager: true, query: '?url', import: 'default' });
const lisse = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };
/** Valeur d'une suite d'étapes [moment, valeur] au moment u, sans à-coup. */
const etapes = (u, L) => { if (u <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (u < L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * lisse((u - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); return L[L.length - 1][1]; };

// bras : boîte [x, y, l, h] du bras armé, il tourne d'un bloc autour de os[6] ; bras2 : l'autre bras, autour de os[5].
// vagues : force des ondes [cheveux, tissu] ; pointe : bout de l'arme.
// k : échelle ; pied : point posé au sol ; os : pour chacune des 9 zones, pivot [x, y] ; ondes : zones 4 et 5 qui ondulent (cheveux, tissu).
// bouge(t, u) remplit A : pour chaque zone [angle, glisse en x, glisse en y] ; u : moment du coup (0 : les dégâts tombent), ou null.
const A = new Float32Array(27);
const met = (n, a, x = 0, y = 0) => { A[n * 3] = a; A[n * 3 + 1] = x; A[n * 3 + 2] = y; };
/** Élan (−1), un temps suspendu, le coup d'un seul trait (1), puis un retour qui dépasse un peu : le même rythme pour tous. */
const ELAN = [[-1, 0], [-0.42, -1], [-0.2, -1.1], [0.02, 1.08], [0.14, 0.9], [0.36, 0.92], [0.62, 0.2], [0.78, -0.14], [0.92, 0]];
const frappe = (u) => (u === null ? 0 : etapes(u, ELAN));
/** Au repos, un geste lent toutes les sept secondes : chacun le sien, à son heure. */
const geste = (t, u, d) => { if (u !== null) return 0; const q = ((t + d) / 7) % 1; return lisse((q - 0.55) / 0.12) * (1 - lisse((q - 0.76) / 0.16)); };
// Le corps entier : C = [courbure du dos vers l'avant, tassement, torsion du buste, déhanché], en pixels de l'image (tassement : part de la hauteur).
// L = retard des cheveux et du tissu ; parti : le serpent a quitté le dos de son maître.
const C = new Float32Array(4), L = new Float32Array(2);
let parti = 0;
const LANCE = [[-1, 0], [-0.4, -0.55], [-0.12, -0.5], [0.06, 1], [0.24, 0.75], [0.45, -0.6], [0.68, 0.25], [0.92, 0]];
function plie(t, f, m, k) {
  const z = Math.max(0, f), h = Math.max(0, -f);
  C[0] = (12 * Math.sin(t * 1.1) - 46 * h + 78 * z) * k + 60 * m;
  C[1] = 0.012 * Math.sin(t * 1.9 + 0.8);
  C[2] = (9 * Math.sin(t * 0.8) - 30 * h + 38 * z) * k;
  C[3] = (9 * Math.sin(t * 1.1 + 1.2) + 20 * h - 24 * z) * k + 10 * m * Math.sin(t * 6);
}
/** Où va un point du corps quand il se plie : la même formule que dans la carte graphique. */
const D = [0, 0];
function corps(d, x, y) {
  const fy = d.pied[1], H = fy - d.os[15] + 60, h = Math.max(0, Math.min(1.2, (fy - y) / H)), r = (x - d.os[16]) / 150;
  D[0] = -C[0] * h * h + C[3] * Math.sin(3.1416 * Math.min(h, 1)) - C[2] * lisse((h - 0.35) / 0.35) * Math.exp(-r * r); D[1] = C[1] * (fy - y); return D;
}
// film : la planche de 25 images (5 x 5) ; les 8 premières : la garde, en aller-retour ; puis l'attaque. cadre : où tombe une case dans l'image de 1024 ; coup : [moment du coup, numéro d'image] ; bouts : où est la pointe de l'arme (ou la tête du serpent) à chaque image de l'attaque.
const CASES = 5, GARDE = 8, CADENCE = 8;
export const DIEUX = {
  seraphin: {
    image: 'air', k: 0.29, pied: [500, 1034], yeux: [[455, 217, 5], [481, 211, 6]], oeil: '#ffe486', pointe: [36, 890], bras: [0, 400, 512, 512], vagues: [1.50, 1.60],
    film: { cadre: [-230, -390, 1560, 1440.6], coup: [[-1, 8], [-0.35, 14], [-0.12, 16], [0, 18], [0.12, 20], [0.4, 20.9], [1, 24.9]],
      bouts: [[-22, 806], [-126, 592], [-114, 205], [157, -90], [625, -113], [723, -43], [764, -142], [348, -188], [70, 49], [1, 113], [-103, 217], [-172, 315], [-184, 390], [-184, 488], [-172, 563], [-74, 737], [-10, 823]] },
    os: [430, 290, 420, 360, 612, 300, 620, 350, 520, 220, 520, 560, 397, 428, 492, 268, 480, 480],
    bouge(t, u, m) { // il bat des ailes, se cambre, puis fend l'air de sa lance
      const w = m ? 5.2 : 2.3, b = Math.sin(t * w), c = Math.sin(t * w - 0.7), s = Math.sin(t * w - 0.35), f = frappe(u), g = geste(t, u, 0);
      const leve = (u === null ? 0 : etapes(u, [[-1, 0], [-0.35, 1.25], [-0.15, 1.3], [0.04, -1], [0.3, -0.6], [0.6, 0.3], [0.92, 0]])) + 0.8 * g;
      met(0, 0.1 * b + 0.2 * leve); met(1, 0.13 * c + 0.24 * leve); met(2, -0.1 * b - 0.2 * leve); met(3, -0.08 * c - 0.15 * leve);
      met(7, 0.035 * Math.sin(t * 1.1) - 0.05 * f - 0.04 * g); met(8, -0.015 * b - 0.05 * f, 0, -4 * b);
      met(6, 0.05 * s + (f > 0 ? 0.42 : 0.3) * f - 0.12 * g, f > 0 ? -16 * f : 6 * f, 0);
      plie(t, f, m, 1); C[0] += 26 * f - 14 * g; C[1] -= 0.02 * leve;
      return 11 * b + 10 * leve;
    },
  },
  sylve: {
    image: 'terre', k: 0.27, pied: [400, 985], yeux: [[366, 211, 5], [393, 203, 6]], oeil: '#7dffa0', pointe: [175, 180], bras: [80, 0, 256, 1024], vagues: [1.13, 0.56],
    film: { cadre: [-152.3, -251.2, 1237.4, 1264.6], coup: [[-1, 8], [-0.45, 12], [-0.2, 13.5], [-0.08, 15], [0, 17.5], [0.12, 19], [0.4, 20], [1, 24.9]],
      bouts: [[128, 167], [167, 28], [296, -106], [465, -136], [639, -42], [654, -2], [515, -81], [277, -71], [128, 53], [-6, 594], [58, 777], [98, 847], [83, 832], [9, 633], [-6, 430], [58, 241], [138, 162]] },
    os: [745, 815, 0, 0, 0, 0, 0, 0, 440, 240, 470, 720, 214, 425, 398, 280, 395, 900],
    bouge(t, u, m) { // elle se dresse, bâton levé, puis frappe la terre
      const s = Math.sin(t * 1.4), f = frappe(u), g = geste(t, u, 2.3), h = Math.max(0, -f), z = Math.max(0, f);
      met(0, 0.03 * Math.sin(t * 1.4 - 0.6) + 0.05 * f); met(7, 0.04 * Math.sin(t * 0.9) + 0.09 * h - 0.1 * z + 0.06 * g);
      met(8, 0.012 * s + 0.03 * h - 0.05 * z, 0, 0);
      met(6, 0.05 * Math.sin(t * 1.4 + 0.5) + 0.3 * h - 0.24 * z + 0.12 * g, 4 * h - 16 * z, -46 * h + 30 * z - 16 * g);
      plie(t, f, m, 1); C[1] += -0.05 * h + 0.045 * z - 0.02 * g;
      return 0;
    },
  },
  abysse: {
    image: 'eau', k: 0.29, pied: [510, 998], yeux: [[492, 173, 4], [512, 168, 5]], oeil: '#7df6ff', pointe: [8, 866], bras: [0, 384, 512, 512], vagues: [1.20, 1.28],
    film: { cadre: [-250, -300, 1400, 1300], coup: [[-1, 8], [-0.5, 11], [-0.2, 13.5], [0.32, 17.9], [0.5, 19.9], [0.6, 20], [1, 24.99]] },
    // par où son dragon quitte l'image, aux images 10 à 17 : hauteur, pente et épaisseur de son corps, mesurées dans la planche (coups-mythes.js le prolonge)
    sortie: { x: -200, y: [250, 255, 275, 292, 303, 249, 231, 180], pente: [0, 0, 0, 0.1, 0.2, 0, 0.2, 0.38], gros: [112, 112, 112, 112, 112, 112, 92, 50] },
    os: [425, 295, 375, 520, 630, 190, 0, 0, 695, 280, 0, 0, 398, 452, 500, 260, 515, 900],
    bouge(t, u, m) { // le serpent se ramasse derrière lui, puis bondit pendant qu'il pointe son trident
      const s = Math.sin(t * 1.5), f = frappe(u), g = geste(t, u, 4.1), rampe = u === null ? 0 : etapes(u, [[-1, 0], [-0.62, 1], [-0.4, -0.6], [0.92, 0]]);
      met(0, 0.13 * Math.sin(t * 1.5) + 0.2 * rampe + 0.1 * g, 40 * rampe + 12 * Math.sin(t * 1.1) - 26 * g, 14 * Math.sin(t * 1.5 + 1) - 20 * rampe);
      met(1, 0.09 * Math.sin(t * 1.5 - 1), 10 * Math.sin(t * 1.5 - 1.4), 13 * Math.sin(t * 1.5 - 0.6)); met(2, 0.06 * Math.sin(t * 1.5 - 2), 6 * Math.sin(t * 1.5), 15 * Math.sin(t * 1.5 - 1.6));
      met(7, 0.03 * Math.sin(t * 0.9) - 0.05 * f - 0.05 * g); met(8, 0.01 * s - 0.03 * f, 0, 0);
      met(6, 0.045 * s + (f > 0 ? 0.5 : 0.3) * f, f > 0 ? -18 * f : 8 * f, f > 0 ? -14 * f : 0);
      plie(t, f, m, 1); C[1] += 0.02 * Math.max(0, f);
      if (u !== null) parti = lisse((u + 0.62) / 0.2) * (1 - lisse((u - 0.55) / 0.35)); // il n'est plus sur ses épaules
      return 0;
    },
  },
  brasier: {
    image: 'feu', k: 0.28, pied: [505, 984], yeux: [[455, 195, 4], [478, 188, 5]], oeil: '#ff8a2a', pointe: [27, 758], bras: [0, 384, 512, 512], bras2: [512, 370, 512, 512], vagues: [1.72, 1.12],
    film: { cadre: [-155.7, -280, 1334.5, 1296.3], coup: [[-1, 8], [-0.5, 13], [-0.2, 15], [-0.08, 16], [0, 18], [0.1, 19.9], [0.35, 20], [0.5, 21], [1, 24.9]] },
    os: [0, 0, 0, 0, 0, 0, 0, 0, 515, 180, 645, 420, 372, 455, 470, 262, 480, 900],
    bouge(t, u, m) { // un sabre, puis l'autre, tout le corps tourne avec eux
      const s = Math.sin(t * 2), f = frappe(u), k = geste(t, u, 1.2), g = u === null ? 0 : etapes(u, [[-1, 0], [-0.3, -1], [-0.02, -1.1], [0.2, 1], [0.45, 0.85], [0.75, -0.1], [0.92, 0]]);
      met(7, 0.035 * Math.sin(t * 1.2) - 0.07 * f + 0.07 * k); met(8, 0.012 * s - 0.05 * f, -6 * f, 0);
      met(6, 0.06 * s + (f < 0 ? -0.85 : 0.42) * f - 0.25 * k, f > 0 ? -12 * f : 0, 0); met(5, -0.06 * s + (g < 0 ? 0.75 : 0.62) * g + 0.25 * k, 0, 0);
      plie(t * 1.3, f, m, 1.1); C[2] += 30 * (f - g); C[1] += (f < 0 ? -0.045 : 0.045) * Math.abs(f) - 0.025 * k;
      return 0;
    },
  },
  faucheuse: {
    image: 'mort', k: 0.27, pied: [470, 985], yeux: [[467, 183, 5], [495, 174, 6]], oeil: '#d07bff', pointe: [95, 415], bras: [16, 0, 512, 1024], vagues: [1.27, 0.80],
    film: { cadre: [-140.3, -295.6, 1144.1, 1316.9], coup: [[-1, 8], [-0.4, 13], [-0.14, 15.9], [0, 19], [0.12, 20], [0.4, 21.9], [1, 24.9]],
      bouts: [[40, 260], [71, 104], [159, -41], [289, -160], [314, -196], [651, -170], [885, -41], [885, -41], [496, -259], [3, -67], [-90, 193], [29, 737], [340, 903], [366, 893], [237, 856], [133, 763], [19, 436]] },
    os: [0, 0, 0, 0, 0, 0, 0, 0, 570, 320, 580, 720, 322, 420, 490, 245, 470, 900],
    bouge(t, u, m) { // la faux monte loin derrière elle, puis balaie
      const s = Math.sin(t * 1.2), f = frappe(u), g = geste(t, u, 5.2), h = Math.max(0, -f), z = Math.max(0, f);
      met(7, 0.035 * Math.sin(t * 0.8) + 0.08 * h - 0.1 * z + 0.08 * g); met(8, 0.012 * s + 0.03 * h - 0.06 * z, 0, 0);
      met(6, 0.05 * Math.sin(t * 1.2 + 0.6) + 0.55 * h - 0.95 * z + 0.16 * g, 14 * h - 44 * z, -22 * h + 22 * z);
      plie(t, f, m, 1.15); C[1] += -0.03 * h + 0.03 * z;
      return 11 * s;
    },
  },
  aurore: {
    image: 'vie', k: 0.27, pied: [430, 988], yeux: [[393, 211, 5], [420, 206, 6]], oeil: '#fff0a0', pointe: [205, 200], bras: [96, 0, 256, 1024], vagues: [1.20, 1.12],
    film: { cadre: [50.1, -252.4, 966.9, 1268.6], coup: [[-1, 8], [-0.3, 13], [0, 15], [0.35, 17], [1, 24.9]],
      bouts: [[188, 173], [183, 103], [193, 32], [218, -28], [258, -79], [299, -114], [314, -139], [324, -139], [334, -134], [319, -124], [278, -99], [233, -28], [188, 52], [168, 138], [158, 188], [173, 199], [203, 199]] },
    os: [0, 0, 0, 0, 0, 0, 0, 0, 455, 245, 0, 0, 268, 432, 420, 275, 435, 900],
    bouge(t, u, m) { // elle s'élève, sceptre au ciel, puis appelle la lumière
      const s = Math.sin(t * 1.3), f = frappe(u), g = geste(t, u, 3.4), h = Math.max(0, -f), z = Math.max(0, f);
      met(7, 0.035 * Math.sin(t * 0.9) + 0.1 * h - 0.05 * z + 0.05 * g); met(8, 0.012 * s + 0.03 * h - 0.03 * z, 0, 0);
      met(6, 0.05 * Math.sin(t * 1.3 + 0.5) + 0.26 * h - 0.4 * z + 0.12 * g, 6 * h - 18 * z, -44 * h - 6 * z - 18 * g);
      plie(t, f, m, 0.9); C[1] -= 0.05 * h + 0.015 * z + 0.02 * g;
      return 12 * s + 34 * (h + 0.6 * z);
    },
  },
};

const VS = 'attribute vec2 p;uniform vec4 vue;varying vec2 v;void main(){v=vue.xy+p*vue.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D I,Z,B,E;uniform vec4 film,cadre;uniform vec4 coin,coin2;uniform vec2 vagues;uniform vec2 O[9];uniform vec3 A[9];uniform float t,flash,force;uniform vec4 nuit,corps;uniform vec3 axe;uniform vec2 traine;uniform float parti,fondu;
vec2 plie(vec2 q){float h=clamp((axe.y-q.y)/axe.z,0.,1.2),r=(q.x-axe.x)/150.;return vec2(-corps.x*h*h+corps.w*sin(3.1416*min(h,1.))-corps.z*smoothstep(.35,.7,h)*exp(-r*r),corps.y*(axe.y-q.y));}
vec3 zone(vec2 q,float n){return texture2D(Z,vec2((clamp(q.x,.004,.996)+n)/3.,q.y)).rgb;}
vec2 tourne(vec2 p,vec2 o,vec3 a,float w){vec2 d=p-o-a.yz*w;float g=-a.x*w,c=cos(g),s=sin(g);return vec2(c*d.x-s*d.y,s*d.x+c*d.y)+o-p;}
void main(){vec2 p=v*1024.,q=p;vec4 c;float f;
if(film.z>0.){vec2 w=(p-cadre.xy)/cadre.zw,m=min(w,1.-w);float d=step(0.,min(m.x,m.y));w=film.xy+clamp(w,0.,1.)*film.zw;d*=fondu>0.?smoothstep(.015,.07,m.x+step(.5,v.x)):1.;c=texture2D(I,w)*d;f=d*texture2D(I,w,3.).a*smoothstep(0.,.02,min(m.x,m.y));}else{
for(int i=0;i<4;i++){vec2 u=clamp(q/1024.,0.,1.);vec3 a=zone(u,0.),b=zone(u,1.),c=zone(u,2.);
float l0=1.+.35*sin(t*1.9-distance(q,O[0])*.006),l3=1.+.35*sin(t*1.9-distance(q,O[3])*.006);
vec2 d=tourne(p,O[8],A[8],c.z)+tourne(p,O[7],A[7],c.y)+tourne(p,O[0],A[0],a.x*l0)+tourne(p,O[1],A[1],a.y*l0)+tourne(p,O[2],A[2],a.z*l0)+tourne(p,O[3],A[3],b.x*l3);
d+=force*vagues.x*b.y*b.y*vec2(3.*sin(t*2.3-q.x*.02),11.*sin(t*2.9-q.x*.026+q.y*.008));
d+=force*vagues.y*b.z*b.z*vec2(9.*sin(t*2.1-q.y*.016),13.*sin(t*2.6-q.x*.021+q.y*.009));
d-=plie(q)+vec2(traine.x*b.y*b.y+traine.y*b.z*b.z,-.22*traine.x*b.y*b.y);
q=p+d;}
vec2 u=q/1024.;bool la=u.x>=0.&&u.y>=0.&&u.x<=1.&&u.y<=1.;c=la?texture2D(I,u):vec4(0.);float la2=1.;if(parti>0.){vec3 a=zone(clamp(u,0.,1.),0.);la2=1.-parti*smoothstep(.05,.45,max(a.x,a.y));c*=la2;}vec2 bord=abs(clamp(u,0.,1.)-u);f=la2*texture2D(I,u,3.2).a*smoothstep(.025,0.,max(bord.x,bord.y));
vec2 e=p+tourne(p,O[8],A[8],.45),h=e-plie(O[6]);h+=tourne(h,O[6],A[6],1.);h=(h-coin.xy)/coin.zw;
if(coin2.z>0.){vec2 g=e-plie(O[5]);g+=tourne(g,O[5],A[5],1.);g=(g-coin2.xy)/coin2.zw;if(g.x>0.&&g.y>0.&&g.x<1.&&g.y<1.){vec4 b=texture2D(E,g);c=b+c*(1.-b.a);f=max(f,texture2D(E,g,3.2).a);}}
if(h.x>0.&&h.y>0.&&h.x<1.&&h.y<1.){vec4 b=texture2D(B,h);c=b+c*(1.-b.a);f=max(f,texture2D(B,h,3.2).a);}}
if(nuit.a>0.){vec3 k=c.rgb/max(c.a,.01);float l=dot(k,vec3(.3,.55,.15)),bas=smoothstep(500.,960.,q.y);
vec3 s=mix(vec3(.035,.015,.085),nuit.rgb*.8,smoothstep(.12,.95,l));
k=mix(k*mix(1.,.55+.6*l,nuit.a),s,nuit.a*(.34+.54*bas));
k+=nuit.rgb*nuit.a*.75*smoothstep(.2,.7,1.-f);c.rgb=min(k,1.)*c.a;
float g=(1.-c.a)*smoothstep(.06,.7,f)*nuit.a*.85;c+=vec4(nuit.rgb*g,g*.85);}
c.rgb+=flash*c.a*(1.-c.rgb);gl_FragColor=c;}`;

let G = null; // { gl, toile, … } ou false si la carte graphique ne suit pas
function atelier() {
  if (G !== null) return G;
  const toile = document.createElement('canvas'); toile.width = toile.height = 1024;
  const gl = toile.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return G = false;
  const P = gl.createProgram();
  for (const [type, texte] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, texte); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('dieux :', gl.getShaderInfoLog(s)); return G = false; } gl.attachShader(P, s); }
  gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P); gl.useProgram(P); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const lieu = (n) => gl.getUniformLocation(P, n);
  G = { gl, toile, ...Object.fromEntries(['O', 'A', 't', 'nuit', 'flash', 'force', 'coin', 'coin2', 'vagues', 'corps', 'axe', 'traine', 'parti', 'film', 'cadre', 'vue', 'fondu'].map((n) => [n, lieu(n)])), tex: new Map() };
  gl.uniform1i(lieu('I'), 0); gl.uniform1i(lieu('Z'), 1); gl.uniform1i(lieu('B'), 2); gl.uniform1i(lieu('E'), 3);
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G = false; for (const d of Object.values(DIEUX)) d.tex = d.texFilm = null; });
  toile.addEventListener('webglcontextrestored', () => { G = null; });
  return G;
}
function texture(gl, img, mip) {
  const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, mip);
  if (img.niveaux) for (const e of ['s3tc', 'etc']) gl.getExtension('WEBGL_compressed_texture_' + e); // à redemander après une coupure de la carte graphique
  if (img.niveaux) img.niveaux.forEach((d, i) => gl.compressedTexImage2D(gl.TEXTURE_2D, i, img.format, Math.max(1, img.cote >> i), Math.max(1, img.cote >> i), 0, d)); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mip && !img.niveaux) gl.generateMipmap(gl.TEXTURE_2D);
  return x;
}
/** La planche d'un film, rangée au format de la carte graphique (compresse.js) : 5 Mo au lieu de 21. Sans ce format, l'image normale. */
let rangeur = null; const attend = new Map();
async function planche(n) {
  const url = URLS[`./assets/mythes/${n}.webp`], g = atelier(), dxt = g && g.gl.getExtension('WEBGL_compressed_texture_s3tc'), etc = g && !dxt && g.gl.getExtension('WEBGL_compressed_texture_etc');
  if ((dxt || etc) && typeof OffscreenCanvas !== 'undefined') {
    if (!rangeur) { rangeur = new Worker(new URL('./compresse.js', import.meta.url), { type: 'module' }); rangeur.onmessage = ({ data }) => { attend.get(data.n)?.(data); attend.delete(data.n); }; rangeur.onerror = () => { for (const r of attend.values()) r({}); attend.clear(); }; }
    const r = await new Promise((ok) => { attend.set(n, ok); rangeur.postMessage({ n, url: new URL(url, location.href).href, etc: !!etc }); });
    if (r.niveaux) return { niveaux: r.niveaux, cote: r.cote, format: dxt ? dxt.COMPRESSED_RGBA_S3TC_DXT5_EXT : etc.COMPRESSED_RGBA8_ETC2_EAC };
    console.info('dieux : planche non rangée', r.erreur ?? '');
  }
  const i = new Image(); i.src = url; await i.decode(); return i;
}
/** Charge l'image et ses zones la première fois qu'on voit ce dieu. Rend vrai quand il est prêt. */
export function dieuPret(id) {
  const Q = DIEUX[id];
  if (Q.img) return true;
  if (!Q.demande) { Q.demande = Promise.all([Q.image, Q.image + '-zones', Q.image + '-bras', Q.bras2 ? Q.image + '-bras2' : null, Q.film ? Q.image + '-film' : null, Q.sortie ? Q.image + '-peau' : null].map(async (n) => { if (!n) return null; if (n.endsWith('-film')) return planche(n); const i = new Image(); i.src = URLS[`./assets/mythes/${n}.webp`]; await i.decode(); return i; })).then(([a, b, e, f, h, p]) => { Q.planche = h; Q.peau = p; Q.zones = b; Q.arme = e; Q.arme2 = f; Q.img = a; }, () => { Q.demande = null; }); }
  return false;
}
/** Ce dieu a-t-il un film ? Son geste prend alors un peu plus de temps, pour qu'on le voie. */
export const dieuFilme = (id) => !!DIEUX[id]?.film;
export const chargeDieu = (id) => { dieuPret(id); return DIEUX[id].demande; };

const AUCUN = [0, 0, 0, 0], REPOS = new Float32Array(27);
const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const nuits = new Map();
const LARGE = [-123, -123, 1270, 1270]; // les ailes débordent de l'image quand elles s'ouvrent
/** L'image du film à montrer : la garde en aller-retour, ou l'instant du coup. */
function imageFilm(F, t, u) {
  if (u === null) { const p = 2 * GARDE - 2, i = Math.floor(t * CADENCE) % p; return i < GARDE ? i : p - i; }
  const L = F.coup; let i = 1; while (i < L.length - 1 && u > L[i][0]) i++;
  const q = Math.max(0, Math.min(1, (u - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))); return Math.min(CASES * CASES - 1, Math.floor(L[i - 1][1] + (L[i][1] - L[i - 1][1]) * q));
}
/** Dessine le dieu vivant : origine au sol, regard vers la gauche. o : { t, u, flash, fige, ombre, aura } ; ombre (0 à 1) : l'armée des ombres l'a pris, son corps s'assombrit et se borde de la couleur aura. */
export function dessineDieu(c, id, o) {
  const Q = DIEUX[id];
  if (!dieuPret(id)) return false;
  const u = o.u ?? null, g = atelier();
  A.fill(0); C.fill(0); L.fill(0); parti = 0; Q.vue = -1;
  const film = Q.planche && g && !o.fige ? Q.film : null, vif = u !== null && u < (film ? 1 : 0.92) ? u : null, m0 = o.court ? 1 : 0, flotte = o.fige || film ? 0 : Q.bouge(o.t, vif, m0);
  if (!o.fige && !film) {
    const e = vif === null ? 0 : etapes(vif, LANCE); L[0] = 46 * m0 + 95 * e; L[1] = 34 * m0 + 70 * e; // cheveux et tissu suivent en retard
    A[18] -= 1.1 * C[0] * Math.max(0, Q.pied[1] - Q.os[13]) / (Q.pied[1] - Q.os[15] + 60) ** 2; if (Q.bras2) A[15] -= 1.1 * C[0] * (Q.pied[1] - Q.os[11]) / (Q.pied[1] - Q.os[15] + 60) ** 2; // les bras penchent avec le dos
  }
  c.save(); c.scale(Q.k, Q.k); c.translate(-Q.pied[0], -Q.pied[1] + flotte);
  if (Q.sortie) { Q.lieu = c.getTransform(); Q.nuit = o.ombre ? o.aura : null; } // où il est à l'écran : son dragon part de là
  if (!g || (o.fige && !o.ombre)) { c.drawImage(Q.img, 0, 0, 1024, 1024); if (Q.bras2) c.drawImage(Q.arme2, ...Q.bras2); c.drawImage(Q.arme, ...Q.bras); }
  else {
    const { gl } = g, m = c.getTransform(), V = film ? film.cadre : LARGE, taille = Math.max(128, Math.min(1024, Math.ceil(V[2] * Math.hypot(m.a, m.b) / 32) * 32)); // V : la part de l'image qu'on dessine
    if (!film) Q.tex ??= [texture(gl, Q.img, true), texture(gl, Q.zones, false), texture(gl, Q.arme, true), Q.bras2 ? texture(gl, Q.arme2, true) : null];
    gl.viewport(0, 1024 - taille, taille, taille); // le coin haut gauche de la toile
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 1024 - taille, taille, taille); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (film) Q.texFilm ??= texture(gl, Q.planche, true);
    for (let i = 3; i >= 0; i--) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, film ? Q.texFilm : Q.tex[i] ?? Q.tex[2]); } // un dieu filmé n'a que sa planche en mémoire graphique
    if (film) { const i = Q.vue = imageFilm(film, o.t, vif); gl.uniform4f(g.film, (i % CASES) / CASES, Math.floor(i / CASES) / CASES, 1 / CASES, 1 / CASES); gl.uniform4fv(g.cadre, film.cadre); } else gl.uniform4f(g.film, 0, 0, 0, 0);
    gl.uniform4f(g.vue, V[0] / 1024, V[1] / 1024, V[2] / 1024, V[3] / 1024); gl.uniform2fv(g.O, Q.os); gl.uniform4fv(g.coin, Q.bras); gl.uniform4fv(g.coin2, Q.bras2 ?? AUCUN); gl.uniform2fv(g.vagues, Q.vagues); gl.uniform3fv(g.A, o.fige ? REPOS : A);
    let n = AUCUN; if (o.ombre) { n = nuits.get(o.aura); if (!n) nuits.set(o.aura, n = [...rvb(o.aura), 1]); n[3] = o.ombre; }
    gl.uniform4fv(g.nuit, n); gl.uniform1f(g.t, o.t % 1000); gl.uniform1f(g.flash, Math.min(0.7, o.flash > 0.12 ? o.flash : 0)); gl.uniform1f(g.force, o.fige ? 0 : vif === null ? 1 : 1.5); gl.uniform4fv(g.corps, C); gl.uniform3f(g.axe, Q.os[16], Q.pied[1], Q.pied[1] - Q.os[15] + 60); gl.uniform2fv(g.traine, L); gl.uniform1f(g.parti, parti); gl.uniform1f(g.fondu, Q.sortie && Q.vue >= GARDE ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const b = V[2] / taille, h = V[3] / taille; c.drawImage(g.toile, 1, 1, taille - 2, taille - 2, V[0] + b, V[1] + h, V[2] - 2 * b, V[3] - 2 * h);
  }
  if (film) { c.restore(); return true; } // ses yeux brillent déjà dans ses images
  const pen = o.fige ? 0 : A[24] * 0.8 + A[21], ex = Q.os[16], ey = Q.os[17]; // les yeux suivent le corps qui se penche
  for (const [x, y, r] of Q.yeux) { corps(Q, x, y); halo(c, x - pen * (y - ey) + D[0], y + pen * (x - ex) + D[1], r * 2.2, Q.oeil, 0.42 + 0.16 * Math.sin(o.t * 2.4), r * 1.3); }
  c.restore();
  return true;
}

/** Où est la pointe de l'arme en ce moment, dans le même repère que dessineDieu. */
export function pointe(id) {
  const Q = DIEUX[id], b = Q.vue >= GARDE && Q.film.bouts?.[Q.vue - GARDE]; if (b) return [(b[0] - Q.pied[0]) * Q.k, (b[1] - Q.pied[1]) * Q.k];
  const ox = Q.os[12], oy = Q.os[13], a = A[18], x = Q.pointe[0] - ox, y = Q.pointe[1] - oy, s = Math.sin(a), k = Math.cos(a);
  corps(Q, ox, oy); return [(D[0] + ox + A[19] + k * x - s * y - Q.pied[0]) * Q.k, (D[1] + oy + A[20] + s * x + k * y - Q.pied[1]) * Q.k];
}
/** D'où part son attaque, juste après l'avoir dessiné : la pointe de l'arme, ou la tête du serpent. [x (négatif = devant), hauteur], comme gueule(). */
export function depart(id) {
  if (id === 'abysse') { const Q = DIEUX.abysse; return [(200 - Q.pied[0]) * Q.k, (Q.pied[1] - 200) * Q.k]; }
  const p = pointe(id); p[1] = -p[1]; return p;
}
const hasard = (i) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
/** Un éclair d'un point à l'autre, qui change de chemin toutes les 90 ms. */
export function eclair(c, x0, y0, x1, y1, t, graine, force = 1, large = 1) {
  const n = Math.floor(t * 11) + graine * 31, vie = 1 - (t * 11) % 1 * 0.55, L = Math.hypot(x1 - x0, y1 - y0), px = -(y1 - y0) / L, py = (x1 - x0) / L, pas = Math.max(5, Math.min(11, Math.round(L / 22)));
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0);
  let bx = 0, by = 0;
  for (let i = 1; i <= pas; i++) { const q = i / pas, e = i === pas ? 0 : (hasard(n * 7 + i * 3) - 0.5) * L * 0.3; const x = x0 + (x1 - x0) * q + px * e, y = y0 + (y1 - y0) * q + py * e; c.lineTo(x, y); if (i === (pas >> 1)) { bx = x; by = y; } }
  c.moveTo(bx, by); c.lineTo(bx + (hasard(n + 5) - 0.5) * L * 0.5, by + (hasard(n + 9) - 0.2) * L * 0.4);
  for (const [l, a, coul] of [[9, 0.16, '#6a8cff'], [4, 0.42, '#a9c4ff'], [1.5, 1, '#ffffff']]) { c.globalAlpha = a * vie * force; c.strokeStyle = coul; c.lineWidth = l * large; c.stroke(); }
  c.restore();
}
