/* ---------- screens and exercises ---------- */
let view='learn',L=null,cur=null,locked=false,given=null,F=null;
const wide=matchMedia('(min-width:1000px)'),say=t=>{$('talk').textContent=t};
function place(){const slot=wide.matches?'side':L?'slotLesson':F?'slotCards':!$('end').hidden?'slotEnd':view==='listen'?'slotListen':'slotHome';
  const el=$(slot);if(el)el.append($('harley'))}
wide.addEventListener('change',place);
function show(id){for(const s of['learn','listen','practice','words','me','lesson','end','cards'])$(s).hidden=s!==id;
  const full=id==='lesson'||id==='end'||id==='cards';$('nav').hidden=$('bar').hidden=full;place();updateMini()}
function next(){for(let u=0;u<U.length;u++)for(let l=0;l<4;l++)if(!P.done[u+'-'+l])return[u,l];return[0,3]}
const allDone=()=>U.every((u,i)=>[0,1,2,3].every(l=>P.done[i+'-'+l]));
function go(v){L=null;F=null;view=v;show(v);$('bStreak').textContent=streakNow();$('bXp').textContent=P.xp;
  document.querySelectorAll('#nav button').forEach(b=>b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  ({learn,listen:renderListen,practice,words,me})[v]();
  if(v==='listen'&&!PL.timeline.length)buildPlaylist({});
  say(pick(LINES[v==='me'?'me':v]||LINES.hi));updateMini()}
$('nav').onclick=e=>{const b=e.target.closest('button');if(b){tone([520],.05);go(b.dataset.v);$(view).scrollTop=0}};

/* ---------- sheet ---------- */
let shBack=null,shActions=[];
function openSheet(title,bodyHTML,actions){$('shT').textContent=title;$('shBody').innerHTML=bodyHTML;
  shActions=actions;$('shActions').innerHTML=actions.map((a,i)=>
    `<button class="${a.primary?'main':'sheetbtn'}" data-act="${i}">${esc(a.label)}</button>`).join('')+
    '<button class="link" data-act="-1">Not now</button>';
  shBack=document.activeElement;$('veil').hidden=false;
  $('shActions').querySelector('button')?.focus({preventScroll:true})}
function sheet(t,p,y,f){openSheet(t,`<p class="shp">${esc(p)}</p>`,[{label:y,primary:true,fn:f}])}
const shut=()=>{$('veil').hidden=true;shBack?.focus?.({preventScroll:true})};
$('sheet').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.lesson!==undefined){const[u,l]=b.dataset.lesson.split('-').map(Number);shut();return lessonTap(u,l)}
  if(b.dataset.act!==undefined){const a=shActions[+b.dataset.act];shut();if(a)a.fn()}};
$('veil').onclick=e=>{if(e.target.id==='veil')shut()};

/* ---------- Learn ---------- */
const ring=frac=>{const c=2*Math.PI*15.5,f=Math.max(0,Math.min(1,frac));
  return `<svg class="ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15.5" class="ring-bg"/><circle cx="20" cy="20" r="15.5" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-f)}"/></svg>`};
function learn(){const[nu,nl]=next(),due=dueItems().length,heard=heardToday(),kn=known().size;
  const reviewed=P.review.day===day()?P.review.n:0;
  const rows=[
    ['new','Learn something new',allDone()?'Course finished. Keeping it is the job now.':U[nu].t+' · lesson '+(nl+1),todayXp()/P.set.goal],
    ['review','Keep what you know',due?due+' due':kn?'All caught up':'Finish a lesson first',
      due+reviewed?reviewed/(due+reviewed):kn?1:0],
    ['listen','Listen for 5 minutes',heard>=300?'Done for today':fmtT(heard)+' of 5:00 listened',heard/300]];
  $('todayRows').innerHTML=rows.map(([act,t,s,f])=>
    `<button class="today-row" data-act="${act}">${ring(f)}<span><b>${t}</b><em>${esc(s)}</em></span><span class="chev" aria-hidden="true">›</span></button>`).join('');
  const main=$('start');
  if(due>=8){main.textContent='Review '+due+' due';main.dataset.act='review'}
  else if(!allDone()){main.textContent=(P.xp?'Continue: ':'Start: ')+U[nu].t;main.dataset.act='new'}
  else{main.textContent=due?'Review '+due+' due':'Do a check-up';main.dataset.act=due?'review':'checkup'}
  $('units').innerHTML=U.map((u,i)=>{const solid=solidIn(i);
    return `<article class="unit-card">
      <button class="unit-main" data-unit="${i}" aria-label="${esc(u.t)}, ${esc(u.s)}">
        <svg class="unit-pic" viewBox="0 0 140 140" aria-hidden="true">${PIC[i]}</svg>
        <span class="unit-text"><b>${esc(u.t)}</b><em>${esc(u.s)}</em><span class="solid">${solid} of 21 solid</span></span>
      </button>
      <div class="steps">${[0,1,2,3].map(l=>{const done=P.done[i+'-'+l],now=i===nu&&l===nl&&!allDone();
        return `<button class="step ${done?'done':now?'now':''}" data-u="${i}" data-l="${l}" aria-label="${esc(u.t)}, lesson ${l+1}${done?', done':now?', next':''}">${ic(done?I.ok:NODE[l])}<span>${l+1}</span></button>`}).join('')}</div>
    </article>`}).join('')}
function lessonTap(u,l){tone([520,660],.06);
  if(!P.done[u+'-'+l])return begin(u,l);
  openSheet(U[u].t+' · lesson '+(l+1),
    `<p class="shp">${esc(slice(u,l).map(x=>x.de).join(' · '))}</p>`,
    [{label:'Do it again',primary:true,fn:()=>begin(u,l)},
     {label:'Practise it harder',fn:()=>begin('hard',0,slice(u,l))},
     {label:'Listen to it',fn:()=>listenLesson(u,l)}])}
function unitSheet(u){const any=[0,1,2,3].some(l=>P.done[u+'-'+l]),[nu,nl]=next();
  const lessons=[0,1,2,3].map(l=>`<button class="sheet-lesson" data-lesson="${u}-${l}">
    <span class="step ${P.done[u+'-'+l]?'done':u===nu&&l===nl?'now':''}">${ic(P.done[u+'-'+l]?I.ok:NODE[l])}</span>
    <span><b>${l===3?'Unit review':'Lesson '+(l+1)}</b><em>${l===3?'Everything from this unit, mixed':esc(slice(u,l).slice(0,4).map(x=>x.de).join(', '))+' and 3 phrases'}</em></span>
    ${P.done[u+'-'+l]?'<span class="done-tag">Done</span>':''}</button>`).join('');
  const actions=[];
  if(any){actions.push({label:'Practise this unit',primary:true,fn:()=>begin('hard',0,unitKnown(u))});
    actions.push({label:'Listen to this unit',fn:()=>listenUnit(u)})}
  openSheet(U[u].t,`<p class="shp">${esc(U[u].s)} · ${solidIn(u)} of 21 solid</p><div class="sheet-lessons">${lessons}</div>`,actions)}
$('todayRows').onclick=e=>{const b=e.target.closest('[data-act]');if(b)todayAct(b.dataset.act)};
$('start').onclick=()=>todayAct($('start').dataset.act||'new');
function todayAct(act){if(act==='new')return allDone()?go('practice'):begin(...next());
  if(act==='review')return dueItems().length?begin('review'):go('practice');
  if(act==='checkup')return begin('checkup');
  if(act==='listen'){go('listen');if(PL.timeline.length)plPlay();else buildPlaylist({autoplay:true})}}
$('units').onclick=e=>{const step=e.target.closest('.step[data-u]'),main=e.target.closest('.unit-main');
  if(step)return lessonTap(+step.dataset.u,+step.dataset.l);
  if(main)unitSheet(+main.dataset.unit)};
$('view3d').onclick=()=>{H().mood('poke');tone([620,840,700],.08);say(pick(LINES.poke))};

/* ---------- Practice ---------- */
function practice(){const w=Object.keys(P.weak).length,due=dueItems().length,kn=known().size;
  $('modes').innerHTML=[
    ['review',I.redo,'Review',due?due+' due, mixed and harder as they get solid':'All caught up',!due,1],
    ['checkup',I.star,'Do I really know it?',kn?'12 items, no hints, no multiple choice':'Finish a lesson first',!kn,0],
    ['cards',I.cards,'Flashcards',kn?'Flip, judge honestly, swipe':'Preview the first lesson',0,0],
    ['rush',I.bolt,'60-second rush',P.rush?`Your best: ${P.rush} pairs`:'Match as many pairs as you can',0,0],
    ['weak',I.redo,'Fix my mistakes',w?`${w} waiting for you`:'Nothing to fix right now',!w,0],
    ['hear',I.ear,'Listening','Understand it without reading it',0,0],
    ['art',I.tag,'der, die or das','The bit everyone gets wrong',0,0],
    ['type',I.pen,'Typing','Spell the missing word',0,0]]
   .map(([k,i,t,s,off,big])=>`<button class="mode ${big?'big':''}" data-m="${k}" ${off?'disabled':''}><i class="ico">${ic(i)}</i><span><b>${t}</b><em>${esc(s)}</em></span></button>`).join('')}
$('modes').onclick=e=>{const b=e.target.closest('button');if(b)begin(b.dataset.m)};

/* ---------- Words ---------- */
let filter='All',lastFiltered=[];
function words(){const kn=known();
  $('chips').innerHTML=['All','Learned','Shaky','Mistakes'].map(f=>`<button aria-pressed="${f===filter}">${f}</button>`).join('');
  const q=$('q').value.trim().toLowerCase();
  const fits=x=>(!q||(x.de+' '+x.en).toLowerCase().includes(q))&&
    (filter==='All'||(filter==='Learned'?kn.has(x):filter==='Shaky'?(kn.has(x)&&P.mem[x.de]&&P.mem[x.de].s<3):P.weak[x.de]));
  lastFiltered=ALL.filter(fits);
  $('playFiltered').disabled=!lastFiltered.length;
  $('playFiltered').textContent='Play these'+(lastFiltered.length?' ('+lastFiltered.length+')':'');
  $('list').innerHTML=U.map((u,i)=>{const r=lastFiltered.filter(x=>x.u===i);
    return r.length?`<div class="group"><h3>${esc(u.t)}</h3>${r.map(x=>{const m=P.mem[x.de];
      return `<button class="row" data-de="${esc(x.de)}">${ic(I.spk)}<span><b lang="de">${esc(x.de)}</b><em>${esc(x.en)}</em></span>${
        kn.has(x)&&m?`<span class="strength" title="${memLabel(m.s)}"><span class="marks">${[1,2,3,4,5].map(n=>`<i class="${n<=m.s?'on':''}"></i>`).join('')}</span><em>${memLabel(m.s)}</em></span>`:''}</button>`}).join('')}</div>`:''}).join('')
    ||`<p class="empty">${q?'No match. Try another spelling.':filter==='Learned'?'Finish a lesson and its words show up here.':filter==='Shaky'?'Nothing shaky. Suspicious, but good.':'No mistakes to review.'}</p>`}
$('q').oninput=words;
$('chips').onclick=e=>{const b=e.target.closest('button');if(b){filter=b.textContent;words()}};
$('playFiltered').onclick=()=>{if(lastFiltered.length)openListen([...lastFiltered],
  filter==='All'?'Words':filter==='Shaky'?'Shaky words':filter==='Mistakes'?'The ones I miss':'Learned words')};
$('list').onclick=e=>{const b=e.target.closest('.row');if(b){pauseListen();speak(b.dataset.de)}};

/* ---------- You ---------- */
const nums=a=>a.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('');
let offlineReady=false;
const OFFLINE_FILES=['index.html','app.css','course.js','store.js','audio.js','listen.js','app.js','harley.js',
  'harley.glb','harley-icon.png','apple-touch-icon.png','thumb.jpg',
  ...Array.from({length:10},(_,i)=>'voice/unit-'+i+'.json'),
  ...Array.from({length:10},(_,i)=>'voice/en-'+i+'.json'),'voice/extra.json'];
function offlineText(){if(offlineReady)return 'Ready offline';
  if(!/github\.io$/.test(location.hostname)&&location.hostname!=='localhost')
    return 'Offline saving works in the installed app';
  return 'Saving for offline…'}
async function checkOffline(){try{if(!('caches' in window))return;
  const hits=await Promise.all(OFFLINE_FILES.map(f=>caches.match(f)));
  offlineReady=hits.every(Boolean);
  const el=$('offlineState');if(el)el.textContent=offlineText()}catch(e){}}
function registerOffline(){try{
  if(!('serviceWorker' in navigator))return;
  if(!location.hostname.endsWith('github.io')&&location.hostname!=='localhost')return;
  navigator.serviceWorker.register('sw.js').then(()=>{checkOffline();
    let tries=0;const poll=setInterval(()=>{checkOffline();if(offlineReady||++tries>10)clearInterval(poll)},3000)}).catch(()=>{});
}catch(e){}}
function me(){const kn=known().size,les=Object.keys(P.done).length,c=memCounts(),total=c.New+c['Getting there']+c.Solid;
  $('nums').innerHTML=nums([[streakNow(),'day streak'],[P.xp,'total XP'],[kn,'learned']]);
  $('memory').innerHTML=total?`<div class="membar" role="img" aria-label="Memory: ${c.New} new, ${c['Getting there']} getting there, ${c.Solid} solid">
      <i class="m-new" style="width:${c.New/total*100}%"></i><i class="m-mid" style="width:${c['Getting there']/total*100}%"></i><i class="m-solid" style="width:${c.Solid/total*100}%"></i></div>
    <div class="memlegend"><span><i class="m-new"></i>New <b>${c.New}</b></span><span><i class="m-mid"></i>Getting there <b>${c['Getting there']}</b></span><span><i class="m-solid"></i>Solid <b>${c.Solid}</b></span></div>
    <p class="memdue">Due tomorrow: ${dueTomorrow()}</p>`
    :'<p class="empty">Finish a lesson and your memory shows up here.</p>';
  const ds=[-6,-5,-4,-3,-2,-1,0].map(o=>{const d=new Date();d.setDate(d.getDate()+o);
    return[d.toLocaleDateString('en',{weekday:'short'}),o?P.days[day(o)]||0:todayXp(),!o]}),
    mx=Math.max(P.set.goal,...ds.map(d=>d[1]));
  $('week').innerHTML=ds.map(([n,x,t])=>`<div class="${x?'hit':''} ${t?'td':''}">${x||''}<i style="height:${x/mx*72}px"></i>${n}</div>`).join('');
  $('badges').innerHTML=[['First steps','Finish a lesson',les,1,I.chat],['On a roll','3 days in a row',P.best,3,I.fire],
    ['Full week','7 days in a row',P.best,7,I.fire],['Flawless','A lesson with no mistakes',P.perfect,1,I.star],
    ['Word collector','Learn 50 words and phrases',kn,50,I.book],['Lightning','20 pairs in the rush',P.rush,20,I.bolt],
    ['Halfway','Finish 20 lessons',les,20,I.ok],['Fluent-ish','Finish all 40 lessons',les,40,I.star],
    ['Train ride','30 minutes listened in total',Math.floor(P.heardTotal/60),30,I.ear],
    ['Solid ground','50 items at Solid',solidTotal(),50,I.book]]
   .map(([t,s,v,g,i])=>`<div class="badge ${v>=g?'got':''}">${ic(i)}<b>${t}</b>${s}${v>=g?'':`<div class="track"><i style="width:${Math.min(100,v/g*100)}%"></i></div>`}</div>`).join('');
  const seg=(k,o)=>`<div class="seg">${o.map(([v,t])=>`<button data-k="${k}" data-v="${v}" aria-pressed="${P.set[k]===v}">${t}</button>`).join('')}</div>`;
  $('set').innerHTML=`<div><p>Daily goal (XP)</p>${seg('goal',[[10,10],[20,20],[30,30],[50,50]])}</div>
    <div><p>German voice</p>${seg('slow',[[0,'Normal'],[1,'Slower']])}</div>
    <div><p>Sound effects</p>${seg('sound',[[1,'On'],[0,'Off']])}</div>
    <div><p>Offline</p><span id="offlineState">${offlineText()}</span></div>
    <div>German voice: Katja. English voice: Kristin. Made with elevenlabs.io</div>`;
  checkOffline()}
$('set').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  P.set[b.dataset.k]=+b.dataset.v;save();me();if(b.dataset.k==='slow')speak('Ich heiße Harley.')};

/* ---------- build exercises ---------- */
function others(x,f,n){const pool=ALL.filter(y=>y.k===x.k&&y.de!==x.de&&y.en!==x.en),out=[];
  for(const y of[...shuf(pool.filter(y=>y.u===x.u)),...shuf(pool.filter(y=>y.u!==x.u))]){
    if(!out.includes(y[f]))out.push(y[f]);if(out.length===n)break}return out}
const base=x=>({id:x.de,de:x.de,en:x.en});
const toEn=(x,listen)=>({t:'pick',...base(x),listen,f:'en',opts:shuf([x.en,...others(x,'en',3)]),a:x.en});
const toDe=x=>({t:'pick',...base(x),f:'de',opts:shuf([x.de,...others(x,'de',3)]),a:x.de});
const toks=s=>s.replace(/[.,!?]/g,'').split(' ');
const POOL=[...new Set(ALL.filter(y=>y.k==='p').flatMap(y=>toks(y.de)))];
const build=(x,listen)=>{const a=toks(x.de),low=a.map(s=>s.toLowerCase());
  return{t:'build',...base(x),listen,a,tiles:shuf([...a,...shuf(POOL.filter(s=>!low.includes(s.toLowerCase()))).slice(0,3)])}};
const blank=x=>{const a=toks(x.de);return{t:'blank',...base(x),a:a.reduce((m,s)=>s.length>m.length?s:m)}};
const gap=x=>{const b=blank(x),n=b.a.length,
  o=shuf(POOL.filter(s=>s.toLowerCase()!==b.a.toLowerCase()&&!x.de.includes(s)&&(s[0]===s[0].toUpperCase())===(b.a[0]===b.a[0].toUpperCase())))
    .sort((p,q)=>Math.abs(p.length-n)-Math.abs(q.length-n)).slice(0,3);
  return{...b,t:'gap',opts:shuf([b.a,...o])}};
const hasArt=x=>/^(der|die|das) /.test(x.de),art=x=>({t:'art',...base(x),a:x.de.slice(0,3)});
const typeEx=(x,listen)=>({t:'type',...base(x),listen,a:x.de});
const match=xs=>({t:'match',pairs:xs.map(x=>[x.de,x.en])});
/* harder set: no multiple choice anywhere */
function hardEx(items){return shuf(items).map((x,i)=>x.k==='p'
  ?[()=>build(x),()=>build(x,true),()=>blank(x)][i%3]()
  :[()=>typeEx(x),()=>typeEx(x,true)][i%2]())}
function reviewEx(){return dueItems().slice(0,15).map((x,i)=>{const s=P.mem[x.de].s;
  if(s>=4)return x.k==='p'?[build(x,true),blank(x),build(x)][i%3]:typeEx(x,i%2===0);
  if(s>=2)return x.k==='p'?[build(x),gap(x),toDe(x)][i%3]:(hasArt(x)&&i%3===2?art(x):toDe(x));
  return x.k==='p'?[toEn(x),build(x),toEn(x,true)][i%3]
    :[toEn(x),toDe(x),hasArt(x)?art(x):toEn(x,true)][i%3]})}
function checkupEx(){return hardEx(shuf([...known()]).slice(0,12))}
function missesEx(items){return shuf(items).map((x,i)=>x.k==='p'
  ?[build(x),toEn(x,true),blank(x)][i%3]:[toDe(x),toEn(x),typeEx(x)][i%3])}
function make(u,l,arg){
  const kn=[...known()],pool=kn.length?kn:slice(0,3),W=shuf(pool.filter(x=>x.k==='w')),F=shuf(pool.filter(x=>x.k==='p'));
  if(u==='review')return reviewEx();
  if(u==='checkup')return checkupEx();
  if(u==='hard')return hardEx(arg&&arg.length?arg:pool);
  if(u==='misses')return missesEx(arg&&arg.length?arg:pool);
  if(u==='weak'){const it=shuf(Object.keys(P.weak).map(k=>BY[k]).filter(Boolean)).slice(0,8);
    return shuf(it.flatMap(x=>x.k==='p'?[build(x),toEn(x,true)]:[toDe(x),hasArt(x)?art(x):toEn(x,true)]))}
  if(u==='hear'||u==='listen')return shuf([...W.slice(0,5).map(x=>toEn(x,true)),...F.slice(0,3).map(x=>toEn(x,true)),...F.slice(3,7).map(x=>build(x,true))]);
  if(u==='art'){const n=W.filter(hasArt);
    return(n.length>5?n:shuf([...n,...ALL.filter(x=>hasArt(x)&&x.k==='w'&&!n.includes(x)&&x.u<3)])).slice(0,12).map(art)}
  if(u==='type')return F.slice(0,8).map(blank);
  if(u==='rush'){const big=W.length>9?W:ALL.filter(x=>x.k==='w'&&x.u<2);
    return Array.from({length:30},()=>match(shuf(big).slice(0,4)))}
  const it=slice(u,l);let w=it.filter(x=>x.k==='w'),p=it.filter(x=>x.k==='p');
  if(l===3){w=shuf(w);p=shuf(p);const n=w.filter(hasArt);
    return[match(w.slice(0,5)),toDe(w[5]),build(p[0]),toEn(w[6],true),...n.slice(0,2).map(art),build(p[1],true),blank(p[2]),toEn(p[3],true),build(p[4]),match(w.slice(7,12)),blank(p[5]),build(p[6],true),toDe(p[7])]}
  const n=shuf(w.filter(hasArt)),old=l?U[u].w.slice(0,l*4).map(x=>BY[x[0]]):[];
  return[{t:'new',items:w.map(x=>[x.de,x.en]),tip:l?'':U[u].tip},toEn(w[0]),toEn(w[1]),toDe(w[2]),toEn(w[3],true),
    ...n.slice(0,2).map(art),match(shuf([...w,...shuf(old)].slice(0,5))),
    {t:'new',items:p.map(x=>[x.de,x.en]),tip:''},toEn(p[0]),build(p[0]),build(p[1]),toEn(p[1],true),toDe(p[2]),build(p[2],true),gap(p[0]),build(p[2])]}

/* ---------- run a round ---------- */
let tick=0;
function begin(u,l=0,arg){if(u==='cards')return startCards();
  pauseListen();const q=make(u,l,arg);if(!q.length)return go('practice');
  [...new Set(q.flatMap(x=>x.items||x.pairs||[[x.de]]).map(x=>BY[x[0]]?.u).filter(v=>v!==undefined))]
    .forEach(unit=>loadVoice(unit,'de'));
  L={u,l,q,i:0,right:0,tried:0,combo:0,miss:{},pairs:0,left:u==='rush'?60:0,
     memSeen:{},missItems:[],noRepeat:u==='checkup'};
  show('lesson');H().mood('look');timer();step()}
function timer(){clearInterval(tick);$('clock').hidden=!L.left;if(!L.left)return;
  $('clock').textContent=L.left;
  tick=setInterval(()=>{if(!L||L.u!=='rush')return clearInterval(tick);if(document.hidden)return;
    L.left--;$('clock').textContent=L.left;$('prog').style.width=L.left/60*100+'%';
    if(L.left<=0){clearInterval(tick);finish()}},1000)}
function step(){if(L.i>=L.q.length)return finish();cur=L.q[L.i];locked=false;given=null;
  const rush=L.u==='rush';
  $('prog').style.width=(rush?L.left/60:L.i/L.q.length)*100+'%';
  $('foot').className='';$('foot').hidden=rush;$('fb').hidden=true;
  $('check').textContent=cur.t==='new'?'Got it':'Check';$('check').disabled=cur.t!=='new';
  draw();$('body').scrollTop=0;
  if((cur.t==='pick'&&cur.f==='en')||cur.listen)speak(cur.de)}
function ask(label,big,snd,tip){$('ask').innerHTML=`<small>${label}</small>${big?`<b class="${tip?'tip':''}">${esc(big)}</b>`:''}${snd?`<div class="snd"><button data-s="0" aria-label="Listen">${ic(I.spk)}</button><button data-s="1">Slower</button></div>`:''}`}
$('ask').onclick=e=>{const b=e.target.closest('[data-s]');if(b&&cur)speak(cur.de,+b.dataset.s)};
const mute=c=>c.listen&&L.u!=='checkup'?`<button class="link" data-mute>Can't listen now</button>`:'';
const keysHTML=`<p class="hint">No German keyboard? Add these letters:</p><div class="keys">${[...'äöüß'].map(k=>`<button data-k="${k}">${k}</button>`).join('')}</div>`;
function draw(){const c=cur,E=$('ex');
  if(c.t==='new'){c.tip?ask("Harley's tip",c.tip,0,1):ask('New for you','Tap each one to hear it.',0,1);
    E.innerHTML=`<div class="new">${c.items.map(x=>`<button data-de="${esc(x[0])}">${ic(I.spk)}<span><b lang="de">${esc(x[0])}</b><em>${esc(x[1])}</em></span></button>`).join('')}</div>`}
  if(c.t==='pick'){c.f==='de'?ask('How do you say this?',c.en):c.listen?ask('What did you hear?','',1):ask('What does this mean?',c.de,1);
    E.innerHTML=`<div class="opts">${c.opts.map(o=>`<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`+mute(c)}
  if(c.t==='art'){ask('der, die or das?',c.en);
    E.innerHTML=`<p class="sent"><u>____</u> ${esc(c.de.slice(4))}</p><div class="opts three">${['der','die','das'].map(o=>`<button class="opt" data-o="${o}">${o}</button>`).join('')}</div>`}
  if(c.t==='build'){c.listen?ask('Build what you hear','',1):ask('Say it in German',c.en);given=[];
    E.innerHTML=`<div id="ans"></div><div class="tiles">${c.tiles.map((s,i)=>`<button class="tile" data-t="${i}">${esc(s)}</button>`).join('')}</div>`+mute(c)}
  if(c.t==='gap'){ask('Pick the missing word',c.en);const i=c.de.indexOf(c.a);
    E.innerHTML=`<p class="sent">${esc(c.de.slice(0,i))}<u>_____</u>${esc(c.de.slice(i+c.a.length))}</p><div class="opts gaps">${c.opts.map(o=>`<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`}
  if(c.t==='blank'){ask('Type the missing word',c.en);const a=c.de.slice(0,c.de.indexOf(c.a));
    E.innerHTML=`<p class="sent">${esc(a)}<u>${esc(c.a[0])}${'_'.repeat(Math.max(1,c.a.length-1))}</u>${esc(c.de.slice(a.length+c.a.length))}</p><input id="typed" lang="de" aria-label="Missing word" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Tap here and type the whole word">${keysHTML}`;
    $('typed').oninput=()=>{$('check').disabled=!$('typed').value.trim()}}
  if(c.t==='type'){c.listen?ask('Type what you hear','',1):ask('Type it in German',c.en);
    E.innerHTML=`<input id="typed" lang="de" aria-label="German" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Type the German">${keysHTML}`+mute(c);
    $('typed').oninput=()=>{$('check').disabled=!$('typed').value.trim()}}
  if(c.t==='match'){L.u==='rush'?ask('60-second rush',`${L.pairs} pairs`):ask('Match the pairs','Tap one on each side.',0,1);
    given={left:c.pairs.length,sel:null};const A=shuf(c.pairs),B=shuf(c.pairs);
    E.innerHTML=`<div class="pairs">${A.map((x,i)=>`<button class="opt" data-m="${esc(x[0])}" data-g>${esc(x[0])}</button><button class="opt" data-m="${esc(B[i][0])}">${esc(B[i][1])}</button>`).join('')}</div>`}}
$('ex').onclick=e=>{const b=e.target.closest('button');if(!b||!cur||!L)return;const d=b.dataset;
  if(d.de)return void speak(d.de);if(locked)return;
  if('mute'in d){cur.listen=false;$('check').disabled=true;return draw()}
  if(d.k){const t=$('typed');t.value+=d.k;t.oninput();t.focus();return}
  if(d.o!==undefined){given=d.o;$('ex').querySelectorAll('.opt').forEach(x=>x.classList.toggle('sel',x===b));
    $('check').disabled=false;if(cur.f==='de')speak(given);else tone([500],.05);return}
  if(d.t!==undefined){const i=+d.t;given=given.includes(i)?given.filter(x=>x!==i):[...given,i];tone([500],.05);
    $('ans').innerHTML=given.map(j=>`<button class="tile" data-t="${j}">${esc(cur.tiles[j])}</button>`).join('');
    $('ex').querySelectorAll('.tiles .tile').forEach(x=>x.classList.toggle('used',given.includes(+x.dataset.t)));
    $('check').disabled=!given.length;return}
  if(d.m!==undefined){if(b.classList.contains('gone')||b.classList.contains('ok'))return;
    const rush=L.u==='rush',g='g'in d,s=given.sel;if(g&&!rush)speak(d.m);
    if(!s||('g'in s.dataset)===g){s?.classList.remove('sel');b.classList.add('sel');given.sel=b;return}
    s.classList.remove('sel');given.sel=null;const ok=s.dataset.m===d.m;
    for(const x of[s,b]){x.classList.add(ok?'ok':'bad');
      setTimeout(()=>{x.classList.remove('ok','bad');if(ok)x.classList.add('gone')},rush?200:400)}
    if(ok){L.pairs++;tone([620,820],.07);if(rush)$('ask').querySelector('b').textContent=L.pairs+' pairs';
      if(!--given.left)rush?setTimeout(()=>{if(L){L.i++;step()}},260):result(true)}
    else{tone([260],.12);H().mood('sad')}}};
const norm=s=>s.trim().toLowerCase().replace(/[.,!?]/g,'').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss'),
  plain=s=>norm(s).replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u');
function result(ok,note){locked=true;const c=cur;
  if(c.t!=='match'){L.tried++;L.combo=ok?L.combo+1:0;
    if(ok){L.right++;if(!L.miss[c.id]&&P.weak[c.id]&&--P.weak[c.id]<=0)delete P.weak[c.id]}
    else{L.miss[c.id]=1;P.weak[c.id]=2;if(!L.missItems.includes(c.id))L.missItems.push(c.id);
      if(!L.noRepeat)L.q.push(c)}
    /* memory counts the first attempt at an item in a round, once */
    if(!L.memSeen[c.id]){L.memSeen[c.id]=1;memAnswer(c.id,ok)}
    save()}
  H().mood(ok?'happy':'sad');tone(ok?[660,880,1100]:[330,250],.1);
  $('foot').className=ok?'ok':'bad';$('fb').hidden=false;
  $('fb').innerHTML=esc(ok&&L.combo&&L.combo%5===0?`${L.combo} in a row. Show-off.`:pick(ok?LINES.ok:LINES.bad))+
    (c.t==='match'?'':`<span>${note||''}<bdi lang="de">${esc(c.de)}</bdi><br>${esc(c.en)}</span>`);
  $('ex').querySelectorAll('[data-o]').forEach(x=>{if(x.dataset.o===c.a)x.classList.add('ok');
    else if(x.classList.contains('sel'))x.classList.add('bad')});
  $('check').textContent='Continue';$('check').disabled=false;
  if(c.t!=='match'&&!(ok&&c.t==='pick'))speak(c.de)}
$('check').onclick=()=>{if(!L)return;if(cur.t==='new'||locked){L.i++;return step()}
  if(cur.t==='build')return result(given.map(i=>cur.tiles[i]).join(' ')===cur.a.join(' '));
  if(cur.t==='blank'||cur.t==='type'){const v=$('typed').value;$('typed').blur();
    const ok=norm(v)===norm(cur.a),near=!ok&&plain(v)===plain(cur.a);
    return result(ok||near,near?'Watch the dots on the vowel: ':'')}
  result(given===cur.a)};
function countUp(){document.querySelectorAll('#endN b[data-n]').forEach(el=>{
  const target=+el.dataset.n,pre=el.dataset.pre||'',suf=el.dataset.suf||'';
  if(reduced()||!target){el.textContent=pre+target+suf;return}
  const t0=performance.now(),dur=700;
  const tickUp=now=>{const f=Math.min(1,(now-t0)/dur);
    el.textContent=pre+Math.round(target*(1-Math.pow(1-f,3)))+suf;
    if(f<1)requestAnimationFrame(tickUp)};requestAnimationFrame(tickUp)})}
const endNums=a=>a.map(([v,l])=>{const m=String(v).match(/^(\+?)(\d+)(%?)$/);
  return m?`<div><b data-n="${m[2]}" data-pre="${m[1]}" data-suf="${m[3]}">0</b><span>${l}</span></div>`
          :`<div><b>${v}</b><span>${l}</span></div>`}).join('');
function missesHTML(ids){if(!ids.length)return '<p class="end-note">No misses. It is actually in there.</p>';
  return `<p class="end-note">Missed ${ids.length}. Here they are, honestly:</p>
    <div class="miss-list">${ids.map(de=>{const x=BY[de];
      return `<button class="row" data-de="${esc(x.de)}">${ic(I.spk)}<span><b lang="de">${esc(x.de)}</b><em>${esc(x.en)}</em></span></button>`}).join('')}</div>
    <button class="sheetbtn" id="practiseMisses">Practise the misses</button>`}
function finish(){const rush=L.u==='rush',checkup=L.u==='checkup',acc=L.tried?L.right/L.tried:1,
  x=rush?Math.ceil(L.pairs/2):10+Math.round(acc*10),old=P.rush,missIds=[...L.missItems];
  if(x)earn(x);
  if(typeof L.u==='number'){const k=L.u+'-'+L.l;P.done[k]=(P.done[k]||0)+1;
    if(acc===1)P.perfect++;enterMem(slice(L.u,L.l))}
  if(rush)P.rush=Math.max(P.rush,L.pairs);save();
  $('endT').textContent=rush?(L.pairs>old?'New best':"Time's up")
    :checkup?'Check-up done':typeof L.u==='number'?'Lesson complete':'Practice complete';
  $('endN').innerHTML=endNums([['+'+x,'XP'],
    rush?[L.pairs,'pairs']:checkup?[L.right+'/'+L.tried,'right']:[Math.round(acc*100)+'%','correct'],
    [streakNow(),'day streak']]);
  $('endExtra').innerHTML=checkup?missesHTML(missIds):'';
  const pm=$('practiseMisses');if(pm)pm.onclick=()=>begin('misses',0,missIds.map(de=>BY[de]));
  L=null;cur=null;show('end');countUp();say(pick(LINES.end));H().mood('party');tone([523,659,784,1047],.13);
  const end=$('end');end.classList.remove('celebrate');void end.offsetWidth;end.classList.add('celebrate')}
$('endExtra').onclick=e=>{const b=e.target.closest('[data-de]');if(b)speak(b.dataset.de)};
$('endGo').onclick=()=>{$('end').hidden=true;go(view);if(view==='learn')$('learn').scrollTop=0};
$('quit').onclick=()=>sheet('Leave this round?',"You'll lose the progress in it. The mistakes stay saved.",'Leave',
  ()=>{clearInterval(tick);hush();go(view);say('Fine, later. I will wait here.')});
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('veil').hidden)return shut();
  if(F&&$('veil').hidden){if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();flipCard()}
    if(F.flipped&&e.key==='ArrowRight')judgeCard(true);
    if(F.flipped&&e.key==='ArrowLeft')judgeCard(false);return}
  if(!L||!$('veil').hidden)return;
  if(e.key==='Enter'&&!$('check').disabled&&!$('foot').hidden&&e.target.id!=='quit'&&!e.target.closest('#ask')){
    e.preventDefault();$('check').click()}
  else if(/^[1-4]$/.test(e.key)&&e.target.id!=='typed')
    $('ex').querySelectorAll('[data-o]')[e.key-1]?.click()});

/* ---------- flashcards ---------- */
function startCards(){pauseListen();hush();const kn=[...known()];
  let deck;
  if(!kn.length)deck=slice(0,0);
  else{const due=new Set(dueItems().map(x=>x.de));
    const rank=x=>due.has(x.de)?0:P.weak[x.de]?1:(P.mem[x.de]&&P.mem[x.de].s<3)?2:3;
    deck=[0,1,2,3].flatMap(r=>shuf(kn.filter(x=>rank(x)===r))).slice(0,20)}
  F={deck,i:0,flipped:false,enFirst:false,got:0,missed:[],preview:!kn.length};
  show('cards');H().mood('look');renderCard()}
function renderCard(){const x=F.deck[F.i];
  $('cardCount').textContent=(F.i+1)+' of '+F.deck.length+(F.preview?' · preview':'');
  $('cardProg').style.width=F.i/F.deck.length*100+'%';
  $('cardFront').textContent=F.enFirst?x.en:x.de;
  $('cardFront').lang=F.enFirst?'en':'de';
  $('cardBack').textContent=F.enFirst?x.de:x.en;
  $('cardBack').lang=F.enFirst?'de':'en';
  $('cardHint').textContent=F.flipped?'Honest answer. Swipe or tap.':'Tap to flip';
  const m=P.mem[x.de];
  $('cardStrength').textContent=m?memLabel(m.s)+' · strength '+m.s+' of 5':'Not in memory yet';
  $('flashcard').classList.toggle('flipped',F.flipped);
  $('cardNo').disabled=$('cardYes').disabled=!F.flipped;
  $('cardLang').innerHTML=segHTML('cardlang',[['de','German first'],['en','English first']],F.enFirst?'en':'de')}
function flipCard(){if(!F||F.flipped)return;F.flipped=true;tone([520],.05);renderCard();
  speakItem(F.deck[F.i],'de')}
function judgeCard(ok){if(!F||!F.flipped)return;const x=F.deck[F.i];hush();
  if(P.mem[x.de])memAnswer(x.de,ok);
  if(ok){F.got++;if(P.mem[x.de]&&P.weak[x.de]&&--P.weak[x.de]<=0)delete P.weak[x.de]}
  else{if(P.mem[x.de])P.weak[x.de]=2;F.missed.push(x.de)}
  save();tone(ok?[660,880]:[330,250],.09);H().mood(ok?'happy':'sad');
  F.i++;F.flipped=false;
  if(F.i>=F.deck.length)finishCards();else renderCard()}
function finishCards(){const x=Math.min(10,F.got),missIds=[...F.missed],total=F.deck.length,got=F.got;
  if(x)earn(x);save();
  $('endT').textContent='Flashcards done';
  $('endN').innerHTML=endNums([['+'+x,'XP'],[got+'/'+total,'got it'],[streakNow(),'day streak']]);
  $('endExtra').innerHTML=missesHTML(missIds);
  const pm=$('practiseMisses');if(pm)pm.onclick=()=>begin('misses',0,missIds.map(de=>BY[de]));
  F=null;show('end');countUp();say(pick(LINES.end));H().mood('party');tone([523,659,784,1047],.13)}
$('flashcard').onclick=e=>{if(e.target.closest('#cardPlay'))return;
  if(F&&F.suppressClick&&Date.now()-F.suppressClick<400)return;flipCard()};
$('cardPlay').onclick=e=>{e.stopPropagation();const x=F.deck[F.i];
  speakItem(x,F.flipped||!F.enFirst?'de':'en')};
$('cardYes').onclick=()=>judgeCard(true);
$('cardNo').onclick=()=>judgeCard(false);
$('cardQuit').onclick=()=>{hush();go('practice')};
$('cardLang').onclick=e=>{const b=e.target.closest('[data-v]');if(!b||!F)return;
  F.enFirst=b.dataset.v==='en';F.flipped=false;renderCard()};
let swipeX=null;
$('flashcard').addEventListener('pointerdown',e=>{swipeX=e.clientX});
$('flashcard').addEventListener('pointerup',e=>{if(swipeX===null||!F)return;
  const dx=e.clientX-swipeX;swipeX=null;
  if(Math.abs(dx)>50&&F.flipped){e.preventDefault();F.suppressClick=Date.now();judgeCard(dx>0)}});

/* an update of the page must not lose a round in progress */
const hot=window.claude?.hot;hot?.snapshot?.(()=>({view,L}));
registerOffline();
go('learn');
const resume=d=>{if(['listen','practice','words','me'].includes(d?.view))go(d.view);
  if(d?.L?.q?.length){L={memSeen:{},missItems:[],noRepeat:false,...d.L};show('lesson');timer();step()}};
hot?.ready?hot.ready(resume):resume(hot?.data);
