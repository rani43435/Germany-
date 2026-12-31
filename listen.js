/* ---------- Listen: the train player ---------- */
/* The whole playlist is built as ONE mp3 Blob and played in ONE <audio>
   element. iOS stops timers and src-switching when the phone is locked, but
   a single file keeps playing. Clips are CBR with raw frames, so joining is
   byte concatenation; the timeline comes from byte lengths alone.
   Decisions where the spec was open: playlists cap at 60 items, due and
   shaky items first so a long course still fits the cap; pause bases are
   0.6s between voices, 1s between items, and in Test me the thinking pause
   is at least 2.2s (longer for longer phrases), all scaled by the pause
   setting. */
const PL={audio:null,items:[],timeline:[],source:'learned',custom:null,customLabel:'',
  mode:'learn',pause:'normal',shuffle:false,repeat:true,speed:1,idx:-1,revealed:true,
  url:'',started:false,building:0,lastT:0,lastWall:0,accounting:false,lastSave:0,queueKey:''};
const PAUSE_MULT={short:.7,normal:1,long:1.6};
const fmtT=s=>{s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function listenSources(){const kn=known(),due=dueItems(),weak=Object.keys(P.weak).map(k=>BY[k]).filter(Boolean),out=[];
  if(PL.custom)out.push({id:'custom',label:PL.customLabel||'Your list',sub:PL.custom.length+' items',items:PL.custom});
  if(!kn.size)out.push({id:'preview',label:'Preview: first lesson',sub:'Unit 1, lesson 1',items:slice(0,0)});
  out.push({id:'learned',label:"Everything I've learned",sub:kn.size?kn.size+' items':'Finish a lesson first',items:[...kn],off:!kn.size});
  out.push({id:'due',label:'Due today',sub:due.length?due.length+' due':'All caught up',items:due,off:!due.length});
  out.push({id:'weak',label:'The ones I miss',sub:weak.length?weak.length+' waiting':'Nothing here',items:weak,off:!weak.length});
  U.forEach((u,i)=>{const items=unitKnown(i);if(items.length)out.push({id:'unit-'+i,label:u.t,sub:items.length+' learned',items})});
  return out}
function capItems(items){const seen=new Set(),uniq=items.filter(x=>x&&!seen.has(x.de)&&seen.add(x.de));
  if(uniq.length<=60)return uniq;
  const rank=x=>{const m=P.mem[x.de];return[(m&&m.d<=day())?0:1,P.weak[x.de]?0:1,m?m.s:1,ALL.indexOf(x)]};
  return [...uniq].sort((a,b)=>{const ra=rank(a),rb=rank(b);for(let i=0;i<4;i++)if(ra[i]!==rb[i])return ra[i]-rb[i];return 0}).slice(0,60)}
function silence(sec,pattern){const frame=209,n=Math.max(frame,Math.round(sec*8000/frame)*frame),out=new Uint8Array(n);
  for(let i=0;i<n;i+=pattern.length)out.set(pattern.subarray(0,Math.min(pattern.length,n-i)),i);return out}
async function buildPlaylist(opts={}){const token=++PL.building,sources=listenSources();
  let src=sources.find(s=>s.id===PL.source);
  if(!src||!src.items.length)src=sources.find(s=>s.items.length);
  if(!src){plMsg('Nothing to listen to yet. Finish a lesson first.');return}
  PL.source=src.id;let items=capItems(src.items);if(PL.shuffle)items=shuf(items);
  const keepDe=opts.keepItem&&PL.timeline[PL.idx]?PL.timeline[PL.idx].item.de:null;
  plMsg('Building your playlist…');
  const units=[...new Set(items.map(x=>x.u))];
  const[extra,deFiles,enFiles]=await Promise.all([loadExtra(),
    Promise.all(units.map(u=>loadVoice(u,'de'))),
    PL.mode==='german'?Promise.resolve(units.map(()=>null)):Promise.all(units.map(u=>loadVoice(u,'en')))]);
  if(token!==PL.building)return;
  if(!extra||deFiles.some(f=>!f)||(PL.mode!=='german'&&enFiles.some(f=>!f))){
    plMsg('The voice clips could not load. Check the connection and try again.');return}
  const deOf=x=>deFiles[units.indexOf(x.u)][itemIndex(x)],enOf=x=>enFiles[units.indexOf(x.u)][itemIndex(x)];
  const mult=PAUSE_MULT[PL.pause],parts=[],timeline=[];let at=0;
  const add=(bytes,item,role)=>{const start=at;at+=clipDur(bytes);parts.push(bytes);
    return{kind:role,start,end:at}};
  for(const item of items){const entry={item,start:at,parts:[]},de=deOf(item);
    if(PL.mode==='learn'){entry.parts.push(add(de,item,'de'),add(silence(.6*mult,extra.silence),item,'pause'),
      add(enOf(item),item,'en'),add(silence(.6*mult,extra.silence),item,'pause'),add(de,item,'de2'))}
    else if(PL.mode==='test'){const think=Math.max(2.2,clipDur(de)*1.25)*mult;
      entry.parts.push(add(enOf(item),item,'en'),add(silence(think,extra.silence),item,'think'),
        add(extra.chime,item,'chime'),add(de,item,'de'),add(silence(.5*mult,extra.silence),item,'pause'),add(de,item,'de2'))}
    else entry.parts.push(add(de,item,'de'),add(silence(.6*mult,extra.silence),item,'pause'),add(de,item,'de2'));
    entry.parts.push(add(silence(1*mult,extra.silence),item,'gap'));entry.end=at;timeline.push(entry)}
  const url=URL.createObjectURL(new Blob(parts,{type:'audio/mpeg'}));
  const a=PL.audio,wasPlaying=opts.autoplay;
  if(PL.url)URL.revokeObjectURL(PL.url);
  PL.url=url;PL.items=items;PL.timeline=timeline;PL.idx=-1;PL.queueKey='';
  a.src=url;a.loop=PL.repeat;a.playbackRate=PL.speed;a.preservesPitch=true;
  if('webkitPreservesPitch' in a)a.webkitPreservesPitch=true;
  PL.lastT=0;PL.lastWall=0;PL.accounting=false;
  const keepIdx=keepDe?items.findIndex(x=>x.de===keepDe):-1;
  const seekTo=keepIdx>0?timeline[keepIdx].start+.01:0;
  const applySeek=()=>{try{a.currentTime=seekTo}catch(e){}PL.lastT=seekTo;plUpdate(true)};
  if(a.readyState>=1)applySeek();else a.addEventListener('loadedmetadata',applySeek,{once:true});
  plMsg('');renderListen();updateMini();
  if(wasPlaying)plPlay()}
function plMsg(t){const el=$('plMsg');if(el){el.textContent=t;el.hidden=!t}}
function plPlay(){hush();PL.started=true;PL.audio.play().catch(()=>plMsg('Tap play to start.'));updateMini()}
function pauseListen(){if(PL.audio&&!PL.audio.paused){plAccount();PL.audio.pause()}updateMini()}
function plSeek(t){const a=PL.audio;if(!PL.timeline.length)return;
  a.currentTime=Math.max(0,Math.min(t,(a.duration||PL.timeline.at(-1).end)-.05));
  PL.lastT=a.currentTime;PL.lastWall=performance.now();plUpdate(true)}
function plJump(i,play=true){if(!PL.timeline[i])return;plSeek(PL.timeline[i].start+.01);if(play)plPlay()}
function plStep(dir){const a=PL.audio,e=PL.timeline[PL.idx];if(!e)return;
  if(dir<0&&a.currentTime-e.start>3)return plJump(PL.idx);
  const n=PL.idx+dir;
  if(n<0)return plJump(PL.repeat?PL.timeline.length-1:0);
  if(n>=PL.timeline.length)return PL.repeat?plJump(0):(plSeek(a.duration||e.end),pauseListen());
  plJump(n)}
/* credit for time actually heard, including while the phone was locked:
   wall-clock elapsed while playing, item ends crossed in that span
   (counting loop wraps), never counting a seek as listening. */
function plAccount(){const a=PL.audio;if(!a||!PL.timeline.length)return;
  const now=performance.now();
  if(PL.accounting&&PL.lastWall){let wall=(now-PL.lastWall)/1000;const dur=a.duration||PL.timeline.at(-1).end;
    if(!PL.repeat)wall=Math.min(wall,Math.max(0,(dur-PL.lastT)/PL.speed)+1);
    if(wall>0&&wall<21600){heardSeconds(wall);
      const from=PL.lastT,to=from+wall*PL.speed;let gained=0;
      for(const e of PL.timeline){const crossed=Math.floor((to-e.end)/dur)-Math.floor((from-e.end)/dur);
        if(crossed>0)gained+=heardItem(e.item.de)}
      if(gained)$('bXp').textContent=P.xp;
      if(gained||now-PL.lastSave>10000){save();PL.lastSave=now}}}
  PL.lastT=a.currentTime;PL.lastWall=now}
function plEntryAt(t){const tl=PL.timeline;if(!tl.length)return-1;
  let lo=0,hi=tl.length-1;while(lo<=hi){const mid=(lo+hi)>>1;
    if(t<tl[mid].start)hi=mid-1;else if(t>=tl[mid].end)lo=mid+1;else return mid}
  return t>=tl.at(-1).end?tl.length-1:0}
const PART_LABEL={de:'German',de2:'German again',en:'English',think:'Your turn',chime:'Listen',pause:'',gap:''};
function plUpdate(force){const a=PL.audio;if(!a||!PL.timeline.length)return;
  const t=a.currentTime,idx=plEntryAt(t),e=PL.timeline[idx];
  const part=e.parts.find(p=>t>=p.start&&t<p.end)||e.parts.at(-1);
  const firstDe=e.parts.find(p=>p.kind==='de'||p.kind==='de2');
  const revealed=PL.mode!=='test'||(firstDe&&t>=firstDe.start);
  const changed=force||idx!==PL.idx||revealed!==PL.revealed;
  PL.idx=idx;PL.revealed=revealed;
  H().talk(!a.paused&&(part.kind==='de'||part.kind==='de2'||part.kind==='en')&&!L);
  if(view==='listen'){const frac=Math.max(0,Math.min(1,(t-e.start)/(e.end-e.start)));
    $('plBar').style.width=frac*100+'%';
    $('plTimes').textContent=fmtT(t)+' of '+fmtT(a.duration||PL.timeline.at(-1).end);
    $('plPlay').innerHTML=ic(a.paused?I.play:I.pause);
    $('plPlay').setAttribute('aria-label',a.paused?'Play':'Pause');
    if(changed){$('plDe').textContent=e.item.de;$('plDe').classList.toggle('blurred',!revealed);
      $('plEn').textContent=e.item.en;
      const src=listenSources().find(s=>s.id===PL.source);
      $('plMeta').textContent=(idx+1)+' of '+PL.items.length+(src?' · '+src.label:'');
      renderQueue();updateMediaSession()}}
  if(changed||force)updateMini();
  const label=PART_LABEL[part.kind]||'';
  if(view==='listen'&&$('plPart').textContent!==label)$('plPart').textContent=label;
  if('mediaSession' in navigator&&navigator.mediaSession.setPositionState&&a.duration)
    try{navigator.mediaSession.setPositionState({duration:a.duration,playbackRate:a.playbackRate,position:Math.min(t,a.duration)})}catch(err){}}
function updateMediaSession(){if(!('mediaSession' in navigator))return;const e=PL.timeline[PL.idx];if(!e)return;
  try{navigator.mediaSession.metadata=new MediaMetadata(PL.mode==='test'&&!PL.revealed?
    {title:e.item.en,artist:'Say it in German',album:'Harley Deutsch',
     artwork:[{src:'harley-icon.png',sizes:'1024x1024',type:'image/png'}]}:
    {title:e.item.de,artist:e.item.en,album:'Harley Deutsch',
     artwork:[{src:'harley-icon.png',sizes:'1024x1024',type:'image/png'}]})}catch(err){}}
function setupMediaSession(){if(!('mediaSession' in navigator))return;const ms=navigator.mediaSession;
  const on=(name,fn)=>{try{ms.setActionHandler(name,fn)}catch(e){}};
  on('play',()=>plPlay());on('pause',()=>pauseListen());
  on('previoustrack',()=>plStep(-1));on('nexttrack',()=>plStep(1));
  on('seekto',d=>{if(d&&typeof d.seekTime==='number')plSeek(d.seekTime)});
  on('seekbackward',d=>plSeek(PL.audio.currentTime-(d?.seekOffset||10)));
  on('seekforward',d=>plSeek(PL.audio.currentTime+(d?.seekOffset||10)))}

function segHTML(kind,options,current){return `<div class="seg" role="group">${options.map(([v,t])=>
  `<button data-seg="${kind}" data-v="${v}" aria-pressed="${current===v}">${t}</button>`).join('')}</div>`}
function renderListen(){const sources=listenSources();
  const current=sources.find(s=>s.id===PL.source);
  if(!current||(!current.items.length&&!PL.timeline.length))
    PL.source=(sources.find(s=>s.items.length)||sources[0]).id;
  $('plSources').innerHTML=sources.map(s=>`<button class="srcrow" data-src="${esc(s.id)}" aria-pressed="${PL.source===s.id}" ${s.off?'disabled':''}>
    <span><b>${esc(s.label)}</b><em>${esc(s.sub)}</em></span>${PL.source===s.id?ic(I.ok):''}</button>`).join('');
  $('plModes').innerHTML=segHTML('mode',[['learn','Learn'],['test','Test me'],['german','German only']],PL.mode);
  $('plPauseSeg').innerHTML=segHTML('pause',[['short','Short'],['normal','Normal'],['long','Long']],PL.pause);
  $('plSpeed').innerHTML=segHTML('speed',[['0.8','0.8×'],['1','1×'],['1.2','1.2×']],String(PL.speed));
  $('plShuffle').setAttribute('aria-pressed',PL.shuffle);
  $('plRepeat').setAttribute('aria-pressed',PL.repeat);
  if(PL.timeline.length){plUpdate(true);renderQueue()}
  else{$('plDe').textContent='Ready when you are';$('plEn').textContent='German, then English, then German again.';
    $('plMeta').textContent='';$('plPart').textContent='';$('plTimes').textContent='';
    $('plQueue').innerHTML='';$('plBar').style.width='0'}}
function renderQueue(){const key=PL.idx+'|'+PL.revealed+'|'+PL.mode+'|'+PL.items.map(x=>x.de).join('|');
  if(key===PL.queueKey)return;PL.queueKey=key;
  $('plQueue').innerHTML=PL.items.map((x,i)=>{const hide=PL.mode==='test'&&(i>PL.idx||(i===PL.idx&&!PL.revealed));
    return `<li><button class="qrow ${i===PL.idx?'now':''}" data-jump="${i}" aria-current="${i===PL.idx}">
    <span class="qnum">${i+1}</span><span><b lang="de" class="${hide?'blurred':''}">${esc(x.de)}</b><em>${esc(x.en)}</em></span>
    ${i===PL.idx?ic(PL.audio.paused?I.play:I.pause):''}</button></li>`}).join('')}
function updateMini(){const mini=$('mini');if(!mini)return;
  const show=PL.started&&PL.timeline.length&&view!=='listen'&&!L&&$('end').hidden&&$('cards').hidden;
  mini.hidden=!show;if(!show)return;const e=PL.timeline[Math.max(0,PL.idx)];
  $('miniDe').textContent=PL.mode==='test'&&!PL.revealed?e.item.en:e.item.de;
  $('miniEn').textContent=PL.mode==='test'&&!PL.revealed?'Say it in German':e.item.en;
  $('miniPlay').innerHTML=ic(PL.audio.paused?I.play:I.pause);
  $('miniPlay').setAttribute('aria-label',PL.audio.paused?'Play':'Pause')}
function openListen(items,label,autoplay=true){if(items){PL.custom=items;PL.customLabel=label||'Your list';PL.source='custom'}
  go('listen');buildPlaylist({autoplay})}
function listenUnit(u){openListen(unitKnown(u),U[u].t)}
function listenLesson(u,l){openListen(slice(u,l),U[u].t+' · lesson '+(l+1))}
function initListen(){PL.audio=$('plAudio');setupMediaSession();const a=PL.audio;
  a.addEventListener('play',()=>{PL.accounting=true;PL.lastT=a.currentTime;PL.lastWall=performance.now();plUpdate(true);updateMini()});
  a.addEventListener('pause',()=>{plAccount();PL.accounting=false;H().talk(false);save();plUpdate(true);updateMini()});
  a.addEventListener('ended',()=>{plAccount();PL.accounting=false;H().talk(false);save();plUpdate(true);updateMini()});
  a.addEventListener('timeupdate',()=>{plAccount();plUpdate()});
  a.addEventListener('seeked',()=>{PL.lastT=a.currentTime;PL.lastWall=performance.now();plUpdate(true)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){plAccount();save()}else plUpdate(true)});
  const frame=()=>{if(!a.paused){plAccount();plUpdate()}requestAnimationFrame(frame)};requestAnimationFrame(frame);
  $('plPlay').onclick=()=>{if(!PL.timeline.length)return buildPlaylist({autoplay:true});
    if(a.paused){if(a.ended)plSeek(0);plPlay()}else pauseListen()};
  $('plPrev').onclick=()=>plStep(-1);$('plNext').onclick=()=>plStep(1);
  $('plAgain').onclick=()=>plJump(Math.max(0,PL.idx));
  $('plShuffle').onclick=()=>{PL.shuffle=!PL.shuffle;renderListen();
    if(PL.timeline.length)buildPlaylist({keepItem:true,autoplay:!a.paused})};
  $('plRepeat').onclick=()=>{PL.repeat=!PL.repeat;a.loop=PL.repeat;renderListen()};
  $('listen').onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.src){if(b.dataset.src===PL.source&&PL.timeline.length)return plPlay();
      PL.source=b.dataset.src;if(PL.source!=='custom'){PL.custom=null}buildPlaylist({autoplay:true});return}
    if(b.dataset.jump!==undefined)return plJump(+b.dataset.jump);
    if(b.dataset.seg==='speed'){PL.speed=+b.dataset.v;a.playbackRate=PL.speed;renderListen();return}
    if(b.dataset.seg==='mode'){if(PL.mode===b.dataset.v)return;PL.mode=b.dataset.v;renderListen();
      if(PL.timeline.length)buildPlaylist({keepItem:true,autoplay:!a.paused});return}
    if(b.dataset.seg==='pause'){if(PL.pause===b.dataset.v)return;PL.pause=b.dataset.v;renderListen();
      if(PL.timeline.length)buildPlaylist({keepItem:true,autoplay:!a.paused})}};
  $('miniPlay').onclick=()=>PL.audio.paused?plPlay():pauseListen();
  $('miniNext').onclick=()=>plStep(1);
  $('miniOpen').onclick=()=>go('listen')}
initListen();
