// Tracé de la voie : la voie avance vers -z ; « u » = distance parcourue le long de z (u = -z).
// Le décalage latéral X(u) est une somme d'ondes douces : courbes de grand rayon, comme une vraie ligne.
// Les 500 premiers mètres sont droits (départ en gare).

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createTrack(rng) {
  const waves = [
    { a: 150, k: 1 / 700, p: rng.range(0, Math.PI * 2) },
    { a: 48, k: 1 / 290, p: rng.range(0, Math.PI * 2) },
    { a: 7, k: 1 / 120, p: rng.range(0, Math.PI * 2) },
  ];
  const base = waves.reduce((s, w) => s + w.a * Math.sin(w.p), 0);

  function X(u) {
    let x = -base;
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i];
      x += w.a * Math.sin(u * w.k + w.p);
    }
    return x * smooth(200, 700, u);
  }
  const dX = (u) => (X(u + 1) - X(u - 1)) / 2;
  const ddX = (u) => (X(u + 2) - 2 * X(u) + X(u - 2)) / 4;

  // Repère local en u : position, direction (avant), normale (droite), cap (rotation.y)
  function frame(u, out) {
    const x = X(u);
    const d = dX(u);
    const len = Math.hypot(d, 1);
    out.x = x;
    out.z = -u;
    out.fx = d / len; // avant
    out.fz = -1 / len;
    out.rx = -out.fz; // droite
    out.rz = out.fx;
    out.yaw = Math.atan2(-out.fx, -out.fz);
    return out;
  }

  // Longueur réelle d'un pas du (pour la vitesse) : ds = du * sqrt(1 + X'^2)
  const stretch = (u) => Math.hypot(dX(u), 1);

  // Rayon de courbe (m), signé : > 0 = courbe à droite
  function radius(u) {
    const d = dX(u);
    const k = ddX(u) / Math.pow(1 + d * d, 1.5);
    return Math.abs(k) < 1e-7 ? 1e7 : 1 / k;
  }

  return { X, dX, frame, stretch, radius };
}
