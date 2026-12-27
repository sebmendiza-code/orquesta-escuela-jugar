// supabase-test-client.js — Etapa 3.2: cliente de Supabase EXCLUSIVO del proyecto Orquesta-Escuela-TEST.
//
// - Usa SUPABASE_TEST_URL / SUPABASE_TEST_PUBLISHABLE_KEY, nunca SUPABASE_URL (producción).
// - Se niega a crearse si resolveScoreBackend() no devuelve 'supabase-test' (doble candado).
// - Guarda su sesión con una clave propia ('oefv-supabase-test-auth'), separada de cualquier otra sesión.
// - Importarlo no abre conexión: el SDK se carga recién al primer uso.
//
// Versión pública: el mismo cliente apunta a producción solo si el selector devolvió 'supabase' (score-backend.js ya
// comprobó proyecto, clave y host). Nunca hay dos proyectos a la vez.
import { SUPABASE_TEST_URL, SUPABASE_TEST_PUBLISHABLE_KEY, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './supabase_config.js';
import { RUNTIME, appStorage, IS_PRODUCTION } from './app-storage.js';
import { DEV_CONFIG } from './dev-config.js';

// Etapa 3.2b: la sesión se guarda mediante el adaptador de la zona TEST (clave física 'oefvtest:oefv-supabase-test-auth'),
// así el respaldo de progreso y el borrado de perfil del juego real nunca la ven.
export const TEST_AUTH_STORAGE_KEY = 'oefv-supabase-test-auth';
// En producción la sesión NO empieza con 'oefv-': así no entra en el respaldo de progreso.
export const PRODUCTION_AUTH_STORAGE_KEY = 'sb-oefv-auth';
let clientPromise = null;

function assertTestModeAllowed() {
  const decision = RUNTIME;
  if (IS_PRODUCTION && appStorage.namespace === 'real') return;
  // Etapa 3.3: el Remix DEV usa la zona 'devtest'; la ESTABLE usaría 'test'. Nunca 'real' ni 'dev'.
  const zoneOk = (decision.namespace === 'test' || decision.namespace === 'devtest') && appStorage.namespace === decision.namespace;
  if (decision.scores !== 'supabase-test' || !zoneOk || decision.isolated !== true
      || !DEV_CONFIG?.supabaseTest?.expectedRef
      || SUPABASE_TEST_URL.replace(/\/$/, '') !== `https://${DEV_CONFIG.supabaseTest.expectedRef}.supabase.co`) {
    const error = new Error(`Modo Supabase TEST no habilitado: ${decision.reasons.join('; ') || decision.scores}`);
    error.code = 'SUPABASE_TEST_DISABLED';
    throw error;
  }
}

export async function getSupabaseTestClient() {
  if (!clientPromise) {
    clientPromise = (async () => {
      assertTestModeAllowed();
      const mod = await import('@supabase/supabase-js');
      const createClient = Reflect.get(mod, 'createClient');
      if (typeof createClient !== 'function') throw new Error('El SDK de Supabase no exportó createClient.');
      const [url, key] = IS_PRODUCTION ? [SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY] : [SUPABASE_TEST_URL, SUPABASE_TEST_PUBLISHABLE_KEY];
      return createClient(url, key, {
        auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, storageKey: IS_PRODUCTION ? PRODUCTION_AUTH_STORAGE_KEY : TEST_AUTH_STORAGE_KEY,
          storage: {
            getItem: (k) => appStorage.getItem(k),
            setItem: (k, v) => appStorage.setItem(k, v),
            removeItem: (k) => appStorage.removeItem(k),
          } },
      });
    })().catch((error) => { clientPromise = null; throw error; });
  }
  return clientPromise;
}

/** Id de la cuenta TEST ya existente en este dispositivo, sin crear ninguna (funciona sin conexión). */
export async function getTestIdentity() {
  const client = await getSupabaseTestClient();
  const { data } = await client.auth.getSession();
  return data?.session?.user?.id || null;
}

/** Recupera la sesión TEST o crea una anónima (solo con conexión). */
export async function ensureTestSession() {
  const client = await getSupabaseTestClient();
  const { data: existing, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  if (existing?.session?.user?.id) return existing.session;
  const { data, error } = await client.auth.signInAnonymously();
  if (error) throw error;
  if (!data?.session?.user?.id) throw new Error('Supabase TEST no devolvió una sesión anónima válida.');
  return data.session;
}
