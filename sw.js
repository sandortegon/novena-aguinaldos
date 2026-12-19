// Novena de Aguinaldos: funciona sin internet.
// Al cambiar cualquier archivo, sube el número de VERSION aquí, en index.html (VERSION_APP) y en version.txt.
// Así quien tenga la app abierta se actualiza sola al pasar a otra pantalla.
const VERSION = 'novena-v18';   // igual que VERSION_APP en index.html y que version.txt
const ARCHIVOS = ["./", "index.html", "data.js", "videos.js", "lecturas.js", "breves.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "img/angel.png", "img/bertilda.jpg", "img/camello.png", "img/cometa.png", "img/estrella.png", "img/jose.png", "img/larrea.jpg", "img/maria.png", "img/novena1784.jpg", "img/ovejas.png", "img/pastor.png", "img/pesebre.png", "img/portada.jpg", "img/rey-blanco.png", "img/rey-morado.png", "img/rey-rojo.png"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Tipografías de Google: primero la copia guardada.
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)); return res;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  // Archivos propios: primero internet (así llegan los cambios), y sin conexión la copia guardada.
  // cache: 'no-cache' evita la copia de hasta 10 min del navegador (pregunta al servidor; si no cambió, responde rápido).
  e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
    const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)); return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
