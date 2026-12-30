const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('Portales existe como ruta independiente y completa', () => {
  for (const relative of [
    'portales/index.html', 'portales/styles.css', 'portales/app.js',
    'portales/assets/targets/portal-01-target.png',
    'portales/assets/targets/portal-01.mind',
    'portales/assets/targets/portal-01-cactus-target.png',
    'portales/assets/targets/portal-01-cactus.mind',
    'portales/assets/video/portal-01-web.mp4'
  ]) assert.ok(fs.existsSync(path.join(root, relative)), relative);
  for (const mind of ['portal-01.mind', 'portal-01-cactus.mind']) {
    assert.ok(fs.statSync(path.join(root, 'portales/assets/targets', mind)).size > 100000, mind);
  }
  const videoSize = fs.statSync(path.join(root, 'portales/assets/video/portal-01-web.mp4')).size;
  assert.ok(videoSize >= 3000000 && videoSize <= 5000000);
});

test('Portales no se anuncia desde la web pública ni el sitemap', () => {
  assert.doesNotMatch(read('index.html'), /href=["'][^"']*portales/i);
  assert.doesNotMatch(read('sitemap.xml'), /portales/i);
});

test('Portales solicita no indexación en HTML y Vercel', () => {
  const html = read('portales/index.html');
  assert.match(html, /name="robots" content="noindex, nofollow, noarchive, nosnippet"/);
  const config = JSON.parse(read('vercel.json').replace(/^\uFEFF/, ''));
  const sources = config.headers.map(item => item.source);
  assert.ok(sources.includes('/portales'));
  assert.ok(sources.includes('/portales/(.*)'));
  const values = config.headers.flatMap(item => item.headers).filter(item => item.key === 'X-Robots-Tag').map(item => item.value);
  assert.ok(values.every(value => value.includes('noindex')));
});

test('el catálogo vincula videos con láminas y un paquete de seguimiento', () => {
  const { targets, obras } = JSON.parse(read('portales/obras.json'));
  assert.ok(obras.length);
  assert.equal(new Set(obras.map(item => item.id)).size, obras.length);
  assert.ok(fs.statSync(path.join(root, targets)).size > 100000);
  for (const { imagen, video, ancho, alto } of obras) {
    assert.match(imagen, /^\/portales\/assets\/targets\//);
    assert.match(video, /^\/portales\/assets\/video\//);
    assert.ok(fs.existsSync(path.join(root, video)));
    const png = fs.readFileSync(path.join(root, imagen));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [ancho, alto]);
  }
});

test('la cámara se solicita al abrir la ruta y se comparte entre marcos', () => {
  const app = read('portales/app.js');
  const styles = read('portales/styles.css');
  assert.doesNotMatch(app, /\.getUserMedia\(/);
  assert.equal(app.match(/sistema\.start\(\)/g)?.length, 1);
  assert.match(app, /obras\.map\(montarObra\)[\s\S]*startExperience\(\);/);
  assert.match(app, /arReady/);
  assert.doesNotMatch(app, /await resourceExists/);
  assert.match(styles, /\.panel[^}]*overflow-y:auto/);
  assert.match(styles, /@media \(max-height:650px\)/);
});

test('rutas absolutas, acceso directo y reproducción automática inline', () => {
  const html = read('portales/index.html');
  const app = read('portales/app.js');
  assert.match(html, /id="start-button"[^>]+hidden/);
  assert.doesNotMatch(html, />Entrar<|<form/);
  assert.doesNotMatch(html, /play-button|Reproducir obra/);
  assert.doesNotMatch(html, /(?:href|src)="\.\//);
  assert.match(app, /defaultMuted/);
  assert.match(app, /playsInline/);
  assert.match(app, /preload = indice === 0/);
  assert.match(app, /targetIndex: /);
});
