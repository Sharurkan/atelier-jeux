// Rendu three.js réglé pour un joli résultat par défaut, et léger sur mobile.
import * as THREE from 'three';
import { params } from './params.js';
import { isTouch } from './input.js';
import { createDynamicResolution } from './quality.js';

export function createThree({
  parent = document.getElementById('app') ?? document.body,
  fov = 55, near = 0.1, far = 400,
  background = '#a9d6e5', fog = [30, 120], shadows = true,
  quality = null, // profil de createQuality() : netteté, ombres, résolution adaptée
  maxPixelRatio = quality?.pixelRatio ?? (isTouch ? 1.5 : 2),
  dynamicResolution = !!quality,
} = {}) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: params.test, // pour les captures
    powerPreference: 'high-performance',
  });
  const sharp = Math.min(devicePixelRatio || 1, maxPixelRatio);
  renderer.setPixelRatio(sharp);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.style.display = 'block';
  parent.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  if (fog) scene.fog = new THREE.Fog(background, fog[0], fog[1]);

  const camera = new THREE.PerspectiveCamera(fov, 1, near, far);

  // Ciel + sol (ambiance) et soleil (ombres).
  const hemi = new THREE.HemisphereLight('#ffffff', '#6b5a48', 1.4);
  const sun = new THREE.DirectionalLight('#fff3dc', 2.6);
  sun.position.set(20, 40, 15);
  sun.castShadow = shadows;
  const size = quality?.shadowMap ?? (isTouch ? 1024 : 2048);
  sun.shadow.mapSize.set(size, size);
  const sc = sun.shadow.camera;
  sc.left = -30;
  sc.right = 30;
  sc.top = 30;
  sc.bottom = -30;
  sc.near = 1;
  sc.far = 120;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun, sun.target);

  function resize() {
    const w = parent.clientWidth || innerWidth;
    const h = parent.clientHeight || innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // Le soleil suit une position (ombres nettes autour du joueur).
  function followShadow(target) {
    sun.position.set(target.x + 20, target.y + 40, target.z + 15);
    sun.target.position.copy(target);
  }

  // Résolution adaptée au rythme réel (jamais en test : les captures doivent être identiques)
  const dyn = dynamicResolution && !params.test ? createDynamicResolution({ min: quality?.minScale ?? 0.6 }) : null;
  function tick() {
    const k = dyn?.tick(performance.now());
    if (k) renderer.setPixelRatio(sharp * k);
  }

  return {
    quality, tick,
    THREE, renderer, scene, camera, sun, hemi, resize, followShadow,
    render: () => { tick(); renderer.render(scene, camera); },
    info: () => ({ ...(quality ? { image: quality.id, nettete: +renderer.getPixelRatio().toFixed(2) } : null), calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
  };
}
