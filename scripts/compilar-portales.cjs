// Uso desde la raíz: node scripts/compilar-portales.cjs <dist de mind-ar 1.2.5>
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const catalog = require('../portales/obras.json');
const root = path.resolve(__dirname, '..');
const dist = path.resolve(process.argv[2] || 'node_modules/mind-ar/dist');
const output = path.join(root, catalog.targets);
const images = catalog.obras.map(item => item.imagen);
const videos = catalog.obras.map(item => item.video);
const routes = new Map([...images, ...videos].map(url => [url, path.join(root, url)]));
const types = { '.js': 'text/javascript', '.png': 'image/png', '.mp4': 'video/mp4' };
const server = http.createServer((req, res) => {
  if (req.url === '/') return res.end('<!doctype html><title>MindAR</title>');
  const file = routes.get(req.url) || (/^\/[\w.-]+\.js$/.test(req.url) && path.join(dist, req.url));
  if (!file || !fs.existsSync(file)) return res.writeHead(404).end();
  res.setHeader('Content-Type', types[path.extname(file)]);
  fs.createReadStream(file).pipe(res);
});

async function build() {
  if (!catalog.targets.match(/^\/portales\/assets\/targets\/[\w-]+\.mind$/) ||
      !images.length || new Set(images).size !== images.length ||
      new Set(catalog.obras.map(item => item.id)).size !== images.length) throw Error('Catálogo inválido');
  if (fs.existsSync(output)) throw Error('Usa un nombre .mind nuevo para evitar la caché');
  for (const file of routes.values()) fs.accessSync(file);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    page.on('pageerror', error => console.error(error.message));
    await page.goto('http://127.0.0.1:' + server.address().port);
    const result = await page.evaluate(async ({obras}) => {
      const {Compiler} = await import('/mindar-image.prod.js');
      const sources = [];
      for (const item of obras) {
        const img = new Image();
        img.src = item.imagen;
        await img.decode();
        const video = document.createElement('video');
        video.muted = true;
        video.preload = 'auto';
        await new Promise((resolve, reject) => {
          video.onloadeddata = resolve;
          video.onerror = () => reject(Error(item.video));
          video.src = item.video;
        });
        if (img.width !== item.ancho || img.height !== item.alto ||
            video.videoWidth * img.height !== video.videoHeight * img.width) throw Error('Proporción incorrecta ' + item.id);
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.canvas.width = 320;
        ctx.canvas.height = Math.round(320 * item.alto / item.ancho);
        const sample = source => {
          ctx.drawImage(source, 0, 0, 320, ctx.canvas.height);
          return ctx.getImageData(0, 0, 320, ctx.canvas.height).data;
        };
        const still = sample(img);
        const frame = sample(video);
        const mae = still.reduce((sum, v, i) => sum + Math.abs(v - frame[i]), 0) / (still.length * .75);
        if (mae > 6) throw Error('Revisa el inicio del video ' + item.id + ' MAE ' + mae);
        sources.push(img);
      }
      const compiler = new Compiler();
      await compiler.compileImageTargets(sources, () => {});
      const bytes = compiler.exportData();
      const targets = new Compiler().importData(bytes);
      if (targets.length !== obras.length) throw Error('Cantidad incorrecta');
      const stats = targets.map(({targetImage, matchingData, trackingData}, i) => {
        const matching = matchingData.reduce((n,d) => n + d.maximaPoints.length + d.minimaPoints.length, 0);
        const tracking = trackingData.map(d => d.points.length);
        if (!matching || tracking.some(n => !n) || !tracking.length ||
            targetImage.width !== obras[i].ancho || targetImage.height !== obras[i].alto) throw Error(obras[i].id);
        return {id: obras[i].id, matching, tracking};
      });
      const reader = new FileReader();
      const data = await new Promise(resolve => {
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(new Blob([bytes]));
      });
      return {stats, data};
    }, catalog);
    fs.writeFileSync(output, Buffer.from(result.data, 'base64'), {flag:'wx'});
    console.log(output, result.stats);
  } finally {
    await browser.close();
  }
}
build().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
