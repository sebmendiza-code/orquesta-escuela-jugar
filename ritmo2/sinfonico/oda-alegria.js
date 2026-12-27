// RITMO SINFÓNICO · «Oda a la Alegría» del piloto aprobado de Ritmo 2.0, sin cambios.
// No tiene archivo de grabación: igual que en el piloto, el audio se arma en el celular con la partitura propia
// (obras/himno-alegria.js) y las muestras VSCO 2 CE. Las notas jugables salen de esa misma partitura (buildChart).
import { buildArrangement, buildChart, prerender, DIFICULTADES } from '../engine.js';
import { cargarMuestras, NOMBRES } from '../sampler.js';
import { OBRA, FRASES, ARMONIA, ACORDES } from '../obras/himno-alegria.js';

const arr = buildArrangement(OBRA, FRASES, ARMONIA, ACORDES);

/** Mapa original de cada dificultad. La partida dura lo mismo que en el piloto: 56 s de música y 1,5 s de resonancia. */
export function patron() {
  return {
    mapas: Object.fromEntries(Object.keys(DIFICULTADES).map((nivel) => [nivel, buildChart(arr, nivel)])),
    musicaS: arr.totalBeats * arr.beatS,
    duracionS: arr.durationS,
  };
}

export async function grabacion(ac, alAvanzar) {
  const { bank, informe } = await cargarMuestras(ac, arr, '../assets/vsco/', alAvanzar);
  const { buffer } = await prerender(arr, bank, ac.sampleRate);
  const faltan = informe.filter((x) => !x.muestras).map((x) => NOMBRES[x.inst] || x.inst);
  return {
    buffer, coincide: true, recortado: false, // los tiempos salen de la partitura: siempre coinciden con las notas
    aviso: faltan.length ? `No se pudieron cargar todas las muestras. Con sonido de respaldo: ${faltan.join('; ')}.` : '',
  };
}
