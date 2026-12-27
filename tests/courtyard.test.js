const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');
const Melika = require('../src/story/melika.js');
const realm = {Melika, module:{exports:{}}};
runInNewContext(readFileSync(resolve(__dirname,'../src/story/courtyard.js'),'utf8'),realm);
const {draw} = realm.module.exports;
const dots = [[-1,-.5],[0,-.5],[1,-.5],[-1,.5],[0,.5],[1,.5]];
const board = Melika.board(dots);

test('all sixteen single-loop solutions preserve their own traced path on the floor', () => {
  const paths = new Set();
  for (let mask = 0; mask < 1 << board.gates.length; mask++) {
    const gates = board.gates.map((_,i) => Boolean(mask & (1 << i)));
    const lines = Melika.trace(board, gates);
    if (lines.length !== 1) continue;
    const svg = draw(dots, gates);
    const path = svg.match(/<path d="(M[^"]+Z)" fill="none" stroke="#fffdf1"/)[1];
    const first = Melika.points(board,gates,lines[0])[0];
    assert.ok(path.startsWith('M'+(480+320*first.x)+','+(480+320*first.y)+'L'));
    paths.add(path);
  }
  assert.equal(paths.size, 16);
});

test('courtyard export includes six flowers, no external references and no background', () => {
  const open = board.gates.map(() => true);
  const svg = draw(dots, open);
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"[^>]*viewBox="0 0 960 960"[^>]*>.*<\/svg>$/);
  assert.doesNotMatch(svg, /NaN|Infinity|undefined|href=|url\(|<(?:image|script|text|rect)\b/);
  for (const [x,y] of dots) assert.ok(svg.includes('translate('+(480+x*320)+' '+(480+y*320)+') scale('));
  assert.equal(draw(dots.map(([x,y]) => [x+1,y+.5]),open),svg);
  assert.throws(() => draw(dots,[]), /Gate count/);
  assert.throws(() => draw(dots,open.map(() => false)), /Complete one line/);
});
