const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const Family = require('../src/family.js');
const StoryScript = require('../src/story/script.js');
const Melika = require('../src/story/melika.js');
const Muggulu = runInNewContext(readFileSync(require.resolve('../src/designs.js'),'utf8')+'\nMuggulu');
const patterns = runInNewContext(readFileSync(require.resolve('../src/story/muggu.js'),'utf8')+'\nMuggu',
  {Melika,Daylight:{},Scenery:{}});
const source = readFileSync(require.resolve('../src/story/story.js'),'utf8');
const settle = () => new Promise(resolve => setImmediate(resolve));

// Run the campaign with an in-memory save, no renderer and controllable activities.
// Each new session reads only the last checkpoint written by the previous one.
function session(initial, village = Family.load(null,[])) {
  const noop = () => {}, nodes = new Map(), frames = new Set();
  const ui = key => {
    if (!nodes.has(key)) nodes.set(key,{
      append:noop, remove:noop, focus:noop, setAttribute:noop, insertAdjacentHTML:noop, replaceChildren:noop,
      classList:{add:noop,remove:noop,toggle:noop,contains:() => false},
      querySelector:ui, firstElementChild:ui('canvas'), lastElementChild:{}
    });
    return nodes.get(key);
  };
  nodes.set('canvas',{getContext:() => ({setTransform:noop}),clientWidth:800,clientHeight:600});
  const state = {saved:initial,village,writes:0,awards:0};
  ui('adventure').append = el => { if (el.className === 'skipIntro') state.intro = el; };
  ui('.talkChoices').replaceChildren = (...children) => {
    state.choices = children;
    ui('.talkChoices').firstElementChild = children[0];
  };
  const mount = name => (_,api) => { state[name] = api; return noop; };
  const realm = {
    StoryScript, Family, saves:[village], Muggulu, stage:ui('stage'), $:ui,
    localStorage:{getItem:() => JSON.stringify(initial),setItem(_,data) { state.saved = JSON.parse(data); state.writes++; }},
    screen() { realm.cleanup?.(); realm.cleanup = null; }, storeVisit() { state.awards++; },
    World:{open() {
      return state.world = {
        targets:[], add(t) { this.targets.push(t); }, remove:noop,
        me:{}, setHour:noop, close:noop, face:noop, focus:noop, pause:noop
      };
    }},
    Puppet:{cast:new Proxy({},{get:(_,name) => ({name})}),draw:noop},
    stops:Family.cast.map(p => ({title:p.name})), SkyGames:{kite:mount('flight'),pongal:mount('pongal')},
    Challenges:{sky:mount('sky'),dance:mount('bull'),lamps:mount('lamps')},
    woodQuest:mount('wood'), rangoliGame:mount('rangoli'), FieldGames:{cattle:mount('calf'),harvest:mount('harvest')},
    Bhogi:{play:mount('pallu')}, Sweets:{play:mount('sweets')}, icon:noop, painting:noop,
    Melika, Muggu:{...patterns,play(_,spec,api) { state.puzzle = spec; state.muggu = api; return noop; }},
    Scenery:{draw:noop}, Daylight:{mood:noop,air:noop,at:() => ({}),mix:noop},
    Sound:{setMood:noop,setAir:noop,talk:noop,chord:noop,pluck:noop,outage:noop,ignite:noop},
    ResizeObserver:class {observe() {} disconnect() {}}, devicePixelRatio:1, reduced:true,
    requestAnimationFrame(fn) { frames.add(fn); return fn; }, cancelAnimationFrame:fn => frames.delete(fn),
    clearTimeout:noop, setTimeout(fn,ms) { if (ms === 600) state.epilogue = fn; },
    epoch:0, finale() { state.finale = true; }, openDialog(html) { state.dialog = html; },
    postcardDialog() { state.includeRaghu = state.story.reunited(); },
    addEventListener:noop, removeEventListener:noop, chime:noop, setIcon:noop, notify:noop,
    modal:{close:noop}, cleanup:null, campaign:null
  };
  state.story = runInNewContext(source+'\nStory',realm);
  realm.document = {createElement:() => ui(Symbol())};
  state.skip = async () => { ui('.talkSkip').onclick(); await settle(); };
  state.startChapter = async () => { state.intro.onclick(); await settle(); };
  state.closePage = async () => { ui('button').onclick(); ui('button').onclick(); await settle(); };
  state.choose = async index => { state.choices[index].onclick({stopPropagation:noop}); await state.skip(); };
  state.win = async name => { state[name].win(3); await settle(); };
  state.blackout = async () => {
    for (const ms of [100,700]) for (const frame of [...frames]) frame(ms);
    await settle();
  };
  state.photo = () => ui('endPhoto').onclick();
  state.back = () => realm.campaign.home();
  state.visitArjun = () => state.world.targets.find(t => t.key === 'arjun').action();
  return state;
}

test('jumping between Notebook days always uses the original choices', () => {
  const flags = {spool:'burned',gift:'murukulu',letter:'raghu',kite:'cut'};
  const s = session({v:1,chapter:3,flags});
  s.story.jump(1);
  s.story.save.flags.spool = 'kept';
  s.story.jump(4);
  for (const [k,v] of Object.entries(flags)) assert.equal(s.story.save.flags[k],v);
  assert.equal(s.writes,0);
});

test('reload before and after the White Kite choice preserves the two scores and one invitation', async () => {
  const first = session({v:1,chapter:2,done:['echo','sweets','harvest','pongal'],flags:{letter:'raghu'}});
  first.story.play();
  await settle();
  first.visitArjun();
  await first.skip();
  first.flight.win(2);
  await settle();
  assert.equal(first.saved.kiteFlight,2);
  assert.equal(first.saved.stars.kites,2);
  assert.equal(first.awards,1);
  assert.deepEqual(first.village.order,[2]);

  const next = session(first.saved,first.village);
  next.story.play();
  await next.skip();
  assert.equal(next.flight,undefined);
  const stale = next.sky;
  next.back();
  stale.onChoice(1,true);
  stale.win(1);
  assert.equal(next.writes,0);
  next.visitArjun();
  await next.skip();
  assert.notEqual(next.sky,stale);
  next.sky.onChoice(3,false);
  next.sky.onChoice(1,true);
  assert.equal(next.writes,1);
  assert.equal(next.saved.kiteFlight,undefined);
  assert.equal(next.saved.flags.kite,'spared');
  assert.equal(next.saved.pending,'kites');
  assert.deepEqual(next.saved.stars,{kites:2,sky:3});
  assert.equal(next.awards,0);

  // Reload during the final animation, before the delayed win callback.
  const last = session(next.saved,next.village);
  last.story.play();
  await settle();
  assert.equal(last.story.save.chapter,2);
  assert.equal(last.sky,undefined);
  await last.skip();
  assert.equal(last.saved.chapter,3);
  assert.equal(last.saved.pending,undefined);
  assert.equal(last.awards,0);
  assert.deepEqual(last.village.order,[2]);
});

test('a flight checkpoint is local to this unfinished Sankranti visit', () => {
  const {story} = session(null);
  const active = {v:1,chapter:2,stars:{kites:3},kiteFlight:2};
  assert.equal(story.load(active).kiteFlight,2);
  assert.equal(story.previewDay(active,2).kiteFlight,undefined);
  for (const change of [{kiteFlight:0},{kiteFlight:'2'},{stars:{}},{chapter:3},{done:['kites']},{flags:{kite:'cut'}}]) {
    assert.equal(story.load({...active,...change}).kiteFlight,undefined);
  }
});

test('the normal White Kite animation returns to the unfinished day without awarding twice', async () => {
  const s = session({v:1,chapter:2,done:['echo'],stars:{kites:3,sky:2},kiteFlight:1});
  s.story.play();
  await s.skip();
  s.sky.onChoice(1,true);
  s.sky.win(1,{cut:true});
  await settle();
  assert.equal(s.saved.pending,'kites');
  await s.skip();
  assert.deepEqual(s.saved.done,['echo','kites']);
  assert.equal(s.saved.chapter,2);
  assert.equal(s.saved.flags.kite,'cut');
  assert.deepEqual(s.saved.stars,{kites:3,sky:2});
  assert.equal(s.awards,0);
});

test('a fresh story reaches all three days and unlocks the reunion photo', async () => {
  const s = session(null);
  async function visit(id,choice) {
    const task = StoryScript.tasks.find(t => t.id === id);
    const target = s.world.targets.find(t => t.quest && (task.place ? t.label === task.goal : t.key === task.who));
    assert.ok(target,'Available visit: '+id);
    target.action();
    await settle();
    await s.skip();
    if (id === 'singer' || id === 'stream') {
      await s.choose(choice);
    } else {
      if (task.muggu) assert.equal(s.puzzle.name,patterns.boards[task.muggu].name);
      if (id === 'rangoli') s.rangoli.place(1,Muggulu[1].colors.slice());
      if (id === 'kites') {
        await s.win('flight');
        await s.skip();
        s.sky.onChoice(3,false);
        await s.win('sky');
      } else await s.win(task.muggu ? 'muggu' : id);
      assert.equal(s.saved.pending,id);
      await s.skip();
      if (choice !== undefined) await s.choose(choice);
    }
    assert.ok(s.saved.done.includes(id));
    assert.equal(s.saved.pending,undefined);
  }

  s.story.play();
  assert.equal(s.story.reunited(),false);
  await s.startChapter();
  await s.skip(); // Bus stop
  await s.skip(); // Doorstep
  assert.equal(s.puzzle.name,'The Doorstep');
  await s.win('muggu');
  await s.skip();
  await s.closePage();
  await s.skip();

  assert.equal(s.saved.chapter,1);
  await s.startChapter();
  await visit('wood',0);
  await visit('rangoli');
  await visit('singer',1);
  await visit('pallu');
  assert.deepEqual({...Family.load(s.village,Muggulu).art},{id:1,fills:Muggulu[1].colors});

  assert.equal(s.saved.chapter,2);
  await s.startChapter();
  await visit('echo');
  await visit('harvest');
  await visit('pongal',1);
  await visit('sweets');
  await visit('kites');

  assert.equal(s.saved.chapter,3);
  await s.startChapter();
  await visit('calf',0);
  await visit('bull');
  await visit('ratham');
  await visit('stream',1);
  assert.deepEqual(s.saved.flags,{spool:'kept',gift:'murukulu',letter:'raghu',kite:'spared',promise:'sunday',word:'dot'});
  assert.deepEqual(s.saved.done,StoryScript.tasks.map(t => t.id));
  assert.equal(s.awards,6);
  assert.deepEqual(s.village.order,[0,1,5,3,2,4]);
  assert.deepEqual(s.village.stars,[3,3,3,3,3,3]);

  assert.equal(s.saved.chapter,4);
  await s.startChapter();
  await s.skip();
  await s.blackout();
  await s.skip();
  assert.equal(s.lamps.kindness,4);
  await s.win('lamps');
  assert.equal(s.saved.pending,'lamps');
  await s.skip();
  assert.equal(s.puzzle.name,'The Ninth Dot');
  let unlocked;
  const gate = s.puzzle.stage({unlock(gates,open) { unlocked = {gates,open}; }});
  await s.skip();
  await gate;
  assert.deepEqual(unlocked,{gates:s.puzzle.locked,open:true});
  await s.win('muggu');
  assert.equal(s.saved.pending,'ninth');
  assert.equal(s.story.reunited(),false);
  await s.skip(); // Across the river
  await s.skip(); // The brothers meet
  await s.skip(); // After the embrace
  await s.skip(); // The last dot
  assert.equal(s.finale,true);
  assert.equal(s.saved.ended,true);
  assert.equal(s.saved.pending,undefined);
  const scored = ['door','wood','rangoli','pallu','echo','harvest','pongal','sweets','kites','sky','calf','bull','ratham','lamps','ninth'];
  assert.deepEqual(s.saved.stars,Object.fromEntries(scored.map(id => [id,3])));
  assert.equal(session(s.saved).story.reunited(),true);
  s.epilogue();
  assert.match(s.dialog,/id="endPhoto"/);
  s.photo();
  assert.equal(s.includeRaghu,true);
});
