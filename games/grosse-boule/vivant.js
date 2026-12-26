// Tout ce qui bouge dans le décor, calculé par la carte graphique : aucun coût pour le processeur, même avec des centaines d'objets.
// animer(matière, nom, hauteur) ajoute un mouvement à une matière utilisée par un InstancedMesh.
import { THREE } from '@kit/three.js';
import { temps, BPS } from './matieres.js';

const ROT = `
  mat3 rX(float a){ float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }
  mat3 rY(float a){ float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
  mat3 rZ(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }`;
// P : point, N : normale, t : secondes, ph : décalage propre à chaque objet, H : hauteur de l'objet
const MOUVEMENTS = {
  // arbres et fleurs dans le vent
  vent: `float v = P.y * smoothstep(0., H, P.y); P.x += (sin(t * 1.3 + ph) + .45 * sin(t * 2.9 + ph * 2.)) * .05 * v; P.z += cos(t * 1.1 + ph) * .035 * v;
    P += sin(t * 3.7 + P.yzx * 9. / H + ph) * .006 * H * smoothstep(.25 * H, .6 * H, P.y);`,
  danse: 'float v = P.y * P.y / H; P.x += sin(t * 2.6 + ph) * .16 * v; P.z += cos(t * 1.3 + ph) * .08 * v; P.y *= 1. + .05 * sin(t * 5.2 + ph);',
  // sur l'eau
  flotte: 'mat3 r = rX(.07 * sin(t * .9 + ph)) * rZ(.09 * sin(t * 1.15 + ph * 1.3)); P = r * P; N = r * N; P.y += .13 * sin(t * 1.2 + ph);',
  // bateau : grand rond, proue en avant, penché par le vent
  navigue: 'float a = t * .13 + ph; mat3 r = rY(a + 1.5708) * rZ(.1 + .05 * sin(t * 1.1 + ph)) * rX(.05 * sin(t * .8 + ph)); P = r * P; N = r * N; P += vec3(sin(a) * 6., .1 * sin(t * 1.2 + ph), cos(a) * 6.);',
  // montgolfière, nuage, île volante
  derive: 'P.x += sin(t * .13 + ph) * 3.5; P.z += cos(t * .1 + ph) * 3.; P.y += sin(t * .55 + ph) * .5; ',
  tourne: 'mat3 r = rY(t * .35 + ph) * rX(.35); P = r * P; N = r * N; P.y += sin(t * .5 + ph) * .4;',
  toupie: 'mat3 r = rY(t * .12 + ph); P = r * P; N = r * N;',
  culbute: 'mat3 r = rX(t * .23 + ph) * rY(t * .31 + ph); P = r * P; N = r * N; P.y += sin(t * .4 + ph) * .6;',
  // fusée : en rond, nez en avant
  fusee: 'float a = t * .45 + ph; mat3 r = rY(a + 1.5708) * rX(1.4) * rY(t * 1.5); P = r * P; N = r * N; P += vec3(sin(a) * 8., sin(a * 2.) * 1.4, cos(a) * 8.);',
  // héros en vol : grand rond, couché en avant, cape au vent
  vole: 'if (P.z < -.2) P.z += sin(t * 9. - P.y * 3. + ph) * .14 * (2. - P.y); float a = t * .55 + ph; mat3 r = rY(a + 1.5708) * rZ(-.3) * rX(1.25); P = r * P; N = r * N; P += vec3(sin(a) * 11., sin(a * 2. + ph) * 2.2, cos(a) * 11.);',
  // héros pendu à son fil : balancier
  pendule: 'mat3 r = rY(ph) * rX(.75 * sin(t * 1.25 + ph)); P.y -= H; P = r * P; N = r * N; P.y += H;',
  // fans qui sautent en rythme, bâton qui se balance
  fan: `float bt = t * ${(BPS * Math.PI).toFixed(4)}, s1 = abs(sin(bt + floor(ph * 3.) * .5)), hb = smoothstep(1.3, 2.4, P.y); P.y += .26 * s1; P.x += hb * .3 * sin(bt * .5 + ph * .2);`,
  // chanteuses : hanches, demi-tours, petits sauts
  choree: `float bt = t * ${(BPS * Math.PI).toFixed(4)}, v = P.y / H; P.x += sin(bt) * .22 * v * (1.2 - v) * H * .5; P.y += abs(sin(bt)) * .1 * H * .5; mat3 r = rY(.5 * sin(bt * .25)) * rZ(.08 * sin(bt * .5)); P = r * P; N = r * N;`,
  phare: 'mat3 r = rZ(.42 * sin(t * .3 + ph)) * rX(.3 * cos(t * .23 + ph)); P = r * P;',
  // grue à tour : elle pivote sur son socle, la charge se balance au bout du câble
  grue: 'if (P.y < 11.7 && P.x > 6.) { P.x += sin(t * 1.5 + ph) * .1 * (11.7 - P.y); P.z += cos(t * 1.2 + ph) * .1 * (11.7 - P.y); } mat3 r = rY(1.6 * sin(t * .22 + ph)); P = r * P; N = r * N;',
  // trois manchots qui se dandinent et sautillent, chacun son tour
  manchots: 'if (P.y > .2) { float i = P.x < -.2 ? 0. : P.x < .95 ? 1. : 2.; vec3 c = i < .5 ? vec3(-1., .22, .2) : i < 1.5 ? vec3(.5, .22, .9) : vec3(1.4, .22, -.6); float u = t * 5. + ph + i * 2.1; mat3 r = rY(.7 * sin(t * .6 + i + ph)) * rZ(.13 * sin(u)); P = r * (P - c) + c; N = r * N; P.y += abs(sin(u * .5 + i)) * .34 * smoothstep(.2, .8, sin(t * .8 + ph + i * 2.)); }',
  salue: 'float v = P.y / H; mat3 r = rZ(.07 * sin(t * 1.7 + ph) * v); P = r * P; N = r * N;',
  // champignons, collines : respirent
  rebond: 'float k = sin(t * 2.4 + ph); P.y *= 1. + .07 * k; P.xz *= 1. - .035 * k;',
  bulle: 'P.y += sin(t * 1.4 + ph) * .35;',
  // mouette : grands cercles, battements puis vol plané
  mouette: 'float a = t * .5 + ph, bat = sin(t * 7. + ph) * smoothstep(-.4, .5, sin(t * .7 + ph)) + .15; P.y += abs(P.x) * .55 * bat - .12 * bat; mat3 r = rY(a + 1.5708) * rZ(-.32); P = r * P; N = r * N; P += vec3(sin(a) * 8., sin(a * 2. + ph) * 1.2, cos(a) * 8.);',
  poisson: 'P.x += sin(t * 9. + ph * 4. + P.z * 3.) * .1 * smoothstep(.2, -.7, P.z); float a = t * .4 + ph; mat3 r = rY(a + 1.5708); P = r * P; N = r * N; P += vec3(sin(a) * 2.6, .4 * sin(t * .8 + ph * 2.), cos(a) * 2.6);',
  monte: 'float h = mod(t * 1.6 + ph * 7., 13.); P.y += h; P.x += sin(h * 2. + ph) * .25;',
  papillon: 'float f = 1.15 * sin(t * 11. + ph * 3.), x = P.x; P.x = x * cos(f); P.y += abs(x) * sin(f); float a = t * .9 + ph; P = rY(a + 1.5708) * P; P += vec3(sin(a) * 2.2, .5 * sin(t * 2.3 + ph) + .3 * sin(t * 5.1), cos(a * 1.3) * 2.2);',
};

export function animer(mat, nom, H = 4) {
  const avant = mat.onBeforeCompile, cle = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    avant.call(mat, sh, r);
    sh.uniforms.tv = temps;
    sh.uniforms.hv = { value: H };
    sh.vertexShader = `uniform float tv, hv;\n${sh.vertexShader}`
      .replace('void main() {', `${ROT}
void vivre(inout vec3 P, inout vec3 N) {
#ifdef USE_INSTANCING
  float t = tv, H = hv, ph = instanceMatrix[3].x * .37 + instanceMatrix[3].z * .23;
  ${MOUVEMENTS[nom]}
#endif
}
void main() {`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n { vec3 q0 = position; vivre(q0, objectNormal); }')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 n0 = vec3(0.); vivre(transformed, n0); }');
  };
  mat.customProgramCacheKey = () => `${cle}|${nom}`;
  return mat;
}
// L'ombre suit le mouvement
export const ombreAnimee = (nom, H) => animer(new THREE.MeshDepthMaterial(), nom, H);
