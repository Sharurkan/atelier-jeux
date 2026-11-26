// Gabarit 2D : petit jeu démo "attrape les pièces".
// Remplacer la logique, garder la structure : TUNING, LOOKS, game.mode, startGame, state().
import {
  startGame, createCanvas2D, createUI, input, juice, fx2d, sfx, rng, params, pickLook,
  palettes, applyPalette, store, clamp, damp, dist,
} from '@kit/index.js';
import '@kit/ui.css';
import meta from './game.json';

// ---------- Réglages (à ajuster en jouant) ----------
const TUNING = {
  playerSpeed: 340,
  playerAccel: 12,
  playerSize: 22,
  coinCount: 5,
  enemySpeed: 150,
  enemyEvery: 5, // un ennemi de plus tous les N points
  roundTime: 30,
};

// ---------- Variantes visuelles (?look=xxx) ----------
// Pendant la conception : proposer 2-3 looks, l'utilisateur choisit, garder le gagnant en premier.
const LOOKS = {
  sunset: { palette: palettes.sunset, round: 8, outline: true },
  retro: { palette: palettes.retro, round: 0, outline: false },
  candy: { palette: palettes.candy, round: 14, outline: true },
};
const LOOK = pickLook(LOOKS);
const PAL = applyPalette(LOOK.palette);

// ---------- Mise en place ----------
const W = 960;
const H = 540;
const view = createCanvas2D({ width: W, height: H });
const { ctx } = view;
const ui = createUI();
input.bindPointer(view.canvas, view.toLocal);

const game = {
  mode: 'title', // title | play | over
  score: 0,
  time: 0,
  best: store.get('best', 0),
  player: { x: W / 2, y: H / 2, vx: 0, vy: 0, scale: 1 },
  coins: [],
  enemies: [],
};

function spawnCoin() {
  const c = { x: rng.range(50, W - 50), y: rng.range(80, H - 50), r: 11, bob: rng.range(0, 6.28), scale: 0 };
  juice.tween(c, { scale: 1 }, 0.35, juice.ease.outBack);
  return c;
}

function spawnEnemy() {
  const a = rng.range(0, Math.PI * 2);
  return { x: rng.pick([40, W - 40]), y: rng.range(80, H - 40), vx: Math.cos(a) * TUNING.enemySpeed, vy: Math.sin(a) * TUNING.enemySpeed, r: 17 };
}

function start() {
  game.mode = 'play';
  game.score = 0;
  game.time = TUNING.roundTime;
  Object.assign(game.player, { x: W / 2, y: H / 2, vx: 0, vy: 0, scale: 1 });
  game.coins = Array.from({ length: TUNING.coinCount }, spawnCoin);
  game.enemies = [spawnEnemy()];
  fx2d.clear();
  ui.hide();
  sfx.select();
}

function gameOver(reason) {
  game.mode = 'over';
  const record = store.best('best', game.score);
  game.best = store.get('best', 0);
  sfx.lose();
  ui.show({
    title: record ? 'Nouveau record !' : reason,
    text: `Score : ${game.score}\nRecord : ${game.best}`,
    button: 'Rejouer',
    onClick: start,
  });
}

// ---------- Logique (pas fixe) ----------
function update(dt) {
  if (game.mode !== 'play') {
    if (input.pressed('action')) start();
    return;
  }
  const p = game.player;
  const s = TUNING.playerSize;

  // Direction : clavier, ou doigt/souris maintenu.
  let mx = input.axis('left', 'right');
  let my = input.axis('up', 'down');
  if (input.pointer.down) {
    const dx = input.pointer.x - p.x;
    const dy = input.pointer.y - p.y;
    const d = Math.hypot(dx, dy);
    mx = d > 10 ? dx / d : 0;
    my = d > 10 ? dy / d : 0;
  }
  const len = Math.hypot(mx, my) || 1;
  p.vx = damp(p.vx, (mx / len) * TUNING.playerSpeed, TUNING.playerAccel, dt);
  p.vy = damp(p.vy, (my / len) * TUNING.playerSpeed, TUNING.playerAccel, dt);
  p.x = clamp(p.x + p.vx * dt, s, W - s);
  p.y = clamp(p.y + p.vy * dt, s, H - s);

  // Pièces
  for (let i = 0; i < game.coins.length; i++) {
    const c = game.coins[i];
    c.bob += dt * 4;
    if (dist(p.x, p.y, c.x, c.y) < s + c.r + 4) {
      game.score++;
      sfx.coin();
      fx2d.burst({ x: c.x, y: c.y, count: 14, colors: [PAL.secondary, PAL.fg], speed: [60, 220] });
      fx2d.text(c.x, c.y - 20, '+1', { color: PAL.secondary });
      juice.punch(p, 'scale', 0.35);
      game.coins[i] = spawnCoin();
      if (game.score % TUNING.enemyEvery === 0) {
        game.enemies.push(spawnEnemy());
        juice.shake(0.25);
      }
    }
  }

  // Ennemis
  for (const e of game.enemies) {
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.x < e.r || e.x > W - e.r) e.vx *= -1;
    if (e.y < e.r || e.y > H - e.r) e.vy *= -1;
    e.x = clamp(e.x, e.r, W - e.r);
    e.y = clamp(e.y, e.r, H - e.r);
    if (dist(p.x, p.y, e.x, e.y) < s * 0.8 + e.r) {
      sfx.hit();
      juice.hitstop(0.08);
      juice.shake(0.7);
      juice.flash(PAL.danger, 0.25, 0.5);
      fx2d.burst({ x: p.x, y: p.y, count: 40, colors: [PAL.primary, PAL.danger, PAL.fg], speed: [100, 380] });
      gameOver('Touché !');
      return;
    }
  }

  game.time -= dt;
  if (game.time <= 0) {
    game.time = 0;
    gameOver('Temps écoulé');
  }
}

// ---------- Dessin ----------
function shape(x, y, size, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.roundRect(x - size, y - size + 5, size * 2, size * 2, LOOK.round);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - size, y - size, size * 2, size * 2, LOOK.round);
  ctx.fill();
  if (LOOK.outline) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.stroke();
  }
}

function eyes(x, y, size, lookX, lookY) {
  ctx.fillStyle = '#fff';
  for (const sx of [-0.35, 0.35]) {
    ctx.beginPath();
    ctx.arc(x + sx * size, y - size * 0.15, size * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#111';
  for (const sx of [-0.35, 0.35]) {
    ctx.beginPath();
    ctx.arc(x + sx * size + lookX * size * 0.1, y - size * 0.15 + lookY * size * 0.1, size * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function render() {
  view.begin(PAL.bg);
  const o = juice.offset;
  ctx.save();
  ctx.translate(W / 2 + o.x, H / 2 + o.y);
  ctx.rotate(o.angle);
  ctx.translate(-W / 2, -H / 2);

  // Décor : grille de points discrète
  ctx.fillStyle = PAL.muted;
  for (let x = 30; x < W; x += 40) for (let y = 30; y < H; y += 40) ctx.fillRect(x - 2, y - 2, 4, 4);

  for (const c of game.coins) {
    const y = c.y + Math.sin(c.bob) * 4;
    ctx.fillStyle = PAL.secondary;
    ctx.beginPath();
    ctx.arc(c.x, y, c.r * c.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(c.x - 3, y - 3, c.r * 0.35 * c.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const e of game.enemies) {
    shape(e.x, e.y, e.r, PAL.danger);
    eyes(e.x, e.y, e.r, Math.sign(e.vx), Math.sign(e.vy));
  }

  const p = game.player;
  const size = TUNING.playerSize * p.scale;
  shape(p.x, p.y, size, PAL.primary);
  eyes(p.x, p.y, size, p.vx / TUNING.playerSpeed, p.vy / TUNING.playerSpeed);

  fx2d.draw(ctx);
  ctx.restore();

  ui.syncFlash();
  ui.setHud(`<span>Score ${game.score}</span><span>${Math.ceil(game.time)} s</span>`);
}

// ---------- Lancement ----------
const loop = startGame({
  update,
  render,
  state: () => ({
    mode: game.mode,
    look: LOOK.key,
    score: game.score,
    time: +game.time.toFixed(2),
    player: { x: Math.round(game.player.x), y: Math.round(game.player.y) },
    enemies: game.enemies.length,
  }),
  onPause(paused) {
    if (game.mode !== 'play') return;
    loop.pause(paused);
    if (paused) ui.show({ title: 'Pause', button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } });
    else ui.hide();
  },
});

ui.show({
  title: meta.title,
  text: 'Flèches / ZQSD ou doigt pour bouger\nAttrape les pièces, évite les rouges',
  button: 'Jouer',
  onClick: start,
});
if (params.test && params.get('screen') !== 'title') start();
