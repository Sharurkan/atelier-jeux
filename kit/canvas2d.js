// Canvas 2D à résolution logique fixe (ex : 960x540), mis à l'échelle et centré.
// On dessine toujours dans les coordonnées logiques, quel que soit l'écran.
export function createCanvas2D({
  width = 960, height = 540, parent = document.getElementById('app') ?? document.body,
  pixelArt = false, maxPixelRatio = 2,
} = {}) {
  const canvas = document.createElement('canvas');
  parent.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let dpr = 1;

  function resize() {
    const w = parent.clientWidth || innerWidth;
    const h = parent.clientHeight || innerHeight;
    scale = Math.min(w / width, h / height);
    dpr = Math.min(devicePixelRatio || 1, maxPixelRatio);
    canvas.style.width = `${Math.floor(width * scale)}px`;
    canvas.style.height = `${Math.floor(height * scale)}px`;
    canvas.width = Math.round(width * scale * dpr);
    canvas.height = Math.round(height * scale * dpr);
    if (pixelArt) canvas.style.imageRendering = 'pixelated';
  }
  addEventListener('resize', resize);
  resize();

  return {
    canvas,
    ctx,
    width,
    height,
    // À appeler au début de chaque render : remet l'échelle et efface.
    begin(background = null) {
      ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      ctx.imageSmoothingEnabled = !pixelArt;
      if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, width, height);
      } else ctx.clearRect(0, 0, width, height);
    },
    // Coordonnées écran -> coordonnées logiques (pour input.bindPointer).
    toLocal(cx, cy) {
      const r = canvas.getBoundingClientRect();
      return { x: ((cx - r.left) / r.width) * width, y: ((cy - r.top) / r.height) * height };
    },
  };
}
