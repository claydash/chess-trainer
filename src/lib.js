import {Chess} from 'chess.js';import {Chessground} from 'chessground';
export {Chess};
export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
// ---- progress
const DEF={user:'arudraa',rating:717,pr:1100,pn:0,ps:0,seen:[],lines:{},eg:{},read:{},master:{},days:{},results:[],tricks:{},mist:[],scan:[],calc:0,exam:0,opts:{level:800,side:'white',clock:'10|5',warn:true,bar:false}};
let S;try{S={...structuredClone(DEF),...JSON.parse(localStorage.getItem('chess-trainer')||'{}')};S.opts={...DEF.opts,...S.opts}}catch{S=structuredClone(DEF)}
export const store=S;
export const save=()=>{try{localStorage.setItem('chess-trainer',JSON.stringify(S))}catch{}};
export const replaceStore=o=>{for(const k in DEF)S[k]=o[k]??structuredClone(DEF[k]);save()};
export const day=()=>S.days[today()]??={puzzles:0,game:0,review:0,line:0,endgame:0,trick:0,mist:0};
export const bump=k=>{const d=day();d[k]=(d[k]||0)+1;save()};
export const streak=()=>{let n=0,d=new Date();const f=x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;const did=x=>{const v=S.days[f(x)];return v&&Object.values(v).some(Boolean)};if(!did(d))d.setDate(d.getDate()-1);while(did(d)){n++;d.setDate(d.getDate()-1)}return n};
// ---- Stockfish. One search at a time; a newer request stops the older one only if they share a key.
class Engine{
 constructor(){this.q=[];this.cur=null;this.err=null;this.boot()}
 boot(){this.w=new Worker('/sf/stockfish-19-lite-single.js');this.w.onmessage=e=>this.line(String(e.data));
  this.w.onerror=e=>{this.err='Stockfish could not start. Reload the page.';this.cur?.rej(new Error(this.err));this.cur=null;this.q.forEach(j=>j.rej(new Error(this.err)));this.q=[]};
  this.send('uci');this.send('setoption name Hash value 64')}
 send(s){this.w.postMessage(s)}
 go(fen,o={}){if(this.err)return Promise.reject(new Error(this.err));return new Promise((res,rej)=>{const j={fen,o,res,rej,pv:[]};
  if(o.key){this.q=this.q.filter(x=>{if(x.o.key===o.key){x.res(null);return false}return true});if(this.cur?.o.key===o.key){this.cur.dead=true;this.send('stop')}}
  this.q.push(j);this.next()})}
 cancel(key){this.q=this.q.filter(x=>{if(x.o.key===key){x.res(null);return false}return true});if(this.cur?.o.key===key){this.cur.dead=true;this.send('stop')}}
 next(){if(this.cur||!this.q.length)return;const j=this.cur=this.q.shift(),o=j.o;
  this.send('setoption name UCI_LimitStrength value '+(o.elo?'true':'false'));if(o.elo)this.send('setoption name UCI_Elo value '+o.elo);
  this.send('setoption name MultiPV value '+(o.multipv||1));this.send('position fen '+j.fen);
  this.send('go'+(o.depth?' depth '+o.depth:'')+(o.movetime?' movetime '+o.movetime:''))}
 line(l){const j=this.cur;if(!j)return;
  if(l.startsWith('info')&&l.includes(' pv ')&&!/(upper|lower)bound/.test(l)){const m=l.match(/ depth (\d+).*? score (cp|mate) (-?\d+)/),k=+(l.match(/ multipv (\d+)/)?.[1]||1);if(!m)return;
   const v=m[2]==='cp'?+m[3]:(+m[3]>0?10000-+m[3]:-10000-+m[3]);j.pv[k-1]={cp:v,mate:m[2]==='mate'?+m[3]:null,depth:+m[1],pv:l.split(' pv ')[1].trim().split(' ')};if(!j.dead)j.o.onInfo?.(j.pv)}
  else if(l.startsWith('bestmove')){this.cur=null;const b=l.split(' ')[1];j.res(j.dead?null:{best:b==='(none)'?null:b,cp:j.pv[0]?.cp??0,mate:j.pv[0]?.mate??null,pvs:j.pv.filter(Boolean)});this.next()}}
}
let eng;export const engine=()=>eng??=new Engine();
export const LEVELS=[[400,'New player'],[600,'Beginner'],[800,'Your level'],[1000,'First target'],[1200,'Club beginner'],[1400,'Club player'],[1600,'Strong club'],[1800,'Very strong club'],[2000,'Expert'],[2300,'Master'],[2600,'Grandmaster'],[3190,'Full strength']];
const WEAK={400:[260,.28],600:[190,.18],800:[130,.11],1000:[85,.06],1200:[55,.03]};
export async function botMove(fen,level,key='bot'){
 if(WEAK[level]){const [T,p]=WEAK[level];const c=new Chess(fen),all=c.moves({verbose:true});
  if(Math.random()<p){const m=all[Math.floor(Math.random()*all.length)];return m.lan}
  const r=await engine().go(fen,{depth:6,multipv:8,key});if(!r)return null;const ps=r.pvs.map(x=>Math.max(-1500,Math.min(1500,x.cp)));const w=ps.map(x=>Math.exp((x-ps[0])/T));let t=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<w.length;i++){t-=w[i];if(t<=0)return r.pvs[i].pv[0]}return r.best}
 const r=await engine().go(fen,level>=3190?{movetime:900,key}:{elo:level,movetime:500,key});return r?.best??null}
export const uci=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
export const sanLine=(fen,pv,n=8)=>{const c=new Chess(fen);const out=[];let no=+fen.split(' ')[5]||1;for(const u of pv.slice(0,n)){const w=c.turn()==='w';try{const s=c.move(uci(u)).san;out.push(w?`${no}.${s}`:out.length?s:`${no}...${s}`);if(!w)no++}catch{break}}return out.join(' ')};
export const fmt=(cp,mate)=>mate!=null?(mate===0?'mate':(mate>0?'#':'#-')+Math.abs(mate)):(cp>0?'+':'')+(cp/100).toFixed(1);
export const winp=cp=>50+50*(2/(1+Math.exp(-0.00368208*Math.max(-1500,Math.min(1500,cp))))-1);
// ---- board
const boards=new Set();export const clearBoards=()=>{boards.forEach(b=>b.cg.destroy());boards.clear()};
export class Board{
 constructor(el,{fen,side='white',onMove,free,view}={}){this.el=el;el.classList.add('board');el.innerHTML='<div class="cgw"></div>';this.onMove=onMove;this.chess=new Chess(fen);this.side=side;this.free=free;this.locked=!!view;
  this.cg=Chessground(el.firstChild,{fen:this.chess.fen(),orientation:side,viewOnly:!!view,coordinates:!view,animation:{duration:matchMedia('(prefers-reduced-motion:reduce)').matches?0:180},highlight:{lastMove:true,check:true},movable:{free:false,color:undefined,showDests:true,events:{after:(f,t)=>this.tried(f,t)}},drawable:{enabled:!view,visible:true},premovable:{enabled:false}});boards.add(this);this.sync()}
 dests(){const m=new Map();for(const x of this.chess.moves({verbose:true})){m.has(x.from)||m.set(x.from,[]);m.get(x.from).push(x.to)}return m}
 sync(last){const turn=this.chess.turn()==='w'?'white':'black';const can=!this.locked&&(this.free||turn===this.side);const h=this.chess.history({verbose:true}).at(-1);
  this.cg.set({fen:this.chess.fen(),turnColor:turn,check:this.chess.inCheck()?turn:false,lastMove:last||(h?[h.from,h.to]:undefined),movable:{color:can?turn:undefined,dests:can?this.dests():new Map()}})}
 async tried(from,to){const pr=this.chess.moves({verbose:true}).some(m=>m.from===from&&m.to===to&&m.promotion);let promotion;if(pr){promotion=await this.ask();if(!promotion)return this.sync()}
  const before=this.chess.fen();let m;try{m=this.chess.move({from,to,promotion})}catch{return this.sync()}this.sync();this.onMove?.(m,before)}
 ask(){return new Promise(r=>{const c=this.chess.turn()==='w'?'white':'black';const d=document.createElement('div');d.className='promo cg-wrap';d.setAttribute('role','dialog');d.setAttribute('aria-label','Choose a piece');d.innerHTML=[['q','queen'],['r','rook'],['b','bishop'],['n','knight']].map(([k,n])=>`<button data-k="${k}" aria-label="${n}"><piece class="${n} ${c}"></piece></button>`).join('');const end=v=>{d.remove();r(v)};d.onclick=e=>{const b=e.target.closest('button');if(b)end(b.dataset.k)};d.onkeydown=e=>{if(e.key==='Escape')end(null)};this.el.append(d);d.firstChild.focus()})}
 play(u){let m;try{m=this.chess.move(typeof u==='string'&&/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u)?uci(u):u)}catch{return null}this.sync();return m}
 undo(){const m=this.chess.undo();this.sync();return m}
 load(fen,last){this.chess=new Chess(fen);this.sync(last)}
 lock(v){this.locked=v;this.sync()}
 flip(){this.cg.toggleOrientation()}
 orient(s){this.side=s;this.cg.set({orientation:s});this.sync()}
 arrow(list=[]){this.cg.setAutoShapes(list.map(([o,d,b='green'])=>({orig:o,dest:d,brush:b})))}
}
export const parseLine=s=>{const out=[];s.replace(/\{([^}]*)\}|(\S+)/g,(_,n,m)=>{if(n!=null){if(out.length)out.at(-1).note=n}else out.push({san:m,note:''})});return out};
export const moveList=(sans,cur,cls=[],start=0)=>{let h='';for(let i=0;i<sans.length;i++){const p=i+start;if(p%2===0)h+=`<span class="no">${p/2+1}.</span>`;else if(i===0)h+=`<span class="no">${(p-1)/2+1}...</span>`;h+=`<button class="m ${i===cur?'on':''} ${cls[i]||''}" data-i="${i}">${esc(sans[i])}</button>`}return h};
export const over=c=>c.isCheckmate()?(c.turn()==='w'?'Black':'White')+' wins by checkmate':c.isStalemate()?'Draw by stalemate':c.isInsufficientMaterial()?'Draw: not enough pieces to mate':c.isThreefoldRepetition()?'Draw by repetition':c.isDrawByFiftyMoves()?'Draw by the 50-move rule':null;
// ---- puzzles
let PZ,PF,QK;export const puzzles=()=>PF??=fetch('/puzzles.json').then(r=>{if(!r.ok)throw Error('puzzles');return r.json()}).then(x=>PZ=x).catch(e=>{PF=null;throw e});
const quick=()=>QK??=fetch('/pz-quick.json').then(r=>{if(!r.ok)throw Error('quick');return r.json()}).catch(()=>{QK=null;return puzzles()});
export async function pickPuzzle(theme,target=S.pr,filter){const all=PZ||(theme||filter?await puzzles():await quick());if(!PZ)(self.requestIdleCallback||setTimeout)(()=>puzzles().catch(()=>{}));let pool=all.filter(p=>(!theme||p[4].split(' ').includes(theme))&&(!filter||filter(p)));const seen=new Set(S.seen);let f=pool.filter(p=>!seen.has(p[0]));if(f.length<5)f=pool;for(const w of [80,160,300,600,3000]){const c=f.filter(p=>Math.abs(p[3]-target)<=w);if(c.length>=4||w===3000&&c.length)return c[Math.floor(Math.random()*c.length)]}return null}
export function ratePuzzle(r,ok,id){const e=1/(1+10**((r-S.pr)/400));const k=S.pn<30?40:20;const d=Math.round(k*((ok?1:0)-e));S.pr=Math.max(400,S.pr+d);S.pn++;if(ok)S.ps++;S.seen.push(id);if(S.seen.length>4000)S.seen.shift();bump('puzzles');return d}
// ---- spaced repetition for opening lines
const GAP=[0,1,3,7,16,35];export const lineKey=(o,i)=>`${o}/${i}`;
export function rateLine(k,ok){const l=S.lines[k]??={box:0,due:0,n:0};l.n++;l.box=ok?Math.min(5,l.box+1):Math.max(0,l.box-1);l.due=Date.now()+(ok?GAP[l.box]*864e5-36e5*4:6e5);bump('line');return l}
// ---- sacrifice test (static exchange on every capture)
const V={p:1,n:3,b:3,r:5,q:9,k:100};
function see(c,sq){let best=0;const caps=c.moves({verbose:true}).filter(m=>m.to===sq&&m.captured).sort((a,b)=>V[a.piece]-V[b.piece]);if(!caps.length)return 0;const m=caps[0];c.move(m);best=Math.max(0,V[m.captured]-see(c,sq));c.undo();return best}
export function isSacrifice(fenAfter,captured){const c=new Chess(fenAfter);let worst=0;const sqs=new Set(c.moves({verbose:true}).filter(m=>m.captured&&m.captured!=='p').map(m=>m.to));for(const s of sqs)worst=Math.max(worst,see(c,s));return worst-(captured?V[captured]:0)>=2}
