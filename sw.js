const CACHE='maggie-cache';
const ASSETS=['./','./index.html','./sw.js'];

self.addEventListener('install',e=>{
  // guardo lo nuevo y tomo el control ya, sin esperar
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).catch(()=>{}).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(
    caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))) // limpio versiones viejas
      .then(()=>self.clients.claim())
  );
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  // la PÁGINA: siempre intento la red primero (con internet, recargar = lo último)
  if(e.request.mode==='navigate'){
    e.respondWith(
      fetch(e.request).then(res=>{const c=res.clone(); caches.open(CACHE).then(ca=>ca.put(e.request,c)); return res;})
        .catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html')))
    );
    return;
  }
  // el resto: muestro caché y refresco por detrás (stale-while-revalidate)
  e.respondWith(
    caches.match(e.request).then(hit=>{
      const net=fetch(e.request).then(res=>{
        if(res&&res.ok){const c=res.clone(); caches.open(CACHE).then(ca=>ca.put(e.request,c));}
        return res;
      }).catch(()=>hit);
      return hit||net;
    })
  );
});