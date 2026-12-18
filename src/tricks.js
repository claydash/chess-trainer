import {$,$$,esc,store,save,bump,engine,Board,Chess,parseLine,moveList,winp} from './lib.js';
import {onLeave,keys,go,route,table,say,fail,bindMoves,sanList,themeName} from './main.js';
import {TRAPS,MATES,SAVES} from './data/tricks.js';import {TACTICS} from './data/middlegame.js';
const known=k=>store.tricks[k]?'ok':'';const win=k=>{store.tricks[k]=(store.tricks[k]||0)+1;bump('trick');save()};
const ALL=()=>[...TRAPS.map(t=>'t/'+t.id),...MATES.map(m=>'m/'+m[0]),...SAVES.map(s=>'s/'+s.id)];
export const trickCount=()=>[ALL().filter(k=>store.tricks[k]).length,ALL().length];
export const nextTrick=()=>ALL().find(k=>!store.tricks[k])||'t/legal';
const THEMES=['smotheredMate','backRankMate','sacrifice','attraction','deflection','doubleCheck','discoveredAttack','trappedPiece','intermezzo','quietMove','xRayAttack','mateIn3'];
export function tricksView(main){const [n,t]=trickCount();
 const trapFen=x=>{const c=new Chess();parseLine(x.moves).slice(0,x.find).forEach(m=>c.move(m.san));return c.fen()};
 const card=(k,h,t,d,fen,side)=>`<div class="${known(k)}"><a href="#/${h}" aria-label="${t}"><div class="mini" data-f="${fen}" data-s="${side}"></div></a><a class="nm" href="#/${h}">${t}</a><span class="fine">${d}</span></div>`;
 const li=x=>card('t/'+x.id,'tricks/t/'+x.id,x.name,x.op,trapFen(x),x.side);
 main.innerHTML=`<div class="page"><h1>Tricks</h1><p class="lead">Each board shows the moment the trick works. Open it, watch it once, then play it yourself. Strong players avoid these traps, so learn the escape too.</p><p><a class="go" href="#/tricks/${nextTrick()}">${n?'Next new trick':'Start with the first trick'}</a> <span class="fine">${n} of ${t} learned</span></p>
 <h2>Opening traps you can set as White</h2><div class="lgrid">${TRAPS.filter(x=>x.side==='white').map(li).join('')}</div>
 <h2>Opening traps Black can set</h2><div class="lgrid">${TRAPS.filter(x=>x.side==='black').map(li).join('')}</div>
 <h2>Checkmates with a name</h2><div class="lgrid">${MATES.map(m=>card('m/'+m[0],'tricks/m/'+m[0],m[1],m[3],m[2],m[2].includes(' w ')?'white':'black')).join('')}</div>
 <h2>Tricks that save or turn a game</h2><div class="lgrid">${SAVES.map(x=>card('s/'+x.id,'endgames/'+x.id,x.t,x.idea,x.fen,x.side)).join('')}</div>
 <h2>Puzzles with these tricks</h2><p>From real games, at your level.</p><ul class="cols">${THEMES.map(k=>`<li><a href="#/train/${k}">${themeName(k)}</a><span>${TACTICS.find(x=>x.theme===k)?.what||''}</span></li>`).join('')}</ul></div>`;$$('.mini').forEach(e=>new Board(e,{fen:e.dataset.f,side:e.dataset.s,view:true}))}
const after=k=>{const a=ALL(),i=a.indexOf(k),n=a[(i+1)%a.length];return n.startsWith('s/')?`#/endgames/${n.slice(2)}`:`#/tricks/${n}`};
export function trapView(main,id,mode){const t=TRAPS.find(x=>x.id===id);if(!t)return false;const ms=parseLine(t.moves),c=new Chess(),fens=[c.fen()];ms.forEach(m=>{const r=c.move(m.san);m.san=r.san;m.lan=r.lan;fens.push(c.fen())});
 const me=t.side==='white'?'White':'Black',foe=t.side==='white'?'Black':'White';
 main.innerHTML=table(`<p><a href="#/tricks">All tricks</a></p><h1>${t.name}</h1><p class="fine">${t.op}. ${me} sets the trap.</p><p id="say" class="say" aria-live="polite"></p><div class="scroll mv" id="ml"></div><div class="row" id="ct"></div><h2>How ${foe} avoids it</h2><p>${t.avoid}</p>`);
 if(mode==='try'){let at=t.find,tries=0,bad=0,timer;const mine=p=>(p%2===0)===(t.side==='white');onLeave(()=>clearTimeout(timer));
  const list=()=>$('#ml').innerHTML=moveList(ms.slice(0,at).map(x=>x.san),at-1);
  const b=new Board($('#b'),{fen:fens[at],side:t.side,onMove:(m,before)=>{if(m.lan===ms[at].lan||b.chess.isCheckmate()){at++;tries=0;b.arrow();say(`<b>${esc(m.san)}</b> ${ms[at-1].note||'Right.'}`,'good');list();b.lock(true);if(at>=ms.length||b.chess.isCheckmate())return done();timer=setTimeout(()=>{b.play(ms[at].lan);at++;list();if(at>=ms.length)return done();b.lock(false)},700)}
   else{b.lock(true);say('Checking…');const f=b.chess.fen();const back=()=>{b.undo();b.lock(false);if(tries>1){const u=ms[at].lan;b.arrow([tries>2?[u.slice(0,2),u.slice(2,4)]:[u.slice(0,2)]])}};Promise.all([engine().go(before,{depth:12}),engine().go(f,{depth:12})]).then(([x,y])=>{if(!$('#say')||b.chess.fen()!==f)return;tries++;if(winp(x.cp)-winp(-y.cp)<4){say(`${esc(m.san)} is also strong. Now find the trick itself.`);return back()}bad++;say(`${esc(m.san)} lets them off. Try again.`,'bad');timer=setTimeout(back,550)}).catch(fail)}}});
  b.cg.set({lastMove:[ms[at-1].lan.slice(0,2),ms[at-1].lan.slice(2,4)]});list();say(`${foe} just played <b>${esc(ms[at-1].san)}</b>. Punish it.`);
  const done=()=>{b.lock(true);if(!bad)win('t/'+id);say(`<b>${b.chess.isCheckmate()?'Checkmate.':'The trap worked.'}</b> ${bad?'Do it once more without a miss to mark it as learned.':'Learned.'}`,bad?'':'good');$('#ct').innerHTML=`<button id="ag" class="${bad?'go1':''}">Try again</button><a class="btn ${bad?'':'go1'}" href="${after('t/'+id)}">Next trick</a>`;$('#ag').onclick=()=>route()};
  $('#ct').innerHTML=`<a class="btn" href="#/tricks/t/${id}">Watch it again</a>`;return true}
 let at=0;const b=new Board($('#b'),{side:t.side});b.lock(true);const show=n=>{at=Math.max(0,Math.min(ms.length,n));const m=ms[at-1];b.load(fens[at],m?[m.lan.slice(0,2),m.lan.slice(2,4)]:undefined);say(m?`<b>${esc(m.san)}</b> ${m.note}${at===t.find?' <b>This is the mistake.</b>':''}`:'Step through with the arrow keys, then try it.');$('#ml').innerHTML=moveList(ms.map(x=>x.san),at-1);bindMoves(show);$('#ty').classList.toggle('go1',at===ms.length);$('#fw').classList.toggle('go1',at<ms.length)};
 $('#ct').innerHTML='<button id="bk">Back</button><button id="fw" class="go1">Next move</button><button id="ty">Try it yourself</button>';$('#bk').onclick=()=>show(at-1);$('#fw').onclick=()=>show(at+1);$('#ty').onclick=()=>go(`tricks/t/${id}/try`);keys(d=>show(at+d));show(0);return true}
export function mateView(main,id){const t=MATES.find(x=>x[0]===id);if(!t)return false;const fen=t[2],side=fen.split(' ')[1]==='w'?'white':'black';let left=null,bad=0,dead=false;
 main.innerHTML=table(`<p><a href="#/tricks">All tricks</a></p><h1>${t[1]}</h1><p>${t[3]}</p><p id="say" class="say" aria-live="polite"></p><div class="scroll mv" id="ml"></div><div class="row" id="ct"><button id="hint">Hint</button></div>`);
 const b=new Board($('#b'),{fen,side,onMove:after1});b.lock(true);const list=()=>$('#ml').innerHTML=sanList(fen,b.chess.history());onLeave(()=>{dead=true;engine().cancel('mt')});
 const E=f=>engine().go(f,{depth:14,key:'mt'});
 const ask=()=>{b.lock(false);say(`<b>${side==='white'?'White':'Black'} to move.</b> Mate in ${left}.`)};
 async function after1(m){list();b.arrow();b.lock(true);if(b.chess.isCheckmate()){if(!bad)win('m/'+id);say(`<b>Checkmate.</b> ${bad?'Do it once more without a miss to mark it as learned.':'Learned.'}`,bad?'':'good');$('#ct').innerHTML=`<button id="ag" class="${bad?'go1':''}">Try again</button><a class="btn ${bad?'':'go1'}" href="${after('m/'+id)}">Next trick</a>`;$('#ag').onclick=()=>route();return}
  try{const r=b.chess.isGameOver()?{mate:null}:await E(b.chess.fen());if(dead||!r)return;if(r.mate==null||r.mate>=0||-r.mate>left-1){bad++;say(`${esc(m.san)} is too slow or lets the king out.`,'bad');setTimeout(()=>{if(dead)return;b.undo();list();b.lock(false)},700);return}
   b.play(r.best);left--;list();b.lock(false);say(`Good. Now mate in ${left}.`,'good')}catch(e){fail(e)}}
 $('#hint').onclick=async()=>{if(b.locked)return;bad++;const r=await E(b.chess.fen()).catch(fail);if(r?.best&&!dead)b.arrow([[r.best.slice(0,2),r.best.slice(2,4)]])};
 E(fen).then(r=>{if(!r||dead)return;left=Math.max(1,r.mate||1);ask()}).catch(fail);return true}
