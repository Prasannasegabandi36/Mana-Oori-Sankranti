const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');

const read = name => readFileSync(resolve(__dirname, '../src/story/'+name+'.js'),'utf8');
const noop = () => {};
const paint = new Proxy({}, {get:()=>noop});

// Capture the actual pair passed to the puppet renderer on a story map.
// Cover arriving from both sides and going back to free movement.
for (const x of [380,790]) test('Tara and Amma face each other after approaching from x='+x, () => {
  const actors = {}, signs = {style:{},append:noop};
  let tick;
  const frame = {
    clientWidth:390, clientHeight:844,
    querySelector: key => ({canvas:{getContext:()=>paint},'#signs':signs,'.compass':{}})[key]
  };
  const World = runInNewContext(read('world')+'\nWorld', {
    Image:class {}, modal:{open:false}, reduced:true, devicePixelRatio:1,
    document:{createElement:()=>({style:{},getContext:()=>paint,isConnected:true,
      setAttribute:noop,classList:{toggle:noop}})},
    ResizeObserver:class {observe() {} disconnect() {}},
    requestAnimationFrame: fn => {tick=fn;}, cancelAnimationFrame:noop,
    addEventListener:noop, removeEventListener:noop, Scenery:{glow:noop,noise:()=>0},
    Puppet:{draw(c,key,x,y,size,clock,pose) { actors[key]={x,y,size,face:pose.face}; }},
    Daylight:{at:()=>({light:[255,255,255],lamps:0})}
  });
  const world=World.open({firstElementChild:frame},{start:[x,252]});
  const host=world.add({key:'amma',x:590,y:206,action(){
    world.pause(true); world.face('amma');
  }});
  host.el.onclick(); tick(16);
  const {tara,amma}=actors;
  assert.equal(tara.y,amma.y);
  assert.equal(tara.face, Math.sign(590-x));
  assert.equal(amma.face, -tara.face);
  assert.ok((amma.x-tara.x)*tara.face > .65*amma.size);
  assert.equal(signs.style.visibility,'hidden');
  world.pause(false); tick(33);
  assert.equal(actors.tara.face,0);
  assert.equal(actors.amma.face,0);
  assert.equal(signs.style.visibility,'');
  world.close();
});

test('Tara chooses the clear side of a host when a friend is beside them', () => {
  const World=runInNewContext(read('world')+'\nWorld',{Image:class {},Scenery:{}});
  const host={x:590,y:206,key:'amma'}, friend={x:670,y:206,key:'siri'};
  const spot=World.beside({x:715,y:250},host,[host,friend]);
  assert.ok(spot.x<host.x);
  assert.equal(spot.y,host.y+34);
});
