// The whole score is synthesised: instruments are built once at load, then a small sequencer plays them live and follows the game.
import {rng,clamp} from './common.js';
const mf=m=>440*2**((m-69)/12);
let C,master,music,mv,md,fx,verb,delay,buf={},ready=false,cur=null,t0=0,step=0,timer=null,muted=false,amb={},chord=[50,54,57],level=.6;
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
  for(let l=2;l<=n;l<<=1){const a=2*Math.PI/l,wr=Math.cos(a),wi=Math.sin(a),h=l>>1;for(let i=0;i<n;i+=l){let r=1,m=0;for(let k=i;k<i+h;k++){const x=re[k+h]*r-im[k+h]*m,y=re[k+h]*m+im[k+h]*r;re[k+h]=re[k]-x;im[k+h]=im[k]-y;re[k]+=x;im[k]+=y;const t=r*wr-m*wi;m=r*wi+m*wr;r=t}}}}
// PADsynth: every partial is smeared into a band, giving an ensemble that loops perfectly
function pad(f0,amp,bw,seed){const N=1<<17,sr=C.sampleRate,b=C.createBuffer(2,N,sr);for(let ch=0;ch<2;ch++){const r=rng(seed+ch*99),re=new Float32Array(N),im=new Float32Array(N);
  for(let h=1;h<50;h++){const f=f0*h;if(f>12000)break;const a=amp(h,f),w=(2**(bw/1200)-1)*f0*h**.9,c=f*N/sr,q=Math.max(1,w*N/sr);for(let k=Math.max(1,c-q*2.5|0);k<c+q*2.5;k++){const x=(k-c)/q,m=a*Math.exp(-x*x)/Math.sqrt(q),p=r()*6.283;re[k]+=m*Math.cos(p);im[k]+=m*Math.sin(p)}}
  fft(re,im);let mx=0;for(let i=0;i<N;i++)mx=Math.max(mx,Math.abs(re[i]));const d=b.getChannelData(ch);for(let i=0;i<N;i++)d[i]=re[i]/mx*.6}return b}
function tone(f0,dur,parts,noise=0,atk=.003){const sr=C.sampleRate,n=dur*sr|0,b=C.createBuffer(1,n,sr),d=b.getChannelData(0),r=rng(f0|0);
  for(const[mult,a,dec]of parts){const f=f0*mult;if(f>sr*.45)continue;const w=2*Math.PI*f/sr,k=2*Math.cos(w);let y1=Math.sin(-w),y2=Math.sin(-2*w),e=a,g=Math.exp(-1/(dec*sr));for(let i=0;i<n;i++){const y=k*y1-y2;y2=y1;y1=y;d[i]+=y*e;e*=g}}
  let lp=0;for(let i=0;i<n;i++){if(noise&&i<sr*.09){lp+=((r()*2-1)-lp)*.12;d[i]+=lp*noise*Math.exp(-i/(sr*.018))}d[i]*=Math.min(1,i/(atk*sr))*Math.min(1,(n-i)/(sr*.1))}return b}
// one fader per song, for the dry sound and both effect sends together
function bus(g){music=C.createGain();mv=C.createGain();md=C.createGain();music.connect(master);mv.connect(verb);md.connect(delay);setV(g)}
function setV(g){for(const n of[music,mv,md])n.gain.value=g}
const wait=()=>new Promise(r=>setTimeout(r));
export async function init(ctx){if(C)return;
  if(!ctx)try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){} // before the context exists, so the ring switch can't silence it
  C=ctx||new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
  if(C.resume)C.resume();
  master=C.createGain();master.gain.value=muted?0:.9;const lim=C.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=8;lim.attack.value=.004;lim.release.value=.22;master.connect(lim);lim.connect(C.destination);
  fx=C.createGain();fx.gain.value=.85;fx.connect(master);
  const sr=C.sampleRate,n=sr*4.6|0,ir=C.createBuffer(2,n,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c),r=rng(5+c);let lp=0;for(let i=0;i<n;i++){const t=i/sr,k=.55*Math.exp(-t*1.1)+.03;lp+=((r()*2-1)-lp)*k;d[i]=lp*Math.exp(-t*1.35)*Math.min(1,t*60)}}
  verb=C.createConvolver();verb.buffer=ir;const vg=C.createGain();vg.gain.value=1.25;verb.connect(vg);vg.connect(master);
  delay=C.createDelay(1);delay.delayTime.value=.42;const fb=C.createGain();fb.gain.value=.34;const dl=C.createBiquadFilter();dl.type='lowpass';dl.frequency.value=2200;delay.connect(dl);dl.connect(fb);fb.connect(delay);dl.connect(verb);bus(.7);
  buf.piano={};for(let m=33;m<=93;m+=5){const p=[],B=.00025;for(let h=1;h<=14;h++)p.push([h*Math.sqrt(1+B*h*h),Math.pow(h,-1.75)*(h===1?1:.85)*(1/(1+Math.pow(h*mf(m)/2600,2))),(3.4*Math.pow(2,-(m-48)/22))/Math.pow(h,.75)]);p.push([1.0012,.35,1.8]);buf.piano[m]=tone(mf(m),4.5,p,.5,.004);await wait()}
  buf.bell={};for(let m=62;m<=98;m+=6){buf.bell[m]=tone(mf(m),3.2,[[1,.7,1.3],[2.005,.22,.8],[3.01,.18,.5],[5.43,.14,.22],[8.2,.05,.1]],.12,.001);await wait()}
  buf.str={};buf.choir={};const F=[[620,1,130],[1050,.5,150],[2700,.16,300]];
  for(let m=36;m<=84;m+=8){buf.str[m]=pad(mf(m),(h,f)=>Math.pow(h,-1.15)/(1+Math.pow(f/3300,3))*(1+.5*Math.sin(h*2.1)),38,m);await wait();
    if(m>40)buf.choir[m]=pad(mf(m),(h,f)=>(F.reduce((s,q)=>s+q[1]*Math.exp(-(((f-q[0])/q[2])**2)),0)+.12/h)/Math.pow(h,.35),30,m+7);await wait()}
  const mk=(d,fn)=>{const n=d*sr|0,b=C.createBuffer(1,n,sr),q=b.getChannelData(0),r=rng(n);let s={};for(let i=0;i<n;i++)q[i]=fn(i/sr,r,s);return b};
  buf.taiko=mk(1.6,(t,r,s)=>{s.p=(s.p||0)+(48+95*Math.exp(-t*26))/sr;s.l=(s.l||0)+((r()*2-1)-(s.l||0))*.1;return Math.sin(s.p*6.283)*Math.exp(-t*3.6)*.95+s.l*Math.exp(-t*34)*1.3});
  buf.tick=mk(.12,(t,r,s)=>{const n=r()*2-1,h=n-(s.n||0);s.n=n;return h*Math.exp(-t*60)*.3});
  buf.noise=mk(6,(t,r)=>r()*2-1);buf.brown=mk(8,(t,r,s)=>{s.v=((s.v||0)+(r()*2-1)*.03)*.996;return s.v*2.6});
  buf.thunder=mk(5,(t,r,s)=>{s.v=((s.v||0)+(r()*2-1)*.05)*.992;return clamp(s.v*3.4*(Math.exp(-t*.9)*(.6+.4*Math.sin(t*9+Math.sin(t*23)))+Math.exp(-t*9)*1.3),-1,1)});
  // sea and wind beds
  const bed=(b,type,f,q)=>{const s=C.createBufferSource();s.buffer=b;s.loop=true;const l=C.createBiquadFilter();l.type=type;l.frequency.value=f;l.Q.value=q;const g=C.createGain();g.gain.value=0;s.connect(l);l.connect(g);g.connect(fx);s.start();return{g,l}};
  amb.sea=bed(buf.brown,'lowpass',620,.3);amb.wind=bed(buf.noise,'bandpass',420,1.4);amb.rain=bed(buf.noise,'highpass',3200,.2);
  ready=true;done();if(cur&&!ctx){setV(VOL[cur]);t0=C.currentTime+.15;step=0}if(!timer&&!ctx)timer=setInterval(tick,60);if(ctx)return;ambience(...lastAmb)}
let done;const loaded=new Promise(r=>done=r);
export const whenReady=()=>Promise.race([loaded,new Promise(r=>setTimeout(r,4000))]);
let lastAmb=[.35,.06,0];
export function ambience(sea,wind,rain){lastAmb=[sea,wind,rain];if(!ready)return;const t=C.currentTime;amb.sea.g.gain.setTargetAtTime(sea,t,1.2);amb.wind.g.gain.setTargetAtTime(wind,t,1.2);amb.rain.g.gain.setTargetAtTime(rain,t,.8)}
export function gust(f){if(ready){amb.wind.l.frequency.setTargetAtTime(f,C.currentTime,.4)}}
const near=(o,m)=>{let b=null;for(const k in o)if(b===null||Math.abs(k-m)<Math.abs(b-m))b=+k;return b};
function play(set,m,t,g,{dur=0,atk=0,rel=.1,send=.4,pan=0,lp=0,out=music,ec=0,det=0}={}){const k=set.length===undefined&&!set.sampleRate?near(set,m):null,s=C.createBufferSource();s.buffer=k===null?set:set[k];if(k!==null)s.playbackRate.value=2**((m-k+det)/12);
  const a=C.createGain();let n=s;if(lp){const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;n.connect(f);n=f}n.connect(a);let e=a;if(pan&&C.createStereoPanner){const p=C.createStereoPanner();p.pan.value=pan;a.connect(p);e=p}
  if(dur){s.loop=true;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+atk);a.gain.setValueAtTime(g,t+Math.max(atk,dur));a.gain.linearRampToValueAtTime(0.0001,t+Math.max(atk,dur)+rel);s.start(t,(m*.37)%2);s.stop(t+Math.max(atk,dur)+rel+.05)}else{a.gain.setValueAtTime(g,t);s.start(t)}
  e.connect(out);if(send){const v=C.createGain();v.gain.value=send;e.connect(v);v.connect(out===music?mv:verb)}if(ec){const v=C.createGain();v.gain.value=ec;e.connect(v);v.connect(out===music?md:delay)}return s}
const P=(m,t,g,o)=>play(buf.piano,m,t,g,{send:.45,...o}),S=(m,t,g,d,o)=>play(buf.str,m,t,g,{dur:d,atk:Math.min(1.2,d*.4),rel:1.4,send:.5,...o}),K=(m,t,g,d,o)=>play(buf.choir,m,t,g,{dur:d,atk:Math.min(1.6,d*.4),rel:1.8,send:.7,...o}),B=(m,t,g,o)=>play(buf.bell,m,t,g,{send:.6,ec:.3,...o}),D=(t,g,r=0)=>play(buf.taiko,0,t,g,{send:.35});
// chords as [bass, tones...]; D major is home. The goodnight theme: A D C# A | F# G F# D | E ...
const c=(b,...n)=>({b,n});
const Dm=c(38,57,62,66),A_=c(37,57,61,64),Bm=c(35,59,62,66),G=c(43,59,62,67),Em=c(40,59,64,67),Fs=c(42,57,61,66),Gm7=c(43,59,62,66),D3=c(42,57,62,66),A7=c(33,57,61,67),FS=c(42,58,61,66);
// theme: [beat, note, length] over 8 bars of 4
const TH=[[0,69,1],[1,74,1.5],[2.5,73,.5],[3,69,1],[4,66,1.5],[5.5,67,.5],[6,69,2],[8,71,1],[9,74,1.5],[10.5,76,.5],[11,78,1],[12,76,2],[14,74,1],[15,73,1],[16,71,1],[17,74,1.5],[18.5,73,.5],[19,71,1],[20,69,1.5],[21.5,66,.5],[22,69,2],[24,67,1],[25,71,1],[26,74,1],[27,73,1],[28,74,3.5]];
const theme=(beat,fn)=>{for(const[b,n,l]of TH)if(Math.abs(b-beat)<.01)fn(n,l)};
const SONGS={
 // opening credits: every shot lasts two bars and lands on a drum
 intro:{bpm:96,ch:[Bm,Bm,G,G,D3,D3,Em,Em,FS,FS,Bm,Bm],f(s,b,t,q,x){const h=x.n,k=clamp((b-1)/9);if(b<2){if(s===0){S(x.b,t,.16,q*4,{lp:500});if(!b)P(35,t,.4)}if(b===1&&s>7&&s%2===0)D(t,.1+s*.02);return}
   if(s===0){D(t,b%2?.5:1);S(x.b,t,.2,q*4,{atk:.04});K(h[0],t,.07+.1*k,q*4,{atk:.15});if(b%2===0){P(x.b,t,.5);P(x.b+12,t,.35)}if(b>5)K(h[2],t,.05+.1*k,q*4,{atk:.15})}
   if(b<10||s<8){if([6,10].includes(s))D(t,.32+.2*k);if(b%2&&s>11)D(t,.2+.08*(s-11));if(s%2===0)S([x.b+12,h[0],h[2],h[1],h[2],h[0],h[1],h[2]][s/2],t,.11+.12*k,q*.24,{atk:.01,rel:.1,send:.3,pan:s%4?.4:-.4});play(buf.tick,0,t,.12+.2*k,{send:.1})}
   if(b>=2){const m=[[0,69],[4,74],[10,73],[12,69]],n=(b%2?[[0,66],[6,67],[8,69]]:m).find(z=>z[0]===s);if(n&&b>3){S(n[1]+(b>7?12:0),t,.12+.1*k,q*1.4,{atk:.05,rel:.6});P(n[1]+12,t,.25)}}}},
 title:{bpm:58,ch:[Dm,Gm7,Bm,A_,G,D3,Em,A_],f(s,b,t,q,x){const h=x.n;if(s===0){S(x.b+12,t,.10,q*4);S(h[0],t,.07,q*4);S(h[2],t,.06,q*4,{pan:.3})}if(s%4===0){P(s?h[(s/4+b)%3]+12:x.b,t,s?.16:.28)}theme((b%8)*4+s/4,(n)=>b%16>7&&P(n+12,t,.26,{ec:.25}))}},
 harbour:{bpm:88,ch:[Dm,A_,Bm,G,Dm,D3,Em,A7],f(s,b,t,q,x,i){const h=x.n,a=[0,1,2,1,2,1,0,1];if(s===0){P(x.b,t,.34);P(x.b+12,t,.16);S(h[0],t,.085,q*4);S(h[1],t,.075,q*4,{pan:-.4});if(b>7)S(h[2]+12,t,.05*i+.02,q*4,{pan:.4})}
   if(s%2===0)P(h[a[(s/2)%8]]+(s>8?12:0),t+(s%4)*.004,.13+.05*(s%4===0),{ec:.12,pan:(s-8)*.03});if(b>7&&(s===0||s===10))D(t,.26*i);if(b>7&&s%4===2)play(buf.tick,0,t,.35*i,{send:.1});if(b>3)theme((b%8)*4+s/4,(n,l)=>{P(n+(b%16>7?12:0),t,.34);if(b>11)S(n+12,t,.09,l*q,{atk:.12,rel:.5})})}},
 town:{bpm:66,ch:[Bm,G,Em,FS,Bm,D3,G,A_],f(s,b,t,q,x,i){const h=x.n;if(s===0){S(x.b+12,t,.12,q*4,{lp:900});K(h[1],t,.05+.04*i,q*4);P(x.b,t,.24)}if([0,3,6,10,12].includes(s))B(h[(s+b)%3]+12,t,.10,{det:.07*Math.sin(b*3+s),pan:Math.sin(s+b)*.6});if(s===8&&b%2)P(h[2]+12,t,.18,{ec:.4});if(b>7)theme((b%8)*4+s/4,n=>P(n,t,.28,{ec:.35,det:-.04}))}},
 whale:{bpm:76,ch:[G,D3,A_,Bm,G,Em,D3,A_],f(s,b,t,q,x,i){const h=x.n;if(s===0){S(x.b+12,t,.13,q*4);K(h[0]+12,t,.09,q*4,{pan:-.3});K(h[2],t,.08,q*4,{pan:.3});P(x.b,t,.3);if(b>7)D(t,.4*i)}if(s%2===0)B(h[(s/2)%3]+12+(s%8===6?12:0),t,.05+.03*(s%8===0),{pan:Math.sin(s*2.)*.7});if(s===8)S(h[1]+12,t,.06,q*2);theme((b%8)*4+s/4,(n,l)=>{if(b>7)K(n+(b%16>7?0:0),t,.13,l*q,{atk:.15,rel:.7});if(b>7&&b%16>7)S(n+12,t,.09,l*q,{atk:.12,rel:.6})})}},
 storm:{bpm:138,ch:[Bm,Bm,G,G,Em,Em,FS,FS,Bm,D3,G,A_,Em,G,FS,FS],f(s,b,t,q,x,i){const h=x.n;if(s===0){S(x.b,t,.2,q*4,{atk:.05});S(h[0],t,.09,q*4,{atk:.1});if(b>7)K(h[2],t,.11*i+.03,q*4,{atk:.2})}if([0,6,12].includes(s)||(b%4===3&&s>9&&s%2===0))D(t,.62);if(s%4===2)D(t,.16);if(s%2===0)S([x.b+12,h[0],h[1],h[0]][(s/2)%4],t,.17+.06*(s%8===0),q*.22,{atk:.012,rel:.09,send:.25,pan:s%4?.35:-.35});play(buf.tick,0,t,.2+(s%4===0)*.2,{send:.1});if(b>7)theme(((b%16)*2)%32+(s/8),(n,l)=>{S(n-(n>74?0:0),t,.15,l*q*2,{atk:.06,rel:.4})})}},
 dark:{bpm:50,ch:[Bm],f(s,b,t){if(s===0||s===2)play(buf.taiko,0,t,s?.18:.3,{send:.3,lp:140})}},
 still:{bpm:60,ch:[Dm,Gm7,Dm,Gm7,Bm,G,Em,A_],f(s,b,t,q,x){const h=x.n;if(s===0){S(x.b+12,t,.09,q*4,{lp:1200});K(h[1],t,.06,q*4);K(h[2]+12,t,.035,q*4,{pan:.4})}if(s===0||s===6)P(h[s?2:0],t,.2);if(s===12)B(h[1]+24,t,.05);theme((b%8)*4+s/4,n=>P(n+12,t,.32,{ec:.3}))}},
 finale:{bpm:72,ch:[Dm,A_,Bm,Fs,G,D3,Em,A7],f(s,b,t,q,x){const h=x.n;if(s===0){S(x.b,t,.2,q*4);S(h[0],t,.12,q*4,{pan:-.4});S(h[1]+12,t,.09,q*4,{pan:.4});K(h[2],t,.12,q*4);K(h[0]+12,t,.09,q*4);P(x.b,t,.45);P(x.b-12+12,t,.3);D(t,.6)}if(s===10||s===14)D(t,.25);if(s%2===0)P(h[(s/2)%3]+12+(s>7?12:0),t,.15,{ec:.15});theme((b%8)*4+s/4,(n,l)=>{S(n+12,t,.22,l*q,{atk:.09,rel:.6});S(n,t,.13,l*q,{atk:.09,rel:.6});P(n+12,t,.36);K(n+12,t,.07,l*q,{atk:.2,rel:.8})})}},
 dawn:{bpm:62,ch:[Dm,A_,Bm,G,Dm,D3,Em,A7],f(s,b,t,q,x){const h=x.n;if(s===0){P(x.b,t,.3);if(b>3){S(x.b+12,t,.10,q*4);S(h[1],t,.07,q*4)}if(b>7){K(h[2],t,.07,q*4);S(h[0]+12,t,.05,q*4,{pan:.4})}}if(s%4===2&&b>1)P(h[(s>>2)%3]+12,t,.12,{ec:.15});theme((b%8)*4+s/4,(n,l)=>{P(n+12,t,.38,{ec:.12});if(b>7)S(n+12,t,.09,l*q,{atk:.2,rel:.8})})}}
};
const VOL={intro:.4,title:.6,harbour:.42,town:.62,whale:.55,storm:.6,dark:.8,still:.5,finale:.3,dawn:.4};
function tick(until){if(!ready||!cur)return;const s=SONGS[cur],q=60/s.bpm,st=q/4,end=until||C.currentTime+.28;while(t0+step*st<end){const bar=step/16|0,x=s.ch[bar%s.ch.length],i=step%16;const t=t0+step*st;if(t>=C.currentTime-.02){if(i===0)chord=x.n;s.f(i,bar,Math.max(t,C.currentTime),q,x,level)}step++}}
export function song(n,fade=1.2){if(n===cur)return;cur=n;step=0;if(!ready)return;const t=C.currentTime,o=[music,mv,md];o.forEach(x=>x.gain.setTargetAtTime(0,t,fade/3));setTimeout(()=>o.forEach(x=>x.disconnect()),fade*1000+2500);bus(n?VOL[n]:0);t0=t+Math.min(.9,fade*.6)}
export function intensity(x){level=x}
const now=()=>C.currentTime;
export const sfx={
  light(i){if(!ready)return;const sc=[0,1,2,3,4,5,6,7,8].map(k=>chord[k%3]+12*(1+(k/3|0)));B(sc[i%9]+(i>8?12:0),now(),.34,{out:fx,pan:Math.sin(i)*.4});P(sc[i%9],now(),.2,{out:fx})},
  ember(){if(ready)B(chord[2]+24,now(),.13,{out:fx})},
  shine(){if(!ready)return;const t=now();chord.forEach((n,i)=>B(n+12,t+i*.05,.2,{out:fx}));K(chord[0]+12,t,.14,.5,{out:fx,atk:.05,rel:1.6});play(buf.brown,0,t,.5,{dur:.1,atk:.05,rel:.9,send:.3,out:fx,lp:900})},
  hit(){if(!ready)return;const t=now();play(buf.taiko,0,t,.9,{out:fx});play(buf.noise,0,t,.3,{dur:.05,atk:.01,rel:.4,lp:1600,out:fx})},
  letter(){if(!ready)return;const t=now();play(buf.noise,0,t,.1,{dur:.05,atk:.03,rel:.25,lp:5200,send:.1,out:fx});[0,1,2].forEach(i=>P(chord[i]+12,t+.1+i*.13,.3,{out:fx,ec:.3}))},
  thunder(d=0){if(ready)play(buf.thunder,0,now()+d,.85,{send:.4,out:fx})},
  splash(){if(ready)play(buf.noise,0,now(),.55,{dur:.25,atk:.04,rel:2.4,lp:1500,send:.6,out:fx})},
  match(){if(!ready)return;const t=now();play(buf.noise,0,t,.35,{dur:.12,atk:.02,rel:.7,lp:4200,out:fx})},
  whale(){if(!ready)return;const t=now();for(const[d,a,b,l]of[[0,190,330,1.6],[2,330,210,2.2],[4.8,150,250,2.6]]){const o=C.createOscillator(),g=C.createGain(),f=C.createBiquadFilter();o.type='sawtooth';f.type='lowpass';f.frequency.value=700;f.Q.value=4;o.frequency.setValueAtTime(a,t+d);o.frequency.exponentialRampToValueAtTime(b,t+d+l*.6);o.frequency.exponentialRampToValueAtTime(a*.8,t+d+l);g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.09,t+d+.35);g.gain.linearRampToValueAtTime(0,t+d+l);o.connect(f);f.connect(g);g.connect(verb);g.connect(delay);o.start(t+d);o.stop(t+d+l+.1)}},
  step(i){if(!ready)return;const n=[69,74,73,69,66,67,69][i%7];P(n,now(),.5,{out:fx,ec:.3});B(n+12,now(),.16,{out:fx})},
  ignite(){if(!ready)return;const t=now();play(buf.taiko,0,t,1.1,{out:fx});play(buf.brown,0,t,1,{dur:.3,atk:.05,rel:2.5,out:fx,send:.6});sfx.shine()}
};
export function mute(m){muted=m;if(C)master.gain.setTargetAtTime(m?0:.9,C.currentTime,.05)}
export function pause(p){held=p;if(C){p?C.suspend():C.resume()}}
let held=false;
export function poke(){if(C&&C.state!=='running'&&!held)C.resume().catch(()=>{})}
export const status=()=>({state:C?C.state:'none',song:cur,ready});
// offline render of one cue, for checking levels
export async function renderCue(name,sec){const o=new OfflineAudioContext(2,44100*sec,44100);o.resume=null;await init(o);setV(VOL[name]);cur=name;step=0;t0=.05;level=.9;tick(sec);return o.startRendering()}
