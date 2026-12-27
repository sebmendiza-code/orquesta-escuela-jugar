// score-backend.js — Etapa 3.1: decide qué backend usan las PUNTUACIONES. Los duelos usan siempre InstantDB.
//
// Módulo puro: no abre conexiones, no importa el SDK de Supabase, no escribe en localStorage ni en ninguna base.
// Etapa 3.2: main.js lo usa para elegir el backend de la cola. Con la configuración predeterminada devuelve
// 'instantdb' y el juego funciona exactamente igual.
//
// Regla de seguridad: 'supabase-test' solo se activa si se cumplen TODOS los requisitos. Si falla cualquiera,
// el resultado es InstantDB (mientras no haya empezado una migración de datos) y se informa el motivo.
import * as CONFIG from './supabase_config.js';
import { DEV_CONFIG } from './dev-config.js';

export const SCORE_BACKENDS = Object.freeze(['instantdb', 'supabase-test', 'supabase']);
export const DUEL_BACKEND = 'instantdb'; // salas 'music-quiz': independientes del backend de puntuaciones

function validTestUrl(value) {
  try {
    const u = new URL(String(value || ''));
    return u.protocol === 'https:' && /^[a-z0-9]{20}\.supabase\.co$/.test(u.hostname) && (u.pathname === '/' || u.pathname === '');
  } catch (e) { return false; }
}
const trimUrl = (value) => String(value || '').trim().replace(/\/+$/, '');

function currentEnv() {
  let hostname = '';
  let pathname = '';
  let protocol = '';
  let standalone = false;
  let inFrame = false;
  try { hostname = location.hostname; pathname = location.pathname; protocol = location.protocol; } catch (e) { /* sin location */ }
  try { standalone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches; } catch (e) { /* sin matchMedia */ }
  try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  // Etapa 3.3: candado del Remix DEV (dev-config.js solo existe en DEV; la ESTABLE nunca lo cumple).
  const st = DEV_CONFIG?.isDev === true ? DEV_CONFIG.supabaseTest : null;
  const devRemix = st && st.allowInDevRemix === true
    ? { projectId: DEV_CONFIG.rosebudProjectId, expectedRef: st.expectedRef, forbiddenRefs: [...(st.forbiddenRefs || [])] }
    : null;
  return { hostname, pathname, protocol, standalone, inFrame, devRemix };
}

function supabaseRef(value) {
  try { return new URL(String(value || '')).hostname.split('.')[0] || ''; } catch (e) { return ''; }
}

/**
 * Devuelve { scores, duels, requested, reasons }.
 *   scores: 'instantdb' | 'supabase-test' | 'blocked' ('blocked' solo si SCORE_MIGRATION_STARTED y la config es inválida:
 *           los resultados siguen en la cola local y no se envían a ningún lado).
 * `config` y `env` se pueden inyectar para las pruebas; por defecto usan supabase_config.js y el navegador.
 */
export function resolveScoreBackend(config = CONFIG, env = currentEnv()) {
  const requested = config.SCORE_BACKEND;
  const reasons = [];
  const fallback = () => ({
    scores: config.SCORE_MIGRATION_STARTED === true ? 'blocked' : 'instantdb',
    duels: DUEL_BACKEND,
    requested,
    reasons,
  });

  if (!SCORE_BACKENDS.includes(requested)) { reasons.push('SCORE_BACKEND inválido'); return fallback(); }
  if (requested === 'instantdb') return { scores: 'instantdb', duels: DUEL_BACKEND, requested, reasons };

  // Versión pública. Si falla un requisito, los puntajes quedan guardados en el dispositivo y no se envían a ningún lado.
  if (requested === 'supabase') {
    if (DEV_CONFIG?.isDev === true) reasons.push('Copia de desarrollo: producción prohibida');
    if (config.SUPABASE_PRODUCTION_ENABLED !== true) reasons.push('Producción no habilitada');
    if (!validTestUrl(config.SUPABASE_URL) || !config.SUPABASE_PRODUCTION_REF || supabaseRef(config.SUPABASE_URL) !== config.SUPABASE_PRODUCTION_REF) reasons.push('SUPABASE_URL no es la de producción');
    if (!/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(String(config.SUPABASE_PUBLISHABLE_KEY || ''))) reasons.push('Clave publishable inválida');
    if (env.hostname !== 'sebmendiza-code.github.io' || !(config.SUPABASE_PRODUCTION_HOSTS || []).includes(env.hostname)) reasons.push('Host de producción no autorizado');
    if (env.protocol !== 'https:') reasons.push('Producción requiere HTTPS');
    const p = String(env.pathname || '');
    if (p !== '/orquesta-escuela-jugar' && !p.startsWith('/orquesta-escuela-jugar/')) reasons.push('Ruta de producción no autorizada');
    if (config.SUPABASE_PRODUCTION_REF !== 'ndceifdvswkazilubiph') reasons.push('Proyecto de producción no autorizado');
    return { scores: reasons.length ? 'blocked' : 'supabase', duels: DUEL_BACKEND, requested, reasons };
  }

  // requested === 'supabase-test'
  if (config.SUPABASE_DEV_TEST_ENABLED !== true) reasons.push('SUPABASE_DEV_TEST_ENABLED no es true');
  if (config.SUPABASE_TEST_PROJECT_VERIFIED !== true) reasons.push('Proyecto TEST no verificado');
  if (!validTestUrl(config.SUPABASE_TEST_URL)) reasons.push('SUPABASE_TEST_URL vacía o inválida');
  if (trimUrl(config.SUPABASE_TEST_URL) && trimUrl(config.SUPABASE_TEST_URL) === trimUrl(config.SUPABASE_URL)) {
    reasons.push('SUPABASE_TEST_URL es igual a SUPABASE_URL (posible producción)');
  }
  const key = String(config.SUPABASE_TEST_PUBLISHABLE_KEY || '');
  if (/service_role|sb_secret_/i.test(key)) reasons.push('Clave secreta detectada: nunca en el frontend');
  else if (!/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(key)) reasons.push('SUPABASE_TEST_PUBLISHABLE_KEY vacía o inválida');
  if (key && key === config.SUPABASE_PUBLISHABLE_KEY) reasons.push('La clave TEST es igual a la clave principal');

  // Bloqueo de la versión pública: solo hosts de desarrollo listados explícitamente y nunca la app instalada.
  const hosts = Array.isArray(config.SUPABASE_TEST_ALLOWED_HOSTS) ? config.SUPABASE_TEST_ALLOWED_HOSTS : [];
  if (!env.hostname || !hosts.includes(env.hostname)) reasons.push(`Host no autorizado para TEST (${env.hostname || 'desconocido'})`);
  if (env.standalone) reasons.push('App instalada (PWA/TWA): el modo TEST está prohibido');
  // Origen compartido: también se exige la ruta propia del proyecto y el marco de la vista previa.
  const prefixes = (Array.isArray(config.SUPABASE_TEST_ALLOWED_PATH_PREFIXES) ? config.SUPABASE_TEST_ALLOWED_PATH_PREFIXES : [])
    .filter((p) => typeof p === 'string' && p.length > 1 && p.startsWith('/'));
  const devRemix = env.devRemix && typeof env.devRemix === 'object' ? env.devRemix : null;
  if (devRemix) {
    // Remix DEV: exige EXACTAMENTE el proyecto TEST y prohíbe producción por ref (además de lo anterior).
    const ref = supabaseRef(config.SUPABASE_TEST_URL);
    if (!devRemix.expectedRef || ref !== devRemix.expectedRef) reasons.push(`El proyecto TEST no es el esperado (${ref || 'vacío'})`);
    if ((devRemix.forbiddenRefs || []).includes(ref)) reasons.push('Proyecto prohibido (producción)');
    if (!/^[0-9a-f-]{36}$/.test(String(devRemix.projectId || ''))) reasons.push('Remix DEV sin identificador');
    // Etapa 3.3b: el host debe ser exactamente el subdominio de ESTE Remix (la ESTABLE tiene otro ID).
    else if (env.hostname !== `${devRemix.projectId}.rosebud.run`) reasons.push(`El host no corresponde a este Remix DEV (${env.hostname || 'desconocido'})`);
  } else if (!prefixes.some((p) => String(env.pathname || '').startsWith(p))) {
    reasons.push(`Ruta no autorizada para TEST (${env.pathname || 'desconocida'})`);
  }
  if (env.inFrame !== true) reasons.push('Fuera del marco de la vista previa');

  if (reasons.length) return fallback();
  return { scores: 'supabase-test', duels: DUEL_BACKEND, requested, reasons };
}
