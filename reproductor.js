/* reproductor.js — Toca las pistas generadas por musica.js.
   Usa un elemento <audio> para que siga sonando con la pantalla apagada
   o mientras se lee otra parte de la novena. */
(function (G) {
  'use strict';
  const audio = new Audio();
  audio.preload = 'auto';
  let worker = null, pendientes = {}, actual = null, oyentes = [];
  const memoria = new Map();            // clave -> URL del blob
  const CACHE = 'novena-pistas-v1';

  function avisar() { oyentes.forEach(f => { try { f(estado()); } catch (e) {} }); }
  function estado() {
    const cargando = !!(actual && actual.cargando);
    return { actual, sonando: !!actual && !cargando && !audio.paused && !audio.ended, cargando, t: cargando ? 0 : audio.currentTime || 0, dur: cargando ? 0 : audio.duration || 0 };
  }
  ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata'].forEach(ev => audio.addEventListener(ev, avisar));

  function claveDe(o) { return [o.id, o.modo, o.transponer || 0, (o.velocidad || 1).toFixed(2)].join('|'); }

  function generar(o) {
    const clave = claveDe(o);
    if (memoria.has(clave)) return Promise.resolve(memoria.get(clave));
    const url = 'pista/' + encodeURIComponent(clave) + '.wav';
    const desdeCache = ('caches' in G)
      ? caches.open(CACHE).then(c => c.match(url)).then(r => r ? r.blob() : null).catch(() => null)
      : Promise.resolve(null);
    return desdeCache.then(blob => {
      if (blob) { const u = URL.createObjectURL(blob); memoria.set(clave, u); return u; }
      return new Promise((ok, mal) => {
        if (!worker) {
          worker = new Worker('musica-worker.js');
          worker.onmessage = e => {
            const p = pendientes[e.data.clave]; delete pendientes[e.data.clave];
            if (!p) return;
            if (!e.data.ok) return p.mal(new Error(e.data.error));
            const blob = new Blob([e.data.buf], { type: 'audio/wav' });
            const u = URL.createObjectURL(blob);
            memoria.set(e.data.clave, u);
            if ('caches' in G) caches.open(CACHE).then(c => c.put(url, new Response(blob, { headers: { 'Content-Type': 'audio/wav' } }))).catch(() => {});
            p.ok(u);
          };
        }
        pendientes[clave] = { ok, mal };
        worker.postMessage({ clave, id: o.id, modo: o.modo, transponer: o.transponer || 0, velocidad: o.velocidad || 1 });
      });
    });
  }

  function tocar(o) {
    const clave = claveDe(o);
    if (actual && actual.clave === clave && !actual.cargando) {
      if (audio.paused) audio.play().catch(() => {}); else audio.pause();
      return;
    }
    audio.pause();
    actual = Object.assign({}, o, { clave, cargando: true });
    avisar();
    // desbloquear el audio dentro del gesto del usuario (iPhone)
    try { audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; audio.play().catch(() => {}); } catch (e) {}
    generar(o).then(u => {
      if (!actual || actual.clave !== clave) return;
      actual.cargando = false;
      audio.src = u;
      audio.currentTime = 0;
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({ title: o.titulo || 'Novena de Aguinaldos', artist: 'Novena de Aguinaldos', album: o.subtitulo || 'Pista para cantar' });
          navigator.mediaSession.setActionHandler('play', () => audio.play());
          navigator.mediaSession.setActionHandler('pause', () => audio.pause());
          navigator.mediaSession.setActionHandler('stop', parar);
        } catch (e) {}
      }
      return audio.play();
    }).catch(err => { if (actual && actual.clave === clave) { actual.cargando = false; actual.error = String(err.message || err); } })
      .then(avisar);
  }
  function parar() { audio.pause(); try { audio.currentTime = 0; } catch (e) {} actual = null; avisar(); }
  function buscar(seg) { try { audio.currentTime = Math.max(0, Math.min(audio.duration || 0, seg)); } catch (e) {} }

  G.Reproductor = { tocar, parar, buscar, estado, alCambiar: f => oyentes.push(f), audio };
})(window);
