// Every texture in the game is computed here from tileable gradient noise. No image files.
import * as THREE from 'three';
import {rng,clamp} from './common.js';
const R=rng(7),P=new Uint8Array(512),G=[];for(let i=0;i<256;i++)P[i]=i;
for(let i=255;i;i--){const j=R()*(i+1)|0;[P[i],P[j]]=[P[j],P[i]]}for(let i=0;i<256;i++)P[i+256]=P[i];
for(let i=0;i<16;i++)G.push([Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
const fd=t=>t*t*t*(t*(t*6-15)+10);
export function perlin(x,y,per=256){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,w=n=>((n%per)+per)%per;
  const a=w(xi),b=w(xi+1),c=w(yi),d=w(yi+1),g=(i,j,u,v)=>{const q=G[P[P[i&255]+(j&255)]&15];return q[0]*u+q[1]*v};
  const u=fd(xf),v=fd(yf),l=g(a,c,xf,yf),m=g(b,c,xf-1,yf),n=g(a,d,xf,yf-1),o=g(b,d,xf-1,yf-1);
  return(l+(m-l)*u)+((n+(o-n)*u)-(l+(m-l)*u))*v}
export function fbm(x,y,oct,per){let s=0,a=1,q=0;for(let i=0;i<oct;i++){s+=a*perlin(x+i*17,y+i*31,per);q+=a;a*=.5;x*=2;y*=2;per*=2}return s/q}
export function ridged(x,y,oct,per){let s=0,a=1,q=0;for(let i=0;i<oct;i++){const n=1-Math.abs(perlin(x+i*13,y+i*7,per)*1.6);s+=a*n*n;q+=a;a*=.5;x*=2;y*=2;per*=2}return s/q}

function height(N,fn){const h=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)h[j*N+i]=fn(i/N,j/N);return h}
function tex(d,N,srgb){const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t}
function normalFrom(h,N,k){const d=new Uint8Array(N*N*4);for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const l=h[j*N+(i+N-1)%N],r=h[j*N+(i+1)%N],b=h[(j+N-1)%N*N+i],t=h[(j+1)%N*N+i];let x=(l-r)*k,y=(b-t)*k;const m=1/Math.hypot(x,y,1),o=(j*N+i)*4;
  d[o]=(x*m*.5+.5)*255;d[o+1]=(y*m*.5+.5)*255;d[o+2]=(m*.5+.5)*255;d[o+3]=clamp(h[j*N+i]*.5+.5)*255}return tex(d,N)}
// three.js reads occlusion from R, roughness from G: one packed map
function ormFrom(h,N,ro,rs,aoK){const blur=new Float32Array(N*N),q=6;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){let s=0;for(let a=0;a<8;a++){const c=Math.cos(a*.785)*q|0,e=Math.sin(a*.785)*q|0;s+=h[(j+e+N)%N*N+(i+c+N)%N]}blur[j*N+i]=s/8}
  const d=new Uint8Array(N*N*4);for(let k=0;k<N*N;k++){const cav=blur[k]-h[k];d[k*4]=clamp(1-Math.max(0,cav)*aoK)*255;d[k*4+1]=clamp(ro+h[k]*rs+cav*.4)*255;d[k*4+2]=0;d[k*4+3]=255}return tex(d,N)}
function albedo(h,N,a,b,sp=.1){const d=new Uint8Array(N*N*4),r=rng(3);for(let k=0;k<N*N;k++){const t=clamp(h[k]*.5+.5),n=1+(r()-.5)*sp;for(let c=0;c<3;c++)d[k*4+c]=clamp((a[c]+(b[c]-a[c])*t)*n,0,255);d[k*4+3]=255}return tex(d,N,true)}

export const T={};
export function buildTextures(){
  let N=512,h=height(N,(u,v)=>fbm(u*6,v*6,5,6)*.9+ridged(u*9,v*9,3,9)*.35);T.waterN=normalFrom(h,N,9);
  h=height(N,(u,v)=>{const w=fbm(u*4,v*4,3,4);return ridged(u*5+w,v*5+w,5,5)*1.5-1+fbm(u*24,v*24,3,24)*.35});
  T.rockN=normalFrom(h,N,7);T.rockO=ormFrom(h,N,.78,-.18,1.3);T.rock=albedo(h,N,[58,60,66],[158,150,140],.12);
  N=256;h=height(N,(u,v)=>fbm(u*10,v*10,5,10)*.45+(1-Math.min(1,Math.abs(((u*2+v*2)%1)-.5)*26))*.35+fbm(u*50,v*3,2,1e3)*.0);
  T.paperN=normalFrom(h,N,3.2);T.paperO=ormFrom(h,N,.86,-.1,.5);
  N=512;h=height(N,(u,v)=>{const y=v*16,row=Math.floor(y),x=u*8+(row%2)*.5,fx=x%1,fy=y%1,e=Math.min(Math.min(fx,1-fx)*2,Math.min(fy,1-fy)),id=perlin(Math.floor(x)%8*3.7+.5,row*5.3+.5,256);
    return clamp(e*9)*1.1-.7+id*.5+fbm(u*20,v*20,3,20)*.35});
  T.brickN=normalFrom(h,N,4);T.brickO=ormFrom(h,N,.85,-.12,.8);T.brick=albedo(h,N,[74,68,66],[168,128,108],.12);
  h=height(N,(u,v)=>{const y=v*14,row=Math.floor(y),x=u*14+(row%2)*.5,fx=Math.abs((x%1)-.5)*2,fy=y%1;return(1-fx*fx)*.7*(fy*.6+.4)+fy*.5-.6+fbm(u*12,v*12,3,12)*.3});
  T.tileN=normalFrom(h,N,5);T.tileO=ormFrom(h,N,.6,.1,.9);T.tile=albedo(h,N,[42,46,56],[112,112,120],.14);
  N=256;h=height(N,(u,v)=>{const p=u*6,e=Math.min(p%1,1-p%1);return clamp(e*14)-.6+fbm(u*26,v*2,4,1e3)*0+perlin(u*40,v*3,1e3)*.0+fbm(v*4+Math.floor(p)*9,u*8,4,1e3)*.5});
  T.woodN=normalFrom(h,N,3);T.woodO=ormFrom(h,N,.74,-.1,.7);T.wood=albedo(h,N,[52,38,30],[142,112,84],.15);
}
// The letter the boat is folded from
export function letterTexture(){
  const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');
  g.fillStyle='#f3e8d0';g.fillRect(0,0,1024,1024);
  const r=rng(11);for(let i=0;i<500;i++){g.fillStyle=`rgba(${120+r()*50|0},${84+r()*30|0},40,${r()*.03})`;g.beginPath();g.arc(r()*1024,r()*1024,r()*46,0,7);g.fill()}
  g.strokeStyle='rgba(70,110,160,.28)';g.lineWidth=2;for(let y=60;y<1024;y+=52){g.beginPath();g.moveTo(0,y);g.lineTo(1024,y);g.stroke()}
  g.fillStyle='rgba(30,40,78,.82)';g.font='46px "La Belle Aurore"';
  const L=['Dear you,','The light went on at six tonight, same as','always. I waved at your window. I know it is','too far to see a wave. I do it anyway.','A gull has moved into the coal shed and will','not discuss it. I have called him Kevin.','Small things float, remember. Fold it sharp,','keep the second fold honest, and mind the','weather. You would be surprised how far.','I leave the light on. That is all I am really','for, these days, and I do not mind a bit.','Goodnight, goodnight, goodnight.','Your Grandad'];
  for(let i=0;i<19;i++)g.fillText(L[i%L.length],26,52+i*52);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
