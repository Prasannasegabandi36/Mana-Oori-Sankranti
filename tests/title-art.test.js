const {test} = require('node:test');
const assert = require('node:assert/strict');
const {load, place, select} = require('../src/title-art.js');

const drawing = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const storyKey = 'rangoliverse-story-v1';
const story = JSON.stringify({v:1, chapter:2, done:['pallu','sweets']});

function memory(initial = {}) {
  const values = new Map(Object.entries({[storyKey]:story, ...initial}));
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

test('an older drawing stays available while the two girls appear by default', () => {
  const storage = memory({'courtyard-art':drawing});
  assert.deepEqual(load(storage), {url:drawing, personal:false});
  assert.equal(storage.getItem('courtyard-art'), drawing);
});

test('switching between the festival and personal designs preserves the drawing and story', () => {
  const storage = memory({'courtyard-art':drawing});
  for (const personal of [true, false, true]) {
    select(storage, personal);
    assert.deepEqual(load(storage), {url:drawing, personal});
    assert.equal(storage.getItem(storyKey), story);
  }
});

test('placing a new design selects it on the next visit', () => {
  const storage = memory();
  assert.deepEqual(load(storage), {url:'', personal:false});
  place(storage, drawing);
  assert.equal(storage.getItem('courtyard-view'), 'mine');
  assert.deepEqual(load(storage), {url:drawing, personal:true});
  assert.equal(storage.getItem(storyKey), story);
});

test('a saved preference cannot display missing, remote or non-PNG artwork', () => {
  for (const url of ['', 'https://example.invalid/picture.png', 'data:image/svg+xml;base64,PHN2Zy8+']) {
    const storage = memory({'courtyard-view':'mine', 'courtyard-art':url});
    assert.deepEqual(load(storage), {url:'', personal:false});
  }
});

test('blocked storage falls back to the festival scene', () => {
  const blocked = {getItem() { throw new Error('Storage access denied'); }};
  assert.deepEqual(load(blocked), {url:'', personal:false});
});
