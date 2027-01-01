/* Guarda la app completa para usarla sin internet. VERSION cambia con el contenido: la escribe pruebas/version.js */
const VERSION = '7cb06e4b5205';
const ARCHIVOS = ['./', 'index.html', 'app.css', 'instalar.js', 'almacen.js', 'calc.js', 'formas.js', 'hoja.js', 'app.js', 'mona-sans.woff2', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];
const CAJA = 'mis-finanzas-' + VERSION;
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('mis-finanzas-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CAJA).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? (await c.match('index.html')) || fetch(e.request) : fetch(e.request))));
});
