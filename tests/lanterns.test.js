const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');

// Simulate a portrait screen and a game clock. The pathfinder, movement,
// collision detection, gusts, shielding and scoring are the shipped code.
const source = ['world', 'challenges'].map(name =>
  readFileSync(resolve(__dirname, '../src/story/'+name+'.js'), 'utf8')).join('\n');
function village(frameMs) {
  const noop = () => {};
  const drawing = new Proxy({}, {get: () => noop});
  function element() {
    return {
      style:{}, classList:{toggle:noop}, clientWidth:390, clientHeight:844,
      getContext: () => drawing, lastElementChild:{style:{}}, isConnected:true,
      setAttribute(k,v) { this[k] = v; }, remove() { this.isConnected = false; },
      click() { this.onclick(); }
    };
  }
  const pins = [], tip = {}, bar = element(), sign = {hidden:true}, shield = element();
  const frame = element();
  frame.querySelector = name => ({
    canvas:element(), '#signs':{append: b => pins.push(b)}, '.compass':{append:noop}
  })[name];
  const root = {
    firstElementChild:{firstElementChild:frame},
    querySelector: name => ({
      '.lampHud p':tip, '.flameBar span':bar, '.gustSign':sign, '.shield':shield
    })[name]
  };
  const scores = [];
  let now = 0, tick, timer;
  const challenges = runInNewContext(source+'\nChallenges', {
    document:{createElement:element}, Image:class {}, devicePixelRatio:1,
    ResizeObserver:class { observe() {} disconnect() {} },
    modal:{open:false}, reduced:true, addEventListener:noop, removeEventListener:noop,
    Daylight:{at:()=>({lamps:1,light:[24,24,24]}), mix:noop, css:noop},
    Scenery:{glow:noop, noise:()=>0}, Sound:drawing,
    Puppet:{draw:noop, cast:new Proxy({}, {get:()=>({src:'portrait.svg'})})},
    requestAnimationFrame: fn => { tick = fn; }, cancelAnimationFrame:noop,
    setTimeout(fn, delay) { timer = {fn, at:now+delay}; }, clearTimeout:noop
  });
  const close = challenges.lamps(root,{kindness:3, win: stars => scores.push(stars)});
  function step() {
    tick(now += frameMs);
    if (timer && now >= timer.at) { const {fn} = timer; timer = null; fn(); }
  }
  function until(predicate) {
    for (let i = 0; i < 300 && !predicate(); i++) step();
    assert.ok(predicate(), 'Timed out at '+tip.textContent);
  }
  const remaining = () => pins.filter(pin => pin.isConnected);
  step();
  return {tip,bar,sign,shield,step,until,remaining,scores,close};
}

for (const shielded of [true,false]) {
  test(shielded ? 'stopping for wind protects the flame and earns three stars'
                : 'a lost flame relights at the last house and costs one star', () => {
    const {tip,bar,sign,shield,step,until,remaining,scores,close} = village(shielded ? 350 : 50);
    const visit = name => remaining().find(b => b['aria-label'].includes(name)).click();
    visit('Ammamma');
    if (shielded) {
      // Two slow frames (700ms) must be enough to reach the first doorway.
      step(); step();
      assert.equal(remaining().length, 5);
    }
    until(() => remaining().length === 5);
    // Wait until the gust starts, then try walking to a distant house.
    until(() => sign.className === 'gustSign now');
    assert.equal(bar.style.width, '100%');
    visit('Thatha');
    until(() => parseFloat(bar.style.width) < 99);
    if (shielded) {
      shield.click();
      until(() => sign.hidden);
      assert.equal(shield.textContent, 'Shielded');
    } else {
      until(() => tip.textContent.includes('flame went out'));
      step();
      assert.equal(bar.style.width, '100%');
    }
    assert.equal(remaining().length, 5);
    for (let attempts = 0; remaining().length && attempts < 24; attempts++) {
      const house = remaining()[0];
      house.click();
      until(() => !house.isConnected || !sign.hidden);
      if (!sign.hidden) {
        shield.click();
        until(() => sign.hidden);
      }
    }
    assert.equal(remaining().length, 0);
    until(() => scores.length > 0);
    assert.deepEqual(scores, [shielded ? 3 : 2]);
    close();
  });
}
