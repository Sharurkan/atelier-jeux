// Tracé réel de la ligne Mons – Tournai (OpenStreetMap), en coordonnées monde (m).
// « u » = abscisse curviligne le long de la voie (m). La voie reste à y = 0 dans le monde ;
// le relief est stocké relativement au profil en long, et la pente réelle sert à la physique du train.
// Données préparées par outils/ligne-reelle.mjs : assets/ligne.json + assets/ligne.bin.

export async function loadLine(sens = 'aller') {
  const base = sens === 'retour' ? 'ligne-retour' : 'ligne';
  const url = (f) => new URL(`./assets/${f}`, import.meta.url).href;
  const [head, bin] = await Promise.all([
    fetch(url(base + '.json')).then((r) => r.json()),
    fetch(url(base + '.bin')).then((r) => r.arrayBuffer()),
  ]);
  const arr = {};
  const T = { Float32Array, Int16Array, Int32Array, Uint8Array };
  for (const e of head.index) arr[e.name] = new T[e.type](bin, e.off, e.len);
  cimenterie(head.landmarks);
  return { ...head, arr };
}

// Cimenterie d'Antoing : les deux cheminées voisines à moins de 450 m de la voie (OpenStreetMap). L'usine prend
// la place de la première ; ses données sont les mêmes dans les deux sens, seules les coordonnées changent.
function cimenterie(L) {
  const ch = L.filter((l) => l.type === 'chimney' && Math.abs(l.lat) > 300 && Math.abs(l.lat) < 450);
  for (const a of ch) {
    const b = ch.find((o) => o !== a && Math.hypot(o.x - a.x, o.z - a.z) < 250);
    if (b) { a.type = 'cement'; return; }
  }
}

export function createTrack(line) {
  const P = line.arr.track;
  const STEP = line.step;
  const NP = line.n;
  const LEN = (NP - 1) * STEP;
  const prof = line.arr.profile;
  const PS = line.profStep;
  const RG = line.relief;
  const relief = line.arr.relief;
  const LG = line.land;
  const land = line.arr.land;

  // tangentes lissées (moyenne sur ±15 m) : cap continu
  const TX = new Float32Array(NP);
  const TZ = new Float32Array(NP);
  for (let i = 0; i < NP; i++) {
    const a = Math.max(0, i - 3);
    const b = Math.min(NP - 1, i + 3);
    const dx = P[2 * b] - P[2 * a];
    const dz = P[2 * b + 1] - P[2 * a + 1];
    const l = Math.hypot(dx, dz) || 1;
    TX[i] = dx / l;
    TZ[i] = dz / l;
  }

  function frame(u, out) {
    const f = Math.min(NP - 1.0001, Math.max(0, u / STEP));
    const i = Math.floor(f);
    const t = f - i;
    out.x = P[2 * i] + (P[2 * i + 2] - P[2 * i]) * t;
    out.z = P[2 * i + 1] + (P[2 * i + 3] - P[2 * i + 1]) * t;
    // au-delà des extrémités : prolongement droit
    if (u < 0) { out.x += TX[0] * u; out.z += TZ[0] * u; }
    if (u > LEN) { out.x += TX[NP - 1] * (u - LEN); out.z += TZ[NP - 1] * (u - LEN); }
    let fx = TX[i] + (TX[i + 1] - TX[i]) * t;
    let fz = TZ[i] + (TZ[i + 1] - TZ[i]) * t;
    const l = Math.hypot(fx, fz) || 1;
    fx /= l;
    fz /= l;
    out.fx = fx;
    out.fz = fz;
    out.rx = -fz;
    out.rz = fx;
    out.yaw = Math.atan2(-fx, -fz);
    return out;
  }

  const stretch = () => 1;

  // Rayon de courbe (m), signé : > 0 = courbe à droite
  function radius(u) {
    const a = Math.max(0, Math.min(NP - 1, Math.round((u - 25) / STEP)));
    const b = Math.max(0, Math.min(NP - 1, Math.round((u + 25) / STEP)));
    if (a === b) return 1e7;
    const h1 = Math.atan2(TX[a], -TZ[a]);
    const h2 = Math.atan2(TX[b], -TZ[b]);
    let d = h2 - h1;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    const k = d / ((b - a) * STEP);
    return Math.abs(k) < 1e-7 ? 1e7 : 1 / k;
  }

  // Altitude de la voie (m) et pente (sans unité, > 0 = montée)
  function elev(u) {
    const f = Math.min(prof.length - 1.001, Math.max(0, u / PS));
    const k = Math.floor(f);
    return prof[k] + (prof[k + 1] - prof[k]) * (f - k);
  }
  const grade = (u) => (elev(u + 50) - elev(u - 50)) / 100;

  // ---------- Projection d'un point monde sur la voie ----------
  // grille grossière (200 m) : indice de voie le plus proche, calculée une fois
  let gx0 = 1e9, gx1 = -1e9, gz0 = 1e9, gz1 = -1e9;
  for (let i = 0; i < NP; i++) {
    gx0 = Math.min(gx0, P[2 * i]); gx1 = Math.max(gx1, P[2 * i]);
    gz0 = Math.min(gz0, P[2 * i + 1]); gz1 = Math.max(gz1, P[2 * i + 1]);
  }
  const GC = 200;
  const M = 4000;
  gx0 -= M; gz0 -= M; gx1 += M; gz1 += M;
  const GW = Math.ceil((gx1 - gx0) / GC);
  const GH = Math.ceil((gz1 - gz0) / GC);
  const grid = new Int32Array(GW * GH);
  {
    const samples = [];
    for (let i = 0; i < NP; i += 8) samples.push(i);
    // balayage par ligne : on part du meilleur indice de la case voisine pour élaguer
    for (let r = 0; r < GH; r++) {
      const z = gz0 + (r + 0.5) * GC;
      for (let c = 0; c < GW; c++) {
        const x = gx0 + (c + 0.5) * GC;
        let bi = 0;
        let bd = 1e18;
        for (let k = 0; k < samples.length; k++) {
          const i = samples[k];
          const dx = P[2 * i] - x;
          const dz = P[2 * i + 1] - z;
          const d = dx * dx + dz * dz;
          if (d < bd) { bd = d; bi = i; }
        }
        grid[r * GW + c] = bi;
      }
    }
  }
  // out.u, out.lat (latéral signé, > 0 = à droite), out.d (distance)
  function locate(x, z, out) {
    const c = Math.min(GW - 1, Math.max(0, Math.floor((x - gx0) / GC)));
    const r = Math.min(GH - 1, Math.max(0, Math.floor((z - gz0) / GC)));
    const g = grid[r * GW + c];
    let bi = g;
    let bd = 1e18;
    const a = Math.max(0, g - 90);
    const b = Math.min(NP - 1, g + 90);
    for (let i = a; i <= b; i += 3) {
      const dx = P[2 * i] - x;
      const dz = P[2 * i + 1] - z;
      const d = dx * dx + dz * dz;
      if (d < bd) { bd = d; bi = i; }
    }
    for (let i = Math.max(0, bi - 3); i <= Math.min(NP - 1, bi + 3); i++) {
      const dx = P[2 * i] - x;
      const dz = P[2 * i + 1] - z;
      const d = dx * dx + dz * dz;
      if (d < bd) { bd = d; bi = i; }
    }
    const i = Math.min(NP - 2, bi);
    const px = P[2 * i];
    const pz = P[2 * i + 1];
    const along = (x - px) * TX[i] + (z - pz) * TZ[i];
    out.u = Math.max(0, Math.min(LEN, i * STEP + along));
    out.lat = (x - px) * -TZ[i] + (z - pz) * TX[i];
    out.d = Math.abs(out.lat);
    return out;
  }

  // Relief réel (m) relatif à la voie, en (u, latéral)
  function reliefAt(u, lat) {
    const fu = Math.min(RG.nu - 1.001, Math.max(0, u / RG.du));
    const fl = Math.min(RG.nl - 1.001, Math.max(0, (lat + RG.half) / RG.dl));
    const a = Math.floor(fu);
    const b = Math.floor(fl);
    const tu = fu - a;
    const tl = fl - b;
    const i = a * RG.nl + b;
    const h0 = relief[i] + (relief[i + 1] - relief[i]) * tl;
    const h1 = relief[i + RG.nl] + (relief[i + RG.nl + 1] - relief[i + RG.nl]) * tl;
    return (h0 + (h1 - h0) * tu) * 0.1;
  }
  // Classe de sol (voir line.classes)
  function landAt(u, lat) {
    if (lat < -LG.half || lat > LG.half) return 0;
    const a = Math.min(LG.nu - 1, Math.max(0, Math.round(u / LG.du)));
    const b = Math.round((lat + LG.half) / LG.dl);
    return land[a * LG.nl + b];
  }

  // Voie de l'autre sens : latéral réel (m) par rapport à la nôtre ; 0 = voie commune (pas de croisement possible)
  const V2 = line.arr.voie2;
  function lat2(u) {
    const f = Math.min(NP - 1.001, Math.max(0, u / STEP));
    const i = Math.floor(f);
    return V2[i] + (V2[i + 1] - V2[i]) * (f - i);
  }
  // l'autre voie est-elle bien séparée de la nôtre de u0 à u1 ?
  function voie2Libre(u0, u1) {
    for (let i = Math.max(0, Math.floor(u0 / STEP)); i <= Math.min(NP - 1, Math.ceil(u1 / STEP)); i++) if (Math.abs(V2[i]) < 3.3) return false;
    return true;
  }

  return { lat2, voie2Libre, frame, stretch, radius, elev, grade, locate, reliefAt, landAt, length: LEN, line };
}
