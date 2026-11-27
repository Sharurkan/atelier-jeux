// Écran de choix avant la course : le pilote, puis le kart. Le kart du joueur tourne en 3D derrière
// (main.js place la caméra autour de lui tant que le choix est ouvert).
// Clavier : ← → pour choisir, Espace pour valider, Échap / 2e bouton pour revenir. Tactile : on touche.

/**
 * steps : [{ title, items: [{ id, label, img?, icon?, color? }], value }]
 * onChange(stepIndex, id) à chaque changement, onDone() après la dernière étape.
 */
export function createPicker({ steps, onChange, onDone, onMove }) {
  const root = document.createElement('div');
  root.className = 'td-pick hidden';
  document.body.appendChild(root);
  let step = 0, open = false;

  const sel = () => steps[step].items.findIndex((it) => it.id === steps[step].value);

  function draw() {
    const s = steps[step];
    root.innerHTML =
      `<div class="td-pick-panel"><h2>${s.title}</h2><div class="td-pick-row">` +
      s.items.map((it) =>
        `<button class="td-pick-card${it.id === s.value ? ' on' : ''}" data-id="${it.id}" style="--c:${it.color ?? 'var(--primary)'}">` +
        (it.img ? `<img src="${it.img}" alt="">` : `<span class="td-pick-icon">${it.icon ?? ''}</span>`) +
        `<b>${it.label}</b></button>`).join('') +
      `</div><div class="td-pick-nav">` +
      (step > 0 ? '<button class="btn td-pick-back">Retour</button>' : '') +
      `<button class="btn td-pick-ok">${step < steps.length - 1 ? 'Suivant' : "C'est parti !"}</button></div></div>`;
    for (const b of root.querySelectorAll('.td-pick-card')) {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (b.dataset.id === steps[step].value) confirm(); // (2e toucher sur la même carte : on valide)
        else set(b.dataset.id);
      });
    }
    root.querySelector('.td-pick-ok').addEventListener('click', (e) => { e.stopPropagation(); confirm(); });
    root.querySelector('.td-pick-back')?.addEventListener('click', (e) => { e.stopPropagation(); back(); });
    for (const b of root.querySelectorAll('button')) b.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  function set(id) {
    steps[step].value = id;
    onChange(step, id);
    onMove?.();
    draw();
  }
  function confirm() {
    if (!open) return;
    if (step < steps.length - 1) {
      step++;
      onMove?.(true);
      draw();
    } else {
      api.close();
      onDone();
    }
  }
  function back() {
    if (step === 0) return;
    step--;
    onMove?.();
    draw();
  }

  const api = {
    get open() {
      return open;
    },
    get step() {
      return step;
    },
    show() {
      step = 0;
      open = true;
      root.classList.remove('hidden');
      draw();
    },
    close() {
      open = false;
      root.classList.add('hidden');
    },
    move(dir) {
      const items = steps[step].items;
      set(items[(sel() + dir + items.length) % items.length].id);
    },
    confirm,
    back,
  };
  return api;
}
