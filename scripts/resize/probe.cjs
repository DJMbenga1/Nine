// Temporary: is it the game or the camera that leaves Safari's pictures blank?
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const ask = async (method, where, body) => {
  const reply = await fetch('http://127.0.0.1:4444' + where, { method, ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  const { value } = await reply.json();
  if (!reply.ok) throw Error(`${method} ${where} ${JSON.stringify(value).slice(0, 300)}`);
  return value;
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const print = (name, from) => {
  const to = name + '.jpg';
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '60', '-Z', '900', from, '--out', to], { stdio: 'ignore' });
  console.log(`@@FILE ${to}\n${fs.readFileSync(to).toString('base64').replace(/.{1,8000}/g, '$&\n').trimEnd()}\n@@END`);
};
(async () => {
  const { sessionId, capabilities } = await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } });
  console.log(JSON.stringify(capabilities));
  const at = '/session/' + sessionId;
  const run = (script) => ask('POST', at + '/execute/sync', { script, args: [] });
  const see = async (name) => {
    fs.writeFileSync('a.png', Buffer.from(await ask('GET', at + '/screenshot'), 'base64'));
    print(name + '-driver', 'a.png');
    try { execFileSync('screencapture', ['-x', 'b.png']); print(name + '-screen', 'b.png'); } catch (error) { console.log(name, 'screencapture', String(error)); }
  };
  await ask('POST', at + '/window/rect', { x: 0, y: 0, width: 1000, height: 660 });
  fs.writeFileSync('dist/plain.html', '<!doctype html><body style="background:#fed"><h1>Plain page</h1><div style="width:200px;height:100px;background:red"></div><p style="position:relative;will-change:transform">A layer of its own</p><svg width="100" height="100"><circle cx="50" cy="50" r="40" fill="blue"/></svg>');
  await ask('POST', at + '/url', { url: process.env.NINEFOLD_URL + 'plain.html' });
  await wait(1500);
  await see('plain');
  for (const file of ['index.html?debug=1&found', 'painted.html?debug=1&found']) {
    await ask('POST', at + '/url', { url: process.env.NINEFOLD_URL + file });
    await wait(4000);
    await run(`localStorage.setItem('ninefold-opened','1'); localStorage.setItem('ninefold-settings', JSON.stringify({music:0,effects:0,still:true,tempo:'immediate'}))`);
    await ask('POST', at + '/refresh');
    await wait(5000);
    console.log(await run(`const s=document.querySelector('#screen'),c=getComputedStyle(s);return JSON.stringify({vis:document.visibilityState,focus:document.hasFocus(),inert:document.querySelector('#app').inert,op:c.opacity,view:c.visibility,clip:c.clipPath,filter:c.filter,body:getComputedStyle(document.body).opacity,top:document.elementFromPoint(400,300)?.outerHTML.slice(0,150),raf:typeof requestAnimationFrame,all:document.getAnimations().filter(a=>a.playState!=='finished').slice(0,8).map(a=>(a.animationName||a.transitionProperty)+':'+a.playState+':'+a.currentTime)})`));
    await see(file.split('.')[0]);
    await run(`document.querySelectorAll('*').forEach(e=>{e.style.setProperty('mix-blend-mode','normal','important');e.style.setProperty('filter','none','important');e.style.setProperty('will-change','auto','important')})`);
    await wait(800);
    await see(file.split('.')[0] + '-plainer');
  }
  await ask('DELETE', at);
})().catch((error) => { console.error(error); process.exit(1); });
