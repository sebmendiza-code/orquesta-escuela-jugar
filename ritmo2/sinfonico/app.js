// RITMO SINFÓNICO (DEV) · catálogo, partida y resultados.
// Usa el juicio y las ventanas de engine.js sin modificarlos. Los puntajes se envían con online.js (solo Supabase TEST).
import { Judge, DIFICULTADES } from '../engine.js';
import { ESPERA, contexto, latenciaMs, medirReloj, reiniciarReloj, audioEn, retrasoSalida, cargarPatron, cargarGrabacion, estaLista, sonar, callar, oirPrevia, pararPrevia } from './audio.js';
import { Escena } from './escena.js';
import { empezar, enviar, olvidar } from './online.js';
import { enPuntos, precisionDe, VALORES, caprichoPuedeCompetir } from './niveles.js';
import * as SCORE_CONFIG from '../../supabase_config.js';
import { ReservaToques, ReservaVirtuosa, ReservaAgitato } from './reserva.js';
import * as afinacion from './afinacion.js';
import { prepararCalibracion } from './calibrar.js';
import { appStorage, LOCAL_PREFIX, RUNTIME } from '../../app-storage.js';
import { registerPlayDay, reportDailyResult } from '../../home-progress.js';

// `color` (r g b) y `elenco` (personajes oficiales de assets/) son solo la presentación de la tarjeta.
const OBRAS = [
  { id: 'badinerie', nombre: 'Badinerie', compositor: 'Johann Sebastian Bach', instrumento: 'Flauta traversa', detalle: 'Suite n.º 2, BWV 1067', color: '0 223 255', elenco: ['info-musician-flute'], patron: 'badinerie-flauta-60s.json', audio: '../assets/bach_johann_sebastian_-_suite_no-2_in_b_minor_-_x-_badinerie-ogg.ogx', fundidoS: 0.1 },
  { id: 'danza-hungara-5', nombre: 'Danza húngara n.º 5', compositor: 'Johannes Brahms', instrumento: 'Violines', detalle: 'En sol menor', color: '255 40 204', elenco: ['sinfonico-conejo-violin'], patron: 'danza-hungara-5-60s.json', audio: '../assets/johannes_brahms_-_ungarischer_tanz_5_g-moll-ogg.ogx', fundidoS: 0.1 },
  { id: 'primavera', nombre: 'La primavera', compositor: 'Antonio Vivaldi', instrumento: 'Violín solista', detalle: 'Las cuatro estaciones, I. Allegro', color: '164 92 255', elenco: ['sinfonico-nutria-violin'], patron: 'primavera-violin-60s.json', audio: '../assets/vivaldi_-_four_seasons_1_spring_mvt_1_allegro_-_john_harrison_violin-oga.ogx', fundidoS: 0.3 },
  // Obra del piloto: partitura propia y muestras, con un mapa de notas por dificultad (sin JSON ni grabación).
  { id: 'oda-alegria', nombre: 'Oda a la Alegría', compositor: 'Ludwig van Beethoven', instrumento: 'Orquesta', detalle: 'Sinfonía n.º 9, IV · arreglo escolar', color: '91 139 255', elenco: ['mascot-raccoon-cello', 'director-sebastian-fox', 'mascot-rabbit-trumpet'], modulo: './oda-alegria.js', fundidoS: 0 },
  // Ensayo privado: nuevo audio + mapa, separado del identificador competitivo histórico.
  { id: 'capricho-rock', nombre: 'Capricho n.º 5 — Rock', compositor: 'Niccolò Paganini', instrumento: 'Guitarra eléctrica · bajo · batería', detalle: 'Op. 1 · Agitato (adaptación libre)', color: '255 213 43', elenco: ['sinfonico-zorro-virtuoso'], audio: '../assets/paganini-capricho5-rock-agitato-dev.mp3', fundidoS: 0, completa: true, compensacionMs: 0, nivelUnico: 'virtuoso', localOnly: !caprichoPuedeCompetir(RUNTIME, SCORE_CONFIG.SUPABASE_CAPRICHO_ROCK_PRODUCTION_READY) },
];
const NIVELES = { ...DIFICULTADES, virtuoso: { ...DIFICULTADES[precisionDe('virtuoso')], label: 'Virtuoso' } };
const CLAVE = `${LOCAL_PREFIX}ritmo-sinfonico-v1`; // récords y dificultad: solo en este celular
const ANTICIPO = 0.15;
const HITOS = [10, 25, 50, 75, 100, 150, 200];
const ESTRELLAS = [0.25, 0.5, 0.7, 0.85, 0.95]; // precisión mínima para cada estrella
const $ = (id) => document.getElementById(id);
const miles = (n) => Math.round(n).toLocaleString('es-AR');
const porciento = (x) => `${(x * 100).toLocaleString('es-AR', { maximumFractionDigits: 1 })} %`;

let datos = { records: {}, nivel: {} };
try { datos = { ...datos, ...JSON.parse(localStorage.getItem(CLAVE)) }; } catch (e) { /* datos por defecto */ }
const persistir = () => { try { localStorage.setItem(CLAVE, JSON.stringify(datos)); return true; } catch (e) { return false; } };
const nivelDe = (obra) => obra.nivelUnico || (DIFICULTADES[datos.nivel[obra.id]] ? datos.nivel[obra.id] : 'medio');
// La cantidad de notas forma parte de la clave: si el patrón se reemplaza, el récord viejo no compite con el nuevo.
// «v3»: versión de puntuación. Los récords de versiones anteriores siguen guardados en el celular, sin convertir ni mezclar.
const claveRecord = (obra, nivel) => `${obra.id}|${nivel}|${obra.notas.length}|v3`;
const recordDe = (obra, nivel) => datos.records[claveRecord(obra, nivel)];

const imagen = (nombre) => { const i = new Image(); i.src = `../assets/${nombre}.webp`; return i; };
const escena = new Escena($('fondo'), $('cv'), imagen('sinfonico-gamer-escenario'),
  ['mascot-penguin-percussion', 'mascot-raccoon-cello', 'director-sebastian-fox', 'mascot-rabbit-trumpet', 'mascot-deer-double-bass'].map(imagen));

// ---------- Catálogo ----------
const tarjetas = new Map();
for (const obra of OBRAS) {
  const el = document.createElement('article');
  el.className = obra.nivelUnico ? 'obra virtuosa' : 'obra';
  el.style.setProperty('--c', obra.color);
  el.innerHTML = `
    <div class="portada"><div class="elenco${obra.elenco.length > 1 ? ' grupo' : ''}">${obra.elenco.map((n) => `<img loading="lazy" decoding="async" alt="" src="../assets/${n}.webp">`).join('')}</div>
      <button class="previa" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="ico-play" d="M8 5v14l11-7z"/><path class="ico-stop" d="M7 7h10v10H7z"/></svg><span>Escuchar</span></button>
      <div class="rotulo"><h2>${obra.nombre}</h2><p>${obra.compositor}</p></div></div>
    <div class="cuerpo">
      <dl><div><dt>Instrumento</dt><dd>${obra.instrumento}</dd></div><div><dt>Récord personal</dt><dd class="record">—</dd></div></dl>
      <p class="detalle">${obra.detalle}</p>
      ${obra.nivelUnico ? '<p class="unico">Desafío Virtuoso</p>' : `<fieldset class="nivel"><legend>Dificultad</legend>${Object.entries(DIFICULTADES).map(([k, d]) => `<label><input type="radio" name="nivel-${obra.id}" value="${k}"><span>${d.label}</span></label>`).join('')}</fieldset>`}
      <p class="margen"></p>
      <button class="jugar" type="button" disabled>Jugar</button>
      <p class="aviso" role="status"></p>
    </div>`;
  const q = (s) => el.querySelector(s);
  const tarjeta = { el, previa: q('.previa'), textoPrevia: q('.previa span'), record: q('.record'), margen: q('.margen'), jugar: q('.jugar'), aviso: q('.aviso'), detalle: q('.detalle') };
  tarjetas.set(obra, tarjeta);
  if (!obra.nivelUnico) {
    q(`input[value="${nivelDe(obra)}"]`).checked = true;
    q('.nivel').onchange = (ev) => { datos.nivel[obra.id] = ev.target.value; persistir(); refrescar(obra); };
  }
  tarjeta.jugar.onclick = () => (obra.notas ? jugar(obra) : traerPatron(obra));
  tarjeta.previa.onclick = () => escuchar(obra);
  $('catalogo').append(el);
  refrescar(obra);
  traerPatron(obra);
}
function refrescar(obra) {
  const t = tarjetas.get(obra), nivel = nivelDe(obra);
  if (obra.mapas) obra.notas = obra.mapas[nivel];
  if (obra.notas) t.detalle.textContent = `${obra.detalle} · ${obra.musicaS ?? obra.duracionS} s · ${obra.notas.length} notas`;
  const r = obra.notas && recordDe(obra, nivel);
  t.record.textContent = r ? `${miles(r.puntos)} · ${porciento(r.precision)}` : 'Todavía sin récord';
  t.margen.textContent = `${obra.localOnly ? 'Solo récord local · ' : ''}Perfecto: ${VALORES[obra.id][nivel]} puntos. Bien: ${VALORES[obra.id][nivel] / 2}. ${obra.id === 'capricho-rock' ? 'Agitato, sin vidas' : obra.nivelUnico ? 'Obra completa, sin vidas' : 'Más notas en cada nivel'}. Margen para acertar: ±${NIVELES[nivel].goodMs} ms.`;
}
async function traerPatron(obra) {
  const t = tarjetas.get(obra);
  t.jugar.disabled = true; t.jugar.textContent = 'Cargando…'; t.aviso.textContent = '';
  try {
    await cargarPatron(obra);
    t.jugar.textContent = 'Jugar'; refrescar(obra);
  } catch (e) {
    t.jugar.textContent = 'Reintentar'; t.aviso.textContent = `No se pudo cargar el patrón (${e.message || e}).`;
  }
  t.jugar.disabled = false;
}
async function escuchar(obra) {
  const t = tarjetas.get(obra);
  if (t.previa.dataset.estado) { pararPrevia(); reposo(t); return; }
  const mio = {}; t.turno = mio;
  t.aviso.textContent = '';
  try {
    const espera = oirPrevia(obra, (audio) => { t.previa.dataset.estado = 'suena'; t.textoPrevia.textContent = 'Detener'; t.aviso.textContent = audio.aviso || ''; }, () => { if (t.turno === mio) reposo(t); });
    for (const otra of tarjetas.values()) if (otra !== t) reposo(otra);
    t.previa.dataset.estado = 'carga'; t.textoPrevia.textContent = 'Cargando…';
    await espera;
  } catch (e) { if (t.turno === mio) { reposo(t); t.aviso.textContent = `No se pudo cargar la grabación (${e.message || e}).`; } }
}
function reposo(t) { delete t.previa.dataset.estado; t.textoPrevia.textContent = 'Escuchar'; }

function mostrar(nombre) { // 'catalogo' | 'partida'
  document.body.dataset.vista = nombre;
  $('partida').hidden = nombre !== 'partida';
  $('menu').inert = nombre === 'partida';
}
function capa(id) { for (const c of ['cargando', 'pausa', 'resultados']) $(c).hidden = c !== id; }

// ---------- Partida ----------
let s = null, cuadro = 0, ocupado = false, bloqueo = null;
let carga = 0; // cambia con cada carga o cancelación: una carga vieja no puede iniciar la partida

/** Avance real: x va de 0 a 1 mientras llegan los datos; null si todavía no se puede medir. Decodificar no informa avance. */
function progreso(x) {
  const barra = $('carga'), midiendo = x != null, parte = midiendo ? x * 0.9 : 0;
  barra.classList.toggle('espera', !midiendo);
  if (midiendo) barra.setAttribute('aria-valuenow', Math.round(parte * 100)); else barra.removeAttribute('aria-valuenow');
  $('cargaBarra').style.setProperty('--p', parte);
  $('cargaTexto').textContent = !midiendo ? 'Buscando los instrumentos' : x < 1 ? `Cargando ${Math.round(parte * 100)} %` : 'Preparando el sonido';
}
function cancelarCarga() {
  if (s || !ocupado) return;
  carga++; ocupado = false;
  afinacion.parar();
  capa(null); mostrar('catalogo');
}

async function jugar(obra) {
  if (ocupado) return;
  ocupado = true;
  const mia = ++carga;
  pararPrevia(); for (const t of tarjetas.values()) reposo(t);
  tarjetas.get(obra).aviso.textContent = '';
  contexto().resume().catch(() => {}); // dentro del toque, antes de cualquier espera
  $('hudObra').textContent = obra.nombre;
  $('hudAutor').textContent = `${obra.compositor} · ${obra.instrumento}`;
  progreso(null);
  mostrar('partida'); capa('cargando');
  if (!estaLista(obra)) afinacion.iniciar();
  escena.limpiar(); escena.medir(); escena.g.clearRect(0, 0, escena.W, escena.H);
  try {
    const audio = await cargarGrabacion(obra, (x) => { if (mia === carga) progreso(x); });
    if (mia !== carga) return;
    tarjetas.get(obra).aviso.textContent = audio.aviso || '';
    await contexto().resume();
    await afinacion.parar(); // ya no suena cuando se fija el comienzo de la cuenta
    if (mia !== carga) return;
    const nivel = nivelDe(obra), t0 = contexto().currentTime + ESPERA, dur = obra.completa ? audio.buffer.duration : Math.min(audio.buffer.duration, obra.duracionS);
    reiniciarReloj();
    escena.anticipo = obra.completa ? Math.max(0, obra.notas[0].t - 1.5) : 0;
    // pos: segundo de la grabación en que se pausó. congelado: tiempo oído que se mantiene en pantalla hasta reanudar.
    s = { obra, audio, nivel, dur, t0, src: sonar(obra, audio, dur, t0, 0), juez: new Judge(obra.notas, precisionDe(nivel)), reserva: obra.id === 'capricho-rock' ? new ReservaAgitato() : obra.nivelUnico ? new ReservaVirtuosa() : new ReservaToques(), latencia: (latenciaMs() + (obra.compensacionMs || 0)) / 1000, pausada: false, pos: 0, congelado: null, antes: 0, lentos: 0, cuadros: 0, hito: 0, visto: {}, partida: obra.localOnly ? null : empezar() };
    olvidar();
    capa(null); $('hito').textContent = '';
    marcador();
    pedirPantalla();
    cuadro = requestAnimationFrame(pintar);
    if (document.hidden) pausar();
  } catch (e) {
    if (mia !== carga) return;
    afinacion.parar();
    s = null; mostrar('catalogo');
    tarjetas.get(obra).aviso.textContent = `No se pudo cargar la grabación (${e.message || e}). Tocá Jugar para reintentar.`;
  }
  ocupado = false;
}
function pedirPantalla() {
  if (!navigator.wakeLock || bloqueo) return;
  navigator.wakeLock.request('screen').then((b) => {
    if (!s || s.pausada) { b.release().catch(() => {}); return; }
    bloqueo = b; b.addEventListener('release', () => { if (bloqueo === b) bloqueo = null; });
  }).catch(() => {});
}
function soltarPantalla() { if (bloqueo) { bloqueo.release().catch(() => {}); bloqueo = null; } }
function cortar() {
  cancelAnimationFrame(cuadro);
  if (s) callar(s.src);
  soltarPantalla();
  $('seguir').hidden = true;
  const fin = s; s = null;
  return fin;
}

function pausar() {
  if (!s || s.pausada) return;
  // Si se pausa durante la cuenta para reanudar, se conserva la posición de la pausa anterior.
  if (s.congelado == null) {
    s.pos = contexto().currentTime - s.t0;
    s.congelado = audioEn(performance.now()) - s.t0;
    if (s.pos <= 0) { s.pos = 0; s.congelado = null; } // todavía no empezó: se repite la cuenta inicial
  }
  s.pausada = true;
  callar(s.src); s.src = null;
  cancelAnimationFrame(cuadro); soltarPantalla();
  capa('pausa'); $('continuar').focus();
}
async function reanudar() {
  if (!s || !s.pausada || ocupado) return;
  ocupado = true;
  const yo = s;
  try {
    await contexto().resume();
    if (s === yo) {
      reiniciarReloj();
      const T = contexto().currentTime + ESPERA;
      s.t0 = T - s.pos; // la música vuelve desde el mismo punto al terminar la cuenta
      s.src = sonar(s.obra, s.audio, s.dur, T, s.pos);
      s.pausada = false; s.antes = 0;
      capa(null); pedirPantalla();
      cuadro = requestAnimationFrame(pintar);
      if (document.hidden) pausar();
    }
  } catch (e) { /* sigue en pausa: se puede volver a intentar */ }
  ocupado = false;
}
function salir() { cortar(); capa(null); mostrar('catalogo'); }

function tocar(c, ms) {
  if (!s || s.pausada) return;
  const real = audioEn(ms) - s.t0;
  if (s.congelado != null && real < s.congelado) return;
  const t = real - s.latencia;
  if (t < -ANTICIPO || t > s.dur) return;
  const r = s.reserva.tocar(s.juez, c, t);
  escena.destello(c, r ? (r.perfect ? 'perfecto' : 'bien') : 'vacio');
  if (r && HITOS.includes(s.juez.combo)) celebrar(s.juez.combo);
}
function celebrar(n) {
  escena.hito();
  const h = $('hito');
  h.textContent = `Combo ${n}`;
  h.classList.remove('sube'); void h.offsetWidth; h.classList.add('sube');
}
// Solo se escribe en la página lo que cambió.
function poner(id, valor) { if (s.visto[id] !== valor) { s.visto[id] = valor; $(id).textContent = valor; } }
function marcador(real = 0) {
  const j = s.juez, total = j.perfect + j.good + j.miss, resta = Math.ceil(Math.max(0, s.dur - Math.max(0, real)));
  poner('puntos', miles(enPuntos(j.score, s.obra.id, s.nivel)));
  poner('mult', `×${j.mult()}`);
  poner('combo', String(j.combo));
  poner('precision', total ? porciento(j.accuracy()) : '—');
  poner('resta', `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}`);
  $('avance').style.transform = `scaleX(${Math.max(0, Math.min(1, real / s.dur))})`;
}
function pintar(ahora) {
  if (!s || s.pausada) return;
  medirReloj();
  let real = audioEn(performance.now()) - s.t0, cuenta = real < 0 ? Math.ceil(-real) : 0;
  if (s.congelado != null) {
    if (real < s.congelado) { cuenta = Math.max(1, Math.min(ESPERA, Math.ceil(s.congelado - real))); real = s.congelado; } else s.congelado = null;
  }
  const t = real - s.latencia;
  if (real > s.dur + 0.3) { terminar(); return; }
  for (const n of s.juez.update(t)) escena.destello(n.lane, 'fallo');
  const dt = Math.min(0.1, (ahora - (s.antes || ahora)) / 1000); s.antes = ahora;
  escena.pintar(t, s.juez.chart, cuenta, dt);
  marcador(real);
  const seguir = s.reserva.frena(t);
  if (s.visto.seguir !== seguir) { s.visto.seguir = seguir; $('seguir').hidden = !seguir; }
  // Si el celular no llega a unos 40 cuadros por segundo, se alivianan los gráficos una sola vez.
  if (s.cuadros < 90) { s.cuadros++; if (dt > 0.025) s.lentos++; if (s.cuadros === 90 && s.lentos > 45 && escena.calidad > 1.25) escena.aligerar(); }
  cuadro = requestAnimationFrame(pintar);
}

// ---------- Resultados ----------
/** Igual que los demás minijuegos: suma puntos de experiencia, el día jugado y el desafío del día. No interviene en el ranking. */
function sumarExperiencia(puntos, maxCombo) {
  try {
    appStorage.setItem('oefv-total', String((Number(appStorage.getItem('oefv-total')) || 0) + puntos));
    const logros = registerPlayDay().map((m) => `${m.icon} ${m.es}: +${m.xp} XP`);
    const diario = reportDailyResult({ game: 'ritmo', score: puntos, maxCombo });
    if (diario) logros.push(`Desafío del día cumplido: +${diario.xp} XP`);
    return logros.join(' · ');
  } catch (e) { return ''; }
}
function terminar() {
  s.juez.update(s.dur + 1);
  const { obra, nivel, juez: j, audio, partida } = cortar(), precision = j.accuracy(), clave = claveRecord(obra, nivel), previo = recordDe(obra, nivel), puntos = enPuntos(j.score, obra.id, nivel);
  const estrellas = ESTRELLAS.filter((x) => precision >= x).length, nuevo = audio.coincide && puntos > (previo ? previo.puntos : 0);
  let guardado = true;
  if (nuevo) { datos.records[clave] = { puntos, precision, combo: j.maxCombo }; guardado = persistir(); refrescar(obra); }
  $('resObra').textContent = `${obra.nombre} · ${NIVELES[nivel].label}`;
  $('estrellas').innerHTML = ESTRELLAS.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < estrellas ? 'si' : ''}" style="--i:${i}" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/></svg>`).join('');
  $('estrellas').setAttribute('aria-label', `${estrellas} de 5 estrellas`);
  $('resPuntos').textContent = miles(puntos);
  $('resRecord').textContent = !audio.coincide ? 'El audio no es idéntico al del patrón: puede no coincidir y el récord no se guarda.' : nuevo ? (guardado ? 'Nuevo récord personal' : 'Nuevo récord, pero no se pudo guardar en este celular') : `Tu récord: ${miles(previo ? previo.puntos : 0)}`;
  $('resRecord').classList.toggle('oro', nuevo);
  // Una sola vez por partida terminada, y solo si el audio es el del patrón.
  $('resOnline').textContent = '';
  $('resLogros').textContent = !obra.localOnly && audio.coincide && puntos > 0 ? sumarExperiencia(puntos, j.maxCombo) : '';
  if (obra.localOnly) $('resOnline').textContent = 'Ensayo local: récord personal; el ranking de esta obra aún no está habilitado.';
  else if (audio.coincide) enviar({ partida, obra: obra.id, nivel, notas: j.chart.length, perfectos: j.perfect, buenos: j.good, puntos }, (texto) => { $('resOnline').textContent = texto; });
  $('resPrecision').textContent = porciento(precision);
  $('resCombo').textContent = j.maxCombo;
  $('resAciertos').textContent = j.perfect + j.good;
  $('resDetalle').textContent = `${j.perfect} perfectos · ${j.good} bien`;
  $('resErrores').textContent = j.miss;
  const e = j.errors, medio = e.length ? e.reduce((a, b) => a + b, 0) / e.length : 0;
  $('resPromedio').textContent = e.length ? `En promedio tocaste ${Math.abs(medio).toFixed(0)} ms ${medio < 0 ? 'antes' : 'después'}.` : '';
  // Mientras la compensación del Capricho sea provisional, se muestran los datos para ajustarla.
  if (obra.compensacionMs) $('resPromedio').textContent += ` Sincronización: calibración ${latenciaMs()} ms + provisional ${obra.compensacionMs} ms. Audio: ${retrasoSalida()}.`;
  $('repetir').onclick = () => jugar(obra);
  capa('resultados'); $('repetir').focus();
}

// ---------- Controles ----------
$('cv').addEventListener('pointerdown', (ev) => {
  ev.preventDefault();
  const r = $('cv').getBoundingClientRect();
  tocar(escena.carrilEn(ev.clientX - r.left, ev.clientY - r.top), ev.timeStamp);
});
$('partida').addEventListener('contextmenu', (ev) => ev.preventDefault());
window.addEventListener('keydown', (ev) => {
  if (ev.repeat || !s) return;
  if (ev.key === 'Escape') { if (s.pausada) reanudar(); else pausar(); return; }
  const c = ['d', 'f', 'j', 'k'].indexOf(ev.key.toLowerCase());
  if (c >= 0) tocar(c, ev.timeStamp);
});
$('cancelar').onclick = cancelarCarga;
$('pausar').onclick = pausar;
$('continuar').onclick = reanudar;
$('reiniciar').onclick = () => { if (ocupado || !s) return; const { obra } = cortar(); jugar(obra); };
$('salir').onclick = salir;
$('volver').onclick = salir;
window.addEventListener('resize', () => { if (document.body.dataset.vista === 'partida') { escena.medir(); if (s?.pausada) escena.pintar((s.congelado ?? -ESPERA) - s.latencia, s.juez.chart, 0, 0); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { afinacion.parar(0); pararPrevia(); pausar(); } });
window.addEventListener('pagehide', () => { afinacion.parar(0); pararPrevia(); pausar(); });
prepararCalibracion();
