/* ---------- screens ---------- */
let view='learn',L=null,cur=null,locked=false,given=null;
const wide=matchMedia('(min-width:1000px)'),say=t=>{$('talk').textContent=t};
/* Harley stands in one of the places of the page; harley.js flies her to it */
const SLOT={learn:'slotHome',listen:'slotSetup',practice:'slotPractice',words:'slotWords',me:'slotMe',lesson:'slotLesson',scene:'slotScene',end:'slotEnd'};
function place(){const s=document.body.dataset.s;$(wide.matches&&s!=='learn'&&s!=='end'?'side':s==='listen'&&listenOpen()?'slotListen':SLOT[s]||'slotHome').append($('harley'))}
wide.addEventListener('change',()=>{place();navMark()});
/* the old screen stays a moment and fades while the new one comes in from the side it lies on */
const still=matchMedia('(prefers-reduced-motion: reduce)'),ORDER=['learn','listen','practice','words','me','scene','lesson','end'];
let gone=null;
function leave(e,dir){gone?.();if(still.matches)return;const r=e.getBoundingClientRect(),a=$('app').getBoundingClientRect();
  Object.assign(e.style,{top:r.top-a.top+'px',left:r.left-a.left+'px',width:r.width+'px',height:r.height+'px'});e.style.setProperty('--dir',dir);e.classList.add('leaving');e.inert=true;
  const t=setTimeout(()=>gone?.(),280);gone=()=>{clearTimeout(t);gone=null;e.classList.remove('leaving');e.inert=false;e.removeAttribute('style')}}
function show(id){const old=document.body.dataset.s,dir=Math.sign(ORDER.indexOf(id)-ORDER.indexOf(old));
  if(old&&old!==id){leave($(old),dir);$(id).style.setProperty('--dir',dir)}
  for(const s of['learn','listen','practice','words','me','lesson','end','scene'])$(s).hidden=s!==id;const full=id==='lesson'||id==='end'||id==='scene';$('nav').hidden=$('bar').hidden=full;document.body.dataset.s=id;$('bar').classList.toggle('over',$(id).scrollTop>24);miniSync();place();navMark()}
/* the light pill under the current tab slides to it */
function navMark(){const b=$('nav').querySelector(`[data-v="${view}"]`);if(!b||$('nav').hidden)return;Object.assign($('navOn').style,{width:b.offsetWidth+'px',height:b.offsetHeight+'px',transform:`translate(${b.offsetLeft}px,${b.offsetTop}px)`})}
/* once a screen has moved, the top bar gets a dark veil so nothing shows through its words */
$('app').addEventListener('scroll',e=>{if(e.target.classList?.contains('screen'))$('bar').classList.toggle('over',e.target.scrollTop>24)},true);
addEventListener('resize',navMark);document.fonts?.ready.then(navMark);
function next(){for(let u=0;u<U.length;u++)for(let l=0;l<4;l++)if(!P.done[u+'-'+l])return[u,l];return[0,3]}
function snapshot(){const items=[...known()],solid=items.filter(x=>power(x)>=4).length,
  shaky=items.filter(x=>power(x)<3).length;
  if(!P.snap||P.snap.day<day(-6)){P.snap={day:day(),solid,shaky,known:items.length};save()}}
function topBar(){const n=streakNow();$('bStreak').textContent=n;$('bDays').textContent=n===1?'day':'days';$('bXp').textContent=P.xp}
function go(v){L=null;view=v;snapshot();show(v);topBar();
  document.querySelectorAll('#nav button').forEach(b=>b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  ({learn,listen,practice,words,me})[v]();say(v==='learn'?(P.xp?pick(LINES.hi):"Hi, I'm Harley. Let's speak German."):pick(LINES[v]))}
$('nav').onclick=e=>{const b=e.target.closest('button');if(b){go(b.dataset.v);$(view).scrollTop=0}};

const allDone=()=>U.every((_,u)=>[0,1,2,3].every(l=>P.done[u+'-'+l]));
const ring=f=>`<svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><circle class="fill" cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="${f>0?Math.min(100,f*100):0} 200"/>${f>=1?'<path d="m12 18.500 4 4 8-9"/>':''}</svg>`;
const inUnit=u=>ALL.filter(x=>x.u===u),learnedIn=u=>{const kn=known();return inUnit(u).filter(x=>kn.has(x))};
function learn(){const[nu,nl]=next(),t=todayXp(),g=P.set.goal,due=dueItems().length,mem=Object.keys(P.mem).length,sec=P.heard.day===day()?P.heard.sec:0,all=allDone(),les=P.lessonDay===day();
  const hour=new Date().getHours();$('greet').innerHTML=hour<11?'Guten<br>Morgen.':hour<18?'Guten<br>Tag.':'Guten<br>Abend.';document.querySelector('.hero').classList.toggle('low',hour<11||hour>17);
  $('goalBar').style.width=Math.min(100,t/g*100)+'%';
  $('goalText').textContent=t>=g?`Goal reached: ${t} XP`:`${t} of ${g} XP`;
  const back=P.review.day===day()?P.review.n:0;
  $('todayRows').innerHTML=[['lesson',les?1:0,'Learn',les?'Done today':all?'All finished':`Lesson ${nl+1} of 4`,nl+1],
    ['review',back+due?back/(back+due):mem?1:0,'Review',due?'due now':mem?'All clear':'After a lesson',due||0,!mem],
    ['listen',sec/300,'Listen',sec>=300?'Done today':'of 5 minutes',Math.floor(sec/60)]]
    .map(([k,f,h,p,n,off])=>`<button data-go="${k}" ${off?'disabled':''}><i class="dial">${ring(f)}${f>=1?'':`<u>${n}</u>`}</i><b>${h}</b><em>${p}</em></button>`).join('');
  $('start').textContent=due>=8?(due>15?`Review 15 of ${due} due items`:`Review ${due} due items`):all?`Repeat ${U[nu].t}, lesson ${nl+1}`:P.xp?`Next: ${U[nu].t}, lesson ${nl+1}`:'Start the first lesson';
  $('units').innerHTML=U.map((u,i)=>{const it=inUnit(i),solid=it.filter(x=>strength(x.de)>=4).length,st=[0,1,2,3].map(l=>lessonState(i,l)),n=st.filter(x=>x==='done').length;
    const now=!allDone()&&st.includes('current');
    return`<button class="chapter ${now?'cur':''}" data-u="${i}" aria-haspopup="dialog" aria-label="${esc(`${u.t}. ${u.s}. ${n} of 4 lessons done, ${solid} of ${it.length} solid`)}"><span class="stage">${obj(i,i>1)}<i class="perch"></i><span class="say">${esc(LINES.see[i])}</span></span><span class="txt"><span class="no">${String(i+1).padStart(2,'0')}</span><b>${u.t}</b><em>${u.s}</em><span class="steps">${st.map(x=>`<i class="${x}"></i>`).join('')}</span><small>${n===4?`${solid} of ${it.length} solid`:now?`Lesson ${nl+1} is next`:n?`${n} of 4 lessons`:'4 lessons'}</small></span></button>`}).join('')}
/* an empty place for a 3D chapter object; the picture shows until the model is there, or when there is no WebGL */
const obj=(u,lazy)=>`<span class="obj3" data-obj="${NAME[u]}"><img class="pic" src="${PIC[u]}" alt="" width="600" height="600" ${lazy?'loading="lazy"':''} decoding="async"></span>`;
const setObj=(e,u)=>{e.hidden=u===undefined;if(u===undefined)return e.removeAttribute('data-obj');e.dataset.obj=NAME[u];e.querySelector('img').src=PIC[u]};
function lessonState(u,l){const[nu,nl]=next();return P.done[u+'-'+l]?'done':u===nu&&l===nl?'current':'open'}
function unitSheet(u){const kn=learnedIn(u),acts=[0,1,2,3].map(l=>{const st=lessonState(u,l);
    return{t:l===3?'Unit review':'Lesson '+(l+1),s:l===3?'Everything from this unit, mixed':slice(u,l).slice(0,3).map(x=>x.de).join(', '),tag:{done:'Done',current:'Next',open:'Not yet'}[st],f:()=>st==='done'?lessonSheet(u,l):begin(u,l)}});
  if(kn.length)acts.push({t:'Practise this unit',main:1,f:()=>begin('unit',u)},{t:'Listen to this unit',second:1,f:()=>openListen(kn,U[u].t)});
  sheet(U[u].t,U[u].s,acts,'Not now',u)}
function lessonSheet(u,l){const name=l===3?'Unit review':'Lesson '+(l+1);
  sheet(`${U[u].t}: ${name}`,'You finished this one. What now?',[{t:'Do it again',main:1,f:()=>begin(u,l)},{t:'Practise it harder',second:1,f:()=>begin('hard',{u,l})},{t:'Listen to it',second:1,f:()=>openListen(slice(u,l),`${U[u].t}: ${name}`)}],'Not now',u)}
const poke=()=>{H().mood('poke')};
$('units').onclick=e=>{const b=e.target.closest('.chapter');if(b){if(b.classList.contains('with')&&e.target.closest('.perch')){b.querySelector('.say').textContent=pick(LINES.poke);return poke()}unitSheet(+b.dataset.u)}};
$('todayRows').onclick=e=>{const k=e.target.closest('button')?.dataset.go;if(!k)return;
  if(k==='lesson')return begin(...next());if(k==='review')return begin('review');
  const kn=known();openListen(kn.size?ALL.filter(x=>kn.has(x)):slice(0,0),kn.size?"Everything I've learned":'Preview: '+U[0].t)};
$('start').onclick=()=>dueItems().length>=8?begin('review'):begin(...next());
$('view3d').onclick=()=>{poke();say(pick(LINES.poke))};

function practice(){const w=Object.keys(P.weak).length,none=!known().size,due=dueItems().length,first='After your first lesson';
  const row=([k,t,s,off])=>`<button class="mode" data-m="${k}" ${off?'disabled':''}><span><b>${t}</b><em>${s}</em></span></button>`;
  $('modes').innerHTML=`<button class="mode big" data-m="review" ${none&&!due?'disabled':''}><u>${due}</u><span><b>${due===1?'word is due':'words are due'}</b><em>${none&&!due?'Finish a lesson and its words come back here.':due?'Review them before they fade':'All caught up. Practise your weakest instead'}</em></span></button>`
   +[['Be honest',[['check','Do I really know it?',none?first:'No hints, one try each',none],['cards','Flashcards',none?'Preview the first lesson':'Flip, then be honest'],['weak','Fix my mistakes',w?`${w} waiting for you`:'Nothing to fix right now',!w]]],
    ['Say something',[['dialogues','Dialogues','Ten real scenes, then take a role'],['builder','Sentence builder','New sentences from words you know'],['gaps','Fill the gap','The missing word, from your own words']]],
    ['Quick rounds',[['rush','60-second rush',P.rush?`Your best: ${P.rush} pairs`:'Match as many pairs as you can'],['listen','Listening','Understand it without reading it'],['art','der, die or das','The bit everyone gets wrong'],['type','Typing','Spell the missing word']]]]
   .map(([h,l])=>`<section><h2 class="sec">${h}</h2>${l.map(row).join('')}</section>`).join('')}
$('modes').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.m==='dialogues')return openDialogues();begin(b.dataset.m)};

let filter='All';
const power=x=>Math.max(0,strength(x.de)); // 0..5 for a learned item
const mark=x=>{const s=power(x);return`<span class="strwrap"><i class="str" role="img" aria-label="${strengthLabel(s)}, strength ${s} of 5">${[1,2,3,4,5].map(n=>`<u${n<=s?' class="on"':''}></u>`).join('')}</i><em>${strengthLabel(s)}</em></span>`};
function words(){const kn=known();$('chips').innerHTML=['All','Learned','Shaky','Mistakes'].map(f=>`<button aria-pressed="${f===filter}">${f}</button>`).join('');
  const q=$('q').value.trim().toLowerCase(),fits=x=>(!q||(x.de+' '+x.en).toLowerCase().includes(q))&&(filter==='All'||(filter==='Learned'?kn.has(x):filter==='Shaky'?kn.has(x)&&power(x)<3:P.weak[x.de])),shown=ALL.filter(fits);
  /* without a filter or a search, play only what is learned */
  const play=(filter==='All'&&!q?shown.filter(x=>kn.has(x)):shown).slice(0,60),title=q?`Words: ${$('q').value.trim()}`:{All:"Everything I've learned",Learned:'Learned words',Shaky:'Shaky words',Mistakes:'My mistakes'}[filter];
  $('wordsSum').textContent=`${kn.size} of ${ALL.length} are yours`;
  $('playThese').hidden=!play.length;$('playThese').onclick=()=>openListen(play,title,'learn');
  $('list').innerHTML=U.map((u,i)=>{const r=shown.filter(x=>x.u===i);return r.length?`<div class="group"><h3>${u.t}</h3>${r.map(x=>`<button class="row" data-de="${esc(x.de)}"><span><b lang="de">${esc(x.de)}</b><em>${esc(x.en)}</em></span>${kn.has(x)?mark(x):''}</button>`).join('')}</div>`:''}).join('')||`<p class="empty">${q?'No match. Try another spelling.':filter==='Learned'||(filter==='Shaky'&&!kn.size)?'Finish a lesson and its words show up here.':filter==='Shaky'?'Nothing shaky right now.':'No mistakes to review.'}</p>`}
$('q').oninput=words;$('chips').onclick=e=>{const b=e.target.closest('button');if(b){filter=b.textContent;words()}};
$('list').onclick=e=>{const b=e.target.closest('.row');if(b){pauseListen();lit(b);speak(b.dataset.de)}};
/* the row that is being said lights up for a moment */
function lit(b){b.classList.remove('lit');void b.offsetWidth;b.classList.add('lit');setTimeout(()=>b.classList.remove('lit'),1400)}

const nums=a=>a.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('');
function me(){const items=[...known()],kn=items.length,solid=items.filter(x=>power(x)>=4).length,les=Object.keys(P.done).length;$('nums').innerHTML=nums([[streakNow(),'day streak'],[P.xp,'total XP'],[kn,'learned']]);
  const ds=[-6,-5,-4,-3,-2,-1,0].map(o=>{const d=new Date();d.setDate(d.getDate()+o);return[d.toLocaleDateString('en',{weekday:'short'}),o?P.days[day(o)]||0:todayXp(),!o]}),mx=Math.max(P.set.goal,...ds.map(d=>d[1]));
  $('week').innerHTML=ds.map(([n,x,t])=>`<div class="${x?'hit':''} ${t?'td':''}">${x||''}<i style="height:${x/mx*72}px"></i>${n}</div>`).join('');
  const parts=['New','Getting there','Solid'].map((t,i)=>[t,items.filter(x=>strengthLabel(power(x))===t).length,i]),soon=Object.values(P.mem).filter(m=>m.d===day(1)).length;
  $('memory').innerHTML=`<div class="split" aria-hidden="true">${parts.map(([,n,i])=>n?`<i class="m${i}" style="flex-grow:${n}"></i>`:'').join('')}</div><div class="key">${parts.map(([t,n,i])=>`<span><i class="m${i}"></i>${t} <b>${n}</b></span>`).join('')}</div><p>${soon} due tomorrow</p>`;
  const shakyItems=items.filter(x=>power(x)<3).sort((a,b)=>power(a)-power(b)||(P.weak[b.de]||0)-(P.weak[a.de]||0));
  const solidItems=items.filter(x=>power(x)>=4).sort((a,b)=>power(b)-power(a));
  const dueNow=dueItems().length,dueWeek=Object.values(P.mem).filter(m=>m.d>day()&&m.d<=day(7)).length;
  const weekXp=[-6,-5,-4,-3,-2,-1,0].reduce((n,o)=>n+(o?P.days[day(o)]||0:todayXp()),0);
  const activeDays=[-6,-5,-4,-3,-2,-1,0].filter(o=>(o?P.days[day(o)]||0:todayXp())>0).length;
  const dlgDone=Object.keys(P.dlg||{}).length;
  const delta=P.snap&&P.snap.day<day()&&P.snap.day>=day(-13)
    ?`<p>Since ${P.snap.day}: solid ${P.snap.solid} to ${solid}, shaky ${P.snap.shaky} to ${shakyItems.length}.</p>`:'';
  const itemRows=list=>list.slice(0,5).map(x=>`<button class="row" data-de="${esc(x.de)}"><span><b lang="de">${esc(x.de)}</b><em>${esc(x.en)}</em></span>${mark(x)}</button>`).join('');
  $('lookback').innerHTML=kn?`
    <p class="lb-head">${weekXp} XP in 7 days · ${activeDays} active ${activeDays===1?'day':'days'} · ${dlgDone} of ${DIALOGUES.length} dialogues</p>
    ${delta}
    <div class="lb-grid">
      <div><h3>What sticks</h3><p>${solid} solid${solidItems.length?' — strongest right now:':' yet. Review makes it stick.'}</p>${itemRows(solidItems)}</div>
      <div><h3>What is shaky</h3><p>${shakyItems.length} shaky · ${dueNow} due now · ${dueWeek} due in the next 7 days</p>${itemRows(shakyItems)}</div>
    </div>
    <div class="lb-acts">
      ${dueNow?'<button class="main" data-lb="review">Review what is due</button>':''}
      ${shakyItems.length?'<button class="main second" data-lb="shaky">Practise the shaky ones</button>':''}
      ${shakyItems.length?'<button class="main second" data-lb="listen">Listen to the shaky ones</button>':''}
    </div>`
    :'<p>Finish a lesson and this fills up: what sticks, what is shaky, and what to do next.</p>';
  $('badges').innerHTML=[['First steps','Finish a lesson',les,1],['On a roll','Days in a row',P.best,3],['Full week','Days in a row',P.best,7],['Flawless','Lesson with no mistakes',P.perfect,1],['Word collector','Words and phrases learned',kn,50],['Lightning','Pairs in the rush',P.rush,20],['Halfway','Lessons finished',les,20],['Fluent-ish','Lessons finished',les,40],['Train ride','Minutes listened',P.heardTotal/60,30],['Solid ground','Items at Solid',solid,50]]
   .map(([t,s,v,g])=>`<div class="badge ${v>=g?'got':''}"><u>${g}</u><b>${t}</b><span>${s}</span>${v>=g?'':`<div class="track"><i style="width:${v/g*100}%"></i></div>`}</div>`).join('');
  const seg=(k,o)=>`<div class="seg">${o.map(([v,t])=>`<button data-k="${k}" data-v="${v}" aria-pressed="${P.set[k]===v}">${t}</button>`).join('')}</div>`;
  $('set').innerHTML=`<div><p>Daily goal (XP)</p>${seg('goal',[[10,10],[20,20],[30,30],[50,50]])}</div><div><p>German voice</p>${seg('slow',[[0,'Normal'],[1,'Slower']])}</div><div><p>Sound effects</p>${seg('sound',[[1,'On'],[0,'Off']])}</div><div>Offline: <span id="offline"></span></div><div>German: Katja, made with elevenlabs.io. English: Kristin.</div>`;offline()}
$('lookback').onclick=e=>{const row=e.target.closest('.row'),b=e.target.closest('[data-lb]');
  if(row)return lit(row),void speak(row.dataset.de);if(!b)return;
  const shaky=[...known()].filter(x=>power(x)<3).map(x=>x.de);
  if(b.dataset.lb==='review')begin('review');
  else if(b.dataset.lb==='shaky')begin('misses',shaky.slice(0,12));
  else if(b.dataset.lb==='listen')openListen(shaky.slice(0,60).map(k=>BY[k]),'Shaky words','learn')};
$('set').onclick=e=>{const b=e.target.closest('button');if(!b)return;P.set[b.dataset.k]=+b.dataset.v;save();me();if(b.dataset.k==='slow')pauseListen(),speak('Ich heiße Harley.')};

/* actions: [{t,s,tag,main,second,f}]; plain ones are list rows, main and second are big buttons */
let shActs=[],shBack=null;
function sheet(t,p,acts,no='Not now',u){setObj($('sheetStage').querySelector('.obj3'),u);$('sheetStage').hidden=u===undefined;document.body.classList.toggle('opening',u!==undefined);shActs=acts;$('shT').textContent=t;$('shP').textContent=p;$('shNo').textContent=no;
  const btn=(a,i)=>a.main||a.second?`<button class="main ${a.second?'second':''}" data-i="${i}">${esc(a.t)}</button>`:`<button data-i="${i}"><span><b>${esc(a.t)}</b><small>${esc(a.s||'')}</small></span><em>${esc(a.tag||'')}</em></button>`;
  const rows=acts.map((a,i)=>a.main||a.second?'':btn(a,i)).join(''),big=acts.map((a,i)=>a.main||a.second?btn(a,i):'').join('');
  $('shActs').innerHTML=(rows?`<div class="picks">${rows}</div>`:'')+big;
  shBack=document.activeElement;$('veil').hidden=false;$('sheet').scrollTop=0;$('shActs').querySelector('button').focus({preventScroll:true})}
const shut=()=>{$('veil').hidden=true;document.body.classList.remove('opening');shBack?.focus?.({preventScroll:true})};
$('shActs').onclick=e=>{const b=e.target.closest('button');if(b){const a=shActs[b.dataset.i];shut();a.f()}};
$('shNo').onclick=shut;$('veil').onclick=e=>{if(e.target.id==='veil'||e.target.closest('#sheetStage'))shut()};

/* ---------- build exercises ---------- */
/* wrong options must look like the right one: a question among questions, a noun with its article among nouns, a verb
   among verbs, about as long, from the nearest units. Otherwise the shape gives the answer away. */
const shape=x=>x.k==='p'?x.de.endsWith('?'):/^(the|to) /.exec(x.en)?.[1]||'';
function others(x,f,n){const far=y=>Math.abs(y.u-x.u)+(Math.abs(y[f].length-x[f].length)>10?2:0);
  const pool=shuf(ALL.filter(y=>y.k===x.k&&y.de!==x.de&&y.en!==x.en&&shape(y)===shape(x))).sort((a,b)=>far(a)-far(b));
  return[...new Set(pool.map(y=>y[f]))].filter(o=>o!==x[f]).slice(0,n)}
const base=x=>({id:x.de,de:x.de,en:x.en});
const toEn=(x,listen)=>({t:'pick',...base(x),listen,f:'en',opts:shuf([x.en,...others(x,'en',3)]),a:x.en});
const toDe=x=>({t:'pick',...base(x),f:'de',opts:shuf([x.de,...others(x,'de',3)]),a:x.de});
const toks=s=>s.replace(/[.,!?]/g,'').split(' ');
const POOL=[...new Set(ALL.filter(y=>y.k==='p').flatMap(y=>toks(y.de)))];
const build=(x,listen)=>{const a=toks(x.de),low=a.map(s=>s.toLowerCase());return{t:'build',...base(x),listen,a,tiles:shuf([...a,...shuf(POOL.filter(s=>!low.includes(s.toLowerCase()))).slice(0,3)])}};
const blank=x=>{const a=toks(x.de);return{t:'blank',...base(x),a:a.reduce((m,s)=>s.length>m.length?s:m)}};
/* the words of the course sentences by what they can do in a sentence; capitals count (nouns are the capitals left over) */
const KIND={};[
  'heiße wohne spreche möchte habe trinke nehme finde schaue suche verstehe lerne studiere','heißt kommst möchtest bist machst',
  'geht kostet schmeckt fährt fällt funktioniert wohnt kocht hat ist','trinken empfehlen zahlen anprobieren umsteigen helfen wiederholen gehen arbeiten erklären verlaufen',
  'links rechts geradeaus weit allein schwierig fertig klein hoch krank teuer spät alt heiß frei gut','heute morgen gern zusammen allein nur ganz bisschen',
  'zwei drei fünf zehn zwanzig','dieser welchem mein eine einen der den','Brauchen Haben Können Muss Kann Fährt Gehen Ist',
  'Harley Frankfurt Dieburg Berlin Deutsch','Zusammen Langsamer Vielen Freut Ohne Nur Dann Bis Zum Mit Wie Wo Was Wann Woher Von Ich Wir Es Mir Das Der Die Den Dieser Ein Eine Einen Mein Meine Zwei An Sie'
].forEach((l,i)=>l.split(' ').forEach(w=>KIND[w]??=i));
const kind=w=>KIND[w]??(w[0]===w[0].toUpperCase()?'noun':'rest');
/* three wrong words for a gap: the same kind first (learned ones before others), about as long */
function wrongWords(x,a,from){const fit=l=>shuf(l.filter(s=>s.toLowerCase()!==a.toLowerCase()&&!toks(x.de).includes(s)&&(s[0]===s[0].toUpperCase())===(a[0]===a[0].toUpperCase()))).sort((p,q)=>Math.abs(p.length-a.length)-Math.abs(q.length-a.length));
  const same=l=>fit(l.filter(s=>kind(s)===kind(a)));return[...new Set([...shuf(same(from).slice(0,5)),...shuf(same(POOL).slice(0,5)),...fit(from),...fit(POOL)])].slice(0,3)}
const gap=x=>{const b=blank(x);return{...b,t:'gap',opts:shuf([b.a,...wrongWords(x,b.a,POOL)])}};
const hasArt=x=>/^(der|die|das) /.test(x.de),art=x=>({t:'art',...base(x),a:x.de.slice(0,3)});
const match=xs=>({t:'match',pairs:xs.map(x=>[x.de,x.en])});
/* type the whole German word; another word with the same English is right too */
const word=(x,listen)=>({t:'word',...base(x),listen,a:x.de,alt:ALL.filter(y=>y.k===x.k&&y.en===x.en).map(y=>y.de)});
const weakest=()=>shuf([...known()]).sort((a,b)=>strength(a.de)-strength(b.de));
/* harder exercises for stronger items */
function byStrength(x){const s=strength(x.de),p=x.k==='p';
  if(s<2)return pick([toEn,toDe,...(hasArt(x)&&!p?[art]:[])])(x);
  if(s<4)return p?pick([gap,build,y=>toEn(y,true)])(x):toEn(x,true);
  return p?pick([y=>build(y,true),blank])(x):word(x)}
/* check-up: no choices, and bare hides the first letter and the length */
const honest=x=>({...(x.k==='p'?pick([build,blank])(x):word(x)),bare:1});
/* ---------- sentence builder and gaps: new sentences from learned words ----------
   Patterns are listed in NEW_GERMAN.md. Only the masculine article changes in
   the accusative (der to den, ein to einen); der Nachbar is left out of
   accusative patterns because it is a weak noun (den Nachbarn). */
const PEOPLE=new Set(['die Mutter','der Vater','der Bruder','die Schwester','der Freund','der Nachbar','der Professor']);
const nounOf=x=>x.de.slice(4),enNoun=x=>x.en.replace(/^the /,'');
const UNCOUNT=new Set(['coffee','tea','water','milk','sugar','bread','cake','cheese','juice','meat','chicken','fish','salad','soup','rice','money','traffic']);
const enA=x=>{const en=enNoun(x);return UNCOUNT.has(en)?'some '+en:(/^[aeiou]/.test(en)?'an ':'a ')+en};
const mass=x=>UNCOUNT.has(enNoun(x)); // no article in German: Das ist Milch
const accArt=x=>x.de.startsWith('der ')?'den':x.de.slice(0,3);
const einArt=(x,acc)=>x.de.startsWith('die ')?'eine':acc&&x.de.startsWith('der ')?'einen':'ein';
function templateSentence(x){const n=nounOf(x),en=enNoun(x),people=PEOPLE.has(x.de);
  const some=acc=>mass(x)?n:`${einArt(x,acc)} ${n}`;
  const pats=[[`Das ist ${some()}.`,`That is ${mass(x)?en:enA(x)}.`],[`Wo ist ${x.de}?`,`Where is the ${en}?`],
    ...(x.de==='der Nachbar'?[]:[[`Ich sehe ${accArt(x)} ${n}.`,`I see the ${en}.`]]),
    ...(people?[]:[[`Ich brauche ${accArt(x)} ${n}.`,`I need the ${en}.`],[`Ich habe ${some(true)}.`,`I have ${enA(x)}.`],
      [`Ich möchte ${some(true)}.`,`I would like ${enA(x)}.`]])];
  const[de,e]=pick(pats);return{id:x.de,de,en:e}}
function buildSentence(x,preview){const s=templateSentence(x),a=toks(s.de);
  const pool=[...new Set([...known()].flatMap(y=>toks(y.de)))];
  const extra=shuf(pool.filter(w=>!a.some(t=>t.toLowerCase()===w.toLowerCase()))).slice(0,3);
  return{t:'build',id:s.id,de:s.de,en:s.en,preview,a,tiles:shuf([...a,...extra])}}
function gapSentence(x,learned,preview){const n=nounOf(x),en=enNoun(x),kind=pick(mass(x)?['where','verb','noun']:['article','where','verb','noun']);
  if(kind==='article'){const a=einArt(x);return{t:'gap',id:x.de,de:`Das ist ${a} ${n}.`,en:`That is ${enA(x)}.`,preview,a,opts:shuf(['ein','eine','einen','der'])}}
  if(kind==='where'){const a=x.de.slice(0,3);return{t:'gap',id:x.de,de:`Wo ist ${a} ${n}?`,en:`Where is the ${en}?`,preview,a,opts:shuf(['der','die','das','den'])}}
  if(kind==='verb'&&!PEOPLE.has(x.de)&&x.de!=='der Nachbar'){const[v,e]=pick([['sehe','see'],['brauche','need'],['habe','have']]);
    return{t:'gap',id:x.de,de:`Ich ${v} ${accArt(x)} ${n}.`,en:`I ${e} the ${en}.`,preview,a:v,opts:shuf(['sehe','brauche','habe','möchte'])}}
  const others=shuf(learned.filter(y=>hasArt(y)&&y.de!==x.de)).slice(0,3).map(nounOf);
  return{t:'gap',id:x.de,de:`Ich sehe ${accArt(x)} ${n}.`,en:`I see the ${en}.`,preview,a:n,opts:shuf([n,...others])}}
function gapPhrase(x,learned,preview){const b=blank(x);
  return{...b,t:'gap',preview,opts:shuf([b.a,...wrongWords(x,b.a,learned.filter(y=>y.k==='p').flatMap(y=>toks(y.de)))])}}
/* u is a unit number, or the name of a mode; then l holds what the mode needs */
function make(u,l){
  if(u==='review'){const d=dueItems();return shuf((d.length?d:weakest()).slice(0,15)).map(byStrength)}
  if(u==='check')return shuf([...known()]).slice(0,12).map(honest);
  if(u==='cards'){const d=dueItems(),deck=known().size?[...d,...weakest().filter(x=>!d.includes(x))].slice(0,20):slice(0,0);
    return deck.map(x=>({t:'card',preview:!known().size,...base(x)}))}
  if(u==='builder'||u==='gaps'){const kn=[...known()],preview=!kn.length,pool=preview?slice(0,3):kn;
    const nouns=shuf(pool.filter(hasArt)).sort((a,b)=>strength(a.de)-strength(b.de));
    const phrases=shuf(pool.filter(x=>x.k==='p'));
    if(u==='builder')return shuf([...nouns.slice(0,5).map(x=>buildSentence(x,preview)),
      ...phrases.slice(0,3).map(x=>({...build(x),preview}))]).slice(0,8);
    return shuf([...nouns.slice(0,4).map(x=>gapSentence(x,pool,preview)),
      ...phrases.slice(0,4).map(x=>gapPhrase(x,pool,preview))]).slice(0,8)}
  if(u==='misses')return shuf(l.map(k=>BY[k]).filter(Boolean)).map(x=>x.k==='p'?build(x):word(x));
  if(u==='unit')return shuf([...known()].filter(x=>x.u===l)).slice(0,15).map(byStrength);
  if(u==='hard')return shuf(slice(l.u,l.l)).map(x=>x.k==='p'?pick([build,y=>build(y,true),blank])(x):pick([word,y=>word(y,true)])(x));
  const kn=[...known()],pool=kn.length?kn:slice(0,3),W=shuf(pool.filter(x=>x.k==='w')),F=shuf(pool.filter(x=>x.k==='p'));
  if(u==='weak'){const it=shuf(Object.keys(P.weak).map(k=>BY[k]).filter(Boolean)).slice(0,8);return shuf(it.flatMap(x=>x.k==='p'?[build(x),toEn(x,true)]:[toDe(x),hasArt(x)?art(x):toEn(x,true)]))}
  if(u==='listen')return shuf([...W.slice(0,5).map(x=>toEn(x,true)),...F.slice(0,3).map(x=>toEn(x,true)),...F.slice(3,7).map(x=>build(x,true))]);
  if(u==='art'){const n=W.filter(hasArt);return(n.length>5?n:shuf([...n,...ALL.filter(x=>hasArt(x)&&x.k==='w'&&!n.includes(x)&&x.u<3)])).slice(0,12).map(art)}
  if(u==='type')return F.slice(0,8).map(blank);
  if(u==='rush'){const big=W.length>9?W:ALL.filter(x=>x.k==='w'&&x.u<2);return Array.from({length:30},()=>match(shuf(big).slice(0,4)))}
  const it=slice(u,l);let w=it.filter(x=>x.k==='w'),p=it.filter(x=>x.k==='p');
  if(l===3){w=shuf(w);p=shuf(p);const n=w.filter(hasArt);
    return[match(w.slice(0,5)),toDe(w[5]),build(p[0]),toEn(w[6],true),...n.slice(0,2).map(art),build(p[1],true),blank(p[2]),toEn(p[3],true),build(p[4]),match(w.slice(7,12)),blank(p[5]),build(p[6],true),toDe(p[7])]}
  const n=shuf(w.filter(hasArt)),old=l?U[u].w.slice(0,l*4).map(x=>BY[x[0]]):[];
  return[{t:'new',items:w.map(x=>[x.de,x.en]),tip:l?'':U[u].tip},toEn(w[0]),toEn(w[1]),toDe(w[2]),toEn(w[3],true),...n.slice(0,2).map(art),match(shuf([...w,...shuf(old)].slice(0,5))),
    {t:'new',items:p.map(x=>[x.de,x.en]),tip:''},toEn(p[0]),build(p[0]),build(p[1]),toEn(p[1],true),toDe(p[2]),build(p[2],true),gap(p[0]),build(p[2])]}

/* ---------- run ---------- */
let tick=0;
function begin(u,l=0){const q=make(u,l);if(!q.length)return go('practice');pauseListen();q.flatMap(x=>x.items||x.pairs||[[x.de]]).slice(0,60).forEach(x=>fetchClip(BY[x[0]]));L={u,l,q,i:0,right:0,tried:0,combo:0,miss:{},seen:{},pairs:0,left:u==='rush'?60:0};show('lesson');H().mood('look');timer();step()}
function timer(){clearInterval(tick);$('clock').hidden=!L.left;if(!L.left)return;$('clock').textContent=L.left;tick=setInterval(()=>{if(!L||L.u!=='rush')return clearInterval(tick);if(document.hidden)return;L.left--;$('clock').textContent=L.left;$('prog').style.width=L.left/60*100+'%';if(L.left<=0){clearInterval(tick);finish()}},1000)}
function step(){if(L.i>=L.q.length)return finish();cur=L.q[L.i];locked=false;given=null;const rush=L.u==='rush';
  $('prog').style.width=(rush?L.left/60:L.i/L.q.length)*100+'%';$('foot').className='';$('foot').hidden=rush||cur.t==='card';$('fb').hidden=true;$('check').textContent=cur.t==='new'?'Got it':'Check';$('check').disabled=cur.t!=='new';
  draw();$('body').scrollTop=0;if(!still.matches)for(const[e,d]of[[$('ask'),0],[$('ex'),60]])e.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:360,delay:d,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});if((cur.t==='pick'&&cur.f==='en')||cur.listen||(cur.t==='card'&&!P.set.cards))speak(cur.de)}
function ask(label,big,snd,tip){$('ask').innerHTML=`<small>${label}</small>${big?`<b class="${tip?'tip':''}">${esc(big)}</b>`:''}${snd?`<div class="snd"><button data-s="0" aria-label="Listen">${ic(I.spk)}</button><button data-s="1">Slower</button></div>`:''}`}
$('ask').onclick=e=>{const b=e.target.closest('[data-s]');if(b&&cur)speak(cur.de,+b.dataset.s)};
const mute=c=>c.listen?`<button class="link" data-mute>Can't listen now</button>`:'';
function draw(){const c=cur,E=$('ex');
  if(c.t==='new'){c.tip?ask("Harley's tip",c.tip,0,1):ask('New for you','Tap each one to hear it.',0,1);E.innerHTML=`<div class="new">${c.items.map(x=>`<button data-de="${esc(x[0])}">${ic(I.spk)}<span><b lang="de">${esc(x[0])}</b><em>${esc(x[1])}</em></span></button>`).join('')}</div>`}
  if(c.t==='pick'){c.f==='de'?ask('How do you say this?',c.en):c.listen?ask('What did you hear?','',1):ask('What does this mean?',c.de,1);E.innerHTML=`<div class="opts">${c.opts.map(o=>`<button class="opt" data-o="${esc(o)}">${esc(o.replace(/[.!]$/,''))}</button>`).join('')}</div>`+mute(c)}
  if(c.t==='art'){ask('der, die or das?',c.en);E.innerHTML=`<p class="sent"><u>____</u> ${esc(c.de.slice(4))}</p><div class="opts three">${['der','die','das'].map(o=>`<button class="opt" data-o="${o}">${o}</button>`).join('')}</div>`}
  if(c.t==='build'){c.listen?ask('Build what you hear','',1):ask('Say it in German',c.en);given=[];E.innerHTML=`<div id="ans"></div><div class="tiles">${c.tiles.map((s,i)=>`<button class="tile" data-t="${i}">${esc(s)}</button>`).join('')}</div>`+mute(c)}
  if(c.t==='gap'){ask('Pick the missing word',c.en);const i=c.de.indexOf(c.a);E.innerHTML=`<p class="sent">${esc(c.de.slice(0,i))}<u>_____</u>${esc(c.de.slice(i+c.a.length))}</p><div class="opts gaps">${c.opts.map(o=>`<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`}
  if(c.t==='card')drawCard(false);
  if(c.t==='blank'||c.t==='word'){const w=c.t==='word',n=w&&hasArt(c)?4:0,a=w?c.de.slice(0,n):c.de.slice(0,c.de.indexOf(c.a)),m=c.a.slice(n);
    c.listen?ask('Type what you hear','',1):ask(w?'Type it in German'+(n?', with der, die or das':''):'Type the missing word',c.en);
    E.innerHTML=`<p class="sent">${n?'___ ':esc(a)}<u>${c.bare?'_____':esc(m[0])+(m.slice(1).replace(/[^ ]/g,'_')||'_')}</u>${esc(c.de.slice(a.length+m.length))}</p><input id="typed" lang="de" aria-label="${w?'German word':'Missing word'}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Tap here and type the whole word"><p class="hint">No German keyboard? Add these letters:</p><div class="keys">${[...'äöüß'].map(k=>`<button data-k="${k}">${k}</button>`).join('')}</div>`;
    $('typed').oninput=()=>{$('check').disabled=!$('typed').value.trim()};if(c.listen)E.innerHTML+=mute(c)}
  if(c.t==='match'){L.u==='rush'?ask('60-second rush',`${L.pairs} pairs`):ask('Match the pairs','Tap one on each side.',0,1);given={left:c.pairs.length,sel:null};const A=shuf(c.pairs),B=shuf(c.pairs);
    E.innerHTML=`<div class="pairs">${A.map((x,i)=>`<button class="opt" data-m="${esc(x[0])}" data-g>${esc(x[0])}</button><button class="opt" data-m="${esc(B[i][0])}">${esc(B[i][1])}</button>`).join('')}</div>`}}
/* flashcards: tap to flip, then a button or a swipe */
function drawCard(open){given={open};const en=!!P.set.cards,g=`<b lang="de">${esc(cur.de)}</b><button data-de="${esc(cur.de)}" aria-label="Listen">${ic(I.spk)}</button>`,x=`<b>${esc(cur.en)}</b>`;
  ask(`Card ${L.i+1} of ${L.q.length}`);
  const st=strength(cur.de);
  $('ex').innerHTML=`<div id="cards"><div class="seg"><button data-front="0" aria-pressed="${!en}">German first</button><button data-front="1" aria-pressed="${en}">English first</button></div><div id="card" role="button" tabindex="0">${en?x:g}${open?'<hr>'+(en?g:x)+(st>=0?`<small>${strengthLabel(st)} · strength ${st} of 5</small>`:'<small>Preview</small>'):'<small>Tap to flip</small>'}</div><div class="two"><button class="opt" data-got="0" ${open?'':'disabled'}>Not yet</button><button class="opt" data-got="1" ${open?'':'disabled'}>Got it</button></div></div>`}
function flip(){const open=!given.open;drawCard(open);$('card').focus({preventScroll:true});if(open&&P.set.cards)speak(cur.de)}
function gotCard(ok){if(cur.preview){L.tried++;if(ok)L.right++}else grade(cur.id,ok);if(!ok)tone([330,250],.07);H().mood(ok?'happy':'sad');L.i++;step()}
let drag=null;
$('ex').addEventListener('pointerdown',e=>{const c=e.target.closest('#card');if(!c||e.target.closest('button')||!e.isPrimary)return;drag={c,x:e.clientX,y:e.clientY,id:e.pointerId};try{c.setPointerCapture(e.pointerId)}catch(_){}});
$('ex').addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){const dx=e.clientX-drag.x;drag.c.style.transform=`translateX(${dx}px) rotate(${dx/25}deg)`}});
$('ex').addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;const{c,x,y}=drag,dx=e.clientX-x;drag=null;c.style.transform='';if(!L||cur?.t!=='card'||!c.isConnected)return;
  if(Math.abs(dx)>70)given.open?gotCard(dx>0):flip();else if(Math.hypot(dx,e.clientY-y)<10)flip()});
$('ex').addEventListener('pointercancel',()=>{if(drag)drag.c.style.transform='';drag=null});
$('ex').addEventListener('keydown',e=>{if(e.target.id==='card'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();flip()}});
$('ex').onclick=e=>{const b=e.target.closest('button');if(!b||!cur||!L)return;const d=b.dataset;
  if(d.de)return void speak(d.de);if(locked)return;
  if(d.front){P.set.cards=+d.front;save();return drawCard(false)}
  if(d.got)return gotCard(d.got==='1');
  if('mute'in d){cur.listen=false;$('check').disabled=true;return draw()}
  if(d.k){const t=$('typed');t.value+=d.k;t.oninput();t.focus();return}
  if(d.o!==undefined){given=d.o;$('ex').querySelectorAll('.opt').forEach(x=>x.classList.toggle('sel',x===b));$('check').disabled=false;if(cur.f==='de')speak(given);return}
  if(d.t!==undefined){const i=+d.t;given=given.includes(i)?given.filter(x=>x!==i):[...given,i];$('ans').innerHTML=given.map(j=>`<button class="tile" data-t="${j}">${esc(cur.tiles[j])}</button>`).join('');
    $('ex').querySelectorAll('.tiles .tile').forEach(x=>x.classList.toggle('used',given.includes(+x.dataset.t)));$('check').disabled=!given.length;return}
  if(d.m!==undefined){if(b.classList.contains('gone')||b.classList.contains('ok'))return;const rush=L.u==='rush',g='g'in d,s=given.sel;if(g&&!rush)speak(d.m);
    if(!s||('g'in s.dataset)===g){s?.classList.remove('sel');b.classList.add('sel');given.sel=b;return}
    s.classList.remove('sel');given.sel=null;const ok=s.dataset.m===d.m;
    for(const x of[s,b]){x.classList.add(ok?'ok':'bad');setTimeout(()=>{x.classList.remove('ok','bad');if(ok)x.classList.add('gone')},rush?200:400)}
    if(ok){L.pairs++;if(rush)$('ask').querySelector('b').textContent=L.pairs+' pairs';if(!--given.left)rush?setTimeout(()=>{if(L){L.i++;step()}},260):result(true)}else{tone([260],.12);H().mood('sad')}}};
const norm=s=>s.trim().replace(/\s+/g,' ').toLowerCase().replace(/[.,!?]/g,'').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss'),plain=s=>norm(s).replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u');
/* one graded answer; only the first one per item and round counts for memory */
function grade(id,ok){L.tried++;L.combo=ok?L.combo+1:0;if(!L.seen[id]){L.seen[id]=1;memAnswer(id,ok)}
  if(ok){L.right++;if(!L.miss[id]&&P.weak[id]&&--P.weak[id]<=0)delete P.weak[id]}else{L.miss[id]=1;P.weak[id]=2}save()}
function result(ok,note){locked=true;const c=cur;
  if(c.t!=='match'){if(c.preview){L.tried++;if(ok)L.right++}else grade(c.id,ok);if(!ok&&L.u!=='check'&&!c.preview)L.q.push(c)}
  H().mood(ok?'happy':'sad');if(!ok)tone([330,250],.1);$('foot').className=ok?'ok':'bad';$('fb').hidden=false;
  $('fb').innerHTML=esc(ok&&L.combo&&L.combo%5===0?`${L.combo} in a row. Show-off.`:pick(ok?LINES.ok:LINES.bad))+(c.t==='match'?'':`<span>${note||''}<bdi lang="de">${esc(c.de)}</bdi><br>${esc(c.en)}</span>`);
  $('ex').querySelectorAll('[data-o]').forEach(x=>{if(x.dataset.o===c.a)x.classList.add('ok');else if(x.classList.contains('sel'))x.classList.add('bad')});
  $('check').textContent='Continue';$('check').disabled=false;if(c.t!=='match'&&!(ok&&c.t==='pick'))speak(c.de)}
$('check').onclick=()=>{if(!L)return;if(cur.t==='new'||locked){L.i++;return step()}
  if(cur.t==='build')return result(given.map(i=>cur.tiles[i]).join(' ')===cur.a.join(' '));
  if(cur.t==='blank'||cur.t==='word'){const v=$('typed').value,as=cur.alt||[cur.a];$('typed').blur();const ok=as.some(a=>norm(v)===norm(a)),near=!ok&&as.some(a=>plain(v)===plain(a));return result(ok||near,near?'Watch the dots on the vowel: ':'')}
  result(given===cur.a)};
function countUp(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.querySelectorAll('#endN b').forEach(el=>{const m=el.textContent.match(/^(\+?)(\d+)(%?)$/);if(!m)return;
    const target=+m[2],t0=performance.now();
    const tick=t=>{const p=Math.min(1,(t-t0)/700),e=1-Math.pow(1-p,3);
      el.textContent=m[1]+Math.round(target*e)+m[3];if(p<1)requestAnimationFrame(tick)};
    requestAnimationFrame(tick)})}
function finish(){const rush=L.u==='rush',check=L.u==='check',cards=L.u==='cards',n=L.q.length,miss=check||cards?Object.keys(L.miss):[],acc=L.tried?L.right/L.tried:1,x=rush?Math.ceil(L.pairs/2):10+Math.round(acc*10),old=P.rush;if(x)earn(x);
  if(typeof L.u==='number'){const k=L.u+'-'+L.l;P.done[k]=(P.done[k]||0)+1;P.lessonDay=day();memLearn(slice(L.u,L.l));if(acc===1)P.perfect++}if(rush)P.rush=Math.max(P.rush,L.pairs);save();
  $('endT').textContent=rush?(L.pairs>old?'New best!':"Time's up"):typeof L.u==='number'?'Lesson complete':check?(L.right===n?'You know it.':L.right>=n*.75?'Nearly there.':"Not yet. That's what this was for."):cards?'Cards done':'Practice complete';
  $('endN').innerHTML=nums([['+'+x,'XP'],rush?[L.pairs,'pairs']:check||cards?[L.right+'/'+n,check?'correct':'got it']:[Math.round(acc*100)+'%','correct'],[streakNow(),'day streak']]);
  $('endMiss').hidden=$('endFix').hidden=!miss.length;$('endMiss').innerHTML=miss.map(k=>`<button class="row" data-de="${esc(k)}">${ic(I.spk)}<span><b lang="de">${esc(k)}</b><em>${esc(BY[k].en)}</em></span></button>`).join('');$('endFix').onclick=()=>begin('misses',miss);
  /* a finished lesson: the chapter's object comes to her, its line gets one step longer, and one sentence is yours */
  const u=typeof L.u==='number'?L.u:L.u==='hard'?L.l.u:L.u==='unit'?L.l:undefined,step=typeof L.u==='number'?L.l:-1,got=step<0?null:shuf(slice(u,step).filter(x=>x.k==='p'))[0];
  setObj($('endObj'),u);$('endCh').hidden=u===undefined;if(u!==undefined){$('endCh').querySelector('span').textContent=U[u].t;$('endCh').querySelector('.steps').innerHTML=[0,1,2,3].map(l=>`<i class="${l===step?'just':P.done[u+'-'+l]?'done':''}"></i>`).join('')}
  $('endSay').hidden=!got;if(got){$('endSay').dataset.de=got.de;$('endSay').querySelector('b').textContent=got.de;$('endSay').querySelector('em').textContent=got.en}
  const low=check&&L.right<n*.75;L=null;cur=null;show('end');countUp();document.querySelectorAll('.halo').forEach(b=>b.remove());
  if(low){say('Now we know what to practise.');H().mood('look');return}
  say(pick(LINES.end));setTimeout(()=>H().mood('party'),still.matches?0:550);tone([523,659,784,1047],.13);
  $('slotEnd').insertAdjacentHTML('afterbegin','<i class="halo"></i>')}
$('endSay').onclick=()=>speak($('endSay').dataset.de);
$('endMiss').onclick=e=>{const b=e.target.closest('[data-de]');if(b)speak(b.dataset.de)};
$('endGo').onclick=()=>{$('end').hidden=true;go(view);if(view==='learn')$('learn').scrollTop=0};
$('quit').onclick=()=>sheet('Leave this round?',"You'll lose the progress in it. The mistakes stay saved.",[{t:'Leave',main:1,f:()=>{clearInterval(tick);hush();go(view);say("Fine, later. I'll wait here.")}}]);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('veil').hidden)return shut();if(!L||!$('veil').hidden)return;if(e.key==='Enter'&&!$('check').disabled&&!$('foot').hidden&&e.target.id!=='quit'&&!e.target.closest('#ask')){e.preventDefault();$('check').click()}
  else if(/^[1-4]$/.test(e.key)&&e.target.id!=='typed')$('ex').querySelectorAll('[data-o]')[e.key-1]?.click()});

/* an update of the page must not lose a round in progress */
const hot=window.claude?.hot;hot?.snapshot?.(()=>({view,L:L&&locked?{...L,i:L.i+1}:L})); // an answered question is not asked again
go('learn');
const resume=d=>{if(['listen','practice','words','me'].includes(d?.view))go(d.view);if(d?.L?.q?.length){pauseListen();L=d.L;L.seen??={};show('lesson');timer();step()}};
hot?.ready?hot.ready(resume):resume(hot?.data);

/* offline: sw.js saves the files, the You screen shows how far it is. "var", because me() can run before this line */
var offReg,offText,offTimer;
function offline(){const el=$('offline');if(el)el.textContent=offText||'';clearTimeout(offTimer);
  const w=offReg&&(offReg.installing||offReg.waiting||offReg.active);if(!w)return;
  const ch=new MessageChannel(),cdn=performance.getEntriesByType('resource').map(r=>r.name).filter(u=>/^https:/.test(u));
  ch.port1.onmessage=({data:{done,total}})=>{ch.port1.close();offText=done>=total?'Ready offline':`Saving for offline: ${Math.floor(done/total*100)}%`;const now=$('offline');if(now)now.textContent=offText};
  w.postMessage({ask:'state',cdn},[ch.port2]);
  if(view==='me'&&offText!=='Ready offline')offTimer=setTimeout(offline,1500)}
(async()=>{try{
  if(!(location.hostname.endsWith('github.io')||location.hostname==='localhost')||!navigator.serviceWorker)throw 0;
  offText='Saving for offline: 0%';offline();
  if(document.readyState!=='complete')await new Promise(ok=>addEventListener('load',ok,{once:true}));
  offReg=await navigator.serviceWorker.register('sw.js');offline();
  await navigator.serviceWorker.ready;offline()
}catch{offReg=null;offText='Not available here';offline()}})();
