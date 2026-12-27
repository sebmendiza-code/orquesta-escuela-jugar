// «Aprendé a dirigir»: escuela interactiva de iniciación a la dirección orquestal.
// Módulo independiente: dibuja con los helpers del juego (host) y guarda su progreso en una clave local propia.
// No usa puntajes, vidas, ranking ni penalizaciones.
import { getLang } from './i18n.js';
import { appStorage } from './app-storage.js';

const L = (es, en) => (getLang() === 'en' ? en : es);
const STORE_KEY = 'oefv-escuela-direccion';
const STAGE_KEYS = ['observa', 'aprende', 'practica', 'dirige'];
const STAGE_LABEL = { observa: ['👀 Observá', '👀 Watch'], aprende: ['📖 Aprendé', '📖 Learn'], practica: ['✋ Practicá', '✋ Practice'], dirige: ['🎼 Dirigí', '🎼 Conduct'] };

// ---------- Esquemas de dirección (vista del director, mano derecha) ----------
// Coordenadas normalizadas dentro de la zona (0,0 arriba-izquierda). seg[i] = puntos de control
// de la curva que va del ictus i al ictus siguiente: rebote hacia arriba y caída hacia el próximo tiempo.
const PATTERNS = {
  1: {
    ictus: [[0.5, 0.8]],
    seg: [[[0.56, 0.08], [0.44, 0.08]]],
    labels: [['ABAJO · ARRIBA', 'DOWN · UP']],
  },
  2: {
    ictus: [[0.5, 0.8], [0.64, 0.7]],
    seg: [[[0.55, 0.5], [0.67, 0.5]], [[0.64, 0.04], [0.5, 0.04]]],
    labels: [['ABAJO', 'DOWN'], ['ARRIBA', 'UP']],
  },
  3: {
    ictus: [[0.5, 0.8], [0.84, 0.68], [0.62, 0.42]],
    seg: [[[0.56, 0.56], [0.8, 0.5]], [[0.9, 0.5], [0.66, 0.28]], [[0.58, 0.04], [0.5, 0.04]]],
    labels: [['ABAJO', 'DOWN'], ['AFUERA', 'OUT'], ['ARRIBA', 'UP']],
  },
  4: {
    ictus: [[0.5, 0.8], [0.2, 0.66], [0.84, 0.66], [0.62, 0.4]],
    seg: [[[0.54, 0.58], [0.24, 0.48]], [[0.17, 0.5], [0.72, 0.48]], [[0.9, 0.5], [0.66, 0.27]], [[0.58, 0.03], [0.5, 0.03]]],
    labels: [['ABAJO', 'DOWN'], ['ADENTRO', 'IN'], ['AFUERA', 'OUT'], ['ARRIBA', 'UP']],
  },
};

// Tempo de las pistas orquestales originales (sincronizadas con el pulso desde t = 0).
const TRACK_BPM = { 2: 80, 3: 72, 4: 64 };

const LESSONS = [
  {
    id: 'funcion', meter: 1, track: 2, ready: true,
    title: ['La función del director', 'The conductor’s role'],
    slides: [
      ['El director une a la orquesta: marca el pulso, el tempo y el carácter para que todos toquen juntos.', 'The conductor unites the orchestra: they show the pulse, the tempo and the character so everyone plays together.'],
      ['La mano derecha (con la batuta) marca el tiempo. La izquierda suele indicar entradas, dinámicas y expresión.', 'The right hand (with the baton) beats time. The left hand usually shows entrances, dynamics and expression.'],
      ['Antes del ensayo estudia la partitura completa y decide tempo, dinámicas y fraseo. Los músicos lo miran para respirar y empezar juntos.', 'Before rehearsal they study the full score and decide tempo, dynamics and phrasing. Musicians watch them to breathe and start together.'],
    ],
  },
  {
    id: 'pulso', meter: 1, track: 2, ready: true,
    title: ['El pulso y el ictus', 'Pulse and ictus'],
    slides: [
      ['El pulso es la pulsación regular de la música, como los latidos del corazón.', 'The pulse is the steady beat of music, like a heartbeat.'],
      ['El ictus es el punto exacto donde cae cada tiempo: la batuta baja, «toca» un punto imaginario y rebota.', 'The ictus is the exact point where each beat lands: the baton falls, “touches” an imaginary point and rebounds.'],
      ['Un buen ictus es claro: la batuta acelera al caer, marca el punto y sube relajada. La regularidad entre ictus es el pulso que sigue la orquesta.', 'A good ictus is clear: the baton speeds up as it falls, marks the point and rises relaxed. Even spacing between ictuses is the pulse the orchestra follows.'],
    ],
  },
  {
    id: 'dos', meter: 2, track: 2, ready: true,
    title: ['Esquema en 2/4', 'Beating 2/4'],
    slides: [
      ['El 2/4 tiene dos tiempos por compás: el 1 es fuerte y el 2 es débil.', '2/4 has two beats per bar: beat 1 is strong and beat 2 is weak.'],
      ['Tiempo 1: caída vertical hacia abajo y rebote. Tiempo 2: una caída más pequeña, apenas hacia afuera, y subida al punto de partida.', 'Beat 1: a vertical fall and rebound. Beat 2: a smaller fall, slightly outward, then rise back to the starting point.'],
      ['El diagrama se ve desde el director, con la mano derecha. El 1 siempre se marca hacia abajo.', 'The diagram is seen from the conductor’s side, right hand. Beat 1 is always beaten downward.'],
    ],
  },
  {
    id: 'tres', meter: 3, track: 3, ready: true,
    title: ['Esquema en 3/4', 'Beating 3/4'],
    slides: [
      ['El 3/4 tiene tres tiempos: fuerte, débil, débil. Es el compás del vals.', '3/4 has three beats: strong, weak, weak. It is the waltz meter.'],
      ['1 abajo · 2 afuera (hacia la derecha) · 3 arriba, volviendo al punto de partida.', '1 down · 2 out (to the right) · 3 up, back to the starting point.'],
      ['Cada tiempo tiene su propio rebote. Mantené el gesto compacto: el 2 no tiene que irse demasiado lejos.', 'Every beat has its own rebound. Keep the gesture compact: beat 2 should not travel too far.'],
    ],
  },
  {
    id: 'cuatro', meter: 4, track: 4, ready: true,
    title: ['Esquema en 4/4', 'Beating 4/4'],
    slides: [
      ['El 4/4 tiene cuatro tiempos: fuerte, débil, semifuerte, débil.', '4/4 has four beats: strong, weak, medium-strong, weak.'],
      ['1 abajo · 2 adentro (hacia la izquierda, delante del cuerpo) · 3 afuera (hacia la derecha) · 4 arriba.', '1 down · 2 in (to the left, across the body) · 3 out (to the right) · 4 up.'],
      ['El 3 es más amplio que el 2 porque es semifuerte. El 4 sube y prepara el próximo 1.', 'Beat 3 is wider than beat 2 because it is medium-strong. Beat 4 rises and prepares the next 1.'],
    ],
  },
  { id: 'seis-ocho', ready: false, title: ['Dirección en 6/8', 'Conducting 6/8'] },
  { id: 'entradas', ready: false, title: ['Gestos preparatorios y entradas', 'Preparatory gestures and entrances'] },
  { id: 'tempo', ready: false, title: ['Control del tempo', 'Tempo control'] },
  { id: 'dinamicas', ready: false, title: ['Dinámicas y expresión', 'Dynamics and expression'] },
  { id: 'cortes', ready: false, title: ['Cortes y finales', 'Cut-offs and endings'] },
  { id: 'orquesta', ready: false, title: ['Práctica con orquesta virtual', 'Practice with a virtual orchestra'] },
];

// ---------- Progreso local ----------
function loadProgress() {
  try {
    const data = JSON.parse(appStorage.getItem(STORE_KEY) || 'null');
    if (data && typeof data === 'object' && data.lessons) return data;
  } catch (e) { /* datos dañados o almacenamiento bloqueado */ }
  return { v: 1, lessons: {} };
}

export function createConductingSchool(host) {
  const progress = loadProgress();
  let view = 'hub';
  let lesson = null;
  let stage = 'observa';
  let slide = 0;
  const opts = { bpm: 60, guides: true, mode: 'guiada', rate: 1 };
  let demo = { clock: 0, lastBeat: -1 };
  let prac = null;
  let feedback = null;
  let wasDown = false;
  let pressInZone = false;

  function save() {
    try { appStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* sin persistencia */ }
  }
  function rec(id) {
    if (!progress.lessons[id]) progress.lessons[id] = { sessions: 0 };
    return progress.lessons[id];
  }
  function markStage(key) {
    const r = rec(lesson.id);
    if (!r[key]) { r[key] = true; save(); }
  }

  // ---------- Geometría ----------
  const dims = () => host.dims();
  function zoneFor(top, bottom) {
    const { W } = dims();
    const size = Math.min(W * 0.84, bottom - top);
    return { x: W / 2 - size / 2, y: top, w: size, h: size };
  }
  function bez(a, c1, c2, b, s) {
    const u = 1 - s;
    return u * u * u * a + 3 * u * u * s * c1 + 3 * u * s * s * c2 + s * s * s * b;
  }
  function pathPoint(meter, beat, s, zone) {
    const p = PATTERNS[meter];
    const n = p.ictus.length;
    const a = p.ictus[beat % n];
    const b = p.ictus[(beat + 1) % n];
    const [c1, c2] = p.seg[beat % n];
    return { x: zone.x + bez(a[0], c1[0], c2[0], b[0], s) * zone.w, y: zone.y + bez(a[1], c1[1], c2[1], b[1], s) * zone.h };
  }
  // La batuta acelera al caer en el ictus y se suspende arriba del rebote.
  const warp = (s) => s + 0.6 * Math.sin(2 * Math.PI * s) / (2 * Math.PI);
  function ictusPoint(meter, i, zone) {
    const p = PATTERNS[meter].ictus[i];
    return { x: zone.x + p[0] * zone.w, y: zone.y + p[1] * zone.h };
  }

  // ---------- Sonido: clic de metrónomo con Web Audio ----------
  function click(accent) {
    const actx = host.getActx();
    if (host.isMuted() || !actx || actx.state !== 'running') return;
    try {
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = 'square';
      o.frequency.value = accent ? 1560 : 1040;
      const t0 = actx.currentTime;
      g.gain.setValueAtTime(accent ? 0.16 : 0.1, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
      o.connect(g); g.connect(actx.destination);
      o.start(t0); o.stop(t0 + 0.06);
    } catch (e) { /* sonido opcional */ }
  }

  // ---------- Detección de ictus en el gesto del estudiante ----------
  // Un ictus es el punto más bajo de una caída seguida de un rebote. No se exige copiar la figura exacta.
  function newDetector() { return { lastY: null, lastT: 0, vy: 0, phase: 'idle', topY: 0, topX: 0, maxY: 0, maxX: 0, maxT: 0 }; }
  function feed(d, x, y, t, zone, out) {
    if (d.lastY == null) { Object.assign(d, { lastY: y, lastT: t, topY: y, topX: x, maxY: y, maxX: x, maxT: t, vy: 0 }); return; }
    const dt = t - d.lastT;
    if (dt <= 0) return;
    const raw = (y - d.lastY) / dt;
    d.vy += (raw - d.vy) * Math.min(1, dt * 28);
    d.lastY = y; d.lastT = t;
    if (d.phase !== 'down') {
      if (y < d.topY) { d.topY = y; d.topX = x; }
      if (d.vy > zone.h * 0.45) { d.phase = 'down'; d.maxY = y; d.maxX = x; d.maxT = t; }
    } else {
      if (y >= d.maxY) { d.maxY = y; d.maxX = x; d.maxT = t; }
      if (d.vy < -zone.h * 0.15 || d.maxY - y > zone.h * 0.03) {
        const depth = d.maxY - d.topY;
        if (depth > zone.h * 0.05) out.push({ t: d.maxT, x: d.maxX, y: d.maxY, depth, dx: d.maxX - d.topX });
        d.phase = 'up'; d.topY = y; d.topX = x;
      }
    }
  }

  // ---------- Evaluación pedagógica ----------
  function evaluate(list, meter, bd, fromBeat, toBeat, zone) {
    const n = meter;
    const matched = new Map();
    for (const ic of list) {
      const k = Math.round(ic.t / bd);
      const off = ic.t - k * bd;
      if (k < fromBeat || k >= toBeat || Math.abs(off) > bd * 0.45) continue;
      const prev = matched.get(k);
      if (!prev || Math.abs(off) < Math.abs(prev.off)) matched.set(k, { ...ic, off, k });
    }
    const beats = [...matched.values()].sort((a, b) => a.k - b.k);
    const expected = Math.max(1, toBeat - fromBeat);
    const coverage = beats.length / expected;
    const meanAbs = beats.length ? beats.reduce((s, m) => s + Math.abs(m.off), 0) / beats.length / bd : 1;
    const meanSigned = beats.length ? beats.reduce((s, m) => s + m.off, 0) / beats.length / bd : 0;
    const iv = [];
    for (let i = 1; i < beats.length; i++) if (beats[i].k - beats[i - 1].k === 1) iv.push(beats[i].t - beats[i - 1].t);
    let cv = null;
    if (iv.length >= 2) {
      const mean = iv.reduce((s, v) => s + v, 0) / iv.length;
      const sd = Math.sqrt(iv.reduce((s, v) => s + (v - mean) * (v - mean), 0) / iv.length);
      cv = mean > 0 ? sd / mean : null;
    }
    let seqN = 0, seqOk = 0, dbN = 0, dbOk = 0;
    if (n >= 2) {
      const bars = new Map();
      beats.forEach((b) => {
        const m = Math.floor(b.k / n);
        if (!bars.has(m)) bars.set(m, []);
        bars.get(m)[((b.k % n) + n) % n] = b;
      });
      const w = zone.w;
      const check = (ok) => { seqN++; if (ok) seqOk++; };
      bars.forEach((b) => {
        if (b[0]) {
          const others = b.filter((x, i) => x && i > 0);
          const avg = others.length ? others.reduce((s, x) => s + x.depth, 0) / others.length : 0;
          dbN++;
          if (b[0].depth > 1.2 * Math.abs(b[0].dx) && (!avg || b[0].depth >= avg * 0.75)) dbOk++;
        }
        if (n === 2 && b[0] && b[1]) check(b[1].x > b[0].x - w * 0.1);
        if (n === 3) {
          if (b[0] && b[1]) check(b[1].x > b[0].x + w * 0.06);
          if (b[1] && b[2]) check(b[2].x < b[1].x - w * 0.04);
        }
        if (n === 4) {
          if (b[0] && b[1]) check(b[1].x < b[0].x - w * 0.06);
          if (b[1] && b[2]) check(b[2].x > b[1].x + w * 0.15);
          if (b[2] && b[3]) check(b[3].x < b[2].x - w * 0.04);
        }
      });
    }
    const lvReg = cv == null ? 0 : cv < 0.1 ? 3 : cv < 0.18 ? 2 : 1;
    const seqRatio = n >= 2 ? (seqN ? seqOk / seqN : 0) : coverage;
    const lvSeq = coverage < 0.3 ? 0 : seqRatio >= 0.75 ? 3 : seqRatio >= 0.5 ? 2 : 1;
    const lvTime = !beats.length ? 0 : meanAbs < 0.12 ? 3 : meanAbs < 0.22 ? 2 : 1;
    let msg;
    let tip = '';
    if (coverage < 0.5) {
      msg = L('Probá nuevamente a una velocidad más lenta.', 'Try again at a slower speed.');
      tip = L('Bajá hasta cada tiempo y rebotá hacia arriba con un gesto claro.', 'Fall into each beat and rebound upward with a clear gesture.');
    } else if (dbN && dbOk / dbN < 0.5) {
      msg = L('Recordá marcar el primer tiempo hacia abajo.', 'Remember to beat the first beat downward.');
      tip = L('El 1 es la caída más clara y vertical del compás.', 'Beat 1 is the clearest, most vertical fall of the bar.');
    } else if (n >= 2 && seqN && seqOk / seqN < 0.5) {
      msg = L('Revisá el orden de los movimientos.', 'Check the order of the movements.');
      tip = n === 4 ? L('1 abajo · 2 adentro · 3 afuera · 4 arriba.', '1 down · 2 in · 3 out · 4 up.')
        : n === 3 ? L('1 abajo · 2 afuera · 3 arriba.', '1 down · 2 out · 3 up.')
          : L('1 abajo · 2 arriba.', '1 down · 2 up.');
    } else if (cv != null && cv >= 0.18) {
      msg = L('Intentá mantener la regularidad entre los tiempos.', 'Try to keep the beats evenly spaced.');
      tip = L('Escuchá el clic y dejá que la batuta caiga siempre con el mismo impulso.', 'Listen to the click and let the baton fall with the same impulse every time.');
    } else if (meanSigned < -0.15) {
      msg = L('Vas un poquito adelantado.', 'You are a little ahead.');
      tip = L('Esperá el clic: el ictus coincide con el sonido.', 'Wait for the click: the ictus lands with the sound.');
    } else if (meanSigned > 0.15) {
      msg = L('Llegás un poquito tarde al tiempo.', 'You arrive a little late to the beat.');
      tip = L('Anticipá la caída para que el ictus coincida con el clic.', 'Start the fall earlier so the ictus lands with the click.');
    } else {
      msg = L('¡Muy bien! Mantené ese pulso.', 'Very good! Keep that pulse.');
      tip = L('Probá subir un poco el tempo o desactivar las guías.', 'Try a slightly faster tempo or turn the guides off.');
    }
    return { lvReg, lvSeq, lvTime, msg, tip, coverage };
  }

  // ---------- Navegación ----------
  function open() {
    view = 'hub';
    stopAll();
  }
  function openLesson(l) {
    lesson = l;
    view = 'lesson';
    setStage('observa');
  }
  function stopAll() {
    const music = host.music;
    if (prac && prac.useTrack) {
      music.pause();
      music.playbackRate = 1;
      host.setMusicTrack(host.menuTrack);
      music.pause();
    }
    prac = null;
  }
  function setStage(key) {
    stopAll();
    stage = key;
    slide = 0;
    feedback = null;
    demo = { clock: 0, lastBeat: -1 };
    if (key === 'aprende' && lesson.slides.length <= 1) markStage('aprende');
  }
  function back() {
    if (view === 'lesson') { stopAll(); view = 'hub'; return; }
    stopAll();
    host.exit();
  }

  function beatDur() { return 60 / opts.bpm; }

  function startPractice() {
    feedback = null;
    const n = lesson.meter;
    const countIn = n === 1 ? 4 : n;
    prac = { clock: 0, lastBeat: -1, countIn, ictus: [], trail: [], det: newDetector(), evalFrom: countIn, done: false, useTrack: false, rollingAt: 0 };
    prac.toBeat = opts.mode === 'guiada' ? countIn + (n === 1 ? 8 : 4 * n) : Infinity;
  }
  function startConducting() {
    feedback = null;
    const music = host.music;
    host.setMusicTrack(host.tracks[lesson.track]);
    music.playbackRate = opts.rate;
    try { music.preservesPitch = true; } catch (e) { /* opcional */ }
    music.currentTime = 0;
    if (!host.isMuted()) music.play().catch(() => {});
    prac = { clock: 0, lastCt: 0, lastBeat: -1, countIn: 0, ictus: [], trail: [], det: newDetector(), evalFrom: 2, done: false, useTrack: true, toBeat: Infinity, rollingAt: 0, evals: 0 };
  }
  function finishGuided() {
    const z = practiceZone();
    const n = lesson.meter;
    feedback = evaluate(prac.ictus, n, beatDur(), prac.evalFrom, prac.toBeat, z);
    prac.done = true;
    const r = rec(lesson.id);
    r.sessions = (r.sessions || 0) + 1;
    r.practica = true;
    r.last = { reg: feedback.lvReg, seq: feedback.lvSeq, time: feedback.lvTime, bpm: opts.bpm, at: Date.now() };
    save();
  }

  // ---------- Actualización ----------
  function update(dt) {
    const music = host.music;
    // Fuera de «Dirigí» la escuela trabaja en silencio para escuchar el metrónomo.
    if (!(prac && prac.useTrack) && !music.paused) music.pause();
    if (view !== 'lesson') return;
    const n = lesson.meter;
    if (stage === 'observa') {
      demo.clock += dt;
      const bd = beatDur();
      const beat = Math.floor(demo.clock / bd);
      if (beat !== demo.lastBeat) { demo.lastBeat = beat; click(beat % n === 0); }
      if (demo.clock > bd * Math.max(4, n * 2)) markStage('observa');
      return;
    }
    if ((stage !== 'practica' && stage !== 'dirige') || !prac || prac.done) { wasDown = false; return; }
    const p = host.pointer();
    const zone = practiceZone();
    let bd;
    if (prac.useTrack) {
      bd = 60 / TRACK_BPM[lesson.track];
      const playing = !music.paused && !host.isMuted();
      if (playing) {
        const ct = music.currentTime;
        if (ct + 0.5 < prac.lastCt) { prac.ictus = []; prac.det = newDetector(); prac.rollingAt = 0; prac.lastBeat = -1; }
        prac.lastCt = ct;
        prac.clock = ct;
      } else prac.clock += dt * opts.rate;
    } else {
      bd = beatDur();
      prac.clock += dt;
      const beat = Math.floor(prac.clock / bd);
      if (beat !== prac.lastBeat && beat < prac.toBeat) { prac.lastBeat = beat; click(beat % n === 0); }
    }
    prac.beatDur = bd;
    // Gesto: solo cuenta si el toque empezó dentro de la zona de dirección.
    if (p.down && !wasDown) pressInZone = p.x > zone.x - 30 && p.x < zone.x + zone.w + 30 && p.y > zone.y - 30 && p.y < zone.y + zone.h + 30;
    if (!p.down) { pressInZone = false; prac.det = newDetector(); }
    wasDown = p.down;
    const t = prac.clock;
    prac.trail = prac.trail.filter((q) => t - q.t < 0.35 && t >= q.t);
    if (p.down && pressInZone) {
      feed(prac.det, p.x, p.y, t, zone, prac.ictus);
      prac.trail.push({ x: p.x, y: p.y, t });
      prac.baton = { x: p.x, y: p.y };
    } else prac.baton = null;
    if (prac.ictus.length > 64) prac.ictus.splice(0, prac.ictus.length - 64);
    const beatNow = Math.floor(t / bd);
    if (prac.toBeat !== Infinity) {
      if (t > (prac.toBeat + 0.45) * bd) finishGuided();
    } else {
      // Práctica libre y «Dirigí»: devolución cada dos compases, sin límite de tiempo.
      const span = (n === 1 ? 4 : n * 2);
      const start = Math.max(prac.evalFrom, prac.rollingAt || prac.evalFrom);
      if (beatNow >= start + span + 1) {
        if (prac.ictus.length) {
          feedback = evaluate(prac.ictus, n, bd, start, start + span, zone);
          if (prac.useTrack) {
            prac.evals = (prac.evals || 0) + 1;
            if (prac.evals >= 2) markStage('dirige');
          } else markStage('practica');
        }
        prac.rollingAt = start + span;
      }
    }
  }

  // ---------- Dibujo ----------
  function practiceZone() {
    const { H } = dims();
    return zoneFor(H * 0.2, H * 0.6);
  }

  function arrow(x, y, angle, size, color) {
    const { ctx } = host;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.7, size * 0.65);
    ctx.lineTo(-size * 0.7, -size * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDiagram(meter, zone, o = {}) {
    const { ctx } = host;
    const { U } = dims();
    const pat = PATTERNS[meter];
    const n = pat.ictus.length;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(10,12,32,0.42)';
    ctx.beginPath(); ctx.roundRect(zone.x - 10 * U, zone.y - 10 * U, zone.w + 20 * U, zone.h + 20 * U, 18 * U); ctx.fill();
    ctx.strokeStyle = 'rgba(255,216,74,0.25)';
    ctx.lineWidth = 1.2 * U;
    ctx.stroke();
    if (o.guides !== false) {
      // Trazado completo.
      for (const [w, c] of [[7, 'rgba(255,226,140,0.14)'], [2.2, 'rgba(255,255,255,0.5)']]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w * U;
        ctx.beginPath();
        for (let b = 0; b < n; b++) {
          for (let k = 0; k <= 30; k++) {
            const p = pathPoint(meter, b, k / 30, zone);
            if (b === 0 && k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
          }
        }
        ctx.stroke();
      }
      // Flechas de dirección: en el rebote y en la caída hacia el próximo tiempo.
      for (let b = 0; b < n; b++) {
        for (const s of [0.3, 0.82]) {
          const p1 = pathPoint(meter, b, s, zone);
          const p2 = pathPoint(meter, b, s + 0.02, zone);
          arrow(p1.x, p1.y, Math.atan2(p2.y - p1.y, p2.x - p1.x), 7 * U, 'rgba(255,216,74,0.95)');
        }
      }
      // Tiempos numerados.
      for (let i = 0; i < n; i++) {
        const p = ictusPoint(meter, i, zone);
        const lit = o.activeBeat === i ? (o.pulse || 0) : 0;
        const r = (i === 0 ? 17 : 14) * U * (1 + lit * 0.3);
        ctx.fillStyle = 'rgba(8,10,28,0.75)';
        ctx.beginPath(); ctx.arc(p.x, p.y, r + 3 * U, 0, Math.PI * 2); ctx.fill();
        ctx.shadowColor = i === 0 ? '#ffd84a' : '#bfefff';
        ctx.shadowBlur = (4 + lit * 16) * U;
        ctx.fillStyle = i === 0 ? '#ffd84a' : '#cef2ff';
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        host.text(String(i + 1), p.x, p.y + 5.5 * U, i === 0 ? 17 : 14, '#14102a');
        const label = L(...pat.labels[i]);
        const below = p.y < zone.y + zone.h * 0.55 || meter === 1;
        host.text(label, p.x, p.y + (below ? r + 15 * U : -r - 8 * U), 9.5, '#ffffff');
      }
    }
    ctx.restore();
  }

  function drawBaton(x, y, trail, now) {
    const { ctx } = host;
    const { U } = dims();
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1];
      const b = trail[i];
      const alpha = Math.max(0, 1 - (now - b.t) / 0.35);
      ctx.strokeStyle = `rgba(255,236,170,${0.55 * alpha})`;
      ctx.lineWidth = (2 + 5 * alpha) * U;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    const angle = 1.1;
    const len = 52 * U;
    const hx = x + Math.cos(angle) * len;
    const hy = y + Math.sin(angle) * len;
    const gx = x + Math.cos(angle) * len * 0.72;
    const gy = y + Math.sin(angle) * len * 0.72;
    ctx.strokeStyle = 'rgba(8,8,24,0.5)';
    ctx.lineWidth = 5 * U;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(x, y); ctx.stroke();
    ctx.shadowColor = 'rgba(255,240,190,0.9)';
    ctx.shadowBlur = 10 * U;
    ctx.strokeStyle = '#fffbe9';
    ctx.lineWidth = 2.2 * U;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(x, y); ctx.stroke();
    ctx.strokeStyle = '#e8b43a';
    ctx.lineWidth = 5.5 * U;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, 4 * U, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function wrap(str, x, y, maxW, lineH, size, color, maxLines = 6) {
    const { ctx } = host;
    const { U } = dims();
    ctx.font = `800 ${size * U}px Nunito, sans-serif`;
    const lines = [];
    let line = '';
    for (const word of str.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (line && ctx.measureText(test).width > maxW) { lines.push(line); line = word; } else line = test;
    }
    if (line) lines.push(line);
    lines.slice(0, maxLines).forEach((part, i) => host.text(part, x, y + i * lineH * U, size, color));
    return lines.length;
  }

  function box(x, y, w, h, stroke = 'rgba(255,216,74,0.3)') {
    const { ctx } = host;
    const { U } = dims();
    ctx.save();
    ctx.fillStyle = 'rgba(8,10,28,0.72)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12 * U); ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.3 * U;
    ctx.stroke();
    ctx.restore();
  }

  function background() {
    const { ctx } = host;
    const { W, H } = dims();
    host.drawCover(host.stageImg());
    ctx.fillStyle = 'rgba(8,12,28,0.62)';
    ctx.fillRect(0, 0, W, H);
  }

  function drawHub() {
    const { ctx } = host;
    const { W, H, U } = dims();
    background();
    host.title(L('APRENDÉ A DIRIGIR', 'LEARN TO CONDUCT'), W / 2, H * 0.065, 22);
    host.text(L('Escuela de dirección con Sebastián, el zorro director', 'Conducting school with Sebastián, the fox conductor'), W / 2, H * 0.1, 10.5, '#4df0ff');
    const top = H * 0.125;
    const rowH = (H * 0.735) / LESSONS.length;
    LESSONS.forEach((l, i) => {
      const y = top + i * rowH;
      const x = W * 0.05;
      const w = W * 0.9;
      const h = rowH * 0.86;
      const r = progress.lessons[l.id] || {};
      const done = STAGE_KEYS.filter((k) => r[k]).length;
      ctx.save();
      ctx.fillStyle = l.ready ? 'rgba(18,105,243,0.82)' : 'rgba(40,44,70,0.75)';
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 10 * U); ctx.fill();
      ctx.strokeStyle = done === 4 ? '#7ef0a0' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1.4 * U;
      ctx.stroke();
      ctx.fillStyle = l.ready ? '#ffd84a' : 'rgba(255,255,255,0.3)';
      ctx.beginPath(); ctx.arc(x + h * 0.55, y + h / 2, h * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      host.text(String(i + 1), x + h * 0.55, y + h / 2 + 5 * U, 13, '#14102a');
      host.text(L(...l.title), x + h * 1.1, y + h / 2 + 4.5 * U, 12, l.ready ? '#ffffff' : 'rgba(255,255,255,0.6)', 'left');
      if (l.ready) {
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = r[STAGE_KEYS[k]] ? '#7ef0a0' : 'rgba(255,255,255,0.25)';
          ctx.beginPath(); ctx.arc(x + w - 14 * U - (3 - k) * 11 * U, y + h / 2, 3.8 * U, 0, Math.PI * 2); ctx.fill();
        }
        host.addHit(x, y, w, h, () => openLesson(l));
      } else {
        host.text(L('Próximamente', 'Coming soon'), x + w - 10 * U, y + h / 2 + 4 * U, 9, '#cfd6ff', 'right');
      }
    });
    host.text(L('Repetí las lecciones todas las veces que quieras. Tu progreso se guarda en este dispositivo.', 'Repeat lessons as often as you like. Progress is saved on this device.'), W / 2, H * 0.88, 8.6, '#e4d8ff');
    host.button(L('← Menú', '← Menu'), W * 0.3, H * 0.905, W * 0.4, H * 0.055, back, '#3a4bd8', 15);
  }

  function drawHeader() {
    const { W, H } = dims();
    host.button('←', W * 0.03, H * 0.018, W * 0.12, H * 0.045, back, '#3a4bd8', 18);
    const idx = LESSONS.indexOf(lesson) + 1;
    host.text(L(`Lección ${idx}`, `Lesson ${idx}`), W * 0.57, H * 0.033, 10, '#4df0ff');
    host.title(L(...lesson.title), W * 0.57, H * 0.063, 13);
    const r = progress.lessons[lesson.id] || {};
    STAGE_KEYS.forEach((k, i) => {
      const x = W * (0.03 + i * 0.237);
      const label = L(...STAGE_LABEL[k]) + (r[k] ? ' ✓' : '');
      host.button(label, x, H * 0.08, W * 0.225, H * 0.042, () => setStage(k), stage === k ? '#ff3d7f' : '#3a3a6a', 10.5);
    });
  }

  function tempoControls(y, label, minus, plus) {
    const { W, H } = dims();
    host.button('−', W * 0.04, y, W * 0.12, H * 0.05, minus, '#3a3a6a', 20);
    host.text(label, W * 0.3, y + H * 0.033, 12, '#ffe14d');
    host.button('+', W * 0.44, y, W * 0.12, H * 0.05, plus, '#3a3a6a', 20);
    host.button(opts.guides ? L('Guías ✓', 'Guides ✓') : L('Guías ✗', 'Guides ✗'), W * 0.6, y, W * 0.36, H * 0.05, () => { opts.guides = !opts.guides; }, opts.guides ? '#1BD9AE' : '#5a5a7a', 13);
  }
  const bpmDown = () => { opts.bpm = Math.max(40, opts.bpm - 5); demo = { clock: 0, lastBeat: -1 }; };
  const bpmUp = () => { opts.bpm = Math.min(100, opts.bpm + 5); demo = { clock: 0, lastBeat: -1 }; };

  function drawObserve() {
    const { ctx } = host;
    const { W, H, U } = dims();
    const n = lesson.meter;
    const zone = zoneFor(H * 0.16, H * 0.6);
    const bd = beatDur();
    const pos = demo.clock / bd;
    const beat = Math.floor(pos) % n;
    const frac = pos - Math.floor(pos);
    drawDiagram(n, zone, { guides: opts.guides, activeBeat: beat, pulse: Math.max(0, 1 - frac / 0.3) });
    const p = pathPoint(n, beat, warp(frac), zone);
    const trail = [];
    for (let k = 10; k >= 0; k--) {
      const back = demo.clock - k * 0.025;
      if (back < 0) continue;
      const bp = back / bd;
      const q = pathPoint(n, Math.floor(bp) % n, warp(bp - Math.floor(bp)), zone);
      trail.push({ x: q.x, y: q.y, t: back });
    }
    drawBaton(p.x, p.y, trail, demo.clock);
    // El maestro Sebastián guía la demostración.
    const img = host.directorImg;
    if (img.complete && img.naturalWidth) {
      const h = H * 0.17;
      const w = (img.naturalWidth / img.naturalHeight) * h;
      ctx.drawImage(img, W * 0.2 - w / 2, H * 0.805 - h, w, h);
    }
    box(W * 0.38, H * 0.64, W * 0.58, H * 0.15);
    host.text(L('Tiempo', 'Beat'), W * 0.67, H * 0.67, 10, '#cfd6ff');
    host.text(`${beat + 1} · ${L(...PATTERNS[n].labels[beat])}`, W * 0.67, H * 0.71, 17, beat === 0 ? '#ffd84a' : '#bfefff');
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i === beat ? (i === 0 ? '#ffd84a' : '#bfefff') : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(W * 0.67 + (i - (n - 1) / 2) * 18 * U, H * 0.74, 5 * U, 0, Math.PI * 2); ctx.fill();
    }
    host.text(L('Mirá cómo la batuta cae en cada número y rebota.', 'Watch the baton fall into each number and rebound.'), W * 0.67, H * 0.775, 8.6, '#ffffff');
    tempoControls(H * 0.82, `♩ = ${opts.bpm}`, bpmDown, bpmUp);
    host.button(L('↻ Repetir demostración', '↻ Replay demo'), W * 0.15, H * 0.9, W * 0.7, H * 0.055, () => { demo = { clock: 0, lastBeat: -1 }; }, '#8b5cff', 14);
  }

  function drawLearn() {
    const { W, H } = dims();
    const n = lesson.meter;
    drawDiagram(n, zoneFor(H * 0.15, H * 0.47), { guides: true });
    host.text(L('Esquema visto desde el director · mano derecha', 'Pattern seen from the conductor · right hand'), W / 2, H * 0.505, 9.5, '#4df0ff');
    box(W * 0.05, H * 0.53, W * 0.9, H * 0.25);
    const s = lesson.slides[slide];
    wrap(L(s[0], s[1]), W / 2, H * 0.58, W * 0.8, 20, 13.5, '#ffffff');
    host.text(`${slide + 1} / ${lesson.slides.length}`, W / 2, H * 0.765, 11, '#ffe14d');
    if (slide > 0) host.button('◀', W * 0.05, H * 0.81, W * 0.2, H * 0.06, () => { slide--; }, '#3a3a6a', 18);
    if (slide < lesson.slides.length - 1) {
      host.button(L('Siguiente ▶', 'Next ▶'), W * 0.3, H * 0.81, W * 0.65, H * 0.06, () => {
        slide++;
        if (slide === lesson.slides.length - 1) markStage('aprende');
      }, '#22c97a', 16);
    } else {
      host.button(L('¡A practicar! ▶', 'Let’s practice! ▶'), W * 0.3, H * 0.81, W * 0.65, H * 0.06, () => setStage('practica'), '#22c97a', 16);
    }
  }

  function dots(level) {
    return level === 0 ? '—' : '●'.repeat(level) + '○'.repeat(3 - level);
  }

  function drawFeedback(y, h) {
    const { W, U } = dims();
    box(W * 0.04, y, W * 0.92, h, feedback && feedback.lvReg + feedback.lvSeq + feedback.lvTime >= 8 ? 'rgba(126,240,160,0.6)' : 'rgba(255,216,74,0.3)');
    if (!feedback) {
      const hint = lesson.meter === 1
        ? L('Mantené apretado y marcá el pulso: caída hacia abajo y rebote en cada clic.', 'Hold down and beat the pulse: fall down and rebound on every click.')
        : L('Mantené apretado dentro del cuadro y dirigí siguiendo los números. No hace falta copiar la figura exacta.', 'Hold down inside the box and conduct through the numbers. You don’t need to copy the exact shape.');
      wrap(hint, W / 2, y + h * 0.4, W * 0.84, 16, 11, '#e6f4ff', 3);
      return;
    }
    host.text(feedback.msg, W / 2, y + h * 0.24, 12.5, feedback.msg.startsWith('¡Muy') || feedback.msg.startsWith('Very') ? '#7ef0a0' : '#ffe14d');
    wrap(feedback.tip, W / 2, y + h * 0.46, W * 0.86, 13, 9.5, '#ffffff', 2);
    const items = [[L('Pulso regular', 'Steady pulse'), feedback.lvReg], [L('Secuencia', 'Sequence'), feedback.lvSeq], [L('Ictus a tiempo', 'Ictus on time'), feedback.lvTime]];
    items.forEach(([label, lv], i) => {
      const x = W * (0.2 + i * 0.3);
      host.text(label, x, y + h * 0.78, 8.6, '#cfd6ff');
      host.text(dots(lv), x, y + h * 0.78 + 13 * U, 10, '#ffd84a');
    });
  }

  function drawPracticeArea(zone) {
    const { ctx } = host;
    const { W, H, U } = dims();
    const n = lesson.meter;
    drawDiagram(n, zone, { guides: opts.guides, activeBeat: -1 });
    if (prac && !prac.done) {
      const bd = prac.beatDur || beatDur();
      const pos = prac.clock / bd;
      const beatAbs = Math.floor(pos);
      const beat = ((beatAbs % n) + n) % n;
      const frac = pos - beatAbs;
      if (!prac.useTrack && beatAbs < prac.countIn) {
        host.title(String(beatAbs + 1), W / 2, zone.y + zone.h * 0.5, 34, '#4df0ff');
        host.text(L('Preparados… escuchá el compás', 'Get ready… listen to the bar'), W / 2, zone.y + zone.h * 0.62, 11, '#ffffff');
      } else if (opts.guides) {
        // Luz guía que muestra dónde debería estar la batuta.
        const g = pathPoint(n, beat, warp(frac), zone);
        ctx.save();
        ctx.shadowColor = '#fff3c4';
        ctx.shadowBlur = 12 * U;
        ctx.fillStyle = 'rgba(255,246,216,0.75)';
        ctx.beginPath(); ctx.arc(g.x, g.y, 7 * U, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i === beat ? (i === 0 ? '#ffd84a' : '#bfefff') : 'rgba(255,255,255,0.22)';
        ctx.beginPath(); ctx.arc(W / 2 + (i - (n - 1) / 2) * 18 * U, zone.y - 18 * U, 5 * U, 0, Math.PI * 2); ctx.fill();
      }
      // Marcas de los ictus detectados en el gesto del estudiante.
      prac.ictus.forEach((ic) => {
        const age = prac.clock - ic.t;
        if (age < 0 || age > 1.2) return;
        ctx.strokeStyle = `rgba(126,240,160,${1 - age / 1.2})`;
        ctx.lineWidth = 2.5 * U;
        ctx.beginPath(); ctx.arc(ic.x, ic.y, 8 * U + age * 20 * U, 0, Math.PI * 2); ctx.stroke();
      });
      if (prac.baton) drawBaton(prac.baton.x, prac.baton.y, prac.trail, prac.clock);
    }
    void H;
  }

  function drawPractice() {
    const { W, H } = dims();
    host.button(L('Guiada', 'Guided'), W * 0.05, H * 0.135, W * 0.43, H * 0.042, () => { opts.mode = 'guiada'; stopAll(); feedback = null; }, opts.mode === 'guiada' ? '#8b5cff' : '#3a3a6a', 12);
    host.button(L('Libre ∞', 'Free ∞'), W * 0.52, H * 0.135, W * 0.43, H * 0.042, () => { opts.mode = 'libre'; stopAll(); feedback = null; }, opts.mode === 'libre' ? '#8b5cff' : '#3a3a6a', 12);
    const zone = practiceZone();
    drawPracticeArea(zone);
    const status = !prac ? (opts.mode === 'guiada' ? L('4 compases con metrónomo y devolución al final', '4 bars with metronome and feedback at the end') : L('Sin límite de tiempo · devolución cada 2 compases', 'No time limit · feedback every 2 bars'))
      : prac.done ? L('Práctica terminada', 'Practice finished') : L('Dirigiendo…', 'Conducting…');
    host.text(status, W / 2, H * 0.655, 10, '#cfd6ff');
    drawFeedback(H * 0.67, H * 0.13);
    tempoControls(H * 0.815, `♩ = ${opts.bpm}`, () => { if (!prac || prac.done) bpmDown(); }, () => { if (!prac || prac.done) bpmUp(); });
    if (prac && !prac.done) {
      host.button(L('■ Detener', '■ Stop'), W * 0.15, H * 0.885, W * 0.7, H * 0.06, () => { stopAll(); }, '#d9534f', 16);
    } else if (prac && prac.done) {
      host.button(L('↻ Repetir', '↻ Again'), W * 0.04, H * 0.885, W * 0.3, H * 0.06, startPractice, '#22c97a', 14);
      host.button(L('🐢 Más lento', '🐢 Slower'), W * 0.36, H * 0.885, W * 0.28, H * 0.06, () => { bpmDown(); startPractice(); }, '#3a4bd8', 12);
      host.button(L('Dirigí ▶', 'Conduct ▶'), W * 0.66, H * 0.885, W * 0.3, H * 0.06, () => setStage('dirige'), '#ff9c24', 14);
    } else {
      host.button(L('▶ Empezar', '▶ Start'), W * 0.15, H * 0.885, W * 0.7, H * 0.06, startPractice, '#22c97a', 18);
    }
  }

  function drawConduct() {
    const { W, H } = dims();
    const bpm = TRACK_BPM[lesson.track];
    host.text(L('Dirigí a la orquesta: la música marca el pulso y vos lo mostrás con la batuta.', 'Conduct the orchestra: the music sets the pulse and you show it with the baton.'), W / 2, H * 0.155, 9.2, '#4df0ff');
    const zone = practiceZone();
    drawPracticeArea(zone);
    const status = !prac ? L('Sin límite de tiempo · devolución cada 2 compases', 'No time limit · feedback every 2 bars')
      : host.isMuted() ? L('Activá el sonido 🔊 para escuchar a la orquesta', 'Turn sound on 🔊 to hear the orchestra') : L('La orquesta te sigue…', 'The orchestra is playing…');
    host.text(status, W / 2, H * 0.655, 10, '#cfd6ff');
    drawFeedback(H * 0.67, H * 0.13);
    const setRate = (d) => {
      opts.rate = Math.max(0.7, Math.min(1.2, Math.round((opts.rate + d) * 100) / 100));
      if (prac && prac.useTrack) host.music.playbackRate = opts.rate;
    };
    tempoControls(H * 0.815, `♩ = ${Math.round(bpm * opts.rate)}`, () => setRate(-0.1), () => setRate(0.1));
    if (prac) host.button(L('■ Detener', '■ Stop'), W * 0.15, H * 0.885, W * 0.7, H * 0.06, stopAll, '#d9534f', 16);
    else host.button(L('▶ Dirigir con la orquesta', '▶ Conduct with the orchestra'), W * 0.1, H * 0.885, W * 0.8, H * 0.06, startConducting, '#22c97a', 15);
  }

  function draw() {
    if (view === 'hub' || !lesson) { drawHub(); return; }
    background();
    drawHeader();
    if (stage === 'observa') drawObserve();
    else if (stage === 'aprende') drawLearn();
    else if (stage === 'practica') drawPractice();
    else drawConduct();
  }

  function leave() {
    stopAll();
    view = 'hub';
  }

  return { open, update, draw, back, leave };
}
