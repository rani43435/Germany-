/* Offline support. BUMP NOTE: VERSION must change when voice or model files (or icons) change, because those are
   served cache first. Page files update by themselves; add new ones to PAGES. */
const VERSION='1';
const PREFIX='harley-v3-',CACHE=PREFIX+VERSION; // other sites on the same github.io address keep their own caches
const PAGES=['./','index.html','app.css','course.js','dialogue-data.js','store.js','audio.js','dialogues.js','listen.js','listen-ui.js','app.js','harley.js','objects.js'];
const VOICE=['extra','dialogues',...Array.from({length:10},(_,i)=>'unit-'+i),...Array.from({length:10},(_,i)=>'en-'+i)].map(n=>`voice/${n}.json`);
const MODEL=['harley.glb','chapters.glb'],ICONS=['apple-touch-icon.png','harley-icon.png',...['hello','coffee','table','euro','bag','train','lost','snail','home','uni'].map(n=>`pic/${n}.webp`)];
const FONTS=['fonts.googleapis.com','fonts.gstatic.com'],CDN=['cdn.jsdelivr.net',...FONTS];
const WAIT=3000;

const full=p=>new URL(p,self.registration.scope).href;
const pages=new Set(PAGES.map(full)),fixed=new Set([...VOICE,...MODEL,...ICONS].map(full)),files=[...pages,...fixed];
const isCdn=u=>CDN.includes(new URL(u).hostname);
const good=(r,u)=>r.ok||(r.type==='opaque'&&FONTS.includes(new URL(u).hostname));
const cached=async u=>(await caches.open(CACHE)).match(u,{ignoreVary:true});
/* a full disk must not break the page, so a failed write is ignored */
async function store(u,r){if(good(r,u))try{await(await caches.open(CACHE)).put(u,r)}catch{}}
/* CDN files are asked for with CORS, so a failed answer can be told from a good one */
const load=u=>fetch(u,isCdn(u)?{mode:'cors',credentials:'omit'}:{cache:'no-cache'});

/* save what is missing, one by one: a failure only loses that file, and the next question from the page tries it again */
let filling=null;
const fill=urls=>filling??=(async()=>{for(const u of urls)try{if(!await cached(u))await store(u,await load(u))}catch{}})().finally(()=>{filling=null});

self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(fill(files))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);
  await self.clients.claim()})()));

/* the page sends the CDN files it has loaded: on the first visit they came before this worker did */
self.addEventListener('message',e=>{const port=e.ports[0];if(e.data?.ask!=='state'||!port)return;
  e.waitUntil((async()=>{const all=[...new Set([...files,...(e.data.cdn||[]).filter(isCdn)])];
    const have=new Set((await(await caches.open(CACHE)).keys()).map(r=>r.url)),done=all.filter(u=>have.has(u)).length;
    port.postMessage({done,total:all.length});if(done<all.length)await fill(all)})())});

async function cacheFirst(e,u){const hit=await cached(u);if(hit)return hit;
  const r=await load(u);e.waitUntil(store(u,r.clone()));return r}
function networkFirst(e,u){
  const net=fetch(e.request,{cache:'no-cache'}).then(r=>{e.waitUntil(store(u,r.clone()));return r});
  e.waitUntil(net.catch(()=>{})); // a slow answer still updates the cache
  const late=new Promise(ok=>setTimeout(ok,WAIT)).then(()=>cached(u)).then(hit=>hit||net);
  return Promise.race([net.then(async r=>r.ok?r:await cached(u)||r,async err=>{const hit=await cached(u);if(hit)return hit;throw err}),late])}

self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);if(isCdn(url.href))return e.respondWith(cacheFirst(e,url.href));
  const u=url.origin+url.pathname;
  if(pages.has(u))e.respondWith(networkFirst(e,u));else if(fixed.has(u))e.respondWith(cacheFirst(e,u))});
