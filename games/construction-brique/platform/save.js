/**
 * Sauvegarde locale du monde : IndexedDB (préféré) avec repli localStorage, puis mémoire.
 * Aucune donnée ne quitte l'appareil.
 *
 * Toute lecture passe par `validateSavedWorld` : une sauvegarde corrompue, d'une version
 * inconnue ou de taille incohérente renvoie `null` (le jeu génère alors un nouveau monde),
 * jamais d'exception.
 */
import { SAVE_VERSION } from '../core/types';
import { rleDecode, rleEncode } from './rle';
// ---------- Validation / migration ----------
/**
 * Migrations : MIGRATIONS[v] transforme un objet brut de version v en version v + 1.
 * - 1 → 2 : ajout du tableau d'états des meubles (`states`), tout à zéro (aucun meuble en v1).
 */
const MIGRATIONS = {
  1: (raw) => {
    const n = Number(raw.sizeX) * Number(raw.sizeY) * Number(raw.sizeZ);
    return { ...raw, version: 2, states: new Uint8Array(Number.isInteger(n) && n > 0 && n <= 1 << 28 ? n : 0) };
  },
};
function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}
function isPositiveInt(v) {
  return isFiniteNumber(v) && Number.isInteger(v) && v > 0 && v <= 4096;
}
function validatePlayer(p) {
  if (!p || typeof p !== 'object') return null;
  const o = p;
  const pos = o.position;
  if (!pos || typeof pos !== 'object') return null;
  if (!isFiniteNumber(pos.x) || !isFiniteNumber(pos.y) || !isFiniteNumber(pos.z)) return null;
  if (!isFiniteNumber(o.yaw) || !isFiniteNumber(o.pitch)) return null;
  return { position: { x: pos.x, y: pos.y, z: pos.z }, yaw: o.yaw, pitch: o.pitch };
}
/** Valide (et migre si besoin) un objet lu depuis le stockage. Ne lève jamais. */
export function validateSavedWorld(raw) {
  try {
    if (!raw || typeof raw !== 'object') return null;
    let o = raw;
    if (!isFiniteNumber(o.version) || !Number.isInteger(o.version) || o.version < 1) return null;
    if (o.version > SAVE_VERSION) return null; // sauvegarde d'une version plus récente du jeu
    while (o.version < SAVE_VERSION) {
      const migrate = MIGRATIONS[o.version];
      if (!migrate) return null;
      o = migrate(o);
    }
    if (!isPositiveInt(o.sizeX) || !isPositiveInt(o.sizeY) || !isPositiveInt(o.sizeZ)) return null;
    let blocks = o.blocks;
    if (blocks instanceof ArrayBuffer) blocks = new Uint8Array(blocks);
    if (!(blocks instanceof Uint8Array)) return null;
    if (blocks.length !== o.sizeX * o.sizeY * o.sizeZ) return null;
    let states = o.states;
    if (states instanceof ArrayBuffer) states = new Uint8Array(states);
    if (!(states instanceof Uint8Array) || states.length !== blocks.length) return null;
    const player = validatePlayer(o.player);
    if (!player) return null;
    if (!isFiniteNumber(o.seed)) return null;
    if (!isFiniteNumber(o.selected) || !Number.isInteger(o.selected) || o.selected < 0 || o.selected > 255) return null;
    const savedAt = isFiniteNumber(o.savedAt) ? o.savedAt : 0;
    const h = o.home;
    const home =
      h && typeof h === 'object' && isFiniteNumber(h.x) && isFiniteNumber(h.y) && isFiniteNumber(h.z)
        ? { x: h.x, y: h.y, z: h.z }
        : undefined;
    // Animaux : [sorte 0..15, x, y, z, yaw], entrées invalides ignorées, au plus 64.
    const animals = [];
    if (Array.isArray(o.animals)) {
      for (const a of o.animals) {
        if (animals.length >= 64) break;
        if (!Array.isArray(a) || (a.length !== 5 && a.length !== 6) || !a.every(isFiniteNumber)) continue;
        if (!Number.isInteger(a[0]) || a[0] < 0 || a[0] > 15) continue;
        animals.push(a.length === 6 ? [a[0], a[1], a[2], a[3], a[4], a[5]] : [a[0], a[1], a[2], a[3], a[4]]);
      }
    }
    return {
      version: SAVE_VERSION,
      sizeX: o.sizeX,
      sizeY: o.sizeY,
      sizeZ: o.sizeZ,
      seed: o.seed,
      blocks,
      states,
      player,
      selected: o.selected,
      savedAt,
      ...(home ? { home } : {}),
      ...(animals.length ? { animals } : {}),
    };
  } catch {
    return null;
  }
}
export function hasPlayerSave(store) {
  return typeof store.savePlayer === 'function';
}
/** Applique un enregistrement « joueur seul » s'il est valide, rattaché à `world` et plus récent. */
export function mergePlayerRecord(world, raw) {
  if (!raw || typeof raw !== 'object') return world;
  const o = raw;
  if (o.worldSavedAt !== world.savedAt) return world;
  if (!isFiniteNumber(o.savedAt) || o.savedAt < world.savedAt) return world;
  const merged = validateSavedWorld({ ...world, player: o.player, selected: o.selected, savedAt: o.savedAt });
  return merged ?? world;
}
export function hasPreviousSlot(store) {
  const s = store;
  return typeof s.savePrevious === 'function' && typeof s.hasPrevious === 'function' && typeof s.swapWithPrevious === 'function';
}
function isInvalidStateError(e) {
  return !!e && typeof e === 'object' && e.name === 'InvalidStateError';
}
export class IndexedDbSaveStore {
  dbName;
  storeName;
  key;
  previousKey;
  /** Enregistrement « joueur seul » (position, regard, bloc choisi), clé `<clé>:player`. */
  playerKey;
  /** `savedAt` de l'enregistrement complet actuellement stocké (connu après load/save). */
  storedWorldSavedAt = null;
  factory;
  dbPromise = null;
  constructor(opts = {}) {
    this.dbName = opts.dbName ?? 'construction-brique';
    this.storeName = opts.storeName ?? 'worlds';
    this.key = opts.key ?? 'current';
    this.previousKey = opts.previousKey ?? 'previous';
    this.playerKey = `${this.key}:player`;
    const factory = opts.factory ?? globalThis.indexedDB;
    if (!factory) throw new Error('IndexedDB indisponible');
    this.factory = factory;
  }
  /** Ouvre (une seule fois) la base. Rejette si IndexedDB est inutilisable (ex. navigation privée). */
  open() {
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        let req;
        try {
          req = this.factory.open(this.dbName, 1);
        } catch (e) {
          reject(e);
          return;
        }
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(this.storeName)) db.createObjectStore(this.storeName);
        };
        req.onsuccess = () => {
          const db = req.result;
          // Une autre version (onglet plus récent) veut mettre à jour la base : on libère.
          db.onversionchange = () => {
            db.close();
            this.dbPromise = null;
          };
          // Fermeture imposée par le navigateur (stockage effacé, manque de mémoire…) :
          // la prochaine opération rouvrira la base.
          db.onclose = () => {
            this.dbPromise = null;
          };
          resolve(db);
        };
        req.onerror = () => reject(req.error ?? new Error('IndexedDB : ouverture impossible'));
        req.onblocked = () => reject(new Error('IndexedDB : ouverture bloquée'));
      });
      this.dbPromise.catch(() => {
        this.dbPromise = null;
      });
    }
    return this.dbPromise;
  }
  /**
   * Exécute une transaction. `body` lance les requêtes et renvoie une fonction lue à la fin
   * (`oncomplete`) pour produire le résultat. Si la connexion a été fermée par le navigateur
   * (`InvalidStateError` à la création de la transaction), on rouvre la base et on réessaie
   * une fois.
   */
  async run(mode, body, commitEarly = false) {
    for (let attempt = 0; ; attempt++) {
      const db = await this.open();
      let tx;
      try {
        tx = db.transaction(this.storeName, mode);
      } catch (e) {
        if (attempt === 0 && isInvalidStateError(e)) {
          this.forget(db);
          continue;
        }
        throw e;
      }
      return await new Promise((resolve, reject) => {
        let getResult;
        try {
          getResult = body(tx.objectStore(this.storeName));
        } catch (e) {
          try {
            tx.abort();
          } catch {
            /* déjà terminée */
          }
          reject(e);
          return;
        }
        if (commitEarly) {
          // Force le commit sans attendre la fin de la tâche courante : augmente les chances que
          // l'écriture aboutisse si la page est détruite juste après (pagehide, appli tuée).
          try {
            tx.commit?.();
          } catch {
            /* commit() indisponible ou transaction déjà terminée : commit automatique */
          }
        }
        tx.oncomplete = () => {
          try {
            resolve(getResult());
          } catch (e) {
            reject(e);
          }
        };
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB : transaction en erreur'));
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB : transaction annulée'));
      });
    }
  }
  /** Une seule requête (les écritures sont validées sans attendre). */
  tx(mode, fn) {
    return this.run(
      mode,
      (s) => {
        const req = fn(s);
        return () => req.result;
      },
      mode === 'readwrite',
    );
  }
  /** Oublie une connexion inutilisable : la prochaine opération rouvrira la base. */
  forget(db) {
    this.dbPromise = null;
    try {
      db.close();
    } catch {
      /* déjà fermée */
    }
  }
  async load() {
    try {
      const [raw, rawPlayer] = await this.run('readonly', (s) => {
        const a = s.get(this.key);
        const b = s.get(this.playerKey);
        return () => [a.result, b.result];
      });
      const world = validateSavedWorld(raw);
      if (!world) return null;
      this.storedWorldSavedAt = world.savedAt;
      return mergePlayerRecord(world, rawPlayer);
    } catch {
      return null;
    }
  }
  /**
   * Écrit seulement joueur + bloc choisi, rattachés à l'enregistrement complet connu.
   * Si aucun enregistrement complet n'a été lu ou écrit par cette instance : écriture complète.
   * L'appelant garantit que `world.blocks` est identique aux blocs de la dernière écriture
   * complète (cf. autosave).
   */
  async savePlayer(world) {
    const worldSavedAt = this.storedWorldSavedAt;
    if (worldSavedAt === null) {
      await this.save(world);
      return;
    }
    const record = {
      worldSavedAt,
      player: world.player,
      selected: world.selected,
      savedAt: world.savedAt,
    };
    await this.tx('readwrite', (s) => s.put(record, this.playerKey));
  }
  async savePrevious(world) {
    await this.tx('readwrite', (s) => s.put(world, this.previousKey));
  }
  async hasPrevious() {
    try {
      const raw = await this.tx('readonly', (s) => s.get(this.previousKey));
      return validateSavedWorld(raw) !== null;
    } catch {
      return false;
    }
  }
  /** Échange courant ↔ précédent dans UNE transaction (tout ou rien). */
  async swapWithPrevious(current) {
    return this.run('readwrite', (s) => {
      let restored = null;
      const req = s.get(this.previousKey);
      req.onsuccess = () => {
        restored = validateSavedWorld(req.result);
        if (!restored) return;
        s.put(current, this.previousKey);
        s.put(restored, this.key);
        s.delete(this.playerKey);
      };
      return () => restored;
    }).then((restored) => {
      if (restored) this.storedWorldSavedAt = restored.savedAt;
      return restored;
    });
  }
  async save(world) {
    // Le Uint8Array est stocké tel quel (clonage structuré). L'enregistrement « joueur seul »
    // éventuel devient obsolète : supprimé dans la même transaction.
    await this.run(
      'readwrite',
      (s) => {
        s.put(world, this.key);
        s.delete(this.playerKey);
        return () => undefined;
      },
      true,
    );
    this.storedWorldSavedAt = world.savedAt;
  }
  async clear() {
    await this.run('readwrite', (s) => {
      s.delete(this.key);
      s.delete(this.playerKey);
      return () => undefined;
    });
    this.storedWorldSavedAt = null;
  }
  /** Accès bas niveau pour les tests (écrire des données corrompues). */
  async putRaw(value) {
    await this.tx('readwrite', (s) => s.put(value, this.key));
  }
}
const B64_CHUNK = 0x8000;
export function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += B64_CHUNK) {
    bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + B64_CHUNK)));
  }
  return btoa(bin);
}
export function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export class LocalStorageSaveStore {
  storage;
  key;
  constructor(storage, key = 'construction-brique:current') {
    const s = storage ?? globalThis.localStorage;
    if (!s) throw new Error('localStorage indisponible');
    this.storage = s;
    this.key = key;
  }
  async load() {
    try {
      const text = this.storage.getItem(this.key);
      if (!text) return null;
      const o = JSON.parse(text);
      if (!o || typeof o !== 'object' || o.encoding !== 'rle-base64' || typeof o.blocks !== 'string') return null;
      const sx = o.sizeX,
        sy = o.sizeY,
        sz = o.sizeZ;
      if (!isPositiveInt(sx) || !isPositiveInt(sy) || !isPositiveInt(sz)) return null;
      const blocks = rleDecode(base64ToBytes(o.blocks), sx * sy * sz);
      // v1 : pas d'états (la migration les crée). v2 : états obligatoires (sinon invalide).
      const states = typeof o.states === 'string' ? rleDecode(base64ToBytes(o.states), sx * sy * sz) : undefined;
      return validateSavedWorld({ ...o, blocks, states });
    } catch {
      return null;
    }
  }
  async save(world) {
    // Peut lever QuotaExceededError : propagée à l'appelant (l'autosave la journalise).
    this.saveSync(world);
  }
  /** Écriture synchrone (lève en cas d'échec, ex. QuotaExceededError). */
  saveSync(world) {
    const stored = {
      ...world,
      encoding: 'rle-base64',
      blocks: bytesToBase64(rleEncode(world.blocks)),
      states: bytesToBase64(rleEncode(world.states)),
    };
    this.storage.setItem(this.key, JSON.stringify(stored));
  }
  /**
   * `savedAt` de la donnée stockée sans valider les blocs : `null` si absente,
   * `NaN` si illisible. Ne lève jamais.
   */
  peekSavedAt() {
    try {
      const text = this.storage.getItem(this.key);
      if (text === null) return null;
      const o = JSON.parse(text);
      return o && typeof o === 'object' && isFiniteNumber(o.savedAt) ? o.savedAt : NaN;
    } catch {
      return NaN;
    }
  }
  async clear() {
    this.clearSync();
  }
  clearSync() {
    this.storage.removeItem(this.key);
  }
  /** Copie du monde précédent, sous la clé `<clé>:previous`. */
  previousStore() {
    return new LocalStorageSaveStore(this.storage, `${this.key}:previous`);
  }
  async savePrevious(world) {
    this.previousStore().saveSync(world);
  }
  async hasPrevious() {
    return (await this.previousStore().load()) !== null;
  }
  async swapWithPrevious(current) {
    const prev = this.previousStore();
    const restored = await prev.load();
    if (!restored) return null;
    prev.saveSync(current);
    try {
      this.saveSync(restored);
    } catch (e) {
      prev.saveSync(restored); // annule la première écriture
      throw e;
    }
    return restored;
  }
}
// ---------- Sauvegarde d'urgence (synchrone, localStorage) ----------
/** Clé localStorage de la sauvegarde d'urgence écrite quand la page passe en arrière-plan. */
export const EMERGENCY_SAVE_KEY = 'construction-brique:emergency';
export function hasEmergencySave(store) {
  return typeof store.saveEmergency === 'function';
}
/**
 * Enveloppe un store asynchrone (IndexedDB) avec une sauvegarde d'urgence synchrone en
 * localStorage (RLE + base64).
 *
 * L'écriture IndexedDB lancée sur `pagehide` / `visibilitychange` → hidden peut ne jamais
 * aboutir si la page est détruite juste après ; l'urgence, elle, est écrite avant le retour
 * du gestionnaire d'événement.
 * - `load()` renvoie la plus récente des deux (champ `savedAt`) ; une urgence plus récente est
 *   recopiée dans le store principal en tâche de fond ;
 * - l'urgence est effacée dès qu'une écriture principale confirmée est au moins aussi récente ;
 * - urgence corrompue : ignorée (puis effacée à la prochaine écriture principale).
 */
export class EmergencyBackedSaveStore {
  primary;
  emergency;
  /** `false` quand on sait qu'aucune urgence n'est stockée (évite de relire localStorage). */
  emergencyMaybePresent = true;
  constructor(primary, storage, key = EMERGENCY_SAVE_KEY) {
    this.primary = primary;
    this.emergency = new LocalStorageSaveStore(storage, key);
  }
  async load() {
    const [main, urgent] = await Promise.all([this.primary.load().catch(() => null), this.emergency.load()]);
    if (!urgent) this.dropUnreadableEmergency();
    if (urgent && (!main || urgent.savedAt > main.savedAt)) {
      // Recopie dans le store principal (copie des blocs : l'appelant garde l'original).
      const copy = { ...urgent, blocks: urgent.blocks.slice(), states: urgent.states.slice() };
      void this.primary
        .save(copy)
        .then(() => this.dropEmergencyIfNotNewerThan(copy.savedAt))
        .catch(() => {});
      return urgent;
    }
    return main;
  }
  async save(world) {
    await this.primary.save(world);
    this.dropEmergencyIfNotNewerThan(world.savedAt);
  }
  saveEmergency(world) {
    try {
      this.emergency.saveSync(world);
      this.emergencyMaybePresent = true;
      return true;
    } catch {
      return false; // quota dépassé, stockage bloqué… : ignoré
    }
  }
  async clear() {
    try {
      this.emergency.clearSync();
      this.emergencyMaybePresent = false;
    } catch {
      /* ignoré */
    }
    await this.primary.clear();
  }
  async savePlayer(world) {
    // Urgence possiblement présente : ses blocs peuvent ne pas être dans le store principal
    // (recopie en cours ou ratée) → écriture complète, qui efface ensuite l'urgence.
    if (this.emergencyMaybePresent || !hasPlayerSave(this.primary)) {
      await this.save(world);
      return;
    }
    await this.primary.savePlayer(world);
  }
  async savePrevious(world) {
    if (!hasPreviousSlot(this.primary)) throw new Error('Pas d’emplacement « précédent »');
    await this.primary.savePrevious(world);
  }
  async hasPrevious() {
    return hasPreviousSlot(this.primary) ? this.primary.hasPrevious() : false;
  }
  async swapWithPrevious(current) {
    if (!hasPreviousSlot(this.primary)) return null;
    const restored = await this.primary.swapWithPrevious(current);
    // L'urgence éventuelle concerne l'ANCIEN monde courant : elle ne doit pas écraser le
    // monde restauré au prochain chargement.
    if (restored) this.dropEmergency();
    return restored;
  }
  dropEmergency() {
    try {
      this.emergency.clearSync();
      this.emergencyMaybePresent = false;
    } catch {
      /* ignoré */
    }
  }
  /** Urgence présente mais illisible (corrompue, autre version…) : effacée. */
  dropUnreadableEmergency() {
    try {
      if (this.emergency.peekSavedAt() !== null) this.emergency.clearSync();
      this.emergencyMaybePresent = false;
    } catch {
      /* ignoré */
    }
  }
  dropEmergencyIfNotNewerThan(savedAt) {
    if (!this.emergencyMaybePresent) return;
    try {
      const t = this.emergency.peekSavedAt();
      if (t === null) {
        this.emergencyMaybePresent = false;
      } else if (!(t > savedAt)) {
        // Plus ancienne (ou égale, ou illisible) que l'écriture confirmée : inutile.
        this.emergency.clearSync();
        this.emergencyMaybePresent = false;
      }
    } catch {
      /* ignoré */
    }
  }
}
// ---------- Mémoire (dernier recours, non persistant) ----------
const copyWorld = (w) => ({ ...w, blocks: w.blocks.slice(), states: w.states.slice() });
export class MemorySaveStore {
  data = null;
  previous = null;
  async load() {
    return this.data ? copyWorld(this.data) : null;
  }
  async save(world) {
    this.data = copyWorld(world);
  }
  async clear() {
    this.data = null;
  }
  async savePrevious(world) {
    this.previous = copyWorld(world);
  }
  async hasPrevious() {
    return this.previous !== null;
  }
  async swapWithPrevious(current) {
    const restored = this.previous;
    if (!restored) return null;
    this.previous = copyWorld(current);
    this.data = restored;
    return copyWorld(restored);
  }
}
/** Indique quel stockage a été choisi par le dernier `createSaveStore()` (diagnostic). */
export let lastSaveBackend = null;
function localStorageUsable() {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    const probe = '__cb_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}
/**
 * IndexedDB si la base s'ouvre (doublé d'une sauvegarde d'urgence synchrone en localStorage
 * quand il est utilisable), sinon localStorage (RLE + base64), sinon mémoire.
 * Ne rejette jamais.
 */
export async function createSaveStore(opts = {}) {
  try {
    const idb = new IndexedDbSaveStore(opts.indexedDb);
    await idb.open();
    lastSaveBackend = 'indexeddb';
    const emergency = opts.emergencyStorage !== undefined ? opts.emergencyStorage : localStorageUsable();
    return emergency ? new EmergencyBackedSaveStore(idb, emergency) : idb;
  } catch {
    /* repli */
  }
  const ls = localStorageUsable();
  if (ls) {
    lastSaveBackend = 'localstorage';
    return new LocalStorageSaveStore(ls);
  }
  lastSaveBackend = 'memory';
  return new MemorySaveStore();
}
