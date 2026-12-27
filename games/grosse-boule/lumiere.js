// Lumière : un soleil bas, un ciel avec nuages, une brume qui s'éclaire vers le soleil, des reflets du ciel.
import { THREE } from '@kit/three.js';

export const SOLEIL = new THREE.Vector3(-0.62, 0.44, -0.66).normalize();
const S = `vec3(${SOLEIL.toArray().map((v) => v.toFixed(4)).join(', ')})`;

// soleil : couleur et force ; ciel : lumière d'ambiance ; reflets : force des reflets ; nuages : 0 = aucun
export const LUM = {
  jardin: { couleur: '#ffd9a0', soleil: 4.2, ciel: 0.85, reflets: 0.55, expo: 1, nuages: 0.52 },
  plage: { couleur: '#ffe2b8', soleil: 4, ciel: 0.9, reflets: 0.6, expo: 1, nuages: 0.42 },
  chantier: { couleur: '#ffab61', soleil: 4.6, ciel: 0.75, reflets: 0.5, expo: 0.98, nuages: 0.55 },
  banquise: { couleur: '#ffcfae', soleil: 3.6, ciel: 1, reflets: 0.6, expo: 0.95, nuages: 0.5 },
  espace: { couleur: '#d9c4ff', soleil: 2, ciel: 0.8, reflets: 0.7, expo: 1.05, nuages: 0 },
  dino: { couleur: '#ffc27d', soleil: 4.2, ciel: 0.85, reflets: 0.5, expo: 1, nuages: 0.55 },
  aimants: { couleur: '#fff0d6', soleil: 3.9, ciel: 1.1, reflets: 0.75, expo: 1, nuages: 0.4 },
  briques: { couleur: '#fff1d4', soleil: 4, ciel: 1, reflets: 0.6, expo: 1, nuages: 0 },
  cubes: { couleur: '#ffeecb', soleil: 3.8, ciel: 1.05, reflets: 0.5, expo: 1, nuages: 0 },
  heros: { couleur: '#b9c4ff', soleil: 2.6, ciel: 1.5, reflets: 0.8, expo: 1.05, nuages: 0 },
  concert: { couleur: '#e2c4ff', soleil: 2.2, ciel: 1.3, reflets: 0.8, expo: 1.05, nuages: 0 },
  tuyaux: { couleur: '#ffe6b8', soleil: 3.8, ciel: 1, reflets: 0.45, expo: 1, nuages: 0 },
};

// La brume prend la couleur du soleil quand on regarde vers lui (tous les matériaux avec brouillard)
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogDir;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z; vFogDir = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;\n#endif';
C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFogDir;');
C.fog_fragment = `#ifdef USE_FOG
  float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  float versS = pow(max(0., dot(normalize(vFogDir), ${S})), 5.);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + versS * (1. - fogColor) * vec3(.85, .62, .25), max(fogFactor, versS * .22 * smoothstep(5., 90., vFogDepth)));
#endif`;

export const BRUIT = `
  float hz(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 97.); }
  float bz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hz(i), hz(i + vec2(1, 0)), f.x), mix(hz(i + vec2(0, 1)), hz(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p){ return bz(p) * .53 + bz(p * 2.1 + 7.) * .3 + bz(p * 4.3 + 3.) * .17; }`;

export function creerCiel(scene, renderer) {
  const u = { haut: { value: new THREE.Color() }, bas: { value: new THREE.Color() }, sol: { value: new THREE.Color() }, nuages: { value: 0 }, disque: { value: 1 }, tps: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 dv; void main(){ dv = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 haut, bas, sol; uniform float nuages, disque, tps; varying vec3 dv; ${BRUIT}
      void main(){
        vec3 d = normalize(dv), S = ${S};
        float ds = max(0., dot(d, S)), v5 = pow(ds, 5.);
        gl_FragColor = vec4(bas, 1.);
        #include <colorspace_fragment>
        vec3 b = gl_FragColor.rgb + v5 * (1. - gl_FragColor.rgb) * vec3(.85, .62, .25);
        gl_FragColor = vec4(haut, 1.);
        #include <colorspace_fragment>
        vec3 c = mix(b, gl_FragColor.rgb + v5 * (1. - gl_FragColor.rgb) * vec3(.6, .42, .2), smoothstep(0., .5, d.y));
        if (nuages > 0. && d.y > .01) {
          vec2 p = d.xz / (d.y + .16) * 1.5 + tps * .012;
          float n = fb(p), n2 = fb(p + S.xz * .22);
          float k = smoothstep(1. - nuages, 1.22 - nuages, n) * smoothstep(.02, .2, d.y);
          vec3 cl = mix(vec3(1., .985, .96), b * .74 + .08, clamp((n2 - .42) * 2.1, 0., .85));
          c = mix(c, cl + v5 * (1. - cl) * vec3(.7, .5, .3), k * .92);
        }
        c += (1. - min(c, 1.)) * disque * clamp(vec3(1., .97, .9) * smoothstep(.9986, .9992, ds) + vec3(1., .88, .66) * (.8 * pow(ds, 260.) + .3 * pow(ds, 24.)), 0., 1.);
        // sous l'horizon : la couleur du sol, pour les reflets
        gl_FragColor = vec4(min(c, 1.4), 1.);
      }`,
  });
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), mat);
  ciel.renderOrder = -1;
  scene.add(ciel);

  // Reflets : une photo du ciel et du sol, prise une fois par niveau
  const pm = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), mat);
  const plancher = new THREE.Mesh(new THREE.CircleGeometry(48, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial());
  plancher.position.y = -4;
  sc.add(dome, plancher);
  let env = null;

  function regler(three, theme, c, neon, lum) {
    const L = { ...LUM[theme], ...lum };
    u.haut.value.set(c.ciel);
    u.bas.value.set(c.horizon);
    u.nuages.value = neon ? 0 : L.nuages;
    three.sun.color.set(L.couleur);
    three.sun.intensity = L.soleil;
    three.hemi.color.set(c.ciel).lerp(new THREE.Color('#ffffff'), 0.55);
    three.hemi.groundColor.set(c.sol || c.ciel).lerp(new THREE.Color('#ffffff'), 0.25);
    three.hemi.intensity = L.ciel;
    renderer.toneMappingExposure = L.expo;
    scene.fog.color.set(c.horizon);
    scene.background = null;
    plancher.material.color.set(c.sol || c.ciel);
    env?.dispose();
    env = pm.fromScene(sc, 0.02);
    scene.environment = env.texture;
    scene.environmentIntensity = L.reflets;
    scene.fog.near = 60;
    scene.fog.far = 250;
    ciel.visible = true;
    Object.assign(G, { soleil: L.soleil, brume: scene.fog.color.clone(), hemi: L.ciel, env: L.reflets, ciel: three.hemi.color.clone() });
    G.sol.copy(three.hemi.groundColor);
  }

  // Lumière d'une grotte de lave, k de 0 (dehors) à 1 (dedans)
  const G = { hemi: 0, sol: new THREE.Color(), env: 0 }, C3 = (h) => new THREE.Color(h);
  // sol, ciel : couleurs de la lumière ; plus : force ; reflets, soleil : ce qu'il en reste ; brume : couleur et distances
  const DEDANS = {
    lave: { sol: C3('#ff6420'), ciel: C3('#d98a5a'), plus: 1.1, reflets: 0.15, soleil: 1 },
    verre: { sol: C3('#3fa0a8'), ciel: C3('#9fe8f4'), plus: 0.7, reflets: 0.55, soleil: 0.5, brume: C3('#17748f'), de: 8, a: 88 },
    bille: { sol: C3('#ffd9a8'), ciel: C3('#ffffff'), plus: 0.1, reflets: 1, soleil: 1 },
    mine: { sol: C3('#ffa04a'), ciel: C3('#a9b8ff'), plus: 0.9, reflets: 0.3, soleil: 0.6 },
    glace: { sol: C3('#58b4e6'), ciel: C3('#cfeeff'), plus: 0.7, reflets: 0.5, soleil: 1 },
    tuyau: { sol: C3('#4fc862'), ciel: C3('#d9ffc9'), plus: 0.6, reflets: 0.5, soleil: 1 },
  };
  function grotte(three, k, genre = 'lave') {
    const D = DEDANS[genre];
    three.hemi.intensity = G.hemi * (1 + D.plus * k);
    three.hemi.groundColor.copy(G.sol).lerp(D.sol, k);
    three.hemi.color.copy(G.ciel).lerp(D.ciel, k);
    three.sun.intensity = G.soleil * (1 + (D.soleil - 1) * k);
    scene.environmentIntensity = G.env * (1 + (D.reflets - 1) * k);
    if (!D.brume) return;
    // sous l'eau : la brume change d'un coup, quand la caméra passe la surface
    scene.fog.color.copy(k > 0.5 ? D.brume : G.brume);
    scene.fog.near = k > 0.5 ? D.de : 60;
    scene.fog.far = k > 0.5 ? D.a : 250;
    ciel.visible = k <= 0.5;
    scene.background = k > 0.5 ? D.brume : null; // au-delà du fond marin : du bleu, pas du noir
  }

  // Ombres : la zone couverte est devant la boule, déplacée par crans pour éviter le scintillement
  const v = new THREE.Vector3();
  function suivre(three, camera, cible, t) {
    ciel.position.copy(camera.position);
    u.tps.value = t;
    v.copy(cible);
    v.set(Math.round(v.x / 3) * 3, Math.round(v.y / 3) * 3, Math.round(v.z / 3) * 3);
    three.sun.target.position.copy(v);
    three.sun.position.copy(v).addScaledVector(SOLEIL, 110);
  }
  return { regler, suivre, grotte, uniforms: u };
}

export function reglerOmbres(sun) {
  const o = sun.shadow.camera;
  o.left = o.bottom = -46;
  o.right = o.top = 46;
  o.near = 1;
  o.far = 230;
  sun.shadow.bias = -0.00015;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2.5;
  o.updateProjectionMatrix();
}
