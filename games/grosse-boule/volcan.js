// Le grand volcan : cône avec coulées qui descendent, éruption (jets de lave, fumée), et la cheminée creuse où la route descend en spirale.
// Repère local : centre de la spirale ; la route entre par +z à la hauteur yE et ressort par -z à y = 0, toutes deux à x = xl. Le sol est à y = -bas.
import { THREE } from '@kit/three.js';
import { BRUIT } from './lumiere.js';
import { temps, texLave, LAVE_GLSL } from './matieres.js';

export const VOLCAN = { rayon: 120, haut: 100, creux: 31, lave: -3.4 }, RC = 22;
const PI2 = Math.PI * 2;
const profil = (r) => { const t = Math.max(0, 1 - r / VOLCAN.rayon); return t ** 1.55; };
// distance au centre où le cône a la hauteur h
const pente = (h) => VOLCAN.rayon * (1 - (Math.max(0, h) * profil(RC) / VOLCAN.haut) ** (1 / 1.55));
const nb = (x) => x.toFixed(3);

export function creerVolcan({ bas, yE, xl }) {
  const groupe = new THREE.Group(), { rayon, haut, creux, lave } = VOLCAN, sommet = haut - bas;
  // couloirs laissés libres pour la route
  const COULOIR = `length(vec2(vL.x - (${nb(xl)}), vL.y - (vL.z > 0. ? ${nb(yE)} : 0.) - 1.8))`;

  // Cône
  const g = new THREE.CylinderGeometry(1, 1, 1, 120, 60, true), p = g.attributes.position, rc = RC;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), t = 0.5 - p.getY(i), r = rc + (rayon - rc) * t ** 1.15;
    const rav = Math.sin(a * 9 + Math.sin(t * 7)) * 0.5 + Math.sin(a * 17 + t * 9) * 0.3 + Math.sin(a * 31 - t * 14) * 0.2;
    const y = haut * profil(r) / profil(rc) + rav * 3.2 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + (t < 0.01 ? Math.sin(a * 5) * 1.8 + Math.sin(a * 11) * 0.8 : 0);
    p.setXYZ(i, Math.cos(a) * (r + rav * 1.5 * t), y - bas - 1.5, Math.sin(a) * (r + rav * 1.5 * t));
  }
  g.computeVertexNormals();
  const uni = { tps: temps, sommet: { value: sommet }, ...texLave };
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = `varying vec3 vL;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position;');
    sh.fragmentShader = `varying vec3 vL; uniform float tps, sommet; ${BRUIT} ${LAVE_GLSL}\n${sh.fragmentShader}`
      .replace('#include <color_fragment>', `
        if (${COULOIR} < 8.6) discard;
        float an = atan(vL.z, vL.x), hh = clamp((vL.y + 9.) / (sommet + 9.), 0., 1.), ray = length(vL.xz);
        vec2 q = vec2(an * 14., ray * .16);
        float n1 = fb(q), n2 = fb(vL.xz * .35 + vL.y * .2), strate = fb(vec2(ray * .5 + n1 * 2., an * 3.));
        vec3 ph1 = texture2D(tRoche, vL.xz * .035 + vL.y * .012).rgb, ph2 = texture2D(tRoche, vL.zx * .11 + 3.).rgb;
        vec3 roche = (ph1 * 1.3 + ph2 * .8 + .02) * vec3(1.18, .95, .82) * (.6 + .7 * strate) * (.75 + .5 * n1);
        // de la verdure au pied, de la cendre en haut
        roche = mix(roche, vec3(.13, .16, .05) * (.6 + .9 * n2), smoothstep(.2, .02, hh + (n2 - .5) * .16));
        roche = mix(roche, vec3(.33, .16, .11), smoothstep(.72, 1., hh) * .7);
        // coulées : ruisseaux qui serpentent et s'élargissent près du cratère
        float ser = an + .10 * sin(ray * .11) + .05 * sin(ray * .27 + 2.), k = 7., cel = floor(ser * k / 6.2832), f = abs(fract(ser * k / 6.2832) - .5 + (hz(vec2(cel, 3.)) - .5) * .5);
        float larg = (.035 + .05 * hz(vec2(cel, 8.))) * (.5 + 1.1 * hh) * 44. / max(22., ray), fin = .03 + .2 * hz(vec2(cel, 5.));
        float bord = larg * (1. + .5 * (fb(vec2(ray * .3, cel * 9.)) - .5));
        float coul = smoothstep(bord, bord * .72, f) * smoothstep(fin, fin + .06, hh);
        float halo = smoothstep(bord * 3.6, bord, f) * smoothstep(fin, fin + .06, hh);
                diffuseColor.rgb = roche * (1. - .8 * coul);`)
      .replace('#include <emissivemap_fragment>', `
        totalEmissiveRadiance += (coul > 0. ? coul * laveVive(vec2(ser * 38., ray * 1.25), vec2(0., 2.2), .75 - .6 * hh + .3 * smoothstep(bord * .3, bord, f)) * 1.15 : vec3(0.)) + halo * (1. - coul) * vec3(.3, .06, .008) + smoothstep(.95, 1.02, hh) * vec3(.7, .16, .02);`)
      // le volcan reste bien visible de loin
      .replace('#include <fog_fragment>', `vec3 net = gl_FragColor.rgb;\n#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, net, .62 * smoothstep(${nb(-bas)}, ${nb(-bas + 60)}, vL.y));`);
  };
  const cone = new THREE.Mesh(g, mat);
  cone.receiveShadow = true;
  groupe.add(cone);

  const pos = [], idx = [], A = 72;
  const grille = (nb1, nb2, f) => {
    const k = pos.length / 3;
    for (let i = 0; i <= nb1; i++) for (let j = 0; j <= nb2; j++) {
      pos.push(...f(i / nb1, (j / nb2) * PI2));
      if (i < nb1 && j < nb2) { const s = k + i * (nb2 + 1) + j; idx.push(s, s + 1, s + nb2 + 1, s + 1, s + nb2 + 2, s + nb2 + 1); }
    }
  };
  // Cheminée : large en bas, resserrée vers le cratère, ouverte sur le ciel
  const largeur = (y) => (y < 42 ? creux : creux - (creux - RC + 1) * ((y - 42) / (sommet - 47)));
  grille(54, A, (f, a) => {
    const y = lave - 1 + (sommet - 4 - lave) * f, n = 1 + 0.05 * Math.sin(a * 7 + y * 0.13) + 0.035 * Math.sin(a * 13 - y * 0.31) + 0.03 * Math.sin(y * 0.55 + a * 3), r = largeur(y) * n;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  // Lac de lave
  grille(1, 40, (f, a) => [Math.cos(a) * f * (creux + 3), lave, Math.sin(a) * f * (creux + 3)]);
  // Deux tunnels, de la cheminée au flanc
  for (const [cote, y0] of [[1, yE], [-1, 0]]) grille(16, 32, (f, a) => {
    const R = 10.4 * (1 + 0.07 * Math.sin(a * 5 + f * 9) + 0.05 * Math.sin(a * 9 - f * 17)), x = xl + Math.cos(a) * R, y = Math.max(y0 + 1.8 + Math.sin(a) * R, cote < 0 ? lave : -1e9);
    const z0 = Math.sqrt(Math.max(1, (creux * 0.86) ** 2 - x * x)), z1 = Math.sqrt(Math.max(z0 * z0, (pente(y + bas) - 0.5) ** 2 - x * x));
    return [x, y, cote * (z0 + (z1 - z0) * f)];
  });
  const gg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  gg.setIndex(idx);
  gg.computeVertexNormals();
  const interieur = (trous) => {
    const mg = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
    mg.customProgramCacheKey = () => `volcan-dedans-${trous}`;
    mg.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = `varying vec3 vL;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position;');
    sh.fragmentShader = `varying vec3 vL; uniform float tps; ${BRUIT} ${LAVE_GLSL}\n${sh.fragmentShader}`
      .replace('#include <color_fragment>', `
        ${trous ? `if (length(vL.xz) > ${nb(creux * 0.75)} && length(vL.xz) < ${nb(creux * 1.12)} && ${COULOIR} < 8.9) discard;` : ''}
        vec2 q = length(vL.xz) > ${nb(creux * 1.12)} ? vec2(vL.z * .3, vL.y * .3 + vL.x * .2) : vec2(atan(vL.z, vL.x) * 7., vL.y * .3) + vL.xz * .06;
        float n1 = fb(q), n2 = fb(q * 3.3 + 5.);
        float sol = smoothstep(${nb(lave + 0.12)}, ${nb(lave + 0.03)}, vL.y) * step(vL.y, ${nb(lave + 0.2)});
        // chutes de lave sur les parois de la cheminée
        float an = atan(vL.z, vL.x) * .7958 + .04 * sin(vL.y * .16) + .02 * sin(vL.y * .4), dansCh = step(${nb(creux * 0.8)}, length(vL.xz)) * step(1., abs(vL.x - (${nb(xl)})) - 9.);
        float ch = smoothstep(.085, .055, abs(fract(an) - .5) * (.8 + .5 * hz(vec2(floor(an), 2.)))) * dansCh;
        diffuseColor.rgb = (texture2D(tRoche, q * .22).rgb * 1.5 + texture2D(tRoche, q * .7 + .4).rgb * .7) * vec3(1.2, .92, .8) * (.5 + .9 * n1) * (1. - max(sol, ch));`)
      .replace('#include <emissivemap_fragment>', `
        float bas = smoothstep(26., -3., vL.y);
        float m = max(sol, ch), braise = smoothstep(.45, .75, fb(q * .55 + 11.));
        vec3 lv = m > 0. ? (sol > ch ? laveVive(vL.xz, vec2(-vL.z, vL.x) * .035, .48) : laveVive(vec2(an * 34., -vL.y), vec2(0., 3.4), .12) * 1.1) : vec3(0.);
        totalEmissiveRadiance += lv * m + (1. - m) * (texture2D(tBraise, q * .3).rgb * 2.6 * braise * (.35 + .65 * bas) * (.8 + .2 * sin(tps * 1.7 + vL.y * .3)) + vec3(.15, .03, .005) * bas * (.3 + 1.1 * n2));`)
      .replace('#include <fog_fragment>', 'vec3 net = gl_FragColor.rgb;\n#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, net, .62);');
    };
    return mg;
  };
  const grotte = new THREE.Mesh(gg, interieur(true));
  grotte.castShadow = true;
  groupe.add(grotte);

  // Rochers autour des quatre bouches
  const go = [], gi = [];
  for (const [cote, y0] of [[1, yE], [-1, 0]]) for (const dehors of [0, 1]) for (let i = 0; i < 24; i++) {
    const a = (i / 23) * Math.PI * 1.4 - Math.PI * 0.2, r = 9.9 + ((i * 0.618) % 1) * 1.6, d = 1.8 + ((i * 0.37) % 1) * 1.6, k = go.length / 3;
    const x = xl + Math.cos(a) * r, y = y0 + 1.8 + Math.sin(a) * r, z = cote * Math.sqrt(Math.max(1, (dehors ? pente(y + bas) : creux) ** 2 - x * x)), s = new THREE.IcosahedronGeometry(d, 1).attributes.position;
    for (let j = 0; j < s.count; j++) {
      const w = 1 + 0.28 * Math.sin(s.getX(j) * 3.1 + i) * Math.cos(s.getY(j) * 2.7 + s.getZ(j) * 2.1 + i * 2);
      go.push(x + s.getX(j) * w, y + s.getY(j) * w, z + s.getZ(j) * w * 1.2);
      gi.push(k + j);
    }
  }
  const gr = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(go, 3));
  gr.computeVertexNormals();
  const roches = new THREE.Mesh(gr, interieur(false));
  roches.castShadow = true;
  groupe.add(roches);

  // Éruption : jets de lave et fumée, calculés par la carte graphique
  const points = (n, sh, extra = {}) => {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([(i * 0.618034) % 1, (i * 0.754878) % 1, (i * 0.569840) % 1], i * 3);
    const o = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tps: temps, gros: { value: 1 } }, ...sh, ...extra }));
    o.position.y = sommet - 3;
    o.frustumCulled = false;
    groupe.add(o);
    return o;
  };
  const taille = 'gl_PointSize = min(220., T * projectionMatrix[1][1] * 500. / max(1., -mv.z)); gl_Position = projectionMatrix * mv;';
  const fumee = points(70, {
    vertexShader: `uniform float tps; varying float al, vie, gr; void main(){ vie = fract(position.x + tps * .035); float a = position.y * 6.283, r = (9. + vie * 30.) * sqrt(position.z);
      vec3 p = vec3(cos(a) * r + vie * vie * 60., vie * 95., sin(a) * r + vie * 14.); vec4 mv = modelViewMatrix * vec4(p, 1.); float T = 11. + vie * 38.; gr = position.z; al = smoothstep(0., .06, vie) * smoothstep(1., .45, vie); ${taille} }`,
    fragmentShader: `uniform float tps; varying float al, vie, gr; ${BRUIT} void main(){ vec2 c = gl_PointCoord - .5; float d = length(c), n = fb(gl_PointCoord * 3.5 + gr * 20. + tps * .1); float k = smoothstep(.5, .12, d + (n - .5) * .3);
      vec3 col = mix(vec3(.24, .2, .2), vec3(.72, .62, .55), clamp(.55 - c.y * 1.1 + (n - .5), 0., 1.)); col = mix(vec3(1., .42, .1), col, smoothstep(0., .22, vie + c.y * -.1)); gl_FragColor = vec4(col, k * al * .6); }`,
  });
  const jets = points(420, {
    vertexShader: `uniform float tps, gros; varying float al, vie; void main(){ float duree = 3.2 + position.z * 1.6; vie = fract(position.x + tps / duree); float t = vie * duree, a = position.y * 6.283;
      float force = 21. + 19. * fract(position.x * 7.3 + position.z * 3.1) + 7. * sin(tps * .8), ec = 2. + 9. * fract(position.y * 5.7);
      vec3 p = vec3(cos(a) * ec * t, force * t - 8.5 * t * t, sin(a) * ec * t); vec4 mv = modelViewMatrix * vec4(p, 1.); float T = 2.6 * gros * (1. - .55 * vie) * (.5 + fract(position.z * 9.1)); al = smoothstep(1., .75, vie); ${taille} }`,
    fragmentShader: 'varying float al, vie; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(mix(vec3(1., .93, .55), vec3(1., .28, .04), clamp(vie * 1.5 + d, 0., 1.)), al * smoothstep(.5, .2, d)); }',
  }, { blending: THREE.AdditiveBlending });
  // petits geysers sur le lac de lave
  const mGeysers = jets.material.clone();
  mGeysers.uniforms = { tps: temps, gros: { value: 0.42 } };
  const geysers = new THREE.Points(jets.geometry, mGeysers);
  geysers.position.y = lave;
  geysers.scale.set(0.5, 0.16, 0.5);
  geysers.frustumCulled = false;
  groupe.add(geysers);
  fumee.renderOrder = 1; jets.renderOrder = geysers.renderOrder = 2;

  return groupe;
}
