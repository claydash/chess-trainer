import {Chess} from 'chess.js';import {GAMES} from '../src/data/games.js';
for(const g of GAMES){const c=new Chess();let n=0;try{for(const t of g.moves.replace(/\{[^}]*\}/g,' ').trim().split(/\s+/)){c.move(t);n++}console.log(g.id,n,'ok',c.isCheckmate()?'mate':'')}catch(e){console.log(g.id,'BAD at ply',n,e.message)}}
