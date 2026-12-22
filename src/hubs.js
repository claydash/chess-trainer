// Section hubs and the app shell (top bar, tab bar, back button).
import {$,$$,esc,store,lineKey,day} from './lib.js';
import {GUIDE} from './data/guide.js';import {REP} from './data/repertoire.js';import {GAMES} from './data/games.js';import {ENDGAMES} from './data/endgames.js';
import {trickCount,nextTrick} from './tricks.js';import {dueMist} from './mistakes.js';import {gates,repKnown} from './ready.js';

const I={
 today:'<path d="M4 9h16M8 3v4M16 3v4"/><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="m9 14 2 2 4-4"/>',
 learn:'<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5Z"/><path d="M12 6.5V19"/>',
 practice:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
 play:'<path d="M9 20h6M8.5 17h7l-1-4.5c1.4-.8 2-2 2-3.3a4.5 4.5 0 0 0-9 0c0 1.3.6 2.5 2 3.3Z"/><path d="M7 20h10"/>',
 progress:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
export const TABS=[['','today','Today'],['learn','learn','Learn'],['practice','practice','Practice'],['play','play','Play'],['ready','progress','Progress']];
const SECTION={'':'',learn:'learn',guide:'learn',print:'learn',openings:'learn',tricks:'learn',legends:'learn',master:'learn',practice:'practice',middlegame:'practice',train:'practice',calc:'practice',vision:'practice',endgames:'practice',mistakes:'practice',exam:'practice',play:'play',analyse:'play',review:'play',ready:'ready',mygames:'ready'};
const HUB=new Set(['','learn','practice','play','analyse','ready','mygames']);
export const section=v=>SECTION[v]??'';
export const isHub=(v,x)=>HUB.has(v)&&!x;

let depth=0;addEventListener('hashchange',()=>{depth++});
export function shell(v,x){
 const s=section(v);
 $('#nav').innerHTML=TABS.map(([h,,t])=>`<a href="#/${h}" ${h===s?'aria-current="page"':''}>${t}</a>`).join('');
 $('#tabs').innerHTML=TABS.map(([h,k,t])=>`<a href="#/${h}" ${h===s?'aria-current="page"':''}>${icon(k)}<span>${t}</span></a>`).join('');
 const hub=isHub(v,x);document.body.classList.toggle('sub',!hub);
 $('#back').onclick=()=>{if(depth>0){depth-=2;history.back()}else location.hash='#/'+s};
}
export function setTitle(){const h=$('#main h1');const t=h?.textContent||'Chess trainer';$('#ttl').textContent=t;
 const big=h&&!h.closest('.table');document.body.classList.toggle('bigt',!!big);
 if(big&&'IntersectionObserver' in window){const o=new IntersectionObserver(([e])=>document.body.classList.toggle('scrolled',!e.isIntersecting),{rootMargin:'-56px 0px 0px 0px'});o.observe(h);setTitle.o?.disconnect();setTitle.o=o}else{setTitle.o?.disconnect();document.body.classList.remove('scrolled')}}

const row=(h,t,d,m='',pc=null)=>`<a class="hrow" href="#/${h}"><span class="hx"><b>${t}</b><span>${d}</span>${pc!=null?`<span class="bar"><i style="width:${Math.max(0,Math.min(100,pc))}%"></i></span>`:''}</span><span class="hm">${m}</span></a>`;
const pc=(a,b)=>b?a/b*100:0;

export function learnHub(main){
 const read=GUIDE.filter(c=>store.read[c.id]).length,nextCh=GUIDE.find(c=>!store.read[c.id]);const [rk,rn,rx]=repKnown();const [tk,tn]=trickCount();const seen=GAMES.filter(g=>store.master[g.id]).length;
 const next=rx?[`openings/${rx}`,'Next opening line',(()=>{const [o,i]=rx.split('/');return REP.find(x=>x.id===o).lines[i].name})()]:nextCh?[`guide/${nextCh.id}`,'Next chapter',nextCh.t]:['tricks/'+nextTrick(),'Next trick','Keep your tricks sharp'];
 main.innerHTML=`<div class="page hub"><h1>Learn</h1><a class="next" href="#/${next[0]}"><span>${next[1]}</span><b>${esc(next[2])}</b></a>
 <div class="hlist">${row('openings','Your two openings','The Italian as White, the Najdorf as Black',`${rk}/${rn}`,pc(rk,rn))}${row('guide','The guide',`${GUIDE.length} chapters with live boards`,`${read}/${GUIDE.length}`,pc(read,GUIDE.length))}${row('tricks','Tricks','Traps, named mates and saving tricks',`${tk}/${tn}`,pc(tk,tn))}${row('legends','Legendary games','23 games with Stockfish beside you',`${seen}/${GAMES.length}`,pc(seen,GAMES.length))}</div>
 <p class="fine"><a href="/Chess%20guide.pdf" target="_blank" rel="noopener">Download the guide as a PDF</a></p></div>`}

export function practiceHub(main){
 const d=day(),eg=ENDGAMES.filter(e=>store.eg[e.id]).length,due=dueMist().length;
 main.innerHTML=`<div class="page hub"><h1>Practice</h1><a class="next" href="#/train/mix"><span>Puzzle rating ${store.pr}</span><b>Solve puzzles at your level</b></a>
 <div class="hlist">${row('mistakes'+(due?'/play':''),'Your own mistakes',due?`${due} waiting to be fixed`:'Turn your Chess.com games into puzzles',due?String(due):'')}${row('middlegame','Tactics by theme','24 patterns, plans to play out',`${d.puzzles||0} today`)}${row('calc','Calculation','Solve the whole line in your head',`${store.calc} solved`)}${row('endgames','Endgames','Win and hold against full Stockfish',`${eg}/${ENDGAMES.length}`,pc(eg,ENDGAMES.length))}${row('vision','Board vision','Squares, colours and knight jumps','2 min')}${row('exam','The 2000 exam','Ten puzzles rated about 2000',store.exam?`best ${store.exam}/10`:'')}</div></div>`}

export const seg=(items,cur)=>`<nav class="seg" aria-label="Views">${items.map(([h,t])=>`<a href="#/${h}" ${h===cur?'aria-current="page"':''}>${t}</a>`).join('')}</nav>`;
export const PLAYSEG=[['play','Play Stockfish'],['analyse','Self-play board']];
export const PROGSEG=[['ready','Ready for 2000'],['mygames','My games']];
export {gates};
