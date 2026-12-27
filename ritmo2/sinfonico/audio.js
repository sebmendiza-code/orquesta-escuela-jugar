// RITMO SINFÓNICO · grabaciones y reloj de audio (DEV).
// El reloj, la decodificación y la latencia son los mismos de tools/ritmo2-editor.html: la grabación suena sin procesar y
// el tiempo sale siempre del AudioContext.
import { mapasDe } from './niveles.js';
import { LOCAL_PREFIX } from '../../app-storage.js';

const CLAVE_EDITOR = `${LOCAL_PREFIX}ritmo2-editor-v1`, CLAVE_LATENCIA = `${LOCAL_PREFIX}ritmo2-calibracion-ms`;

export const ESPERA = 3; // cuenta regresiva, en segundos
const DURACION = 60;

let ac = null;
export const contexto = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }));

/** Guarda la latencia medida (calibrar.js) en el mismo lugar del que se lee, sin tocar los patrones del editor. */
export function guardarLatencia(ms) {
  try {
    const editor = JSON.parse(localStorage.getItem(CLAVE_EDITOR) || 'null');
    if (editor?.latenciaMs != null) localStorage.setItem(CLAVE_EDITOR, JSON.stringify({ ...editor, latenciaMs: ms }));
    else localStorage.setItem(CLAVE_LATENCIA, String(ms));
    return true;
  } catch (e) { return false; }
}

/** Latencia medida con «Medir con 12 clics», acá o en el editor de patrones. */
export function latenciaMs() {
  const leer = (clave) => { try { return localStorage.getItem(clave); } catch (e) { return null; } };
  let editor = {};
  try { editor = JSON.parse(leer(CLAVE_EDITOR)) || {}; } catch (e) { editor = {}; }
  return Number(editor.latenciaMs ?? leer(CLAVE_LATENCIA)) || 0;
}

// Diferencia entre el reloj del audio que se oye y el del sistema. La mediana elimina el salto de cada medición.
const muestras = [];
export function medirReloj() {
  const ahora = performance.now() / 1000, ts = ac.getOutputTimestamp ? ac.getOutputTimestamp() : null;
  const simple = ac.currentTime - (ac.outputLatency || ac.baseLatency || 0) - ahora;
  const fina = ts && ts.performanceTime > 0 ? ts.contextTime - ts.performanceTime / 1000 : NaN;
  muestras.push(Math.abs(fina - simple) < 0.08 ? fina : simple);
  if (muestras.length > 61) muestras.shift();
}
export function reiniciarReloj() { muestras.length = 0; medirReloj(); }
export const audioEn = (ms) => { const o = [...muestras].sort((a, b) => a - b); return ms / 1000 + o[o.length >> 1]; };

/** Solo informa: retraso de salida que declara el celular y el que usa de verdad el reloj de la partida (ms). */
export function retrasoSalida() {
  const enMs = (x) => (Number.isFinite(x) ? `${Math.round(x * 1000)} ms` : 'sin dato');
  return `salida ${enMs(ac.outputLatency)}, base ${enMs(ac.baseLatency)}, usada ${enMs(ac.currentTime - audioEn(performance.now()))}`;
}

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
async function descargar(url) {
  let error = null;
  // El servidor de la vista previa a veces rechaza un pedido de forma pasajera (503).
  for (let i = 0; i < 3; i++) {
    if (i) await pausa(700 * i);
    try {
      const r = await fetch(url);
      if (r.ok) return r;
      error = new Error(`error ${r.status} al descargar`);
    } catch (e) { error = e; }
  }
  throw error;
}

/** Completa la obra con su patrón. Solo cambia la unidad (ms → s); tiempos y columnas quedan como en el JSON. */
export async function cargarPatron(obra) {
  if (obra.notas) return;
  if (obra.modulo) { Object.assign(obra, (await import(obra.modulo)).patron()); return; }
  if (obra.completa) { // Desafío Virtuoso: grabación entera, un solo mapa
    Object.assign(obra, await (await import('./capricho-5.js')).patron());
    return;
  }
  const j = await (await descargar(`../ritmo2/patrones/${obra.patron}`)).json();
  const mapas = mapasDe(obra.id, j.notes.map((n) => ({ ms: n.timeMs, lane: n.lane - j.laneIndexBase })));
  Object.assign(obra, {
    sha256: j.audioSha256, inicioS: j.startOffsetMs / 1000, duracionS: j.durationMs / 1000,
    mapas, notas: mapas.medio, // app.js elige el mapa de la dificultad activa
  });
}

/** Igual que arrayBuffer(), pero informa la parte recibida (0 a 1) cuando el servidor dice el tamaño. */
async function leerBytes(r, avisar) {
  const total = Number(r.headers.get('content-length'));
  if (!r.body || !total || r.headers.get('content-encoding')) return r.arrayBuffer();
  const lector = r.body.getReader(), partes = [];
  let n = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    partes.push(value); n += value.length;
    avisar(Math.min(1, n / total));
  }
  const bytes = new Uint8Array(n);
  let p = 0;
  for (const x of partes) { bytes.set(x, p); p += x.length; }
  return bytes.buffer;
}

async function decodificar(obra, avisar) {
  await cargarPatron(obra);
  if (obra.modulo) return (await import(obra.modulo)).grabacion(contexto(), avisar);
  const bytes = await leerBytes(await descargar(obra.audio), avisar);
  avisar(1);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const sha256 = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
  // Desafío Virtuoso: con otra grabación las fichas no coincidirían, así que no se juega.
  if (obra.completa && sha256 !== obra.sha256) throw new Error(`el MP3 no es el original del patrón. SHA256: ${sha256}`);
  const a = contexto(), completo = await a.decodeAudioData(bytes);
  if (obra.completa) return { buffer: completo, coincide: true, recortado: false };
  // Se conserva solo el fragmento, con todos sus canales, para no ocupar memoria de más.
  const desde = Math.round(obra.inicioS * completo.sampleRate), largo = Math.min(completo.length - desde, DURACION * completo.sampleRate);
  const buffer = a.createBuffer(completo.numberOfChannels, largo, completo.sampleRate);
  for (let c = 0; c < completo.numberOfChannels; c++) buffer.copyToChannel(completo.getChannelData(c).subarray(desde, desde + largo), c);
  return { buffer, coincide: sha256 === obra.sha256, recortado: obra.inicioS + obra.duracionS < completo.duration - 0.05 };
}
let ultima = null; // solo la última grabación decodificada, para no ocupar memoria de más
export const estaLista = (obra) => ultima?.obra === obra && ultima.lista;
/** `alAvanzar` (opcional) recibe el avance real de la carga, aunque la haya empezado la vista previa. */
export function cargarGrabacion(obra, alAvanzar) {
  if (ultima?.obra === obra) {
    if (alAvanzar) { ultima.alAvanzar = alAvanzar; alAvanzar(ultima.avance); }
    return ultima.promesa;
  }
  const entrada = { obra, alAvanzar, avance: null, lista: false };
  entrada.promesa = decodificar(obra, (x) => { entrada.avance = x; entrada.alAvanzar?.(x); });
  entrada.promesa.then(() => { entrada.lista = true; }, () => {});
  ultima = entrada;
  const olvidar = () => { if (ultima === entrada) ultima = null; };
  entrada.promesa.then((audio) => { if (audio.aviso) olvidar(); }, olvidar); // si faltaron muestras, la próxima vez se reintenta
  return entrada.promesa;
}

/** Programa la grabación: su segundo `pos` suena exactamente en el instante T del AudioContext. */
export function sonar(obra, audio, dur, T, pos) {
  const a = contexto(), src = a.createBufferSource(), salida = a.createGain(), t0 = T - pos;
  src.buffer = audio.buffer; src.connect(salida).connect(a.destination);
  if (pos > 0) { salida.gain.setValueAtTime(0, T); salida.gain.linearRampToValueAtTime(1, T + 0.01); } // evita un chasquido al reanudar
  if (audio.recortado && dur - pos > obra.fundidoS + 0.02) {
    salida.gain.setValueAtTime(1, t0 + dur - obra.fundidoS);
    salida.gain.linearRampToValueAtTime(0, t0 + dur);
  }
  src.start(T, pos, Math.max(0.01, dur - pos));
  return src;
}
export function callar(src) {
  if (!src) return;
  src.onended = null;
  try { src.stop(); } catch (e) { /* ya terminó */ }
  src.disconnect();
}

// ---------- Vista previa ----------
let previa = null, pedido = 0;
export function pararPrevia() {
  pedido++;
  if (previa) { callar(previa.src); previa.alTerminar(); previa = null; }
}
export async function oirPrevia(obra, alSonar, alTerminar) {
  pararPrevia();
  const mio = pedido, a = contexto(), LARGO = 15;
  a.resume().catch(() => {}); // dentro del toque
  const audio = await cargarGrabacion(obra);
  await a.resume();
  if (mio !== pedido) { alTerminar(); return; }
  const src = a.createBufferSource(), g = a.createGain(), t = a.currentTime + 0.05;
  src.buffer = audio.buffer; src.connect(g).connect(a.destination);
  g.gain.setValueAtTime(1, t + LARGO - 1.5); g.gain.linearRampToValueAtTime(0, t + LARGO);
  src.start(t, 0, LARGO);
  previa = { src, alTerminar };
  src.onended = pararPrevia;
  alSonar(audio);
}
