/* Service worker de la app de entreno: permite abrirla sin conexión.
   - Páginas y archivos propios: primero la red (para recibir siempre la última versión);
     si no hay conexión, la copia guardada.
   - Fuentes de Google: se sirven de la caché y se actualizan en segundo plano.
   Los datos del usuario NO pasan por aquí: siguen en localStorage. */
const CACHE = 'entreno-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'entreno-fonts').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* red con límite de tiempo: en un gimnasio con poca cobertura no esperamos eternamente */
function networkFirst(req){
  return new Promise(resolve => {
    let done = false;
    const fallback = () => caches.match(req, {ignoreSearch: true})
      .then(r => r || caches.match('./index.html'))
      .then(r => { if(!done){ done = true; resolve(r || Response.error()); } });
    const timer = setTimeout(fallback, 4000);
    fetch(req).then(res => {
      clearTimeout(timer);
      if(res && res.ok){
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      if(!done){ done = true; resolve(res); }
    }).catch(() => { clearTimeout(timer); fallback(); });
  });
}

function staleWhileRevalidate(req){
  return caches.open('entreno-fonts').then(c => c.match(req).then(hit => {
    const net = fetch(req).then(res => { if(res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
}

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin === self.location.origin){ ev.respondWith(networkFirst(req)); return; }
  if(url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'){ ev.respondWith(staleWhileRevalidate(req)); }
});
