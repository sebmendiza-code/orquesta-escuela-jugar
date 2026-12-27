// Escape de Salieri · biblioteca de patrones de obstáculos.
// Este módulo decide QUÉ patrón sale y lo dibuja en coordenadas relativas. No decide si es superable:
// eso lo verifica planFigure() en salieri-escape.js con la física real del salto antes de crearlo.
// Los aéreos usan solo el control existente: los altos se pasan corriendo por debajo y los bajos, saltando.

// jumps: cantidad de saltos [mínima, máxima] que debe tener la solución para que el patrón sea lo que dice ser.
export const PATTERNS = {
  A: { name: 'individual', jumps: [1, 1] },
  B: { name: 'dos juntos', jumps: [1, 1] },
  C: { name: 'tres juntos', jumps: [1, 1] },
  D: { name: 'dos separados', jumps: [2, 2] },
  E: { name: 'aéreo', jumps: [0, 1] },
  F: { name: 'terrestre y aéreo', jumps: [1, 2] },
  G: { name: 'aéreo y terrestre', jumps: [1, 2] },
  H: { name: 'secuencia de dobles y triples', jumps: [2, 4] },
};

// Probabilidades (%) desde cada fase.
const WEIGHTS = [
  [1, { A: 90, B: 10 }],
  [4, { A: 55, B: 30, D: 15 }],
  [8, { A: 20, B: 30, C: 25, D: 25 }],
  [13, { A: 15, B: 25, C: 25, D: 25, E: 10 }],
  [15, { A: 12, B: 20, C: 22, D: 22, E: 12, F: 12 }],
  [17, { A: 10, B: 16, C: 20, D: 20, E: 10, F: 12, G: 12 }],
  [19, { A: 8, B: 12, C: 18, D: 18, E: 9, F: 12, G: 12, H: 11 }],
  [21, { A: 4, B: 7, C: 11, D: 12, E: 6, F: 12, G: 12, H: 36 }],
];
const MAX_RUN = 2;       // un patrón no sale más de dos veces seguidas
const MAX_SHARE = 2 / 3; // por encima de esta proporción la regla anterior es matemáticamente imposible

const LOW = ['bench', 'sheet-pile', 'low-stand', 'violin-case'];
const MEDIUM = ['drum', 'rolling-case'];
const HIGH = ['high-stand', 'cello-case'];
const NARROW = ['low-stand', 'drum', 'rolling-case'];
const AERIAL = 'flying-sheets';

const lerp = (from, to, k) => from + (to - from) * k;
const clamp01 = (value) => Math.max(0, Math.min(1, value));
const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
const chance = (p) => Math.random() < p;

const rowFor = (phase) => WEIGHTS.reduce((found, row) => (phase >= row[0] ? row : found), WEIGHTS[0]);

// Proporción (0–1) de cada patrón en una fase. Después de la 21, H sigue ganando lugar sin fin, hacia el 50 %.
export function weightsFor(phase) {
  const table = { ...rowFor(phase)[1] };
  if (phase > 21) {
    const before = table.H;
    table.H += 14 * (1 - Math.exp(-(phase - 21) / 15));
    const rest = (100 - table.H) / (100 - before);
    Object.keys(table).forEach((id) => { if (id !== 'H') table[id] *= rest; });
  }
  return Object.fromEntries(Object.keys(PATTERNS).map((id) => [id, (table[id] || 0) / 100]));
}

// Sorteo ponderado que compensa lo ya aparecido: así se respetan las proporciones aun evitando repeticiones.
export class PatternPicker {
  constructor() { this.reset(); }

  reset() {
    this.stage = 0;
    this.counts = {};
    this.total = 0;
    this.last = '';
    this.run = 0;
  }

  // La fase 1–3 pide 90 % de A: ahí no se bloquea la letra, pero buildPattern nunca repite el mismo obstáculo.
  isBlocked(id, phase) {
    return id === this.last && this.run >= MAX_RUN && weightsFor(phase)[id] <= MAX_SHARE;
  }

  choose(phase, exclude = []) {
    const stage = rowFor(phase)[0];
    if (stage !== this.stage) { this.stage = stage; this.counts = {}; this.total = 0; }
    const weights = weightsFor(phase);
    const allowed = Object.keys(weights).filter((id) => weights[id] > 0 && !exclude.includes(id) && !this.isBlocked(id, phase));
    if (!allowed.length) return null;
    let options = allowed.map((id) => [id, Math.max(0, weights[id] * (this.total + 8) - (this.counts[id] || 0))]);
    let sum = options.reduce((acc, option) => acc + option[1], 0);
    if (sum <= 0) { options = allowed.map((id) => [id, weights[id]]); sum = options.reduce((acc, option) => acc + option[1], 0); }
    let r = Math.random() * sum;
    for (const [id, weight] of options) { r -= weight; if (weight > 0 && r <= 0) return id; }
    return options[options.length - 1][0];
  }

  accept(id) {
    this.counts[id] = (this.counts[id] || 0) + 1;
    this.total += 1;
    this.run = id === this.last ? this.run + 1 : 1;
    this.last = id;
  }
}

// Arma un patrón con x relativa (0 = frente del primer obstáculo). Las separaciones se calculan en segundos
// de vuelo y reacción, y se pasan a distancia con la velocidad real.
// c: { P: alto del personaje, body: ancho de su caja de colisión, speed: px/s, unitSpeed: velocidad sin escala,
//      airtime: s de un salto simple, phase, ease: 0–1 (más fácil en cada reintento), lastKind,
//      spec(kind, x, yOffset, size): medidas reales de un obstáculo }
export function buildPattern(id, c) {
  const { P, body, speed, airtime, phase, ease } = c;
  const hard = clamp01((phase - 4) / 17);
  const fast = clamp01((c.unitSpeed - 175) / (360 - 175)); // a más velocidad entran grupos más grandes en un salto
  const specs = [];
  let cursor = 0;
  let lastKind = c.lastKind;

  const pick = (kinds) => {
    const options = kinds.filter((kind) => kind !== lastKind);
    lastKind = options[Math.floor(Math.random() * options.length)];
    return lastKind;
  };
  const size = (lo, hi) => lerp(rnd(lo, hi), lo, ease);
  const put = (kind, scale, yOffset = 0) => {
    const spec = c.spec(kind, cursor, yOffset, scale);
    specs.push(spec);
    cursor += spec.w;
    return spec;
  };
  const single = () => {
    const kinds = phase < 2 ? LOW : phase < 4 ? [...LOW, ...MEDIUM] : [...LOW, ...MEDIUM, ...HIGH];
    put(pick(kinds), size(0.85, 1.08));
  };
  // Uno, dos o tres obstáculos pegados, con tamaño y separación variables. Devuelve el centro del grupo.
  const cluster = (count) => {
    const from = cursor;
    if (count === 1) single();
    else {
      const kinds = count === 2 && fast < 0.3 ? NARROW : [...LOW, 'drum'];
      const range = count === 2 ? [lerp(0.5, 0.85, fast), lerp(0.62, 1, fast)] : [0.6, lerp(0.7, 0.95, fast)];
      const scale = size(...range);
      for (let i = 0; i < count; i += 1) {
        if (i > 0) cursor += P * rnd(0.02, lerp(0.12, 0.04, ease));
        put(pick(kinds), scale * rnd(0.94, 1.04));
      }
    }
    return (from + cursor) / 2;
  };
  // Un obstáculo bajo con partituras encima: el único alto de la biblioteca.
  const stack = () => {
    const from = cursor;
    const base = put(pick(LOW), 0.85);
    const sheet = c.spec(AERIAL, 0, 0, 0.9);
    const yOffset = base.y + base.h * 0.08 - sheet.h - sheet.y;
    specs.push(c.spec(AERIAL, base.x + (base.w - sheet.w) / 2, yOffset, 0.9));
    return (from + cursor) / 2;
  };
  // Lugar del próximo obstáculo que pide otro salto: aterrizar, apoyar y reaccionar.
  const nextJump = (center) => {
    const reaction = rnd(0.16, lerp(0.42, 0.26, hard)) + lerp(0.1, 0.02, hard) + 0.15 * ease;
    cursor = Math.max(cursor, center + speed * (airtime + reaction));
  };
  // Partituras altas: se pasa corriendo por debajo.
  const ceiling = () => {
    const lift = P * rnd(0, 0.3);
    const pieces = 1 + (chance(0.3 + 0.4 * hard) ? 1 : 0) + (hard > 0.6 && chance(0.4) ? 1 : 0);
    for (let i = 0; i < pieces; i += 1) {
      const { h, w } = c.spec(AERIAL, 0, 0, 1);
      put(AERIAL, 1, 0.04 * h - 0.65 * P - lift);
      cursor -= w * 0.08;
    }
  };
  // Partituras bajas: se saltan. Solo bajan respecto de la altura base, nunca suben a una zona imposible.
  const lowAerial = () => {
    const from = cursor;
    put(AERIAL, size(0.85, 1), P * rnd(0, 0.2));
    return (from + cursor) / 2;
  };

  const running = chance(0.5); // variante del aéreo: por debajo o por encima
  if (id === 'A') cluster(1);
  else if (id === 'B') cluster(2);
  else if (id === 'C') cluster(3);
  else if (id === 'D') { nextJump(cluster(1)); cluster(1); }
  else if (id === 'E') { if (running) ceiling(); else lowAerial(); }
  else if (id === 'F') {
    const center = cluster(chance(0.5) ? 1 : 2);
    if (running) { cursor += speed * (airtime * 0.5 + rnd(0.1, 0.45) + 0.15 * ease); ceiling(); }
    else { nextJump(center); lowAerial(); }
  } else if (id === 'G') {
    if (running) { ceiling(); cursor += body + speed * (rnd(0.3, 0.6) + 0.15 * ease); }
    else nextJump(lowAerial());
    cluster(1 + Math.floor(Math.random() * (phase >= 19 ? 3 : 2)));
  } else if (id === 'H') {
    const groups = 2 + (phase >= 21 && chance(0.5) ? 1 : 0) + (phase >= 30 && chance(0.35) ? 1 : 0);
    let count = chance(0.5) ? 2 : 3;
    const stackAt = phase >= 21 && chance(0.3) ? groups - 1 : -1;
    for (let i = 0; i < groups; i += 1) {
      const center = i === stackAt ? stack() : cluster(count);
      count = 5 - count; // alterna dobles y triples
      if (i < groups - 1) nextJump(center);
    }
  }
  return specs;
}
