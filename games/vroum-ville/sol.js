// Le sol : la carte dessinée par town.js (rectangles, cercles, tracés) devient un vrai sol.
//   - « masque » : où sont le bitume (R), les dalles (V), la terre et le gravier (B) ; ailleurs, de l'herbe.
//     Le shader retrouve un bord net dans ce masque, puis pose de vraies matières avec leur relief.
//   - « teinte » : la couleur des zones (champs, sable, chemins).
//   - marquages : tout ce qui est peint (lignes, passages piétons, parkings) devient de la géométrie, nette de près.
// Aucune mesure ici : largeurs de rues et tracés viennent de town.js, on peut les changer librement.
import { THREE } from '@kit/three.js';
import { COUCHE as K, TAILLE, BRUIT } from './matieres.js';
import { AUTO, AUTO_GLSL } from './autoroute.js';

// Pinceau : mêmes commandes qu'un canvas 2D, envoyées au masque et à la teinte. ppm : pixels par mètre du masque.
export function creerPinceau({ C, WORLD, low, terres = [] }) {
  const TEX = low ? 2048 : 4096, TT = low ? 1024 : 2048, HALF = WORLD / 2, ppm = TEX / WORLD;
  const toile = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const cM = toile(TEX), cT = toile(TT), m = cM.getContext('2d'), t = cT.getContext('2d');
  t.scale(TT / TEX, TT / TEX);
  const cle = (c) => String(c).toLowerCase();
  const genre = new Map();
  for (const k of ['road', 'black']) genre.set(cle(C[k]), '#ff0000');
  for (const k of ['sidewalk', 'stone']) genre.set(cle(C[k]), '#00ff00');
  for (const k of ['path', 'sand', 'gravel', 'soil', 'soilDark', 'dirt', 'dirtDark']) genre.set(cle(C[k]), '#0000ff');
  for (const c of [C.water, ...terres]) genre.set(cle(c), '#0000ff'); // pas d'herbe sous l'eau ni sous les cultures
  genre.set(cle(C.grass2), '#00001a'); // gazon tondu : de l'herbe, sans touffes hautes
  const peints = new Set([C.line, C.white].map(cle)), traits = new Set([C.line, C.white, C.yellow].map(cle));
  const herbes = new Set([C.grass2, C.grassLight].map(cle));
  const lignes = []; // [ax, az, bx, bz, largeur, couleur] en mètres
  const W = (v) => v / ppm - HALF;
  const e = { fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, globalAlpha: 1 };
  let trace = []; // points du tracé en cours, pour les traits peints
  const ruban = (x0, y0, x1, y1, w, c) => lignes.push([W(x0), W(y0), W(x1), W(y1), w / ppm, c]);
  const deux = (nom) => (...a) => { m[nom](...a); t[nom](...a); };
  const muet = () => e.globalAlpha < 1 && herbes.has(cle(e.fillStyle)); // touffes dessinées : le shader s'en charge
  const api = {
    beginPath() { trace = []; m.beginPath(); t.beginPath(); },
    moveTo(x, y) { trace.push([x, y, 1]); m.moveTo(x, y); t.moveTo(x, y); },
    lineTo(x, y) { trace.push([x, y, 0]); m.lineTo(x, y); t.lineTo(x, y); },
    arc(x, y, r, a0, a1) {
      const n = 28;
      for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; trace.push([x + Math.cos(a) * r, y + Math.sin(a) * r, i ? 0 : 1]); }
      m.arc(x, y, r, a0, a1); t.arc(x, y, r, a0, a1);
    },
    fillRect(x, y, w, h) {
      if (peints.has(cle(e.fillStyle))) { // peinture au sol
        if (w > h) ruban(x, y + h / 2, x + w, y + h / 2, h, e.fillStyle); else ruban(x + w / 2, y, x + w / 2, y + h, w, e.fillStyle);
        return;
      }
      if (!muet()) { m.fillRect(x, y, w, h); t.fillRect(x, y, w, h); }
    },
    strokeRect(x, y, w, h) {
      if (!traits.has(cle(e.strokeStyle))) { m.strokeRect(x, y, w, h); t.strokeRect(x, y, w, h); return; }
      const l = e.lineWidth, c = e.strokeStyle, k = l / 2;
      ruban(x - k, y, x + w + k, y, l, c); ruban(x - k, y + h, x + w + k, y + h, l, c);
      ruban(x, y + k, x, y + h - k, l, c); ruban(x + w, y + k, x + w, y + h - k, l, c);
    },
    stroke(p) {
      if (!p && traits.has(cle(e.strokeStyle))) {
        for (let i = 1; i < trace.length; i++) if (!trace[i][2]) ruban(trace[i - 1][0], trace[i - 1][1], trace[i][0], trace[i][1], e.lineWidth, e.strokeStyle);
      } else if (p) { m.stroke(p); t.stroke(p); } else { m.stroke(); t.stroke(); }
    },
  };
  const g = new Proxy(api, {
    get: (o, k) => o[k] ?? (k in e ? e[k] : typeof m[k] === 'function' ? deux(k) : m[k]),
    set(o, k, v) {
      e[k] = v;
      if (k === 'fillStyle' || k === 'strokeStyle') {
        m[k] = genre.get(cle(v)) ?? '#000000';
        t[k] = cle(v) === cle(C.road) || cle(v) === cle(C.black) ? C.sidewalk : cle(v) === cle(C.water) ? '#4f6358' : v; // pas de liseré sombre au bord des trottoirs
      } else { m[k] = v; t[k] = v; }
      return true;
    },
  });
  return { g, TEX, ppm, cM, cT, lignes, m };
}

const carte = (c, srgb, aniso = 4) => {
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
};

/** buildings, trees : pour les ombres douces au sol. mat : de chargerMatieres(). */
export function creerSol(scene, { pinceau, traces, WORLD, buildings, trees, mat, low, aniso = 4 }) {
  const HALF = WORLD / 2, { cM, cT, m, ppm, lignes, TEX } = pinceau;
  // pas d'herbe haute sous les bâtiments
  m.globalAlpha = 1;
  m.fillStyle = '#0000ff';
  for (const b of buildings) m.fillRect((b.x - b.w / 2 + HALF) * ppm, (b.z - b.d / 2 + HALF) * ppm, b.w * ppm, b.d * ppm);
  // ombres douces au pied des bâtiments et des arbres
  const NO = 1024, net = document.createElement('canvas'), o = net.getContext('2d'), ko = NO / WORLD;
  net.width = net.height = NO;
  o.fillStyle = '#fff';
  o.fillRect(0, 0, NO, NO);
  o.fillStyle = 'rgba(0,0,0,0.62)';
  for (const b of buildings) o.fillRect((b.x - b.w / 2 - 0.5 + HALF) * ko, (b.z - b.d / 2 - 0.5 + HALF) * ko, (b.w + 1) * ko, (b.d + 1) * ko);
  o.fillStyle = 'rgba(0,0,0,0.4)';
  for (const a of trees) { o.beginPath(); o.arc((a.x + HALF) * ko, (a.z + HALF) * ko, 1.5 * a.k * ko, 0, 7); o.fill(); }
  const cO = document.createElement('canvas'), f = cO.getContext('2d'); // un seul flou pour toute la carte : par objet, c'est des minutes
  cO.width = cO.height = NO;
  f.filter = `blur(${(1.1 * ko).toFixed(2)}px)`;
  f.drawImage(net, 0, 0);

  const uniforms = {
    uMasque: { value: carte(cM, false, aniso) }, uTeinte: { value: carte(cT, true, 2) }, uOmbre: { value: carte(cO, false, 1) },
    uCoul: { value: mat.coul }, uRel: { value: mat.rel }, uTemps: { value: 0 }, uDemi: { value: HALF },
  };
  const sol = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  sol.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSol;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSol = ( modelMatrix * vec4( position, 1.0 ) ).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
precision highp sampler2DArray;
uniform sampler2D uMasque; uniform sampler2D uTeinte; uniform sampler2D uOmbre; uniform sampler2DArray uCoul; uniform float uDemi;
${low ? '' : 'uniform sampler2DArray uRel;'}
varying vec2 vSol;
${BRUIT}${AUTO_GLSL}
vec3 relSol; float rugSol;
vec2 pdx, pdy; // dérivées calculées une fois : chaque matière n'est lue que là où elle se voit
vec3 detail( vec2 p, float couche, float t ) { return textureGrad( uCoul, vec3( p / t, couche ), pdx / t, pdy / t ).rgb; }
vec3 bosse( vec2 p, float couche, float t ) { ${low ? 'return vec3( 0.5, 0.5, 0.9 );' : 'return textureGrad( uRel, vec3( p / t, couche ), pdx / t, pdy / t ).rgb;'} }`)
      .replace('#include <map_fragment>', /* glsl */`
  {
    vec2 p = vSol, q = p / ${WORLD.toFixed(1)} + 0.5;
    pdx = dFdx( p ); pdy = dFdy( p );
    vec3 M = texture2D( uMasque, q ).rgb, T = texture2D( uTeinte, q ).rgb;
    // l'autoroute (et son accotement de gravier) sort de la carte : elle est calculée, pas dessinée
    vec2 au = clamp( 0.5 + ( vec2( ${(AUTO.w / 2).toFixed(1)}, ${(AUTO.w / 2 + 1.9).toFixed(1)} ) - ecartAuto( p ) ) * ${ppm.toFixed(2)}, 0.0, 1.0 );
    M.r = max( M.r, au.x ); M.b = max( M.b, au.y );
    if ( M.r < 0.5 && au.y > 0.0 ) T = mix( T, vec3( 0.33, 0.31, 0.27 ), au.y );
    float grain = bosses( p * 2.7 ), large = bosses( p * 0.09 ) * 0.6 + bosses( p * 0.31 + 9.0 ) * 0.4;
    // bord net : le masque ne sert plus que de distance au bord
    float e = clamp( length( fwidth( q ) ) * ${TEX.toFixed(1)}, 0.05, 1.0 ) * 0.5;
    float r = smoothstep( 0.5 - e, 0.5 + e, M.r ), v = smoothstep( 0.5 - e, 0.5 + e, M.g + M.r ) * ( 1.0 - r );
    float b = smoothstep( 0.3, 0.62, M.b + ( grain - 0.5 ) * 0.42 * step( 0.02, M.b ) ) * ( 1.0 - r ) * ( 1.0 - v );
    float loin = smoothstep( 25.0, 90.0, length( vViewPosition ) );

    // hors du monde : mosaïque de champs jusqu'à l'horizon, séparés par des haies
    float hors = smoothstep( 0.0, 10.0, max( abs( p.x ), abs( p.y ) ) - uDemi ) * ( 1.0 - r );
    if ( hors > 0.0 ) {
      vec2 gc = p / vec2( 128.0, 92.0 ); gc.y += 0.37 * floor( gc.x ); vec2 ic = floor( gc ), fc = abs( fract( gc ) - 0.5 );
      float k = alea2( ic + 3.0 ), haie = min( ( 0.5 - fc.x ) * 128.0, ( 0.5 - fc.y ) * 92.0 );
      vec3 T2 = k < 0.4 ? T * ( 0.8 + k ) : k < 0.58 ? vec3( 0.95, 0.74, 0.32 ) : k < 0.72 ? vec3( 0.34, 0.22, 0.14 ) : k < 0.84 ? vec3( 1.05, 0.95, 0.10 ) : vec3( 0.13, 0.36, 0.07 );
      T2 *= 0.92 + 0.12 * sin( dot( p, k > 0.6 ? vec2( 2.2, 0.0 ) : vec2( 0.0, 2.2 ) ) ) * ( 1.0 - loin );
      T = mix( T, mix( vec3( 0.05, 0.14, 0.03 ), T2, smoothstep( 0.8, 2.2, haie ) ), hors );
    }
    vec3 c = vec3( 0.0 );
    // herbe : deux échelles mélangées pour casser la répétition
    if ( r < 0.99 && v < 0.99 && b < 0.99 ) {
    vec3 h1 = detail( p, ${K.herbe}.0, ${TAILLE[K.herbe].toFixed(2)} ), h2 = detail( p.yx * 0.37 + 3.1, ${K.herbe}.0, ${TAILLE[K.herbe].toFixed(2)} );
    vec3 herbe = mix( vec3( dot( T, vec3( 0.33 ) ) ), T, 0.74 ) * vec3( 0.52, 0.45, 0.36 ) * mix( h1 * 4.4, vec3( 0.95 ), loin * 0.7 ) * ( 0.62 + 1.75 * h2.g );
    herbe *= mix( vec3( 1.12, 1.0, 0.72 ), vec3( 0.82, 0.98, 0.86 ), smoothstep( 0.3, 0.7, large ) );
    c = herbe;
    }
    // terre, sable, gravier
    if ( b > 0.0 && r < 0.99 ) {
    vec3 terre = T * 0.72 * ( 0.35 + 2.9 * detail( p, ${K.gravier}.0, ${TAILLE[K.gravier].toFixed(2)} ) ) * ( 0.84 + 0.3 * large );
    c = mix( c, terre, b );
    }
    // dalles de trottoir et bordure de pierre
    if ( v > 0.0 ) {
    vec3 dalle = T * 0.92 * ( 0.12 + 1.02 * detail( p, ${K.paves}.0, 2.0 ) ) * ( 0.84 + 0.26 * bosses( p * 0.6 ) );
    float pierre = smoothstep( 0.05, 0.16, M.r ) * v;
    dalle = mix( dalle, vec3( 0.42, 0.42, 0.41 ) * ( 0.8 + 0.35 * grain ) * ( 1.0 - 0.4 * smoothstep( 0.03, 0.0, abs( fract( p.x + p.y ) - 0.5 ) ) * ( 1.0 - loin ) ), pierre );
    c = mix( c, dalle, v );
    }
    // bitume : gravillons, zones usées, rustines, fissures
    if ( r > 0.0 ) {
    vec3 g1 = detail( p, ${K.bitume}.0, ${TAILLE[K.bitume].toFixed(2)} ), g2 = detail( p.yx * 0.43 + 5.7, ${K.bitume}.0, ${TAILLE[K.bitume].toFixed(2)} );
    vec3 bitume = vec3( 0.098, 0.101, 0.108 ) * ( 0.34 + 3.0 * mix( g1.r, g2.r, 0.4 ) );
    bitume *= 0.82 + 0.36 * large;
    vec2 k = floor( p / 7.3 ), f = fract( p / 7.3 );
    float rustine = step( 0.9, alea2( k ) ) * step( 0.18, f.x ) * step( f.x, 0.34 + 0.4 * alea2( k + 3.0 ) ) * step( 0.25, f.y ) * step( f.y, 0.4 + 0.4 * alea2( k + 7.0 ) );
    bitume *= 1.0 - 0.28 * rustine * ( 1.0 - au.x ); // l'autoroute est neuve : ni rustines ni fissures
    float vieux = smoothstep( 0.6, 0.78, bosses( p * 0.13 + 31.0 ) ) * ( 1.0 - loin ) * ( 1.0 - au.x );
    if ( vieux > 0.0 ) bitume *= 1.0 - 0.38 * smoothstep( 0.008, 0.002, abs( bosses( p * 0.42 + bosses( p * 1.9 ) * 0.34 ) - 0.5 ) ) * vieux;
    // caniveau
    float bord = smoothstep( 0.98, 0.55, M.r ) * smoothstep( 0.0, 0.35, M.g );
    bitume *= 1.0 - 0.38 * bord;
    c = mix( c, bitume, r );
    }
    diffuseColor.rgb = c * texture2D( uOmbre, q ).r;
    rugSol = mix( mix( 1.0, 0.82, v ), 0.80 + 0.12 * large, r );
    relSol = r > 0.5 ? bosse( p, ${K.bitume}.0, ${TAILLE[K.bitume].toFixed(2)} ) : v > 0.5 ? bosse( p, ${K.paves}.0, 2.0 ) : b > 0.5 ? bosse( p, ${K.gravier}.0, ${TAILLE[K.gravier].toFixed(2)} ) : bosse( p, ${K.herbe}.0, ${TAILLE[K.herbe].toFixed(2)} );
    relSol.xy = mix( relSol.xy, vec2( 0.5 ), loin );
  }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rugSol;')
      .replace('#include <normal_fragment_maps>', low ? '' : 'normal = normalize( ( viewMatrix * vec4( normalize( vec3( ( relSol.x * 2.0 - 1.0 ), 1.0, ( relSol.y * 2.0 - 1.0 ) ) ), 0.0 ) ).xyz );');
  };
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(4400, 4400).rotateX(-Math.PI / 2), sol);
  plan.receiveShadow = true;
  scene.add(plan);

  // ---------- Peinture au sol ----------
  {
    const n = lignes.length, P = new Float32Array(n * 12), Co = new Float32Array(n * 12), N = new Float32Array(n * 12), I = new Uint32Array(n * 6), c = new THREE.Color();
    lignes.forEach(([ax, az, bx, bz, w, col], i) => {
      const l = Math.hypot(bx - ax, bz - az) || 1, nx = (-(bz - az) / l) * (w / 2), nz = ((bx - ax) / l) * (w / 2);
      P.set([ax + nx, 0, az + nz, bx + nx, 0, bz + nz, bx - nx, 0, bz - nz, ax - nx, 0, az - nz], i * 12);
      c.set(col);
      for (let k = 0; k < 4; k++) { Co.set([c.r, c.g, c.b], i * 12 + k * 3); N[i * 12 + k * 3 + 1] = 1; }
      I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(Co, 3));
    geo.setIndex(new THREE.BufferAttribute(I, 1));
    const peinture = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    peinture.onBeforeCompile = (s) => {
      s.uniforms.uCoul = uniforms.uCoul;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSol;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSol = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray uCoul;\nvarying vec2 vSol;\n${BRUIT}`)
        .replace('#include <map_fragment>', /* glsl */`
  float gr = texture( uCoul, vec3( vSol / ${TAILLE[K.bitume].toFixed(2)}, ${K.bitume}.0 ) ).r, us = bosses( vSol * 1.3 ) * 0.6 + bosses( vSol * 5.1 ) * 0.4;
  diffuseColor.rgb *= 0.72 + 0.2 * gr;
  diffuseColor.a = 0.95 - 0.75 * smoothstep( 0.6, 0.82, us + ( gr - 0.5 ) * 0.5 );`)
        // la face du dessous ne se voit jamais : la normale reste vers le haut
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ); vec3 nonPerturbedNormal = normal;');
    };
    const mesh = new THREE.Mesh(geo, peinture);
    mesh.position.y = 0.012;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    scene.add(mesh);
  }

  // ---------- Touffes d'herbe autour de la caméra ----------
  // Une grille de touffes qui suit la caméra (calculée par la carte graphique) ; elles disparaissent hors de l'herbe.
  const R = low ? 26 : 44, NB = low ? 5000 : 22000;
  const touffe = new THREE.BufferGeometry(), pos = [], uv = [];
  for (let i = 0; i < 2; i++) {
    const a = (i * Math.PI) / 2, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5;
    for (const [k, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { pos.push(k * c, y, k * s); uv.push(k * 0.5 + 0.5, y); }
  }
  touffe.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  touffe.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const ig = new THREE.InstancedBufferGeometry().copy(touffe), D = new Float32Array(NB * 4);
  let gr = 5;
  const alea = () => { gr = (Math.imul(gr, 1664525) + 1013904223) >>> 0; return gr / 4294967296; };
  for (let i = 0; i < NB * 4; i++) D[i] = alea();
  ig.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4));
  ig.instanceCount = NB;
  const brins = document.createElement('canvas');
  brins.width = 128; brins.height = 64;
  const bg = brins.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x = 10 + alea() * 108, h = 26 + alea() * 36, p = (alea() - 0.5) * 34, w = 2.2 + alea() * 2.4, l = 120 + alea() * 110;
    bg.fillStyle = `rgb(${l * 0.92},${l},${l * 0.7})`;
    bg.beginPath(); bg.moveTo(x - w, 64); bg.quadraticCurveTo(x - w * 0.3 + p * 0.3, 64 - h * 0.6, x + p, 64 - h); bg.quadraticCurveTo(x + w + p * 0.3, 64 - h * 0.6, x + w, 64); bg.fill();
  }
  const mh = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uBrins: { value: carte(brins, true, 1) }, uMasque: uniforms.uMasque, uTeinte: uniforms.uTeinte, uOmbre: uniforms.uOmbre, uTemps: uniforms.uTemps, uFoule: { value: traces.texture } },
    vertexShader: /* glsl */`
attribute vec4 aD; uniform sampler2D uMasque; uniform sampler2D uTeinte; uniform sampler2D uOmbre; uniform sampler2D uFoule; uniform float uTemps;
varying vec2 vU; varying vec3 vC; varying vec4 vFl;
#include <common>
#include <fog_pars_vertex>
${BRUIT}${AUTO_GLSL}
void main() {
  float S = ${(R * 2).toFixed(1)};
  vec2 c = cameraPosition.xz, p = c + mod( aD.xy * S - c, S ) - S * 0.5;
  vec2 q = p / ${WORLD.toFixed(1)} + 0.5;
  vec3 M = textureLod( uMasque, q, 1.0 ).rgb;
  float d = length( p - c ), taille = step( M.r + M.g + M.b, 0.02 ) * step( ${(AUTO.w / 2 + 2.2).toFixed(1)}, ecartAuto( p ) ) * smoothstep( ${R.toFixed(1)}, ${(R * 0.6).toFixed(1)}, d ) * step( 0.25, bosses( p * 0.35 ) + aD.w * 0.4 );
  taille *= step( max( abs( p.x ), abs( p.y ) ), ${HALF.toFixed(1)} );
  // fleurs des champs, par taches
  float pre = smoothstep( 0.52, 0.66, bosses( p * 0.045 + 70.0 ) ), fl = step( 0.86, fract( aD.w * 17.3 + aD.z * 7.1 ) ) * pre, qc = fract( aD.x * 31.0 );
  vFl = vec4( qc < 0.4 ? vec3( 0.62, 0.05, 0.03 ) : qc < 0.75 ? vec3( 0.8, 0.8, 0.74 ) : vec3( 0.75, 0.55, 0.04 ), fl );
  float a = aD.z * 6.283, h = ( 0.16 + 0.24 * aD.w + 0.12 * fl ) * taille * ( 1.0 - 0.8 * textureLod( uFoule, q, 0.0 ).r ), l = ( 0.4 + 0.35 * aD.z ) * taille;
  vec3 w = vec3( position.x * cos( a ) - position.z * sin( a ), position.y, position.x * sin( a ) + position.z * cos( a ) );
  w = vec3( p.x, 0.0, p.y ) + w * vec3( l, h, l );
  w.x += position.y * 0.05 * taille * sin( uTemps * 1.7 + p.x * 0.4 + p.y * 0.3 );
  vU = vec2( uv.x, 1.0 - uv.y );
  float large = bosses( p * 0.09 ) * 0.6 + bosses( p * 0.31 + 9.0 ) * 0.4;
  vec3 T = textureLod( uTeinte, q, 0.0 ).rgb;
  vC = mix( vec3( dot( T, vec3( 0.33 ) ) ), T, 0.72 ) * vec3( 0.92, 0.80, 0.62 ) * mix( vec3( 1.12, 1.0, 0.72 ), vec3( 0.82, 0.98, 0.86 ), smoothstep( 0.3, 0.7, large ) ) * ( 0.55 + 0.75 * position.y ) * ( 0.8 + 0.4 * aD.w ) * textureLod( uOmbre, q, 0.0 ).r;
  vec4 mvPosition = viewMatrix * vec4( w, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,
    fragmentShader: /* glsl */`
uniform sampler2D uBrins; varying vec2 vU; varying vec3 vC; varying vec4 vFl;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec4 t = texture2D( uBrins, vU );
  if ( t.a < 0.45 ) discard;
  vec3 cb = t.rgb * vC * 1.9;
  if ( vFl.a > 0.5 ) { vec2 pt = fract( vU * vec2( 5.0, 3.4 ) + vec2( 0.0, 0.2 ) ) - 0.5; if ( vU.y < 0.52 && dot( pt, pt ) < 0.13 ) cb = vFl.rgb * ( 0.7 + 0.5 * t.g ); }
  gl_FragColor = vec4( cb, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`,
  });
  const herbe = new THREE.Mesh(ig, mh);
  herbe.frustumCulled = false;
  scene.add(herbe);
  return { sol: plan, temps(t) { uniforms.uTemps.value = t; } };
}
