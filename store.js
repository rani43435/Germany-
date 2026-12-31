/* ---------- progress and memory (same storage key and ids as the first version) ---------- */
const KEY='harley-deutsch';
const day=(o=0)=>{const d=new Date();d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
let P={xp:0,streak:0,best:0,last:'',today:0,done:{},weak:{},days:{},perfect:0,rush:0,set:{goal:30,sound:1,slow:0},
  mem:{},heard:{day:'',sec:0},heardTotal:0,heardXp:{day:'',xp:0,seen:[]},review:{day:'',n:0}};
const num=v=>Math.max(0,Math.floor(Number(v))||0);
const isDay=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&!isNaN(Date.parse(s+'T12:00:00'));
function merge(r){if(!r||typeof r!=='object')return;
  if(String(r.last||'')>P.last||(r.last===P.last&&num(r.xp)>P.xp)){P.last=isDay(r.last)?r.last:'';P.streak=num(r.streak);P.today=num(r.today);P.weak={};for(const k in r.weak||{})if(BY[k])P.weak[k]=num(r.weak[k]);
    if(r.set)P.set={goal:[10,20,30,50].includes(r.set.goal)?r.set.goal:30,sound:r.set.sound?1:0,slow:r.set.slow?1:0}}
  for(const k of['xp','perfect','rush','best'])P[k]=Math.max(P[k],num(r[k]));P.best=Math.max(P.best,P.streak);
  for(const k in r.done||{})if(/^\d-\d$/.test(k))P.done[k]=Math.max(P.done[k]||0,num(r.done[k]));
  for(const k in r.days||{})if(isDay(k))P.days[k]=Math.max(P.days[k]||0,num(r.days[k]));
  if(isDay(r.last)&&!P.days[r.last])P.days[r.last]=num(r.today);
  /* memory: known ids only, strength an integer 0..5, due a real date.
     Between two devices keep the later due day; on a tie, the higher strength. */
  for(const k in r.mem||{}){const m=r.mem[k];if(!BY[k]||!m||typeof m!=='object'||!Number.isInteger(m.s)||m.s<0||m.s>5||!isDay(m.d))continue;
    const cur=P.mem[k];if(!cur||m.d>cur.d||(m.d===cur.d&&m.s>cur.s))P.mem[k]={s:m.s,d:m.d}}
  if(r.heard&&isDay(r.heard.day)){const sec=num(r.heard.sec);
    if(r.heard.day>P.heard.day||(r.heard.day===P.heard.day&&sec>P.heard.sec))P.heard={day:r.heard.day,sec}}
  P.heardTotal=Math.max(P.heardTotal,num(r.heardTotal));
  if(r.heardXp&&isDay(r.heardXp.day)){const seen=Array.isArray(r.heardXp.seen)?r.heardXp.seen.filter(k=>BY[k]):[];
    if(r.heardXp.day>P.heardXp.day)P.heardXp={day:r.heardXp.day,xp:Math.min(12,num(r.heardXp.xp)),seen:[...new Set(seen)]};
    else if(r.heardXp.day===P.heardXp.day){P.heardXp.xp=Math.max(P.heardXp.xp,Math.min(12,num(r.heardXp.xp)));
      P.heardXp.seen=[...new Set([...P.heardXp.seen,...seen])]}}
  if(r.review&&isDay(r.review.day)){if(r.review.day>P.review.day)P.review={day:r.review.day,n:num(r.review.n)};
    else if(r.review.day===P.review.day)P.review.n=Math.max(P.review.n,num(r.review.n))}}
try{merge(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
let ref=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}if(ref)ref.set(JSON.parse(JSON.stringify(P))).catch(()=>{})}
const streakNow=()=>P.last===day()||P.last===day(-1)?P.streak:0,todayXp=()=>P.last===day()?P.today:0;
function earn(x){const t=day();if(P.last!==t){P.streak=P.last===day(-1)?P.streak+1:1;P.today=0;P.last=t}P.today+=x;P.xp+=x;P.best=Math.max(P.best,P.streak);P.days[t]=P.today;for(const k of Object.keys(P.days).sort().slice(0,-30))delete P.days[k]}
function slice(u,l){const o=x=>BY[x[0]];return l<3?[...U[u].w.slice(l*4,l*4+4).map(o),...U[u].p.slice(l*3,l*3+3).map(o)]:[...U[u].w,...U[u].p].map(o)}
function known(){const m=new Set();for(const k in P.done){const[u,l]=k.split('-').map(Number);if(U[u]&&l<4)slice(u,l).forEach(x=>m.add(x))}return m}
function unitKnown(u){const kn=known();return ALL.filter(x=>x.u===u&&kn.has(x))}

/* ---------- spaced repetition ---------- */
/* An item enters memory when its lesson is finished. Old saves (done lessons,
   no mem) get entries due today, so nothing learned is lost in the upgrade. */
function seedMem(){let changed=false;for(const x of known())if(!P.mem[x.de]){P.mem[x.de]={s:1,d:day()};changed=true}return changed}
function enterMem(items){for(const x of items)if(!P.mem[x.de])P.mem[x.de]={s:1,d:day(1)}}
const INTERVAL=[1,1,3,7,14,30]; /* next due in days, by new strength 1..5 */
function memAnswer(de,ok){const m=P.mem[de];if(!m)return;
  if(ok){if(m.d>day())return; /* not due: hearing it right changes nothing */
    m.s=Math.min(5,m.s+1);m.d=day(INTERVAL[m.s]);
    if(P.review.day!==day())P.review={day:day(),n:0};P.review.n++}
  else{m.s=Math.max(0,m.s-2);m.d=day();P.weak[de]=2}}
const dueItems=()=>Object.keys(P.mem).filter(k=>BY[k]&&P.mem[k].d<=day()).map(k=>BY[k])
  .sort((a,b)=>P.mem[a.de].d<P.mem[b.de].d?-1:P.mem[a.de].d>P.mem[b.de].d?1:P.mem[a.de].s-P.mem[b.de].s);
const memLabel=s=>s>=4?'Solid':s>=2?'Getting there':'New';
function memCounts(){const c={New:0,'Getting there':0,Solid:0};for(const k in P.mem)if(BY[k])c[memLabel(P.mem[k].s)]++;return c}
const dueTomorrow=()=>Object.keys(P.mem).filter(k=>BY[k]&&P.mem[k].d===day(1)).length;
const solidIn=u=>ALL.filter(x=>x.u===u&&P.mem[x.de]&&P.mem[x.de].s>=4).length;
const solidTotal=()=>Object.keys(P.mem).filter(k=>BY[k]&&P.mem[k].s>=4).length;

/* ---------- listening credit ---------- */
/* Seconds heard today fill the 5-minute ring. XP: 1 per 5 different items
   heard to the end, at most 12 a day. Listening never raises strength. */
function heardSeconds(sec){if(!(sec>0))return;
  if(P.heard.day!==day())P.heard={day:day(),sec:0};
  P.heard.sec=Math.round((P.heard.sec+sec)*1000)/1000;
  P.heardTotal=Math.round((P.heardTotal+sec)*1000)/1000}
function heardItem(de){if(!BY[de])return 0;
  if(P.heardXp.day!==day())P.heardXp={day:day(),xp:0,seen:[]};
  if(P.heardXp.seen.includes(de))return 0;P.heardXp.seen.push(de);
  const due=Math.min(12,Math.floor(P.heardXp.seen.length/5));
  if(due>P.heardXp.xp){const gain=due-P.heardXp.xp;P.heardXp.xp=due;earn(gain);return gain}return 0}
const heardToday=()=>P.heard.day===day()?P.heard.sec:0;

if(seedMem())save();
/* keep the window.claude db sync exactly as before */
(async()=>{try{const c=window.claude;if(!c?.use)return;const[db,user]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!user)return;
  const id=await user.id();if(!id)return;const d=db.doc('data/users/'+id+'/progress'),s=await d.get();if(s.metadata?.fromCache)return;
  const had=P.xp;if(s.exists)merge(s.data());seedMem();ref=d;if(had)save();if(!L)go(view)}catch(e){}})();
