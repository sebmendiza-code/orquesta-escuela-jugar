// supabase-sync-transport.js — Transporte de la cola offline hacia la Edge Function submit-score.
// Etapa 3.2: EXCLUSIVO de Supabase TEST (usa supabase-test-client.js, que se niega a funcionar si el
// selector no está en 'supabase-test'). main.js solo lo carga en ese modo; con la configuración
// predeterminada nunca se importa.
//
// Contrato para sync-queue.js:
//   probe()            → true si la función responde con una sesión válida
//   identity()         → auth.uid() de la cuenta TEST de este dispositivo, o null (no crea cuentas)
//   startSession(game) → sessionId del servidor o null (sin conexión: la partida se juega igual)
//   send(record)       → { outcome, status, detail }
//     'synced'   : 200 (stored, duplicate, already_imported). detail.review_status puede ser ok/unverified/flagged
//     'auth'     : 401/403 → sesión o permisos; conservar y reintentar con espera
//     'retry'    : red, 429 o 5xx → conservar y reintentar con espera
//     'rejected' : 400/409/413/422 → conservar el registro (nunca borrar) y dejar de reintentar
import { getSupabaseTestClient, ensureTestSession, getTestIdentity } from './supabase-test-client.js';
import { RUNTIME } from './app-storage.js';
import { REGLA_AGITATO, reglaAgitatoCoincide, caprichoPuedeCompetir } from './ritmo2/sinfonico/niveles.js';
import * as SCORE_CONFIG from './supabase_config.js';

const FUNCTION_NAME = 'submit-score';

export function classifyHttp(httpStatus) {
  if (httpStatus === 200) return 'synced';
  if (httpStatus === 401 || httpStatus === 403) return 'auth';
  if (httpStatus === 400 || httpStatus === 409 || httpStatus === 413 || httpStatus === 422) return 'rejected';
  return 'retry';
}

export function createSupabaseTransport({
  clientVersion = '',
  getClient = getSupabaseTestClient,
  ensureSession = ensureTestSession,
  getIdentity = getTestIdentity,
} = {}) {
  async function invoke(body) {
    await ensureSession();
    const client = await getClient();
    const { data, error } = await client.functions.invoke(FUNCTION_NAME, { body });
    if (!error) return { httpStatus: 200, data: data || {} };
    const response = error.context;
    if (response && typeof response.status === 'number') {
      let payload = {};
      try { payload = await response.json(); } catch (e) { payload = {}; }
      return { httpStatus: response.status, data: payload };
    }
    return { httpStatus: 0, data: { status: 'network_error', detail: String(error.message || error) } };
  }

  async function probe() {
    try { return (await invoke({ action: 'ping' })).httpStatus === 200; } catch (e) { return false; }
  }

  async function identity() {
    try { return await getIdentity(); } catch (e) { return null; }
  }

  async function startSession(game) {
    try {
      const { httpStatus, data } = await invoke({ action: 'start', game });
      return httpStatus === 200 && typeof data.session_id === 'string' ? data.session_id : null;
    } catch (e) { return null; }
  }

  // Ritmo Sinfónico: cada versión de puntuación espera en la cola hasta que el servidor tenga sus reglas. Sin ellas, la
  // partida se guardaría con reglas equivocadas. rs2 = 08_ritmo_sinfonico.sql · rs3 = 10_ritmo_sinfonico_v3.sql.
  // En rs3 también debe figurar la obra: capricho-5 llega con 11_capricho_virtuoso.sql.
  const SINFONICO_RULES = { rs2: 'ritmo_sinfonico_rules', rs3: 'ritmo_sinfonico_v3_rules' };
  const sinfonicoReady = new Set();
  // Del Capricho también se compara la cantidad de fichas: con una versión anterior del SQL 11, la partida espera.
  async function sinfonicoInstalled(version, work, level, notes) {
    const rock = work === REGLA_AGITATO.work;
    if (rock && (!caprichoPuedeCompetir(RUNTIME, SCORE_CONFIG.SUPABASE_CAPRICHO_ROCK_PRODUCTION_READY) || version !== 'rs3' || level !== REGLA_AGITATO.level || Number(notes) !== REGLA_AGITATO.notes)) return false;
    const needsWork = version === 'rs3' && (work === 'capricho-5' || rock), key = needsWork ? `${version}|${work}|${level}|${notes}` : version;
    if (sinfonicoReady.has(key)) return true;
    if (!SINFONICO_RULES[version]) return false;
    const client = await getClient();
    const { data, error } = await client.rpc(SINFONICO_RULES[version]);
    if (error || (rock && !reglaAgitatoCoincide(data)) || (!rock && needsWork && !data?.some((x) => x.work === work && x.notes === Number(notes)))) return false;
    sinfonicoReady.add(key);
    return true;
  }

  async function send(record) {
    try {
      const [, version, work, level, notes] = /^(rs\d)\|([^|]*)(?:\|([^|]*)\|(\d+))?/.exec(record.clientVersion || '') || [];
      if (version && !(await sinfonicoInstalled(version, work, level, notes))) return { outcome: 'retry', status: 'ritmo_sinfonico_no_disponible' };
      const { httpStatus, data } = await invoke({
        action: 'submit',
        resultId: record.resultId,
        game: record.game,
        score: record.score,
        finishedAt: record.finishedAt ?? null,
        durationMs: Number.isInteger(record.durationMs) ? record.durationMs : null,
        sessionId: record.sessionId ?? null,
        clientVersion: record.clientVersion || clientVersion,
      });
      return { outcome: classifyHttp(httpStatus), status: data.status || String(httpStatus), detail: data };
    } catch (e) {
      return { outcome: 'retry', status: 'network_error', detail: String(e?.message || e) };
    }
  }

  return { probe, identity, startSession, send };
}
