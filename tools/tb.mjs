const L=`cut2|8/8/4k3/1r6/1P6/1K1R4/8/8 w
cut3|1r6/8/4k3/8/1P6/1K6/8/3R4 w
cut4|1r6/8/5k2/8/1P6/1K6/8/4R3 w
short|6k1/8/4K3/4P3/8/8/r7/1R6 b
short2|1R6/6k1/4K3/4P3/8/8/r7/8 b
NvP|8/8/8/8/1N6/K7/p7/1k6 w
KPKP|8/8/8/8/5k2/6p1/6P1/6K1 w
outside|8/8/4k3/2p5/P1P1K3/8/8/8 w
outside2|8/8/3k4/1p4p1/1P4P1/P3K3/8/8 w
QP|8/8/8/8/1Q6/8/1KP5/3q3k w
BvP|8/8/4k3/8/3PB3/4K3/8/8 w`.split('\n');
for(const l of L){const [n,f]=l.split('|');const r=await fetch('https://tablebase.lichess.ovh/standard?fen='+encodeURIComponent(f+' - - 0 1').replace(/%20/g,'_'));const j=await r.json();console.log(n,j.category,'dtm',j.dtm,(j.moves||[]).slice(0,3).map(m=>m.san+':'+m.category).join(' '))}
