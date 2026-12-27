// RITMO SINFÓNICO · dibujo de la partida. La perspectiva es solo visual: cada nota cruza la línea exactamente cuando
// su tiempo es igual al de la canción (p = 0 → escala 1 → y = línea). Este módulo no decide aciertos ni tiempos.

export const COLORES = ['#45d6ff', '#a974ff', '#ffc84a', '#ff5f93'];
const ORO = '#ffd77a', ROJO = '#ff4d62';
const VISTA = 1.7; // segundos visibles, igual que antes
const K = 2.2; // intensidad de la perspectiva
const FUENTE = 'Nunito, system-ui, sans-serif';
const escalaDe = (p) => 1 / (1 + K * Math.max(-0.2, p));
const S_LEJOS = escalaDe(1);
const TEXTOS = { perfecto: ['PERFECTO', ORO], bien: ['BIEN', '#bfeeff'], fallo: ['FALLO', '#ff8594'] };

function lienzo(w, h, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * dpr)); c.height = Math.max(1, Math.ceil(h * dpr));
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  return [c, g];
}
function redondeado(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export class Escena {
  constructor(fondo, frente, imagen, musicos = []) {
    Object.assign(this, { fondo, frente, imagen, musicos, calidad: 2, destellos: [], chispas: [], brillo: 0, W: 0, H: 0, anticipo: 0 });
    this.g = frente.getContext('2d');
    this.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const im of [imagen, ...musicos]) im.addEventListener('load', () => { if (this.W) this.pintarFondo(); });
  }
  limpiar() { this.destellos = []; this.chispas = []; this.brillo = 0; }
  /** En celulares lentos baja la resolución y quita las partículas. */
  aligerar() { this.calidad = 1.25; this.quieto = true; this.medir(); }

  medir() {
    const W = this.frente.clientWidth, H = this.frente.clientHeight;
    if (!W || !H) return;
    const d = Math.min(this.calidad, devicePixelRatio || 1);
    Object.assign(this, { W, H, d, cx: W / 2, linea: H * 0.8, fuga: H * 0.13, medio: Math.min(W * 0.47, H * 0.4, 310) });
    for (const c of [this.fondo, this.frente]) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    this.g.setTransform(d, 0, 0, d, 0, 0);
    this.anchoCarril = this.medio / 2;
    this.altoNota = Math.max(20, Math.min(36, this.anchoCarril * 0.34));
    this.notas = COLORES.map((c) => this.crearNota(c));
    this.punto = this.crearPunto();
    this.luces = [...COLORES, ROJO].map((color) => {
      const l = this.g.createLinearGradient(0, this.y(0.4), 0, this.linea);
      l.addColorStop(0, `${color}00`); l.addColorStop(1, `${color}99`);
      return l;
    });
    this.pintarFondo();
  }
  y(s) { return this.fuga + (this.linea - this.fuga) * s; }
  borde(i, s) { return this.cx + (i / 2 - 1) * this.medio * s; }
  centro(c, s) { return this.borde(c + 0.5, s); }
  /** Carril tocado. Toda la altura de la pantalla sirve; por debajo de la línea acompaña la apertura de la pista. */
  carrilEn(x, y) {
    const s = Math.max(1, (y - this.fuga) / (this.linea - this.fuga));
    return Math.max(0, Math.min(3, Math.floor(((x - this.cx) / (this.medio * s) + 1) * 2)));
  }

  crearNota(color) {
    const w = this.anchoCarril * 0.86, h = this.altoNota, m = 16, [c, g] = lienzo(w + m * 2, h + m * 2, this.d);
    g.shadowColor = color; g.shadowBlur = 14 * this.d;
    g.fillStyle = color; redondeado(g, m, m, w, h, h * 0.32); g.fill();
    g.shadowBlur = 0;
    const l = g.createLinearGradient(0, m, 0, m + h);
    l.addColorStop(0, '#ffffffd9'); l.addColorStop(0.3, '#ffffff33'); l.addColorStop(0.62, '#00000000'); l.addColorStop(1, '#00000066');
    g.fillStyle = l; g.fill();
    g.strokeStyle = '#fffffff0'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#ffffff'; redondeado(g, m + w * 0.3, m + h * 0.44, w * 0.4, Math.max(3, h * 0.13), 1.5); g.fill();
    return { c, w: w + m * 2, h: h + m * 2 };
  }
  crearPunto() {
    const [c, g] = lienzo(24, 24, 1), l = g.createRadialGradient(12, 12, 0, 12, 12, 12);
    l.addColorStop(0, '#fff'); l.addColorStop(0.3, '#ffe9b0'); l.addColorStop(1, '#ffc84a00');
    g.fillStyle = l; g.fillRect(0, 0, 24, 24);
    return c;
  }
  trapecio(g, a, b, s1, s2) {
    g.beginPath();
    g.moveTo(this.borde(a, s1), this.y(s1)); g.lineTo(this.borde(b, s1), this.y(s1));
    g.lineTo(this.borde(b, s2), this.y(s2)); g.lineTo(this.borde(a, s2), this.y(s2)); g.closePath();
  }

  /** Los personajes van sobre la tarima, más arriba de donde nacen las fichas. Si no entran bajo el marcador, no se dibujan. */
  pintarMusicos(g, piso) {
    const libre = piso - Math.max(this.H * 0.16, 128), alto = Math.min(this.H * 0.13, this.W * 0.24, libre);
    if (alto < 44) return;
    g.save();
    g.globalAlpha = 0.88; g.imageSmoothingQuality = 'high';
    const medio = (this.musicos.length - 1) / 2;
    this.musicos.forEach((im, i) => {
      if (!im.complete || !im.naturalWidth) return;
      const h = i === medio ? alto : alto * 0.86, w = h * im.naturalWidth / im.naturalHeight;
      g.drawImage(im, this.cx + (i - medio) * alto * 0.8 - w / 2, piso - h, w, h);
    });
    g.restore();
  }

  /** Escenario, pista y línea de impacto: se dibujan una sola vez y no cuestan nada durante la partida. */
  pintarFondo() {
    const { W, H, d, imagen: im } = this, g = this.fondo.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = '#04040d'; g.fillRect(0, 0, W, H);
    const lejos = this.y(S_LEJOS), cerca = (H + 4 - this.fuga) / (this.linea - this.fuga);
    let tarima = lejos - 6;
    if (im.complete && im.naturalWidth) {
      // El pie del escenario (44,5 % de la imagen) se apoya donde nace la pista, para que la tarima quede a la vista.
      const e = Math.max(W / im.naturalWidth, (H * 0.78) / im.naturalHeight), iw = im.naturalWidth * e, ih = im.naturalHeight * e;
      const arriba = Math.min(0, lejos + 6 - ih * 0.445);
      tarima = arriba + ih * 0.378;
      g.drawImage(im, (W - iw) / 2, arriba, iw, ih);
      const pie = g.createLinearGradient(0, arriba + ih * 0.7, 0, arriba + ih);
      pie.addColorStop(0, '#04040d00'); pie.addColorStop(1, '#04040d');
      g.fillStyle = pie; g.fillRect(0, arriba + ih * 0.7, W, H);
    }
    const velo = g.createLinearGradient(0, 0, 0, lejos);
    velo.addColorStop(0, '#0a0b22d9'); velo.addColorStop(0.5, '#0a0b2280'); velo.addColorStop(1, '#0a0b2200');
    g.fillStyle = velo; g.fillRect(0, 0, W, lejos);
    this.pintarMusicos(g, tarima);

    const piso = g.createLinearGradient(0, lejos, 0, H);
    piso.addColorStop(0, '#0a0a2400'); piso.addColorStop(0.14, '#0a0a24d9'); piso.addColorStop(1, '#0d0820f5');
    this.trapecio(g, 0, 4, S_LEJOS, cerca); g.fillStyle = piso; g.fill();
    COLORES.forEach((color, c) => {
      const l = g.createLinearGradient(0, lejos, 0, this.linea);
      l.addColorStop(0, `${color}00`); l.addColorStop(1, `${color}30`);
      this.trapecio(g, c, c + 1, S_LEJOS, cerca); g.fillStyle = l; g.fill();
    });
    for (let i = 0; i <= 4; i++) {
      const orilla = i === 0 || i === 4, l = g.createLinearGradient(0, lejos, 0, this.linea);
      l.addColorStop(0, orilla ? '#ffd77a00' : '#b9b4ff00'); l.addColorStop(1, orilla ? '#ffd77a' : '#b9b4ff66');
      g.save();
      g.strokeStyle = l; g.lineWidth = orilla ? 3 : 1.5;
      if (orilla) { g.shadowColor = '#a974ff'; g.shadowBlur = 14 * d; }
      g.beginPath(); g.moveTo(this.borde(i, S_LEJOS), lejos); g.lineTo(this.borde(i, cerca), H + 4); g.stroke();
      g.restore();
    }
    // Línea de impacto y casilleros.
    const x0 = this.borde(0, 1), ancho = this.medio * 2;
    g.save();
    g.shadowColor = ORO; g.shadowBlur = 18 * d; g.fillStyle = ORO; g.fillRect(x0, this.linea - 2, ancho, 4);
    g.shadowBlur = 0; g.fillStyle = '#fff'; g.fillRect(x0, this.linea - 0.75, ancho, 1.5);
    const w = this.anchoCarril * 0.9, h = this.altoNota + 8;
    COLORES.forEach((color, c) => {
      redondeado(g, this.centro(c, 1) - w / 2, this.linea - h / 2, w, h, h * 0.32);
      g.fillStyle = '#04040d8c'; g.fill();
      g.shadowColor = color; g.shadowBlur = 10 * d; g.strokeStyle = color; g.lineWidth = 2.5; g.stroke(); g.shadowBlur = 0;
      g.fillStyle = ORO; g.fillRect(this.centro(c, 1) - w / 2, this.linea - 1, w, 2);
    });
    g.restore();
  }

  /** tipo: 'perfecto', 'bien', 'fallo' o 'vacio' (toque sin nota cerca, sin penalización). */
  destello(c, tipo) {
    this.destellos = this.destellos.filter((x) => x.c !== c);
    this.destellos.push({ c, tipo, vida: 1 });
    const total = this.quieto ? 0 : tipo === 'perfecto' ? 10 : tipo === 'bien' ? 5 : 0;
    for (let i = 0; i < total && this.chispas.length < 60; i++) {
      const a = -Math.PI * (0.1 + 0.8 * Math.random()), v = 90 + Math.random() * 190;
      this.chispas.push({ x: this.centro(c, 1) + (Math.random() - 0.5) * this.anchoCarril * 0.6, y: this.linea, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, r: 4 + Math.random() * 6 });
    }
  }
  hito() { this.brillo = 1; }

  pintar(t, chart, cuenta, dt) {
    const { g, W, H, linea } = this;
    g.clearRect(0, 0, W, H);
    g.textAlign = 'center';
    if (this.brillo > 0) {
      g.globalAlpha = this.brillo; g.strokeStyle = ORO; g.lineWidth = 7;
      for (const i of [0, 4]) { g.beginPath(); g.moveTo(this.borde(i, S_LEJOS), this.y(S_LEJOS)); g.lineTo(this.borde(i, 1.3), this.y(1.3)); g.stroke(); }
      g.globalAlpha = 1; this.brillo -= dt * 1.4;
    }
    for (const x of this.destellos) {
      g.globalAlpha = x.vida * (x.tipo === 'vacio' ? 0.3 : 0.85);
      g.fillStyle = this.luces[x.tipo === 'fallo' ? 4 : x.c];
      this.trapecio(g, x.c, x.c + 1, 0.4, 1); g.fill();
    }
    g.globalAlpha = 1;
    if (cuenta > 0) { g.fillStyle = ORO; g.font = `800 ${Math.min(110, H * 0.15)}px ${FUENTE}`; g.fillText(String(cuenta), this.cx, H * 0.58); }

    // Durante la cuenta, la primera ficha de cada carril espera al fondo y avanza a su velocidad normal cuando le toca.
    // `anticipo` (0 salvo en el Desafío Virtuoso) alarga la espera si la primera ficha llega después de 1,5 s.
    const esperan = new Set(), espera = t < this.anticipo;
    if (espera) for (const n of chart) { if (n.t > 1.5 + this.anticipo) break; if (n.state === 'pending' && n.t - t > VISTA && !chart.some((o) => o.lane === n.lane && o.t < n.t)) esperan.add(n); }
    for (let i = chart.length - 1; i >= 0; i--) { // de lejos a cerca
      const n = chart[i];
      if (n.state !== 'pending') continue;
      let p = (n.t - t) / VISTA;
      if (p > 1) { if (!esperan.has(n)) continue; p = 1; }
      const s = escalaDe(p), y = this.y(s);
      if (y > H + 40) continue;
      const im = this.notas[n.lane], w = im.w * s, h = im.h * s;
      // Las que esperaban en la cuenta ya eran visibles: no vuelven a aparecer de a poco.
      g.globalAlpha = espera ? 1 : Math.min(1, (1 - p) * 8 + 0.15);
      g.drawImage(im.c, this.centro(n.lane, s) - w / 2, y - h / 2, w, h);
    }
    g.globalAlpha = 1;

    for (const x of this.destellos) {
      const acierto = x.tipo === 'perfecto' || x.tipo === 'bien', cx = this.centro(x.c, 1), texto = TEXTOS[x.tipo];
      g.globalAlpha = Math.max(0, x.vida);
      if (acierto) {
        const f = 1 + (1 - x.vida) * 0.35, w = this.anchoCarril * 0.9 * f, h = (this.altoNota + 8) * f;
        g.strokeStyle = x.tipo === 'perfecto' ? '#fff3cf' : COLORES[x.c]; g.lineWidth = 4 * x.vida;
        redondeado(g, cx - w / 2, linea - h / 2, w, h, h * 0.32); g.stroke();
      }
      // El texto va debajo de la línea para no tapar las fichas que llegan.
      if (texto) { g.fillStyle = texto[1]; g.font = `800 ${Math.max(12, Math.min(16, this.anchoCarril * 0.18))}px ${FUENTE}`; g.fillText(texto[0], cx, linea + this.altoNota + 24); }
      x.vida -= dt * 2.8;
    }
    this.destellos = this.destellos.filter((x) => x.vida > 0);
    if (this.chispas.length) {
      g.globalCompositeOperation = 'lighter';
      for (const c of this.chispas) {
        c.vy += 420 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vida -= dt * 2.4;
        if (c.vida <= 0) continue;
        g.globalAlpha = c.vida; g.drawImage(this.punto, c.x - c.r, c.y - c.r, c.r * 2, c.r * 2);
      }
      g.globalCompositeOperation = 'source-over';
      this.chispas = this.chispas.filter((c) => c.vida > 0);
    }
    g.globalAlpha = 1;
  }
}
