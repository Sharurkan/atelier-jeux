// Garder l'écran allumé (Screen Wake Lock). Le navigateur relâche le verrou quand l'app passe derrière : on le redemande au retour.
/** voulu() : vrai si l'option est active et que la partie tourne. */
export function creerVeille(voulu, nav = navigator, doc = document) {
  const possible = !!nav.wakeLock?.request;
  let verrou = null;
  let attente = false;
  const lache = () => { const v = verrou; verrou = null; v?.release().catch(() => {}); };
  async function maj() {
    if (!possible || attente) return;
    if (!voulu() || doc.visibilityState !== 'visible') return lache();
    if (verrou) return;
    attente = true;
    try {
      const v = await nav.wakeLock.request('screen');
      v.addEventListener('release', () => { if (verrou === v) verrou = null; });
      verrou = v;
    } catch { /* refusé (batterie faible, page cachée) : on réessaiera au prochain retour ou au prochain toucher */ }
    attente = false;
    if (verrou && !voulu()) lache(); // coupé pendant la demande
  }
  doc.addEventListener('visibilitychange', maj);
  doc.addEventListener('pointerdown', () => { if (!verrou) maj(); }, { passive: true });
  return { maj, possible, actif: () => !!verrou };
}
