// RITMO SINFÓNICO · «Medir con 12 clics». Es la misma medición aprobada del editor de patrones (tools/ritmo2-editor.html).
import { contexto, medirReloj, reiniciarReloj, audioEn, latenciaMs, guardarLatencia, pararPrevia } from './audio.js';

const PERIODO = 0.6, CLICS = 12;
const $ = (id) => document.getElementById(id);
const mostrarLatencia = () => { $('latencia').textContent = `${latenciaMs()} ms`; };
let terminar = null, empezando = false;

async function medir() {
  if (terminar || empezando) return;
  empezando = true;
  pararPrevia();
  const a = contexto();
  try { await a.resume(); } catch (e) { $('calTxt').textContent = 'No se pudo activar el sonido. Probá de nuevo.'; return; } finally { empezando = false; }
  reiniciarReloj();
  const t0 = a.currentTime + 1, toques = [], clics = [];
  for (let i = 0; i < CLICS; i++) {
    const o = a.createOscillator(), v = a.createGain(), t = t0 + i * PERIODO;
    o.frequency.value = i % 4 ? 1175 : 1760;
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.4, t + 0.002); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(v).connect(a.destination); o.start(t); o.stop(t + 0.06); clics.push(o);
  }
  $('calTxt').textContent = '';
  $('calibrando').hidden = false;
  $('menu').inert = true;
  const reloj = setInterval(medirReloj, 16);
  const alTocar = (ev) => { const x = audioEn(ev.timeStamp) - t0, k = Math.round(x / PERIODO); if (k >= 0 && k < CLICS) toques.push((x - k * PERIODO) * 1000); };
  $('calibrando').addEventListener('pointerdown', alTocar);
  const fin = setTimeout(() => terminar(false), (1 + CLICS * PERIODO + 0.6) * 1000);
  terminar = (cancelada) => {
    clearInterval(reloj); clearTimeout(fin);
    $('calibrando').removeEventListener('pointerdown', alTocar);
    $('calibrando').hidden = true; $('menu').inert = false;
    terminar = null;
    if (cancelada) { clics.forEach((o) => { try { o.stop(); } catch (e) { /* ya terminó */ } }); return; }
    const util = toques.slice(2).sort((x, y) => x - y);
    if (util.length < 6) $('calTxt').textContent = 'Hubo pocos toques. Probá de nuevo.';
    else {
      const ms = Math.round(util[util.length >> 1]);
      $('calTxt').textContent = guardarLatencia(ms) ? `Listo: ${ms} ms.` : 'No se pudo guardar la medición en este celular.';
    }
    mostrarLatencia();
  };
}

export function prepararCalibracion() {
  mostrarLatencia();
  $('calibrar').onclick = medir;
  $('calCancelar').onclick = () => terminar?.(true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) terminar?.(true); });
}
