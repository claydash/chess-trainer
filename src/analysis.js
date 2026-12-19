// Analysis board: play both sides, Stockfish shows its best moves with arrows and labels every move.
import {$,$$,esc,store,save,engine,Board,Chess,sanLine,fmt,winp,over,parseLine} from './lib.js';
import {onLeave,keys,playFrom} from './main.js';
import {REP} from './data/repertoire.js';import {OPENINGS} from './data/openings.js';

export const KIND={brilliant:['Brilliant','!!','#1baca6'],great:['Great move','!','#5b8bb0'],best:['Best move','★','#7fa650'],excellent:['Excellent','✓','#7fa650'],good:['Good','✓','#8a9b7e'],book:['Book move','B','#a88865'],inaccuracy:['Inaccuracy','?!','#e0ac00'],mistake:['Mistake','?','#e58f2a'],miss:['Miss','✕','#e05d4f'],blunder:['Blunder','??','#ca3431']};
const ORDER=['brilliant','great','best','excellent','good','book','inaccuracy','mistake','miss','blunder'];
const key4=f=>f.split(' ').slice(0,4).join(' ');
let BOOK;const book=()=>{if(BOOK)return BOOK;BOOK=new Set();for(const o of [...REP,...OPENINGS])for(const l of o.lines){const c=new Chess();for(const m of parseLine(l.moves)){try{c.move(m.san)}catch{break}BOOK.add(key4(c.fen()))}}return BOOK};
const NEED=14;// depth needed before a move gets a label
const badge=k=>{const [,s,c]=KIND[k];return `<circle cx="85" cy="15" r="14" fill="${c}" stroke="#fff" stroke-width="2.5"/><text x="85" y="${s.length>1?20.5:21}" text-anchor="middle" font-size="${s.length>1?15:17}" font-weight="800" fill="#fff" font-family="Archivo,system-ui,sans-serif">${s}</text>`};
const SAVED='chess-analysis';
// Material the side to move can win at once (static exchange), ignoring pawns.
const V={p:1,n:3,b:3,r:5,q:9,k:100};
function see(c,sq){const caps=c.moves({verbose:true}).filter(m=>m.to===sq&&m.captured).sort((a,b)=>V[a.piece]-V[b.piece]);if(!caps.length)return 0;const m=caps[0];c.move(m);const v=Math.max(0,V[m.captured]-see(c,sq));c.undo();return v}
function hang(fen){let c;try{c=new Chess(fen)}catch{return 0}let w=0;for(const s of new Set(c.moves({verbose:true}).filter(m=>m.captured&&m.captured!=='p').map(m=>m.to)))w=Math.max(w,see(c,s));return w}
// A real sacrifice: after the move more material hangs than before it.
function sacrifice(f0,f1,captured){const p=f0.split(' ');p[1]=p[1]==='w'?'b':'w';p[3]='-';const before=new Chess(f0).inCheck()?0:hang(p.join(' '));return hang(f1)-(captured?V[captured]:0)-before>=2}

export function analysisView(main){
 const pos=JSON.parse(sessionStorage.getItem('pos')||'null');sessionStorage.removeItem('pos');
 let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVED)||'null')}catch{}
 const o=store.opts.an??={lines:true,labels:true};
 main.innerHTML=`<section class="table an"><div class="bwrap"><div class="anb"><div class="evb" id="evb" role="img" aria-label="Evaluation"><i id="evw"></i><span id="evt">0.0</span></div><div id="b"></div></div></div>
 <aside class="side"><h1>Analysis board</h1><p class="fine">Move both sides. Go back and try a different move any time. Stockfish draws its best moves as arrows and labels every move.</p>
 <div class="row tg"><label class="ch"><input type="checkbox" id="oL" ${o.lines?'checked':''}> Engine lines and arrows</label><label class="ch"><input type="checkbox" id="oB" ${o.labels?'checked':''}> Move labels</label></div>
 <p id="say" class="say" aria-live="polite"></p><div id="lines" class="pvs"></div>
 <div class="scroll mv" id="ml"></div>
 <div class="row"><button id="b0" aria-label="Go to start">|&lt;</button><button id="bk">Back</button><button id="fw">Next</button><button id="b9" aria-label="Go to end">&gt;|</button><button id="fl">Flip</button><button id="nw">New board</button></div>
 <div id="sum"></div>
 <div class="row"><button id="pl">Play Stockfish from here</button></div>
 <details><summary>Load a game or position</summary><form id="lf"><label>PGN or FEN <textarea id="lt" rows="5" spellcheck="false"></textarea></label><div class="row"><button>Load</button><button type="button" id="cp">Copy PGN</button></div></form><p class="fine" id="fen"></p></details></aside></section>`;
 let start=new Chess().fen(),line=[],at=0,side='white';
 if(pos){start=pos.fen;side=pos.side||'white'}
 else if(saved?.start){try{const c=new Chess(saved.start);line=saved.moves.map(s=>{const m=c.move(s);return {san:m.san,lan:m.lan,from:m.from,to:m.to,color:m.color,captured:m.captured,fen:c.fen()}});start=saved.start;at=Math.min(saved.at??line.length,line.length);side=saved.side||'white'}catch{line=[];at=0}}
 const cache=new Map(),cls=[];let dead=false,tok=0;
 const b=new Board($('#b'),{fen:start,side,free:true,onMove:moved});
 const fenAt=i=>i?line[i-1].fen:start;
 const persist=()=>{try{localStorage.setItem(SAVED,JSON.stringify({start,moves:line.map(m=>m.san),at,side:b.cg.state.orientation}))}catch{}};
 const say=(t,k='')=>{const e=$('#say');if(e){e.className='say '+k;e.innerHTML=t}};
 // An ended game has a fixed score; no search needed.
 const terminal=f=>{const c=new Chess(f);if(c.isCheckmate())return {pvs:[{cp:-10000,mate:0,pv:[]}],depth:99};if(c.isStalemate()||c.isInsufficientMaterial()||c.isDrawByFiftyMoves())return {pvs:[{cp:0,mate:null,pv:[]}],depth:99};return null};
 const ev=f=>{if(!cache.has(f)){const t=terminal(f);if(t)cache.set(f,t)}return cache.get(f)};
 const ready=f=>(ev(f)?.depth||0)>=NEED;
 const wcp=f=>{const e=ev(f);if(!e?.pvs[0])return null;const s=f.split(' ')[1]==='w'?1:-1;return {cp:e.pvs[0].cp*s,mate:e.pvs[0].mate==null?null:e.pvs[0].mate*s}};

 // Label move i (0-based, line[i]) from the mover's side, chess.com-style.
 function classify(i){const m=line[i],f0=fenAt(i),f1=m.fen;if(!ready(f0)||!ready(f1))return cls[i]=null;
  const e0=ev(f0),e1=ev(f1),before=e0.pvs[0].cp,after=-e1.pvs[0].cp,best=e0.pvs[0].pv[0];
  const a=winp(before),z=winp(after),loss=m.lan===best?0:Math.max(0,a-z);let k;
  if(i<24&&book().has(key4(f1))&&loss<6)k='book';
  else if(loss<=1)k='best';else if(loss<=3)k='excellent';else if(loss<=6)k='good';else if(loss<=12)k='inaccuracy';else if(loss<=22)k='mistake';else k='blunder';
  if(k==='best'||k==='excellent'){if(z>=50&&a<97&&new Chess(f0).moves().length>1&&sacrifice(f0,f1,m.captured))k='brilliant';
   else if(k==='best'&&e0.pvs[1]&&a-winp(e0.pvs[1].cp)>=12&&a<95&&a>15)k='great'}
  const prev=cls[i-1];if((k==='mistake'||k==='inaccuracy'||k==='blunder')&&prev&&/mistake|blunder/.test(prev.k)&&loss<=22&&a>=60)k='miss';
  return cls[i]={k,loss,best}}

 function evalBar(){const w=wcp(fenAt(at));if(!w)return;const p=w.mate!=null?(w.mate>0?100:w.mate<0?0:(new Chess(fenAt(at)).turn()==='w'?0:100)):winp(w.cp);const flip=b.cg.state.orientation==='black';
  $('#evb').classList.toggle('fl',flip);$('#evw').style.height=p+'%';const t=$('#evt');t.textContent=w.mate!=null?(w.mate===0?(p>50?'1-0':'0-1'):'M'+Math.abs(w.mate)):Math.abs(w.cp/100).toFixed(1);t.className=p>=50?'w':'b';$('#evb').setAttribute('aria-label','Evaluation '+fmt(w.cp,w.mate))}

 function shapes(){const s=[],f=fenAt(at),e=ev(f);
  if(o.lines&&e&&!over(new Chess(f))){const W=[[ 'green',13,.95],['blue',9,.75],['blue',7,.5]];e.pvs.slice(0,3).forEach((p,j)=>{const u=p?.pv?.[0];if(!u)return;if(j&&e.pvs[0].cp-p.cp>250)return;s.push({orig:u.slice(0,2),dest:u.slice(2,4),brush:W[j][0],modifiers:{lineWidth:W[j][1]}})})}
  const c=at&&cls[at-1];if(o.labels&&c){s.push({orig:line[at-1].to,customSvg:{html:badge(c.k)}});}
  b.cg.setAutoShapes(s)}

 function linesBox(){const f=fenAt(at),e=ev(f),box=$('#lines');if(!o.lines){box.innerHTML='';return}const x=over(new Chess(f));if(x){box.innerHTML=`<p><b>${esc(x)}</b></p>`;return}
  if(!e?.pvs?.length){box.innerHTML='<p class="fine">Stockfish is thinking…</p>';return}const s=f.split(' ')[1]==='w'?1:-1;
  box.innerHTML=e.pvs.slice(0,3).map((p,j)=>p?.pv?.length?`<button class="pv" data-j="${j}"><b class="${(p.mate!=null?p.mate*s:p.cp*s)>=0?'pw':'pb'}">${fmt(p.cp*s,p.mate==null?null:p.mate*s)}</b> ${esc(sanLine(f,p.pv,8))}</button>`:'').join('')+`<p class="fine">Depth ${e.depth}. Click a line to play its first move.</p>`;
  $$('#lines .pv').forEach(x=>x.onclick=()=>{const u=e.pvs[+x.dataset.j].pv[0];if(b.chess.fen()!==f)return;const m=b.play(u);if(m)moved(m)})}

 function list(){let h='',n=+start.split(' ')[5]||1,w=start.split(' ')[1]==='w';
  line.forEach((m,i)=>{if(w)h+=`<span class="no">${n}.</span>`;else if(!i)h+=`<span class="no">${n}...</span>`;const c=o.labels&&cls[i];h+=`<button class="m ${i===at-1?'on':''}" data-i="${i}">${c?`<i class="gl" style="background:${KIND[c.k][2]}" title="${KIND[c.k][0]}">${KIND[c.k][1]}</i>`:''}${esc(m.san)}</button>`;if(!w)n++;w=!w});
  $('#ml').innerHTML=h||'<span class="fine">No moves yet. Make the first move on the board.</span>';$$('#ml .m').forEach(x=>x.onclick=()=>show(+x.dataset.i+1));$('#ml .on')?.scrollIntoView({block:'nearest'})}

 function talk(){if(!at)return say(line.length?'Start position.':'');const m=line[at-1],c=cls[at-1],f0=fenAt(at-1);
  if(!o.labels)return say(`<b>${esc(m.san)}</b>`);if(!c)return say(`<b>${esc(m.san)}</b> <span class="fine">Checking the move…</span>`);
  const [name]=KIND[c.k];const bad=['inaccuracy','mistake','miss','blunder'].includes(c.k);const e0=ev(f0);
  let t=`<b><i class="gl" style="background:${KIND[c.k][2]}">${KIND[c.k][1]}</i> ${esc(m.san)} is ${c.k==='book'?'a book move':c.k==='brilliant'?'brilliant':(/^[aeiou]/i.test(name)?'an ':'a ')+name.toLowerCase()}.</b>`;
  if(c.k==='miss')t+=` They had just slipped and this lets them off.`;
  if(bad&&c.best)t+=`<br>Best was <b>${esc(sanLine(f0,[c.best],1))}</b>: ${esc(sanLine(f0,e0.pvs[0].pv,6))}.`;
  if(c.k==='brilliant')t+=`<br>It gives up material and it works.`;if(c.k==='great')t+=`<br>The only good move here.`;
  say(t,bad?(c.k==='inaccuracy'?'':'bad'):(c.k==='book'?'':'good'))}

 function summary(){const n=line.length;if(n<6||cls.slice(0,n).some(x=>!x)){$('#sum').innerHTML=n>=6?`<p class="fine">Labelling moves… ${cls.slice(0,n).filter(Boolean).length} of ${n}</p>`:'';return}
  const acc=col=>{const l=line.map((m,i)=>m.color===col?cls[i]:null).filter(Boolean).map(x=>Math.max(0,Math.min(100,103.1668*Math.exp(-.04354*x.loss)-3.1669)));return l.length?(l.reduce((a,b)=>a+b,0)/l.length).toFixed(1):'–'};
  const cnt=(col,k)=>line.filter((m,i)=>m.color===col&&cls[i]?.k===k).length;
  $('#sum').innerHTML=`<table class="rv"><tr><th></th><th>White</th><th>Black</th></tr><tr><td>Accuracy</td><td>${acc('w')}</td><td>${acc('b')}</td></tr>${ORDER.map(k=>`<tr><td><i class="gl" style="background:${KIND[k][2]}">${KIND[k][1]}</i>${KIND[k][0]}</td><td>${cnt('w',k)}</td><td>${cnt('b',k)}</td></tr>`).join('')}</table>`}

 function paint(){for(let i=0;i<line.length;i++)if(!cls[i])classify(i);evalBar();shapes();linesBox();list();talk();summary();$('#fen').textContent=fenAt(at);$('#bk').disabled=$('#b0').disabled=!at;$('#fw').disabled=$('#b9').disabled=at>=line.length}

 // Engine: the move just played first, then the live position deep, then every other move in the background.
 async function think(){const t=++tok;engine().cancel('an');engine().cancel('pre');engine().cancel('bg');
  const f=fenAt(at),prev=at?fenAt(at-1):null;
  const store1=(fen,pv)=>{const ok=pv.filter(Boolean);if(!ok.length)return;const d=ok[0].depth,old=cache.get(fen);if(old&&old.depth>d&&old.pvs.length>=ok.length)return;cache.set(fen,{pvs:ok,depth:d})};
  try{if(prev&&!ready(prev)){await engine().go(prev,{depth:NEED,multipv:2,key:'pre',onInfo:pv=>store1(prev,pv)});if(t!==tok||dead)return;cls[at-1]=null;paint()}
   if(!ev(f)||ev(f).depth<99){let last=0;await engine().go(f,{depth:20,multipv:3,key:'an',onInfo:pv=>{if(t!==tok||dead)return;store1(f,pv);const d=pv[0]?.depth||0;if(d!==last){last=d;if(at&&d>=NEED)cls[at-1]=null;paint()}}});if(t!==tok||dead)return}
   for(let i=0;i<=line.length;i++){const g=fenAt(i);if(ready(g))continue;await engine().go(g,{depth:NEED,multipv:2,key:'bg',onInfo:pv=>store1(g,pv)});if(t!==tok||dead)return;paint()}}
  catch(e){if(!dead)say(esc(e.message),'bad')}}

 function show(n){at=Math.max(0,Math.min(line.length,n));const m=line[at-1];b.load(fenAt(at),m?[m.from,m.to]:undefined);persist();paint();think()}
 function moved(m){const f=b.chess.fen();if(line[at]?.lan===m.lan){at++}else{line=line.slice(0,at);cls.length=at;line.push({san:m.san,lan:m.lan,from:m.from,to:m.to,color:m.color,captured:m.captured,fen:f});at++}persist();paint();think()}

 $('#b0').onclick=()=>show(0);$('#bk').onclick=()=>show(at-1);$('#fw').onclick=()=>show(at+1);$('#b9').onclick=()=>show(line.length);
 $('#fl').onclick=()=>{b.flip();evalBar();persist()};
 $('#nw').onclick=()=>{start=new Chess().fen();line=[];cls.length=0;show(0)};
 $('#oL').onchange=e=>{o.lines=e.target.checked;save();$('#evb').hidden=!o.lines;paint()};$('#oB').onchange=e=>{o.labels=e.target.checked;save();paint()};$('#evb').hidden=!o.lines;
 $('#pl').onclick=()=>playFrom(fenAt(at),b.chess.turn()==='w'?'white':'black','Play from your analysis');
 $('#cp').onclick=()=>{const c=new Chess(start);line.forEach(m=>c.move(m.san));if(start!==new Chess().fen()){c.setHeader('SetUp','1');c.setHeader('FEN',start)}navigator.clipboard?.writeText(c.pgn()).then(()=>say('PGN copied.','good'),()=>say('Copy failed. Select the moves by hand.','bad'))};
 $('#lf').onsubmit=e=>{e.preventDefault();const v=$('#lt').value.trim();if(!v)return;
  try{const c=new Chess(v);start=c.fen();line=[];cls.length=0;$('#lt').value='';say('Position loaded.','good');return show(0)}catch{}
  const c=new Chess();try{c.loadPgn(v)}catch{return say('That is not a PGN game or a FEN position.','bad')}const h=c.history({verbose:true});const s=c.getHeaders().FEN||new Chess().fen();const r=new Chess(s);
  start=s;line=h.map(x=>{const m=r.move(x.san);return {san:m.san,lan:m.lan,from:m.from,to:m.to,color:m.color,captured:m.captured,fen:r.fen()}});cls.length=0;$('#lt').value='';say(`${line.length} moves loaded. Stockfish is labelling them.`,'good');show(0)};
 const kh=e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='Home'){e.preventDefault();show(0)}if(e.key==='End'){e.preventDefault();show(line.length)}};addEventListener('keydown',kh);
 keys(d=>show(at+d));onLeave(()=>{dead=true;tok++;removeEventListener('keydown',kh);['an','pre','bg'].forEach(k=>engine().cancel(k))});
 show(at)}
