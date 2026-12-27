/**
 * État « appuyé » d'un bouton, sans DOM (testé dans press.test.ts).
 * Un seul pointeur à la fois ; `forceRelease()` débloque le bouton quand le relâchement
 * n'arrivera jamais (page passée en arrière-plan, perte de focus…).
 */
export class PressState {
  onDown;
  onUp;
  isDisabled;
  pointer = null;
  constructor(onDown, onUp, isDisabled = () => false) {
    this.onDown = onDown;
    this.onUp = onUp;
    this.isDisabled = isDisabled;
  }
  get pressed() {
    return this.pointer !== null;
  }
  get pointerId() {
    return this.pointer;
  }
  /** Appui. Renvoie false si ignoré (déjà appuyé par un autre doigt, ou désactivé). */
  down(pointerId) {
    if (this.pointer !== null || this.isDisabled()) return false;
    this.pointer = pointerId;
    this.onDown();
    return true;
  }
  /** Relâchement du pointeur qui a appuyé (les autres sont ignorés). */
  up(pointerId) {
    if (this.pointer === null || pointerId !== this.pointer) return false;
    this.pointer = null;
    this.onUp();
    return true;
  }
  /** Relâche quel que soit le pointeur. Renvoie true si le bouton était appuyé. */
  forceRelease() {
    if (this.pointer === null) return false;
    this.pointer = null;
    this.onUp();
    return true;
  }
}
