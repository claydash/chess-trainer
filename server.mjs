import http from 'http';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {exec} from 'child_process';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'public');const port=+process.env.PORT||4321;
const T={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',json:'application/json',wasm:'application/wasm',woff2:'font/woff2',svg:'image/svg+xml',pdf:'application/pdf',webmanifest:'application/manifest+json',png:'image/png',txt:'text/plain'};
const s=http.createServer((q,r)=>{let p;try{p=path.join(root,decodeURIComponent(q.url.split('?')[0]))}catch{r.writeHead(400);return r.end()}
 if(p!==root+path.sep&&!p.startsWith(root+path.sep)){r.writeHead(403);return r.end()}if(p.endsWith(path.sep))p+='index.html';
 fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);return r.end('Not found')}r.writeHead(200,{'Content-Type':T[p.split('.').pop()]||'application/octet-stream','Cache-Control':'no-cache'});r.end(b)})});
const url=`http://localhost:${port}/`;const open=()=>process.argv.includes('--open')&&exec(`open ${url}`);
s.on('error',e=>{if(e.code==='EADDRINUSE'){console.log('Already running at '+url);open()}else throw e});
s.listen(port,'127.0.0.1',()=>{console.log('Chess trainer is running at '+url+'\nClose this window to stop it.');open()});
