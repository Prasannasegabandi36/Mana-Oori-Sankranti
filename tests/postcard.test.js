const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');

const read = name => readFileSync(resolve(__dirname, '..', name), 'utf8');
const source = read('src/postcard.js');
const muggu = runInNewContext(read('src/designs.js') + '\nMuggulu[0].draw()');
const bundled = {};
runInNewContext(read('assets/postcard-sources.js'), {window:bundled});
const assetNames = new Map(Object.entries(bundled.postcardSources).map(([path, url]) => [url,path]));

// Record the inputs to the browser's PNG encoder. Keep the drawing and
// greeting logic real, including the restore that clears a previous greeting.
function studio(protocol = 'https:', unavailable = '') {
  const loaded = [], drawn = [], frames = [];
  const window = protocol === 'file:' ? bundled : {};
  class Image {
    set src(url) {
      const file = assetNames.get(url);
      const custom = url.startsWith('data:image/svg+xml') && !file;
      if (protocol === 'file:') assert.ok(file || custom, 'Offline postcard requested a file URL');
      this.path = file || (custom ? 'custom muggu' : url.replace(/^assets\//, ''));
      loaded.push(this.path);
      queueMicrotask(() => !file && this.path === unavailable ? this.onerror() : this.onload());
    }
  }
  const noop = () => {};
  const gradient = () => ({addColorStop:noop});
  let text = [];
  const ctx = {
    scale:noop, translate:noop, rotate:noop, save:noop, restore:noop,
    beginPath:noop, ellipse:noop, moveTo:noop, bezierCurveTo:noop,
    fill:noop, stroke:noop, strokeRect:noop,
    createRadialGradient:gradient, createLinearGradient:gradient,
    drawImage(image) { drawn.push(image.path); },
    fillText(line) { text.push(line); },
    getImageData() { return text.slice(); },
    putImageData(saved) { text = saved.slice(); }
  };
  const canvas = {
    getContext(kind) { assert.equal(kind,'2d'); return ctx; },
    toBlob(callback, type) {
      frames.push({width:this.width, height:this.height, type, text:text.slice()});
      queueMicrotask(() => callback(this.fail ? null : new Blob(['encoded'], {type})));
    }
  };
  const document = {
    createElement(tag) {
      if (tag === 'script') return {};
      assert.equal(tag,'canvas');
      return canvas;
    },
    head:{appendChild(script) {
      assert.equal(script.src, 'assets/postcard-sources.js');
      window.postcardSources = bundled.postcardSources;
      queueMicrotask(() => script.onload());
    }},
    fonts:{load:async () => []}
  };
  const prepare = runInNewContext(source + '\npreparePostcard', {
    window, document, location:{protocol}, Image, setTimeout, clearTimeout
  });
  return {prepare, loaded, drawn, frames, canvas};
}

for (const protocol of ['https:', 'file:']) {
  for (const reunited of [false, true]) {
    test(protocol + (reunited ? ' reunion' : ' village') + ' photo includes each guest once and exports a full HD PNG', async () => {
      const {prepare, drawn, frames} = studio(protocol);
      const render = await prepare(reunited ? muggu : '', reunited);
      const photo = await render();
      assert.ok(photo instanceof Blob);
      assert.equal(photo.type, 'image/png');
      assert.equal(frames.length, 1);
      const {width, height, type} = frames[0];
      assert.deepEqual({width, height, type}, {width:1920, height:1080, type:'image/png'});
      const guests = ['amma','nanna','thatha','ammamma','arjun','meera','siri','balu'];
      if (reunited) guests.push('raghu');
      const people = drawn.filter(path => path === 'tara.svg' || path.startsWith('people/'));
      assert.deepEqual(people.sort(), ['tara.svg', ...guests.map(name => 'people/'+name+'.svg')].sort());
      assert.ok(drawn.includes('village.webp'));
      assert.ok(drawn.includes(reunited ? 'custom muggu' : 'bloom.svg'));
    });
  }
}

test('editing and clearing a 32-character greeting reuses the painted scene', async () => {
  const {prepare, loaded, drawn, frames} = studio();
  const render = await prepare(muggu, true);
  const first = 'From Tara and Meera';
  await render(first);
  const sources = loaded.slice(), images = drawn.slice();
  const limit = 'A'.repeat(31) + '🌼';
  await render(limit + 'extra');
  await render('');
  assert.ok(frames[0].text.includes(first));
  assert.ok(frames[1].text.includes(limit));
  assert.ok(!frames[1].text.includes(first));
  assert.ok(!frames[2].text.includes(limit));
  assert.deepEqual(loaded, sources);
  assert.deepEqual(drawn, images);
});

test('a null PNG fails cleanly and the same photo can be rendered again', async () => {
  const {prepare, canvas} = studio();
  const render = await prepare('', true);
  canvas.fail = true;
  await assert.rejects(render('First attempt'));
  canvas.fail = false;
  assert.equal((await render('Retry')).type, 'image/png');
});

test('a missing hosted sprite is recovered from the offline artwork', async () => {
  const path = 'people/raghu.svg';
  const {prepare, loaded, drawn} = studio('https:', path);
  const render = await prepare(muggu, true);
  await render();
  assert.equal(loaded.filter(name => name === path).length, 2);
  assert.equal(drawn.filter(name => name === path).length, 1);
});

test('a broken custom muggu still allows a portrait with the default flower', async () => {
  const {prepare, drawn} = studio('https:', 'custom muggu');
  const render = await prepare(muggu, true);
  assert.equal((await render()).type, 'image/png');
  assert.ok(drawn.includes('bloom.svg'));
});
