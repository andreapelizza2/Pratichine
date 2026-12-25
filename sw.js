// Rete prima, copia locale se manca la connessione. Non tocca mai le richieste a Google.
const CACHE = 'pratichine-33';
const FILES = ['./', 'style.css', 'tema.js', 'config.js', 'schema.js', 'store.js', 'ponte.js', 'foglio.js', 'accesso.js', 'blocco.js', 'turni.js', 'comuni.js', 'sedi.js', 'mappa.js', 'giro.js', 'indirizzo.js', 'contatti.js', 'ditte.js', 'regola.js', 'riepilogo.js', 'qrcode/qrcode.js', 'jspdf/jspdf.umd.min.js', 'leaflet/leaflet.js', 'leaflet/leaflet.css', 'app.js', 'manifest.webmanifest',
  'icons/logo.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/Barlow-Regular.ttf', 'fonts/Barlow-SemiBold.ttf', 'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-500-normal.woff2',
  'fonts/barlow-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('pratichine-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Chiede sempre se c'è una versione nuova: GitHub Pages farebbe tenere i file per 10 minuti, anche mescolati tra versioni.
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ||
    (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
