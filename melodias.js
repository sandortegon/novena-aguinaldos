/* melodias.js — Melodías de la Novena en notación ABC (subconjunto).
   Cada canción: compás M, unidad L, tonalidad K, tempo Q (negras por minuto),
   transposición tr (semitonos, para dejarla en un tono cómodo para cantar en familia),
   introducción (acordes por compás), secciones (C = coro, E = estrofa) y forma.

   Fuentes de las melodías (tradicionales, de dominio público):
   - Tutaina y Los peces en el río: transcripciones de Esteban Gil, «Accordion Tools»
     (github.com/gilsag/Accordion-Tools), CC BY-NC 4.0; simplificadas para canto.
   - Noche de paz: melodía de Franz X. Gruber (1818), dominio público. */
(typeof window !== "undefined" ? window : self).MELODIAS = {
  'tutaina': {
    M: '3/4', L: '1/4', K: 'F', Q: 150, tr: 0, estilo: 'alegre', semilla: 11,
    intro: 'F | F | C7 | C7',
    secciones: {
      C: `"F"C C F- | F G A- | A G F- | F z z | F A c- | c c c- | c c d | c z z |
          c c d- | "Gm"d c B- | B A B- | "C7"B z z | c d c- | c B A- | A G G | "F"F2 z | "C7"G F E |`,
      Cfin: `"F"C C F- | F G A- | A G F- | F z z | F A c- | c c c- | c c d | c z z |
          c c d- | "Gm"d c B- | B A B- | "C7"B z z | c d c- | c B A- | A G G | "F"F3 |`,
      E: `"F"c F2 | F F G | A "Gm"B2 | z3 | "Gm"B "C7"c2 | c c B | "F"A G F | z3 |
          c F2 | F F G | A "Gm"B B | c d2 | d "C7"c2 | c c B | "F"A G F | "C7"z3 |`
    },
    forma: ['C', 'E', 'C', 'E', 'C', 'E', 'C']
  },
  'los-peces-en-el-rio': {
    M: '2/4', L: '1/8', K: 'Dm', Q: 136, tr: 3, estilo: 'alegre', semilla: 23,
    intro: 'Dm | A7 | A7 | Dm',
    secciones: {
      E: `"Dm"D/2E/2 | F F F F | F2 F F | G F G F | "A7"E3 E/2F/2 | G G G F | E2 E D | ^C D E F | "Dm"D D3 |`,
      C: `"Dm"D/2E/2 | F F F F | F2 F F | G F G F | "A7"E3 E/2F/2 | G G G F | E2 E D | ^C D E F | "Dm"D D3 |
          "Dm"F2 F F | F2 E D | E D E D | "A7"A,4 | G2 G G | G2 F E | "Dm"F3 E | D4 |`
    },
    forma: ['C', 'E', 'C', 'E', 'C', 'E', 'C', 'E', 'C', 'E', 'C']
  },
  'noche-de-paz': {
    M: '3/4', L: '1/8', K: 'C', Q: 96, tr: -3, estilo: 'suave', semilla: 5,
    intro: 'C | G7',
    secciones: {
      E: `"C"G3 A G2 | E6 | G3 A G2 | E6 | "G7"d4 d2 | B6 | "C"c4 c2 | G6 |
          "F"A4 A2 | c3 B A2 | "C"G3 A G2 | E6 | "F"A4 A2 | c3 B A2 | "C"G3 A G2 | E6 |
          "G7"d4 d2 | f3 d B2 | "C"c6 | e6 | c3 G E2 | "G7"G3 F D2 | "C"C6 | z6 |`
    },
    forma: ['E', 'E', 'E']
  }
};
