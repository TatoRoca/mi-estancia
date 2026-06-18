/* ============================================================================
   Service Worker — Mi Estancia (Ganadería Inteligente)
   Hace que la app abra SIN INTERNET:
   - El "armazón" (pantalla, estilos, lógica) se guarda y se sirve desde el celular.
   - Los datos (datos.json) se buscan en la red cuando hay señal; si no hay,
     se usan los últimos datos guardados.
   Una solución Noxis AI.
   ============================================================================ */
const VERSION = 'mi-estancia-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg'
];

/* instalar: guardar el armazón */
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});

/* activar: limpiar versiones viejas */
self.addEventListener('activate', e=>{
  e.waitUntil(
    caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==VERSION).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

/* responder pedidos */
self.addEventListener('fetch', e=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);

  // datos.json → primero la red (datos frescos); si no hay señal, lo último guardado
  if(url.pathname.endsWith('datos.json')){
    e.respondWith(
      fetch(req).then(res=>{
        const copy = res.clone();
        caches.open(VERSION).then(c=>c.put('./datos.json', copy));
        return res;
      }).catch(()=> caches.match('./datos.json'))
    );
    return;
  }

  // todo lo demás (armazón) → primero lo guardado (abre al instante, sin internet)
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res=>{
      if(res && res.status===200 && url.origin===location.origin){
        const copy=res.clone(); caches.open(VERSION).then(c=>c.put(req, copy));
      }
      return res;
    }).catch(()=> caches.match('./index.html')))
  );
});
