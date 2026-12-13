/*
 * The press kit's key art, drawn from the game's own art: the last held frame of the prelude (the
 * Shopkeeper at his counter, his wares in the air, the name struck across the counter), framed anew
 * for each size a store, a feed or a press page asks for.
 *   node scripts/press/keyart.cjs [outDir=public/press/art] [name ...]
 * It bundles scripts/prelude/film.ts as make.sh does, so the pictures follow src/art.
 */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const root = path.resolve(__dirname, '../..');
const [outArg, ...only] = process.argv.slice(2);
const OUT = path.resolve(outArg || path.join(root, 'public/press/art'));

/** The moment of the film that is held: every ware in the air, his note written, before the fade. */
const T = 10.5;

/**
 * Each format: its size in pixels, the part of the film's 1600 × 900 stage it shows (x, y, width,
 * height, cropped to fill), whether his note stays (and where, if it moves), and whether the line
 * "A solitaire of mills" is set under the name.
 */
const FORMATS = [
  { name: 'keyart-1920x1080', w: 1920, h: 1080, view: [0, 0, 1600, 900], slip: true },
  { name: 'keyart-3840x2160', w: 3840, h: 2160, view: [0, 0, 1600, 900], slip: true },
  { name: 'social-card-1200x630', w: 1200, h: 630, view: [0, 22, 1600, 840], slip: true },
  { name: 'capsule-920x430', w: 920, h: 430, view: [-40, 70, 1680, 785], slip: false },
  { name: 'banner-1500x500', w: 1500, h: 500, view: [-430, 70, 2460, 820], slip: false, tagline: { x: 1600, y: 560, size: 52 } },
  { name: 'square-1080x1080', w: 1080, h: 1080, view: [330, 0, 940, 940], slip: false },
  { name: 'portrait-1080x1350', w: 1080, h: 1350, view: [330, -235, 940, 1175], slip: { dx: -440, dy: -300 }, tagline: { x: 800, y: 905, size: 40 } },
];

function bundle(work) {
  execFileSync(path.join(root, 'node_modules/.bin/esbuild'), [
    path.join(root, 'scripts/prelude/film.ts'), '--bundle', '--format=iife', '--platform=browser',
    `--outfile=${path.join(work, 'film.js')}`, '--log-level=warning',
  ], { stdio: 'inherit' });
  const html = fs.readFileSync(path.join(__dirname, 'keyart.html'), 'utf8').replace(/%FONTS%/g, `file://${path.join(root, 'node_modules')}`);
  fs.writeFileSync(path.join(work, 'keyart.html'), html);
  return path.join(work, 'keyart.html');
}

/** Runs in the page: takes the letterbox away, frames the stage, and places the note and the line. */
function frame(f) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('stage');
  // The film's two letterbox bars are the only unnamed rectangles a bar's height tall.
  [...svg.children].filter((el) => el.tagName === 'rect' && !el.id && Number(el.getAttribute('height')) < 100).forEach((el) => el.remove());
  svg.setAttribute('viewBox', f.view.join(' '));
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  const slip = document.getElementById('slipWrap');
  if (!f.slip) slip.remove();
  else if (typeof f.slip === 'object') slip.setAttribute('transform', `translate(${f.slip.dx} ${f.slip.dy})`);
  if (f.tagline) {
    const text = document.createElementNS(NS, 'text');
    text.setAttribute('x', String(f.tagline.x));
    text.setAttribute('y', String(f.tagline.y));
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('font-family', 'IM Fell English SC');
    text.setAttribute('font-size', String(f.tagline.size));
    text.setAttribute('letter-spacing', String(f.tagline.size * 0.12));
    text.setAttribute('fill', '#ecd08a');
    text.textContent = 'A solitaire of mills';
    const shadow = text.cloneNode(true);
    shadow.setAttribute('fill', '#17120d');
    shadow.setAttribute('transform', 'translate(3 4)');
    svg.append(shadow, text);
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const work = process.env.KEYART_WORK || fs.mkdtempSync(path.join(os.tmpdir(), 'ninefold-keyart-'));
  const page0 = bundle(work);
  const browser = await chromium.launch();
  const errors = [];
  for (const f of FORMATS) {
    if (only.length && !only.includes(f.name)) continue;
    const page = await browser.newPage({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('file://' + page0);
    await page.evaluate(() => window.ready);
    await page.evaluate((t) => window.render(t), T);
    await page.evaluate(frame, f);
    await page.evaluate(() => document.fonts.ready);
    const file = path.join(OUT, `${f.name}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 90 });
    console.log(`saved ${path.relative(process.cwd(), file)}`);
    await page.close();
  }

  // The name alone, in the devices' gold on nothing, for anyone setting it on their own page.
  if (!only.length || only.includes('wordmark')) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
    await page.goto('file://' + page0);
    await page.evaluate(() => window.ready);
    await page.evaluate((t) => window.render(t), T);
    const size = await page.evaluate(() => {
      const svg = document.getElementById('stage');
      // Everything but the name is put away: the room, the counter, its plate and the film's bars.
      [...svg.children].forEach((el) => { if (el.tagName !== 'defs' && el.id !== 'cam') el.setAttribute('display', 'none'); });
      [...document.getElementById('cam').children].forEach((el) => { if (el.id !== 'title') el.setAttribute('display', 'none'); });
      // At 1600 × 900 one pixel of the window is one unit of the stage.
      const box = document.getElementById('title').getBoundingClientRect();
      const pad = 24;
      const view = [box.x - pad, box.y - pad, box.width + pad * 2, box.height + pad * 2];
      svg.setAttribute('viewBox', view.join(' '));
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      return { width: Math.round(view[2]), height: Math.round(view[3]) };
    });
    await page.setViewportSize(size);
    const file = path.join(OUT, 'wordmark.png');
    await page.screenshot({ path: file, omitBackground: true });
    console.log(`saved ${path.relative(process.cwd(), file)}`);
    await page.close();
  }

  await browser.close();
  if (errors.length) {
    console.error('page errors:', errors);
    process.exit(1);
  }
})();
