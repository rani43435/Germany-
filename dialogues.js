/* ---------- dialogues: short real-life scenes with Harley ----------
   Read and hear them line by line, then take one role and build your lines.
   Every new German sentence is listed in NEW_GERMAN.md with its source check.
   Lines are spoken with the device voice (no recorded clips for these yet). */
const DIALOGUES=[
{id:'train',t:'At the station',s:'You ask about the next train to Frankfurt.',lines:[
 ['h','Guten Tag! Kann ich Ihnen helfen?','Hello! Can I help you?'],
 ['y','Ja, bitte. Wann fährt der nächste Zug nach Frankfurt?','Yes, please. When does the next train to Frankfurt leave?'],
 ['h','Der nächste Zug fährt um zehn Uhr von Gleis drei.','The next train leaves at ten o’clock from platform three.'],
 ['y','Muss ich umsteigen?','Do I have to change trains?'],
 ['h','Nein, der Zug fährt direkt.','No, the train goes direct.'],
 ['y','Ist der Zug pünktlich?','Is the train on time?'],
 ['h','Er hat fünf Minuten Verspätung.','It is five minutes late.'],
 ['y','Kein Problem. Wo ist Gleis drei?','No problem. Where is platform three?'],
 ['h','Gehen Sie geradeaus und dann nach links.','Go straight ahead and then turn left.'],
 ['y','Vielen Dank!','Thank you very much!']]},
{id:'bakery',t:'At the bakery',s:'Breakfast, ordered politely.',lines:[
 ['h','Guten Morgen! Was darf es sein?','Good morning! What can I get you?'],
 ['y','Ich möchte zwei Brötchen und ein Brot, bitte.','I would like two rolls and a loaf of bread, please.'],
 ['h','Gern. Möchten Sie auch Kuchen?','Gladly. Would you like cake as well?'],
 ['y','Ja, ein Stück Kuchen, bitte.','Yes, a piece of cake, please.'],
 ['h','Das macht sechs Euro fünfzig.','That comes to six euros fifty.'],
 ['y','Kann ich mit Karte zahlen?','Can I pay by card?'],
 ['h','Ja, natürlich.','Yes, of course.'],
 ['y','Danke schön. Auf Wiedersehen!','Thank you. Goodbye!']]},
{id:'doctor',t:'At the doctor’s',s:'You have an appointment and a headache.',lines:[
 ['h','Guten Tag. Haben Sie einen Termin?','Hello. Do you have an appointment?'],
 ['y','Ja, ich habe einen Termin um neun Uhr.','Yes, I have an appointment at nine o’clock.'],
 ['h','Was fehlt Ihnen?','What is wrong?'],
 ['y','Ich habe Kopfschmerzen und Fieber.','I have a headache and a fever.'],
 ['h','Seit wann?','Since when?'],
 ['y','Seit gestern Abend.','Since yesterday evening.'],
 ['h','Trinken Sie viel Wasser und schlafen Sie viel.','Drink plenty of water and sleep a lot.'],
 ['y','Brauche ich ein Rezept?','Do I need a prescription?'],
 ['h','Ja, hier ist ein Rezept für Sie.','Yes, here is a prescription for you.'],
 ['y','Vielen Dank!','Thank you very much!']]},
{id:'university',t:'At the university office',s:'A question about your exam.',lines:[
 ['h','Guten Tag. Wie kann ich Ihnen helfen?','Hello. How can I help you?'],
 ['y','Ich habe eine Frage zu meiner Prüfung.','I have a question about my exam.'],
 ['h','Wann ist die Prüfung?','When is the exam?'],
 ['y','Am Freitag um zehn Uhr.','On Friday at ten o’clock.'],
 ['h','Und was ist das Problem?','And what is the problem?'],
 ['y','Ich bin am Freitag krank. Was kann ich machen?','I am ill on Friday. What can I do?'],
 ['h','Schreiben Sie eine E-Mail an den Professor.','Write an email to the professor.'],
 ['y','Gut, das mache ich heute.','Good, I will do that today.'],
 ['h','Bringen Sie bitte auch Ihren Studierendenausweis mit.','Please also bring your student ID card.'],
 ['y','Alles klar. Vielen Dank!','All right. Thank you very much!']]},
{id:'flat',t:'Viewing a flat',s:'Rent, extra costs, and when you can move in.',lines:[
 ['h','Guten Tag! Das ist die Wohnung.','Hello! This is the flat.'],
 ['y','Die Wohnung ist hell und ruhig.','The flat is bright and quiet.'],
 ['h','Die Küche ist neu, und das Bad ist groß.','The kitchen is new, and the bathroom is big.'],
 ['y','Wie hoch ist die Miete?','How much is the rent?'],
 ['h','Die Warmmiete ist sechshundert Euro.','The rent including heating and running costs is six hundred euros.'],
 ['y','Sind die Nebenkosten schon dabei?','Are the extra costs already included?'],
 ['h','Ja, Heizung und Wasser sind dabei.','Yes, heating and water are included.'],
 ['y','Ab wann kann ich einziehen?','From when can I move in?'],
 ['h','Ab dem ersten Mai.','From the first of May.'],
 ['y','Das passt mir gut. Ich nehme die Wohnung.','That suits me well. I will take the flat.']]}];

let DG=null;
const dlgById=id=>DIALOGUES.find(d=>d.id===id);
function openDialogues(){pauseListen();L=null;DG=null;view='practice';show('scene');say('Real life, in small pieces.');
  $('sceneTitle').textContent='Dialogues';$('sceneSub').textContent='Hear a scene line by line, then take one role.';
  $('sceneBody').innerHTML='<div class="modes dlglist">'+DIALOGUES.map(d=>{
    const best=P.dlg?.[d.id];
    return`<button class="mode" data-dlg="${d.id}"><i class="ico">${ic(I.chat)}</i><span><b>${esc(d.t)}</b><em>${esc(d.s)}</em></span><em class="dlgbest">${best!==undefined?best+'%':'New'}</em></button>`}).join('')+'</div>';
  $('sceneFoot').innerHTML='';$('scene').scrollTop=0}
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
    H().mood('look');await speakText(DG.d.lines[i][1],'de');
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
    $('scene').scrollTop=$('scene').scrollHeight;
    const token=DG.token;await speakText(de,'de');
    if(DG&&DG.token===token&&DG.mode==='role')$('dlgNext')?.focus({preventScroll:true});
    return}
  DG.tiles=roleTiles(de);DG.answer=[];DG.checked=false;
  $('sceneBody').innerHTML=`<div class="dlg">${past}</div>
    <div class="dlg-prompt"><small>Your line — say it in German</small><b>${esc(en)}</b></div>
    <div id="ans"></div>
    <div class="tiles">${DG.tiles.map((s,i)=>`<button class="tile" data-t="${i}">${esc(s)}</button>`).join('')}</div>
    <p class="dlg-fb" id="dlgFb" hidden></p>`;
  $('sceneFoot').innerHTML='<button class="main" id="dlgCheck" disabled>Check</button>';
  $('scene').scrollTop=$('scene').scrollHeight}
function checkRole(){const[who,de,en]=DG.d.lines[DG.i];
  if(DG.checked){DG.i++;return roleStep()}
  const said=DG.answer.map(i=>DG.tiles[i]).join(' '),want=toks(de).join(' ');
  const ok=said.toLowerCase()===want.toLowerCase();
  DG.tried++;if(ok)DG.right++;DG.checked=true;
  const fb=$('dlgFb');fb.hidden=false;fb.className='dlg-fb '+(ok?'ok':'bad');
  fb.innerHTML=`${esc(ok?pick(LINES.ok):pick(LINES.bad))}<span><bdi lang="de">${esc(de)}</bdi><br>${esc(en)}</span>`;
  H().mood(ok?'happy':'sad');tone(ok?[660,880]:[330,250],.09);speakText(de,'de');
  $('dlgCheck').textContent='Continue';$('scene').scrollTop=$('scene').scrollHeight}
function finishDialogue(){const d=DG.d,n=DG.tried||1,acc=DG.right/n,score=Math.round(acc*100);
  const first=P.dlg?.[d.id]===undefined;
  P.dlg=P.dlg||{};P.dlg[d.id]=Math.max(P.dlg[d.id]||0,score);
  const xp=first?10+Math.round(acc*10):5;earn(xp);save();
  $('bXp').textContent=P.xp;$('bStreak').textContent=streakNow();
  $('sceneTitle').textContent=d.t;$('sceneSub').textContent='Scene complete.';
  $('sceneBody').innerHTML=`<div class="dlg-done"><b>${score}%</b><p>${DG.right} of ${n} lines right · +${xp} XP</p>
    <p class="dlg-note">${score===100?'Word for word. Harley is impressed, quietly.':score>=60?'That would work in real life.':'Hear it again, then take the other role.'}</p></div>
    <div class="dlg">${d.lines.map((_,i)=>lineHTML(d,i)).join('')}</div>`;
  $('sceneFoot').innerHTML=`<button class="main" id="dlgAgain">Take the other role</button>
    <button class="main second" id="dlgBack">All dialogues</button>`;
  DG.mode='done';say(pick(LINES.end));H().mood('party');tone([523,659,784,1047],.13);
  $('scene').scrollTop=0}

$('sceneBody').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.dlg)return openDialogue(b.dataset.dlg);
  if(b.dataset.en!==undefined&&DG){DG.english=b.dataset.en==='1';return renderDialogue()}
  if(b.dataset.say!==undefined&&DG){stopDialogue();const i=+b.dataset.say;DG.i=i;renderDialogue();
    speakText(DG.d.lines[i][1],'de').then(()=>{if(DG&&!DG.playing){DG.i=-1;renderDialogue()}});return}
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
