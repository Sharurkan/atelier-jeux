// Vrai relief (version PC) : modèle laser de Wallonie, un point tous les 5 m le long de la ligne, et relief SRTM au loin.
// Fichiers faits par outils/sol-reel.mjs. Sans three.js : les scripts de contrôle utilisent le même code.

// octets séparés + prédiction par les voisins (voir range() dans sol-reel.mjs)
function deplier(b, w) {
  const n = b.length / 2, T = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const z = b[i] | (b[n + i] << 8), d = (z >>> 1) ^ -(z & 1), x = i % w, y = ((i / w) | 0) % w;
    T[i] = x && y ? d + T[i - 1] + T[i - w] - T[i - w - 1] : d + (x ? T[i - 1] : y ? T[i - w] : 0);
  }
  return T;
}
async function gonfler(ab) {
  const f = new Blob([ab]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(f).arrayBuffer());
}
export async function creerRelief(infos, proche, loin) {
  const A = deplier(await gonfler(proche), infos.cote), B = deplier(await gonfler(loin), infos.loin.n);
  const { pas: PAS, cote: N } = infos, M = new Map(infos.carres.map(([a, b], i) => [a * 10007 + b, i * N * N]));
  const brut = (a, b) => { const i = Math.floor(a / N), j = Math.floor(b / N), o = M.get(i * 10007 + j); return o === undefined ? NaN : A[o + (b - j * N) * N + a - i * N] * 0.02; };
  const L = infos.loin, l = (a, b) => B[Math.max(0, Math.min(L.n - 1, b)) * L.n + Math.max(0, Math.min(L.n - 1, a))] * 0.1;
  const bil = (f, u, v) => { const a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b; return (f(a, b) * (1 - s) + f(a + 1, b) * s) * (1 - t) + (f(a, b + 1) * (1 - s) + f(a + 1, b + 1) * s) * t; };
  const loinEn = (E, No) => bil(l, E / L.pas - L.e0, No / L.pas - L.n0);
  // altitude (m) ; d : distance à la voie, le laser s'efface vers le relief lointain entre 600 et 800 m
  function alt(E, No, d = 0) {
    const k = d < 600 ? 1 : d > 800 ? 0 : (800 - d) / 200;
    if (!k) return loinEn(E, No);
    const h = bil(brut, E / PAS, No / PAS);
    if (h !== h) return loinEn(E, No);
    return k === 1 ? h : h * k + loinEn(E, No) * (1 - k);
  }
  return { alt };
}
