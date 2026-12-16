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
  // surface lisse (spline cubique) : ni arête ni facette entre les points du relevé
  const W1 = new Float64Array(4), W2 = new Float64Array(4);
  const poids = (W, t) => { const s = 1 - t, t2 = t * t, t3 = t2 * t; W[0] = (s * s * s) / 6; W[1] = (3 * t3 - 6 * t2 + 4) / 6; W[2] = (-3 * t3 + 3 * t2 + 3 * t + 1) / 6; W[3] = t3 / 6; };
  const lisse = (f, u, v) => { const a = Math.floor(u), b = Math.floor(v); poids(W1, u - a); poids(W2, v - b); let h = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) h += W1[i] * W2[j] * f(a + i - 1, b + j - 1); return h; };
  const pres = (u, v) => {
    const a = Math.floor(u), b = Math.floor(v), i0 = Math.floor(a / N), j0 = Math.floor(b / N), x = a - i0 * N, y = b - j0 * N;
    if (x < 1 || y < 1 || x > N - 3 || y > N - 3) return lisse(brut, u, v);
    const o = M.get(i0 * 10007 + j0); if (o === undefined) return NaN;
    poids(W1, u - a); poids(W2, v - b); let h = 0, k = o + (y - 1) * N + x - 1;
    for (let j = 0; j < 4; j++, k += N) h += W2[j] * (W1[0] * A[k] + W1[1] * A[k + 1] + W1[2] * A[k + 2] + W1[3] * A[k + 3]);
    return h * 0.02;
  };
  const loinEn = (E, No) => lisse(l, E / L.pas - L.e0, No / L.pas - L.n0);
  // altitude (m) ; d : distance à la voie, le laser s'efface vers le relief lointain entre 600 et 800 m
  function alt(E, No, d = 0) {
    const k = d < 600 ? 1 : d > 800 ? 0 : (800 - d) / 200;
    if (!k) return loinEn(E, No);
    let h = pres(E / PAS, No / PAS);
    if (h !== h) { h = bil(brut, E / PAS, No / PAS); if (h !== h) return loinEn(E, No); }
    return k === 1 ? h : h * k + loinEn(E, No) * (1 - k);
  }
  return { alt };
}
