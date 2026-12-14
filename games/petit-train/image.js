// Image de la version PC : la scène est dessinée en lumière réelle (valeurs au-delà du blanc gardées), puis on ajoute
// les ombres de contact, l'éblouissement des lumières et le rendu des couleurs d'un appareil photo.
import { THREE } from '@kit/three.js';

const PLEIN = 'varying vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const passe = (fragmentShader, uniforms, plus = {}) => new THREE.ShaderMaterial({ vertexShader: PLEIN, fragmentShader: 'varying vec2 vUv;\n' + fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...plus });
const LIN = /* glsl */`
uniform vec4 uProj; // near, far, tan(fov/2)*aspect, tan(fov/2)
float lin( float d ) { return uProj.x * uProj.y / ( uProj.y - d * ( uProj.y - uProj.x ) ); }
`;

// Ombres de contact (occlusion ambiante) : deux rayons, petits creux et gros volumes
const AO = LIN + /* glsl */`
uniform sampler2D uProf;
uniform vec2 uPix; // taille d'un pixel de la profondeur
uniform float uGraine;
vec3 pos( vec2 uv ) { float z = lin( texture2D( uProf, uv ).r ); return vec3( ( uv * 2.0 - 1.0 ) * uProj.zw * z, - z ); }
void main() {
  float d = texture2D( uProf, vUv ).r;
  vec3 p = pos( vUv );
  if ( - p.z > 420.0 || d >= 1.0 ) { gl_FragColor = vec4( 1.0, min( - p.z, 60000.0 ), 0.0, 1.0 ); return; }
  vec3 r = pos( vUv + vec2( uPix.x, 0.0 ) ) - p, l = p - pos( vUv - vec2( uPix.x, 0.0 ) ), h = pos( vUv + vec2( 0.0, uPix.y ) ) - p, b = p - pos( vUv - vec2( 0.0, uPix.y ) );
  vec3 n = normalize( cross( abs( r.z ) < abs( l.z ) ? r : l, abs( h.z ) < abs( b.z ) ? h : b ) );
  float g = fract( 52.9829189 * fract( dot( gl_FragCoord.xy + uGraine, vec2( 0.06711056, 0.00583715 ) ) ) );
  float oc = 0.0, po = 0.0;
  for ( int e = 0; e < 2; e ++ ) {
    float R = e == 0 ? 0.55 : 3.2; // m
    float rp = min( R / ( - p.z * uProj.w * 2.0 ), 0.22 );
    if ( rp < uPix.y * 1.5 ) continue;
    for ( int i = 0; i < 9; i ++ ) {
      float f = ( float( i ) + g ) / 9.0, a = ( float( i ) * 2.39996 + g * 6.2831853 + float( e ) );
      vec2 o = vec2( cos( a ) * uProj.w / uProj.z, sin( a ) ) * sqrt( f ) * rp;
      vec3 v = pos( clamp( vUv + o, 0.001, 0.999 ) ) - p;
      float m = length( v );
      float s = max( 0.0, dot( n, v ) / ( m + 1e-4 ) - 0.12 - ( - p.z ) * 0.0006 ) * smoothstep( R * 1.6, R * 0.5, m );
      oc += s * ( e == 0 ? 0.9 : 1.15 );
    }
    po += 9.0;
  }
  float ao = po > 0.0 ? clamp( 1.0 - oc / po * 1.75, 0.0, 1.0 ) : 1.0;
  gl_FragColor = vec4( mix( ao, 1.0, smoothstep( 180.0, 420.0, - p.z ) ), - p.z, 0.0, 1.0 );
}`;
const FLOU = /* glsl */`
uniform sampler2D uT;
uniform vec2 uDir;
void main() {
  vec2 c = texture2D( uT, vUv ).rg;
  float s = c.r, w = 1.0;
  for ( int i = - 4; i <= 4; i ++ ) {
    if ( i == 0 ) continue;
    vec2 q = texture2D( uT, vUv + uDir * float( i ) ).rg;
    float k = exp( - float( i * i ) * 0.09 ) * max( 0.0, 1.0 - abs( q.g - c.g ) / ( 0.04 * c.g + 0.06 ) );
    s += q.r * k; w += k;
  }
  gl_FragColor = vec4( s / w, c.g, 0.0, 1.0 );
}`;
// Éblouissement : réductions successives puis remontée adoucie
const DESCEND = /* glsl */`
uniform sampler2D uT;
uniform vec2 uPix;
uniform float uSeuil;
vec3 t( vec2 o ) { vec3 c = min( texture2D( uT, vUv + o * uPix ).rgb, vec3( 40.0 ) ); return c / ( 1.0 + uSeuil * dot( c, vec3( 0.3, 0.6, 0.1 ) ) * 0.15 ); }
void main() {
  vec3 c = t( vec2( 0.0 ) ) * 4.0 + t( vec2( -1.0, -1.0 ) ) + t( vec2( 1.0, -1.0 ) ) + t( vec2( -1.0, 1.0 ) ) + t( vec2( 1.0 ) );
  gl_FragColor = vec4( c / 8.0, 1.0 );
}`;
const MONTE = /* glsl */`
uniform sampler2D uT;
uniform vec2 uPix;
void main() {
  vec3 c = vec3( 0.0 );
  for ( int y = - 1; y <= 1; y ++ ) for ( int x = - 1; x <= 1; x ++ ) c += texture2D( uT, vUv + vec2( x, y ) * uPix ).rgb * float( ( 2 - abs( x ) ) * ( 2 - abs( y ) ) );
  gl_FragColor = vec4( c / 16.0, 1.0 );
}`;
const FINAL = LIN + /* glsl */`
uniform sampler2D uImage, uAo, uHalo, uProf;
uniform float uExpo, uTemps, uForceAo, uNuit;
uniform vec2 uPix;
// AgX (Troy Sobotka), approximation courante
vec3 agx( vec3 c ) {
  const mat3 I = mat3( 0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104 );
  const mat3 O = mat3( 1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116 );
  c = I * c;
  c = clamp( ( log2( max( c, 1e-10 ) ) + 12.47393 ) / 16.5, 0.0, 1.0 );
  vec3 a = c * c, b = a * a;
  c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + 0.4298 * a + 0.1191 * c - 0.00232;
  // contraste et couleur d'une photo
  float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
  c = pow( max( c, 0.0 ), vec3( 1.5 ) ) * 1.1;
  l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
  float vif = max( c.r, max( c.g, c.b ) ) - min( c.r, min( c.g, c.b ) );
  c = l + ( c - l ) * mix( 1.24, 0.86, smoothstep( 0.25, 0.7, vif ) ); // les couleurs déjà vives ne sont pas poussées
  c = O * c;
  return clamp( c, 0.0, 1.0 ); // déjà en valeurs d'écran
}
float alea( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
void main() {
  vec3 c = texture2D( uImage, vUv ).rgb;
  // léger renfort des détails
  vec3 v = ( texture2D( uImage, vUv + vec2( uPix.x, 0.0 ) ).rgb + texture2D( uImage, vUv - vec2( uPix.x, 0.0 ) ).rgb + texture2D( uImage, vUv + vec2( 0.0, uPix.y ) ).rgb + texture2D( uImage, vUv - vec2( 0.0, uPix.y ) ).rgb ) * 0.25;
  c = max( c + clamp( ( c - v ) * 0.28, - c * 0.2, c * 0.2 ), 0.0 );
  // ombres de contact : échantillon du bon plan (demi-définition)
  float z = lin( texture2D( uProf, vUv ).r ), s = 0.0, w = 1e-4;
  for ( int i = 0; i < 4; i ++ ) { vec2 q = texture2D( uAo, vUv + ( vec2( i & 1, i >> 1 ) - 0.5 ) * uPix * 2.0 ).rg; float k = 1.0 / ( 0.02 + abs( q.g - z ) / z ); s += q.r * k; w += k; }
  float ao = mix( 1.0, s / w, uForceAo );
  c *= mix( vec3( ao ), vec3( 1.0 ), 0.12 * vec3( 1.0, 0.8, 0.6 ) );
  vec3 h = texture2D( uHalo, vUv ).rgb;
  c = mix( c, h, 0.035 + 0.05 * uNuit );
  vec2 q = vUv - 0.5;
  c *= 1.0 - dot( q, q ) * 0.42;
  c = agx( c * uExpo );
  c += ( alea( gl_FragCoord.xy + fract( uTemps ) * 91.0 ) - 0.5 ) * ( 0.012 + 0.012 * uNuit );
  gl_FragColor = vec4( c, 1.0 );
}`;

export function createImage({ three, ambiance, qualite = 'ultra' }) {
  const { renderer, scene } = three;
  const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
  quad.frustumCulled = false;
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  sc.add(quad);
  const V = (x = 0, y = 0) => ({ value: new THREE.Vector2(x, y) }), proj = { value: new THREE.Vector4() }, T = () => ({ value: null });
  const M = {
    ao: passe(AO, { uProj: proj, uProf: T(), uPix: V(), uGraine: { value: 0 } }),
    flou: passe(FLOU, { uT: T(), uDir: V() }),
    bas: passe(DESCEND, { uT: T(), uPix: V(), uSeuil: { value: 0 } }),
    haut: passe(MONTE, { uT: T(), uPix: V() }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendAlpha: 0.6 }),
    fin: passe(FINAL, { uProj: proj, uImage: T(), uAo: T(), uHalo: T(), uProf: T(), uPix: V(), uExpo: { value: 1 }, uTemps: { value: 0 }, uForceAo: { value: 1 }, uNuit: { value: 0 } }),
  };
  const cible = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  let W = 0, H = 0, rt = null, a1 = null, a2 = null, B = [];
  function taille(w, h) {
    if (w === W && h === H) return;
    W = w; H = h;
    for (const r of [rt, a1, a2, ...B]) r?.dispose();
    const p = new THREE.DepthTexture(w, h, THREE.FloatType);
    rt = cible(w, h, { depthBuffer: true, depthTexture: p, samples: qualite === 'ultra' ? 4 : 2 });
    const g = { format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    a1 = cible(w >> 1, h >> 1, g); a2 = cible(w >> 1, h >> 1, g);
    B = [1, 2, 3, 4, 5, 6].map((n) => cible(w >> n, h >> n));
  }
  const dessine = (m, vers) => { quad.material = m; renderer.setRenderTarget(vers); renderer.render(sc, cam); };
  const t2 = new THREE.Vector2();
  const I = { actif: true, info: null };
  I.rendre = (camera) => {
    if (!I.actif) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    renderer.getDrawingBufferSize(t2);
    taille(t2.x, t2.y);
    const ombres = renderer.shadowMap.autoUpdate;
    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    I.info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    renderer.shadowMap.autoUpdate = false;
    const th = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom;
    proj.value.set(camera.near, camera.far, th * camera.aspect, th);
    const u = M.ao.uniforms; u.uProf.value = rt.depthTexture; u.uPix.value.set(1 / W, 1 / H); dessine(M.ao, a1);
    const f = M.flou.uniforms; f.uT.value = a1.texture; f.uDir.value.set(2 / W, 0); dessine(M.flou, a2); f.uT.value = a2.texture; f.uDir.value.set(0, 2 / H); dessine(M.flou, a1);
    const b = M.bas.uniforms; let src = rt;
    for (const r of B) { b.uT.value = src.texture; b.uPix.value.set(1 / src.width, 1 / src.height); b.uSeuil.value = src === rt ? 1 : 0; dessine(M.bas, r); src = r; }
    const h = M.haut.uniforms;
    for (let i = B.length - 1; i > 0; i--) { h.uT.value = B[i].texture; h.uPix.value.set(1 / B[i].width, 1 / B[i].height); const ac = renderer.autoClear; renderer.autoClear = false; dessine(M.haut, B[i - 1]); renderer.autoClear = ac; }
    const q = M.fin.uniforms; q.uImage.value = rt.texture; q.uAo.value = a1.texture; q.uHalo.value = B[0].texture; q.uProf.value = rt.depthTexture; q.uPix.value.set(1 / W, 1 / H);
    q.uExpo.value = renderer.toneMappingExposure * I.gain; q.uTemps.value = (q.uTemps.value + 0.013) % 1; q.uNuit.value = ambiance.nuit;
    dessine(M.fin, null);
    renderer.shadowMap.autoUpdate = ombres;
  };
  I.gain = 1.55;
  I.materiaux = M;
  return I;
}
