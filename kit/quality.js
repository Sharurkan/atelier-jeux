// Profils de qualité communs : Ultra, Haute, Tablette. Choix automatique selon l'appareil, modifiable par le joueur.
//
//   const quality = createQuality();                 // avant createThree
//   const three = createThree({ quality });          // netteté, ombres et résolution adaptées
//   const n = Math.round(400 * quality.density);     // moins d'objets de décor sur tablette
//   quality.mountPicker(element);                    // boutons « Image » (recharge la page)
//
// Priorité : ?qualite=xxx, puis le choix du joueur, puis la détection.
import { params } from './params.js';
import { isTouch } from './input.js';
import { store } from './storage.js';

// pixelRatio : netteté max · minScale : jusqu'où la résolution peut baisser si ça rame · shadowMap : taille des ombres
// density : part du décor à afficher · textures : taille max conseillée · finish : 'full' (une passe en plus) ou 'direct' (gratuit)
export const QUALITY_PROFILES = {
  ultra: { label: 'Ultra', pixelRatio: 2, minScale: 0.7, shadowMap: 4096, anisotropy: 8, density: 1, textures: 2048, samples: 4, finish: 'full' },
  haute: { label: 'Haute', pixelRatio: 1.5, minScale: 0.65, shadowMap: 2048, anisotropy: 4, density: 0.8, textures: 1024, samples: 4, finish: 'full' },
  tablette: { label: 'Tablette', pixelRatio: 1.5, minScale: 0.55, shadowMap: 1024, anisotropy: 2, density: 0.5, textures: 1024, samples: 0, finish: 'direct' },
};

// Nom de la carte graphique (vide si le navigateur le cache)
function gpuName() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch {
    return '';
  }
}

// Règle simple et prudente : en cas de doute, « haute ». La résolution adaptée rattrape le reste.
export function guessQuality({ touch = isTouch, gpu = gpuName(), memory = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 4 } = {}) {
  if (touch) return 'tablette';
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'tablette';
  if (memory <= 4 || cores <= 2) return 'tablette';
  if (/RTX|GTX 1[06]\d\d|Radeon (RX|Pro)|Arc\W.*[AB][57]\d\d|Apple M\d/i.test(gpu)) return 'ultra';
  return 'haute';
}

/** profiles : remplace des valeurs pour ce jeu, ex. { tablette: { density: 0.3 } } */
export function createQuality({ profiles = {}, key = 'qualite' } = {}) {
  const asked = [params.get(key), params.test ? null : store.get(key)].find((k) => k in QUALITY_PROFILES);
  // en test : toujours le même profil, quelle que soit la machine
  const detected = params.test ? (isTouch ? 'tablette' : 'haute') : guessQuality();
  const id = asked || detected;
  const quality = { id, auto: !asked, detected, ...QUALITY_PROFILES[id], ...profiles[id] };

  quality.set = (next) => { // next : 'ultra' | 'haute' | 'tablette' | 'auto' ; recharge la page
    if (!params.test) store.set(key, next === 'auto' ? null : next);
    const q = new URLSearchParams(location.search);
    q.delete(key);
    if (params.test && next !== 'auto') q.set(key, next);
    location.search = q.toString();
  };

  quality.mountPicker = (parent, title = 'Image') => {
    const el = document.createElement('div');
    el.className = 'quality';
    const span = document.createElement('span');
    span.textContent = title;
    el.append(span);
    for (const k of ['auto', ...Object.keys(QUALITY_PROFILES)]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = k === 'auto' ? `Auto (${QUALITY_PROFILES[detected].label})` : QUALITY_PROFILES[k].label;
      b.setAttribute('aria-pressed', String(k === 'auto' ? quality.auto : !quality.auto && id === k));
      b.addEventListener('click', (e) => { e.stopPropagation(); quality.set(k); });
      el.append(b);
    }
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    parent.append(el);
    return el;
  };
  return quality;
}

// Résolution adaptée : baisse un peu la netteté quand le jeu rame, la remonte quand il y a de la marge.
// tick(now) une fois par image ; renvoie la nouvelle échelle quand elle change, sinon 0.
export function createDynamicResolution({ min = 0.6, max = 1, slowMs = 20, fastMs = 17.5, window: size = 45 } = {}) {
  let scale = max, last = 0, n = 0, sum = 0, calm = 0, wait = 4;
  return {
    get scale() { return scale; },
    tick(now) {
      const dt = now - last;
      last = now;
      if (dt <= 0 || dt > 250) { n = 0; sum = 0; return 0; } // onglet caché, chargement
      sum += dt;
      if (++n < size) return 0;
      const ms = sum / n;
      n = 0; sum = 0;
      if (ms > slowMs && scale > min) {
        // une remontée vient d'échouer : attendre deux fois plus avant de réessayer
        if (calm < 2) wait = Math.min(64, wait * 2);
        calm = 0;
        scale = Math.max(min, scale * (ms > slowMs * 1.5 ? 0.8 : 0.9));
        return scale;
      }
      if (ms < fastMs && scale < max) {
        if (++calm < wait) return 0;
        calm = 0;
        scale = Math.min(max, scale * 1.1);
        return scale;
      }
      return 0;
    },
  };
}
