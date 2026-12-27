import { SOUND_GROUPS, pickVariant, pitchVariation, soundGroupFor } from './mapping';
const DEFAULT_STORAGE_KEY = 'construction-brique:sound';
function defaultContext() {
  try {
    const w = globalThis;
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    return Ctor ? new Ctor() : null;
  } catch {
    return null;
  }
}
async function defaultFetch(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.arrayBuffer();
}
function readPref(key) {
  try {
    return globalThis.localStorage?.getItem(key) !== 'off';
  } catch {
    return true;
  }
}
function writePref(key, on) {
  try {
    globalThis.localStorage?.setItem(key, on ? 'on' : 'off');
  } catch {
    /* stockage indisponible : la préférence ne sera pas retenue */
  }
}
export class WebAudioSoundPlayer {
  ctx = null;
  master = null;
  sources;
  /** Buffers décodés par groupe (les variantes ratées sont simplement absentes). */
  buffers = new Map();
  loading = new Map();
  /** Groupe en échec → instant à partir duquel on peut retenter. */
  retryAt = new Map();
  retryDelayMs;
  now;
  volume;
  storageKey;
  createContext;
  fetchBuffer;
  rand;
  on;
  constructor(sources, opts = {}) {
    this.sources = sources;
    this.volume = opts.volume ?? 0.6;
    this.storageKey = opts.storageKey ?? DEFAULT_STORAGE_KEY;
    this.createContext = opts.createContext ?? defaultContext;
    this.fetchBuffer = opts.fetchBuffer ?? defaultFetch;
    this.rand = opts.rand ?? Math.random;
    this.retryDelayMs = opts.retryDelayMs ?? 10_000;
    this.now = opts.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
    this.on = readPref(this.storageKey);
  }
  get enabled() {
    return this.on;
  }
  /** Active / coupe le son et mémorise la préférence. */
  setEnabled(on) {
    this.on = on;
    writePref(this.storageKey, on);
    if (this.master && this.ctx) {
      try {
        this.master.gain.setValueAtTime(on ? this.volume : 0, this.ctx.currentTime);
      } catch {
        /* ignore */
      }
    }
  }
  /** Vrai une fois l'AudioContext créé (après un geste utilisateur). */
  get unlocked() {
    return this.ctx !== null;
  }
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = this.createContext();
        if (!this.ctx) return;
        this.master = this.ctx.createGain();
        this.master.gain.value = this.on ? this.volume : 0;
        this.master.connect(this.ctx.destination);
        // Préchargement en arrière-plan de tous les groupes connus.
        for (const g of SOUND_GROUPS) void this.load(g);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    } catch {
      /* pas d'audio : silence */
    }
  }
  play(name, opts) {
    if (!this.on || !this.ctx || !this.master) return;
    try {
      const group = soundGroupFor(name, opts?.blockId);
      const list = this.buffers.get(group);
      if (!list) {
        void this.load(group); // pas encore prêt : silence cette fois-ci
        return;
      }
      if (list.length === 0) return;
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
      const src = this.ctx.createBufferSource();
      src.buffer = list[pickVariant(list.length, this.rand)];
      src.playbackRate.value = pitchVariation(this.rand) * (opts?.rate ?? 1);
      const volume = opts?.volume;
      if (volume !== undefined && volume !== 1) {
        // Volume relatif : petit nœud de gain propre à ce son (créé seulement si demandé).
        const gain = this.ctx.createGain();
        gain.gain.value = Math.max(0, volume);
        src.connect(gain);
        gain.connect(this.master);
        src.onended = () => {
          src.disconnect();
          gain.disconnect();
        };
      } else {
        src.connect(this.master);
        src.onended = () => src.disconnect();
      }
      src.start();
    } catch {
      /* silence, jamais d'erreur */
    }
  }
  /**
   * Télécharge et décode les variantes d'un groupe (une seule fois si ça marche).
   * Si AUCUNE variante n'a pu être chargée (réseau, fichier absent du cache…), rien n'est
   * mémorisé : le groupe sera retenté au plus tôt `retryDelayMs` plus tard (pas de boucle).
   */
  load(group) {
    const existing = this.loading.get(group);
    if (existing) return existing;
    const retryAt = this.retryAt.get(group);
    if (retryAt !== undefined && this.now() < retryAt) return Promise.resolve();
    const ctx = this.ctx;
    const urls = (this.sources[group] ?? []).filter((u) => typeof u === 'string' && u.length > 0);
    const p = (async () => {
      if (!ctx || urls.length === 0) {
        this.buffers.set(group, []);
        return;
      }
      const decoded = await Promise.all(
        urls.map(async (url) => {
          try {
            const data = await this.fetchBuffer(url);
            return await ctx.decodeAudioData(data);
          } catch {
            return null;
          }
        }),
      );
      const ok = decoded.filter((b) => b !== null);
      if (ok.length === 0) throw new Error(`aucun son chargé pour « ${group} »`);
      this.buffers.set(group, ok);
      this.retryAt.delete(group);
    })().catch(() => {
      // Échec : pas de liste vide définitive ; nouvel essai possible après le délai.
      this.loading.delete(group);
      this.retryAt.set(group, this.now() + this.retryDelayMs);
    });
    this.loading.set(group, p);
    return p;
  }
}
