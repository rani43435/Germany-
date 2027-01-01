/* ---------- progress (same key and ids as the first version) ---------- */
const KEY='harley-deutsch';
const day=(o=0)=>{const d=new Date();d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
let P={xp:0,streak:0,best:0,last:'',lessonDay:'',today:0,done:{},weak:{},days:{},perfect:0,rush:0,mem:{},heard:{day:'',sec:0,ids:0,xp:0,seen:[]},heardTotal:0,review:{day:'',n:0},dlg:{},snap:null,set:{goal:30,sound:1,slow:0,cards:0}};
const num=v=>Math.max(0,Math.floor(Number(v))||0),isDay=s=>/^\d{4}-\d\d-\d\d$/.test(s);
/* memory: P.mem[german]={s:0..5,d:next due day}; GAP[s] is the wait in days after reaching strength s */
const GAP=[0,1,3,7,14,30],isId=k=>Object.hasOwn(BY,k),secs=v=>{v=Number(v);return v>0&&v<Infinity?v:0};
const realDay=s=>{if(typeof s!=='string'||!isDay(s))return false;const d=new Date(s+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s};
const guessed=new Set(); // entries made up from an old save; a real entry always replaces them
function mergeMem(r){
  let real=0;const m=r.mem&&typeof r.mem==='object'?r.mem:{};
  for(const k in m){const n=m[k],o=P.mem[k];if(!isId(k)||!n||!Number.isInteger(n.s)||n.s<0||n.s>5||!realDay(n.d))continue;real++;
    if(!o||guessed.has(k)||n.d>o.d||(n.d===o.d&&n.s>o.s)){P.mem[k]={s:n.s,d:n.d};guessed.delete(k)}}
  if(!real)for(const x of known(r.done||{}))if(!P.mem[x.de]){P.mem[x.de]={s:1,d:day()};guessed.add(x.de)}
}
function mergeHeard(r){const h=r.heard;
  if(h&&realDay(h.day)&&h.day>=P.heard.day){const o=h.day===P.heard.day?P.heard:{sec:0,ids:0,xp:0,seen:[]};
    /* seen is the distinct items heard to the end today, so a reload cannot count them twice */
    const seen=[...new Set([...(o.seen||[]),...(Array.isArray(h.seen)?h.seen.filter(isId):[])])];
    P.heard={day:h.day,sec:Math.max(o.sec,secs(h.sec)),ids:Math.max(o.ids,Math.min(ALL.length,num(h.ids)),seen.length),xp:Math.max(o.xp,Math.min(12,num(h.xp))),seen}}
  P.heardTotal=Math.max(P.heardTotal,secs(r.heardTotal),P.heard.sec);
  if(r.review&&realDay(r.review.day)){if(r.review.day>P.review.day)P.review={day:r.review.day,n:num(r.review.n)};
    else if(r.review.day===P.review.day)P.review.n=Math.max(P.review.n,num(r.review.n))}}
/* the choices on the Listen screen; null when there is nothing usable */
function cleanListen(o){if(!o||typeof o!=='object')return null;
  return{what:/^(all|due|weak|u\d+)$/.test(o.what)&&(o.what[0]!=='u'||!!U[o.what.slice(1)])?o.what:'all',how:['learn','test','german'].includes(o.how)?o.how:'learn',pause:[.7,1,1.6].includes(o.pause)?o.pause:1,shuffle:o.shuffle?1:0,repeat:o.repeat===undefined||o.repeat?1:0}}
function merge(r){if(!r||typeof r!=='object')return;
  if(String(r.last||'')>P.last||(r.last===P.last&&num(r.xp)>P.xp)){P.last=isDay(r.last)?r.last:'';P.streak=num(r.streak);P.today=num(r.today);P.weak={};for(const k in r.weak||{})if(BY[k])P.weak[k]=num(r.weak[k]);
    if(r.set)P.set={...(P.set.listen&&{listen:P.set.listen}),goal:[10,20,30,50].includes(r.set.goal)?r.set.goal:30,sound:r.set.sound?1:0,slow:r.set.slow?1:0,cards:r.set.cards?1:0};
    const l=cleanListen(r.set?.listen);if(l)P.set.listen=l}
  else if(!P.set.listen){const l=cleanListen(r.set?.listen);if(l)P.set.listen=l}
  for(const k of['xp','perfect','rush','best'])P[k]=Math.max(P[k],num(r[k]));P.best=Math.max(P.best,P.streak);
  for(const k in r.done||{})if(/^\d-\d$/.test(k))P.done[k]=Math.max(P.done[k]||0,num(r.done[k]));
  for(const k in r.days||{})if(isDay(k))P.days[k]=Math.max(P.days[k]||0,num(r.days[k]));
  if(isDay(r.last)&&!P.days[r.last])P.days[r.last]=num(r.today);
  if(realDay(r.lessonDay)&&r.lessonDay>P.lessonDay)P.lessonDay=r.lessonDay;
  if(r.dlg&&typeof r.dlg==='object'){P.dlg=P.dlg||{};for(const k in r.dlg)if(/^[a-z]+$/.test(k))P.dlg[k]=Math.max(P.dlg[k]||0,Math.min(100,num(r.dlg[k])))}
  if(r.snap&&realDay(r.snap.day)&&(!P.snap||r.snap.day>P.snap.day))
    P.snap={day:r.snap.day,solid:num(r.snap.solid),shaky:num(r.snap.shaky),known:num(r.snap.known)};
  mergeMem(r);mergeHeard(r)}
try{merge(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
let ref=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}if(ref)ref.set(JSON.parse(JSON.stringify(P))).catch(()=>{})}
(async()=>{try{const c=window.claude;if(!c?.use)return;const[db,user]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!user)return;
  const id=await user.id();if(!id)return;const d=db.doc('data/users/'+id+'/progress'),s=await d.get();if(s.metadata?.fromCache)return;
  const had=P.xp;if(s.exists)merge(s.data());ref=d;if(had)save();if(!L)go(view)}catch(e){}})();
const streakNow=()=>P.last===day()||P.last===day(-1)?P.streak:0,todayXp=()=>P.last===day()?P.today:0;
function earn(x){const t=day();if(P.last!==t){P.streak=P.last===day(-1)?P.streak+1:1;P.today=0;P.last=t}P.today+=x;P.xp+=x;P.best=Math.max(P.best,P.streak);P.days[t]=P.today;for(const k of Object.keys(P.days).sort().slice(0,-30))delete P.days[k]}
function slice(u,l){const o=x=>BY[x[0]];return l<3?[...U[u].w.slice(l*4,l*4+4).map(o),...U[u].p.slice(l*3,l*3+3).map(o)]:[...U[u].w,...U[u].p].map(o)}
function known(done=P.done){const m=new Set();for(const k in done){const[u,l]=k.split('-').map(Number);if(U[u]&&l<4)slice(u,l).forEach(x=>m.add(x))}return m}
/* ---------- memory (these change P only; the caller saves) ---------- */
function memLearn(items){for(const x of items){const k=x?.de??x;if(isId(k)&&!P.mem[k])P.mem[k]={s:1,d:day(1)}}}
function memAnswer(id,ok){if(!isId(id))return;const m=P.mem[id],t=day();
  if(!ok){P.weak[id]=2;if(m)P.mem[id]={s:Math.max(0,m.s-2),d:t};guessed.delete(id);return}
  if(m&&m.d<=t){const s=Math.min(5,m.s+1);P.mem[id]={s,d:day(GAP[s])};guessed.delete(id);
    if(P.review.day!==t)P.review={day:t,n:0};P.review.n++}}
function dueItems(){const t=day(),m=P.mem;return Object.keys(m).filter(k=>isId(k)&&m[k].d<=t).sort((a,b)=>m[a].s-m[b].s||(m[a].d<m[b].d?-1:m[a].d>m[b].d?1:0)).map(k=>BY[k])}
const strength=id=>isId(id)&&P.mem[id]?P.mem[id].s:-1;
const strengthLabel=s=>s>=4?'Solid':s>=2?'Getting there':'New';
function addHeard(seconds){const n=secs(seconds),t=day();if(P.heard.day!==t)P.heard={day:t,sec:0,ids:0,xp:0,seen:[]};P.heard.sec+=n;P.heardTotal+=n}
