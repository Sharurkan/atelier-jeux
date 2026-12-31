// Les dieux mythiques : une vraie illustration qu'une petite carte de zones fait vivre. Tout se passe dans la carte graphique :
// une image par dieu en mémoire, aucun film. Sans WebGL, l'image reste fixe.
import { halo } from './trait.js';

const URLS = import.meta.glob('./assets/mythes/*.webp', { eager: true, query: '?url', import: 'default' });
const lisse = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };
/** Valeur d'une suite d'étapes [moment, valeur] au moment u, sans à-coup. */
const etapes = (u, L) => { if (u <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (u < L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * lisse((u - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); return L[L.length - 1][1]; };

// bras : coin de l'image du bras armé (512 px), il tourne d'un bloc autour de os[6].
// k : échelle ; pied : point posé au sol ; os : pour chacune des 9 zones, pivot [x, y] ; ondes : zones 4 et 5 qui ondulent (cheveux, tissu).
// bouge(t, u) remplit A : pour chaque zone [angle, glisse en x, glisse en y] ; u : moment du coup (0 : les dégâts tombent), ou null.
const A = new Float32Array(27);
const met = (n, a, x = 0, y = 0) => { A[n * 3] = a; A[n * 3 + 1] = x; A[n * 3 + 2] = y; };
export const DIEUX = {
  seraphin: {
    image: 'air', k: 0.29, pied: [500, 1034], yeux: [[455, 217, 5], [481, 211, 6]], oeil: '#ffe486', pointe: [36, 890], bras: [0, 400],
    os: [430, 290, 420, 360, 612, 300, 620, 350, 520, 220, 520, 560, 397, 428, 492, 268, 480, 480],
    bouge(t, u) {
      const b = Math.sin(t * 1.9), c = Math.sin(t * 1.9 - 0.7), s = Math.sin(t * 1.9 - 0.35);
      const leve = u === null ? 0 : etapes(u, [[-1, 0], [-0.35, 1], [0.02, -0.75], [0.35, -0.5], [0.92, 0]]); // les ailes s'ouvrent, puis claquent
      const bras = u === null ? 0 : etapes(u, [[-1, 0], [-0.3, -1], [0, 1], [0.3, 0.85], [0.92, 0]]);
      met(0, 0.055 * b + 0.17 * leve); met(1, 0.075 * c + 0.2 * leve); met(2, -0.055 * b - 0.17 * leve); met(3, -0.04 * c - 0.11 * leve);
      met(6, 0.02 * s + (bras > 0 ? 0.42 : 0.2) * bras, bras > 0 ? -10 * bras : 0, 0);
      met(7, 0.014 * Math.sin(t * 1.1) - 0.03 * bras);
      met(8, -0.008 * b - 0.075 * Math.max(0, bras) + 0.04 * Math.max(0, -bras), 0, -3 * b);
      return 6 * b; // tout le corps flotte
    },
  },
};

const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*1.24-.12;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D I,Z,B;uniform vec2 coin;uniform vec2 O[9];uniform vec3 A[9];uniform float t,flash,force;
vec3 zone(vec2 q,float n){return texture2D(Z,vec2((clamp(q.x,.004,.996)+n)/3.,q.y)).rgb;}
vec2 tourne(vec2 p,vec2 o,vec3 a,float w){vec2 d=p-o-a.yz*w;float g=-a.x*w,c=cos(g),s=sin(g);return vec2(c*d.x-s*d.y,s*d.x+c*d.y)+o-p;}
void main(){vec2 p=v*1024.,q=p;
for(int i=0;i<4;i++){vec2 u=clamp(q/1024.,0.,1.);vec3 a=zone(u,0.),b=zone(u,1.),c=zone(u,2.);
float l0=1.+.35*sin(t*1.9-distance(q,O[0])*.006),l3=1.+.35*sin(t*1.9-distance(q,O[3])*.006);
vec2 d=tourne(p,O[8],A[8],c.z)+tourne(p,O[7],A[7],c.y)+tourne(p,O[0],A[0],a.x*l0)+tourne(p,O[1],A[1],a.y*l0)+tourne(p,O[2],A[2],a.z*l0)+tourne(p,O[3],A[3],b.x*l3);
d+=force*b.y*b.y*vec2(3.*sin(t*2.3-q.x*.02),11.*sin(t*2.9-q.x*.026+q.y*.008));
d+=force*b.z*b.z*vec2(9.*sin(t*2.1-q.y*.016),13.*sin(t*2.6-q.x*.021+q.y*.009));
q=p+d;}
vec2 u=q/1024.;vec4 c=u.x<0.||u.y<0.||u.x>1.||u.y>1.?vec4(0.):texture2D(I,u);
vec2 h=p+tourne(p,O[8],A[8],.45);h+=tourne(h,O[6],A[6],1.);h=(h-coin)/512.;
if(h.x>0.&&h.y>0.&&h.x<1.&&h.y<1.){vec4 b=texture2D(B,h);c=b+c*(1.-b.a);}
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
  const L = (n) => gl.getUniformLocation(P, n);
  G = { gl, toile, O: L('O'), A: L('A'), t: L('t'), flash: L('flash'), force: L('force'), coin: L('coin'), tex: new Map() };
  gl.uniform1i(L('I'), 0); gl.uniform1i(L('Z'), 1); gl.uniform1i(L('B'), 2);
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G = false; for (const d of Object.values(DIEUX)) d.tex = null; });
  toile.addEventListener('webglcontextrestored', () => { G = null; });
  return G;
}
function texture(gl, img, mip) {
  const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, mip); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  return x;
}
/** Charge l'image et ses zones la première fois qu'on voit ce dieu. Rend vrai quand il est prêt. */
export function dieuPret(id) {
  const D = DIEUX[id];
  if (D.img) return true;
  if (!D.demande) { D.demande = Promise.all([D.image, D.image + '-zones', D.image + '-bras'].map(async (n) => { const i = new Image(); i.src = URLS[`./assets/mythes/${n}.webp`]; await i.decode(); return i; })).then(([a, b, e]) => { D.zones = b; D.arme = e; D.img = a; }, () => { D.demande = null; }); }
  return false;
}
export const chargeDieu = (id) => { dieuPret(id); return DIEUX[id].demande; };

const MARGE = 0.12; // les ailes débordent du cadre quand elles s'ouvrent
/** Dessine le dieu vivant : origine au sol, regard vers la gauche. o : { t, u, flash, fige, clin }. */
export function dessineDieu(c, id, o) {
  const D = DIEUX[id];
  if (!dieuPret(id)) return false;
  const u = o.u ?? null, g = atelier();
  const flotte = o.fige ? 0 : D.bouge(o.t, u !== null && u < 0.92 ? u : null);
  c.save(); c.scale(D.k, D.k); c.translate(-D.pied[0], -D.pied[1] + flotte);
  if (!g || o.fige) { c.drawImage(D.img, 0, 0, 1024, 1024); c.drawImage(D.arme, ...D.bras, 512, 512); }
  else {
    const { gl } = g, m = c.getTransform(), taille = Math.max(128, Math.min(1024, Math.ceil(1024 * 1.24 * Math.hypot(m.a, m.b) / 32) * 32));
    D.tex ??= [texture(gl, D.img, true), texture(gl, D.zones, false), texture(gl, D.arme, true)];
    gl.viewport(0, 1024 - taille, taille, taille); // le coin haut gauche de la toile
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 1024 - taille, taille, taille); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, D.tex[2]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, D.tex[1]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, D.tex[0]);
    gl.uniform2fv(g.O, D.os); gl.uniform2fv(g.coin, D.bras); gl.uniform3fv(g.A, A); gl.uniform1f(g.t, o.t % 1000); gl.uniform1f(g.flash, Math.min(0.7, o.flash > 0.12 ? o.flash : 0)); gl.uniform1f(g.force, u === null ? 1 : 1.5);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const f = 1024 * 1.24, b = f / taille; c.drawImage(g.toile, 1, 1, taille - 2, taille - 2, b - MARGE * 1024, b - MARGE * 1024, f - 2 * b, f - 2 * b);
  }
  const pen = o.fige ? 0 : A[24] * 0.8 + A[21], ex = D.os[16], ey = D.os[17]; // les yeux suivent le corps qui se penche
  for (const [x, y, r] of D.yeux) halo(c, x - pen * (y - ey), y + pen * (x - ex), r * 2.2, D.oeil, 0.42 + 0.16 * Math.sin(o.t * 2.4), r * 1.3);
  c.restore();
  return true;
}

/** Où est la pointe de l'arme en ce moment, dans le même repère que dessineDieu. */
export function pointe(id) {
  const D = DIEUX[id], ox = D.os[12], oy = D.os[13], a = A[18], x = D.pointe[0] - ox, y = D.pointe[1] - oy, s = Math.sin(a), k = Math.cos(a);
  return [(ox + A[19] + k * x - s * y - D.pied[0]) * D.k, (oy + A[20] + s * x + k * y - D.pied[1]) * D.k];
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
