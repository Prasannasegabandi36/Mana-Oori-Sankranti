const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const Melika = require('../src/story/melika.js');

// Exercise the real control handlers and score callback without a browser.
const source = readFileSync(resolve(__dirname, '../src/story/muggu.js'), 'utf8');
function round(quick = false) {
  const gates = [], ui = {}, noop = () => {};
  let frame, score;
  const context = new Proxy({createRadialGradient: () => ({addColorStop:noop})},
    {get: (obj, key) => obj[key] ?? noop});
  ui['.lineBoard'] = {
    clientWidth: 360, getBoundingClientRect: () => ({x:0, y:0}),
    firstElementChild: {getContext: () => context},
    lastElementChild: {append: button => gates.push(button)}
  };
  const Muggu = runInNewContext(source + '\nMuggu', {
    Melika, Puppet:{draw:noop}, Daylight:{css:noop}, Scenery:{glow:noop, noise:()=>0},
    Sound:{flour:noop, pluck:noop, hush:noop}, burst:noop, reduced:true,
    devicePixelRatio:1, ResizeObserver:class { observe() {} },
    requestAnimationFrame: fn => { frame = fn; }, setTimeout: fn => fn(),
    document:{createElement: () => ({style:{}, setAttribute:noop, focus:noop, classList:{toggle:noop}})}
  });
  const dots = Muggu.square(3,3);
  const locked = Melika.board(dots).sides[8].filter(i => i >= 0);
  Muggu.play({querySelector: selector => ui[selector] ??= {}}, quick ? Muggu.welcome() : {
    dots, locked, goal:2, open:Array.from('001111111010', n => n === '1'),
    text:'First part', stage: control => control.unlock(locked,true,'Second part')
  }, {win: stars => { score = stars; }});
  return {
    locked: i => gates[i].disabled,
    tap(...indices) { indices.forEach(i => gates[i].onclick()); },
    tool: name => ui['[data-do='+name+']'],
    text: () => ui['.lineText'].textContent,
    finish() {
      // Let the completed line trace back to its starting point.
      for (let ms = 50; ms <= 1500 && !score; ms += 50) frame(ms);
      return score;
    }
  };
}

test('a hint enables Restart before any stroke and fresh attempts can earn full stars', () => {
  const r = round();
  r.tool('hint').onclick();
  assert.equal(r.tool('reset').disabled, false);
  r.tool('reset').onclick();
  assert.equal(r.text(), 'First part');
  r.tap(0,1,2);
  assert.equal(r.text(), 'Second part');
  assert.equal(r.tool('undo').disabled, true);
  r.tap(0);
  assert.equal(r.finish(), 3);
});

test('a detour before opening the ninth dot still counts towards the score', () => {
  const r = round();
  r.tap(0,0,0,1,2,0);
  assert.equal(r.finish(), 2);
});

test('the next stroke clears the hint message, but the hint still affects the score', () => {
  const r = round();
  r.tool('hint').onclick();
  r.tap(0);
  assert.equal(r.text(), 'First part');
  r.tap(1,2,0);
  assert.equal(r.finish(), 2);
});

test('restarting after the gate opens restores both parts and clears their hints', () => {
  const r = round();
  r.tap(0,1,2);
  r.tool('hint').onclick();
  r.tool('reset').onclick();
  assert.equal(r.text(), 'First part');
  r.tap(0,1,2);
  assert.equal(r.text(), 'Second part');
  r.tap(0);
  assert.equal(r.finish(), 3);
});

test('Quick Play opens both of Meera’s gates, then rewards an unassisted repair', () => {
  const r = round(true);
  assert.ok(r.locked(4) && r.locked(6));
  r.tap(0,1,2,3);
  assert.match(r.text(),/Meera is here/);
  assert.ok(r.locked(4) && r.locked(6));
  r.tap(2);
  assert.equal(r.finish(),3);
});

test('Quick Play can be reset after the guest arrives', () => {
  const r = round(true);
  r.tap(0,1,2,5);
  r.tool('reset').onclick();
  assert.match(r.text(),/on her way/);
  r.tap(0,1,2,3);
  r.tool('hint').onclick();
  r.tap(2);
  assert.equal(r.finish(),2);
});
