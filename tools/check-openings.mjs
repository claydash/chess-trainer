import {Chess} from 'chess.js';import {sf} from './sf.mjs';import {OPENINGS as O} from '../src/data/openings.js';import {REP} from '../src/data/repertoire.js';const OPENINGS=[...REP,...O];
const only=process.argv[2]?.split(',');const N=6;const jobs=[];
for(const o of OPENINGS)for(const l of o.lines){if(only&&!only.includes(o.id))continue;
 const c=new Chess();const toks=l.moves.replace(/\{[^}]*\}/g,' ').trim().split(/\s+/);const fens=[c.fen()];let ok=true;const san=[];
 for(const t of toks){try{const m=c.move(t);san.push(m.san)}catch(e){console.log('ILLEGAL',o.id,l.name,t,'at',fens.length,c.fen());ok=false;break}fens.push(c.fen())}
 if(ok)jobs.push({o,l,san,fens})}
let q=jobs.slice(),cnt=0;
await Promise.all(Array.from({length:N},async()=>{const e=sf();while(q.length){const j=q.shift();const ev=[];for(const f of j.fens)ev.push(await e.eval(f,15));
 const w=ev.map((x,i)=>i%2?-x.cp:x.cp);let out='';
 for(let i=0;i<j.san.length;i++){const white=i%2===0;const loss=white?w[i]-w[i+1]:w[i+1]-w[i];const mine=(j.o.side==='white')===white;
  if(loss>(mine?45:110))out+=`\n   ${mine?'MINE':'opp '} ${Math.floor(i/2)+1}${white?'.':'...'}${j.san[i]} ${w[i]}->${w[i+1]} best ${ev[i].best}`}
 console.log(`${j.o.id} | ${j.l.name} | end ${w.at(-1)}${out}`);cnt++}e.quit()}));
console.log('lines',cnt);process.exit();
