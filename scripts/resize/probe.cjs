// Temporary: what this Safari gives back for a painted canvas.
const drivers = require('./drivers.cjs');
(async () => {
  const d = await drivers.safari({ url: process.env.NINEFOLD_URL });
  await d.load('painted', {});
  await d.run(() => {
    const out = window.__out = { agent: navigator.userAgent, css: getComputedStyle(document.documentElement).getPropertyValue('--tex-label') };
    for (const [name, size, options] of [['small', 64], ['tile', 512], ['cpu', 512, { willReadFrequently: true }]]) {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d', options); g.fillStyle = '#c9b48a'; g.fillRect(0, 0, size, size);
      const data = c.toDataURL('image/png');
      out[name] = { url: data.slice(0, 40), length: data.length, pixel: [...g.getImageData(5, 5, 1, 1).data] };
    }
    const image = new Image();
    image.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0); out.tile2 = { w: image.naturalWidth, pixel: [...g.getImageData(3, 3, 1, 1).data] }; };
    image.onerror = () => { out.tile2 = 'error'; };
    image.src = out.css.replace(/^\s*url\("?|"?\)\s*$/g, '');
  });
  await new Promise((done) => setTimeout(done, 1500));
  console.log(JSON.stringify(await d.run(() => window.__out), null, 1));
  await d.close();
})().catch((error) => { console.error(error); process.exit(1); });
