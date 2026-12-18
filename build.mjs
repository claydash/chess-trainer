import {build} from 'esbuild';import fs from 'fs';
await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',outfile:'public/app.js'});
fs.mkdirSync('public/sf',{recursive:true});fs.mkdirSync('public/fonts',{recursive:true});
for(const x of ['js','wasm'])fs.copyFileSync(`node_modules/stockfish/bin/stockfish-19-lite-single.${x}`,`public/sf/stockfish-19-lite-single.${x}`);
fs.copyFileSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2','public/fonts/archivo.woff2');
const cg='node_modules/chessground/assets/';fs.writeFileSync('public/board.css',fs.readFileSync(cg+'chessground.base.css','utf8')+fs.readFileSync(cg+'chessground.cburnett.css','utf8'));
fs.copyFileSync('src/style.css','public/style.css');fs.copyFileSync('src/index.html','public/index.html');console.log('built');
