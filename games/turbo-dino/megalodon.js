// Mégalodon (~18 m), modèle réaliste animé « Megalodon » de Sealife Fan 3 (CC-BY 4.0, voir assets/CREDITS.txt).
// Il tourne dans le lac, l'aileron hors de l'eau, jaillit quand le joueur passe à côté, et surtout
// attaque le kart porté par le ptéranodon : il sort à la verticale sous lui et mord (animation « Bite »).
import { THREE } from '@kit/three.js';
import { makeDino } from './dinos.js';

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const MEGA_GAPE = -1.8; // décalage (× taille) entre l'axe du corps et l'ouverture de la gueule
export const MEGA_SCALE = 4; // essai : mégalodon quatre fois plus grand (72 m)

export function createMegalodon({ scene, lake, model, rng }) {
  const S = MEGA_SCALE; // (taille : 1 = 18 m)
  const d = makeDino(model, 18 * S, rng);
  const anim = (suffix) => model.animations.find((a) => a.name.endsWith('|' + suffix))?.name;
  const SWIM = anim('Swim'), FAST = anim('Swim Fast'), BITE = anim('Bite');
  d.play(SWIM);
  scene.add(d.root);
  const root = d.root;
  // mâchoire (os jaw) : on l'ouvre plus grand que l'animation pendant le saut, le kart passe dedans
  const jaw = root.getObjectByName('jaw_016'), jawRest = jaw ? jaw.quaternion.clone() : null, jawQ = new THREE.Quaternion(), JAW_X = new THREE.Vector3(1, 0, 0);
  let jawOpen = 0;

  const R = lake.r * 0.75;
  const st = { phase: Math.PI, jump: -1, wait: 7.5, x: 0, y: -1.9 * S, z: 0, ang: 0, pitch: 0, roll: 0, time: 0 };
  const events = { splash: 0, x: 0, z: 0, wake: false, clac: 0 };
  // attaque : il jaillit sous le kart porté par le ptéranodon, gueule ouverte, et mord juste en dessous
  const atk = { on: false, x: 0, z: 0, ang: 0, top: 0, delay: 0, t: 0, D: 2.0 + 0.3 * S, clac: false, out: false };
  /** x, z : point visé ; ang : cap ; kartY : hauteur du kart à ce moment ; tMid : dans combien de secondes. */
  function attack(x, z, ang, kartY, tMid) {
    // grand saut vertical : la gueule s'ouvre à la hauteur du kart, le museau 3 m au-dessus (le kart passe dedans)
    Object.assign(atk, { on: true, x, z, ang, top: kartY + 2.5 * S - 4.9 * S, delay: Math.max(0, tMid - atk.D / 2), t: 0, clac: false, out: false });
    st.jump = -1;
  }

  function update(dt, player) {
    st.time += dt;
    if (jaw) jaw.quaternion.copy(jawRest); // (repart de la pose de repos : sinon nos rotations s'additionnent)
    d.mixer.update(dt);
    if (atk.on && atk.delay <= 0) {
      atk.t += dt / atk.D;
      const u = Math.min(1, atk.t);
      // saut vertical pile sous le passage du kart : il monte, reste un instant gueule ouverte à la hauteur du kart
      // (le kart passe dedans), claque, et retombe au même endroit (il ne sort jamais du lac)
      const s = u < 0.38 ? Math.sin((u / 0.38) * Math.PI / 2) : u < 0.62 ? 1 : Math.cos(((u - 0.62) / 0.38) * Math.PI / 2);
      // (de profil : décalé côté dos pour que l'ouverture de la gueule, côté ventre, tombe pile sur le trajet du kart)
      st.x = atk.x + Math.sin(atk.ang) * MEGA_GAPE * S;
      st.z = atk.z + Math.cos(atk.ang) * MEGA_GAPE * S;
      st.ang = atk.ang;
      st.y = -9 * S + (atk.top + 9 * S) * s + (u >= 0.38 && u < 0.62 ? Math.sin(((u - 0.38) / 0.24) * Math.PI) * 0.4 * S : 0);
      st.pitch = -Math.PI / 2 * Math.min(1, s * 1.3);
      st.roll = 0;
      // gueule grande ouverte en montant, CLAC une fois le kart passé dedans
      if (u > 0.15 && u < 0.56 && d.current !== FAST) d.play(FAST, 0.15);
      if (u >= 0.56 && d.current !== BITE) d.play(BITE, 0.05);
      // gueule grande ouverte de la montée jusqu'au passage du kart, puis CLAC
      jawOpen += ((u > 0.12 && u < 0.56 ? 1 : 0) - jawOpen) * Math.min(1, dt * (u < 0.56 ? 6 : 25));
      if (jaw) jaw.quaternion.multiply(jawQ.setFromAxisAngle(JAW_X, jawOpen * 0.75));
      if (!atk.clac && u >= 0.56) {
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
  function follow() {
    return; // (saut vertical : il reste pile sous le point de passage du kart, calculé par attack())
  }

  return { update, render, events, finPos, attack, follow, state: st, root };
}
