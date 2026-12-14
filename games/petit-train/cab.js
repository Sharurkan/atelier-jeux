// Cabine de conduite : pare-brise, montants, essuie-glaces, pupitre et instruments.
// Repère local : origine au niveau du rail, à l'avant de la cabine ; -z = vers l'avant, x = droite.
import { THREE } from '@kit/three.js';
import { dirtTexture, dialTexture, reflectionTexture } from './textures.js';
import { fxRng, isTouch } from '@kit/index.js';
import { U, PARS_LUMIERE } from './ambiance.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const W_BOTTOM = { y: 2.12, z: -0.62, half: 1.32 };
const W_TOP = { y: 3.2, z: -0.1, half: 1.18 };

function quad(a, b, c, d) {
  // a=bas-gauche, b=bas-droite, c=haut-droite, d=haut-gauche
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

export function createCab({ livery = '#1f5fa8', modele }) {
  const group = new THREE.Group();
  const M = {
    rubber: new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.9 }),
    needle: new THREE.MeshBasicMaterial({ color: '#ff5a1f' }),
    livery: new THREE.MeshStandardMaterial({ color: livery, metalness: 0.3, roughness: 0.35 }),
    white: new THREE.MeshStandardMaterial({ color: '#eceeef', metalness: 0.2, roughness: 0.4 }),
    glass: new THREE.MeshStandardMaterial({
      color: '#a9bfcc', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.1,
      envMapIntensity: 1.6, depthWrite: false,
    }),
    sideGlass: new THREE.MeshStandardMaterial({ color: '#8fa5b2', roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false }),
    reflet: new THREE.MeshBasicMaterial({ map: reflectionTexture(), transparent: true, depthWrite: false, opacity: 0.16, blending: THREE.AdditiveBlending }),
    // goutte : petite lentille qui montre le ciel en bas et le sol en haut, et accroche les lumières
    drop: new THREE.ShaderMaterial({
      uniforms: { ...U, uCiel: { value: new THREE.Color() }, uFlash: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vP; varying float vG; void main() { vP = position.xy; vG = fract( instanceMatrix[3].x * 91.7 + instanceMatrix[0].x * 713.0 ); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }',
      fragmentShader: '#include <common>\n' + PARS_LUMIERE + /* glsl */`
uniform vec3 uCiel; uniform float uFlash; varying vec2 vP; varying float vG;
void main() {
  float r = length( vP ); if ( r > 1.0 ) discard;
  float h = sqrt( 1.0 - r * r );
  float bas = smoothstep( 0.55, -0.75, vP.y );
  vec3 c = uCiel * mix( 0.3, 1.12, bas );
  vec3 l = lampesEn( cameraPosition.xz - aPhareD.xz * -18.0 );
  c += l * 0.16 * bas * ( 0.4 + vG ) + uFlash * 0.4 * bas;
  float eclat = smoothstep( 0.3, 0.05, length( vP - vec2( -0.35, 0.42 ) ) );
  c += eclat * ( uCiel * 0.8 + l * 0.35 );
  gl_FragColor = vec4( c, smoothstep( 1.0, 0.82, r ) * mix( 0.78, 0.3, h * h ) );
  #include <colorspace_fragment>
}` }),
    dirt: new THREE.MeshBasicMaterial({ map: dirtTexture(), transparent: true, depthWrite: false, opacity: 0.55 }),
  };

  // ---------- Intérieur : modèle Blender (blender/cabine.py), pièces fixes d'un seul tenant ----------
  const inter = modele.mat;
  group.add(new THREE.Mesh(modele.geo.cabine, inter));
  const plafond = new THREE.MeshBasicMaterial({ color: '#fdfbf4' });
  const ceilLight = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.012, 0.4), plafond);
  inter.emissive = new THREE.Color('#fff1d8');
  inter.emissiveMap = inter.map;
  ceilLight.position.set(0, 3.322, 1.0);
  group.add(ceilLight);
  for (const sx of [-1, 1]) { // vitres latérales, glissées dans l'épaisseur de la paroi
    const p = [[2.16, -0.38], [2.16, 1.05], [3.08, 1.2], [3.08, -0.02]].map(([y, z]) => [sx * 1.465, y, z]);
    group.add(new THREE.Mesh(sx < 0 ? quad(p[1], p[0], p[3], p[2]) : quad(...p), M.sideGlass));
  }

  // ---------- Pare-brise ----------
  const bl = [-W_BOTTOM.half, W_BOTTOM.y, W_BOTTOM.z];
  const br = [W_BOTTOM.half, W_BOTTOM.y, W_BOTTOM.z];
  const tr = [W_TOP.half, W_TOP.y, W_TOP.z];
  const tl = [-W_TOP.half, W_TOP.y, W_TOP.z];
  const glass = new THREE.Mesh(quad(bl, br, tr, tl), M.glass);
  glass.renderOrder = 2;
  // saleté légèrement à l'intérieur de la vitre
  const off = (p) => [p[0], p[1] - 0.004, p[2] + 0.006];
  const dirt = new THREE.Mesh(quad(off(bl), off(br), off(tr), off(tl)), M.dirt);
  dirt.renderOrder = 3;
  const off2 = (p) => [p[0], p[1] - 0.008, p[2] + 0.012];
  const reflet = new THREE.Mesh(quad(off2(bl), off2(br), off2(tr), off2(tl)), M.reflet);
  reflet.renderOrder = 4;
  group.add(glass, dirt, reflet);
  // ---------- Capot visible sous le pare-brise ----------
  const hood = new THREE.Mesh(quad([-1.4, 1.62, -1.75], [1.4, 1.62, -1.75], [1.42, 2.06, -0.66], [-1.42, 2.06, -0.66]), M.white);
  const stripe = new THREE.Mesh(quad([-1.41, 1.7, -1.55], [1.41, 1.7, -1.55], [1.41, 1.82, -1.25], [-1.41, 1.82, -1.25]), M.livery);
  stripe.position.y = 0.004;
  group.add(hood, stripe);

  // ---------- Essuie-glaces ----------
  const up = new THREE.Vector3(0, W_TOP.y - W_BOTTOM.y, W_TOP.z - W_BOTTOM.z).normalize();
  const right = new THREE.Vector3(1, 0, 0);
  const normal = new THREE.Vector3().crossVectors(right, up); // vers l'avant/extérieur ? (right x up)
  const basis = new THREE.Matrix4().makeBasis(right, up, normal);
  const wipers = [];
  for (const px of [-0.62, 0.38]) {
    const base = new THREE.Group();
    base.quaternion.setFromRotationMatrix(basis);
    base.position.set(px, W_BOTTOM.y + 0.04, W_BOTTOM.z - 0.03).addScaledVector(normal, -0.03);
    const arm = new THREE.Group();
    arm.add(new THREE.Mesh(modele.geo.essuie, inter));
    base.add(arm);
    group.add(base);
    wipers.push(arm);
  }
  let wiperPhase = 0;

  // ---------- Gouttes de pluie sur le pare-brise ----------
  // repère de la vitre : x vers la droite, y vers le haut le long de la vitre (m), depuis le bas
  const GLASS_LEN = Math.hypot(W_TOP.y - W_BOTTOM.y, W_TOP.z - W_BOTTOM.z);
  const glassFrame = new THREE.Group();
  glassFrame.quaternion.setFromRotationMatrix(basis);
  glassFrame.position.set(0, W_BOTTOM.y, W_BOTTOM.z).addScaledVector(normal, -0.006);
  group.add(glassFrame);
  const DROPS = isTouch ? 320 : 800;
  const drops = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 12), M.drop, DROPS);
  drops.count = 0;
  drops.frustumCulled = false;
  drops.renderOrder = 3;
  glassFrame.add(drops);
  const D = Array.from({ length: DROPS }, () => ({ on: false, x: 0, y: 0, r: 0, v: 0, t: 0 }));
  const dM = new THREE.Matrix4();
  const WIPER_X = [-0.62, 0.38];
  let spawnAcc = 0;
  let prevTheta = 1.45;
  let frame = 0;
  function updateDrops(dt, rain, kmh, theta) {
    // apparition : plus de gouttes avec la pluie et la vitesse (le train fonce dans les gouttes)
    spawnAcc += dt * rain * (DROPS * 0.28 + kmh * 2.6);
    let libreI = 0;
    const naitre = (x, y, r) => {
      while (libreI < DROPS && D[libreI].on) libreI++;
      if (libreI >= DROPS) return null;
      const d = D[libreI];
      d.on = true; d.x = x; d.y = y; d.r = r; d.v = 0; d.t = fxRng.next();
      return d;
    };
    while (spawnAcc >= 1) {
      spawnAcc -= 1;
      const y = fxRng.next() * GLASS_LEN;
      const half = W_BOTTOM.half + (W_TOP.half - W_BOTTOM.half) * (y / GLASS_LEN);
      if (!naitre((fxRng.next() * 2 - 1) * half, y, 0.0026 + fxRng.next() ** 3 * (0.008 + 0.009 * rain))) { spawnAcc = 0; break; }
    }
    // une goutte lourde coule ; le vent la pousse vers le haut et les côtés à vitesse
    const vent = Math.max(0, kmh - 35) * 0.0065;
    const lo = Math.min(theta, prevTheta) - 0.04;
    const hi = Math.max(theta, prevTheta) + 0.04;
    const balai = hi - lo > 0.09 || theta < 1.4;
    let n = 0;
    for (const d of D) {
      if (!d.on) continue;
      const seuil = 0.0078 - Math.min(0.003, vent * 0.006);
      const but = d.r > seuil ? (vent - 0.11) * (d.r / 0.008) : 0;
      d.v += (but - d.v) * Math.min(1, dt * 3);
      if (Math.abs(d.v) > 0.01) {
        d.t += dt * 2.3;
        d.x += (Math.sin(d.t * 5.1 + d.r * 9000) * 0.1 * Math.abs(d.v) + d.x * vent * 0.25) * dt;
        d.y += d.v * dt;
        // traînée : petites gouttes laissées derrière, gouttes avalées en route
        if (fxRng.next() < Math.abs(d.v) * dt * 38) { naitre(d.x + (fxRng.next() - 0.5) * d.r, d.y - Math.sign(d.v) * d.r * 2, d.r * (0.2 + 0.2 * fxRng.next())); d.r *= 0.985; }
        if (((n + frame) & 3) === 0) for (const q of D) if (q.on && q !== d && q.r < d.r && Math.abs(q.x - d.x) < d.r + q.r && Math.abs(q.y - d.y) < d.r + q.r) { d.r = Math.min(0.018, Math.cbrt(d.r ** 3 + q.r ** 3)); q.on = false; }
      } else if (rain < 0.02) { d.r -= dt * 0.00012; if (d.r < 0.001) { d.on = false; continue; } } // sèche
      if (d.y < 0 || d.y > GLASS_LEN || Math.abs(d.x) > W_BOTTOM.half) { d.on = false; continue; }
      if (balai) {
        for (const px of WIPER_X) {
          const dx = d.x - px;
          const dy = d.y - 0.04;
          const len = Math.hypot(dx, dy);
          const phi = Math.atan2(-dx, dy);
          if (len > 0.12 && len < 0.88 && phi > lo && phi < hi) d.on = false;
        }
        if (!d.on) continue;
      }
      dM.makeScale(d.r * (1 - Math.min(0.3, Math.abs(d.v) * 0.5)), d.r * (1.08 + Math.min(1.6, Math.abs(d.v) * 3)), 1).setPosition(d.x, d.y, 0);
      drops.setMatrixAt(n++, dM);
    }
    frame++;
    prevTheta = theta;
    drops.count = n;
    drops.instanceMatrix.needsUpdate = true;
  }

  // ---------- Pupitre ----------
  // Plan incliné des instruments (local : x droite, y vers le pare-brise, z vers le conducteur)
  const panel = new THREE.Group();
  panel.position.set(0, 2.0, -0.08);
  panel.rotation.x = -0.95;
  group.add(panel);
  const PW = 2.7;
  const PH = 0.72;
  const panelCanvas = document.createElement('canvas');
  panelCanvas.width = 2048;
  panelCanvas.height = 548;
  const pc = panelCanvas.getContext('2d');
  pc.scale(2, 2);
  const panelTex = new THREE.CanvasTexture(panelCanvas);
  panelTex.colorSpace = THREE.SRGBColorSpace;
  panelTex.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.6, transparent: true, depthWrite: false }));
  face.position.z = -0.009; // inscriptions posées sur le pupitre
  face.material.emissive = new THREE.Color('#ffe2b0');
  face.material.emissiveMap = panelTex;
  face.material.emissiveIntensity = 0;
  panel.add(face);
  const toCanvas = (x, y) => [((x + PW / 2) / PW) * 1024, ((PH / 2 - y) / PH) * 274];

  function drawPanelBase() {
    pc.clearRect(0, 0, 1024, 274);
    pc.fillStyle = '#c3c9ce';
    pc.font = '10px Arial, sans-serif';
    pc.textAlign = 'center';
    const label = (t, x, y) => {
      const [cx, cy] = toCanvas(x, y);
      pc.fillText(t, cx, cy);
    };
    label('VA', LIGHTS[0].x, 0.22);
    label('PORTES', LIGHTS[1].x, 0.22);
    label('URG.', LIGHTS[2].x, 0.22);
    label('PANTO', LIGHTS[3].x, 0.22);
    label('FREIN', LIGHTS[4].x, 0.22);
    label('T', -1.02, 0.25);
    label('0', -1.02, 0.0);
    label('F', -1.02, -0.22);
    label('AVERTISSEUR', 0.82, -0.25);
    label('ESSUIE-GLACE', 1.05, -0.25);
    // fente du manipulateur
    const [sx, sy] = toCanvas(-0.92, 0.26);
    const [ex, ey] = toCanvas(-0.88, -0.26);
    pc.fillStyle = '#0c0d0f';
    pc.fillRect(sx, sy, ex - sx, ey - sy);
    pc.strokeStyle = '#5a6168';
    pc.lineWidth = 1;
    for (let i = -7; i <= 5; i++) {
      const y = i >= 0 ? (i / 5) * 0.24 : (i / 7) * 0.24;
      const [a, b] = toCanvas(-0.94, y);
      const [c2] = toCanvas(-0.86, y);
      pc.beginPath();
      pc.moveTo(a, b);
      pc.lineTo(c2, b);
      pc.stroke();
    }
    panelTex.needsUpdate = true;
  }

  // Cadrans
  function dial(x, y, r, opts) {
    const g = new THREE.Group();
    g.position.set(x, y, -0.007);
    const faceM = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ map: dialTexture(opts) }));
    const needle = new THREE.Mesh(new THREE.BoxGeometry(r * 0.06, r * 0.82, 0.002).translate(0, r * 0.36, 0.004), M.needle);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.09, 16), M.rubber);
    cap.position.z = 0.007;
    const cover = new THREE.Mesh(new THREE.CircleGeometry(r * 1.02, 40), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.06, roughness: 0.05, depthWrite: false }));
    cover.position.z = 0.012;
    g.add(faceM, needle, cap, cover);
    panel.add(g);
    return { needle, max: opts.max, face: faceM.material };
  }
  const setNeedle = (d, v) => {
    const f = Math.min(1, Math.max(0, v / d.max));
    const a = Math.PI * 0.75 + f * Math.PI * 1.5; // angle canvas (sens horaire)
    d.needle.rotation.z = -a - Math.PI / 2; // 3D : sens anti-horaire, aiguille le long de +y
  };
  const speedo = dial(-0.36, 0.0, 0.16, { max: 160, step: 10, major: 20, label: 'km/h', red: 140 });
  // mode sans limite : compteur gradué jusqu'à 400 km/h
  const cadrans = { 160: speedo.face.map, 400: null };
  function setSpeedo(max) {
    if (speedo.max === max) return;
    cadrans[max] ||= dialTexture({ max: 400, step: 25, major: 50, label: 'km/h' });
    speedo.max = max;
    speedo.face.map = cadrans[max];
  }
  const cg = dial(-0.66, 0.1, 0.075, { max: 10, step: 0.5, major: 2, label: 'CG bar' });
  const cf = dial(-0.66, -0.12, 0.075, { max: 6, step: 0.5, major: 1, label: 'CF bar' });
  const amp = dial(-0.06, 0.08, 0.075, { max: 1200, step: 100, major: 400, label: 'A' });
  // repère de vitesse limite sur le tachymètre
  const limitMark = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.002).translate(0, 0.165, 0.006), new THREE.MeshBasicMaterial({ color: '#ffcf2b' }));
  speedo.needle.parent.add(limitMark);

  // Voyants
  const LIGHTS = [
    { x: -0.62, color: '#ffcf2b' }, // VA
    { x: -0.5, color: '#3ddc84' }, // portes
    { x: -0.38, color: '#ff3b30' }, // urgence
    { x: -0.26, color: '#4fa3ff' }, // panto
    { x: -0.14, color: '#ff9f1a' }, // frein
  ];
  const lightGeo = new THREE.CircleGeometry(0.017, 16);
  for (const L of LIGHTS) {
    L.mat = new THREE.MeshBasicMaterial({ color: '#202326' });
    L.on = new THREE.Color(L.color);
    L.off = new THREE.Color('#202326');
    const m = new THREE.Mesh(lightGeo, L.mat);
    m.position.set(L.x, 0.27, -0.004);
    panel.add(m);
  }
  drawPanelBase();

  // Écran d'information
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 320;
  screenCanvas.height = 200;
  const scx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.25), new THREE.MeshBasicMaterial({ map: screenTex }));
  screen.position.set(0.32, 0.04, -0.006);
  panel.add(screen);

  // Manipulateur traction / frein
  const leverPivot = new THREE.Group();
  leverPivot.position.set(-0.9, 0, 0);
  leverPivot.add(new THREE.Mesh(modele.geo.manipulateur, inter));
  panel.add(leverPivot);
  // Boutons
  const hornBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2b6cd8', roughness: 0.4 }));
  hornBtn.position.set(0.82, -0.18, 0.01);
  const wiperKnob = new THREE.Group();
  wiperKnob.position.set(1.05, -0.18, 0.01);
  wiperKnob.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.025, 16).rotateX(Math.PI / 2), M.rubber));
  const knobMark = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.025, 0.002).translate(0, 0.012, 0.014), M.white);
  wiperKnob.add(knobMark);
  panel.add(hornBtn, wiperKnob);

  // ---------- Siège / œil du conducteur ----------
  const eye = new THREE.Group(); // le jeu y accroche la caméra
  eye.position.set(-0.36, 2.72, 0.95);
  group.add(eye);

  // Tout ce qui est dans la cabine : pas d'ombres projetées (éclairage intérieur doux)
  group.traverse((o) => {
    if (o.isMesh) {
      if (o.material.isMeshStandardMaterial && o !== hood && o !== stripe) o.material.defines = { ...o.material.defines, CABINE: 1 }; // pas de pluie ni de phares dedans
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });

  let screenT = 0;
  let lastName = null;
  function update(dt, s) {
    setSpeedo(s.libre ? 400 : 160);
    limitMark.visible = !s.libre;
    setNeedle(speedo, s.kmh);
    setNeedle(cg, s.cg);
    setNeedle(cf, s.cf);
    setNeedle(amp, s.amps);
    const lf = Math.min(1, s.limit / 160);
    limitMark.rotation.z = -(Math.PI * 0.75 + lf * Math.PI * 1.5) - Math.PI / 2;
    // manipulateur : avant = traction, arrière = frein
    const lv = s.notch >= 0 ? (s.notch / 5) * 0.55 : (s.notch / 7) * 0.55;
    leverPivot.rotation.x = -lv;
    const lights = [s.vaWarn, s.doors, s.emergency, true, s.glisse ? Math.floor(s.horloge * 6) % 2 === 0 : s.cf > 0.3]; // FREIN clignote quand les roues glissent
    // éclairage : cadrans rétroéclairés la nuit, plafonnier à la demande
    if (s.ambiance) {
      const A = s.ambiance, n = A.nuit, cl = A.clarte;
      M.drop.uniforms.uCiel.value.copy(A.u.uBrume.value).multiplyScalar(1.05);
      M.drop.uniforms.uFlash.value = s.flash || 0;
      M.dirt.color.setScalar(0.06 + 0.94 * cl);
      M.reflet.opacity = 0.16 * (0.1 + 0.9 * cl) + (s.plafonnier ? 0.12 * n : 0);
      M.reflet.color.set('#ffffff');
      plafond.color.set('#fdfbf4').multiplyScalar(s.plafonnier ? 1 : 0.05 + 0.6 * cl * (1 - n));
      inter.emissiveIntensity = (s.plafonnier ? 0.42 * (0.15 + 0.85 * n) : 0) + 0.012 * n;
      face.material.emissiveIntensity = 0.75 * n;
      for (const d of [speedo, cg, cf, amp]) d.face.color.setRGB(1 - 0.22 * n, 1 - 0.3 * n, 1 - 0.42 * n);
    }
    LIGHTS.forEach((L, i) => L.mat.color.copy(lights[i] ? L.on : L.off));
    hornBtn.position.z = s.horn ? 0.004 : 0.01;
    wiperKnob.rotation.z = s.wipers ? -0.8 : 0;
    // Essuie-glaces : aller-retour, s'arrêtent en position de repos
    if (s.wipers || wiperPhase % (Math.PI * 2) > 0.02) {
      wiperPhase += dt * 3.2;
      if (!s.wipers && wiperPhase % (Math.PI * 2) < dt * 3.3) wiperPhase = 0;
    }
    const a = (1 - Math.cos(wiperPhase)) / 2; // 0 = repos, 1 = haut
    wipers[0].rotation.z = 1.45 - a * 1.5;
    wipers[1].rotation.z = 1.45 - a * 1.5;
    updateDrops(dt, s.rain || 0, s.kmh, 1.45 - a * 1.5);
    // écran : rafraîchi 4 fois par seconde
    screenT -= dt;
    if (screenT <= 0 || s.nextName !== lastName) {
      lastName = s.nextName;
      screenT = 0.25;
      drawScreen(s);
    }
  }

  function drawScreen(s) {
    const g = scx;
    g.fillStyle = '#050a10';
    g.fillRect(0, 0, 320, 200);
    g.fillStyle = '#0f2236';
    g.fillRect(0, 0, 320, 30);
    g.fillStyle = '#cfe3f5';
    g.font = 'bold 18px Arial, sans-serif';
    g.textAlign = 'left';
    g.fillText(s.clock, 10, 22);
    g.textAlign = 'right';
    g.fillText(s.notchLabel, 310, 22);
    g.textAlign = 'left';
    g.font = '16px Arial, sans-serif';
    g.fillStyle = '#8fb3d1';
    g.fillText('Prochain arrêt', 10, 54);
    g.fillStyle = '#ffffff';
    g.font = 'bold 20px Arial, sans-serif';
    g.fillText(s.nextName, 10, 78);
    g.font = '16px Arial, sans-serif';
    g.fillStyle = '#8fb3d1';
    g.fillText(s.nextTime, 10, 102);
    g.fillStyle = s.delayColor;
    g.fillText(s.delay, 150, 102);
    g.fillStyle = '#8fb3d1';
    g.fillText(`Distance ${s.dist}`, 10, 126);
    g.fillText(s.libre ? 'Vitesse libre' : 'Limite', 10, 158);
    g.fillStyle = '#ffcf2b';
    g.font = 'bold 26px Arial, sans-serif';
    if (!s.libre) g.fillText(`${s.limit}`, 70, 162);
    g.font = '15px Arial, sans-serif';
    g.fillStyle = '#8fb3d1';
    g.fillText(s.nextLimit, 130, 158);
    if (s.alerte) g.fillStyle = '#ff8a80';
    g.fillText(s.msg, 10, 188);
    screenTex.needsUpdate = true;
  }

  mergeStatic();
  return { group, eye, update };

  // Fusionne les pièces fixes opaques par matériau : quelques draw calls au lieu de 70
  function mergeStatic() {
    const dyn = new Set();
    const mark = (o) => o.traverse((x) => dyn.add(x));
    wipers.forEach(mark);
    mark(leverPivot);
    mark(wiperKnob);
    mark(hornBtn);
    mark(limitMark);
    mark(screen);
    for (const d of [speedo, cg, cf, amp]) mark(d.needle);
    group.updateMatrixWorld(true);
    const byMat = new Map();
    group.traverse((o) => {
      if (!o.isMesh || dyn.has(o) || o.material.transparent || LIGHTS.some((L) => L.mat === o.material)) return;
      if (o.material.map && o.material.map.isCanvasTexture && o.material.map !== panelTex) return;
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(o);
    });
    for (const [mat, list] of byMat) {
      if (list.length < 2) continue;
      const geos = list.map((o) => {
        const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        if (!g.attributes.normal) g.computeVertexNormals();
        return g;
      });
      const merged = mergeGeometries(geos);
      if (!merged) continue;
      for (const o of list) o.parent.remove(o);
      const m = new THREE.Mesh(merged, mat);
      m.renderOrder = list[0].renderOrder;
      group.add(m);
    }
  }
}
