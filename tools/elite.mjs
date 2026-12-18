import zlib from 'zlib';import fs from 'fs';import readline from 'readline';import {Readable} from 'stream';
const list=(await (await fetch('https://database.lichess.org/broadcast/list.txt')).text()).trim().split('\n').slice(0,24);
const out=fs.createWriteStream(process.argv[2]);const seen=new Set();let tot=0,kept=0;
for(const u of list){const r=await fetch(u);const rl=readline.createInterface({input:Readable.fromWeb(r.body).pipe(zlib.createZstdDecompress())});let h={},mv='';
 const flush=()=>{if(!h.Result)return;tot++;const w=+h.WhiteElo,b=+h.BlackElo;if(w>=2400&&b>=2400&&/^(1-0|0-1|1\/2-1\/2)$/.test(h.Result)&&(!h.Variant||h.Variant==='Standard')&&!h.FEN){const m=mv.replace(/\{[^}]*\}/g,'').replace(/\([^)]*\)/g,'').replace(/\d+\.+/g,'').replace(/[?!]+/g,'').replace(/\$\d+/g,'').trim().split(/\s+/).filter(x=>!/^(1-0|0-1|1\/2-1\/2|\*)$/.test(x));const k=h.White+h.Black+h.Result+m.slice(0,40).join('');if(m.length>=10&&!seen.has(k)){seen.add(k);kept++;out.write([w,b,h.Result==='1-0'?1:h.Result==='0-1'?0:.5,(h.Date||h.UTCDate||'').slice(0,7),h.TimeControl||'',m.slice(0,30).join(' ')].join('|')+'\n')}}h={};mv=''};
 for await(const l of rl){if(l[0]==='['){if(mv)flush();const x=l.match(/^\[(\w+) "(.*)"\]/);if(x)h[x[1]]=x[2]}else if(l.trim())mv+=l+' '}flush();console.log(u.slice(-15),tot,kept)}
out.end();
