// RITMO SINFÓNICO · envío de puntajes (solo Supabase TEST).
// Usa la misma cola persistente que el resto del juego: cada partida terminada recibe un UUID único, se guarda en el
// celular y se envía por submit-score. Si queda pendiente, la completa esta página o el menú principal.
// Fuera del modo TEST no hace nada: el juego funciona igual y el récord queda local.
import { RUNTIME, appStorage } from '../../app-storage.js';
import { createSyncQueue, STATUS } from '../../sync-queue.js';
import { VERSION, caprichoPuedeCompetir } from './niveles.js';
import * as SCORE_CONFIG from '../../supabase_config.js';

const ACTIVO = RUNTIME.scores === 'supabase-test' || RUNTIME.scores === 'supabase';
const JUEGO = 'ritmo'; // identificador competitivo
const SESION_MAX_MS = 10000; // una sesión que tarda más no representa el inicio real de la partida

let transporte = null, cargando = false, ultimo = null;
const leer = (clave) => { try { return appStorage.getItem(clave); } catch (e) { return null; } };

const cola = ACTIVO ? createSyncQueue({
  getDb: () => null,
  backend: RUNTIME.scores,
  getTransport: () => transporte,
  getIdentity: async () => (transporte ? transporte.identity() : null),
  onChange: () => { informar().catch(() => {}); },
}) : null;

function conectar() {
  if (!ACTIVO || transporte || cargando) return;
  cargando = true;
  import('../../supabase-sync-transport.js')
    .then((m) => { transporte = m.createSupabaseTransport({ clientVersion: 'ritmo-sinfonico' }); cola.checkNow(); })
    .catch(() => { /* sin conexión: se reintenta al volver la red o en la próxima partida */ })
    .finally(() => { cargando = false; });
}
conectar();
window.addEventListener('online', conectar);

/** Llamar al empezar la cuenta regresiva. Abre la sesión del servidor sin demorar la partida. */
export function empezar() {
  const partida = { inicio: Date.now(), sesion: null };
  if (!ACTIVO) return partida;
  conectar();
  if (transporte) {
    transporte.startSession(JUEGO).then((id) => {
      const ahora = Date.now();
      // La duración se cuenta desde que la sesión existe: nunca supera a la que mide el servidor.
      if (id && ahora - partida.inicio < SESION_MAX_MS) { partida.sesion = id; partida.inicio = ahora; }
    }).catch(() => {});
  }
  return partida;
}

/** Llamar una sola vez, al terminar la obra. `mostrar` recibe el estado del envío para la pantalla de resultados. */
export function enviar({ partida, obra, nivel, notas, perfectos, buenos, puntos }, mostrar) {
  ultimo = null;
  mostrar('');
  if (!ACTIVO || puntos <= 0 || (obra === 'capricho-rock' && !caprichoPuedeCompetir(RUNTIME, SCORE_CONFIG.SUPABASE_CAPRICHO_ROCK_PRODUCTION_READY))) return;
  let avatar = 0;
  try { avatar = Number(JSON.parse(leer('oefv-profile') || '{}').avatar) || 0; } catch (e) { avatar = 0; }
  const mio = { id: null, mostrar };
  ultimo = mio;
  mostrar('Guardando el puntaje…');
  cola.enqueue({
    playerId: leer('oefv-player-id'), game: JUEGO, score: puntos, name: leer('oefv-name') || 'Músico', avatar,
    durationMs: Math.max(0, Date.now() - partida.inicio), sessionId: partida.sesion,
    // El servidor recalcula con estos datos si el puntaje es posible. Máximo 40 caracteres (submit-score corta ahí).
    clientVersion: `${VERSION.marca}|${obra}|${nivel}|${notas}|${perfectos}|${buenos}`,
  }).then(({ saved, record }) => {
    if (!saved) { if (ultimo === mio) mostrar('No se pudo guardar el puntaje para el ranking (almacenamiento lleno o bloqueado).'); return; }
    mio.id = record.resultId;
    informar().catch(() => {});
  }).catch(() => { if (ultimo === mio) mostrar('No se pudo guardar el puntaje para el ranking.'); });
}
export function olvidar() { ultimo = null; }

async function informar() {
  const mio = ultimo;
  if (!mio?.id) return;
  const r = await cola.find(mio.id);
  if (!r || ultimo !== mio) return;
  const estado = cola.state();
  mio.mostrar(r.status === STATUS.SYNCED
    ? (r.reviewStatus === 'flagged' ? `Puntaje enviado. Quedó en revisión y todavía no suma${r.reviewReasons?.length ? ` (${r.reviewReasons.join(', ')})` : ''}.` : 'Puntaje enviado al ranking.')
    : r.status === STATUS.REJECTED ? 'El servidor no aceptó este puntaje. Queda guardado en este celular.'
      : estado.flushing || r.status === STATUS.SYNCING ? 'Enviando al ranking…'
        : 'Guardado en este celular. Se enviará al recuperar la conexión.');
}
