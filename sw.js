/* Harley Deutsch offline worker, for the train.
   Page files: network first with a 3 second timeout, then cache, so updates
   arrive. Voice, model, icons and CDN files: cache first. Bump VERSION to
   clear old caches. Registered only on github.io or localhost (see app.js),
   never inside the sandboxed claude.ai iframe. */
const VERSION='harley-deutsch-v3-1';
const APP_FILES=['./','index.html','app.css','course.js','store.js','audio.js','listen.js',
  'app.js','harley.js','harley.glb','harley-icon.png','apple-touch-icon.png','thumb.jpg',
  ...Array.from({length:10},(_,i)=>'voice/unit-'+i+'.json'),
  ...Array.from({length:10},(_,i)=>'voice/en-'+i+'.json'),'voice/extra.json'];
const PAGE_FILES=/\.(?:html|css|js)$/;
const CDN_HOSTS=['fonts.googleapis.com','fonts.gstatic.com','cdn.jsdelivr.net'];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(VERSION)
    .then(cache=>Promise.allSettled(APP_FILES.map(f=>cache.add(f))))
    .then(()=>self.skipWaiting()))});

self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(k=>k!==VERSION).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()))});

function networkFirst(request){
  return new Promise(resolve=>{
    let settled=false;
    const fallback=()=>{if(settled)return;settled=true;
      caches.match(request,{ignoreSearch:true}).then(hit=>resolve(hit||fetch(request)))};
    const timer=setTimeout(fallback,3000);
    fetch(request).then(response=>{
      if(settled)return;settled=true;clearTimeout(timer);
      const copy=response.clone();
      caches.open(VERSION).then(cache=>cache.put(request,copy)).catch(()=>{});
      resolve(response);
    }).catch(()=>{clearTimeout(timer);fallback()});
  })}

function cacheFirst(request){
  return caches.match(request,{ignoreSearch:true}).then(hit=>{
    if(hit)return hit;
    return fetch(request).then(response=>{
      if(response.ok||response.type==='opaque'){
        const copy=response.clone();
        caches.open(VERSION).then(cache=>cache.put(request,copy)).catch(()=>{})}
      return response});
  })}

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin===self.location.origin){
    if(request.mode==='navigate'||PAGE_FILES.test(url.pathname))
      event.respondWith(networkFirst(request));
    else event.respondWith(cacheFirst(request));
  }else if(CDN_HOSTS.includes(url.hostname)){
    event.respondWith(cacheFirst(request));
  }
});
