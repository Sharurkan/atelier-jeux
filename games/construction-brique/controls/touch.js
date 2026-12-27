/**
 * Suivi des doigts tactiles, sans DOM (testé dans touch.test.ts) :
 * un doigt « joystick » (moitié gauche) et un doigt « regard » (moitié droite) au plus.
 * Le visuel du joystick passe par une `JoystickView` injectée, pour que TOUTE remise à zéro
 * (doigt levé, annulé, page masquée, rotation de l'écran…) remette aussi le visuel au repos.
 */
import { computeJoystick, dragToLook } from './gestures';
export class TouchTracker {
  view;
  opts;
  /** Déplacement demandé par le joystick, dans [-1, 1]. */
  move = { x: 0, z: 0 };
  pointers = new Map();
  constructor(view, opts) {
    this.view = view;
    this.opts = opts;
  }
  /** Nombre de doigts suivis. */
  get count() {
    return this.pointers.size;
  }
  has(id) {
    return this.pointers.has(id);
  }
  hasRole(role) {
    for (const p of this.pointers.values()) if (p.role === role) return true;
    return false;
  }
  /**
   * Nouveau doigt. Pour le joystick, (originX, originY) est le centre de la base (déjà bridé
   * pour rester à l'écran) et (x, y) la position du doigt. Renvoie false si le rôle est déjà pris.
   */
  begin(id, role, x, y, originX = x, originY = y) {
    if (this.pointers.has(id) || this.hasRole(role)) return false;
    this.pointers.set(id, { role, originX, originY, lastX: x, lastY: y });
    if (role === 'joystick') {
      this.view.show(originX, originY);
      this.updateJoystick(originX, originY, x, y);
    }
    return true;
  }
  /** Doigt déplacé : renvoie la rotation à ajouter (regard), ou null. */
  moveTo(id, x, y) {
    const p = this.pointers.get(id);
    if (!p) return null;
    let look = null;
    if (p.role === 'joystick') this.updateJoystick(p.originX, p.originY, x, y);
    else look = dragToLook(x - p.lastX, y - p.lastY, this.opts.lookSensitivity());
    p.lastX = x;
    p.lastY = y;
    return look;
  }
  /** Doigt levé ou annulé. Renvoie true si le doigt était suivi. */
  end(id) {
    const p = this.pointers.get(id);
    if (!p) return false;
    this.pointers.delete(id);
    if (p.role === 'joystick') this.resetJoystick();
    return true;
  }
  /**
   * Oublie tous les doigts (page masquée, perte de focus, rotation…). Remet TOUJOURS le
   * joystick et son visuel au repos, même si aucun doigt n'était suivi (visuel resté actif).
   */
  releaseAll() {
    this.pointers.clear();
    this.resetJoystick();
  }
  resetJoystick() {
    this.move.x = 0;
    this.move.z = 0;
    this.view.hide();
  }
  updateJoystick(ox, oy, x, y) {
    const out = computeJoystick(x - ox, y - oy, this.opts.radius(), this.opts.deadZone ?? 0.15);
    this.move.x = out.x;
    this.move.z = out.z;
    this.view.setKnob(out.knobX, out.knobY);
  }
}
