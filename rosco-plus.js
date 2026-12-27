// Rosco Musical · motor ampliado del modo solitario (niveles, historial, preguntas audiovisuales,
// respuestas escritas, logros y récords por nivel). Los duelos NO usan este módulo.
import { marathonBank, normalizeAnswer } from './rosco-maraton.js';
import { appStorage } from './app-storage.js';

const LS = {
  get(key, fallback) { try { const v = JSON.parse(appStorage.getItem(key)); return v ?? fallback; } catch (e) { return fallback; } },
  set(key, value) { try { appStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } },
};
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------------------------------------------------------------- Niveles
export const ROSCO_LEVELS = ['principiante', 'intermedio', 'avanzado', 'experto', 'infinito'];
export const LEVEL_INFO = {
  principiante: { es: 'Principiante', en: 'Beginner', tiers: [1, 2], mult: 1, time: 20, maxErrors: 8, media: 0.22,
    descEs: 'Figuras, instrumentos, notas y danzas. Ideal para empezar.', descEn: 'Notes, instruments and dances. Perfect to start.' },
  intermedio: { es: 'Intermedio', en: 'Intermediate', tiers: [2, 3], mult: 1.4, time: 16, maxErrors: 6, media: 0.2,
    descEs: 'Compositores, tango, folclore y lenguaje musical.', descEn: 'Composers, tango, folk and music theory.' },
  avanzado: { es: 'Avanzado', en: 'Advanced', tiers: [4, 3], mult: 1.8, time: 14, maxErrors: 5, media: 0.16,
    descEs: 'Armonía, formas, repertorio e intervalos de oído.', descEn: 'Harmony, forms, repertoire and ear training.' },
  experto: { es: 'Experto', en: 'Expert', tiers: [5, 6], mult: 2.3, time: 12, maxErrors: 4, media: 0.14,
    descEs: 'Historia, orquestación y teoría para músicos formados.', descEn: 'History, orchestration and theory for trained musicians.' },
  infinito: { es: 'Desafío infinito', en: 'Endless challenge', tiers: [1], mult: 1, time: 20, maxErrors: 8, media: 0.2,
    descEs: 'Empieza fácil y sube un escalón con cada rosco completado. No termina.', descEn: 'Starts easy and climbs with every completed wheel. Never ends.' },
};
const ORDER = ['principiante', 'intermedio', 'avanzado', 'experto'];

// Desafío infinito: 1 rosco Principiante, 2 Intermedio, 2 Avanzado, luego Experto y Experto +1, +2…
// Niveles fijos (v1.2.2): arrancan en el nivel elegido y suben un escalón cada 2 roscos completados
// («climb»): preguntas de nivel más alto, menos tiempo y mayor multiplicador. Sin tope de rondas.
export function stageFor(levelKey, roscoNumber) {
  if (levelKey !== 'infinito') return { level: levelKey, plus: 0, climb: Math.floor((Math.max(1, roscoNumber) - 1) / 2) };
  const n = Math.max(1, roscoNumber);
  if (n <= 1) return { level: 'principiante', plus: 0 };
  if (n <= 3) return { level: 'intermedio', plus: 0 };
  if (n <= 5) return { level: 'avanzado', plus: 0 };
  return { level: 'experto', plus: n - 6 };
}
export function stageIndex(levelKey, roscoNumber) { // 0..3 = nivel, +plus
  const s = stageFor(levelKey, roscoNumber);
  return ORDER.indexOf(s.level) + s.plus;
}
export function stageLabel(levelKey, roscoNumber, lang) {
  const s = stageFor(levelKey, roscoNumber);
  const name = LEVEL_INFO[s.level][lang === 'en' ? 'en' : 'es'];
  if (s.climb > 0) return `${name} ↑${s.climb}`;
  return s.plus > 0 ? `${name} +${s.plus}` : name;
}
export function labelForStageIndex(index, lang) {
  const i = Math.max(0, index);
  const name = LEVEL_INFO[ORDER[Math.min(3, i)]][lang === 'en' ? 'en' : 'es'];
  return i > 3 ? `${name} +${i - 3}` : name;
}
export function levelName(levelKey, lang) { return LEVEL_INFO[levelKey]?.[lang === 'en' ? 'en' : 'es'] || levelKey; }

// Parámetros de un rosco: niveles de pregunta, tiempo, multiplicador, errores permitidos y cuota audiovisual.
export function stageParams(levelKey, roscoNumber) {
  const s = stageFor(levelKey, roscoNumber);
  const info = LEVEL_INFO[s.level];
  const plus = s.plus;
  const climb = s.climb || 0;
  if (climb > 0) {
    // Niveles fijos en ascenso: el rango de preguntas sube (hasta Maestro), el tiempo baja y el multiplicador crece.
    return {
      level: s.level,
      plus: 0,
      climb,
      tiers: info.tiers.map((t) => Math.min(6, t + climb)),
      time: Math.max(9, info.time - climb * 0.75),
      mult: Math.round(info.mult * (1 + Math.min(2, climb * 0.12)) * 100) / 100,
      maxErrors: info.maxErrors,
      mediaShare: Math.min(0.32, info.media + climb * 0.02),
    };
  }
  return {
    level: s.level,
    plus,
    tiers: plus > 0 ? [6, 5] : info.tiers,
    time: Math.max(9, info.time - plus * 0.5),
    mult: Math.round(info.mult * (1 + Math.min(1, plus * 0.08)) * 100) / 100,
    maxErrors: levelKey === 'infinito' ? Math.max(2, info.maxErrors - Math.floor(plus / 2)) : info.maxErrors,
    mediaShare: Math.min(0.32, info.media + plus * 0.02),
  };
}

// ---------------------------------------------------------------- Temáticas nuevas
export const EXTRA_THEMES = {
  T: ['Tango argentino', 'Argentine tango'],
  F: ['Folclore argentino y latinoamericano', 'Argentine and Latin American folk'],
  P: ['Práctica instrumental y orquestal', 'Instrumental and orchestral practice'],
};

// ---------------------------------------------------------------- Preguntas nuevas
// Formato: [letra, nivel 1–6, temática, pista, [respuesta, distractor, distractor, distractor], explicación opcional]
// «Contiene X:» al comienzo = la respuesta contiene la letra; en otro caso empieza con ella.
const PLUS_ES = [
  ['A', 1, 'I', 'Instrumento de cuerdas pulsadas de gran tamaño que, en su versión de concierto, tiene pedales.', ['Arpa', 'Guitarra', 'Piano', 'Laúd'], 'El arpa de concierto tiene 47 cuerdas y 7 pedales.'],
  ['A', 1, 'L', 'Término italiano que indica un tempo lento, más lento que andante.', ['Adagio', 'Allegro', 'Presto', 'Vivace']],
  ['A', 1, 'P', 'Ajustar un instrumento para que suene a la altura correcta.', ['Afinar', 'Ensayar', 'Dirigir', 'Copiar']],
  ['A', 4, 'T', 'Bandoneonista apodado «el Tigre del bandoneón», autor de «Derecho viejo»: Eduardo ___.', ['Arolas', 'Troilo', 'Pugliese', 'Di Sarli']],
  ['B', 1, 'L', 'Figura musical que dura la mitad de una redonda.', ['Blanca', 'Negra', 'Corchea', 'Semicorchea'], 'En 4/4 la blanca dura dos tiempos.'],
  ['B', 1, 'L', 'Signo que baja medio tono la nota.', ['Bemol', 'Sostenido', 'Becuadro', 'Calderón']],
  ['B', 1, 'D', 'Varita con la que el director marca el compás.', ['Batuta', 'Baqueta', 'Púa', 'Clavija']],
  ['B', 2, 'F', 'Tambor del folclore argentino hecho con un tronco ahuecado y parches de cuero: ___ legüero.', ['Bombo', 'Cajón', 'Redoblante', 'Tambor'], 'El bombo legüero acompaña chacareras y zambas.'],
  ['B', 2, 'C', 'Compositor alemán de los Conciertos de Brandeburgo.', ['Bach', 'Händel', 'Telemann', 'Vivaldi']],
  ['B', 3, 'R', 'Obra orquestal de Ravel (1928) construida sobre un único gran crescendo y un ritmo de caja repetido.', ['Bolero', 'La valse', 'Pavana', 'Ondina']],
  ['C', 1, 'L', 'Figura musical que dura la mitad de una negra.', ['Corchea', 'Blanca', 'Redonda', 'Semicorchea']],
  ['C', 1, 'G', 'Grupo de personas que cantan juntas.', ['Coro', 'Banda', 'Orquesta', 'Dúo']],
  ['C', 2, 'F', 'Danza folclórica argentina de ritmo vivo en 6/8, muy ligada a Santiago del Estero.', ['Chacarera', 'Zamba', 'Vidala', 'Milonga']],
  ['C', 2, 'F', 'Género del Litoral argentino, muy cultivado en Corrientes, con acordeón o bandoneón.', ['Chamamé', 'Cueca', 'Huayno', 'Candombe']],
  ['C', 3, 'T', 'Tango de Ángel Villoldo estrenado en 1903: El ___.', ['Choclo', 'Entrerriano', 'Once', 'Firulete']],
  ['C', 4, 'P', 'Técnica de cuerdas que consiste en tocar con la madera del arco.', ['Col legno', 'Pizzicato', 'Trémolo', 'Spiccato']],
  ['D', 1, 'L', 'Primera nota de la escala de do mayor.', ['Do', 'Re', 'Mi', 'Fa']],
  ['D', 1, 'D', 'Persona que guía a la orquesta con la batuta.', ['Director', 'Pianista', 'Solista', 'Copista']],
  ['D', 3, 'C', 'Compositor checo de la Sinfonía «del Nuevo Mundo».', ['Dvořák', 'Smetana', 'Janáček', 'Mahler']],
  ['D', 3, 'L', 'Indicación «dim.»: disminuir gradualmente la intensidad.', ['Diminuendo', 'Crescendo', 'Ritardando', 'Accelerando']],
  ['D', 4, 'T', 'Director de orquesta típica apodado «el Señor del tango», autor de «Bahía Blanca»: Carlos ___.', ['Di Sarli', 'Canaro', 'Troilo', 'Pugliese']],
  ['E', 1, 'L', 'Sucesión ordenada de notas, como do, re, mi, fa, sol, la, si.', ['Escala', 'Acorde', 'Compás', 'Clave']],
  ['E', 1, 'P', 'Práctica de la orquesta antes del concierto.', ['Ensayo', 'Estreno', 'Bis', 'Aplauso']],
  ['E', 1, 'G', 'Lugar donde se ubican los músicos para actuar frente al público.', ['Escenario', 'Atril', 'Palco', 'Pasillo']],
  ['E', 3, 'C', 'Compositor inglés de las Variaciones «Enigma».', ['Elgar', 'Holst', 'Britten', 'Purcell']],
  ['F', 1, 'L', 'Nota que sigue a mi en la escala de do mayor.', ['Fa', 'Sol', 'Re', 'La']],
  ['F', 1, 'L', 'Indicación «f» de la partitura: tocar ___.', ['Forte', 'Piano', 'Lento', 'Legato'], 'Forte significa fuerte en italiano.'],
  ['F', 3, 'M', 'Forma polifónica en la que un sujeto se imita sucesivamente entre las voces, cumbre del arte de Bach.', ['Fuga', 'Fantasía', 'Sonata', 'Suite']],
  ['F', 3, 'L', 'Signo, también llamado calderón, que prolonga una nota a criterio del intérprete.', ['Fermata', 'Ligadura', 'Staccato', 'Acento']],
  ['G', 1, 'I', 'Instrumento de seis cuerdas muy usado en el folclore argentino.', ['Guitarra', 'Charango', 'Violín', 'Arpa']],
  ['G', 2, 'A', 'Compositor argentino del ballet Estancia, cuya «Danza final» es un malambo: Alberto ___.', ['Ginastera', 'Guastavino', 'Piazzolla', 'Williams']],
  ['G', 3, 'F', 'Danza folclórica argentina de pareja suelta, vivaz, en 6/8, con zapateo y zarandeo.', ['Gato', 'Zamba', 'Vidala', 'Milonga']],
  ['H', 1, 'G', 'Canción solemne que representa a un país.', ['Himno', 'Marcha', 'Canon', 'Coral']],
  ['H', 2, 'F', 'Contiene H: pequeño instrumento andino de cuerdas, a veces hecho con caparazón de quirquincho.', ['Charango', 'Quena', 'Bombo', 'Guitarra']],
  ['I', 2, 'L', 'Distancia de altura entre dos notas.', ['Intervalo', 'Acorde', 'Compás', 'Pulso']],
  ['I', 2, 'P', 'Crear música en el momento, sin leerla.', ['Improvisar', 'Ensayar', 'Transportar', 'Afinar']],
  ['J', 1, 'G', 'Género musical nacido en Nueva Orleans a comienzos del siglo XX.', ['Jazz', 'Tango', 'Bolero', 'Rock']],
  ['J', 3, 'C', 'Nombre de pila de Strauss hijo, autor del vals «El Danubio azul».', ['Johann', 'Richard', 'Josef', 'Franz']],
  ['K', 1, 'I', 'Pequeño instrumento que suena al tararear dentro de él.', ['Kazoo', 'Flauta', 'Ocarina', 'Silbato']],
  ['L', 1, 'P', 'Nota de referencia que da el oboe para que afine la orquesta.', ['La', 'Do', 'Mi', 'Sol']],
  ['L', 2, 'L', 'Línea curva que une dos notas de igual altura y suma sus duraciones.', ['Ligadura', 'Barra', 'Plica', 'Puntillo']],
  ['L', 3, 'I', 'Instrumento de cuerda pulsada con caja en forma de pera, muy usado en el Renacimiento.', ['Laúd', 'Arpa', 'Cítara', 'Mandolina']],
  ['M', 1, 'P', 'Aparato que marca el pulso con un tic-tac regular.', ['Metrónomo', 'Afinador', 'Atril', 'Diapasón']],
  ['M', 2, 'F', 'Danza folclórica argentina de zapateo, tradicionalmente masculina y sin pareja.', ['Malambo', 'Chacarera', 'Zamba', 'Gato']],
  ['M', 2, 'T', 'Género rioplatense hermano del tango, de ritmo más vivo y en 2/4.', ['Milonga', 'Vals', 'Candombe', 'Zamba']],
  ['N', 1, 'L', 'Figura musical que dura un tiempo en el compás de 4/4.', ['Negra', 'Blanca', 'Corchea', 'Redonda']],
  ['N', 3, 'R', 'Pieza para piano de carácter soñador que Chopin hizo célebre.', ['Nocturno', 'Estudio', 'Vals', 'Polonesa']],
  ['Ñ', 1, 'G', 'Contiene Ñ: lo que hace un profesor de música con sus alumnos.', ['Enseñar', 'Tocar', 'Dirigir', 'Cantar']],
  ['O', 1, 'G', 'Gran conjunto de instrumentistas guiado por un director.', ['Orquesta', 'Coro', 'Banda', 'Trío']],
  ['O', 1, 'I', 'Instrumento de teclado con tubos, típico de las iglesias.', ['Órgano', 'Piano', 'Clave', 'Celesta']],
  ['O', 2, 'L', 'Intervalo de ocho notas, como de do a do.', ['Octava', 'Quinta', 'Sexta', 'Tercera']],
  ['O', 3, 'R', 'Introducción orquestal de una ópera.', ['Obertura', 'Aria', 'Coda', 'Recitativo']],
  ['P', 1, 'L', 'Indicación «p» de la partitura: tocar suave.', ['Piano', 'Forte', 'Presto', 'Largo']],
  ['P', 1, 'L', 'Las cinco líneas donde se escriben las notas.', ['Pentagrama', 'Compás', 'Clave', 'Plica']],
  ['P', 2, 'P', 'Técnica de pulsar las cuerdas con los dedos en lugar de usar el arco.', ['Pizzicato', 'Legato', 'Trémolo', 'Glissando']],
  ['P', 3, 'T', 'Director y pianista de tango, autor de «La yumba»: Osvaldo ___.', ['Pugliese', 'Troilo', 'Di Sarli', 'Canaro']],
  ['Q', 1, 'O', 'Grupo de cinco músicos.', ['Quinteto', 'Cuarteto', 'Trío', 'Sexteto']],
  ['Q', 2, 'F', 'Flauta andina de caña con una muesca en el extremo.', ['Quena', 'Zampoña', 'Ocarina', 'Pinkillo']],
  ['Q', 2, 'L', 'Intervalo de cinco notas, como de do a sol.', ['Quinta', 'Cuarta', 'Sexta', 'Octava']],
  ['R', 1, 'L', 'Figura musical que dura cuatro tiempos en el compás de 4/4.', ['Redonda', 'Blanca', 'Negra', 'Corchea']],
  ['R', 2, 'L', 'Indicación «rit.»: ir más despacio poco a poco.', ['Ritardando', 'Accelerando', 'Crescendo', 'Staccato']],
  ['R', 3, 'T', '«La cumparsita» fue compuesta por el uruguayo Gerardo Matos ___.', ['Rodríguez', 'Villoldo', 'Arolas', 'Canaro']],
  ['S', 1, 'L', 'Signo que sube medio tono la nota.', ['Sostenido', 'Bemol', 'Becuadro', 'Puntillo']],
  ['S', 1, 'L', 'Signo que indica un momento sin sonido.', ['Silencio', 'Calderón', 'Ligadura', 'Acento']],
  ['S', 2, 'R', 'Obra orquestal en varios movimientos, como las nueve de Beethoven.', ['Sinfonía', 'Ópera', 'Cantata', 'Misa']],
  ['T', 1, 'I', 'Instrumento de percusión de parche afinable que se toca con mazas en la orquesta.', ['Timbal', 'Bombo', 'Platillo', 'Pandero']],
  ['T', 1, 'I', 'Instrumento de percusión metálico con forma de triángulo.', ['Triángulo', 'Platillo', 'Caja', 'Bombo']],
  ['T', 2, 'L', 'Velocidad a la que se interpreta una obra.', ['Tempo', 'Timbre', 'Tono', 'Tutti']],
  ['T', 2, 'L', 'Cualidad que distingue una flauta de un violín aunque toquen la misma nota.', ['Timbre', 'Altura', 'Intensidad', 'Duración']],
  ['T', 3, 'T', 'Bandoneonista y director apodado «Pichuco»: Aníbal ___.', ['Troilo', 'Pugliese', 'Piazzolla', 'Arolas']],
  ['U', 1, 'I', 'Contiene U: instrumento de metal más grave de la orquesta.', ['Tuba', 'Trompeta', 'Corno', 'Trombón']],
  ['U', 1, 'O', 'Contiene U: conjunto de cuatro músicos.', ['Cuarteto', 'Trío', 'Sexteto', 'Octeto']],
  ['U', 2, 'T', 'Contiene U: tango más famoso del mundo, de Gerardo Matos Rodríguez.', ['La cumparsita', 'El choclo', 'Adiós Nonino', 'Libertango']],
  ['U', 3, 'M', 'Varios instrumentos tocando exactamente la misma altura a la vez.', ['Unísono', 'Acorde', 'Arpegio', 'Canon']],
  ['V', 1, 'I', 'Instrumento de cuerda frotada más agudo de la orquesta.', ['Violín', 'Viola', 'Violonchelo', 'Contrabajo']],
  ['V', 2, 'T', 'Danza en 3/4 que las orquestas de tango tocan como «___ criollo».', ['Vals', 'Milonga', 'Zamba', 'Polca']],
  ['V', 3, 'P', 'Leve oscilación de la altura que da expresividad a una nota larga.', ['Vibrato', 'Trémolo', 'Trino', 'Glissando']],
  ['W', 1, 'C', 'Nombre de pila de Mozart.', ['Wolfgang', 'Ludwig', 'Johann', 'Franz']],
  ['W', 4, 'C', 'Compositor alemán de la ópera «El cazador furtivo»: Carl Maria von ___.', ['Weber', 'Wagner', 'Schumann', 'Brahms']],
  ['X', 1, 'I', 'Instrumento de láminas de madera que se golpean con baquetas.', ['Xilófono', 'Metalófono', 'Triángulo', 'Pandero']],
  ['X', 2, 'L', 'Contiene X: intervalo de seis notas, como de do a la.', ['Sexta', 'Quinta', 'Cuarta', 'Octava']],
  ['Y', 4, 'P', 'Violonchelista célebre nacido en París en 1955, hijo de padres chinos: ___ Ma.', ['Yo-Yo', 'Lang', 'Jian', 'Wang']],
  ['Z', 1, 'F', 'Danza folclórica argentina de pareja con pañuelo, en 6/8, de carácter elegante.', ['Zamba', 'Chacarera', 'Gato', 'Malambo']],
  ['Z', 2, 'F', 'Instrumento andino de cañas en hileras, también llamado siku.', ['Zampoña', 'Quena', 'Charango', 'Erke']],
];

const PLUS_EN = [
  ['A', 1, 'L', 'Italian tempo marking for a slow pace, slower than andante.', ['Adagio', 'Allegro', 'Presto', 'Vivace']],
  ['A', 1, 'G', 'The people who listen to a concert.', ['Audience', 'Orchestra', 'Choir', 'Band']],
  ['A', 4, 'T', 'Bandoneonist nicknamed “the Tiger of the bandoneon”, composer of “Derecho viejo”: Eduardo ___.', ['Arolas', 'Troilo', 'Pugliese', 'Di Sarli']],
  ['B', 1, 'I', 'Button-and-bellows instrument at the heart of Argentine tango.', ['Bandoneon', 'Accordion', 'Piano', 'Violin']],
  ['B', 1, 'D', 'Stick a conductor uses to lead the orchestra.', ['Baton', 'Bow', 'Mallet', 'Pick']],
  ['B', 2, 'F', 'Argentine folk drum made from a hollowed trunk and leather heads: the ___ legüero.', ['Bombo', 'Snare', 'Conga', 'Cajón']],
  ['B', 2, 'C', 'German composer of the Brandenburg Concertos.', ['Bach', 'Handel', 'Telemann', 'Vivaldi']],
  ['B', 3, 'R', 'Ravel’s 1928 orchestral piece built on one long crescendo over a repeated snare rhythm.', ['Boléro', 'La valse', 'Pavane', 'Ondine']],
  ['C', 1, 'G', 'Group of people who sing together.', ['Choir', 'Band', 'Orchestra', 'Duo']],
  ['C', 2, 'F', 'Lively Argentine folk dance in 6/8, closely tied to Santiago del Estero.', ['Chacarera', 'Zamba', 'Vidala', 'Milonga']],
  ['C', 2, 'F', 'Folk genre from Corrientes, in Argentina’s Litoral, played with accordion or bandoneon.', ['Chamamé', 'Cueca', 'Huayno', 'Candombe']],
  ['C', 3, 'T', 'Ángel Villoldo’s tango premiered in 1903: El ___.', ['Choclo', 'Entrerriano', 'Once', 'Firulete']],
  ['C', 4, 'P', 'String technique of playing with the wood of the bow.', ['Col legno', 'Pizzicato', 'Tremolo', 'Spiccato']],
  ['D', 1, 'G', 'Piece for two performers.', ['Duet', 'Trio', 'Quartet', 'Solo']],
  ['D', 3, 'C', 'Czech composer of the “New World” Symphony.', ['Dvořák', 'Smetana', 'Janáček', 'Mahler']],
  ['D', 3, 'L', 'Marking “dim.”: gradually get softer.', ['Diminuendo', 'Crescendo', 'Ritardando', 'Accelerando']],
  ['D', 4, 'T', 'Tango bandleader nicknamed “the Gentleman of Tango”, composer of “Bahía Blanca”: Carlos ___.', ['Di Sarli', 'Canaro', 'Troilo', 'Pugliese']],
  ['E', 1, 'L', 'US name for the note worth half a quarter note.', ['Eighth note', 'Half note', 'Whole note', 'Sixteenth note']],
  ['E', 2, 'G', 'General word for a group of musicians performing together.', ['Ensemble', 'Soloist', 'Audience', 'Score']],
  ['E', 3, 'C', 'English composer of the “Enigma” Variations.', ['Elgar', 'Holst', 'Britten', 'Purcell']],
  ['F', 1, 'L', 'Marking “f” in the score: play ___.', ['Forte', 'Piano', 'Lento', 'Legato'], 'Forte means loud in Italian.'],
  ['F', 1, 'I', 'Woodwind instrument held sideways.', ['Flute', 'Oboe', 'Clarinet', 'Bassoon']],
  ['F', 3, 'M', 'Polyphonic form in which a subject is imitated from voice to voice, a peak of Bach’s art.', ['Fugue', 'Fantasia', 'Sonata', 'Suite']],
  ['F', 3, 'L', 'Sign that holds a note as long as the performer chooses.', ['Fermata', 'Slur', 'Staccato', 'Accent']],
  ['G', 1, 'I', 'Six-string instrument central to Argentine folk music.', ['Guitar', 'Charango', 'Violin', 'Harp']],
  ['G', 2, 'A', 'Argentine composer of the ballet Estancia, whose “Final Dance” is a malambo: Alberto ___.', ['Ginastera', 'Guastavino', 'Piazzolla', 'Williams']],
  ['G', 3, 'F', 'Lively Argentine couple dance in 6/8 with foot-stamping and skirt-swirling.', ['Gato', 'Zamba', 'Vidala', 'Milonga']],
  ['H', 1, 'I', 'Large plucked string instrument that has pedals in its concert version.', ['Harp', 'Guitar', 'Piano', 'Lute'], 'The concert harp has 47 strings and 7 pedals.'],
  ['H', 1, 'L', 'US name for the note worth two quarter notes.', ['Half note', 'Whole note', 'Eighth note', 'Quarter note']],
  ['I', 2, 'L', 'A third, a fifth or an octave is one of these.', ['Interval', 'Chord', 'Measure', 'Pulse']],
  ['I', 2, 'P', 'To create music on the spot without reading it.', ['Improvise', 'Rehearse', 'Transpose', 'Tune']],
  ['J', 1, 'G', 'Music genre born in New Orleans in the early 20th century.', ['Jazz', 'Tango', 'Bolero', 'Rock']],
  ['J', 3, 'C', 'First name of Strauss II, composer of “The Blue Danube”.', ['Johann', 'Richard', 'Josef', 'Franz']],
  ['K', 1, 'I', 'Small instrument that sounds when you hum into it.', ['Kazoo', 'Flute', 'Ocarina', 'Whistle']],
  ['K', 1, 'I', 'Instrument family with black and white keys you press with your fingers.', ['Keyboard', 'Fretboard', 'Bridge', 'Bow']],
  ['L', 1, 'G', 'Gentle song to help a child fall asleep.', ['Lullaby', 'March', 'Anthem', 'Fanfare']],
  ['L', 2, 'L', 'Playing notes smoothly connected.', ['Legato', 'Staccato', 'Accent', 'Forte']],
  ['L', 3, 'I', 'Pear-shaped plucked string instrument popular in the Renaissance.', ['Lute', 'Harp', 'Zither', 'Mandolin']],
  ['M', 1, 'P', 'Device that keeps a steady tick-tock pulse.', ['Metronome', 'Tuner', 'Music stand', 'Tuning fork']],
  ['M', 2, 'F', 'Argentine folk dance of foot-stamping, traditionally danced by men without a partner.', ['Malambo', 'Chacarera', 'Zamba', 'Gato']],
  ['M', 2, 'T', 'River Plate genre related to tango, livelier and in 2/4.', ['Milonga', 'Waltz', 'Candombe', 'Zamba']],
  ['N', 2, 'L', 'Sign that cancels a sharp or a flat.', ['Natural', 'Sharp', 'Flat', 'Fermata']],
  ['N', 3, 'R', 'Dreamy piano piece that Chopin made famous.', ['Nocturne', 'Étude', 'Waltz', 'Polonaise']],
  ['O', 1, 'G', 'Large group of instrumentalists led by a conductor.', ['Orchestra', 'Choir', 'Band', 'Trio']],
  ['O', 1, 'I', 'Keyboard instrument with pipes, typical of churches.', ['Organ', 'Piano', 'Harpsichord', 'Celesta']],
  ['O', 2, 'L', 'Interval spanning eight notes, such as C to C.', ['Octave', 'Fifth', 'Sixth', 'Third']],
  ['O', 3, 'R', 'Orchestral introduction to an opera.', ['Overture', 'Aria', 'Coda', 'Recitative']],
  ['P', 1, 'L', 'Marking “p” in the score: play softly.', ['Piano', 'Forte', 'Presto', 'Largo']],
  ['P', 2, 'P', 'Plucking the strings with the fingers instead of using the bow.', ['Pizzicato', 'Legato', 'Tremolo', 'Glissando']],
  ['P', 3, 'T', 'Tango pianist and bandleader, composer of “La yumba”: Osvaldo ___.', ['Pugliese', 'Troilo', 'Di Sarli', 'Canaro']],
  ['Q', 1, 'O', 'Group of five musicians.', ['Quintet', 'Quartet', 'Trio', 'Sextet']],
  ['Q', 1, 'L', 'US name for the note that gets one beat in 4/4.', ['Quarter note', 'Half note', 'Whole note', 'Eighth note']],
  ['Q', 2, 'F', 'Andean cane flute with a notch at the end.', ['Quena', 'Zampoña', 'Ocarina', 'Pinkillo']],
  ['R', 1, 'L', 'Symbol that marks a moment of silence.', ['Rest', 'Tie', 'Accent', 'Slur']],
  ['R', 2, 'L', 'Marking “rit.”: gradually slow down.', ['Ritardando', 'Accelerando', 'Crescendo', 'Staccato']],
  ['R', 3, 'T', '“La cumparsita” was composed by Uruguayan Gerardo Matos ___.', ['Rodríguez', 'Villoldo', 'Arolas', 'Canaro']],
  ['S', 1, 'L', 'Sign that raises a note by a half step.', ['Sharp', 'Flat', 'Natural', 'Dot']],
  ['S', 1, 'L', 'The five lines on which notes are written.', ['Staff', 'Bar', 'Clef', 'Score']],
  ['S', 2, 'R', 'Orchestral work in several movements, like Beethoven’s nine.', ['Symphony', 'Opera', 'Cantata', 'Mass']],
  ['T', 1, 'I', 'Tunable orchestral drums played with mallets.', ['Timpani', 'Bass drum', 'Cymbals', 'Tambourine']],
  ['T', 1, 'I', 'Metal percussion instrument shaped like a triangle.', ['Triangle', 'Cymbal', 'Snare drum', 'Bass drum']],
  ['T', 2, 'L', 'The speed at which a piece is performed.', ['Tempo', 'Timbre', 'Pitch', 'Tutti']],
  ['T', 2, 'L', 'Quality that tells a flute from a violin even on the same note.', ['Timbre', 'Pitch', 'Volume', 'Duration']],
  ['T', 3, 'T', 'Bandoneonist and bandleader nicknamed “Pichuco”: Aníbal ___.', ['Troilo', 'Pugliese', 'Piazzolla', 'Arolas']],
  ['U', 1, 'I', 'Contains U: lowest brass instrument of the orchestra.', ['Tuba', 'Horn', 'Trombone', 'Cornet']],
  ['U', 1, 'O', 'Contains U: group of four musicians.', ['Quartet', 'Trio', 'Sextet', 'Octet']],
  ['U', 3, 'M', 'Several instruments playing exactly the same pitch at once.', ['Unison', 'Chord', 'Arpeggio', 'Canon']],
  ['V', 1, 'I', 'Highest-pitched bowed string instrument of the orchestra.', ['Violin', 'Viola', 'Cello', 'Double bass']],
  ['V', 3, 'P', 'Slight wavering of pitch that makes a long note expressive.', ['Vibrato', 'Tremolo', 'Trill', 'Glissando']],
  ['W', 1, 'C', 'Mozart’s first name.', ['Wolfgang', 'Ludwig', 'Johann', 'Franz']],
  ['W', 1, 'L', 'US name for the note worth four quarter notes.', ['Whole note', 'Half note', 'Quarter note', 'Eighth note']],
  ['W', 2, 'T', 'Dance in 3/4 that tango orchestras play as the “vals criollo”.', ['Waltz', 'Milonga', 'Zamba', 'Polka']],
  ['W', 4, 'C', 'German composer of the opera Der Freischütz: Carl Maria von ___.', ['Weber', 'Wagner', 'Schumann', 'Brahms']],
  ['X', 1, 'I', 'Instrument with wooden bars struck with mallets.', ['Xylophone', 'Glockenspiel', 'Triangle', 'Tambourine']],
  ['X', 2, 'O', 'Contains X: group of six musicians.', ['Sextet', 'Quartet', 'Quintet', 'Trio']],
  ['Y', 2, 'R', 'Contains Y: orchestral work in several movements, like Beethoven’s nine.', ['Symphony', 'Sonata', 'Concerto', 'Suite']],
  ['Y', 4, 'P', 'Famous cellist born in Paris in 1955 to Chinese parents: ___ Ma.', ['Yo-Yo', 'Lang', 'Jian', 'Wang']],
  ['Z', 1, 'F', 'Elegant Argentine couple dance with handkerchiefs, in 6/8.', ['Zamba', 'Chacarera', 'Gato', 'Malambo']],
  ['Z', 2, 'F', 'Andean panpipes made of rows of canes, also called siku.', ['Zampoña', 'Quena', 'Charango', 'Erke']],
];

// ---------------------------------------------------------------- Ampliación del banco (v1.2.2)
// Se agregan DESPUÉS de PLUS_* para que los ids existentes (historial) no cambien.
const MORE_ES = [
  ['A', 2, 'I', 'Instrumento de fuelle y teclado muy usado en el chamamé.', ['Acordeón', 'Bandoneón', 'Piano', 'Órgano']],
  ['A', 3, 'R', 'Pieza vocal solista de una ópera, como «Nessun dorma».', ['Aria', 'Coro', 'Obertura', 'Recitativo']],
  ['B', 2, 'C', 'Compositor alemán de nueve sinfonías que perdió la audición en su madurez.', ['Beethoven', 'Brahms', 'Bruckner', 'Haydn']],
  ['B', 1, 'P', 'Pieza extra que el público pide con aplausos al final de un concierto.', ['Bis', 'Ensayo', 'Estreno', 'Solo']],
  ['C', 3, 'C', 'Compositor polaco, «poeta del piano», autor de nocturnos y polonesas.', ['Chopin', 'Liszt', 'Schumann', 'Mendelssohn']],
  ['C', 1, 'I', 'Nombre corto del violonchelo, que se toca sentado y apoyado en el piso.', ['Chelo', 'Violín', 'Arpa', 'Guitarra']],
  ['D', 2, 'C', 'Compositor francés de «Claro de luna» y «El mar».', ['Debussy', 'Ravel', 'Satie', 'Fauré']],
  ['D', 3, 'P', 'Horquilla metálica que da una nota fija para afinar.', ['Diapasón', 'Metrónomo', 'Atril', 'Afinador']],
  ['E', 2, 'P', 'Primera presentación pública de una obra nueva.', ['Estreno', 'Ensayo', 'Bis', 'Intervalo']],
  ['F', 2, 'I', 'Instrumento grave de viento-madera, de doble lengüeta y largo tubo doblado.', ['Fagot', 'Oboe', 'Flauta', 'Clarinete']],
  ['F', 1, 'I', 'Instrumento de viento-madera que se sostiene de costado, en forma transversal.', ['Flauta', 'Oboe', 'Clarinete', 'Fagot']],
  ['G', 3, 'P', 'Deslizamiento continuo de una nota a otra.', ['Glissando', 'Staccato', 'Trino', 'Acento']],
  ['G', 2, 'T', 'Cantor de tango apodado «el Zorzal criollo»: Carlos ___.', ['Gardel', 'Goyeneche', 'Castillo', 'Rivero']],
  ['H', 3, 'C', 'Compositor austríaco llamado «padre de la sinfonía».', ['Haydn', 'Mozart', 'Schubert', 'Beethoven']],
  ['H', 4, 'C', 'Compositor alemán radicado en Londres, autor del oratorio «El Mesías».', ['Händel', 'Bach', 'Purcell', 'Telemann']],
  ['I', 1, 'G', 'Músico que toca un instrumento.', ['Instrumentista', 'Cantante', 'Director', 'Compositor']],
  ['I', 3, 'P', 'Tocar una obra frente al público con estilo personal.', ['Interpretar', 'Afinar', 'Copiar', 'Ensayar']],
  ['J', 2, 'G', 'Danza tradicional española en compás ternario, típica de Aragón.', ['Jota', 'Sardana', 'Muñeira', 'Fandango']],
  ['J', 3, 'G', 'Grupo de personas que decide el ganador de un concurso de música.', ['Jurado', 'Público', 'Elenco', 'Coro']],
  ['K', 3, 'C', 'Compositor armenio de la «Danza del sable»: Aram ___.', ['Khachaturian', 'Prokófiev', 'Borodín', 'Glinka']],
  ['K', 2, 'G', 'Entretenimiento de cantar sobre pistas grabadas sin voz.', ['Karaoke', 'Playback', 'Remix', 'Ensayo']],
  ['L', 2, 'L', 'Tempo muy lento y amplio.', ['Largo', 'Presto', 'Allegro', 'Vivace']],
  ['L', 3, 'C', 'Pianista húngaro virtuoso, autor de las Rapsodias húngaras.', ['Liszt', 'Chopin', 'Brahms', 'Bartók']],
  ['M', 2, 'R', 'Danza cortesana en 3/4 que aparece en sinfonías de Haydn y Mozart.', ['Minué', 'Vals', 'Polca', 'Gavota']],
  ['M', 3, 'C', 'Compositor alemán del Concierto para violín en mi menor y de la Marcha nupcial.', ['Mendelssohn', 'Schumann', 'Brahms', 'Weber']],
  ['N', 1, 'L', 'Signo escrito en el pentagrama que representa un sonido.', ['Nota', 'Clave', 'Barra', 'Silencio']],
  ['Ñ', 3, 'P', 'Contiene Ñ: tocar junto a un solista como apoyo, por ejemplo el piano a un cantante.', ['Acompañar', 'Dirigir', 'Afinar', 'Solfear']],
  ['Ñ', 1, 'G', 'Contiene Ñ: chico o chica que aprende música en la orquesta infantil.', ['Niño', 'Adulto', 'Abuelo', 'Maestro']],
  ['O', 2, 'I', 'Instrumento de viento-madera de doble lengüeta que da el «la» para afinar.', ['Oboe', 'Fagot', 'Flauta', 'Clarinete']],
  ['O', 3, 'R', 'Obra teatral completamente cantada, con orquesta y escenografía.', ['Ópera', 'Oratorio', 'Sinfonía', 'Cantata']],
  ['P', 3, 'T', 'Bandoneonista y compositor argentino de «Adiós Nonino»: Astor ___.', ['Piazzolla', 'Troilo', 'Pugliese', 'Salgán']],
  ['P', 2, 'L', 'Signo que, a la derecha de una nota, le suma la mitad de su duración.', ['Puntillo', 'Ligadura', 'Plica', 'Calderón']],
  ['R', 3, 'R', 'Forma con un estribillo que vuelve entre episodios: A-B-A-C-A.', ['Rondó', 'Sonata', 'Fuga', 'Canon']],
  ['R', 3, 'C', 'Compositor francés del «Bolero»: Maurice ___.', ['Ravel', 'Debussy', 'Satie', 'Fauré']],
  ['S', 2, 'G', 'Músico que toca o canta una parte destacada frente a la orquesta.', ['Solista', 'Director', 'Copista', 'Acomodador']],
  ['S', 3, 'C', 'Compositor austríaco de más de 600 canciones y de la Sinfonía «Inconclusa».', ['Schubert', 'Schumann', 'Mozart', 'Haydn']],
  ['T', 3, 'P', 'Adorno que alterna rápidamente una nota con su vecina superior.', ['Trino', 'Trémolo', 'Vibrato', 'Mordente']],
  ['T', 2, 'O', 'Conjunto de tres músicos.', ['Trío', 'Dúo', 'Cuarteto', 'Quinteto']],
  ['U', 2, 'I', 'Contiene U: instrumento renacentista de cuerdas pulsadas con caja en forma de pera.', ['Laúd', 'Arpa', 'Cítara', 'Lira']],
  ['U', 2, 'L', 'Contiene U: punto a la derecha de una nota que aumenta la mitad de su valor.', ['Puntillo', 'Plica', 'Calderón', 'Barra']],
  ['V', 2, 'I', 'Instrumento de cuerda frotada algo más grande y grave que el violín.', ['Viola', 'Violonchelo', 'Contrabajo', 'Arpa']],
  ['V', 2, 'C', 'Compositor italiano barroco de «Las cuatro estaciones».', ['Vivaldi', 'Corelli', 'Albinoni', 'Scarlatti']],
  ['W', 3, 'C', 'Compositor alemán de la tetralogía «El anillo del nibelungo».', ['Wagner', 'Weber', 'Brahms', 'Strauss']],
  ['X', 2, 'G', 'Contiene X: resultado de un concierto bien preparado y muy aplaudido.', ['Éxito', 'Fracaso', 'Ensayo', 'Silencio']],
  ['Y', 2, 'C', 'Contiene Y: compositor austríaco llamado «padre de la sinfonía».', ['Haydn', 'Mozart', 'Schubert', 'Brahms']],
  ['Z', 3, 'F', 'Golpeteo rápido de los pies que caracteriza al malambo.', ['Zapateo', 'Zarandeo', 'Giro', 'Paso']],
];
const MORE_EN = [
  ['A', 2, 'R', 'Solo song in an opera, like “Nessun dorma”.', ['Aria', 'Chorus', 'Overture', 'Recitative']],
  ['A', 2, 'I', 'Bellows instrument with a keyboard, central to chamamé.', ['Accordion', 'Bandoneon', 'Piano', 'Organ']],
  ['B', 2, 'C', 'German composer of nine symphonies who lost his hearing.', ['Beethoven', 'Brahms', 'Bruckner', 'Haydn']],
  ['B', 2, 'I', 'Low double-reed woodwind with a long folded tube.', ['Bassoon', 'Oboe', 'Flute', 'Clarinet']],
  ['C', 3, 'C', 'Polish “poet of the piano”, composer of nocturnes and polonaises.', ['Chopin', 'Liszt', 'Schumann', 'Mendelssohn']],
  ['C', 1, 'I', 'Large bowed string instrument played seated, between the viola and the double bass.', ['Cello', 'Violin', 'Harp', 'Guitar']],
  ['D', 2, 'C', 'French composer of “Clair de lune” and La Mer.', ['Debussy', 'Ravel', 'Satie', 'Fauré']],
  ['D', 1, 'I', 'Percussion instrument with a skin that you hit with sticks.', ['Drum', 'Flute', 'Harp', 'Violin']],
  ['E', 3, 'R', 'Extra piece played after a concert because the audience asks for more.', ['Encore', 'Overture', 'Prelude', 'Finale']],
  ['F', 2, 'I', 'Coiled brass instrument with a wide bell, played with a hand inside it: the ___ horn.', ['French', 'English', 'Tenor', 'Alto']],
  ['F', 3, 'R', 'Last movement or closing section of a large work.', ['Finale', 'Prelude', 'Overture', 'Interlude']],
  ['G', 3, 'P', 'Continuous slide from one pitch to another.', ['Glissando', 'Staccato', 'Trill', 'Accent']],
  ['G', 2, 'T', 'Tango singer nicknamed “the Creole Thrush”: Carlos ___.', ['Gardel', 'Goyeneche', 'Castillo', 'Rivero']],
  ['H', 3, 'C', 'Austrian composer called the “father of the symphony”.', ['Haydn', 'Mozart', 'Schubert', 'Beethoven']],
  ['H', 4, 'C', 'German-born composer who settled in London and wrote Messiah.', ['Handel', 'Bach', 'Purcell', 'Telemann']],
  ['I', 1, 'G', 'Person who plays a musical instrument.', ['Instrumentalist', 'Singer', 'Conductor', 'Composer']],
  ['J', 2, 'G', 'Lively Spanish folk dance in triple time from Aragon.', ['Jota', 'Sardana', 'Muñeira', 'Fandango']],
  ['J', 3, 'G', 'Group that decides the winner of a music competition.', ['Jury', 'Audience', 'Cast', 'Choir']],
  ['K', 3, 'C', 'Armenian composer of the “Sabre Dance”: Aram ___.', ['Khachaturian', 'Prokofiev', 'Borodin', 'Glinka']],
  ['K', 2, 'L', 'The home note and scale of a piece, such as C major.', ['Key', 'Clef', 'Bar', 'Beat']],
  ['L', 2, 'L', 'Very slow, broad tempo.', ['Largo', 'Presto', 'Allegro', 'Vivace']],
  ['L', 3, 'C', 'Hungarian piano virtuoso, composer of the Hungarian Rhapsodies.', ['Liszt', 'Chopin', 'Brahms', 'Bartók']],
  ['M', 2, 'R', 'Courtly dance in 3/4 found in symphonies by Haydn and Mozart.', ['Minuet', 'Waltz', 'Polka', 'Gavotte']],
  ['M', 3, 'C', 'German composer of the Violin Concerto in E minor and the Wedding March.', ['Mendelssohn', 'Schumann', 'Brahms', 'Weber']],
  ['N', 1, 'L', 'Written sign that represents a musical sound.', ['Note', 'Clef', 'Bar', 'Rest']],
  ['O', 2, 'I', 'Double-reed woodwind that gives the A for the orchestra to tune.', ['Oboe', 'Bassoon', 'Flute', 'Clarinet']],
  ['O', 3, 'R', 'Staged work sung throughout, with orchestra and scenery.', ['Opera', 'Oratorio', 'Symphony', 'Cantata']],
  ['P', 3, 'T', 'Argentine bandoneonist and composer of “Adiós Nonino”: Astor ___.', ['Piazzolla', 'Troilo', 'Pugliese', 'Salgán']],
  ['P', 2, 'I', 'Keyboard instrument whose felt hammers strike the strings.', ['Piano', 'Organ', 'Harpsichord', 'Celesta']],
  ['R', 3, 'R', 'Form in which a refrain returns between episodes: A-B-A-C-A.', ['Rondo', 'Sonata', 'Fugue', 'Canon']],
  ['R', 3, 'C', 'French composer of Boléro: Maurice ___.', ['Ravel', 'Debussy', 'Satie', 'Fauré']],
  ['S', 2, 'G', 'Musician who plays a featured part in front of the orchestra.', ['Soloist', 'Conductor', 'Copyist', 'Usher']],
  ['S', 3, 'C', 'Austrian composer of over 600 songs and the “Unfinished” Symphony.', ['Schubert', 'Schumann', 'Mozart', 'Haydn']],
  ['T', 3, 'P', 'Ornament that rapidly alternates a note with the one above it.', ['Trill', 'Tremolo', 'Vibrato', 'Mordent']],
  ['T', 2, 'O', 'Group of three musicians.', ['Trio', 'Duo', 'Quartet', 'Quintet']],
  ['T', 3, 'C', 'Russian composer of Swan Lake: Pyotr Ilyich ___.', ['Tchaikovsky', 'Rachmaninoff', 'Prokofiev', 'Borodin']],
  ['U', 2, 'I', 'Small four-string instrument from Hawaii.', ['Ukulele', 'Banjo', 'Mandolin', 'Charango']],
  ['V', 2, 'I', 'Bowed string instrument slightly larger and lower than the violin.', ['Viola', 'Cello', 'Double bass', 'Harp']],
  ['V', 2, 'C', 'Italian Baroque composer of The Four Seasons.', ['Vivaldi', 'Corelli', 'Albinoni', 'Scarlatti']],
  ['W', 3, 'C', 'German composer of the Ring cycle.', ['Wagner', 'Weber', 'Brahms', 'Strauss']],
  ['W', 1, 'I', 'Instrument family that includes the flute, oboe and clarinet.', ['Woodwind', 'Brass', 'Percussion', 'Strings']],
  ['X', 3, 'I', 'Contains X: single-reed instrument invented by Adolphe Sax.', ['Saxophone', 'Clarinet', 'Trumpet', 'Flute']],
  ['Y', 2, 'C', 'Contains Y: Austrian composer called the “father of the symphony”.', ['Haydn', 'Mozart', 'Schubert', 'Brahms']],
  ['Y', 3, 'C', 'Contains Y: Russian composer of Swan Lake.', ['Tchaikovsky', 'Rachmaninoff', 'Prokofiev', 'Borodin']],
  ['Z', 3, 'F', 'Fast foot-stamping that defines the malambo dance.', ['Zapateo', 'Zarandeo', 'Spin', 'Step']],
];

// ---------------------------------------------------------------- Preguntas audiovisuales
// Todo es local: imágenes y muestras del proyecto (precargadas por el service worker) y sonidos
// sintetizados con Web Audio. Si un recurso no está listo, la pregunta se reemplaza por otra.
const INSTR = [
  { key: 'violin', es: 'Violín', en: 'Violin', fam: 'cuerdas', img: 1, snd: 4 },
  { key: 'trompeta', es: 'Trompeta', en: 'Trumpet', fam: 'metal', img: 1, snd: 2 },
  { key: 'flauta', es: 'Flauta', en: 'Flute', fam: 'madera', img: 1, snd: 2 },
  { key: 'timbal', es: 'Timbal', en: 'Timpani', fam: 'percusion', img: 2, snd: 2 },
  { key: 'cello', es: 'Violonchelo', en: 'Cello', fam: 'cuerdas', img: 2, snd: 3 },
  { key: 'clarinete', es: 'Clarinete', en: 'Clarinet', fam: 'madera', img: 2, snd: 3 },
  { key: 'viola', es: 'Viola', en: 'Viola', fam: 'cuerdas', img: 3, snd: 5 },
  { key: 'contrabajo', es: 'Contrabajo', en: 'Double bass', fam: 'cuerdas', img: 2, snd: 3 },
  { key: 'oboe', es: 'Oboe', en: 'Oboe', fam: 'madera', img: 3, snd: 4 },
  { key: 'fagot', es: 'Fagot', en: 'Bassoon', fam: 'madera', img: 3, snd: 4 },
  { key: 'trombon', es: 'Trombón', en: 'Trombone', fam: 'metal', img: 2, snd: 3 },
  { key: 'bandoneon', es: 'Bandoneón', en: 'Bandoneon', fam: 'fuelle', img: 1, snd: 2 },
];
const FAMILY = {
  cuerdas: ['cuerdas frotadas', 'bowed strings'], metal: ['viento-metal', 'brass'], madera: ['viento-madera', 'woodwinds'],
  percusion: ['percusión', 'percussion'], fuelle: ['viento con fuelle, emblema del tango', 'bellows instrument, emblem of tango'],
};
const FIGURES = [
  { key: 'whole', es: 'Redonda', en: 'Whole note', tier: 1, xEs: 'La redonda dura 4 tiempos en 4/4.', xEn: 'A whole note lasts 4 beats in 4/4.' },
  { key: 'half', es: 'Blanca', en: 'Half note', tier: 1, xEs: 'La blanca dura 2 tiempos en 4/4.', xEn: 'A half note lasts 2 beats in 4/4.' },
  { key: 'quarter', es: 'Negra', en: 'Quarter note', tier: 1, xEs: 'La negra dura 1 tiempo en 4/4.', xEn: 'A quarter note lasts 1 beat in 4/4.' },
  { key: 'eighth', es: 'Corchea', en: 'Eighth note', tier: 1, xEs: 'La corchea dura medio tiempo y lleva un corchete.', xEn: 'An eighth note lasts half a beat and has one flag.' },
  { key: 'sixteenth', es: 'Semicorchea', en: 'Sixteenth note', tier: 2, xEs: 'La semicorchea dura un cuarto de tiempo y lleva dos corchetes.', xEn: 'A sixteenth note lasts a quarter beat and has two flags.' },
];
const SYMBOLS = [
  { key: 'sharp', es: 'Sostenido', en: 'Sharp', tier: 1, xEs: 'El sostenido sube la nota medio tono.', xEn: 'A sharp raises a note by a half step.' },
  { key: 'flat', es: 'Bemol', en: 'Flat', tier: 1, xEs: 'El bemol baja la nota medio tono.', xEn: 'A flat lowers a note by a half step.' },
  { key: 'natural', es: 'Becuadro', en: 'Natural', tier: 2, xEs: 'El becuadro anula un sostenido o un bemol.', xEn: 'A natural cancels a sharp or a flat.' },
  { key: 'fermata', es: 'Calderón', en: 'Fermata', tier: 2, xEs: 'El calderón prolonga la nota a criterio del intérprete.', xEn: 'A fermata holds the note as long as the performer chooses.' },
  { key: 'accent', es: 'Acento', en: 'Accent', tier: 3, xEs: 'El acento pide tocar la nota con más fuerza.', xEn: 'An accent asks for a stronger attack on the note.' },
];
const COUNTS = [
  { n: 2, es: 'Dos', en: 'Two' }, { n: 3, es: 'Tres', en: 'Three' }, { n: 4, es: 'Cuatro', en: 'Four' },
  { n: 5, es: 'Cinco', en: 'Five' }, { n: 6, es: 'Seis', en: 'Six' },
];
const METERS = [
  { beats: 2, es: 'Binario', en: 'Duple', tier: 3 },
  { beats: 3, es: 'Ternario', en: 'Triple', tier: 3 },
  { beats: 5, es: 'Quinario', en: 'Quintuple', tier: 4 },
];
const INTERVALS = [
  { st: 0, es: 'Unísono', en: 'Unison', tier: 3, qEs: 'unísono (la misma nota)', qEn: 'unison (the same note)' },
  { st: 2, es: 'Segunda', en: 'Second', tier: 3, qEs: 'segunda mayor: 2 semitonos', qEn: 'major second: 2 half steps' },
  { st: 4, es: 'Tercera', en: 'Third', tier: 4, qEs: 'tercera mayor: 4 semitonos', qEn: 'major third: 4 half steps' },
  { st: 5, es: 'Cuarta', en: 'Fourth', tier: 4, qEs: 'cuarta justa: 5 semitonos', qEn: 'perfect fourth: 5 half steps' },
  { st: 7, es: 'Quinta', en: 'Fifth', tier: 4, qEs: 'quinta justa: 7 semitonos', qEn: 'perfect fifth: 7 half steps' },
  { st: 9, es: 'Sexta', en: 'Sixth', tier: 5, qEs: 'sexta mayor: 9 semitonos', qEn: 'major sixth: 9 half steps' },
  { st: 11, es: 'Séptima', en: 'Seventh', tier: 5, qEs: 'séptima mayor: 11 semitonos', qEn: 'major seventh: 11 half steps' },
  { st: 12, es: 'Octava', en: 'Octave', tier: 3, qEs: 'octava justa: 12 semitonos', qEn: 'perfect octave: 12 half steps' },
];
const firstLetter = (s) => normalizeAnswer(s)[0];

function otherOptions(list, answerLabel, labelOf, count, letter, contains) {
  const pool = shuffle(list.map(labelOf).filter((l) => l !== answerLabel && (!contains || !normalizeAnswer(l).includes(letter))));
  return pool.slice(0, count);
}

const mediaCache = {};
function mediaPool(lang) {
  if (mediaCache[lang]) return mediaCache[lang];
  const en = lang === 'en';
  const L = (es, e) => (en ? e : es);
  const out = [];
  const add = (letter, tier, theme, kind, idKey, make, mode = 'starts') => out.push({ id: `${lang}-media-${kind}-${idKey}-${mode}`, letter, tier, theme, kind, mode, make });
  INSTR.forEach((ins) => {
    const name = ins[lang === 'en' ? 'en' : 'es'];
    const family = FAMILY[ins.fam][en ? 1 : 0];
    const others = (tier) => {
      const sameFam = INSTR.filter((o) => o.key !== ins.key && o.fam === ins.fam);
      const diff = INSTR.filter((o) => o.key !== ins.key && o.fam !== ins.fam);
      const src = tier >= 3 ? [...shuffle(sameFam), ...shuffle(diff)] : shuffle(diff);
      return src.slice(0, 3).map((o) => o[lang === 'en' ? 'en' : 'es']);
    };
    add(firstLetter(name), ins.img, 'I', 'image', ins.key, () => ({
      prompt: L('¿Qué instrumento ves en la imagen?', 'Which instrument is in the picture?'),
      options: [name, ...others(ins.img)],
      explain: L(`Es el ${name.toLowerCase()}, de la familia ${family}.`, `It is the ${name.toLowerCase()}, from the ${family} family.`),
      media: { type: 'image', key: ins.key },
    }));
    add(firstLetter(name), ins.snd, 'I', 'sound', ins.key, () => ({
      prompt: L('Escuchá: ¿qué instrumento suena?', 'Listen: which instrument is playing?'),
      options: [name, ...others(ins.snd)],
      explain: L(`Sonaba el ${name.toLowerCase()} (${family}).`, `That was the ${name.toLowerCase()} (${family}).`),
      media: { type: 'sound', key: ins.key },
    }));
  });
  FIGURES.forEach((f) => {
    const name = f[en ? 'en' : 'es'];
    add(firstLetter(name), f.tier, 'L', 'figure', f.key, () => ({
      prompt: L('¿Cómo se llama esta figura musical?', 'What is this note value called?'),
      options: [name, ...otherOptions(FIGURES, name, (o) => o[en ? 'en' : 'es'], 3)],
      explain: en ? f.xEn : f.xEs,
      media: { type: 'figure', key: f.key },
    }));
  });
  SYMBOLS.forEach((s) => {
    const name = s[en ? 'en' : 'es'];
    add(firstLetter(name), s.tier, 'L', 'symbol', s.key, () => ({
      prompt: L('¿Qué signo de la partitura es este?', 'Which score symbol is this?'),
      options: [name, ...otherOptions(SYMBOLS, name, (o) => o[en ? 'en' : 'es'], 3)],
      explain: en ? s.xEn : s.xEs,
      media: { type: 'symbol', key: s.key },
    }));
  });
  COUNTS.forEach((c) => {
    const name = c[en ? 'en' : 'es'];
    add(firstLetter(name), c.n <= 4 ? 1 : 2, 'L', 'rhythm', String(c.n), () => ({
      prompt: L('Escuchá el ritmo: ¿cuántos sonidos hay?', 'Listen to the rhythm: how many sounds are there?'),
      options: [name, ...otherOptions(COUNTS, name, (o) => o[en ? 'en' : 'es'], 3)],
      explain: L(`Sonaron ${name.toLowerCase()} golpes.`, `There were ${name.toLowerCase()} beats.`),
      media: { type: 'clicks', count: c.n },
    }));
  });
  METERS.forEach((m) => {
    const name = m[en ? 'en' : 'es'];
    add(firstLetter(name), m.tier, 'L', 'meter', String(m.beats), () => ({
      prompt: L('Escuchá los acentos: ¿qué compás es?', 'Listen to the accents: which meter is it?'),
      options: [name, ...METERS.filter((o) => o !== m).map((o) => o[en ? 'en' : 'es'])],
      explain: L(`Un acento fuerte cada ${m.beats} pulsos: compás ${name.toLowerCase()}.`, `One strong accent every ${m.beats} beats: ${name.toLowerCase()} meter.`),
      media: { type: 'meter', beats: m.beats },
    }));
  });
  INTERVALS.forEach((iv) => {
    const name = iv[en ? 'en' : 'es'];
    const make = (letter, contains) => () => ({
      prompt: (contains ? L(`Contiene ${letter}: `, `Contains ${letter}: `) : '') + L('¿Qué intervalo escuchás? (la segunda nota es igual o más aguda)', 'Which interval do you hear? (the second note is the same or higher)'),
      options: [name, ...otherOptions(INTERVALS, name, (o) => o[en ? 'en' : 'es'], 3, letter, contains)],
      explain: L(`Fue una ${iv.qEs}.`, `It was a ${iv.qEn}.`),
      media: { type: 'interval', semitones: iv.st },
    });
    add(firstLetter(name), iv.tier, 'M', 'interval', String(iv.st), make(firstLetter(name), false));
    if (normalizeAnswer(name).includes('X')) add('X', iv.tier, 'M', 'interval', String(iv.st), make('X', true), 'contains');
  });
  mediaCache[lang] = out;
  return out;
}

// ---------------------------------------------------------------- Banco completo
const TANGO_RE = /tango|bandone|piazzolla|gardel|troilo|pugliese|milonga|cumparsita|di sarli|arolas|villoldo|choclo|yumba|d['’]arienzo|canaro|pichuco/i;
export const isTango = (q) => q.theme === 'T' || TANGO_RE.test(`${q.prompt} ${q.options?.[0] || ''}`);

const bankCache = {};
export function fullBank(lang, esBase, enBase) {
  if (bankCache[lang]) return bankCache[lang];
  const base = marathonBank(lang, esBase, enBase);
  const prompts = new Set(base.map((q) => normalizeAnswer(q.prompt)));
  const problems = [];
  const plus = [];
  (lang === 'en' ? [...PLUS_EN, ...MORE_EN] : [...PLUS_ES, ...MORE_ES]).forEach(([letter, tier, theme, prompt, options, explain], i) => {
    const contains = /^(Contiene|Contains) [A-ZÑ]:/.test(prompt);
    const L = normalizeAnswer(letter);
    const ans = normalizeAnswer(options[0]);
    const key = normalizeAnswer(prompt);
    let bad = '';
    if (options.length !== 4 || new Set(options.map(normalizeAnswer)).size !== 4) bad = 'opciones';
    else if (contains ? !ans.includes(L) : !ans.startsWith(L)) bad = 'letra';
    else if (contains && options.slice(1).some((o) => normalizeAnswer(o).includes(L))) bad = 'distractor con la letra';
    else if (prompts.has(key)) bad = 'pista duplicada';
    if (bad) { problems.push(`${lang}-plus-${i} (${letter}): ${bad}`); return; }
    prompts.add(key);
    plus.push({ letter, tier, theme, prompt, options, answer: 0, explain: explain || '', id: `${lang}-plus-${i}`, mode: contains ? 'contains' : 'starts' });
  });
  if (problems.length) console.warn('[rosco-plus] Preguntas descartadas:', problems);
  bankCache[lang] = [...base, ...plus];
  return bankCache[lang];
}

export function bankStats(lang, esBase, enBase, letters) {
  const bank = fullBank(lang, esBase, enBase);
  const media = mediaPool(lang);
  const byTier = [0, 0, 0, 0, 0, 0];
  [...bank, ...media].forEach((q) => { byTier[q.tier - 1]++; });
  const missing = letters.filter((l) => !bank.some((q) => q.letter === l));
  return { text: bank.length, media: media.length, total: bank.length + media.length, byTier, missing };
}

// ---------------------------------------------------------------- Historial local
const HISTORY_KEY = 'oefv-rosco-historial-v1';
const HISTORY_MAX = 3000;
let historyData = null;
function history() {
  if (!historyData) { historyData = LS.get(HISTORY_KEY, {}); if (!historyData || typeof historyData !== 'object') historyData = {}; }
  return historyData;
}
export function markSeen(id) {
  const h = history();
  h[id] = Date.now();
  const keys = Object.keys(h);
  if (keys.length > HISTORY_MAX) keys.sort((a, b) => h[a] - h[b]).slice(0, keys.length - HISTORY_MAX).forEach((k) => delete h[k]);
  LS.set(HISTORY_KEY, h);
}

// ---------------------------------------------------------------- Armado de un rosco
const tierDistance = (tier, tiers) => (tiers.includes(tier) ? 0 : Math.min(...tiers.map((t) => Math.abs(t - tier))));

function chooseByHistory(items) {
  const h = history();
  const unseen = items.filter((q) => !h[q.id]);
  if (unseen.length) return pick(unseen);
  const sorted = [...items].sort((a, b) => (h[a.id] || 0) - (h[b.id] || 0));
  return pick(sorted.slice(0, Math.min(3, sorted.length)));
}

function realize(item, lang) {
  if (!item.make) return { ...item };
  const built = item.make();
  return { id: item.id, letter: item.letter, tier: item.tier, theme: item.theme, mode: item.mode, kind: item.kind, answer: 0, ...built };
}

// session = { usedIds: Set, usedAnswers: Set } — se conserva entre roscos de la misma partida.
export function buildRosco({ lang, esBase, enBase, letters, session, levelKey, roscoNumber, isMediaReady }) {
  const params = stageParams(levelKey, roscoNumber);
  const bank = fullBank(lang, esBase, enBase);
  const media = mediaPool(lang);
  const ready = (m) => { try { return !!isMediaReady?.(m.make().media); } catch (e) { return false; } };
  const picks = [];
  for (const letter of letters) {
    const textAll = bank.filter((q) => q.letter === letter);
    const mediaAll = media.filter((q) => q.letter === letter && tierDistance(q.tier, params.tiers) <= 1);
    const fresh = (list, strict) => list.filter((q) => !session.usedIds.has(q.id)
      && (!strict || !session.usedAnswers.has(normalizeAnswer(q.make ? q.make().options[0] : q.options[0]))));
    let chosen = null;
    if (mediaAll.length && Math.random() < params.mediaShare) {
      const pool = fresh(mediaAll, true).filter(ready);
      if (pool.length) {
        const best = Math.min(...pool.map((q) => tierDistance(q.tier, params.tiers)));
        chosen = chooseByHistory(pool.filter((q) => tierDistance(q.tier, params.tiers) === best));
      }
    }
    if (!chosen) {
      let pool = fresh(textAll, true);
      if (!pool.length) pool = fresh(textAll, false);
      if (!pool.length) { // letra agotada en esta partida: se libera (el desafío infinito nunca termina)
        textAll.forEach((q) => session.usedIds.delete(q.id));
        pool = textAll;
      }
      if (!pool.length) {
        const any = media.filter((q) => q.letter === letter).filter(ready);
        if (!any.length) continue;
        pool = any;
      }
      const best = Math.min(...pool.map((q) => tierDistance(q.tier, params.tiers)));
      chosen = chooseByHistory(pool.filter((q) => tierDistance(q.tier, params.tiers) === best));
    }
    const q = realize(chosen, lang);
    session.usedIds.add(q.id);
    session.usedAnswers.add(normalizeAnswer(q.options[0]));
    picks.push(q);
  }
  return picks;
}

// ---------------------------------------------------------------- Respuestas escritas
const ALIASES_RAW = {
  violonchelo: ['cello', 'chelo', 'violoncello', 'violoncelo'], cello: ['violoncello', 'violonchelo', 'chelo'],
  'double bass': ['contrabass', 'contrabajo', 'upright bass'], contrabajo: ['contrabass'],
  timpani: ['kettledrums', 'kettle drums', 'timpany'], timbal: ['timbales', 'timpani'],
  saxofon: ['saxo', 'saxofono', 'saxophone'], xilofono: ['xilofon', 'xylophone'], xylophone: ['xilophone'],
  stravinsky: ['stravinski', 'strawinsky', 'stravinskij'], chaikovski: ['tchaikovsky', 'tchaikovski', 'chaikovsky', 'tschaikowsky'],
  tchaikovsky: ['chaikovski', 'tschaikowsky'], 'rimski korsakov': ['rimsky korsakov', 'rimsky korsakoff'],
  'rimsky korsakov': ['rimski korsakov'], musorgski: ['mussorgsky', 'moussorgsky', 'musorgsky'], mussorgsky: ['musorgski', 'moussorgsky'],
  rajmaninov: ['rachmaninoff', 'rachmaninov', 'rajmaninoff'], rachmaninoff: ['rachmaninov', 'rajmaninov'],
  prokofiev: ['prokofieff', 'prokofiev'], handel: ['haendel', 'hendel'], dvorak: ['dvorjak'], janacek: ['janachek'],
  bandoneon: ['bandoneón'], 'yo yo': ['yoyo'], 'di sarli': ['disarli'], pizzicato: ['pizicato'],
  boléro: ['bolero'], bolero: ['bolero'], 'la cumparsita': ['cumparsita'],
};
const ARTICLES = /^(el|la|los|las|un|una|the|a|an) /;
export function normTyped(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(ARTICLES, '').trim();
}
const ALIASES = {};
Object.entries(ALIASES_RAW).forEach(([k, list]) => { ALIASES[normTyped(k)] = list.map(normTyped); });

function editDistance(a, b) { // Damerau-Levenshtein (transposiciones adyacentes)
  const n = a.length; const m = b.length;
  if (!n) return m; if (!m) return n;
  const d = Array.from({ length: n + 1 }, (_, i) => { const r = new Array(m + 1).fill(0); r[0] = i; return r; });
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[n][m];
}
const tolerance = (len) => (len <= 4 ? 0 : len <= 7 ? 1 : 2);
const compact = (s) => s.replace(/ /g, '');

// Acepta mayúsculas, tildes, espacios, artículos, alias definidos y errores menores; rechaza si la
// escritura se parece igual o más a otra opción (sin ambigüedad).
export function typedMatches(input, answer, distractors = []) {
  const typed = compact(normTyped(input));
  if (!typed) return false;
  const target = normTyped(answer);
  const accepted = [target, ...(ALIASES[target] || [])].map(compact);
  if (accepted.includes(typed)) return true;
  let best = Infinity;
  accepted.forEach((t) => { const d = editDistance(typed, t); if (d <= tolerance(t.length)) best = Math.min(best, d); });
  if (best === Infinity) return false;
  for (const other of distractors) {
    const o = compact(normTyped(other));
    if (!o) continue;
    const d = editDistance(typed, o);
    if (d <= best || d <= tolerance(o.length)) return false;
  }
  return true;
}

// ---------------------------------------------------------------- Logros y progreso
export const ACHIEVEMENTS = [
  { id: 'primer-rosco', icon: '🎉', es: 'Mi primer rosco', en: 'My first wheel', dEs: 'Completá un rosco entero.', dEn: 'Finish a whole wheel.' },
  { id: 'rosco-perfecto', icon: '💯', es: 'Rosco perfecto', en: 'Perfect wheel', dEs: 'Acertá todas las letras de un rosco.', dEn: 'Get every letter of a wheel right.' },
  { id: 'maestro-ritmo', icon: '🥁', es: 'Maestro del ritmo', en: 'Rhythm master', dEs: 'Acertá 15 preguntas de ritmo, figuras o intervalos.', dEn: 'Answer 15 rhythm, note-value or interval questions.' },
  { id: 'especialista-instrumentos', icon: '🎻', es: 'Especialista en instrumentos', en: 'Instrument specialist', dEs: 'Acertá 30 preguntas de instrumentos.', dEn: 'Answer 30 instrument questions.' },
  { id: 'experto-tango', icon: '🪗', es: 'Experto en tango', en: 'Tango expert', dEs: 'Acertá 15 preguntas de tango.', dEn: 'Answer 15 tango questions.' },
  { id: 'enciclopedia', icon: '📚', es: 'Enciclopedia musical', en: 'Music encyclopedia', dEs: 'Acertá 300 preguntas distintas.', dEn: 'Answer 300 different questions.' },
  { id: 'cinco-roscos', icon: '🔥', es: 'Cinco roscos consecutivos', en: 'Five wheels in a row', dEs: 'Superá 5 roscos en una misma partida.', dEn: 'Pass 5 wheels in one game.' },
  { id: 'diez-roscos', icon: '⚡', es: 'Diez roscos consecutivos', en: 'Ten wheels in a row', dEs: 'Superá 10 roscos en una misma partida.', dEn: 'Pass 10 wheels in one game.' },
  { id: 'maestro-rosco', icon: '👑', es: 'Maestro del Rosco Musical', en: 'Rosco Musical master', dEs: 'Superá un rosco Experto con 90 % de aciertos o llegá a Experto +2 en el desafío infinito.', dEn: 'Pass an Expert wheel with 90% accuracy or reach Expert +2 in the endless challenge.' },
];
const PROGRESS_KEY = 'oefv-rosco-progreso-v1';
export function loadProgress() {
  const p = LS.get(PROGRESS_KEY, null);
  const base = { ach: {}, rhythm: 0, instruments: 0, tango: 0, correctIds: [], roscos: 0, perfect: 0 };
  if (!p || typeof p !== 'object') return base;
  return { ...base, ...p, ach: p.ach && typeof p.ach === 'object' ? p.ach : {}, correctIds: Array.isArray(p.correctIds) ? p.correctIds.slice(-4000) : [] };
}
export function saveProgress(p) { LS.set(PROGRESS_KEY, p); }
function unlock(p, id, out) { if (!p.ach[id]) { p.ach[id] = Date.now(); out.push(ACHIEVEMENTS.find((a) => a.id === id)); } }

export function recordAnswer(p, q, correct) {
  const out = [];
  if (!correct) return out;
  if (['rhythm', 'meter', 'interval', 'figure', 'symbol'].includes(q.kind)) p.rhythm++;
  if (q.theme === 'I' || q.kind === 'image' || q.kind === 'sound') p.instruments++;
  if (isTango(q)) p.tango++;
  if (!p.correctIds.includes(q.id)) p.correctIds.push(q.id);
  if (p.rhythm >= 15) unlock(p, 'maestro-ritmo', out);
  if (p.instruments >= 30) unlock(p, 'especialista-instrumentos', out);
  if (p.tango >= 15) unlock(p, 'experto-tango', out);
  if (p.correctIds.length >= 300) unlock(p, 'enciclopedia', out);
  saveProgress(p);
  return out;
}
export function recordRosco(p, { total, correct, passed, levelKey, roscoNumber, passedInGame }) {
  const out = [];
  p.roscos++;
  unlock(p, 'primer-rosco', out);
  if (total > 0 && correct === total) { p.perfect++; unlock(p, 'rosco-perfecto', out); }
  if (passedInGame >= 5) unlock(p, 'cinco-roscos', out);
  if (passedInGame >= 10) unlock(p, 'diez-roscos', out);
  const s = stageFor(levelKey, roscoNumber);
  if (passed && ((levelKey === 'experto' && correct >= total * 0.9) || (levelKey === 'infinito' && s.level === 'experto' && s.plus >= 2))) unlock(p, 'maestro-rosco', out);
  saveProgress(p);
  return out;
}

// ---------------------------------------------------------------- Récords por nivel (locales)
const RECORDS_KEY = 'oefv-rosco-niveles-v1';
export function loadLevelRecords() { const r = LS.get(RECORDS_KEY, {}); return r && typeof r === 'object' ? r : {}; }
export function saveLevelRecord(levelKey, { score, roscos, stage }) {
  const all = loadLevelRecords();
  const prev = all[levelKey] || { score: 0, roscos: 0, stage: 0 };
  const next = { score: Math.max(prev.score || 0, score), roscos: Math.max(prev.roscos || 0, roscos), stage: Math.max(prev.stage || 0, stage) };
  all[levelKey] = next;
  LS.set(RECORDS_KEY, all);
  return { ...next, newScore: score > (prev.score || 0), newRoscos: roscos > (prev.roscos || 0) };
}
