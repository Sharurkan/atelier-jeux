/**
 * Plein écran, orientation paysage, stockage persistant. (Le hors ligne est géré par public/sw.js,
 * le service worker de l'atelier.) Toutes les fonctions sont sûres sur un navigateur qui ne supporte
 * pas l'API concernée (elles ne lèvent jamais).
 */
/**
 * Passe en plein écran puis verrouille l'orientation en paysage.
 * DOIT être appelée dans un gestionnaire de geste utilisateur (pointerup, click…).
 * Résout `true` si le plein écran est actif à la fin, `false` sinon. Ne rejette jamais.
 */
export async function requestFullscreenAndLandscape(el) {
  if (typeof document === 'undefined') return false;
  const doc = document;
  const target = el ?? document.documentElement;
  try {
    if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
      if (target.requestFullscreen) await target.requestFullscreen({ navigationUI: 'hide' });
      else target.webkitRequestFullscreen?.();
    }
  } catch {
    /* refusé ou non supporté */
  }
  try {
    const orientation = screen.orientation;
    // lock() n'est accepté qu'en plein écran (ou en PWA installée) ; rejette ailleurs.
    await orientation?.lock?.('landscape');
  } catch {
    /* non supporté (iOS, bureau) ou refusé */
  }
  return !!(doc.fullscreenElement ?? doc.webkitFullscreenElement);
}
/**
 * Demande un stockage persistant pour que le navigateur n'efface pas la sauvegarde
 * en cas de manque d'espace. Résout `true` si accordé (ou déjà accordé).
 */
export async function requestPersistentStorage() {
  try {
    const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
    if (!storage?.persist) return false;
    if (storage.persisted && (await storage.persisted())) return true;
    return await storage.persist();
  } catch {
    return false;
  }
}
