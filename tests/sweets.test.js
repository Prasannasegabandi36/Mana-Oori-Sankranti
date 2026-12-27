const {test} = require('node:test');
const assert = require('node:assert/strict');
const {batch,play} = require('../src/story/sweets.js');

test('laddus need three rolls apiece and use each topping once', () => {
  const game = batch(() => .25);
  const served = [];
  while (!game.done) {
    assert.equal(game.rolls,0);
    game.roll();
    game.roll();
    assert.equal(game.serve(game.order),false);
    game.roll();
    game.roll();
    assert.equal(game.rolls,3);
    served.push(game.order);
    assert.ok(game.serve(game.order));
  }
  assert.deepEqual(served.sort(),['Cashew','Pistachio','Raisin']);
  assert.equal(game.stars,3);
  assert.equal(game.serve('Cashew'),false);
});

test('a garnish miss costs one star per order and never prevents finishing', () => {
  for (let mistakes = 1; mistakes <= 3; mistakes++) {
    const game = batch();
    for (let n = 0; n < 3; n++) {
      game.roll(); game.roll(); game.roll();
      assert.equal(game.revealed,false);
      if (n < mistakes) {
        const wrong = game.order === 'Cashew' ? 'Raisin' : 'Cashew';
        assert.equal(game.serve(wrong),false);
        assert.equal(game.serve(wrong),false);
        assert.equal(game.revealed,true);
      }
      assert.equal(game.serve(game.order),true);
    }
    assert.equal(game.stars,Math.max(1,3-mistakes));
  }
});

test('a full circle around the bowl rolls one laddu, including across the angle boundary', () => {
  const stub = () => ({
    style:{}, classList:{toggle() {}}, focus() {}, setAttribute() {},
    firstElementChild:{}, lastElementChild:{}, setPointerCapture() {},
    getBoundingClientRect: () => ({left:0,top:0,width:200,height:200})
  });
  const bowl = stub(), picks = stub();
  const root = {
    querySelector: key => ({'.sw-bowl':bowl, '.sw-pick':picks})[key] || stub(),
    querySelectorAll: () => [stub(),stub(),stub()]
  };
  let tones = 0;
  const cleanup = play(root,{tone() { tones++; }});
  const point = a => ({isPrimary:true, button:0, pointerId:1,
    clientX:100+70*Math.cos(a), clientY:100+70*Math.sin(a)});
  bowl.onpointerdown(point(0));
  for (let k = 1; k <= 60; k++) bowl.onpointermove(point(-Math.PI*k/30));
  assert.equal(tones,3);
  assert.equal(picks.hidden,false);
  cleanup();
});
