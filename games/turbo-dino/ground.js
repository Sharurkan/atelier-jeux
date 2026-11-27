// Détail du sol, calculé une fois au chargement (textures générées, répétées, sans fichier) :
//  - herbe : brins fins + grandes taches plus sèches ou plus drues (casse l'aspect « vert uni ») ;
//  - sable : grains + rides de vent ; bord net et irrégulier entre herbe et sable ;
//  - lac : sable mouillé plus sombre au bord de l'eau, reflets de lumière qui dansent au fond.
// Le poids « sable » de chaque sommet arrive dans l'attribut aSoil (0 = herbe, 1 = sable).
import { THREE } from '@kit/three.js';
import { waterTime } from './water.js';

const S = 256;

// bruit de valeur répétable (période p cases) : les textures se raccordent sur leurs bords
function tileNoise(seed) {
  const h = (x, z, p) => {
    x = ((x % p) + p) % p;
    z = ((z % p) + p) % p;
    const s = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  return (x, z, p) => {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    const a = h(ix, iz, p), b = h(ix + 1, iz, p), c = h(ix, iz + 1, p), d = h(ix + 1, iz + 1, p);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

/** R : brins d'herbe, G : grains de sable, B : rides de vent, A : grandes taches. */
function detailTexture() {
  const data = new Uint8Array(S * S * 4);
  const n1 = tileNoise(1), n2 = tileNoise(2), n3 = tileNoise(3), n4 = tileNoise(4);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // brins : traits courts, clairs ou sombres, posés dans un tampon (puis mélangés au bruit)
  const blades = new Float32Array(S * S).fill(0.5);
  for (let k = 0; k < 9000; k++) {
    const x = rnd() * S, y = rnd() * S, len = 2 + rnd() * 5, l = rnd() < 0.5 ? 0.15 + rnd() * 0.25 : 0.65 + rnd() * 0.35;
    const dx = (rnd() - 0.5) * 0.8;
    for (let s = 0; s < len; s++) {
      const px = Math.floor(x + dx * s) & (S - 1), py = Math.floor(y - s) & (S - 1);
      blades[py * S + px] = blades[py * S + px] * 0.4 + l * 0.6;
    }
  }
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4, u = x / S, v = y / S;
      const tuft = (n1(u * 8, v * 8, 8) - 0.5) * 1.3 + (n1(u * 16, v * 16, 16) - 0.5) * 0.9 + (n1(u * 32, v * 32, 32) - 0.5) * 0.6;
      const g = Math.min(1, Math.max(0, 0.5 + tuft + (blades[y * S + x] - 0.5) * 0.7));
      const grain = Math.min(1, Math.max(0, 0.5 + (n2(u * 64, v * 64, 64) - 0.5) * 1.1 + (n2(u * 16, v * 16, 16) - 0.5) * 0.9 + (rnd() - 0.5) * 0.35));
      const warp = n3(u * 4, v * 4, 4) * 2.2;
      const ripple = 0.5 + 0.5 * Math.sin((u * 12 + v * 3 + warp) * Math.PI * 2);
      const big = n4(u * 4, v * 4, 4) * 0.65 + n4(u * 8, v * 8, 8) * 0.35;
      data[i] = g * 255;
      data[i + 1] = grain * 255;
      data[i + 2] = Math.pow(ripple, 1.6) * 255;
      data[i + 3] = big * 255;
    }
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** Reflets de lumière au fond de l'eau : bords de cellules (Voronoï répétable). */
function causticTexture() {
  const N = 9, pts = [];
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < N * N; k++) pts.push([(k % N + rnd()) / N, (Math.floor(k / N) + rnd()) / N]);
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      let d1 = 9, d2 = 9;
      for (const [px, py] of pts) {
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
          const d = Math.hypot(u - px - ox, v - py - oy);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
      }
      const e = Math.pow(1 - Math.min(1, (d2 - d1) * N * 2.2), 3);
      const i = (y * S + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = e * 255;
      data[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Ajoute le détail au matériau du sol (à appeler avant tout autre patch de shader). */
export function groundDetail(mat, { lake, waterY }) {
  const tDet = detailTexture(), tCaus = causticTexture();
  const prev = mat.onBeforeCompile;
  // (sans clé propre, three.js réutilise le programme d'un autre matériau « brûlable » : le détail disparaît)
  mat.customProgramCacheKey = () => 'sol-detail';
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.uniforms.tDet = { value: tDet };
    sh.uniforms.tCaus = { value: tCaus };
    sh.uniforms.uTime = waterTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSoil;\nvarying float vSoil;\nvarying vec3 vGW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSoil = aSoil;\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSoil;\nvarying vec3 vGW;\nuniform sampler2D tDet, tCaus;\nuniform float uTime;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec4 d1 = texture2D(tDet, vGW.xz / 4.0);
          vec4 d2 = texture2D(tDet, vGW.xz / 9.0 + 0.37);
          float big = texture2D(tDet, vGW.xz / 70.0).a;
          // bord herbe / sable net et dentelé (la grille du terrain est grossière : 7 m)
          float soil = smoothstep(0.42, 0.58, vSoil + (d2.a - 0.5) * 0.35 + (d1.r - 0.5) * 0.08);
          vec3 c = diffuseColor.rgb;
          // herbe : brins, touffes, taches sèches (jaunes) ou drues (sombres)
          vec3 grass = c * (0.55 + 0.9 * d1.r) * (0.8 + 0.4 * d2.r);
          grass = mix(grass, grass * vec3(1.18, 1.08, 0.62), smoothstep(0.55, 0.78, big) * 0.7);
          grass = mix(grass, grass * vec3(0.78, 0.9, 0.78), smoothstep(0.42, 0.22, big) * 0.6);
          // sable : grains, rides de vent (atténuées au loin pour ne pas scintiller)
          float fade = 1.0 - smoothstep(30.0, 90.0, length(vGW - cameraPosition));
          float rip = texture2D(tDet, vGW.xz / 5.0 + vec2(0.11, 0.3)).b;
          vec3 sand = c * (0.84 + 0.32 * d1.g) * (1.0 + (rip - 0.45) * 0.22 * fade) * (0.94 + 0.12 * d2.a);
          c = mix(grass, sand, soil);
          // lac : sable mouillé au bord, reflets de lumière qui dansent au fond
          float dl = distance(vGW.xz, vec2(${lake.x.toFixed(1)}, ${lake.z.toFixed(1)}));
          float inLake = 1.0 - smoothstep(${(lake.r + 10).toFixed(1)}, ${(lake.r + 16).toFixed(1)}, dl);
          float wet = inLake * (1.0 - smoothstep(${(waterY + 0.05).toFixed(2)}, ${(waterY + 0.75).toFixed(2)}, vGW.y));
          c *= mix(vec3(1.0), vec3(0.6, 0.62, 0.66), wet);
          float under = inLake * smoothstep(${(waterY - 0.1).toFixed(2)}, ${(waterY - 0.7).toFixed(2)}, vGW.y);
          vec2 cu = vGW.xz / 7.0;
          float ca = texture2D(tCaus, cu + vec2(uTime * 0.03, uTime * 0.017)).r;
          float cb = texture2D(tCaus, cu * 1.3 + vec2(-uTime * 0.021, uTime * 0.026) + 0.5).r;
          c += vec3(0.55, 0.75, 0.7) * min(ca, cb) * 1.6 * under;
          diffuseColor.rgb = c;
        }`);
  };
}
