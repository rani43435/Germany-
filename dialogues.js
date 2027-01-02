/* ---------- dialogues: short real-life scenes with Harley ----------
   Read and hear them line by line, then take one role and build your lines.
   Every new German sentence is listed in NEW_GERMAN.md with its source check.
   Lines are recorded (voice/dialogues.json, two speakers); a line without a clip uses the device voice.
   The lines live in dialogue-data.js. */

let DG=null;
const dlgById=id=>DIALOGUES.find(d=>d.id===id);
function openDialogues(){pauseListen();L=null;DG=null;view='practice';show('scene');say('Real life, in small pieces.');
  $('sceneTitle').textContent='Dialogues';$('sceneSub').textContent='Hear a scene line by line, then take one role.';
  $('sceneBody').innerHTML=DLG_CHAPTERS.map((name,c)=>`<h3 class="dlgchap">Chapter ${c+1}: ${esc(name)}</h3><div class="modes dlglist">`+DIALOGUES.filter(d=>d.c===c).map(d=>{
    const best=P.dlg?.[d.id];
    return`<button class="mode" data-dlg="${d.id}"><span><b>${esc(d.t)}</b><em>${esc(d.s)}</em></span><em class="dlgbest">${best!==undefined?best+'%':'New'}</em></button>`}).join('')+'</div>').join('');
  $('sceneFoot').innerHTML='';$('sceneBody').scrollTop=0}
function openDialogue(id){const d=dlgById(id);if(!d)return;
  DG={d,mode:'read',role:'y',i:-1,playing:false,token:0,english:true,right:0,tried:0,answer:[],checked:false};
  show('scene');renderDialogue();say(d.t+'. Tap a line to hear it.')}
function lineHTML(d,i,opts={}){const[who,de,en]=d.lines[i];
  return`<div class="dlg-line ${who==='y'?'you':'harley'} ${opts.cls||''}" data-line="${i}">
    <small>${who==='y'?'You':'Harley'}</small>
    <button class="dlg-say" data-say="${i}" aria-label="Listen to this line">${ic(I.spk)}</button>
    <b lang="de">${esc(de)}</b>${DG.english?`<em>${esc(en)}</em>`:''}</div>`}
function renderDialogue(){const d=DG.d;$('sceneTitle').textContent=d.t;$('sceneSub').textContent=d.s;
  $('sceneBody').innerHTML=`<div class="seg dlgseg" role="group" aria-label="English translation">
      <button data-en="1" aria-pressed="${DG.english}">English on</button>
      <button data-en="0" aria-pressed="${!DG.english}">English off</button></div>
    <div class="dlg">${d.lines.map((_,i)=>lineHTML(d,i,{cls:i===DG.i?'now':''})).join('')}</div>`;
  $('sceneFoot').innerHTML=DG.playing
    ?'<button class="main second" id="dlgStop">Stop</button>'
    :`<button class="main" id="dlgPlay">Play line by line</button>
      <div class="seg dlgseg" role="group" aria-label="Your role">
        <button data-role="y" aria-pressed="${DG.role==='y'}">I am the visitor</button>
        <button data-role="h" aria-pressed="${DG.role==='h'}">I am Harley</button></div>
      <button class="main second" id="dlgRole">Take the role</button>
      <button class="link" id="dlgBack">All dialogues</button>`}
async function playDialogue(){if(!DG)return;const token=++DG.token;DG.playing=true;renderDialogue();
  for(let i=0;i<DG.d.lines.length;i++){if(!DG||DG.token!==token)return;
    DG.i=i;renderDialogue();
    document.querySelector(`[data-line="${i}"]`)?.scrollIntoView({block:'center',behavior:'smooth'});
    H().mood('look');await speakText(DG.d.lines[i][1],'de',DG.d.lines[i][0]);
    await new Promise(r=>setTimeout(r,350))}
  if(DG&&DG.token===token){DG.playing=false;DG.i=-1;renderDialogue();say('Your turn. Take a role.')}}
function stopDialogue(){if(DG){DG.token++;DG.playing=false;DG.i=-1}hush();if(DG&&DG.mode==='read')renderDialogue()}

/* ---------- take a role: Harley speaks, you build your lines ---------- */
function startRole(){DG.mode='role';DG.i=0;DG.right=0;DG.tried=0;DG.token++;hush();roleStep()}
function roleTiles(de){const a=toks(de),pool=[...new Set(DG.d.lines.flatMap(l=>toks(l[1])))];
  const extra=shuf(pool.filter(w=>!a.some(x=>x.toLowerCase()===w.toLowerCase()))).slice(0,3);
  return shuf([...a,...extra])}
async function roleStep(){const d=DG.d;
  if(DG.i>=d.lines.length)return finishDialogue();
  const[who,de,en]=d.lines[DG.i];
  $('sceneTitle').textContent=d.t;
  $('sceneSub').textContent=`Line ${DG.i+1} of ${d.lines.length} · you are ${DG.role==='y'?'the visitor':'Harley'}`;
  const past=d.lines.slice(0,DG.i).map((_,i)=>lineHTML(d,i)).join('');
  if(who!==DG.role){DG.answer=[];DG.checked=false;
    $('sceneBody').innerHTML=`<div class="dlg">${past}${lineHTML(d,DG.i,{cls:'now'})}</div>`;
    $('sceneFoot').innerHTML='<button class="main" id="dlgNext">Continue</button>';
    $('sceneBody').scrollTop=$('sceneBody').scrollHeight;
    const token=DG.token;await speakText(de,'de',who);
    if(DG&&DG.token===token&&DG.mode==='role')$('dlgNext')?.focus({preventScroll:true});
    return}
  DG.tiles=roleTiles(de);DG.answer=[];DG.checked=false;
  $('sceneBody').innerHTML=`<div class="dlg">${past}</div>
    <div class="dlg-prompt"><small>Your line, in German</small><b>${esc(en)}</b></div>
    <div id="ans"></div>
    <div class="tiles">${DG.tiles.map((s,i)=>`<button class="tile" data-t="${i}">${esc(s)}</button>`).join('')}</div>
    <p class="dlg-fb" id="dlgFb" hidden></p>`;
  $('sceneFoot').innerHTML='<button class="main" id="dlgCheck" disabled>Check</button>';
  $('sceneBody').scrollTop=$('sceneBody').scrollHeight;
  const ask=document.querySelector('.dlg-prompt'),over=ask.getBoundingClientRect().top-$('sceneBody').getBoundingClientRect().top;
  if(over<0)$('sceneBody').scrollTop+=over-8}
function checkRole(){const[who,de,en]=DG.d.lines[DG.i];
  if(DG.checked){DG.i++;return roleStep()}
  const said=DG.answer.map(i=>DG.tiles[i]).join(' '),want=toks(de).join(' ');
  const ok=said.toLowerCase()===want.toLowerCase();
  DG.tried++;if(ok)DG.right++;DG.checked=true;
  const fb=$('dlgFb');fb.hidden=false;fb.className='dlg-fb '+(ok?'ok':'bad');
  fb.innerHTML=`${esc(ok?pick(LINES.ok):pick(LINES.bad))}<span><bdi lang="de">${esc(de)}</bdi><br>${esc(en)}</span>`;
  H().mood(ok?'happy':'sad');tone(ok?[660,880]:[330,250],.09);speakText(de,'de',who);
  $('dlgCheck').textContent='Continue';$('sceneBody').scrollTop=$('sceneBody').scrollHeight}
/* three lines worth keeping: they join the review list as new, due tomorrow */
function keepHTML(d){const items=dlgReview(d),all=items.every(x=>P.mem[x.de]);
  return`<section class="dlg-keep"><h3>${all?'In your review':'Worth keeping'}</h3>
    ${items.map(x=>`<p><b lang="de">${esc(x.de)}</b><em>${esc(x.en)}</em></p>`).join('')}
    ${all?'<p class="dlg-note">They come back when it is time.</p>':'<button class="main second" id="dlgKeepBtn">Add to my review</button>'}</section>`}
function finishDialogue(){const d=DG.d,n=DG.tried||1,acc=DG.right/n,score=Math.round(acc*100);
  const first=P.dlg?.[d.id]===undefined;
  P.dlg=P.dlg||{};P.dlg[d.id]=Math.max(P.dlg[d.id]||0,score);
  const xp=first?10+Math.round(acc*10):5;earn(xp);save();
  topBar();
  $('sceneTitle').textContent=d.t;$('sceneSub').textContent='Scene complete.';
  $('sceneBody').innerHTML=`<div class="dlg-done"><b>${score}%</b><p>${DG.right} of ${n} lines right · +${xp} XP</p>
    <p class="dlg-note">${score===100?'Word for word. Harley is impressed, quietly.':score>=60?'That would work in real life.':'Hear it again, then take the other role.'}</p></div>
    <div id="dlgKeep">${keepHTML(d)}</div>
    <div class="dlg">${d.lines.map((_,i)=>lineHTML(d,i)).join('')}</div>`;
  $('sceneFoot').innerHTML=`<button class="main" id="dlgAgain">Take the other role</button>
    <button class="main second" id="dlgBack">All dialogues</button>`;
  DG.mode='done';say(pick(LINES.end));H().mood('party');tone([523,659,784,1047],.13);
  $('sceneBody').scrollTop=0}

$('sceneBody').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='dlgKeepBtn'&&DG){memLearn(dlgReview(DG.d));save();$('dlgKeep').innerHTML=keepHTML(DG.d);tone([660,880],.09);return say('Kept. I will ask you tomorrow.')}
  if(b.dataset.dlg)return openDialogue(b.dataset.dlg);
  if(b.dataset.en!==undefined&&DG){DG.english=b.dataset.en==='1';return renderDialogue()}
  if(b.dataset.say!==undefined&&DG){stopDialogue();const i=+b.dataset.say;DG.i=i;renderDialogue();
    speakText(DG.d.lines[i][1],'de',DG.d.lines[i][0]).then(()=>{if(DG&&!DG.playing){DG.i=-1;renderDialogue()}});return}
  if(b.dataset.t!==undefined&&DG&&DG.mode==='role'&&!DG.checked){const i=+b.dataset.t;
    DG.answer=DG.answer.includes(i)?DG.answer.filter(x=>x!==i):[...DG.answer,i];tone([500],.05);
    $('ans').innerHTML=DG.answer.map(j=>`<button class="tile" data-t="${j}">${esc(DG.tiles[j])}</button>`).join('');
    document.querySelectorAll('#sceneBody .tiles .tile').forEach(x=>x.classList.toggle('used',DG.answer.includes(+x.dataset.t)));
    $('dlgCheck').disabled=!DG.answer.length}});
$('sceneFoot').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!DG)return;
  if(b.id==='dlgPlay')playDialogue();
  else if(b.id==='dlgStop')stopDialogue();
  else if(b.id==='dlgBack'){stopDialogue();openDialogues()}
  else if(b.id==='dlgRole')startRole();
  else if(b.id==='dlgNext'){DG.i++;roleStep()}
  else if(b.id==='dlgCheck')checkRole();
  else if(b.id==='dlgAgain'){DG.role=DG.role==='y'?'h':'y';startRole()}
  else if(b.dataset.role){DG.role=b.dataset.role;renderDialogue()}});
$('sceneQuit').addEventListener('click',()=>{stopDialogue();DG=null;go('practice')});
