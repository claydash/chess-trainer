// Small boards inside the guide: step through a line, or solve it.
import {$,$$,Board,Chess,esc,sanLine} from './lib.js';
export function mountLive(root){
 $$('.dg',root).forEach(f=>{const el=f.firstElementChild,{fen,side,line,mode,at,arrows}=f.dataset;const print=document.body.classList.contains('print');
  if(!line){const b=new Board(el,{fen,side,view:true});if(arrows)b.arrow(arrows.split(' ').map(a=>[a.slice(0,2),a.slice(2,4)||undefined]));return}
  const c=new Chess(fen||undefined),ms=line.split(' ').map(s=>c.move(s));const start=ms[0].before;const fens=[start,...ms.map(m=>m.after)];
  if(print){const i=+at||0;const b=new Board(el,{fen:fens[i],side,view:true});if(i&&mode!=='try')b.cg.set({lastMove:[ms[i-1].from,ms[i-1].to]});return}
  const bar=document.createElement('div');bar.className='dgb';const t=document.createElement('p');t.className='dgt';t.setAttribute('aria-live','polite');f.append(bar,t);
  if(mode==='try'){let i=0;const b=new Board(el,{fen:start,side,onMove:m=>{if(m.lan===ms[i].lan||b.chess.isCheckmate()){i++;if(i>=ms.length||b.chess.isCheckmate())return done(true);t.textContent='Right. Keep going.';t.className='dgt good';b.lock(true);setTimeout(()=>{if(!el.isConnected)return;b.play(ms[i++].lan);if(i>=ms.length)return done(true);b.lock(false)},400)}else{t.textContent=`${m.san} is not it. Try again.`;t.className='dgt bad';b.lock(true);setTimeout(()=>{if(!el.isConnected)return;b.undo();b.lock(false)},550)}}});
   const done=ok=>{b.lock(true);t.className='dgt '+(ok?'good':'');t.textContent=(ok?'Solved. ':'')+sanLine(start,ms.map(x=>x.lan),12);bar.innerHTML='<button>Try again</button>';bar.firstChild.onclick=reset};
   const reset=()=>{i=0;b.load(start);b.lock(false);t.textContent='';bar.innerHTML='<button>Show answer</button>';bar.firstChild.onclick=()=>{b.load(fens.at(-1),[ms.at(-1).from,ms.at(-1).to]);done(false)}};reset();return}
  let i=+at||0;const b=new Board(el,{fen:fens[i],side,view:true});bar.innerHTML='<button aria-label="Back">Back</button><button>Next move</button>';const [bk,fw]=bar.children;
  const show=()=>{const m=ms[i-1];b.load(fens[i],m?[m.from,m.to]:undefined);bk.disabled=!i;fw.disabled=i===ms.length;t.textContent=m?sanLine(fens[i-1],[m.lan],1):'Start'};bk.onclick=()=>{i--;show()};fw.onclick=()=>{i++;show()};show()})}
