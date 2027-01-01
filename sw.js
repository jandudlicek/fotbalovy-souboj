// Public game assets only. Prefer current files when connected.
const cacheName='fotbalovy-souboj-21';
const assets=['./','./app.webmanifest?v=11','./style.css?v=21','./prostredi.js?v=21','./hra.js?v=21',
 './turnaj.css?v=21','./turnaj.js','./pohar.js?v=21','./portrety.js','./barlow.ttf',
 './legendy-a.webp','./legendy-b.webp','./stadion.webp','./mice.webp',
 './areny.webp','./led.webp','./bahno.webp','./pisek.webp','./mesic.webp',
 './guma.webp','./voda.webp','./planety.webp','./more.png',
 './icon-180.png','./icon-192.png','./icon-512.png'];
const urls=new Set(assets.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 try{await (await caches.open(cacheName)).addAll(assets)}catch{console.warn('Hra je dostupná jen online.')}
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(Promise.all([self.clients.claim(),caches.delete('fotbalovy-souboj-20'),caches.delete('fotbalovy-souboj-19'),caches.delete('fotbalovy-souboj-18'),caches.delete('fotbalovy-souboj-17'),caches.delete('fotbalovy-souboj-16'),caches.delete('fotbalovy-souboj-15'),caches.delete('fotbalovy-souboj-14')])));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!urls.has(req.url))return;
 event.respondWith(fetch(req).catch(async()=>{
  const saved=await caches.match(req,{cacheName});
  return saved||Response.error();
 }));
});
