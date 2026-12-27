// Ritmo 2.0 · motor piloto (DEV, R1.3). Una sola lista de eventos alimenta audio, notas jugables y batuta.
// Reloj maestro: AudioContext. Este módulo no toca main.js, rankings ni el almacenamiento del juego.

const NOTE_INDEX = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export function noteToMidi(name) {
  const m = /^([A-G]#?)(-?\d)$/.exec(name);
  if (!m) throw new Error('Nota inválida: ' + name);
  return 12 * (Number(m[2]) + 1) + NOTE_INDEX[m[1]];
}
export const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const EPS = 1e-6;
const isInt = (x) => Math.abs(x - Math.round(x)) < EPS;

function parsePhrase(str, startBeat, compas, name) {
  const out = [];
  let beat = startBeat;
  const bars = str.split('|');
  bars.forEach((bar, i) => {
    let barLen = 0;
    bar.trim().split(/\s+/).forEach((tok) => {
      const [n, d] = tok.split(':');
      const dur = d ? Number(d) : 1;
      out.push({ beat, dur, midi: noteToMidi(n), barInPhrase: i });
      beat += dur; barLen += dur;
    });
    if (Math.abs(barLen - compas) > EPS) throw new Error(`Frase ${name}, compás ${i + 1}: suma ${barLen} pulsos (se esperaban ${compas})`);
  });
  return { notes: out, bars: bars.length };
}

/** Arreglo orquestal. Cada evento: { beat, dur, midi, inst, vel, role, sec, bar } */
export function buildArrangement(obra, frases, armonia, acordes) {
  const { bpm, compas } = obra;
  const beatS = 60 / bpm;
  const events = [];
  const sections = [];
  const phraseStarts = [];
  let beat = 0;
  const add = (e) => events.push(e);
  const pad = (ch, b, d, inst, vel, sec) => acordes[ch].pad.forEach((m) => add({ beat: b, dur: d, midi: m, inst, vel, role: 'pad', sec }));
  for (const s of obra.forma) {
    sections.push({ id: s.id, name: s.nombre, beat, bar: beat / compas + 1 });
    if (s.id === 'intro') {
      for (let bar = 0; bar < s.compases; bar++) {
        const b0 = beat + bar * compas;
        pad('D', b0, compas, 'horn', 0.3, s.id);
        for (let q = 0; q < compas; q++) add({ beat: b0 + q, dur: 0.9, midi: 50, inst: 'cello', vel: q ? 0.38 : 0.55, role: 'bass', sec: s.id });
        add({ beat: b0, dur: 1, midi: 38, inst: 'timp', vel: 0.55, role: 'timp', sec: s.id });
      }
      beat += s.compases * compas;
      continue;
    }
    const orq = s.orquesta;
    for (const fk of s.frases) {
      phraseStarts.push({ beat, phrase: fk, sec: s.id });
      const { notes, bars } = parsePhrase(frases[fk], beat, compas, fk);
      notes.forEach((n) => {
        const base = { ...n, sec: s.id, phrase: fk, role: 'melody' };
        add({ ...base, inst: 'violin', vel: orq === 'tutti' ? 0.62 : 0.55 });
        if (orq !== 'cuerdas') add({ ...base, midi: n.midi + 12, inst: 'flute', vel: orq === 'tutti' ? 0.36 : 0.42, role: 'double' });
      });
      armonia[fk].forEach((halves, bi) => {
        const b0 = beat + bi * compas;
        const lastBar = bi === bars - 1;
        halves.forEach((ch, h) => {
          const hb = b0 + h * (compas / 2);
          const A = acordes[ch];
          if (orq === 'cuerdas') {
            pad(ch, hb, compas / 2, 'viola', 0.24, s.id);
            add({ beat: hb, dur: compas / 2 - 0.1, midi: A.bajo + 12, inst: 'cello', vel: 0.45, role: 'bass', sec: s.id });
          } else {
            for (let q = 0; q < 2; q++) {
              add({ beat: hb + q, dur: 0.85, midi: A.bajo + (q ? 12 : 0), inst: 'cello', vel: 0.48, role: 'bass', sec: s.id });
              // Contratiempo: corchea corta de viola en el "y" de cada pulso.
              add({ beat: hb + q + 0.5, dur: 0.3, midi: A.pad[1] + 12, inst: 'viola', vel: 0.34, role: 'offbeat', sec: s.id });
            }
            if (orq === 'tutti') {
              // Síncopa de cornos: ataque en el "y" del 1.º pulso de cada medio compás, ligado.
              A.pad.forEach((m, k) => add({ beat: hb + 0.5, dur: 1.5, midi: m, inst: 'horn', vel: 0.26, role: k === 2 ? 'synco' : 'pad', sec: s.id }));
            } else pad(ch, hb, compas / 2, 'viola', 0.16, s.id);
          }
        });
        if (orq === 'tutti') add({ beat: b0, dur: 1, midi: halves[0] === 'A' ? 33 : 38, inst: 'timp', vel: bi === 0 ? 0.75 : 0.5, role: 'timp', sec: s.id });
        // Relleno en semicorcheas (tutti, último compás de la frase, pulso 3) que lleva a la frase siguiente.
        if (orq === 'tutti' && lastBar && fk !== 'CODA') {
          acordes[halves[1]].relleno.forEach((m, k) => add({ beat: b0 + 2 + k * 0.25, dur: 0.25, midi: m, inst: 'flute', vel: 0.4, role: 'fill16', sec: s.id }));
        }
      });
      beat += bars * compas;
    }
  }
  events.sort((a, b) => a.beat - b.beat);
  events.forEach((e) => { e.bar = Math.floor(e.beat / compas) + 1; });
  return { events, totalBeats: beat, beatS, durationS: beat * beatS + 1.5, sections, phraseStarts, compas, bars: beat / compas };
}

// ---------- Mapa jugable (determinista, igual para todos) ----------
// Cuerdas: 0 SOL · 1 RE · 2 LA · 3 MI. La altura real decide la cuerda (grave → izquierda).
export function laneOf(midi) {
  const pc = midi % 12;
  if (midi < 60 || pc === 2) return 0; // La3, Re
  if (pc === 4) return 1; // Mi
  if (pc === 6 || pc === 1) return 2; // Fa#, Do#
  return 3; // Sol, La
}
// Fácil pensado para niños y principiantes: ventanas amplias y muchas vidas.
export const DIFICULTADES = {
  facil: { label: 'Fácil', perfectMs: 70, goodMs: 140, missMs: 180, lives: 12 },
  medio: { label: 'Medio', perfectMs: 45, goodMs: 90, missMs: 120, lives: 8 },
  dificil: { label: 'Difícil', perfectMs: 30, goodMs: 60, missMs: 90, lives: 5 },
};

// Qué toca cada dificultad en cada sección: la exigencia crece por secciones, nunca al azar.
const PLAN = {
  facil: {
    expo: { melody: 'tiempos13' }, des: { melody: 'pulsos' }, tutti: { melody: 'pulsos' }, coda: { melody: 'pulsos' },
  },
  medio: {
    expo: { melody: 'pulsos' }, des: { melody: 'todo', offbeat: 'cadencias' },
    tutti: { melody: 'todo', offbeat: 'cadencias', dobles: 'frase' }, coda: { melody: 'todo', dobles: 'final' },
  },
  dificil: {
    expo: { melody: 'todo' }, des: { melody: 'todo', offbeat: 'huecos' },
    tutti: { melody: 'todo', offbeat: 'huecos', synco: true, fill16: true, dobles: 'compas' }, coda: { melody: 'todo', dobles: 'compas' },
  },
};

export function buildChart(arr, dif) {
  const plan = PLAN[dif];
  const C = arr.compas;
  const melody = arr.events.filter((e) => e.role === 'melody');
  const melodyAt = (beat) => { let m = melody[0]; for (const n of melody) { if (n.beat <= beat + EPS) m = n; else break; } return m; };
  const sounding = (beat) => melody.some((n) => Math.abs(n.beat - beat) < EPS);
  const cand = [];
  for (const n of melody) {
    const p = plan[n.sec]; if (!p) continue;
    const onBeat = isInt(n.beat);
    const pos = ((n.beat % C) + C) % C;
    if (p.melody === 'tiempos13' && !(onBeat && (pos === 0 || pos === 2))) continue;
    if (p.melody === 'pulsos' && !onBeat) continue;
    const lane = laneOf(n.midi);
    cand.push({ beat: n.beat, lane, kind: 'melodía', strong: pos === 0 });
    const lastOfCoda = n.sec === 'coda' && n === melody[melody.length - 1];
    if ((p.dobles === 'compas' && pos === 0) || (p.dobles === 'frase' && arr.phraseStarts.some((s) => Math.abs(s.beat - n.beat) < EPS)) || ((p.dobles === 'final' || p.dobles === 'compas') && lastOfCoda)) {
      cand.push({ beat: n.beat, lane: lane >= 2 ? 0 : 3, kind: 'acorde', strong: true });
    }
  }
  for (const e of arr.events) {
    const p = plan[e.sec]; if (!p) continue;
    const ref = melodyAt(e.beat);
    const contrast = (laneOf(ref.midi) + 2) % 4;
    if (e.role === 'offbeat' && p.offbeat) {
      // Cadencias: solo donde la melodía sostiene una blanca (el contratiempo rellena el silencio melódico).
      const held = ref.dur >= 2 && e.beat > ref.beat && e.beat < ref.beat + ref.dur;
      if (p.offbeat === 'cadencias' && !held) continue;
      if (p.offbeat === 'huecos' && sounding(e.beat)) continue;
      cand.push({ beat: e.beat, lane: contrast, kind: 'contratiempo', strong: false });
    }
    if (e.role === 'synco' && p.synco) cand.push({ beat: e.beat, lane: contrast, kind: 'síncopa', strong: false });
    if (e.role === 'fill16' && p.fill16) cand.push({ beat: e.beat, lane: laneOf(e.midi), kind: 'semicorchea', strong: false });
  }
  cand.sort((a, b) => a.beat - b.beat || a.lane - b.lane);
  // Limpieza: sin duplicados y sin dos notas en la misma cuerda a menos de una semicorchea.
  const out = [];
  const lastByLane = [-9, -9, -9, -9];
  for (const c of cand) {
    if (c.beat - lastByLane[c.lane] < 0.25 - EPS) continue;
    if (out.filter((o) => Math.abs(o.beat - c.beat) < EPS).length >= 2) continue; // máx. 2 cuerdas a la vez
    lastByLane[c.lane] = c.beat;
    out.push(c);
  }
  return out.map((c, i) => ({ ...c, id: i, t: c.beat * arr.beatS, bar: Math.floor(c.beat / C) + 1 }));
}
export function chartSummary(chart) {
  const by = {}; chart.forEach((c) => { by[c.kind] = (by[c.kind] || 0) + 1; });
  const times = new Map(); chart.forEach((c) => times.set(c.beat, (times.get(c.beat) || 0) + 1));
  return { notas: chart.length, porTipo: by, simultaneas: [...times.values()].filter((v) => v > 1).length };
}
export function maxScore(chart) { let s = 0; chart.forEach((_, i) => { s += 100 * Math.min(4, 1 + Math.floor(i / 10)); }); return s; }

// ---------- Sonido: muestras VSCO-2 CE (CC0) con respaldo sintetizado ----------
export const SAMPLE_PLAN = {
  violin: ['A3', 'C4', 'D#4', 'F#4', 'A4', 'C5'],
  viola: ['C3', 'D#3', 'F#3', 'A3', 'C4'],
  cello: ['D2', 'F2', 'A2', 'C3', 'D#3', 'F#3'],
  horn: ['A2', 'C3', 'D#3', 'F#3', 'A3', 'C4'],
  flute: ['F#4', 'A4', 'C5', 'D#5', 'F#5', 'A5'],
  timp: ['A1', 'D2'],
};
export async function loadSamples(ac, baseUrl) {
  const bank = {}, status = {};
  for (const [inst, notes] of Object.entries(SAMPLE_PLAN)) {
    const list = [];
    for (const n of notes) {
      try {
        const r = await fetch(`${baseUrl}${inst}-${n.replace('#', 's')}.mp3?rosebud-optional`);
        if (!r.ok) throw new Error();
        const data = await r.arrayBuffer();
        const buf = await new Promise((res, rej) => { const p = ac.decodeAudioData(data, res, rej); if (p && p.then) p.then(res, rej); });
        list.push({ midi: noteToMidi(n), buf });
      } catch (e) { /* falta: el instrumento usa el sintetizador */ }
    }
    status[inst] = `${list.length}/${notes.length}`;
    if (list.length === notes.length) bank[inst] = list;
  }
  return { bank, status };
}
function envGain(ac, dest, t, dur, vel, attack, release) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + attack);
  g.gain.setValueAtTime(vel, t + Math.max(attack, dur));
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack, dur) + release);
  g.connect(dest);
  return { g, end: t + Math.max(attack, dur) + release + 0.02 };
}
const SYNTH = {
  violin: { waves: ['sawtooth', 'sawtooth'], detune: 7, cutoff: 2600, attack: 0.06, release: 0.25, level: 0.16 },
  viola: { waves: ['sawtooth', 'triangle'], detune: 6, cutoff: 1500, attack: 0.03, release: 0.18, level: 0.09 },
  cello: { waves: ['sawtooth', 'sawtooth'], detune: 5, cutoff: 1100, attack: 0.04, release: 0.22, level: 0.15 },
  horn: { waves: ['triangle', 'sawtooth'], detune: 3, cutoff: 850, attack: 0.06, release: 0.35, level: 0.1 },
  flute: { waves: ['sine', 'triangle'], detune: 2, cutoff: 3500, attack: 0.03, release: 0.15, level: 0.13 },
  violinStac: { waves: ['sawtooth', 'sawtooth'], detune: 7, cutoff: 2600, attack: 0.012, release: 0.09, level: 0.16 },
  // Timbres sintetizados propios (sin muestras en SAMPLE_PLAN).
  oboe: { waves: ['sawtooth', 'triangle'], detune: 2, cutoff: 2300, attack: 0.04, release: 0.2, level: 0.15 },
  trumpet: { waves: ['sawtooth', 'sawtooth'], detune: 3, cutoff: 2900, attack: 0.025, release: 0.14, level: 0.13 },
  celesta: { waves: ['sine', 'triangle'], detune: 2, cutoff: 6000, attack: 0.004, release: 0.9, level: 0.24 },
  pizz: { waves: ['triangle', 'sawtooth'], detune: 3, cutoff: 1700, attack: 0.004, release: 0.2, level: 0.24 },
};
export function scheduleEvent(ac, dest, bank, ev, t, beatS) {
  const dur = ev.dur * beatS;
  const samples = bank[ev.inst];
  let best = samples && samples[0];
  if (samples) for (const s of samples) if (Math.abs(s.midi - ev.midi) < Math.abs(best.midi - ev.midi)) best = s;
  // Una nota sin `buf` es un respaldo previsto (RESPALDO en sampler.js): esa nota suena con el sintetizador.
  if (best && best.buf) {
    const src = ac.createBufferSource();
    src.buffer = best.buf;
    src.playbackRate.value = Math.pow(2, (ev.midi - best.midi) / 12);
    const isTimp = ev.inst === 'timp';
    const { g, end } = envGain(ac, dest, t, isTimp ? 1.2 : dur, ev.vel * 0.9, 0.01, isTimp ? 0.4 : (ev.rel ?? 0.25));
    src.connect(g); src.start(t);
    src.stop(Math.min(end, t + best.buf.duration / src.playbackRate.value));
    return;
  }
  if (ev.inst === 'timp') {
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(midiToHz(ev.midi) * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(midiToHz(ev.midi), t + 0.08);
    const { g, end } = envGain(ac, dest, t, 0.05, ev.vel * 0.55, 0.004, 0.9);
    o.connect(g); o.start(t); o.stop(end);
    return;
  }
  const p = SYNTH[ev.inst];
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(p.cutoff * 0.55, t);
  const attack = ev.att ?? p.attack; // las notas rápidas piden un ataque más corto (ver arreglo.js)
  f.frequency.linearRampToValueAtTime(p.cutoff, t + attack * 1.5);
  const { g, end } = envGain(ac, dest, t, dur, ev.vel * p.level, attack, ev.rel ?? p.release);
  f.connect(g);
  p.waves.forEach((w, i) => {
    const o = ac.createOscillator();
    o.type = w; o.frequency.value = midiToHz(ev.midi); o.detune.value = (i ? 1 : -1) * p.detune;
    o.connect(f); o.start(t); o.stop(end);
  });
}
function masterChain(ac) {
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 3;
  const out = ac.createGain(); out.gain.value = 0.9;
  comp.connect(out); out.connect(ac.destination);
  comp.outNode = out;
  return comp;
}
export async function prerender(arr, bank, sampleRate) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const oac = new OAC(1, Math.ceil(arr.durationS * sampleRate), sampleRate);
  const dest = masterChain(oac);
  const t0 = performance.now();
  for (const ev of arr.events) scheduleEvent(oac, dest, bank, ev, ev.beat * arr.beatS, arr.beatS);
  const buf = await new Promise((res, rej) => {
    oac.oncomplete = (e) => res(e.renderedBuffer);
    const p = oac.startRendering();
    if (p && p.then) p.then(res, rej);
  });
  return { buffer: buf, renderMs: performance.now() - t0 };
}

/**
 * Reproductor con reloj común y pausa exacta.
 * t0 = instante del AudioContext que corresponde al pulso 0. Pausa: se corta el audio y se guarda la posición;
 * al reanudar se fija un t0 nuevo para que la posición continúe exactamente tras la cuenta 3-2-1.
 */
export class Conductor {
  constructor(ac, arr, { mode, bank, buffer, calibrationMs = 0 }) {
    Object.assign(this, { ac, arr, mode, bank, buffer, calibrationMs });
    this.stats = { late: 0, scheduled: 0, maxTickGapMs: 0 };
    this.paused = false;
    this.freezeAt = null;
    this.lastT = -Infinity;
  }
  start(delay = 1.5) { this._play(this.ac.currentTime + delay, 0); }
  _play(T, P) {
    const ac = this.ac;
    this.dest = masterChain(ac);
    this.t0 = T - P;
    if (this.mode === 'prerender') {
      this.src = ac.createBufferSource();
      this.src.buffer = this.buffer; this.src.connect(this.dest); this.src.start(T, P);
    } else {
      const ev = this.arr.events;
      this.next = 0;
      while (this.next < ev.length && ev[this.next].beat * this.arr.beatS < P - EPS) this.next++;
      this.lastTick = performance.now();
      const tick = () => {
        const now = performance.now();
        this.stats.maxTickGapMs = Math.max(this.stats.maxTickGapMs, now - this.lastTick);
        this.lastTick = now;
        const horizon = ac.currentTime + 0.25;
        while (this.next < ev.length && this.t0 + ev[this.next].beat * this.arr.beatS < horizon) {
          const t = this.t0 + ev[this.next].beat * this.arr.beatS;
          if (t < ac.currentTime - 0.005) this.stats.late++;
          scheduleEvent(ac, this.dest, this.bank, ev[this.next], Math.max(t, ac.currentTime), this.arr.beatS);
          this.stats.scheduled++; this.next++;
        }
      };
      tick();
      this.timer = setInterval(tick, 25);
    }
  }
  _cut() {
    clearInterval(this.timer);
    if (this.src) { try { this.src.stop(); } catch (e) { /* ya detenido */ } this.src = null; }
    // Desconectar la salida silencia también las notas ya programadas por adelantado.
    try { this.dest.outNode.disconnect(); this.dest.disconnect(); } catch (e) { /* nada */ }
  }
  _raw() {
    const ac = this.ac;
    const ct = ac.currentTime - this.t0 - (ac.outputLatency || ac.baseLatency || 0) - this.calibrationMs / 1000;
    const ts = ac.getOutputTimestamp ? ac.getOutputTimestamp() : null;
    if (ac.state === 'running' && ts && ts.performanceTime > 0) {
      const v = ts.contextTime + (performance.now() - ts.performanceTime) / 1000 - this.t0 - this.calibrationMs / 1000;
      if (Math.abs(v - ct) < 0.08) return v;
    }
    return ct;
  }
  /** Tiempo de canción percibido. Congelado en pausa y durante la cuenta regresiva; nunca retrocede. */
  songTime() {
    if (this.paused) return this.pausedSong;
    let t = this._raw();
    if (this.freezeAt != null) { if (t < this.freezeAt) return this.freezeAt; this.freezeAt = null; }
    if (t < this.lastT && this.lastT - t < 0.03) t = this.lastT; // evita micro-retrocesos visuales
    this.lastT = t;
    return t;
  }
  /** Tiempo de canción de un toque, o null si el juego no está corriendo (pausa o cuenta). */
  songTimeAtEvent(ev) {
    if (this.paused || this.freezeAt != null) return null;
    const ac = this.ac;
    const ts = ac.getOutputTimestamp ? ac.getOutputTimestamp() : null;
    const ageS = Math.max(0, (performance.now() - (ev && ev.timeStamp ? ev.timeStamp : performance.now())) / 1000);
    const fallback = this._raw() - ageS;
    if (ts && ts.performanceTime > 0 && ev && ev.timeStamp) {
      const v = ts.contextTime + (ev.timeStamp - ts.performanceTime) / 1000 - this.t0 - this.calibrationMs / 1000;
      if (Math.abs(v - fallback) < 0.08) return v;
    }
    return fallback;
  }
  get counting() { return this.freezeAt != null; }
  pause() {
    if (this.paused) return null;
    this.pausedSong = this.songTime();
    // Si se pausa durante la cuenta 3-2-1, se conserva la posición de la pausa anterior.
    if (this.freezeAt == null) this.pausePos = Math.max(0, this.ac.currentTime - this.t0);
    this.freezeAt = null;
    this._cut();
    this.paused = true;
    return this.pausedSong;
  }
  /** Llamar desde un gesto del usuario (iOS). La música vuelve a sonar justo al terminar la cuenta. */
  resume(countS = 3) {
    if (!this.paused) return;
    if (this.ac.state !== 'running') this.ac.resume();
    this.paused = false;
    this.freezeAt = this.pausedSong;
    this.resumeAtPerf = performance.now() + countS * 1000;
    this._play(this.ac.currentTime + countS, this.pausePos);
  }
  stop() { this._cut(); }
}

// ---------- Juicio y puntaje (versión de puntuación: ritmo2-v1) ----------
export const SCORE_VERSION = 'ritmo2-v1';
export class Judge {
  constructor(chart, dif) {
    this.chart = chart.map((n) => ({ ...n, state: 'pending' }));
    this.w = DIFICULTADES[dif];
    Object.assign(this, { score: 0, combo: 0, maxCombo: 0, perfect: 0, good: 0, miss: 0, lives: this.w.lives, errors: [] });
  }
  mult() { return Math.min(4, 1 + Math.floor(this.combo / 10)); }
  hit(lane, songT) {
    if (songT == null) return null;
    let best = null;
    for (const n of this.chart) {
      if (n.state !== 'pending' || n.lane !== lane) continue;
      const d = (songT - n.t) * 1000;
      if (Math.abs(d) <= this.w.goodMs && (!best || Math.abs(d) < Math.abs(best.d))) best = { n, d };
    }
    if (!best) return null;
    const perfect = Math.abs(best.d) <= this.w.perfectMs;
    best.n.state = perfect ? 'perfect' : 'good';
    this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.score += (perfect ? 100 : 50) * this.mult();
    perfect ? this.perfect++ : this.good++;
    this.errors.push(best.d);
    return { note: best.n, perfect, deltaMs: best.d };
  }
  update(songT) {
    const missed = [];
    for (const n of this.chart) {
      if (n.state === 'pending' && (songT - n.t) * 1000 > this.w.missMs) { n.state = 'miss'; this.miss++; this.combo = 0; this.lives = Math.max(0, this.lives - 1); missed.push(n); }
    }
    return missed;
  }
  accuracy() { const t = this.perfect + this.good + this.miss; return t ? (this.perfect + this.good * 0.5) / t : 0; }
}
