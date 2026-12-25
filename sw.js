'use strict';
// Change this cache name on each publication of the app/bank.
const CACHE='cg-v1-1-bank3000-r1';
const PREFIX='cg-v1-';
const FILES=['./','index.html','app.js','questions.json','accueil.webp','icon-192.png','icon-512.png','manifest.webmanifest'];
const scope=self.registration.scope;
const url=path=>new URL(path,scope).href;
const appURLs=new Set(FILES.map(url));

self.addEventListener('install',event=>{
  // A new release is not activated until every required file is cached.
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(FILES.map(path=>new Request(url(path),{cache:'reload'})));
    // A successful HTTP response alone is not enough: reject an incomplete bank
    // (for example during an upload) and retain the prior active worker.
    const response=await cache.match(url('questions.json'));
    const bank=await response.json();
    if(!Array.isArray(bank)||bank.length!==3000||new Set(bank.map(q=>q.id)).size!==3000){
      throw new Error('Banque V1.1 incomplète');
    }
    await self.skipWaiting();
  })().catch(async error=>{
    await caches.delete(CACHE);
    throw error;
  }));
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!event.request.url.startsWith(scope))return;
  const requestURL=new URL(event.request.url);
  // Keep the installed version coherent, including when offline. An updated
  // service worker downloads a fresh cache rather than mixing release assets.
  if(event.request.mode==='navigate'){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      return (await cache.match(url('index.html')))||fetch(event.request);
    })());
  }else if(appURLs.has(requestURL.href)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      return (await cache.match(event.request))||fetch(event.request);
    })());
  }
});
