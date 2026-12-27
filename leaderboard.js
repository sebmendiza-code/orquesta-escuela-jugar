// leaderboard.js — Cálculo de rankings (v1.2). Funciones puras: no escriben en el servidor ni borran datos.
//
// Fuente: filas de `scores` de InstantDB { id, name, game, score, timestamp, avatar, playerId? }.
// Cada partida es una fila (histórico intacto). Los rankings se calculan agrupando por jugador
// y tomando su MEJOR marca por minijuego; el ranking general suma esas mejores marcas.

// Ranking general: los tres minijuegos competitivos activos. Las marcas de Ritmo Sinfónico (v3) llegan ya
// calculadas del servidor con esta clave propia; el Ritmo clásico ('ritmo') no suma.
export const SINFONICO_KEY = 'ritmo-sinfonico';
export const GENERAL_GAMES = [
  { key: SINFONICO_KEY, es: 'Ritmo Sinfónico', en: 'Symphonic Rhythm' },
  { key: 'rosco', es: 'Rosco', en: 'Wheel' },
  { key: 'escape-salieri', es: 'Salieri', en: 'Salieri' },
];
const GENERAL_KEYS = GENERAL_GAMES.map((g) => g.key);

// Minijuegos con ranking histórico propio ('ritmo' = Ritmo clásico, pestaña «Clásico»).
// Excluidos a propósito (sus registros históricos se conservan intactos en la base de datos):
// 'dirigir' y 'sinfonico' (actividades educativas desde v1.2.1), 'reconocer' (retirado),
// 'rosco-<nivel>' (tablas por nivel, inactivas) y clases / guía de instrumentos.
export const RANKED_GAMES = [
  { key: 'ritmo', es: 'Ritmo', en: 'Rhythm' },
  { key: 'rosco', es: 'Rosco', en: 'Wheel' },
  { key: 'escape-salieri', es: 'Salieri', en: 'Salieri' },
];
export const RANKED_KEYS = RANKED_GAMES.map((g) => g.key);

// Solo descarta valores corruptos (no enteros seguros). Admite cualquier puntaje real:
// 20.000, 100.000, 1.000.000 o más (v1.2.2: el Rosco ya no tiene tope).
const MAX_SCORE = Number.MAX_SAFE_INTEGER;

// Identidad persistente: playerId (UUID guardado en el dispositivo). Las filas históricas
// sin playerId se agrupan por apodo normalizado, como hacía el ranking anterior.
export function playerKeyOf(row) {
  if (row && typeof row.playerId === 'string' && row.playerId) return `id:${row.playerId}`;
  return `name:${String(row?.name || '').trim().toLowerCase()}`;
}

function validRow(row) {
  if (!row || typeof row.name !== 'string' || !row.name.trim()) return false;
  const s = Number(row.score);
  return Number.isFinite(s) && s >= 0 && s <= MAX_SCORE;
}

// Mejor marca por jugador para un minijuego. Ante empate gana la más antigua (se logró primero).
export function bestPerPlayer(rows, game) {
  const map = new Map();
  for (const row of rows) {
    if (row.game !== game || !validRow(row)) continue;
    const key = playerKeyOf(row);
    const score = Number(row.score);
    const ts = Number(row.timestamp) || 0;
    const prev = map.get(key);
    if (!prev || score > prev.score || (score === prev.score && ts < prev.timestamp)) {
      map.set(key, { key, playerId: row.playerId || null, name: row.name, avatar: Number(row.avatar) || 0, score, timestamp: ts, latest: Math.max(ts, prev?.latest || 0) });
    } else if (ts > prev.latest) {
      prev.latest = ts;
    }
    // Apodo y avatar más recientes del jugador.
    const entry = map.get(key);
    if (ts >= (entry.nameTs || 0)) { entry.name = row.name; entry.avatar = Number(row.avatar) || 0; entry.nameTs = ts; }
  }
  return [...map.values()].sort((a, b) => b.score - a.score || a.timestamp - b.timestamp);
}

// Ranking general: suma de las mejores marcas de cada minijuego activo.
export function generalBoard(rows, overrides = null) {
  const players = new Map();
  for (const game of GENERAL_KEYS) {
    for (const entry of bestPerPlayer(rows, game)) {
      let p = players.get(entry.key);
      if (!p) { p = { key: entry.key, playerId: entry.playerId, name: entry.name, avatar: entry.avatar, nameTs: entry.nameTs || 0, bests: {}, score: 0 }; players.set(entry.key, p); }
      p.bests[game] = entry.score;
      if ((entry.nameTs || 0) >= p.nameTs) { p.name = entry.name; p.avatar = entry.avatar; p.nameTs = entry.nameTs || 0; }
    }
  }
  // El jugador local puede tener marcas aún no confirmadas: se usa siempre el MÁXIMO, nunca menos.
  if (overrides) {
    let p = players.get(overrides.key);
    if (!p) { p = { key: overrides.key, playerId: overrides.playerId, name: overrides.name, avatar: overrides.avatar, nameTs: Infinity, bests: {}, score: 0 }; players.set(p.key, p); }
    p.name = overrides.name; p.avatar = overrides.avatar;
    for (const game of GENERAL_KEYS) {
      const local = Number(overrides.bests?.[game]) || 0;
      if (local > (p.bests[game] || 0)) p.bests[game] = local;
    }
  }
  for (const p of players.values()) p.score = GENERAL_KEYS.reduce((sum, g) => sum + (p.bests[g] || 0), 0);
  return [...players.values()].filter((p) => p.score > 0).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

// Une récords sin bajar nunca un valor: devuelve un objeto nuevo con el máximo de cada clave.
export function mergeBestMax(...sources) {
  const out = {};
  for (const src of sources) {
    if (!src || typeof src !== 'object') continue;
    for (const [key, value] of Object.entries(src)) {
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0 && n > (out[key] ?? -1)) out[key] = n;
    }
  }
  return out;
}

// Mejores marcas del servidor que pertenecen a este dispositivo (solo por playerId: nunca por apodo,
// para no adjudicarse puntajes de otra persona con el mismo nombre).
export function serverBestsFor(rows, playerId) {
  const out = {};
  if (!playerId) return out;
  for (const row of rows) {
    if (row?.playerId !== playerId || !validRow(row)) continue;
    if (row.game === SINFONICO_KEY) continue; // Ritmo Sinfónico guarda sus propios récords; acá manda el servidor
    const s = Number(row.score);
    if (s > (out[row.game] || 0)) out[row.game] = s;
  }
  return out;
}
