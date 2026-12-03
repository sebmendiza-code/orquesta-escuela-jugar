// Rosco Musical · modo solitario continuo («maratón») con dificultad progresiva.
// Este módulo NO modifica los bancos que usan los duelos: los clasifica por nivel y temática
// y les suma preguntas nuevas de nivel Avanzado, Experto y Maestro, solo para el modo solitario.
//
// Niveles: 1 Principiante · 2 Fácil · 3 Intermedio · 4 Avanzado · 5 Experto · 6 Maestro.
// Temáticas: L lenguaje musical · I instrumentos · C compositores · H historia · R repertorio y formas
//            A música argentina y latinoamericana · M armonía · D dirección · O orquestación · G cultura musical
// «Contiene X:» al comienzo de la pista = la respuesta contiene la letra; si no, empieza con ella.

export const TIER_NAMES = {
  es: ['Principiante', 'Fácil', 'Intermedio', 'Avanzado', 'Experto', 'Maestro'],
  en: ['Beginner', 'Easy', 'Intermediate', 'Advanced', 'Expert', 'Master'],
};
export const THEME_NAMES = {
  L: ['Lenguaje musical', 'Music theory'], I: ['Instrumentos', 'Instruments'], C: ['Compositores', 'Composers'],
  H: ['Historia', 'History'], R: ['Repertorio y formas', 'Repertoire and forms'], A: ['Música argentina y latinoamericana', 'Argentine and Latin American music'],
  M: ['Armonía', 'Harmony'], D: ['Dirección', 'Conducting'], O: ['Orquestación', 'Orchestration'], G: ['Cultura musical', 'Music culture'],
};

// Clasificación de los bancos existentes, letra por letra y en el mismo orden en que aparecen.
// Cada código es nivel + temática; '0-' = pregunta excluida del maratón por tener una respuesta dudosa
// (por ejemplo, una respuesta que no empieza ni contiene la letra, o un distractor que también la contiene).
const ES_TAGS = {
  A: '1C 2L 1I 1I 1O 3M', B: '1A 1C 2L 1D 2I 3R', C: '1I 2C 2L 1I 2L 3L', D: '1L 1D 3C 2L 3I 2O',
  E: '3L 1L 1G 1G 3A', F: '1I 2I 1L 3C 3M', G: '1I 1A 2A 2I 3I', H: '2C 2R 1G 3R 3G', I: '3M 2M 2L 1G 1L',
  J: '1C 1H 2H 1G 2C', K: '3R 3H 2I 1I 2I', L: '1C 2L 2O 2L 3L', M: '1C 1L 1G 2I 2A', N: '1L 1L 3R 2L 3O',
  'Ñ': '2L 1A 2D 2I 1G', O: '1I 1R 2M 2R 3M', P: '1L 1L 1A 2O 1L', Q: '2M 2O 1O 2A 3A', R: '1L 1L 2C 2I 3R',
  S: '1L 1R 2L 2L 3I', T: '1I 1A 1L 2I 2I', U: '2O 1I 1I 2C 1I', V: '1I 2I 1R 2L 1G', W: '2C 1C 2R 3C 3G',
  X: '1I 0- 2L 2L 2A', Y: '2I 1A 2G 3A 3A', Z: '1A 1A 2H 2A 2R',
};
const EN_TAGS = {
  A: '1C 2L 1I 2L 3M 2R', B: '1A 1C 1D 1I 3R 2I', C: '1I 2C 2M 2L 3L 1I', D: '2L 3C 1O 3R 2L 1I',
  E: '3R 2G 2O 1L 3A', F: '1I 1L 2L 3C 3M', G: '2L 1A 2A 2I 3I', H: '2C 2R 1G 3R 3G', I: '3M 2M 1G 1L 3L',
  J: '1C 1H 2H 1G 2H', K: '1I 3I 2I 1I 2I', L: '1C 2L 2L 3L 3I', M: '1C 1L 1G 2I 2A',
  N: '1L 2L 3R 2L 3O 1R 3C 2R 2I 2R', O: '1I 1R 2M 2R 3M', P: '1L 1A 2O 1L 1L', Q: '1L 2O 2O 2A 3A',
  R: '1L 1L 2C 2I 3I', S: '1R 2L 2L 1L 1L', T: '1I 1A 1L 2I 2L', U: '2O 1I 3D 1I 3C', V: '1I 2I 2L 2L 1G',
  W: '2C 1C 2R 1R 1O', X: '1I 2I 3O 2G 1G', Y: '1A 1I 1G 3A 2M', Z: '1A 1A 2H 2R 2A',
};

const q = (letter, tier, theme, prompt, options) => ({ letter, tier, theme, prompt, options, answer: 0 });

// ---------- Preguntas nuevas (español) ----------
const EXTRA_ES = [
  q('A', 4, 'L', 'Alteraciones escritas al comienzo de cada pentagrama que indican la tonalidad.', ['Armadura', 'Arpegio', 'Acento', 'Agógica']),
  q('A', 4, 'D', 'Nota o grupo de notas que preceden al primer tiempo fuerte de una frase.', ['Anacrusa', 'Apoyatura', 'Acorde', 'Arpegio']),
  q('A', 5, 'L', 'Adorno: nota extraña que se apoya en el tiempo fuerte y resuelve por grado conjunto.', ['Apoyatura', 'Mordente', 'Trino', 'Grupeto']),
  q('A', 6, 'M', 'Música sin centro tonal, como la de Schoenberg posterior a 1908.', ['Atonalidad', 'Modalidad', 'Tonalidad', 'Politonalidad']),
  q('B', 4, 'R', 'Danza barroca francesa en compás binario que suele aparecer en las suites.', ['Bourrée', 'Giga', 'Zarabanda', 'Allemande']),
  q('B', 5, 'C', 'Compositor húngaro que recopiló música folclórica y escribió el Concierto para orquesta (1943).', ['Bartók', 'Kodály', 'Liszt', 'Dohnányi']),
  q('B', 6, 'M', 'Línea grave con acordes improvisados encima, típica del Barroco.', ['Bajo continuo', 'Contrapunto', 'Ostinato', 'Pedal']),
  q('C', 4, 'M', 'Imitación estricta en la que todas las voces repiten la misma melodía, entrando de forma escalonada.', ['Canon', 'Coral', 'Cadencia', 'Coda']),
  q('C', 5, 'M', 'Fórmula armónica de cierre; la que va de dominante a tónica se llama auténtica o perfecta.', ['Cadencia', 'Coda', 'Calderón', 'Cromatismo']),
  q('C', 5, 'D', 'Primer violín de la orquesta, enlace entre el director y los músicos.', ['Concertino', 'Contrabajista', 'Copista', 'Corista']),
  q('C', 6, 'M', 'Arte de combinar líneas melódicas independientes según reglas, enseñado en el Gradus ad Parnassum de Fux.', ['Contrapunto', 'Cromatismo', 'Canon', 'Coral']),
  q('D', 4, 'M', 'Combinación de sonidos que produce tensión e inestabilidad.', ['Disonancia', 'Consonancia', 'Cadencia', 'Diatonismo']),
  q('D', 5, 'M', 'Quinto grado de la escala, que tiende a resolver en la tónica.', ['Dominante', 'Subdominante', 'Sensible', 'Mediante']),
  q('D', 5, 'M', 'Sección central de la forma sonata, donde los temas se transforman.', ['Desarrollo', 'Exposición', 'Reexposición', 'Coda']),
  q('D', 6, 'O', 'Indicación para que una sección de cuerdas se divida en dos o más partes.', ['Divisi', 'Tutti', 'Unísono', 'Solo']),
  q('D', 6, 'M', 'Método de composición de Schoenberg basado en series de doce sonidos.', ['Dodecafonismo', 'Impresionismo', 'Minimalismo', 'Neoclasicismo']),
  q('E', 4, 'I', 'Instrumento de metal con pistones y registro tenor, parecido a una tuba pequeña.', ['Eufonio', 'Fliscorno', 'Corno', 'Trombón']),
  q('E', 5, 'R', 'Pieza que trabaja una dificultad técnica concreta, como las de Chopin op. 10.', ['Estudio', 'Preludio', 'Nocturno', 'Scherzo']),
  q('E', 6, 'M', 'Relación entre dos notas de distinto nombre y mismo sonido, como do sostenido y re bemol.', ['Enarmonía', 'Unísono', 'Cromatismo', 'Transporte']),
  q('F', 4, 'L', 'Clave en cuarta línea que usan el fagot, el violonchelo y la tuba: clave de ___.', ['Fa', 'Sol', 'Do', 'La']),
  q('F', 5, 'C', 'Compositor español de El amor brujo y El sombrero de tres picos: Manuel de ___.', ['Falla', 'Albéniz', 'Granados', 'Turina']),
  q('F', 6, 'C', 'Compositor francés de un Réquiem (op. 48) y de la Pavana.', ['Fauré', 'Franck', 'Debussy', 'Satie']),
  q('G', 4, 'C', 'Compositor estadounidense de Rhapsody in Blue (1924).', ['Gershwin', 'Copland', 'Bernstein', 'Barber']),
  q('G', 5, 'A', 'Compositor argentino de canciones como Se equivocó la paloma: Carlos ___.', ['Guastavino', 'Ginastera', 'Piazzolla', 'Ramírez']),
  q('G', 5, 'H', 'Canto ___: canto litúrgico medieval en latín, a una sola voz.', ['Gregoriano', 'Coral', 'Polifónico', 'Lírico']),
  q('G', 6, 'C', 'Príncipe de Venosa, compositor renacentista de madrigales muy cromáticos.', ['Gesualdo', 'Palestrina', 'Monteverdi', 'Marenzio']),
  q('H', 4, 'R', 'Ópera de Engelbert Humperdinck basada en un cuento de los hermanos Grimm.', ['Hansel y Gretel', 'La flauta mágica', 'Carmen', 'Aida']),
  q('H', 5, 'M', 'Textura con una melodía principal acompañada por acordes.', ['Homofonía', 'Polifonía', 'Monofonía', 'Heterofonía']),
  q('H', 6, 'A', 'Recurso rítmico que alterna agrupaciones de dos y tres pulsos, típico de la zamba y la chacarera.', ['Hemiola', 'Síncopa', 'Ostinato', 'Rubato']),
  q('I', 4, 'H', 'Corriente de Debussy y Ravel cuyo nombre proviene de un estilo de pintura.', ['Impresionismo', 'Expresionismo', 'Romanticismo', 'Barroco']),
  q('I', 5, 'M', 'Reordenamiento de un acorde para que una nota distinta de la fundamental quede en el bajo.', ['Inversión', 'Modulación', 'Transporte', 'Cadencia']),
  q('I', 6, 'M', 'Técnica del Ars nova que repite un patrón rítmico (talea) en el tenor.', ['Isorritmia', 'Imitación', 'Inversión', 'Hemiola']),
  q('J', 4, 'C', 'Nombre de pila del compositor finlandés Sibelius, autor de Finlandia.', ['Jean', 'Johann', 'Josef', 'Jules']),
  q('J', 5, 'A', 'Danza venezolana en compás ternario interpretada con arpa, cuatro y maracas.', ['Joropo', 'Cumbia', 'Cueca', 'Bambuco']),
  q('J', 6, 'C', 'Compositor checo de la Sinfonietta y la ópera Jenůfa.', ['Janáček', 'Dvořák', 'Smetana', 'Martinů']),
  q('K', 4, 'C', 'Compositor y pedagogo húngaro cuyo método usa sílabas rítmicas y fononimia.', ['Kodály', 'Bartók', 'Liszt', 'Ligeti']),
  q('K', 5, 'H', 'Música instrumental tradicional de los judíos askenazíes, con clarinete y violín protagonistas.', ['Klezmer', 'Flamenco', 'Fado', 'Tango']),
  q('K', 6, 'D', 'Título alemán del director musical de una corte, cargo que Bach tuvo en Köthen.', ['Kapellmeister', 'Konzertmeister', 'Kantor', 'Kammermusiker']),
  q('L', 4, 'R', 'Canción artística alemana para voz y piano, cultivada por Schubert.', ['Lied', 'Aria', 'Madrigal', 'Motete']),
  q('L', 5, 'R', 'Motivo recurrente asociado a un personaje o idea, característico de Wagner.', ['Leitmotiv', 'Ostinato', 'Lied', 'Ritornello']),
  q('L', 6, 'C', 'Compositor húngaro de Atmosphères, que se escucha en la película 2001: Odisea del espacio.', ['Ligeti', 'Kurtág', 'Bartók', 'Xenakis']),
  q('M', 4, 'M', 'Paso de una tonalidad a otra dentro de una obra.', ['Modulación', 'Transposición', 'Inversión', 'Cadencia']),
  q('M', 5, 'C', 'Compositor austríaco de la Sinfonía Resurrección y La canción de la tierra.', ['Mahler', 'Bruckner', 'Brahms', 'Strauss']),
  q('M', 6, 'H', 'Compositor de L’Orfeo (1607), una de las primeras óperas que se siguen representando.', ['Monteverdi', 'Peri', 'Cavalli', 'Caccini']),
  q('N', 3, 'R', 'Sinfonía de Beethoven que termina con un coro sobre la Oda a la alegría.', ['Novena', 'Quinta', 'Séptima', 'Tercera']),
  q('N', 4, 'C', 'Nombre de pila del violinista virtuoso Paganini.', ['Niccolò', 'Nicola', 'Nino', 'Natale']),
  q('N', 5, 'H', 'Signos medievales escritos sobre el texto que indican el contorno melódico del canto gregoriano.', ['Neumas', 'Notas', 'Claves', 'Silencios']),
  q('N', 6, 'H', 'Estilo del siglo XX que retomó formas del siglo XVIII, como la Sinfonía clásica de Prokófiev.', ['Neoclasicismo', 'Romanticismo', 'Impresionismo', 'Expresionismo']),
  q('Ñ', 1, 'A', 'Contiene Ñ: tela que agitan en el aire los bailarines de zamba.', ['Pañuelo', 'Sombrero', 'Poncho', 'Abanico']),
  q('Ñ', 2, 'A', 'Contiene Ñ: instrumento andino formado por hileras de cañas.', ['Zampoña', 'Quena', 'Charango', 'Bombo']),
  q('Ñ', 4, 'R', 'Contiene Ñ: «Kyrie eleison», del comienzo de la misa, significa «___, ten piedad».', ['Señor', 'Padre', 'Cristo', 'Dios']),
  q('Ñ', 5, 'R', 'Contiene Ñ: rapsodia orquestal de Emmanuel Chabrier (1883) inspirada en ritmos ibéricos.', ['España', 'Bolero', 'Carmen', 'Iberia']),
  q('Ñ', 5, 'R', 'Contiene Ñ: Mendelssohn escribió la Marcha nupcial para El ___ de una noche de verano.', ['Sueño', 'Cuento', 'Viaje', 'Baile']),
  q('Ñ', 6, 'H', 'Contiene Ñ: danza tradicional gallega en compás de 6/8.', ['Muñeira', 'Jota', 'Sardana', 'Fandango']),
  q('O', 4, 'R', 'Obra sacra extensa para solistas, coro y orquesta, sin escenografía, como El Mesías.', ['Oratorio', 'Ópera', 'Cantata', 'Misa']),
  q('O', 5, 'G', 'Palabra latina, abreviada «op.», que numera las obras de un compositor.', ['Opus', 'Catálogo', 'Índice', 'Número']),
  q('O', 6, 'I', 'Instrumento de metal con llaves, antecesor de la tuba en la orquesta romántica.', ['Oficleido', 'Serpentón', 'Bombardino', 'Sacabuche']),
  q('P', 4, 'M', 'Textura de varias líneas melódicas independientes que suenan a la vez.', ['Polifonía', 'Monofonía', 'Homofonía', 'Heterofonía']),
  q('P', 5, 'C', 'Maestro renacentista de la polifonía sacra, autor de la Misa del papa Marcelo.', ['Palestrina', 'Monteverdi', 'Gesualdo', 'Lasso']),
  q('P', 6, 'M', 'Nota sostenida en el bajo mientras cambian las armonías superiores.', ['Pedal', 'Arpegio', 'Apoyatura', 'Trino']),
  q('Q', 4, 'M', 'Círculo de ___: ordenamiento de las tonalidades según su cantidad de alteraciones.', ['Quintas', 'Cuartas', 'Terceras', 'Octavas']),
  q('Q', 5, 'C', 'Contiene Q: compositor español del Concierto de Aranjuez.', ['Joaquín Rodrigo', 'Manuel de Falla', 'Isaac Albéniz', 'Federico Mompou']),
  q('Q', 6, 'R', 'Pieza que combina varias melodías conocidas, como al final de las Variaciones Goldberg.', ['Quodlibet', 'Quinteto', 'Quinta', 'Quena']),
  q('R', 4, 'R', 'Misa de difuntos, como la que Mozart dejó inconclusa.', ['Réquiem', 'Rapsodia', 'Rondó', 'Recitativo']),
  q('R', 5, 'C', 'Compositor ruso de Scheherezade, gran maestro de la orquestación.', ['Rimski-Kórsakov', 'Borodín', 'Músorgski', 'Balákirev']),
  q('R', 6, 'M', 'Estribillo orquestal que regresa entre los episodios solistas del concierto barroco.', ['Ritornello', 'Rondó', 'Recitativo', 'Ricercare']),
  q('S', 4, 'L', 'Acento sobre un tiempo o parte débil que desplaza el acento natural.', ['Síncopa', 'Sostenido', 'Staccato', 'Semitono']),
  q('S', 5, 'M', 'Séptimo grado de la escala mayor, a un semitono de la tónica.', ['Sensible', 'Subdominante', 'Superdominante', 'Supertónica']),
  q('S', 5, 'R', 'Movimiento rápido y enérgico que Beethoven usó a menudo en lugar del minué.', ['Scherzo', 'Rondó', 'Minué', 'Adagio']),
  q('S', 6, 'O', 'Indicación de tocar con el arco junto al puente, con un sonido metálico.', ['Sul ponticello', 'Sul tasto', 'Col legno', 'Pizzicato']),
  q('T', 2, 'D', 'Indicación de que toda la orquesta toca junta.', ['Tutti', 'Solo', 'Divisi', 'Tacet']),
  q('T', 4, 'M', 'Primer grado de una escala, que da nombre a la tonalidad.', ['Tónica', 'Dominante', 'Subdominante', 'Sensible']),
  q('T', 5, 'M', 'Intervalo de tres tonos enteros, llamado diabolus in musica en la Edad Media.', ['Tritono', 'Tercera', 'Tetracordio', 'Semitono']),
  q('T', 6, 'C', 'Compositor barroco alemán muy prolífico, amigo de Bach y padrino de C. P. E. Bach.', ['Telemann', 'Händel', 'Buxtehude', 'Pachelbel']),
  q('U', 4, 'C', 'Contiene U: compositor romántico alemán de Escenas de niños, esposo de Clara Wieck.', ['Schumann', 'Brahms', 'Liszt', 'Wagner']),
  q('U', 4, 'R', 'Contiene U: obra barroca formada por danzas como allemande, courante, zarabanda y giga.', ['Suite', 'Sonata', 'Sinfonía', 'Concierto']),
  q('U', 5, 'C', 'Contiene U: compositor ruso de Cuadros de una exposición.', ['Músorgski', 'Borodín', 'Rimski-Kórsakov', 'Chaikovski']),
  q('U', 6, 'C', 'Contiene U: compositor y organista austríaco de nueve sinfonías monumentales.', ['Bruckner', 'Mahler', 'Brahms', 'Liszt']),
  q('V', 4, 'A', 'Compositor brasileño de las Bachianas brasileiras.', ['Villa-Lobos', 'Ginastera', 'Chávez', 'Piazzolla']),
  q('V', 5, 'M', 'Forma que presenta un tema y lo transforma sucesivamente, como las Goldberg de Bach.', ['Variaciones', 'Fuga', 'Rondó', 'Sonata']),
  q('V', 5, 'A', 'Canción del noroeste argentino de carácter lamentoso, acompañada por caja.', ['Vidala', 'Chacarera', 'Gato', 'Escondido']),
  q('V', 6, 'I', 'Instrumento de cuerda punteada del Renacimiento español, antecesor de la guitarra.', ['Vihuela', 'Laúd', 'Cítara', 'Tiorba']),
  q('W', 4, 'C', 'Compositor inglés de Façade y la marcha Crown Imperial: William ___.', ['Walton', 'Elgar', 'Holst', 'Britten']),
  q('W', 5, 'R', 'Ópera de Alban Berg (1925) basada en un drama de Büchner.', ['Wozzeck', 'Lulú', 'Salomé', 'Elektra']),
  q('W', 6, 'C', 'Alumno de Schoenberg en la Segunda Escuela de Viena, famoso por sus obras brevísimas.', ['Webern', 'Berg', 'Mahler', 'Bruckner']),
  q('X', 2, 'I', 'Contiene X: instrumento de viento inventado por Adolphe Sax, muy usado en el jazz.', ['Saxofón', 'Clarinete', 'Trompeta', 'Flauta']),
  q('X', 3, 'O', 'Contiene X: conjunto de cámara de seis músicos.', ['Sexteto', 'Cuarteto', 'Quinteto', 'Trío']),
  q('X', 4, 'M', 'Contiene X: primera sección de la forma sonata, donde se presentan los temas.', ['Exposición', 'Desarrollo', 'Coda', 'Introducción']),
  q('X', 5, 'H', 'Contiene X: movimiento de comienzos del siglo XX, de emociones extremas, que marcó a Schoenberg y Berg.', ['Expresionismo', 'Impresionismo', 'Romanticismo', 'Clasicismo']),
  q('X', 6, 'C', 'Compositor y arquitecto griego que aplicó la matemática a la música en Metastaseis.', ['Xenakis', 'Ligeti', 'Stockhausen', 'Boulez']),
  q('Y', 3, 'A', 'Cadencia rítmica de tango creada por Osvaldo Pugliese: La ___.', ['Yumba', 'Yunta', 'Yapa', 'Yerba']),
  q('Y', 4, 'C', 'Contiene Y: compositor ruso de El pájaro de fuego: Ígor ___.', ['Stravinsky', 'Prokófiev', 'Rajmáninov', 'Borodín']),
  q('Y', 5, 'A', 'Contiene Y: género andino en compás binario, difundido en Perú, Bolivia y el norte argentino.', ['Huayno', 'Cueca', 'Chamamé', 'Malambo']),
  q('Y', 6, 'A', 'Canto melancólico andino de origen incaico, cultivado en Perú y el norte argentino.', ['Yaraví', 'Vidala', 'Baguala', 'Huayno']),
  q('Z', 4, 'R', 'Danza barroca lenta en compás ternario, con apoyo en el segundo tiempo.', ['Zarabanda', 'Giga', 'Bourrée', 'Gavota']),
  q('Z', 4, 'L', 'Contiene Z: indicación (sfz) de un acento fuerte y repentino sobre una nota.', ['Sforzando', 'Staccato', 'Tenuto', 'Fermata']),
  q('Z', 5, 'A', 'Organista italiano barroco que trabajó en las misiones jesuíticas de Córdoba: Domenico ___.', ['Zipoli', 'Vivaldi', 'Corelli', 'Scarlatti']),
  q('Z', 6, 'H', 'Danza vasca característica en compás de 5/8.', ['Zortziko', 'Jota', 'Sardana', 'Muñeira']),
];

// ---------- New questions (English) ----------
const EXTRA_EN = [
  q('A', 4, 'D', 'Note or notes that come before the first strong beat; also called a pickup.', ['Anacrusis', 'Cadence', 'Coda', 'Accent']),
  q('A', 5, 'L', 'Ornamental note that leans on the beat and resolves by step.', ['Appoggiatura', 'Mordent', 'Trill', 'Turn']),
  q('A', 6, 'M', 'Music with no tonal center, as in Schoenberg’s works after 1908.', ['Atonality', 'Modality', 'Tonality', 'Polytonality']),
  q('B', 4, 'R', 'French Baroque dance in duple time often found in suites.', ['Bourrée', 'Gigue', 'Sarabande', 'Allemande']),
  q('B', 5, 'C', 'Hungarian composer who collected folk music and wrote the Concerto for Orchestra (1943).', ['Bartók', 'Kodály', 'Liszt', 'Dohnányi']),
  q('B', 6, 'M', 'Bass line with improvised chords above it, typical of the Baroque.', ['Basso continuo', 'Counterpoint', 'Ostinato', 'Pedal point']),
  q('C', 4, 'M', 'Strict imitation in which every voice repeats the same melody, entering one after another.', ['Canon', 'Chorale', 'Cadence', 'Coda']),
  q('C', 5, 'M', 'Harmonic formula that closes a phrase; V–I is called authentic or perfect.', ['Cadence', 'Coda', 'Chromatic', 'Clef']),
  q('C', 5, 'D', 'Leader of the first violins, the link between the conductor and the orchestra.', ['Concertmaster', 'Copyist', 'Chorister', 'Composer']),
  q('C', 6, 'M', 'Art of combining independent melodic lines by rules, taught in Fux’s Gradus ad Parnassum.', ['Counterpoint', 'Chromaticism', 'Canon', 'Chorale']),
  q('D', 4, 'M', 'Combination of sounds that creates tension and instability.', ['Dissonance', 'Consonance', 'Cadence', 'Diatonic']),
  q('D', 5, 'M', 'Fifth degree of the scale, which pulls toward the tonic.', ['Dominant', 'Subdominant', 'Leading tone', 'Mediant']),
  q('D', 5, 'M', 'Central section of sonata form, where the themes are transformed.', ['Development', 'Exposition', 'Recapitulation', 'Coda']),
  q('D', 6, 'O', 'Marking that tells a string section to split into two or more parts.', ['Divisi', 'Tutti', 'Unison', 'Solo']),
  q('E', 4, 'M', 'First section of sonata form, where the main themes are presented.', ['Exposition', 'Development', 'Recapitulation', 'Coda']),
  q('E', 5, 'I', 'Valved brass instrument in the tenor range, like a small tuba.', ['Euphonium', 'Flugelhorn', 'French horn', 'Trombone']),
  q('E', 6, 'M', 'C♯ and D♭ are ___ equivalents: different names for the same pitch in equal temperament.', ['Enharmonic', 'Chromatic', 'Diatonic', 'Parallel']),
  q('F', 4, 'L', 'The bass clef, used by cello, bassoon and tuba, is also called the ___ clef.', ['F', 'G', 'C', 'D']),
  q('F', 5, 'C', 'Spanish composer of El amor brujo and The Three-Cornered Hat: Manuel de ___.', ['Falla', 'Albéniz', 'Granados', 'Turina']),
  q('F', 6, 'C', 'French composer of a Requiem (Op. 48) and the Pavane.', ['Fauré', 'Franck', 'Debussy', 'Satie']),
  q('G', 4, 'C', 'American composer of Rhapsody in Blue (1924).', ['Gershwin', 'Copland', 'Bernstein', 'Barber']),
  q('G', 5, 'A', 'Argentine composer of art songs like Se equivocó la paloma: Carlos ___.', ['Guastavino', 'Ginastera', 'Piazzolla', 'Ramírez']),
  q('G', 5, 'H', '___ chant: medieval Latin liturgical song sung in unison.', ['Gregorian', 'Choral', 'Polyphonic', 'Lyric']),
  q('G', 6, 'C', 'Renaissance prince of Venosa, known for his strikingly chromatic madrigals.', ['Gesualdo', 'Palestrina', 'Monteverdi', 'Marenzio']),
  q('H', 4, 'R', 'Opera by Engelbert Humperdinck based on a Grimm fairy tale: ___ and Gretel.', ['Hansel', 'Peter', 'Jack', 'Tom']),
  q('H', 5, 'M', 'Texture with one main melody supported by chords.', ['Homophony', 'Polyphony', 'Monophony', 'Heterophony']),
  q('H', 6, 'A', 'Rhythmic device alternating groups of two and three beats, typical of zamba and chacarera.', ['Hemiola', 'Syncopation', 'Ostinato', 'Rubato']),
  q('I', 4, 'H', 'Movement of Debussy and Ravel whose name comes from a style of painting.', ['Impressionism', 'Expressionism', 'Romanticism', 'Baroque']),
  q('I', 5, 'M', 'Rearranging a chord so a note other than the root is in the bass.', ['Inversion', 'Modulation', 'Transposition', 'Cadence']),
  q('I', 6, 'M', 'Ars nova technique that repeats a rhythmic pattern (talea) in the tenor.', ['Isorhythm', 'Imitation', 'Inversion', 'Hemiola']),
  q('J', 4, 'C', 'First name of the Finnish composer Sibelius, creator of Finlandia.', ['Jean', 'Johann', 'Josef', 'Jules']),
  q('J', 5, 'A', 'Venezuelan folk dance in triple time played on harp, cuatro and maracas.', ['Joropo', 'Cumbia', 'Cueca', 'Bambuco']),
  q('J', 6, 'C', 'Czech composer of the Sinfonietta and the opera Jenůfa.', ['Janáček', 'Dvořák', 'Smetana', 'Martinů']),
  q('K', 4, 'L', 'Sharps or flats written at the start of each staff to show the key.', ['Key signature', 'Time signature', 'Clef', 'Ledger line']),
  q('K', 5, 'C', 'Hungarian composer and educator whose method uses rhythm syllables and hand signs.', ['Kodály', 'Bartók', 'Liszt', 'Ligeti']),
  q('K', 5, 'H', 'Traditional instrumental music of Ashkenazi Jews, led by clarinet and violin.', ['Klezmer', 'Flamenco', 'Fado', 'Tango']),
  q('K', 6, 'D', 'German title for a court music director, the post Bach held at Köthen.', ['Kapellmeister', 'Konzertmeister', 'Kantor', 'Kammermusiker']),
  q('L', 4, 'R', 'German art song for voice and piano, cultivated by Schubert.', ['Lied', 'Aria', 'Madrigal', 'Motet']),
  q('L', 5, 'R', 'Recurring musical idea tied to a character or idea, typical of Wagner.', ['Leitmotif', 'Ostinato', 'Lied', 'Ritornello']),
  q('L', 6, 'C', 'Hungarian composer of Atmosphères, heard in the film 2001: A Space Odyssey.', ['Ligeti', 'Kurtág', 'Bartók', 'Xenakis']),
  q('M', 4, 'M', 'Moving from one key to another within a piece.', ['Modulation', 'Transposition', 'Inversion', 'Cadence']),
  q('M', 5, 'C', 'Austrian composer of the Resurrection Symphony and Das Lied von der Erde.', ['Mahler', 'Bruckner', 'Brahms', 'Strauss']),
  q('M', 6, 'H', 'Composer of L’Orfeo (1607), one of the earliest operas still performed.', ['Monteverdi', 'Peri', 'Cavalli', 'Caccini']),
  q('N', 4, 'M', 'A ___ tone steps away from a chord tone and returns to it.', ['Neighbor', 'Passing', 'Pedal', 'Escape']),
  q('N', 5, 'H', 'Medieval signs written above the text showing the melodic shape of Gregorian chant.', ['Neumes', 'Notes', 'Clefs', 'Rests']),
  q('N', 6, 'H', 'Twentieth-century style reviving 18th-century forms, like Prokofiev’s Classical Symphony.', ['Neoclassicism', 'Romanticism', 'Impressionism', 'Expressionism']),
  q('O', 4, 'R', 'Large sacred work for soloists, choir and orchestra performed without staging, like Messiah.', ['Oratorio', 'Opera', 'Cantata', 'Mass']),
  q('O', 5, 'G', 'Latin word, abbreviated “Op.”, used to number a composer’s works.', ['Opus', 'Catalog', 'Index', 'Number']),
  q('O', 6, 'I', 'Keyed brass instrument, predecessor of the tuba in the Romantic orchestra.', ['Ophicleide', 'Serpent', 'Euphonium', 'Sackbut']),
  q('P', 4, 'M', 'Texture of several independent melodic lines sounding at once.', ['Polyphony', 'Monophony', 'Homophony', 'Heterophony']),
  q('P', 5, 'C', 'Renaissance master of sacred polyphony, composer of the Pope Marcellus Mass.', ['Palestrina', 'Monteverdi', 'Gesualdo', 'Lassus']),
  q('P', 6, 'M', 'Note sustained in the bass while the harmonies above it change.', ['Pedal point', 'Passing tone', 'Appoggiatura', 'Trill']),
  q('Q', 4, 'L', 'British name for the eighth note.', ['Quaver', 'Crotchet', 'Minim', 'Semibreve']),
  q('Q', 5, 'M', '___ harmony is built from stacked fourths instead of thirds.', ['Quartal', 'Tertian', 'Triadic', 'Diatonic']),
  q('Q', 6, 'R', 'Piece combining several well-known tunes, as at the end of Bach’s Goldberg Variations.', ['Quodlibet', 'Quartet', 'Quintet', 'Quena']),
  q('R', 4, 'R', 'Mass for the dead, like the one Mozart left unfinished.', ['Requiem', 'Rhapsody', 'Rondo', 'Recitative']),
  q('R', 5, 'C', 'Russian composer of Scheherazade and a master of orchestration.', ['Rimsky-Korsakov', 'Borodin', 'Mussorgsky', 'Balakirev']),
  q('R', 6, 'M', 'Orchestral refrain that returns between the solo episodes of a Baroque concerto.', ['Ritornello', 'Rondo', 'Recitative', 'Ricercar']),
  q('S', 4, 'L', 'Accent on a weak beat or offbeat that shifts the natural accent.', ['Syncopation', 'Sharp', 'Staccato', 'Semitone']),
  q('S', 5, 'R', 'Fast, energetic movement Beethoven often used instead of the minuet.', ['Scherzo', 'Rondo', 'Minuet', 'Adagio']),
  q('S', 6, 'O', 'Bowing right next to the bridge for a glassy, metallic sound.', ['Sul ponticello', 'Sul tasto', 'Col legno', 'Pizzicato']),
  q('T', 2, 'D', 'Marking that means the whole orchestra plays together.', ['Tutti', 'Solo', 'Divisi', 'Tacet']),
  q('T', 4, 'M', 'First degree of a scale, which gives the key its name.', ['Tonic', 'Dominant', 'Subdominant', 'Leading tone']),
  q('T', 5, 'M', 'Interval of three whole tones, called diabolus in musica in the Middle Ages.', ['Tritone', 'Third', 'Tetrachord', 'Semitone']),
  q('T', 6, 'C', 'Prolific German Baroque composer, friend of Bach and godfather of C. P. E. Bach.', ['Telemann', 'Handel', 'Buxtehude', 'Pachelbel']),
  q('U', 4, 'R', 'Contains U: Baroque set of dances such as allemande, courante, sarabande and gigue.', ['Suite', 'Sonata', 'Symphony', 'Concerto']),
  q('U', 5, 'C', 'Contains U: Russian composer of Pictures at an Exhibition: Modest ___.', ['Mussorgsky', 'Borodin', 'Rimsky-Korsakov', 'Tchaikovsky']),
  q('U', 6, 'C', 'Contains U: Austrian composer and organist of nine monumental symphonies: Anton ___.', ['Bruckner', 'Mahler', 'Brahms', 'Liszt']),
  q('V', 4, 'A', 'Brazilian composer of the Bachianas Brasileiras.', ['Villa-Lobos', 'Ginastera', 'Chávez', 'Piazzolla']),
  q('V', 5, 'M', 'Form that presents a theme and transforms it again and again, as in Bach’s Goldberg.', ['Variations', 'Fugue', 'Rondo', 'Sonata']),
  q('V', 5, 'A', 'Lament-like folk song from northwestern Argentina, accompanied by the caja drum.', ['Vidala', 'Chacarera', 'Gato', 'Escondido']),
  q('V', 6, 'I', 'Plucked string instrument of Renaissance Spain, a forerunner of the guitar.', ['Vihuela', 'Lute', 'Cittern', 'Theorbo']),
  q('W', 4, 'C', 'English composer of Façade and the march Crown Imperial: William ___.', ['Walton', 'Elgar', 'Holst', 'Britten']),
  q('W', 5, 'I', 'Brass instrument created especially for Wagner’s Ring cycle.', ['Wagner tuba', 'Euphonium', 'Sousaphone', 'Flugelhorn']),
  q('W', 6, 'C', 'Schoenberg pupil of the Second Viennese School, famous for extremely short works.', ['Webern', 'Berg', 'Mahler', 'Bruckner']),
  q('W', 6, 'R', 'Alban Berg’s opera (1925) based on a play by Büchner.', ['Wozzeck', 'Lulu', 'Salome', 'Elektra']),
  q('X', 4, 'M', 'Contains X: the interval spanning six notes, such as C up to A.', ['Sixth', 'Fifth', 'Seventh', 'Third']),
  q('X', 5, 'H', 'Contains X: early 20th-century movement of extreme emotion that shaped Schoenberg and Berg.', ['Expressionism', 'Impressionism', 'Romanticism', 'Classicism']),
  q('X', 6, 'C', 'Greek composer and architect who applied mathematics to music in Metastaseis: Iannis ___.', ['Xenakis', 'Ligeti', 'Stockhausen', 'Boulez']),
  q('Y', 4, 'C', 'Contains Y: Russian composer of The Firebird: Igor ___.', ['Stravinsky', 'Prokofiev', 'Rachmaninoff', 'Borodin']),
  q('Y', 5, 'A', 'Contains Y: Andean genre in duple time, popular in Peru, Bolivia and northern Argentina.', ['Huayno', 'Cueca', 'Chamamé', 'Malambo']),
  q('Y', 6, 'A', 'Melancholic Andean song of Inca origin, cultivated in Peru and northern Argentina.', ['Yaraví', 'Vidala', 'Baguala', 'Huayno']),
  q('Z', 4, 'L', 'Contains Z: marking (sfz) for a sudden, strong accent on a note.', ['Sforzando', 'Staccato', 'Tenuto', 'Fermata']),
  q('Z', 5, 'A', 'Italian Baroque organist who worked in the Jesuit missions of Córdoba, Argentina: Domenico ___.', ['Zipoli', 'Vivaldi', 'Corelli', 'Scarlatti']),
  q('Z', 6, 'H', 'Basque dance characteristically in 5/8 time.', ['Zortziko', 'Jota', 'Sardana', 'Muñeira']),
];

// ---------- Banco combinado y validación ----------
// Normaliza mayúsculas y tildes (á→A, ü→U) pero conserva la Ñ como letra propia.
export function normalizeAnswer(s) {
  return String(s).toUpperCase().replace(/Ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'Ñ').trim();
}
const containsMode = (item) => /^(Contiene|Contains) [A-ZÑ]:/.test(item.prompt);

function classify(bank, tags, lang, problems) {
  const out = [];
  const counters = {};
  bank.forEach((item, i) => {
    const letter = item.letter;
    const list = String(tags[letter] || '').split(' ').filter(Boolean);
    const k = counters[letter] || 0;
    counters[letter] = k + 1;
    const code = list[k];
    if (!code) { problems.push(`${lang} #${i} (${letter}): sin clasificar`); return; }
    const tier = Number(code[0]);
    if (!tier) return; // excluida del maratón
    out.push({ ...item, tier, theme: code[1], id: `${lang}-base-${i}` });
  });
  Object.keys(tags).forEach((letter) => {
    const n = String(tags[letter]).split(' ').length;
    if ((counters[letter] || 0) !== n) problems.push(`${lang} ${letter}: clasificación con ${n} códigos para ${counters[letter] || 0} preguntas`);
  });
  return out;
}

function validate(bank, lang, problems) {
  const prompts = new Set();
  bank.forEach((item) => {
    const tag = `${lang} ${item.id} (${item.letter})`;
    const L = normalizeAnswer(item.letter);
    const answer = normalizeAnswer(item.options[0]);
    if (!Array.isArray(item.options) || item.options.length !== 4 || item.answer !== 0) problems.push(`${tag}: formato de opciones`);
    if (new Set(item.options.map(normalizeAnswer)).size !== 4) problems.push(`${tag}: opciones repetidas`);
    if (!(item.tier >= 1 && item.tier <= 6)) problems.push(`${tag}: nivel inválido`);
    if (!THEME_NAMES[item.theme]) problems.push(`${tag}: temática inválida`);
    if (containsMode(item)) {
      if (!answer.includes(L)) problems.push(`${tag}: la respuesta no contiene la letra`);
      item.options.slice(1).forEach((o) => { if (normalizeAnswer(o).includes(L)) problems.push(`${tag}: el distractor «${o}» también contiene la letra`); });
    } else if (!answer.startsWith(L)) problems.push(`${tag}: la respuesta no empieza con la letra`);
    const key = normalizeAnswer(item.prompt);
    if (prompts.has(key)) problems.push(`${tag}: pista duplicada`);
    prompts.add(key);
  });
}

const cache = {};
export function marathonBank(lang, esBase, enBase) {
  if (cache[lang]) return cache[lang];
  const problems = [];
  const base = lang === 'en' ? classify(enBase, EN_TAGS, 'en', problems) : classify(esBase, ES_TAGS, 'es', problems);
  const extra = (lang === 'en' ? EXTRA_EN : EXTRA_ES).map((item, i) => ({ ...item, id: `${lang}-extra-${i}` }));
  const bank = [...base, ...extra].map((item) => ({ ...item, mode: containsMode(item) ? 'contains' : 'starts' }));
  validate(bank, lang, problems);
  if (problems.length) console.warn(`[rosco-maratón] Revisar banco (${lang}):`, problems);
  cache[lang] = bank;
  return bank;
}

// Resumen para el informe: cantidad de preguntas por nivel y máximo de roscos completos posibles.
export function marathonStats(lang, esBase, enBase, letters) {
  const bank = marathonBank(lang, esBase, enBase);
  const byTier = [0, 0, 0, 0, 0, 0];
  bank.forEach((item) => { byTier[item.tier - 1]++; });
  const perLetter = letters.map((l) => bank.filter((item) => item.letter === l).length);
  return { total: bank.length, byTier, maxRoscos: Math.min(...perLetter) };
}

export function tierLabel(roscoNumber, lang) {
  const names = TIER_NAMES[lang === 'en' ? 'en' : 'es'];
  if (roscoNumber <= 6) return names[roscoNumber - 1];
  return `${names[5]} +${roscoNumber - 6}`;
}

// Arma un rosco completo (una pregunta por letra) para el número de rosco indicado, sin repetir preguntas
// de la partida. Devuelve null si alguna letra ya no tiene preguntas disponibles (banco agotado).
export function buildMarathonRosco(lang, esBase, enBase, letters, used, roscoNumber) {
  const bank = marathonBank(lang, esBase, enBase);
  const target = roscoNumber <= 6 ? roscoNumber : 6 + (roscoNumber - 6); // más allá de Maestro: siempre lo más difícil disponible
  const picks = [];
  for (const letter of letters) {
    const pool = bank.filter((item) => item.letter === letter && !used.has(item.id));
    if (!pool.length) return null;
    // Nivel más cercano al objetivo; ante un empate se prefiere el más difícil (la dificultad nunca baja a propósito).
    let bestDist = Infinity;
    pool.forEach((item) => { bestDist = Math.min(bestDist, Math.abs(item.tier - target)); });
    const close = pool.filter((item) => Math.abs(item.tier - target) === bestDist);
    const topTier = Math.max(...close.map((item) => item.tier));
    const options = close.filter((item) => item.tier === topTier);
    picks.push(options[Math.floor(Math.random() * options.length)]);
  }
  picks.forEach((item) => used.add(item.id));
  return picks;
}
