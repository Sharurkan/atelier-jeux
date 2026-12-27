/** Logique temporelle pure de l'interface, avec horloge injectable (testée dans timing.test.ts). */
const defaultClock = () => performance.now();
/**
 * Appui long : `start()` au contact, `cancel()` au relâchement, `poll()` à chaque frame.
 * `poll()` renvoie true UNE seule fois quand la durée est atteinte.
 */
export class LongPress {
  durationMs;
  now;
  startedAt = null;
  fired = false;
  constructor(durationMs = 2000, now = defaultClock) {
    this.durationMs = durationMs;
    this.now = now;
  }
  start() {
    this.startedAt = this.now();
    this.fired = false;
  }
  /** Relâché avant la fin = annulé (rien ne se déclenche). */
  cancel() {
    this.startedAt = null;
    this.fired = false;
  }
  get active() {
    return this.startedAt !== null && !this.fired;
  }
  /** Avancement dans [0, 1] (0 si inactif). */
  progress() {
    if (this.startedAt === null) return 0;
    if (this.fired) return 1;
    return Math.min(1, Math.max(0, (this.now() - this.startedAt) / this.durationMs));
  }
  poll() {
    if (this.startedAt === null || this.fired) return false;
    if (this.now() - this.startedAt >= this.durationMs) {
      this.fired = true;
      return true;
    }
    return false;
  }
}
/**
 * Répétition tant qu'un bouton est maintenu : une action immédiate à l'appui,
 * puis une toutes les `intervalMs` après un premier délai `initialDelayMs`.
 */
export class HoldRepeater {
  intervalMs;
  initialDelayMs;
  now;
  next = null;
  constructor(intervalMs = 300, initialDelayMs = 350, now = defaultClock) {
    this.intervalMs = intervalMs;
    this.initialDelayMs = initialDelayMs;
    this.now = now;
  }
  /** Appui : renvoie toujours 1 (l'action immédiate). */
  press() {
    this.next = this.now() + this.initialDelayMs;
    return 1;
  }
  release() {
    this.next = null;
  }
  get held() {
    return this.next !== null;
  }
  /** Nombre d'actions dues depuis le dernier appel (0, 1, ou plus si la frame a pris du retard, bridé à 3). */
  poll() {
    if (this.next === null) return 0;
    const t = this.now();
    let n = 0;
    while (t >= this.next && n < 3) {
      n++;
      this.next += this.intervalMs;
    }
    if (t >= this.next) this.next = t + this.intervalMs; // rattrapage abandonné après une longue pause
    return n;
  }
}
