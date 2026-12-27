// RITMO SINFÓNICO · protección contra toques abusivos (v3). Algoritmo y valores validados: 14,9 % del máximo y 0/36 jugadores
// afectados (backups/etapa-r3-v3/ritmo-equilibrio.html.bak). No cambiarlos sin una versión nueva de puntuación.
//   · 10 toques de reserva; un toque al vacío gasta 1; se recupera 1 por segundo.
//   · Un toque a menos de 250 ms de una ficha de su carril nunca gasta: temprano, tarde o doble.
//   · Agotada, se corta el combo y los toques no suman hasta pasar 1 s sin toques al vacío. Vuelve con 5.
//   · Nunca resta puntos ganados. El tiempo es el de la música: en pausa no corre.
const RESERVA = 10, RECARGA = 1, CERCA_S = 0.25, CALMA_S = 1, AL_VOLVER = 5;

export class ReservaToques {
  constructor() { Object.assign(this, { reserva: RESERVA, antes: 0, bloqueado: false, ultimoVacio: -9, bloqueos: 0 }); }

  /** Reemplaza a juez.hit(): devuelve lo mismo, o null si el toque no acertó o no cuenta. */
  tocar(juez, carril, t) {
    this.reserva = Math.min(RESERVA, this.reserva + Math.max(0, t - this.antes) * RECARGA);
    this.antes = t;
    if (this.bloqueado && t - this.ultimoVacio >= CALMA_S) { this.bloqueado = false; this.reserva = AL_VOLVER; }
    const golpe = this.bloqueado ? null : juez.hit(carril, t);
    if (golpe) return golpe;
    if (juez.chart.some((n) => n.lane === carril && Math.abs(n.t - t) <= CERCA_S)) return null;
    this.ultimoVacio = t;
    if (!this.bloqueado && --this.reserva < 0) { this.bloqueado = true; juez.combo = 0; this.bloqueos++; }
    return null;
  }

  /** ¿Hay que mostrar el aviso en este momento? */
  frena(t) { return this.bloqueado && t - this.ultimoVacio < CALMA_S; }
}

// Solo para el Desafío Virtuoso. Con tantas fichas casi siempre hay una a menos de 250 ms, así que la regla de arriba no
// frenaría a quien toca los cuatro carriles sin parar. Acá cuenta la proporción: cada toque sin acierto gasta 1 y cada
// acierto devuelve 1. Quien acierta la mitad de sus toques o más no la agota.
const RESERVA_VIRTUOSA = 20, JUSTO_S = 0.06;
export class ReservaVirtuosa extends ReservaToques {
  constructor() { super(); this.reserva = RESERVA_VIRTUOSA; }

  tocar(juez, carril, t) {
    this.reserva = Math.min(RESERVA_VIRTUOSA, this.reserva + Math.max(0, t - this.antes) * RECARGA);
    this.antes = t;
    if (this.bloqueado && t - this.ultimoVacio >= CALMA_S) { this.bloqueado = false; this.reserva = AL_VOLVER; }
    if (this.bloqueado) { // seguir bien las fichas durante 1 s también desbloquea
      if (!juez.chart.some((n) => n.lane === carril && Math.abs(n.t - t) <= JUSTO_S)) this.ultimoVacio = t;
      return null;
    }
    const golpe = juez.hit(carril, t);
    if (golpe) { this.reserva = Math.min(RESERVA_VIRTUOSA, this.reserva + 1); return golpe; }
    this.ultimoVacio = t;
    if (--this.reserva < 0) { this.bloqueado = true; juez.combo = 0; this.bloqueos++; }
    return null;
  }
}

// Solo Agitato Rock. Mantiene las mismas ventanas y puntos; una pulsación cercana
// a la ficha correcta (máx. 145 ms, una vez por ficha no acertada) no gasta reserva.
// Sirve para que un desfase persistente no se confunda con pulsaciones indiscriminadas.
export class ReservaAgitato extends ReservaVirtuosa {
  constructor() { super(); this.gracias = new Set(); }
  tocar(juez, carril, t) {
    this.reserva = Math.min(RESERVA_VIRTUOSA, this.reserva + Math.max(0, t - this.antes) * RECARGA);
    this.antes = t;
    if (this.bloqueado && t - this.ultimoVacio >= CALMA_S) { this.bloqueado = false; this.reserva = AL_VOLVER; }
    if (this.bloqueado) {
      if (!juez.chart.some(n => n.lane === carril && Math.abs(n.t - t) <= JUSTO_S)) this.ultimoVacio = t;
      return null;
    }
    const golpe = juez.hit(carril, t);
    if (golpe) { this.reserva = Math.min(RESERVA_VIRTUOSA, this.reserva + 1); return golpe; }
    let cercana = null;
    for (const n of juez.chart) {
      if (n.lane !== carril || (n.state !== 'miss' && n.state !== 'pending') || this.gracias.has(n.id)) continue;
      if (Math.abs(n.t - t) <= .145 && (!cercana || Math.abs(n.t - t) < Math.abs(cercana.t - t))) cercana = n;
    }
    if (cercana) { this.gracias.add(cercana.id); return null; }
    this.ultimoVacio = t;
    if (--this.reserva < 0) { this.bloqueado = true; juez.combo = 0; this.bloqueos++; }
    return null;
  }
}
