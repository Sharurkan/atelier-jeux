// Ciel d'été : dégradé, soleil, nuages qui dérivent, calculés par pixel. Sert aussi de reflets (carte d'environnement)
// pour les carrosseries, les vitres et l'eau. L'horizon prend la couleur de la brume : pas de couture au loin.
import { THREE } from '@kit/three.js';
import { BRUIT } from './matieres.js';

export const SOLEIL = new THREE.Vector3(0.52, 0.66, 0.54).normalize(); // direction du soleil (partagée : ombres, arbres, ciel)

const materiau = ({ reflets = false, octaves = 5 } = {}) => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: !reflets, fog: !reflets, toneMapped: !reflets,
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uSoleil: { value: SOLEIL }, uT: { value: 0 } },
  vertexShader: /* glsl */`varying vec3 vDir;
void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); gl_Position.z = gl_Position.w * 0.99999; }`,
  fragmentShader: /* glsl */`
uniform vec3 uSoleil; uniform float uT; varying vec3 vDir;
#include <common>
#include <fog_pars_fragment>
${BRUIT}
float nuage( vec2 p ) { float s = 0.0, a = 0.5; for ( int i = 0; i < ${octaves}; i ++ ) { s += a * bosses( p ); p = p * 2.03 + 17.3; a *= 0.5; } return s; }
void main() {
  vec3 d = normalize( vDir );
  float h = max( d.y, 0.0 ), s = max( dot( d, uSoleil ), 0.0 );
  vec3 c = mix( vec3( 0.42, 0.62, 0.84 ), vec3( 0.085, 0.23, 0.56 ), pow( h, 0.55 ) );
  c += vec3( 1.0, 0.86, 0.62 ) * ( pow( s, 8.0 ) * 0.10 + pow( s, 90.0 ) * 0.35 );
  if ( d.y > 0.015 ) {
    vec2 p = d.xz / ( d.y + 0.12 ) * 1.25 + vec2( uT * 0.006, uT * 0.002 );
    float n = nuage( p ), couv = smoothstep( 0.52, 0.74, n );
    float jour = clamp( 0.55 + ( n - nuage( p + uSoleil.xz * 0.16 ) ) * 3.2, 0.0, 1.0 ); // côté au soleil plus clair
    vec3 blanc = mix( vec3( 0.56, 0.63, 0.74 ), vec3( 1.12, 1.08, 1.02 ), jour );
    c = mix( c, blanc, couv * 0.92 * smoothstep( 0.015, 0.16, d.y ) );
  }
  ${reflets ? `
  c = mix( c, vec3( 0.16, 0.18, 0.13 ), smoothstep( 0.02, -0.06, d.y ) ); // sol renvoyé dans les reflets
  gl_FragColor = vec4( c, 1.0 );` : `
  c += vec3( 1.0, 0.93, 0.8 ) * smoothstep( 0.9993, 0.9997, s ) * 6.0;
  gl_FragColor = vec4( c, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef USE_FOG
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, smoothstep( 0.13, 0.0, d.y ) );
  #endif`}
}`,
});

export function creerCiel(scene, { low = false } = {}) {
  const m = materiau({ octaves: low ? 4 : 5 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), m);
  dome.frustumCulled = false;
  dome.renderOrder = 10; // après les objets opaques : seuls les pixels de ciel visibles sont calculés
  scene.add(dome);
  return { suivre(camera, t) { dome.position.copy(camera.position); m.uniforms.uT.value = t; } };
}

// Carte de reflets pour un moteur de rendu donné (le jeu, et les vignettes du garage)
export function reflets(renderer) {
  const sc = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 20), m = materiau({ reflets: true, octaves: 4 });
  sc.add(new THREE.Mesh(g, m));
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(sc, 0.01).texture;
  p.dispose(); g.dispose(); m.dispose();
  return t;
}
