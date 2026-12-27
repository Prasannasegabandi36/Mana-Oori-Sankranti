const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const Melika = require('../src/story/melika.js');
const Script = require('../src/story/script.js');

const read = path => readFileSync(resolve(__dirname, '..', path), 'utf8');
class Image { set src(_) {} }
const stubs = { Image, Math, Promise, console };
const run = (files, result) => runInNewContext(files.map(read).join('\n') + '\n' + result, { ...stubs });
const plain = value => JSON.parse(JSON.stringify(value));
const Muggu = run(['src/story/melika.js', 'src/story/scenery.js', 'src/story/muggu.js'], 'Muggu');
const World = run(['src/story/scenery.js', 'src/story/world.js'], 'World');
const Story = run(['src/story/script.js', 'src/story/story.js'], 'Story');

test('every pattern visits each quarter arc exactly once, and one stroke changes the count by at most one', () => {
  const board = Melika.board(plain(Muggu.square(3, 3)));
  assert.equal(board.gates.length, 12);
  for (let bits = 0; bits < 4096; bits++) {
    const open = board.gates.map((_, i) => !!(bits >> i & 1));
    const lines = Melika.trace(board, open);
    assert.equal(lines.flat().length, 36);
    open[bits % 12] = !open[bits % 12];
    assert.ok(Math.abs(Melika.count(board, open) - lines.length) <= 1);
  }
});

test('a line is continuous: each arc starts where the last one ended', () => {
  const { dots, open } = plain(Muggu.boards.ratham), board = Melika.board(dots);
  for (const line of Melika.trace(board, open)) {
    const p = Melika.points(board, open, line, 24);
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < .12); });
  }
});

test('story muggulu start unsolved and have the expected shortest solutions', () => {
  const par = { door: 3, echo: 2, ratham: 3 };
  for (const [name, spec] of Object.entries(plain(Muggu.boards))) {
    const board = Melika.board(spec.dots), open = spec.open.slice();
    assert.equal(open.length, board.gates.length);
    const path = Melika.solve(board, open, { echo: spec.echo });
    assert.equal(path.length, par[name]);
    path.forEach(i => Melika.pairs(board, spec.echo)[i].forEach(j => { open[j] = !open[j]; }));
    assert.equal(Melika.count(board, open), 1);
  }
});

test('letting Raghu in always breaks the finished line, and it can always be mended', () => {
  const board = Melika.board(plain(Muggu.square(3, 3))), gates = board.sides[8].filter(i => i >= 0);
  let finished = 0;
  for (let bits = 0; bits < 4096; bits++) {
    const open = board.gates.map((_, i) => !!(bits >> i & 1));
    if (gates.some(i => open[i]) || Melika.count(board, open) !== 2) continue;
    finished++;
    gates.forEach(i => { open[i] = true; });
    assert.ok(Melika.count(board, open) > 1);
    assert.ok(Melika.solve(board, open, { locked: gates }));
  }
  assert.equal(finished, 64);
});

test('practice doorsteps are always solvable and never start finished', () => {
  for (let level = 0; level < 12; level++) for (const seed of [1, 77, 90210]) {
    const spec = plain(Muggu.practice(level, seed)), board = Melika.board(spec.dots);
    assert.ok(Melika.solve(board, spec.open, { echo: spec.echo }).length > 0);
  }
});

test('damaged story saves are repaired from known values', () => {
  assert.equal(Story.load(null).chapter, 0);
  assert.equal(Story.load({ v: 9, chapter: 3 }).chapter, 0);
  const s = plain(Story.load({ v: 1, chapter: 40, done: ['wood', 'wood', 'nope'], finds: ['bell', 4], stars: { wood: 9, sky: 2 },
    flags: { spool: 'kept', kite: 'name', letter: 'constructor', extra: 1 }, finished: 'yes', ended: true }));
  assert.deepEqual(s, { v: 1, chapter: 4, done: ['wood'], flags: { spool: 'kept' }, finds: ['bell'], stars: { sky: 2 }, finished: false, ended: false });
});

test('the stream opens only after the other Kanuma visits', () => {
  const task = Script.tasks.find(t => t.id === 'stream');
  assert.equal(Story.available(task, { done: ['calf', 'bull'] }), false);
  assert.equal(Story.available(task, { done: ['calf', 'bull', 'ratham'] }), true);
});

test('kind choices make the final lamp stronger', () => {
  const calm = Story.load(null), kind = Story.load({ v: 1, done: ['singer'], flags: { gift: 'rice', kite: 'spared', promise: 'visit' }, finds: ['bell', 'cane', 'dolls', 'regi'] });
  assert.equal(Story.kindness(calm), 0);
  assert.equal(Story.kindness(kind), 6);
});

test('every speaker exists, every choice has a consequence and both kite endings have words', () => {
  const people = new Set(['tara', 'thatha', 'amma', 'arjun', 'ammamma', 'meera', 'nanna', 'raghu', 'haridasu', 'siri', 'balu']);
  const asked = {};
  (function walk(lines) {
    for (const line of lines) {
      if (Array.isArray(line)) { assert.ok(line[0] === null || people.has(line[0]), line[0]); assert.ok(line[1].length > 0); }
      if (line.lines) walk(line.lines);
      if (line.ask) { asked[line.flag] = line.options.map(o => o.value); line.options.forEach(o => walk(o.then)); }
    }
  })([...Script.tasks.flatMap(t => [...t.before, ...(t.between || []), ...(t.after || [])]),
    ...['arrival', 'doorstep', 'ninth', 'stream', 'evening', 'blackout', 'gathering', 'gate', 'crossing', 'last'].flatMap(k => Script[k])]);
  asked.kite = ['spared', 'cut'];
  assert.deepEqual(Object.keys(asked).sort(), Object.keys(Script.choices).sort());
  for (const [flag, values] of Object.entries(asked)) for (const v of values) assert.ok(Script.choices[flag][v], flag + ' ' + v);
});

test('Tara can walk from the square to every person, task and festival memory', () => {
  for (const place of [...Script.tasks, ...Script.finds]) {
    const [x, y] = place.at, path = World.route({ x: 580, y: 390 }, { x, y }), end = path.at(-1);
    assert.ok(path.length >= 1);
    assert.ok(Math.hypot(end.x - x, end.y - y) < 70, place.id);
  }
});

test('every local file named by the page exists', () => {
  for (const [, path] of read('index.html').matchAll(/(?:src|href)="((?:src|assets)\/[^"]+)"/g)) assert.ok(existsSync(resolve(__dirname, '..', path)), path);
});

test('closing conversations resume after a reload, including the last visit of a day', () => {
  const done = ['wood','rangoli','singer','pallu'];
  const oldSave = {v:1,chapter:1,done,flags:{gift:'rice'}};
  assert.equal(Story.load(oldSave).pending, 'wood');
  const answered = {...oldSave,flags:{...oldSave.flags,spool:'kept'}};
  assert.equal(Story.load({...answered,pending:'rangoli'}).chapter, 1);
  assert.equal(Story.load(answered).chapter, 2);
  const next = {v:1,chapter:2,done:['echo','harvest','pongal','kites','sweets']};
  assert.equal(Story.load(next).pending, 'pongal');
  assert.equal(Story.load({...next,flags:{letter:'thatha'}}).chapter, 3);
  assert.equal(Story.load({v:1,chapter:3,done:['calf']}).pending, 'calf');
});

test('the doorstep and final night restore only completed checkpoints', () => {
  for (const [chapter,pending] of [[0,'door'],[4,'lamps'],[4,'ninth']]) {
    const saved = {v:1,chapter,pending,stars:{[pending]:2}};
    assert.equal(Story.load(saved).pending, pending);
    assert.equal(Story.load({...saved,stars:{}}).pending, undefined);
    assert.equal(Story.load({...saved,chapter:2}).pending, undefined);
  }
});

test('a Notebook preview cannot overwrite story choices, memories or scores', () => {
  const initial = Story.load({v:1,chapter:2,done:['harvest'],stars:{harvest:2},flags:{spool:'burned'},finds:['regi']});
  const before = plain(initial);
  const preview = Story.previewDay(initial,4);
  assert.equal(preview.flags.spool,'burned');
  assert.equal(preview.flags.kite,'spared');
  preview.finds.push('bell'); preview.stars.harvest=3; preview.flags.spool='kept';
  assert.deepEqual(plain(initial),before);
});

test('story startup works with restricted browser storage and malformed flags', () => {
  const realm = {StoryScript:Script};
  Object.defineProperty(realm,'localStorage',{get(){throw new Error('storage denied');}});
  const chapter = runInNewContext(read('src/story/story.js')+'\nStory.save.chapter',realm);
  assert.equal(chapter,0);
  for(const flags of [true,53,'kept',{gift:['rice']}]) {
    assert.deepEqual(plain(Story.load({v:1,flags}).flags),{});
  }
});

test('every way to welcome Meera leaves a single-stroke repair', () => {
  const spec = plain(Muggu.welcome());
  const board = Melika.board(spec.dots);
  let routes = 0;
  for (let mask = 0; mask < 2 ** board.gates.length; mask++) {
    const state = board.gates.map((_, i) => Boolean(mask & (1 << i)));
    if (spec.locked.some(i => state[i]) || Melika.count(board,state) !== 2) continue;
    spec.locked.forEach(i => { state[i] = true; });
    const strokes = Melika.solve(board,state,{locked:spec.locked});
    assert.equal(strokes.length,1);
    assert.ok(!spec.locked.includes(strokes[0]));
    state[strokes[0]] = !state[strokes[0]];
    assert.equal(Melika.count(board,state),1);
    routes++;
  }
  assert.equal(routes,4);
});

test('Bhogi Pallu follows the bonfire, rice offering and doorstep art, even on an earlier save', () => {
  const task = Script.tasks.find(t=>t.id==='pallu');
  const done = ['wood','singer','rangoli'];
  for (const missing of done) {
    assert.equal(Story.available(task,{done:done.filter(id=>id!==missing)}),false);
  }
  const older = Story.load({v:1,chapter:1,done,flags:{spool:'kept',gift:'rice'}});
  assert.equal(older.chapter,1);
  assert.ok(Story.available(task,older));
  assert.equal(Story.load({...older,done:[...done,'pallu']}).chapter,2);
  const dayTwo = Story.load({v:1,chapter:2,done:[...done,'echo','harvest','pongal','kites'],flags:{letter:'thatha'}});
  assert.equal(dayTwo.chapter,2);
  assert.equal(Story.load({...dayTwo,done:[...dayTwo.done,'sweets']}).chapter,3);
  assert.equal(Story.load({v:1,chapter:4,done}).chapter,4);
});

test('each village objective can be reached in the order suggested on screen', () => {
  for (const day of [1,2,3]) {
    const state = Story.previewDay(Story.load(null),day);
    const tasks = Script.tasks.filter(t=>t.chapter===day);
    for(const task of tasks) {
      assert.equal(Story.available(task,state),true,task.id);
      state.done.push(task.id);
    }
    assert.equal(tasks.some(t=>Story.available(t,state)),false);
  }
});

test('casual visits on every festival day give Tara a reply to each human host', () => {
  for (const chapter of [1,2,3]) {
    const people = ['amma','ammamma','thatha','nanna','arjun','meera','siri','balu'];
    if (chapter === 1) people.push('haridasu');
    for (const host of people) {
      assert.ok(Script.chatter[chapter][host].trim());
      assert.ok(Script.replies[chapter][host].trim());
    }
  }
});
