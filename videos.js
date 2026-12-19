/* videos.js — Música de la novena desde YouTube (se reproduce dentro de la app).
   Para cambiar una versión: reemplaza el código de 11 caracteres «v» por el del video nuevo
   (lo que va después de «watch?v=» en el enlace de YouTube) y ajusta «de» con el intérprete.
   «oculto: true» guarda una versión sin mostrarla en la app.
   En los coros de los gozos, «ini» y «fin» son los segundos donde empieza y termina la muestra. */
window.VIDEOS = {
  cantos: {
    'tutaina': {
      canto: { v: 'dmSFihbuvH8', de: 'La Pandilla Navideña' },
      pista: { v: 'GCAYN4j2Ytk', de: 'Los Niños Cantores (Colmusica)' } },
    'a-la-nanita-nana': {
      canto: { v: '3jblLHzdrvY', de: 'La Pandilla Navideña' } },
    'campana-sobre-campana': {
      canto: { v: 'eQl50zTv3l4', de: 'Los Niños Cantores de Navidad' },
      pista: { v: 'PJ8A53jmS9Y', de: 'pista karaoke' } },
    'anton-tiruliruliru': {
      canto: { v: '4Cv9sGVyqUY', de: 'La Pandilla Navideña' },
      pista: { v: 'PjZ_nWovGI8', de: 'Karaoke Latino' } },
    'zagalillos-del-valle': {
      canto: { v: 'D6z_ZuWm2_g', de: 'Canticuentos y La Pandilla Navideña' } },
    'vamos-pastores-vamos': {
      canto: { v: 'K_JnI2i3kGw', de: 'La Pandilla Navideña' },
      pista: { v: 'diql1M0Y4r4', de: 'Los Niños Cantores (Colmusica)', oculto: true } },   // guardada, sin mostrar
    'pastores-venid': {
      pista: { v: 'Z7hNJ9N5tTA', de: 'Los Niños Cantores (Colmusica)' } },
    'el-tamborilero': {
      canto: { v: 'vRIo3IscopE', de: 'Los Niños Cantores de Navidad' } },
    'noche-de-paz': {
      canto: { v: '0WAc4qz3UvQ', de: 'Los Niños Cantores' },
      pista: { v: 'DG2SXyqg5Rw', de: 'Los Niños Cantores (Colmusica)' } },
    'los-peces-en-el-rio': {
      canto: { v: 'XMMOkT79syc', de: 'Los Niños Cantores de Navidad' },
      pista: { v: 'ZSBv1Gk1ZxU', de: 'pista karaoke' } }
  },
  // Muestras de cada coro de los gozos: Coro 1 («Ven, ven, ven») y Coro 2 («Dulce Jesús mío»).
  // Cada coro puede tener varias versiones; «nombre» es lo que se ve en el botón.
  coros: [
    [ { nombre: 'Infantil', v: '7XlYEUaRXvc', ini: 0, fin: 24, de: 'Grupo Musical Amadeus' },
      { nombre: 'Adultos', v: 'LlTo_O5W8Hs', ini: 0.5, fin: 22, de: 'Jordán de Sajonia' },
      { nombre: 'Paisa', v: 'YA3Lnfr_v50', ini: 692.5, fin: 717.5, de: 'Padre Carlos Yepes' } ],
    [ { nombre: '', v: '2rEpYEE2ptU', ini: 3, fin: 22, de: 'canal Ukelele y Cuatro Venezolano' } ],
  ]
};
