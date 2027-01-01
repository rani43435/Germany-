/* ---------- the Listen player (engine only, no DOM) ----------
   The whole playlist is ONE mp3 in ONE audio element, because a locked iPhone stops timers and src changes.
   What is playing is always worked out from currentTime and the timeline. */
const Listen=(()=>{
  const MAX=60,BYTES=64000/8; // 64 kbit/s, so 8000 bytes are one second
  const SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  const letters=s=>(s.match(/\p{L}/gu)||[]).length;

  /* pure: the flat list of parts, item after item; count = how often the clip repeats (silence comes in half seconds) */
  function plan(items,{how='learn',pause=1}={}){
    return items.flatMap(item=>{
      const part=(kind,count=1)=>({kind,item,count}),sil=s=>part('sil',Math.max(1,Math.round(s*pause*2)));
      if(how==='test')return[part('en'),sil(3+.06*letters(item.de)),part('chime'),part('de'),sil(1),part('de'),sil(2)];
      if(how==='german')return[part('de'),sil(1.5),part('de'),sil(2)];
      return[part('de'),sil(1.5),part('en'),sil(1),part('de'),sil(2)]})}

  /* pure: getBytes(kind,item) gives the clip; 'sil' is half a second */
  function build(parts,getBytes){
    const chunks=parts.map(p=>getBytes(p.kind,p.item));
    const bytes=new Uint8Array(parts.reduce((n,p,i)=>n+chunks[i].length*p.count,0)),timeline=[];
    let at=0,cur=null;
    parts.forEach((p,i)=>{const start=at/BYTES;
      for(let n=0;n<p.count;n++){bytes.set(chunks[i],at);at+=chunks[i].length}
      if(cur?.item!==p.item)timeline.push(cur={item:p.item,start,end:start,parts:[]});
      cur.end=at/BYTES;cur.parts.push({kind:p.kind,start,end:cur.end})});
    return{bytes,timeline,duration:at/BYTES}}

  let a=null,url='',ready=false,job=0,speed=1,timeline=[],duration=0,items=[],opts={how:'learn',pause:1,shuffle:false,repeat:true};
  let from=0,last=0; // played without a gap from `from` up to `last`
  let saved=0,dirty=false,mouth=false,shown='';
  let lastWall=0,accounting=false; // wall clock, so locked-phone time and loop wraps still count
  const subs=new Set();

  /* ---------- where are we ---------- */
  const time=()=>ready?Math.min(a.currentTime,duration):0;
  const playing=()=>ready&&!a.paused&&!a.ended;
  function where(){
    if(!ready)return{index:-1,item:null,part:null,revealed:false};
    const t=time();let index=timeline.findIndex(e=>t<e.end);if(index<0)index=timeline.length-1;
    const e=timeline[index],part=e.parts.find(p=>t<p.end)||e.parts.at(-1);
    return{index,item:e.item,part:part.kind,revealed:opts.how!=='test'||t>=e.parts.find(p=>p.kind==='de').start}}
  const state=()=>({ready,playing:playing(),...where(),time:time(),duration,speed,items,opts});

  /* ---------- listening credit ---------- */
  /* Credit is worked out from wall-clock time spent playing, not from
     timeupdate: a locked phone may not run timers for a long while, and the
     playlist may loop several times. Item ends crossed in that span count,
     including wraps; a seek never counts as listening. Distinct items are
     remembered in P.heard.seen, so a reload cannot count them twice. */
  function credit(now=time()){
    if(!ready||!accounting||!lastWall)return;
    const wallNow=performance.now();let wall=(wallNow-lastWall)/1000;
    if(!opts.repeat)wall=Math.min(wall,Math.max(0,(duration-last)/speed)+1);
    lastWall=wallNow;
    if(wall<=0||wall>=21600){last=now;return}
    addHeard(wall);dirty=true;
    if(!Array.isArray(P.heard.seen))P.heard.seen=[];
    const start=last,end=start+wall*speed;
    for(const e of timeline){
      const endAt=e.end-.05;
      const firstK=Math.floor((start-endAt)/duration)+1,lastK=Math.floor((end-endAt)/duration);
      for(let k=firstK;k<=lastK;k++){
        if(k===0&&e.start<from-.1)continue; // seeked into the middle: not heard from its start
        if(!P.heard.seen.includes(e.item.de)){P.heard.seen.push(e.item.de);P.heard.ids++}}}
    last=now;
    const more=Math.min(12,Math.floor(P.heard.ids/5))-P.heard.xp;
    if(more>0){P.heard.xp+=more;earn(more)}
    if(Date.now()-saved>=15000)store()}
  function store(){if(!dirty)return;dirty=false;saved=Date.now();save()}

  /* ---------- lock screen ---------- */
  const session=f=>{try{if(navigator.mediaSession)f(navigator.mediaSession)}catch(e){}};
  const position=()=>session(m=>{if(ready)m.setPositionState({duration,playbackRate:speed,position:time()})});
  function lockScreen(){
    session(m=>{m.playbackState=!ready?'none':playing()?'playing':'paused'});
    const{index,item,revealed}=where(),key=ready?job+'|'+index+'|'+revealed:'';
    if(key===shown)return;shown=key;
    session(m=>{m.metadata=item?new MediaMetadata({title:revealed?item.de:item.en,artist:revealed?item.en:'Say it in German',album:'Harley Deutsch',artwork:[{src:'harley-icon.png',type:'image/png'}]}):null});
    position()}
  function handlers(){
    const on=(k,f)=>session(m=>m.setActionHandler(k,f));
    on('play',play);on('pause',pause);on('previoustrack',prev);on('nexttrack',next);on('seekto',d=>seek(d.seekTime))}

  function update(){
    const p=where().part,v=playing()&&(p==='de'||p==='en');
    if(v!==mouth){mouth=v;H().talk(v)}
    lockScreen();
    const s=state();for(const f of subs)try{f(s)}catch(e){console.error(e)}}

  function element(){
    if(a)return;
    a=new Audio();a.preload='auto';a.preservesPitch=a.webkitPreservesPitch=true;
    a.addEventListener('timeupdate',()=>{if(!ready)return;if(playing())credit();update()});
    a.addEventListener('play',()=>{if(ready){accounting=true;last=time();lastWall=performance.now();position();update()}});
    a.addEventListener('pause',()=>{if(ready){credit();accounting=false;store();position();update()}});
    a.addEventListener('ended',()=>{if(ready&&a.ended){credit(duration);accounting=false;store();update()}});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){credit();store()}else update()});
    a.addEventListener('error',()=>{if(ready)update()});
    addEventListener('pagehide',()=>{if(playing())credit();store()});
    handlers()}

  /* ---------- controls ---------- */
  function halt(){if(playing())credit();accounting=false;store();ready=false;a?.pause()}
  async function load(list,o={}){
    const me=++job;halt();element();
    a.src=SILENT;a.play().catch(()=>{}); // still inside the tap, so the phone lets this element play later
    opts={how:'learn',pause:1,shuffle:false,repeat:true,...o};timeline=[];duration=0;
    let l=[...new Set(list)];if(opts.shuffle)l=shuf(l);l=l.slice(0,MAX);
    items=l;update();
    const langs=opts.how==='german'?['de']:['de','en'],units=[...new Set(l.map(x=>x.u))],clips={};
    const[extra]=await Promise.all([rawExtra(),...units.flatMap(u=>langs.map(async k=>{clips[k+u]=await rawClips(k,u)}))]);
    if(me!==job)return false;
    const bytesOf=(k,x)=>k==='sil'?extra.silence_half_second:k==='chime'?extra.chime:clips[k+x.u]?.[ALL.indexOf(x)%21];
    items=extra?l.filter(x=>langs.every(k=>bytesOf(k,x))):[]; // a unit that did not load is left out
    if(!items.length){update();return false}
    const t=build(plan(items,opts),bytesOf);
    if(url)URL.revokeObjectURL(url);
    url=URL.createObjectURL(new Blob([t.bytes],{type:'audio/mpeg'}));
    a.src=url;a.loop=!!opts.repeat;a.defaultPlaybackRate=a.playbackRate=speed;
    timeline=t.timeline;duration=t.duration;from=last=0;lastWall=0;accounting=false;ready=true;update();return true}
  async function play(){if(!ready)return false;if(a.ended)seek(0);hush();
    try{await a.play();return true}catch(e){update();return false}}
  function pause(){if(ready)a.pause()}
  function toggle(){return playing()?pause():play()}
  function seek(t){if(!ready||!Number.isFinite(t))return;if(playing())credit();
    a.currentTime=from=last=Math.max(0,Math.min(t,duration-.05));lastWall=performance.now();position();update()}
  function jump(i){const e=timeline[i];if(e)seek(e.start+(i?.03:0))} // a hair inside, so rounding never lands in the item before
  function next(){const i=where().index+1;jump(i<timeline.length?i:opts.repeat?0:-1)}
  function prev(){const i=where().index;if(i<0)return;
    if(time()-timeline[i].start>2)jump(i);else jump(i?i-1:opts.repeat?timeline.length-1:0)}
  function again(){jump(where().index)}
  function setSpeed(x){x=Number(x);if(!(x>=.5&&x<=2))return;if(playing())credit();
    speed=x;if(a)a.defaultPlaybackRate=a.playbackRate=x;position();update()}
  function stop(){job++;halt();timeline=[];duration=0;items=[];
    if(a){a.removeAttribute('src');a.load()}
    if(url){URL.revokeObjectURL(url);url=''}update()}
  function on(f){subs.add(f);return()=>subs.delete(f)}

  return{plan,build,load,play,pause,toggle,next,prev,again,jump,seek,setSpeed,stop,on,get state(){return state()}};
})();
