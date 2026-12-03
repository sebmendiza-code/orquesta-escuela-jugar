// Contenido educativo en inglés (trivia, clases y Rosco).
// IMPORTANTE: cada banco está alineado por índice con su versión en español de main.js
// (misma cantidad y mismo orden). Así los duelos y el historial de preguntas vistas
// (claves oefv-seen-*/oefv-last-*) siguen funcionando igual en ambos idiomas.
// La respuesta correcta siempre es la opción 0 (igual que en español); el juego mezcla las opciones.

const q = (prompt, options, fact) => ({ prompt, options, answer: 0, fact });

export const MUSIC_TRIVIA_EN = {
  historia: [
    q('Which composer wrote his first symphony when he was about 8 years old?', ['Wolfgang Amadeus Mozart', 'Claude Debussy', 'Frédéric Chopin', 'Giuseppe Verdi'], 'Mozart composed his first symphony, K. 16, as a child during his tour of Europe.'),
    q('In which city was Ludwig van Beethoven born?', ['Bonn', 'Salzburg', 'Venice', 'Paris'], 'Beethoven was born in Bonn in 1770 and spent much of his career in Vienna.'),
    q('What nickname did Antonio Vivaldi get because of his red hair?', ['The Red Priest', 'The Waltz King', 'The Blue Master', 'The Piano Prince'], 'Vivaldi was a priest and was known as “Il Prete Rosso”, the Red Priest.'),
    q('Which Baroque composer wrote the Brandenburg Concertos?', ['Johann Sebastian Bach', 'Franz Liszt', 'Maurice Ravel', 'Gioachino Rossini'], 'Bach dedicated the six Brandenburg Concertos to the Margrave of Brandenburg in 1721.'),
    q('Who composed the ballet Swan Lake?', ['Pyotr Ilyich Tchaikovsky', 'Joseph Haydn', 'Erik Satie', 'George Gershwin'], 'Tchaikovsky composed Swan Lake; it premiered in 1877.'),
    q('Which composer was also a virtuoso pianist of the 19th century?', ['Clara Schumann', 'Isabella d’Este', 'Anna Pavlova', 'Marie Curie'], 'Clara Schumann was an internationally famous pianist and an outstanding composer.'),
    q('Which instrument is Frédéric Chopin’s music especially linked to?', ['Piano', 'Trumpet', 'Timpani', 'Bassoon'], 'Chopin wrote mainly for piano and explored new sounds and techniques.'),
    q('Which composer is often called the “father of the symphony”?', ['Joseph Haydn', 'Igor Stravinsky', 'Edvard Grieg', 'Hector Berlioz'], 'Haydn helped develop the symphony form and wrote more than a hundred of them.'),
    q('Which composer wrote the opera The Barber of Seville?', ['Gioachino Rossini', 'Giuseppe Verdi', 'Richard Wagner', 'Georges Bizet'], 'Rossini’s comic opera premiered in 1816 and is still performed very often.'),
    q('Who composed the opera Carmen?', ['Georges Bizet', 'Claude Debussy', 'Felix Mendelssohn', 'Antonio Vivaldi'], 'Bizet composed Carmen; the Habanera is one of its best-known moments.'),
    q('Which French composer is famous for Clair de lune?', ['Claude Debussy', 'Gustav Mahler', 'Johann Strauss II', 'Béla Bartók'], 'Clair de lune is the third movement of Debussy’s Suite bergamasque.'),
    q('Which composer wrote Messiah, which includes the famous “Hallelujah” chorus?', ['George Frideric Handel', 'Johannes Brahms', 'Robert Schumann', 'Sergei Rachmaninoff'], 'Handel composed Messiah in 1741; the “Hallelujah” chorus is one of its most celebrated parts.'),
    q('Who composed The Blue Danube?', ['Johann Strauss II', 'Franz Schubert', 'Edvard Grieg', 'Antonín Dvořák'], 'Johann Strauss II, the “Waltz King”, premiered it in Vienna in 1867.'),
    q('Which composer wrote Boléro?', ['Maurice Ravel', 'Erik Satie', 'Camille Saint-Saëns', 'Gabriel Fauré'], 'Ravel composed Boléro in 1928: a single theme that grows in orchestration.'),
    q('Who composed The Rite of Spring, which caused a scandal at its premiere?', ['Igor Stravinsky', 'Sergei Prokofiev', 'Dmitri Shostakovich', 'Béla Bartók'], 'The 1913 Paris premiere was so controversial that the audience ended up fighting.'),
    q('Which composer wrote the New World Symphony?', ['Antonín Dvořák', 'Gustav Mahler', 'Jean Sibelius', 'Anton Bruckner'], 'Dvořák wrote it in 1893 while living in the United States.'),
    q('Which Italian composer wrote the operas Aida and La traviata?', ['Giuseppe Verdi', 'Giacomo Puccini', 'Vincenzo Bellini', 'Gaetano Donizetti'], 'Verdi is one of the most performed opera composers in the world.'),
    q('Which composer wrote Peter and the Wolf to teach the instruments?', ['Sergei Prokofiev', 'Benjamin Britten', 'Camille Saint-Saëns', 'Leonard Bernstein'], 'In Peter and the Wolf (1936), each character is an instrument.'),
    q('Who composed The Carnival of the Animals?', ['Camille Saint-Saëns', 'Claude Debussy', 'Hector Berlioz', 'Georges Bizet'], 'Saint-Saëns portrayed animals with instruments; “The Swan” is for cello.'),
    q('Which Argentine composer wrote the Malambo from Estancia?', ['Alberto Ginastera', 'Ariel Ramírez', 'Carlos Guastavino', 'Mariano Mores'], 'Ginastera is one of Argentina’s greatest classical composers.'),
    q('Which Argentine composer created the Misa Criolla?', ['Ariel Ramírez', 'Astor Piazzolla', 'Alberto Ginastera', 'Atahualpa Yupanqui'], 'Ariel Ramírez composed the Misa Criolla in 1964 using folk rhythms.'),
    q('Beethoven stands between the Classical period and…?', ['The Romantic period', 'The Baroque', 'The Renaissance', 'Minimalism'], 'Beethoven is the bridge between Classicism and Romanticism.'),
    q('Which instrument did virtuoso Niccolò Paganini play?', ['Violin', 'Piano', 'Flute', 'Harp'], 'Paganini was such a violin virtuoso that legends were told about him.'),
    q('Which composer wrote The Nutcracker?', ['Pyotr Ilyich Tchaikovsky', 'Igor Stravinsky', 'Nikolai Rimsky-Korsakov', 'Modest Mussorgsky'], 'The Nutcracker premiered in 1892 and is a Christmas classic.'),
    q('Which composer wrote the opera The Magic Flute?', ['Wolfgang Amadeus Mozart', 'Joseph Haydn', 'Christoph Gluck', 'Carl Maria von Weber'], 'The Magic Flute (1791) includes the famous aria of the Queen of the Night.'),
    q('In which period did Vivaldi, Bach and Handel live?', ['Baroque', 'Romantic', 'Classical', 'Impressionism'], 'The Baroque period runs roughly from 1600 to 1750.'),
    q('Which composer became deaf and still wrote the Ninth Symphony?', ['Ludwig van Beethoven', 'Franz Schubert', 'Robert Schumann', 'Johannes Brahms'], 'At the Ninth’s premiere, Beethoven had to turn around to see the applause.'),
    q('Which composer wrote the Star Wars soundtrack?', ['John Williams', 'Hans Zimmer', 'Ennio Morricone', 'Howard Shore'], 'John Williams scored Star Wars, Harry Potter, Jurassic Park and more.'),
    q('Which Argentine composer wrote film music such as Brokeback Mountain?', ['Gustavo Santaolalla', 'Lalo Schifrin', 'Astor Piazzolla', 'Fito Páez'], 'Santaolalla won two Oscars in a row for Best Original Score.'),
  ],
  lenguaje: [
    q('In simple 4/4 time, how many beats does a quarter note usually last?', ['One beat', 'Two beats', 'Half a beat', 'Four beats'], 'In 4/4, the quarter note is the beat unit: two eighth notes take the same time.'),
    q('What does crescendo mean?', ['Gradually get louder', 'Play slower and slower', 'Repeat from the beginning', 'Shorten the notes'], 'Crescendo means growing in intensity little by little.'),
    q('How do you play a staccato note?', ['Short and detached', 'Very long and smooth', 'Always very loud', 'Without a beat'], 'Staccato asks you to shorten and separate the notes, with small gaps between them.'),
    q('What does a fermata over a note mean?', ['Hold it longer than usual', 'Play it very short', 'Go up an octave', 'Play it twice'], 'The fermata lengthens a note or a rest at the musician’s discretion.'),
    q('What feeling is usually linked to 3/4 time?', ['A waltz-like sway', 'A march in five', 'A beat with no accents', 'Continuous silence'], '3/4 groups three beats and appears in countless waltzes.'),
    q('What does the treble (G) clef do?', ['Places the note G on the staff', 'Shows the volume', 'Marks the end of the piece', 'Shows a pause'], 'A clef fixes the pitch of the notes; the treble clef puts G on the second line.'),
    q('What does forte (f) mean?', ['Loud', 'Soft', 'Fast', 'Smooth'], 'Forte means play loudly; piano (p) means softly.'),
    q('What does allegro mean?', ['Fast and lively', 'Very slow', 'In silence', 'With detached notes'], 'Allegro is a fast tempo marking with a lively character.'),
    q('What does a rest symbol represent?', ['A time with no sound that is also counted', 'A note played very loudly', 'A change of instrument', 'The end of the score'], 'Rests have an exact length: you count them just like notes.'),
    q('What is a semitone (half step)?', ['The smallest usual distance between two neighboring notes', 'An eight-bar phrase', 'A type of bow', 'A half-bar rest'], 'On the piano, a semitone separates two adjacent keys, white or black.'),
    q('What does a tie between two identical notes do?', ['Adds their lengths into one sound', 'Turns them into staccato notes', 'Changes the key', 'Means repeat'], 'A tie joins two notes of the same pitch to sustain the sound.'),
    q('What does the conductor show with their gestures?', ['The beat and the musical entrances', 'The name of each note', 'The tuning of each string', 'The page number'], 'Conducting coordinates the beat, changes of character and the orchestra’s entrances.'),
    q('What does adagio mean?', ['Slow', 'Very fast', 'Loud', 'Detached'], 'Adagio is a slow, calm tempo.'),
    q('What does diminuendo mean?', ['Get softer little by little', 'Speed up', 'Go up an octave', 'Play pizzicato'], 'Diminuendo (or decrescendo) is the opposite of crescendo.'),
    q('What is pizzicato on string instruments?', ['Plucking the string with a finger', 'Bowing very fast', 'Tapping the wood', 'Playing out of tune'], 'In pizzicato you set the bow aside and pluck the string with a finger.'),
    q('What does the natural sign (♮) do?', ['Cancels a sharp or flat', 'Repeats the bar', 'Raises an octave', 'Marks a rest'], 'The natural sign returns the note to its natural pitch.'),
    q('How many eighth notes fit in a half note?', ['4', '2', '8', '1'], 'Half note = 2 quarter notes = 4 eighth notes.'),
    q('What is a major scale?', ['A series of 7 notes with whole and half steps in a fixed order', 'A 3-note chord', 'A long bar', 'A type of rest'], 'The major scale follows the pattern W-W-H-W-W-W-H.'),
    q('What is a chord?', ['Three or more notes sounding together', 'A very long note', 'A violin string', 'A type of time signature'], 'The most basic chord, the triad, has three notes stacked in thirds.'),
    q('What is an octave?', ['The same note, higher or lower', 'Eight bars in a row', 'A dotted note', 'A wind instrument'], 'Between a note and its octave, the frequency doubles.'),
    q('What does a dot next to a note do?', ['Adds half of its length', 'Cuts it in half', 'Makes it staccato', 'Raises it a semitone'], 'A dotted quarter note lasts one and a half beats.'),
    q('What is tempo?', ['The speed of the music', 'The volume', 'The timbre', 'The pitch of a note'], 'Tempo is measured in beats per minute (BPM).'),
    q('What does legato mean?', ['Connected notes, without breaks', 'Short notes', 'Very loud', 'Very fast'], 'Legato asks for the notes to flow smoothly into each other.'),
    q('What is timbre?', ['The “color” that makes each instrument sound different', 'The speed', 'The number of notes', 'The length'], 'Timbre is how we tell a violin from a flute playing the same note.'),
    q('What does the repeat sign :|| mean?', ['Play a section again', 'End the piece', 'Be silent', 'Change clef'], 'Repeat bars enclose the section to be repeated.'),
    q('Which clef do the cello and double bass read?', ['Bass (F) clef', 'Treble (G) clef', 'No clef', 'Percussion clef'], 'The bass clef on the fourth line is used for low instruments.'),
    q('What is a triplet?', ['Three notes in the time of two', 'Three bars', 'Three instruments together', 'A three-note chord'], 'A triplet is marked with a 3 over the group of notes.'),
    q('What does fortissimo (ff) mean?', ['Very loud', 'Very soft', 'Very slow', 'Very short'], 'ff is louder than f; pp is pianissimo, very soft.'),
    q('What is a key signature?', ['The sharps or flats at the start of the staff', 'The musician’s music stand', 'The instrument case', 'The last note'], 'The key signature shows which notes are altered throughout the piece.'),
  ],
};

// Preguntas de las clases, por índice de lección (null = la lección no es de trivia).
export const LESSON_QUESTIONS_EN = [
  [
    q('How old was Mozart when he composed his first symphony?', ['About 8 years old', '20 years old', '35 years old', '60 years old'], 'Mozart wrote his Symphony No. 1, K. 16, during his childhood.'),
    q('What did Beethoven do when he began to lose his hearing?', ['He kept composing', 'He quit music forever', 'He took up singing', 'He invented the saxophone'], 'Beethoven kept composing; his Ninth Symphony is one of his greatest achievements.'),
    q('What was Antonio Vivaldi’s nickname?', ['The Red Priest', 'The Piano King', 'The Waltz Wizard', 'Prince Charming'], 'Vivaldi was a priest, and his red hair inspired the nickname “Il Prete Rosso”.'),
    q('How many children did Johann Sebastian Bach have?', ['20', '2', '5', '12'], 'Bach had 20 children; several of them also became musicians.'),
    q('Who composed the ballet Swan Lake?', ['Pyotr Ilyich Tchaikovsky', 'Joseph Haydn', 'Erik Satie', 'George Gershwin'], 'Tchaikovsky composed Swan Lake, which premiered in 1877.'),
    q('Who composed The Four Seasons?', ['Antonio Vivaldi', 'Johann Strauss', 'Frédéric Chopin', 'Claude Debussy'], 'Vivaldi published The Four Seasons in 1725: four violin concertos.'),
    q('Which period does Johann Sebastian Bach belong to?', ['Baroque', 'Romantic', 'Classical', '20th century'], 'Bach (1685–1750) is one of the great figures of the Baroque.'),
    q('Which composer is known as the “poet of the piano”?', ['Frédéric Chopin', 'Gustav Mahler', 'Richard Wagner', 'Antonín Dvořák'], 'Chopin devoted almost all his work to the piano: nocturnes, waltzes, polonaises and more.'),
    q('Which Argentine composer wrote the ballet Estancia?', ['Alberto Ginastera', 'Astor Piazzolla', 'Ariel Ramírez', 'Atahualpa Yupanqui'], 'Ginastera composed Estancia (1941), with its famous final Malambo.'),
    q('In which city did Mozart, Haydn and Beethoven spend much of their lives?', ['Vienna', 'Paris', 'London', 'Rome'], 'Vienna was the capital of musical Classicism.'),
    q('What is the name of Bizet’s famous opera set in Seville?', ['Carmen', 'Aida', 'Tosca', 'The Magic Flute'], 'Carmen, by Georges Bizet, premiered in Paris in 1875.'),
  ],
  [
    q('Which bellows instrument stars in many tangos?', ['Bandoneon', 'Flute', 'Timpani', 'Viola'], 'The bandoneon became one of the most distinctive sounds of Río de la Plata tango.'),
    q('How many strings does a violin normally have?', ['4', '3', '5', '6'], 'Its strings are tuned G, D, A and E, from low to high.'),
    q('Which percussion instrument can be tuned to play different pitches?', ['Timpani', 'Cymbal', 'Triangle', 'Tambourine'], 'Orchestral timpani have tunable heads and can play definite notes.'),
    q('Which family does the clarinet belong to?', ['Woodwinds', 'Bowed strings', 'Brass', 'Percussion'], 'Although today it is made of wood or plastic, the clarinet belongs to the woodwind family.'),
    q('Which is the lowest instrument of the string family?', ['Double bass', 'Viola', 'Violin', 'Harp'], 'The double bass is the largest and lowest of the bowed strings.'),
    q('Which instrument tunes the whole orchestra by playing the note A?', ['Oboe', 'Tuba', 'Piano', 'Cymbals'], 'The oboe gives the A because its sound is clear and steady.'),
    q('What is the concert flute made of, even though it is a woodwind?', ['Metal', 'Glass', 'Always bamboo', 'Leather'], 'The modern flute is made of metal, but it is a woodwind because of how it produces sound.'),
    q('What do you rub the violin strings with?', ['A bow made of horsehair', 'A pick', 'Drumsticks', 'Your teeth'], 'The bow has horsehair, which is coated with rosin.'),
    q('Which brass instrument uses a sliding tube?', ['Trombone', 'Trumpet', 'French horn', 'Tuba'], 'The trombone changes pitch by lengthening or shortening its slide.'),
    q('How many keys does a modern piano have?', ['88', '52', '64', '100'], 'The modern piano has 88 keys: 52 white and 36 black.'),
  ],
  [
    q('How many lines does the staff have?', ['5', '4', '6', '8'], 'The five lines and four spaces are used to write musical pitches.'),
    q('What does staccato mean?', ['Short, detached notes', 'Get louder and louder', 'Speed up gradually', 'Hold a note'], 'The staccato dot shortens the note and separates it from the next ones.'),
    q('How long do two eighth notes last in simple time?', ['One quarter-note beat', 'Two bars', 'Four beats', 'One whole note'], 'Two eighth notes equal one quarter note: together they fill one beat.'),
    q('What does the sharp sign (♯) do?', ['Raises the note a semitone', 'Lowers the note a semitone', 'Play louder', 'Take a pause'], 'The sharp raises the pitch of the note by a semitone.'),
    q('What does crescendo mean?', ['Get louder little by little', 'Play slower', 'Shorten all the notes', 'Repeat from the start'], 'Crescendo means gradually growing in intensity.'),
    q('How many beats does a whole note last in 4/4?', ['4', '2', '1', '8'], 'The whole note fills the entire 4/4 bar: four beats.'),
    q('What does the flat sign (♭) do?', ['Lowers the note a semitone', 'Raises the note a semitone', 'Play softly', 'Repeat'], 'The flat lowers the pitch of the note by a semitone.'),
    q('What does piano (p) mean in a score?', ['Play softly', 'Play loudly', 'Play fast', 'Use the piano'], 'Piano means a soft dynamic; forte (f) means loud.'),
    q('Which clef is used for the violin?', ['Treble (G) clef', 'Bass (F) clef', 'Alto (C) clef', 'Percussion clef'], 'The violin reads treble clef; the viola reads alto clef and the cello bass clef.'),
    q('What does the top number in 3/4 time tell you?', ['How many beats are in each bar', 'The speed', 'The highest note', 'How many musicians play'], 'In 3/4 there are three beats per bar, each a quarter note.'),
  ],
  [
    q('In which region was Río de la Plata tango born?', ['Buenos Aires and Montevideo', 'Patagonia and Tierra del Fuego', 'The Misiones rainforest', 'The central Andes'], 'Tango developed in the Río de la Plata region, especially in Buenos Aires and Montevideo.'),
    q('Which instrument is one of the iconic voices of tango?', ['Bandoneon', 'Oboe', 'Timpani', 'Recorder'], 'The bandoneon came from Europe and became the star of Río de la Plata tango.'),
    q('Who composed Libertango and Adiós Nonino?', ['Astor Piazzolla', 'Carlos Gardel', 'Aníbal Troilo', 'Juan D’Arienzo'], 'Piazzolla renewed tango with new harmonies and rhythms while keeping its Río de la Plata roots.'),
    q('Which Argentine folk dance is usually danced with a handkerchief?', ['Zamba', 'Viennese waltz', 'Russian polka', 'Aragonese jota'], 'In the zamba, couples often dance with handkerchiefs in a game of meeting and courtship.'),
    q('Which province is the chacarera especially associated with?', ['Santiago del Estero', 'Only Buenos Aires', 'Tierra del Fuego', 'Only La Pampa'], 'Santiago del Estero is one of the great historic centers of the chacarera.'),
    q('Which instrument drives many folk rhythms of northwestern Argentina?', ['Bombo legüero', 'Bandoneon', 'Trombone', 'Celtic harp'], 'The bombo legüero is a percussion instrument heard in chacareras and other folk music.'),
    q('Which folk dance is known for the dancer’s energetic foot-stamping?', ['Malambo', 'Zamba', 'Tango canción', 'Vals criollo'], 'The malambo is a traditional dance of rhythmic skill, centered on foot-stamping (zapateo).'),
    q('Which rhythm from Argentina’s Litoral region is often played with accordion and guitar?', ['Chamamé', 'Malambo', 'Urban milonga', 'Cueca cuyana'], 'Chamamé is a music and dance deeply rooted in Corrientes and the Litoral region.'),
    q('What is the name of a gathering where people sing and dance folk music?', ['Peña', 'Orchestra pit', 'Dressing room', 'Overture'], 'Peñas are meeting places to share folk music, dance and traditions.'),
    q('Which piece by Gerardo Matos Rodríguez became famous worldwide?', ['La cumparsita', 'Adiós Nonino', 'La chacarera del rancho', 'Alfonsina y el mar'], 'La cumparsita, composed in 1916, is one of the best-known tangos internationally.'),
    q('Which Argentine singer and composer was known as “the Creole Thrush” (el Zorzal criollo)?', ['Carlos Gardel', 'Atahualpa Yupanqui', 'Mercedes Sosa', 'Ariel Ramírez'], 'Carlos Gardel was a key figure in spreading the sung tango (tango canción).'),
    q('Which northwestern folk genre is danced in a circle and has Andean roots?', ['Carnavalito', 'Porteño milonga', 'Salon tango', 'Uruguayan candombe'], 'The carnavalito is a group music and dance from northwestern Argentina, linked to Andean tradition.'),
    q('Which rhythm shares 2/4 time and an urban Río de la Plata character with tango?', ['Milonga', 'Huayno', 'Malambo', 'Chamamé'], 'The Río de la Plata milonga shares roots with tango and usually feels like a lively pulse.'),
    q('Which Argentine folk artist wrote “Los ejes de mi carreta”?', ['Atahualpa Yupanqui', 'Astor Piazzolla', 'Juan D’Arienzo', 'Carlos Guastavino'], 'Atahualpa Yupanqui was a singer, guitarist and essential composer of Argentine folk music.'),
  ],
  null,
];

// Rosco en inglés: NO es una traducción literal. Cada respuesta empieza con su letra
// o, si la pista empieza con "Contains X:", contiene esa letra. Alineado por índice con
// el banco español (los 5 lugares de la Ñ se usan como preguntas extra de la N).
const r = (letter, prompt, options) => ({ letter, prompt, options, answer: 0 });

export const ROSCO_QUESTIONS_EN = [
  // A (6)
  r('A', 'First name of the Italian Baroque composer of The Four Seasons: ___ Vivaldi.', ['Antonio', 'Alessandro', 'Arcangelo', 'Andrea']),
  r('A', 'Tempo marking that means fast and lively.', ['Allegro', 'Adagio', 'Andante', 'Largo']),
  r('A', 'Portable bellows instrument with keys or buttons, squeezed in and out.', ['Accordion', 'Oboe', 'Bassoon', 'Tuba']),
  r('A', 'Lower female (or young boy’s) voice, just below soprano.', ['Alto', 'Bass', 'Tenor', 'Baritone']),
  r('A', 'The notes of a chord played one after another instead of together.', ['Arpeggio', 'Accent', 'Anthem', 'Aria']),
  r('A', 'Solo song in an opera, like the Queen of the Night’s famous one.', ['Aria', 'Overture', 'Chorus', 'Duet']),
  // B (6)
  r('B', 'Bellows instrument at the heart of Argentine tango.', ['Bandoneon', 'Flute', 'Timpani', 'Viola']),
  r('B', 'German composer of the Ninth Symphony and the Ode to Joy.', ['Beethoven', 'Brahms', 'Bach', 'Berlioz']),
  r('B', 'Thin, light stick a conductor uses to lead the orchestra.', ['Baton', 'Bow', 'Bell', 'Bridge']),
  r('B', 'Wooden stick strung with horsehair, used to play the violin.', ['Bow', 'Baton', 'Bridge', 'Bell']),
  r('B', 'German Baroque composer of the Brandenburg Concertos.', ['Bach', 'Brahms', 'Bartók', 'Bizet']),
  r('B', 'Low double-reed woodwind with a long, folded tube.', ['Bassoon', 'Flute', 'Clarinet', 'Trumpet']),
  // C (6)
  r('C', 'Single-reed woodwind with a wide range, from dark lows to bright highs.', ['Clarinet', 'Trombone', 'Harp', 'Double bass']),
  r('C', 'Polish Romantic composer famous for his nocturnes and waltzes for piano.', ['Chopin', 'Tchaikovsky', 'Corelli', 'Copland']),
  r('C', 'Three or more notes sounding together.', ['Chord', 'Clef', 'Coda', 'Cadence']),
  r('C', 'Gradual increase in volume.', ['Crescendo', 'Coda', 'Cadence', 'Chord']),
  r('C', 'Closing section of a piece; its name is Italian for “tail”.', ['Coda', 'Clef', 'Canon', 'Chord']),
  r('C', 'Bowed string instrument played seated, held between the knees.', ['Cello', 'Clarinet', 'Cornet', 'Cymbal']),
  // D (6)
  r('D', 'Gradual decrease in volume.', ['Diminuendo', 'Da capo', 'Duet', 'Dissonance']),
  r('D', 'French Impressionist composer of Clair de lune and La mer.', ['Debussy', 'Delibes', 'Dukas', 'Dvořák']),
  r('D', 'Piece or group for two performers.', ['Duet', 'Trio', 'Quartet', 'Solo']),
  r('D', 'Czech composer of the New World Symphony.', ['Dvořák', 'Debussy', 'Delius', 'Donizetti']),
  r('D', 'The loudness levels of music, such as piano and forte.', ['Dynamics', 'Duration', 'Downbeat', 'Drone']),
  r('D', 'The largest bowed string instrument, playing the lowest notes.', ['Double bass', 'Cello', 'Viola', 'Violin']),
  // E (5)
  r('E', 'Short piece written to practice a specific technique, like Chopin’s for piano.', ['Étude', 'Encore', 'Ensemble', 'Overture']),
  r('E', 'Extra piece performed when the audience keeps applauding.', ['Encore', 'Étude', 'Ensemble', 'Overture']),
  r('E', 'Group of musicians performing together.', ['Ensemble', 'Encore', 'Étude', 'Echo']),
  r('E', 'Note value worth half a quarter note.', ['Eighth note', 'Half note', 'Whole note', 'Quarter note']),
  r('E', 'Argentine ballet by Alberto Ginastera, full of country dances.', ['Estancia', 'Evita', 'Evocación', 'Elegy']),
  // F (5)
  r('F', 'Woodwind held sideways, with a bright, agile sound.', ['Flute', 'Timpani', 'Oboe', 'Trumpet']),
  r('F', 'Dynamic marking that means loud.', ['Forte', 'Piano', 'Fine', 'Fermata']),
  r('F', 'Sign over a note that means hold it longer than usual.', ['Fermata', 'Forte', 'Flat', 'Fine']),
  r('F', 'Composer and virtuoso pianist, sister of Felix Mendelssohn.', ['Fanny Mendelssohn', 'Clara Schumann', 'Alma Mahler', 'Nadia Boulanger']),
  r('F', 'Polyphonic form in which a main theme is imitated by different voices.', ['Fugue', 'Fanfare', 'Fantasia', 'Finale']),
  // G (5)
  r('G', 'Note that the treble clef places on the second line of the staff.', ['G', 'F', 'A', 'B']),
  r('G', 'Legendary tango singer known as “the Creole Thrush”: Carlos ___.', ['Gardel', 'Goyeneche', 'Gieco', 'García']),
  r('G', 'Argentine composer of the ballet Estancia: Alberto ___.', ['Ginastera', 'Guastavino', 'Gershwin', 'Glinka']),
  r('G', 'Large bronze disc struck to make a solemn, booming sound.', ['Gong', 'Güiro', 'Guitar', 'Glockenspiel']),
  r('G', 'Percussion instrument with metal bars and a bright, bell-like sound.', ['Glockenspiel', 'Guitar', 'Gong', 'Güiro']),
  // H (5)
  r('H', 'Austrian Classical composer known as the “father of the symphony”.', ['Haydn', 'Handel', 'Holst', 'Hindemith']),
  r('H', 'Baroque composer of the oratorio Messiah.', ['Handel', 'Haydn', 'Holst', 'Hindemith']),
  r('H', 'Religious song of praise, often sung by a whole congregation.', ['Hymn', 'Habanera', 'Hertz', 'Harp']),
  r('H', 'British composer of the orchestral suite The Planets.', ['Holst', 'Handel', 'Hindemith', 'Humperdinck']),
  r('H', 'Unit used to measure the frequency (pitch) of a sound wave.', ['Hertz', 'Decibel', 'Volt', 'Watt']),
  // I (5)
  r('I', 'When one voice or instrument repeats a motif just played by another.', ['Imitation', 'Improvisation', 'Interval', 'Intensity']),
  r('I', 'Distance in pitch between two notes.', ['Interval', 'Intensity', 'Introduction', 'Interlude']),
  r('I', 'Making up music on the spot while you play.', ['Improvisation', 'Interpretation', 'Imitation', 'Instrumentation']),
  r('I', 'Opening section that comes before the main theme of a song.', ['Introduction', 'Interlude', 'Imitation', 'Index']),
  r('I', 'Short passage played between sections or acts of a larger work.', ['Interlude', 'Introduction', 'Interval', 'Imitation']),
  // J (5)
  r('J', 'First name of the great Baroque master: ___ Sebastian Bach.', ['Johann', 'Joseph', 'Jules', 'Jean']),
  r('J', 'Music style born in New Orleans, famous for swing and improvisation.', ['Jazz', 'Jota', 'Joropo', 'Jingle']),
  r('J', 'Lively Spanish folk dance in triple time, with jumps.', ['Jota', 'Joropo', 'Jarabe', 'Jig']),
  r('J', 'Short, catchy tune written for advertisements.', ['Jingle', 'Jazz', 'Joropo', 'Jota']),
  r('J', 'Lively Irish or Scottish folk dance, often in 6/8.', ['Jig', 'Jota', 'Jazz', 'Jingle']),
  // K (5)
  r('K', 'The row of black and white keys on a piano.', ['Keyboard', 'Kettledrum', 'Kazoo', 'Koto']),
  r('K', 'Another name for the orchestral timpani.', ['Kettledrums', 'Keyboards', 'Kazoos', 'Kalimbas']),
  r('K', 'Traditional Japanese plucked string instrument with movable bridges.', ['Koto', 'Kazoo', 'Kalimba', 'Kora']),
  r('K', 'Small tube with a membrane that buzzes when you hum into it.', ['Kazoo', 'Koto', 'Kalimba', 'Kora']),
  r('K', 'African instrument with metal tongues plucked with the thumbs.', ['Kalimba', 'Koto', 'Kazoo', 'Kora']),
  // L (5)
  r('L', 'First name of Beethoven.', ['Ludwig', 'Leonard', 'Lorenzo', 'Louis']),
  r('L', 'Play the notes smoothly connected, without breaks.', ['Legato', 'Lento', 'Largo', 'Lyric']),
  r('L', 'Italian tempo marking that simply means “slow”.', ['Lento', 'Presto', 'Allegro', 'Vivace']),
  r('L', 'Short extra lines added above or below the staff for very high or low notes.', ['Ledger lines', 'Bar lines', 'Slurs', 'Ties']),
  r('L', 'Craftsperson who builds and repairs string instruments.', ['Luthier', 'Librarian', 'Lyricist', 'Lighting tech']),
  // M (5)
  r('M', 'Last name of the brilliant Austrian composer Wolfgang Amadeus.', ['Mozart', 'Mahler', 'Mendelssohn', 'Monteverdi']),
  r('M', 'A sequence of notes that we can sing or remember.', ['Melody', 'Meter', 'Measure', 'Modulation']),
  r('M', 'Device that clicks a steady beat to practice with.', ['Metronome', 'Microphone', 'Monitor', 'Megaphone']),
  r('M', 'Percussion instrument with wooden bars and resonator tubes underneath.', ['Marimba', 'Mandolin', 'Melodica', 'Maracas']),
  r('M', 'Lively, syncopated Río de la Plata genre related to tango.', ['Milonga', 'Mazurka', 'Minuet', 'Madrigal']),
  // N (5)
  r('N', 'Written symbol that shows the pitch and length of a sound.', ['Note', 'Neume', 'Number', 'Name']),
  r('N', 'Sign (♮) that cancels a sharp or a flat.', ['Natural', 'Neutral', 'Normal', 'Narrow']),
  r('N', 'Poetic, dreamy piano piece typical of Chopin.', ['Nocturne', 'Nonet', 'Novelette', 'Nursery rhyme']),
  r('N', 'System of signs used to write and read music.', ['Notation', 'Narration', 'Navigation', 'Nomination']),
  r('N', 'Group of nine musicians.', ['Nonet', 'Octet', 'Septet', 'Sextet']),
  // Lugares de la Ñ → preguntas extra de la N (5)
  r('N', 'Tchaikovsky ballet that is a Christmas classic: The ___.', ['Nutcracker', 'Firebird', 'Sleeping Beauty', 'Swan Lake']),
  r('N', 'First name of the violin virtuoso Paganini.', ['Niccolò', 'Nikolai', 'Norbert', 'Nathan']),
  r('N', 'Beethoven’s last symphony, with the Ode to Joy: the ___ Symphony.', ['Ninth', 'Fifth', 'Seventh', 'Third']),
  r('N', 'Long, thin part of a violin or guitar that holds the fingerboard.', ['Neck', 'Bridge', 'Body', 'Scroll']),
  r('N', 'Mozart’s Eine kleine Nachtmusik means “A Little ___ Music”.', ['Night', 'Morning', 'Dance', 'Happy']),
  // O (5)
  r('O', 'Double-reed woodwind with a sweet, penetrating sound.', ['Oboe', 'Harp', 'Tuba', 'Viola']),
  r('O', 'Stage work in which the whole story is sung with an orchestra.', ['Opera', 'Overture', 'Oratorio', 'Operetta']),
  r('O', 'Distance of eight notes between a sound and its higher double.', ['Octave', 'Ostinato', 'Overture', 'Opus']),
  r('O', 'Orchestral piece that opens an opera or a concert.', ['Overture', 'Oratorio', 'Octet', 'Opus']),
  r('O', 'Rhythmic or melodic pattern repeated over and over in a piece.', ['Ostinato', 'Overture', 'Opus', 'Octet']),
  // P (5)
  r('P', 'Dynamic marking that means soft.', ['Piano', 'Forte', 'Allegro', 'Staccato']),
  r('P', 'Bandoneon player who renewed tango with Libertango and Adiós Nonino: Astor ___.', ['Piazzolla', 'Pugliese', 'Prokofiev', 'Puccini']),
  r('P', 'Plucking the strings with a fingertip instead of using the bow.', ['Pizzicato', 'Ponticello', 'Portamento', 'Presto']),
  r('P', 'Steady, regular beat on which all rhythm rests.', ['Pulse', 'Pause', 'Pitch', 'Phrase']),
  r('P', 'How high or low a sound is.', ['Pitch', 'Pulse', 'Pace', 'Phrase']),
  // Q (5)
  r('Q', 'Note value worth one beat in 4/4 time.', ['Quarter note', 'Half note', 'Whole note', 'Eighth note']),
  r('Q', 'Chamber group of four musicians.', ['Quartet', 'Quintet', 'Trio', 'Duet']),
  r('Q', 'Chamber group of five musicians.', ['Quintet', 'Quartet', 'Trio', 'Duet']),
  r('Q', 'Traditional Andean flute made of cane, with finger holes and a notch.', ['Quena', 'Pan flute', 'Recorder', 'Ocarina']),
  r('Q', 'Folk percussion instrument made from a donkey’s or horse’s jawbone.', ['Quijada', 'Quena', 'Cajón', 'Güiro']),
  // R (5)
  r('R', 'Organization of sounds and silences in time.', ['Rhythm', 'Timbre', 'Pitch', 'Harmony']),
  r('R', 'A written silence in music.', ['Rest', 'Ring', 'Reed', 'Roll']),
  r('R', 'French composer of the famous orchestral Boléro: Maurice ___.', ['Ravel', 'Rossini', 'Rameau', 'Rachmaninoff']),
  r('R', 'Thin strip of cane that vibrates in a clarinet or an oboe.', ['Reed', 'Rest', 'Rosin', 'Ring']),
  r('R', 'Sticky substance rubbed on the bow hair so it grips the strings.', ['Rosin', 'Wax', 'Oil', 'Glue']),
  // S (5)
  r('S', 'Large work for full orchestra in several contrasting movements.', ['Symphony', 'Sonata', 'Suite', 'Serenade']),
  r('S', 'Sign (♯) that raises a note by a semitone.', ['Sharp', 'Flat', 'Natural', 'Slur']),
  r('S', 'Notes played very short and detached.', ['Staccato', 'Legato', 'Sostenuto', 'Slur']),
  r('S', 'The five lines on which music is written.', ['Staff', 'Score', 'Scale', 'Stand']),
  r('S', 'An ordered series of notes, like C-D-E-F-G-A-B.', ['Scale', 'Score', 'Staff', 'Slur']),
  // T (5)
  r('T', 'Brass instrument with three valves and a bright, energetic sound.', ['Trumpet', 'Timpani', 'Trombone', 'Bassoon']),
  r('T', 'Music and dance of the Río de la Plata, made famous by typical orchestras.', ['Tango', 'Tarantella', 'Twist', 'Tonada']),
  r('T', 'The speed at which a piece is played.', ['Tempo', 'Timbre', 'Tone', 'Tutti']),
  r('T', 'Brass instrument with a moving slide to change pitch.', ['Trombone', 'Trumpet', 'Tuba', 'Timpani']),
  r('T', 'The “color” of a sound that tells a violin apart from a flute.', ['Timbre', 'Tempo', 'Tone', 'Tutti']),
  // U (5)
  r('U', 'Two or more instruments playing exactly the same note at the same time.', ['Unison', 'Upbeat', 'Unity', 'Urban']),
  r('U', 'Small four-string Hawaiian instrument.', ['Ukulele', 'Oboe', 'Viola', 'Harp']),
  r('U', 'Weak beat right before the first beat of a bar.', ['Upbeat', 'Downbeat', 'Backbeat', 'Offbeat']),
  r('U', 'Contains U: the largest and lowest brass instrument.', ['Tuba', 'Horn', 'Cornet', 'Trombone']),
  r('U', 'Contains U: Austrian composer of the Unfinished Symphony: Franz ___.', ['Schubert', 'Liszt', 'Haydn', 'Mahler']),
  // V (5)
  r('V', 'Four-string instrument that often leads the melody in the orchestra.', ['Violin', 'Flute', 'Oboe', 'Tuba']),
  r('V', 'Bowed string instrument sized between the violin and the cello.', ['Viola', 'Cello', 'Vihuela', 'Vibraphone']),
  r('V', 'Italian tempo marking meaning lively and fast.', ['Vivace', 'Lento', 'Largo', 'Grave']),
  r('V', 'Quick, wavy wobble in pitch that adds expression.', ['Vibrato', 'Vivace', 'Volume', 'Voice']),
  r('V', 'Buenos Aires city that is home to our Orquesta Escuela: Florencio ___.', ['Varela', 'López', 'Gesell', 'Paz']),
  // W (5)
  r('W', 'German composer of the opera cycle The Ring of the Nibelung.', ['Wagner', 'Weber', 'Wolf', 'Webern']),
  r('W', 'First name of the immortal musical genius Mozart.', ['Wolfgang', 'Wilhelm', 'Walter', 'Werner']),
  r('W', 'Composer of the Star Wars, Harry Potter and Jurassic Park scores: John ___.', ['Williams', 'Wagner', 'Weber', 'Webber']),
  r('W', 'Elegant dance in 3/4 time that was all the rage in 19th-century Vienna.', ['Waltz', 'Polka', 'Tango', 'March']),
  r('W', 'Instrument family that includes the flute, oboe, clarinet and bassoon.', ['Woodwinds', 'Brass', 'Strings', 'Percussion']),
  // X (5)
  r('X', 'Its name is Greek for “wood sound”: percussion with tuned wooden bars.', ['Xylophone', 'Vibraphone', 'Glockenspiel', 'Celesta']),
  r('X', 'Contains X: wind instrument invented by Adolphe Sax, popular in jazz.', ['Saxophone', 'Clarinet', 'Trumpet', 'Flute']),
  r('X', 'Contains X: chamber group of six musicians.', ['Sextet', 'Quartet', 'Quintet', 'Trio']),
  r('X', 'Contains X: the feeling and emotion a musician puts into a performance.', ['Expression', 'Tempo', 'Volume', 'Rhythm']),
  r('X', 'Contains X: a short practice drill, like playing scales every day.', ['Exercise', 'Melody', 'Song', 'Prelude']),
  // Y (5)
  r('Y', 'Legendary Argentine folk singer-songwriter and guitarist: Atahualpa ___.', ['Yupanqui', 'Ramírez', 'Sosa', 'Gieco']),
  r('Y', 'Contains Y: the black and white parts of a piano that you press.', ['Keys', 'Pedals', 'Strings', 'Hammers']),
  r('Y', 'Contains Y: the words that are sung in a song.', ['Lyrics', 'Notes', 'Chords', 'Beats']),
  r('Y', 'Tango rhythm created by Osvaldo Pugliese: La ___.', ['Yumba', 'Yunta', 'Yapa', 'Yerba']),
  r('Y', 'Contains Y: notes sounding together to support a melody.', ['Harmony', 'Tempo', 'Pulse', 'Timbre']),
  // Z (5)
  r('Z', 'Andean wind instrument made of rows of tuned cane pipes.', ['Zampoña', 'Zanfona', 'Zarzuela', 'Zambomba']),
  r('Z', 'Lyrical Argentine folk dance performed waving handkerchiefs in the air.', ['Zamba', 'Zarzuela', 'Zumba', 'Samba']),
  r('Z', 'Spanish stage genre that mixes spoken scenes with sung numbers.', ['Zarzuela', 'Zamba', 'Opera', 'Operetta']),
  r('Z', 'German film composer of Gladiator, The Lion King and Interstellar: Hans ___.', ['Zimmer', 'Zappa', 'Zipoli', 'Zabaleta']),
  r('Z', 'Rhythmic foot-stamping typical of the Argentine malambo.', ['Zapateo', 'Zamba', 'Zarzuela', 'Tap']),
];

// ---------------- Validación automática ----------------
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

// Revisa las reglas del Rosco. Devuelve una lista de problemas (vacía = todo correcto).
export function validateRoscoBank(bank, letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')) {
  const problems = [];
  const prompts = new Set();
  const answersByLetter = new Map();
  bank.forEach((item, i) => {
    const tag = `#${i} (${item.letter})`;
    if (!item.letter || !item.prompt) problems.push(`${tag}: falta letra o pista`);
    if (!Array.isArray(item.options) || item.options.length !== 4) problems.push(`${tag}: debe tener 4 opciones`);
    if (item.answer !== 0 || !item.options?.[item.answer]) problems.push(`${tag}: respuesta correcta inválida`);
    if (new Set((item.options || []).map(norm)).size !== (item.options || []).length) problems.push(`${tag}: opciones repetidas`);
    if (String(item.prompt).length < 15) problems.push(`${tag}: pista demasiado corta`);
    const key = norm(item.prompt);
    if (prompts.has(key)) problems.push(`${tag}: pista duplicada`);
    prompts.add(key);
    const answer = norm(item.options?.[item.answer] || '');
    const L = norm(item.letter);
    const contains = new RegExp(`^Contains ${item.letter}:`).test(item.prompt);
    if (contains ? !answer.includes(L) : !answer.startsWith(L)) problems.push(`${tag}: la respuesta "${item.options?.[0]}" no corresponde a la letra`);
    // En las pistas "Contains X:", ningún distractor debería contener también la letra (si no, habría dos respuestas posibles).
    if (contains) (item.options || []).slice(1).forEach((o) => { if (norm(o).includes(L)) problems.push(`${tag}: el distractor "${o}" también contiene ${L}`); });
    const seen = answersByLetter.get(L) || new Set();
    if (seen.has(answer)) problems.push(`${tag}: respuesta repetida en la letra ${L}`);
    seen.add(answer);
    answersByLetter.set(L, seen);
  });
  letters.forEach((L) => { if (!bank.some((item) => item.letter === L)) problems.push(`Falta la letra ${L}`); });
  return problems;
}

// Comprueba que un banco inglés esté alineado con el español (misma cantidad y respuesta válida).
export function validateParallelBank(esBank, enBank, name) {
  const problems = [];
  if (!Array.isArray(enBank) || enBank.length !== esBank.length) {
    problems.push(`${name}: cantidad distinta (${esBank.length} es / ${enBank?.length} en)`);
    return problems;
  }
  enBank.forEach((item, i) => {
    if (!item.prompt || !Array.isArray(item.options) || item.options.length !== esBank[i].options.length) problems.push(`${name} #${i}: opciones inválidas`);
    if (item.answer !== esBank[i].answer) problems.push(`${name} #${i}: respuesta correcta distinta`);
    if (new Set(item.options).size !== item.options.length) problems.push(`${name} #${i}: opciones repetidas`);
  });
  return problems;
}
