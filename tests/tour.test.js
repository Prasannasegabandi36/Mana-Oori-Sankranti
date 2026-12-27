const {test} = require('node:test');
const assert = require('node:assert/strict');
const {load,scorecard,pattern} = require('../src/story/tour.js');

const key = 'rangoliverse-tour-v1';
const empty = {pallu:0,sweets:0,ratham:0};
const full = {pallu:3,sweets:3,ratham:3};

function memory(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: name => values.get(name) ?? null,
    setItem: (name,value) => values.set(name,String(value))
  };
}

test('damaged saves fall back to the default dye and valid stars only', () => {
  for (const raw of [null, 'not JSON', '[]']) {
    const card = scorecard(memory({[key]:raw}));
    assert.deepEqual(card.best,empty);
    assert.equal(card.dye,'Lotus');
  }
  const best = {pallu:'3',sweets:2,ratham:4,extra:3};
  assert.deepEqual(load({best,dye:'unknown'}), {best:{...empty,sweets:2},dye:'Lotus'});
});

test('a win repairs malformed JSON in the tour save', () => {
  const storage = memory({[key]:'{"best":'});
  const card = scorecard(storage);
  assert.equal(card.temporary,false);
  card.record('ratham',2);
  assert.equal(card.temporary,false);
  assert.deepEqual(scorecard(storage).best,{...empty,ratham:2});
});

test('missing or blocked storage still allows a full tour in memory', () => {
  const blocked = {getItem() {throw new Error('Storage denied');}};
  for (const storage of [undefined,blocked]) {
    const card = scorecard(storage);
    assert.equal(card.temporary,true);
    for (const stop of Object.keys(full)) card.record(stop,3);
    card.choose('Peacock');
    assert.equal(card.temporary,true);
    assert.equal(card.total,9);
    assert.equal(card.next,undefined);
    assert.equal(card.dye,'Peacock');
  }
});

test('a failed write keeps scores until the next successful save', () => {
  const storage = memory();
  const card = scorecard(storage);
  const write = storage.setItem;
  storage.setItem = () => {throw new Error('Quota exceeded');};
  card.record('pallu',3);
  assert.equal(card.temporary,true);
  assert.equal(card.total,3);
  storage.setItem = write;
  card.record('sweets',1);
  assert.equal(card.temporary,false);
  assert.deepEqual(scorecard(storage).best,{pallu:3,sweets:1,ratham:0});
});

test('out-of-order visits and replays preserve each best and suggest the first unfinished day', () => {
  const card = scorecard(memory());
  card.record('ratham',2);
  card.record('ratham',1);
  for (const n of [-1,0,2.5,'3',4]) card.record('pallu',n);
  card.record('unlisted',3);
  assert.equal(card.next,'pallu');
  assert.equal(card.total,2);
  card.record('pallu',1);
  assert.equal(card.next,'sweets');
  card.record('pallu',3);
  card.record('sweets',1);
  const snapshot = card.best;
  snapshot.ratham = 0;
  assert.deepEqual(card.best,{pallu:3,sweets:1,ratham:2});
  assert.equal(card.total,6);
  assert.equal(card.next,undefined);
});

test('two tabs merge their highest scores without touching story or village saves', () => {
  const other = {'rangoliverse-story-v1':'{"chapter":2}', 'rangoliverse-village-v2':'{"stars":[3]}'};
  const storage = memory(other);
  const first = scorecard(storage), second = scorecard(storage);
  first.record('ratham',3);
  second.record('ratham',1);
  second.record('sweets',2);
  first.record('pallu',1);
  assert.deepEqual(scorecard(storage).best,{pallu:1,sweets:2,ratham:3});
  for (const [name,value] of Object.entries(other)) assert.equal(storage.getItem(name),value);
});

test('only named tour dyes persist, each producing distinct artwork', () => {
  const storage = memory(), card = scorecard(storage), designs = new Set();
  for (const name of ['Peacock','Marigold','Lotus']) {
    card.choose(name);
    for (const bad of ['lotus','#cc0000',null]) card.choose(bad);
    assert.equal(card.dye,name);
    assert.equal(scorecard(storage).dye,name);
    designs.add(pattern(full,card.dye));
  }
  assert.equal(designs.size,3);
});

test('each day unlocks its own layer and additional stars add detail', () => {
  const motifs = new Set();
  for (const day of Object.keys(empty)) {
    const svg = n => pattern({[day]:n},'Lotus');
    const detail = n => svg(n).match(/<(path|circle)\b/g).length;
    assert.notEqual(svg(1),svg(0));
    motifs.add(svg(1));
    assert.ok(detail(3)>detail(2) && detail(2)>detail(1));
  }
  assert.equal(motifs.size,3);
});

test('the photo SVG uses fixed geometry and colours even with untrusted save values', () => {
  const payload = '"><image href="external.svg" onload="alert(1)"/>';
  const svg = pattern({pallu:payload,sweets:2,ratham:[3]},payload);
  assert.equal(svg,pattern({...empty,sweets:2},'Lotus'));
  assert.match(svg,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg".*<\/svg>$/s);
  assert.doesNotMatch(svg,/<(?:image|script|foreignObject)\b|\s(?:href|on\w+)=|url\(|NaN|undefined/i);
});
