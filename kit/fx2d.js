// Particules et textes flottants 2D, avec pool (aucune allocation en jeu).
import { fxRng } from './rng.js';
import { juice } from './juice.js';

const MAX = 1500;
const parts = Array.from({ length: MAX }, () => ({
  alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 4, color: '#fff', g: 0, drag: 0, circle: false,
}));
const texts = [];
let cursor = 0;

const rnd = (v) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * fxRng.next() : v);

export const fx2d = {
  font: "'Trebuchet MS', system-ui, sans-serif",

  // Explosion de particules. Les valeurs [min, max] sont tirées au hasard.
  burst({
    x, y, count = 16, speed = [80, 240], angle = 0, spread = Math.PI * 2,
    life = [0.3, 0.7], size = [2, 5], colors = ['#fff'], gravity = 0, drag = 2, shape = 'square',
  }) {
    for (let i = 0; i < count; i++) {
      const p = parts[cursor];
      cursor = (cursor + 1) % MAX;
      const a = angle + (fxRng.next() - 0.5) * spread;
      const sp = rnd(speed);
      p.alive = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp;
      p.max = p.life = rnd(life);
      p.size = rnd(size);
      p.color = colors[(fxRng.next() * colors.length) | 0];
      p.g = gravity;
      p.drag = drag;
      p.circle = shape === 'circle';
    }
  },

  // Texte qui monte et disparaît (+1, COMBO...).
  text(x, y, str, { color = '#fff', size = 22, rise = 50, life = 0.8 } = {}) {
    texts.push({ x, y, str, color, size, rise, life, max: life });
  },

  update(dt) {
    for (const p of parts) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        continue;
      }
      const d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d;
      p.vy = p.vy * d + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      t.life -= dt;
      t.y -= t.rise * dt;
      if (t.life <= 0) texts.splice(i, 1);
    }
  },

  draw(ctx) {
    for (const p of parts) {
      if (!p.alive) continue;
      const k = p.life / p.max;
      const s = p.size * k;
      ctx.globalAlpha = Math.min(1, k * 1.5);
      ctx.fillStyle = p.color;
      if (p.circle) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, s, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.fillRect(p.x - s, p.y - s, s * 2, s * 2);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of texts) {
      const k = t.life / t.max;
      const pop = 1 + 0.5 * Math.max(0, (k - 0.8) / 0.2);
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.font = `bold ${Math.round(t.size * pop)}px ${fx2d.font}`;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillText(t.str, t.x, t.y + 2);
      ctx.fillStyle = t.color;
      ctx.fillText(t.str, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  },

  clear() {
    for (const p of parts) p.alive = false;
    texts.length = 0;
  },
};

juice.addSystem(fx2d.update);
