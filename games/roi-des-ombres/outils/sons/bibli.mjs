// Boîte à outils du son, en calcul pur (pas de navigateur) : sources, filtres, enveloppes, échos, mesures.
// Un son mono est un Float32Array ; un son stéréo est { g, d } (gauche, droite). Tout est à 48 kHz.
export const R = 48000;
const TAU = Math.PI * 2;
export const n = (s) => Math.max(1, Math.round(s * R));

/** Hasard avec graine : la même recette donne toujours le même son. */
export function graine(s) {
  let a = s >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.entre = (x, y) => x + (y - x) * f();
  return f;
}

// ---------- Courbes ----------
/** Courbe par points [temps, valeur] ; exp : passage exponentiel (fréquences, volumes). */
export function courbe(points, exp = false) {
  return (t) => {
    if (t <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      const [t1, v1] = points[i]; const [t0, v0] = points[i - 1];
      if (t <= t1) { const k = (t - t0) / (t1 - t0 || 1); return exp ? v0 * (v1 / v0) ** k : v0 + (v1 - v0) * k; }
    }
    return points[points.length - 1][1];
  };
}
/** Attaque douce puis chute naturelle : tau = temps pour perdre 63 %. */
export const chute = (att, tau) => (t) => (t < att ? Math.sin((t / att) * Math.PI / 2) : Math.exp(-(t - att) / tau));
/** Monte, tient, redescend, sans angle. */
export const bosse = (monte, tient, descend) => (t) => (t < monte ? 0.5 - 0.5 * Math.cos((t / monte) * Math.PI) : t < monte + tient ? 1 : t < monte + tient + descend ? 0.5 + 0.5 * Math.cos(((t - monte - tient) / descend) * Math.PI) : 0);
const fn = (v) => (typeof v === 'function' ? v : () => v);

// ---------- Sources ----------
export function sinus(d, freq, env = 1, phase = 0) {
  const o = new Float32Array(n(d)); const f = fn(freq); const e = fn(env);
  let p = phase;
  for (let i = 0; i < o.length; i++) { const t = i / R; p += (TAU * f(t)) / R; o[i] = Math.sin(p) * e(t); }
  return o;
}
/** Dent de scie sans repliement (somme d'harmoniques, brillance réglable dans le temps). */
export function scie(d, freq, env = 1, brillance = 6000, phase = 0) {
  const o = new Float32Array(n(d)); const f = fn(freq); const e = fn(env); const b = fn(brillance);
  let p = phase; let hz = 0; let c = 0;
  for (let i = 0; i < o.length; i++) {
    const t = i / R;
    if (i % 32 === 0) { hz = f(t); c = b(t); }
    p += (TAU * hz) / R; if (p > TAU * 1e4) p -= TAU * 1e4;
    let s = 0;
    const m = Math.min(48, Math.floor((c * 2.2) / hz));
    for (let h = 1; h <= m; h++) { const r = (h * hz) / c; s += Math.sin(p * h) / h / (1 + r * r * r); }
    o[i] = s * e(t);
  }
  return o;
}
export function bruit(d, r, env = 1) {
  const o = new Float32Array(n(d)); const e = fn(env);
  for (let i = 0; i < o.length; i++) o[i] = (r() * 2 - 1) * e(i / R);
  return o;
}
/** Corps qui résonne : liste de [fréquence, force, durée]. Métal, cloche, verre, bois selon les partiels. */
export function resonne(d, modes, att = 0.001) {
  const o = new Float32Array(n(d));
  for (const [f, a, tau] of modes) {
    if (f > 18000) continue;
    const w = (TAU * f) / R; const k = Math.exp(-1 / (tau * R));
    let e = a; const lim = Math.min(o.length, n(tau * 9)); const na = n(att);
    for (let i = 0; i < lim; i++) { o[i] += Math.sin(w * i) * e * (i < na ? i / na : 1); e *= k; }
  }
  return o;
}

// ---------- Traitements ----------
/** Filtre à état variable ; coupure et résonance peuvent bouger. type : bas, haut, bande. */
export function filtre(x, type, coupure, q = 0.707) {
  const o = new Float32Array(x.length); const f = fn(coupure); const fq = fn(q);
  let a = 0; let b = 0; let g = 0; let k = 1; let a1 = 0;
  for (let i = 0; i < x.length; i++) {
    if (i % 16 === 0) { const t = i / R; g = Math.tan((Math.PI * Math.min(21000, Math.max(12, f(t)))) / R); k = 1 / fq(t); a1 = 1 / (1 + g * (g + k)); }
    const h = (x[i] - (g + k) * a - b) * a1;
    const bp = g * h + a; a = g * h + bp;
    const lp = g * bp + b; b = g * bp + lp;
    o[i] = type === 'bas' ? lp : type === 'haut' ? h : bp * k;
  }
  return o;
}
export const env = (x, e) => { const f = fn(e); const o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) o[i] = x[i] * f(i / R); return o; };
export const gain = (x, k) => env(x, k);
/** Chaleur : écrase doucement les crêtes et ajoute des harmoniques (s'entend aussi sur un petit haut-parleur). */
export const chaud = (x, force) => { const o = new Float32Array(x.length); const c = Math.tanh(force); for (let i = 0; i < x.length; i++) o[i] = Math.tanh(x[i] * force) / c; return o; };
/** Relit un son à une autre vitesse (plus lent = plus grave). vitesse peut bouger. */
export function vitesse(x, v, d = null) {
  const f = fn(v); const o = []; let p = 0; let i = 0;
  const max = d ? n(d) : 60 * R;
  while (p < x.length - 3 && i < max) {
    const k = Math.floor(p); const u = p - k; const y0 = x[k - 1] ?? 0; const y1 = x[k]; const y2 = x[k + 1]; const y3 = x[k + 2];
    o.push(y1 + 0.5 * u * (y2 - y0 + u * (2 * y0 - 5 * y1 + 4 * y2 - y3 + u * (3 * (y1 - y2) + y3 - y0))));
    p += f(i / R); i++;
  }
  return Float32Array.from(o);
}
export const coupe = (x, de, d) => { const o = x.slice(n(de), n(de) + n(d)); const m = Math.min(o.length >> 2, 240); for (let i = 0; i < m; i++) { o[i] *= i / m; o[o.length - 1 - i] *= i / m; } return o; };
export const envers = (x) => Float32Array.from(x).reverse();
export const niveau = (x, v = 1) => { let m = 1e-9; for (const s of x) m = Math.max(m, Math.abs(s)); return gain(x, v / m); };
/** Somme de couches : [son, volume, départ en secondes]. */
export function mele(...couches) {
  const o = new Float32Array(Math.max(...couches.map(([x, , t = 0]) => x.length + n(t) - 1)));
  for (const [x, v = 1, t = 0] of couches) { const k = t ? n(t) : 0; for (let i = 0; i < x.length && i + k < o.length; i++) o[i + k] += x[i] * v; }
  return o;
}

// ---------- Stéréo ----------
/** Place des couches mono dans la largeur : [son, volume, départ, position de -1 à 1]. */
export function scene(...couches) {
  const l = Math.max(...couches.map(([x, , t = 0]) => (x.g ?? x).length + (t ? n(t) : 0)));
  const o = { g: new Float32Array(l), d: new Float32Array(l) };
  for (const [x, v = 1, t = 0, pan = 0] of couches) {
    const k = t ? n(t) : 0;
    const vg = x.g ? v : v * Math.cos(((pan + 1) * Math.PI) / 4) * 1.414; const vd = x.g ? v : v * Math.sin(((pan + 1) * Math.PI) / 4) * 1.414;
    const g = x.g ?? x; const d = x.d ?? x;
    for (let i = 0; i < g.length; i++) { o.g[i + k] += g[i] * vg; o.d[i + k] += d[i] * vd; }
  }
  return o;
}
function fft(re, im, inv) {
  const N = re.length;
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let l = 2; l <= N; l <<= 1) {
    const w = (TAU / l) * (inv ? 1 : -1); const h = l >> 1;
    const c = new Float64Array(h); const s = new Float64Array(h);
    for (let k = 0; k < h; k++) { c[k] = Math.cos(w * k); s[k] = Math.sin(w * k); }
    for (let i = 0; i < N; i += l) for (let k = 0; k < h; k++) {
      const a = i + k; const b = a + h; const x = re[b] * c[k] - im[b] * s[k]; const y = re[b] * s[k] + im[b] * c[k];
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  }
  if (inv) for (let i = 0; i < N; i++) { re[i] /= N; im[i] /= N; }
}
/** Écho d'un lieu : premières réflexions puis traîne qui s'éteint, les aigus d'abord. */
export function lieu(duree, { graves = 1, aigus = 0.35, avance = 0.012, sombre = 5000, s = 1 } = {}) {
  const r = graine(4242 + s); const l = n(duree * 1.15 + avance);
  const canal = () => {
    const b = bruit(l / R, r);
    const bas = env(filtre(b, 'bas', 700), (t) => 10 ** ((-3 * t) / (duree * graves)));
    const mi = env(filtre(filtre(b, 'haut', 700), 'bas', sombre), (t) => 10 ** ((-3 * t) / duree));
    const ha = env(filtre(b, 'haut', sombre), (t) => 10 ** ((-3 * t) / (duree * aigus)));
    const o = mele([bas, 0.75], [mi, 1], [ha, 0.5]);
    const k = n(avance); o.copyWithin(k, 0, l - k); o.fill(0, 0, k);
    for (let i = 0; i < 9; i++) o[k + n(r.entre(0.001, 0.055))] += r.entre(-1, 1) * 9 * 0.8 ** i;
    let e = 0; for (const v of o) e += v * v; e = Math.sqrt(e);
    return gain(o, 1 / e);
  };
  return { g: canal(), d: canal() };
}
function convolue(x, h) {
  let N = 1; while (N < x.length + h.length) N <<= 1;
  const a = new Float64Array(N); const b = new Float64Array(N); const c = new Float64Array(N); const d = new Float64Array(N);
  a.set(x); c.set(h); fft(a, b); fft(c, d);
  for (let i = 0; i < N; i++) { const re = a[i] * c[i] - b[i] * d[i]; b[i] = a[i] * d[i] + b[i] * c[i]; a[i] = re; }
  fft(a, b, true);
  return Float32Array.from(a.subarray(0, x.length + h.length - 1));
}
/** Ajoute l'écho d'un lieu. part : force de l'écho par rapport au son sec. */
export function reverbe(x, ir, part = 0.25) {
  const s = x.g ? x : { g: x, d: x };
  const g = convolue(filtre(s.g, 'haut', 140), ir.g); const d = convolue(filtre(s.d, 'haut', 140), ir.d);
  return scene([s, 1], [{ g, d }, part]);
}
export const stereo = (x) => (x.g ? x : { g: x, d: x.slice() });

// ---------- Instruments ----------
/** Tambour de guerre : peau qui descend, claque, et un peu de bois. */
export function tambour(r, { f = 62, d = 1.1, claque = 0.5, tau = 0.28 } = {}) {
  const peau = sinus(d, courbe([[0, f * 3.1], [0.03, f * 1.5], [0.12, f], [d, f * 0.93]], true), chute(0.002, tau));
  const deux = sinus(d, courbe([[0, f * 4], [0.05, f * 2.3], [d, f * 2.2]], true), chute(0.002, tau * 0.4));
  const coup = filtre(bruit(0.12, r, chute(0.001, 0.018)), 'bande', 1700, 0.8);
  return chaud(mele([peau, 1], [deux, 0.45], [coup, claque]), 1.7);
}
/** Choc très grave qui s'entend aussi sur une tablette (harmoniques ajoutées). */
export const sousSol = (f0 = 110, f1 = 38, d = 0.7, tau = 0.2) => chaud(sinus(d, courbe([[0, f0], [d * 0.35, f1], [d, f1 * 0.9]], true), chute(0.004, tau)), 2.6);
/** Air fendu : bruit dont la couleur monte puis redescend. */
export function air(r, d, bas, haut, { pic = 0.4, q = 1.4, grain = 0 } = {}) {
  const b = bruit(d, r);
  const f = courbe([[0, bas], [d * pic, haut], [d, bas * 0.8]], true);
  const e = (t) => { const u = t / d; return u < pic ? (u / pic) ** 2.2 : Math.max(0, 1 - (u - pic) / (1 - pic)) ** 2; };
  const o = mele([filtre(b, 'bande', f, q), 1], [filtre(bruit(d, r), 'bande', (t) => f(t) * 2.3, q * 1.3), 0.45]);
  const doux = filtre(o, 'bas', (t) => Math.min(9000, f(t) * 2.2));
  return env(doux, grain ? (t) => e(t) * (1 - grain + grain * Math.sin(t * 190) ** 2) : e);
}
/** Lame de métal : partiels serrés et inharmoniques, brillants mais courts. */
export function metal(r, f, d, tau, brille = 1) {
  const rap = [1, 1.47, 2.09, 2.56, 3.39, 4.08, 4.95, 5.93, 7.1, 8.6];
  return resonne(d, rap.map((k, i) => [f * k * r.entre(0.985, 1.015), (r.entre(0.5, 1) * brille ** i) / (1 + i * 0.28), (tau * r.entre(0.7, 1.2)) / (1 + i * 0.35)]), 0.0006);
}
/** Note de cristal : douce, un peu désaccordée, longue. */
export function cristal(f, d = 1.4, tau = 0.45, clair = 0.5) {
  const m = [[1, 1, 1], [2.003, 0.38 * clair * 2, 0.6], [3.01, 0.16 * clair * 2, 0.36], [4.17, 0.1 * clair * 2, 0.2], [5.43, 0.05 * clair * 2, 0.13]];
  return resonne(d, m.flatMap(([k, a, t]) => [[f * k * 0.9988, a * 0.5, tau * t], [f * k * 1.0014, a * 0.5, tau * t]]), 0.004);
}
/** Cloche sombre. */
export const cloche = (f, d = 2.4, tau = 0.9) => resonne(d, [[0.5, 0.5, 1.3], [1, 1, 1], [1.183, 0.55, 0.8], [1.506, 0.35, 0.6], [2, 0.6, 0.5], [2.514, 0.22, 0.32], [2.662, 0.2, 0.3], [3.011, 0.18, 0.22], [4.166, 0.12, 0.13], [5.43, 0.08, 0.08]].map(([k, a, t]) => [f * k, a, tau * t]), 0.002);
/** Chœur d'hommes : plusieurs voix, chacune avec sa hauteur qui tremble, passées dans la bouche (formants). */
export function choeur(r, notes, d, e, voyelle = 'o') {
  const F = { o: [[430, 1, 7], [820, 0.55, 8], [2500, 0.12, 9]], a: [[680, 1, 6], [1100, 0.6, 8], [2600, 0.2, 9]], ou: [[320, 1, 6], [700, 0.3, 8], [2300, 0.05, 9]] }[voyelle];
  let g = new Float32Array(n(d)); let dr = new Float32Array(n(d));
  for (const f of notes) for (let v = 0; v < 4; v++) {
    const ec = r.entre(-0.007, 0.007); const vit = r.entre(4.4, 5.8); const ph = r() * 6; const pr = r.entre(0.002, 0.005);
    const voix = scie(d, (t) => f * (1 + ec + pr * Math.sin(t * vit * TAU + ph) * Math.min(1, t * 2)), 1, 3200, r() * 6);
    const pan = (v - 1.5) / 2.2;
    g = mele([g, 1], [voix, 0.5 * (1 - pan)]); dr = mele([dr, 1], [voix, 0.5 * (1 + pan)]);
  }
  const bouche = (x) => { const s = bruit(d, r); return env(mele(...F.map(([hz, a, q]) => [filtre(mele([x, 1], [s, 0.12]), 'bande', hz, q), a]), [filtre(x, 'bas', 260), 0.35]), e); };
  return { g: bouche(g), d: bouche(dr) };
}
/** Cuivres graves : la brillance suit la force du souffle. */
export function cuivres(r, notes, d, e, eclat = 2200) {
  const couches = [];
  notes.forEach((f, i) => { for (let v = 0; v < 3; v++) { const ec = r.entre(-0.004, 0.004); couches.push([scie(d, (t) => f * (1 + ec - 0.012 * Math.exp(-t * 28)), e, (t) => 220 + eclat * e(t) ** 1.5, r() * 6), 1 / notes.length, r() * 0.012, (v - 1) * 0.55 + (i % 2 ? 0.1 : -0.1)]); } });
  return scene(...couches);
}

/**
 * Gorge d'animal : les cordes claquent une à une, jamais tout à fait pareil, puis la gueule colore le tout.
 * f : hauteur ; force : volume dans le temps ; gueule : [fréquence, force, résonance] ; rauque : irrégularité (0 pur, 1 grondement) ; vent : part de souffle.
 */
export function gorge(r, d, f, force, gueule, { rauque = 0.5, vent = 0.4, tenu = 0.0011, dur = 1.6 } = {}) {
  const N = n(d); const x = new Float32Array(N); const hz = fn(f); const e = fn(force); const ra = fn(rauque); const ve = fn(vent);
  let t = 0; let k = 0; let derive = 0;
  while (t < d) {
    const q = ra(t); derive = derive * 0.9 + (r() * 2 - 1) * 0.1;
    const per = (1 / hz(t)) * (1 + derive * 0.35 * q + (r() * 2 - 1) * 0.07 * q);
    // Un claquement sur deux ou sur trois est plus faible : c'est ce qui râpe.
    const a = (k % 2 ? 1 - 0.45 * q : 1) * (k % 3 === 2 ? 1 - 0.3 * q : 1) * (1 - 0.3 * q * r());
    const ferme = Math.min(tenu, per * 0.16); const l = Math.min(n(per * 1.1), N - n(t)); const i0 = n(t);
    for (let i = 0; i < l; i++) {
      const u = i / R; const ouvre = u < ferme ? u / ferme : Math.exp(-(u - ferme) / (per * 0.17)); const lent = 1 - u / per;
      x[i0 + i] += a * (ouvre * 1.25 - 0.32 * Math.max(0, lent) + (r() * 2 - 1) * ve(t) * (0.25 + ouvre));
    }
    t += per; k++;
  }
  const y = filtre(x, 'haut', 45); const c = gueule.map(([h, a, q]) => [filtre(y, 'bande', h, q), a]);
  return env(chaud(niveau(mele(...c, [filtre(y, 'bas', 900), 0.12]), 1), dur), e);
}
/** Flamme soufflée : un grondement d'air chaud qui bat au hasard, des langues claires, des braises. */
export function flamme(r, d, force, clair = 2600) {
  const e = fn(force); const lent = (hz) => { const o = niveau(filtre(filtre(bruit(d, r), 'bas', hz), 'bas', hz), 1); return o; };
  const cote = () => {
    const b1 = lent(9); const b2 = lent(22);
    const bat = (k) => (t) => { const i = Math.min(b1.length - 1, Math.floor(t * R)); return Math.max(0.12, 1 + k * (b1[i] * 0.9 + b2[i] * 0.7)); };
    const b = bruit(d, r); const fond = env(filtre(b, 'bas', (t) => 160 + 420 * e(t), 0.8), bat(0.5)); const corps = env(filtre(filtre(b, 'haut', 220), 'bas', (t) => 350 + clair * e(t) ** 1.4), bat(0.9));
    const br = new Float32Array(b.length); for (let i = 0; i < br.length; i++) if (r() < 0.0007) { const a = r.entre(0.3, 1) * (r() < 0.5 ? -1 : 1); const l = n(r.entre(0.0008, 0.004)); for (let j = 0; j < l && i + j < br.length; j++) br[i + j] += a * (r() * 2 - 1) * (1 - j / l); }
    return env(chaud(mele([niveau(fond, 1), 0.85], [niveau(corps, 1), 0.8], [filtre(br, 'haut', 900), 0.35]), 1.9), e);
  };
  return { g: cote(), d: cote() };
}

// ---------- Finition et mesures ----------
/** Volume ressenti (pondération proche de la norme : graves atténués, aigus relevés), fenêtre glissante de 200 ms, en dB. */
export function ressenti(s, fen = 0.2) {
  const p = [s.g, s.d].map((x) => { const h = filtre(filtre(x, 'haut', 60, 0.5), 'haut', 90, 0.6); const a = filtre(h, 'haut', 1500, 0.7); const o = new Float32Array(x.length); for (let i = 0; i < o.length; i++) o[i] = h[i] + a[i] * 0.58; return o; });
  const w = n(fen); let e = 0; let m = 0;
  for (let i = 0; i < s.g.length; i++) { e += p[0][i] ** 2 + p[1][i] ** 2; if (i >= w) e -= p[0][i - w] ** 2 + p[1][i - w] ** 2; if (e > m) m = e; }
  return 10 * Math.log10(m / w + 1e-12) - 0.7;
}
const petitHP = (x) => filtre(filtre(x, 'haut', 250, 0.54), 'haut', 250, 1.3);
/** Ce qu'un petit haut-parleur de tablette perd, en dB : il ne rend presque rien sous 250 Hz. */
export const perte = (s) => ressenti(s) - ressenti({ g: petitHP(s.g), d: petitHP(s.d) });
/** Un son trop grave perd un peu de basses et gagne leurs harmoniques : l'oreille retrouve le grave, même sur une tablette. */
function present(s, but = 6) {
  if (perte(s) <= but) return s;
  const fait = (x, k) => { const b = filtre(x, 'bas', 170); const m = niveau(b, 1); let e = 0; for (const v of b) e = Math.max(e, Math.abs(v)); const h = filtre(filtre(filtre(chaud(m, 5), 'haut', 230), 'haut', 230), 'bas', 1500); const ai = filtre(x, 'haut', 320); return mele([x, 1], [b, -0.12 * k], [h, 0.2 * k * e], [ai, 0.35 * k]); };
  let o = s;
  for (let k = 1; k <= 5 && perte(o) > but; k++) o = { g: fait(s.g, k), d: fait(s.d, k) };
  return o;
}
/** Retire le silence, adoucit les bords, met au volume voulu, retient les crêtes. */
export function finit(x, db, { bas = 35, fondu = 0.03, max = 9 } = {}) {
  let s = stereo(x);
  s = { g: filtre(s.g, 'haut', bas), d: filtre(s.d, 'haut', bas) };
  let pic = 0; for (let i = 0; i < s.g.length; i++) pic = Math.max(pic, Math.abs(s.g[i]), Math.abs(s.d[i]));
  let a = 0; let z = s.g.length - 1;
  while (a < z && Math.max(Math.abs(s.g[a]), Math.abs(s.d[a])) < pic * 0.006) a++;
  while (z > a && Math.max(Math.abs(s.g[z]), Math.abs(s.d[z])) < pic * 0.0025) z--;
  a = Math.max(0, a - 48); z = Math.min(z, a + n(max));
  s = { g: s.g.slice(a, z + 1), d: s.d.slice(a, z + 1) };
  const f = Math.min(n(fondu), s.g.length >> 1);
  for (const c of [s.g, s.d]) { for (let i = 0; i < f; i++) c[c.length - 1 - i] *= i / f; for (let i = 0; i < 36 && i < c.length; i++) c[i] *= i / 36; }
  s = present(s);
  const k = 10 ** ((db - ressenti(s)) / 20);
  const T = 0.89; // plafond : au-delà de 0,6 la crête est arrondie, jamais coupée net
  const doux = (v) => { const u = Math.abs(v); return u < 0.6 ? v : Math.sign(v) * (0.6 + (T - 0.6) * Math.tanh((u - 0.6) / (T - 0.6))); };
  for (const c of [s.g, s.d]) for (let i = 0; i < c.length; i++) c[i] = doux(c[i] * k);
  return s;
}
/** Analyse : durée, volume, crête, centre de gravité des fréquences, part audible sur un petit haut-parleur (au-dessus de 250 Hz). */
export function mesure(s) {
  const N = 1 << Math.ceil(Math.log2(s.g.length)); const a = new Float64Array(N); const b = new Float64Array(N);
  let pic = 0; for (let i = 0; i < s.g.length; i++) { a[i] = (s.g[i] + s.d[i]) / 2; pic = Math.max(pic, Math.abs(s.g[i]), Math.abs(s.d[i])); }
  fft(a, b); let e = 0; let c = 0; let petit = 0; let aigre = 0;
  for (let i = 1; i < N / 2; i++) { const f = (i * R) / N; const p = a[i] ** 2 + b[i] ** 2; e += p; c += p * f; if (f > 250) petit += p; if (f > 2500 && f < 6000) aigre += p; }
  return { duree: s.g.length / R, volume: ressenti(s), perte: perte(s), crete: 20 * Math.log10(pic + 1e-9), centre: c / e, petit: petit / e, aigre: aigre / e };
}
