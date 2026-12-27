const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');
const Melika = require('../src/story/melika.js');

const source = readFileSync(resolve(__dirname,'../src/story/muggu.js'),'utf8');
const chariot = runInNewContext(source+'\nMuggu.boards.ratham', {
  Daylight:{}, Scenery:{}, Melika
});
const board = Melika.board(chariot.dots);
const echoes = Melika.pairs(board,chariot.echo);

test('two paired strokes and the single central gate complete the chariot', () => {
  const state = chariot.open.slice();
  const counts = [Melika.count(board,state)];
  for (const i of [0,2,5]) {
    for (const gate of echoes[i]) state[gate] = !state[gate];
    counts.push(Melika.count(board,state));
  }
  assert.deepEqual(counts,[6,4,2,1]);
  assert.deepEqual(echoes[5],[5]);
});

test('the chariot has a working hint from every unsolved position', () => {
  const groups = echoes.filter(([first],i) => first === i);
  assert.equal(groups.length,7);
  for (let mask = 0; mask < 2**groups.length; mask++) {
    const state = chariot.open.slice();
    groups.forEach((pair,bit) => {
      if (mask & (1 << bit)) pair.forEach(i => { state[i] = !state[i]; });
    });
    const path = Melika.solve(board,state,{echo:chariot.echo});
    assert.ok(path);
    if (path.length) {
      echoes[path[0]].forEach(i => { state[i] = !state[i]; });
      assert.equal(Melika.solve(board,state,{echo:chariot.echo}).length,path.length-1);
    } else {
      assert.equal(Melika.count(board,state),1);
    }
  }
});

test('magnifying the chariot keeps all 13 gates on the flour drawing with room to tap', () => {
  const project = runInNewContext(source+'\nMuggu.chariotView',{Daylight:{},Scenery:{},Melika});
  for (const width of [190,280,350,620]) {
    const overview = project(width,false), zoomed = project(width,true);
    assert.ok(zoomed.unit > overview.unit*1.5);
    if (width >= 280) assert.ok(zoomed.unit >= 44);
    for (const view of [overview, zoomed]) {
      board.gates.forEach((_,index) => {
        const p = Melika.gatePoint(board,index);
        const x = width/2 + p.x*view.unit, y = view.middle + p.y*view.unit;
        assert.ok(x >= view.unit/2 && x+view.unit/2 <= width);
        assert.ok(y >= view.unit/2 && y+view.unit/2 <= view.height);
        assert.ok(Math.abs((x-view.left)/view.extent - (.5+p.x*.116)) < 1e-9);
        assert.ok(Math.abs((y-view.top)/view.extent - (.528+p.y*.116)) < 1e-9);
      });
    }
  }
});
