import fs from 'fs';import {Chess} from 'chess.js';import {TACTICS} from '../src/data/middlegame.js';
const P=JSON.parse(fs.readFileSync('public/puzzles.json'));const u=m=>({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]});const used=new Set();
const mk=p=>{const c=new Chess(p[1]),ms=p[2].split(' ');c.move(u(ms[0]));const fen=c.fen();const line=ms.slice(1).map(x=>c.move(u(x)).san).join(' ');used.add(p[0]);return {fen,line,side:fen.split(' ')[1]==='w'?'white':'black',r:p[3],id:p[0]}};
const n=f=>f.split(' ')[0].replace(/[^a-z]/gi,'').length;const ex={};
for(const t of TACTICS){const long=/mateIn3|mateIn4|quiet|defens/.test(t.theme)?7:5;const c=P.filter(p=>!used.has(p[0])&&p[4].split(' ').includes(t.theme)&&p[2].split(' ').length-1<=long&&n(p[1])>=9&&n(p[1])<=20).sort((a,b)=>(Math.abs(a[3]-1100)+n(a[1])*15+a[2].length*6+a[4].length*3)-(Math.abs(b[3]-1100)+n(b[1])*15+b[2].length*6+b[4].length*3));if(c[0])ex[t.theme]=mk(c[0]);else console.log('none',t.theme)}
const lv=[700,1200,1700,2000,2400,2800].map(r=>mk(P.filter(p=>!used.has(p[0])&&p[2].split(' ').length<=8&&p[2].split(' ').length>=(r>1000?4:2)).sort((a,b)=>Math.abs(a[3]-r)-Math.abs(b[3]-r))[0]));
fs.writeFileSync('src/data/examples.js','// Built by tools/examples.mjs from Lichess puzzles (CC0)\nexport const EX='+JSON.stringify(ex)+';\nexport const BYLEVEL='+JSON.stringify(lv)+';\n');
console.log(Object.entries(ex).map(([k,v])=>k+' '+v.r+' '+v.line).join('\n'));console.log(lv.map(x=>x.r+' '+x.line).join('\n'));
