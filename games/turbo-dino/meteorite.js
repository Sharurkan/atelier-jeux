// La météorite (inspirée de Super Kart Famille, src/meteorite.js) : pendant le 1er tour elle brille
// dans le ciel au-delà du volcan et se rapproche ; au 2e tour, quand on arrive sur le pont, elle fonce sur le cratère
// et explose (flash, boule de feu, secousse, rochers projetés sur la piste). Le monde passe en
// lave au 3e tour (lava.js).
// La roche : rocher scanné « rock_07 » de Poly Haven (CC0, déjà dans realiste.glb), assombri et
// rougeoyant. Le feu de la traînée : le système de particules du kit.
import { THREE } from '@kit/three.js';

export function createMeteorite({ scene, volcano, top, realGltf, from }) {
  // elle arrive de derrière le volcan, vu depuis le point « from » de la route
  const dir = new THREE.Vector3(volcano.x - from.x, 0, volcano.z - from.z).normalize();
  const root = new THREE.Group();
  scene.add(root);
  // roche : le scan rock_07 ramené à une boule, sombre avec des braises
  let rockNode = null;
  realGltf.scene.traverse((o) => {
    if (!rockNode && o.isMesh && /rock_07/i.test(o.name + (o.parent?.name ?? ''))) rockNode = o;
  });
  const mat = new THREE.MeshLambertMaterial({ color: '#3a2a22', emissive: '#ff5a10', emissiveIntensity: 0.35 });
  if (rockNode?.material?.map) mat.map = rockNode.material.map;
  const geo = rockNode ? rockNode.geometry.clone() : new THREE.IcosahedronGeometry(1, 2);
  geo.computeBoundingBox();
  const s = geo.boundingBox.getSize(new THREE.Vector3()), c = geo.boundingBox.getCenter(new THREE.Vector3());
  geo.translate(-c.x, -c.y, -c.z).scale(2 / s.x, 1.8 / s.y, 2 / s.z);
  const rock = new THREE.Mesh(geo, mat);
  root.add(rock);
  // halo de feu autour (petit, rouge-orangé, qui vacille : pas un disque rond comme le soleil)
  const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 2), new THREE.MeshBasicMaterial({ color: '#ff4a10', transparent: true, opacity: 0.15, depthWrite: false, fog: false }));
  root.add(halo);
  // longue traînée : des bouffées floues qui partent de la roche, feu jaune puis orange, rouge, et fumée grise
  // qui gonfle et s'efface (1 seul draw call : des points avec un disque doux dans le shader)
  const PUFFS = 140, TAIL_LEN = 28; // (la caméra voit jusqu'à 800 m : la traînée part sur le côté, pas vers le fond) // (en unités de la roche, ×26 m)
  const tail = new THREE.Group();
  const pPos = new Float32Array(PUFFS * 3), pCol = new Float32Array(PUFFS * 3), pSize = new Float32Array(PUFFS), pAlpha = new Float32Array(PUFFS);
  const seed = new Float32Array(PUFFS * 3);
  for (let k = 0; k < PUFFS; k++) { seed[k * 3] = k / PUFFS; seed[k * 3 + 1] = Math.sin(k * 12.9898) * 43758.5453 % 1; seed[k * 3 + 2] = Math.sin(k * 78.233) * 12345.678 % 1; }
  const tailGeo = new THREE.BufferGeometry();
  tailGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
  tailGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
  tailGeo.setAttribute('size', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage));
  tailGeo.setAttribute('alpha', new THREE.BufferAttribute(pAlpha, 1).setUsage(THREE.DynamicDrawUsage));
  const uPx = { value: 600 };
  const tailMat = new THREE.ShaderMaterial({
    uniforms: { uPx },
    vertexShader: `attribute float size; attribute float alpha; varying vec3 vC; varying float vA;
      void main() { vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * uPx / -mv.z; gl_Position = projectionMatrix * mv; }`.replace('void main', 'uniform float uPx;\nvoid main'),
    fragmentShader: `varying vec3 vC; varying float vA;
      void main() { vec2 p = gl_PointCoord - 0.5; float d = length(p) * 2.0; if (d > 1.0) discard;
        float a = pow(1.0 - d, 1.6) * vA; gl_FragColor = vec4(vC, a); }`,
    vertexColors: true, transparent: true, depthWrite: false,
  });
  const puffs = new THREE.Points(tailGeo, tailMat);
  puffs.frustumCulled = false;
  tail.add(puffs);
  root.add(tail);
  const FIRE = [new THREE.Color('#fff1c9'), new THREE.Color('#ffb347'), new THREE.Color('#ff5a10'), new THREE.Color('#8a3a1e'), new THREE.Color('#8c847a'), new THREE.Color('#c4bdb2')];
  const tc = new THREE.Color();
  /** Bouffées : chacune part de la roche et file vers le bout de la traînée en boucle (visuel seulement). */
  function puffTail(t) {
    uPx.value = innerHeight * Math.min(devicePixelRatio || 1, 2) * 0.83;
    for (let k = 0; k < PUFFS; k++) {
      const u = (seed[k * 3] + t * 0.35) % 1, a = seed[k * 3 + 1] * 6.283 + t * 0.6, r = (0.15 + u * 2.2) * (0.6 + Math.abs(seed[k * 3 + 2]) * 0.8);
      pPos[k * 3] = Math.cos(a) * r;
      pPos[k * 3 + 1] = u * u * TAIL_LEN * 0.55 + u * TAIL_LEN * 0.45;
      pPos[k * 3 + 2] = Math.sin(a) * r;
      const f = Math.min(FIRE.length - 1.001, u * 9);
      tc.copy(FIRE[Math.floor(f)]).lerp(FIRE[Math.floor(f) + 1], f % 1);
      pCol[k * 3] = tc.r; pCol[k * 3 + 1] = tc.g; pCol[k * 3 + 2] = tc.b;
      pSize[k] = (2.2 + u * 9) * 26; // (en mètres : la roche est mise à l'échelle ×26)
      pAlpha[k] = (u < 0.04 ? u / 0.04 : 1) * Math.pow(1 - u, 0.7) * (u < 0.25 ? 0.9 : 0.6);
    }
    for (const n of ['position', 'color', 'size', 'alpha']) tailGeo.attributes[n].needsUpdate = true;
  }
  root.scale.setScalar(26);

  const target = new THREE.Vector3(volcano.x, top, volcano.z);
  // au-delà du volcan, dans l'axe pont → volcan (on la voit arriver de face), pas trop haut dans le ciel
  const start = new THREE.Vector3(volcano.x + dir.x * 450, top + 220, volcano.z + dir.z * 450);
  // la traînée pointe vers là d'où elle vient (+y des cônes -> direction cible -> départ)
  // (vue de la route, elle arrive presque de face : on penche la traînée vers le haut et sur le côté pour qu'on la voie bien)
  const back = start.clone().sub(target).normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x);
  tail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), back.multiplyScalar(0.25).add(new THREE.Vector3(0, 0.55, 0)).addScaledVector(side, 1).normalize());
  // boule de feu à l'impact : sphère lumineuse qui gonfle puis s'éteint (sans lumière ajoutée)
  const fireMat = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, depthWrite: false, fog: false });
  const fire = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), fireMat);
  fire.position.set(volcano.x, top + 6, volcano.z);
  fire.visible = false;
  scene.add(fire);
  let fireT = -1;
  const st = { phase: 'sky', a: 0, t: 0, x: start.x, y: start.y, z: start.z };
  const events = { impact: 0, whoosh: 0 };
  const tmp = new THREE.Vector3();

  function reset() {
    fireT = -1;
    fire.visible = false;
    st.phase = 'sky';
    st.a = 0;
    st.t = 0;
    root.visible = true;
  }

  /** progress : avancée du joueur dans le 1er tour (0..1) ; la chute se lance avec fall(). */
  function fall() {
    if (st.phase !== 'sky') return;
    st.phase = 'fall';
    st.t = 0;
    events.whoosh++;
  }

  function update(dt, progress) {
    st.t += dt;
    if (fireT >= 0) fireT += dt;
    if (st.phase === 'sky') st.a = Math.min(0.55, progress * 0.55);
    else if (st.phase === 'fall') {
      // dernière ligne droite : elle accélère (3 s)
      const u = Math.min(1, st.t / 3);
      st.a = 0.55 + 0.45 * u * u;
      if (u >= 1) {
        st.phase = 'done';
        root.visible = false;
        events.impact++;
        fireT = 0;
      }
    }
    tmp.copy(start).lerp(target, st.a);
    st.x = tmp.x;
    st.y = tmp.y;
    st.z = tmp.z;
  }

  function render(t) {
    root.position.set(st.x, st.y, st.z);
    rock.rotation.set(t * 0.7, t * 0.4, 0);
    halo.scale.setScalar(1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05);
    if (root.visible) puffTail(t);
    mat.emissiveIntensity = 0.3 + Math.sin(t * 6) * 0.12; // (braises qui pulsent : la roche sombre reste visible)
    if (fireT >= 0) {
      const u = fireT / 2.2;
      fire.visible = u < 1;
      fire.scale.setScalar(20 + 130 * Math.sqrt(u));
      fireMat.opacity = 0.95 * (1 - u) * (1 - u);
      fireMat.color.setRGB(1, 0.85 - 0.45 * u, 0.5 - 0.45 * u);
    }
  }

  return { update, render, reset, fall, events, state: st, target };
}
