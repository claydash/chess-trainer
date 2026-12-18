import {spawn} from 'child_process';
export function sf(){const p=spawn('node',['node_modules/stockfish/bin/stockfish-19-lite-single.js']);let buf='',cb=null,acc=[];
p.stdout.on('data',d=>{buf+=d;const ls=buf.split('\n');buf=ls.pop();for(const l of ls){acc.push(l);if(l.startsWith('bestmove')&&cb){const a=acc;acc=[];const f=cb;cb=null;f(a)}}});
p.stdin.write('uci\nsetoption name Hash value 64\nisready\n');
return{quit:()=>p.kill(),eval:(fen,d=16)=>new Promise(r=>{acc=[];cb=a=>{const i=a.filter(l=>/ score /.test(l)&&!/bound/.test(l)).pop()||'';const m=i.match(/score (cp|mate) (-?\d+)/);const v=m?(m[1]==='cp'?+m[2]:(+m[2]>0?10000-+m[2]:-10000-+m[2])):0;r({cp:v,best:a.at(-1).split(' ')[1],pv:(i.split(' pv ')[1]||'')})};p.stdin.write(`position fen ${fen}\ngo depth ${d}\n`)})}}
