// All geometry is generated. No model files.
import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {T,perlin,fbm,ridged,letterTexture} from './textures.js';
import {U,V3,patch,rng,smooth,clamp,GL_FOG,GL_NOISE} from './common.js';
export const MAT={},GEO={};
const col=(g,r,gg=r,b=r)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=r;a[i*3+1]=gg;a[i*3+2]=b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
function boxUV(g,s){g=g.index?g.toNonIndexed():g;const p=g.attributes.position,uv=new Float32Array(p.count*2),a=V3(),b=V3(),c=V3();
  for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);b.cross(c);const x=Math.abs(b.x),y=Math.abs(b.y),z=Math.abs(b.z);
    for(let k=0;k<3;k++){a.fromBufferAttribute(p,i+k);const o=(i+k)*2;if(x>y&&x>z){uv[o]=a.z*s;uv[o+1]=a.y*s}else if(y>z){uv[o]=a.x*s;uv[o+1]=a.z*s}else{uv[o]=a.x*s;uv[o+1]=a.y*s}}}
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g}
const n3=(x,y,z,o=4)=>fbm(x+z*.7,y+z*.6,o,64)*.6+fbm(z+x*.3+9,y*.8-x*.5+5,o,64)*.6;
const at=(g,x,y,z,rx=0,ry=0,rz=0)=>{g.applyMatrix4(new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V3(1,1,1)));return g};
const box=(w,h,d,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>at(new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz);
const mg=a=>mergeGeometries(a.map(g=>{g=g.index?g.toNonIndexed():g;if(!g.attributes.color)col(g,1);if(!g.attributes.uv)boxUV(g,1);for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k);return g}));

function rock(seed,{tall=1,rough=1,det=11}={}){let g=mergeVertices((()=>{const q=new THREE.IcosahedronGeometry(1,det);q.deleteAttribute('uv');q.deleteAttribute('normal');return q})());
  const p=g.attributes.position,v=V3(),c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const a=n3(v.x*1.3+seed*7,v.y*1.3+seed,v.z*1.3,3),b=ridged(v.x*2.2+v.z+seed*3,v.y*2.6-v.z*.7+seed,4,64);
    let r=1+a*.75*rough+(b-.5)*.34*rough;v.multiplyScalar(r);v.y=v.y*tall;if(v.y>0)v.y=Math.floor(v.y*5)/5*.45+v.y*.55; // strata
    p.setXYZ(i,v.x,v.y,v.z);const ao=.32+.68*smooth(-.25,.75*tall,v.y),cav=clamp(.55+(b-.35)*1.1),wet=smooth(.0,.35,v.y);const k=ao*cav*(.55+.45*wet);c[i*3]=k*.98;c[i*3+1]=k;c[i*3+2]=k*1.03}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();return boxUV(g,.55)}
function berg(seed){let g=new THREE.IcosahedronGeometry(1,3);g.deleteAttribute('uv');g.deleteAttribute('normal');const p=g.attributes.position,v=V3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const a=n3(Math.round(v.x*3)*.6+seed*5,Math.round(v.y*3)*.6,Math.round(v.z*3)*.6,2);v.multiplyScalar(1+a*.9);v.y*=1.5+perlin(seed*2.3,v.x*1.5)*1.2;p.setXYZ(i,v.x,v.y,v.z)}
  g.computeVertexNormals();const c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=smooth(-.4,1.3,p.getY(i));c[i*3]=.16+.66*k;c[i*3+1]=.4+.5*k;c[i*3+2]=.6+.36*k}g.setAttribute('color',new THREE.BufferAttribute(c,3));return boxUV(g,.3)}

function boatGeo(NU=28,NV=8,NP=10){ // the classic folded-paper boat
  const L=1.6,W=.74,pos=[],uv=[],idx=[];
  const surf=(s,u,v,inn)=>{const a=Math.abs(u),k=V3(0,.02+(u>0?.66:.9)*Math.pow(a,3.2),u*L*(.62+.38*a*a)),r=V3(s*W*Math.pow(1-a*a,.85),.6+(u>0?.2:.42)*Math.pow(a,2.3),u*L);
    const q=k.lerp(r,v);q.x+=s*Math.sin(v*Math.PI)*.1*(1-a*a);if(inn){q.x-=s*.03;q.y+=.02}return q};
  for(const s of[-1,1])for(const inn of[0,1]){const o=pos.length/3;for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const u=i/NU*2-1,p=surf(s,u,j/NV,inn);pos.push(p.x,p.y,p.z);uv.push(((s>0?-u:u)*.5+.5)*.95+.02,j/NV*.42+(s>0?.5:.04))}
    for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=o+j*(NU+1)+i,b=a+1,c=a+NU+1,d=c+1;(s>0)!==(inn===1)?idx.push(a,b,c,b,d,c):idx.push(a,c,b,b,c,d)}}
  for(const s of[-1,1]){const o=pos.length/3,N=NP; // peak
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const v=j/N,u=(i/N*2-1)*(1-v);pos.push(s*(.13*(1-v)+.004),.2+v*1.52,u*.64);uv.push((s>0?-u:u)*.4+.5,v*.55+.1)}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=o+j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;s>0?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c)}}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}

function house(seed){const r=rng(seed*97+5),w=5+r()*2.5,d=6+r()*3,h=3+r()*3,ph=2+r()*1.4,walls=[],roof=[];
  const y0=-2;walls.push(box(w,h-y0,d,0,(h+y0)/2,0));
  const sh=new THREE.Shape([new THREE.Vector2(-w/2,0),new THREE.Vector2(w/2,0),new THREE.Vector2(0,ph)]);walls.push(at(new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),0,h,-d/2));
  walls.push(box(.9,2.4,.9,w*.25,h+ph*.75,d*.2));
  const sl=Math.hypot(w/2,ph)+.45,an=Math.atan2(ph,w/2);for(const s of[-1,1])roof.push(box(sl,.2,d+.7,s*(w/4+.08),h+ph/2+.02,0,0,0,-s*an));
  const win=[],fr=[];for(let k=0;k<2;k++)for(const s of[-1,1]){const y=h-1.4,z=(k-.5)*d*.45;win.push(box(.06,1.1,.8,s*(w/2+.02),y,z));fr.push(box(.12,.12,1.05,s*(w/2+.04),y-.62,z),box(.12,1.1,.06,s*(w/2+.06),y,z))}
  for(const s of[-1,1])win.push(box(.8,1.1,.06,0,h-.6,s*(d/2+.02)));
  const sha=g=>{const p=g.attributes.position,c=g.attributes.color;for(let i=0;i<p.count;i++){const y=p.getY(i),k=.35+.65*smooth(-.4,2.2,y);c.setXYZ(i,k,k,k)}return g};
  return{wall:sha(boxUV(mg(walls),.22)),roof:boxUV(mg(roof),.25),win:mg(win),frame:boxUV(mg(fr),.5),r:Math.hypot(w,d)/2*.86}}
function arch(){const g=[],R=6.2;for(let i=0;i<15;i++){const a=i/14*Math.PI;g.push(box(1.5,1.55,2.2,Math.cos(a)*R,4.2+Math.sin(a)*R,0,0,0,a))}for(const s of[-1,1])g.push(box(1.9,7.4,2.6,s*R,.6,0),box(2.5,.6,3.1,s*R,3.9,0));g.push(box(R*2+4,1,2.4,0,4.2+R+1.1,0));for(let i=-3;i<=3;i++)g.push(box(1,.9,.7,i*2.1,4.2+R+2,.7));
  const m=boxUV(mg(g),.22),p=m.attributes.position,c=m.attributes.color;for(let i=0;i<p.count;i++){const k=.35+.65*smooth(-.5,3,p.getY(i));c.setXYZ(i,k,k,k)}return m}
function spire(){const w=[],r=[];w.push(box(4.2,13,4.2,0,4,0),box(4.8,.5,4.8,0,10.6,0),box(4.7,.4,4.7,0,6.2,0));for(const x of[-1,1])for(const z of[-1,1])w.push(box(.6,1.9,.6,x*2,11.6,z*2));r.push(at(new THREE.ConeGeometry(2.9,9,4,6),0,15.2,0,0,Math.PI/4,0));
  const win=[];for(let k=0;k<4;k++){const a=k*Math.PI/2;win.push(box(1.1,2.3,.08,Math.sin(a)*2.12,8.4,Math.cos(a)*2.12,0,a,0))}return{wall:boxUV(mg(w),.22),roof:boxUV(mg(r),.25),win:mg(win),frame:null,r:2.9}}
function buoy(){const L=(pts,n=18)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),n);const g=[col(L([[0,-.6],[.9,-.5],[1.05,.1],[.95,.55],[.3,.7],[0,.7]]),.85,.16,.1)];for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;g.push(col(at(new THREE.CylinderGeometry(.045,.06,2,6),Math.cos(a)*.42,1.6,Math.sin(a)*.42,Math.sin(a)*-.16,0,Math.cos(a)*.16),.3,.12,.1))}
  g.push(col(at(L([[0,.35],[.16,.33],[.2,.1],[.3,0],[.27,0]]),0,1.75,0),.75,.6,.3),col(at(new THREE.SphereGeometry(.14,10,8),0,2.7,0),.9,.85,.7));return boxUV(mg(g),.4)}
function skiff(){const g=boatGeo().clone();g.scale(1.5,1,1.9);const p=g.attributes.position;for(let i=p.count-1;i>=0;i--)if(p.getY(i)>1.15)p.setY(i,.3),p.setX(i,p.getX(i)*.2);const a=[col(g,.32,.5,.58)];
  a.push(col(box(1.3,1.2,1.5,0,1.1,-.6),.9,.88,.8),col(box(1.6,.12,1.9,0,1.75,-.6),.7,.24,.16),col(at(new THREE.CylinderGeometry(.05,.07,3.6,6),0,2.4,.7),.5,.36,.22),col(at(new THREE.CylinderGeometry(.03,.03,2.4,6),0,2.6,1.5,.95,0,0),.5,.36,.22));return boxUV(mg(a),.5)}
function wreck(){const a=[];for(let i=0;i<7;i++){const z=(i-3)*1.5,s=1-Math.abs(i-3)*.12;for(const q of[-1,1])for(let k=0;k<5;k++){const t=k/5;a.push(box(.26,1.35*s,.3,q*(1.0+Math.sin(t*2.4)*1.5)*s,-.6+t*4.6*s,z,0,0,-q*(.7-t*1.25)))}}a.push(box(.5,.5,11,0,-.4,0),at(new THREE.CylinderGeometry(.14,.24,10,8),.4,4.2,-.5,.12,0,.22),box(4.6,.16,.16,1.0,7,-.2,0,0,.3));return boxUV(mg(a),.45)}
function lantern(){const p=[];for(let i=0;i<=18;i++){const t=i/18;p.push(new THREE.Vector2(.2+.34*Math.pow(Math.sin(t*Math.PI*.86+.22),.7)+(i%3===0?.0:.014),.06+t*.98))}const g=new THREE.LatheGeometry(p,20);const b=new THREE.CylinderGeometry(.5,.42,.12,20);const c=(q,v)=>{q.setAttribute('aP',new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(v),1));return q};const r=at(new THREE.TorusGeometry(.215,.03,6,20),0,1.05,0,Math.PI/2,0,0);return mergeGeometries([c(g,1),c(b,0),c(r,0)].map(x=>x.toNonIndexed()))}
function whale(){const L=24,N=46,M=30,pos=[],c=[],idx=[];
  for(let i=0;i<=N;i++){const t=i/N,r=t<.42?2.55*Math.pow(Math.sin(Math.min(1,t/.42)*Math.PI/2*.985+.02),.55):2.55*Math.pow(Math.cos((t-.42)/.58*Math.PI/2*.96),1.12)+.16,z=(t-.42)*L;
    for(let j=0;j<=M;j++){const a=j/M*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);const jaw=t<.4&&sa<0?1+.12*Math.sin(t/.4*Math.PI):1;const gro=(t<.52&&sa<-.12)?Math.cos(a*30)*.045*smooth(.52,.35,t):0;
      pos.push(ca*r*(1.04+gro)*(t<.12?1.0:1),sa*r*(.84*jaw+gro)+(t-.42)*(t>.42?1.2:-.6),z);
      const belly=smooth(.1,-.35,sa)*smooth(.72,.45,t),k=.075+.05*n3(ca*3+t*9,sa*3,t*4,3)+Math.max(0,perlin(t*30,j*.7))*.05;const gr=belly*(.62+gro*4);c.push(k+gr,k*1.25+gr*1.0,k*1.75+gr*.98)}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+1,d=a+M+1,e=d+1;idx.push(a,b,d,b,e,d)}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals();
  const fin=(pts,th,...m)=>{const s=new THREE.Shape();s.moveTo(...pts[0]);s.splineThru(pts.slice(1).map(p=>new THREE.Vector2(...p)));return at(col(new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelThickness:th*.7,bevelSize:.1,bevelSegments:2,curveSegments:24}),.1,.125,.17),...m)};
  const tz=.57*L;const a=[g];
  a.push(fin([[0,-.7],[1.4,-.5],[3.6,.9],[4.4,1.9],[2.6,1.5],[.7,1.25],[0,.95],[-.7,1.25],[-2.6,1.5],[-4.4,1.9],[-3.6,.9],[-1.4,-.5],[0,-.7]],.12,0,.75,tz,Math.PI/2,0,0));
  for(const s of[-1,1]){const f=fin([[0,0],[1.2,-.45],[4,-.6],[6.6,.3],[7.1,.9],[5.6,.85],[3,.75],[1,.9],[0,.8],[0,0]],.14);if(s<0)f.scale(-1,1,1);at(f,s*2.0,-.9,-3.6,Math.PI/2+.2,0,s*-.55);if(s<0){const q=f.index?f.toNonIndexed():f,p=q.attributes.position,nn=q.attributes.normal,cc=q.attributes.color,uu=q.attributes.uv;for(let i=0;i<p.count;i+=3)for(const at of[p,nn,cc,uu]){const S=at.itemSize;for(let k=0;k<S;k++){const x=at.array[(i+1)*S+k];at.array[(i+1)*S+k]=at.array[(i+2)*S+k];at.array[(i+2)*S+k]=x}}a.push(q)}else a.push(f)}
  a.push(fin([[-.9,0],[.2,.75],[1.1,.85],[1.0,0],[-.9,0]],.1,0,1.9,4.2,0,-Math.PI/2,0));
  for(const s of[-1,1])a.push(col(at(new THREE.SphereGeometry(.17,12,10),s*2.32,.05,-6.4),.015),col(at(new THREE.TorusGeometry(.22,.05,6,16),s*2.3,.05,-6.4,0,Math.PI/2,0),.2,.22,.26));
  return boxUV(mg(a),.16)}
function lighthouse(){const G=new THREE.Group(),A=(g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;G.add(o);return o};
  const isl=rock(41,{rough:.85,det:20});isl.scale(15,5.4,12);isl.translate(0,-1.2,-4);boxUV(isl,.12);A(isl,MAT.rock);const i2=rock(17,{det:14});i2.scale(8,4,7);i2.translate(13,-1,3);A(i2,MAT.rock);const i3=rock(23,{det:14});i3.scale(6,3,6);i3.translate(-12,-1,5);A(i3,MAT.rock);
  const H=25,b=3.2,pr=[];for(let i=0;i<=40;i++){const t=i/40;pr.push(new THREE.Vector2(3.6-1.35*t+.7*Math.pow(1-t,6),b+t*H))}let tw=new THREE.LatheGeometry(pr,40);{const p=tw.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const t=(p.getY(i)-b)/H,s=smooth(.0,.02,Math.sin(t*Math.PI*5)*.1);const n=.86+.2*perlin(p.getX(i)*1.7,t*20);c[i*3]=(s?.62:.95)*n;c[i*3+1]=(s?.13:.92)*n;c[i*3+2]=(s?.1:.86)*n}tw.setAttribute('color',new THREE.BufferAttribute(c,3))}
  A(boxUV(tw,.3),MAT.plaster);const top=b+H;
  const ring=(r,h,y,c)=>col(at(new THREE.CylinderGeometry(r,r*.94,h,36),0,y,0),...c),dk=[.16,.17,.19],m=[ring(3.5,.35,top,dk),ring(1.95,.7,top+.5,[.8,.78,.72]),ring(1.95,.18,top+3.9,dk)];
  for(let i=0;i<26;i++){const a=i/26*Math.PI*2;m.push(col(at(new THREE.CylinderGeometry(.035,.035,1.1,5),Math.cos(a)*3.35,top+.7,Math.sin(a)*3.35),...dk))}for(const y of[.75,1.24])m.push(col(at(new THREE.TorusGeometry(3.35,.045,6,48),0,top+y,0,Math.PI/2,0,0),...dk));
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2;m.push(col(at(new THREE.CylinderGeometry(.05,.05,3.2,5),Math.cos(a)*1.85,top+2.4,Math.sin(a)*1.85),...dk))}
  m.push(col(at(new THREE.SphereGeometry(2.05,28,12,0,7,0,Math.PI/2),0,top+3.95,0),.5,.12,.09),col(at(new THREE.SphereGeometry(.24,10,8),0,top+6.15,0),...dk));A(boxUV(mg(m),.5),MAT.painted);
  const lamp=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.5,.05],[.78,.5],[.86,1],[.78,1.5],[.5,1.95],[0,2]].map(p=>new THREE.Vector2(...p)),20),new THREE.MeshBasicMaterial({color:0}));lamp.position.y=top+1.3;G.add(lamp);
  const wins=[];for(let i=0;i<6;i++){const t=(i+.6)/6.3,r=3.6-1.35*t,w=new THREE.Mesh(new THREE.PlaneGeometry(.8,1.35),new THREE.MeshBasicMaterial({color:0x10131a}));const a=[.12,-.3,.3,-.12,.24,-.05][i];w.position.set(Math.sin(a)*(r+.1),b+t*H,Math.cos(a)*(r+.1));w.rotation.y=a;const f=new THREE.Mesh(boxUV(mg([col(box(1.1,.16,.2,0,-.75,0),.5),col(box(1.1,.16,.2,0,.75,0),.5),col(box(.14,1.4,.2,-.47,0,0),.5),col(box(.14,1.4,.2,.47,0,0),.5),col(box(.05,1.4,.08,0,0,.02),.3)]),.5),MAT.painted);f.position.copy(w.position);f.rotation.y=a;G.add(w,f);wins.push(w)}
  const h=house(5);for(const[k,q]of[['wall','plaster'],['roof','tile'],['win','glass']]){const o=A(h[k],MAT[q]);o.position.set(8.5,2.2,0);o.rotation.y=.5;o.scale.setScalar(.8)}
  const st=[];for(let i=0;i<11;i++)st.push(box(2.6,.4,.7,0,3.0-i*.32,3.6+i*.72));st.push(box(2.4,.25,7,0,.1,14));for(const x of[-1,1])for(const z of[11.5,14,17])st.push(at(new THREE.CylinderGeometry(.13,.15,3,8),x*1.15,-.2,z));A(boxUV(mg(st),.4),MAT.wood);
  // two figures on the gallery, only present at dawn
  const fig=(s,cap)=>{const L=(p,n=14)=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),n),a=[col(L([[.0,0],[.3,0],[.34,.35],[.27,.8],[.3,1.12],[.16,1.32],[0,1.34]]),...(cap?[.09,.12,.2]:[.75,.56,.12])),col(at(new THREE.SphereGeometry(.17,14,12),0,1.5,0),.75,.55,.43)];if(cap)a.push(col(at(new THREE.CylinderGeometry(.19,.2,.12,14),0,1.63,0),.08,.1,.16),col(box(.24,.03,.16,0,1.59,.18),.05),col(at(new THREE.SphereGeometry(.13,10,8),0,1.4,.09),.85,.84,.8));else a.push(col(at(new THREE.SphereGeometry(.185,12,10,0,7,0,1.7),0,1.53,-.01),.2,.12,.07));a.push(col(at(new THREE.CapsuleGeometry(.075,.6,4,8),cap?.33:-.3,.92,.08,-.2,0,cap?.25:-.35),...(cap?[.09,.12,.2]:[.75,.56,.12])));const g=mg(a);g.scale(s,s,s);return boxUV(g,.6)};
  const F=new THREE.Group();const gd=new THREE.Mesh(fig(1.16,true),MAT.painted),kd=new THREE.Mesh(fig(.8,false),MAT.painted);gd.position.set(-.42,top+.17,2.72);kd.position.set(.3,top+.17,2.75);gd.castShadow=kd.castShadow=true;F.add(gd,kd);F.visible=false;G.add(F);
  return{G,lamp,wins,F,top:top+2.3}}

export function buildModels(){
  const S=THREE.MeshStandardMaterial,N=k=>new THREE.Vector2(k,k);
  MAT.rock=patch(new S({map:T.rock,normalMap:T.rockN,normalScale:N(1.2),roughnessMap:T.rockO,aoMap:T.rockO,vertexColors:true}));
  MAT.brick=patch(new S({map:T.brick,normalMap:T.brickN,roughnessMap:T.brickO,aoMap:T.brickO,vertexColors:true}));
  MAT.tile=patch(new S({map:T.tile,normalMap:T.tileN,roughnessMap:T.tileO,aoMap:T.tileO}));
  MAT.wood=patch(new S({map:T.wood,normalMap:T.woodN,roughnessMap:T.woodO,aoMap:T.woodO}));
  MAT.painted=patch(new S({vertexColors:true,normalMap:T.woodN,normalScale:N(.35),roughnessMap:T.woodO,aoMap:T.woodO}));
  MAT.plaster=patch(new S({vertexColors:true,normalMap:T.rockN,normalScale:N(.35),roughnessMap:T.rockO,aoMap:T.rockO}));
  MAT.glass=patch(new S({color:0x0a0f16,roughness:.12,metalness:.2}));
  MAT.ice=patch(new S({vertexColors:true,normalMap:T.rockN,normalScale:N(.4),roughness:.22,roughnessMap:T.rockO}),{sss:{col:[.25,.75,1.],thin:.5,flame:.3}});MAT.ice.userData.u.uSss.value.setRGB(.16,.6,.95);
  MAT.whale=patch(new S({vertexColors:true,normalMap:T.rockN,normalScale:N(.25),roughness:.32}),{whale:true});
  const lt=letterTexture();MAT.paper=patch(new S({map:lt,normalMap:T.paperN,normalScale:N(.6),roughnessMap:T.paperO,aoMap:T.paperO,side:THREE.DoubleSide}),{sss:{col:0,thin:.4,flame:2.1}});MAT.paper.userData.u.uSss.value.setRGB(1,.82,.6);
  GEO.boat=boatGeo();GEO.boatLo=boatGeo(8,2,2);GEO.rocks=[1,2,3,4,5,6].map(i=>rock(i,{tall:.8+(i%3)*.5}));GEO.bergs=[1,2,3,4].map(berg);GEO.houses=[1,2,3,4].map(house);GEO.spire=spire();GEO.arch=arch();GEO.buoy=buoy();GEO.skiff=skiff();GEO.wreck=wreck();GEO.lantern=lantern();GEO.whale=whale();
  GEO.slip=(()=>{const g=new THREE.PlaneGeometry(1,.7,8,4),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.abs(p.getX(i))*.28+Math.sin(p.getY(i)*4)*.03);g.computeVertexNormals();return g})();
  GEO.lighthouse=lighthouse();
  // paper lanterns: instanced, each with its own lit value; light scatters through the paper from an inner flame
  MAT.lantern=new THREE.ShaderMaterial({uniforms:{...U,uP:{value:T.paperN},uSkyC:{value:new THREE.Color(.3,.4,.5)}},vertexShader:`attribute float aP;attribute float aLit;varying vec3 vL,vN,vWP;varying float vP,vK;void main(){vL=position;vP=aP;vK=aLit;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vWP=w.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`uniform sampler2D uP;uniform vec3 uSkyC;uniform float uTime;varying vec3 vL,vN,vWP;varying float vP,vK;${GL_FOG}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vWP);vec2 u=vec2(atan(vL.z,vL.x)*.8,vL.y);float fib=texture2D(uP,u*1.4).a,rib=.7+.3*smoothstep(.0,.12,abs(fract(vL.y*6.12-.38)-.5));
 vec3 base=mix(vec3(.13,.09,.06),vec3(.42,.4,.4)*(.75+.4*fib)*rib,vP);
 float up=N.y*.5+.5,df=clamp(dot(N,uSunDir)*.6+.4,0.,1.),bk=pow(clamp(dot(V,-uSunDir),0.,1.),3.);
 vec3 c=base*(uSkyC*(.4+.6*up)+uSunCol*(df*.2+bk*.35*vP))*(.4+.6*smoothstep(0.,.4,vL.y));
 vec3 fp=vL-vec3(0.,.3,0.);float d=length(fp);float g=exp(-d*d*3.1)*(.75+.4*fib)*rib*(.93+.07*sin(uTime*9.+vWP.x*3.));
 float face=.45+.55*max(dot(N,V),0.);c+=vK*vP*face*mix(vec3(1.,.24,.02),vec3(1.,.56,.13),g)*g*4.6;
 c+=vK*(1.-vP)*vec3(.5,.18,.05)*.6;gl_FragColor=vec4(fogged(c,vWP),1.);}`});
  // drifting jellies: thin glowing membranes, translucent with a bright rim
  const bell=new THREE.SphereGeometry(1,28,14,0,Math.PI*2,0,Math.PI*.52),parts=[bell];bell.setAttribute('aT',new THREE.BufferAttribute(new Float32Array(bell.attributes.position.count),1));
  for(let i=0;i<9;i++){const a=i/9*6.283,g=new THREE.PlaneGeometry(.09,3.4,1,14);g.translate(0,-1.65,0);const p=g.attributes.position,t=new Float32Array(p.count);for(let k=0;k<p.count;k++)t[k]=-p.getY(k)/3.4;g.setAttribute('aT',new THREE.BufferAttribute(t,1));g.rotateY(-a);g.translate(Math.cos(a)*.62,0,Math.sin(a)*.62);parts.push(g)}
  GEO.jelly=mergeGeometries(parts);
  MAT.jelly=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:`attribute float aT,aLit;uniform float uTime;varying vec3 vN,vWP,vC;varying float vT,vK,vY;void main(){vec3 p=position;float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.3,s=sin(uTime*1.7+ph);if(aT<=0.){float e=1.-p.y;p.xz*=1.+s*.16*e;p.y*=.78-s*.09;}else{p.x+=sin(uTime*1.3+aT*5.+ph)*aT*.6;p.z+=cos(uTime*1.1+aT*4.+ph)*aT*.6;}
 vT=aT;vK=aLit;vY=position.y;vC=mix(vec3(.2,.75,1.),vec3(1.,.4,.85),fract(ph*.31));vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);w.y+=s*.35;vWP=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`varying vec3 vN,vWP,vC;varying float vT,vK,vY;void main(){vec3 V=normalize(cameraPosition-vWP);float f=pow(1.-abs(dot(normalize(vN),V)),2.2);vec3 c=vT>0.?vC*(1.-vT)*.5:vC*(f*1.3+.10)+vec3(1.,.75,.9)*exp(-pow((vY-.35)*4.,2.))*.14;c*=.55+vK*2.2;c*=exp(-distance(cameraPosition,vWP)*.008);gl_FragColor=vec4(c,1.);}`});
}
// Ring of far hills / ice peaks that travels with the camera, open dead ahead for the lighthouse
export function ridge(seed,hgt,color){const p=[],ix=[],c=[],N=260,R=430;for(let i=0;i<=N;i++){const a=i/N*6.2832,gap=smooth(.1,.5,Math.abs(((a+Math.PI*1.5+Math.PI)%6.2832)-Math.PI));
  const h=(ridged(i*.06+seed*9,seed*3.3,5,64)*1.1-.25)*hgt*gap,x=Math.cos(a),z=Math.sin(a);for(let j=0;j<5;j++){const t=j/4,r=R-(1-t)*70*(.4+.6*gap)+perlin(i*.3,j*2+seed)*14;p.push(x*r,Math.max(-3,h*Math.pow(t,1.3))+(j?perlin(i*.5,j+seed)*3:-3),z*r);const k=.5+t*.5;c.push(color[0]*k,color[1]*k,color[2]*k)}}
  for(let i=0;i<N;i++)for(let j=0;j<4;j++){const a=i*5+j;ix.push(a,a+5,a+1,a+1,a+5,a+6)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
  const m=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide})));m.frustumCulled=false;return m}
