// Écran de chargement avec progression. À utiliser dès qu'un jeu charge plus de quelques Mo.
//
//   const loading = createLoading('Mon jeu');
//   const [a, b] = await loading.track([loader.loadAsync(u1), loader.loadAsync(u2)]);   // avance à chaque fichier fini
//   loading.done();                                                                     // avant startGame
//
// Charger d'abord le nécessaire pour jouer ; le reste (autres niveaux, décor lointain) ensuite, pendant la partie.
export function createLoading(title = 'Chargement', parent = document.body) {
  const el = document.createElement('div');
  el.className = 'overlay loading';
  const panel = document.createElement('div');
  panel.className = 'panel';
  const h = document.createElement('h1');
  h.textContent = title;
  const bar = document.createElement('progress');
  bar.max = 1;
  bar.value = 0;
  bar.setAttribute('aria-label', 'Chargement');
  panel.append(h, bar);
  el.append(panel);
  parent.append(el);
  let total = 0, ready = 0;
  return {
    track(promises) {
      total += promises.length;
      return Promise.all(promises.map((p) => Promise.resolve(p).then((v) => { bar.value = ++ready / total; return v; })));
    },
    fail(text = 'Le chargement a échoué. Vérifie la connexion, puis recharge la page.') {
      bar.remove();
      const p = document.createElement('p');
      p.textContent = text;
      panel.append(p);
    },
    done() { el.remove(); },
  };
}
