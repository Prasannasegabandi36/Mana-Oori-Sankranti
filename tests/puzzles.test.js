const {test} = require('node:test');
const assert = require('node:assert/strict');
const {levels, count, score} = require('../src/puzzles.js');

const targets = [3,4,4,3,5,7,5,7,8];
const reached = [8,128,128,256,1024,65536,4096,65536,4096];

for (const l of levels) {
  test(l.name+' has a reversible path from every reachable state', () => {
    assert.equal(l.par, targets[l.id]);
    assert.equal(l.distance[l.goal], 0);
    assert.equal(l.distance[l.start], l.par);
    assert.equal(count(l.goal), l.size);
    assert.equal(l.moves.length, l.size);
    let checked = 0;
    for(let s = 0; s <= l.goal; s++) {
      const d = l.distance[s];
      if (d < 0) continue;
      checked++;
      if (s !== l.goal) {
        assert.ok(d > 0);
        const hint = l.hint(s);
        assert.ok(hint >= 0 && hint < l.size);
        assert.equal(l.distance[s ^ l.moves[hint]], d - 1);
      }
      for (const mask of l.moves) {
        const next = s ^ mask;
        assert.notEqual(s, next);
        assert.equal(next ^ mask, s);
        assert.ok(l.distance[next] >= 0);
        assert.ok(Math.abs(d - l.distance[next]) <= 1);
      }
    }
    assert.equal(checked, reached[l.id]);
  });
}
test('clockwise wrap and linked petals stay on their correct rings', () => {
  assert.equal(levels[0].moves[0], 0b001001);
  assert.equal(levels[1].moves[7], 0b10000001);
  assert.equal(levels[5].moves[8], 0b1000001100000000);
  assert.equal(levels[7].moves[15], 0b1000000110000000);
  assert.equal(levels[8].moves[0], 0b0000000110000011);
});
test('stars distinguish an optimal solution, hints and longer routes', () => {
  for(const l of levels){
    assert.equal(score(l, l.par, 0), 3);
    assert.equal(score(l, l.par, 1), 2);
    assert.equal(score(l, l.par+3, 0), 2);
    assert.equal(score(l, l.par+4, 0), 1);
  }
});
