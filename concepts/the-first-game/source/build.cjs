const fs=require('fs'),art=require('./art.cjs');
const read=f=>fs.readFileSync(f,'utf8'), b64=f=>fs.readFileSync(f).toString('base64');
const fonts=read('fonts.css').trimEnd()+'\n',licenses=[read('font-licenses.txt')];
const map={...art,fonts,css:read('style.css'),worker:read('worker.js').replace('%%wasm%%',b64('engine.wasm')).replace('%%end%%',b64('end9.gz')),game:read('game.js'),app:read('app.js')};
let s=read('index.in').replace(/%%(\w+)%%/g,(_,key)=>{if(map[key]==null)throw Error(key);return map[key]});
s+='\n<!-- Font licences\n'+[...licenses].join('\n').replaceAll('--','- -')+'\n-->';
const output = '../index.html';
if (process.argv.includes('--check')) {
  if (read(output) !== s) {
    throw new Error('The playable file is stale. Run npm run build in concepts/the-first-game.');
  }
  console.log('The playable file matches the source.');
} else {
  fs.writeFileSync(output, s);
}
