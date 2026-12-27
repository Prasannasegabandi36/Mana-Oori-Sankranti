const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');

const read = file => readFileSync(resolve(__dirname, '../src', file), 'utf8');
const noop = () => {};

test('Tara turns with arrow keys and WASD, keeping her facing on vertical steps', () => {
  const keys = {}, drawing = new Proxy({}, {get:()=>noop});
  const canvas = {getContext:()=>drawing};
  const frame = {clientWidth:390,clientHeight:844,querySelector:()=>canvas};
  let tick;
  const World = runInNewContext(read('story/world.js')+'\nWorld', {
    document:{createElement:()=>canvas}, HTMLElement:class {}, Image:class {},
    ResizeObserver:class {observe() {} disconnect() {}},
    devicePixelRatio:1, reduced:true, modal:{open:false},
    requestAnimationFrame:fn=>{tick=fn;}, cancelAnimationFrame:noop,
    addEventListener:(key,fn)=>{keys[key]=fn;}, removeEventListener:noop,
    Daylight:{at:()=>({lamps:0,light:[255,255,255]})},
    Scenery:{glow:noop,noise:()=>0}, Sound:{step:noop}, Puppet:{draw:noop}
  });
  const world = World.open({firstElementChild:frame}, {start:[580,350]});
  let now = 10;
  tick(now);
  function step(key) {
    keys.keydown({key,target:{},preventDefault:noop});
    tick(now+=40);
    keys.keyup({key});
  }
  step('ArrowLeft');
  assert.ok(world.me.x<580);
  assert.equal(world.me.flip,true);
  step('w');
  assert.ok(world.me.y<350);
  assert.equal(world.me.flip,true);
  step('d');
  assert.equal(world.me.flip,false);
  world.close();
});

test('a single sweep can harvest a green stalk after it ripens, with only one penalty', () => {
  const crops = [], count = {};
  const field = {append:el=>crops.push(el),contains:el=>crops.includes(el),setPointerCapture:noop};
  const root = {querySelector:name=>({
    '.fg-crops':field, '.fg-count':count, '.fg-rain':{querySelector:()=>({})}
  })[name] || {style:{}}};
  let now = 0, tick;
  const FieldGames = runInNewContext(read('fields.js')+'\nFieldGames', {
    document:{
      createElement:()=>({dataset:{},setAttribute:noop}),
      elementFromPoint:x=>({closest:()=>crops[x]}),
      querySelector:()=>null
    },
    performance:{now:()=>now}, setInterval:fn=>{tick=fn;}, clearInterval:noop
  });
  const close = FieldGames.harvest(root,{tone:noop});
  const swipe = i => field.onpointermove({pointerId:1,clientX:i});
  field.onpointerdown({isPrimary:true,pointerId:1,button:0,clientX:0});
  assert.equal(crops[2].dataset.kind,'green');
  swipe(2); swipe(2); swipe(0);
  assert.equal(count.textContent,'1 / 12 bundles · 21s');
  for(let i=0;i<10;i++) {now+=250; tick();}
  assert.equal(crops[2].dataset.kind,'gold');
  swipe(2); swipe(2);
  assert.equal(crops[2].dataset.kind,'cut');
  assert.equal(count.textContent,'2 / 12 bundles · 19s');
  close();
});
