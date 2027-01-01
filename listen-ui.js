/* ---------- the Listen screen and the mini player (the sound itself is in listen.js) ----------
   The player markup is fixed in index.html; draw() only touches what changed. Nothing here runs app.js code at load. */
const{listen,openListen,pauseListen,listenOpen,miniSync}=(()=>{
  const HOW={learn:['Learn','German, a pause, English, then German again.'],test:['Test me','English first. You say it in German, then you hear if you were right.'],german:['German only','Every phrase twice, no English.']};
  const PAUSE=[[.7,'Short'],[1,'Normal'],[1.6,'Long']],MOST=60;
  let playlist=null; // {title}: what is loaded or loading
  let choosing=false,loading=false,autoplay=false,job=0,problem='',dragging=false,drawn=null,at=-2;

  const listenOpen=()=>!!playlist&&!choosing;
  const choice=()=>P.set.listen||(P.set.listen=cleanListen({}));
  const clock=s=>{s=Math.floor(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
  const text=(id,s)=>{const e=$(id);s=String(s);if(e.textContent!==s)e.textContent=s};
  const attr=(e,k,v)=>{v=String(v);if(e.getAttribute(k)!==v)e.setAttribute(k,v)};
  const plural=n=>n+(n===1?' item':' items');

  /* ---------- setup ---------- */
  function sources(){
    const kn=known();
    if(!kn.size)return[{k:'all',t:'Preview: '+U[0].t,items:slice(0,0)}];
    return[{k:'all',t:"Everything I've learned",items:ALL.filter(x=>kn.has(x))},{k:'due',t:'Due today',items:dueItems().filter(x=>x.u>=0)},{k:'weak',t:'The ones I miss',items:Object.keys(P.weak).map(k=>BY[k]).filter(x=>x?.u>=0).filter(Boolean)},
      ...U.map((u,i)=>({k:'u'+i,t:u.t,items:ALL.filter(x=>x.u===i&&kn.has(x))})).filter(s=>s.items.length)]}
  /* more than one playlist holds: due and missed items first, then the weakest */
  function urgent(l){
    if(l.length<=MOST)return l;
    const due=new Set(dueItems()),rank=x=>(P.weak[x.de]?0:due.has(x)?1:2)*10+Math.max(0,strength(x.de));
    return l.map((x,i)=>[rank(x),i,x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,MOST).map(r=>r[2])}
  const chosen=l=>l.find(s=>s.k===choice().what&&s.items.length)||l.find(s=>s.items.length);
  function setup(){
    const c=choice(),l=sources(),sel=chosen(l),n=sel.items.length;
    const toggle=(k,t)=>`<button class="switch" role="switch" data-k="${k}" aria-checked="${!!c[k]}"><span>${t}</span><i></i></button>`;
    $('lsSetup').innerHTML=`<div class="ptitle"><h1>Listen</h1><p>Works with the phone locked.</p></div>
      ${problem?`<p class="problem" role="alert">${esc(problem)}</p>`:''}
      ${playlist?`<button class="back" data-back>Back to the player<em>${esc(playlist.title)}</em></button>`:''}
      <h2 class="sec">What</h2><div class="picks">${l.map(s=>`<button data-what="${s.k}" aria-pressed="${s===sel}" ${s.items.length?'':'disabled'}><b>${esc(s.t)}</b><em>${plural(s.items.length)}</em></button>`).join('')}</div>
      <h2 class="sec">How</h2><div class="picks">${Object.entries(HOW).map(([k,[t,s]])=>`<button data-how="${k}" aria-pressed="${k===c.how}"><span><b>${t}</b><small>${s}</small></span></button>`).join('')}</div>
      <h2 class="sec">Pause</h2><div class="seg">${PAUSE.map(([v,t])=>`<button data-pause="${v}" aria-pressed="${v===c.pause}">${t}</button>`).join('')}</div>
      <div class="switches">${toggle('shuffle','Shuffle')}${toggle('repeat','Repeat')}</div>
      <div class="go"><button class="main" data-play>Play</button>${n>MOST?`<p>${c.shuffle?`A random ${MOST} of ${n} items.`:`${MOST} of ${n} items, the ones you need most first.`}</p>`:''}</div>`}
  $('lsSetup').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,c=choice();
    if('play'in d){const s=chosen(sources());return openListen(c.shuffle?s.items:urgent(s.items),s.t)}
    if('back'in d)return listen();
    if(d.what)c.what=d.what;else if(d.how)c.how=d.how;else if(d.pause)c.pause=+d.pause;else if(d.k)c[d.k]=c[d.k]?0:1;
    save();setup();
    const key=d.what?'what':d.how?'how':d.pause?'pause':'k';$('lsSetup').querySelector(`[data-${key}="${d[key]}"]`)?.focus({preventScroll:true})};

  /* ---------- which view ---------- */
  function views(){const open=listenOpen();$('lsSetup').hidden=open;$('lsPlayer').hidden=!open;if(open)draw(Listen.state);else setup();place()}
  function listen(){choosing=false;views()}
  function miniSync(){$('mini').hidden=!playlist||!!L||!$('end').hidden||view==='listen'}

  /* call this inside a tap: the phone only allows sound that starts there */
  function openListen(items,title,how){
    if(!items?.length)return;
    const c=choice(),me=++job;playlist={title};loading=autoplay=true;problem='';
    const done=Listen.load(items,{how:HOW[how]?how:c.how,pause:c.pause,shuffle:!!c.shuffle,repeat:!!c.repeat});
    go('listen');$('listen').scrollTop=0;
    done.catch(e=>{console.error(e);return false}).then(ok=>{
      if(me!==job)return;loading=false;
      if(ok){draw(Listen.state);if(autoplay)Listen.play();return}
      Listen.stop();playlist=null;problem="The voices didn't load. Check your connection and try again.";
      miniSync();if(view==='listen'&&!L)views()})}
  function pauseListen(){autoplay=false;Listen.pause()}

  /* ---------- player ---------- */
  function part(s){
    if(loading)return'Loading the voices';
    if(!s.playing)return s.duration&&s.time>=s.duration-.05?'Finished':'Paused';
    if(s.part==='de')return'German';if(s.part==='en')return'English';
    return s.revealed?'Pause':s.part==='chime'?'Here it comes':'Your turn'}
  function fill(t,max){$('lsSeek').style.setProperty('--p',(max?t/max*100:0)+'%');text('lsTime',clock(t));attr($('lsSeek'),'aria-valuetext',clock(t)+' of '+clock(max))}
  function list(s){ // the whole playlist, tap any item to jump; in "Test me" unheard German stays blurred
    drawn=s.items;at=-2;
    $('lsList').innerHTML=s.items.map((x,i)=>`<button class="row" data-i="${i}"><span class="qnum">${i+1}</span><span><b lang="de" class="qde">${esc(x.de)}</b><em>${esc(x.en)}</em></span></button>`).join('')}
  function draw(s){
    if(!playlist)return;
    const x=s.item,wait=loading||!s.ready;
    text('miText',x?(s.revealed?x.de:x.en):playlist.title);attr($('miText'),'lang',x&&s.revealed?'de':'en');text('miSub',part(s));
    for(const id of['lsPlay','miPlay']){const b=$(id);attr(b,'aria-label',s.playing?'Pause':'Play');b.classList.toggle('on',s.playing)}
    for(const id of['lsPlay','miPlay','miNext','lsPrev','lsNext','lsAgain','lsSeek'])if($(id).disabled!==wait)$(id).disabled=wait;
    text('bXp',P.xp);$('mini').style.setProperty('--p',(s.duration?s.time/s.duration*100:0)+'%');
    if(view!=='listen'||!listenOpen())return;
    text('lsTitle',playlist.title);text('lsDe',x?x.de:'One moment');text('lsEn',x?x.en:'');text('lsPart',part(s));
    const secret=!!x&&!s.revealed;$('lsDe').classList.toggle('secret',secret);attr($('lsDe'),'aria-hidden',secret);$('lsPart').classList.toggle('turn',s.playing&&secret&&s.part!=='en');
    if(!dragging){const r=$('lsSeek'),m=String(s.duration||1);if(r.max!==m)r.max=m;r.value=s.time;fill(s.time,s.duration)}
    text('lsLen',clock(s.duration));
    $('lsSpeed').querySelectorAll('button').forEach(b=>attr(b,'aria-pressed',+b.dataset.x===s.speed));
    if(drawn!==s.items)list(s);
    if(at!==s.index||drawn===s.items){at=s.index;[...$('lsList').children].forEach((b,i)=>{
        b.classList.toggle('now',i===at);b.classList.toggle('past',i<at);
        const de=b.querySelector('.qde');if(de)de.classList.toggle('secret',s.opts.how==='test'&&(i>at||(i===at&&!s.revealed)))});
      const end=at>=0&&at===s.items.length-1;$('lsLast').hidden=!end;text('lsLast',s.opts.repeat?'Last one. Then it starts again.':'Last one.')}}

  $('lsPlay').onclick=$('miPlay').onclick=()=>Listen.toggle();
  $('lsNext').onclick=$('miNext').onclick=()=>Listen.next();
  $('lsPrev').onclick=()=>Listen.prev();
  $('lsAgain').onclick=()=>{Listen.again();Listen.play()};
  $('lsSpeed').onclick=e=>{const b=e.target.closest('button');if(b)Listen.setSpeed(b.dataset.x)};
  $('lsList').onclick=e=>{const b=e.target.closest('button');if(b&&!loading){Listen.jump(+b.dataset.i);Listen.play()}};
  $('lsChange').onclick=()=>{choosing=true;views();$('listen').scrollTop=0};
  $('miOpen').onclick=()=>{go('listen');$('listen').scrollTop=0};
  $('lsSeek').oninput=e=>{dragging=true;fill(+e.target.value,Listen.state.duration)};
  $('lsSeek').onchange=e=>{dragging=false;Listen.seek(+e.target.value)};
  $('lsSeek').addEventListener('pointercancel',()=>{dragging=false});
  Listen.on(draw);
  return{listen,openListen,pauseListen,listenOpen,miniSync}})();
