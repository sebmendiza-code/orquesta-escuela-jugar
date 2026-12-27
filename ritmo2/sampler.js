// Ritmo 2.0 · R2.1e. Carga de muestras VSCO 2 CE (CC0) pensada para celulares de gama media y baja:
//  - abre los ZIP de Assets en el navegador y decodifica solo las notas que usa la obra elegida, de a tres por vez;
//  - pasa a mono, recorta el silencio inicial (sincronización) y limita la duración;
//  - conserva lo decodificado entre obras hasta LIMITE_BYTES;
//  - si a un instrumento le falta una nota necesaria, ese instrumento usa el sintetizador de respaldo.
import { noteToMidi, prerender } from './engine.js';

export const PLAN = {
  violin: ['A3', 'C4', 'D#4', 'F#4', 'A4', 'C5', 'D#5', 'F#5', 'A5', 'C6'],
  violinStac: ['A3', 'D#4', 'A4', 'D#5', 'A5'],
  viola: ['C3', 'D#3', 'F#3', 'A3', 'C4', 'D#4', 'F#4'],
  cello: ['D2', 'F2', 'A2', 'C3', 'D#3', 'F#3'],
  pizz: ['E2', 'A#2', 'E3', 'A#3', 'E4'],
  flute: ['F#4', 'A4', 'C5', 'D#5', 'F#5', 'A5', 'C6', 'D#6'],
  oboe: ['A4', 'D#5', 'A5'],
  horn: ['A2', 'C3', 'D#3', 'F#3', 'A3', 'C4', 'F#4'],
  trumpet: ['C4', 'F#4', 'C5', 'F#5'],
  timp: ['A1', 'D2', 'F2'],
};
export const NOMBRES = {
  violin: 'Violines, nota larga', violinStac: 'Violines, spiccato', viola: 'Violas, nota larga', cello: 'Cellos, nota larga',
  pizz: 'Cuerdas, pizzicato', flute: 'Flauta', oboe: 'Oboe', horn: 'Corno', trumpet: 'Trompeta', timp: 'Timbal', celesta: 'Celesta',
};
export const CORTOS = ['violinStac', 'pizz', 'timp']; // articulaciones breves
export const archivo = (inst, nota) => `${inst}-${nota.replace('#', 's')}`;
// Notas sin muestra utilizable (exigen transportar más de 4 semitonos): solo ellas suenan con el sintetizador.
export const RESPALDO = new Set(['horn-Fs4', 'timp-A1']);

// Pico de cada instrumento: equilibra las muestras entre sí y con el sintetizador.
const PICO = { violin: 0.36, violinStac: 0.42, viola: 0.2, cello: 0.34, pizz: 0.5, flute: 0.3, oboe: 0.33, horn: 0.22, trumpet: 0.3, timp: 0.6 };
const DURACION_MAX = 3.2;
const LIMITE_BYTES = 24 * 1024 * 1024;
const cache = new Map(); // clave → AudioBuffer, o null si el archivo no existe
let extension = null;

const cercana = (lista, midi) => lista.reduce((a, b) => (Math.abs(noteToMidi(b) - midi) < Math.abs(noteToMidi(a) - midi) ? b : a));
export function notasNecesarias(arr) {
  const out = {};
  for (const e of arr.events) if (PLAN[e.inst]) (out[e.inst] ||= new Set()).add(cercana(PLAN[e.inst], e.midi));
  return out;
}

// ---------- Paquetes ZIP ----------
// Los WAV se leen tal como vienen. El ZIP queda como Blob (el navegador puede guardarlo fuera de la memoria de la
// página) y de él se lee solo el tramo de cada muestra.
const PAQUETES = ['muestras-vsco-1.zip', 'muestras-vsco-2.zip'];
const PAQUETE_ANTERIOR = 'violin-a4.zip'; // primera entrega: se usa solo si los paquetes no traen violin-A4
const normal = (nombre) => nombre.trim().replace('#', 's').toLowerCase();
let paquetes = null; // promesa de { indice: Map(clave → { blob, local, size, metodo }), bytes, detalle, repetidas }

async function traer(url) {
  let error = null;
  for (let i = 0; i < 4; i++) {
    if (i) await new Promise((r) => setTimeout(r, 600 * 2 ** i));
    try {
      const r = await fetch(url);
      if (r.status === 429 || r.status >= 500) { error = new Error(`HTTP ${r.status}`); continue; }
      if (r.status === 404 || (r.headers.get('content-type') || '').includes('html')) return null;
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.blob();
    } catch (e) { error = e; }
  }
  throw error;
}
// Las bibliotecas se publican en varias partes por el límite de transferencia.
// Se reconstruye el mismo Blob ZIP, sin modificar ni transcodificar las muestras.
const PARTES_ZIP = Object.freeze({
  "muestras-vsco-1.zip": [
    "muestras-vsco-1.zip.part01",
    "muestras-vsco-1.zip.part02",
    "muestras-vsco-1.zip.part03",
    "muestras-vsco-1.zip.part04",
    "muestras-vsco-1.zip.part05"
  ],
  "muestras-vsco-2.zip": [
    "muestras-vsco-2.zip.part01",
    "muestras-vsco-2.zip.part02",
    "muestras-vsco-2.zip.part03",
    "muestras-vsco-2.zip.part04"
  ]
});
async function traerPaquete(base, nombre) {
  const partes = PARTES_ZIP[nombre];
  if (!partes) return traer(`${base}${nombre}?rosebud-optional`);
  const blobs = [];
  for (const parte of partes) {
    const blob = await traer(`${base}${parte}?rosebud-optional`);
    if (!blob) throw new Error(`${nombre}: falta ${parte}`);
    blobs.push(blob);
  }
  return new Blob(blobs, { type: 'application/zip' });
}
const vista = async (blob, a, b) => new DataView(await blob.slice(a, b).arrayBuffer());
async function indexar(blob, nombre, indice, repetidas) {
  const cola = await vista(blob, Math.max(0, blob.size - 65557), blob.size);
  let fin = cola.byteLength - 22;
  while (fin >= 0 && cola.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error(`${nombre}: el ZIP está dañado o incompleto`);
  const tam = cola.getUint32(fin + 12, true), desde = cola.getUint32(fin + 16, true);
  const v = await vista(blob, desde, desde + tam), dec = new TextDecoder();
  let p = 0, wav = 0;
  for (let i = cola.getUint16(fin + 10, true); i > 0; i--) {
    const nl = v.getUint16(p + 28, true), ruta = dec.decode(new Uint8Array(v.buffer, p + 46, nl));
    const m = /(?:^|[\\/])([^\\/]+)\.wav$/i.exec(ruta);
    if (m && !ruta.startsWith('__MACOSX') && !m[1].startsWith('._')) {
      wav++;
      const clave = normal(m[1]);
      if (indice.has(clave)) repetidas.push(m[1]);
      else indice.set(clave, { blob, local: v.getUint32(p + 42, true), size: v.getUint32(p + 20, true), metodo: v.getUint16(p + 10, true) });
    }
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return wav;
}
function abrirPaquetes(base) {
  return (paquetes ||= (async () => {
    const indice = new Map(), detalle = [], repetidas = [];
    let bytes = 0;
    const abrir = async (nombre) => {
      const blob = await traerPaquete(base, nombre);
      if (!blob) { detalle.push({ paquete: nombre, wav: 0, MB: 0, error: 'no se encontró' }); return; }
      bytes += blob.size;
      detalle.push({ paquete: nombre, wav: await indexar(blob, nombre, indice, repetidas), MB: +(blob.size / 1048576).toFixed(1) });
    };
    for (const nombre of PAQUETES) await abrir(nombre);
    if (!indice.has('violin-a4')) await abrir(PAQUETE_ANTERIOR);
    return { indice, bytes, detalle, repetidas };
  })().catch((e) => { paquetes = null; throw e; }));
}
/** Contenido de los paquetes: cantidad de WAV en cada uno, nombres que no están en el plan y nombres repetidos. */
export async function detallePaquetes(base) {
  const { indice, detalle, repetidas } = await abrirPaquetes(base);
  const plan = new Set(Object.entries(PLAN).flatMap(([inst, notas]) => notas.map((n) => archivo(inst, n).toLowerCase())));
  return { detalle, repetidas, noReconocidas: [...indice.keys()].filter((k) => !plan.has(k)) };
}
async function descargar(base, clave) {
  const z = (await abrirPaquetes(base)).indice.get(clave.toLowerCase());
  if (z) {
    const h = await vista(z.blob, z.local, z.local + 30), ini = z.local + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    const datos = z.blob.slice(ini, ini + z.size);
    if (z.metodo === 0) return datos.arrayBuffer();
    if (z.metodo !== 8) throw new Error('compresión ZIP no admitida');
    if (!window.DecompressionStream) throw new Error('este navegador no puede abrir el ZIP');
    return new Response(datos.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  }
  for (const ext of extension ? [extension] : ['wav', 'mp3']) {
    const r = await fetch(`${base}${clave}.${ext}?rosebud-optional`);
    if (r.ok && !(r.headers.get('content-type') || '').includes('html')) { extension = ext; return r.arrayBuffer(); }
    if (r.status !== 404 && !r.ok) throw new Error(`HTTP ${r.status}`);
  }
  return null;
}

// ---------- Memoria (bytes de audio que maneja este módulo) ----------
let enProceso = 0, pico = 0;
const guardados = () => { let b = 0; cache.forEach((x) => { if (x) b += x.length * 4; }); return b; };
const anotarPico = () => { pico = Math.max(pico, guardados() + enProceso); };
const MB = (b) => +(b / 1048576).toFixed(1);
/** Audio decodificado ahora, máximo alcanzado (incluye lo transitorio al decodificar) y peso de los ZIP. */
export async function memoria() {
  const p = paquetes ? await paquetes.catch(() => null) : null;
  return { decodificadoMB: MB(guardados()), picoDecodificadoMB: MB(pico), paquetesMB: MB(p ? p.bytes : 0), limiteDecodificadoMB: MB(LIMITE_BYTES) };
}

function preparar(ac, buf, inst) {
  const n = buf.length, mono = new Float32Array(n);
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / buf.numberOfChannels; }
  let max = 0; for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(mono[i]));
  if (!max) throw new Error('muestra en silencio');
  let ini = 0; while (Math.abs(mono[ini]) < max * 0.03) ini++;
  ini = Math.max(0, ini - Math.round(buf.sampleRate * 0.002));
  const len = Math.min(n - ini, Math.round(DURACION_MAX * buf.sampleRate));
  const out = ac.createBuffer(1, len, buf.sampleRate), o = out.getChannelData(0);
  const k = PICO[inst] / max, fin = Math.min(len, Math.round(buf.sampleRate * 0.08));
  for (let i = 0; i < len; i++) o[i] = mono[ini + i] * k * Math.min(1, (len - i) / fin);
  return out;
}
const decodificar = (ac, datos) => new Promise((res, rej) => { const p = ac.decodeAudioData(datos, res, rej); if (p && p.then) p.then(res, rej); });
/** Lee, decodifica y prepara una muestra. Devuelve null si el archivo no existe. */
async function abrirMuestra(ac, base, inst, clave) {
  const datos = await descargar(base, clave);
  if (!datos) return null;
  let bytes = datos.byteLength;
  enProceso += bytes;
  try {
    const buf = await decodificar(ac, datos);
    const extra = buf.length * 4 * (buf.numberOfChannels + 1); // canales originales + copia mono
    enProceso += extra; bytes += extra;
    anotarPico();
    return preparar(ac, buf, inst);
  } finally { enProceso -= bytes; }
}
async function muestra(ac, base, inst, nota) {
  const clave = archivo(inst, nota);
  if (!cache.has(clave)) cache.set(clave, await abrirMuestra(ac, base, inst, clave));
  return cache.get(clave);
}

/** Devuelve { bank, informe }. `bank` tiene el formato que espera scheduleEvent (engine.js). `alAvanzar` recibe de 0 a 1. */
export async function cargarMuestras(ac, arr, base, alAvanzar = () => {}) {
  const necesarias = notasNecesarias(arr), bank = {}, informe = [], enUso = new Set();
  const total = Object.values(necesarias).reduce((n, x) => n + x.size, 0);
  let hechas = 0;
  for (const [inst, set] of Object.entries(necesarias)) {
    const notas = [...set], lista = [], faltan = [];
    let error = '';
    const respaldo = [];
    const una = async (nota) => {
      if (RESPALDO.has(archivo(inst, nota))) { respaldo.push(nota); return; }
      enUso.add(archivo(inst, nota));
      try {
        const buf = await muestra(ac, base, inst, nota);
        if (buf) lista.push({ midi: noteToMidi(nota), buf }); else faltan.push(nota);
      } catch (e) { faltan.push(nota); error = e.message || String(e); }
    };
    await una(notas[0]);
    if (faltan.length) faltan.push(...notas.slice(1)); // el instrumento no está completo: no se descarga el resto
    else for (let i = 1; i < notas.length; i += 3) await Promise.all(notas.slice(i, i + 3).map(una));
    const usa = !faltan.length && lista.length > 0;
    if (usa) bank[inst] = [...lista, ...respaldo.map((n) => ({ midi: noteToMidi(n), buf: null }))].sort((a, b) => a.midi - b.midi);
    alAvanzar((hechas += notas.length) / total);
    informe.push({ inst, muestras: usa, cargadas: lista.length, necesarias: notas.length, respaldo, error });
  }
  for (const inst of new Set(arr.events.map((e) => e.inst))) if (!PLAN[inst]) informe.push({ inst, muestras: false, cargadas: 0, necesarias: 0, respaldo: [], error: 'sin muestra en el plan' });
  anotarPico();
  let bytes = guardados();
  for (const [clave, b] of cache) {
    if (bytes <= LIMITE_BYTES) break;
    if (b && !enUso.has(clave)) { bytes -= b.length * 4; cache.delete(clave); }
  }
  return { bank, informe, memoriaMB: MB(bytes) };
}

/** Cuántas notas de la obra suenan con instrumento real y cuáles usan el sintetizador (por instrumento). */
export function cobertura(arr, bank) {
  const sintetizadas = {};
  let reales = 0;
  for (const e of arr.events) {
    const lista = bank[e.inst];
    // Misma elección que scheduleEvent (engine.js): la nota más cercana del banco.
    const m = lista && lista.reduce((a, b) => (Math.abs(b.midi - e.midi) < Math.abs(a.midi - e.midi) ? b : a));
    if (m && m.buf) reales++; else sintetizadas[e.inst] = (sintetizadas[e.inst] || 0) + 1;
  }
  return { total: arr.events.length, reales, sintetizadas };
}

/** Reproduce una muestra sola, con el volumen que tendrá en el juego. Devuelve la fuente para poder pararla. */
export async function oirMuestra(ac, base, inst, clave) {
  const src = ac.createBufferSource();
  src.buffer = await abrirMuestra(ac, base, inst, clave);
  src.connect(ac.destination); src.start();
  return src;
}

/** Comprueba qué archivos del plan completo existen, sin decodificarlos. */
export async function inventario(base) {
  const out = [], { indice } = await abrirPaquetes(base);
  for (const [inst, notas] of Object.entries(PLAN)) {
    const faltan = [], respaldo = [];
    for (const nota of notas) {
      if (RESPALDO.has(archivo(inst, nota))) { respaldo.push(archivo(inst, nota)); continue; }
      let ok = indice.has(archivo(inst, nota).toLowerCase());
      if (!ok) for (const ext of ['wav', 'mp3']) {
        const r = await fetch(`${base}${archivo(inst, nota)}.${ext}?rosebud-optional`, { method: 'HEAD' }).catch(() => null);
        if (r && r.ok && !(r.headers.get('content-type') || '').includes('html')) { ok = true; break; }
      }
      if (!ok) faltan.push(archivo(inst, nota));
    }
    out.push({ inst, total: notas.length, presentes: notas.length - faltan.length - respaldo.length, faltan, respaldo });
  }
  return out;
}

// Desvío en cents respecto de la nota esperada (mediana de tres tramos), o null si no hay altura clara cerca de ella.
function afinacion(buf, midi, corta) {
  const d = buf.getChannelData(0), sr = buf.sampleRate, N = 4096, T = sr / (440 * 2 ** ((midi - 69) / 12));
  const k = Math.max(1, Math.floor((sr / T) * 0.006)), min = Math.floor(k * T * 0.95), max = Math.ceil(k * T * 1.05);
  const corr = (ini, lag) => { let s = 0, a = 0, b = 0; for (let i = 0; i < N; i++) { const p = d[ini + i], q = d[ini + i + lag]; s += p * q; a += p * p; b += q * q; } return s / (Math.sqrt(a * b) || 1); };
  const out = [];
  for (const seg of corta ? [0.04, 0.07, 0.1] : [0.4, 0.7, 1]) {
    const ini = Math.round(seg * sr);
    if (ini + N + max + 2 > d.length) continue;
    let mejor = min, c = -1;
    for (let lag = min; lag <= max; lag++) { const v = corr(ini, lag); if (v > c) { c = v; mejor = lag; } }
    if (c < 0.6 || mejor === min || mejor === max) continue;
    if (corr(ini, Math.round(T / 2)) > 0.95) { out.push(1200); continue; } // suena una octava arriba
    const a = corr(ini, mejor - 1), b = corr(ini, mejor + 1), fino = mejor + (a - b) / (2 * (a - 2 * c + b) || 1);
    out.push(1200 * Math.log2((k * T) / fino));
  }
  return out.length ? Math.round(out.sort((x, y) => x - y)[Math.floor(out.length / 2)]) : null;
}
// Milisegundos hasta que el sonido llega a la mitad de su volumen inicial: explica qué instrumentos «entran» más lento.
function ataque(buf) {
  const d = buf.getChannelData(0), hop = Math.round(buf.sampleRate * 0.005), rms = [];
  for (let f = 0; f < 100 && (f + 1) * hop <= d.length; f++) { let s = 0; for (let i = 0; i < hop; i++) s += d[f * hop + i] ** 2; rms.push(Math.sqrt(s / hop)); }
  const max = Math.max(...rms);
  return rms.findIndex((v) => v >= max / 2) * 5;
}
/**
 * Mide cada muestra presente de a una, sin modificar archivos ni retenerla en memoria: afinación en cents (el timbal no se
 * mide, porque sus parciales no son armónicos) y volumen ya equilibrado, comparado con la mediana de su instrumento.
 */
export async function revisarMuestras(ac, base, inv, avance = () => {}) {
  const out = [];
  for (const { inst, faltan, respaldo } of inv) {
    const filas = [];
    for (const nota of PLAN[inst]) {
      const clave = archivo(inst, nota);
      if (faltan.includes(clave) || respaldo.includes(clave)) continue;
      avance(clave);
      try {
        const buf = await abrirMuestra(ac, base, inst, clave), d = buf.getChannelData(0);
        const n = Math.min(d.length, Math.round(buf.sampleRate * (CORTOS.includes(inst) ? 0.3 : 0.8)));
        let s = 0; for (let i = 0; i < n; i++) s += d[i] * d[i];
        filas.push({ clave, cents: inst === 'timp' ? null : afinacion(buf, noteToMidi(nota), CORTOS.includes(inst)), db: 10 * Math.log10(s / n + 1e-12), ataqueMs: ataque(buf) });
      } catch (e) { filas.push({ clave, error: e.message || String(e) }); }
    }
    const dbs = filas.filter((f) => !f.error).map((f) => f.db).sort((a, b) => a - b), mediana = dbs[Math.floor(dbs.length / 2)];
    for (const f of filas) {
      const avisos = [];
      if (f.error) avisos.push(`no se pudo leer: ${f.error}`);
      else {
        f.difDb = +(f.db - mediana).toFixed(1); f.db = +f.db.toFixed(1);
        if (inst !== 'timp' && f.cents === null) avisos.push('altura no clara');
        if (Math.abs(f.cents) > 35) avisos.push(`afinación ${f.cents} cents`);
        if (Math.abs(f.difDb) > 6) avisos.push(`volumen ${f.difDb} dB respecto del instrumento`);
      }
      out.push({ inst, ...f, avisos });
    }
  }
  return out;
}

/**
 * Compara el audio con los tiempos de la partitura: busca el corrimiento (ms) en el que los ataques coinciden mejor con
 * los eventos, por separado en cada mitad. La diferencia mezcla el tiempo con el timbre: si la segunda mitad cambia de
 * instrumentos o de ritmo, varía aunque el tempo sea exacto. Por eso la deriva real se mide aparte, con medirDeriva.
 */
export function medirAtaques(buffer, arr) {
  const x = buffer.getChannelData(0), sr = buffer.sampleRate, hop = Math.round(sr * 0.004), n = Math.floor(x.length / hop);
  const flujo = new Float32Array(n);
  let previo = 0;
  for (let f = 0; f < n; f++) {
    let s = 0; for (let i = 1; i < hop; i++) { const d = x[f * hop + i] - x[f * hop + i - 1]; s += d * d; }
    const e = Math.log(1 + 1e5 * (s / hop));
    flujo[f] = Math.max(0, e - previo); previo = e;
  }
  const tiempos = [...new Set(arr.events.map((e) => e.beat * arr.beatS))];
  const mitad = (arr.totalBeats * arr.beatS) / 2;
  const mejor = (lista) => {
    let ms = 0, max = -1;
    for (let lag = -60; lag <= 100; lag += 4) {
      let s = 0;
      for (const t of lista) { const f = Math.round(((t + lag / 1000) * sr) / hop); for (let k = -1; k <= 1; k++) s += flujo[f + k] || 0; }
      if (s > max) { max = s; ms = lag; }
    }
    return ms;
  };
  const a = mejor(tiempos.filter((t) => t < mitad)), b = mejor(tiempos.filter((t) => t >= mitad));
  return { primeraMitadMs: a, segundaMitadMs: b, diferenciaMs: b - a };
}

/**
 * Deriva temporal acumulada, sin influencia del timbre: vuelve a renderizar por separado un tramo del medio y otro del
 * final, ubicados según la partitura cerca del segundo 0, y busca en qué posición coincide esa misma música dentro de la
 * obra completa. Sin deriva, ambos corrimientos son 0 ms. `parecido` (0 a 1) indica si la comparación es confiable.
 */
export async function medirDeriva(buffer, arr, bank) {
  const sr = buffer.sampleRate, VENTANA = 4, PREVIO = 3, D = 16, L = Math.round((0.08 * sr) / D);
  const x = buffer.getChannelData(0), durS = arr.totalBeats * arr.beatS;
  const reducir = (d, ini, n) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) for (let k = 0; k < D; k++) o[i] += d[ini + i * D + k] || 0; return o; };
  const tramo = async (ini) => {
    // Múltiplo de 128 (bloque de Web Audio): la fase del timbal sintetizado puede depender de su posición en el bloque, y
    // con otra alineación la onda grave sale invertida y simula un corrimiento de medio período.
    const desde = Math.round(((ini - PREVIO) * sr) / 128) * 128, offset = desde / sr;
    const events = arr.events
      .filter((e) => e.beat * arr.beatS >= offset - 1e-6 && e.beat * arr.beatS < offset + PREVIO + VENTANA)
      .map((e) => ({ ...e, beat: Math.max(0, e.beat - offset / arr.beatS) }));
    const { buffer: ref } = await prerender({ events, beatS: arr.beatS, durationS: PREVIO + VENTANA }, bank, sr);
    const n = Math.floor((VENTANA * sr) / D);
    const r = reducir(ref.getChannelData(0), PREVIO * sr, n), o = reducir(x, desde + PREVIO * sr - L * D, n + 2 * L);
    let mejor = 0, max = -2;
    for (let lag = 0; lag <= 2 * L; lag++) {
      let s = 0, a = 0, b = 0;
      for (let i = 0; i < n; i++) { const p = r[i], q = o[i + lag]; s += p * q; a += p * p; b += q * q; }
      const c = s / (Math.sqrt(a * b) || 1);
      if (c > max) { max = c; mejor = lag; }
    }
    return { ms: +(((mejor - L) * D * 1000) / sr).toFixed(1), parecido: +max.toFixed(2) };
  };
  const medio = await tramo(durS / 2), final = await tramo(durS - VENTANA);
  return { medioMs: medio.ms, finalMs: final.ms, parecido: Math.min(medio.parecido, final.parecido) };
}
