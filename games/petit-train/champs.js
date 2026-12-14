// Sol de la campagne : vraies parcelles agricoles (assets/champs.bin, SPW) dans leur état de décembre, et matière commune
// des sols (pré, terre, paille, feuilles mortes, photos Poly Haven). Les parcelles sont peintes dans une carte vue du dessus
// qui suit le train ; sillons, rangs et passages de roues sont calculés dans la matière, donc nets de près.
import { THREE } from '@kit/three.js';
import { hash2 } from './sol.js';
import { PHOTO } from './photosol.js';

let photo = false; // version PC : couleur du sol prise dans la photo aérienne
export const activerPhoto = () => { photo = true; };

export const ETAT = { pre: 0, ble: 1, labour: 2, chaume: 3, couvert: 4, colza: 5, friche: 6, terre: 7, verger: 8, legumes: 9 };
// couleurs possibles, dessin (0 rien, 1 semis, 2 labour, 3 chaume), part de paille
const ASPECT = [
  [['#6c6f4e', '#757551', '#676a4a', '#7b7858', '#72704f'], 0, 0.2],
  [['#6b7148', '#72714b', '#656c45', '#75714a', '#6b6a44'], 1, 0],
  [['#594736', '#63503d', '#52422f', '#6a5744', '#5d4a39'], 2, 0],
  [['#8f7f5c', '#98875f', '#85765a'], 3, 0.6],
  [['#6e6d48', '#686c46', '#77724f', '#6b6645'], 0, 0.3],
  [['#5a6647', '#556245', '#616b4c'], 1, 0],
  [['#857a53', '#7c7450', '#8b8160'], 0, 0.8],
  [['#6d5844', '#75604b'], 1, 0],
  [['#69703f'], 0, 0.2],
  [['#5d6a44', '#586640'], 3, 0.1],
];

// ---------- Matière des sols ----------
const sols = (() => {
  const t = (f, srgb) => {
    const a = new THREE.DataArrayTexture(new Uint8Array(4 * 4), 1, 1, 4);
    a.wrapS = a.wrapT = THREE.RepeatWrapping; a.minFilter = THREE.LinearMipmapLinearFilter; a.magFilter = THREE.LinearFilter; a.generateMipmaps = true; a.anisotropy = 8;
    if (srgb) a.colorSpace = THREE.SRGBColorSpace;
    a.needsUpdate = true;
    new THREE.ImageLoader().load(f, (im) => {
      const n = im.width, c = document.createElement('canvas');
      c.width = n; c.height = im.height;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(im, 0, 0);
      a.dispose();
      a.image = { data: new Uint8Array(g.getImageData(0, 0, n, im.height).data.buffer), width: n, height: n, depth: 4 };
      a.needsUpdate = true;
    });
    return a;
  };
  return { couleur: t(new URL('./assets/sols-couleur.webp', import.meta.url).href, true), normale: t(new URL('./assets/sols-normale.webp', import.meta.url).href, false) };
})();

const rien = new THREE.DataTexture(new Uint8Array(4), 1, 1);
rien.needsUpdate = true;
const U = { uSols: { value: sols.couleur }, uSolsN: { value: sols.normale }, uParc: { value: rien }, uDess: { value: rien }, uCadre: { value: new THREE.Vector3(0, 0, 0) } };

// Matière « sol » : couleur voulue (sommet ou fixe) × grain de la photo. parcelles : lit la carte des champs.
// poids : [terre, paille, feuilles], le reste est du pré.
export function matiereSol({ parcelles = false, poids = [0, 0.3, 0], part = 0.75, ...opts } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, envMapIntensity: 0.5, ...opts });
  m.defines = { ...m.defines, SOLS: 1 };
  if (parcelles) m.defines.PARCELLES = 1;
  if (photo) { m.defines.PHOTO = 1; m.defines.PART_PHOTO = (parcelles ? 1 : part).toFixed(2); }
  m.customProgramCacheKey = () => 'sols' + (parcelles ? 1 : 0) + (photo ? part : '');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, PHOTO, { uPoids: { value: new THREE.Vector3(...poids) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vSol;
varying vec3 vPoids;
uniform vec3 uPoids;
#if defined( PARCELLES ) && ! defined( PHOTO )
attribute vec3 aPoids;
#endif`).replace('#include <project_vertex>', `#include <project_vertex>
vec4 solP = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
solP = instanceMatrix * solP;
#endif
vSol = ( modelMatrix * solP ).xyz;
#if defined( PARCELLES ) && ! defined( PHOTO )
vPoids = aPoids;
#else
vPoids = uPoids;
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uSols;
uniform sampler2DArray uSolsN;
uniform sampler2D uParc;
uniform sampler2D uDess;
uniform vec3 uCadre;
varying vec3 vSol;
varying vec3 vPoids;
vec2 solPente;
#ifdef PHOTO
uniform sampler2D uPhoto;
uniform sampler2D uLoin;
uniform vec3 uPCadre;
uniform vec4 uEn;
uniform vec2 uEnO;
uniform vec4 uVue;
#endif`).replace('#include <lights_pars_begin>', `#include <lights_pars_begin>
float solBruit( vec2 p ) { return bosses( p ) * 0.6 + bosses( p * 2.7 + 11.3 ) * 0.4; }`).replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 sP = vSol.xz;
  vec3 sW = vPoids;
  solPente = vec2( 0.0 );
  float sMod = 1.0;
#ifdef PHOTO
  float pVert;
  {
    vec2 q = sP + ( vec2( solBruit( sP * 0.9 ), solBruit( sP * 0.9 + 37.0 ) ) - 0.5 ) * 1.6; // bords moins flous de près
    vec2 pq = ( q - uPCadre.xy ) * uPCadre.z, lq = ( vec2( dot( sP, uEn.xy ), dot( sP, uEn.zw ) ) + uEnO - uVue.xy ) * uVue.zw;
    pq.y = 1.0 - pq.y;
    vec3 ph = texture2D( uLoin, lq ).rgb;
    vec4 pp = texture2D( uPhoto, pq );
    vec2 bo = smoothstep( vec2( 0.0 ), vec2( 0.03 ), min( pq, 1.0 - pq ) );
    ph = mix( ph, pp.rgb / max( pp.a, 0.01 ), bo.x * bo.y * smoothstep( 0.2, 0.9, pp.a ) );
    ph = max( ph - vec3( 0.010, 0.016, 0.024 ), 0.004 ); // voile bleuté de la photo prise d'avion
    float mx = max( ph.r, max( ph.g, ph.b ) ), mn = min( ph.r, min( ph.g, ph.b ) ), sa = ( mx - mn ) / ( mx + 1e-4 );
    pVert = smoothstep( 0.0, 0.1, ( ph.g - ph.r ) / ( ph.g + ph.r + 1e-4 ) );
    float bois = ( 1.0 - pVert ) * smoothstep( 0.09, 0.05, mx ) * smoothstep( 0.3, 0.45, sa );
    float lu = dot( ph, vec3( 0.25, 0.65, 0.1 ) );
    vec3 herbe = mix( ph, vec3( 0.86, 1.0, 0.36 ) * lu * 1.04, 0.72 ) * 0.92; // prés et semis de décembre : olive, un peu jaunis
    herbe = herbe / ( 1.0 + max( lu - 0.06, 0.0 ) * 4.5 );
    // prairie d'hiver : plaques jaunies, touffes sombres, terre visible par endroits
    float pl = solBruit( sP * 0.37 ) * 0.45 + solBruit( sP * 0.07 + 9.0 ) * 0.55, ml = dot( herbe, vec3( 0.333 ) );
    herbe = mix( herbe, ml * vec3( 1.5, 1.14, 0.56 ), smoothstep( 0.35, 0.75, pl ) * 0.62 );
    herbe *= 0.8 + 0.42 * solBruit( sP * 1.9 + 4.0 );
    vec3 terre = ph * vec3( 0.6, 0.53, 0.46 );
    terre = mix( terre, dot( terre, vec3( 0.333 ) ) * vec3( 1.3, 1.0, 0.68 ), smoothstep( 0.12, 0.3, sa ) * 0.5 ); // terre humide ; le gris des routes reste gris
    ph = mix( terre, herbe, pVert );
    diffuseColor.rgb = mix( diffuseColor.rgb, ph, PART_PHOTO );
    sW = mix( sW, vec3( ( 1.0 - pVert ) * ( 1.0 - bois ), 0.12 * pVert, bois ), PART_PHOTO );
  }
#endif
#ifdef PARCELLES
  vec2 sQ = ( sP - uCadre.xy ) * uCadre.z;
  if ( uCadre.z > 0.0 && sQ.x > 0.0 && sQ.y > 0.0 && sQ.x < 1.0 && sQ.y < 1.0 ) {
#ifdef PHOTO
    vec4 pA = vec4( 1.0 );
#else
    vec4 pA = texture2D( uParc, sQ );
#endif
    vec2 tQ = sQ * vec2( textureSize( uDess, 0 ) );
    vec4 pD = texelFetch( uDess, ivec2( tQ ), 0 );
    // bord de parcelle : part des pixels voisins qui portent le même dessin (pas d'escalier)
    vec2 tf = tQ - 0.5, ti = floor( tf );
    tf -= ti;
    #define MEME( a, b ) ( distance( texelFetch( uDess, ivec2( ti ) + ivec2( a, b ), 0 ).rb, pD.rb ) < 0.02 ? 1.0 : 0.0 )
    float bord = mix( mix( MEME( 0, 0 ), MEME( 1, 0 ), tf.x ), mix( MEME( 0, 1 ), MEME( 1, 1 ), tf.x ), tf.y );
    bord = smoothstep( 0.45, 0.95, bord );
    float dess = floor( pD.r * 255.0 / 80.0 + 0.5 );
#ifdef PHOTO
    if ( dess > 0.5 && dess < 2.5 ) dess = pVert > 0.5 ? 1.0 : 2.0; // l'état du champ est celui de la photo
#else
    diffuseColor.rgb = pA.rgb + diffuseColor.rgb * ( 1.0 - pA.a );
    vec3 w2 = vec3( dess > 2.5 ? 0.5 : dess > 1.5 ? 1.0 : dess > 0.5 ? 0.55 : 0.0, pD.g, 0.0 );
    sW = mix( sW, w2, pA.a );
#endif
    if ( dess > 0.5 && pA.a > 0.6 ) {
      float an = pD.b * 3.14159265;
      vec2 nr = vec2( - sin( an ), cos( an ) );
      float d = dot( sP, nr ) + ( solBruit( sP * 0.12 ) - 0.5 ) * 0.35, fw = max( fwidth( dot( sP, nr ) ), 1e-4 );
      float pas = dess > 2.5 ? 0.75 : dess > 1.5 ? 0.62 : 0.3;
      float net = 1.0 - smoothstep( 0.16, 0.55, fw / pas );
      net *= bord;
      float ph = d / pas * 6.2831853;
      float amp = dess > 2.5 ? 0.34 : dess > 1.5 ? 0.3 : 0.2;
      sMod *= 1.0 + amp * sin( ph ) * net;
      solPente += nr * cos( ph ) * ( dess > 1.5 && dess < 2.5 ? 0.5 : 0.2 ) * net;
      // bandes de travail de la machine, visibles de loin
      float lb = dess > 1.5 && dess < 2.5 ? 2.8 : 6.0, nb = floor( d / lb );
      sMod *= 1.0 + ( alea2( vec2( nb, floor( an * 50.0 ) ) ) - 0.5 ) * 0.13 * ( 1.0 - smoothstep( 0.4, 1.2, fw / lb ) );
      if ( dess < 1.5 ) { // passages de roues du pulvérisateur
        float q = abs( abs( mod( d, 27.0 ) - 13.5 ) - 0.9 );
        float lr = 0.22 + fw * 0.5, r = ( 1.0 - smoothstep( lr * 0.6, lr + 0.1, q ) ) * min( 1.0, 0.3 / lr );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.12, 0.085, 0.055 ), r * 0.75 );
      }
      // zones plus humides ou moins bien levées
      float hu = solBruit( sP * 0.021 );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.105, 0.074, 0.047 ), smoothstep( 0.5, 0.85, hu ) * 0.4 );
    }
  }
#endif
  float sG = max( 0.0, 1.0 - sW.x - sW.y - sW.z );
  vec2 u1 = sP * 0.5, u2 = mat2( 0.8, 0.6, -0.6, 0.8 ) * sP * 0.137;
  vec3 sD = vec3( 0.0 );
  vec2 sN = vec2( 0.0 );
  #define COUCHE( w, k ) if ( w > 0.01 ) { vec3 a = texture( uSols, vec3( u1, k ) ).rgb, b = texture( uSols, vec3( u2, k ) ).rgb, m = textureLod( uSols, vec3( 0.5, 0.5, k ), 10.0 ).rgb; sD += w * ( a * 0.62 + b * 0.38 ) / max( m, vec3( 0.01 ) ); sN += w * ( texture( uSolsN, vec3( u1, k ) ).xy * 2.0 - 1.0 ); }
  COUCHE( sG, 0.0 )
  COUCHE( sW.x, 1.0 )
  COUCHE( sW.y, 2.0 )
  COUCHE( sW.z, 3.0 )
  float g1 = solBruit( sP * 0.045 ), g2 = solBruit( sP * 0.31 + 5.1 );
  sMod *= 0.58 + 0.24 * g1 + 0.16 * g2;
  diffuseColor.rgb *= sD * sMod;
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.05, 0.98, 0.88 ), smoothstep( 0.45, 0.8, solBruit( sP * 0.083 + 31.0 ) ) * ( 1.0 - sW.x ) );
#ifdef PHOTO
  diffuseColor.rgb *= 1.28;
#else
  diffuseColor.rgb *= mix( vec3( 0.7, 0.77, 0.6 ), vec3( 0.92 ), clamp( sW.x * 1.4, 0.0, 1.0 ) ); // herbe : pas trop pâle en plein soleil
#endif
  solPente += vec2( sN.x, - sN.y ) * 0.7;
}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 sNm = ( vec4( normal, 0.0 ) * viewMatrix ).xyz;
  normal = normalize( ( viewMatrix * vec4( normalize( sNm + vec3( solPente.x, 0.0, solPente.y ) * abs( sNm.y ) ), 0.0 ) ).xyz );
}`);
  };
  return m;
}

// ---------- Parcelles ----------
export function createChamps({ line, bin, low }) {
  const D = new DataView(bin), P = [], { fe, fn } = line.rot, O = line.origin;
  for (let o = 0; o < bin.byteLength;) {
    const e = D.getUint8(o), an = (D.getUint8(o + 1) / 255) * Math.PI, n = D.getUint16(o + 2, true);
    let a = D.getInt32(o + 4, true), b = D.getInt32(o + 8, true);
    const p = new Float32Array(n * 2);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) {
      if (i) { a += D.getInt16(o + 8 + i * 4, true); b += D.getInt16(o + 10 + i * 4, true); }
      const E = a / 10 - O.e, N = b / 10 - O.n, x = E * fn - N * fe, z = -E * fe - N * fn;
      p[i * 2] = x; p[i * 2 + 1] = z;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    const ca = Math.cos(an), sa = Math.sin(an), A = Math.atan2(-ca * fe - sa * fn, ca * fn - sa * fe);
    const h = hash2(a, b), [cols, dess, paille] = ASPECT[e];
    P.push({ e, p, x0, x1, z0, z1, h, an: ((A % Math.PI) + Math.PI) % Math.PI, col: cols[Math.floor(h * 997) % cols.length], dess, paille });
    o += 12 + (n - 1) * 4;
  }
  const PX = low ? 1024 : 2048, COTE = low ? 3000 : 4300, K = PX / COTE, PAS = low ? 250 : 400;
  const toile = () => { const c = document.createElement('canvas'); c.width = c.height = PX; return c; };
  const c1 = toile(), c2 = toile(), g1 = c1.getContext('2d'), g2 = c2.getContext('2d');
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.flipY = false; if (srgb) { t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = low ? 2 : 8; } else { t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; } return t; };
  const t1 = tex(c1, true), t2 = tex(c2, false);
  let cx = 1e9, cz = 1e9, file = null, fini = false;
  const chemin = (g, q) => { g.beginPath(); const p = q.p; g.moveTo((p[0] - cx) * K, (p[1] - cz) * K); for (let i = 2; i < p.length; i += 2) g.lineTo((p[i] - cx) * K, (p[i + 1] - cz) * K); g.closePath(); };
  // cx, cz : coin de la carte en cours de dessin
  function dessiner(q) {
    if (!photo) { chemin(g1, q); g1.fillStyle = q.col; g1.fill(); }
    if (q.dess && !photo) { g1.strokeStyle = q.h < 0.5 ? '#6f7045' : '#7d7750'; g1.lineWidth = (q.h < 0.5 ? 3 : 1.8) * K; g1.stroke(); } // bord en herbe
    chemin(g2, q); g2.fillStyle = `rgb(${q.dess * 80},${Math.round(q.paille * 255)},${Math.round((q.an / Math.PI) * 255)})`; g2.fill();
    if (q.dess) { g2.strokeStyle = 'rgb(0,90,0)'; g2.lineWidth = 3 * K; g2.stroke(); }
  }
  function update(x, z) {
    if (!file && Math.max(Math.abs(x - cx - COTE / 2), Math.abs(z - cz - COTE / 2)) > PAS) {
      cx = Math.round(x / 50) * 50 - COTE / 2; cz = Math.round(z / 50) * 50 - COTE / 2;
      g1.clearRect(0, 0, PX, PX); g2.fillStyle = '#000'; g2.fillRect(0, 0, PX, PX);
      file = P.filter((q) => q.x1 > cx && q.x0 < cx + COTE && q.z1 > cz && q.z0 < cz + COTE);
    }
    if (!file) return;
    for (let i = fini ? 40 : 1e9; i > 0 && file.length; i--) dessiner(file.pop());
    if (file.length) return;
    file = null; fini = true;
    t2.needsUpdate = true;
    if (!photo) t1.needsUpdate = true; // la photo aérienne remplace ces couleurs
    U.uParc.value = t1; U.uDess.value = t2;
    U.uCadre.value.set(cx, cz, 1 / COTE);
  }
  // parcelle sous un point, ou null
  const G = new Map();
  P.forEach((q) => { for (let a = Math.floor(q.x0 / 200); a <= Math.floor(q.x1 / 200); a++) for (let b = Math.floor(q.z0 / 200); b <= Math.floor(q.z1 / 200); b++) { const k = a * 100003 + b; if (!G.has(k)) G.set(k, []); G.get(k).push(q); } });
  function en(x, z) {
    const l = G.get(Math.floor(x / 200) * 100003 + Math.floor(z / 200));
    if (l) for (const q of l) {
      if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue;
      const p = q.p;
      let d = false;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) d = !d;
      if (d) return q;
    }
    return null;
  }
  return { update, en, parcelles: P };
}
