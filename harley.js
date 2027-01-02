/* One stage for the whole app: a single canvas behind the page draws the violet fog, Harley and the chapter objects.
   The page decides where things are: every [data-obj] and .perch element is an empty place, and the stage reads its
   position each frame. Without WebGL nothing here runs and the page keeps its pictures and the flat face. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {makeObjects} from './objects.js';
const home=document.getElementById('view3d'),learnEl=document.getElementById('learn'),page=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,wide=matchMedia('(min-width:1000px)');
const {sin,cos,abs,min,max,exp,PI}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),ease=u=>{u=clamp(u);return u*u*(3-2*u)};
const canvas=document.createElement('canvas');canvas.id='stage';canvas.setAttribute('aria-hidden','true');
/* ask with a spare canvas first: three.js writes errors to the console when there is no WebGL 2 */
let R=null;try{if(document.createElement('canvas').getContext('webgl2'))R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})}catch(e){}
if(R){
document.body.prepend(canvas);
let dpr=min(devicePixelRatio||1,2);
R.toneMapping=THREE.ACESFilmicToneMapping;R.autoClear=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(24,1,.5,40);cam.position.z=10;
const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(R),.04).texture;
const key=new THREE.DirectionalLight(0xffffff,1.6);key.position.set(2.5,3,4);
const rim=new THREE.DirectionalLight(0xb59bff,2.4);rim.position.set(-3,1.5,-3);
scene.add(key,rim,new THREE.HemisphereLight(0xd9ccff,0x1a1030,.5));
/* the objects are lit like the pictures were: a big soft window, a violet edge from behind, dark below */
const studio=(()=>{const s=new THREE.Scene();s.background=new THREE.Color(.055,.035,.1);
  const panel=(x,y,z,w,h,c,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(...c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  panel(-4,6,5,5,4,[1,.97,1],7);panel(5,1.5,6,3,6,[.8,.68,1],1.7);panel(5,3,-4,3,5,[.66,.36,1],11);panel(-5.5,0,-3.5,2.4,6,[.66,.42,1],6);panel(0,-6,2,8,4,[.4,.22,1],.55);panel(0,8,-1,7,2.4,[.9,.85,1],2.6);
  return pm.fromScene(s,.025).texture})();pm.dispose();

/* ---------- fog: drawn small and slow, then spread over the page with fine grain ---------- */
const fogRT=new THREE.WebGLRenderTarget(8,8,{depthBuffer:false}),flat=new THREE.OrthographicCamera(-1,1,1,-1,0,1),plane=new THREE.PlaneGeometry(2,2);
const full='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fog=new THREE.Mesh(plane,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:0},asp:{value:1},sc:{value:0}},vertexShader:full,fragmentShader:`varying vec2 v;uniform float t,asp,sc;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
  void main(){vec2 p=v*vec2(asp,1.)*(asp<1.?1.35:1.);vec2 q=vec2(fbm(p*1.3+vec2(t*.03,sc*.25)),fbm(p*1.3+vec2(5.2,1.3)-t*.024));
    gl_FragColor=vec4(smoothstep(.43,.92,fbm(p*1.5+q*1.9+vec2(0.,sc*.4))),0.,0.,1.);}`}));
const back=new THREE.Mesh(plane,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{f:{value:fogRT.texture},px:{value:new THREE.Vector2()},h:{value:new THREE.Vector2(.5,.6)},o:{value:new THREE.Vector2(.5,.5)},hp:{value:0},op:{value:0},amb:{value:1},t:{value:0}},vertexShader:full,fragmentShader:`varying vec2 v;uniform sampler2D f;uniform vec2 px,h,o;uniform float hp,op,amb,t;
  float r(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  void main(){float k=texture2D(f,v).r;vec2 a=px/min(px.x,px.y);float d=distance(v*a,h*a),e=distance(v*a,o*a);
    vec3 c=vec3(.0042,.0031,.0092)+vec3(.085,.032,.40)*(k*.5*amb+hp*(.34*exp(-d*d*4.6)+.26*exp(-d*d*17.))+op*.3*exp(-e*e*9.));
    c*=1.-.35*smoothstep(.55,1.25,distance(v,vec2(.5)));
    c=pow(c,vec3(1./2.2));c+=(r(gl_FragCoord.xy+floor(t*12.)*17.)-.5)*(.012+.03*max(c.b-.1,0.));gl_FragColor=vec4(c,1.);}`}));

/* dust in the light */
const DN=110,dp=new Float32Array(DN*3);for(let i=0;i<DN;i++){dp[i*3]=(Math.random()-.5)*9;dp[i*3+1]=(Math.random()-.5)*6;dp[i*3+2]=(Math.random()-.5)*5-1}
const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
const dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xcbbcff,size:.017,transparent:true,opacity:.5,depthWrite:false}));scene.add(dust);

/* ---------- places on the page ---------- */
let W=1,Hh=1,unit=1; // unit: world length of one CSS pixel
const X=x=>(x-W/2)*unit,Y=y=>-(y-Hh/2)*unit;
function size(){W=innerWidth;Hh=innerHeight;R.setPixelRatio(dpr);R.setSize(W,Hh,false);cam.aspect=W/Hh;cam.updateProjectionMatrix();unit=2*Math.tan(cam.fov*PI/360)*cam.position.z/Hh;
  fogRT.setSize(max(8,W>>3),max(8,Hh>>3));fog.material.uniforms.asp.value=W/Hh;back.material.uniforms.px.value.set(W,Hh);fogAt=-9;still=0}
/* something that stays exactly on its place while the page scrolls, and glides softly when it gets another place */
class Glide{constructor(w){this.w=w;this.p=[0,0,0];this.v=[0,0,0];this.o=[0,0,0];this.a=null}
  to(x,y,s,who,dt){const n=[x,y,s];if(this.who!==who){if(this.a&&this.who!==undefined&&!calm)for(let i=0;i<3;i++)this.o[i]=this.p[i]-n[i];this.who=who}
    const w=this.w;for(let i=0;i<3;i++){const e=this.v[i]+w*this.o[i];this.v[i]-=w*(this.v[i]+e)*dt;this.o[i]+=this.v[i]*dt;this.p[i]=n[i]+this.o[i]}this.a=1}}
const rect=e=>{if(!e||!e.isConnected)return null;const r=e.getBoundingClientRect();return r.width?r:null};

/* ---------- Harley ---------- */
const rig=new THREE.Group(),body=new THREE.Group(),parts={};rig.add(body);rig.visible=false;scene.add(rig);
let ready=false,talking=false,level=0,mood='',mt=0,sq=0,sv=0,wave=0,both=0,spin=0,bt=2,bl=0,mouth=0,squint=0,droop=0,fly=0,born=0,act=null,at=0;const look={x:0,y:0},eye={x:0,y:0};
window.harley={talk(v){talking=v},mood(m){mood=m;mt=0;
  if(m==='poke'){sv-=5.5;wave=1;bl=1;puff()}
  if(m==='happy'){sv-=4;both=.8}
  if(m==='party'){sv-=5;both=1.8;if(!calm)spin=PI*2;puff()}
  if(m==='look')wave=1},
  stats:{fps:60,ms:0,drawn:0,where:'home'}};
const S=window.harley.stats;
/* a few lights that drift off when she is poked or pleased */
const PN=22,pp=new Float32Array(PN*3),pv=[];let pl=0;const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
const sparks=new THREE.Points(pg,new THREE.PointsMaterial({color:0xe8deff,size:.035,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));sparks.frustumCulled=false;scene.add(sparks);
function puff(){if(calm||!rig.visible)return;const s=rig.scale.x;for(let i=0;i<PN;i++){const a=Math.random()*PI*2,r=.5+Math.random()*.25;pp[i*3]=rig.position.x+cos(a)*r*s;pp[i*3+1]=rig.position.y+(.3+sin(a)*r)*s;pp[i*3+2]=.2;pv[i]=[cos(a)*.35*s,(sin(a)*.3+.35)*s]}pl=1}
/* the painted texture has scratches and the surface small dents on the black visor: give that area one colour and smooth normals */
function cleanVisor(m){m=m.clone();m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHead,vGlass;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHead=position;vGlass=normalMatrix*(vec3(position.x,position.y,position.z-1.)/vec3(137.,86.,110.));');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vHead,vGlass;').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vGlass),visor));').replace('#include <map_fragment>',`#include <map_fragment>
    vec2 q=abs(vec2(vHead.x/8.9,(vHead.z-3.1)/6.17));float e=pow(pow(q.x,3.)+pow(q.y,3.),1./3.);
    float visor=(1.-smoothstep(.93,.97,e))*step(3.,vHead.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0095),visor);`)};return m}
window.createImageBitmap=undefined; /* loads the textures as <img> blobs, which the page's security policy allows */
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.load('harley.glb',g=>{const root=g.scene;
  root.traverse(o=>{if(o.name)parts[o.name]=o;if(!o.isMesh)return;const n=o.material.name;
    if(n==='CuteHarley_Mat'){if(o.name==='Head')o.material=cleanVisor(o.material);o.material.roughness=.34;o.material.envMapIntensity=1.1}
    else if(n==='Harley_Purple')o.material=new THREE.MeshStandardMaterial({color:0x5b24c4,emissive:0x7a3cff,emissiveIntensity:/Ear|Core|Mouth/.test(o.name)?1.6:.4,roughness:.3})});
  const plain=(r,g,b)=>new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(r,g,b,THREE.SRGBColorSpace),toneMapped:false});
  for(const s of['L','R'])for(const[p,m]of[['',plain(.72,.62,1)],['_Iris',plain(.84,.79,1)],['_Shine',plain(1,1,1)]]){const o=parts['Eye'+s+p];if(o){o.material=m;o.userData.b=o.position.clone()}}
  for(const p of['ArmL','ArmR'])if(parts[p])parts[p].userData.r=parts[p].rotation.y;
  const bb=new THREE.Box3().setFromObject(root),sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3()),k=1.7/sz.y;
  root.scale.multiplyScalar(k);root.position.sub(c.multiplyScalar(k));body.add(root);ready=true;wave=1;still=0;page.classList.add('has-harley')},undefined,()=>{});

/* ---------- the chapter objects ---------- */
const SIZE={table:.84,train:.95,snail:.95};let objs={};const V=new THREE.Vector3(),gaze=new THREE.Vector3();
loader.load('chapters.glb',g=>{objs=makeObjects(g,studio);
  for(const n in objs){const o=objs[n];o.g=new Glide(5);o.show=0;o.on=0;o.turn=null;o.at.visible=false;scene.add(o.at);if(calm)o.still()}
  page.classList.add('has-objects');still=0},undefined,()=>{});

const mouse={x:0,y:0,px:-1,py:-1};
const point=e=>{mouse.px=e.clientX;mouse.py=e.clientY;mouse.x=e.clientX/W*2-1;mouse.y=-(e.clientY/Hh*2-1)};
addEventListener('pointermove',point,{passive:true});addEventListener('pointerdown',point,{passive:true});
addEventListener('resize',size);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();page.classList.remove('has-harley','has-objects','has-stage')});
canvas.addEventListener('webglcontextrestored',()=>{page.classList.add('has-stage');if(ready)page.classList.add('has-harley');if(Object.keys(objs).length)page.classList.add('has-objects');fogAt=-9;still=0});

/* ---------- one frame ---------- */
const LAG=.0016;const H1=new Glide(3.1);let chapter=null,fogAt=-9,still=0,scrollV=0,lastTop=0,lastY=0,amb=1,hp=0,op=0,T=0,last=0,slow=0,ahead=-1,glance=4,small=1;
const AMB={learn:1,end:1.1,listen:.62,practice:.62,words:.5,me:.6,lesson:.42,scene:.42};
function frame(now){requestAnimationFrame(frame);
  const now0=performance.now(),raw=(now-last)/1000;last=now;if(document.hidden)return;const dt=min(raw,.05);T+=dt;
  S.fps+=((1/max(raw,.001))-S.fps)*.05;
  /* a phone that cannot keep up gets a slightly softer picture instead of a slow one */
  if(raw>.024&&raw<.2)slow++;else slow=max(0,slow-2);if(slow>70&&dpr>1.25&&!S.sharp){dpr=max(1.25,dpr-.25);slow=0;size()}
  const k=1-Math.pow(LAG,dt),s=document.body.dataset.s||'learn',sheet=document.body.classList.contains('opening'),top=learnEl.scrollTop;
  const dv=clamp((top-lastTop)/max(dt,.001)/2600,-1,1);lastTop=top;scrollV+=((s==='learn'?dv:0)-scrollV)*k;

  /* objects: each takes the place that is on the page for it now */
  const places={};for(const e of document.querySelectorAll('[data-obj]')){const r=rect(e);if(!r||r.bottom<-120||r.top>Hh+120)continue;
    const inSheet=!!e.closest('#sheetStage');if(sheet&&!inSheet)continue;if(e.closest('.leaving'))continue;const q=places[e.dataset.obj];if(!q||inSheet)places[e.dataset.obj]={e,r}}
  /* which chapter is she with: the one nearest the middle, with some patience so she does not hesitate */
  let perch=null,who='home',focus=null;
  if(sheet){perch=document.querySelector('#sheetStage .perch');who='sheet';focus=perch?.closest('#sheetStage')?.querySelector('[data-obj]')?.dataset.obj}
  else if(s==='end'){focus=document.querySelector('#end:not([hidden]) [data-obj]')?.dataset.obj}
  else if(s==='learn'&&!calm){let best=null,bd=1e9;const hr=rect(home);
    for(const e of learnEl.querySelectorAll('.chapter .stage')){const r=rect(e);if(!r||r.bottom<Hh*.12||r.top>Hh*.72)continue;const d=abs(r.top+r.height/2-Hh*.46)-(e===chapter?70:0);if(d<bd){bd=d;best=e}}
    if(best&&(!hr||hr.top+hr.height*.5<Hh*.13)){perch=best.querySelector('.perch');who=best.parentNode.dataset.u;focus=best.querySelector('[data-obj]').dataset.obj}
    if(best!==chapter&&perch||!perch&&chapter){chapter=perch?best:null}}
  if(S.where!==who){S.where=who;at=0;act=null;learnEl.querySelectorAll('.chapter.with').forEach(c=>c.classList.remove('with'));if(perch&&who!=='sheet'&&who!=='home')ahead=who;else ahead=-1}
  at+=dt;

  /* Harley: on the place of the page, or off to the side when a screen has none */
  const spot=rect(perch)||rect(home);let drawn=0,moving=false;
  if(ready){born+=dt;
    const on=spot&&spot.bottom>-spot.height&&spot.top<Hh+spot.height;
    if(spot){const f=min(spot.height,spot.width/.74)*unit/2.122;H1.to(X(spot.left+spot.width/2),Y(spot.top+spot.height/2),f,who+(perch?'':home.parentNode.parentNode.id),dt)}
    const speed=Math.hypot(H1.v[0],H1.v[1]);fly+=(ease(speed/2.6)-fly)*min(1,dt*5);
    const edge=s==='learn'&&!wide.matches?fly*.3:0; // between two chapters she keeps to the margin
    /* on a wide page the way leads across the text: she folds into a small light and opens again where she lands */
    small+=((wide.matches&&Math.hypot(H1.o[0],H1.o[1])/unit>70?.05:1)-small)*min(1,dt*(small<.99&&Math.hypot(H1.o[0],H1.o[1])/unit<=70?4:13));
    rig.visible=!!on||abs(H1.o[1])>.05&&!!spot;
    if(rig.visible){drawn++;mt+=dt;
      const pop=calm?1:born<1.1?1-Math.pow(1-born/1.1,3)*cos(born/1.1*7):1;
      const bob=calm?0:sin(T*1.6)*.03;
      rig.scale.setScalar(max(.001,H1.p[2]*pop*small*(1-fly*.14)));rig.position.set(H1.p[0]+edge,H1.p[1],0);
      /* look: the eyes lead, the head follows. She watches what the object is doing and looks back at you now and then */
      let tx=mouse.px<0?0:clamp((mouse.px-(rig.position.x/unit+W/2))/260,-1,1),ty=mouse.px<0?0:clamp(-(mouse.py-(Hh/2-rig.position.y/unit))/260,-1,1),near=0;
      const fo=focus&&objs[focus];glance-=dt;if(glance<-1.3)glance=3.2+Math.random()*3;
      if(fo&&fo.at.visible&&fo.focus&&(at<1.6||glance>0)){fo.focus.getWorldPosition(gaze);const dx=gaze.x-rig.position.x,dy=gaze.y-rig.position.y-.25*rig.scale.x,l=Math.hypot(dx,dy)||1;tx=clamp(dx/max(l,.35),-1,1);ty=clamp(dy/max(l,.35),-1,1);near=1}
      const ke=1-Math.pow(1e-7,dt);eye.x+=(tx-eye.x)*ke;eye.y+=(ty-eye.y)*ke;look.x+=(tx-look.x)*k;look.y+=(ty-look.y)*k;
      const sad=mood==='sad'&&mt<2.2,joy=(mood==='happy'||mood==='party')&&mt<1.8||act?.joy&&act.t<2.4;
      squint+=((joy?.5:sad?.35:0)-squint)*k;droop+=((sad?1:0)-droop)*k;
      /* reaction to the chapter */
      let ay=0,ax=0,az=0,jy=0;if(act){act.t+=dt;const t=act.t,e=ease(t/.35)*ease((act.len-t)/.6);if(t>act.len)act=null;else{ay=(act.yaw?.(t)||0)*e;ax=(act.nod?.(t)||0)*e;az=(act.tilt?.(t)||0)*e;jy=(act.up?.(t)||0)*e}}
      spin*=Math.pow(.02,dt);
      rig.rotation.y=look.x*(near?.62:.35)+ay;rig.rotation.x=-look.y*(near?.24:.16)+droop*.22+ax-scrollV*.12;rig.rotation.z=clamp(-H1.v[0]*.1,-.3,.3)*fly;
      sv+=(-sq*60-sv*7)*dt;sq+=sv*dt;
      body.rotation.y=spin;body.position.y=bob+(calm?0:max(0,sq)*.18)-droop*.04+jy;body.rotation.z=calm?0:sin(T*.9)*.025+droop*.1+az;
      body.scale.set(1-sq*.1,1+sq*.14,1-sq*.1);
      bt-=dt;if(bt<0){bl=1;bt=2.5+Math.random()*3}bl=max(0,bl-dt*7);
      const lid=(1-sin(min(1,bl)*PI)*.92)*(1-squint);
      for(const s of['L','R'])for(const p of['','_Iris','_Shine']){const o=parts['Eye'+s+p];if(!o)continue;o.scale.z=lid;if(p){const b=o.userData.b;o.position.x=b.x+eye.x*.55;o.position.z=b.z-eye.y*.45}}
      mouth+=((talking?1.2+abs(sin(T*13))*2:joy?1.5:1)-mouth)*min(1,dt*22);if(parts.Mouth)parts.Mouth.scale.z=mouth;
      wave=max(0,wave-dt*.9);both=max(0,both-dt*.8);const f=sin(T*14)*.35;
      if(parts.ArmL)parts.ArmL.rotation.y=parts.ArmL.userData.r+f*min(1,wave+both)+fly*.25;
      if(parts.ArmR)parts.ArmR.rotation.y=parts.ArmR.userData.r-f*min(1,both)-(calm?0:sin(T*1.6+1)*.05)-fly*.25;
      for(const n of['EarLightL','EarLightR','Core'])if(parts[n])parts[n].material.emissiveIntensity=1.3+sin(T*2.2)*.4+(talking?.8:0)+both;
      /* she has arrived: her line appears, the object has its moment and she reacts */
      if(ahead!==-1&&Math.hypot(H1.o[0],H1.o[1])<.16){const u=+ahead;ahead=-1;const c=learnEl.querySelector(`.chapter[data-u="${u}"]`);c?.classList.add('with');if(fo){fo.start();react(focus)}}
    }}
  level+=((talking?1:0)-level)*min(1,dt*6);

  for(const n in objs){const o=objs[n],q=places[n];
    if(q){const{r}=q;if(o.show<.01){o.g.who=undefined;o.g.o=[0,0,0];o.g.v=[0,0,0]}
      o.g.to(X(r.left+r.width/2),Y(r.top+r.height/2),min(r.width,r.height)*unit*.9*(SIZE[n]||1),q.e.closest('#sheetStage,#end,.chapter')?.id||'page',dt);
      o.prog=(r.top+r.height/2)/Hh-.5;if(q.e!==o.place){o.place=q.e;if(!q.e.closest('.chapter'))o.start()}}
    o.show+=((q?1:0)-o.show)*min(1,dt*(q?4.5:9));if(calm)o.show=q?1:0;
    const seen=o.show>.02&&abs(o.g.p[1])-o.g.p[2]*.75<Hh*unit/2;o.at.visible=seen;if(!seen)continue;drawn++;
    o.on+=((focus===n?1:0)-o.on)*k;
    const turn=(o.prog||0)*-1.05+(calm?0:sin(T*.35+n.length)*.1)+(mouse.px<0?0:mouse.x*.12);o.turn=o.turn===null||calm?turn:o.turn+(turn-o.turn)*min(1,dt*6);
    o.spin.rotation.z=o.turn;
    const a=ease(clamp(1.16-abs(o.prog||0)*1.05));
    o.at.position.set(o.g.p[0],o.g.p[1]+(calm?0:sin(T*.9+n.charCodeAt(0))*.012),-.4);o.at.scale.setScalar(o.g.p[2]*(.9+.1*a)*(.9+.1*o.show)*(1+.03*o.on));
    o.at.rotation.x=(mouse.px<0?0:-mouse.y*.05)-scrollV*.1;
    o.fade(ease(o.show));if(!calm)o.update(T,dt)}

  pl=max(0,pl-dt*.75);if(pl>0){for(let i=0;i<PN;i++){pp[i*3]+=pv[i][0]*dt;pp[i*3+1]+=pv[i][1]*dt;pv[i][0]*=1-dt;pv[i][1]*=1-dt*.6}pg.attributes.position.needsUpdate=true}sparks.material.opacity=pl*pl*.9;sparks.visible=pl>0;

  /* light: follows her, and a smaller one behind the object she is with */
  const u=back.material.uniforms;amb+=((AMB[s]??.6)-amb)*k;
  hp+=((rig.visible?clamp(H1.p[2]/.55,.25,1.15)+level*.18:0)-hp)*k;u.h.value.set(rig.position.x/unit/W+.5,rig.position.y/unit/Hh+.5);
  const fo=focus&&objs[focus];op+=((fo?.at.visible?1:0)-op)*k;if(fo?.at.visible)u.o.value.lerp(V.set(fo.g.p[0]/unit/W+.5,fo.g.p[1]/unit/Hh+.5,0),op<.05?1:k);
  u.hp.value=hp;u.op.value=op;u.amb.value=amb;u.t.value=calm?0:T;
  dust.rotation.y=T*.01;dust.position.y=top*.0006%1;dust.material.opacity=.5*min(1,amb);

  /* nothing of hers on screen: the fog alone needs only a few frames a second, and none at all with reduced motion */
  S.drawn=drawn;moving=drawn>0||pl>0||hp>.02;
  if(!moving&&now-still<(calm?1e9:80)&&still)return;
  if(calm&&still&&moving&&now-still<60&&!talking)return;
  still=now;
  if(T-fogAt>.12||fogAt<0){fogAt=T;const f=fog.material.uniforms;f.t.value=calm?0:T;f.sc.value=s==='learn'?top/Hh:0;R.setRenderTarget(fogRT);R.render(fog,flat);R.setRenderTarget(null)}
  R.clear();R.render(back,flat);R.render(scene,cam);S.calls=R.info.render.calls;S.triangles=R.info.render.triangles;S.ms+=(performance.now()-now0-S.ms)*.05;
  if(!canvas.classList.contains('on')){canvas.classList.add('on');page.classList.add('has-stage')}}

/* small acting, one per chapter */
const ACT={hello:{len:2,joy:1,start(){wave=1.5}},coffee:{len:2.4,joy:1,nod:t=>.16*ease(t/.5)},table:{len:2,nod:t=>sin(t*6.5)*.13},euro:{len:2.4,tilt:t=>sin(t*2.6)*.1},bag:{len:2.2,tilt:()=>.16},
  train:{len:2.4,up:t=>abs(sin(t*9))*.03,tilt:t=>sin(t*17)*.025},lost:{len:2.6,yaw:t=>sin(t*4.4)*.34},snail:{len:3.4,tilt:()=>-.17,nod:()=>.12},home:{len:2.4,joy:1,start(){both=.7}},uni:{len:2.2,nod:()=>-.1,start(){setTimeout(()=>{sv-=5;both=.8},650)}}};
function react(n){const a=ACT[n];if(!a)return;act={...a,t:0};a.start?.()}
size();requestAnimationFrame(frame)}
