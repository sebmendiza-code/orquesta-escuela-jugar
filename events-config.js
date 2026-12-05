// Eventos especiales de la pantalla de inicio.
// Para publicar un evento: completá sus datos y poné enabled: true.
// Solo se muestran los eventos habilitados cuya fecha actual esté entre start y end (inclusive, hora local).
// Los ejemplos de abajo están DESHABILITADOS a propósito: no se muestran como activos.
//
// Campos:
//   id          identificador único (sin espacios)
//   enabled     true para mostrarlo
//   name        { es, en }
//   image       ruta opcional, por ejemplo 'assets/evento-navidad.webp' (o null)
//   start, end  fechas 'AAAA-MM-DD'
//   description { es, en }
//   challenges  lista de { es, en }
//   medals      lista de { icon, es, en }
//   color       color de acento opcional (#RRGGBB)
export const SPECIAL_EVENTS = [
  {
    id: 'festival-villa-gesell', enabled: false, color: '#1BD9AE', image: null,
    name: { es: 'Festival de Orquestas Villa Gesell', en: 'Villa Gesell Orchestra Festival' },
    start: '2027-01-15', end: '2027-01-25',
    description: { es: 'Completá los desafíos del festival y ganá su medalla.', en: 'Complete the festival challenges and earn its medal.' },
    challenges: [], medals: [{ icon: '🏖️', es: 'Medalla del Festival', en: 'Festival medal' }],
  },
  {
    id: 'semana-mozart', enabled: false, color: '#FFD52B', image: null,
    name: { es: 'Semana de Mozart', en: 'Mozart Week' }, start: '2027-01-27', end: '2027-02-02',
    description: { es: 'Preguntas y desafíos dedicados a Mozart.', en: 'Questions and challenges about Mozart.' },
    challenges: [], medals: [],
  },
  {
    id: 'semana-beethoven', enabled: false, color: '#FF9C24', image: null,
    name: { es: 'Semana de Beethoven', en: 'Beethoven Week' }, start: '2026-12-14', end: '2026-12-20',
    description: { es: 'Celebramos el natalicio de Beethoven.', en: "Celebrating Beethoven's birthday." },
    challenges: [], medals: [],
  },
  {
    id: 'desafio-piazzolla', enabled: false, color: '#FF28CC', image: null,
    name: { es: 'Desafío Piazzolla', en: 'Piazzolla Challenge' }, start: '2027-03-11', end: '2027-03-17',
    description: { es: 'Tango y nuevo tango con Astor Piazzolla.', en: 'Tango and nuevo tango with Astor Piazzolla.' },
    challenges: [], medals: [],
  },
  {
    id: 'especial-navidad', enabled: false, color: '#22c97a', image: null,
    name: { es: 'Especial de Navidad', en: 'Christmas Special' }, start: '2026-12-20', end: '2026-12-31',
    description: { es: 'Villancicos y música de fin de año.', en: 'Carols and end-of-year music.' },
    challenges: [], medals: [],
  },
  {
    id: 'mes-del-tango', enabled: false, color: '#8B20F5', image: null,
    name: { es: 'Mes del Tango', en: 'Tango Month' }, start: '2027-12-01', end: '2027-12-31',
    description: { es: 'Todo el mes, desafíos de tango.', en: 'Tango challenges all month long.' },
    challenges: [], medals: [],
  },
  {
    id: 'aniversario-orquesta', enabled: false, color: '#00DFFF', image: null,
    name: { es: 'Aniversario de la Orquesta Escuela', en: 'Orchestra School Anniversary' }, start: '2027-01-01', end: '2027-01-07',
    description: { es: 'Festejamos un año más de la Orquesta Escuela.', en: 'Celebrating another year of the Orchestra School.' },
    challenges: [], medals: [],
  },
];

function parseDay(s, endOfDay) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0).getTime();
}
export function activeEvents(now = Date.now()) {
  return SPECIAL_EVENTS.filter((e) => {
    if (!e || e.enabled !== true) return false;
    const a = parseDay(e.start, false);
    const b = parseDay(e.end, true);
    return a != null && b != null && now >= a && now <= b;
  });
}
