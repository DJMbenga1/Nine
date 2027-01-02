// The downloaded Mac app, its full screen turned on and off with the game's own key and with the menu's shortcut.
import { spawn, execSync } from 'node:child_process';
const zz = ms => new Promise(r => setTimeout(r, ms));
const app = spawn(process.argv[2], ['--remote-debugging-port=9333'], { stdio: 'inherit' });
let t; for (let i = 0; i < 60 && !t; i++) { await zz(1000); t = await fetch('http://127.0.0.1:9333/json').then(r => r.json()).then(l => l.find(x => x.type === 'page')).catch(() => null); }
if (!t) throw Error('no page');
console.log('page', t.url);
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); let id = 0; const wait = new Map();
ws.onmessage = m => { const d = JSON.parse(m.data); wait.get(d.id)?.(d); };
const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result?.exceptionDetails) throw Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
const state = () => ev(`JSON.stringify({ full: ninefoldDesktop.isFullscreen(), inner: [innerWidth, innerHeight], screen: [screen.width, screen.height], build: document.querySelector('meta[name=ninefold-build]')?.content, label: [...document.querySelectorAll('[data-act="set-fullscreen"]')].map(b => b.innerText.trim()).join('/') })`);
await zz(8000);
for (let i = 0; i < 6 && !await ev(`!!document.querySelector('[data-act="set-fullscreen"]')`); i++) { // past the opening film, to where the key is
  console.log('keys:', await ev(`[...document.querySelectorAll('button')].filter(b => b.checkVisibility()).map(b => b.dataset.act || b.innerText.trim()).join(' ')`));
  await ev(`(document.querySelector('[data-act="skip-film"],[data-act="skip"],[data-act="menu-settings"],[data-act="settings"]') || document.body).click()`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await zz(2500);
}
const shot = n => { try { execSync(`screencapture -x ${n}.png`); } catch (e) { console.log('no picture', String(e).slice(0, 80)); } };
const press = () => ev(`(() => { const k = document.querySelector('[data-act="set-fullscreen"]'); if (k) k.click(); else ninefoldDesktop.setFullscreen(!ninefoldDesktop.isFullscreen()); return k ? 'by the key' : 'by the bridge'; })()`);
const out = []; const look = async n => { const s = JSON.parse(await state()); console.log(n, JSON.stringify(s)); out.push(s); shot(n.replace(/\W+/g, '-')); return s; };
await look('at first'); console.log(await press()); await zz(5000); const on = await look('turned on');
await press(); await zz(5000); const off = await look('turned off');
await press(); await zz(5000); const again = await look('on again'); await press(); await zz(5000);
const fills = s => s.full && s.inner[0] === s.screen[0] && s.inner[1] >= s.screen[1] - 40;
console.log(fills(on) && !off.full && fills(again) ? 'FULL SCREEN WORKS' : 'FULL SCREEN FAILS');
app.kill(); await zz(1500); process.exit(0);
