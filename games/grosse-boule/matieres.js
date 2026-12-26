// Matières calculées (aucune image) : grain du bois, béton, glace, écorce, herbe, eau.
import { THREE } from '@kit/three.js';
import { BRUIT, SOLEIL } from './lumiere.js';

export const temps = { value: 0 };
export const BPS = 2; // battements par seconde de la musique du concert
const S = `vec3(${SOLEIL.toArray().map((v) => v.toFixed(4)).join(', ')})`;
// Relief : penche la normale selon la pente d'un motif h
const BOSSE = `
  vec3 bosse(vec3 N, vec3 P, float h, float k){
    vec3 dx = dFdx(P), dy = dFdy(P), r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1);
    vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * N - k * g); }`;

// Lave : photos de lave et de roche en fusion (chargées avec le monde dinosaure), entraînées par le courant.
// p = position en mètres, d = courant en m/s, froid = part de croûte figée. Deux copies décalées se relaient pour couler sans fin.
export const texLave = { tLave: { value: null }, tBraise: { value: null }, tRoche: { value: null } };
export const LAVE_GLSL = `uniform sampler2D tLave, tBraise, tRoche;
  vec3 laveVive(vec2 p, vec2 d, float froid){
    vec2 w = vec2(bz(p * .22 + tps * .05), bz(p * .22 + 17. - tps * .04)) * 1.6;
    float a = fract(tps * .11), b = fract(tps * .11 + .5), k = abs(a * 2. - 1.);
    vec2 A = p + w - d * (a - .5) * 9., B = p + w + 3.7 - d * (b - .5) * 9.;
    vec3 t = mix(texture2D(tLave, A * .08).rgb, texture2D(tLave, B * .08).rgb, k), br = mix(texture2D(tBraise, A * .13).rgb, texture2D(tBraise, B * .13).rgb, k);
    float pl = mix(fb(A * .42), fb(B * .42), k) + (froid - .5) * .34, cr = smoothstep(.49, .56, pl);
    vec3 chaud = t * vec3(1.75, 1.1, .3) + pow(t.r, 3.) * vec3(.75, .3, .01);
    vec3 croute = texture2D(tRoche, A * .16).rgb * vec3(.5, .4, .37) + br * vec3(2.4, 1.7, .6);
    return mix(chaud, croute, cr) + vec3(1.1, .32, .04) * smoothstep(.05, .0, abs(pl - .5)) * .7;
  }`;

function brancher(mat, cle, { sommet = '', couleur = '', relief = '', fin = '', pars = '', pars2 = '', uniforms = {} }) {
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
    sh.fragmentShader = `varying vec3 vP; varying vec2 vSu; uniform float tps; ${pars} ${BRUIT} ${BOSSE} ${pars2}\n${sh.fragmentShader}`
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
    sh.uniforms.tps = temps;
    sh.vertexShader = `uniform float tps; attribute vec3 mt; varying vec3 vMt, vL;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMt = mt; vL = position;');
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
  terre: `float gr = fb(vSu * vec2(.9, 1.5)), fin = bz(vSu * 17.), bordM = smoothstep(1.4, 3.6, abs(vSu.y) + 1.5 * fb(vSu * .7 + 3.) - .4);
    float cail = smoothstep(.72, .84, bz(vSu * 3.1 + 40.)), orn = smoothstep(.5, .1, abs(abs(vSu.y) - 1.1));
    diffuseColor.rgb *= mix(1., .62 + .5 * gr + .16 * fin, .4 + .6 * loin) * (1. - .14 * orn);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .27, .23) * (.7 + .5 * fin), cail * .75 * loin);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .2, .05) * (.7 + .8 * fin), bordM * .75);
    hB = gr * .7 + fin * .12 + cail * .5 - orn * .2;`,
  // piste de danse : dalles de 2 m qui s'allument en rythme
  danse: `vec2 da = floor(vSu / 2.), fd = fract(vSu / 2.); float jt = min(min(fd.x, 1. - fd.x), min(fd.y, 1. - fd.y)) * 2., bt = tps * ${BPS.toFixed(1)}, nb = floor(bt);
    float cad = smoothstep(.04, .1, jt) * smoothstep(110., 30., length(vViewPosition));
    float tir = hz(da + nb * 3.7), onde = exp(-1.4 * abs(mod(da.x - nb * 1., 12.) - 6.));
    vec3 teD = hz(da * 1.3 + nb) < .34 ? vec3(1., .16, .55) : hz(da * 1.3 + nb) < .67 ? vec3(.12, .78, 1.) : vec3(.55, .25, 1.);
    vec3 luD = teD * cad * (step(.62, tir) * .7 * exp(-2.2 * fract(bt)) + .6 * onde * exp(-1.6 * fract(bt)) + .09);
    diffuseColor.rgb *= mix(1.7, 1., smoothstep(.0, .06, jt)); hB = 0.;`,
  // cubes : blocs de 2 m, gros pixels
  cubes: `vec2 px = floor(vSu * 4. + .01), f = fract(vSu / 2.); float jt = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) * 2.;
    diffuseColor.rgb *= (1. + loin * (.32 * floor(hz(px) * 4.) / 3. - .16)) * mix(1., .72 + .28 * smoothstep(.0, .05, jt), loin);
    hB = smoothstep(0., .06, jt) * .4;`,
  // briques à plots : joints tous les 4 m et tous les 2 m en travers, plots ronds tous les mètres
  briques: `vec2 q = vec2(vSu.x / 4., vSu.y / 2.), f = fract(q); float jt = min(min(f.x, 1. - f.x) * 4., min(f.y, 1. - f.y) * 2.);
    vec2 pl = fract(vSu) - .5; float r = length(pl), rd = smoothstep(.36, .3, r), tour = smoothstep(.1, .0, abs(r - .33));
    diffuseColor.rgb *= mix(1., .55 + .45 * smoothstep(0., .05, jt), loin) * (1. + .1 * rd * loin - .28 * tour * loin * smoothstep(-.2, .35, pl.x * -.7 + pl.y));
    hB = smoothstep(0., .06, jt) * .3 + rd * .6;`,
  lisse: '',
};
const RUGUEUX = { terre: 0.92, bois: 0.62, beton: 0.85, glace: 0.16, briques: 0.3, cubes: 0.9, danse: 0.25, lisse: 0.4 };
export const matPiste = (matiere, lueur) => brancher(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: RUGUEUX[matiere] }), `piste-${matiere}-${lueur}`, {
  couleur: PISTE[matiere],
  relief: matiere === 'lisse' ? '' : `normal = bosse(normal, -vViewPosition, hB, ${matiere === 'glace' ? '.05' : '.09'} * loin);`,
  fin: (lueur ? `outgoingLight += vColor.rgb * ${lueur.toFixed(2)};` : '') + (matiere === 'danse' ? 'outgoingLight += luD * step(abs(vColor.r - vColor.g), .2);' : ''),
});

// percer : [[x1, z1, x2, z2, rayon]] = là où un tube traverse la surface de l'eau
export function matSol(couleur, type, ciel, percer = []) {
  const mat = new THREE.MeshLambertMaterial({ color: couleur });
  const trous = percer.map(([a, b, c, d, r]) => `{ vec2 A = vec2(${a.toFixed(2)}, ${b.toFixed(2)}), D = vec2(${c.toFixed(2)}, ${d.toFixed(2)}) - A, q = vP.xz - A; float h = clamp(dot(q, D) / dot(D, D), 0., 1.); if (length(q - D * h) < ${r.toFixed(2)}) discard; }`).join('\n');
  if (type === 'eau') return brancher(mat, `eau${trous}`, {
    pars: 'uniform vec3 cHaut, cBas;', uniforms: { cHaut: ciel.haut, cBas: ciel.bas },
    couleur: `${trous} diffuseColor.rgb *= .42 + .3 * fb(vP.xz * .02);
      float ecume = smoothstep(.03, 0., abs(fb(vP.xz * .16 + vec2(tps * .12, 0.)) - fb(vP.xz * .16 + vec2(5., tps * .1)))) * smoothstep(90., 20., vFogDepth);`,
    fin: `vec2 w = vP.xz; float pr = smoothstep(160., 15., vFogDepth), e = .22;
      #define VAGUE(p) (fb((p) * .32 + vec2(tps * .35, tps * .2)) + .45 * bz((p) * 1.5 - vec2(tps * .6, 0.)))
      float h0 = VAGUE(w); vec3 N = normalize(vec3((h0 - VAGUE(w + vec2(e, 0.))) * (.25 + 1.1 * pr), 1., (h0 - VAGUE(w + vec2(0., e))) * (.25 + 1.1 * pr)));
      vec3 V = normalize(vP - cameraPosition), R = reflect(V, N); R.y = abs(R.y);
      float fr = .06 + .94 * pow(1. - max(0., dot(-V, N)), 4.), ds = max(0., dot(R, ${S}));
      vec3 refl = mix(cBas, cHaut, smoothstep(0., .5, R.y)) * .95;
      outgoingLight = mix(outgoingLight, refl, clamp(fr, 0., .82)) + vec3(1., .82, .55) * (pow(ds, 260.) * 2.2 + pow(ds, 28.) * .22) + ecume * .22;`,
  });
  // parquet verni de la chambre : lames de 6 m, joints sombres, reflets du ciel
  if (type === 'parquet') return brancher(new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.68 }), 'parquet', {
    couleur: `vec2 q = vP.xz / vec2(16., 3.4); float rg = floor(q.y); q.x += hz(vec2(rg, 7.)) * 5.; vec2 id = vec2(floor(q.x), rg), f = fract(q);
      float gr = fb(vP.xz * vec2(.16, 1.7) + id * 9.), fil = bz(vP.xz * vec2(.7, 9.) + id * 5.), jt = min(min(f.x, 1. - f.x) * 16., min(f.y, 1. - f.y) * 3.4);
      float net = smoothstep(170., 25., length(vViewPosition));
      diffuseColor.rgb *= (.8 + .26 * hz(id)) * mix(1., .74 + .4 * gr + .16 * fil, net) * mix(1., .5 + .5 * smoothstep(.0, .09, jt), net); hB = 0.;`,
  });
  // rues de la ville : un pâté de maisons tous les 26 m, phares blancs et feux rouges qui circulent
  if (type === 'ville') return brancher(new THREE.MeshLambertMaterial({ color: couleur }), 'ville', {
    couleur: 'vec2 q = vP.xz / 26., r = (abs(fract(q + .5) - .5)) * 26.; float rue = 1. - smoothstep(3., 3.4, min(r.x, r.y)); diffuseColor.rgb *= mix(1.5, .8, rue);',
    fin: `vec3 lu = vec3(0.);
      for (int i = 0; i < 2; i++) {
        float tr = (i == 0 ? vP.x : vP.z), lg = (i == 0 ? vP.z : vP.x), n = floor(tr / 26. + .5), d = tr - n * 26., k = step(0., d) * 2. - 1.;
        float p = lg / 9. - tps * k * (.9 + .5 * hz(vec2(n, k + 5.))), f = fract(p) - .5, la = smoothstep(1.3, .3, abs(abs(d) - 1.6));
        lu += la * step(.35, hz(vec2(floor(p), n * 3. + k))) * smoothstep(.22, .0, abs(f)) * (k > 0. ? vec3(1., .88, .62) : vec3(1., .12, .1)) * 1.3;
        lu += vec3(.75, .5, .4) * .1 * smoothstep(5.5, 2.5, abs(d));
      }
      outgoingLight += lu;`,
  });
  // herbe en gros pixels, plate, par blocs de 2 m
  if (type === 'pixels') return brancher(new THREE.MeshLambertMaterial({ color: couleur }), 'pixels', {
    couleur: `float net = smoothstep(130., 25., length(vViewPosition)); vec2 bl = floor(vP.xz / 2.), px = floor(vP.xz * 2.5);
      diffuseColor.rgb *= .86 + .2 * bz(vP.xz * .05) + .1 * floor(hz(bl) * 3.) / 2. + net * (.26 * floor(hz(px) * 4.) / 3. - .13);`,
  });
  // plaque verte à plots, plate
  if (type === 'plaque') return brancher(new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.8 }), 'plaque', {
    couleur: `float net = smoothstep(120., 20., length(vViewPosition)); vec2 q = vP.xz / 2., f = fract(q) - .5; float r = length(f), g = max(abs(fract(vP.x / 32.) - .5), abs(fract(vP.z / 32.) - .5));
      float rd = smoothstep(.36, .3, r), tour = smoothstep(.09, 0., abs(r - .33));
      diffuseColor.rgb *= (.9 + .2 * step(.5, hz(floor(vP.xz / 32.)))) * (1. + net * (.12 * rd - .34 * tour * smoothstep(-.2, .35, f.y - f.x * .7))) * mix(1., .6, smoothstep(.4975, .4995, g)); hB = rd;`,
    relief: 'normal = bosse(normal, -vViewPosition, hB, .3 * smoothstep(60., 10., length(vViewPosition)));',
  });
  const lave = type === 'lave';
  return brancher(mat, type, {
    pars2: lave ? LAVE_GLSL : '', uniforms: lave ? texLave : {},
    couleur: `float a = fb(vP.xz * .045), b = fb(vP.xz * .35 + 9.), f = bz(vP.xz * 3.5) * .6 + bz(vP.xz * 9.) * .4;
      diffuseColor.rgb *= mix(vec3(.72, .8, .7), vec3(1.1, 1.04, .88), smoothstep(.3, .68, a)) * (.76 + .4 * b) * mix(1., .72 + .52 * f, loin);
      hB = b * 1.4 + f * .16;${lave ? ` float lv = abs(${LAVE.replace(/X/g, 'vP.x').replace(/Z/g, 'vP.z')}) + (b - .5) * .07;
      diffuseColor.rgb *= mix(.16, 1., smoothstep(.1, .3, lv));` : ''}`,
    relief: 'normal = bosse(normal, -vViewPosition, hB, .5 * loin);',
    // lave : croûte sombre qui dérive, coeur jaune, halo sur les berges
    fin: lave ? `float dans = smoothstep(.1, .085, lv), cu = cos(vP.x * .034 + 1.5 * sin(vP.z * .021)), cv = cos(vP.z * .05 + vP.x * .02);
      vec2 cour = normalize(vec2(-(.0315 * cos(vP.z * .021) * cu + .0175 * cv), .034 * cu + .007 * cv) + 1e-5);
      if (dans > 0.) outgoingLight = mix(outgoingLight, laveVive(vP.xz, cour * 1.3, smoothstep(.02, .1, lv) * .8), dans);
      outgoingLight += vec3(.4, .085, .012) * smoothstep(.26, .09, lv) * (1. - dans);` : '',
  });
}
// Rivières de lave : même formule dans le shader et pour poser le décor (X, Z = position au sol)
const LAVE = '(sin(X * .034 + 1.5 * sin(Z * .021)) + .35 * sin(Z * .05 + X * .02))';
export const lave = new Function('X', 'Z', `const { sin } = Math; return Math.abs${LAVE};`);
