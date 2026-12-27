const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const source = readFileSync(resolve(__dirname, '../src/story/challenges.js'), 'utf8');

// Follow the visible circle on the kite canvas and watch the drummer's cues.
// Keep all steering, timing, scoring and choice handling in the real game.
function play(activity) {
  const noop = () => {}, results = [], choices = [], timers = new Set();
  let now = 0, frame, target;
  const drawing = new Proxy({arc(x,y) { target = {x,y}; }}, {get: (obj,k) => obj[k] ?? noop});
  const canvas = {
    clientWidth:390, clientHeight:844, getContext: () => drawing,
    getBoundingClientRect() { return {left:0, top:0, width:this.clientWidth, height:this.clientHeight}; }
  };
  const pads = [{disabled:true}, {disabled:true}], tip = {};
  const row = {children:[], set innerHTML(html) {
    this.children = Array.from(html.matchAll(/<i\b/g), () => ({}));
  }};
  const cut = {}, spare = {focus:noop};
  const choice = {hidden:true, querySelector: key => ({'[data-cut]':cut, '[data-spare]':spare, p:{}})[key]};
  const box = {
    firstElementChild:canvas, querySelectorAll: () => pads,
    querySelector: key => ({
      '.skyMeter span':{style:{}}, '.skyTalk p':tip, '.skyChoice':choice,
      '.crowd':{}, '.beats':row, p:tip
    })[key]
  };
  const challenges = runInNewContext(source+'\nChallenges', {
    AbortController, Math:Object.assign(Object.create(Math),{random:() => .25}),
    modal:{open:false}, devicePixelRatio:1, reduced:true,
    ResizeObserver:class {observe() {} disconnect() {}}, addEventListener:noop,
    Daylight:{at: () => ({light:[]})}, Puppet:{draw:noop}, Sound:drawing,
    Scenery:{draw:noop, glow:noop, noise:noop},
    requestAnimationFrame(fn) { frame = fn; }, cancelAnimationFrame:noop,
    setTimeout(fn, delay) { const timer = {fn, at:now+delay}; timers.add(timer); return timer; },
    clearTimeout: timer => timers.delete(timer)
  });
  const close = challenges[activity]({firstElementChild:box}, {
    onChoice: (stars, cut) => choices.push([stars,cut]),
    win: (stars, details) => results.push([stars,details?.cut])
  });
  function until(done, watch = noop) {
    while (!done() && now < 60000) {
      now += 50;
      for (const event of timers) {
        if (event.at <= now) { timers.delete(event); event.fn(); }
      }
      frame(now);
      watch();
    }
    assert.ok(done(), 'Timed out at '+tip.textContent);
  }
  function follow() {
    canvas.onpointermove({isPrimary:true, pointerType:'touch', clientX:target.x, clientY:target.y});
  }
  return {choice, cut, spare, follow, row, pads, until, results, choices, close, time:() => now};
}

for (const cutString of [true,false]) {
  test('White Kite completes when the player chooses to '+(cutString ? 'cut' : 'spare'), () => {
    const {choice, cut, spare, follow, until, results, choices, close} = play('sky');
    until(() => !choice.hidden, follow);
    (cutString ? cut : spare).onclick();
    assert.ok(choice.hidden);
    (cutString ? spare : cut).onclick();
    assert.equal(results.length,0);
    assert.equal(choices.length,1);
    assert.equal(choices[0][1],cutString);
    until(() => results.length);
    assert.deepEqual(results,choices);
    assert.equal(results[0][1], cutString);
    assert.ok([1,2,3].includes(results[0][0]));
    close();
  });
}

test('a closed White Kite cannot accept a stale decision or fire its delayed win', () => {
  for (const answered of [false,true]) {
    const {choice,cut,spare,follow,until,time,results,choices,close} = play('sky');
    until(() => !choice.hidden,follow);
    if (answered) spare.onclick();
    close();
    cut.onclick();
    const end = time()+4000;
    until(() => time() >= end);
    assert.equal(results.length,0);
    assert.equal(choices.length,Number(answered));
  }
});

for (const retry of [false,true]) {
  test('Gangireddu finishes all rounds '+(retry ? 'after a wrong beat' : 'without mistakes'), () => {
    const {row, pads, until, results, close, time} = play('dance');
    let responses = 0, firstGap;
    while (!results.length) {
      let notes = [];
      const appearance = [];
      until(() => results.length || !pads[0].disabled, () => {
        const cues = row.children.map(el => el.textContent);
        const shown = cues.filter(Boolean).length;
        if (shown > appearance.length) appearance.push(time());
        if (cues.length && cues.every(Boolean)) notes = cues.map(c => c === '✦' ? 1 : 0);
      });
      if (results.length) break;
      assert.ok(notes.length, 'The drum pattern must be visible before answering');
      const gap = appearance[1] - appearance[0];
      if (responses === 0) firstGap = gap;
      if (retry && responses === 1) assert.ok(gap > firstGap, 'A missed beat should slow down the replay');
      if (retry && responses === 0) notes = [1 - notes[0]];
      for (const beat of notes) pads[beat].onpointerdown({preventDefault() {}});
      responses++;
    }
    assert.equal(responses, retry ? 4 : 3);
    assert.equal(results[0][0], retry ? 2 : 3);
    close();
  });
}
