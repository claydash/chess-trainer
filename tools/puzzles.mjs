import fs from 'fs';import zlib from 'zlib';import readline from 'readline';
const src=process.argv[2];
const z=zlib.createZstdDecompress();fs.createReadStream(src).pipe(z);
const THEMES='hangingPiece fork pin skewer discoveredAttack doubleCheck deflection attraction interference intermezzo xRayAttack clearance sacrifice quietMove zugzwang trappedPiece capturingDefender kingsideAttack exposedKing defensiveMove backRankMate smotheredMate mateIn1 mateIn2 mateIn3 mateIn4 advancedPawn promotion pawnEndgame rookEndgame bishopEndgame knightEndgame queenEndgame equality crushing long veryLong'.split(' ');
const bins={},theme={},out=new Map();let n=0;
const rl=readline.createInterface({input:z});
const cap=(b,t)=>['long','crushing','equality','sacrifice'].includes(t)?20:(b<=16?22:14);
try{for await(const l of rl){n++;const c=l.split(',');if(c.length<8||n===1)continue;
 const [id,fen,mv,r,rd,pop,pl,th]=c;const R=+r;if(+rd>85||+pop<(R<900?80:90)||+pl<(R>2500?150:1200))continue;
 const b=Math.min(30,Math.max(4,Math.floor(R/100)));const ts=th.split(' ').filter(t=>THEMES.includes(t));
 const need=ts.filter(t=>(theme[t+b]||0)<cap(b,t));if(!need.length)continue;
 ts.forEach(t=>theme[t+b]=(theme[t+b]||0)+1);bins[b]=(bins[b]||0)+1;out.set(id,[id,fen,mv,R,ts.join(' ')]);
}}catch(e){console.log('stream ended:',e.code)}
const a=[...out.values()].sort((x,y)=>x[3]-y[3]);
fs.writeFileSync('public/puzzles.json',JSON.stringify(a));
console.log('read',n,'kept',a.length,bins);
const tot={};a.forEach(p=>p[4].split(' ').forEach(t=>tot[t]=(tot[t]||0)+1));console.log(tot,fs.statSync('public/puzzles.json').size);
