// Matières calculées (aucune image) : grain du bois, béton, glace, écorce, herbe, eau.
import { THREE } from '@kit/three.js';
import { BRUIT, SOLEIL } from './lumiere.js';

export const temps = { value: 0 };
const S = `vec3(${SOLEIL.toArray().map((v) => v.toFixed(4)).join(', ')})`;
// Relief : penche la normale selon la pente d'un motif h
const BOSSE = `
  vec3 bosse(vec3 N, vec3 P, float h, float k){
    vec3 dx = dFdx(P), dy = dFdy(P), r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1);
    vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * N - k * g); }`;

function brancher(mat, cle, { sommet = '', couleur = '', relief = '', fin = '', pars = '', uniforms = {} }) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tps: temps }, uniforms);
    sh.vertexShader = `varying vec3 vP; attribute vec2 su; varying vec2 vSu; uniform float tps;\n${sh.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vSu = su;\n ${sommet}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 mP = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          mP = instanceMatrix * mP;
        #endif
        vP = (modelMatrix * mP).xyz;`);
    sh.fragmentShader = `varying vec3 vP; varying vec2 vSu; uniform float tps; ${pars} ${BRUIT} ${BOSSE}\n${sh.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>\n float loin = smoothstep(75., 12., length(vViewPosition)); float hB = 0.; ${couleur}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${relief}`)
      .replace('#include <opaque_fragment>', `${fin}\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => cle;
  return mat;
}

// Décor : léger grain et relief, pour casser l'aspect plastique
export const matDecor = () => brancher(new THREE.MeshLambertMaterial({ vertexColors: true }), 'decor', {
  couleur: `vec2 q = vP.xz * 1.3 + vP.y * vec2(.9, 1.4); hB = fb(q * 1.6);
    diffuseColor.rgb *= mix(1., .62 + .76 * hB, .35 + .65 * loin);`,
  relief: 'normal = bosse(normal, -vViewPosition, hB, .55 * loin);',
});

// Objets : chaque pièce a sa matière (attribut mt = rugosité, métal, grain), le grain suit l'objet quand il bouge
export const matFin = (lueur = 0) => {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = `attribute vec3 mt; varying vec3 vMt, vL;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMt = mt; vL = position;');
    sh.fragmentShader = `varying vec3 vMt, vL; ${BRUIT} ${BOSSE}\n${sh.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        float loin = smoothstep(60., 10., length(vViewPosition));
        vec2 q = vL.xz * 2.6 + vL.y * vec2(1.9, 2.7); float hB = fb(q) * .7 + bz(q * 7.) * .3;
        diffuseColor.rgb *= 1. + vMt.z * (hB - .55) * 1.5;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMt.x + (hB - .5) * vMt.z * .8, .04, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMt.y;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = bosse(normal, -vViewPosition, hB, .09 * vMt.z * loin);')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vColor.rgb * ${lueur.toFixed(2)};`);
  };
  mat.customProgramCacheKey = () => `fin${lueur}`;
  return mat;
};

// Herbe : brins à deux faces qui ondulent au vent
export const matHerbe = () => brancher(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'herbe', {
  sommet: `#ifdef USE_INSTANCING
    transformed.x += sin(tps * 1.8 + instanceMatrix[3].x * .3 + instanceMatrix[3].z * .2) * .16 * position.y * position.y;
  #endif`,
  relief: 'normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);',
});

// Piste : vSu = (distance, écart au centre)
const PISTE = {
  bois: `float pl = floor(vSu.x), g = fract(vSu.x), id = hz(vec2(pl, 3.));
    float gr = fb(vec2(vSu.x * 9. + id * 40., vSu.y * 1.1 + id * 13.)), fil = bz(vec2(vSu.x * 38., vSu.y * 1.6 + id * 9.));
    float joint = smoothstep(0., .05, g) * smoothstep(1., .95, g);
    float clou = smoothstep(.055, .03, length(vec2(g - .5, abs(vSu.y) - 2.)));
    diffuseColor.rgb *= mix(1., (.74 + .3 * id) * (.62 + .56 * gr + .2 * fil), .35 + .65 * loin) * mix(1., .28 + .72 * joint, loin) * (1. - .6 * clou * loin);
    hB = joint * .8 + gr * .35 + fil * .12;`,
  beton: `float gr = fb(vSu * 2.2), fin = bz(vSu * 26.), gj = fract(vSu.x / 4.) * 4.;
    float joint = smoothstep(0., .06, gj) * smoothstep(4., 3.94, gj);
    float tache = smoothstep(.55, .75, fb(vSu * .45 + 5.));
    diffuseColor.rgb *= mix(1., .7 + .36 * gr + .14 * fin, .4 + .6 * loin) * (1. - .16 * tache) * mix(1., .4 + .6 * joint, loin);
    hB = joint * .7 + gr * .3 + fin * .1;`,
  glace: `float gr = fb(vSu * .8), ray = smoothstep(.03, .0, abs(fb(vSu * vec2(.5, 1.1) + 11.) - .5)), ray2 = smoothstep(.018, 0., abs(fb(vSu * vec2(1.4, .6)) - .47));
    float neige = smoothstep(.5, .72, fb(vSu * .55 + 21.));
    diffuseColor.rgb = mix(diffuseColor.rgb * (.66 + .42 * gr), vec3(.96, .98, 1.), clamp(ray * .5 + ray2 * .35 + neige * .75, 0., 1.) * (.4 + .6 * loin));
    hB = neige * .5 - ray * .3;`,
  lisse: '',
};
const RUGUEUX = { bois: 0.62, beton: 0.85, glace: 0.16, lisse: 0.4 };
export const matPiste = (matiere, lueur) => brancher(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: RUGUEUX[matiere] }), `piste-${matiere}-${lueur}`, {
  couleur: PISTE[matiere],
  relief: matiere === 'lisse' ? '' : `normal = bosse(normal, -vViewPosition, hB, ${matiere === 'glace' ? '.05' : '.09'} * loin);`,
  fin: lueur ? `outgoingLight += vColor.rgb * ${lueur.toFixed(2)};` : '',
});

export function matSol(couleur, type, ciel) {
  const mat = new THREE.MeshLambertMaterial({ color: couleur });
  if (type === 'eau') return brancher(mat, 'eau', {
    pars: 'uniform vec3 cHaut, cBas;', uniforms: { cHaut: ciel.haut, cBas: ciel.bas },
    couleur: `diffuseColor.rgb *= .42 + .3 * fb(vP.xz * .02);
      float ecume = smoothstep(.03, 0., abs(fb(vP.xz * .16 + vec2(tps * .12, 0.)) - fb(vP.xz * .16 + vec2(5., tps * .1)))) * smoothstep(90., 20., vFogDepth);`,
    fin: `vec2 w = vP.xz; float pr = smoothstep(160., 15., vFogDepth), e = .22;
      #define VAGUE(p) (fb((p) * .32 + vec2(tps * .35, tps * .2)) + .45 * bz((p) * 1.5 - vec2(tps * .6, 0.)))
      float h0 = VAGUE(w); vec3 N = normalize(vec3((h0 - VAGUE(w + vec2(e, 0.))) * (.25 + 1.1 * pr), 1., (h0 - VAGUE(w + vec2(0., e))) * (.25 + 1.1 * pr)));
      vec3 V = normalize(vP - cameraPosition), R = reflect(V, N); R.y = abs(R.y);
      float fr = .06 + .94 * pow(1. - max(0., dot(-V, N)), 4.), ds = max(0., dot(R, ${S}));
      vec3 refl = mix(cBas, cHaut, smoothstep(0., .5, R.y)) * .95;
      outgoingLight = mix(outgoingLight, refl, clamp(fr, 0., .82)) + vec3(1., .82, .55) * (pow(ds, 260.) * 2.2 + pow(ds, 28.) * .22) + ecume * .22;`,
  });
  return brancher(mat, 'terre', {
    couleur: `float a = fb(vP.xz * .045), b = fb(vP.xz * .35 + 9.), f = bz(vP.xz * 3.5) * .6 + bz(vP.xz * 9.) * .4;
      diffuseColor.rgb *= mix(vec3(.72, .8, .7), vec3(1.1, 1.04, .88), smoothstep(.3, .68, a)) * (.76 + .4 * b) * mix(1., .72 + .52 * f, loin);
      hB = b * 1.4 + f * .16;`,
    relief: 'normal = bosse(normal, -vViewPosition, hB, .5 * loin);',
  });
}
