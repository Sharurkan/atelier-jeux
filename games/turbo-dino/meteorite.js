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
  const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 2), new THREE.MeshBasicMaterial({ color: '#ff4a10', transparent: true, opacity: 0.25, depthWrite: false, fog: false }));
  root.add(halo);
  // longue traînée de feu et de fumée derrière elle (cônes emboîtés, du jaune au rouge sombre)
  const tail = new THREE.Group();
  const tailParts = [];
  for (const [len, r, color, op] of [[10, 1.1, '#ffcf6a', 0.55], [18, 1.0, '#ff7a1f', 0.42], [28, 0.95, '#d23a12', 0.3], [42, 1.3, '#5a4a40', 0.3]]) {
    const g = new THREE.ConeGeometry(r, len, 10, 1, true).translate(0, len / 2, 0); // (base contre la roche, pointe au bout de la traînée)
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    tail.add(m);
    tailParts.push(m);
  }
  root.add(tail);
  root.scale.setScalar(26);

  const target = new THREE.Vector3(volcano.x, top, volcano.z);
  // au-delà du volcan, dans l'axe pont → volcan (on la voit arriver de face), pas trop haut dans le ciel
  const start = new THREE.Vector3(volcano.x + dir.x * 450, top + 220, volcano.z + dir.z * 450);
  // la traînée pointe vers là d'où elle vient (+y des cônes -> direction cible -> départ)
  // (vue de la route, elle arrive presque de face : on penche la traînée vers le haut et sur le côté pour qu'on la voie bien)
  const back = start.clone().sub(target).normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x);
  tail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), back.add(new THREE.Vector3(0, 0.7, 0)).addScaledVector(side, 1.6).normalize());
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
    for (let k = 0; k < tailParts.length; k++) tailParts[k].scale.set(1, 1 + Math.sin(t * (7 + k * 3) + k) * 0.12, 1); // (la traînée vacille)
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
