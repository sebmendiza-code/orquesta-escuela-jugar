// supabase-test-features.js — Etapa 3.3 · Funciones de Supabase TEST para el juego (solo Remix DEV).
//
// - Ranking: lee las funciones públicas ya instaladas (ranking_game / ranking_me). Incluyen las 1667
//   partidas históricas importadas + las nuevas 'ok'/'unverified'. Nunca escribe puntajes.
// - Perfil: actualiza SOLO name/avatar del propio jugador (RLS players_update_own + grant update(name, avatar)).
// - Vínculo con el perfil histórico: request_legacy_claim deja un pedido PENDIENTE; nunca se aprueba solo.
// - Todo pasa por supabase-test-client.js, que se niega a funcionar fuera del modo TEST verificado.
import { getSupabaseTestClient, ensureTestSession } from './supabase-test-client.js';
import { RANKED_KEYS, SINFONICO_KEY } from './leaderboard.js';

export const RANKING_PAGE_SIZE = 500;   // máximo que aceptan las funciones del servidor
export const RANKING_MAX_PAGES = 8;     // hasta 4000 jugadores por minijuego
const MAX_LOCAL_AVATAR = 6;             // el juego dibuja avatares 0..6
const MAX_SERVER_AVATAR = 7;            // restricción players_avatar_range_chk (0..7)

/** Convierte filas de ranking_game en filas del formato que ya usa leaderboard.js (función pura). */
export function rowsFromRanking(game, list, myKey, localPlayerId) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((r) => r && typeof r.player_key === 'string' && r.player_key && typeof r.name === 'string' && Number.isSafeInteger(Number(r.best)) && Number(r.best) >= 0)
    .map((r) => ({
      id: `sb:${game}:${r.player_key}`,
      name: r.name.trim().slice(0, 16) || 'Músico',
      game,
      score: Number(r.best),
      avatar: Math.max(0, Math.min(MAX_LOCAL_AVATAR, Math.trunc(Number(r.avatar) || 0))),
      timestamp: 0,
      // La fila propia se reconoce por player_key (de ranking_me) y se asocia al jugador local.
      playerId: myKey && localPlayerId && r.player_key === myKey ? localPlayerId : `sb:${r.player_key}`,
    }));
}

/** Perfil válido para public.players (nombre 1..16, avatar 0..7) o null. */
export function cleanProfile({ name, avatar } = {}) {
  const n = String(name ?? '').trim().slice(0, 16);
  if (!n) return null;
  return { name: n, avatar: Math.max(0, Math.min(MAX_SERVER_AVATAR, Math.trunc(Number(avatar) || 0))) };
}

// Sin el SQL 10, el ranking Sinfónico todavía devuelve marcas v2, que no deben sumar en General.
let sinfonicoV3Installed = false;
async function hasSinfonicoV3(client) {
  if (sinfonicoV3Installed) return true;
  const { error } = await client.rpc('ritmo_sinfonico_v3_rules');
  if (error?.code === 'PGRST202') return false;
  if (error) throw new Error(`ritmo_sinfonico_v3_rules: ${error.message || error.code || 'error'}`);
  sinfonicoV3Installed = true;
  return true;
}

/** Lee el ranking completo de Ritmo clásico, Rosco, Escape de Salieri y Ritmo Sinfónico v3 (+ mi posición si hay sesión). */
export async function fetchRankingRows({ localPlayerId, getClient = getSupabaseTestClient } = {}) {
  const client = await getClient();
  let me = null;
  try {
    const { data: s } = await client.auth.getSession();
    if (s?.session) {
      const r = await client.rpc('ranking_me');
      if (!r.error && Array.isArray(r.data)) me = r.data[0] || null;
    }
  } catch (e) { me = null; }
  const rows = [];
  const totals = {};
  const games = await hasSinfonicoV3(client) ? [...RANKED_KEYS, SINFONICO_KEY] : RANKED_KEYS;
  for (const game of games) {
    for (let page = 0; page < RANKING_MAX_PAGES; page += 1) {
      const range = { p_limit: RANKING_PAGE_SIZE, p_offset: page * RANKING_PAGE_SIZE };
      const { data, error } = game === SINFONICO_KEY
        ? await client.rpc('ritmo_sinfonico_ranking', range)
        : await client.rpc('ranking_game', { p_game: game, ...range });
      if (error) throw new Error(`ranking (${game}): ${error.message || error.code || 'error'}`);
      const list = Array.isArray(data) ? data : [];
      rows.push(...rowsFromRanking(game, list, me?.player_key || null, localPlayerId));
      if (list[0]?.total_players != null) totals[game] = Number(list[0].total_players);
      if (list.length < RANKING_PAGE_SIZE) break;
    }
  }
  return { rows, me, totals };
}

/** Ranking general del servidor (para verificar que coincide con el calculado en el juego). */
export async function fetchGeneralTop(limit = 10, { getClient = getSupabaseTestClient } = {}) {
  const client = await getClient();
  const { data, error } = await client.rpc('ranking_general', { p_limit: limit, p_offset: 0 });
  if (error) throw new Error(`ranking_general: ${error.message || error.code}`);
  return Array.isArray(data) ? data : [];
}

/**
 * Ranking especial de un evento (07_evento_verano.sql). El servidor suma las mejores marcas del evento, desempata y
 * ordena; acá solo se lee. Devuelve null si el evento no existe o todavía no tiene fechas.
 */
export async function fetchEvent(eventId, { getClient = getSupabaseTestClient } = {}) {
  const client = await getClient();
  const call = async (fn, args) => {
    const { data, error } = await client.rpc(fn, args);
    if (error) throw new Error(`${fn}: ${error.message || error.code || 'error'}`);
    return Array.isArray(data) ? data : [];
  };
  const [info] = await call('event_info', { p_event: eventId });
  if (!info || info.status === 'sin_fechas') return null;
  const marks = (r) => ({ ritmo: Number(r.ritmo) || 0, rosco: Number(r.rosco) || 0, 'escape-salieri': Number(r.escape_salieri) || 0 });
  const { data: s } = await client.auth.getSession();
  const [mine] = s?.session ? await call('event_me', { p_event: eventId }) : [];
  const list = await call('event_ranking', { p_event: eventId, p_limit: 100, p_offset: 0 });
  return {
    id: info.id,
    name: info.name,
    status: info.status,
    startsAt: Date.parse(info.starts_at),
    endsAt: Date.parse(info.ends_at),
    totalPlayers: Number(list[0]?.total_players) || 0,
    me: mine ? { pos: Number(mine.pos), score: Number(mine.total), bests: marks(mine) } : null,
    rows: list.map((r) => ({
      pos: Number(r.pos),
      mine: !!mine && r.player_key === mine.player_key,
      playerKey: r.player_key,
      name: String(r.name || '').trim().slice(0, 16) || 'Músico',
      avatar: Math.max(0, Math.min(MAX_LOCAL_AVATAR, Math.trunc(Number(r.avatar) || 0))),
      score: Number(r.total) || 0,
    })),
  };
}

/** Ranking propio de Ritmo Sinfónico (08_ritmo_sinfonico.sql). Devuelve null si ese SQL todavía no está instalado. */
export async function fetchSinfonicoBoard({ getClient = getSupabaseTestClient } = {}) {
  const client = await getClient();
  const { data, error } = await client.rpc('ritmo_sinfonico_ranking', { p_limit: 100, p_offset: 0 });
  if (error?.code === 'PGRST202') return null;
  if (error) throw new Error(`ritmo_sinfonico_ranking: ${error.message || error.code || 'error'}`);
  const list = Array.isArray(data) ? data : [];
  const { data: s } = await client.auth.getSession();
  let mine = null;
  if (s?.session) {
    const r = await client.rpc('ritmo_sinfonico_me');
    if (r.error) throw new Error(`ritmo_sinfonico_me: ${r.error.message || r.error.code || 'error'}`);
    mine = r.data?.[0] || null;
  }
  return {
    totalPlayers: Number(list[0]?.total_players) || 0,
    me: mine ? { pos: Number(mine.pos), score: Number(mine.best), work: mine.work, level: mine.level } : null,
    rows: list.map((r) => ({
      pos: Number(r.pos),
      mine: !!mine && r.player_key === mine.player_key,
      playerKey: r.player_key,
      name: String(r.name || '').trim().slice(0, 16) || 'Músico',
      avatar: Math.max(0, Math.min(MAX_LOCAL_AVATAR, Math.trunc(Number(r.avatar) || 0))),
      score: Number(r.best) || 0,
    })),
  };
}

/** Publica apodo y avatar del propio jugador TEST. */
export async function pushProfile(input, { getClient = getSupabaseTestClient, ensureSession = ensureTestSession } = {}) {
  const p = cleanProfile(input);
  if (!p) return { status: 'invalid' };
  const session = await ensureSession();
  const client = await getClient();
  const { error } = await client.from('players').update({ name: p.name, avatar: p.avatar }).eq('id', session.user.id);
  if (error) return { status: 'error', detail: error.message || error.code };
  return { status: 'ok', ...p };
}

/** Pide vincular un perfil histórico (InstantDB). Queda 'pending' hasta que un responsable lo apruebe. */
export async function requestLegacyClaim(claimedName, evidence = {}, { legacyHint = null, getClient = getSupabaseTestClient, ensureSession = ensureTestSession } = {}) {
  const name = String(claimedName ?? '').trim().slice(0, 16);
  if (!name) return { status: 'invalid_name' };
  await ensureSession();
  const client = await getClient();
  const { data, error } = await client.rpc('request_legacy_claim', { p_claimed_name: name, p_legacy_hint: legacyHint, p_evidence: evidence });
  if (error) return { status: 'error', detail: error.message || error.code };
  return data || { status: 'error' };
}

/** Estado de mis pedidos de vínculo. */
export async function myLegacyClaims({ getClient = getSupabaseTestClient, ensureSession = ensureTestSession } = {}) {
  await ensureSession();
  const client = await getClient();
  const { data, error } = await client.rpc('my_legacy_claims');
  if (error) throw new Error(error.message || error.code);
  return Array.isArray(data) ? data : [];
}
