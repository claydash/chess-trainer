import {OPENINGS} from '../src/data/openings.js';import {Chess} from 'chess.js';
console.log(JSON.stringify(OPENINGS.flatMap(o=>o.lines.map((l,i)=>{const c=new Chess();return{id:o.id,i,side:o.side,u:l.moves.replace(/\{[^}]*\}/g,' ').trim().split(/\s+/).map(t=>c.move(t).lan)}}))))
