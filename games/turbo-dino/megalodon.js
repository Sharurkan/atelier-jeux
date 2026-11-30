// Mégalodon (~18 m), modèle réaliste animé « Megalodon » de Sealife Fan 3 (CC-BY 4.0, voir assets/CREDITS.txt).
// Il tourne dans le lac, l'aileron hors de l'eau, jaillit quand le joueur passe à côté, et surtout
// attaque le kart porté par le ptéranodon : il sort à la verticale sous lui et mord (animation « Bite »).
import { THREE } from '@kit/three.js';
import { makeDino } from './dinos.js';

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const MEGA_SCALE = 4; // essai : mégalodon quatre fois plus grand (72 m)

export function createMegalodon({ scene, lake, model, rng }) {
  const S = MEGA_SCALE; // (taille : 1 = 18 m)
  const d = makeDino(model, 18 * S, rng);
  const anim = (suffix) => model.animations.find((a) => a.name.endsWith('|' + suffix))?.name;
  const SWIM = anim('Swim'), FAST = anim('Swim Fast'), BITE = anim('Bite');
  d.play(SWIM);
  scene.add(d.root);
  const root = d.root;

  const R = lake.r * 0.75;
  const st = { phase: Math.PI, jump: -1, wait: 7.5, x: 0, y: -1.9 * S, z: 0, ang: 0, pitch: 0, roll: 0, time: 0 };
  const events = { splash: 0, x: 0, z: 0, wake: false, clac: 0 };
  // attaque : il jaillit sous le kart porté par le ptéranodon, gueule ouverte, et mord juste en dessous
  const atk = { on: false, x: 0, z: 0, ang: 0, top: 0, delay: 0, t: 0, D: 2.0 + 0.3 * S, clac: false, out: false };
  /** x, z : point visé ; ang : cap ; kartY : hauteur du kart à ce moment ; tMid : dans combien de secondes. */
  function attack(x, z, ang, kartY, tMid) {
    // grand saut : la moitié du corps sort de l'eau, juste à côté du kart (sa gueule claque à sa hauteur)
    Object.assign(atk, { on: true, x, z, ang, top: Math.max(kartY - 1.5 - 4.5 * S, 4.1 * S), delay: Math.max(0, tMid - atk.D / 2), t: 0, clac: false, out: false });
    st.jump = -1;
  }

  function update(dt, player) {
    st.time += dt;
    d.mixer.update(dt);
    if (atk.on && atk.delay <= 0) {
      atk.t += dt / atk.D;
      const u = Math.min(1, atk.t), s = Math.sin(Math.PI * u);
      // (décalé sur le côté du trajet du kart, d'où il se penche vers lui : il ne le traverse pas)
      const off = S > 1 ? 3 * S : 0;
      // (et un peu devant : la caméra, derrière le kart, voit tout le saut)
      const fwd = S > 1 ? 4 * S : 0, ta = atk.ang - Math.PI / 2;
      st.x = atk.x - Math.sin(atk.ang) * off + Math.sin(ta) * fwd;
      st.z = atk.z - Math.cos(atk.ang) * off + Math.cos(ta) * fwd;
      st.ang = atk.ang;
      st.y = -9 * S + (atk.top + 9 * S) * s;
      st.pitch = -1.25 * Math.sqrt(s); // presque à la verticale, le museau vers le kart
      st.roll = 0;
      // morsure synchronisée : la gueule se referme au moment où il touche presque le kart
      if (u > 0.25 && d.current !== BITE) d.play(BITE, 0.15);
      if (!atk.clac && u >= 0.53) {
        atk.clac = true;
        events.clac++;
      }
      const above = st.y > -2;
      if (above !== atk.out) {
        atk.out = above;
        events.splash++;
        events.x = st.x;
        events.z = st.z;
      }
      if (u >= 1) {
        atk.on = false;
        st.wait = 6;
        d.play(SWIM, 0.5);
      }
      events.wake = false;
      return;
    }
    if (atk.on) atk.delay -= dt;
    st.phase -= (dt * 8.5) / R;
    st.x = lake.x + Math.cos(st.phase) * R;
    st.z = lake.z + Math.sin(st.phase) * R;
    st.ang = Math.atan2(Math.sin(st.phase), -Math.cos(st.phase));
    const near = Math.hypot(player.x - lake.x, player.z - lake.z) < 150;
    if (st.jump < 0) {
      st.y = -1.9 * S; // seul l'aileron sort de l'eau
      st.pitch = 0;
      st.roll = 0;
      st.wait -= dt;
      events.wake = near;
      // (plus de sauts au hasard : il ne jaillit que pour croquer le kart du joueur pendant la traversée)
      const p = null;
      if (p !== null) {
        st.phase = p; // il jaillit là où le joueur regarde
        st.x = lake.x + Math.cos(p) * R;
        st.z = lake.z + Math.sin(p) * R;
        st.jump = 0;
        d.play(FAST, 0.2);
        events.splash++;
        events.x = st.x;
        events.z = st.z;
      }
    } else {
      events.wake = false;
      st.jump += dt / 2.6;
      const s = Math.sin(Math.PI * st.jump);
      st.y = -1.9 * S + 17 * S * s;
      st.pitch = -Math.cos(Math.PI * st.jump) * 1.0;
      st.roll = s * 0.35;
      if (st.jump > 0.2 && st.jump < 0.3 && d.current !== BITE) d.play(BITE, 0.2);
      if (st.jump >= 1) {
        st.jump = -1;
        st.wait = 9;
        d.play(SWIM, 0.4);
        events.splash++;
        events.x = st.x;
        events.z = st.z;
      }
    }
    void smooth;
  }

  function render() {
    root.position.set(st.x, st.y, st.z);
    root.rotation.set(st.pitch, st.ang, st.roll, 'YXZ');
  }

  /** Position de l'aileron (pour le sillage). */
  const fin = { x: 0, z: 0 };
  const finPos = () => {
    fin.x = st.x + Math.sin(st.ang) * -0.5;
    fin.z = st.z + Math.cos(st.ang) * -0.5;
    return fin;
  };

  /** Pendant l'attaque : le point visé suit le kart (le requin reste sous lui, un peu devant). */
  function follow(x, z) {
    if (!atk.on) return;
    atk.x = x;
    atk.z = z;
  }

  return { update, render, events, finPos, attack, follow, state: st, root };
}
