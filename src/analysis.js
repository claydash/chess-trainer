// Self-play board: you play both sides, try other moves (kept as branches), and Stockfish helps either side.
import {$,$$,esc,store,save,engine,Board,Chess,sanLine,fmt,winp,over,parseLine} from './lib.js';
import {onLeave,keys,playFrom} from './main.js';import {seg,PLAYSEG} from './hubs.js';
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
 const o=store.opts.an??={};o.help??='both';o.labels??=true;o.flip??=false;delete o.lines;
 main.innerHTML=`<section class="table an"><div class="bwrap"><div class="anb"><div class="evb" id="evb" role="img" aria-label="Evaluation"><i id="evw"></i><span id="evt">0.0</span></div><div id="b"></div></div></div>
 <aside class="side">${seg(PLAYSEG,'analyse')}<h1>Self-play board</h1><p class="fine">You play White and Black. Go back to any move and try something else: every try is kept, so you can compare them.</p>
 <div class="opts"><label>Stockfish helps <select id="oH"><option value="both">Both sides</option><option value="w">White only</option><option value="b">Black only</option><option value="off">Nobody (Hint button only)</option></select></label>
 <label class="ch"><input type="checkbox" id="oB" ${o.labels?'checked':''}> Label every move (best, blunder…)</label><label class="ch"><input type="checkbox" id="oF" ${o.flip?'checked':''}> Turn the board to the side to move</label></div>
 <p id="turn" class="turn"></p>
 <p id="say" class="say" aria-live="polite"></p><div id="lines" class="pvs"></div>
 <div class="row"><button id="hn">Hint</button><button id="bk">Take back</button><button id="fw">Forward</button><button id="dl">Delete this move</button></div>
 <div class="scroll mv" id="ml"></div>
 <div class="row"><button id="b0" aria-label="Go to start">|&lt;</button><button id="b9" aria-label="Go to end">&gt;|</button><button id="fl">Flip board</button><button id="nw">New game</button><button id="pl">Play Stockfish from here</button></div>
 <div id="sum"></div>
 <details><summary>Load a game or position</summary><form id="lf"><label>PGN or FEN <textarea id="lt" rows="5" spellcheck="false"></textarea></label><div class="row"><button>Load</button><button type="button" id="cp">Copy PGN</button></div></form><p class="fine" id="fen"></p></details></aside></section>`;
 $('#oH').value=o.help;
 const node=(m,fen,parent)=>({san:m.san,lan:m.lan,from:m.from,to:m.to,color:m.color,captured:m.captured,fen,parent,kids:[],sel:null,c:null});
 const fresh=f=>({fen:f,kids:[],sel:null,root:true});
 let root=fresh(new Chess().fen()),cur=root,side='white',hintAt=null;
 const add=(par,mv)=>{const c=new Chess(par.fen);const m=c.move(mv);let n=par.kids.find(k=>k.lan===m.lan);if(!n){n=node(m,c.fen(),par);par.kids.push(n)}par.sel=n;return n};
 const ser=n=>({s:n.san,k:n.kids.map(ser),x:n.kids.indexOf(n.sel)});
 const des=(par,d)=>{for(const k of d.k||[]){try{des(add(par,k.s),k)}catch{}}par.sel=par.kids[d.x]??par.kids.at(-1)??null};
 if(pos){root=fresh(pos.fen);side=pos.side||'white'}
 else if(saved?.start){try{root=fresh(new Chess(saved.start).fen());des(root,saved.tree||{k:[]});side=saved.side||'white'}catch{root=fresh(new Chess().fen())}}
 const path=()=>{const a=[];let n=root;while(n.sel){a.push(n.sel);n=n.sel}return a};
 let line=path();cur=root;if(saved?.at&&!pos)cur=line[Math.min(saved.at,line.length)-1]||root;
 const cache=new Map();let dead=false,tok=0;
 const b=new Board($('#b'),{fen:root.fen,side,free:true,onMove:moved});
 const at=()=>line.indexOf(cur)+1,fenAt=i=>i?line[i-1].fen:root.fen;
 const persist=()=>{try{localStorage.setItem(SAVED,JSON.stringify({start:root.fen,tree:ser(root),at:at(),side:b.cg.state.orientation}))}catch{}};
 const say=(t,k='')=>{const e=$('#say');if(e){e.className='say '+k;e.innerHTML=t}};
 const terminal=f=>{const c=new Chess(f);if(c.isCheckmate())return {pvs:[{cp:-10000,mate:0,pv:[]}],depth:99};if(c.isStalemate()||c.isInsufficientMaterial()||c.isDrawByFiftyMoves())return {pvs:[{cp:0,mate:null,pv:[]}],depth:99};return null};
 const ev=f=>{if(!cache.has(f)){const t=terminal(f);if(t)cache.set(f,t)}return cache.get(f)};
 const ready=f=>(ev(f)?.depth||0)>=NEED;
 const wcp=f=>{const e=ev(f);if(!e?.pvs[0])return null;const s=f.split(' ')[1]==='w'?1:-1;return {cp:e.pvs[0].cp*s,mate:e.pvs[0].mate==null?null:e.pvs[0].mate*s}};
 const turn=()=>cur.fen.split(' ')[1];
 const helping=()=>o.help==='both'||o.help===turn()||hintAt===cur.fen;

 // Label a move from the mover's side, chess.com-style. n = the move's node.
 function classify(n){const par=n.parent,f0=par.fen,f1=n.fen;if(!ready(f0)||!ready(f1))return n.c=null;
  const e0=ev(f0),e1=ev(f1),before=e0.pvs[0].cp,after=-e1.pvs[0].cp,best=e0.pvs[0].pv[0];
  const a=winp(before),z=winp(after),loss=n.lan===best?0:Math.max(0,a-z);let k;let ply=0;for(let x=n;!x.root;x=x.parent)ply++;
  if(ply<=24&&book().has(key4(f1))&&loss<6)k='book';
  else if(loss<=1)k='best';else if(loss<=3)k='excellent';else if(loss<=6)k='good';else if(loss<=12)k='inaccuracy';else if(loss<=22)k='mistake';else k='blunder';
  if(k==='best'||k==='excellent'){if(z>=50&&a<97&&new Chess(f0).moves().length>1&&sacrifice(f0,f1,n.captured))k='brilliant';
   else if(k==='best'&&e0.pvs[1]&&a-winp(e0.pvs[1].cp)>=12&&a<95&&a>15)k='great'}
  const prev=par.root?null:par.c;if((k==='mistake'||k==='inaccuracy'||k==='blunder')&&prev&&/mistake|blunder/.test(prev.k)&&loss<=22&&a>=60)k='miss';
  return n.c={k,loss,best}}

 function evalBar(){const on=helping();$('#evb').hidden=!on;if(!on)return;const w=wcp(cur.fen);if(!w)return;const p=w.mate!=null?(w.mate>0?100:w.mate<0?0:(turn()==='w'?0:100)):winp(w.cp);
  $('#evb').classList.toggle('fl',b.cg.state.orientation==='black');$('#evw').style.height=p+'%';const t=$('#evt');t.textContent=w.mate!=null?(w.mate===0?(p>50?'1-0':'0-1'):'M'+Math.abs(w.mate)):Math.abs(w.cp/100).toFixed(1);t.className=p>=50?'w':'b';$('#evb').setAttribute('aria-label','Evaluation '+fmt(w.cp,w.mate))}

 function shapes(){const s=[],e=ev(cur.fen);
  if(helping()&&e&&!over(new Chess(cur.fen))){const W=[['green',13],['blue',9],['blue',7]];e.pvs.slice(0,hintAt===cur.fen&&o.help!=='both'&&o.help!==turn()?1:3).forEach((p,j)=>{const u=p?.pv?.[0];if(!u)return;if(j&&e.pvs[0].cp-p.cp>250)return;s.push({orig:u.slice(0,2),dest:u.slice(2,4),brush:W[j][0],modifiers:{lineWidth:W[j][1]}})})}
  if(o.labels&&cur.c)s.push({orig:cur.to,customSvg:{html:badge(cur.c.k)}});
  b.cg.setAutoShapes(s)}

 function linesBox(){const f=cur.fen,e=ev(f),box=$('#lines');const x=over(new Chess(f));if(x){box.innerHTML=`<p><b>${esc(x)}</b></p>`;return}
  if(!helping()){box.innerHTML=`<p class="fine">Stockfish is quiet for ${turn()==='w'?'White':'Black'}. Press Hint if you are stuck.</p>`;return}
  if(!e?.pvs?.length){box.innerHTML='<p class="fine">Stockfish is thinking…</p>';return}const s=f.split(' ')[1]==='w'?1:-1;
  box.innerHTML=e.pvs.slice(0,3).map((p,j)=>p?.pv?.length?`<button class="pv" data-j="${j}"><b class="${(p.mate!=null?p.mate*s:p.cp*s)>=0?'pw':'pb'}">${fmt(p.cp*s,p.mate==null?null:p.mate*s)}</b> ${esc(sanLine(f,p.pv,8))}</button>`:'').join('')+`<p class="fine">Best moves for ${turn()==='w'?'White':'Black'}. Depth ${e.depth}. Click a line to play its first move.</p>`;
  $$('#lines .pv').forEach(x=>x.onclick=()=>{const u=e.pvs[+x.dataset.j].pv[0];if(b.chess.fen()!==f)return;const m=b.play(u);if(m)moved(m)})}

 const glyph=c=>c&&o.labels?`<i class="gl" style="background:${KIND[c.k][2]}" title="${KIND[c.k][0]}">${KIND[c.k][1]}</i>`:'';
 let alts=[];
 function list(){let h='',n=+root.fen.split(' ')[5]||1,w=root.fen.split(' ')[1]==='w';alts=[];
  line.forEach((m,i)=>{if(w)h+=`<span class="no">${n}.</span>`;else if(!i)h+=`<span class="no">${n}...</span>`;h+=`<button class="m ${m===cur?'on':''}" data-i="${i}">${glyph(m.c)}${esc(m.san)}</button>`;
   const others=m.parent.kids.filter(k=>k!==m);if(others.length)h+=`<span class="alt">other tries: ${others.map(k=>{alts.push(k);return `<button class="m" data-a="${alts.length-1}">${glyph(k.c)}${esc(k.san)}</button>`}).join('')}</span>`;
   if(!w)n++;w=!w});
  $('#ml').innerHTML=h||'<span class="fine">No moves yet. Make the first move on the board.</span>';
  $$('#ml [data-i]').forEach(x=>x.onclick=()=>go2(line[+x.dataset.i]));$$('#ml [data-a]').forEach(x=>x.onclick=()=>go2(alts[+x.dataset.a]));$('#ml .on')?.scrollIntoView({block:'nearest'})}

 function talk(){if(cur.root)return say(line.length?'Start position.':'');const m=cur,c=m.c,f0=m.parent.fen;
  if(!o.labels)return say(`<b>${esc(m.san)}</b>`);if(!c)return say(`<b>${esc(m.san)}</b> <span class="fine">Checking the move…</span>`);
  const [name]=KIND[c.k];const bad=['inaccuracy','mistake','miss','blunder'].includes(c.k);const e0=ev(f0);
  let t=`<b>${glyph(c)} ${esc(m.san)} is ${c.k==='book'?'a book move':c.k==='brilliant'?'brilliant':(/^[aeiou]/i.test(name)?'an ':'a ')+name.toLowerCase()}.</b>`;
  if(c.k==='miss')t+=` The other side had just slipped and this lets them off.`;
  if(bad&&c.best)t+=`<br>Best was <b>${esc(sanLine(f0,[c.best],1))}</b>: ${esc(sanLine(f0,e0.pvs[0].pv,6))}. Take back and try it.`;
  if(c.k==='brilliant')t+=`<br>It gives up material and it works.`;if(c.k==='great')t+=`<br>The only good move here.`;
  say(t,bad?(c.k==='inaccuracy'?'':'bad'):(c.k==='book'?'':'good'))}

 function summary(){const n=line.length;if(n<6||line.some(x=>!x.c)){$('#sum').innerHTML=n>=6&&o.labels?`<p class="fine">Labelling moves… ${line.filter(x=>x.c).length} of ${n}</p>`:'';return}
  const acc=col=>{const l=line.filter(m=>m.color===col).map(x=>Math.max(0,Math.min(100,103.1668*Math.exp(-.04354*x.c.loss)-3.1669)));return l.length?(l.reduce((a,b)=>a+b,0)/l.length).toFixed(1):'–'};
  const cnt=(col,k)=>line.filter(m=>m.color===col&&m.c.k===k).length;
  $('#sum').innerHTML=`<table class="rv"><tr><th>This line</th><th>White</th><th>Black</th></tr><tr><td>Accuracy</td><td>${acc('w')}</td><td>${acc('b')}</td></tr>${ORDER.map(k=>`<tr><td>${glyph({k})}${KIND[k][0]}</td><td>${cnt('w',k)}</td><td>${cnt('b',k)}</td></tr>`).join('')}</table>`}

 function paint(){line=path();for(const n of line)if(!n.c)classify(n);for(const n of cur.parent?.kids||[])if(!n.c)classify(n);
  $('#turn').innerHTML=over(new Chess(cur.fen))?'':`<i class="tc ${turn()}"></i>${turn()==='w'?'White':'Black'} to move`;
  evalBar();shapes();linesBox();list();talk();summary();$('#fen').textContent=cur.fen;const i=at();$('#bk').disabled=$('#b0').disabled=!i;$('#fw').disabled=$('#b9').disabled=i>=line.length;$('#dl').disabled=cur.root}

 // Engine: the move just played first, then the live position deep, then the rest of the line in the background.
 async function think(){const t=++tok;engine().cancel('an');engine().cancel('pre');engine().cancel('bg');
  const f=cur.fen,prev=cur.root?null:cur.parent.fen;
  const store1=(fen,pv)=>{const ok=pv.filter(Boolean);if(!ok.length)return;const d=ok[0].depth,old=cache.get(fen);if(old&&old.depth>d&&old.pvs.length>=ok.length)return;cache.set(fen,{pvs:ok,depth:d})};
  try{if(prev&&!ready(prev)){await engine().go(prev,{depth:NEED,multipv:2,key:'pre',onInfo:pv=>store1(prev,pv)});if(t!==tok||dead)return;cur.c=null;paint()}
   if(!ev(f)||ev(f).depth<99){let last=0;await engine().go(f,{depth:20,multipv:3,key:'an',onInfo:pv=>{if(t!==tok||dead)return;store1(f,pv);const d=pv[0]?.depth||0;if(d!==last){last=d;if(d>=NEED&&!cur.root)cur.c=null;paint()}}});if(t!==tok||dead)return}
   for(let i=0;i<=line.length;i++){const g=fenAt(i);if(ready(g))continue;await engine().go(g,{depth:NEED,multipv:2,key:'bg',onInfo:pv=>store1(g,pv)});if(t!==tok||dead)return;paint()}}
  catch(e){if(!dead)say(esc(e.message),'bad')}}

 function go2(n){cur=n||root;for(let x=cur;!x.root;x=x.parent)x.parent.sel=x;line=path();b.load(cur.fen,cur.root?undefined:[cur.from,cur.to]);if(o.flip&&!cur.root)b.orient(turn()==='w'?'white':'black');persist();paint();think()}
 const show=i=>{line=path();i=Math.max(0,Math.min(line.length,i));go2(i?line[i-1]:root)};
 function moved(m){const n=add(cur,m.san);go2(n)}

 $('#b0').onclick=()=>show(0);$('#bk').onclick=()=>show(at()-1);$('#fw').onclick=()=>show(at()+1);$('#b9').onclick=()=>show(line.length);
 $('#dl').onclick=()=>{if(cur.root)return;const p=cur.parent;p.kids=p.kids.filter(k=>k!==cur);p.sel=p.kids.at(-1)||null;go2(p)};
 $('#hn').onclick=()=>{hintAt=cur.fen;paint();if(!ev(cur.fen))say('Stockfish is still thinking. The hint will appear in a moment.')};
 $('#fl').onclick=()=>{b.flip();evalBar();persist()};
 $('#nw').onclick=()=>{root=fresh(new Chess().fen());cur=root;go2(root)};
 $('#oH').onchange=e=>{o.help=e.target.value;save();paint()};$('#oB').onchange=e=>{o.labels=e.target.checked;save();paint()};
 $('#oF').onchange=e=>{o.flip=e.target.checked;save();if(o.flip)b.orient(turn()==='w'?'white':'black');paint();persist()};
 $('#pl').onclick=()=>playFrom(cur.fen,turn()==='w'?'white':'black','Play from your board');
 $('#cp').onclick=()=>{const c=new Chess(root.fen);line.forEach(m=>c.move(m.san));if(root.fen!==new Chess().fen()){c.setHeader('SetUp','1');c.setHeader('FEN',root.fen)}navigator.clipboard?.writeText(c.pgn()).then(()=>say('PGN copied.','good'),()=>say('Copy failed. Select the moves by hand.','bad'))};
 $('#lf').onsubmit=e=>{e.preventDefault();const v=$('#lt').value.trim();if(!v)return;
  try{const c=new Chess(v);root=fresh(c.fen());$('#lt').value='';go2(root);return say('Position loaded.','good')}catch{}
  const c=new Chess();try{c.loadPgn(v)}catch{return say('That is not a PGN game or a FEN position.','bad')}const h=c.history();root=fresh(new Chess(c.getHeaders().FEN||undefined).fen());let n=root;for(const s of h)n=add(n,s);$('#lt').value='';go2(root);say(`${h.length} moves loaded. Stockfish is labelling them.`,'good')};
 const kh=e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='Home'){e.preventDefault();show(0)}if(e.key==='End'){e.preventDefault();show(line.length)}};addEventListener('keydown',kh);
 keys(d=>show(at()+d));onLeave(()=>{dead=true;tok++;removeEventListener('keydown',kh);['an','pre','bg'].forEach(k=>engine().cancel(k))});
 go2(cur)}
