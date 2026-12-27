// The Ninth Dot: a three-day story that uses every activity in the village.
const Story = (() => {
  const S = StoryScript, storeKey = 'rangoliverse-story-v1';
  const blank = () => ({v:1, chapter:0, done:[], flags:{}, finds:[], stars:{}, finished:false, ended:false});
  const tasksOf = chapter => S.tasks.filter(t => t.chapter === chapter);
  // A completed minigame and its closing conversation form one checkpoint.
  // Earlier saves could be written between them without recording that fact.
  function recover(s, pending) {
    const tasks = tasksOf(s.chapter);
    const finished = tasks.filter(t => s.done.includes(t.id));
    const interrupted = finished.find(t => t.id === pending && t.after?.length)
      || finished.find(t => t.after?.some(line => line.ask && !s.flags[line.flag]));
    if (interrupted) s.pending = interrupted.id;
    else if (tasks.length && tasks.length === finished.length) s.chapter++;
    if ((s.chapter === 0 && pending === 'door') ||
        (s.chapter === 4 && ['lamps','ninth'].includes(pending))) {
      if (s.stars[pending] && !s.ended) s.pending = pending;
    }
    return s;
  }
  // Rebuild a save from known values only, so damaged storage cannot break play.
  function load(raw) {
    const s = blank();
    if (!raw || raw.v !== 1) return s;
    if (Number.isInteger(raw.chapter)) s.chapter = Math.max(0,Math.min(4,raw.chapter));
    const ids = S.tasks.map(t => t.id);
    s.done = ids.filter(id => Array.isArray(raw.done) && raw.done.includes(id));
    s.finds = S.finds.map(f => f.id).filter(id => Array.isArray(raw.finds) && raw.finds.includes(id));
    for (const [k,v] of Object.entries(S.choices)) if (typeof raw.flags?.[k] === 'string' && raw.flags[k] !== 'name' && Object.hasOwn(v,raw.flags[k])) s.flags[k] = raw.flags[k];
    for (const id of [...ids,'sky','door','lamps','ninth']) if ([1,2,3].includes(raw.stars?.[id])) s.stars[id] = raw.stars[id];
    s.finished = raw.finished === true; s.ended = s.finished && raw.ended === true;
    // This run's first flight is distinct from the best score kept across replays.
    if (s.chapter === 2 && !s.ended && !s.done.includes('kites') && !s.flags.kite &&
        [1,2,3].includes(raw.kiteFlight) && s.stars.kites >= raw.kiteFlight) s.kiteFlight = raw.kiteFlight;
    return recover(s,raw.pending);
  }
  let save = blank(), original = null;
  try { save = load(JSON.parse(localStorage.getItem(storeKey))); } catch { /* storage may be blocked */ }
  const store = () => { if (original) return; try { localStorage.setItem(storeKey,JSON.stringify(save)); } catch { notify('Progress is available in this tab only.'); } };
  const kindness = s => (s.flags.gift ? 1 : 0)+(s.flags.kite === 'spared' ? 1 : 0)+(s.flags.promise ? 1 : 0)+Math.min(2,Math.floor(s.finds.length/2))+(s.done.includes('singer') ? 1 : 0);
  const available = (t, s) => !s.done.includes(t.id) && (t.needs || []).every(id => s.done.includes(id));

  let run = 0, talking = null; // Anything started under an older run is ignored.
  const alive = token => token === run;

  /* Dialogue */
  function talk(lines, {speak = () => {}, scene = null, host = $('adventure')} = {}) {
    talking?.cancel();
    return new Promise(finish => {
      const box = document.createElement('div');
      box.className = 'talk'; box.setAttribute('role','group'); box.setAttribute('aria-label','Conversation');
      box.innerHTML = '<div class="talkFace"><canvas width="260" height="260"></canvas></div><div class="talkBody"><strong></strong><p aria-live="polite"></p><div class="talkChoices"></div></div><div class="talkActions"><button class="talkSkip">Skip</button><button class="talkNext">Next</button></div>';
      host.append(box);
      const face = box.querySelector('canvas'), fc = face.getContext('2d'), nameTag = box.querySelector('strong'), p = box.querySelector('p'), options = box.querySelector('.talkChoices'), skip = box.querySelector('.talkSkip');
      const queue = [...lines]; let full = '', shown = 0, timer, raf, who = null, waiting = null, ended = false;
      const paint = ms => { if (ended) return; fc.clearRect(0,0,260,260); if (who) Puppet.draw(fc,who,who === 'ox' ? 120 : 130,who === 'ox' ? 262 : 415,who === 'ox' ? 220 : 400,ms/1000,{talking:shown < full.length,shadow:false,still:reduced}); raf = requestAnimationFrame(paint); };
      raf = requestAnimationFrame(paint);
      function end() { if (ended) return; ended = true; cleanupTalk(); finish(); }
      function cleanupTalk() { clearTimeout(timer); cancelAnimationFrame(raf); removeEventListener('keydown',key,true); box.remove(); speak(null); if (talking === control) talking = null; }
      const control = {cancel() { ended = true; cleanupTalk(); }};
      talking = control;
      function type() {
        if (ended) return;
        if (reduced) shown = full.length; else shown = Math.min(full.length,shown+1);
        p.textContent = full.slice(0,shown);
        if (who && shown%3 === 1) Sound.talk(Puppet.cast[who].voice);
        if (shown < full.length) timer = setTimeout(type,/[.,!?…]/.test(full[shown-1]) ? 105 : 21);
        else { speak(null); box.classList.add('ready'); }
      }
      function next() {
        clearTimeout(timer); box.classList.remove('ready','asking');
        const line = queue.shift();
        if (!line) return end();
        if (line.when) { if (line.when(save)) queue.unshift(...line.lines); return next(); }
        if (line.page) { notebook(host).then(() => { if (!ended) next(); }); box.classList.add('away'); waiting = 'page'; return; }
        box.classList.remove('away'); waiting = null;
        if (line.hug) { scene?.hug?.(); return next(); }
        if (line.ask) {
          const answered = line.options.find(o => o.value === save.flags[line.flag]);
          if (!answered) return ask(line);
          queue.unshift(...answered.then);
          return next();
        }
        [who, full] = line; shown = 0;
        box.classList.toggle('narrator',!who); nameTag.textContent = who ? Puppet.cast[who].name : ''; p.textContent = ''; speak(who); type();
      }
      function ask(line) {
        waiting = 'ask'; who = 'tara'; full = line.ask; shown = full.length; speak(null);
        box.classList.remove('narrator'); box.classList.add('asking'); nameTag.textContent = 'Tara'; p.textContent = line.ask;
        options.replaceChildren(...line.options.map(o => {
          const b = document.createElement('button'); b.textContent = o.text;
          b.onclick = e => { e.stopPropagation(); options.replaceChildren(); save.flags[line.flag] = o.value; store(); Sound.chord([5,8]); queue.unshift(...o.then); next(); };
          return b;
        }));
        options.firstElementChild.focus({preventScroll:true});
      }
      const advance = () => { if (waiting || ended) return; if (shown < full.length) { clearTimeout(timer); shown = full.length; p.textContent = full; speak(null); box.classList.add('ready'); } else next(); };
      box.querySelector('.talkNext').onclick = advance;
      box.onclick = e => { if (e.target.closest('button')) return; advance(); };
      // Skipping never makes a choice for the player.
      skip.onclick = () => {
        if (waiting) return;
        while (queue.length && !queue[0].ask && !queue[0].page && !queue[0].hug) { const l = queue.shift(); if (l.when?.(save)) queue.unshift(...l.lines); }
        next();
      };
      const key = e => { if (modal.open || e.target.closest?.('button')) return; if (['Enter',' ','ArrowRight'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) advance(); } };
      addEventListener('keydown',key,true);
      next();
    });
  }

  /* The notebook page: nine dots, one of them outside. */
  function pageArt(inside, faces = false) {
    const b = Melika.board(Muggu.square(3,3)), locked = [9,11], open = b.gates.map((_,i) => [0,2,5,4,7,8,10].includes(i));
    if (inside) open[locked[0]] = true;
    const lines = Melika.trace(b,open), svg = lines.map(l => '<path d="'+Melika.points(b,open,l,8).map((p,i) => (i ? 'L' : 'M')+(p.x*100).toFixed(1)+' '+(p.y*100).toFixed(1)).join('')+'Z"/>');
    const own = lines.findIndex(l => l.length === 4 && l[0].dot === 8);
    return '<svg viewBox="-170 -170 340 340" role="img" aria-label="Nine dots. One line goes around eight of them. The ninth is outside."><g fill="none" stroke="#7c2b34" stroke-width="7" stroke-linejoin="round">'+svg.filter((_,i) => i !== own || inside).join('')+'</g><g fill="#7c2b34">'+S.names.map((_,i) => '<circle cx="'+(i%3-1)*100+'" cy="'+(Math.floor(i/3)-1)*100+'" r="'+(i === 8 ? 9 : 7)+'"'+(i === 8 && !inside ? ' class="outsider"' : '')+'/>').join('')+'</g></svg>';
  }
  function notebook(host) {
    return new Promise(done => {
      const el = document.createElement('div'); el.id = 'page';
      el.innerHTML = '<div class="paper"><small>Ammamma’s rangoli designs</small>'+pageArt(false)+'<button class="primary">Look closer</button></div>'; host.append(el);
      const b = el.querySelector('button'); b.focus({preventScroll:true}); Sound.pluck(3,.4);
      let looked = false;
      b.onclick = () => { if (!looked) { looked = true; el.classList.add('looked'); b.textContent = 'Close the notebook'; Sound.pluck(1,.6); } else { el.remove(); done(); } };
    });
  }

  /* Landscape scenes. Actors use fractions of the screen for x. */
  function theatre(options) {
    cleanup?.(); cleanup = null;
    const box = document.createElement('div'); box.className = 'theatre'; box.innerHTML = '<canvas aria-hidden="true"></canvas><div class="bars"></div>';
    stage.replaceChildren(box);
    const canvas = box.firstElementChild, c = canvas.getContext('2d');
    const s = {kind:'road', hour:5, dark:0, actors:[], lamps:[], time:0, ...options, tweens:[], speaker:null, box,
      to(obj, key, value, seconds) { if (reduced) { obj[key] = value; return Promise.resolve(); } return new Promise(done => s.tweens.push({obj,key,from:obj[key] ?? 0,value,t:0,seconds,done})); },
      wait: seconds => new Promise(done => s.tweens.push({obj:{x:0},key:'x',from:0,value:1,t:0,seconds:reduced ? Math.min(.4,seconds) : seconds,done})),
      speak: who => { s.speaker = who; },
      actor: key => s.actors.find(a => a.key === key)
    };
    let w = 1, h = 1, raf, last = 0;
    const resize = () => { const d = Math.min(devicePixelRatio || 1,2); w = Math.max(1,canvas.clientWidth); h = Math.max(1,canvas.clientHeight); canvas.width = w*d; canvas.height = h*d; c.setTransform(d,0,0,d,0,0); };
    const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
    function frame(ms) {
      const dt = modal.open ? 0 : Math.min(.75,(ms-(last || ms))/1000); last = ms; s.time += dt;
      for (const t of [...s.tweens]) { t.t += dt/t.seconds; const u = Math.min(1,t.t), e = u*u*(3-2*u); t.obj[t.key] = t.from+(t.value-t.from)*e; if (u >= 1) { s.tweens.splice(s.tweens.indexOf(t),1); t.done(); } }
      const tall = w < h, ground = s.ground || (tall ? .56 : h < 480 ? .62 : .66), size = Math.min(h*(tall ? .2 : .3),w*(tall ? .36 : .3))*(s.scale || 1);
      const now = reduced ? 2 : s.time;
      Scenery.draw(c,w,h,{...s,ground:s.kind === 'court' ? ground+.02 : ground},now);
      const d = Daylight.at(s.hour), light = s.dark ? Daylight.mix(d.light,[70,66,120],s.dark) : s.kind === 'court' ? [225,196,208] : d.light;
      s.art?.(c,w,h,ground,now);
      s.lamps.forEach(l => { const y = h*ground+h*(l.y || .05); Scenery.glow(c,w*l.x,y,size*(l.r || .8),[255,176,76],.62*(l.a ?? 1)); });
      const span = tall ? 1 : Math.min(1,h*1.45/w);
      [...s.actors].sort((a,b) => (a.y || 0)-(b.y || 0)).forEach(a => {
        const x = w/2+(a.x-.5)*w*span, y = h*ground+h*(.045+(a.y || 0)), moving = s.tweens.some(t => t.obj === a && t.key === 'x');
        const partner = s.actors.length === 2 ? s.actors.find(other => other !== a) : null;
        const facing = partner ? Math.sign(partner.x - a.x) : a.face ?? (s.actors.length > 2 ? Math.sign(.5-a.x) : 0);
        Puppet.draw(c,a.key,x,y,size*(a.size || 1),now,{face:facing,light:a.lit ? [255,226,190] : light,walking:moving,talking:s.speaker === a.key,flip:a.flip,lean:a.lean || 0,cheer:a.cheer,still:reduced});
        if (a.lantern) Scenery.lantern(c,x+size*(a.flip ? -.33 : .33),y-size*.28,size*.085,now);
        if (a.diya) { Scenery.glow(c,x+size*.2,y-size*.3,size*.55,[255,190,90],.85); c.fillStyle = '#fff0b8'; c.beginPath(); c.ellipse(x+size*.2,y-size*.33,size*.022,size*.05,0,0,7); c.fill(); c.fillStyle = '#b5562c'; c.beginPath(); c.ellipse(x+size*.2,y-size*.285,size*.07,size*.035,0,0,Math.PI); c.fill(); }
      });
      s.above?.(c,w,h,dt,ground);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    cleanup = () => { cancelAnimationFrame(raf); observer.disconnect(); talking?.cancel(); };
    return s;
  }
  function openStage(mode, label = '', title = '') {
    screen(label,title,mode);
    setIcon('help','book','Open notebook');
    $('help').hidden = false; $('help').onclick = journal;
    if ([0,4].includes(save.chapter) || mode.includes('storyDay')) setIcon('home','home','Home');
  }
  function air(hour, extra = {}) { Sound.setAir({...Daylight.air(hour),...extra}); }

  function titleCard(chapter) {
    const c = S.chapters[chapter], el = document.createElement('div');
    el.className = 'dayCard'; el.innerHTML = '<small>'+(chapter > 0 && chapter < 4 ? 'Day '+chapter : chapter ? 'The last night' : 'Before the festival')+'</small><h2>'+c.name+'</h2>'+(c.line ? '<p>'+c.line+'</p>' : '');
    $('adventure').append(el);
    return el;
  }
  // Keep the animation optional, including for keyboard and touch players.
  async function intro(s, card, animation) {
    const skip = document.createElement('button');
    skip.className = 'skipIntro'; skip.textContent = 'Skip animation';
    $('adventure').append(skip);
    const tapped = new Promise(done => { skip.onclick = card.onclick = s.box.onclick = () => done(true); });
    const skipped = await Promise.race([tapped,animation]);
    card.remove(); skip.remove(); s.box.onclick = null;
    if (skipped) s.tweens.length = 0;
    return skipped;
  }
  // The sun or moon crosses the whole sky between chapters.
  async function passage(chapter, from, to) {
    const token = run;
    openStage('storyScene');
    const s = theatre({kind:'road',hour:from,ground:.8}), card = titleCard(chapter);
    Sound.setMood(Daylight.mood(to)); air(to);
    s.to(s,'hour',from < to ? to : to+24,5.2);
    await intro(s,card,s.wait(5.4));
    return alive(token);
  }

  async function prologue() {
    const token = run;
    openStage('storyScene');
    if (save.pending === 'door') return afterDoor(token);
    let s = theatre({kind:'road',hour:4.4,bus:.02,actors:[{key:'tara',x:.72,flip:true},{key:'thatha',x:-.12,lantern:true,lit:true}]});
    Sound.setMood('night'); air(4.4,{fire:0});
    const card = titleCard(0);
    s.to(s,'bus',1,4.6);
    s.wait(2.6).then(() => { card.remove(); if (alive(token)) s.to(s.actor('thatha'),'x',.36,2.2); });
    const skipped = await intro(s,card,s.wait(4.8));
    if (!alive(token)) return;
    if (skipped) { s.bus = 1; s.actor('thatha').x = .36; }
    s.actor('tara').lit = true; s.to(s.actor('tara'),'x',.64,.8);
    await talk(S.arrival,{speak:s.speak,scene:s}); if (!alive(token)) return;
    s = theatre({kind:'court',hour:4.8,dark:.55,actors:[{key:'ammamma',x:.36,lit:true},{key:'tara',x:.64,flip:true,lit:true}],lamps:[{x:.5,y:.12,r:1.5}]});
    await talk(S.doorstep,{speak:s.speak,scene:s}); if (!alive(token)) return;
    cleanup(); openStage('activity lineActivity','With Ammamma','The Doorstep');
    const stars = await puzzle({...Muggu.boards.door,faces:['thatha','amma','ammamma','tara'],people:['Thatha','Amma','Ammamma','Tara']}); if (!alive(token)) return;
    save.pending = 'door'; grade('door',stars);
    return afterDoor(token);
  }
  async function afterDoor(token) {
    openStage('storyScene');
    const s = theatre({kind:'court',hour:5.2,dark:.4,actors:[{key:'ammamma',x:.36,lit:true},{key:'tara',x:.64,flip:true,lit:true}],lamps:[{x:.5,y:.12,r:1.5}]});
    await talk(S.ninth,{speak:s.speak,scene:s}); if (!alive(token)) return;
    delete save.pending; save.chapter = 1; store(); begin(1,true);
  }
  const grade = (id, stars) => { save.stars[id] = Math.max(save.stars[id] || 0,stars); store(); };
  const puzzle = spec => new Promise(done => { cleanup = Muggu.play(stage,spec,{win:done}); });

  // One playable beat. Original activities also count towards the free village.
  function game(task, mount, label, title, mode) {
    return new Promise(done => {
      openStage(mode || 'activity',label,title);
      let won = false; const token = run;
      const api = {tone:() => chime(), kindness:kindness(save), place:(id,fills) => { festival.art = {id,fills}; },
        win:(stars,extra) => { if (won || !alive(token)) return; won = true; chime(true); done([stars,extra]); }};
      cleanup = mount(stage,api);
    });
  }
  const starLine = n => '★'.repeat(n)+'☆'.repeat(3-n);

  function speakerFor(world) {
    return who => {
      world.me.talking = who === 'tara';
      world.targets.forEach(t => { t.talking = !!who && t.key === who; });
      (world.extras || []).forEach(a => { a.pose = {...a.pose,talking:a.key === who}; });
    };
  }

  async function whiteKite(task, token) {
    const stars = save.kiteFlight;
    openStage('storyScene');
    const s = theatre({kind:'river',hour:16.6,homeLight:0,actors:[{key:'arjun',x:.36},{key:'tara',x:.64,flip:true}]});
    await talk(task.between,{speak:s.speak}); if (!alive(token)) return;
    Sound.setMood('river');
    // Commit the choice before its animation. Reloading now resumes the conversation.
    const onChoice = (score,cut) => {
      if (!alive(token) || !save.kiteFlight) return;
      delete save.kiteFlight;
      save.flags.kite = cut ? 'cut' : 'spared';
      save.done.push(task.id);
      save.pending = task.id;
      grade('sky',score);
    };
    await game(task,(root,api) => Challenges.sky(root,{...api,onChoice}),'Across the stream','The White Kite','activity wide');
    if (alive(token)) return day(task.chapter,{task,stars});
  }

  async function doTask(task, world) {
    const token = ++run;
    const speak = speakerFor(world);
    world.pause(true); world.face(task.who);
    $('villageFoot').hidden = true;
    if (task.then === 'sky' && save.kiteFlight) return whiteKite(task,token);
    if (task.before.length) await talk(task.before,{speak});
    if (!alive(token)) return;
    const name = Puppet.cast[task.who].name, label = S.chapters[task.chapter].name+' · With '+name;
    let stars = 0;
    if (task.id === 'stream') return riverside();
    if (task.stop !== undefined) {
      const games = [woodQuest,rangoliGame,SkyGames.kite,SkyGames.pongal,FieldGames.cattle,FieldGames.harvest];
      [stars] = await game(task,games[task.stop],label,task.stop ? stops[task.stop].title : 'Gather firewood',task.stop ? 'activity' : 'bhogi');
      if (!alive(token)) return;
      Family.award(festival,task.stop,stars); storeVisit();
      if (task.then === 'sky') {
        save.kiteFlight = stars;
        grade(task.id,stars);
        return whiteKite(task,token);
      }
    } else if (task.play) {
      const {mount,title,mood} = festivalGame(task.id);
      Sound.setMood(mood);
      [stars] = await game(task,mount,label,title,'activity wide');
    }
    else if (task.muggu) { openStage('activity lineActivity',label,Muggu.boards[task.muggu].name); stars = await puzzle(Muggu.boards[task.muggu]); chime(true); }
    if (!alive(token)) return;
    if (!save.done.includes(task.id)) save.done.push(task.id);
    save.pending = task.id;
    if (stars) grade(task.id,stars); else store();
    await day(task.chapter,{task,stars});
  }

  const spots = {thatha:[330,232],amma:[590,206],arjun:[842,226],ammamma:[905,552],meera:[600,640],nanna:[398,486],siri:[728,344],balu:[745,530]};
  const findIcons = {gobbemma:'<circle cx="20" cy="25" r="11" fill="#7a5a2f"/><path d="M20 6l4 9 8-2-5 8H13l-5-8 8 2z" fill="#ffc42b" stroke="#c96a12"/>',regi:'<circle cx="13" cy="24" r="8" fill="#c2392f"/><circle cx="26" cy="26" r="8" fill="#e2762b"/><circle cx="20" cy="14" r="8" fill="#9bb533"/>',dolls:'<path d="M13 35V20h14v15z" fill="#e0457b"/><circle cx="20" cy="13" r="8" fill="#f0b06d"/><path d="M12 11q8-11 16 0" fill="#5a2a1b"/>',cane:'<path d="M12 36L20 5M24 36L27 8" stroke="#8fbf3f" stroke-width="6"/><path d="M14 27h6M17 16h6M24 24h6" stroke="#5c7f22" stroke-width="2"/>',thread:'<rect x="9" y="8" width="22" height="5" rx="2" fill="#a8622c"/><rect x="12" y="13" width="16" height="15" fill="#ff4f87"/><path d="M12 17h16M12 21h16M12 25h16" stroke="#ffc3d6"/><rect x="9" y="28" width="22" height="5" rx="2" fill="#a8622c"/>',ariselu:'<circle cx="20" cy="20" r="14" fill="#b8651f"/><circle cx="20" cy="19" r="11" fill="#db8c35"/><path d="M14 15h2M22 13h2M18 21h2M26 20h2M15 25h2M23 26h2" stroke="#fff0c0" stroke-width="2.5"/>',bell:'<path d="M9 29q3-4 3-12a8 8 0 0 1 16 0q0 8 3 12z" fill="#ffc83d" stroke="#8a4d13" stroke-width="2"/><circle cx="20" cy="33" r="4" fill="#8a4d13"/>',stone:'<ellipse cx="20" cy="27" rx="16" ry="8" fill="#777080"/><ellipse cx="20" cy="19" rx="15" ry="7" fill="#a49dac"/><path d="M27 17V6" stroke="#8a4d13" stroke-width="4"/>'};
  const findIcon = id => '<svg viewBox="0 0 40 40" aria-hidden="true">'+findIcons[id]+'</svg>';

  async function day(chapter, back = null) {
    const token = ++run, plan = S.chapters[chapter], list = tasksOf(chapter);
    const pending = list.find(t => t.id === save.pending);
    if (!back && pending) back = {task:pending,stars:save.stars[pending.id] || 0};
    openStage('village storyDay',chapter > 0 ? 'Day '+chapter : '',plan.name);
    const count = list.filter(t => save.done.includes(t.id)).length;
    // Keep the bonfire and the singer in the morning, even if visited in a different order.
    const hourAt = n => chapter === 1 ? [5.2,6,7.2,9,18.5][n]
      : plan.hours[0]+(plan.hours[1]-plan.hours[0])*n/list.length;
    const hourNow = () => hourAt(count);
    const before = hourAt(Math.max(0,count-Number(Boolean(back))));
    const fire = chapter === 1 && save.done.includes('wood') ? 1 : 0, extras = [], here = {...spots};
    if (chapter === 1) here.haridasu = [330,372];
    if (chapter === 3) { here.ox = [543,367]; here.balu = [692,354]; here.siri = [745,530]; }
    const start = back ? [back.task.at[0]+(back.task.at[0] < 1000 ? 44 : -44),back.task.at[1]+58] : chapter === 1 ? [554,362] : [580,410];
    const world = World.open(stage,{hour:before,start,extras,art:chapter > 1 || save.done.includes('rangoli') ? painting() : '',decor:{fire,steam:chapter === 2}});
    world.extras = extras; world.setHour(hourNow());
    cleanup = () => { world.close(); talking?.cancel(); };
    const mood = () => Daylight.mood(world.hour); Sound.setMood(mood()); air(hourNow(),{water:.3,fire:fire*.4});

    function person(key) {
      const [x,y] = here[key], task = list.find(t => t.who === key && !t.place && available(t,save));
      return world.add({key,x,y,size:key === 'ox' ? 104 : ['siri','balu'].includes(key) ? 75 : 92,quest:!!task,cls:'host'+(task ? ' wants' : ''),label:Puppet.cast[key].name+(task ? '. '+task.goal : ''),
        html:'<i></i><span>'+Puppet.cast[key].name+'</span>'+(task ? '<b class="ask" aria-hidden="true"></b>' : ''),
        action:() => task ? doTask(task,world) : chat(key)});
    }
    async function chat(key) {
      const mine = run; world.pause(true); world.face(key);
      $('villageFoot').hidden = true;
      const lines = key === 'ox'
        ? [['tara',save.done.includes('bull') ? 'The bells are quiet. He’s resting after the dance.' : 'I hear his bells. Balu knows the steps!']]
        : [[key,S.chatter[chapter][key]], ['tara',S.replies[chapter][key]]];
      await talk(lines,{speak:speakerFor(world)});
      if (!alive(mine)) return;
      world.pause(false);
      $('villageFoot').hidden = false;
    }
    function refresh() {
      [...world.targets].forEach(world.remove);
      Object.keys(here).forEach(person);
      list.filter(t => t.place && available(t,save)).forEach(t => world.add({x:t.at[0],y:t.at[1],quest:true,icon:'assets/people/raghu.svg',cls:'ready actionPin',html:'<span>To the stream</span>',label:t.goal,action:() => doTask(t,world)}));
      S.finds.filter(f => f.chapter <= chapter && !save.finds.includes(f.id)).forEach(f => world.add({x:f.at[0],y:f.at[1],cls:'find',html:findIcon(f.id),label:'Something in the grass: '+f.name,action:pin => {
        world.remove(pin); save.finds.push(f.id); store(); world.burst(f.at[0],f.at[1],18); Sound.chord([7,8,10]);
        openDialog('<div class="eyebrow">Festival memory '+save.finds.length+' / '+S.finds.length+'</div><div class="findArt">'+findIcon(f.id)+'</div><h2 id="modalTitle">'+f.name+'</h2><p>'+f.text+'</p><button class="primary" id="foundIt">Keep it</button>','memory');
        $('foundIt').onclick = () => modal.close();
      }}));
      foot();
    }
    function foot() {
      const next = list.filter(t => available(t,save)), el = $('villageFoot'); el.hidden = false;
      el.innerHTML = '<button class="goal"><b>'+list.filter(t => save.done.includes(t.id)).length+' / '+list.length+'</b><span></span></button><button class="journalButton">'+icon('book')+'Notebook</button>';
      const goal = el.querySelector('.goal'); goal.lastElementChild.textContent = next[0]?.goal || 'Evening is coming';
      goal.onclick = () => { const t = next[0]; if (t) world.targets.find(x => t.place ? x.label === t.goal : x.key === t.who)?.el.click(); };
      el.querySelector('.journalButton').onclick = journal;
    }
    refresh();
    if (back) {
      world.pause(true); world.face(back.task.who); $('villageFoot').hidden = true;
      if (back.stars) toast(back.stars,back.task);
      await talk(back.task.after || [],{speak:speakerFor(world)});
      if (!alive(token)) return;
      Sound.setMood(Daylight.mood(hourNow()));
      delete save.pending;
      recover(save);
      store();
      if (save.chapter !== chapter) return begin(save.chapter,true);
      if (save.pending) return day(chapter);
      world.pause(false); world.focus(null); refresh();
    } else {
      world.pause(false);
      if (chapter === 1 && !save.done.length) notify('Tap a person to talk. Drag or use arrow keys to walk.');
    }
  }
  function toast(stars, task) {
    const el = document.createElement('div'); el.className = 'starToast'; el.innerHTML = '<b>'+starLine(stars)+'</b>'; $('adventure').append(el); setTimeout(() => el.remove(),2600);
  }

  async function riverside() {
    const token = ++run;
    openStage('storyScene');
    const s = theatre({kind:'river',hour:17.2,boat:.78,homeLight:.4,rowers:[['raghu',-.05,.62,{}]],actors:[{key:'tara',x:.1,face:1}]});
    Sound.setMood('river'); air(17.2,{water:1});
    s.to(s.actor('tara'),'x',.34,2); await s.to(s,'boat',.62,3); if (!alive(token)) return;
    s.speak = who => { s.speaker = who; s.rowers[0][3] = {talking:who === 'raghu',flip:true,face:-1}; };
    s.speak(null); s.to(s,'hour',18.3,60);
    await talk(S.stream,{speak:s.speak,scene:s}); if (!alive(token)) return;
    s.to(s,'boat',.86,3.4); await s.to(s,'hour',18.7,3); if (!alive(token)) return;
    save.done.push('stream'); save.chapter = 4; store(); begin(4,true);
  }

  async function night() {
    const token = run;
    openStage('storyScene');
    const folk = [['thatha',.14],['ammamma',.27],['amma',.4],['tara',.52],['arjun',.64],['meera',.76],['nanna',.89]].map(([key,x],i) => ({key,x,y:i%2*.012,flip:x > .55}));
    if (save.pending === 'ninth') return crossing(token);
    if (save.pending === 'lamps') return afterLamps(token,folk);
    let s = theatre({kind:'court',hour:19.4,actors:folk,scale:.86});
    Sound.setMood('day'); air(19.4);
    await talk(S.evening,{speak:s.speak}); if (!alive(token)) return;
    Sound.outage(); Sound.setMood('tense'); s.to(s,'dark',1,.25); s.box.classList.add('jolt');
    await s.wait(1.5); if (!alive(token)) return;
    await talk(S.blackout,{speak:s.speak}); if (!alive(token)) return;
    Sound.setMood('hush'); air(20.5,{wind:1.2});
    const [stars] = await game(null,Challenges.lamps,'The last night','Carry the Light','village lampsActivity'); if (!alive(token)) return;
    save.pending = 'lamps'; grade('lamps',stars);
    return afterLamps(token,folk);
  }
  async function afterLamps(token,folk) {
    openStage('storyScene');
    const s = theatre({kind:'court',hour:20.5,dark:.8,scale:.86,actors:folk.map(f => ({...f,diya:true,lit:true})),lamps:[{x:.5,y:.14,r:2.4}]});
    Sound.setMood('night'); air(20.5);
    await talk(S.gathering,{speak:s.speak}); if (!alive(token)) return;
    cleanup(); openStage('activity lineActivity','One line, everyone inside','The Ninth Dot');
    const b = Melika.board(Muggu.square(3,3)), outside = b.sides[8].filter(i => i >= 0);
    const last = await puzzle({dots:Muggu.square(3,3),open:[...'001111111010'].map(v => v === '1'),echo:false,locked:outside,outside:8,goal:2,faces:S.circle,people:S.names,name:'The Ninth Dot',
      text:'Draw one line around all of us. Raghu’s dot stays outside, as it always has.',notes:[5,6,7,8,10,3,9,4,0],
      stage:async control => { await talk(S.gate); if (!alive(token)) return; Sound.ignite(); control.unlock(outside,true,'His gate is open, and the old line has come apart. Make it one again, with him inside.'); }}); if (!alive(token)) return;
    save.pending = 'ninth'; grade('ninth',last);
    return crossing(token);
  }
  async function crossing(token) {
    openStage('storyScene');
    Sound.setMood('river');
    let s = theatre({kind:'river',hour:20.7,boat:1.15,homeLight:1,rowers:[['raghu',-.05,.62,{flip:true}]],scale:.92,actors:[{key:'thatha',x:.34,face:1,diya:true,lit:true},{key:'tara',x:.2,diya:true,lit:true},{key:'ammamma',x:.07,y:.01,diya:true,lit:true}],lamps:[{x:.24,y:.04,r:1.8},{x:.46,y:.06,r:1}]});
    air(20.7,{water:.9}); Sound.setMood('river');
    s.speak = who => { s.speaker = who; if (s.rowers) s.rowers[0][3] = {talking:who === 'raghu',flip:true,face:-1}; };
    await talk([S.crossing[0]],{speak:s.speak}); if (!alive(token)) return;
    await s.to(s,'boat',.64,6.5); if (!alive(token)) return;
    s.rowers = null; s.actors.push({key:'raghu',x:.62,flip:true,face:-1,lit:true});
    await s.to(s.actor('raghu'),'x',.52,1.4); if (!alive(token)) return;
    s.hug = () => { Sound.setMood('off'); Sound.setMood('night'); Sound.chord([0,3,5,8,10]); s.to(s.actor('raghu'),'x',.432,1.3); s.to(s.actor('thatha'),'x',.375,1.3); s.to(s.actor('raghu'),'lean',.12,1.6); s.to(s.actor('thatha'),'lean',.12,1.6); s.actor('thatha').diya = false; };
    await talk(S.crossing.slice(1),{speak:s.speak,scene:s}); if (!alive(token)) return;
    const all = [['thatha',.1],['raghu',.21],['ammamma',.33],['amma',.45],['tara',.56],['arjun',.67],['meera',.78],['nanna',.9]].map(([key,x],i) => ({key,x,y:i%2*.012,flip:x > .6,lit:true}));
    s = theatre({kind:'court',hour:20.9,dark:.75,scale:.78,actors:all,lamps:[{x:.5,y:.15,r:2.6}]});
    s.wait(1.2).then(() => { if (alive(token)) { s.to(s,'dark',0,1.4); s.lamps = []; Sound.ignite(); } });
    await talk(S.last,{speak:s.speak}); if (!alive(token)) return;
    delete save.pending; save.finished = save.ended = true; store(); ending();
  }
  function ending() {
    run++; campaign = null; finale();
    // The epilogue waits until the first fireworks have been seen.
    const epoch0 = epoch;
    setTimeout(() => { if (epoch0 === epoch && !modal.open) epilogue(); },reduced ? 600 : 6500);
  }
  const totalStarsHere = () => Object.values(save.stars).reduce((a,b) => a+b,0);
  function epilogue() {
    openDialog('<div class="eyebrow">The Ninth Dot</div><h2 id="modalTitle">Your Sankranti</h2>'+
      '<div class="endingActions"><button id="endPhoto" class="primary">Family photo</button><button id="backToSky">Watch the fireworks</button></div>'+
      '<div class="pageSmall">'+pageArt(true)+'</div><div class="choicesMade">'+
      Object.entries(S.choices).filter(([k]) => save.flags[k]).map(([k,v]) => '<p><b>'+v.name+'</b>'+v[save.flags[k]]+'</p>').join('')+'</div>'+
      '<p class="small">'+totalStarsHere()+' stars · '+save.finds.length+' / '+S.finds.length+' festival memories. A different choice changes what people say.</p>'+
      '<div class="secondary"><button id="endAgain">Play the story again</button></div>','book epilogue');
    $('backToSky').onclick = () => modal.close();
    $('endPhoto').onclick = postcardDialog;
    if (original) {
      $('endAgain').textContent = 'End preview';
      $('endAgain').onclick = leave;
    } else $('endAgain').onclick = restart;
  }
  function restart() {
    openDialog('<h2 id="modalTitle">Begin again?</h2><p>The story starts from the bus stop and your choices are cleared. Village stars, festival memories and puzzles stay.</p><button class="primary" id="againYes">Begin again</button><div class="secondary"><button id="againNo">Not now</button></div>');
    $('againNo').onclick = () => modal.close();
    $('againYes').onclick = () => { save = {...blank(),finds:save.finds,stars:save.stars,finished:save.finished}; store(); modal.close(); play(0); };
  }

  // Standalone visits never call grade(), store() or Family.award().
  function festivalGame(key) {
    switch (key) {
      case 'pallu': return {mount:Bhogi.play,title:'Bhogi Pallu',day:'Bhogi',mood:'day'};
      case 'sweets': return {mount:Sweets.play,title:'Family sweets',day:'Sankranti',mood:'day'};
      case 'bull': return {mount:Challenges.dance,title:'Gangireddu’s Dance',day:'Kanuma',mood:'hush'};
      case 'ratham': return {mount:(root,api)=>Muggu.play(root,Muggu.boards.ratham,api),title:'Chariot muggu',day:'Kanuma',mood:'hush'};
    }
  }
  function visitMoment(key, tour = null) {
    const {title,day,mount,mood} = festivalGame(key);
    screen(day,title,key === 'ratham' ? 'activity lineActivity' : 'activity wide');
    setIcon('home',tour ? 'undo' : 'home',tour ? 'Back to Festival Tour' : 'Home');
    $('home').onclick = tour ? tour.back : () => show('titlePage');
    const scene = epoch;
    let won = false;
    Sound.setMood(mood);
    cleanup = mount(stage,{tone:()=>chime(), win:earned => {
      if (won || scene !== epoch) return;
      won = true;
      chime(true);
      if (tour) return tour.finish(key,earned);
      openDialog('<div class="eyebrow">'+day+'</div><h2 id="modalTitle">'+title+'</h2>'+stars(earned)+
        '<p>'+({sweets:'Three laddus to share with friends and family.',pallu:'A blessing each for Siri and Balu.',ratham:'One flour line winds through the chariot.',bull:'The last bell rings.'})[key]+'</p>'+
        '<button class="primary" id="momentMore">More activities</button><div class="secondary"><button id="momentRetry">Replay</button><button id="momentHome">Home</button></div>','result');
      $('momentRetry').onclick = () => visitMoment(key);
      $('momentHome').onclick = () => show('titlePage');
      $('momentMore').onclick = () => { show('titlePage'); journal(); };
    }});
  }

  function journal() {
    const now = campaign ? save.chapter : -1;
    openDialog('<div class="eyebrow">'+totalStarsHere()+' stars</div><h2 id="modalTitle">Notebook</h2><div class="pageSmall">'+pageArt(save.finished)+'</div>'+
      (!campaign ? '<h3>Festival moments</h3><div class="moments"><button data-moment="pallu">Bhogi Pallu</button><button data-moment="sweets">Family sweets</button><button data-moment="ratham">Chariot muggu</button></div>' : '')+
      '<h3>Days</h3><p class="small">Choose a different day to preview it. Return home to keep playing your saved story.</p><div class="days">'+S.chapters.map((c,i) => { const l = tasksOf(i), n = l.filter(t => save.done.includes(t.id)).length; return '<button data-day="'+i+'"'+(i === now ? ' class="now"' : '')+'><b>'+c.name+'</b><span class="previewDetail">'+c.preview+'</span><small>'+(i < save.chapter || save.finished ? 'Visited' : i === save.chapter ? (l.length ? n+' / '+l.length : 'Here') : 'Preview')+'</small></button>'; }).join('')+'</div>'+
      (now > 0 && now < 4 ? '<h3>Today</h3><ul class="todo">'+tasksOf(now).map(t => '<li class="'+(save.done.includes(t.id) ? 'did' : '')+'">'+t.goal+(save.stars[t.id] ? ' <b>'+starLine(save.stars[t.id])+'</b>' : '')+'</li>').join('')+'</ul>' : '')+
      '<details class="familyWords"><summary>Family and festival words</summary>'+
        '<p><b>Amma</b> and <b>Nanna</b> are Tara’s mother and father. She calls her grandmother <b>Ammamma</b> and her grandfather <b>Thatha</b>.</p>'+
        '<p>A <b>muggu</b> is a rangoli drawn on the ground. Tara uses rice flour. A <b>ratham</b> is a chariot.</p>'+
        '<p>For <b>Bhogi Pallu</b>, the family showers children with flowers and <b>regi pallu</b> (jujubes). They finish with <b>harathi</b>, a blessing with a lamp.</p>'+
        '<p><b>Haridasu</b> is a travelling devotional singer. <b>Gangireddu</b> is the decorated bull that dances to the music.</p>'+
        '<p><b>Laddus</b> are round sweets. <b>Murukulu</b> are crunchy savoury snacks. <b>Sweet pongal</b> is a rice dish made with jaggery.</p></details>'+
      '<h3>Festival memories '+save.finds.length+' / '+S.finds.length+'</h3><div class="memories">'+S.finds.map(f => save.finds.includes(f.id) ? '<button data-find="'+f.id+'" aria-label="'+f.name+'">'+findIcon(f.id)+'</button>' : '<span aria-label="Not found yet">?</span>').join('')+'</div><p id="findText" class="small" role="status"></p>'+
      (campaign ? '<p class="small">Tap the ground to walk, or use WASD and Enter. Gold arrows point to people who need you.</p>' : ''),'book journal');
    modal.querySelectorAll('[data-moment]').forEach(b => { b.onclick = () => visitMoment(b.dataset.moment); });
    modal.querySelectorAll('[data-day]').forEach(b => { b.onclick = () => jump(+b.dataset.day); });
    modal.querySelectorAll('[data-find]').forEach(b => { b.onclick = () => { const f = S.finds.find(x => x.id === b.dataset.find); $('findText').textContent = f.name+'. '+f.text; }; });
  }
  // Notebook visits are disposable. Keep the real story and solo village intact.
  function previewDay(state,chapter) {
    const copy = load(state);
    delete copy.pending;
    delete copy.kiteFlight;
    const defaults = {spool:'kept',gift:'rice',letter:'thatha',kite:'spared',promise:'visit',word:'dot'}, owner = {spool:1,gift:1,letter:2,kite:2,promise:3,word:3};
    copy.done = S.tasks.filter(t => t.chapter < chapter).map(t => t.id);
    for (const [k,v] of Object.entries(defaults)) if (owner[k] < chapter) copy.flags[k] ||= v; else delete copy.flags[k];
    copy.chapter = chapter;
    copy.ended = false;
    return copy;
  }
  function jump(chapter) {
    modal.close();
    if (chapter === save.chapter && !save.ended) {
      if (!campaign) play();
      return;
    }
    original ||= save;
    save = previewDay(original,chapter);
    play(chapter);
    notify('Preview only · Your saved story is safe.');
  }

  function begin(chapter, travelled) {
    run++;
    const token = run;
    if (chapter === 0) return prologue();
    if (chapter === 2 && save.kiteFlight && !save.pending) return whiteKite(S.tasks.find(t => t.then === 'sky'),token);
    if (chapter === 4) return (travelled ? passage(4,18.4,19.4) : Promise.resolve(true)).then(ok => { if (ok && alive(token)) night(); });
    const from = {1:4.9,2:19,3:18.8}[chapter], to = S.chapters[chapter].hours[0];
    return (travelled ? passage(chapter,from,to) : Promise.resolve(true)).then(ok => { if (ok && alive(token)) day(chapter); });
  }
  function play(chapter = save.chapter) {
    together = false;
    festival = original ? Family.load(saves[0],Muggulu) : saves[0];
    campaign = {home:() => { const inVillage = $('adventure').classList.contains('storyDay'); if (inVillage || save.chapter === 0 || save.chapter === 4) leave(); else { run++; talking?.cancel(); day(save.chapter); } }};
    const fresh = !save.pending && chapter > 0 && !tasksOf(chapter).some(t => save.done.includes(t.id));
    begin(chapter,fresh);
  }
  function leave() { run++; talking?.cancel(); campaign = null; show('titlePage'); }
  function stop() { run++; talking?.cancel(); campaign = null; }

  // Quick Play has no campaign, so a guest can try the central mechanic
  // without taking over the current player’s story or two-player session.
  function quickPlay() {
    const spec = Muggu.welcome();
    screen('Sankranti · Quick Play',spec.name,'activity lineActivity');
    setIcon('home','home','Home');
    $('home').onclick = () => show('titlePage');
    cleanup = Muggu.play(stage,spec,{win:(earned,result) => {
      chime(true);
      const svg = Courtyard.draw(spec.dots,result.open);
      openDialog('<div class="eyebrow">Happy Sankranti</div><h2 id="modalTitle">Meera made it!</h2>'+
        '<div class="welcomeArt" aria-hidden="true">'+svg+'</div>'+stars(earned)+
        '<p>Your line now holds all six of you. Lay it in flowers on the courtyard floor.</p>'+
        '<button class="primary" id="keepMuggu">Place my rangoli</button>'+
        '<div class="secondary"><button id="retryWelcome">Replay</button><button id="moreLoops">More puzzles</button><button id="doorHome">Home</button></div>','result');
      $('keepMuggu').onclick = () => placeCourtyardSvg(svg);
      $('retryWelcome').onclick = quickPlay;
      $('moreLoops').onclick = doorsteps;
      $('doorHome').onclick = () => show('titlePage');
    }});
  }

  /* Endless doorstep puzzles after Quick Play. */
  let practiceLevel = 0;
  function doorsteps() {
    const spec = Muggu.practice(practiceLevel,Date.now()%100000+1);
    screen('One Line',spec.name,'activity lineActivity');
    setIcon('home','home','Home'); $('home').onclick = () => show('titlePage');
    cleanup = Muggu.play(stage,spec,{tone:() => chime(),win:n => {
      chime(true); practiceLevel++;
      openDialog('<div class="eyebrow">'+spec.name+'</div><h2 id="modalTitle">One line</h2>'+stars(n)+'<p>Nobody is left outside.</p><button class="primary" id="nextDoor">Next doorstep</button><div class="secondary"><button id="doorHome">Home</button></div>','result');
      $('nextDoor').onclick = doorsteps; $('doorHome').onclick = () => show('titlePage');
    }});
  }
  if (typeof document !== 'undefined') {
    $('story').onclick = () => {
      if (!save.ended) return play();
      together = false; festival = saves[0]; campaign = null;
      finale(); epilogue();
    };
    $('oneLine').onclick = quickPlay;
    $('memories').onclick = journal;
    $('tour').onclick = FestivalTour.create(visitMoment,festivalGame).open;
  }
  function label() {
    if (original) {
      save = original;
      original = null;
      festival = saves[0];
    }
    $('story').firstElementChild.textContent = save.ended ? 'Your Sankranti'
      : save.pending || save.chapter || save.done.length ? 'Continue the Story' : 'Begin the Story';
  }
  if (typeof document !== 'undefined') {
    label();
    // Defer menu input until all the games and their handlers are ready.
    $('modeMenu').removeAttribute('inert');
    $('preparing').remove();
  }
  return {load, previewDay, kindness, available, play, stop, label, jump, reunited:() => save.finished, get save() { return save; }};
})();
if (typeof module !== 'undefined') module.exports = Story;
