import {Chess} from 'chess.js';
import {TACTICS,STRATEGY,PAWNS} from './middlegame.js';import {ENDGAMES} from './endgames.js';import {REP} from './repertoire.js';import {TRAPS,MATES,SAVES,MLINE} from './tricks.js';import {EX,BYLEVEL} from './examples.js';import {GAMES} from './games.js';import {LESSONS} from './lessons.js';
const d=(fen,cap,side='white')=>`<figure class="dg" data-fen="${fen}" data-side="${side}"><div></div><figcaption>${cap}</figcaption></figure>`;
const ul=a=>`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`,ol=a=>`<ol>${a.map(x=>`<li>${x}</li>`).join('')}</ol>`;
const tbl=(h,r)=>`<div class="tw"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(y=>`<td>${y}</td>`).join('')}</tr>`).join('')}</table></div>`;
const go=(h,t)=>`<p><a class="go" href="#/${h}">${t}</a></p>`;
const SF='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const strip=m=>m.replace(/\{[^}]*\}/g,' ').trim().split(/\s+/);
const live=({fen=SF,side='white',line,mode='step',at=0},cap)=>`<figure class="dg" data-fen="${fen}" data-side="${side}" data-line="${line}" data-mode="${mode}" data-at="${at}"><div></div><figcaption>${cap}</figcaption></figure>`;
const numb=(fen,sans)=>{let n=+fen.split(' ')[5],w=fen.split(' ')[1]==='w';return sans.map((x,i)=>{const t=w?`${n}.${x}`:i?x:`${n}...${x}`;if(!w)n++;w=!w;return t}).join(' ')};
const solve=(e,cap='')=>live({...e,mode:'try'},`${cap}${cap?' ':''}${e.side==='white'?'White':'Black'} to move.<span class="sol">Answer: ${numb(e.fen,e.line.split(' '))}</span>`);
const arrows=(fen,a,cap,side='white')=>`<figure class="dg" data-fen="${fen}" data-side="${side}" data-arrows="${a}"><div></div><figcaption>${cap}</figcaption></figure>`;
const grid=a=>`<div class="dgs">${a.join('')}</div>`;
const ply=k=>(+k.slice(1)-1)*2+(k[0]==='b'?1:0);
const fenAt=(sans,n)=>{const c=new Chess();sans.slice(0,n).forEach(x=>c.move(x));return c.fen()};
const key=(id,len,cap)=>{const g=GAMES.find(x=>x.id===id),m=strip(g.moves),i=ply(LESSONS[id][3]);return solve({fen:fenAt(m,i),line:m.slice(i,i+len).join(' '),side:LESSONS[id][3][0]==='w'?'white':'black'},cap)};
const trap=(id,cap)=>{const t=TRAPS.find(x=>x.id===id);return live({line:strip(t.moves).join(' '),side:t.side,at:t.find},cap||`<b>${t.name}.</b> ${t.op}.<span class="sol">${numb(SF,strip(t.moves))}</span>`)};
const arrowless=m=>{const c=new Chess(m[2]);return solve({fen:m[2],side:c.turn()==='w'?'white':'black',line:MLINE[m[0]]},`<b>${m[1]}.</b> ${m[3]}`)};
const op=o=>`<h3>${o.side==='white'?'White':'Black'}: ${o.full}</h3><p>${o.sum}</p><p>${o.why}</p><h4>What you are trying to do</h4>${ul(o.plans)}<h4>Watch out</h4>${ul(o.watch)}${[...new Set(o.lines.map(l=>l.g))].map(g=>`<h4>${g}</h4>${o.lines.map((l,i)=>l.g!==g?'':`<div class="ol">${live({line:strip(l.moves).join(' '),side:o.side,at:strip(l.moves).length},`<b>${l.name}</b>`)}<p class="mv">${num(l.moves)} <a href="#/openings/${o.id}/${i}/drill">Practise</a></p></div>`).join('')}`).join('')}`;
function num(m){let i=0;return m.replace(/\{([^}]*)\}|(\S+)/g,(_,n,t)=>{if(n!=null)return `<span class="why">${n}</span>`;const r=i%2===0?`<b>${i/2+1}.${t}</b>`:`<b>${t}</b>`;i++;return r})}
export const GUIDE=[
{id:'road',t:'The road to 3000',h:()=>`
<p>You are at 717 rapid. 3000 on Chess.com is grandmaster strength. Very few people reach it, and most of them started as children. That does not make the work useless. Every level on the way is a real win, and the plan is the same either way: fix what loses you games today.</p>
<p>In one study of players in Argentina, everyone who became a master had practised at least 3,000 hours. Some needed far more. At one hour a day, 3,000 hours is about eight years. At two hours, about four.</p>
${tbl(['Rating','What decides games','What you must be able to do'],[
['700–1000','Free pieces and one-move threats','Stop hanging pieces. See forks and mate in 1. Win with king and queen.'],
['1000–1500','Two and three-move tactics','Solve short combinations. Finish development. Win basic pawn endings.'],
['1500–2000','Longer tactics, better plans','Make a plan from the pawns. Know Lucena and Philidor. Calculate 3 to 4 moves.'],
['2000–2400','Calculation and opening knowledge','Calculate 5 or more moves with side lines. Stop enemy plans. Hold bad positions.'],
['2400–3000','Small mistakes','Deep opening files, near-perfect endings, strong play with little time, a coach and hard opponents.']])}
<h3>What each level can see</h3><p>Real puzzles at six levels. Solve them on the board. Where you stop finding the answer is where your training starts.</p>${grid(BYLEVEL.map(e=>solve(e,`<b>Rated ${e.r}.</b>`)))}
<h3>Is 3000 a FIDE title?</h3><p>No. The grandmaster title comes from over-the-board chess: a FIDE rating of 2500 and three grandmaster norms. Chess.com ratings are a different scale. If you want the title, you must also play real tournaments.</p>`},
{id:'think',t:'How to think on every move',h:()=>`
<p>Strong players do not see everything. They ask better questions in the same order every time. Use this routine until it is a habit.</p>
${ol(['<b>What changed?</b> What does their last move attack, leave or open?','<b>What is loose?</b> Find every unprotected piece, yours and theirs.','<b>Checks, captures, threats.</b> Look at all of them for both sides, even the ugly ones.','<b>Candidates.</b> Pick two or three moves. Do not fall in love with the first one.','<b>Calculate.</b> Follow each one until things are quiet.','<b>Blunder check.</b> Before you let go, imagine the move is played. What is their most annoying reply?'])}
<h3>Try it on these</h3><p>Use the six steps before you touch a piece.</p>${grid([solve(EX.hangingPiece,'What is loose?'),solve(EX.intermezzo,'Do not take back at once.'),solve(EX.defensiveMove,'What do they want?')])}
<h3>When nothing is happening</h3><p>If there are no tactics, improve your worst piece. Ask which of your pieces does the least and give it a better square. This one rule gives you a good move in most quiet positions.</p>${grid([arrows('r2q1rk1/pp1n1ppp/2pbpn2/3p4/2PP4/1P2PN2/PB1N1PPP/R2Q1RK1 w - - 0 1','a1c1 d1c2 f3e5','White’s rook on a1 does nothing. Rc1, Qc2 and Ne5 all bring a sleeping piece to life.')])}
<h3>Using your clock</h3>${ul(['Play rapid: 10|5 or longer. You cannot practise a routine in 3 minutes.','Play known opening moves fast, and save time for the first real decision.','Spend time at turning points: before a trade, before a pawn break, when the king is in danger.','With a 10-minute game, try to have 5 minutes left at move 15.','In time trouble, choose safe moves that keep pieces protected.'])}`},
{id:'calc',t:'How to calculate',h:()=>`
<p>Calculation is seeing moves in your head without touching the board. It is a skill you train like a muscle.</p>
<h3>The method</h3>${ol(['Start with forcing moves: checks, then captures, then threats. They limit the replies.','Say the line to yourself in full: “I take, they take back, I check.”','At each enemy move, look for their best reply, not the one you hope for.','Stop when there are no more forcing moves. Look at the final picture: material, kings, loose pieces.','Compare the candidates and choose. If two look equal, take the safer one.','Check the first move again before you play it.'])}
<h3>A worked example</h3><p>Look at the first board. List the checks. Take the first one, then ask where the king can go. Each answer leaves only one reply, so you can see to the end. Then do the same on the next two without moving a piece.</p>${grid([live({...EX.mateIn3,mode:'step'},`Step through it.<span class="sol">${numb(EX.mateIn3.fen,EX.mateIn3.line.split(' '))}</span>`),solve(EX.deflection,'Three moves.'),solve(EX.clearance,'See the end first.')])}
<h3>Mistakes that ruin calculation</h3>${ul(['<b>Ghost pieces.</b> You forget that a piece has moved. Pause every two moves and rebuild the picture.','<b>Stopping too early.</b> The shot is often one move after you stopped.','<b>Automatic recapture.</b> Look for an in-between move every time.','<b>Going round in circles.</b> Visit each line once, carefully.','<b>Backward moves.</b> Retreats by knights, bishops and queens are the hardest to see. Look for them on purpose.'])}
<h3>How far should you see?</h3>${tbl(['Level','Goal'],[['Now','Your move, their reply, your next move. Every time.'],['1200','3 of your moves in forcing lines'],['1600','4 of your moves, with one side line'],['2000+','5 to 8 moves in forcing lines, with several side lines'],['Master','Deep where it matters, and knowing when not to calculate']])}
<h3>How to train it</h3>${ul(['Solve puzzles slowly. Find the whole line before your first move. Guessing teaches nothing.','Use <a href="#/calc">Calculation training</a>: the board stays frozen and you enter the full line from your head.','Do board vision drills for two minutes a day, until you know every square’s colour.','Once a week take one hard position for 15 minutes, write your lines down, then check.','When you fail, find out why: missed move, wrong picture, or wrong judgement.'])}`},
{id:'brilliant',t:'How to find brilliant moves',h:()=>`
<p>Chess.com’s help page says a brilliant move is a good piece sacrifice. The move must be strong, and it gives up material. Beginners get the label more easily than masters.</p>
<p>So you do not hunt for “brilliant”. You learn when a sacrifice is likely to work, then you calculate it.</p>
<h3>Signs that a sacrifice may be there</h3>${ul(['Their king is in the centre or has lost pawn cover.','You have more pieces near the king than they do.','Their key defender does two jobs.','Their back rank is weak.','Your pieces are developed and theirs are still at home.','You can give check after check, so they have no time.'])}
<h3>The seven classic sacrifices</h3>${ol(['<b>Bxh7+</b>, the Greek gift: then Ng5+ and Qh5.','<b>Bxf7+ or Nxf7</b>: pulls the king out before it castles.','<b>Rook takes a knight on f6 or c3</b>: destroys the pawn cover.','<b>Nd5 or Nf5</b>: a knight offer that opens the e-file or g-file.','<b>Queen to g8, then Nf7 mate</b>: the smothered mate.','<b>Rook to d8 or e8</b>: pulls the last defender off the back rank.','<b>Bishop pair sacrifice on h7 and g7</b>: clears the whole king’s home.'])}
${grid([live({fen:'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1',line:'Bxh7+ Kxh7 Ng5+ Kg8 Qh5'},'<b>Greek gift.</b> Bxh7+, then Ng5+ and Qh5.<span class="sol">1.Bxh7+ Kxh7 2.Ng5+ Kg8 3.Qh5</span>'),trap('liver'),key('rubinstein',1,'<b>Rook takes on c3.</b> Rubinstein, 1907.'),key('tal65',1,'<b>Nd5.</b> Tal, 1965.'),solve({fen:MATES.find(m=>m[0]==='legacy')[2],side:'white',line:'Qg8+ Rxg8 Nf7#'},'<b>Queen to g8.</b>'),key('opera',3,'<b>Pull the defender off d8.</b> Morphy, 1858.'),key('lasker89',5,'<b>Both bishops.</b> Lasker, 1889.')])}
<h3>Before you give a piece, ask</h3>${ol(['What do I get: mate, more material back, or a lasting attack?','What if they say no and do not take?','What is their best defence? Can they give the piece back and be fine?','Do I still have a draw by repetition if I missed something?'])}
<p>If you cannot see a clear result but three or more of your pieces attack an open king, it is often right in practice. In a training game, try it. That is how you learn.</p>
${go('train/sacrifice','Practise sacrifices')}`},
{id:'openings',t:'Your two openings',h:()=>`
<p>One opening for White and one for Black, chosen by results between very strong players. Learn these two well and skip the rest.</p>
<h3>How they were chosen</h3><p>The count covers 46,451 games from December 2024 to November 2026 in the Lichess broadcast archive. Both players were rated 2400 or more, and computer games were removed. Score means wins plus half the draws.</p>
${tbl(['White opening','Games','Score at 2400+','Score at 2550+'],[['<b>Italian Game</b>','2,640','56.3%','<b>57.9%</b>'],['Ruy Lopez','3,764','55.1%','55.6%'],['Queen’s Gambit family','10,722','53.9%','54.0%'],['English, 1.c4','3,716','56.6%','53.8%'],['London System','869','54.2%','54.4%']])}
${tbl(['Black defence','Games','Score at 2400+','Games won outright'],[['<b>Najdorf Sicilian</b>','1,795','<b>48.3%</b>','<b>27.7%</b>'],['All Sicilians','8,432','46.6%','25.5%'],['Caro-Kann','1,902','45.1%','24.4%'],['1...e5','9,248','44.4%','18.5%'],['French','1,837','42.7%','19.7%'],['King’s Indian against 1.d4','995','47.0%','28.9%'],['All defences to 1.d4','14,510','46.1%','22.8%']])}
<p class="fine">Small openings can show higher numbers by luck. The Vienna scored 59.4% at 2550+, but from only 85 games. Gaps of one or two points are normal noise. At 2550+ the Najdorf scored 46.2%, about level with the other main defences. The Queen’s Gambit family means 1.d4 and 2.c4 against any defence.</p>
<h3>Two honest warnings</h3>${ul(['No opening wins games for you. The best and worst big openings are only a few points apart. Tactics decide the rest.','The Najdorf is the hardest defence to learn. Learn the anti-Sicilians and the ideas first. Add the sharp lines one at a time. A 2000 player will know some of it too.'])}
<h3>The rules that always work</h3>${ul(['Put a pawn in the centre. Fight for e4, d4, e5 and d5.','Bring out knights and bishops before the queen.','Castle by move 10.','Do not move the same piece twice without a reason.','Connect your rooks. Then the opening is over.'])}
<h3>How to learn a line</h3>${ol(['Step through it and read why each move is played.','Drill it until you miss nothing. The app brings it back after 1, 3, 7, 16 and 35 days.','Play it in rapid games.','After each game, find the first move where you left the line. Learn only that one.'])}
${REP.map(op).join('')}`},
{id:'traps',t:'Traps to know',h:()=>`
<p>Learn traps so you do not fall into them. Do not build your game on them: a good opponent just gets a better position. Each board starts at the mistake. Step forward to see the punishment.</p>
<h3>Traps White can set</h3>${grid(TRAPS.filter(t=>t.side==='white').map(t=>trap(t.id)))}
<h3>Traps Black can set</h3>${grid(TRAPS.filter(t=>t.side==='black').map(t=>trap(t.id)))}
<h3>How to avoid each one</h3>${ul(TRAPS.map(t=>`<b>${t.name}.</b> ${t.avoid}`))}
${go('tricks','Play every trick on a live board')}`},
{id:'tactics',t:'Tactics: every pattern',h:()=>`
<p>Until about 1800, most games are decided by tactics. Learn the names, then solve many of each kind, so you see them without thinking.</p>
${TACTICS.map(t=>`<h3>${t.name}</h3><p>${t.what} ${t.find} <a href="#/train/${t.theme}">Practise</a></p>${EX[t.theme]?solve(EX[t.theme]):''}`).join('')}`},
{id:'mates',t:'Checkmates to know by sight',h:()=>`
<p>When you know the final picture, you find the moves that lead to it. Mate on every board.</p>
${grid(MATES.map(m=>arrowless(m)))}
${go('tricks','Practise them in Tricks')}`},
{id:'middlegame',t:'Middlegame plans',h:()=>`
<h3>Read the position in 60 seconds</h3>${ol(['<b>Kings.</b> Which one is less safe?','<b>Material.</b> Count it.','<b>Piece activity.</b> Who has the better minor pieces and rooks?','<b>Pawns.</b> Weak pawns, passed pawns, possible breaks.','<b>Squares and files.</b> Outposts, open lines, holes.','<b>Plan.</b> Attack the biggest weakness with your best pieces.'])}
<h3>Where should I play?</h3>${ul(['Play on the side where you have more space. Your pawn chain points there.','Use a pawn break to open the position when your pieces are better.','If they attack on the wing, strike in the centre.','If you are ahead in development, open lines fast. If behind, keep it closed.'])}
<h3>When to trade</h3>${tbl(['Trade when','Keep pieces when'],[['You are ahead in material','You are attacking'],['You have less space','You have more space'],['Their piece is better than yours','Their piece is bad'],['You defend a weak king','You have the isolated pawn']])}
<h3>How to attack a castled king</h3>${ol(['Close or control the centre first.','Bring at least three pieces. Queen and one helper is not enough.','Open a file with a pawn or a sacrifice.','Remove the best defender, usually the knight on f6 or f3.','Calculate checks first.'])}
<h3>How to defend</h3>${ul(['Find the real threat. Ignore the scary but harmless ones.','Trade the attacking pieces.','Do not push pawns in front of your king without need.','Counter in the centre.','Give material back if it ends the attack.','When lost, make it messy. Set one more problem each move.'])}
<h3>Stop their plan first</h3><p>This is called prophylaxis. Before your own idea, ask what they would play if they could move twice. If it is strong, stop it. Players above 2000 do this on almost every move.</p>
<h3>Strategy themes</h3>
${STRATEGY.map(s=>`<h4>${s.name}</h4><p>${s.text}</p>${d(s.fen,s.name+'. White to move.',s.side)}${ul(s.plan)}<p><a href="#/play/s/${s.id}">Play this against Stockfish</a></p>`).join('')}
<h3>Pawn structure map</h3><p>The pawns tell you the plan. Learn these eight.</p>${tbl(['Structure','White wants','Black wants'],PAWNS)}`},
{id:'endgame',t:'Endgames you must know',h:()=>`
<h3>Rules for every ending</h3>${ul(['Use your king. In the ending it is a fighting piece.','Put rooks behind passed pawns, yours or theirs.','Passed pawns must be pushed, when they are safe.','Make a second weakness. One is usually not enough to win.','Do not hurry. Improve everything first, then break.','Ahead: trade pieces. Behind: trade pawns.','Activity beats a pawn in rook endings.','Many rook endings a pawn down are draws. Keep fighting.'])}
<h3>Which endings win?</h3>${tbl(['Ending','Result'],[['King and queen, or king and rook','Win'],['Two bishops','Win'],['Bishop and knight','Win, but hard'],['Two knights','Draw against a bare king'],['One bishop or one knight','Draw'],['Rook against bishop or knight','Usually a draw'],['Queen against rook','Win, but hard'],['Rook and pawn against rook','Depends on king position'],['Opposite-coloured bishops','Often a draw, even two pawns down'],['Pawn ending a pawn up','Often a win. Check the opposition.']])}
${[...new Set(ENDGAMES.map(e=>e.g))].map(g=>`<h3>${g}</h3>`+ENDGAMES.filter(e=>e.g===g).map(e=>`<h4>${e.t} (learn by ${e.lvl})</h4><p>${e.idea}</p>${d(e.fen,`${e.fen.split(' ')[1]==='w'?'White':'Black'} to move. ${e.side==='white'?'White':'Black'} ${e.goal==='win'?'wins':'draws'}.`,e.side)}${ul(e.steps)}<p><a href="#/endgames/${e.id}">Practise this</a></p>`).join('')).join('')}`},
{id:'tips',t:'Tips and tricks',h:()=>`
<h3>Pieces</h3>${ul(['A knight on the edge controls half the squares it does in the centre.','Two bishops are strong in open positions. Knights like closed ones.','Put pawns on the opposite colour to your bishop.','Doubled rooks on an open file are worth more than a pawn.','A rook on the seventh rank is often worth a pawn.','Rough values: pawn 1, knight 3, bishop 3 and a bit, rook 5, queen 9.'])}
${grid([arrows('4k3/8/8/8/4N3/8/8/N3K3 w - - 0 1','e4d6 e4f6 e4c5 e4g5 e4c3 e4g3 e4d2 e4f2 a1b3 a1c2','A knight in the centre has 8 squares. In the corner it has 2.'),arrows('6k1/1R3ppp/8/8/8/8/5PPP/6K1 w - - 0 1','b7a7 b7c7 b7f7','A rook on the seventh attacks pawns from the side and locks the king in.'),d('4k3/5p2/4p1p1/3pP2p/3P1P1P/4B1P1/8/4K3 w - - 0 1','A bad bishop. All White’s pawns stand on its colour.')])}
<h3>Practical play</h3>${ul(['If you see a good move, look for a better one.','After a mistake, stand up in your mind. Judge the position fresh.','When winning, stop their checks first.','Give your king an escape square before the rooks leave home.','Two losses in a row? Stop playing and solve puzzles.','Never resign while there is a trick left at your level. Opponents blunder a lot.','Do not offer draws in better positions out of fear.'])}
<h3>Saving lost games</h3>${ul(['Look for stalemate when you have few pieces left.','Look for perpetual check with the queen.','Go for opposite-coloured bishops or a rook ending.','Keep one passed pawn alive. It ties a piece down.'])}
${grid([live({fen:SAVES[0].fen,side:'black',line:'Rh1+ Kxh1'},'<b>Stalemate.</b> The last rook offers itself.<span class="sol">1...Rh1+ 2.Kxh1 and Black has no move.</span>'),live({fen:SAVES[1].fen,line:'Qe8+ Kh7 Qh5+ Kg8 Qe8+'},'<b>Perpetual check.</b> A rook down, but the king cannot hide.<span class="sol">1.Qe8+ Kh7 2.Qh5+ Kg8 3.Qe8+</span>'),solve({fen:SAVES[2].fen,side:'white',line:'c8=N+'},'<b>Do not take a queen.</b>'),live({fen:SAVES[3].fen,line:'Rg4+ Kh7 Rg7+ Kh8 Rxf7+ Kg8 Rxd7'},'<b>Windmill.</b> Check, go back, check, take.<span class="sol">1.Rg4+ Kh7 2.Rg7+ Kh8 3.Rxf7+ Kg8 4.Rxd7</span>')])}
<h3>Faster pattern learning</h3>${ul(['Repeat the same 100 puzzles until you solve each in seconds.','Play through one master game a day and guess each move.','Keep a list of your five most common mistakes. Read it before you play.'])}`},
{id:'legends',t:'Legendary games: what went right and wrong',h:()=>`
<p>Each board stops at the moment that decided the game. Find the move first. Then read why one side was winning.</p>
${GAMES.map(g=>{const l=LESSONS[g.id];return `<h3>${g.title}</h3><p class="fine">${g.who}. Result ${g.result}.</p><div class="ol">${key(g.id,1,'')}<div><p><b>Right.</b> ${l[1]}</p><p><b>Wrong.</b> ${l[2]}</p><p><a href="#/legends/${g.id}">Play through it with Stockfish</a></p></div></div>`}).join('')}`},
{id:'face2000',t:'How to face a 2000 player',h:()=>`
<h3>What the rating gap means</h3><p>The rating formula gives the expected score, where a draw counts as half.</p>
${tbl(['Your rating','Expected score against 2000'],[['1000','0.3%'],['1400','3%'],['1600','9%'],['1800','24%'],['1900','36%'],['2000','50%']])}
<p>At 1600 you already take about one point in eleven. That is the first real target.</p>
<h3>What they do that you do not yet</h3>${ul(['They rarely leave a piece free. You must create two threats, not wait for a gift.','They see your one-move threats at once. Hidden second threats are what hurt them.','They know the first 8 to 12 moves of their openings.','They trade into endings they know are won.','They keep enough time for the hard moment.'])}
<h3>Where they still go wrong</h3>${ul(['Long calculation. Five moves deep, they miss things.','Defending for a long time. Keep the pressure on and do not cash in early.','Positions outside their openings.','Time trouble. They use the clock badly too.','Quiet moves by the enemy. They look for checks and captures first.'])}
<p>These two lists are general advice, not a measured study.</p>
<h3>Can you punish this?</h3><p>Four patterns that still work at that level.</p>${grid([solve(EX.quietMove,'A quiet move.'),solve(BYLEVEL[3],`<b>Rated ${BYLEVEL[3].r}.</b>`),solve(EX.interference,'Cut the line.'),solve(EX.zugzwang,'Make them move.')])}
<h3>Before the game</h3>${ol(['Look at their last ten games. What do they play against 1.e4, and against the Sicilian or 1.d4?','Drill those lines in this app.','Solve five easy puzzles to warm up. Not hard ones.','Choose a long clock. 15|10 gives you time to use what you know.'])}
<h3>During the game</h3>${ol(['Play your opening fast. Save the clock for move 12 and after.','On every move, ask what they threaten. Most losses to stronger players start with a threat nobody looked for.','Do not trade just because they are stronger. Trade when it helps you.','Keep your king safe before you attack.','If you are worse, make the position hard to play. Do not go quietly.','If you are better, do not get excited. Improve your worst piece and stop their checks.'])}
<h3>After the game</h3>${ul(['Find the first moment you did not understand, not only the last blunder.','Put the position into your mistakes.','Play them again if they agree. Stronger opponents are the best teachers.'])}
${go('ready','See how ready you are')}`},
{id:'review',t:'How to review your games',h:`
<p>Reviewing is the fastest way to improve, and most players skip it.</p>
${ol(['Before the engine, go through the game and write where you felt unsure.','Find the first big mistake yourself.','Turn on Stockfish. Compare it with what you thought.','Name the cause: missed threat, bad calculation, no plan, time trouble or opening.','Replay that position and find the right move.','Write one lesson. One is enough.'])}
<p>Do not copy engine moves that you cannot explain. Ask why your move was bad, not just what was best.</p>
${go('mygames','Review my Chess.com games')}${go('mistakes','Turn my mistakes into puzzles')}`},
{id:'plan',t:'Training plan by level',h:`
${tbl(['Rating','Puzzles','Games and review','Endings','Openings','Strategy and calculation'],[
['700–1000','45%','35%','10%','10%','–'],['1000–1500','40%','30%','12%','8%','10%'],['1500–2000','30%','30%','15%','10%','15%'],['2000–2400','10%','25%','15%','20%','30%'],['2400+','5%','25%','10%','35%','25%']])}
<p class="fine">These splits are my suggestion, not a tested formula. Coaches disagree on exact numbers but agree on tactics and game review first.</p>
<h3>One hour a day, right now</h3>${ul(['20 minutes of puzzles','30 minutes for one 10|5 rapid game','10 minutes to review it','On Sundays, endgames in place of puzzles'])}
<h3>Checklist: 717 to 1000</h3>${ul(['50 rapid games with zero free pieces in at least half of them','500 easy puzzles','All queen and rook mates in this app','First two lines of the Italian. The Alapin, Bowdler and Closed lines as Black'])}
<h3>Checklist: 1000 to 1500</h3>${ul(['2,000 puzzles','All pawn endings up to the outside passed pawn','Greek gift and smothered mate by heart','Five master games studied with guess the move'])}
<h3>Checklist: 1500 to 2000</h3>${ul(['Lucena, Philidor and short-side defence without help','Every strategy position won against Stockfish at 1500 or higher','Every line of both openings marked known','Weekly 15-minute calculation session'])}
<h3>Checklist: 2000 to 3000</h3>${ul(['A coach','Your own opening files, updated every week','Over-the-board tournaments','Hard puzzles rated 2400 and above','Deep review of every serious loss'])}`},
{id:'resources',t:'Best places to learn',h:`
${tbl(['Where','Best for','Cost'],[
['<a href="https://lichess.org/practice" target="_blank" rel="noopener">Lichess Practice</a>','Tactics and endgame basics','Free'],
['<a href="https://lichess.org/training/themes" target="_blank" rel="noopener">Lichess puzzle themes</a>','Millions of puzzles by theme','Free'],
['Building Habits by ChessBrah (YouTube)','Good habits, beginner to 1500','Free'],
['Daniel Naroditsky’s speedruns (YouTube)','How a grandmaster thinks at each level','Free'],
['Silman’s Complete Endgame Course (book)','Endings sorted by rating','Paid'],
['Chess Steps workbooks','Tactics in the right order','Paid'],
['How to Reassess Your Chess, Silman (book)','Planning, 1400 to 2000','Paid'],
['100 Endgames You Must Know, de la Villa (book)','Endings from about 1800','Paid'],
['Dvoretsky’s Endgame Manual (book)','Endings from about 2200','Paid'],
['Grandmaster Preparation series, Aagaard (books)','Calculation and strategy above 2200','Paid']])}
<p>Pick one course and one book at a time. Finish them.</p>`},
{id:'words',t:'Notation and chess words',h:()=>`
${tbl(['Sign','Meaning'],[['K Q R B N','King, queen, rook, bishop, knight. Pawns have no letter.'],['x','Takes'],['+ and #','Check and mate'],['O-O and O-O-O','Castle short and castle long'],['! and !!','Good move and brilliant move'],['? and ??','Mistake and blunder'],['+1.5','White is better by about a pawn and a half'],['10|5','10 minutes each, plus 5 seconds per move']])}
${d('r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4','Files are a to h, left to right for White. Ranks are 1 to 8, from White’s side. White’s bishop stands on c4.')}
${tbl(['Word','Meaning'],[['Tempo','One move of time'],['Initiative','You make the threats and they answer'],['Outpost','A safe square deep in their side'],['Passed pawn','No enemy pawn can stop it'],['Opposition','Kings face each other and the side not to move is better'],['Fortress','A setup that cannot be broken'],['The exchange','Rook for bishop or knight'],['Fianchetto','Bishop developed to g2, b2, g7 or b7']])}`},
];
