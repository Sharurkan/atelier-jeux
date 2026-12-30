// Compteur de vitesse rond (km/h) : cadran, aiguille, chiffre au centre.
// Redessiné seulement quand la valeur affichée change.
export function createSpeedo({ C }) {
  const el = document.createElement('canvas');
  el.className = 'vv-speedo hidden';
  document.body.appendChild(el);
  const ctx = el.getContext('2d');
  let size = 0, dpr = 1, shown = false, lastKmh = -1, lastMax = 0;
  const A0 = Math.PI * 0.75, SPAN = Math.PI * 1.5; // de 7h30 à 4h30

  function fit() {
    size = el.clientWidth || 130;
    dpr = Math.min(2, devicePixelRatio || 1);
    el.width = el.height = Math.round(size * dpr);
    lastKmh = -1;
  }
  addEventListener('resize', fit);

  function paint(kmh, max) {
    const W = el.width, R = W / 2, u = W / 130; // u = unité de dessin
    ctx.clearRect(0, 0, W, W);
    // fond
    ctx.fillStyle = C.black;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(R, R, R - 2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // arc de vitesse
    const k = Math.min(1, kmh / max);
    ctx.lineCap = 'round';
    ctx.lineWidth = 9 * u;
    ctx.strokeStyle = C.white;
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.arc(R, R, R - 14 * u, A0, A0 + SPAN);
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (k > 0.005) {
      ctx.strokeStyle = k > 0.85 ? C.red : k > 0.6 ? C.orange : C.yellow;
      ctx.beginPath();
      ctx.arc(R, R, R - 14 * u, A0, A0 + SPAN * k);
      ctx.stroke();
    }
    // graduations : tous les 20 km/h, ou 50 pour les voitures rapides
    const pas = max > 200 ? 50 : 20;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = C.white;
    ctx.fillStyle = C.white;
    ctx.font = `bold ${9 * u}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let v = 0; v <= max; v += pas) {
      const a = A0 + SPAN * (v / max), c = Math.cos(a), s = Math.sin(a);
      const major = v % (pas * 2) === 0;
      ctx.lineWidth = (major ? 2.5 : 1.5) * u;
      ctx.beginPath();
      ctx.moveTo(R + c * (R - 24 * u), R + s * (R - 24 * u));
      ctx.lineTo(R + c * (R - (major ? 31 : 28) * u), R + s * (R - (major ? 31 : 28) * u));
      ctx.stroke();
      if (major) ctx.fillText(v, R + c * (R - 39 * u), R + s * (R - 39 * u));
    }
    // aiguille
    const a = A0 + SPAN * k;
    ctx.strokeStyle = C.red;
    ctx.lineWidth = 3.5 * u;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(R - Math.cos(a) * 8 * u, R - Math.sin(a) * 8 * u);
    ctx.lineTo(R + Math.cos(a) * (R - 22 * u), R + Math.sin(a) * (R - 22 * u));
    ctx.stroke();
    ctx.fillStyle = C.white;
    ctx.beginPath();
    ctx.arc(R, R, 5 * u, 0, Math.PI * 2);
    ctx.fill();
    // chiffre
    ctx.font = `bold ${22 * u}px system-ui, sans-serif`;
    ctx.fillText(kmh, R, R + 40 * u);
    ctx.font = `bold ${9 * u}px system-ui, sans-serif`;
    ctx.globalAlpha = 0.8;
    ctx.fillText("km/h", R, R + 55 * u);
    ctx.globalAlpha = 1;
  }

  // speed en m/s, maxSpeed du véhicule en m/s
  function draw(visible, speed, maxSpeed) {
    if (visible !== shown) {
      shown = visible;
      el.classList.toggle('hidden', !visible);
      lastKmh = -1;
    }
    if (!visible) return;
    if (!size || el.clientWidth !== size) fit();
    const kmh = Math.round(Math.abs(speed) * 3.6);
    const max = maxSpeed > 50 ? Math.ceil((maxSpeed * 3.6 * 1.03) / 50) * 50 : Math.max(60, Math.ceil((maxSpeed * 3.6 * 1.1) / 40) * 40);
    if (kmh === lastKmh && max === lastMax) return;
    lastKmh = kmh;
    lastMax = max;
    paint(kmh, max);
  }

  return { draw };
}
