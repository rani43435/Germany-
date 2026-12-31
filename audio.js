/* ---------- voice clips, speech fallback and tones ---------- */
/* Katja (German) and Kristin (English), one file per unit and language:
   voice/unit-<n>.json and voice/en-<n>.json each hold 21 base64 mp3 clips in
   course order (12 words, then 9 phrases). All clips are CBR 64 kbit/s,
   44.1 kHz mono with raw frames and no headers, so bytes join cleanly and
   duration in seconds is exactly bytes * 8 / 64000. Loaded on demand and
   cached in memory as bytes, which the Listen player concatenates. */
const clipDur=bytes=>bytes.length*8/64000;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const voiceCache=new Map(); /* 'de-3' / 'en-3' -> Promise<Uint8Array[]|null> */
function loadVoice(unit,lang){const key=lang+'-'+unit;
  if(!voiceCache.has(key))voiceCache.set(key,
    fetch(`voice/${lang==='en'?'en':'unit'}-${unit}.json`)
      .then(r=>{if(!r.ok)throw 0;return r.json()})
      .then(a=>Array.isArray(a)&&a.length===21?a.map(b64):null)
      .catch(()=>{voiceCache.delete(key);return null}));
  return voiceCache.get(key)}
let extraCache=null;
function loadExtra(){if(!extraCache)extraCache=fetch('voice/extra.json')
  .then(r=>{if(!r.ok)throw 0;return r.json()})
  .then(o=>({silence:b64(o.silence_half_second),chime:b64(o.chime)}))
  .catch(()=>{extraCache=null;return null});
  return extraCache}
const itemIndex=x=>ALL.indexOf(x)%21;
async function clipBytes(x,lang){if(!x)return null;const a=await loadVoice(x.u,lang);return a?a[itemIndex(x)]:null}

/* one short clip at a time, for taps inside lessons and word rows */
const clip=new Audio();clip.preload='auto';
const clipUrls=new Map();
async function clipUrl(x,lang){const key=lang+':'+x.de;
  if(!clipUrls.has(key)){const bytes=await clipBytes(x,lang);if(!bytes)return null;
    clipUrls.set(key,URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'})))}
  return clipUrls.get(key)}
/* phones only allow sound started by a tap, so the first tap opens the player for the rest */
addEventListener('pointerup',()=>{if(clip.src)return;clip.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';clip.play().catch(()=>{})},{once:true,capture:true});
let tts=null,said=0,ac;
try{window.claude?.use?.('tts').then(t=>tts=t).catch(()=>{})}catch(e){}
async function speakItem(x,lang='de',slow){if(!x)return;const me=++said,text=lang==='en'?x.en:x.de;
  const rate=slow?.7:P.set.slow?.78:.95;H().talk(true);const off=()=>{if(me===said)H().talk(false)};
  clip.pause();const url=await clipUrl(x,lang);if(me!==said)return;
  if(url){try{try{tts?.stop();speechSynthesis.cancel()}catch(e){}
    clip.onended=off;clip.src=url;clip.defaultPlaybackRate=clip.playbackRate=slow?.68:P.set.slow?.82:1;
    await clip.play();return}catch(e){if(me!==said)return}}
  if(tts){try{await tts.speak(text,{language:lang,rate});return off()}catch(e){if(me!==said||['superseded','viewer_stopped','interrupted'].includes(e?.code))return off()}}
  try{const s=speechSynthesis;s.cancel();const u=new SpeechSynthesisUtterance(text);
    u.lang=lang==='en'?'en-GB':'de-DE';u.rate=rate;
    const v=s.getVoices().find(v=>new RegExp('^'+lang,'i').test(v.lang));if(v)u.voice=v;
    u.onend=u.onerror=off;s.speak(u);setTimeout(off,6000)}catch(e){off()}}
const speak=(text,slow)=>speakItem(BY[text],'de',slow);
function hush(){said++;clip.pause();try{tts?.stop();speechSynthesis.cancel()}catch(e){}H().talk(false)}
function tone(fs,len=.12){if(!P.set.sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();let t=ac.currentTime;
  for(const f of fs){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.2,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.08,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+len+.05);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.06);t+=len*.8}}catch(e){}}
