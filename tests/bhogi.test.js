const {test} = require('node:test');
const assert = require('node:assert/strict');
const {tray} = require('../src/story/bhogi.js');

for (const names of [['Siri','Balu'],['Balu','Siri']]) {
  test('a full tray welcomes '+names.join(' then '), () => {
    const m = tray();
    assert.equal(m.bless(names[0]),false);
    assert.ok(m.add('Regi pallu'));
    assert.equal(m.add('Regi pallu'),false);
    for (const item of ['Sugarcane','Coins','Petals']) assert.ok(m.add(item));
    assert.equal(m.count,4);
    assert.ok(m.full);
    assert.ok(m.bless(names[0]));
    assert.equal(m.bless(names[0]),false);
    assert.equal(m.stars,0);
    assert.ok(m.bless(names[1]));
    assert.ok(m.complete);
    assert.equal(m.stars,3);
  });
}
test('tray hints and wrong items count, yet both children can still be blessed', () => {
  const m = tray();
  assert.equal(m.add('Spool'),false);
  m.hint();
  for (const item of ['Sugarcane','Coins','Petals','Regi pallu']) m.add(item);
  assert.equal(m.add('Kite'),false);
  assert.equal(m.bless('Unknown'),false);
  m.bless('Siri'); m.bless('Balu');
  assert.equal(m.stars,1);
});
