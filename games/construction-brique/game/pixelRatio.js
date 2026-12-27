export const DEFAULT_MIN_PIXEL_RATIO = 0.75;
class Window {
  sum = 0;
  count = 0;
  reset() {
    this.sum = 0;
    this.count = 0;
  }
  get avg() {
    return this.count > 0 ? this.sum / this.count : 0;
  }
}
export class PixelRatioAdjuster {
  current;
  min;
  max;
  step;
  slowMs;
  slowWindowMs;
  fastMs;
  fastWindowMs;
  ignoreAboveMs;
  slow = new Window();
  fast = new Window();
  /** Multiplicateur de la fenêtre de remontée (recul après une remontée ratée). */
  backoff = 1;
  lastChangeWasRaise = false;
  constructor(opts) {
    this.min = opts.min ?? DEFAULT_MIN_PIXEL_RATIO;
    this.max = Math.max(this.min, opts.max ?? opts.initial);
    this.current = clamp(opts.initial, this.min, this.max);
    this.step = opts.step ?? 0.25;
    this.slowMs = opts.slowMs ?? 33;
    this.slowWindowMs = opts.slowWindowMs ?? 2000;
    this.fastMs = opts.fastMs ?? 20;
    this.fastWindowMs = opts.fastWindowMs ?? 5000;
    this.ignoreAboveMs = opts.ignoreAboveMs ?? 250;
  }
  get value() {
    return this.current;
  }
  /** Durée d'une image (ms). Renvoie la nouvelle valeur si elle change, sinon `null`. */
  sample(frameMs) {
    if (!(frameMs > 0) || frameMs > this.ignoreAboveMs) return null;
    this.slow.sum += frameMs;
    this.slow.count++;
    this.fast.sum += frameMs;
    this.fast.count++;
    if (this.slow.sum >= this.slowWindowMs) {
      const avg = this.slow.avg;
      this.slow.reset();
      if (avg > this.slowMs && this.current > this.min) {
        if (this.lastChangeWasRaise) this.backoff = Math.min(this.backoff * 2, 8);
        return this.change(Math.max(this.min, this.current - this.step), false);
      }
    }
    if (this.fast.sum >= this.fastWindowMs * this.backoff) {
      const avg = this.fast.avg;
      this.fast.reset();
      if (avg < this.fastMs && this.current < this.max) {
        return this.change(Math.min(this.max, this.current + this.step), true);
      }
    }
    return null;
  }
  change(v, raise) {
    this.current = Math.round(v * 1000) / 1000;
    this.lastChangeWasRaise = raise;
    this.slow.reset();
    this.fast.reset();
    return this.current;
  }
}
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
