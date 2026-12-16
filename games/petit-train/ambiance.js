// Heure, lumière et temps qu'il fait : ciel (jour, crépuscule, nuit étoilée, orage), lampadaires, phares, fenêtres
// allumées et sol mouillé. Aucune vraie lampe three.js : des centaines de lampadaires sont peints dans une petite image
// vue du dessus (« carte des lampes »), lue par tous les matériaux. Coût fixe, quel que soit le nombre de lampes.
// À importer avant de créer les matériaux. Visuel seulement.
import { THREE } from '@kit/three.js';

const CARTE = 256; // pixels
const COTE = 400; // m couverts par la carte
const vide = document.createElement('canvas');
vide.width = vide.height = CARTE;
const pinceau = vide.getContext('2d');
pinceau.fillStyle = '#000';
pinceau.fillRect(0, 0, CARTE, CARTE);
const carte = new THREE.CanvasTexture(vide);
carte.flipY = false;
carte.generateMipmaps = false;
carte.minFilter = THREE.LinearFilter;

// Valeurs partagées par tous les matériaux
export const U = {
  aLampes: { value: carte },
  aCadre: { value: new THREE.Vector4(0, 0, 1 / COTE, 0) }, // coin x, coin z, 1 / côté, force
  aPhareP: { value: new THREE.Vector3() },
  aPhareD: { value: new THREE.Vector3(0, 0, -1) },
  aPhareC: { value: new THREE.Color(0, 0, 0) },
  aTemps: { value: new THREE.Vector4() }, // sol mouillé, temps (s), nuit, pluie en cours
  aFenetre: { value: new THREE.Vector3(0, 0.4, 0.9) }, // force, part de fenêtres allumées (maisons, gares)
  aFond: { value: new THREE.Color(1, 1, 1) }, // lumière ambiante des objets peints (arbres, fils)
};

export const SOLEIL = { value: new THREE.Vector4(0, 1, 0, 1) }; // direction du soleil, part de lumière directe

export const PARS_LUMIERE = /* glsl */`
uniform sampler2D aLampes;
uniform vec4 aCadre;
uniform vec3 aPhareP;
uniform vec3 aPhareD;
uniform vec3 aPhareC;
uniform vec4 aTemps;
uniform vec3 aFenetre;
uniform vec3 aFond;
vec3 lampesEn( vec2 p ) {
	vec2 q = ( p - aCadre.xy ) * aCadre.z;
	if ( q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 ) return vec3( 0.0 );
	vec3 c = texture2D( aLampes, q ).rgb;
	return c * c * aCadre.w;
}
vec3 phareEn( vec3 p, vec3 n ) {
	vec3 v = p - aPhareP;
	float d = length( v );
	v /= max( d, 0.01 );
	float c = dot( v, aPhareD );
	float cone = smoothstep( 0.86, 0.985, c ) * 0.22 + smoothstep( 0.975, 0.9995, c );
	return aPhareC * cone * ( 0.12 + 0.88 * max( - dot( n, v ), 0.0 ) ) / ( 1.0 + d * d * 0.0011 );
}
float alea2( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float bosses( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( alea2( i ), alea2( i + vec2( 1., 0. ) ), f.x ), mix( alea2( i + vec2( 0., 1. ) ), alea2( i + vec2( 1., 1. ) ), f.x ), f.y );
}
`;
const C = THREE.ShaderChunk;
C.lights_pars_begin = PARS_LUMIERE + C.lights_pars_begin;
// sol mouillé : plus sombre, plus brillant ; flaques sur les surfaces marquées FLAQUES
C.emissivemap_fragment += /* glsl */`
#if ( defined( STANDARD ) || defined( LAMBERT ) ) && ! defined( CABINE )
	vec3 aPos = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz;
	#ifdef USURE
	{ // 1 bitume, 2 dalles, 3 murs de béton : rustines, fissures, traces, mousse
		vec3 uN = ( vec4( normal, 0.0 ) * viewMatrix ).xyz;
		float uD = length( vViewPosition ), uPres = 1.0 - smoothstep( 35.0, 110.0, uD );
		vec2 uP = mat2( 0.83, 0.56, -0.56, 0.83 ) * aPos.xz;
		float uG = bosses( uP * 0.35 ), uF = bosses( uP * 2.3 );
		#if USURE == 1
			diffuseColor.rgb *= 0.86 + 0.26 * uG;
			vec2 uC = floor( uP / vec2( 5.3, 3.1 ) ), uQ = fract( uP / vec2( 5.3, 3.1 ) ), uT = vec2( alea2( uC + 3.0 ), alea2( uC + 8.0 ) );
			vec2 uB = abs( uQ - 0.5 ) - ( 0.14 + 0.3 * uT );
			float uR = step( 0.86, alea2( uC ) ) * ( 1.0 - smoothstep( 0.0, 0.02 + uD * 0.0006, max( uB.x, uB.y ) ) );
			diffuseColor.rgb *= 1.0 - uR * ( uT.x > 0.5 ? 0.3 : -0.18 ); // rustines
			float uL = abs( bosses( uP * 0.55 + uF * 0.35 ) - 0.5 );
			diffuseColor.rgb *= 1.0 - 0.45 * uPres * ( 1.0 - smoothstep( 0.004, 0.02, uL ) ) * smoothstep( 0.45, 0.6, bosses( uP * 0.13 + 9.0 ) ); // fissures
			diffuseColor.rgb *= 1.0 - 0.35 * smoothstep( 0.8, 0.95, bosses( uP * 1.1 + 40.0 ) ) * uF; // taches d'huile
		#elif USURE == 2
			float uC = alea2( floor( uP * 2.2 ) );
			diffuseColor.rgb *= ( 0.84 + 0.24 * uG ) * ( 0.95 + 0.1 * uC );
			diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.07, 0.08, 0.04 ), 0.45 * smoothstep( 0.6, 0.92, uG * 0.55 + uF * 0.5 ) );
			diffuseColor.rgb *= 1.0 - 0.3 * uPres * step( 0.985, alea2( floor( uP * 9.0 ) ) );
		#elif USURE == 4
			// objets en couleurs : la teinte #9a6a52 est celle des murets de jardin, dessinés en briques
			if ( distance( vColor.rgb, vec3( 0.323, 0.144, 0.084 ) ) < 0.02 && abs( uN.y ) < 0.5 ) {
				vec2 bP = vec2( dot( aPos.xz, normalize( vec2( uN.z, -uN.x ) ) ) / 0.22, aPos.y / 0.075 );
				bP.x += 0.5 * mod( floor( bP.y ), 2.0 );
				vec2 bQ = fract( bP ), bL = fwidth( bP );
				float bT = alea2( floor( bP ) ), bJ = max( smoothstep( 0.05 + bL.x, 0.05, bQ.x ), smoothstep( 0.14 + bL.y, 0.14, bQ.y ) ) * ( 1.0 - smoothstep( 0.3, 0.9, bL.y ) );
				diffuseColor.rgb = mix( vec3( 0.2, 0.085, 0.055 ), vec3( 0.3, 0.15, 0.1 ), uG ) * mix( 1.0, 0.7 + 0.6 * bT, 1.0 - smoothstep( 0.4, 1.2, bL.x ) );
				diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.27, 0.25, 0.22 ), bJ * 0.75 );
				diffuseColor.rgb *= 0.65 + 0.5 * uF;
				diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.075, 0.085, 0.045 ), 0.5 * smoothstep( 0.6, 0.9, bosses( vec2( bP.x * 0.1, aPos.y * 1.5 ) ) ) );
			}
		#else
			float uV = 1.0 - abs( uN.y ), uA = aPos.x * 0.7 + aPos.z * 0.71;
			float uS = smoothstep( 0.45, 0.85, bosses( vec2( uA * 1.7, aPos.y * 0.18 ) ) ) * smoothstep( 0.35, 0.7, bosses( vec2( uA * 0.21, aPos.y * 0.3 ) ) );
			diffuseColor.rgb *= ( 0.8 + 0.3 * uG ) * ( 1.0 - 0.45 * uS * uV );
			diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.075, 0.085, 0.045 ), 0.4 * smoothstep( 0.55, 0.9, bosses( vec2( uA * 0.6, aPos.y * 0.9 ) ) * 0.6 + uF * 0.4 ) );
		#endif
	}
	#endif
	float aMouille = 0.0;
	if ( aTemps.x > 0.01 ) {
		float haut = smoothstep( 0.5, 0.95, ( vec4( normal, 0.0 ) * viewMatrix ).y );
		aMouille = aTemps.x * ( 0.25 + 0.75 * haut );
		diffuseColor.rgb *= 1.0 - 0.38 * aMouille;
		#ifdef STANDARD
			roughnessFactor = mix( roughnessFactor, roughnessFactor * 0.5, aMouille );
			#ifdef FLAQUES
				float flaque = haut * aTemps.x * smoothstep( 0.5, 0.62, bosses( aPos.xz * 0.42 ) * 0.7 + bosses( aPos.xz * 1.3 ) * 0.3 );
				roughnessFactor = mix( roughnessFactor, 0.06, flaque );
				diffuseColor.rgb *= 1.0 - 0.35 * flaque;
				vec3 nEau = vec3( 0.0, 1.0, 0.0 );
				float pres = 1.0 - smoothstep( 8.0, 30.0, length( vViewPosition ) );
				nEau.xz += ( vec2( bosses( aPos.xz * 31.0 + aTemps.y * 7.1 ), bosses( aPos.zx * 29.0 - aTemps.y * 6.3 ) ) - 0.5 ) * 0.07 * aTemps.w * pres;
				normal = normalize( mix( normal, ( viewMatrix * vec4( normalize( nEau ), 0.0 ) ).xyz, flaque ) );
				aMouille = mix( aMouille * 0.35, 1.0, flaque );
			#endif
		#endif
	}
#endif
`;
// lampadaires et phares
C.lights_fragment_end += /* glsl */`
#if defined( STANDARD ) || defined( LAMBERT )
	if ( aCadre.w + aPhareC.r > 0.001 ) {
		#ifdef CABINE
			vec3 aPos = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz;
			reflectedLight.directDiffuse += lampesEn( aPos.xz ) * 0.07 * diffuseColor.rgb * RECIPROCAL_PI;
			reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3( 1.0, 0.8, 0.56 ) * 0.035 * aTemps.z; // lueur des cadrans
		#else
			vec3 aNor = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
			vec3 aLum = lampesEn( aPos.xz + aNor.xz * 1.5 ) * ( 0.5 + 0.5 * max( aNor.y, 0.0 ) ) * ( 1.0 - smoothstep( 4.5, 9.0, aPos.y ) ) * ( 1.0 - 0.94 * smoothstep( 2.6, 3.4, aPos.y ) * smoothstep( 0.2, 0.7, aNor.y ) ); // dessus des auvents : dans l'ombre
			aLum += phareEn( aPos, aNor );
			reflectedLight.directDiffuse += aLum * diffuseColor.rgb * RECIPROCAL_PI;
			#ifdef STANDARD
				if ( aMouille > 0.02 ) { // reflet allongé des lampes sur le sol mouillé
					vec3 aVue = normalize( aPos - cameraPosition );
					vec3 aRef = reflect( aVue, aNor );
					if ( aRef.y > 0.02 ) {
						float aFre = 0.04 + 0.96 * pow( 1.0 - max( - dot( aVue, aNor ), 0.0 ), 5.0 );
						vec3 aRl = lampesEn( aPos.xz + aRef.xz * min( 4.6 / aRef.y, 45.0 ) );
						float aPart = aMouille * 0.06;
						#ifdef FLAQUES
							aPart = aMouille * 0.24;
						#endif
						reflectedLight.directSpecular += min( aRl * aRl * aFre, vec3( 2.5 ) ) * aPart;
					}
				}
			#endif
		#endif
	}
#endif
`;

// Toutes les matières reçoivent les valeurs partagées, même celles qui ont déjà leur propre onBeforeCompile
// brume d'hiver : les lointains pâlissent peu à peu, puis se fondent à la limite de vue
C.fog_fragment = /* glsl */`
#ifdef USE_FOG
	float fogFactor = 1.0 - ( 1.0 - smoothstep( fogNear, fogFar, vFogDepth ) ) * exp( - vFogDepth * 1.25 / fogFar );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif
`;
const FEN_V = '\nvarying float vFen;\n';
const FEN_F = /* glsl */`
#ifdef USE_MAP
{
	vec2 tF = vec2( textureSize( uFen, 0 ) );
	vec2 fF = fract( vMapUv );
	float idF = texelFetch( uFen, ivec2( fF * tF ), 0 ).r;
	float couvF = texture2D( uFen, vMapUv ).g;
	if ( aFenetre.x > 0.001 && couvF > 0.01 ) {
		float partF = uPart > 1.5 ? 1.0 : uPart > 0.5 ? aFenetre.z : aFenetre.y;
		float hF = fract( sin( floor( idF * 255.0 + 0.5 ) * 91.73 + vFen * 571.3 ) * 4373.58 );
		float alF = mix( step( hF, partF ), partF, smoothstep( 2.0, 6.0, length( fwidth( vMapUv ) * tF ) ) );
		float tonF = fract( hF * 37.7 );
		vec3 colF = uPart > 0.5 ? vec3( 0.62, 0.53, 0.4 ) : tonF < 0.12 ? vec3( 0.55, 0.72, 1.0 ) : mix( vec3( 1.0, 0.62, 0.28 ), vec3( 1.0, 0.82, 0.52 ), tonF );
		totalEmissiveRadiance += colF * alF * couvF * aFenetre.x * ( 0.45 + 0.55 * tonF );
	}
}
#endif
`;
function brancher(m, s, r) {
  if (m.__propre) m.__propre.call(m, s, r);
  if (m.isShaderMaterial || m.isMeshDepthMaterial) return;
  Object.assign(s.uniforms, U);
  const f = m.userData.fenetres;
  if (!f) return;
  s.uniforms.uFen = { value: f.masque };
  s.uniforms.uPart = { value: f.part };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + FEN_V)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
  vFen = 0.0;
  #ifdef USE_INSTANCING
    ${f.part > 1.5 ? '' : 'vFen = fract( sin( dot( floor( instanceMatrix[3].xz ), vec2( 12.9898, 78.233 ) ) ) * 437.585 );'}
  #endif`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFen;\nuniform float uPart;' + FEN_V)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + FEN_F);
}
Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', {
  configurable: true,
  get() { const m = this; return m.__branche || Object.defineProperty(m, '__branche', { value: (s, r) => brancher(m, s, r) }).__branche; },
  set(f) { Object.defineProperty(this, '__propre', { value: f, configurable: true, writable: true }); },
});
// la clé d'une matière qui définit la sienne doit aussi distinguer les fenêtres
const cle = (m, k) => k + (m.userData.fenetres ? '|fen' + (m.userData.fenetres.part > 1.5 ? 2 : 1) : '');
Object.defineProperty(THREE.Material.prototype, 'customProgramCacheKey', {
  configurable: true,
  get() { const m = this; return () => cle(m, m.__cle ? m.__cle() : (m.__propre || '').toString()); },
  set(f) { Object.defineProperty(this, '__cle', { value: f, configurable: true, writable: true }); },
});

// ---------- Fenêtres : masque tiré de l'image des façades ----------
// Chaque carreau sombre est repéré ; les carreaux d'une même fenêtre portent le même numéro (rouge), vert = vitre.
export const vitreAtlas = (r, g, b) => r < 52 && g < 62 && b < 80 && b > r + 9;
// train : bandeau vitré des flancs, sans le dessous de caisse
export const vitreTrain = (r, g, b, x, y) => r < 30 && b > r + 7 && x < 0.57 && y > 0.262 && y < 0.43;
export function fenetres(mat, { part = 0, vitre = vitreAtlas, taille = 512 } = {}) {
  const im = mat.map.image;
  const n = taille;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0, n, n);
  const D = g.getImageData(0, 0, n, n);
  const d = D.data;
  const on = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) on[i] = d[i * 4 + 3] > 120 && vitre(d[i * 4], d[i * 4 + 1], d[i * 4 + 2], (i % n) / n, i / n / n) ? 1 : 0;
  const id = new Uint16Array(n * n);
  const R = Math.max(1, Math.round(n / 170));
  let k = 0;
  const pile = [];
  for (let i = 0; i < n * n; i++) {
    if (!on[i] || id[i]) continue;
    k++;
    id[i] = k;
    pile.push(i);
    while (pile.length) {
      const p = pile.pop(), x = p % n, y = (p / n) | 0;
      for (let b = Math.max(0, y - R); b <= Math.min(n - 1, y + R); b++) for (let a = Math.max(0, x - R); a <= Math.min(n - 1, x + R); a++) {
        const q = b * n + a;
        if (on[q] && !id[q]) { id[q] = k; pile.push(q); }
      }
    }
  }
  // numéro étalé aux voisins : le bord d'une vitre garde son numéro
  for (let i = 0; i < n * n; i++) {
    let v = id[i];
    if (!v) for (const q of [i - 1, i + 1, i - n, i + n]) if (id[q]) { v = id[q]; break; }
    d[i * 4] = v ? 1 + ((v * 73) % 254) : 0;
    d[i * 4 + 1] = on[i] * 255;
    d[i * 4 + 2] = 0;
    d[i * 4 + 3] = 255;
  }
  g.putImageData(D, 0, 0);
  const masque = new THREE.CanvasTexture(c);
  masque.flipY = mat.map.flipY;
  masque.wrapS = mat.map.wrapS;
  masque.wrapT = mat.map.wrapT;
  mat.userData.fenetres = { masque, part };
  mat.needsUpdate = true;
  return k;
}

// ---------- Objets lumineux la nuit ----------
const enseignes = []; // panneaux et vitrines : [matière, force]
export function lumineux(mat, force = 1) {
  mat.emissive = new THREE.Color('#ffffff');
  mat.emissiveMap = mat.map;
  mat.emissiveIntensity = 0;
  enseignes.push([mat, force]);
  return mat;
}
const sombres = []; // couleurs sans éclairage (fils) : [couleur, couleur de jour]
export const sombre = (mat) => { sombres.push([mat.color, mat.color.clone()]); return mat; };
export const usure = (mat, genre) => { mat.defines = { ...mat.defines, USURE: genre }; return mat; }; // 1 bitume, 2 dalles, 3 béton, 4 murets de briques
export const flaques = (mat) => { mat.defines = { ...mat.defines, FLAQUES: 1 }; return mat; };

// ---------- Lampes ----------
const SODIUM = [1, 0.66, 0.34], BLANC = [1, 0.95, 0.84];
const lampes = []; // x, y, z, couleur, rayon éclairé, force, halo
// rue : sodium orangé ou LED blanche selon la lampe ; quai : blanc
export function lampe(x, y, z, { type = 'rue', rayon = 15, force = 1, halo = 1 } = {}) {
  const led = type !== 'rue' || Math.abs(Math.sin(x * 0.013 + z * 0.017) * 43.7) % 1 > 0.45;
  lampes.push({ x, y, z, c: led ? BLANC : SODIUM, rayon, force, halo });
}

// ---------- Ciel ----------
const ETAPES = [ // hauteur du soleil (°), image de jour, teinte, brume, lumière du ciel, couleur, soleil, couleur, reflets, exposition
  [-12, 0.0, [0.5, 0.6, 1], '#080b13', 0.34, '#4a5c90', 0.32, '#8fa6d8', 0.035, 1.75],
  [-6, 0.05, [0.6, 0.65, 1], '#1b2233', 0.34, '#4f618f', 0.05, '#8fa6d8', 0.08, 1.6],
  [-2, 0.2, [0.95, 0.75, 0.8], '#4a4b60', 0.7, '#8792b4', 0.0, '#ff8a50', 0.24, 1.35],
  [1, 0.42, [1, 0.76, 0.64], '#a08a88', 1.0, '#c3b9c2', 0.75, '#ff9a55', 0.45, 1.15],
  [5, 0.66, [1, 0.87, 0.75], '#c4b5a9', 1.1, '#cfd2d8', 1.9, '#ffb874', 0.58, 1.1],
  [13, 0.9, [1, 0.965, 0.91], '#c6ccd0', 1.35, '#d3deea', 3.4, '#ffd3a2', 0.72, 1.2],
  [20, 0.94, [1, 0.98, 0.94], '#c9d0d6', 1.45, '#d8e4ef', 3.1, '#ffdeb6', 0.75, 1.15],
  [30, 1, [1, 1, 1], '#cbd3db', 1.5, '#dce8f2', 2.8, '#ffe7c2', 0.8, 1.1],
].map((e) => e.map((v) => (typeof v === 'string' ? new THREE.Color(v) : Array.isArray(v) ? new THREE.Color().setRGB(...v, THREE.LinearSRGBColorSpace) : v)));

const VS_CIEL = 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = p.xyww; }';
const FS_CIEL = /* glsl */`
varying vec3 vD;
uniform sampler2D uPhoto;
uniform vec3 uTeinte, uBrume, uLueur, uSoleil, uLune, uHaut;
uniform float uEtoiles, uCouvert, uVoile, uEclair, uTemps;
uniform vec2 uEclairD;
float h3( vec3 p ) { return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ); }
float b2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
	float a = h3( vec3( i, 1. ) ), b = h3( vec3( i + vec2( 1., 0. ), 1. ) ), c = h3( vec3( i + vec2( 0., 1. ), 1. ) ), d = h3( vec3( i + 1., 1. ) );
	return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y ); }
void main() {
	vec3 d = normalize( vD );
	float h = max( d.y, 0.0 );
	vec2 uv = vec2( atan( d.z, d.x ) * 0.15915494 + 0.5, asin( clamp( d.y, -1., 1. ) ) * 0.31830989 + 0.5 );
	vec3 photo = textureLod( uPhoto, uv, 0.0 ).rgb;
	vec3 c = photo * uTeinte + uHaut * smoothstep( 0.0, 0.5, h );
	// étoiles et lune, derrière les nuages de la photo
	float nuage = smoothstep( 0.35, 0.8, photo.r );
	if ( uEtoiles > 0.01 ) {
		vec3 g = floor( d * 190.0 ), q = fract( d * 190.0 ) - 0.5;
		float s = h3( g );
		float e = step( 0.9945, s ) * smoothstep( 0.45, 0.08, length( q ) ) * ( 0.35 + 0.65 * fract( s * 5171.0 ) );
		e *= 0.8 + 0.2 * sin( uTemps * 3.0 + s * 900.0 );
		c += vec3( 0.85, 0.9, 1.0 ) * e * uEtoiles * smoothstep( 0.03, 0.25, h ) * ( 1.0 - 0.75 * nuage );
		float l = dot( d, uLune );
		float disque = smoothstep( 0.99985, 0.99989, l );
		vec3 pl = d * 260.0;
		c = mix( c, vec3( 0.95, 0.93, 0.85 ) * ( 0.72 + 0.28 * b2( pl.xy ) ), disque * uEtoiles );
		c += vec3( 0.4, 0.48, 0.65 ) * ( pow( max( l, 0.0 ), 900.0 ) * 0.35 + pow( max( l, 0.0 ), 60.0 ) * 0.07 ) * uEtoiles;
	}
	// lueur du couchant ou du levant
	float a = max( dot( normalize( d.xz + 1e-4 ), normalize( uSoleil.xz + 1e-4 ) ), 0.0 );
	c += uLueur * ( pow( a, 3.0 ) * exp( - h * 5.5 ) + 0.25 * exp( - h * 9.0 ) );
	// plafond de nuages de pluie
	float n = b2( d.xz / ( h + 0.14 ) * 1.6 + uTemps * 0.006 ) * 0.6 + b2( d.xz / ( h + 0.14 ) * 4.3 - uTemps * 0.01 ) * 0.4;
	c = mix( c, uBrume * ( 0.72 + 0.5 * n ), uCouvert );
	if ( uEclair > 0.001 ) c += vec3( 0.4, 0.45, 0.62 ) * uEclair * ( 0.15 + 0.9 * pow( max( dot( normalize( d.xz + 1e-4 ), uEclairD ), 0.0 ), 4.0 ) ) * ( 0.5 + n );
	c = mix( c, uBrume, max( uVoile, exp( - max( d.y, 0.0 ) * 26.0 ) * 0.85 ) );
	gl_FragColor = vec4( c, 1.0 );
	#include <colorspace_fragment>
}`;

// Position du soleil (°) : latitude de la ligne, jour de l'année, heure légale belge (s)
export function soleil(heure, jour = 130, ete = true) {
  const dec = 0.4093 * Math.sin((2 * Math.PI * (jour - 81)) / 365);
  const H = ((heure / 3600 - (ete ? 13.73 : 12.73)) / 24) * 2 * Math.PI;
  const la = 0.8811;
  const s = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H);
  const az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.cos(la) * Math.sin(dec) - Math.sin(la) * Math.cos(dec) * Math.cos(H)); // depuis le nord, vers l'est
  return { hauteur: (Math.asin(s) * 180) / Math.PI, azimut: az };
}

export function createAmbiance({ three, skyTex, rot, portee, low }) {
  const { scene, renderer, sun, hemi } = three;
  const u = {
    uPhoto: { value: skyTex }, uTeinte: { value: new THREE.Color(1, 1, 1) }, uBrume: { value: new THREE.Color() }, uLueur: { value: new THREE.Color(0, 0, 0) },
    uSoleil: { value: new THREE.Vector3(1, 1, 0) }, uLune: { value: new THREE.Vector3(-0.45, 0.42, -0.79).normalize() }, uHaut: { value: new THREE.Color(0, 0, 0) },
    uEtoiles: { value: 0 }, uCouvert: { value: 0 }, uVoile: { value: 0 }, uEclair: { value: 0 }, uTemps: { value: 0 }, uEclairD: { value: new THREE.Vector2(0, -1) },
  };
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS_CIEL, fragmentShader: FS_CIEL, side: THREE.BackSide, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
  ciel.frustumCulled = false;
  ciel.renderOrder = -100;
  ciel.userData.roulant = true;
  scene.background = null;
  scene.add(ciel);

  // ---------- Halos : points lumineux additifs ----------
  const MAX = low ? 500 : 1400;
  const MOB = 160; // places réservées aux lumières qui bougent
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array((MAX + MOB) * 3), coul = new Float32Array((MAX + MOB) * 3), tail = new Float32Array(MAX + MOB);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(coul, 3));
  g.setAttribute('taille', new THREE.BufferAttribute(tail, 1));
  const uh = { uH: { value: 800 }, uForce: { value: 0 }, uLoin: { value: 2000 }, uVoile: { value: 0 } };
  const halos = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: uh, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute float taille; attribute vec3 color; varying vec3 vC; uniform float uH, uForce, uLoin, uVoile;
      void main() { vec4 p = modelViewMatrix * vec4( position, 1.0 ); float d = max( -p.z, 0.1 );
        float px = taille * ( 1.0 + uVoile * 1.6 ) * uH * projectionMatrix[1][1] / d;
        float m = max( px, 2.6 );
        vC = color * uForce * min( 1.0, px * px / ( m * m ) * 2.2 ) * exp( - pow( d / uLoin * 1.4, 1.5 ) );
        p.z += min( 0.5, d * 0.3 ); gl_Position = projectionMatrix * p; gl_PointSize = min( m, uH * 0.35 ); if ( taille <= 0.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }`,
    fragmentShader: `varying vec3 vC; void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0; if ( r > 1.0 ) discard;
        float a = exp( - r * r * 34.0 ) * 1.5 + exp( - r * r * 5.0 ) * 0.28 * ( 1.0 - r ); gl_FragColor = vec4( vC * a, 1.0 ); }`,
  }));
  halos.frustumCulled = false;
  halos.renderOrder = 6;
  halos.visible = false;
  halos.userData.roulant = true;
  scene.add(halos);

  let cx = 1e9, cz = 1e9, mob = 0, nPres = 0, forcePeinte = -1;
  function peindre(x, z, fx, fz) {
    cx = x; cz = z;
    const X0 = x + fx * 130 - COTE / 2, Z0 = z + fz * 130 - COTE / 2;
    const k = CARTE / COTE;
    pinceau.globalCompositeOperation = 'source-over';
    pinceau.fillStyle = '#000';
    pinceau.fillRect(0, 0, CARTE, CARTE);
    pinceau.globalCompositeOperation = 'lighter';
    const pres = [];
    for (const l of lampes) {
      const dx = l.x - x, dz = l.z - z, av = dx * fx + dz * fz;
      if (av < -120 || av > portee || Math.abs(dx * fz - dz * fx) > 900) continue;
      if (l.halo) pres.push([dx * dx + dz * dz, l]);
      const a = (l.x - X0) * k, b = (l.z - Z0) * k, r = l.rayon * k;
      if (a < -r || b < -r || a > CARTE + r || b > CARTE + r) continue;
      const d = pinceau.createRadialGradient(a, b, 0, a, b, r);
      const t = (f) => `rgb(${l.c.map((v) => Math.round(Math.sqrt(v * f * l.force) * 200)).join()})`;
      d.addColorStop(0, t(1)); d.addColorStop(0.25, t(0.62)); d.addColorStop(0.5, t(0.2)); d.addColorStop(0.78, t(0.03)); d.addColorStop(1, '#000');
      pinceau.fillStyle = d;
      pinceau.fillRect(a - r, b - r, 2 * r, 2 * r);
    }
    carte.needsUpdate = true;
    U.aCadre.value.x = X0;
    U.aCadre.value.y = Z0;
    if (pres.length > MAX) pres.sort((a, b) => a[0] - b[0]).length = MAX;
    tail.fill(0, MOB);
    pres.forEach(([, l], i) => {
      const j = MOB + i;
      pos.set([l.x, l.y, l.z], j * 3);
      coul.set(l.c, j * 3);
      tail[j] = 0.85 * l.halo;
    });
    for (const a of Object.values(g.attributes)) a.needsUpdate = true;
    nPres = pres.length;
  }
  // lumière mobile de l'image en cours (voitures, trains)
  function mobile(x, y, z, r, v, b, t = 1) {
    if (mob >= MOB) return;
    pos[mob * 3] = x; pos[mob * 3 + 1] = y; pos[mob * 3 + 2] = z;
    coul[mob * 3] = r; coul[mob * 3 + 1] = v; coul[mob * 3 + 2] = b;
    tail[mob++] = t;
  }

  // signal ferroviaire : LED très vives, visibles de loin, de jour comme de nuit
  const feu = (x, y, z, c, dist) => { const f = (1 + 1.6 * A.nuit) / uh.uForce.value; mobile(x, y, z, c.r * f, c.g * f, c.b * f, Math.min(22, Math.max(1.2 + 0.8 * A.nuit, dist * (0.015 + 0.02 * A.nuit)))); };

  // ---------- Éclair : ligne brisée dans le ciel ----------
  const NB = 26;
  const eclG = new THREE.BufferGeometry();
  eclG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NB * 18), 3));
  const eclM = new THREE.MeshBasicMaterial({ color: '#dfe6ff', transparent: true, opacity: 0, fog: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const eclair = new THREE.Mesh(eclG, eclM);
  eclair.frustumCulled = false;
  eclair.visible = false;
  eclair.userData.roulant = true;
  scene.add(eclair);
  function tracerEclair(x, z, ang, dist, alea) {
    const P = eclG.attributes.position.array;
    const rx = -Math.sin(ang), rz = Math.cos(ang); // travers de la ligne de vue
    const X = x + Math.cos(ang) * dist, Z = z + Math.sin(ang) * dist;
    let a = 0, y = dist * 0.42, k = 0;
    const seg = (a0, y0, a1, y1, w) => {
      const q = (s, h) => [X + rx * s, h, Z + rz * s];
      for (const p of [q(a0 - w, y0), q(a0 + w, y0), q(a1 + w, y1), q(a0 - w, y0), q(a1 + w, y1), q(a1 - w, y1)]) { P.set(p, k); k += 3; }
    };
    const n = 18, pas = y / n;
    for (let i = 0; i < n; i++) {
      const b = a + (alea() - 0.5) * pas * 1.7;
      seg(a, y, b, y - pas, dist * 0.0011);
      if ((i === 6 || i === 10) && k < (NB - 5) * 18) { let c = b, h = y - pas; const s = alea() < 0.5 ? -1 : 1; for (let j = 0; j < 4; j++) { const e = c + s * pas * (0.5 + alea()); seg(c, h, e, h - pas * 0.7, dist * 0.0006); c = e; h -= pas * 0.7; } }
      a = b; y -= pas;
    }
    P.fill(0, k);
    eclG.attributes.position.needsUpdate = true;
    u.uEclairD.value.set(Math.cos(ang), Math.sin(ang));
  }

  const A = { nuit: 0, lampes: 0, hauteur: 45, clarte: 1, flash: 0, mobile, feu, tracerEclair, halos, u, lampes };
  const c1 = new THREE.Color(), c2 = new THREE.Color(), dir = new THREE.Vector3(), gris = new THREE.Color('#8e979f'), orageC = new THREE.Color('#5d656e'), brouC = new THREE.Color('#b4babe');
  // e : { heure (s), jour, ete, pluie 0..1, brume 0..1, orage 0..1, mouille 0..1, flash 0..1, phares 0..2, cycle }
  // cam : caméra ; F : repère de la voie à l'avant du train ; cible : centre des ombres
  A.regler = (e, dt, cam, F, cible) => {
    const s = soleil(e.heure, e.jour, e.ete);
    const h = (A.hauteur = s.hauteur);
    let i = 1;
    while (i < ETAPES.length - 1 && ETAPES[i][0] < h) i++;
    const a = ETAPES[i - 1], b = ETAPES[i], k = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
    const v = (n) => a[n] + (b[n] - a[n]) * k;
    const nuit = (A.nuit = THREE.MathUtils.smoothstep(-h, -3, 6));
    const C0 = Math.min(1, e.pluie * 1.25), or = e.orage, br = e.brume;
    const couvert = Math.max(C0, br * 0.9);
    // direction du soleil dans le repère du jeu (x, z) ; la lune éclaire la nuit
    const ex = Math.sin(s.azimut), no = Math.cos(s.azimut);
    const hs = Math.max(h, 7) * Math.PI / 180;
    const deJour = h > -2.5;
    if (deJour) dir.set((ex * rot.fn - no * rot.fe) * Math.cos(hs), Math.sin(hs), -(ex * rot.fe + no * rot.fn) * Math.cos(hs));
    else dir.copy(u.uLune.value);
    u.uSoleil.value.set(ex * rot.fn - no * rot.fe, 0, -(ex * rot.fe + no * rot.fn));
    sun.position.copy(cible).addScaledVector(dir, 170);
    sun.target.position.copy(cible);
    // brume et fond : la pluie grise, l'orage assombrit
    const lum = (0.04 + 0.96 * v(1)) * (1 - 0.4 * or);
    const brume = c1.lerpColors(a[3], b[3], k);
    c2.copy(gris).lerp(orageC, or).lerp(brouC, br);
    c2.multiplyScalar(lum * 0.9 + 0.1 * nuit * 0.12);
    brume.lerp(c2, couvert);
    if (e.flash > 0) brume.lerp(c2.set('#aab4d0'), e.flash * 0.45);
    if (br > 0.01 && e.phares) brume.lerp(c2.set('#6b6a62'), 0.07 * br * nuit * e.phares); // halo des phares dans le brouillard
    scene.fog.color.copy(brume);
    const clair = 1 - Math.min(1, e.pluie * 1.1);
    scene.fog.near = (250 * clair + 50 * (1 - clair)) * (1 - br) + 4 * br;
    scene.fog.far = (portee + (Math.min(portee, 750 - 200 * or) - portee) * (1 - clair)) * (1 - br) + 230 * br;
    u.uBrume.value.copy(brume);
    u.uTeinte.value.lerpColors(a[2], b[2], k).multiplyScalar(v(1) * v(1));
    u.uHaut.value.set('#0b1430').multiplyScalar(0.35 * (1 - v(1)));
    const soir = Math.exp(-((h + 1.5) ** 2) / 26);
    u.uLueur.value.set(low ? '#ff7a32' : '#ff9f66').multiplyScalar(soir * (low ? 0.75 : 0.3) * (1 - couvert));
    u.uEtoiles.value = THREE.MathUtils.smoothstep(-h, 4, 11) * (1 - couvert);
    u.uCouvert.value = C0 * 0.97;
    u.uVoile.value = br;
    u.uEclair.value = e.flash;
    u.uTemps.value = (u.uTemps.value + dt) % 3600;
    // lumières
    const ass = 1 - 0.45 * or;
    hemi.color.lerpColors(a[5], b[5], k);
    hemi.intensity = v(4) * (1 - 0.25 * couvert) * ass + e.flash * 2.2;
    hemi.groundColor.set('#5d5a48').multiplyScalar(1 - 0.5 * nuit);
    sun.color.lerpColors(a[7], b[7], k);
    sun.intensity = (deJour ? (h > -2 ? v(6) : 0) : v(6)) * (1 - 0.85 * couvert);
    SOLEIL.value.set(dir.x, dir.y, dir.z, Math.min(1, sun.intensity / 2.6));
    scene.environmentIntensity = v(8) * (1 - 0.4 * couvert) * ass + e.flash * 0.25;
    renderer.toneMappingExposure = v(9);
    A.clarte = Math.min(1, v(1) * (1 - 0.35 * C0) * ass + 0.04);
    // lampadaires et fenêtres : allumés au crépuscule et sous l'orage
    const L = (A.lampes = Math.max(THREE.MathUtils.smoothstep(-h, -2.5, 1.5), or * 0.55, br * 0.3));
    U.aCadre.value.w = L * 3.2 * (0.35 + 0.65 * nuit);
    const hh = (e.heure / 3600) % 24;
    const veille = hh > 12 ? 1 - THREE.MathUtils.smoothstep(hh, 21.5, 24.5) * 0.75 : 0.06 + 0.5 * THREE.MathUtils.smoothstep(hh, 5, 7);
    U.aFenetre.value.set(L * (0.25 + 0.5 * nuit), 0.6 * veille, 0.9);
    for (const [m, f] of enseignes) m.emissiveIntensity = f * (0.12 * L + 0.75 * nuit);
    const fond = U.aFond.value;
    fond.lerpColors(a[2], b[2], k).multiplyScalar(0.035 + 0.965 * v(1)).multiplyScalar((1 - 0.5 * C0) * ass);
    if (e.flash > 0) fond.lerp(c2.set('#b8c2e0'), e.flash * 0.6);
    for (const [c, j] of sombres) c.copy(j).multiply(fond);
    // phares : codes (1) ou pleins (2)
    U.aPhareP.value.set(F.x - F.fx * 0.5, 1.75, F.z - F.fz * 0.5);
    U.aPhareD.value.set(F.fx, -0.012, F.fz).normalize();
    U.aPhareC.value.setRGB(1, 0.95, 0.84).multiplyScalar([0, 7, 26][e.phares] * (0.04 + 0.96 * Math.max(nuit, 0.25 * Math.max(or, br))));
    U.aTemps.value.set(e.mouille, u.uTemps.value, nuit, e.pluie);
    // halos
    halos.visible = true;
    uh.uForce.value = Math.max(0.05, L * (0.35 + 0.65 * nuit));
    uh.uLoin.value = scene.fog.far;
    uh.uVoile.value = Math.max(br, 0.5 * e.pluie);
    uh.uH.value = renderer.domElement.height * 0.5;
    if (L > 0.02 && (Math.hypot(F.x - cx, F.z - cz) > 24 || forcePeinte !== lampes.length)) { forcePeinte = lampes.length; peindre(F.x, F.z, F.fx, F.fz); }
    eclair.visible = e.flash > 0.05 && e.trait;
    eclM.opacity = Math.min(1, e.flash * 1.3);
    // lumières mobiles posées depuis l'image précédente
    tail.fill(0, mob, MOB);
    for (const k2 of ['position', 'color', 'taille']) g.attributes[k2].needsUpdate = true;
    g.setDrawRange(0, L > 0.02 ? MOB + nPres : MOB);
    mob = 0;
  };
  return A;
}
