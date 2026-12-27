// Ritmo 2.0 · Obra piloto: «Himno a la alegría» (L. van Beethoven, Sinfonía n.º 9, op. 125, IV).
// Transcripción y arreglo PROPIOS de Orquesta Escuela (obra en dominio público; Beethoven † 1827).
// No deriva de ningún MIDI, MusicXML, edición moderna ni grabación de terceros. Ver ritmo2/PROCEDENCIA.md.
// Re mayor (tonalidad original), 4/4, negra = 1 pulso. Versión escolar del tema: sin la anticipación sincopada
// del compás 12 del original; la síncopa aparece en el acompañamiento de cornos de la reexposición.
//
// Revisión R1.3 de la transcripción: cada frase ocupa 4 compases completos de 4 pulsos (verificado en código:
// buildArrangement lanza un error si alguna frase no suma 16 pulsos).
//   A  (cc. 1-4)  : antecedente, termina en la dominante (Mi sobre La mayor).
//   A' (cc. 5-8)  : consecuente, cadencia perfecta en Re.
//   B  (cc. 9-12) : frase contrastante, termina en La3 (dominante).
//   A' (cc. 13-16): regreso del tema, cadencia en Re.

export const OBRA = {
  id: 'beethoven-himno-alegria',
  version: 2,
  titulo: 'Himno a la alegría',
  compositor: 'Ludwig van Beethoven',
  detalle: 'Sinfonía n.º 9, IV movimiento (1824)',
  bpm: 120,
  compas: 4,
  // 2 + 8 + 8 + 8 + 2 = 28 compases = 112 pulsos = 56 s a 120 BPM.
  forma: [
    { id: 'intro', nombre: 'Introducción', compases: 2 },
    { id: 'expo', nombre: 'Exposición · cuerdas', frases: ['A', 'A2'], orquesta: 'cuerdas' },
    { id: 'des', nombre: 'Desarrollo · maderas', frases: ['B', 'A2'], orquesta: 'maderas' },
    { id: 'tutti', nombre: 'Reexposición · tutti', frases: ['B', 'A2'], orquesta: 'tutti' },
    { id: 'coda', nombre: 'Coda', frases: ['CODA'], orquesta: 'tutti' },
  ],
};

// "nota:duración" (pulsos; por defecto 1). "|" separa compases.
export const FRASES = {
  A: 'F#4 F#4 G4 A4 | A4 G4 F#4 E4 | D4 D4 E4 F#4 | F#4:1.5 E4:0.5 E4:2',
  A2: 'F#4 F#4 G4 A4 | A4 G4 F#4 E4 | D4 D4 E4 F#4 | E4:1.5 D4:0.5 D4:2',
  B: 'E4 E4 F#4 D4 | E4 F#4:0.5 G4:0.5 F#4 D4 | E4 F#4:0.5 G4:0.5 F#4 E4 | D4 E4 A3:2',
  CODA: 'A4 F#4 E4:2 | D4:4',
};

// Armonía por medio compás (D = Re mayor · A = La mayor, dominante).
export const ARMONIA = {
  A: [['D', 'D'], ['A', 'A'], ['D', 'D'], ['A', 'A']],
  A2: [['D', 'D'], ['A', 'A'], ['D', 'D'], ['A', 'D']],
  B: [['A', 'A'], ['A', 'D'], ['A', 'A'], ['D', 'A']],
  CODA: [['D', 'A'], ['D', 'D']],
};

export const ACORDES = {
  D: { bajo: 38, pad: [54, 57, 62], relleno: [74, 76, 78, 79] }, // Re2 · Fa#3 La3 Re4 · escala Re5-Sol5
  A: { bajo: 45, pad: [52, 57, 61], relleno: [76, 78, 79, 81] }, // La2 · Mi3 La3 Do#4 · escala Mi5-La5
};
