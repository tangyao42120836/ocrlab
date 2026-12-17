const prefix=new URL('./vendor/',self.location).href;
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(prefix))return;
 e.respondWith((async()=>{
  let cache;
  try {cache=await caches.open('ocr-lab-v02-vendor-1:'+self.registration.scope);const hit=await cache.match(e.request);if(hit)return hit}catch{}
  const response=await fetch(e.request);
  if(cache&&response.ok){try{await cache.put(e.request,response.clone())}catch{}}
  return response;
 })());
});
