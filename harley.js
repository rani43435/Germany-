/* Harley's own 3D model and motion, from the Harley website */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const box=document.getElementById('view3d'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* no WebGL, no throw: the flat face in the markup stays instead */
let webglOk=false;try{const probe=document.createElement('canvas');
  webglOk=!!(probe.getContext('webgl2')||probe.getContext('webgl'))}catch(e){}
if(webglOk){
const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
const R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.1,50);
scene.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(R),.04).texture;
const key=new THREE.DirectionalLight(0xffffff,1.6);key.position.set(2.5,3,4);
const rim=new THREE.DirectionalLight(0xb59bff,2.4);rim.position.set(-3,1.5,-3);
scene.add(key,rim,new THREE.HemisphereLight(0xd9ccff,0x1a1030,.5));
const rig=new THREE.Group(),body=new THREE.Group(),parts={};rig.add(body);scene.add(rig);
let talking=false,mood='',mt=0,sq=0,sv=0,wave=0,both=0,spin=0,bt=2,bl=0,mouth=0,squint=0,droop=0;const look={x:0,y:0};
window.harley={talk(v){talking=v},mood(m){mood=m;mt=0;
  if(m==='poke'){sv-=5.5;wave=1;bl=1}
  if(m==='happy'){sv-=4;both=.8}
  if(m==='party'){sv-=5;both=1.8;if(!calm)spin=Math.PI*2}
  if(m==='look')wave=1}};
/* the painted texture has scratches and the surface small dents on the black visor: give that area one colour and smooth normals */
function cleanVisor(m){m=m.clone();m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHead,vGlass;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHead=position;vGlass=normalMatrix*(vec3(position.x,position.y,position.z-1.)/vec3(137.,86.,110.));');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vHead,vGlass;').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vGlass),visor));').replace('#include <map_fragment>',`#include <map_fragment>
    vec2 q=abs(vec2(vHead.x/8.9,(vHead.z-3.1)/6.17));float e=pow(pow(q.x,3.)+pow(q.y,3.),1./3.);
    float visor=(1.-smoothstep(.93,.97,e))*step(3.,vHead.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0095),visor);`)};return m}
window.createImageBitmap=undefined; /* loads the textures as <img> blobs, which the page's security policy allows */
new GLTFLoader().load('harley.glb',g=>{const root=g.scene;
  root.traverse(o=>{if(o.name)parts[o.name]=o;if(!o.isMesh)return;const n=o.material.name;
    if(n==='CuteHarley_Mat'){if(o.name==='Head')o.material=cleanVisor(o.material);o.material.roughness=.34;o.material.envMapIntensity=1.1}
    else if(n==='Harley_Purple')o.material=new THREE.MeshStandardMaterial({color:0x5b24c4,emissive:0x7a3cff,emissiveIntensity:/Ear|Core|Mouth/.test(o.name)?1.6:.4,roughness:.3})});
  const flat=(r,g,b)=>new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(r,g,b,THREE.SRGBColorSpace),toneMapped:false});
  for(const s of['L','R'])for(const[p,m]of[['',flat(.72,.62,1)],['_Iris',flat(.84,.79,1)],['_Shine',flat(1,1,1)]]){const o=parts['Eye'+s+p];if(o){o.material=m;o.userData.b=o.position.clone()}}
  for(const p of['ArmL','ArmR'])if(parts[p])parts[p].userData.r=parts[p].rotation.y;
  const bb=new THREE.Box3().setFromObject(root),sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3()),k=1.7/sz.y;
  root.scale.multiplyScalar(k);root.position.sub(c.multiplyScalar(k));body.add(root);box.append(canvas);box.classList.add('live');wave=1;fit();loop()},undefined,()=>{});
function fit(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.position.z=3.7*Math.max(1,.74/cam.aspect);cam.updateProjectionMatrix();R.render(scene,cam)}
const sizeRO=new ResizeObserver(fit);sizeRO.observe(box);
addEventListener('pointermove',e=>{const r=box.getBoundingClientRect();look.x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/300));look.y=Math.max(-1,Math.min(1,-(e.clientY-r.top-r.height/2)/300))},{passive:true});
addEventListener('pointerdown',e=>{const r=box.getBoundingClientRect();look.x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/300));look.y=Math.max(-1,Math.min(1,-(e.clientY-r.top-r.height/2)/300))},{passive:true});
let seen=true;const viewIO=new IntersectionObserver(e=>{seen=e[0].isIntersecting});viewIO.observe(box);
const clock=new THREE.Clock();
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;if(!seen||document.hidden)return;
  const k=1-Math.pow(.0016,dt);mt+=dt;
  const sad=mood==='sad'&&mt<2.2,joy=(mood==='happy'||mood==='party')&&mt<1.8;
  squint+=((joy?.5:sad?.35:0)-squint)*k;droop+=((sad?1:0)-droop)*k;
  spin*=Math.pow(.02,dt);
  rig.rotation.y+=(look.x*.35-rig.rotation.y)*k;rig.rotation.x+=((-look.y*.16+droop*.22)-rig.rotation.x)*k;
  sv+=(-sq*60-sv*7)*dt;sq+=sv*dt;
  body.rotation.y=spin;body.position.y=(calm?0:Math.sin(t*1.6)*.035)+(calm?0:Math.max(0,sq)*.18)-droop*.04;body.rotation.z=calm?0:Math.sin(t*.9)*.025+droop*.1;
  body.scale.set(1-sq*.1,1+sq*.14,1-sq*.1);
  bt-=dt;if(bt<0){bl=1;bt=2.5+Math.random()*3}bl=Math.max(0,bl-dt*7);
  const lid=(1-Math.sin(Math.min(1,bl)*Math.PI)*.92)*(1-squint);
  for(const s of['L','R'])for(const p of['','_Iris','_Shine']){const o=parts['Eye'+s+p];if(!o)continue;o.scale.z=lid;if(p){const b=o.userData.b;o.position.x+=(b.x+look.x*.55-o.position.x)*k;o.position.z+=(b.z-look.y*.45-o.position.z)*k}}
  mouth+=((talking?1.2+Math.abs(Math.sin(t*13))*2:joy?1.5:1)-mouth)*Math.min(1,dt*22);if(parts.Mouth)parts.Mouth.scale.z=mouth;
  wave=Math.max(0,wave-dt*.9);both=Math.max(0,both-dt*.8);const f=Math.sin(t*14)*.35;
  if(parts.ArmL)parts.ArmL.rotation.y=parts.ArmL.userData.r+f*Math.min(1,wave+both);
  if(parts.ArmR)parts.ArmR.rotation.y=parts.ArmR.userData.r-f*Math.min(1,both)-Math.sin(t*1.6+1)*.05;
  for(const n of['EarLightL','EarLightR','Core'])if(parts[n])parts[n].material.emissiveIntensity=1.3+Math.sin(t*2.2)*.4+(talking?.8:0)+both;
  R.render(scene,cam)}
}
