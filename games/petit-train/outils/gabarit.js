// Contrôle du gabarit, dans la page du jeu (?test) : aucun objet fixe dans le volume de passage des trains.
// Pour chaque voie, tranche par tranche, une caméra droite regarde vers l'avant dans le rectangle de passage :
// tout pixel dessiné est un intrus. Les trains, wagons, voitures, fils, heurtoirs (userData.roulant) et halos de lumière (mélange additif) sont masqués.
// Lancé par outils/verifier-gabarit.mjs, ou à la main : (await import('/games/petit-train/outils/gabarit.js')).gabarit()
export async function gabarit({ u0 = 0, u1 = window.__track.length, pas = 4, demi = 1.55, bas = 0.95, haut = 5.35 } = {}) {
  const T = window.__THREE, W = window.__world, piste = window.__track, r = window.__three.renderer, sc = window.__three.scene;
  const l = 24, h = 36, F = {}, rt = new T.WebGLRenderTarget(l, h), px = new Uint8Array(l * h * 4), intrus = [];
  const m = (haut - bas) / 2, y = (haut + bas) / 2, c = new T.OrthographicCamera(-demi, demi, m, -m, 0.05, pas + 0.1);
  const etat = [sc.background, sc.fog, r.shadowMap.enabled, window.__cam.visible, r.getClearColor(new T.Color()), r.getClearAlpha()];
  let tranches = 0, vu = -1e9, caches = [];
  const montrer = () => { for (const o of caches) o.visible = true; caches = []; };
  for (let u = u0; u < u1; u += pas) {
    if (u - vu > 60) {
      montrer();
      W.decor.traffic.active = false;
      W.update(u, window.__route(), 25000, 0.016, 0);
      W.decor.traffic.active = false;
      vu = u;
      sc.traverse((o) => { if (o.visible && (o.isLine || o.userData.roulant || o.material?.blending === T.AdditiveBlending)) { o.visible = false; caches.push(o); } });
      await new Promise((f) => setTimeout(f, 0));
    }
    sc.background = null; sc.fog = null; r.shadowMap.enabled = false; window.__cam.visible = false;
    r.setClearColor(0, 0);
    r.setRenderTarget(rt);
    const H = [], lats = piste.voies(u, H);
    for (let v = -1; v < lats.length; v++) { // notre voie, puis les autres (hors du raccord d'un aiguillage)
      const lat = v < 0 ? 0 : lats[v], dy = v < 0 ? 0 : H[v];
      if (v >= 0 && Math.abs(lat) < 1) continue;
      piste.frame(u, F);
      const x = F.x + F.rx * lat, z = F.z + F.rz * lat;
      c.position.set(x, y + dy, z);
      // direction propre de cette voie (elle peut être en biais par rapport à la nôtre)
      let dx = F.fx, dz = F.fz;
      if (v >= 0) {
        const proche = (w) => piste.voies(w).reduce((m, q) => (Math.abs(q - lat) < Math.abs(m - lat) ? q : m), 1e9), A = proche(u + 0.5), B = proche(u - 0.5);
        if (Math.abs(A - lat) < 4 && Math.abs(B - lat) < 4) {
          piste.frame(u + 0.5, F); dx = F.x + F.rx * A; dz = F.z + F.rz * A;
          piste.frame(u - 0.5, F); dx -= F.x + F.rx * B; dz -= F.z + F.rz * B;
        }
      }
      c.lookAt(x + dx, y + dy, z + dz);
      r.clear();
      r.render(sc, c);
      r.readRenderTargetPixels(rt, 0, 0, l, h, px);
      let k = 0, a = 99, b = -1, d = 99, e = -1;
      const s = [0, 0, 0];
      for (let i = 0; i < l * h; i++) if (px[i * 4 + 3] > 60) { const X = i % l, Y = Math.floor(i / l); k++; a = Math.min(a, X); b = Math.max(b, X); d = Math.min(d, Y); e = Math.max(e, Y); for (let j = 0; j < 3; j++) s[j] += px[i * 4 + j]; }
      if (k > 2) intrus.push({ u, l: +lat.toFixed(1), x: [a, b + 1].map((v) => +(-demi + (v * 2 * demi) / l).toFixed(2)), y: [d, e + 1].map((v) => +(bas + (v * 2 * m) / h).toFixed(1)), c: s.map((v) => Math.round(v / k)).join(',') });
      tranches++;
    }
    r.setRenderTarget(null);
    [sc.background, sc.fog, r.shadowMap.enabled, window.__cam.visible] = etat;
    r.setClearColor(etat[4], etat[5]);
  }
  montrer();
  rt.dispose();
  return { tranches, intrus };
}
