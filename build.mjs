import {build} from 'esbuild';import fs from 'fs';import crypto from 'crypto';
await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',outfile:'public/app.js',target:['es2020','safari15']});
for(const d of ['public/sf','public/fonts','public/icons'])fs.mkdirSync(d,{recursive:true});
for(const x of ['js','wasm'])fs.copyFileSync(`node_modules/stockfish/bin/stockfish-19-lite-single.${x}`,`public/sf/stockfish-19-lite-single.${x}`);
fs.copyFileSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2','public/fonts/archivo.woff2');
const cg='node_modules/chessground/assets/';fs.writeFileSync('public/board.css',fs.readFileSync(cg+'chessground.base.css','utf8')+fs.readFileSync(cg+'chessground.cburnett.css','utf8'));
for(const f of fs.readdirSync('src/icons'))fs.copyFileSync('src/icons/'+f,'public/icons/'+f);
for(const f of ['style.css','index.html','icon.svg','manifest.webmanifest','robots.txt'])fs.copyFileSync('src/'+f,'public/'+f);
{const P=JSON.parse(fs.readFileSync('public/puzzles.json','utf8')).filter(p=>p[3]>=500&&p[3]<=2400);const k=Math.max(1,Math.floor(P.length/600));fs.writeFileSync('public/pz-quick.json',JSON.stringify(P.filter((_,i)=>i%k===0)))}
const h=crypto.createHash('sha1');for(const f of ['app.js','style.css','index.html','puzzles.json','analysis.json'])h.update(fs.readFileSync('public/'+f));
fs.writeFileSync('public/sw.js',fs.readFileSync('src/sw.js','utf8').replace('__VERSION__',h.digest('hex').slice(0,10)));console.log('built');
