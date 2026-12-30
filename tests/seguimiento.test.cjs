const test = require('node:test');
const assert = require('node:assert/strict');

test('reinicio, reconocimiento múltiple, ocultación y promesas tardías', async t => {
  const { controlarObras } = await import('../portales/seguimiento.mjs');
  let comprobar;
  global.window = Object.assign(new EventTarget(), {
    setInterval(fn) { comprobar = fn; }
  });
  global.document = Object.assign(new EventTarget(), {hidden:false});
  t.after(() => {
    delete global.window;
    delete global.document;
  });
  function crear() {
    const ancla = Object.assign(new EventTarget(), {object3D:{visible:false}});
    const video = Object.assign(new EventTarget(), {
      paused:true, currentTime:8,
      pause() { this.paused = true; },
      async play() { this.paused = false; }
    });
    return {
      ancla, video, plano:{setAttribute(key,value){this[key]=value;}},
      ver(flag) {
        ancla.object3D.visible = flag;
        ancla.dispatchEvent(new Event(flag ? 'targetFound' : 'targetLost'));
      }
    };
  }
  const a = crear(), b = crear();
  let visible;
  controlarObras([a,b], item => visible = item, () => visible = null, () => {});
  a.ver(true);
  await Promise.resolve();
  assert.equal(visible,a);
  assert.equal(a.video.currentTime,0);
  a.video.currentTime = 7;
  a.ver(true);
  assert.equal(a.video.currentTime,7);
  a.ancla.object3D.visible = false;
  comprobar();
  assert.equal(a.video.paused,true);
  assert.equal(a.plano.visible,false);
  a.ver(true);
  assert.equal(a.video.currentTime,0);
  let completar;
  b.video.play = () => new Promise(resolve => completar = resolve);
  b.ver(true);
  a.ver(false);
  assert.equal(a.video.paused,true);
  b.ver(false);
  a.ver(true);
  completar();
  await Promise.resolve();
  assert.equal(visible,a);
  assert.equal(b.plano.visible,false);
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(a.video.paused,true);
  assert.equal(visible,null);
  document.hidden = false;
  comprobar();
  await Promise.resolve();
  assert.equal(visible,a);
});
