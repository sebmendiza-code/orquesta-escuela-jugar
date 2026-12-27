// Progresión de la pantalla de inicio: niveles (1–100 + prestigio), racha diaria y desafío del día.
// Todo se guarda en localStorage con claves nuevas; no toca puntajes, récords, premios ni el ranking.
// La experiencia (XP) = puntos acumulados de siempre ('oefv-total') + XP adicional ('oefv-bonus-xp').
// La XP adicional (desafío diario y rachas) NUNCA se envía al ranking.

import { appStorage } from './app-storage.js';

const LS = {
  get(k, d) { try { const v = appStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { appStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* almacenamiento lleno o bloqueado */ } },
};

// ---------------------------------------------------------------- Niveles
export const MAX_LEVEL = 100;
// XP para pasar del nivel L al L+1: rápido al principio, más exigente arriba.
export function xpToNext(level) { return Math.round(60 + 25 * level + 1.6 * level * level); }
const CUM = [0, 0];
for (let l = 1; l < MAX_LEVEL; l++) CUM[l + 1] = CUM[l] + xpToNext(l);
const PRESTIGE_STEP = xpToNext(MAX_LEVEL);

export const LEVEL_TITLES = [
  [1, 'Aprendiz musical', 'Music apprentice'],
  [5, 'Joven intérprete', 'Young performer'],
  [10, 'Músico de orquesta', 'Orchestra musician'],
  [20, 'Concertista', 'Concert soloist'],
  [30, 'Virtuoso', 'Virtuoso'],
  [40, 'Maestro Mozart', 'Mozart master'],
  [50, 'Leyenda Beethoven', 'Beethoven legend'],
  [60, 'Maestro Piazzolla', 'Piazzolla master'],
  [75, 'Genio musical', 'Musical genius'],
  [90, 'Maestro de maestros', 'Master of masters'],
  [100, 'Leyenda de la música', 'Music legend'],
];
export function titleFor(level, lang) {
  let row = LEVEL_TITLES[0];
  LEVEL_TITLES.forEach((r) => { if (level >= r[0]) row = r; });
  return lang === 'en' ? row[2] : row[1];
}
export function nextTitle(level, lang) {
  const row = LEVEL_TITLES.find((r) => r[0] > level);
  return row ? { level: row[0], name: lang === 'en' ? row[2] : row[1] } : null;
}

// Nivel calculado siempre a partir de la XP total: los jugadores existentes se recalculan solos.
export function levelInfo(xp) {
  const x = Math.max(0, Math.floor(Number(xp) || 0));
  if (x >= CUM[MAX_LEVEL]) {
    const extra = x - CUM[MAX_LEVEL];
    const prestige = Math.floor(extra / PRESTIGE_STEP);
    const into = extra - prestige * PRESTIGE_STEP;
    return { level: MAX_LEVEL, prestige, into, need: PRESTIGE_STEP, remaining: PRESTIGE_STEP - into, progress: into / PRESTIGE_STEP, xp: x };
  }
  let level = 1;
  while (level < MAX_LEVEL && x >= CUM[level + 1]) level++;
  const need = xpToNext(level);
  const into = x - CUM[level];
  return { level, prestige: 0, into, need, remaining: need - into, progress: into / need, xp: x };
}

const BONUS_KEY = 'oefv-bonus-xp';
export function getBonusXp() { const v = Number(LS.get(BONUS_KEY, 0)); return Number.isFinite(v) && v > 0 ? v : 0; }
export function addBonusXp(n) { const v = getBonusXp() + Math.max(0, Math.round(n)); LS.set(BONUS_KEY, v); return v; }

// ---------------------------------------------------------------- Fechas locales
export function dayNumber(d = new Date()) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }

// ---------------------------------------------------------------- Racha diaria (sin penalizaciones)
export const STREAK_MILESTONES = [
  { days: 3, xp: 150, icon: '🔥', es: 'Racha de 3 días', en: '3-day streak' },
  { days: 7, xp: 400, icon: '🎵', es: 'Semana musical', en: 'Musical week' },
  { days: 15, xp: 900, icon: '🎻', es: 'Quincena de ensayo', en: 'Two weeks of practice' },
  { days: 30, xp: 2000, icon: '🏅', es: 'Mes de constancia', en: 'Month of dedication' },
  { days: 60, xp: 4000, icon: '🎼', es: 'Dos meses de música', en: 'Two months of music' },
  { days: 100, xp: 8000, icon: '👑', es: 'Cien días de orquesta', en: 'Hundred orchestra days' },
];
const STREAK_KEY = 'oefv-racha-v1';
export function getStreak() {
  const s = LS.get(STREAK_KEY, null);
  const base = { current: 0, best: 0, last: null, claimed: [] };
  if (!s || typeof s !== 'object') return base;
  const out = { ...base, ...s, claimed: Array.isArray(s.claimed) ? s.claimed : [] };
  // Si pasó más de un día sin jugar, la racha actual vuelve a contar desde cero; récord y medallas se conservan.
  if (out.last != null && dayNumber() - out.last > 1) out.current = 0;
  return out;
}
// Registra un día jugado. Devuelve las medallas de racha recién obtenidas (con su XP ya sumada).
export function registerPlayDay() {
  const s = getStreak();
  const today = dayNumber();
  if (s.last === today) return [];
  s.current = s.last === today - 1 ? (s.current || 0) + 1 : 1;
  s.best = Math.max(s.best || 0, s.current);
  s.last = today;
  const fresh = [];
  STREAK_MILESTONES.forEach((m) => {
    if (s.current >= m.days && !s.claimed.includes(m.days)) { s.claimed.push(m.days); addBonusXp(m.xp); fresh.push(m); }
  });
  LS.set(STREAK_KEY, s);
  return fresh;
}
export function nextStreakMilestone(current) { return STREAK_MILESTONES.find((m) => m.days > current) || null; }

// ---------------------------------------------------------------- Desafío del día
// Orden pensado para que dos días seguidos nunca toquen el mismo minijuego.
export const DAILY_POOL = [
  { id: 'escape-8', game: 'escape-salieri', icon: '🦊', xp: 300, es: 'Llegá a la fase 8 de Escape de Salieri', en: 'Reach phase 8 in Salieri Escape', check: (r) => r.phase >= 8 },
  { id: 'rosco-15', game: 'rosco', icon: '🔤', xp: 300, es: 'Respondé bien 15 preguntas en una partida del Rosco Musical', en: 'Answer 15 questions right in one Rosco Musical game', check: (r) => r.correct >= 15 },
  { id: 'ritmo-20', game: 'ritmo', icon: '🥁', xp: 250, es: 'Encadená 20 notas seguidas sin errores en Ritmo Sinfónico', en: 'Hit 20 notes in a row without mistakes in Symphonic Rhythm', check: (r) => r.maxCombo >= 20 },
  { id: 'dirigir-100', game: 'dirigir', icon: '🎼', xp: 250, es: 'Superá una ronda de Dirigir con 100 puntos o más', en: 'Pass a Conducting round with 100 points or more', check: (r) => r.score >= 100 },
  { id: 'sinfonico-fin', game: 'sinfonico', icon: '🎻', xp: 200, es: 'Completá un Desafío Sinfónico', en: 'Complete a Symphonic Challenge', check: (r) => r.finished },
  { id: 'escape-5', game: 'escape-salieri', icon: '🦊', xp: 200, es: 'Llegá a la fase 5 de Escape de Salieri', en: 'Reach phase 5 in Salieri Escape', check: (r) => r.phase >= 5 },
  { id: 'rosco-pasar', game: 'rosco', icon: '🔤', xp: 250, es: 'Superá un rosco completo', en: 'Pass a full wheel', check: (r) => r.roscos >= 1 },
  { id: 'ritmo-30', game: 'ritmo', icon: '🥁', xp: 350, es: 'Encadená 30 notas seguidas en Ritmo Sinfónico', en: 'Hit 30 notes in a row in Symphonic Rhythm', check: (r) => r.maxCombo >= 30 },
  { id: 'dirigir-200', game: 'dirigir', icon: '🎼', xp: 300, es: 'Conseguí 200 puntos en Dirigir', en: 'Score 200 points in Conducting', check: (r) => r.score >= 200 },
  { id: 'sinfonico-8', game: 'sinfonico', icon: '🎻', xp: 300, es: 'Acertá 8 preguntas en un Desafío Sinfónico', en: 'Get 8 answers right in a Symphonic Challenge', check: (r) => r.correct >= 8 },
];
const DAILY_KEY = 'oefv-desafio-diario-v1';
export function todayChallenge() {
  const day = dayNumber();
  const ch = DAILY_POOL[((day % DAILY_POOL.length) + DAILY_POOL.length) % DAILY_POOL.length];
  const s = LS.get(DAILY_KEY, null);
  return { ...ch, day, done: !!(s && s.day === day && s.done) };
}
// Informa el resultado de una partida. Si cumple el desafío de hoy (una sola vez por día), suma la XP adicional.
export function reportDailyResult(result) {
  const ch = todayChallenge();
  if (ch.done || !result || result.game !== ch.game) return null;
  let ok = false;
  try { ok = !!ch.check(result); } catch (e) { ok = false; }
  if (!ok) return null;
  LS.set(DAILY_KEY, { day: ch.day, id: ch.id, done: true });
  addBonusXp(ch.xp);
  return ch;
}
