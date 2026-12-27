import * as THREE from 'three';
import {U,V3,wave,clamp,lerp,smooth,damp,rng} from './common.js';
import {buildTextures} from './textures.js';
import {buildModels,MAT,GEO,ridge} from './models.js';
import {Sky} from './sky.js';import {Water} from './water.js';import {Post} from './post.js';
import * as S from './story.js';import * as A from './audio.js';
const $=i=>document.getElementById(i),DEV=/dev/.test(location.search)||window.__DEV;
const native=m=>{try{window.webkit.messageHandlers.game.postMessage(m)}catch(e){}};
const hap=k=>native({haptic:k});
// ---- save
let save={seen:false,ch:0,done:false,letters:[],best:0,lit:0,mute:false,calm:false};
try{Object.assign(save,window.__SAVE||JSON.parse(localStorage.getItem('stf')||'{}'))}catch(e){}
const store=()=>{const j=JSON.stringify(save);try{localStorage.setItem('stf',j)}catch(e){}native({save:j})};

let R,scene,cam,sky,water,post,sun,hemi,lamp,boat,flame,wick,world,lh,lan,jel,boats,glow,rain,motes,birds,whale,dyn;
const g={state:'load',t:0,x:0,z:0,tx:0,vx:0,y:0,fl:80,ts:1,tsT:1,shake:0,chain:0,chainT:0,lit:0,inv:0,ci:0,endless:0,speed:0,flI:1,flash:0,hold:0,holding:false,beam:0,beamA:0,shineR:0,shineT:9,fleet:false};
let L=null,cine=null,cineT=0,cues=[],P=[];
const camP=V3(0,4,9),camL=V3(),ctx={};

export async function boot(){
  const cv=$('c');R=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',stencil:false});
  R.autoClear=false;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(50,1,.1,1400);
  try{await document.fonts.load('40px "La Belle Aurore"')}catch(e){}
  await pause();buildTextures();await pause();buildModels();await pause();
  sky=new Sky(R);scene.add(sky.mesh);water=new Water();scene.add(water.mesh);post=new Post(R);
  sun=new THREE.DirectionalLight(0xffffff,1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=3.2;sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;const sc=sun.shadow.camera;sc.left=sc.bottom=-46;sc.right=sc.top=46;sc.near=1;sc.far=220;scene.add(sun,sun.target);
  hemi=new THREE.HemisphereLight(0x9fc4ff,0x203040,0);scene.add(hemi);
  lamp=new THREE.PointLight(0xff9a45,0,34,1.5);scene.add(lamp);
  boat=new THREE.Group();const hull=new THREE.Mesh(GEO.boat,MAT.paper);hull.castShadow=hull.receiveShadow=true;boat.add(hull);
  const wax=new THREE.Mesh(new THREE.CylinderGeometry(.075,.085,.5,14),MAT.wax=waxMat());wax.position.set(0,.5,.72);boat.add(wax);wick=V3(0,.8,.72);boat.scale.setScalar(1.25);scene.add(boat);
  flame=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`uniform float uFlameI;varying vec2 v;void main(){v=uv;vec4 c=viewMatrix*vec4(modelMatrix[3].xyz,1.);float s=.25+.75*uFlameI;c.xy+=vec2(position.x*.62,(position.y+.3)*.98)*s;gl_Position=projectionMatrix*c;}`,
   fragmentShader:`varying vec2 v;uniform float uTime,uFlameI;float h(float n){return fract(sin(n)*4375.5);}float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
void main(){vec2 p=v*2.-1.;p.y=p.y*.5+.5;float sw=(n(uTime*5.+p.y*2.6)-.5)*.62*p.y+(n(uTime*13.+p.y*5.)-.5)*.2*p.y;p.x+=sw;float w=.66*pow(max(p.y+.02,0.),.42)*pow(max(1.-p.y,0.),.8)*1.5;float d=abs(p.x)/max(w,.001);float a=smoothstep(1.,.25,d)*step(0.,p.y);
vec3 c=mix(vec3(1.,.27,.04),vec3(1.,.78,.36),smoothstep(1.,.2,d))*mix(1.25,.8,p.y);c=mix(c,vec3(.25,.35,1.)*.5,smoothstep(.16,.0,p.y)*.7);float halo=exp(-dot(vec2(p.x*1.5,p.y-.35),vec2(p.x*1.5,p.y-.35))*5.);gl_FragColor=vec4((c*a*3.6*vec3(1.,.82,.6)+vec3(1.,.42,.1)*halo*.22)*min(uFlameI*1.6,1.),1.);}`}));flame.frustumCulled=false;scene.add(flame);
  world=new THREE.Group();scene.add(world);
  lh=GEO.lighthouse;scene.add(lh.G);
  lan=inst(GEO.lantern,MAT.lantern,150);jel=inst(GEO.jelly,MAT.jelly,26);jel.renderOrder=5;
  boats=new THREE.InstancedMesh(GEO.boatLo,MAT.paper,340);boats.frustumCulled=false;boats.visible=false;scene.add(boats);
  whale=new THREE.Mesh(GEO.whale,MAT.whale);whale.castShadow=true;whale.visible=false;whale.frustumCulled=false;scene.add(whale);
  glow=points(1100);rain=mkRain();motes=mkMotes();birds=mkBirds();
  g.ridges={};
  resize();addEventListener('resize',resize);input();ui();sound();
  look(S.CH[4]);title();
  $('load').classList.add('off');
  if(!DEV)requestAnimationFrame(loop);else window.__g={g,sim,draw,S,A,CH:S.CH,startChapter,opening,prologue,dawn,arrive,title,bot,resize,darkness,get L(){return L},post,cam,save,U,skipTo:t=>{for(let i=0;i<t*30;i++)sim(1/30)}};
}
const pause=()=>new Promise(r=>setTimeout(r,16));
function waxMat(){const m=new THREE.MeshStandardMaterial({color:0xf2dfc0,roughness:.45,emissive:0xff7a25});return m}
function inst(geo,mat,n){const m=new THREE.InstancedMesh(geo.clone(),mat,n);m.lit=new THREE.InstancedBufferAttribute(new Float32Array(n),1);m.lit.setUsage(THREE.DynamicDrawUsage);m.geometry.setAttribute('aLit',m.lit);m.frustumCulled=false;m.count=0;scene.add(m);return m}
function points(n){const q=new THREE.BufferGeometry();for(const[k,s]of[['position',3],['color',3],['aS',1]])q.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*s),s).setUsage(THREE.DynamicDrawUsage));
  const m=new THREE.Points(q,new THREE.ShaderMaterial({uniforms:{uH:{value:800}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec3 color;attribute float aS;uniform float uH;varying vec3 vC;void main(){vC=color;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(aS*uH/max(-p.z,.3),0.,240.);}',fragmentShader:'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.)-.0067;gl_FragColor=vec4(vC*max(a,0.),1.);}'}));m.frustumCulled=false;m.n=n;scene.add(m);return m}
function mkRain(){const n=1500,p=new Float32Array(n*6),e=new Float32Array(n*2),r=rng(4);for(let i=0;i<n;i++){const a=[r()*40,r()*26,r()*40];p.set(a,i*6);p.set(a,i*6+3);e[i*2+1]=1}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(p,3));q.setAttribute('aE',new THREE.BufferAttribute(e,1));
  const m=new THREE.LineSegments(q,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute float aE;uniform float uTime,uFlash;varying float vA;void main(){vec3 v=vec3(6.,-30.,9.);vec3 p=position+v*uTime;vec3 o=cameraPosition+vec3(-20.,-10.,-34.);p=mod(p-o,vec3(40.,26.,40.))+o;p-=v*.022*aE;vA=(1.-aE)*(1.+uFlash*3.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:'uniform vec3 uFlame;varying float vA;void main(){gl_FragColor=vec4(vec3(.24,.31,.38)*vA,1.);}'}));m.frustumCulled=false;m.visible=false;scene.add(m);return m}
function mkMotes(){const n=420,p=new Float32Array(n*3),r=rng(9);for(let i=0;i<n*3;i++)p[i]=r();const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(p,3));
  const m=new THREE.Points(q,new THREE.ShaderMaterial({uniforms:{...U,uC:{value:new THREE.Color()},uH:{value:800},uV:{value:V3()},uK:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`uniform float uTime,uH,uK;uniform vec3 uV,uC;varying vec3 vC;void main(){vec3 b=vec3(46.,16.,46.);vec3 p=position*b+uV*uTime+sin(uTime*.6+position.yzx*40.)*.8;vec3 o=cameraPosition+vec3(-23.,-4.,-42.);p=mod(p-o,b)+o;float s=.05+.07*position.x;vC=uC*(uK>0.?.15+pow(.5+.5*sin(uTime*1.8+position.x*90.),6.)*2.:1.)*smoothstep(0.,.6,p.y);vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(s*uH/max(-q.z,.8),1.,26.);}`,fragmentShader:'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*max(exp(-d*d*4.)-.018,0.),1.);}'}));m.frustumCulled=false;scene.add(m);return m}
function mkBirds(){const G=new THREE.Group(),q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.2,0,0,.25,1.1,0,0, 0,0,-.2,-1.1,0,0,0,0,.25],3));
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:'uniform float uTime;void main(){vec3 p=position;float f=modelMatrix[3].x*.7;p.y+=abs(p.x)*sin(uTime*6.5+f)*.55;p.z+=abs(p.x)*.25;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'uniform vec3 uFogCol;void main(){gl_FragColor=vec4(uFogCol*.35,1.);}'});for(let i=0;i<13;i++){const b=new THREE.Mesh(q,m);b.frustumCulled=false;b.userData.o=[(i%5)*3.4+Math.sin(i*7)*2,Math.sin(i*3)*2.2,-i*2.1];G.add(b)}G.visible=false;scene.add(G);return G}

// ---- look of a chapter
function look(c){dyn=c;U.uSunDir.value.set(...c.sun).normalize();U.uSunCol.value.setRGB(...c.sunC);U.uFogCol.value.setRGB(...c.fog);U.uFogSun.value.setRGB(...c.fogS);U.uFogD.value=c.fogD;U.uWave.value=c.wave;
  sky.bake(c,scene);sky.lu.uGain.value=1;sun.color.setRGB(...c.sunC);sun.intensity=1.15;const w=water.u;w.uDeep.value.setRGB(...c.deep);w.uScat.value.setRGB(...c.scat);w.uRough.value=c.wave<.2?.07:c.wave>1?.26:.13;w.uFoam.value=c.wave>1?1.3:.8;
  MAT.lantern.uniforms.uSkyC.value.setRGB(...c.hor).multiplyScalar(.8).addScalar(.03);
  const p=post.mComp.uniforms,G=c.grade;p.uExp.value=c.exp;p.uLift.value.set(...G.lift);p.uGain.value.set(...G.gain);p.uGam.value.set(...G.gam);p.uSat.value=G.sat;p.uCon.value=G.con;post.mVol.uniforms.uVol.value=c.vol;post.mVol.uniforms.uShaft.value=c.shaft;
  rain.visible=!!c.rain;birds.visible=!!c.birds;const m=motes.material.uniforms;motes.visible=!!c.motes;const K={gold:[[.9,.5,.2],[.5,.1,.4],0],pale:[[.2,.3,.3],[.3,.05,.3],0],snow:[[.35,.45,.6],[.8,-1.1,.5],0],fire:[[1.2,.8,.3],[.1,.05,.1],1]}[c.motes];if(K){m.uC.value.setRGB(...K[0]);m.uV.value.set(...K[1]);m.uK.value=K[2]}
  for(const k in g.ridges)g.ridges[k].visible=false;if(c.ridge){const k=c.ridge.join();if(!g.ridges[k]){g.ridges[k]=ridge(...c.ridge);scene.add(g.ridges[k])}g.ridges[k].visible=true;g.ridge=g.ridges[k]}
  A.ambience(c.wave>1?.8:c.wave<.2?.18:.4,c.wave>1?.2:.035,c.rain?.11:0);post.first=true}

// ---- level generation: a hidden safe line winds down the channel; hazards never touch it
function clearWorld(){while(world.children.length)world.remove(world.children[0])}
function add(geo,mat,x,y,z,s=1,ry=0,rx=0,rz=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(Array.isArray(s))m.scale.set(...s);else m.scale.setScalar(s);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;world.add(m);return m}
function build(ci,seed){clearWorld();const c=S.CH[ci],r=rng(seed*131+ci*17+3),p1=r()*6,p2=r()*6,path=z=>(Math.sin(z*.024+p1)*.62+Math.sin(z*.053+p2)*.38)*9.5*smooth(0,70,z);
  const l={c,ci,path,lan:[],emb:[],slip:[],obs:[],said:0,cp:0,arch:[]};const slips=[.24,.53,.81].map(f=>f*c.len);
  if(c.kit!=='still'){
    let k=0;for(let z=38;z<c.len-20;z+=8.5+r()*4){const g4=(k++/5|0)%4;const off=g4===2?(k%2?1:-1)*(5.5+r()*2.5):(r()-.5)*2;l.lan.push({x:clamp(path(z)+off,-14.5,14.5),z,lit:0,on:false,ph:r()*6})
      if(g4===3)for(let i=0;i<3;i++)l.emb.push({x:clamp(path(z+i*2.4)+(r()-.5)*7,-14,14),z:z+i*2.4,y:.9,ph:r()*6})}
    slips.forEach((z,i)=>l.slip.push({x:clamp(path(z)+(i%2?-6:6),-13,13),z,i}));
    const safe=(x,z,rad)=>{for(let d=-rad-3;d<=rad+3;d+=2)if(Math.abs(x-path(z+d))<rad+2.7)return false;return!l.slip.some(s=>Math.hypot(s.x-x,s.z-z)<rad+3.4)&&!l.lan.some(s=>Math.hypot(s.x-x,s.z-z)<rad+1.2)&&!l.obs.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+rad+3)};
    const ob=(x,z,rad,m)=>{l.obs.push({x,z,r:rad,m})};
    const kits={
      harbour(x,z,big){if(big){const s=4+r()*6;ob(x,z,s*1.02,add(GEO.rocks[r()*6|0],MAT.rock,x,-.6,-z,[s,s*(.6+r()*.5),s],r()*6));return}const q=r();if(q<.5){const s=1.5+r()*1.7;ob(x,z,s*1.0,add(GEO.rocks[r()*6|0],MAT.rock,x,-.35,-z,s,r()*6))}else if(q<.78){const m=add(GEO.buoy,MAT.painted,x,0,-z,1);m.userData.bob=r()*6;ob(x,z,1.05,m)}else{const m=add(GEO.skiff,MAT.painted,x,0,-z,1.05,r()*6);m.userData.bob=r()*6;ob(x,z,1.9,m)}},
      town(x,z,big){const q=r();if(big?q<.2:q<.08){const h=GEO.spire,y=-1.5-r()*2;group(h,x,y,z,1,r()*.5,(r()-.5)*.12);ob(x,z,3,null)}else{const h=GEO.houses[r()*4|0],sc=big?1.15:.62;group(h,x,big?-2.2-r()*1.6:-1.3-r()*.6,z,sc,big?(r()-.5)*.5:r()*6,(r()-.5)*.14);ob(x,z,h.r*sc,null)}},
      ice(x,z,big){const s=big?5+r()*6:1.5+r()*1.8;ob(x,z,s*1.0,add(GEO.bergs[r()*4|0],MAT.ice,x,-.5*s*.3,-z,[s,s*(.8+r()*.6),s],r()*6))},
      storm(x,z,big){const q=r();if(!big&&q<.16){const m=add(GEO.wreck,MAT.wood,x,-.8,-z,.8,r()*6,.1,(r()-.5)*.5);ob(x,z,2.9,m);return}const s=big?5+r()*6:1.6+r()*1.9;ob(x,z,s*1.0,add(GEO.rocks[r()*6|0],MAT.rock,x,-.5,-z,[s*.85,s*(1.1+r()*.9),s*.85],r()*6))}};
    if(c.kit==='town')for(const f of[.16,.39,.67,.9]){const z=f*c.len,x=path(z);add(GEO.arch,MAT.brick,x,-1.2,-z,1,Math.atan2(path(z-3)-path(z+3),6)*-1);for(const s of[-1,1]){ob(x+s*6.2,z,1.25,null)}}
    for(let z=46;z<c.len-14;z+=11/c.dens){for(let k=0;k<7;k++){const x=(r()*2-1)*15,zz=z+r()*6,rad=c.kit==='town'?3.1:2.6;if(safe(x,zz,rad)){kits[c.kit](x,zz,false);break}}}
    for(let z=6;z<c.len+110;z+=c.kit==='town'?11:15)for(const s of[-1,1]){if(r()<.24)continue;if(c.kit==='ice'&&((s>0&&z>345&&z<450)||(s<0&&z>600&&z<715)))continue;const x=s*(24+r()*20);kits[c.kit](x,z+r()*8,true)}
  }else slips.forEach((z,i)=>l.slip.push({x:[4,-5,3][i],z,i}));
  l.slip.forEach(s=>{s.m=add(GEO.slip,MAT.paper,s.x,1,-s.z,1.15);s.m.castShadow=false});
  return l}
function group(h,x,y,z,s,ry,rz){for(const[k,m]of[['wall','brick'],['roof','tile'],['win','glass'],['frame','wood']])if(h[k])add(h[k],MAT[m],x,y,-z,s,ry,0,rz)}
function placeLH(z,x=0,s=1){lh.G.position.set(x,0,-z);lh.G.scale.setScalar(s);lh.G.updateMatrixWorld()}
function lampOn(k){lh.lamp.material.color.setRGB(14*k+.02,10*k+.02,5.2*k+.03);g.beam=k}
function winOn(i,k){lh.wins[i].material.color.setRGB(.03+5.5*k,.035+2.5*k,.05+.75*k)}
function fleetInit(){const r=rng(77);g.fl60=Array.from({length:84},(_,i)=>{const a=r()*6.283,air=i%2,d=6.5+Math.pow(r(),.7)*52;let ox=Math.cos(a)*d*(air?1:.85),oz=-(Math.sin(a)*d*.85)-(air?14:6);if(!air&&oz>-5)ox+=Math.sign(ox)*7;return{ox,oz,y:air?2.5+r()*17:0,k:0,at:i/84,ph:r()*6}})}

// ---- captions, letters, prompts
let capT=0,capEnd=0;function say(t,d=4){$('cap').textContent=t;$('cap').className='on';capEnd=g.t+d}
function clearCap(){$('cap').className='';capEnd=0}
function prompt_(t){const e=$('hint');if(t){e.textContent=t;e.className='on'}else e.className=''}
function letter(ci,i){const id=ci*3+i;if(!save.letters.includes(id))save.letters.push(id);store();$('lt').textContent=S.CH[ci].letters[i];$('letter').className='on';g.tsT=.16;g.letT=ci===4?1.3:clamp(1.6+S.CH[ci].letters[i].length*.045,2.6,5.6);A.sfx.letter();hap('success')}
function closeLetter(){$('letter').className='';g.letT=0;g.tsT=1}
const bars=b=>document.body.classList.toggle('cine',b),fade=(to,k=1.4,c=0)=>{g.fadeT=to;g.fadeK=k;post.mComp.uniforms.uFadeC.value.setScalar(c)};
function run(list){cues=list.slice().sort((a,b)=>a[0]-b[0]);cineT=0}
const lines=l=>l.map(([t,d,s])=>[t,()=>say(s,d)]);
function show(id){for(const e of document.querySelectorAll('.scr'))e.classList.toggle('on',e.id===id)}
function skipBtn(fn){$('skip').onclick=e=>{e.stopPropagation();fn()};$('skip').className=fn?'on':''}

// ---- scenes
function reset(){cred(-1);$('big').className=$('card').className='';g.inv=0;g.chain=g.chainT=0;g.shineT=9;cine=null;cues=[];P.length=0;clearCap();prompt_('');closeLetter();skipBtn(null);g.letT=0;g.ts=g.tsT=1;g.holding=false;g.fleet=false;g.fade=1;fade(0,1.2);lh.F.visible=false;boats.visible=false;whale.visible=false;g.whale=null;g.beam=0;lampOn(0);for(let i=0;i<6;i++)winOn(i,0);lh.G.visible=true;jel.count=0;$('hud').className='';boat.visible=true;g.shake=0;g.flash=0;g.nextL=3;g.pd=0}
function title(){reset();look(S.CH[4]);L=build(4,1);clearWorld();L.slip=[];g.state='title';g.x=g.tx=0;g.z=0;g.vx=0;g.speed=1.6;g.fl=90;g.flI=.8;placeLH(300,34,1.4);bars(false);show('title');$('go').textContent=save.ch>0&&!save.done?'Continue':'Begin';$('endless').hidden=!save.done;A.song('title');
  cine=t=>{const a=.75+Math.sin(t*.05)*.22,p=cam.aspect<1;camP.set(g.x+Math.sin(a)*(p?10:6.2)-(p?0:1.0),1.5+Math.sin(t*.13)*.2,-g.z+Math.cos(a)*(p?10:6.2));camL.set(g.x+(p?.2:1.9),p?2.6:1.35,-g.z-1.2)}}
// Opening credits: five short shots cut to the music, then silence
const makeJel=c=>{const r=rng(5);g.jel=Array.from({length:26},()=>({x:(r()*2-1)*34,y:4+r()*13,z:40+r()*c.len,s:.8+r()*1.7,ph:r()*6}));g.jel.forEach(j=>{if(Math.abs(j.x)<7)j.y+=4})};
function cred(i){const e=$('cred');if(i<0){e.className='';return}const[a,b,w]=S.OPENING[i];$('cs').textContent=a;$('cb').textContent=b;e.className='';void e.offsetWidth;e.className='on '+w+(i===0?' ident':'')}
async function opening(){save.seen=true;store();reset();show('');bars(true);g.state='cine';g.fade=1;fade(1);boat.visible=false;A.song(null,.3);A.ambience(0,0,0);const me=g.op={};skipBtn(()=>{g.op=null;prologue()});await A.whenReady();if(g.op!==me)return;
  let n=-1;const po=()=>cam.aspect<1;
  // [chapter look, distance along the level]
  const SH=[[4,0],[0,250],[1,226],[2,150],[3,300],[4,0]];
  const cut=i=>{n=i;const[ci,z]=SH[i],c=S.CH[ci];look(c);L=build(ci,1);g.ci=ci;g.z=z;g.x=g.tx=L.path(z);g.vx=0;g.speed=i&&i<5?c.speed:0;g.flash=0;lampOn(0);boat.visible=i<5;g.flI=i?.95:0;g.fl=90;L.slip.forEach(s=>{s.got=1;s.m.visible=false});L.lan=L.lan.filter(l=>Math.abs(l.x-L.path(l.z))>3.2);if(i===0||i===5)clearWorld();
    if(i===0){sky.lu.uGain.value=.05;sky.lu.uStars.value=.12;sky.lu.uDisc.value.setScalar(0);scene.environmentIntensity=.05;sun.intensity=0;U.uSunCol.value.setScalar(.01);U.uFogCol.value.multiplyScalar(.05);U.uFogSun.value.multiplyScalar(.05);if(g.ridge)g.ridge.visible=false}
    if(ci===2)makeJel(c);placeLH(i===5?118:z+c.lh+(i?0:400),i===5?0:16,i===5?1:1.25);if(i===5){lampOn(1);g.beamA=-.75}if(i===4){g.flash=1;A.sfx.thunder()}g.shake=i===4?.6:0;P.length=0;g.fade=i?.0:1;fade(0,i?6:1.1);post.first=true;cred(i);if(i)hap('heavy')};
  cine=(t,dt)=>{const i=Math.min(5,Math.floor(t/5)),k=(t-i*5)/5;if(i!==n)cut(i);const p=po();
    if(i===0){g.flI=smooth(.7,1.5,t)*.9;const w=p?1.6:1.35;camP.set((-2.3+k*.5)*w,2.1-k*.15,(4.4-k*.6)*w);camL.set(0,p?2.1:1.9,.3);return}
    if(i<5){const nx=L.path(g.z);g.vx=dt>0?clamp((nx-g.x)/dt,-6,6):0;g.x=g.tx=nx;L.lan.forEach(l=>{if(l.z<g.z+15)l.on=true;if(l.on)l.lit=damp(l.lit,1,4,dt)})}
    const X=g.x,Z=-g.z,b=p?1.45:1;
    if(i===1){camP.set(X-5.6+k*3.4,1.15+k*1.3,Z+(4.6+k*2.4)*b);camL.set(X+1.5-k,1.7,Z-9)}
    if(i===2){camP.set(X+3.4-k*3,1.2+k*2.2,Z+(5+k*2)*b);camL.set(X+(p?-.6:1.6),(p?2.9:1.9)+k*.6,Z-14)}
    if(i===3){camP.set(X-4.6+k*2,1.4+k*3.2,Z+(5.4+k*3)*b);camL.set(X+(p?1:-1.8),(p?4.4:2.2)+k*.8,Z-13)}
    if(i===4){camP.set(X+2.6-k*1.6,Math.max(1.3,g.y+1.7),Z+(5+k*.8)*b);camL.set(X+(p?-.6:1.4),1.7,Z-8);if(k>.5&&!g.b2){g.b2=1;g.flash=1;A.sfx.thunder()}}
    if(i===5){const T=lh.top,a=.5-k*.35,d=(27-k*7)*b;camP.set(Math.sin(a)*d,T-7+k*4,-118+Math.cos(a)*d);camL.set(p?0:-7+k*1.5,T-1.2,-118)}};
  g.b2=0;A.song('intro',.05);
  run([[.5,()=>{A.sfx.match();hap('light')}],[4.7,()=>cred(-1)],[29.3,()=>{A.song(null,.25);hap('heavy');g.fade=1;fade(1);cred(-1);A.ambience(0,0,0)}],[31,()=>prologue()]])}
function prologue(){g.op=null;reset();show('');bars(true);look(S.CH[4]);L=build(4,2);clearWorld();L.slip=[];g.state='cine';g.z=0;g.x=g.tx=0;g.speed=0;g.flI=0;g.fl=0;placeLH(118,10,1);boat.visible=false;lampOn(1);g.beamA=1.2;A.song('title');
  skipBtn(()=>startChapter(0));
  cine=t=>{if(t<22){const k=smooth(0,22,t);camP.set(-7+k*5,2.3+k*1.2,14-k*16);camL.set(8-k*1,12-k*2,-118)}else{const k=(t-22)/18;const a=2.35-k*1.5;camP.set(Math.sin(a)*(5.4-k*.9)*(cam.aspect<1?1.5:cam.aspect<1.2?1.22:1),1.25+k*.75,Math.cos(a)*(5.4-k*.9)*(cam.aspect<1?1.5:cam.aspect<1.2?1.22:1)+.3);camL.set(0,.85+k*.35,.1);if(t<29)g.flI=smooth(27.4,28.6,t)*.75}};
  run([...lines(S.PROLOGUE),[16.6,()=>{A.song(null,.4);g.off=1}],[21.4,()=>fade(1,5)],[22,()=>{boat.visible=true;g.fl=78;fade(0,1.6);post.first=true}],[27.3,()=>{A.sfx.match();hap('light')}],[28,()=>A.song('still',.2)],
   [38.6,()=>{$('big').className='on'}],[43.4,()=>{$('big').className='';fade(1,2)}],[45,()=>startChapter(0)]])}
function startChapter(ci,endless=0){const c=S.CH[ci];const keep=endless>1?g.fl:88;reset();show('');bars(false);look(c);L=build(ci,endless?endless+20:1);g.state='play';g.ci=ci;g.endless=endless;g.z=0;g.x=g.tx=0;g.vx=0;g.fl=keep;g.flI=1;g.speed=c.speed;g.fleet=ci===4;if(ci===4){fleetInit();g.fl60.forEach(f=>f.k=1)}else if(!endless||endless===1)g.lit=ci===0||endless?0:g.lit;
  placeLH(c.lh,ci===4?0:16,ci===4?1:1.25);if(ci===4)placeLH(c.len+75);
  if(!endless&&ci>=save.ch){save.ch=ci;save.run=g.lit;store()}
  if(c.jelly)makeJel(c);
  $('hud').className='on';A.song(['harbour','town','whale','storm','still'][ci]);A.intensity(.5);
  $('ct').textContent=c.name;$('card').className='on';setTimeout(()=>$('card').className='',3600);
  camP.set(0,5,13);camL.set(0,1,-10);hud()}
function finishChapter(){const c=L.c;g.state='out';if(g.endless){fade(1,1.6);const n=g.endless+1;dist(c.len);run([[1.3,()=>startChapter((n-1)%4,n)]]);return}
  if(g.ci===4)return arrive();bars(true);$('hud').className='';fade(1,1.1);run([[.8,()=>say(c.end,3.4)],[4.8,()=>startChapter(g.ci+1)]])}
function dist(d){g.dist=(g.dist||0)+d}
function flameOut(){g.state='out';A.song(null,.5);hap('heavy');fade(1,1.6);$('hud').className='';
  if(g.endless){dist(g.z);const d=Math.round(g.dist);const nb=d>save.best;save.best=Math.max(save.best,d);store();run([[1.4,()=>{$('ed').textContent=d+' m';$('eb').textContent=nb?'Your furthest yet.':'Furthest: '+save.best+' m';show('over')}]]);return}
  run([[.9,()=>say('Not dark yet.',2.2)],[3.2,()=>{fade(0,1.2);clearCap();g.state='play';g.z=L.cp;g.x=g.tx=L.path(L.cp);g.vx=0;g.fl=80;g.inv=2.5;g.chain=0;$('hud').className='on';A.song(['harbour','town','whale','storm'][g.ci]);post.first=true;camP.set(g.x,5,-g.z+12)}]])}
// the storm takes the light; you shelter it; the lanterns you lit come back
function darkness(){g.state='cine';bars(true);$('hud').className='';A.song('dark',.3);A.ambience(.5,.12,.05);hap('heavy');A.sfx.thunder();g.flash=1;L.said=99;clearCap();g.hold=0;g.dk=0;fleetInit();
  cine=(t,dt)=>{g.speed=damp(g.speed,2.2,1,dt);U.uWave.value=damp(U.uWave.value,g.hold>.5?.14:.8,.5,dt);const o=g.hold;
    if(!g.dk){g.flI=Math.max(0,g.flI-dt*1.6);post.mComp.uniforms.uExp.value=damp(post.mComp.uniforms.uExp.value,.16,1.4,dt)}
    if(t>10&&g.dk<2){if(g.holding){g.hold=Math.min(1,g.hold+dt/3.4);if(Math.random()<dt*6)hap('soft')}else g.hold=Math.max(0,g.hold-dt*.25);g.dk=g.hold>0?1:0;g.flI=g.hold*.6*(.85+Math.random()*.15);if(g.hold>=1){g.dk=2;g.at=t;prompt_('');clearCap();say(S.RELIT,6);A.song('still',1);A.ambience(.2,.03,0);rain.visible=false;g.fleet=true;hap('success');cues.push([t+15,()=>fade(1,1)],[t+17,()=>startChapter(4)]);skipBtn(null)}}
    if(g.dk===2){const q=(t-g.at)/11;g.flI=damp(g.flI,1,1,dt);post.mComp.uniforms.uExp.value=damp(post.mComp.uniforms.uExp.value,dyn.exp*1.1,.35,dt);U.uFogD.value=damp(U.uFogD.value,.003,.4,dt);g.fl60.forEach((f,i)=>{if(!f.k&&q>f.at){f.k=.01;if(i%3===0)A.sfx.light(i/3%9)}});}
    const pull=g.dk===2?smooth(0,12,t-g.at):0;const a=.5+t*.03,d=4.6+pull*9;camP.set(g.x+Math.sin(a)*d,1.7+pull*3.4,-g.z+Math.cos(a)*d);camL.set(g.x,1+pull*1.6,-g.z-pull*5)};
  run([...lines(S.DARK),[10.4,()=>prompt_('Press and hold')]]);skipBtn(()=>startChapter(4))}
function arrive(){g.state='cine';bars(true);$('hud').className='';const z0=g.z,z1=L.c.len+75-22,x0=g.x,LZ=-(L.c.len+75);g.climb=0;let st=-1;
  cine=(t,dt)=>{const k=smooth(0,8,t);g.speed=0;g.z=lerp(z0,z1,k);g.x=g.tx=lerp(x0,2.4,k);g.vx=0;
    if(!g.lt){const c=g.climb,h=3+c*26,a=.55-c*1.2,d=lerp(26,15,smooth(0,1,c));const P0=V3(g.x*.5+2.5,2.0,-g.z+9),L0=V3(0,7+k*4,LZ);const P1=V3(Math.sin(a)*d,h+1+c*2,LZ+Math.cos(a)*d+2),L1=V3(0,h+2,LZ);const m=smooth(0,.12,c);camP.lerpVectors(P0,P1,m);camL.lerpVectors(L0,L1,m);
      if(t>6.5){if(g.holding)g.climb=Math.min(1,g.climb+dt/6.8);const i=Math.floor(g.climb*6.999)-1;if(i>st){st=i;if(i<6){winOn(i,1);A.sfx.step(i);hap('medium');for(let q=0;q<10;q++)spark(lh.wins[i].getWorldPosition(V3()),1.2)}}if(g.climb>=1)ignite()}}
  };g.lt=0;run([...lines(S.CLIMB.map(([a,b,c])=>[a,b,c])),[6.6,()=>prompt_('Press and hold')]]);skipBtn(()=>dawn())}
function ignite(){g.lt=1;prompt_('');clearCap();A.song('finale',.1);A.sfx.ignite();hap('heavy');g.flash=.6;g.beamA=2.2;for(let i=0;i<60;i++)spark(V3(0,lh.top,lh.G.position.z),7);const LZ=lh.G.position.z,T=V3(0,lh.top,LZ);let c0=cineT;
  g.fl60.forEach(f=>f.rise=1);
  cine=(t,dt)=>{t-=c0;lampOn(damp(g.beam,1,2.2,dt));if(t<8){const a=-.65-t*.11,d=15+t*1.9;camP.set(Math.sin(a)*d,T.y+1.5+t*.5,LZ+Math.cos(a)*d);camL.set(0,T.y-1-t*.3,LZ)}
    else if(t<16){const k=(t-8)/8;camP.set(-30+k*12,1.5+k*.8,LZ+72-k*8);camL.set(-3,15,LZ);if(t-dt<8)post.first=true}
    else{const k=(t-16)/9;camP.set(26-k*9,9+k*20,LZ+48+k*26);camL.set(0,16-k*5,LZ);if(t-dt<16)post.first=true}};
  run([[c0+2.2,()=>say(...S.LIT[0].slice(1).reverse())],[c0+9.4,()=>say(...S.LIT[1].slice(1).reverse())],[c0+22.5,()=>fade(1,1.2,1)],[c0+25.5,()=>dawn()]]);cineT=c0;skipBtn(()=>dawn())}
function dawn(){const lit=g.lit;reset();show('');bars(true);look(S.DAWN);L=build(4,3);clearWorld();L.slip=[];g.state='cine';g.lit=lit;boat.visible=true;g.flI=.8;g.fl=80;g.speed=0;g.z=0;g.x=g.tx=0;fade(0,.8,1);g.fade=1;const LZ=-70;placeLH(70);for(let i=0;i<6;i++)winOn(i,.35);lampOn(.0);lh.lamp.material.color.setRGB(2.2,1.5,.8);lh.F.visible=true;
  const r=rng(31);g.boats=Array.from({length:340},()=>{let x,z;do{x=(r()*2-1)*58;z=-(r()*170-14)}while(Math.hypot(x,(z-LZ)*1.1)<20||Math.hypot(x,z)<4);return{x,z,a:r()*6.3,s:.65+r()*.35}});boats.visible=true;A.song('dawn',.6);const T=lh.top+LZ*0;
  let cut=0;const shot=n=>{if(cut!==n){cut=n;post.first=true}};
  cine=t=>{if(t<13){shot(1);const k=t/13;camP.set(5-k*4,1.25+k*1.0,16-k*13);camL.set(1.5,3.5+k*2.5,LZ)}else if(t<24){shot(2);const k=(t-13)/11;camP.set(-26+k*20,9+k*2,-4-k*14);camL.set(-12+k*24,-1,-40)}else if(t<31){shot(3);const k=(t-24)/7;camP.set(17-k*4,3+k*19,LZ+27-k*4);camL.set(0,8+k*18,LZ)}else{shot(4);const k=(t-31)/15,a=.72-k*.16;camP.set(Math.sin(a)*(5.6+k*4),T-.5+k*1.2,LZ+Math.cos(a)*(5.6+k*4)+1);camL.set(-.3,T-1.1,LZ+1.9)}};
  run([...lines(S.DAWN_SAY),[45.5,()=>fade(1,.8)],[48,()=>say(S.DEDICATION,4)],[53,()=>{save.done=true;save.ch=4;save.lit=Math.max(save.lit,lit);store();bars(false);$('fin').textContent=`You lit ${lit} lanterns and found ${save.letters.length} of his 15 letters.`;show('end')}]]);skipBtn(()=>{cues=cues.filter(c=>c[0]>47);cineT=52;fade(1,4)})}

// ---- simulation
function spark(p,v=2,c=[2.4,1.1,.3],s=.13,life=1.4,gr=1.2){if(P.length<620)P.push({x:p.x,y:p.y,z:p.z,vx:(Math.random()-.5)*v*2,vy:Math.random()*v,vz:(Math.random()-.5)*v*2,c,s,l:life,m:life,gr})}
function light(l,i){l.on=true;g.lit++;g.chain=g.chainT>0?g.chain+1:1;g.chainT=2.6;g.fl=Math.min(100,g.fl+(3.6+Math.min(g.chain,10)*.12)*(g.endless?Math.max(.3,1-g.endless*.055):1));A.sfx.light(g.chain-1);hap('light');for(let k=0;k<9;k++)spark({x:l.x,y:1.2,z:-l.z},1.7);if(g.chain>2){$('chain').textContent='×'+g.chain;$('chain').className='';void $('chain').offsetWidth;$('chain').className='pop'}hud()}
function shine(){if(g.state!=='play'||g.shineT<.7||g.letT>0)return;if(g.ci!==4){if(g.fl<12)return;g.fl-=7}g.shineT=0;A.sfx.shine();hap('medium');for(let i=0;i<30;i++){const a=i/30*6.283;P.push({x:g.x,y:1,z:-g.z,vx:Math.cos(a)*17,vy:1+Math.random()*2,vz:Math.sin(a)*17-g.speed,c:[2,1,.35],s:.12,l:.9,m:.9,gr:.5})}
  if(L)L.lan.forEach(l=>{if(!l.on&&Math.hypot(l.x-g.x,l.z-g.z-5)<17)l.q=Math.hypot(l.x-g.x,l.z-g.z)/22});if(g.jel)g.jel.forEach(j=>{if(Math.hypot(j.x-g.x,j.z-g.z)<34)j.k=1});if(g.tut===1){g.tut=2;prompt_('')}}
const wv={};
function sim(dt0){const dtR=Math.min(dt0,.05);g.ts=damp(g.ts,g.tsT,7,dtR);const dt=dtR*g.ts;g.t+=dtR;U.uTime.value+=dt;
  if(capEnd&&g.t>capEnd)clearCap();
  g.fade=damp(g.fade,g.fadeT??0,(g.fadeK||1.4)*2,dtR);if(g.fadeT===0&&g.fade<.004)g.fade=0;
  cineT+=dtR;while(cues.length&&cues[0][0]<=cineT){cues.shift()[1]()}
  if(g.letT>0){g.letT-=dtR;if(g.letT<=0)closeLetter()}
  const c=L?L.c:null,play=g.state==='play',move=play||g.state==='title'||(g.state==='cine'&&g.speed>0)||g.state==='out';
  if(move){const sp=g.state==='play'?c.speed*(1+(g.endless?Math.min(g.endless,18)*.055:0)):g.speed;g.speed=play?damp(g.speed,sp*(g.inv>1.4?.55:1),2.5,dt):g.speed;g.z+=g.speed*dt}
  if(play){
    if(c.rain){const w=Math.sin(g.t*.7)+Math.sin(g.t*1.9)*.6;g.tx+=w*dt*2.2;A.gust(420+w*170);g.nextL-=dt;if(g.nextL<0){g.nextL=3.5+Math.random()*5;g.flash=1;A.sfx.thunder(.3+Math.random()*.9)}}
    g.tx=clamp(g.tx,-14.5,14.5);g.vx=damp(g.vx,clamp((g.tx-g.x)*3.4,-15,15),7,dt);g.x+=g.vx*dt;
    g.fl-=c.drain*(g.endless?1.05+g.endless*.13:1)*dt;g.inv=Math.max(0,g.inv-dt);g.shineT+=dt;g.chainT-=dt;if(g.chainT<=0)g.chain=0;
    const pr=g.z/c.len;A.intensity(clamp(.35+pr*.65));
    if(!g.endless)while(L.said<c.say.length&&pr>c.say[L.said][0]){say(c.say[L.said][1],4.4);L.said++}
    L.lan.forEach((l,i)=>{if(l.on)return;if(l.q!==undefined){l.q-=dt;if(l.q<=0)light(l,i)}else if(Math.abs(l.z-g.z)<3&&Math.hypot(l.x-g.x,l.z-g.z)<2.9)light(l,i)});
    L.lan.forEach(l=>{if(l.on)l.lit=damp(l.lit,1,5,dt)});
    L.emb.forEach(e=>{if(!e.got&&Math.hypot(e.x-g.x,e.z-g.z)<2.1){e.got=1;g.fl=Math.min(100,g.fl+3);A.sfx.ember();for(let k=0;k<4;k++)spark({x:e.x,y:e.y,z:-e.z},1.4)}});
    L.slip.forEach(s=>{if(!s.got&&Math.hypot(s.x-g.x,s.z-g.z)<(g.ci===4?6:2.7)){s.got=1;s.m.visible=false;for(let k=0;k<18;k++)spark(s.m.position,2.4,[1.6,1.4,1],.12);g.pd=(g.pd||0)+1;if(!g.endless)letter(g.ci,s.i);else g.fl=Math.min(100,g.fl+16);hud()}});
    if(g.inv<=0)for(const o of L.obs){const dx=g.x-o.x,dz=g.z-o.z,d=Math.hypot(dx,dz);if(d<o.r+.85){g.inv=1.9;g.fl-=17;g.shake=1;g.chain=0;const s=Math.sign(dx)||1;g.vx=s*9;g.tx=clamp(o.x+s*(o.r+3.6),-14.5,14.5);g.speed*=.3;A.sfx.hit();hap('heavy');for(let k=0;k<26;k++)spark({x:g.x,y:.4,z:-g.z-1},3.6,[.5,.6,.65],.2,1,-7);break}}
    for(const f of[.34,.67])if(pr>f&&L.cp<f*c.len)L.cp=f*c.len;
    if(g.ci===0&&!g.endless)tutorial(pr);
    if(g.ci===2&&!g.whale&&pr>.42)g.whale={t:0,z:g.z+66,x:cam.aspect<1?13:21,d:1};if(g.ci===2&&g.whale&&g.whale.t>12&&!g.whale.two&&pr>.74)g.whale={t:0,z:g.z+80,x:cam.aspect<1?-15:-25,d:-1,two:1};
    if(g.fl<=0){g.fl=0;flameOut()}else if(g.ci===3&&!g.endless&&pr>.93)darkness();else if(pr>=1)finishChapter()}
  if(g.whale){const w=g.whale,b=w.t;w.t+=dt;const T=5.4,k=b/T;if(!w.s){w.s=1;A.sfx.whale();if(!w.two)A.song('whale')}if(k<1.15){whale.visible=true;const y=-11+30*Math.sin(clamp(k,0,1.15)*Math.PI),a=Math.cos(k*Math.PI)*1.12;whale.position.set(w.x-w.d*k*7,y,-w.z-k*20);whale.rotation.set(a,w.d*.32,w.d*(k*2.0-.5));U.uBend.value=.5;const up=y>-3&&y<5;if(up&&Math.random()<.9)for(let i=0;i<7;i++)spark({x:whale.position.x+(Math.random()-.5)*5,y:.5,z:whale.position.z+(Math.random()-.5)*6},7,[.3,.45,.55],.24,1.7,-9);if(!w.a&&y>-4){w.a=1;A.sfx.splash();g.tsT=w.two?1:.42;hap('heavy')}if(!w.b&&k>.86){w.b=1;A.sfx.splash();g.shake=.7;g.tsT=1;for(let i=0;i<90;i++)spark({x:whale.position.x+(Math.random()-.5)*8,y:.5,z:whale.position.z+(Math.random()-.5)*12},9,[.3,.45,.55],.28,2.2,-9)}}else{whale.visible=false;if(!g.letT)g.tsT=1}}
  g.shake=Math.max(0,g.shake-dt*1.6);g.flash=Math.max(0,g.flash-dt*2.4);U.uFlash.value=g.flash*(.55+.45*Math.sin(g.t*50));
  if(g.off){g.beam=Math.max(0,g.beam-dtR*.9*(.6+Math.random()));lampOn(g.beam);if(g.beam<=0)g.off=0}
  g.beamA+=dt*.42;
  if(g.fleet&&g.fl60)for(const f of g.fl60){if(f.k>0)f.k=Math.min(1,f.k+dt*.6);if(f.rise)f.y+=dt*(.5+f.ph*.12)*(f.y>0?1:.55)}
  if(cine)cine(cineT,dtR);
  if(play||g.state==='title')g.flI=damp(g.flI,g.fl>0?.3+.7*g.fl/100:0,3,dt);if(g.state==='out'&&g.fl<=0)g.flI=damp(g.flI,0,4,dt);
  // boat on the waves
  const h=wave(g.x,-g.z,U.uTime.value,wv),w2=wave(g.x,-g.z-1.3,U.uTime.value),w3=wave(g.x,-g.z+1.3,U.uTime.value);
  const y=(h+w2+w3)/3;g.y=lerp(g.y,y,1-Math.exp(-14*dt||0));boat.position.set(g.x,g.y-.1,-g.z);boat.rotation.set(Math.atan2(w2-w3,2.6)*.8,-g.vx*.045,-g.vx*.028-wv.gx*.55+Math.sin(g.t*1.3)*.02,'YXZ');boat.updateMatrixWorld();
  U.uFlame.value.copy(wick).applyMatrix4(boat.matrixWorld);U.uFlame.value.y+=.16;flame.position.copy(U.uFlame.value);flame.position.y-=.18;U.uFlameI.value=boat.visible?g.flI*(.93+.07*Math.sin(g.t*17)*Math.sin(g.t*7.3))+(g.shineT<.8?(1-g.shineT/.8)*1.6:0):0;flame.visible=boat.visible&&g.flI>.01;
  if(boat.visible&&g.flI>.2&&Math.random()<dt*9)spark({x:flame.position.x,y:flame.position.y+.4,z:flame.position.z},.35,[1.8,.75,.18],.05,1.2,1);
  if(play&&Math.random()<dt*(L.c.wave>1?40:14)){const s=Math.random()<.5?-1:1;P.push({x:g.x+s*.5,y:g.y+.1,z:-g.z-1.1,vx:s*(1+Math.random()*1.6)+g.vx*.3,vy:.8+Math.random()*1.7,vz:-g.speed*.55,c:[.3,.35,.38],s:.09,l:.55,m:.55,gr:-6})}
  for(let i=P.length-1;i>=0;i--){const p=P[i];p.l-=dt;if(p.l<=0||p.y<-.6){P[i]=P[P.length-1];P.pop();continue}p.vy+=(p.gr>0?p.gr*.5:p.gr)*dt;const f=Math.exp(-dt*(p.gr>0?1.6:.4));p.vx*=f;p.vz*=f;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
  // camera
  if(!cine){const po=cam.aspect<1,k=1-Math.exp(-5*dt),wv2=g.whale&&g.whale.t<6.4&&!g.whale.two?smooth(0,1.2,g.whale.t)*smooth(6.4,5,g.whale.t):0;const tp=V3(g.x*.8,(po?4.5:3.15)+Math.max(0,g.y)*.7-wv2*1.4,-g.z+(po?10.2:7.8)),tl=V3(g.x*.86+g.vx*.12,(po?1.5:1.15)+g.y*.35,-g.z-9);if(wv2)tl.lerp(V3(whale.position.x*(po?.2:.62),Math.max(4,whale.position.y*.62),-g.z-26),wv2*.75);
    camP.x=lerp(camP.x,tp.x,k);camP.y=lerp(camP.y,tp.y,k);camP.z=tp.z+(camP.z-tp.z)*Math.exp(-3*dt);if(Math.abs(camP.z-tp.z)>14)camP.z=tp.z;camL.lerp(tl,1-Math.exp(-8*dt));camL.z=tl.z}
}
function tutorial(pr){if(!g.tut)g.tut=0;if(g.tut===0){if(g.z>8&&!g.steered)prompt_('Drag to steer');if(g.steered&&g.z>8){prompt_('');g.tut=.5}}if(g.tut===.5&&pr>.13&&$('cap').className===''){g.tut=1;prompt_('Tap to shine. It costs a little flame, and lights everything near you.')}if(g.tut===1&&pr>.34){g.tut=2;prompt_('')}}
function hud(){$('n').textContent=g.lit;document.querySelectorAll('#sl i').forEach((e,i)=>e.className=L&&L.slip.filter(s=>s.got).length>i?'got':'')}

// ---- draw
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),SC=V3(),PO=V3();
function setI(m,i,x,y,z,s,ry=0,rx=0,rz=0,lit){E.set(rx,ry,rz);M4.compose(PO.set(x,y,z),Q.setFromEuler(E),SC.setScalar(s));m.setMatrixAt(i,M4);if(m.lit)m.lit.array[i]=lit}
function draw(dt=1/60){const t=U.uTime.value,po=cam.aspect<1;
  cam.position.copy(camP);cam.position.y=Math.max(cam.position.y,wave(camP.x,camP.z,t)+.75);const sh=save.calm?0:g.shake*g.shake;const drift=save.calm?0:.035;cam.lookAt(camL.x+Math.sin(g.t*41)*sh*.7+Math.sin(g.t*.5)*drift*2,camL.y+Math.sin(g.t*37)*sh*.6+Math.sin(g.t*.37)*drift*2,camL.z);cam.rotateZ(-g.vx*.0035*(cine?0:1)+Math.sin(g.t*31)*sh*.02);cam.updateMatrixWorld();
  sky.mesh.position.copy(cam.position);if(g.ridge)g.ridge.position.set(cam.position.x,0,cam.position.z);
  // chapter lighthouse keeps its distance until the end
  if((g.state==='play'||g.state==='out')&&g.ci!==4)lh.G.position.z=-g.z-dyn.lh;if(g.state==='title')lh.G.position.z=-g.z-300;
  world.children.forEach(m=>{const d=cam.position.z-m.position.z;m.visible=d>-22&&d<(dyn.kit==='town'||dyn.kit==='storm'?190:300)&&!(m.userData.gone);if(m.visible&&m.userData.bob!==undefined){const b=m.userData.bob;m.position.y=wave(m.position.x,m.position.z,t);m.rotation.z=Math.sin(t*1.1+b)*.12;m.rotation.x=Math.sin(t*.9+b*2)*.1}});
  if(L)L.slip.forEach(s=>{if(s.got)s.m.visible=false;else{s.m.position.y=1.5+Math.sin(t*2+s.i)*.2;s.m.rotation.set(.25,t*1.4,.12)}});
  let n=0,gi=0;const G=glow.geometry.attributes,gp=(x,y,z,c,k,s)=>{if(gi>=glow.n)return;G.position.setXYZ(gi,x,y,z);G.color.setXYZ(gi,c[0]*k,c[1]*k,c[2]*k);G.aS.setX(gi++,s)};
  const near=[],W=[1,.45,.13];const ld=cam.position.z;
  const lantern=(x,y,z,s,k,ph)=>{if(n<150&&z<ld+3&&z>ld-230){setI(lan,n++,x,y,z,s,ph,Math.sin(t*1.3+ph)*.07,Math.sin(t*1.1+ph*2)*.07,k);if(k>.02){gp(x,y+.45*s,z,W,k*.55,1.5*s);if(y<3)near.push([(x-g.x)**2+(z+g.z+7)**2,x,y+.45*s,z,k])}}};
  if(L&&(g.state==='play'||g.state==='out'||g.state==='cine')&&!g.fleet)L.lan.forEach(l=>{lantern(l.x,wave(l.x,-l.z,t)-.05,-l.z,1.25,l.lit,l.ph)});
  if(g.fleet&&g.fl60)g.fl60.forEach(f=>{const x=g.x*.35+f.ox+Math.sin(t*.3+f.ph)*.8,z=-g.z+f.oz;if(f.k>0)lantern(x,f.y>0?f.y+Math.sin(t*.5+f.ph)*.4:wave(x,z,t)-.05,z,f.y>0?1.35:1.15,f.k*(f.y>0?.8:1),f.ph)});
  lan.count=n;lan.instanceMatrix.needsUpdate=true;lan.lit.needsUpdate=true;
  near.sort((a,b)=>a[0]-b[0]);water.lan.forEach((v,i)=>near[i]?v.set(near[i][1],near[i][2],near[i][3],near[i][4]):v.set(0,0,0,0));
  if(L)L.emb.forEach(e=>{if(!e.got&&-e.z<ld&&-e.z>ld-120)gp(e.x,e.y+Math.sin(t*2.4+e.ph)*.25,-e.z,[2.6,1.3,.4],1,.55)});
  if(L)L.slip.forEach(s=>{if(!s.got)gp(s.x,1.5,-s.z,[1,.8,.5],.5+.2*Math.sin(t*3),2.6)});
  for(const p of P){const k=p.l/p.m;gp(p.x,p.y,p.z,p.c,k,p.s*(p.gr<0?1.4-k*.4:1)*2)}
  glow.geometry.setDrawRange(0,gi);for(const k in G)G[k].needsUpdate=true;
  if(g.ci===2&&g.jel&&dyn.jelly){let j=0;g.jel.forEach(q=>{q.k=Math.max(0,(q.k||0)-dt*.5);if(-q.z<ld+4&&-q.z>ld-200)setI(jel,j++,q.x+Math.sin(t*.2+q.ph)*2,q.y,-q.z,q.s,0,Math.sin(t*.4+q.ph)*.15,Math.cos(t*.3+q.ph)*.15,q.k)});jel.count=j;jel.instanceMatrix.needsUpdate=true;jel.lit.needsUpdate=true}else jel.count=0;
  if(boats.visible){g.boats.forEach((b,i)=>{const y=wave(b.x,b.z,t);setI(boats,i,b.x,y-.08,b.z,b.s,b.a+Math.sin(t*.2+b.a)*.2,Math.sin(t+b.a)*.06,Math.sin(t*1.2+b.a)*.08)});boats.instanceMatrix.needsUpdate=true}
  if(birds.visible)birds.children.forEach((b,i)=>{const o=b.userData.o;b.position.set(cam.position.x+o[0]-8+Math.sin(t*.12)*18,11+o[1]+Math.sin(t*.4+i),cam.position.z-52+o[2]);b.rotation.set(0,Math.sin(t*.12)*.6+1.2,0)});
  water.mesh.position.set(cam.position.x,0,cam.position.z);const yaw=Math.atan2(camL.x-cam.position.x,-(camL.z-cam.position.z));water.u.uRot.value.set(-Math.sin(yaw),Math.cos(yaw));
  water.u.uBoat.value.set(g.x,-g.z,-g.vx/Math.max(g.speed,3),boat.visible?clamp(g.speed/9,0,1.2):0);
  const ob=L?L.obs.filter(o=>o.z>-ld-6).sort((a,b)=>a.z-b.z):[];const A0=[...ob.slice(0,10)];water.obs.forEach((v,i)=>A0[i]?v.set(A0[i].x,-A0[i].z,A0[i].r*.93):v.set(0,9e3,1));
  lamp.position.copy(U.uFlame.value);lamp.intensity=U.uFlameI.value*13;hemi.intensity=U.uFlash.value*5;MAT.wax.emissiveIntensity=U.uFlameI.value*.8;
  const f=cine?PO.copy(camL).lerp(cam.position,.35):PO.set(g.x,0,-g.z-20);f.y=Math.min(f.y,30);sun.target.position.copy(f);sun.position.copy(f).addScaledVector(U.uSunDir.value,110);sun.target.updateMatrixWorld();sun.updateMatrixWorld();
  if(!R.shadowMap.needsUpdate)R.shadowMap.needsUpdate=true;
  if(sun.shadow.map){water.u.uShadow.value=sun.shadow.map.texture;water.u.uSM.value.copy(sun.shadow.matrix)}
  const pv=post.mVol.uniforms;pv.uBI.value=g.beam;lh.lamp.getWorldPosition(pv.uB0.value);pv.uB0.value.y+=1*lh.G.scale.y;pv.uBD.value.set(Math.sin(g.beamA),-.025,Math.cos(g.beamA)).normalize();
  const pc=post.mComp.uniforms;pc.uFocus.value.set(g.x,g.y+.8,-g.z,3.2);pc.uMB.value=save.calm||g.fade>.98?0:clamp(.55*(1/60)/Math.max(dt,.008),.1,.7);pc.uFade.value=g.fade;
  water.reflect(R,scene,cam,[water.mesh,rain]);post.render(scene,cam,sun.shadow.map?sun:{shadow:sun.shadow});
  $('fl').style.transform=`scaleY(${clamp(g.fl/100,0,1)})`;$('hud').classList.toggle('low',g.fl<28)}

// ---- loop, with resolution that follows the device
let last=0,acc=0,cnt=0,scale=1,paused=false;
function loop(now){requestAnimationFrame(loop);const dt=(now-last)/1000;last=now;if(paused||document.hidden||dt>1)return;sim(dt);draw(dt);acc+=dt;if(++cnt===50){const ms=acc/cnt*1000;acc=cnt=0;
  if(ms>21&&scale>.45){scale=Math.max(.45,scale*.86);if(scale<.75&&post.quality>1)post.setQuality(1);if(scale<.56&&post.quality>0){post.setQuality(0);if(sun.shadow.map){sun.shadow.mapSize.set(1024,1024);sun.shadow.map.dispose();sun.shadow.map=null}}resize();g.good=0}else if(ms<17.6&&scale<1){g.good=(g.good||0)+1;if(g.good>9){g.good=0;scale=Math.min(1,scale*1.07);resize()}}}}
function resize(){const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,window.__PR||2)*scale;R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?clamp(64+(0.75-w/h)*22,58,74):47;cam.updateProjectionMatrix();const W=R.domElement.width,H=R.domElement.height;post.resize(W,H);water.rt.setSize(W*.5|0,H*.5|0);const k=H/(2*Math.tan(cam.fov*Math.PI/360));glow.material.uniforms.uH.value=k;motes.material.uniforms.uH.value=k}

// ---- input and menus
// Phones only allow sound after a touch, so the first screen asks for one. The iOS app is allowed to start by itself.
function sound(){const app=!!(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.game);
  for(const e of['touchend','pointerup','click','keydown'])document.addEventListener(e,()=>A.poke(),true);
  const t=$('title');if(app||save.mute){if(app)A.init().catch(()=>{});return}
  t.classList.add('gate');$('tap').onclick=()=>{t.classList.remove('gate');A.init().catch(()=>{});A.poke()}}
function input(){const c=$('c');let id=null,lx=0,sx=0,sy=0,t0=0,mv=0;
  c.addEventListener('pointerdown',e=>{A.poke();if(id!==null)return;id=e.pointerId;try{c.setPointerCapture(id)}catch(_){}lx=sx=e.clientX;sy=e.clientY;t0=performance.now();mv=0;g.holding=true;if(g.letT>0&&g.letT<4.6)closeLetter()});
  c.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const d=e.clientX-lx;lx=e.clientX;mv=Math.max(mv,Math.hypot(e.clientX-sx,e.clientY-sy));if(g.state==='play'&&mv>7){g.tx=clamp(g.tx+d*34/Math.min(innerWidth,680),-14.5,14.5);g.steered=true}});
  const up=e=>{if(e.pointerId!==id)return;id=null;g.holding=false;if(mv<11&&performance.now()-t0<300)shine()};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  const K={};addEventListener('keydown',e=>{if(e.repeat)return;K[e.key]=1;if(e.key===' '||e.key==='Enter'){if(e.target.tagName==='BUTTON')return;e.preventDefault();g.holding=true;shine()}if(e.key==='Escape')menu()});addEventListener('keyup',e=>{delete K[e.key];if(e.key===' '||e.key==='Enter')g.holding=false});
  setInterval(()=>{const d=(K.ArrowRight||K.d?1:0)-(K.ArrowLeft||K.a?1:0);if(d&&g.state==='play'){g.tx=clamp(g.x+d*6,-14.5,14.5);g.steered=true}},30);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){A.pause(true);if(g.state==='play')menu(true)}else if(!paused)A.pause(false)});addEventListener('contextmenu',e=>e.preventDefault())}
function menu(on){if(!['play','cine','out'].includes(g.state)&&!paused)return;paused=on===undefined?!paused:on;A.pause(paused);show(paused?'pause':'')}
function toggles(){document.querySelectorAll('.snd').forEach(b=>b.textContent=save.mute?'Sound off':'Sound on');document.querySelectorAll('.calm').forEach(b=>b.textContent=save.calm?'Motion reduced':'Motion full')}
function ui(){const on=(id,f)=>$(id).addEventListener('click',()=>{A.init().catch(()=>{});A.poke();f()});
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches&&save.calm===false&&!save.ch)save.calm=true;A.mute(save.mute);toggles();
  on('go',()=>{if(save.ch>0&&!save.done){g.lit=save.run||0;startChapter(save.ch)}else if(save.seen)prologue();else opening()});on('chs',()=>{const o=$('cl');o.innerHTML='';const b0=document.createElement('button');b0.textContent='Prologue';b0.onclick=prologue;const bo=document.createElement('button');bo.textContent='Opening';bo.onclick=opening;o.append(bo,b0);S.CH.forEach((c,i)=>{const b=document.createElement('button');const open=i<=save.ch||save.done;b.textContent=c.name;b.disabled=!open;b.onclick=()=>{if(i===save.ch)g.lit=save.run||0;startChapter(i)};o.append(b)});if(save.done){const b=document.createElement('button');b.textContent='Morning';b.onclick=()=>dawn();o.append(b)}show('chapters')});
  on('lts',()=>{const o=$('ll');o.innerHTML='';S.CH.forEach((c,i)=>c.letters.forEach((t,j)=>{const p=document.createElement('p'),h=save.letters.includes(i*3+j);p.textContent=h?t:'Still out there, in '+c.name+'.';p.className=h?'':'no';o.append(p)}));show('letters')});
  on('endless',()=>{g.dist=0;startChapter(0,1)});for(const b of document.querySelectorAll('.back'))b.onclick=()=>title();
  on('again',()=>{g.dist=0;startChapter(0,1)});$('pz').onclick=()=>menu();$('res').onclick=()=>menu(false);$('quit').onclick=()=>{menu(false);title()};
  document.querySelectorAll('.snd').forEach(b=>b.onclick=()=>{save.mute=!save.mute;A.mute(save.mute);store();toggles()});document.querySelectorAll('.calm').forEach(b=>b.onclick=()=>{save.calm=!save.calm;store();toggles()});
  on('priv',()=>show('privacy'))}
// a steady hand for testing: follows the safe line, optionally reaching for things
export function bot(skill=1){if(g.state!=='play')return;const z=g.z+7;let x=L.path(z);if(skill>.5&&g.ci!==4){const s=L.slip.find(s=>!s.got&&s.z>g.z&&s.z-g.z<16);if(s)x=s.x;const l=L.lan.find(l=>!l.on&&l.z>g.z+1&&l.z-g.z<12);if(!s&&l&&Math.abs(l.x-x)<3.4)x=l.x}g.tx=x;if(skill>.5&&g.fl>25){const q=L.lan.filter(l=>!l.on&&Math.hypot(l.x-g.x,l.z-g.z-5)<17&&Math.abs(l.x-L.path(l.z))>3.4).length;if(q>=2)shine()}}
