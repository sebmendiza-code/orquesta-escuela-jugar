// app-storage.js — Etapa 3.2b: adaptador EXPLÍCITO de almacenamiento y barrera de aislamiento de TEST.
//
// - No modifica window.localStorage ni ningún objeto global: los módulos del juego llaman a `appStorage`.
// - Espacio 'real' (predeterminado): las claves se guardan tal cual ('oefv-best', 'oefv-player-id', ...).
//   Comportamiento idéntico al anterior. Al listar claves se EXCLUYEN las de TEST.
// - Espacio 'test' (solo si el selector resolvió 'supabase-test'): cada clave se guarda con el prefijo
//   físico TEST_PREFIX ('oefvtest:'). Ese prefijo NO empieza con 'oefv-', así que el respaldo de progreso
//   y el borrado de perfil del juego real nunca ven datos de TEST, y TEST nunca ve datos reales.
// - Cola offline: IndexedDB 'oefv-offline' (real) / 'oefv-offline-test' (TEST); respaldo alternativo
//   'oefv-sync-queue-fallback' (real) / 'oefv-sync-queue-fallback-test' (TEST, además con prefijo físico).
// - Barrera: si se pidió TEST y el aislamiento no se puede verificar, las puntuaciones quedan 'blocked'
//   (nada se envía) y el almacenamiento queda en el espacio TEST (nada toca lo real).
//
// LÍMITE: es un aislamiento LÓGICO dentro del mismo origen web. No equivale a un origen independiente:
// cualquier código del mismo origen (otros proyectos de la pasarela compartida) puede leer ambas zonas.
//
// Etapa DEV-0 (Remix DEV): con dev-config.js presente, el espacio normal pasa a ser 'dev'
// (prefijo físico 'oefvdev:', IndexedDB 'oefv-offline-dev'). El espacio 'real' sigue existiendo para
// las pruebas, pero el juego DEV nunca lo usa.
import * as CONFIG from './supabase_config.js';
import { resolveScoreBackend } from './score-backend.js';
import { DEV_CONFIG } from './dev-config.js';

export const TEST_PREFIX = 'oefvtest:';
export const DEV_PREFIX = DEV_CONFIG?.storagePrefix || 'oefvdev:';
export const IS_DEV_ENV = DEV_CONFIG?.isDev === true;
// Etapa 3.3: zona de Supabase TEST propia del Remix DEV (no comparte 'oefvtest:' con la copia ESTABLE).
const DEVTEST_CFG = DEV_CONFIG?.supabaseTest || {};
export const DEVTEST_PREFIX = DEVTEST_CFG.storagePrefix || 'oefvdt:';
export const QUEUE_NAMES = Object.freeze({
  devtest: Object.freeze({
    idb: DEVTEST_CFG.offlineDb || 'oefv-offline-devtest',
    fallback: DEVTEST_CFG.queueFallbackKey || 'oefv-sync-queue-fallback-devtest',
    lock: DEVTEST_CFG.queueLock || 'oefv-sync-devtest',
  }),
  real: Object.freeze({ idb: 'oefv-offline', fallback: 'oefv-sync-queue-fallback', lock: 'oefv-sync' }),
  test: Object.freeze({ idb: 'oefv-offline-test', fallback: 'oefv-sync-queue-fallback-test', lock: 'oefv-sync-test' }),
  dev: Object.freeze({
    idb: DEV_CONFIG?.offlineDb || 'oefv-offline-dev',
    fallback: DEV_CONFIG?.queueFallbackKey || 'oefv-sync-queue-fallback-dev',
    lock: DEV_CONFIG?.queueLock || 'oefv-sync-dev',
  }),
});
const PREFIXES = { test: TEST_PREFIX, dev: DEV_PREFIX, devtest: DEVTEST_PREFIX };
const TEST_ZONES = ['test', 'devtest'];

function defaultBacking() {
  try { return globalThis.localStorage || null; } catch (e) { return null; }
}

/**
 * Crea un adaptador para un espacio ('real' | 'test'). `backing` permite inyectar un almacenamiento en
 * memoria para las pruebas; por defecto usa localStorage. Los errores se propagan igual que localStorage
 * (los llamadores ya los manejan con try/catch).
 */
export function createAppStorage(namespace, backing) {
  const ns = namespace === 'test' || namespace === 'dev' || namespace === 'devtest' ? namespace : 'real';
  const prefix = PREFIXES[ns] || '';
  const store = () => {
    const s = backing === undefined ? defaultBacking() : backing;
    if (!s) throw new Error('Almacenamiento local no disponible');
    return s;
  };
  const check = (key) => {
    if (typeof key !== 'string' || !key) throw new Error('Clave de almacenamiento inválida');
    // Una clave lógica nunca puede apuntar directamente a otra zona (TEST / DEV) por su nombre físico.
    if (key.startsWith(TEST_PREFIX)) throw new Error('Clave reservada para TEST');
    if (key.startsWith(DEV_PREFIX)) throw new Error('Clave reservada para DEV');
    if (key.startsWith(DEVTEST_PREFIX)) throw new Error('Clave reservada para DEV-TEST');
    return key;
  };
  const physicalKey = (key) => prefix + check(key);
  const isOtherZone = (k) => k.startsWith(TEST_PREFIX) || k.startsWith(DEV_PREFIX) || k.startsWith(DEVTEST_PREFIX);
  return Object.freeze({
    namespace: ns,
    physicalKey,
    getItem(key) { return store().getItem(physicalKey(key)); },
    setItem(key, value) { store().setItem(physicalKey(key), String(value)); },
    removeItem(key) { store().removeItem(physicalKey(key)); },
    /** Claves LÓGICAS de este espacio únicamente. */
    keys() {
      const s = store();
      const out = [];
      for (let i = 0; i < s.length; i += 1) {
        const k = s.key(i);
        if (typeof k !== 'string') continue;
        if (prefix) { if (k.startsWith(prefix)) out.push(k.slice(prefix.length)); }
        else if (!isOtherZone(k)) out.push(k);
      }
      return out;
    },
  });
}

/** Comprueba que el espacio TEST realmente escribe en una zona distinta de la real. */
export function verifyIsolation(storage, backing) {
  const reasons = [];
  try {
    if (!TEST_ZONES.includes(storage.namespace)) reasons.push('El almacenamiento no está en el espacio TEST');
    if (storage.physicalKey('oefv-player-id') === 'oefv-player-id') reasons.push('La identidad de TEST apuntaría a la real');
    if (storage.physicalKey('oefv-player-id').startsWith('oefv-')) reasons.push('Las claves de TEST serían visibles para el juego real');
    const q = QUEUE_NAMES[storage.namespace] || QUEUE_NAMES.test;
    const others = ['real', 'dev', 'test'].filter((n) => n !== storage.namespace).map((n) => QUEUE_NAMES[n]);
    if (others.some((o) => o.idb === q.idb || o.fallback === q.fallback || o.lock === q.lock)) reasons.push('La cola de TEST no es independiente');
    const raw = backing === undefined ? defaultBacking() : backing;
    if (!raw) reasons.push('Almacenamiento local no disponible');
    else {
      // Prueba de escritura SOLO en la zona TEST con una clave propia; la clave real equivalente no se toca.
      const probeKey = 'oefv-isolation-probe';
      const realBefore = raw.getItem(probeKey);
      const token = `probe-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      storage.setItem(probeKey, token);
      const okTest = storage.getItem(probeKey) === token;
      const okReal = raw.getItem(probeKey) === realBefore;
      storage.removeItem(probeKey);
      if (!okTest) reasons.push('No se pudo escribir en la zona TEST');
      if (!okReal) reasons.push('La escritura de TEST alcanzó la zona real');
    }
  } catch (e) {
    reasons.push(`Aislamiento no verificable: ${e?.message || e}`);
  }
  return { ok: reasons.length === 0, reasons };
}

/**
 * Decisión final del entorno: { scores, duels, requested, reasons, namespace, isolated }.
 *   - Modo normal: namespace 'real', duels 'instantdb' (sin cambios).
 *   - TEST verificado: namespace 'test', scores 'supabase-test', duels 'disabled' (no hay salas de prueba).
 *   - TEST pedido pero aislamiento no verificable: namespace 'test', scores 'blocked', duels 'disabled'.
 */
export function resolveRuntime({ config = CONFIG, env, backing, testNamespace = 'test' } = {}) {
  const zone = TEST_ZONES.includes(testNamespace) ? testNamespace : 'test';
  const decision = resolveScoreBackend(config, env);
  if (decision.scores !== 'supabase-test') {
    return { ...decision, duels: decision.scores === 'blocked' ? 'disabled' : decision.duels, reasons: [...decision.reasons], namespace: 'real', isolated: false };
  }
  const storage = createAppStorage(zone, backing);
  const iso = verifyIsolation(storage, backing);
  if (!iso.ok) {
    return { ...decision, scores: 'blocked', duels: 'disabled', reasons: [...decision.reasons, ...iso.reasons], namespace: zone, isolated: false };
  }
  return { ...decision, duels: 'disabled', reasons: [...decision.reasons], namespace: zone, isolated: true };
}

// Etapa 3.3: en el Remix DEV, TEST usa su propia zona 'devtest'.
const RUNTIME_TEST_ZONE = IS_DEV_ENV ? 'devtest' : 'test';
export const RUNTIME = Object.freeze((() => {
  try { return resolveRuntime({ testNamespace: RUNTIME_TEST_ZONE }); } catch (e) {
    // Ante un error inesperado: si se había pedido TEST, se bloquea sin tocar lo real.
    const askedTest = CONFIG.SCORE_BACKEND !== 'instantdb' && CONFIG.SCORE_BACKEND !== 'supabase';
    return {
      scores: askedTest || CONFIG.SCORE_BACKEND === 'supabase' ? 'blocked' : 'instantdb', duels: askedTest ? 'disabled' : 'instantdb',
      requested: CONFIG.SCORE_BACKEND, reasons: [`Error al resolver el entorno: ${e?.message || e}`],
      namespace: askedTest ? RUNTIME_TEST_ZONE : 'real', isolated: false,
    };
  }
})());

export const IS_TEST_ENV = TEST_ZONES.includes(RUNTIME.namespace);
// Versión pública conectada a Supabase de producción (almacenamiento 'real', el mismo de siempre).
export const IS_PRODUCTION = RUNTIME.scores === 'supabase';
export const USES_SUPABASE = IS_TEST_ENV || IS_PRODUCTION;
// Prefijo de las claves que Ritmo Sinfónico guarda directamente en localStorage.
export const LOCAL_PREFIX = IS_DEV_ENV ? DEV_PREFIX : 'oefv-';
// En DEV el espacio "normal" es 'dev': nunca se lee ni escribe el espacio real de la copia ESTABLE.
export const ACTIVE_NAMESPACE = RUNTIME.namespace === 'real' && IS_DEV_ENV ? 'dev' : RUNTIME.namespace;
export const appStorage = createAppStorage(ACTIVE_NAMESPACE);
export const QUEUE_STORAGE = QUEUE_NAMES[ACTIVE_NAMESPACE];

/** Barrera DEV: true si este App ID NO debe usarse en esta copia. */
export function isInstantAppIdBlocked(appId) {
  if (!appId || RUNTIME.scores === 'blocked') return true;
  if (!IS_DEV_ENV) return false;
  if (DEV_CONFIG.blockInstantDb) return true;
  return (DEV_CONFIG.forbiddenInstantAppIds || []).includes(appId);
}
