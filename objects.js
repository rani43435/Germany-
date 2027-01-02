/* The ten chapter objects: materials and the one small motion each of them has.
   Shapes come from chapters.glb (tools/models.py). Axes inside an object are Blender's: z is up, -y looks at you. */
import * as THREE from 'three';
const TAU=Math.PI*2,{sin,cos,abs,min,max,exp,PI}=Math;
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),ease=u=>{u=clamp(u);return u*u*(3-2*u)};
const out=u=>1-Math.pow(1-clamp(u),3);          // fast start, soft stop
const hop=(m,len)=>m>0&&m<len?4*(m/len)*(1-m/len):0; // thrown and caught: a parabola
const hold=(m,a,b,c)=>m<a?ease(m/a):m<b?1:1-ease((m-b)/c); // in, stay, back

/* colours are linear, the same numbers as the pictures */
const TONE={ivory:[.93,.9,.97],violet:[.3,.125,1],lav:[.6,.46,1],deep:[.085,.04,.26],ink:[.008,.006,.018],glow:[.55,.42,1],lamp:[.3,.125,1]};
/* violet stays violet: Khronos neutral tone mapping in place of ACES, and soft shadows also dim the reflections */
function finish(s){
  s.fragmentShader=s.fragmentShader
    .replace('void main() {',`vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));
      if(p<.76)return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
      void main() {`)
    .replace('#include <aomap_fragment>','reflectedLight.indirectSpecular*=vColor.r;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=vColor.r;\n#endif')
    .replace('#include <tonemapping_fragment>','gl_FragColor.rgb=neutral(gl_FragColor.rgb*.92);')}
function solid(k,env){
  const m=new THREE.MeshPhysicalMaterial({color:new THREE.Color(...TONE[k]),vertexColors:true,roughness:k==='ink'?.14:.36,clearcoat:.45,clearcoatRoughness:.16,envMap:env,envMapIntensity:1,transparent:true});
  if(k==='glow'||k==='lamp'){m.emissive=new THREE.Color(.62,.48,1);m.emissiveIntensity=k==='glow'?1.1:.5}
  m.onBeforeCompile=finish;m.customProgramCacheKey=()=>'object';return m}
/* steam bends and thins as it rises; smoke is the same mist on a ball */
const mist=steam=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},a:{value:1},f:{value:1},ph:{value:0},grow:{value:1}},
  vertexShader:`uniform float t,ph,grow;varying vec3 vN,vV;varying float vH;
  void main(){vec3 p=position;vH=0.;${steam?`float h=p.z;vH=h;
    float r=smoothstep(0.,.22,h)*pow(max(0.,1.-h),.55)*(.72+.5*sin(h*6.5-t*2.1+ph));p.xy*=max(r,.02)*1.25;
    p.x+=sin(h*5.2-t*1.25+ph)*.17*smoothstep(0.,.5,h);p.y+=cos(h*4.1-t*.9+ph)*.06*h;p.z=h*1.25*grow;`:''}
    vec4 m=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform float a,f;varying vec3 vN,vV;varying float vH;
  void main(){float e=abs(dot(normalize(vN),vV));gl_FragColor=vec4(.86,.8,1.,a*f*pow(e,1.5)*${steam?'smoothstep(0.,.16,vH)*pow(max(0.,1.-vH),.8)*.9':'.5'});}`});

/* t: seconds, m: seconds since this object's moment began, p: its parts, d(part,{x,y,z,rx,ry,rz,s}): move from rest */
const MOVE={
  hello(t,m,p,d){const k=hop(m,.7);d(p.a,{z:sin(t*1.1)*.05,ry:sin(t*.8)*.025-k*.07,s:1+k*.05});d(p.b,{z:sin(t*1.1+2.2)*.05,ry:sin(t*.8+1.6)*.03+hop(m-.45,.7)*.08});
    for(let i=0;i<3;i++)d(p['d'+i],{z:max(0,sin(t*3.6-i*.75))*.11*(.35+.65*ease(sin(t*.9)*1.5+.6))})},
  coffee(t,m,p,d){const w=exp(-m*.9)*sin(m*5)*.05;d(p.heart,{rz:sin(t*.5)*.22+w*3});for(let i=0;i<3;i++){const u=p['steam'+i].mist.uniforms;u.t.value=t+i*3.1;u.ph.value=i*2.1;u.grow.value=1+.22*hold(m,1.2,3,2)}},
  table(t,m,p,d){const h=hop(m,1.25);d(p.pretzel,{z:h*.75+sin(t*1.2)*.012+.012,rz:TAU*ease((m-.2)/.85)*(m<1.25?1:0),rx:-h*.22});
    const k=hop(m-.9,.6);d(p.fork,{rz:sin(t*.7)*.018-k*.05,z:k*.1});d(p.knife,{rz:sin(t*.7+1)*.018+k*.05,z:k*.1})},
  euro(t,m,p,d){d(p.coin,{rz:sin(t*.6)*.26+(m<2.6?TAU*2*out(m/2.6):0),z:sin(t*1.1)*.035});for(let i=0;i<4;i++)d(p['c'+i],{z:hop(m-1.5-i*.05,.42)*.05*i})},
  bag(t,m,p,d){const k=hold(m,.7,1.5,.8);d(p.card,{z:sin(t*1.2)*.05+k*.42,y:-k*.2,rx:sin(t*.9)*.03-k*.16,rz:sin(t*.7)*.035,ry:k*.14});
    const w=exp(-m*1.3)*sin(m*7)*.1;d(p.h0,{rx:sin(t*1.1)*.03+w});d(p.h1,{rx:sin(t*1.1+.8)*.03+w*.8})},
  train(t,m,p,d){const a=1+2.2*exp(-m*1.1);d(p.car,{x:sin(t*17)*.006*a,z:abs(sin(t*8.5))*.011*a,ry:sin(t*9.3)*.0045*a,rx:sin(t*6.1)*.0035*a});
    const u=(t*.5%1);for(let i=0;i<6;i++){const y=i+u;d(p['s'+i],{y:u*.68,s:ease(y*2.2)*ease((6-y)*1.6)})}
    p.lamps.glow(.5+.35*sin(t*1.7)+1.6*exp(-m*1.4))},
  lost(t,m,p,d){for(let i=0;i<3;i++){const k=max(0,m-i*.16);d(p['s'+i],{rz:sin(t*.8+i*2.1)*.06+exp(-k*1.25)*sin(k*5.2)*.62*(i%2?-1:1)})}},
  snail(t,m,p,d){const g=sin(t*1.9),x=sin(t*.3)*.16;d(p.foot,{x,sx:1+g*.035,sz:1-g*.03});d(p.shell,{x:x+.02*g,z:-g*.018,ry:sin(t*1.9-.7)*.03});
    for(let i=0;i<2;i++){const k=hold(m-i*.12,.28,.95,.9);d(p['e'+i],{s:1-.62*k,rx:sin(t*1.3+i*1.9)*.1,ry:sin(t*.9+i*2.4)*.13})}},
  home(t,m,p,d){const k=hold(m,.9,3.1,1.2);d(p.door,{rz:-1.25*k});p.light.glow(.25+.1*sin(t*1.3)+1.3*k);
    for(let i=0;i<3;i++){const u=(t*.15+i/3)%1,q=p['p'+i];d(q,{z:u*1.25-.05,x:sin(u*4+i)*.13*u+u*.12,s:.35+u*1.15});q.mist.uniforms.a.value=ease(u*4)*ease((1-u)*1.7)}},
  uni(t,m,p,d){const T=1.3,h=hop(m,T),land=max(0,m-T);d(p.cap,{z:h*1.0+sin(t*1.1)*.01+.01,rz:m<T?TAU*ease((m-.1)/(T-.2)):0,rx:h*.16});
    const sw=m<T?-.5*sin(m/T*PI)*(1-2*m/T):.55*exp(-land*1.7)*sin(land*6.5);d(p.tassel,{rx:sw+sin(t*1.2)*.05,ry:sw*.5+sin(t*.9)*.04})}};
/* what Harley looks at, and how long the object rests between two moments */
const FOCUS={hello:'a',coffee:'steam1',table:'pretzel',euro:'coin',bag:'card',train:'lamps',lost:'s0',snail:'e0',home:'door',uni:'cap'};
const REST=8.5;

/* the meshes are stored with small whole numbers; the mist shader needs real lengths */
function real(mesh,top){const g=mesh.geometry,n=g.attributes.position,a=new Float32Array(n.count*3);for(let i=0;i<n.count;i++){a[i*3]=n.getX(i);a[i*3+1]=n.getY(i);a[i*3+2]=n.getZ(i)}
  const q=new THREE.BufferGeometry();q.setIndex(g.index);q.setAttribute('position',new THREE.BufferAttribute(a,3));q.setAttribute('normal',g.attributes.normal);
  let M=new THREE.Matrix4();for(let o=mesh;o!==top;o=o.parent){o.updateMatrix();M.premultiply(o.matrix);if(o!==mesh){o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1)}}
  q.applyMatrix4(M);mesh.geometry=q;mesh.position.set(0,0,0);mesh.quaternion.identity();mesh.scale.set(1,1,1)}

export function makeObjects(gltf,env){const made={},named={};
  gltf.scene.updateMatrixWorld(true);gltf.scene.traverse(o=>{const n=o.userData.name||o.name;if(n&&!o.isMesh)named[n]=o});
  for(const name in MOVE){const root=named[name];if(!root)continue;
    const mid=named[name+'.mid'],mats=[],mists=[],parts={},solids={},spin=new THREE.Group(),at=new THREE.Group();
    at.add(root);root.position.set(0,0,0);root.add(spin);spin.add(mid); // at: place on the page, spin: turns around the object's own upright
    for(const n in named)if(n.startsWith(name+'.')&&n!==name+'.mid'){const o=named[n],r=parts[n.slice(name.length+1)]=o;r.rest={p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()};
      const meshes=[];(function own(c){for(const k of c.children)if(!named[k.userData.name||k.name]||k.isMesh){if(k.isMesh)meshes.push(k);own(k)}})(o);
      for(const e of meshes){const k=e.material.name.replace(/^m_/,'').replace(/[._]?\d+$/,'');
        if(k==='steam'||k==='puff'){real(e,o);e.material=o.mist=mist(k==='steam');mists.push(o.mist);e.renderOrder=3;e.frustumCulled=false}
        else{const own=k==='glow'||k==='lamp';e.material=own?solid(k,env):solids[k]??=solid(k,env);if(!mats.includes(e.material))mats.push(e.material);if(own)o.glow=v=>{e.material.emissiveIntensity=v}}}}
    const E=new THREE.Euler(),Q=new THREE.Quaternion();
    const d=(o,v)=>{if(!o)return;const r=o.rest;o.position.set(r.p.x+(v.x||0),r.p.y+(v.y||0),r.p.z+(v.z||0));
      if(v.rx||v.ry||v.rz)o.quaternion.copy(r.q).multiply(Q.setFromEuler(E.set(v.rx||0,v.ry||0,v.rz||0)));else o.quaternion.copy(r.q);
      const s=v.s??1;o.scale.set(r.s.x*max(.001,s*(v.sx||1)),r.s.y*max(.001,s),r.s.z*max(.001,s*(v.sz||1)))};
    /* a part moves in the axes of the frame it stands in */
    made[name]={name,at,spin,parts,focus:parts[FOCUS[name]],m:99,
      start(){this.m=0},
      update(t,dt){this.m+=dt;if(this.m>REST&&this.m<90)this.m=0;MOVE[name](t,this.m,parts,d)},
      still(){MOVE[name](1,99,parts,d)},
      fade(v){for(const x of mats)x.opacity=v;for(const x of mists)x.uniforms.f.value=v}}}
  return made}
