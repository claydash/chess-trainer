import {$,$$,esc,store,save,replaceStore,day,bump,streak,engine,botMove,LEVELS,Board,Chess,clearBoards,parseLine,moveList,over,pickPuzzle,ratePuzzle,puzzles,rateLine,lineKey,sanLine,fmt,winp,uci,today} from './lib.js';
import {OPENINGS} from './data/openings.js';import {TACTICS,STRATEGY} from './data/middlegame.js';import {ENDGAMES} from './data/endgames.js';import {GAMES} from './data/games.js';import {GUIDE} from './data/guide.js';
import {reviewView,myGamesView} from './review.js';import {REP} from './data/repertoire.js';import {SAVES} from './data/tricks.js';import {tricksView,trapView,mateView,trickCount,nextTrick} from './tricks.js';import {legendsView,legendView} from './legends.js';import {mistakesView,mistakePlay,dueMist} from './mistakes.js';import {readyView,examView} from './ready.js';import {mountLive} from './live.js';import {analysisView} from './analysis.js';
const LIB=[...REP,...OPENINGS],EG=[...ENDGAMES,...SAVES];
const main=$('#main');let cleanup=[];export const onLeave=f=>cleanup.push(f);
import {shell,setTitle,learnHub,practiceHub,seg,PLAYSEG} from './hubs.js';
export const STEP=()=>matchMedia('(pointer:coarse)').matches?'Tap Next move to step through.':'Step through with the arrow keys.';
const NAV0=[['','Today'],['guide','Guide'],['openings','Openings'],['tricks','Tricks'],['middlegame','Middlegame'],['endgames','Endgames'],['legends','Legendary games'],['play','Play'],['analyse','Self-play board'],['mygames','My games'],['ready','Ready for 2000']];
const PARENT={train:'middlegame',calc:'middlegame',vision:'middlegame',master:'legends',review:'mygames',mistakes:'mygames',exam:'ready'};
export const go=h=>{location.hash='#/'+h};
const opp=s=>s==='white'?'black':'white';
export const table=(side='')=>`<section class="table"><div class="bwrap"><div id="b"></div></div><aside class="side" id="side">${side}</aside></section>`;
export const say=(t,k='')=>{const e=$('#say');if(e){e.className='say '+k;e.innerHTML=t}};
export const fail=e=>{if(main.isConnected)say(esc(e?.message||'Something went wrong. Reload the page.'),'bad')};

// ---------- Today
const STEPS=[700,1000,1300,1600,1900,2200,2600,3000];
async function todayView(){
 const d=day(),r=store.rating;let sq=0;STEPS.forEach((s,i)=>{if(r>=s)sq=i});const next=STEPS[sq+1];
 const due=dueLines();
 main.innerHTML=`<div class="today"><section class="table"><div class="bwrap"><div id="b"></div></div><aside class="side">
 <h1>Your move</h1><p id="say" class="say">Finding a puzzle at your level…</p><div class="row" id="pz"></div>
 <h2>Today’s hour</h2><ul class="todo">
 ${todo(d.puzzles>=15,`Solve 15 puzzles`,`${Math.min(d.puzzles,15)} of 15`,'train/mix')}
 ${todo(d.line>=3,'Drill 3 opening lines',due.length?`${due.length} due`:`${Math.min(d.line,3)} of 3`,due[0]?`openings/${due[0]}/drill`:'openings/white')}
 ${todo(d.trick>=1,'Learn one trick',d.trick?'done':`${trickCount().join(' of ')} known`,nextTrick().startsWith('s/')?`endgames/${nextTrick().slice(2)}`:`tricks/${nextTrick()}`)}
 ${dueMist().length||d.mist?todo(d.mist>=3,'Fix 3 of your own mistakes',`${dueMist().length} due`,'mistakes/play'):todo(false,'Find your own mistakes','20 games','mistakes')}
 ${todo(d.endgame>=1,'Practise one endgame',d.endgame?'done':'not yet','endgames')}
 ${todo(d.game>=1,'Play one 10|5 game',d.game?'done':'not yet','play')}
 ${todo(d.review>=1,'Review a game',d.review?'done':'not yet','mygames')}</ul>
 <p class="fine">${streak()} day streak. Puzzle rating ${store.pr}.</p></aside></section>
 <section class="road"><h2>From pawn to queen</h2><div class="rank" role="img" aria-label="Rating ${r}. Next step ${next||3000}.">${STEPS.map((s,i)=>`<div class="sq ${i%2?'l':'d'} ${i===sq?'here':''}">${i===sq?`<i class="pc ${sq===7?'queen':'pawn'}"></i>`:i===7?'<i class="pc queen ghost"></i>':''}<span>${s}</span></div>`).join('')}</div>
 <form id="rf" class="row"><label>My Chess.com rapid rating <input id="rt" type="number" min="100" max="3500" value="${r}"></label><button>Save rating</button><span class="fine">${next?`${Math.max(0,next-r)} points to the next square.`:'You made it.'}</span></form></section></div>`;
 $('#rf').onsubmit=e=>{e.preventDefault();store.rating=Math.max(100,Math.min(3500,+$('#rt').value||r));save();todayView()};
 await puzzleOn({theme:null,btn:$('#pz')});
}
const todo=(ok,t,s,h)=>`<li class="${ok?'ok':''}"><a href="#/${h}"><span class="tick" aria-hidden="true">${ok?'✓':''}</span><b>${t}</b><span>${ok?'done':s}</span></a></li>`;
function dueLines(){const o=[];for(const k in store.lines)if(store.lines[k].due<Date.now())o.push([store.lines[k].due,k]);return o.sort((a,b)=>a[0]-b[0]).map(x=>x[1])}

// ---------- Puzzles
export const themeName=t=>TACTICS.find(x=>x.theme===t)?.name||({mix:'Mixed puzzles',pawnEndgame:'Pawn endings',rookEndgame:'Rook endings',bishopEndgame:'Bishop endings',knightEndgame:'Knight endings',queenEndgame:'Queen endings',mateIn1:'Mate in 1',mateIn4:'Mate in 4',promotion:'Promotion',advancedPawn:'Advanced pawn'})[t]||null;
async function puzzleOn({theme,btn,onDone}){
 let p,tok=puzzleOn.t=(puzzleOn.t||0)+1;try{p=await pickPuzzle(theme)}catch{return say('The puzzle file did not load. Restart the app and reload this page.','bad')}if(tok!==puzzleOn.t||!$('#b'))return;if(!p)return say('No puzzles for this theme.','bad');
 const [id,fen,mv,rating,themes]=p,ms=mv.split(' ');const me=fen.split(' ')[1]==='w'?'black':'white';
 const b=new Board($('#b'),{fen,side:me,onMove:tried});b.lock(true);let i=1,bad=false,done=false,hints=0;
 const t0=setTimeout(()=>{if(tok!==puzzleOn.t)return;b.play(ms[0]);b.lock(false);say(`<b>${me==='white'?'White':'Black'} to move.</b> Find the whole line before you touch a piece.`)},500);onLeave(()=>{clearTimeout(t0);puzzleOn.t++});
 btn.innerHTML=`<button id="hint">Hint</button><button id="sol">Show solution</button>`;
 $('#hint').onclick=()=>{if(done)return;if(!bad){bad=true;finishRate(false)}const u=ms[i];hints++;b.arrow(hints>1?[[u.slice(0,2),u.slice(2,4)]]:[[u.slice(0,2)]])};
 $('#sol').onclick=()=>{if(done)return;if(!bad){bad=true;finishRate(false)}show()};
 let delta=null;function finishRate(ok){if(delta===null)delta=ratePuzzle(rating,ok,id)}
 function show(){b.lock(true);done=true;const step=()=>{if(tok!==puzzleOn.t)return;if(i>=ms.length)return end(false);b.play(ms[i++]);setTimeout(step,700)};step()}
 function tried(m){b.arrow();const u=m.lan;if(u===ms[i]||b.chess.isCheckmate()){i++;if(i>=ms.length||b.chess.isCheckmate()){done=true;b.lock(true);finishRate(!bad);return end(!bad)}
   say('Correct. Keep going.','good');b.lock(true);setTimeout(()=>{if(tok!==puzzleOn.t)return;b.play(ms[i++]);b.lock(false)},350)}
  else{if(!bad){bad=true;finishRate(false)}say(`${esc(m.san)} is not it. Try again, or ask for a hint.`,'bad');b.lock(true);setTimeout(()=>{if(tok!==puzzleOn.t)return;b.undo();b.lock(false)},600)}}
 function end(ok){const names=themes.split(' ').map(themeName).filter(Boolean);say(`${ok?'<b>Solved.</b>':'<b>Remember this one.</b>'} Puzzle rated ${rating}. Your puzzle rating is ${store.pr} (${delta>=0?'+':''}${delta}).${names.length?`<br>Theme: ${[...new Set(names)].join(', ')}.`:''}`,ok?'good':'');
  btn.innerHTML=`<button class="go1" id="nx">Next puzzle</button><button id="an">Explore with Stockfish</button>`;$('#nx').onclick=()=>{onDone?.();puzzleOn({theme,btn,onDone})};$('#nx').focus({preventScroll:true});
  $('#an').onclick=()=>{sessionStorage.setItem('pos',JSON.stringify({fen:(()=>{const c=new Chess(fen);c.move(uci(ms[0]));return c.fen()})(),side:me}));go('analyse')}}
}
async function trainView(theme){const t=TACTICS.find(x=>x.theme===theme),n=themeName(theme);if(!n)return notFound();
 main.innerHTML=table(`<h1>${n}</h1>${t?`<p>${t.what}</p><p class="tip">${t.find}</p>`:'<p>All themes at your level. You do not know what to look for, just like in a real game.</p>'}<p id="say" class="say">Loading…</p><div class="row" id="pz"></div><p class="fine" id="pr">Your puzzle rating is ${store.pr}. Puzzles get harder as it goes up.</p><p><a href="#/middlegame">All themes</a></p>`);
 await puzzleOn({theme:theme==='mix'?null:theme,btn:$('#pz'),onDone:()=>{$('#pr').textContent=`Your puzzle rating is ${store.pr}. ${day().puzzles} solved or tried today.`}})}

// ---------- Calculation: frozen board
async function calcView(){
 main.innerHTML=table(`<h1>Calculation training</h1><p>The board stays frozen. Enter the full line from your head. Click the start and end squares, or type the move.</p><p id="say" class="say">Loading…</p><div class="scroll mv" id="ln" aria-live="polite"></div><form class="row" id="tf"><label>Your move <input id="tm" autocomplete="off" spellcheck="false" placeholder="Nf7+"></label><button>Enter move</button></form><div class="row" id="pz"></div>
 <label class="fine">Length <select id="len"><option value="long">3 of your moves</option><option value="veryLong">4 or more</option></select></label>`);
 const run=async()=>{const tok=calcView.t=(calcView.t||0)+1;const p=await pickPuzzle($('#len').value,Math.max(600,store.pr-100));if(tok!==calcView.t||!$('#b'))return;const [id,fen,mv,rating]=p,ms=mv.split(' ');const c=new Chess(fen);c.move(uci(ms[0]));const start=c.fen(),me=c.turn()==='w'?'white':'black';
  const b=new Board($('#b'),{fen:start,side:me});b.lock(true);b.cg.set({lastMove:[ms[0].slice(0,2),ms[0].slice(2,4)]});let i=1,sans=[],sel=null,bad=false,done=false;
  const need=Math.ceil((ms.length-1)/2);say(`<b>${me==='white'?'White':'Black'} to move.</b> Find ${need} moves.`);$('#ln').innerHTML='';$('#tm').disabled=false;$('#tm').value='';
  $('#pz').innerHTML='<button id="sol">Show solution</button>';
  const draw=()=>$('#ln').innerHTML=sanList(start,sans);
  const finish=ok=>{done=true;b.cg.set({events:{select:()=>{}}});$('#tm').disabled=true;const d=ratePuzzle(rating,ok,id);say(`${ok?'<b>You saw it all.</b>':'<b>Play it through and see where your picture broke.</b>'} Puzzle rated ${rating}. Puzzle rating ${store.pr} (${d>=0?'+':''}${d}).`,ok?'good':'');const r=new Chess(start);sans=ms.slice(1).map(u=>r.move(uci(u)).san);draw();
   $('#pz').innerHTML='<button class="go1" id="nx">Next position</button><button id="rp">Play it on the board</button>';$('#nx').onclick=run;$('#rp').onclick=()=>{b.load(start);let k=1;const s=()=>{if(tok!==calcView.t||k>=ms.length)return;b.play(ms[k++]);setTimeout(s,800)};setTimeout(s,400)}};
  const attempt=x=>{if(done)return;let m;try{m=c.move(x)}catch{return say('That move is not legal in the position in your head. Picture it again.','bad')}
   if(m.lan===ms[i]||c.isCheckmate()){sans.push(m.san);i++;if(i>=ms.length||c.isCheckmate()){if(!bad)store.calc++;return draw(),finish(!bad)};const r=c.move(uci(ms[i++]));sans.push(r.san);draw();say(`Correct. They answer <b>${esc(r.san)}</b>. Your next move?`,'good')}
   else{c.undo();if(bad){return finish(false)}bad=true;say(`${esc(m.san)} is not the line. One more try.`,'bad')}};
  b.cg.set({events:{select:k=>{if(done)return;if(!sel){sel=k;b.arrow([[k]])}else{const f=sel;sel=null;b.arrow();if(f===k)return;const opts=c.moves({verbose:true}).filter(m=>m.from===f&&m.to===k);if(!opts.length){const mine=c.get(k)?.color===c.turn();if(mine){sel=k;b.arrow([[k]]);return}}attempt({from:f,to:k,promotion:opts[0]?.promotion?'q':undefined})}}}});
  $('#tf').onsubmit=e=>{e.preventDefault();const v=$('#tm').value.trim();$('#tm').value='';if(v)attempt(v)};$('#sol').onclick=()=>finish(false)};
 $('#len').onchange=run;onLeave(()=>calcView.t++);await run()}
export const sanList=(fen,sans)=>{let n=+fen.split(' ')[5],w=fen.split(' ')[1]==='w';return sans.map((s,i)=>{const t=w?`<span class="no">${n}.</span>${esc(s)}`:i?esc(s):`<span class="no">${n}...</span>${esc(s)}`;if(!w)n++;w=!w;return `<span>${t}</span>`}).join(' ')};

// ---------- Board vision
function visionView(){let mode='find',score=0,n=0,ans,end;
 main.innerHTML=table(`<h1>Board vision</h1><p>Two minutes a day. When squares are automatic, calculation gets easier.</p><div class="row" role="group" aria-label="Drill"><button data-m="find">Find the square</button><button data-m="colour">Name the colour</button><button data-m="knight">Knight jumps</button></div><p id="say" class="say big"></p><div class="row" id="pz"></div><p id="sc" class="fine"></p>`);
 const b=new Board($('#b'),{});b.load('8/8/8/8/8/8/8/K6k w - - 0 1');b.cg.set({fen:'8/8/8/8/8/8/8/8',coordinates:false,viewOnly:false,movable:{color:undefined}});
 const rs=()=>'abcdefgh'[Math.random()*8|0]+(1+(Math.random()*8|0));const dark=s=>(s.charCodeAt(0)-97+ +s[1]-1)%2===0;
 const kn=s=>{const x=s.charCodeAt(0),y=+s[1];return [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].map(([a,c])=>[x+a,y+c]).filter(([a,c])=>a>96&&a<105&&c>0&&c<9).map(([a,c])=>String.fromCharCode(a)+c)};
 const res=ok=>{n++;if(ok)score++;$('#sc').textContent=`${score} of ${n} correct`;say((ok?'Yes. ':'No. ')+($('#say').dataset.a||''),ok?'good':'bad');clearTimeout(end);end=setTimeout(ask,ok?350:1300)};
 let left=[];const ask=()=>{if(!$('#say'))return;b.arrow();ans=rs();const s=$('#say');if(mode==='find'){say(`Click ${ans}`,'big');s.dataset.a='';$('#pz').innerHTML=''}
  if(mode==='colour'){say(`Is ${ans} light or dark?`,'big');s.dataset.a=`${ans} is ${dark(ans)?'dark':'light'}.`;$('#pz').innerHTML='<button id="L">Light</button><button id="D">Dark</button>';$('#L').onclick=()=>res(!dark(ans));$('#D').onclick=()=>res(dark(ans))}
  if(mode==='knight'){left=kn(ans);say(`A knight is on ${ans}. Click all ${left.length} squares it can reach.`,'big');s.dataset.a='';b.cg.set({fen:'8/8/8/8/8/8/8/8'});b.cg.setPieces(new Map([[ans,{role:'knight',color:'white'}]]));$('#pz').innerHTML=''}else b.cg.set({fen:'8/8/8/8/8/8/8/8'})};
 b.cg.set({events:{select:k=>{if(mode==='find'){b.arrow([[ans]]);res(k===ans)}if(mode==='knight'){if(k===ans)return;if(left.includes(k)){left=left.filter(x=>x!==k);b.arrow(kn(ans).filter(x=>!left.includes(x)).map(x=>[x]));if(!left.length)res(true)}else if(!kn(ans).includes(k)){b.arrow(kn(ans).map(x=>[x]));res(false)}}}}});
 const setM=m=>{mode=m;score=n=0;$('#sc').textContent='';clearTimeout(end);$$('[data-m]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===m));ask()};$$('[data-m]').forEach(x=>x.onclick=()=>setM(x.dataset.m));setM('find');onLeave(()=>clearTimeout(end))}

// ---------- Openings
const sc=o=>o.score?Math.max(...o.score.map(x=>x[1])).toFixed(1)+'%':'–';
function openingsView(){const due=dueLines();const learned=o=>o.lines.filter((_,i)=>(store.lines[lineKey(o.id,i)]?.box||0)>=2).length;
 const grp=[['white','','White'],['black','e4','Black against 1.e4'],['black','d4','Black against 1.d4'],['black','other','Black against the rest']];
 main.innerHTML=`<div class="page"><h1>Your two openings</h1><p class="lead">One for White, one for Black. These had the best results among big openings when strong players met. Learn them now and keep them all the way up.</p>${due.length?`<p><a class="go" href="#/openings/${due[0]}/drill">Drill ${due.length} due ${due.length===1?'line':'lines'}</a></p>`:''}
 <div class="two">${REP.map(o=>`<section><h2>${o.side==='white'?'White':'Black'}: ${o.name}</h2><div class="mini" data-o="${o.id}"></div><p>${o.sum}</p><p><a class="btn go1" href="#/openings/${o.id}">Study the ${o.name}</a> <span class="fine">${learned(o)} of ${o.lines.length} lines known</span></p></section>`).join('')}</div>
 <details><summary>Look up another opening your opponent plays</summary>${grp.map(([s,v,t])=>`<h3>${t}</h3><ul class="cols">${OPENINGS.filter(o=>o.side===s&&(o.vs||'')===v).map(o=>`<li><a href="#/openings/${o.id}">${o.name}</a><span>${o.lines.length} lines</span></li>`).join('')}</ul>`).join('')}</details>
 <p class="fine">Every line was checked with Stockfish. <a href="#/guide/openings">How these two were chosen</a>.</p></div>`;
 $$('.mini').forEach(e=>{const o=REP.find(x=>x.id===e.dataset.o);new Board(e,{fen:lineFen(o.side==='white'?'e4 e5 Nf3 Nc6 Bc4':'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'),side:o.side,view:true})})}
const lineFen=m=>{const c=new Chess();parseLine(m).forEach(x=>c.move(x.san));return c.fen()};
function courseView(o){const gs=[...new Set(o.lines.map(l=>l.g))];const st=i=>{const s=store.lines[lineKey(o.id,i)];return s?(s.box>=2?'known':'learning'):'new'};const nx=o.lines.findIndex((_,i)=>st(i)!=='known');
 main.innerHTML=`<div class="page"><p><a href="#/openings">Your two openings</a></p><h1>${o.full}</h1><p class="lead">${o.sum}</p><p>${o.why}</p>${nx>=0?`<p><a class="go" href="#/openings/${o.id}/${nx}">${st(nx)==='new'?'Learn':'Continue'}: ${o.lines[nx].name}</a></p>`:''}
 <div class="two"><section><h2>What you are trying to do</h2><ul>${o.plans.map(x=>`<li>${x}</li>`).join('')}</ul></section><section><h2>Watch out</h2><ul>${o.watch.map(x=>`<li>${x}</li>`).join('')}</ul></section></div>
 ${gs.map(g=>`<h2>${g}</h2><div class="lgrid">${o.lines.map((l,i)=>l.g!==g?'':`<div><a href="#/openings/${o.id}/${i}" aria-label="Learn ${l.name}"><div class="mini" data-m="${i}"></div></a><b>${l.name}</b><span class="fine">${st(i)}</span><span class="row"><a class="btn" href="#/openings/${o.id}/${i}">Learn</a><a class="btn" href="#/openings/${o.id}/${i}/drill">Drill</a></span></div>`).join('')}</div>`).join('')}</div>`;
 $$('.mini').forEach(e=>new Board(e,{fen:lineFen(o.lines[e.dataset.m].moves),side:o.side,view:true}))}
function openingView(id){const o=LIB.find(x=>x.id===id);if(!o)return notFound();if(o.main)return courseView(o);const c=new Chess();parseLine(o.lines[0].moves).forEach(m=>c.move(m.san));
 main.innerHTML=table(`<p><a href="#/openings">All openings</a></p><h1>${o.name}</h1><p>${o.sum}</p><h2>Lines</h2><ul class="lines2">${o.lines.map((l,i)=>{const s=store.lines[lineKey(id,i)];return `<li><b>${l.name}</b><span class="fine">${s?(s.box>=2?'known':'learning'):'new'}</span><span class="row"><a class="btn" href="#/openings/${id}/${i}">Learn</a><a class="btn" href="#/openings/${id}/${i}/drill">Drill</a></span></li>`}).join('')}</ul><h2>Plans</h2><ul>${o.plans.map(x=>`<li>${x}</li>`).join('')}</ul><h2>Watch out</h2><ul>${o.watch.map(x=>`<li>${x}</li>`).join('')}</ul>${o.score?`<p class="fine">Score: ${o.score.map(([b,s])=>`${s}% at ${b}`).join(', ')}.</p>`:`<p class="fine">${o.scoreNote||''}</p>`}`);
 new Board($('#b'),{fen:c.fen(),side:o.side}).lock(true)}
function lineView(id,i,drill){const o=LIB.find(x=>x.id===id),l=o?.lines[i];if(!l)return notFound();const ms=parseLine(l.moves),k=lineKey(id,i);const s0=new Chess(),fens=[s0.fen()];ms.forEach(m=>{const r=s0.move(m.san);m.san=r.san;m.lan=r.lan;fens.push(s0.fen())});
 main.innerHTML=table(`<p><a href="#/openings/${id}">${o.name}</a></p><h1>${l.name}</h1>${l.note?`<p class="tip">${l.note}</p>`:''}<p id="say" class="say"></p><div class="scroll mv" id="ml"></div><div class="row" id="ct"></div>`);
 const mine=p=>(p%2===0)===(o.side==='white');let at=0,wrong=0,tries=0;
 if(!drill){const b=new Board($('#b'),{side:o.side});b.lock(true);
  const show=n=>{at=Math.max(0,Math.min(ms.length,n));b.load(fens[at],at?[ms[at-1].lan.slice(0,2),ms[at-1].lan.slice(2,4)]:undefined);const m=ms[at-1];say(at?`<b>${Math.ceil(at/2)}${at%2?'.':'...'} ${esc(m.san)}</b> ${m.note||(mine(at-1)?'Part of the setup.':'Their reply.')}`:`${STEP()} ${o.side==='white'?'White':'Black'} is your side.`);$('#ml').innerHTML=moveList(ms.map(x=>x.san),at-1);bindMoves(show);if(at===ms.length)$('#dr').classList.add('go1')};
  $('#ct').innerHTML='<button id="bk">Back</button><button id="fw" class="go1">Next move</button><button id="dr">Drill it</button><button id="pl">Play on against Stockfish</button>';$('#bk').onclick=()=>show(at-1);$('#fw').onclick=()=>show(at+1);$('#dr').onclick=()=>go(`openings/${id}/${i}/drill`);$('#pl').onclick=()=>playFrom(fens[at||ms.length],o.side,l.name);keys(d=>show(at+d));return show(0)}
 const b=new Board($('#b'),{side:o.side,onMove:m=>{if(m.lan===ms[at].lan){at++;tries=0;b.arrow();say(`<b>${esc(m.san)}</b> ${ms[at-1].note||'Right.'}`,'good');list();b.lock(true);timer=setTimeout(reply,650)}else{if(!tries)wrong++;tries++;say(`${esc(m.san)} is not our move here.${ms[at].note&&tries>1?' Clue: '+ms[at].note:''}`,'bad');b.lock(true);timer=setTimeout(()=>{b.undo();b.lock(false);if(tries>1){const u=ms[at].lan;b.arrow([tries>2?[u.slice(0,2),u.slice(2,4)]:[u.slice(0,2)]])}},500)}}});let timer;onLeave(()=>clearTimeout(timer));
 const list=()=>$('#ml').innerHTML=moveList(ms.slice(0,at).map(x=>x.san),at-1);
 const reply=()=>{if(at>=ms.length)return done();if(!mine(at)){const m=b.play(ms[at].lan);at++;list();if(at>=ms.length)return done();b.lock(false);if(at===1)say(`They play <b>${esc(m.san)}</b>. Your move.`)}else b.lock(false)};
 const done=()=>{b.lock(true);const r=rateLine(k,wrong===0);say(wrong?`<b>Finished with ${wrong} ${wrong===1?'miss':'misses'}.</b> Do it again in a few minutes.`:`<b>Perfect.</b> You will see this line again ${r.box<=1?'tomorrow':`in ${[0,1,3,7,16,35][r.box]} days`}.`,wrong?'':'good');const nx=dueLines().find(x=>x!==k);$('#ct').innerHTML=`<button id="ag" class="${wrong?'go1':''}">Drill again</button><button id="pl">Play on against Stockfish</button>${nx?`<a class="btn" href="#/openings/${nx}/drill">Next due line</a>`:o.lines[+i+1]?`<a class="btn" href="#/openings/${id}/${+i+1}">Next line</a>`:''}`;$('#ag').onclick=()=>route();$('#pl').onclick=()=>playFrom(b.chess.fen(),o.side,l.name)};
 $('#ct').innerHTML=`<a class="btn" href="#/openings/${id}/${i}">Back to learning</a>`;say(o.side==='white'?'Play the line from memory. You start.':'Play the line from memory.');if(!mine(0)){b.lock(true);timer=setTimeout(reply,500)}}
export const bindMoves=f=>$$('#ml .m').forEach(x=>x.onclick=()=>f(+x.dataset.i+1));
export function keys(f){const h=e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowRight'){e.preventDefault();f(1)}if(e.key==='ArrowLeft'){e.preventDefault();f(-1)}};addEventListener('keydown',h);onLeave(()=>removeEventListener('keydown',h))}

// ---------- Middlegame hub
function middleView(){main.innerHTML=`<div class="page"><h1>Middlegame</h1><p class="lead">Tactics win most games until about 1800. Then plans and deep calculation matter more. Do a little of each.</p>
 <div class="doors"><a href="#/train/mix"><b>Mixed puzzles</b><span>${store.pn} done, rating ${store.pr}</span></a><a href="#/calc"><b>Calculation training</b><span>Frozen board, full line from your head</span></a><a href="#/train/sacrifice"><b>Brilliant moves</b><span>Puzzles where you give up material</span></a><a href="#/vision"><b>Board vision</b><span>Squares, colours and knight jumps</span></a></div>
 <h2>Tactics by pattern</h2><ul class="cols">${TACTICS.map(t=>`<li><a href="#/train/${t.theme}">${t.name}</a><span>${t.what}</span></li>`).join('')}</ul>
 <h2>Plans to play out</h2><p>Real middlegame positions. Read the plan, then win against Stockfish at your level.</p><ul class="cols">${STRATEGY.map(t=>`<li><a href="#/play/s/${t.id}">${t.name}</a><span>${t.text.split('. ')[0]}.</span></li>`).join('')}</ul>
 <p><a class="go" href="#/legends">Study legendary games</a></p></div>`}

// ---------- Master games
function masterView(id){const g=GAMES.find(x=>x.id===id);if(!g)return notFound();const ms=parseLine(g.moves);const c=new Chess();const fens=[c.fen()];ms.forEach(m=>{const r=c.move(m.san);m.san=r.san;m.lan=r.lan;fens.push(c.fen())});
 const mine=p=>(p%2===0)===(g.side==='white');const skip=10;let at=0,ok=0,tot=0,tries=0,timer,mode='guess';
 main.innerHTML=table(`<p><a href="#/legends/${id}">See the live analysis</a></p><h1>${g.title}</h1><p class="fine">${g.who}</p><p>${g.learn}</p><p id="say" class="say"></p><div class="scroll mv" id="ml"></div><div class="row" id="ct"><button id="sh">Show this move</button><button id="wt">Just watch the game</button></div>`);
 const b=new Board($('#b'),{side:g.side,onMove:(m,before)=>{if(m.lan===ms[at].lan){if(!tries)ok++;tot++;at++;tries=0;say(`<b>${esc(m.san)}</b> ${ms[at-1].note||'That is what was played.'}`,'good');list();b.lock(true);timer=setTimeout(reply,ms[at-1].note?1500:600)}else{tries++;b.lock(true);say(`${esc(m.san)} was not played. Checking it…`);const f=b.chess.fen();engine().go(before,{depth:13,key:'m'}).then(async x=>{if(!x)return;const y=await engine().go(f,{depth:12,key:'m'});if(!y||b.chess.fen()!==f)return;const loss=winp(x.cp)-winp(-y.cp);say(loss<4?`${esc(m.san)} is also a good move. Now find the one the master chose.`:`${esc(m.san)} is weaker. Look again.`,loss<4?'':'bad');b.undo();b.lock(false);if(tries>=2)b.arrow([[ms[at].lan.slice(0,2)]])}).catch(fail)}}});
 const list=()=>{$('#ml').innerHTML=moveList(ms.slice(0,at).map(x=>x.san),at-1);$('#ml').scrollTop=1e5};
 const reply=()=>{if(at>=ms.length)return done();if(mode==='guess'&&mine(at)&&at>=skip){b.arrow();b.lock(false);return}const m=ms[at++];b.play(m.lan);list();if(at<=skip)say('Opening moves…');else if(m.note)say(`<b>${esc(m.san)}</b> ${m.note}`);timer=setTimeout(reply,at<skip?350:m.note?1600:600)};
 const done=()=>{b.lock(true);const pc=tot?Math.round(100*ok/tot):0;if(tot){store.master[id]=Math.max(store.master[id]||0,pc);save()}say(`<b>${g.result}. ${over(b.chess)||'The other side resigned.'}</b>${tot?` You found ${ok} of ${tot} moves first time (${pc}%).`:''}`,'good');$('#ct').innerHTML='<button id="ag" class="go1">Play it again</button><a class="btn" href="#/legends/${id}">See the live analysis</a>';$('#ag').onclick=()=>route()};
 $('#sh').onclick=()=>{if(b.locked||at>=ms.length)return;engine().cancel('m');tot++;tries=0;b.arrow();const m=ms[at++];b.play(m.lan);b.lock(true);list();say(`<b>${esc(m.san)}</b> ${m.note}`);timer=setTimeout(reply,1500)};
 $('#wt').onclick=()=>{clearTimeout(timer);engine().cancel('m');b.load(fens[at=0]);b.lock(true);$('#ct').innerHTML='<button id="bk">Back</button><button id="fw" class="go1">Next move</button>';const show=n=>{at=Math.max(0,Math.min(ms.length,n));b.load(fens[at],at?[ms[at-1].lan.slice(0,2),ms[at-1].lan.slice(2,4)]:undefined);say(at?`<b>${esc(ms[at-1].san)}</b> ${ms[at-1].note}`:STEP());$('#ml').innerHTML=moveList(ms.map(x=>x.san),at-1);bindMoves(show)};$('#bk').onclick=()=>show(at-1);$('#fw').onclick=()=>show(at+1);keys(d=>show(at+d));show(0)};
 onLeave(()=>{clearTimeout(timer);engine().cancel('m')});b.lock(true);timer=setTimeout(reply,500)}

// ---------- Endgames
function endgamesView(){const gs=[...new Set(ENDGAMES.map(e=>e.g))];const nxt=ENDGAMES.slice().sort((a,b)=>a.lvl-b.lvl).find(e=>!store.eg[e.id]);
 main.innerHTML=`<div class="page"><h1>Endgames</h1><p class="lead">Play each one against full-strength Stockfish. If you can beat or hold Stockfish here, you can do it against anyone.</p>${nxt?`<p><a class="go" href="#/endgames/${nxt.id}">Start: ${nxt.t}</a></p>`:''}${gs.map(g=>`<h2>${g}</h2><ul class="cols">${ENDGAMES.filter(e=>e.g===g).map(e=>`<li class="${store.eg[e.id]?'ok':''}"><a href="#/endgames/${e.id}">${e.t}</a><span>${e.goal==='win'?'Win':'Draw'} as ${e.side==='white'?'White':'Black'}. Learn by ${e.lvl}.${store.eg[e.id]?` Done ${store.eg[e.id]} ${store.eg[e.id]===1?'time':'times'}.`:''}</span></li>`).join('')}</ul>`).join('')}
 <h2>Endgame puzzles</h2><ul class="cols">${['pawnEndgame','rookEndgame','queenEndgame','bishopEndgame','knightEndgame'].map(t=>`<li><a href="#/train/${t}">${themeName(t)}</a><span>From real games, at your level.</span></li>`).join('')}</ul></div>`}
function endgameView(id){const g=EG.find(x=>x.id===id);if(!g)return notFound();const trick=SAVES.includes(g);
 main.innerHTML=table(`<p>${trick?'<a href="#/tricks">All tricks</a>':'<a href="#/endgames">All endgames</a>'}</p><h1>${g.t}</h1><p>${g.idea}</p><ol>${g.steps.map(s=>`<li>${s}</li>`).join('')}</ol><p id="say" class="say"></p><div class="scroll mv" id="ml"></div><div class="row" id="ct"><button id="hint">Hint</button><button id="back">Take back</button><button id="ag">Start again</button></div>`);
 const me=g.side[0];let moves=0,dead=false,done=false,slip=0,helped=false;const b=new Board($('#b'),{fen:g.fen,side:g.side,onMove:after});
 const hadQ=/q/i.test(g.side==='white'?g.fen.split(' ')[0].replace(/[a-z]/g,''):g.fen.split(' ')[0].replace(/[A-Z]/g,''));
 const list=()=>{$('#ml').innerHTML=sanList(g.fen,b.chess.history());$('#ml').scrollTop=1e5};const ctl=()=>$$('#ct button').forEach(x=>x.disabled=false);
 say(`<b>${g.fen[g.fen.indexOf(' ')+1]===me?'Your move':'They move first'}.</b> Goal: ${g.goal==='win'?'win':'draw'}.`);
 const finish=(ok,t)=>{done=true;b.lock(true);if(ok&&!helped){if(trick)store.tricks['s/'+id]=1;else store.eg[id]=(store.eg[id]||0)+1}if(ok)bump(trick?'trick':'endgame');save();say(`<b>${ok?'Goal reached.':'Not this time.'}</b> ${t}${ok&&slip?` You needed ${slip} ${slip===1?'correction':'corrections'}. Try for a clean run.`:''}${ok&&helped?' You used hints, so this one does not count as done yet.':''}`,ok?'good':'bad')};
 const check=()=>{const o=over(b.chess);if(!o)return false;const mate=b.chess.isCheckmate();if(g.goal==='win')finish(mate&&b.chess.turn()!==me,o+'.');else finish(!mate||b.chess.turn()!==me,o+'.');return true};
 async function after(){list();b.arrow();if(b.chess.turn()!==me)moves++;if(check())return;b.lock(true);const f=b.chess.fen();try{const r=await engine().go(f,{depth:18,movetime:1500,key:'eg'});if(!r||dead||b.chess.fen()!==f)return;const mineCp=-r.cp;
   if(g.goal==='win'&&mineCp<100){slip++;say('That move lets the win slip. Take it back and look again.','bad');b.undo();moves--;list();b.lock(false);return}
   if(g.goal==='draw'&&mineCp<-300){slip++;say('That move loses. Take it back and look again.','bad');b.undo();moves--;list();b.lock(false);return}
   if(g.goal==='win'&&!hadQ&&b.chess.board().flat().some(p=>p&&p.type==='q'&&p.color===me)&&mineCp>700&&!b.chess.board().flat().some(p=>p&&p.type==='q'&&p.color!==me))return finish(true,'You have a safe queen. You know the rest.');
   if(trick&&g.goal==='win'&&moves>=4&&mineCp>600)return finish(true,'The trick worked. You are winning easily.');
   if(g.goal==='draw'&&moves>=20)return finish(true,'You held for 20 moves.');
   b.play(r.best);list();if(check())return;b.lock(false);if(moves<2||$('#say').classList.contains('bad'))say(`Good. Keep going.${g.goal==='draw'?` Hold for 20 moves.`:''}`,'good')}catch(e){fail(e)}}
 const first=async()=>{if(b.chess.turn()===me){b.lock(false);return}b.lock(true);try{const f=b.chess.fen();const r=await engine().go(f,{depth:16,movetime:1200,key:'eg'});if(!r||dead||b.chess.fen()!==f)return;b.play(r.best);list();b.lock(false);say('<b>Your move.</b> Hold the draw.')}catch(e){fail(e)}};
 $('#hint').onclick=async()=>{if(done||b.chess.turn()!==me||b.locked)return;helped=true;const f=b.chess.fen();const r=await engine().go(f,{depth:18,movetime:1500,key:'h'}).catch(fail);if(r?.best&&b.chess.fen()===f)b.arrow([[r.best.slice(0,2),r.best.slice(2,4)]])};
 $('#back').onclick=()=>{if(b.locked&&!done)return;engine().cancel('eg');const h=b.chess.history().length;const base=g.fen.split(' ')[1]===me?0:1;if(h<=base)return;b.undo();if(b.chess.turn()!==me)b.undo();moves=Math.max(0,moves-1);done=false;slip++;b.lock(false);b.arrow();list();say('Taken back.')};$('#ag').onclick=()=>route();
 onLeave(()=>{dead=true;engine().cancel('eg');engine().cancel('h')});first()}

// ---------- Play
let preset=null;export function playFrom(fen,side,name,plan){preset={fen,side,name,plan};if(location.hash==='#/play/pos')route();else go('play/pos')}
const CL={none:null,'10|5':[600,5],'15|10':[900,10],'5|3':[300,3],'30|20':[1800,20]};
function playView(kind,sid){let P=null;if(kind==='s'){const s=STRATEGY.find(x=>x.id===sid);if(!s)return notFound();P={fen:s.fen,side:s.side,name:s.name,plan:s.plan,text:s.text}}else if(kind==='pos'){P=preset;if(!P)return go('play')}
 const o=store.opts;main.innerHTML=table(`${P?'':seg(PLAYSEG,'play')}<h1>${P?P.name:'Play Stockfish'}</h1>${P?.text?`<p>${P.text}</p>`:''}${P?.plan?`<ul>${P.plan.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}
 <form id="set"><label>Strength <select id="lv">${LEVELS.map(([e,n])=>`<option value="${e}" ${e===o.level?'selected':''}>${e>=3190?n:`About ${e}: ${n}`}</option>`).join('')}</select></label>
 ${P?'':`<label>Your side <select id="sd">${['white','black','random'].map(x=>`<option ${x===o.side?'selected':''} value="${x}">${x[0].toUpperCase()+x.slice(1)}</option>`).join('')}</select></label>`}
 <label>Clock <select id="ck">${Object.keys(CL).map(x=>`<option ${x===(P?'none':o.clock)?'selected':''} value="${x}">${x==='none'?'No clock':x}</option>`).join('')}</select></label>
 <label class="ch"><input type="checkbox" id="wn" ${o.warn?'checked':''}> Warn me before a blunder</label><label class="ch"><input type="checkbox" id="br" ${o.bar?'checked':''}> Show the evaluation</label>
 <button class="go1">Start game</button><p class="fine">Strength below 1400 is an estimate. These are engine levels, not Chess.com ratings.</p></form><div id="game" hidden></div>`);
 let b=new Board($('#b'),{fen:P?.fen,side:P?.side||(o.side==='black'?'black':'white')});b.lock(true);
 $('#set').onsubmit=e=>{e.preventDefault();o.level=+$('#lv').value;if(!P)o.side=$('#sd').value;if(!P)o.clock=$('#ck').value;const ck=CL[$('#ck').value];o.warn=$('#wn').checked;o.bar=$('#br').checked;save();$('#set').hidden=true;
  const side=P?P.side:o.side==='random'?(Math.random()<.5?'white':'black'):o.side;start(side,ck)};
 function start(side,ck){const me=side[0],startFen=P?.fen||new Chess().fen();let dead=false,fin=false,lastEval=null,t={w:ck?.[0]*1000,b:ck?.[0]*1000},stamp=Date.now(),tick;b=new Board($('#b'),{fen:startFen,side,onMove:mine});
  const G=$('#game');G.hidden=false;G.innerHTML=`${ck?'<div class="clocks"><span id="c1"></span><span id="c2"></span></div>':''}<p id="say" class="say" aria-live="polite"></p>${o.bar?'<p id="ev" class="fine">Evaluation: 0.0</p>':''}<div class="scroll mv" id="ml"></div><div class="row" id="ct"><button id="hint">Hint</button><button id="tb">Take back</button><button id="fl">Flip board</button><button id="rs">Resign</button></div>`;
  const foe=me==='w'?'b':'w';const ft=x=>{x=Math.max(0,x);const s=Math.ceil(x/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
  const spend=()=>{const n=Date.now();if(ck&&!fin&&b.chess.history().length>1)t[b.chess.turn()]-=n-stamp;stamp=n};const clock=()=>{if(!ck||!$('#c1'))return;spend();$('#c1').textContent='You '+ft(t[me]);$('#c2').textContent='Stockfish '+ft(t[foe]);$('#c1').classList.toggle('on',b.chess.turn()===me);$('#c2').classList.toggle('on',b.chess.turn()===foe);if(!fin&&t[me]<=0)end('You ran out of time',-1);else if(!fin&&t[foe]<=0)end('Stockfish ran out of time',1)};if(ck){tick=setInterval(clock,250);clock()}
  const add=c=>{if(ck)t[c]+=ck[1]*1000};const list=()=>{$('#ml').innerHTML=sanList(startFen,b.chess.history());$('#ml').scrollTop=1e5};
  onLeave(()=>{dead=true;clearInterval(tick);['bot','w','ev','h'].forEach(k=>engine().cancel(k))});
  const showEv=async()=>{if(!o.bar||fin)return;const f=b.chess.fen(),r=await engine().go(f,{depth:13,key:'ev'}).catch(()=>null);if(!r||b.chess.fen()!==f||!$('#ev'))return;const s=f.split(' ')[1]==='w'?1:-1;$('#ev').textContent=`Evaluation: ${fmt(r.cp*s,r.mate==null?null:r.mate*s)} for White`};
  const ended=()=>{const x=over(b.chess);if(!x)return false;end(x,b.chess.isCheckmate()?(b.chess.turn()===me?-1:1):0);return true};
  async function mine(m,before){const f=b.chess.fen();list();if(o.warn&&!over(b.chess)&&mine.ok!==f){b.lock(true);const a=await engine().go(before,{depth:11,key:'w'}).catch(()=>null);const z=a&&await engine().go(f,{depth:11,key:'w'}).catch(()=>null);if(dead||fin||b.chess.fen()!==f)return;if(a&&z&&winp(a.cp)-winp(-z.cp)>=18){b.undo();list();b.lock(false);mine.ok=f;b.arrow([[z.best.slice(0,2),z.best.slice(2,4),'red']]);return say(`<b>Wait.</b> After ${esc(m.san)} they have ${esc(sanLine(f,[z.best],1))}. Look again. Play it twice to insist.`,'bad')}}
   spend();add(me);b.arrow();if(ended())return;bot()}
  async function bot(){b.lock(true);say('Stockfish is thinking…');const f=b.chess.fen();try{const [u]=await Promise.all([botMove(f,o.level),new Promise(r=>setTimeout(r,400))]);if(dead||fin||!u||b.chess.fen()!==f)return;spend();b.play(u);add(foe);list();if(ended())return;b.lock(false);say('<b>Your move.</b>');showEv()}catch(e){fail(e)}}
  function end(text,res){if(fin)return;fin=true;clearInterval(tick);b.lock(true);['bot','w','ev','h'].forEach(k=>engine().cancel(k));const n=b.chess.history().length;if(n>=10&&!P)bump('game');if(n){store.results.push({d:today(),l:o.level,r:res,p:P?.name});store.results=store.results.slice(-200);save()}
   sessionStorage.setItem('review',JSON.stringify({fen:startFen,moves:b.chess.history(),side,title:P?.name||`Game against Stockfish (${o.level})`,result:text}));say(`<b>${text}.</b> ${res>0?'You won.':res<0?'You lost. The review shows where.':'A draw.'}`,res>0?'good':'');$('#ct').innerHTML=`${n>1?'<a class="btn go1" href="#/review">Review this game</a>':''}<button id="ag">New game</button>`;$('#ag').onclick=()=>route()}
  $('#hint').onclick=async()=>{if(fin||b.chess.turn()!==me||b.locked)return;const f=b.chess.fen();const r=await engine().go(f,{depth:14,key:'h'}).catch(fail);if(r?.best&&b.chess.fen()===f){b.arrow([[r.best.slice(0,2),r.best.slice(2,4)]]);say(`Stockfish likes ${esc(sanLine(f,[r.best],1))}. Work out why.`)}};
  $('#tb').onclick=()=>{if(fin||b.locked)return;if(b.chess.history().length<2)return;b.undo();b.undo();b.arrow();list();say('Taken back. <b>Your move.</b>')};$('#fl').onclick=()=>b.flip();$('#rs').onclick=()=>end('You resigned',-1);
  if(b.chess.turn()===me){b.lock(false);say('<b>Your move.</b>')}else bot()}}

// ---------- Free analysis
function analyseView(){const pos=JSON.parse(sessionStorage.getItem('pos')||'null');main.innerHTML=table(`<h1>Explore</h1><p>Move both sides. Stockfish shows its best lines.</p><div id="lines" class="pvs"></div><div class="scroll mv" id="ml"></div><div class="row"><button id="bk">Back</button><button id="fl">Flip board</button><button id="pl">Play from here</button></div><form id="ff" class="row"><label>Position (FEN) <input id="fn"></label><button>Load position</button></form><p id="say" class="say"></p>`);
 let start=pos?.fen||new Chess().fen();const b=new Board($('#b'),{fen:start,side:pos?.side||'white',free:true,onMove:run});
 function run(){const f=b.chess.fen();$('#fn').value=f;$('#ml').innerHTML=sanList(start,b.chess.history());const x=over(b.chess);if(x){engine().cancel('an');b.arrow();$('#lines').textContent=x;return}engine().go(f,{depth:20,multipv:3,key:'an',onInfo:pv=>{if(b.chess.fen()!==f||!$('#lines'))return;const s=f.split(' ')[1]==='w'?1:-1;$('#lines').innerHTML=pv.filter(Boolean).map(p=>`<p><b>${fmt(p.cp*s,p.mate==null?null:p.mate*s)}</b> ${esc(sanLine(f,p.pv,7))}</p>`).join('')+`<p class="fine">Depth ${pv[0]?.depth}</p>`;if(pv[0])b.arrow([[pv[0].pv[0].slice(0,2),pv[0].pv[0].slice(2,4)]])}}).catch(fail)}
 $('#bk').onclick=()=>{b.undo();run()};$('#fl').onclick=()=>b.flip();$('#pl').onclick=()=>playFrom(b.chess.fen(),b.chess.turn()==='w'?'white':'black','Play from here');$('#ff').onsubmit=e=>{e.preventDefault();try{const f=$('#fn').value.trim();new Chess(f);start=f;b.load(f);say('');run()}catch{say('That is not a valid FEN position.','bad')}};onLeave(()=>engine().cancel('an'));run()}

// ---------- Guide
const html=c=>typeof c.h==='function'?c.h():c.h;
function guideView(id){const wide=matchMedia('(min-width:861px)').matches;const i=Math.max(0,GUIDE.findIndex(c=>c.id===id)),c=GUIDE[i];if(id&&GUIDE[i].id!==id)return notFound();
 main.innerHTML=`<div class="book"><details class="toc" ${wide?'open':''}><summary>Chapter ${i+1} of ${GUIDE.length}<span>${c.t}</span></summary><nav aria-label="Chapters"><ol>${GUIDE.map(x=>`<li class="${store.read[x.id]?'ok':''}"><a href="#/guide/${x.id}" ${x===c?'aria-current="page"':''}>${x.t}</a></li>`).join('')}</ol><p><a href="/Chess%20guide.pdf" target="_blank" rel="noopener">Open as PDF</a></p></nav></details><article><h1>${c.t}</h1>${html(c)}<div class="row end"><button id="rd">${store.read[c.id]?'Mark as not read':'Mark as read'}</button>${GUIDE[i+1]?`<a class="btn go1" href="#/guide/${GUIDE[i+1].id}">Next: ${GUIDE[i+1].t}</a>`:''}</div></article></div>`;
 mountLive(main);$('#rd').onclick=()=>{if(store.read[c.id])delete store.read[c.id];else store.read[c.id]=1;save();const y=scrollY;guideView(c.id);scrollTo(0,y)}}
function printView(){document.body.classList.add('print');main.innerHTML=`<article><h1 class="ttl">The complete chess guide</h1><p>From 717 to 3000: openings, middlegame, endgame and how to think. Made for Arudraa, December 2026.</p><ol>${GUIDE.map(c=>`<li>${c.t}</li>`).join('')}</ol>${GUIDE.map(c=>`<section><h1>${c.t}</h1>${html(c)}</section>`).join('')}</article>`;mountLive(main);$$('a[href^="#"]',main).forEach(a=>a.closest('p')&&a.closest('p').textContent.trim()===a.textContent.trim()?a.closest('p').remove():a.textContent==='Practise'?a.remove():a.replaceWith(a.textContent))}
const notFound=()=>{main.innerHTML='<div class="page"><h1>This page does not exist</h1><p><a href="#/">Go to Today</a></p></div>'};

// ---------- Router
export function route(){cleanup.forEach(f=>f());cleanup=[];clearBoards();const a=location.hash.replace(/^#\/?/,'').split('/');const [v,x,y,z]=a;
 shell(v,x);main.classList.remove('in');void main.offsetWidth;main.classList.add('in');
 const V={'':todayView,learn:()=>learnHub(main),practice:()=>practiceHub(main),guide:()=>guideView(x),print:printView,openings:()=>!x?openingsView():y===undefined?openingView(x):lineView(x,y,z==='drill'),middlegame:middleView,train:()=>trainView(x||'mix'),calc:calcView,vision:visionView,master:()=>masterView(x),endgames:()=>x?endgameView(x):endgamesView(),play:()=>playView(x,y),analyse:()=>analysisView(main),mygames:()=>myGamesView(main),tricks:()=>{if(!x)return tricksView(main);if(!(x==='t'?trapView(main,y,z):x==='m'&&mateView(main,y)))notFound()},legends:async()=>{if(!x)return legendsView(main);if(await legendView(main,x)===false)notFound()},mistakes:()=>x==='play'?mistakePlay(main):mistakesView(main),ready:()=>readyView(main),exam:()=>examView(main),review:()=>reviewView(main)};
 const same=route.last===location.hash;route.last=location.hash;try{const p=(Object.hasOwn(V,v)?V[v]:notFound)();p?.then?.(setTitle,fail)}catch(e){console.error(e);main.innerHTML=`<div class="page"><h1>This page hit an error</h1><p>${esc(e.message)}</p><p><a href="#/">Go to Today</a></p></div>`}
 setTitle();const h=$('h1',main)?.textContent;document.title=(h&&v?h+' · ':'')+'Chess trainer';if(!same){scrollTo(0,0)}}
addEventListener('hashchange',route);
$('.skip').onclick=e=>{e.preventDefault();main.focus()};
route();
if('serviceWorker' in navigator&&!/^(localhost|127\.0\.0\.1)$/.test(location.hostname))addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
