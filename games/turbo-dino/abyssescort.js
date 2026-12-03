// Escorte : un grand animal (orques, baleine) quitte sa ronde quand le joueur passe près de lui
// et nage un moment à côté du kart, devant et sur le côté, pour qu'on ait le temps de le regarder.
// Puis il retourne doucement à sa ronde. Rien n'est alloué dans la boucle.
const smooth = (t) => t * t * (3 - 2 * t);

/**
 * opts : near (m, distance qui déclenche), dur (s d'escorte), cd (s avant la suivante),
 * blendIn / blendOut (s de transition), ahead (m devant le joueur), lat (m sur le côté), up (m au-dessus de la route).
 */
export function createEscort(track, opts) {
  const o = { near: 120, dur: 14, cd: 30, blendIn: 4, blendOut: 4, ahead: 28, lat: 20, up: 6, ...opts };
  const { N, cx, cz, nx, nz, hill, step } = track;
  const st = { mode: 0, t: 0, cd: 2, b: 0, side: 1, count: 0 };
  return {
    st,
    /**
     * pl : {x, z, idx, racing} ; home : position de la ronde (modifiée sur place : devient la position finale) ;
     * off : décalages propres à l'animal {ahead, lat, up} ; first : premier animal du groupe (il décide).
     * Rend le mélange 0 (ronde) à 1 (escorte).
     */
    update(dt, pl, home, off, first, under) {
      if (first) {
        if (st.cd > 0) st.cd -= dt;
        if (st.mode === 0 && under && pl.racing && st.cd <= 0 && (home.x - pl.x) ** 2 + (home.z - pl.z) ** 2 < o.near * o.near) {
          st.mode = 1; st.t = 0; st.count++;
          // côté du large (loin du mont au centre), pour ne pas rentrer dans le relief
          const i = pl.idx;
          st.side = (cx[i] + nx[i]) ** 2 + (cz[i] + nz[i]) ** 2 > cx[i] ** 2 + cz[i] ** 2 ? 1 : -1;
        }
        if (st.mode === 1) {
          st.t += dt;
          st.b = Math.min(1, st.b + dt / o.blendIn);
          if (st.t > o.dur || !under) { st.mode = 0; st.cd = o.cd; }
        } else st.b = Math.max(0, st.b - dt / o.blendOut);
      }
      if (st.b <= 0) return 0;
      const i = (pl.idx + Math.round((o.ahead + (off?.ahead ?? 0)) / step) + N) % N;
      const lat = st.side * (o.lat + (off?.lat ?? 0));
      const k = smooth(st.b);
      home.x += (cx[i] + nx[i] * lat - home.x) * k;
      home.y += (hill[i] + o.up + (off?.up ?? 0) - home.y) * k;
      home.z += (cz[i] + nz[i] * lat - home.z) * k;
      return k;
    },
  };
}

/** Oriente root vers son déplacement (lissé) ; prev : {x, z, yaw} gardé par l'appelant. */
export function faceMotion(root, prev, dt, rate = 3) {
  const dx = root.position.x - prev.x, dz = root.position.z - prev.z;
  if (dx * dx + dz * dz > 1e-4) {
    const want = Math.atan2(dx, dz);
    let d = want - prev.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    prev.yaw += d * Math.min(1, dt * rate);
  }
  prev.x = root.position.x; prev.z = root.position.z;
  root.rotation.y = prev.yaw;
}
