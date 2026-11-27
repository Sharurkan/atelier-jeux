// Habillage du retour vers l'arrivée : panneaux en bois qui annoncent le saut au-dessus des raptors,
// public de dinos herbivores de chaque côté de la ligne, guirlandes de fanions, confettis au passage
// de la ligne.
import { THREE } from '@kit/three.js';
import { mergeGeometries, paint } from './models.js';

export const FINISHDECO = { flags: 4, perFlag: 14 };

export function createFinishDeco({ scene, track, look, rng, heightAt, jumpI }) {
  const N = track.N;
  const P = (i, lat, y = 0) => new THREE.Vector3(track.cx[i] + track.nx[i] * lat, y, track.cz[i] + track.nz[i] * lat);

  // ---------- panneaux en bois avant le saut (« Attention raptors ! ») ----------
  const signTex = (txt, sub) => {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 160;
    const g = cv.getContext('2d');
    g.fillStyle = look.signWood;
    g.fillRect(0, 0, 256, 160);
    g.strokeStyle = 'rgba(40,25,10,0.5)';
    for (let k = 0; k < 9; k++) { g.lineWidth = 1 + (k % 3); g.beginPath(); g.moveTo(0, 12 + k * 17); g.lineTo(256, 10 + k * 17 + (k % 2) * 3); g.stroke(); }
    g.lineWidth = 8;
    g.strokeStyle = look.signEdge;
    g.strokeRect(4, 4, 248, 152);
    g.fillStyle = look.signInk;
    g.textAlign = 'center';
    g.font = 'bold 34px Trebuchet MS, sans-serif';
    g.fillText(txt, 128, 62);
    g.font = 'bold 26px Trebuchet MS, sans-serif';
    g.fillText(sub, 128, 112);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  {
    const posts = [];
    const signs = [
      { k: 70, txt: '⚠ RAPTORS', sub: 'droit devant !' },
      { k: 42, txt: 'TREMPLIN', sub: 'accélère !' },
    ];
    for (const s of signs) {
      const i = (jumpI - s.k + N) % N;
      for (const side of [1, -1]) {
        const p = P(i, side * (track.wallAt + 2.2));
        const y = heightAt(p.x, p.z);
        posts.push(paint(new THREE.CylinderGeometry(0.16, 0.2, 3.4, 6).translate(p.x, y + 1.7, p.z), look.deadWood));
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshLambertMaterial({ map: signTex(s.txt, s.sub), side: THREE.DoubleSide }));
        m.position.set(p.x, y + 3.2, p.z);
        m.rotation.y = track.ang[i] + Math.PI + side * 0.35; // (tourné vers les karts qui arrivent)
        scene.add(m);
      }
    }
    scene.add(new THREE.Mesh(mergeGeometries(posts), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  }

  // ---------- guirlandes de fanions au-dessus de la route, avant la ligne ----------
  {
    const parts = [], cols = [look.candyA, look.candyB, '#ffffff', look.kerbA];
    for (let f = 0; f < FINISHDECO.flags; f++) {
      const i = (N - 8 - f * 9) % N, h = track.height[i];
      const L = P(i, track.wallAt + 0.5, h + 8.2), R = P(i, -(track.wallAt + 0.5), h + 8.2);
      for (const p of [L, R]) parts.push(paint(new THREE.CylinderGeometry(0.12, 0.15, 8.5, 6).translate(p.x, h + 4.1, p.z), look.deadWood));
      for (let k = 0; k < FINISHDECO.perFlag; k++) {
        const t = (k + 0.5) / FINISHDECO.perFlag, sag = Math.sin(t * Math.PI) * 0.9;
        const q = L.clone().lerp(R, t);
        const tri = new THREE.BufferGeometry();
        const ax = track.nx[i], az = track.nz[i];
        tri.setAttribute('position', new THREE.Float32BufferAttribute([
          q.x + ax * 0.32, q.y - sag, q.z + az * 0.32, q.x - ax * 0.32, q.y - sag, q.z - az * 0.32, q.x, q.y - sag - 0.7, q.z,
        ], 3));
        parts.push(paint(tri, cols[(k + f) % cols.length]));
      }
    }
    scene.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }

  // ---------- public : places des herbivores de chaque côté de la ligne (dinos.js les crée) ----------
  const crowd = [];
  for (let k = 0; k < 8; k++) {
    const i = (N - 6 - k * 6) % N, side = k % 2 ? 1 : -1;
    const lat = side * (track.wallAt + 5 + (k % 3) * 3);
    const p = P(i, lat);
    crowd.push({ x: p.x, z: p.z, ang: Math.atan2(track.cx[i] - p.x, track.cz[i] - p.z), key: ['trice', 'para', 'stego', 'trice'][k % 4] });
  }

  // ---------- confettis (mêmes particules que le jeu) : déclenchés au passage de la ligne ----------
  return {
    crowd,
    confetti(particles, k, colors) {
      const i = 16, h = track.height[i]; // (devant le kart : les confettis lui tombent dessus)
      for (const side of [1, -1]) {
        const p = P(i, side * (track.wallAt + 0.5), h + 6);
        particles.burst({ position: p, count: 70, colors, speed: [3, 9], lift: 6, lifeTime: [1.2, 2.2], gravity: -5 });
      }
    },
  };
}
