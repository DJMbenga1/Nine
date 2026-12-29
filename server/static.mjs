// Only serve files in the compiled game, never the repository or the database.
import { createReadStream, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
const root = resolve('dist');
const mime = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml',
  '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg', '.woff2':'font/woff2', '.woff':'font/woff',
  '.mp3':'audio/mpeg', '.mp4':'video/mp4', '.webm':'video/webm', '.json':'application/json', '.wav':'audio/wav' };
export function serve(path,res) {
  const file = resolve(root,'.'+decodeURIComponent(path==='/'?'/index.html':path));
  const type = mime[extname(file)];
  if (!file.startsWith(root+sep) || !type || !statSync(file,{throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff'});
  createReadStream(file).on('error',()=>res.destroy()).pipe(res);
}
