/* Genera las pistas en segundo plano para no congelar la pantalla. */
self.window = self;
importScripts('musica.js', 'melodias.js');
self.onmessage = e => {
  const { clave, id, modo, transponer, velocidad } = e.data;
  try {
    const t0 = Date.now();
    const r = Musica.render(MELODIAS[id], { modo, transponer, velocidad });
    const buf = Musica.wav(r.muestras, r.sr);
    self.postMessage({ clave, ok: true, buf, ms: Date.now() - t0, duracion: r.duracion }, [buf]);
  } catch (err) {
    self.postMessage({ clave, ok: false, error: String(err && err.message || err) });
  }
};
