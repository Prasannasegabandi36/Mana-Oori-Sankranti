// Everything here is synthesised in the browser: a small Mohanam raga band,
// village ambience and effects. The recorded title track stays in game.js.
const Sound = (() => {
  let ctx, master, music, effects, air, noise, timer;
  const enabled = () => ctx && data.sound && ctx.state === 'running';
  const rand = (a, b) => a + Math.random()*(b-a);
  // Mohanam: Sa Ri Ga Pa Dha. Degree 5 is the next Sa. Negative degrees go below.
  const scale = [0,2,4,7,9], root = 146.83;
  const pitch = degree => root * 2 ** ((scale[((degree%5)+5)%5] + 12*Math.floor(degree/5))/12);

  function attach(context) {
    if (ctx || !context) return;
    ctx = context;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -14; limit.ratio.value = 5;
    master = ctx.createGain(); master.gain.value = .85;
    master.connect(limit).connect(ctx.destination);
    [music, effects, air] = [.75, .85, .5].map(v => {
      const g = ctx.createGain(); g.gain.value = v; g.connect(master); return g;
    });
    // A short feedback echo gives the plucked strings an open-air tail.
    const echo = ctx.createDelay(1), feed = ctx.createGain(), wet = ctx.createGain();
    echo.delayTime.value = .31; feed.gain.value = .32; wet.gain.value = .22;
    music.connect(echo); echo.connect(feed).connect(echo); echo.connect(wet).connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate*2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1;
    setMood(mood); setAir(levels);
    timer ||= setInterval(schedule, 110);
  }

  /* Instruments */
  const strings = new Map();
  function string(freq) {           // Karplus-Strong plucked string
    const key = Math.round(freq*4);
    if (strings.has(key)) return strings.get(key);
    const rate = ctx.sampleRate, n = Math.round(rate/freq), len = Math.floor(rate*2.1);
    const buffer = ctx.createBuffer(1, len, rate), out = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) out[i] = (Math.random()*2-1)*(i<n*.5?1:.65);
    for (let i = n; i < len; i++) out[i] = (out[i-n] + out[i-n+1])*.4985;
    for (let i = 0; i < 1200; i++) out[len-1-i] *= i/1200;
    strings.set(key, buffer);
    return buffer;
  }
  function envelope(t, attack, hold, release, level, out) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(level, t+attack);
    g.gain.setValueAtTime(level, t+attack+hold);
    g.gain.exponentialRampToValueAtTime(.0001, t+attack+hold+release);
    g.connect(out);
    return g;
  }
  function veena(freq, t = ctx.currentTime, level = .5, out = music) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = string(freq); f.type = 'lowpass'; f.frequency.value = Math.min(5200, freq*9);
    g.gain.value = level;
    s.connect(f).connect(g).connect(out);
    s.start(t);
  }
  function flute(freq, t, length, level = .12, out = music) {
    const g = envelope(t, .07, Math.max(.02, length-.12), .16, level, out);
    const wobble = ctx.createOscillator(), depth = ctx.createGain();
    wobble.frequency.value = 5.2; depth.gain.value = freq*.007;
    wobble.connect(depth);
    [[1,1],[2,.16],[3,.05]].forEach(([m,v]) => {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.frequency.setValueAtTime(freq*m*.985, t); o.frequency.linearRampToValueAtTime(freq*m, t+.08);
      a.gain.value = v; depth.connect(o.frequency); o.connect(a).connect(g);
      o.start(t); o.stop(t+length+.25);
    });
    wobble.start(t); wobble.stop(t+length+.25);
  }
  function reed(freq, t, length, level = .07, out = music) {   // Sannayi colour
    const g = envelope(t, .03, Math.max(.02, length-.08), .1, level, out), f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .8; f.connect(g);
    const o = ctx.createOscillator(), v = ctx.createOscillator(), d = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(freq*.95, t); o.frequency.linearRampToValueAtTime(freq, t+.06);
    v.frequency.value = 6; d.gain.value = freq*.012; v.connect(d).connect(o.frequency);
    o.connect(f); o.start(t); v.start(t); o.stop(t+length+.15); v.stop(t+length+.15);
  }
  function hit(t, length, type, freq, q, level, out) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    s.connect(f).connect(envelope(t, .002, 0, length, level, out));
    s.start(t, Math.random()); s.stop(t+length+.05);
  }
  function drum(kind, t = ctx.currentTime, level = .6, out = effects) {
    const deep = kind === 'dum', o = ctx.createOscillator();
    o.frequency.setValueAtTime(deep ? 165 : 420, t);
    o.frequency.exponentialRampToValueAtTime(deep ? 62 : 250, t+(deep ? .13 : .05));
    o.connect(envelope(t, .003, 0, deep ? .34 : .13, level, out));
    o.start(t); o.stop(t+.5);
    hit(t, deep ? .04 : .07, 'bandpass', deep ? 420 : 2300, .9, level*(deep ? .5 : .75), out);
  }
  function anklet(t = ctx.currentTime, level = .12, out = effects) {
    [3120,4170,5230,6210].forEach((f,i) => {
      const o = ctx.createOscillator();
      o.frequency.value = f*rand(.99,1.01);
      o.connect(envelope(t+i*.012, .002, 0, .22, level/(i+1), out));
      o.start(t+i*.012); o.stop(t+.4);
    });
  }

  /* Tunes. Each note is [degree, eighths]. null is a rest. */
  const tunes = {
    dawn: {beat:.36, voice:'flute', drone:.05, notes:[[5,4],[6,2],[7,6],[null,2],[7,1],[8,1],[7,2],[6,2],[5,6],[null,2],[4,2],[5,2],[6,4],[5,2],[4,2],[3,6],[null,4]]},
    day: {beat:.235, voice:'veena', drone:.035, drums:'x..o..x.x..o.oo.', notes:[[5,2],[7,1],[8,1],[9,2],[8,1],[7,1],[8,2],[7,1],[6,1],[5,4],[6,2],[7,1],[6,1],[5,2],[4,1],[3,1],[4,2],[5,2],[5,4],[7,2],[8,2],[10,3],[9,1],[8,1],[9,1],[8,1],[7,1],[6,4],[8,2],[7,1],[6,1],[7,1],[6,1],[5,1],[4,1],[5,6],[null,2]]},
    night: {beat:.4, voice:'veena', drone:.045, notes:[[5,3],[4,1],[3,4],[4,2],[5,2],[7,4],[6,3],[5,1],[4,4],[5,8],[8,3],[7,1],[6,4],[7,2],[6,2],[5,4],[3,2],[4,2],[5,8],[null,4]]},
    river: {beat:.42, voice:'flute', drone:.055, notes:[[3,4],[4,2],[5,6],[null,4],[7,3],[6,1],[5,4],[4,4],[null,4],[3,2],[4,2],[5,2],[4,2],[2,6],[null,6]]},
    tense: {beat:.3, voice:'low', drone:.06, drums:'x.......x..x....', notes:[[0,4],[null,4],[1,3],[0,1],[null,8],[-1,4],[0,4],[null,8]]},
    joy: {beat:.19, voice:'reed', drone:.03, drums:'x.oox.o.x.oox.oo', loud:1.5, notes:[[5,2],[5,2],[7,2],[8,2],[9,2],[8,2],[7,4],[8,2],[8,2],[9,2],[10,2],[9,2],[8,2],[7,4],[10,2],[9,2],[8,2],[7,2],[8,2],[7,2],[6,2],[5,2],[6,2],[7,2],[6,1],[5,1],[4,2],[5,8]]},
    off: null
  };
  let mood = 'off', tune = null, index = 0, nextNote = 0, nextBeat = 0, beat = 0, nextDrone = 0, duck = 0;
  function setMood(name) {
    mood = name; tune = tunes[name] || null; index = beat = 0;
    if (ctx) nextNote = nextBeat = nextDrone = ctx.currentTime+.25;
    // The recorded track plays only where the raga band is silent.
    if (name !== 'off') document.getElementById('music').pause();
    else if (ctx) startAudio();
  }
  function schedule() {
    if (!enabled() || document.hidden) { if (ctx) nextNote = nextBeat = nextDrone = Math.max(nextNote, ctx.currentTime+.1); return; }
    const now = ctx.currentTime, end = now+.45;
    wildlife(now);
    if (!tune || now < duck) { nextNote = nextBeat = nextDrone = Math.max(nextNote, now+.1); return; }
    // Returning from a throttled tab must not replay every missed note at once.
    if (nextNote < now) nextNote = now+.05;
    if (nextBeat < now) nextBeat = nextNote;
    if (nextDrone < now) nextDrone = now+.05;
    while (nextDrone < end) {
      [[0,0],[-2,.55],[0,1.15],[-5,1.75]].forEach(([d,at]) => veena(pitch(d), nextDrone+at, tune.drone*5));
      nextDrone += 2.6;
    }
    while (nextNote < end) {
      const [degree, length] = tune.notes[index++ % tune.notes.length], time = length*tune.beat;
      if (degree !== null) {
        const f = pitch(degree+(tune.voice === 'veena' ? 0 : 5)), l = tune.loud || 1;
        if (tune.voice === 'flute') flute(f, nextNote, time*.92);
        else if (tune.voice === 'reed') reed(f/2, nextNote, time*.9, .16);
        else if (tune.voice === 'low') veena(pitch(degree), nextNote, .35);
        else {
          veena(f, nextNote, .4*l);
          if (length > 3 && Math.random() < .5) veena(pitch(degree+2), nextNote+tune.beat*2, .16);
        }
      }
      nextNote += time;
    }
    while (tune.drums && nextBeat < end) {
      const c = tune.drums[beat++ % tune.drums.length], l = (tune.loud || .55)*.3;
      if (c === 'x') drum('dum', nextBeat, l, music);
      if (c === 'o') { drum('tak', nextBeat, l*.6, music); if (tune.voice === 'reed') anklet(nextBeat, .05, music); }
      nextBeat += tune.beat;
    }
  }

  /* Air: continuous beds plus scattered birds, crickets and sparks. */
  const beds = {};
  let levels = {}, nextBird = 0, nextCricket = 0, nextSpark = 0;
  function bed(name, type, freq, q) {
    if (beds[name]) return beds[name];
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; s.playbackRate.value = name === 'water' ? .8 : .5;
    f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    s.connect(f).connect(g).connect(air); s.start();
    return beds[name] = g;
  }
  function setAir(next) {
    levels = {...next};
    if (!ctx) return;
    [['water','bandpass',780,.5],['wind','lowpass',330,.7],['rain','highpass',2400,.3]].forEach(([n,t,f,q]) => {
      if (!beds[n] && !levels[n]) return;
      bed(n,t,f,q).gain.setTargetAtTime((levels[n]||0)*.35, ctx.currentTime, .6);
    });
  }
  function wildlife(now) {
    if (levels.birds && now > nextBird) {
      nextBird = now+rand(.5,3.4)/levels.birds;
      const base = rand(2100,3900), n = 1+Math.floor(rand(1,5));
      for (let i = 0; i < n; i++) {
        const t = now+.05+i*.13, o = ctx.createOscillator();
        o.frequency.setValueAtTime(base*rand(.95,1.08), t);
        o.frequency.exponentialRampToValueAtTime(base*rand(1.1,1.5), t+.05);
        o.frequency.exponentialRampToValueAtTime(base*.92, t+.1);
        o.connect(envelope(t, .012, .03, .07, .045*levels.birds, air)); o.start(t); o.stop(t+.2);
      }
    }
    if (levels.crickets && now > nextCricket) {
      nextCricket = now+rand(.35,.75);
      const f = rand(4150,4500);
      for (let i = 0; i < 5; i++) {
        const t = now+i*.043, o = ctx.createOscillator();
        o.frequency.value = f; o.connect(envelope(t, .006, .008, .02, .03*levels.crickets, air)); o.start(t); o.stop(t+.06);
      }
    }
    if (levels.fire && now > nextSpark) {
      nextSpark = now+rand(.03,.3);
      hit(now, rand(.01,.05), 'bandpass', rand(900,3800), 1.5, rand(.05,.35)*levels.fire, air);
    }
  }

  /* One-shot effects used by the scenes and games. */
  const play = fn => (...args) => { if (enabled()) fn(ctx.currentTime, ...args); };
  const api = {
    attach, setMood, setAir, pitch,
    get mood() { return mood; },
    get time() { return ctx ? ctx.currentTime : 0; },
    hush: seconds => { if (ctx) duck = ctx.currentTime+seconds; },
    pluck: play((t, degree, level = .5) => veena(pitch(degree), t, level, effects)),
    chord: play((t, degrees = [5,7,8,10]) => degrees.forEach((d,i) => veena(pitch(d), t+i*.09, .5, effects))),
    flute: play((t, degree, length = .5) => flute(pitch(degree), t, length, .16, effects)),
    drum: play((t, kind) => drum(kind, t, .7)),
    bell: play((t, level = .15) => anklet(t, level)),
    step: play(t => hit(t, .05, 'lowpass', 520, .7, .06, effects)),
    whoosh: play((t, level = .2) => {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
      s.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(280, t); f.frequency.exponentialRampToValueAtTime(1700, t+.28); f.frequency.exponentialRampToValueAtTime(260, t+.8);
      s.connect(f).connect(envelope(t, .22, .1, .55, level, effects)); s.start(t); s.stop(t+1);
    }),
    flour: play(t => hit(t, .14, 'highpass', 3600, .4, .09, effects)),
    snap: play(t => { hit(t, .12, 'highpass', 1500, .6, .6, effects); veena(110, t, .5, effects); }),
    ignite: play(t => { hit(t, .8, 'lowpass', 900, .5, .5, effects); hit(t+.05, .25, 'bandpass', 2600, .8, .2, effects); }),
    outage: play(t => {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(22, t+1.1);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      o.connect(f).connect(envelope(t, .01, .25, .9, .3, effects)); o.start(t); o.stop(t+1.4);
      hit(t, .08, 'highpass', 1800, 1, .4, effects);
    }),
    boom: play(t => { hit(t, 1.1, 'lowpass', 240, .5, .55, effects); hit(t+.08, .7, 'highpass', 3200, .4, .07, effects); }),
    talk: play((t, voice = 1) => {
      const o = ctx.createOscillator(), f = 190*voice*rand(.92,1.12);
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f*rand(.9,1.12), t+.05);
      o.connect(envelope(t, .008, .018, .04, .05, effects)); o.start(t); o.stop(t+.09);
    })
  };
  return api;
})();
