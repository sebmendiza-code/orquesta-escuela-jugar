// sync-queue.js — Cola persistente de resultados con sincronización idempotente.
//
// - Cada resultado recibe UNA sola vez un UUID (resultId) que se guarda en IndexedDB y nunca cambia.
// - Backend 'instantdb' (predeterminado): ese UUID es el id de la entidad en `scores`; reenviarlo hace un
//   "upsert" sobre la misma fila. Un resultado pasa a "synced" recién al leerlo de vuelta (queryOnce).
// - Backend 'supabase-test' (Etapa 3.2, solo TEST): se envía por un transporte inyectado (Edge Function
//   submit-score). El servidor es idempotente por resultId.
// - Cada registro guarda su backend y su identidad. Solo se envía con el MISMO backend (y, en Supabase, la
//   MISMA cuenta) con que se creó: un cambio de backend o de sesión nunca lo manda a otro lado.
//   Los registros viejos sin campo `backend` son de InstantDB.
// - Nunca se borran registros: los rechazos definitivos quedan en 'rejected' y se conservan.

export const SYNC_SCHEMA_VERSION = 1;
export const STATUS = { PENDING: 'pending', SYNCING: 'syncing', SYNCED: 'synced', ERROR: 'error', REJECTED: 'rejected' };
// Tipo del último error: temporal (red/servidor), de autenticación o rechazo definitivo.
export const ERROR_KIND = { TEMPORARY: 'temporary', AUTH: 'auth', REJECTED: 'rejected' };
export const LEGACY_BACKEND = 'instantdb';

// Etapa 3.2b: nombres por espacio (real: 'oefv-offline' / 'oefv-sync-queue-fallback'; TEST: '...-test').
import { appStorage, QUEUE_STORAGE } from './app-storage.js';

const DB_VERSION = 1;
const STORE_RESULTS = 'results';
const STORE_KV = 'kv';
const PROBE_ID = '00000000-0000-4000-8000-000000000000';

export function uuidv4() {
  try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* sigue con el método manual */ }
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function withTimeout(promise, ms, label) {
  let timer = 0;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`${label}: tiempo agotado`)), ms); }),
  ]).finally(() => clearTimeout(timer));
}

/** Backend con el que se creó el registro (los registros anteriores a la Etapa 3.2 son de InstantDB). */
export function recordBackend(record) { return record?.backend || LEGACY_BACKEND; }

// ---------- IndexedDB con respaldo en localStorage ----------
/**
 * Almacén de la cola en el dispositivo. Por defecto usa el espacio activo (real o TEST).
 * `idbFactory: null` fuerza el respaldo alternativo (solo para pruebas); `storage` es un adaptador de app-storage.js.
 */
export function createDeviceStore({ dbName = QUEUE_STORAGE.idb, fallbackKey = QUEUE_STORAGE.fallback, storage = appStorage, idbFactory } = {}) {
let dbPromise = null;
let idbBroken = false;
const getFactory = () => {
  if (idbFactory !== undefined) return idbFactory;
  try { return typeof indexedDB === 'undefined' ? null : indexedDB; } catch (e) { return null; }
};
function openIdb() {
  const factory = getFactory();
  if (idbBroken || !factory) return Promise.reject(new Error('IndexedDB no disponible'));
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = factory.open(dbName, DB_VERSION);
      req.onupgradeneeded = () => {
        const idb = req.result;
        if (!idb.objectStoreNames.contains(STORE_RESULTS)) idb.createObjectStore(STORE_RESULTS, { keyPath: 'resultId' });
        if (!idb.objectStoreNames.contains(STORE_KV)) idb.createObjectStore(STORE_KV, { keyPath: 'key' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('No se pudo abrir IndexedDB'));
      req.onblocked = () => reject(new Error('IndexedDB bloqueada'));
    }).catch((error) => { idbBroken = true; dbPromise = null; throw error; });
  }
  return dbPromise;
}

function idbRequest(storeName, mode, run) {
  return openIdb().then((idb) => new Promise((resolve, reject) => {
    const tx = idb.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;
    const req = run(store);
    if (req) req.onsuccess = () => { result = req.result; };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error || new Error('Error de IndexedDB'));
    tx.onabort = () => reject(tx.error || new Error('Transacción cancelada (¿almacenamiento lleno?)'));
  }));
}

function lsReadAll() {
  try { const list = JSON.parse(storage.getItem(fallbackKey) || '[]'); return Array.isArray(list) ? list : []; } catch (e) { return []; }
}
function lsWriteAll(list) {
  storage.setItem(fallbackKey, JSON.stringify(list)); // puede lanzar si está lleno
}

async function putResult(record) {
  try {
    await idbRequest(STORE_RESULTS, 'readwrite', (store) => store.put(record));
    return true;
  } catch (error) {
    try {
      const list = lsReadAll().filter((r) => r.resultId !== record.resultId);
      list.push(record);
      lsWriteAll(list);
      return true;
    } catch (lsError) {
      console.warn('[sync] No se pudo guardar el resultado en el dispositivo.', error, lsError);
      return false;
    }
  }
}

async function getAllResults() {
  let fromIdb = [];
  try { fromIdb = (await idbRequest(STORE_RESULTS, 'readonly', (store) => store.getAll())) || []; } catch (e) { fromIdb = []; }
  const ids = new Set(fromIdb.map((r) => r.resultId));
  return fromIdb.concat(lsReadAll().filter((r) => !ids.has(r.resultId)));
}

async function kvSetInner(key, value) {
  try { await idbRequest(STORE_KV, 'readwrite', (store) => store.put({ key, value, savedAt: Date.now() })); return true; } catch (e) { return false; }
}
async function kvGetInner(key) {
  try { const row = await idbRequest(STORE_KV, 'readonly', (store) => store.get(key)); return row ? row.value : undefined; } catch (e) { return undefined; }
}
return { put: putResult, all: getAllResults, kvSet: kvSetInner, kvGet: kvGetInner, dbName, fallbackKey, namespace: storage.namespace };
}

// Almacén real del juego (del espacio activo). Las pruebas inyectan uno en memoria para no tocar datos reales.
const DEVICE_STORE = createDeviceStore();

export function kvSet(key, value) { return DEVICE_STORE.kvSet(key, value); }
export function kvGet(key) { return DEVICE_STORE.kvGet(key); }
export const DEVICE_QUEUE_INFO = Object.freeze({ dbName: DEVICE_STORE.dbName, fallbackKey: DEVICE_STORE.fallbackKey, namespace: DEVICE_STORE.namespace });

function cleanDuration(value) {
  // Solo números reales: Number(null) === 0 y Number('') === 0 inventarían una duración de 0 ms.
  if (typeof value !== 'number') return null;
  return Number.isInteger(value) && value >= 0 && value <= 6 * 60 * 60 * 1000 ? value : null;
}
function cleanSession(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value.toLowerCase() : null;
}
function retryDelay(attempts) { return Math.min(10 * 60 * 1000, 5000 * 2 ** Math.min(attempts - 1, 7)); }

// ---------- Cola de sincronización ----------
/**
 * Opciones:
 *   getDb         → cliente de InstantDB (backend 'instantdb').
 *   backend       → 'instantdb' (predeterminado) | 'supabase-test' | 'blocked' (no envía nada).
 *   getTransport  → transporte de Supabase TEST (puede devolver null mientras se carga).
 *   getIdentity   → async: cuenta actual del backend Supabase (auth.uid()) o null.
 *   adoptLegacy   → solo versión pública: los pendientes creados para InstantDB se envían a Supabase con su mismo UUID.
 *                   Si ese resultado ya se importó, el servidor responde 'already_imported' y no lo duplica.
 *   store, lockName, listen, now → solo para pruebas (almacén en memoria, candado y reloj propios).
 */
export function createSyncQueue({
  getDb,
  onChange = () => {},
  backend = LEGACY_BACKEND,
  getTransport = () => null,
  getIdentity = async () => null,
  adoptLegacy = false,
  store = DEVICE_STORE,
  lockName = QUEUE_STORAGE.lock,
  listen = true,
  now = () => Date.now(),
}) {
  let flushing = false;
  let reachable = false;
  let lastProbeAt = 0;
  let retryTimer = 0;
  let disposed = false;
  let pendingIds = new Set();
  let counts = { pending: 0, error: 0, synced: 0, rejected: 0, held: 0 };
  let knownIdentity = null;

  // ¿Este registro se puede enviar con el backend y la cuenta actuales?
  const adoptable = (record) => adoptLegacy && backend !== LEGACY_BACKEND && recordBackend(record) === LEGACY_BACKEND;
  function belongsHere(record, identity) {
    if (adoptable(record)) return !!identity;
    if (recordBackend(record) !== backend) return false;
    if (backend === LEGACY_BACKEND) return true; // InstantDB: el playerId viaja dentro del propio registro
    return !record.identity || (identity && record.identity === identity);
  }

  async function refreshCounts() {
    const all = await store.all();
    counts = { pending: 0, error: 0, synced: 0, rejected: 0, held: 0 };
    pendingIds = new Set();
    all.forEach((r) => {
      if (r.status === STATUS.SYNCED) { counts.synced++; return; }
      pendingIds.add(r.resultId);
      if (r.status === STATUS.REJECTED) counts.rejected++;
      else if (!adoptable(r) && (recordBackend(r) !== backend || (backend !== LEGACY_BACKEND && r.identity && knownIdentity && r.identity !== knownIdentity))) counts.held++;
      else if (r.status === STATUS.ERROR) counts.error++;
      else counts.pending++;
    });
    return all;
  }

  function state() {
    return {
      reachable, flushing, backend,
      pending: counts.pending, error: counts.error, unsynced: counts.pending + counts.error,
      rejected: counts.rejected, held: counts.held, synced: counts.synced,
    };
  }
  function emit(event) { try { onChange(state(), event); } catch (e) { /* la interfaz no debe romper la cola */ } }

  // Al abrir el juego, los registros que quedaron "sincronizando" (app cerrada a mitad) vuelven a pendiente.
  async function recoverInterrupted() {
    const all = await store.all();
    for (const r of all) {
      if (r.status === STATUS.SYNCING) await store.put({ ...r, status: STATUS.PENDING });
    }
    await refreshCounts();
    emit('ready');
  }

  async function currentIdentity() {
    if (backend === LEGACY_BACKEND) return null;
    try { knownIdentity = (await getIdentity()) || null; } catch (e) { knownIdentity = null; }
    return knownIdentity;
  }

  // Comprueba que el SERVIDOR responde (no solo que haya red local).
  async function probe() {
    lastProbeAt = now();
    if (backend === 'blocked') { reachable = false; return false; }
    if (backend !== LEGACY_BACKEND) {
      const transport = getTransport();
      if (!transport) { reachable = false; return false; }
      try { reachable = (await withTimeout(Promise.resolve(transport.probe()), 10000, 'probe')) === true; } catch (e) { reachable = false; }
      return reachable;
    }
    const db = getDb();
    if (!db || typeof db.queryOnce !== 'function') { reachable = false; return false; }
    try {
      await withTimeout(db.queryOnce({ scores: { $: { where: { id: PROBE_ID } } } }), 8000, 'probe');
      reachable = true;
    } catch (e) {
      reachable = false;
    }
    return reachable;
  }

  async function enqueue({ playerId, game, score, name, avatar, durationMs = null, sessionId = null, clientVersion = null }) {
    const identity = backend === LEGACY_BACKEND ? playerId : (knownIdentity || (await currentIdentity()));
    const record = {
      resultId: uuidv4(),
      playerId,
      game,
      score: Math.max(0, Math.round(Number(score) || 0)),
      name,
      avatar: Number(avatar) || 0,
      finishedAt: now(),
      status: STATUS.PENDING,
      attempts: 0,
      nextAttemptAt: 0,
      lastError: null,
      schemaVersion: SYNC_SCHEMA_VERSION,
      // Etapa 3.2: destino e identidad fijados al crear el registro; duración y sesión opcionales (offline = null).
      backend,
      identity: identity || null,
      durationMs: cleanDuration(durationMs),
      sessionId: cleanSession(sessionId),
      // Ritmo Sinfónico: obra y dificultad viajan con el registro, lo envíe la página que lo envíe.
      ...(clientVersion ? { clientVersion: String(clientVersion).slice(0, 40) } : {}),
    };
    const saved = await store.put(record);
    if (saved) { pendingIds.add(record.resultId); counts.pending++; }
    emit(saved ? 'queued' : 'queue-failed');
    if (saved) flush();
    return { saved, record };
  }

  async function markError(record, kind, error) {
    const attempts = (record.attempts || 0) + 1;
    await store.put({ ...record, status: STATUS.ERROR, attempts, nextAttemptAt: now() + retryDelay(attempts), errorKind: kind, lastError: String(error?.message || error) });
  }

  async function sendOneInstant(db, record) {
    await store.put({ ...record, status: STATUS.SYNCING });
    const payload = { name: record.name, game: record.game, score: record.score, timestamp: record.finishedAt, avatar: record.avatar, playerId: record.playerId, schemaVersion: record.schemaVersion };
    try {
      // Upsert sobre el mismo UUID: reenvíos repetidos no crean filas nuevas en el servidor.
      // Si el servidor rechaza el reenvío (p. ej. permisos que bloquean "update" de una fila ya creada),
      // igual se verifica abajo si el resultado ya estaba guardado.
      let transactError = null;
      try {
        await withTimeout(Promise.resolve(db.transact(db.tx.scores[record.resultId].update(payload))), 15000, 'transact');
      } catch (error) { transactError = error; }
      if (transactError && !(await probe())) throw transactError;
      // Confirmación real: se vuelve a leer desde el servidor.
      const res = await withTimeout(db.queryOnce({ scores: { $: { where: { id: record.resultId } } } }), 10000, 'confirm');
      const row = res?.data?.scores?.[0];
      const exactMatch = row
        && row.id === record.resultId
        && row.game === record.game
        && Number(row.score) === record.score
        && row.name === record.name
        && Number(row.avatar) === record.avatar
        && row.playerId === record.playerId
        && Number(row.timestamp) === record.finishedAt
        && Number(row.schemaVersion) === record.schemaVersion;
      if (!exactMatch) throw new Error('El servidor no confirmó exactamente este resultado');
      await store.put({ ...record, status: STATUS.SYNCED, syncedAt: now(), lastError: null });
      return true;
    } catch (error) {
      await markError(record, ERROR_KIND.TEMPORARY, error);
      return false;
    }
  }

  async function sendOneTransport(transport, record, identity) {
    if (!identity) { await markError(record, ERROR_KIND.AUTH, 'Sin cuenta de Supabase'); return false; }
    if (adoptable(record)) record = { ...record, backend, identity, adoptedFrom: LEGACY_BACKEND };
    if (record.identity && record.identity !== identity) return false; // nunca a otra cuenta (defensa extra)
    const bound = record.identity ? record : { ...record, identity }; // primera vez: se fija la cuenta
    await store.put({ ...bound, status: STATUS.SYNCING });
    let res;
    try { res = await transport.send(bound); } catch (e) { res = { outcome: 'retry', status: 'network_error', detail: String(e?.message || e) }; }
    const outcome = res?.outcome;
    if (outcome === 'synced') {
      await store.put({
        ...bound, status: STATUS.SYNCED, syncedAt: now(), lastError: null, errorKind: null,
        serverStatus: res.status || null, reviewStatus: res.detail?.review_status || null,
        reviewReasons: Array.isArray(res.detail?.reasons) ? res.detail.reasons : null,
      });
      return true;
    }
    if (outcome === 'rejected') {
      // Rechazo definitivo: se conserva el registro completo y no se reintenta.
      await store.put({ ...bound, status: STATUS.REJECTED, attempts: (bound.attempts || 0) + 1, errorKind: ERROR_KIND.REJECTED, rejectedAt: now(), lastError: String(res.status || 'rejected'), rejectDetail: res.detail ?? null });
      return false;
    }
    await markError(bound, outcome === 'auth' ? ERROR_KIND.AUTH : ERROR_KIND.TEMPORARY, res?.status || 'retry');
    return false;
  }

  async function flushInner() {
    if (backend === 'blocked') { reachable = false; return; }
    const db = backend === LEGACY_BACKEND ? getDb() : null;
    const transport = backend === LEGACY_BACKEND ? null : getTransport();
    if (backend === LEGACY_BACKEND ? !db : !transport) { reachable = false; return; }
    if (!(await probe())) return;
    const identity = await currentIdentity();
    const all = await store.all();
    const t = now();
    const due = all.filter((r) => (r.status === STATUS.PENDING || r.status === STATUS.ERROR) && (r.nextAttemptAt || 0) <= t && belongsHere(r, identity))
      .sort((a, b) => a.finishedAt - b.finishedAt);
    if (!due.length) return;
    emit('sync-start');
    let ok = 0;
    for (const record of due) {
      const sent = backend === LEGACY_BACKEND ? await sendOneInstant(db, record) : await sendOneTransport(transport, record, identity);
      if (sent) ok++;
      else if (!(await probe())) break; // el servidor dejó de responder: se reintenta luego
    }
    await refreshCounts();
    emit(ok && !counts.pending && !counts.error ? 'sync-done' : 'sync-partial');
  }

  // Un solo envío a la vez (también entre pestañas cuando el navegador ofrece Web Locks).
  async function flush() {
    if (flushing || disposed) return;
    flushing = true;
    emit('state');
    try {
      if (typeof navigator !== 'undefined' && navigator.locks?.request) await navigator.locks.request(lockName, { ifAvailable: true }, async (lock) => { if (lock) await flushInner(); });
      else await flushInner();
    } catch (e) {
      console.warn('[sync] Error inesperado al sincronizar; los resultados siguen guardados.', e);
    } finally {
      flushing = false;
      await refreshCounts().catch(() => {});
      emit('state');
      scheduleRetry();
    }
  }

  function scheduleRetry() {
    clearTimeout(retryTimer);
    if (disposed) return;
    const wait = counts.pending + counts.error > 0 ? 15000 : 60000;
    retryTimer = setTimeout(() => { flush(); }, wait);
  }

  async function checkNow() {
    const was = reachable;
    await probe();
    if (reachable !== was) emit(reachable ? 'online' : 'offline');
    if (reachable) await flush(); else emit('state');
  }

  if (listen) {
    window.addEventListener('online', () => { setTimeout(checkNow, 800); });
    window.addEventListener('offline', () => { reachable = false; emit('offline'); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkNow(); });
  }

  const ready = recoverInterrupted().then(() => scheduleRetry()).catch(() => {});

  return {
    enqueue, flush, checkNow, state, ready,
    isUnconfirmed: (id) => pendingIds.has(id),
    find: async (id) => (await store.all()).find((r) => r.resultId === id) || null,
    lastProbeAt: () => lastProbeAt,
    // Solo para pruebas: detiene los temporizadores. No borra nada.
    dispose: () => { disposed = true; clearTimeout(retryTimer); },
  };
}
