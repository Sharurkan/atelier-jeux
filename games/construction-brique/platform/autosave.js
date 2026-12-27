import { hasEmergencySave, hasPlayerSave } from './save';
const defaultTimers = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (h) => globalThis.clearTimeout(h),
  now: () => Date.now(),
};
export function createAutosave(store, getState, opts = {}) {
  const debounceMs = opts.debounceMs ?? 2000;
  const maxIntervalMs = Math.max(opts.maxIntervalMs ?? 15000, 0);
  const timers = opts.timers ?? defaultTimers;
  const onError = opts.onError ?? ((err) => console.warn('[autosave] échec de sauvegarde', err));
  const doc = opts.documentTarget !== undefined ? opts.documentTarget : (globalThis.document ?? null);
  const win = opts.windowTarget !== undefined ? opts.windowTarget : (globalThis.window ?? null);
  let dirty = false;
  let firstDirtyAt = null;
  let timer = null;
  let inFlight = null;
  let queued = null;
  let disposed = false;
  /** Compteur de modifications ; dernière génération écrite avec succès / en urgence. */
  let changeGen = 0;
  let confirmedGen = 0;
  let emergencyGen = 0;
  /** Idem pour les seules modifications de blocs. */
  let worldGen = 0;
  let confirmedWorldGen = 0;
  function clearTimer() {
    if (timer !== null) {
      timers.clearTimeout(timer);
      timer = null;
    }
  }
  function schedule() {
    if (disposed) return;
    clearTimer();
    const now = timers.now();
    if (firstDirtyAt === null) firstDirtyAt = now;
    const untilMax = maxIntervalMs - (now - firstDirtyAt);
    const delay = Math.max(0, Math.min(debounceMs, untilMax));
    timer = timers.setTimeout(() => {
      timer = null;
      void flush();
    }, delay);
  }
  function write() {
    dirty = false;
    firstDirtyAt = null;
    const p = (async () => {
      try {
        const gen = changeGen;
        const wGen = worldGen;
        const state = getState();
        if (wGen === confirmedWorldGen && hasPlayerSave(store)) await store.savePlayer(state);
        else await store.save(state);
        if (gen > confirmedGen) confirmedGen = gen;
        if (wGen > confirmedWorldGen) confirmedWorldGen = wGen;
      } catch (err) {
        onError(err);
        // On réessaiera au prochain déclenchement (au plus tard maxIntervalMs).
        if (!dirty) {
          dirty = true;
          if (!disposed) schedule();
        }
      } finally {
        inFlight = null;
      }
    })();
    inFlight = p;
    return p;
  }
  function flush() {
    clearTimer();
    if (inFlight) {
      // Une seule écriture en file d'attente, quel que soit le nombre de demandes.
      if (!queued) {
        queued = inFlight.then(() => {
          queued = null;
          return dirty ? write() : undefined;
        });
      }
      return queued;
    }
    if (!dirty) return Promise.resolve();
    return write();
  }
  function markDirty(kind = 'world') {
    if (disposed) return;
    dirty = true;
    changeGen++;
    if (kind === 'world') worldGen++;
    schedule();
  }
  /** Écriture d'urgence synchrone si des modifications ne sont pas encore confirmées. */
  function emergencySave() {
    if (!hasEmergencySave(store)) return;
    if (changeGen === confirmedGen || changeGen === emergencyGen) return;
    let state;
    try {
      state = getState();
    } catch (err) {
      onError(err);
      return;
    }
    if (store.saveEmergency(state)) emergencyGen = changeGen;
  }
  const onVisibility = () => {
    if (doc?.visibilityState !== 'hidden') return;
    emergencySave();
    void flush();
  };
  const onPageHide = () => {
    emergencySave();
    void flush();
  };
  doc?.addEventListener('visibilitychange', onVisibility);
  win?.addEventListener('pagehide', onPageHide);
  return {
    markDirty,
    flush,
    dispose() {
      disposed = true;
      clearTimer();
      doc?.removeEventListener('visibilitychange', onVisibility);
      win?.removeEventListener('pagehide', onPageHide);
    },
  };
}
