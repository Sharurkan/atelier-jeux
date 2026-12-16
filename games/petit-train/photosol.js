// Photo aérienne du sol (version PC), nettoyée par outils/sol-reel.mjs : les dalles proches sont assemblées par la carte
// graphique dans une grande image qui suit le train (1 m par pixel) ; au-delà, une image de toute la région.
import { THREE } from '@kit/three.js';

const vide = new THREE.DataTexture(new Uint8Array([90, 94, 66, 255]), 1, 1);
vide.colorSpace = THREE.SRGBColorSpace; vide.needsUpdate = true;
// valeurs partagées par les matières de sol (champs.js)
export const PHOTO = { uPhoto: { value: vide }, uLoin: { value: vide }, uPCadre: { value: new THREE.Vector3() }, uEn: { value: new THREE.Vector4() }, uEnO: { value: new THREE.Vector2() }, uVue: { value: new THREE.Vector4(0, 0, 1, 1) } };

export function createPhotoSol({ renderer, line, infos }) {
  const { fe, fn } = line.rot, O = line.origin, T = infos.photo, existe = new Set(infos.photos.map((p) => p.join())), dalles = new Map();
  const PX = 4096, COTE = 4096;
  PHOTO.uEn.value.set(fn, -fe, -fe, -fn); PHOTO.uEnO.value.set(O.e, O.n);
  PHOTO.uVue.value.set(infos.vue.e, infos.vue.n, 1 / infos.vue.w, 1 / infos.vue.h);
  const rt = new THREE.WebGLRenderTarget(PX, PX, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.SRGBColorSpace });
  rt.texture.anisotropy = 16;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-COTE / 2, COTE / 2, COTE / 2, -COTE / 2, 1, 100);
  cam.up.set(0, 0, -1);
  const charge = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const texture = (im) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  charge.load(new URL('./assets/sol/loin.webp', import.meta.url).href, (im) => { const t = texture(im); t.anisotropy = 8; PHOTO.uLoin.value = t; });
  const monde = (E, N) => { const e = E - O.e, n = N - O.n; return [e * fn - n * fe, -e * fe - n * fn]; };
  function demander(i, j) {
    const k = i + ',' + j; if (dalles.has(k) || !existe.has(k)) return;
    const d = { i, j, m: null }; dalles.set(k, d);
    charge.load(new URL(`./assets/sol/${i}_${j}.webp`, import.meta.url).href, (im) => {
      if (!dalles.has(k)) return;
      const g = new THREE.BufferGeometry(), p = [], b = 0.5;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const [x, z] = monde((i + u) * T + (u ? b : -b), (j + v) * T + (v ? b : -b)); p.push(x, 0, z); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
      d.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: texture(im), side: THREE.DoubleSide, toneMapped: false, fog: false, depthTest: false })); d.m.frustumCulled = false;
      scene.add(d.m); sale = true;
    });
  }
  let cx = 1e9, cz = 1e9, sale = false, pret = 0;
  function update(x, z, temps) {
    if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) > 350) {
      cx = Math.round(x / 50) * 50; cz = Math.round(z / 50) * 50; sale = true;
      const E = cx * fn - cz * fe + O.e, N = -cx * fe - cz * fn + O.n, R = COTE * 0.72;
      for (let i = Math.floor((E - R) / T); i <= Math.floor((E + R) / T); i++) for (let j = Math.floor((N - R) / T); j <= Math.floor((N + R) / T); j++) demander(i, j);
      for (const [k, d] of dalles) if (Math.hypot((d.i + 0.5) * T - E, (d.j + 0.5) * T - N) > 5200) { dalles.delete(k); if (d.m) { scene.remove(d.m); d.m.material.map.image.close?.(); d.m.material.map.dispose(); d.m.material.dispose(); d.m.geometry.dispose(); } }
    }
    if (!sale || temps < pret) return;
    sale = false; pret = temps + 0.25;
    cam.position.set(cx, 50, cz); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld();
    const rtA = renderer.getRenderTarget(), col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), om = renderer.shadowMap.autoUpdate, ac = renderer.autoClear;
    renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(rtA); renderer.setClearColor(col, al); renderer.shadowMap.autoUpdate = om; renderer.autoClear = ac;
    PHOTO.uPhoto.value = rt.texture; PHOTO.uPCadre.value.set(cx - COTE / 2, cz - COTE / 2, 1 / COTE);
  }
  return { update, get pret() { if (sale) return false; for (const d of dalles.values()) if (!d.m) return false; return dalles.size > 0; } };
}
