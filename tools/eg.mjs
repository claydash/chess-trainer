import {ENDGAMES} from '../src/data/endgames.js';import {Chess} from 'chess.js';import {sf} from './sf.mjs';const e=sf();
for(const g of ENDGAMES){new Chess(g.fen);const r=await e.eval(g.fen,18);const me=(g.fen.split(' ')[1]==='w')===(g.side==='white')?r.cp:-r.cp;console.log(g.id,g.goal,me,r.best)}e.quit();process.exit()
