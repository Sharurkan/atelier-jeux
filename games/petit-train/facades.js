// Matière commune des maisons, magasins, jardins et rues : une pile de textures (assets/facades-*.webp, outils/facades.mjs),
// donc un seul matériau et un seul appel de dessin par morceau de ville, quel que soit le nombre de matières.
// Les vitres montrent une vraie pièce en profondeur (calculée par pixel), des rideaux, et s'allument la nuit.
import { THREE } from '@kit/three.js';

export const COUCHE = Object.fromEntries(['rouge', 'brune', 'claire', 'rose', 'peinte', 'enduit', 'pierre', 'beton', 'tuile', 'tuileVieille', 'ardoise', 'toiture', 'planches', 'bardage', 'bois', 'paves', 'terre', 'haie', 'uni', 'etal1', 'etal2', 'rideaux'].map((n, i) => [n, i]));
const TAILLE = [2.5, 1.45, 2, 2, 2, 2.4, 1.6, 2, 2, 2, 3, 2.2, 1.8, 1.5, 1, 2, 2, 1.6, 1, 4, 4, 1.6]; // m couverts par un carreau
const NB = TAILLE.length;
export const NORD = { value: new THREE.Vector2(0, -1) }; // direction du nord dans le jeu (x, z), réglée par world.js

const VERT = /* glsl */`
attribute vec4 aInfo;
varying vec2 vUvF; varying vec4 vInfo; varying vec4 vTon; varying vec3 vMonde; varying vec3 vNorM;
`;
const FRAG = /* glsl */`
precision highp sampler2DArray;
uniform sampler2DArray uCoul;
uniform sampler2DArray uRel;
uniform vec2 uNord;
varying vec2 vUvF; varying vec4 vInfo; varying vec4 vTon; varying vec3 vMonde; varying vec3 vNorM;
float ah( float n ) { return fract( sin( n * 78.233 ) * 43758.5453 ); }
vec3 relF; float lisseF; vec3 lueurF;
// pièce derrière la vitre : p = position sur la vitre (m, depuis l'axe et le plancher), d = direction vers le fond
vec3 piece( vec2 p, vec3 d, float hx, float hy, float prof, float r, float magasin ) {
	vec3 t = vec3( ( sign( d.x ) * hx - p.x ) / ( abs( d.x ) < 1e-4 ? 1e-4 : d.x ), ( ( d.y > 0.0 ? hy : 0.0 ) - p.y ) / ( abs( d.y ) < 1e-4 ? 1e-4 : d.y ), prof / max( d.z, 1e-3 ) );
	float m = min( t.x, min( t.y, t.z ) );
	vec3 q = vec3( p, 0.0 ) + d * m;
	float fond = q.z / prof;
	vec3 mur = mix( vec3( 0.78, 0.72, 0.62 ), vec3( 0.62, 0.68, 0.7 ), ah( r + 3.1 ) ) * ( 0.75 + 0.3 * ah( r + 7.7 ) );
	vec3 c;
	if ( m == t.z ) {
		c = mur;
		if ( magasin >= 0.0 ) {
			float k = mod( magasin, 4.0 );
			vec2 u = vec2( fract( q.x / 4.0 + 0.5 ), clamp( q.y / hy, 0.0, 1.0 ) );
			u = ( clamp( u, 0.01, 0.99 ) + vec2( mod( k, 2.0 ), k < 1.5 ? 0.0 : -1.0 ) ) * 0.5 + vec2( 0.0, 0.5 );
			c = textureGrad( uCoul, vec3( u, magasin < 3.5 ? ${COUCHE.etal1}.0 : ${COUCHE.etal2}.0 ), vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		} else { // meuble et tableau
			if ( q.y < 0.95 && abs( q.x - ( ah( r + 1.3 ) - 0.5 ) * hx ) < hx * 0.45 ) c *= 0.4;
			if ( abs( q.y - 1.75 ) < 0.28 && abs( q.x - ( ah( r + 5.3 ) - 0.5 ) * hx ) < 0.36 ) c = mix( c, vec3( ah( r ), ah( r + 1.0 ), ah( r + 2.0 ) ), 0.5 ) * 0.8;
		}
	} else if ( m == t.y ) c = d.y > 0.0 ? vec3( 0.85 ) : ( magasin >= 0.0 ? vec3( 0.5, 0.47, 0.43 ) : vec3( 0.36, 0.25, 0.16 ) );
	else c = magasin >= 0.0 ? vec3( 0.46, 0.44, 0.41 ) : mur * 0.82;
	return c * ( 1.0 - 0.45 * fond );
}
`;
const COULEUR = /* glsl */`
	relF = vec3( 0.5, 0.5, 0.8 ); lisseF = 0.0; lueurF = vec3( 0.0 );
	vec3 tonF = pow( vTon.rgb, vec3( 2.2 ) ) * 1.35;
	float genre = floor( vInfo.y + 0.5 ), coucheF = floor( vInfo.x + 0.5 );
	vec3 cF;
	if ( genre < 0.5 || genre > 2.5 ) {
		cF = texture( uCoul, vec3( vUvF, coucheF ) ).rgb * tonF;
		#ifdef RELIEF
			relF = texture( uRel, vec3( vUvF, coucheF ) ).rgb;
		#else
			relF.b = 0.86;
		#endif
		float tache = bosses( vec2( vMonde.x + vMonde.z, vMonde.y * 1.7 ) * 0.55 ) * 0.6 + bosses( vec2( vMonde.x - vMonde.z, vMonde.y ) * 2.1 ) * 0.4;
		cF *= ( 0.86 + 0.26 * tache ) * mix( 0.5, 1.0, vTon.a );
		if ( coucheF < 3.5 ) cF = mix( vec3( dot( cF, vec3( 0.3, 0.59, 0.11 ) ) ), cF, 0.84 ); // briques passées
		if ( abs( coucheF - ${COUCHE.haie}.0 ) < 0.5 ) cF = mix( vec3( dot( cF, vec3( 0.3, 0.59, 0.11 ) ) ), cF, 0.42 ) * vec3( 0.86, 0.8, 0.72 ); // haie en hiver
		#ifdef RELIEF
		if ( genre < 0.5 && coucheF < ${COUCHE.bois}.0 ) { // usure
			float gr = bosses( vMonde.xz * 5.3 + vMonde.y * 4.1 );
			if ( abs( vNorM.y ) < 0.3 ) {
				float a = vUvF.x * TAILLES[ int( coucheF ) ], y = vUvF.y * TAILLES[ int( coucheF ) ], lieu = vMonde.x * 0.13 + vMonde.z * 0.11;
				float coule = smoothstep( 0.52, 0.9, bosses( vec2( a * 3.1 + floor( lieu ) * 7.0, y * 0.22 ) ) ) * smoothstep( 0.3, 0.75, bosses( vec2( a * 0.4, y * 0.35 + lieu ) ) );
				cF *= 1.0 - 0.28 * coule;
				float bas = smoothstep( 1.25, -0.1, y + gr * 0.7 + bosses( vec2( a * 0.6, lieu ) ) * 0.8 );
				cF = mix( cF, cF * vec3( 0.5, 0.56, 0.44 ), bas * ( abs( coucheF - ${COUCHE.pierre}.0 ) < 0.5 ? 0.3 : 0.7 ) ); // pied de mur humide
				cF = mix( cF, vec3( dot( cF, vec3( 0.333 ) ) ) * 1.35 + 0.05, smoothstep( 0.62, 0.86, bosses( vec2( a * 0.9, y * 1.3 ) + lieu ) ) * smoothstep( 2.6, 0.9, y ) * 0.3 ); // salpêtre
			} else if ( vNorM.y > 0.3 ) {
				float ombreux = 0.5 + 0.5 * dot( normalize( vNorM.xz + 1e-5 ), uNord ), mou = bosses( vMonde.xz * 1.1 ) * 0.55 + gr * 0.45;
				cF *= 0.8 + 0.4 * bosses( vMonde.xz * 0.45 );
				cF = mix( cF, vec3( 0.075, 0.085, 0.036 ) * ( 0.7 + gr * 0.6 ), smoothstep( 0.64 - 0.2 * ombreux, 0.95 - 0.2 * ombreux, mou ) * 0.75 ); // mousse, surtout au nord
				cF = mix( cF, vec3( 0.42, 0.42, 0.36 ), smoothstep( 0.8, 0.93, bosses( vMonde.xz * 8.0 ) ) * 0.3 ); // lichen
			}
		}
		#endif
		if ( genre > 2.5 && genre < 3.5 ) lueurF = cF * ( 0.25 + 0.9 * aTemps.z ); // enseigne
		if ( genre > 3.5 ) { // mur lointain : fenêtres dessinées, en mètres
			vec2 m = floor( vInfo.zw * 255.0 + 0.5 ) * 0.1; // largeur utile, hauteur d'étage
			float n = max( 1.0, floor( m.x / 2.3 ) ), pas = m.x / n, e = max( 2.4, m.y );
			vec2 g = vUvF * ${'TAILLES'}[ int( coucheF ) ];
			vec2 k = floor( g / vec2( pas, e ) ), f = g - k * vec2( pas, e ) - vec2( pas * 0.5, e * 0.56 );
			vec2 w = fwidth( g ) * 0.7;
			vec2 cad = smoothstep( vec2( 0.58, 0.8 ) + w, vec2( 0.58, 0.8 ) - w, abs( f ) ), vit = smoothstep( vec2( 0.48, 0.7 ) + w, vec2( 0.48, 0.7 ) - w, abs( f ) );
			float net = min( 1.0, 0.9 / max( w.x * 2.0, 0.9 ) ) * step( -0.1, g.x ) * step( g.x, m.x + 0.1 );
			float r = ah( dot( k, vec2( 7.3, 3.9 ) ) + floor( vMonde.x * 0.02 ) );
			cF = mix( cF, vec3( 0.72 ), cad.x * cad.y * net );
			cF = mix( cF, mix( vec3( 0.035, 0.045, 0.055 ), vec3( 0.5, 0.48, 0.44 ), step( 0.62, r ) ), vit.x * vit.y * net );
			lueurF = mix( vec3( 1.0, 0.66, 0.34 ), vec3( 1.0, 0.85, 0.6 ), ah( r * 9.0 ) ) * vit.x * vit.y * net * step( ah( r * 31.0 ), aFenetre.y ) * aFenetre.x * 0.7;
		}
	} else {
		float r = floor( vInfo.z * 255.0 + 0.5 ), demi = vInfo.w * 12.75;
		bool mag = genre > 1.5;
		vec3 nG = normalize( vNorM ), vG = normalize( vMonde - cameraPosition ), tG = normalize( vec3( nG.z, 0.0, - nG.x ) );
		vec3 dG = vec3( dot( vG, tG ), vG.y, max( 0.02, - dot( vG, nG ) ) );
		vec3 salle;
		#ifdef RELIEF
			salle = piece( vUvF, dG, mag ? max( demi, 1.6 ) : demi + 0.9, mag ? 2.9 : 2.6, mag ? 3.4 : 3.6, r, mag ? coucheF : -1.0 );
		#else
			salle = mag ? piece( vUvF, dG, max( demi, 1.6 ), 2.9, 3.4, r, coucheF ) : vec3( 0.3, 0.27, 0.22 );
		#endif
		float voile = 0.0;
		vec3 tissu = vec3( 0.8 );
		if ( ! mag ) {
			float k = ah( r * 1.7 ), x = abs( vUvF.x ) / demi, pli = texture( uCoul, vec3( vUvF.x * 0.9, 0.5, ${COUCHE.rideaux}.0 ) ).r;
			tissu = mix( vec3( 0.86, 0.84, 0.79 ), vec3( 0.6, 0.5, 0.42 ), step( 0.72, ah( r * 2.3 ) ) * ah( r * 5.1 ) ) * ( 0.35 + 0.75 * pli );
			if ( k < 0.34 ) voile = 0.72;
			else if ( k < 0.58 ) voile = smoothstep( 0.5, 0.56, x ) * 0.97;
			else if ( k < 0.74 ) voile = smoothstep( 1.74, 1.7, vUvF.y ) * 0.85;
			else if ( k < 0.82 ) { voile = step( 1.5, vUvF.y ) * 0.97; tissu = vec3( 0.75, 0.73, 0.68 ); }
		}
		float jour = 1.0 - 0.85 * aTemps.z;
		cF = mix( salle * ( mag ? 0.2 : 0.16 ), tissu * 0.5, voile );
		relF.b = 0.07; lisseF = 1.0;
		float h = ah( r * 3.3 + 1.0 );
		if ( mag ) lueurF = salle * ( 0.3 * jour + ( h < 0.72 ? 0.55 : 0.08 ) * aTemps.z );
		else lueurF = mix( salle, tissu * 0.75, voile * 0.85 ) * mix( vec3( 1.0, 0.64, 0.32 ), vec3( 1.0, 0.84, 0.58 ), ah( r * 4.1 ) ) * step( h, aFenetre.y ) * aFenetre.x * 1.15;
	}
	diffuseColor.rgb = cF;
`;

// Charge la pile de textures et crée le matériau
export async function loadFacades({ low = false } = {}) {
  const T = low ? 256 : 512;
  const pile = async (nom, srgb) => {
    const i = await new THREE.ImageLoader().loadAsync(new URL(nom === 'couleur' ? './assets/facades-couleur.webp' : './assets/facades-relief.webp', import.meta.url).href);
    const c = document.createElement('canvas');
    c.width = T; c.height = T * NB;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(i, 0, 0, T, T * NB);
    const d = new Uint8Array(T * T * NB * 4), L = T * 4;
    for (let k = 0; k < NB; k++) { // image retournée : v vers le haut
      const s = g.getImageData(0, k * T, T, T).data;
      for (let y = 0; y < T; y++) d.set(s.subarray(y * L, y * L + L), (k * T + (T - 1 - y)) * L);
    }
    const t = new THREE.DataArrayTexture(d, T, T, NB);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = low ? 2 : 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  const [coul, rel] = await Promise.all([pile('couleur', true), low ? null : pile('relief', false)]);
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  mat.defines = { ...mat.defines, ...(low ? {} : { RELIEF: 1 }) };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uCoul = { value: coul };
    s.uniforms.uNord = NORD;
    if (rel) s.uniforms.uRel = { value: rel };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTon; attribute vec2 uvF;' + VERT)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vUvF = uvF; vInfo = vec4( aInfo.xy * 255.0, aInfo.zw ); vTon = aTon; vMonde = ( modelMatrix * vec4( position, 1.0 ) ).xyz; vNorM = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (low ? FRAG.replace('uniform sampler2DArray uRel;', '') : FRAG) + `const float TAILLES[ ${NB} ] = float[ ${NB} ]( ${TAILLE.map((v) => v.toFixed(2)).join(', ')} );\n`)
      .replace('#include <map_fragment>', COULEUR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = relF.b;')
      .replace('#include <normal_fragment_maps>', /* glsl */`
#ifdef RELIEF
	if ( lisseF < 0.5 ) {
		vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition );
		vec2 s0 = dFdx( vUvF ), s1 = dFdy( vUvF );
		vec3 a = cross( q1, normal ), b = cross( normal, q0 ), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y;
		float det = max( dot( T, T ), dot( B, B ) ), k = det == 0.0 ? 0.0 : inversesqrt( det );
		vec2 n2 = ( relF.xy * 2.0 - 1.0 ) * 1.25;
		normal = normalize( T * k * n2.x + B * k * n2.y + normal * sqrt( max( 0.1, 1.0 - dot( n2, n2 ) ) ) );
	}
#endif`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += lueurF;');
  };
  mat.customProgramCacheKey = () => 'facades' + (low ? 'l' : '');
  return mat;
}

const tons = new Map();
const c0 = new THREE.Color();
export function ton(h, k = 1) { // couleur affichée → octets
  const cle = h + '|' + k;
  let t = tons.get(cle);
  if (!t) { c0.set(h).convertLinearToSRGB(); t = [c0.r, c0.g, c0.b].map((v) => Math.max(0, Math.min(255, Math.round(v * k * 255)))); tons.set(cle, t); }
  return t;
}
const BLANC = [222, 222, 222];

// Écrit des faces dans de grands tableaux réutilisés, puis en tire une géométrie
export class Ecrivain {
  constructor(n = 40000) { this.n = 0; this.i = 0; this.taille(n); this.base = 0; }
  taille(n) {
    const a = this.p;
    const c = (T, k, v) => { const t = new T(n * k); if (v) t.set(v); return t; };
    this.max = n;
    this.p = c(Float32Array, 3, a); this.no = c(Int8Array, 4, this.no); this.uv = c(Float32Array, 2, this.uv); this.co = c(Uint8Array, 4, this.co); this.inf = c(Uint8Array, 4, this.inf); this.ix = c(Uint32Array, 1.5, this.ix);
  }
  vide() { this.n = this.i = 0; }
  // a, b, c, d : points [x, y, z] dans le sens direct vus de l'extérieur ; U : 8 nombres ; bas, haut : ombre douce (0..1)
  face(a, b, c, d, U, couche, ton = BLANC, bas = 1, haut = 1, genre = 0, r = 0, w = 0) {
    if (this.n + 4 > this.max) this.taille(this.max * 2);
    const { p, no, uv, co, inf, ix } = this;
    const tri = d === null;
    const q = tri ? c : d;
    let nx = (b[1] - a[1]) * (q[2] - a[2]) - (b[2] - a[2]) * (q[1] - a[1]), ny = (b[2] - a[2]) * (q[0] - a[0]) - (b[0] - a[0]) * (q[2] - a[2]), nz = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-7) return;
    nx = (nx / l) * 127; ny = (ny / l) * 127; nz = (nz / l) * 127;
    const n0 = this.n, m = tri ? 3 : 4;
    for (let k = 0; k < m; k++) {
      const v = k === 0 ? a : k === 1 ? b : k === 2 ? c : d, n = n0 + k, n3 = n * 3, n4 = n * 4;
      p[n3] = v[0]; p[n3 + 1] = v[1]; p[n3 + 2] = v[2];
      no[n4] = nx; no[n4 + 1] = ny; no[n4 + 2] = nz;
      uv[n * 2] = U[k * 2]; uv[n * 2 + 1] = U[k * 2 + 1];
      co[n4] = ton[0]; co[n4 + 1] = ton[1]; co[n4 + 2] = ton[2]; co[n4 + 3] = 255 * (k < 2 ? bas : haut);
      inf[n4] = couche; inf[n4 + 1] = genre; inf[n4 + 2] = r; inf[n4 + 3] = w;
    }
    this.n += m;
    ix[this.i++] = n0; ix[this.i++] = n0 + 1; ix[this.i++] = n0 + 2;
    if (!tri) { ix[this.i++] = n0; ix[this.i++] = n0 + 2; ix[this.i++] = n0 + 3; }
  }
  geometrie() {
    if (!this.n) return null;
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.no.slice(0, n * 4), 4, true));
    g.setAttribute('uvF', new THREE.BufferAttribute(this.uv.slice(0, n * 2), 2));
    g.setAttribute('aTon', new THREE.BufferAttribute(this.co.slice(0, n * 4), 4, true));
    g.setAttribute('aInfo', new THREE.BufferAttribute(this.inf.slice(0, n * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.ix.subarray(0, this.i)) : this.ix.slice(0, this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}

// Repère d'un mur : a le long du mur (vers la droite quand on le regarde), y en hauteur, e vers l'extérieur
const U8 = new Float32Array(8);
export class Mur {
  constructor(E, x, z, nx, nz, y = 0) { this.E = E; this.x = x; this.z = z; this.nx = nx; this.nz = nz; this.ux = nz; this.uz = -nx; this.y = y; }
  P(a, y, e = 0) { return [this.x + this.ux * a + this.nx * e, this.y + y, this.z + this.uz * a + this.nz * e]; }
  // mur voisin en tournant : droite (d), arrière (r), gauche (g) d'un corps de longueur L et profondeur D
  droite(L) { const p = this.P(L, 0, 0); return new Mur(this.E, p[0], p[2], this.ux, this.uz, this.y); }
  arriere(L, D) { const p = this.P(L, 0, -D); return new Mur(this.E, p[0], p[2], -this.nx, -this.nz, this.y); }
  gauche(D) { const p = this.P(0, 0, -D); return new Mur(this.E, p[0], p[2], -this.ux, -this.uz, this.y); }
  decale(a, e, y = 0) { const p = this.P(a, y, e); return new Mur(this.E, p[0], p[2], this.nx, this.nz, p[1]); }
  uvs(u0, v0, u1, v1, c) { const t = TAILLE[c]; U8[0] = U8[6] = u0 / t; U8[1] = U8[3] = v0 / t; U8[2] = U8[4] = u1 / t; U8[5] = U8[7] = v1 / t; return U8; }
  // plan vertical
  plan(a0, a1, y0, y1, e, c, t, bas = 1, haut = 1, genre = 0, r = 0, w = 0) {
    if (a1 - a0 < 0.004 || y1 - y0 < 0.004) return;
    this.E.face(this.P(a0, y0, e), this.P(a1, y0, e), this.P(a1, y1, e), this.P(a0, y1, e), this.uvs(a0, y0, a1, y1, c), c, t, bas, haut, genre, r, w);
  }
  // vitre : uv en mètres depuis l'axe de la baie et le plancher
  vitre(a0, a1, y0, y1, e, sol, r, magasin = -1, g0 = a0, g1 = a1) { // g0, g1 : murs de la pièce derrière
    const m = (g0 + g1) / 2, d = (g1 - g0) / 2;
    U8[0] = U8[6] = a0 - m; U8[2] = U8[4] = a1 - m; U8[1] = U8[3] = y0 - sol; U8[5] = U8[7] = y1 - sol;
    this.E.face(this.P(a0, y0, e), this.P(a1, y0, e), this.P(a1, y1, e), this.P(a0, y1, e), U8, Math.max(0, magasin), BLANC, 1, 1, magasin < 0 ? 1 : 2, r, Math.min(255, Math.round(d * 20)));
  }
  // boîte posée contre le mur ; cotes : lettres des faces voulues (a avant, h haut, b bas, g gauche, d droite, r arrière)
  boite(a0, a1, y0, y1, e0, e1, c, t, cotes = 'ahbgd', genre = 0) {
    const E = this.E;
    if (cotes.includes('a')) this.plan(a0, a1, y0, y1, e1, c, t, 1, 1, genre);
    if (cotes.includes('h')) E.face(this.P(a0, y1, e1), this.P(a1, y1, e1), this.P(a1, y1, e0), this.P(a0, y1, e0), this.uvs(a0, 0, a1, e1 - e0, c), c, t, 1, 1, genre);
    if (cotes.includes('b')) E.face(this.P(a0, y0, e0), this.P(a1, y0, e0), this.P(a1, y0, e1), this.P(a0, y0, e1), this.uvs(a0, 0, a1, e1 - e0, c), c, t, 0.4, 0.4, genre);
    if (cotes.includes('g')) E.face(this.P(a0, y0, e0), this.P(a0, y0, e1), this.P(a0, y1, e1), this.P(a0, y1, e0), this.uvs(0, y0, e1 - e0, y1, c), c, t, 0.85, 0.95, genre);
    if (cotes.includes('d')) E.face(this.P(a1, y0, e1), this.P(a1, y0, e0), this.P(a1, y1, e0), this.P(a1, y1, e1), this.uvs(0, y0, e1 - e0, y1, c), c, t, 0.85, 0.95, genre);
    if (cotes.includes('r')) E.face(this.P(a1, y0, e0), this.P(a0, y0, e0), this.P(a0, y1, e0), this.P(a1, y1, e0), this.uvs(a0, y0, a1, y1, c), c, t, 1, 1, genre);
  }
  // quatre points (a, y, e) dans le plan : uv selon les longueurs réelles ; le premier côté est horizontal
  pan(a, b, c, d, couche, t, bas = 1, haut = 1, genre = 0) {
    const A = this.P(...a), B = this.P(...b), C = this.P(...c), D = d && this.P(...d), k = TAILLE[couche];
    const lx = B[0] - A[0], ly = B[1] - A[1], lz = B[2] - A[2], l = Math.hypot(lx, ly, lz) || 1;
    const proj = (p, i) => { const x = p[0] - A[0], y = p[1] - A[1], z = p[2] - A[2], u = (x * lx + y * ly + z * lz) / l; U8[i] = u / k; U8[i + 1] = Math.sqrt(Math.max(0, x * x + y * y + z * z - u * u)) / k; };
    proj(A, 0); proj(B, 2); proj(C, 4); if (D) proj(D, 6);
    this.E.face(A, B, C, D, U8, couche, t, bas, haut, genre);
  }
  // mur percé de baies [{a0, a1, y0, y1}]
  perce(a0, a1, y0, y1, baies, c, t, bas = 0.75) {
    const X = [a0, a1];
    for (const b of baies) X.push(Math.max(a0, b.a0), Math.min(a1, b.a1));
    X.sort((p, q) => p - q);
    for (let i = 1; i < X.length; i++) {
      if (X[i] - X[i - 1] < 0.01) continue;
      const m = (X[i] + X[i - 1]) / 2;
      const B = baies.filter((b) => b.a0 < m && b.a1 > m).sort((p, q) => p.y0 - q.y0);
      let y = y0;
      for (const b of B) { if (b.y0 > y) this.plan(X[i - 1], X[i], y, b.y0, 0, c, t, y === y0 ? bas : 1, 1); y = Math.max(y, b.y1); }
      this.plan(X[i - 1], X[i], y, y1, 0, c, t, y === y0 ? bas : 1, 1);
    }
  }
}
