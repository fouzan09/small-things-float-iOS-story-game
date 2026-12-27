// node build.mjs  ->  dist/index.html (one self-contained file) plus the home screen icons
import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',target:'safari16',write:false,legalComments:'none'});
const f=(n,p,s)=>`@font-face{font-family:"${n}";font-style:${s||'normal'};font-weight:400;src:url(data:font/woff2;base64,${fs.readFileSync('node_modules/@fontsource/'+p).toString('base64')}) format("woff2")}`;
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
const h=fs.readFileSync('index.src.html','utf8').replace('/*FONTS*/',()=>f('IM Fell English','im-fell-english/files/im-fell-english-latin-400-normal.woff2')+f('La Belle Aurore','la-belle-aurore/files/la-belle-aurore-latin-400-normal.woff2')).replace('/*GAME*/',()=>js);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',h);fs.cpSync('icons','dist',{recursive:true});console.log('dist/index.html',(h.length/1e6).toFixed(2)+' MB');
