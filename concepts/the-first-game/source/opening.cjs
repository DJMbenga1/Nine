const fs=require('fs')
const bot = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('engine.wasm')),{env:{timer:()=>performance.now()}}).exports;
const db=require('node:zlib').gunzipSync(fs.readFileSync('end9.gz'));
console.log('db',bot.setup(),db.length)
new Uint8Array(bot.memory.buffer,bot.db(),db.length).set(db);bot.ready()
const pos=([i,j])=>[i.toString(16),j.toString(16)]
for(let src of [9,1,8,0]){
 let m=bot.think(0,1<<src,9,8,0,0,15800,18)
 console.log(src,'reply',m>>5&31,'depth',bot.depth(),bot.score(),'nodes',bot.searched())
}
