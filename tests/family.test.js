const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const { cast, load, award, turn, scorecard } = require('../src/family.js');

const read = path => readFileSync(resolve(__dirname, '..', path));
const designs = runInNewContext(read('src/designs.js') + '\nMuggulu');
const fills = [...designs[1].colors].reverse();

test('older village saves retain stars and the placed muggu', () => {
  const legacy = { stars: [0, 3, 0, 2, 1, 0], art: { id: 1, fills } };
  assert.deepEqual(load(legacy, designs), { ...legacy, order: [1, 3, 4], feast: 0 });
});

test('invalid scores and duplicate invitations cannot inflate the team total', () => {
  const save = load({
    stars: [4, 2, '3', -1, 1, 3, 2], order: [5, 5, -1, 0, '1', 6, 4], feast: 5
  }, designs);
  assert.deepEqual(save.stars, [0, 2, 0, 0, 1, 3]);
  assert.deepEqual(save.order, [5, 4, 1]);
  assert.deepEqual(scorecard(save), [5, 1]);
  assert.equal(save.feast, 0);
});

test('discard artwork with unknown designs, missing zones or malformed colours', () => {
  for (const art of [{ id: 99, fills }, { id: 1, fills: [] },
    { id: 1, fills: ['invalid', ...fills.slice(1)] }]) {
    assert.equal(load({ art }, designs).art, null);
  }
});

test('new guests alternate players, while replays keep the original player and best score', () => {
  const save = load(null, designs);
  assert.equal(turn(save), 1);
  award(save, 4, 2);
  assert.equal(turn(save), 2);
  award(save, 4, 1);
  assert.equal(turn(save), 2);
  assert.deepEqual(scorecard(save), [2, 0]);
  award(save, 1, 1);
  award(save, 5, 2);
  award(save, 4, 3);
  save.feast = 3;
  const resumed = load(JSON.parse(JSON.stringify(save)), designs);
  assert.deepEqual(resumed, save);
  assert.deepEqual(resumed.order, [4, 1, 5]);
  assert.equal(turn(resumed), 2);
  assert.deepEqual(scorecard(resumed), [5, 1]);
});

test('a full two-player round leaves solo progress untouched', () => {
  const solo = load(null, designs);
  const team = load(null, designs);
  cast.forEach((_, i) => award(team, i, 3));
  assert.deepEqual(scorecard(team), [9, 9]);
  assert.deepEqual(solo, load(null, designs));
});

test('offline family portrait includes the current images for all six guests and Tara', () => {
  const window = {};
  runInNewContext(read('assets/postcard-sources.js').toString(), { window });
  const sprites = cast.map(person => person.src);
  assert.equal(new Set(sprites).size, 6);
  for (const path of [...sprites, 'assets/tara.svg', 'assets/village.webp', 'assets/bloom.svg']) {
    const packed = window.postcardSources[path.slice('assets/'.length)];
    const type = path.endsWith('.svg') ? 'svg+xml' : 'webp';
    assert.ok(packed === 'data:image/' + type + ';base64,' + read(path).toString('base64'),
      'Run node tools/pack-postcard.js to refresh ' + path);
  }
});
