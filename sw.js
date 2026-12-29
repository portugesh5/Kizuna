// Hors ligne complet : tout est mis en cache à l'installation. Réseau d'abord, cache en secours.
// À chaque modification : incrémenter CACHE. Préfixe obligatoire (adresse github.io partagée avec les autres applis).
const CACHE='kizuna-v2',FILES=['./','index.html','app.css','app.js','calc.js','stock.js','bambu.js','retour.js','manifest.webmanifest','img/logo.webp','img/oni.webp','img/stock.webp','img/objets.webp','img/imprimer.webp','img/reglages.webp','img/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('kizuna-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(u.origin!==location.origin&&!u.hostname.startsWith('fonts.'))return;
  e.respondWith(fetch(r).then(x=>{if(x.ok){const c=x.clone();e.waitUntil(caches.open(CACHE).then(k=>k.put(r,c)))}return x}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))))});
