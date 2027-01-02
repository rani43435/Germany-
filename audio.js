/* ---------- voice and sounds ---------- */
/* Katja (ElevenLabs), one file per unit: voice/unit-<n>.json holds its 21 clips as base64 mp3, in course order. Units not listed here use the fallback voice. */
const VOICED=[0,1,2,3,4,5,6,7,8,9];
const clip=new Audio(),clips=new Map();clip.preload='auto';
const raws=new Map(),toBytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
/* loads and decodes a voice file once; null when it cannot be loaded (the next call tries again) */
function rawFile(name,decode){
  if(!raws.has(name))raws.set(name,fetch(`voice/${name}.json`).then(r=>{if(!r.ok)throw 0;return r.json()}).then(decode).catch(()=>{raws.delete(name);return null}));
  return raws.get(name)}
/* the 21 clips of a unit as mp3 bytes, in course order; lang is 'de' or 'en' */
function rawClips(lang,u){return VOICED.includes(u)?rawFile((lang==='en'?'en-':'unit-')+u,a=>a.map(toBytes)):Promise.resolve(null)}
function rawExtra(){return rawFile('extra',o=>({silence_half_second:toBytes(o.silence_half_second),chime:toBytes(o.chime)}))}
async function fetchClip(x){if(!x)return null;
  const a=await rawClips('de',x.u);if(!a)return null;
  if(!clips.has(x.u))clips.set(x.u,a.map(b=>URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}))));
  return clips.get(x.u)[ALL.indexOf(x)%21]}
/* dialogue lines: voice/dialogues.json maps h (Harley, Katja) or y (the visitor) plus the German line to its clip */
const dlgUrls=new Map();
async function fetchLine(text,who){const a=await rawFile('dialogues',o=>new Map(Object.entries(o)));if(!a)return null;
  const key=(who?[who]:['h','y']).map(w=>w+'|'+text).find(k=>a.has(k));if(!key)return null;
  if(!dlgUrls.has(key))dlgUrls.set(key,URL.createObjectURL(new Blob([toBytes(a.get(key))],{type:'audio/mpeg'})));
  return dlgUrls.get(key)}
/* phones only allow sound started by a tap, so the first tap opens the player for the rest */
addEventListener('pointerup',()=>{if(clip.src)return;clip.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';clip.play().catch(()=>{})},{once:true,capture:true});
let tts=null,said=0,ac;
try{window.claude?.use?.('tts').then(t=>tts=t).catch(()=>{})}catch(e){}
async function speak(text,slow){const me=++said,rate=slow?.7:P.set.slow?.78:.95;H().talk(true);const off=()=>{if(me===said)H().talk(false)};
  clip.pause();const url=await fetchClip(BY[text])||await fetchLine(text);if(me!==said)return;
  if(url){try{try{tts?.stop();speechSynthesis.cancel()}catch(e){}clip.onended=off;clip.src=url;clip.defaultPlaybackRate=clip.playbackRate=slow?.68:P.set.slow?.82:1;await clip.play();return}catch(e){if(me!==said)return}}
  if(tts){try{await tts.speak(text,{language:'de',rate});return off()}catch(e){if(me!==said||['superseded','viewer_stopped','interrupted'].includes(e?.code))return off()}}
  try{const s=speechSynthesis;s.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='de-DE';u.rate=rate;const v=s.getVoices().find(v=>/^de/i.test(v.lang));if(v)u.voice=v;u.onend=u.onerror=off;s.speak(u);setTimeout(off,6000)}catch(e){off()}}
function hush(){said++;clip.pause();try{tts?.stop();speechSynthesis.cancel()}catch(e){}H().talk(false)}
function tone(fs,len=.12){if(!P.set.sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();let t=ac.currentTime;
  for(const f of fs){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.2,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.08,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+len+.05);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.06);t+=len*.8}}catch(e){}}

/* speak any sentence and resolve when it ends; who (h or y) asks for that speaker's recording of a dialogue line */
async function speakText(text,lang='de',who){const me=++said;H().talk(true);
  const off=()=>{if(me===said)H().talk(false)};
  clip.pause();
  if(lang==='de'){const url=who&&await fetchLine(text,who)||await fetchClip(BY[text])||await fetchLine(text);if(me!==said)return off();
    if(url){try{clip.src=url;clip.defaultPlaybackRate=clip.playbackRate=P.set.slow?.82:1;
      await new Promise(res=>{clip.onended=res;clip.play().catch(res);setTimeout(res,8000)});return off()}catch(e){}}}
  if(tts&&lang==='de'){try{await tts.speak(text,{language:'de',rate:P.set.slow?.78:.95});return off()}catch(e){if(me!==said)return off()}}
  await new Promise(res=>{try{const s=speechSynthesis;s.cancel();
    const u=new SpeechSynthesisUtterance(text);u.lang=lang==='de'?'de-DE':'en-GB';u.rate=P.set.slow?.8:.95;
    const v=s.getVoices().find(v=>new RegExp('^'+lang,'i').test(v.lang));if(v)u.voice=v;
    u.onend=u.onerror=res;s.speak(u);setTimeout(res,2500+text.length*110)}catch(e){res()}});
  off()}
