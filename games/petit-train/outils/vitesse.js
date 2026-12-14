// Vitesse d'affichage, dans la page du jeu (?test) : temps d'une image complète (processeur + carte graphique) à quelques endroits.
// (await import('/games/petit-train/outils/vitesse.js')).vitesse() → { lieu: [ms médian, ms 92e centile, appels, millions de triangles] }
export async function vitesse(lieux = ['Mons', 'Blaton', 'Antoing', 'Tournai'], w = 1920, h = 1080) {
  const T = window.__THREE, W = window.__world, r = window.__three.renderer, gl = r.getContext(), px = new Uint8Array(4), F = {}, out = {};
  const c = new T.PerspectiveCamera(60, w / h, 0.3, 12000), et = { heure: 39600, jour: 346, ete: false, pluie: 0, brume: 0, orage: 0, mouille: 0, flash: 0, phares: 1 };
  const pause = (ms) => new Promise((f) => setTimeout(f, ms)), vu = window.__cam.visible;
  r.setPixelRatio(1); r.setSize(w, h, false); window.__cam.visible = false;
  for (const n of lieux) {
    const u = window.__ligne.stations.find((s) => s.name === n).u - 60, t = [];
    window.__track.frame(u, F); c.position.set(F.x, 3.4, F.z); c.lookAt(F.x + F.fx * 50, 3, F.z + F.fz * 50);
    for (let i = 0; i < 80; i++) { W.update(u, window.__route(), et.heure, 0.016, 0); W.eclairer(et, 0.016, u); await pause(15); }
    W.herbe?.refaire();
    r.info.autoReset = false;
    for (let i = 0; i < 30; i++) {
      r.info.reset();
      const a = performance.now();
      W.update(u, window.__route(), et.heure, 0.016, 0); W.herbe?.update(c, 0.016, 0, et);
      if (window.__image) window.__image.rendre(c); else r.render(window.__three.scene, c);
      r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (i > 4) t.push(performance.now() - a);
      await pause(8);
    }
    out[n] = [...t.sort((a, b) => a - b).filter((_, i) => i === 12 || i === 23).map((v) => +v.toFixed(1)), r.info.render.calls, +(r.info.render.triangles / 1e6).toFixed(2)];
    r.info.autoReset = true;
  }
  window.__cam.visible = vu;
  return out;
}
