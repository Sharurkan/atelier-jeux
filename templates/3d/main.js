// Gabarit 3D : petit jeu démo "boule qui ramasse des gemmes dans la forêt".
// Remplacer la logique, garder la structure : TUNING, LOOKS, game.mode, startGame, state().
import {
  startGame, createUI, input, juice, sfx, rng, params, pickLook, palettes, applyPalette, store, damp, createQuality,
} from '@kit/index.js';
import { THREE, createThree, createParticles3D, createFinish } from '@kit/three.js';
import '@kit/ui.css';
import meta from './game.json';

// ---------- Réglages ----------
const TUNING = {
  speed: 9,
  accel: 8,
  gemCount: 8,
  roundTime: 40,
  worldRadius: 40,
  treeCount: 140, // les arbres du tour sont moins nombreux sur tablette (quality.density)
  cameraHeight: 13,
  cameraDistance: 11,
};

// ---------- Variantes visuelles (?look=xxx) ----------
const LOOKS = {
  foret: { palette: palettes.forest, sky: '#a9d6e5', ground: '#7fb069', trunk: '#7a5230', leaves: '#3f7d4e', finish: 'jouet' },
  desert: { palette: palettes.desert, sky: '#f6d6a8', ground: '#e2b97f', trunk: '#8a5a3b', leaves: '#5c9e6e', finish: 'doux' },
  neon: { palette: palettes.neon, sky: '#14112e', ground: '#231d4d', trunk: '#3b2f7a', leaves: '#b967ff', finish: 'nuit' },
};
const LOOK = pickLook(LOOKS);
const PAL = applyPalette(LOOK.palette);

// ---------- Mise en place ----------
const quality = createQuality(); // Ultra, Haute ou Tablette, selon l'appareil (?qualite=tablette pour essayer)
const three = createThree({ background: LOOK.sky, fog: [25, 75], quality });
createFinish(three, { look: LOOK.finish }); // couleurs et vignette : voir FINISH_LOOKS dans kit/finish.js
const { scene, camera } = three;
const ui = createUI();
const particles = createParticles3D(scene);
input.bindPointer(three.renderer.domElement);

// Objets temporaires réutilisés (aucune allocation dans la boucle)
const UP = new THREE.Vector3(0, 1, 0);
const tmpV = new THREE.Vector3();
const camTarget = new THREE.Vector3();

// Décor fait dans Blender : `npm run lumiere -- decor.glb games/<slug>/assets/decor.glb` peint les ombres douces dessus, puis
//   const { scene: decor } = await createGLTFLoader().loadAsync(new URL('./assets/decor.glb', import.meta.url).href);
//   scene.add(applyBaked(decor));  // et createBlobShadows(scene) pour l'ombre des objets qui bougent

// Sol
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(TUNING.worldRadius + 30, 64),
  new THREE.MeshStandardMaterial({ color: LOOK.ground, flatShading: true }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Arbres : InstancedMesh = 1 draw call pour tous les troncs, 1 pour tous les feuillages
const trunkGeo = new THREE.CylinderGeometry(0.15, 0.22, 1, 6).translate(0, 0.5, 0);
const leafGeo = new THREE.ConeGeometry(0.9, 2.2, 7).translate(0, 2, 0);
const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: LOOK.trunk, flatShading: true }), TUNING.treeCount);
const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ color: LOOK.leaves, flatShading: true }), TUNING.treeCount);
const trees = [];
{
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < TUNING.treeCount; i++) {
    const a = rng.range(0, Math.PI * 2);
    // 1/3 dans l'aire de jeu (obstacles), le reste autour (décor) : la caméra reste dégagée.
    const r = i % 3 === 0 ? rng.range(6, TUNING.worldRadius) : rng.range(TUNING.worldRadius + 2, TUNING.worldRadius + 28);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const k = rng.range(0.7, 1.5);
    q.setFromAxisAngle(UP, rng.range(0, Math.PI * 2));
    m.compose(tmpV.set(x, 0, z), q, s.set(k, k, k));
    // obstacles toujours là (la partie reste la même partout) ; arbres du tour allégés selon la qualité
    if (i % 3 && (i * 0.618) % 1 > quality.density) continue;
    trunks.setMatrixAt(n, m);
    leaves.setMatrixAt(n++, m);
    trees.push({ x, z, r: 0.45 * k });
  }
  trunks.count = leaves.count = n;
  trunks.castShadow = leaves.castShadow = true;
  trunks.computeBoundingSphere();
  leaves.computeBoundingSphere();
  scene.add(trunks, leaves);
}

// Joueur
const player = new THREE.Group();
const body = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.6, 1),
  new THREE.MeshStandardMaterial({ color: PAL.primary, flatShading: true }),
);
body.position.y = 0.6;
body.castShadow = true;
player.add(body);
scene.add(player);

// Gemmes : géométrie et matériau partagés
const gemGeo = new THREE.OctahedronGeometry(0.45);
const gemMat = new THREE.MeshStandardMaterial({ color: PAL.accent, emissive: PAL.accent, emissiveIntensity: 0.35, flatShading: true });
const gems = Array.from({ length: TUNING.gemCount }, () => {
  const g = new THREE.Mesh(gemGeo, gemMat);
  g.castShadow = true;
  scene.add(g);
  return g;
});

const game = {
  mode: 'title',
  score: 0,
  time: 0,
  best: store.get('best', 0),
  vel: new THREE.Vector3(),
  squash: 1,
  t: 0,
};

function placeGem(g) {
  const a = rng.range(0, Math.PI * 2);
  const r = rng.range(3, TUNING.worldRadius - 3);
  g.position.set(Math.cos(a) * r, 0.9, Math.sin(a) * r);
  g.scale.setScalar(0.01);
  juice.tween(g.scale, { x: 1, y: 1, z: 1 }, 0.4, juice.ease.outBack);
}

function start() {
  game.mode = 'play';
  game.score = 0;
  game.time = TUNING.roundTime;
  game.vel.set(0, 0, 0);
  player.position.set(0, 0, 0);
  gems.forEach(placeGem);
  ui.hide();
  sfx.select();
}

function gameOver() {
  game.mode = 'over';
  const record = store.best('best', game.score);
  game.best = store.get('best', 0);
  sfx.powerup();
  particles.burst({ position: player.position, count: 60, colors: [PAL.primary, PAL.accent, '#ffffff'], speed: [3, 8] });
  ui.show({
    title: record ? 'Nouveau record !' : 'Temps écoulé',
    text: `Gemmes : ${game.score}\nRecord : ${game.best}`,
    button: 'Rejouer',
    onClick: start,
  });
}

// ---------- Logique ----------
function update(dt) {
  game.t += dt;
  for (const g of gems) {
    g.rotation.y += dt * 2;
    g.position.y = 0.9 + Math.sin(game.t * 3 + g.position.x) * 0.15;
  }
  if (game.mode !== 'play') {
    if (input.pressed('action')) start();
    updateCamera(dt);
    return;
  }

  // Direction : clavier (caméra fixe, donc axes du monde) ou doigt (par rapport au centre de l'écran).
  let mx = input.axis('left', 'right');
  let mz = input.axis('up', 'down');
  if (input.pointer.down) {
    const dx = input.pointer.x - innerWidth / 2;
    const dy = input.pointer.y - innerHeight / 2;
    const d = Math.hypot(dx, dy);
    mx = d > 20 ? dx / d : 0;
    mz = d > 20 ? dy / d : 0;
  }
  const len = Math.hypot(mx, mz) || 1;
  game.vel.x = damp(game.vel.x, (mx / len) * TUNING.speed, TUNING.accel, dt);
  game.vel.z = damp(game.vel.z, (mz / len) * TUNING.speed, TUNING.accel, dt);
  player.position.addScaledVector(game.vel, dt);

  // Collisions arbres (repousse) + bord du monde
  for (const t of trees) {
    const dx = player.position.x - t.x;
    const dz = player.position.z - t.z;
    const d = Math.hypot(dx, dz);
    const min = t.r + 0.6;
    if (d < min && d > 0.0001) {
      player.position.x = t.x + (dx / d) * min;
      player.position.z = t.z + (dz / d) * min;
    }
  }
  const r = Math.hypot(player.position.x, player.position.z);
  if (r > TUNING.worldRadius) player.position.multiplyScalar(TUNING.worldRadius / r);

  // La boule roule
  body.rotation.x += (game.vel.z * dt) / 0.6;
  body.rotation.z -= (game.vel.x * dt) / 0.6;

  // Gemmes
  for (const g of gems) {
    if (tmpV.copy(g.position).setY(0).distanceTo(player.position) < 1.2) {
      game.score++;
      sfx.coin();
      particles.burst({ position: g.position, colors: [PAL.accent, '#ffffff'] });
      juice.punch(game, 'squash', 0.4);
      juice.shake(0.15);
      placeGem(g);
    }
  }

  game.time -= dt;
  if (game.time <= 0) {
    game.time = 0;
    gameOver();
  }
  updateCamera(dt);
}

function updateCamera(dt) {
  camTarget.set(player.position.x, TUNING.cameraHeight, player.position.z + TUNING.cameraDistance);
  camera.position.x = damp(camera.position.x, camTarget.x, 5, dt);
  camera.position.y = damp(camera.position.y, camTarget.y, 5, dt);
  camera.position.z = damp(camera.position.z, camTarget.z, 5, dt);
}

// ---------- Dessin ----------
function render() {
  body.scale.setScalar(game.squash);
  three.followShadow(player.position);
  camera.lookAt(player.position.x, 0.5, player.position.z);
  // Shake appliqué puis retiré : l'état de la caméra n'est pas modifié.
  const o = juice.offset;
  camera.position.x += o.x * 0.03;
  camera.position.y += o.y * 0.03;
  three.render();
  camera.position.x -= o.x * 0.03;
  camera.position.y -= o.y * 0.03;

  ui.syncFlash();
  ui.setHud(`<span>Gemmes ${game.score}</span><span>${Math.ceil(game.time)} s</span>`);
}

// ---------- Lancement ----------
camera.position.set(0, TUNING.cameraHeight, TUNING.cameraDistance);
const loop = startGame({
  update,
  render,
  debugInfo: three.info,
  state: () => ({
    mode: game.mode,
    look: LOOK.key,
    score: game.score,
    time: +game.time.toFixed(2),
    player: { x: +player.position.x.toFixed(2), z: +player.position.z.toFixed(2) },
  }),
  onPause(paused) {
    if (game.mode !== 'play') return;
    loop.pause(paused);
    if (paused) ui.show({ title: 'Pause', button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } });
    else ui.hide();
  },
});

ui.show({
  title: meta.title,
  text: 'Flèches / ZQSD ou doigt pour rouler\nRamasse un max de gemmes',
  button: 'Jouer',
  onClick: start,
});
quality.mountPicker(document.querySelector('.overlay .panel'));
if (params.test && params.get('screen') !== 'title') start();
