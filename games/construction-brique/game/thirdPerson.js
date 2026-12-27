/**
 * Vue 3e personne quand l'enfant est assis ou couché : on le voit (le mannequin en pavés, habillé
 * de la tenue choisie sur l'écran d'accueil : look/look.ts) sur son siège, la caméra tourne
 * autour de lui (glisser), se rapproche si un mur la gêne, et revient en douceur à la 1re personne
 * quand il se relève.
 *
 * Rien n'existe tant qu'on ne s'est jamais assis : le petit lot de pavés (1 InstancedMesh, 1 appel
 * de dessin) est créé au premier siège. Debout, après la transition de sortie, update() ne fait
 * rien (aucun coût). La tenue est « habillée » une fois par changement (setLook) : les membres ne
 * sont pas recalculés à chaque image.
 */
import * as THREE from 'three';
import { furnitureDef } from '../engine/furniture';
import { BoxBatch } from './monsters/box-batch';
import { defaultLook, dress, emitLookLying, emitLookSitting, emitLookStanding } from './look/look';
import {
  ORBIT_DISTANCE,
  applyOrbitLook,
  freeOrbitDistance,
  kidSeatPose,
  orbitDefaults,
  orbitPositionInto,
  orbitTarget,
  smoothOrbitDistance,
} from '../player/orbit';
/** Durée des transitions 1re ↔ 3e personne (s). */
export const THIRD_PERSON_TRANSITION = 0.35;
/**
 * Pavés du mannequin habillé : la tenue la plus lourde + moustache + lunettes, dans toutes les
 * poses, tient dedans (garanti par thirdPerson.test.ts).
 */
export const THIRD_PERSON_CAPACITY = 96;
const STANDING_KID = { walk: 0, speed: 0, cheer: 0 };
export class ThirdPersonView {
  scene;
  atlas;
  world;
  /** Angle de l'orbite (yaw du regard de la caméra, pitch > 0 = au-dessus). */
  orbit = { yaw: 0, pitch: 0 };
  /** Distance actuelle caméra ↔ enfant (après anti-murs). */
  distance = ORBIT_DISTANCE;
  batch = null;
  /** Tenue choisie, habillée une fois (refaite par setLook). */
  dressed;
  /** Transition 0 (1re personne) → 1 (3e personne). */
  t = 0;
  seated = false;
  time = 0;
  kid = null;
  seatKey = { id: -1, cx: 0, cy: 0, cz: 0 };
  ignoreId = -1;
  target = { x: 0, y: 0, z: 0 };
  camPos = new THREE.Vector3();
  camQuat = new THREE.Quaternion();
  euler = new THREE.Euler(0, 0, 0, 'YXZ');
  blocked = (x, y, z) => this.world.isSolid(x, y, z) && this.world.getBlock(x, y, z) !== this.ignoreId;
  constructor(scene, atlas, world, look = defaultLook()) {
    this.scene = scene;
    this.atlas = atlas;
    this.world = world;
    this.dressed = dress(look);
  }
  /** Nouvelle tenue (panneau « tenue ») : le mannequin est rhabillé, visible dès l'image suivante. */
  setLook(look) {
    this.dressed = dress(look);
  }
  /** Tenue portée par le mannequin. */
  get look() {
    return this.dressed.look;
  }
  /** Caméra (au moins en partie) en 3e personne : croix, surlignage et épée masqués. */
  get active() {
    return this.t > 0;
  }
  /** Avancement de la transition (0 = 1re personne, 1 = 3e personne). */
  get weight() {
    return smooth(this.t);
  }
  /** Pavés dessinés à la dernière image (0 debout). */
  get paves() {
    return this.batch && this.batch.mesh.visible ? this.batch.count : 0;
  }
  /**
   * Début d'image, AVANT player.update : assis, le glisser fait tourner la caméra autour de
   * l'enfant (et non plus son regard : au relever, la 1re personne reprend comme avant). Le
   * regard accumulé est consommé ici (remis à zéro).
   */
  takeLook(seat, look) {
    if (!seat) return;
    this.enter(seat);
    applyOrbitLook(this.orbit, look.yaw, look.pitch);
    look.yaw = 0;
    look.pitch = 0;
  }
  /**
   * Après player.applyToCamera (caméra 1re personne posée) : place la caméra 3e personne (avec la
   * transition) et émet le mannequin. `stand` : pieds et yaw du joueur (mannequin debout pendant
   * la transition de sortie).
   */
  update(dt, seat, stand, standYaw, camera) {
    if (!seat && this.t === 0) {
      this.seated = false;
      return; // debout : aucun coût
    }
    this.time += dt;
    if (seat) {
      this.enter(seat);
      this.t = Math.min(1, this.t + dt / THIRD_PERSON_TRANSITION);
      orbitTarget(seat, this.target);
      const free = freeOrbitDistance(this.blocked, this.target, this.orbit.yaw, this.orbit.pitch, ORBIT_DISTANCE);
      this.distance = smoothOrbitDistance(this.distance, free, dt);
      orbitPositionInto(this.target, this.orbit.yaw, this.orbit.pitch, this.distance, this.camPos);
      this.euler.set(-this.orbit.pitch, this.orbit.yaw, 0);
      this.camQuat.setFromEuler(this.euler);
    } else {
      // Relevé : la caméra 3e personne reste où elle était et l'on glisse vers les yeux.
      this.seated = false;
      this.t = Math.max(0, this.t - dt / THIRD_PERSON_TRANSITION);
    }
    const e = smooth(this.t);
    camera.position.lerp(this.camPos, e);
    camera.quaternion.slerp(this.camQuat, e);
    this.emitKid(seat, stand, standYaw, e);
  }
  /** Nouveau siège (ou premier) : angle de départ, distance libre tout de suite. */
  enter(seat) {
    const k = this.seatKey;
    if (this.seated && k.id === seat.id && k.cx === seat.cx && k.cy === seat.cy && k.cz === seat.cz) return;
    this.seated = true;
    k.id = seat.id;
    k.cx = seat.cx;
    k.cy = seat.cy;
    k.cz = seat.cz;
    this.ignoreId = seat.id;
    this.kid = kidSeatPose(furnitureDef(seat.id));
    orbitDefaults(seat, this.orbit);
    orbitTarget(seat, this.target);
    this.distance = freeOrbitDistance(this.blocked, this.target, this.orbit.yaw, this.orbit.pitch, ORBIT_DISTANCE);
    if (!this.batch) {
      this.batch = new BoxBatch(this.atlas, THIRD_PERSON_CAPACITY);
      this.batch.mesh.name = 'enfant-3e-personne';
      this.scene.add(this.batch.mesh);
    }
  }
  emitKid(seat, stand, standYaw, e) {
    const b = this.batch;
    if (!b) return;
    // Sortie : l'enfant debout reste visible pendant la 1re moitié du trajet de la caméra.
    const show = seat ? !!this.kid : e > 0.5;
    b.mesh.visible = show;
    if (!show) return;
    b.begin();
    if (seat && this.kid) {
      // Modèle : avant = +Z ; joueur : avant = (−sin yaw, −cos yaw) → rotation yaw + π.
      b.push()
        .translate(seat.x, seat.y, seat.z)
        .rotY(seat.yaw + Math.PI);
      if (this.kid.lying) {
        b.translate(0, this.kid.height, 0);
        emitLookLying(b, this.dressed, this.time);
      } else {
        emitLookSitting(b, this.dressed, this.kid.height, this.time);
      }
      b.pop();
    } else {
      b.push()
        .translate(stand.x, stand.y, stand.z)
        .rotY(standYaw + Math.PI);
      emitLookStanding(b, this.dressed, STANDING_KID, this.time);
      b.pop();
    }
    b.end(this.time);
  }
  dispose() {
    const b = this.batch;
    if (!b) return;
    this.scene.remove(b.mesh);
    b.mesh.geometry.dispose();
    b.material.dispose();
    b.mesh.dispose();
    this.batch = null;
  }
}
/** Courbe douce 0 → 1. */
function smooth(t) {
  return t * t * (3 - 2 * t);
}
