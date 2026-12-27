// RITMO SINFÓNICO · mapas por dificultad y valor de cada ficha.
// Los tiempos salen SIEMPRE del patrón aprobado: nunca se agrega un instante que no esté en él.
//   Medio   = patrón aprobado, sin cambios.
//   Fácil   = una selección de esas mismas notas (tiempos y columnas idénticos), separadas al menos `facilMs`.
//   Difícil = todas las notas aprobadas más una segunda nota simultánea, a lo sumo cada `dobleMs`.
// supabase/08_ritmo_sinfonico.sql aplica la misma regla para calcular los máximos: si se cambia algo acá, cambiarlo allá.
export const REGLAS = {
  badinerie: { facilMs: 450, dobleMs: 900 },
  primavera: { facilMs: 560, dobleMs: 1150 },
  'danza-hungara-5': { facilMs: 600, dobleMs: 900 },
};

// Versión de puntuación. `marca` viaja con cada partida; el servidor la guarda como `ruleset`. No se mezcla con las anteriores.
export const VERSION = { ruleset: 'ritmo-sinfonico-v3', marca: 'rs3' };
// Puntos de una ficha Perfecta (la dificultad ya está incluida). Bien vale la mitad. Los mismos valores están en
// supabase/10_ritmo_sinfonico_v3.sql: no cambiar uno sin el otro, ni sin una versión nueva.
export const VALORES = {
  badinerie: { facil: 36, medio: 52, dificil: 76 },
  primavera: { facil: 54, medio: 66, dificil: 96 },
  'danza-hungara-5': { facil: 70, medio: 94, dificil: 120 },
  'oda-alegria': { facil: 54, medio: 114, dificil: 126 },
  // Desafío Virtuoso: 631 fichas a 32 = 78.944 como máximo, dentro del rango de los Difícil. Ver supabase/11_capricho_virtuoso.sql.
  'capricho-5': { virtuoso: 32 },
  // Agitato: 514 fichas, Perfecta 40 / Bien 20, máximo 79.960. ID nuevo; no reescribe la obra histórica.
  'capricho-rock': { virtuoso: 40 },
};
// Contrato exacto de SQL 12: el cliente no envía el nuevo patrón si el servidor no coincide.
export const REGLA_AGITATO = Object.freeze({work:'capricho-rock', level:'virtuoso', notes:514, note_value:40, max_score:79960});
// Permite TEST ya aprobado; producción necesita habilitación explícita y un backend validado.
export function caprichoPuedeCompetir(runtime, autorizadoProduccion = false) {
  return runtime?.scores === 'supabase-test' ||
    (runtime?.scores === 'supabase' && autorizadoProduccion === true);
}
export function reglaAgitatoCoincide(rows) {
  return Array.isArray(rows) && rows.some(r => Object.entries(REGLA_AGITATO).every(([k,v]) => r[k]===v));
}
 /** Ventanas de precisión de engine.js que usa cada dificultad. Virtuoso juega con las de Difícil. */
export const precisionDe = (nivel) => (nivel === 'virtuoso' ? 'dificil' : nivel);

/** Puntaje final. Judge suma múltiplos de 50 y los valores son pares, así que el resultado siempre es entero. */
export const enPuntos = (base, obra, nivel) => base * VALORES[obra][nivel] / 100;

/** Notas del patrón separadas al menos `minimo` ms, en orden y desde la primera. */
function separadas(notas, minimo) {
  let ultima = -Infinity;
  return notas.filter((n) => { if (n.ms - ultima < minimo) return false; ultima = n.ms; return true; });
}

/** Columna de la segunda nota: la que tenga más lejos otra nota propia, para no pedir una repetición imposible. */
function columnaLibre(notas, nota) {
  const distancia = (c) => notas.reduce((d, n) => (n.lane === c ? Math.min(d, Math.abs(n.ms - nota.ms)) : d), Infinity);
  const otras = [2, 1, 3].map((k) => (nota.lane + k) % 4);
  return otras.find((c) => distancia(c) >= 240) ?? otras.reduce((a, b) => (distancia(b) > distancia(a) ? b : a));
}

/** notas: [{ ms, lane }] del patrón aprobado, ordenadas. Devuelve { facil, medio, dificil } listos para Judge. */
export function mapasDe(id, notas) {
  const { facilMs, dobleMs } = REGLAS[id];
  const dobles = separadas(notas, dobleMs).map((n) => ({ ms: n.ms, lane: columnaLibre(notas, n) }));
  const listo = (lista) => lista.map((n, i) => ({ id: i, lane: n.lane, t: n.ms / 1000 }));
  return {
    facil: listo(separadas(notas, facilMs)),
    medio: listo(notas),
    dificil: listo([...notas, ...dobles].sort((a, b) => a.ms - b.ms || a.lane - b.lane)),
  };
}
