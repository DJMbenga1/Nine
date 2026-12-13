// Renders scenes of the score to WAV files, in Chromium's own audio engine.
// Usage: node render.cjs <render.html> <jobs.json> <outDir>
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

function wav(pcm, rate) {
  const data = Buffer.from(pcm, 'base64');
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVE', 8);
  head.write('fmt ', 12); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
  head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

(async () => {
  const [html, jobsFile, outDir] = process.argv.slice(2);
  const jobs = JSON.parse(fs.readFileSync(jobsFile, 'utf8'));
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.resolve(html));
  for (const [name, job] of Object.entries(jobs)) {
    const result = await page.evaluate((j) => window.renderMusic(j), job);
    fs.writeFileSync(path.join(outDir, `${name}.wav`), wav(result.pcm, 44100));
    fs.writeFileSync(path.join(outDir, `${name}.bars.txt`), result.bars.join('\n'));
    console.log(`${name}: peak ${(20 * Math.log10(result.peak || 1e-9)).toFixed(1)} dBFS, ${result.bars.length} bars`);
  }
  await browser.close();
  if (errors.length) {
    console.error('page errors:', errors);
    process.exit(1);
  }
})();
