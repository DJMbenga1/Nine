// One sheet of pictures for each screen check.cjs opened, and with --print, all of it into the log, where it
// can be read by someone who cannot download a run's files: each file as "@@FILE name", base64 lines, "@@END".
//   node scripts/resize/sheets.cjs <out folder> [--print] [--browser webkit]
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const [out] = process.argv.slice(2);
const browser = process.argv.includes('--browser') ? process.argv[process.argv.indexOf('--browser') + 1] : 'chromium';
(async () => {
  const app = await require('playwright')[browser].launch();
  const page = await app.newPage({ viewport: { width: 1640, height: 900 } });
  const files = [];
  for (const name of fs.readdirSync(out).filter((file) => file.endsWith('.json'))) {
    const report = JSON.parse(fs.readFileSync(path.join(out, name), 'utf8'));
    for (const [tag, { sizes }] of Object.entries(report)) {
      if (!sizes.length) continue;
      const cell = Math.floor(1640 / Math.min(4, sizes.length)) - 10;
      await page.setContent(`<body style="margin:4px;background:#345;color:#fff;font:13px monospace;display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start">${sizes.map((row) =>
        `<figure style="margin:0;width:${cell}px"><figcaption>${row.size} → ${row.page.slice(0, 2).join('x')}</figcaption><img style="max-width:${cell}px;max-height:${cell}px" src="data:image/jpeg;base64,${fs.readFileSync(row.shot).toString('base64')}"></figure>`).join('')}`);
      await page.waitForFunction(() => [...document.images].every((image) => image.complete));
      const sheet = path.join(out, `${tag}.sheet.jpg`);
      await page.screenshot({ path: sheet, type: 'jpeg', quality: 62, fullPage: true });
      files.push(sheet);
    }
    files.push(path.join(out, name));
  }
  await app.close();
  if (!process.argv.includes('--print')) return;
  for (const file of files) {
    const data = file.endsWith('.json') ? zlib.gzipSync(fs.readFileSync(file)) : fs.readFileSync(file);
    console.log(`@@FILE ${path.basename(file)}${file.endsWith('.json') ? '.gz' : ''}`);
    console.log(data.toString('base64').replace(/.{1,8000}/g, '$&\n').trimEnd());
    console.log('@@END');
  }
})().catch((error) => { console.error(error); process.exit(1); });
