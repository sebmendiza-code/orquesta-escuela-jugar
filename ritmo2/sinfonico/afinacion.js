// RITMO SINFÓNICO · sonido de la pantalla de carga («Afinando la orquesta...»).
// Usa un elemento de audio propio, separado del AudioContext: no interviene en el reloj de la partida.
const URL_AFINACION = '../assets/afinando_la_orquesta.mp3';
const VOLUMEN = 0.55, ENTRA_S = 0.35, SALE_S = 0.8; // entrada y salida suaves en cada repetición

// main.js anota acá el botón 🔊 del menú. Sin dato, el sonido está activado.
const sonidoActivo = () => { try { return sessionStorage.getItem('oefv-muted') !== '1'; } catch (e) { return true; } };

let audio = null, reloj = 0, turno = 0;
function crear() {
  if (audio) return;
  audio = new Audio(URL_AFINACION);
  audio.preload = 'auto'; audio.loop = true;
}
if (sonidoActivo()) crear(); // se descarga antes de que haga falta

function envolvente() {
  const t = audio.currentTime, resta = Number.isFinite(audio.duration) ? audio.duration - t : SALE_S;
  audio.volume = VOLUMEN * Math.max(0, Math.min(1, t / ENTRA_S, resta / SALE_S));
}

/** Llamar dentro del toque que inicia la carga. */
export function iniciar() {
  if (!sonidoActivo()) return;
  crear();
  turno++; clearInterval(reloj);
  if (audio.error) audio.load(); // la descarga anterior falló: se reintenta
  audio.volume = 0;
  try { audio.currentTime = 0; } catch (e) { /* todavía sin datos */ }
  audio.play().catch(() => { /* sin sonido de carga: el juego sigue */ });
  reloj = setInterval(envolvente, 40);
}

/** Apaga con un fundido breve. La promesa termina cuando ya no suena; si no sonaba, enseguida. */
export function parar(ms = 220) {
  if (!reloj) return Promise.resolve();
  clearInterval(reloj); reloj = 0;
  const mio = ++turno, desde = audio.volume, inicio = performance.now();
  if (audio.paused || !desde || !ms) { audio.pause(); return Promise.resolve(); }
  return new Promise((listo) => {
    const paso = setInterval(() => {
      const k = 1 - (performance.now() - inicio) / ms;
      if (mio === turno && k > 0) { audio.volume = desde * Math.min(1, k); return; }
      clearInterval(paso);
      if (mio === turno) audio.pause();
      listo();
    }, 20);
  });
}
