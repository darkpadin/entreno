/* Service worker: la app se abre sin conexión.
   - Imágenes: siempre de la copia guardada (no cambian).
   - Resto: primero la red para recibir la última versión; si tarda o no hay, la copia.
   Los datos del usuario no pasan por aquí: siguen en localStorage. */
const CACHE = 'entreno-v10';
const CORE = ['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
const IMGS = ['./img/alt-asistidas.webp','./img/alt-cadera-polea.webp','./img/alt-cruce.webp','./img/alt-crunch.webp','./img/alt-curl.webp','./img/alt-femoral-tumbado.webp','./img/alt-gemelo-prensa.webp','./img/alt-hip-barra.webp','./img/alt-hombros-mancuernas.webp','./img/alt-jalon.webp','./img/alt-laterales.webp','./img/alt-multipower.webp','./img/alt-pajaros.webp','./img/alt-press-plano.webp','./img/alt-remo.webp','./img/alt-triceps-mancuerna.webp','./img/alt-zancada.webp','./img/bulgara.webp','./img/bulgara-a.webp','./img/bulgara-b.webp','./img/cal-bici.webp','./img/cal-brazos.webp','./img/cal-gato.webp','./img/cal-goma.webp','./img/cal-pierna.webp','./img/cal-puente.webp','./img/cal-sentadilla.webp','./img/crunch.webp','./img/crunch-a.webp','./img/crunch-b.webp','./img/curl-femoral.webp','./img/curl-femoral-a.webp','./img/curl-femoral-b.webp','./img/curl-polea.webp','./img/curl-polea-a.webp','./img/curl-polea-b.webp','./img/curl-predicador.webp','./img/curl-predicador-a.webp','./img/curl-predicador-b.webp','./img/dominadas.webp','./img/dominadas-a.webp','./img/dominadas-b.webp','./img/extension-cadera.webp','./img/extension-cadera-a.webp','./img/extension-cadera-b.webp','./img/extension-cuadriceps.webp','./img/extension-cuadriceps-a.webp','./img/extension-cuadriceps-b.webp','./img/gemelos-pie.webp','./img/gemelos-sentado.webp','./img/hack.webp','./img/hip-thrust.webp','./img/hip-thrust-a.webp','./img/hip-thrust-b.webp','./img/laterales.webp','./img/pajaros.webp','./img/pec-deck.webp','./img/pec-deck-a.webp','./img/pec-deck-b.webp','./img/prensa.webp','./img/press-hombros.webp','./img/press-hombros-a.webp','./img/press-hombros-b.webp','./img/press-horizontal.webp','./img/press-horizontal-a.webp','./img/press-horizontal-b.webp','./img/press-inclinado.webp','./img/press-inclinado-mancuernas.webp','./img/press-inclinado-mancuernas-a.webp','./img/press-inclinado-mancuernas-b.webp','./img/remo.webp','./img/remo-a.webp','./img/remo-alto.webp','./img/remo-b.webp','./img/triceps-cabeza.webp','./img/triceps-cabeza-a.webp','./img/triceps-cabeza-b.webp','./img/triceps-polea.webp','./img/triceps-polea-a.webp','./img/triceps-polea-b.webp'];

/* sin pasar por la caché del navegador; si falla una imagen, la app se instala igual y la pide al usarla */
const nuevo = u => new Request(u, {cache:'reload'});
self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(nuevo)).then(() => Promise.allSettled(IMGS.map(u => c.add(nuevo(u)))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('entreno-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function networkFirst(req){
  return new Promise(resolve => {
    let done = false;
    const end = r => { if(!done){ done = true; resolve(r); } };
    const saved = () => caches.match(req, {ignoreSearch:true}).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : null)).then(r => r || null);
    const timer = setTimeout(() => saved().then(r => { if(r) end(r); }), 2500);
    fetch(req).then(res => {
      clearTimeout(timer);
      if(res && res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      if(res && res.status >= 500) return saved().then(r => end(r || res));
      end(res);
    }).catch(() => { clearTimeout(timer); saved().then(r => end(r || Response.error())); });
  });
}
self.addEventListener('fetch', ev => {
  const req = ev.request;
  if(req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if(new URL(req.url).pathname.includes('/img/')){
    ev.respondWith(caches.match(req, {ignoreSearch:true}).then(r => r || fetch(req).then(res => { if(res.ok){ const c2 = res.clone(); caches.open(CACHE).then(c => c.put(req, c2)); } return res; })));
    return;
  }
  ev.respondWith(networkFirst(req));
});
