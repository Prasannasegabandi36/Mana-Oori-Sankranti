// The living village. One canvas draws the painted map, people, light and
// weather. Buttons for people and objects stay in the DOM for touch, keyboard
// and screen readers. Positions use the map's own 1152 × 768 grid.
const World = (() => {
  const W = 1152, H = 768, cell = 16, cols = W/cell, rows = H/cell;
  const map = new Image();
  map.src = 'assets/map.webp';

  // Roads and yards as capsules: x1, y1, x2, y2, radius.
  const ways = [
    [520,350,640,350,88],[440,350,720,350,48],
    [470,300,432,248,28],[432,248,428,205,26],[428,205,395,215,30],[175,235,390,235,42],[330,265,440,300,26],
    [590,205,590,285,62],[540,208,650,208,26],
    [668,290,702,235,28],[702,235,742,185,26],[742,185,770,168,16],[690,250,800,245,36],[800,245,880,235,30],
    [700,350,860,348,26],[860,348,985,328,18],[815,330,850,250,30],
    [455,350,330,362,26],[330,362,205,336,20],
    [490,410,425,505,34],[425,505,345,590,34],[345,590,250,680,32],[250,680,110,750,28],
    [650,410,705,500,34],[705,500,780,570,34],[780,570,865,620,34],[865,620,850,690,34],[850,690,740,735,28],[740,735,300,738,26],[300,738,245,690,34],
    [850,590,1110,590,32],[900,560,1000,575,26],[590,690,600,735,42]
  ];
  const distance = (x,y,[a,b,c,d]) => {
    const l = (c-a)**2+(d-b)**2, t = l ? Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/l)) : 0;
    return Math.hypot(x-a-t*(c-a), y-b-t*(d-b));
  };
  const walkable = (x,y) => ways.some(w => distance(x,y,w) <= w[4]);
  const grid = Array.from({length:cols*rows}, (_,i) => walkable((i%cols+.5)*cell, (Math.floor(i/cols)+.5)*cell));
  function nearestCell(x,y) {
    let best = -1, far = Infinity;
    grid.forEach((ok,i) => {
      if (!ok) return;
      const d = Math.hypot((i%cols+.5)*cell-x, (Math.floor(i/cols)+.5)*cell-y);
      if (d < far) { far = d; best = i; }
    });
    return best;
  }
  // Breadth-first over eight neighbours, then straightened by line of sight.
  function route(from, to) {
    const start = nearestCell(from.x,from.y), end = nearestCell(to.x,to.y);
    const back = new Int16Array(cols*rows).fill(-1), queue = [end];
    back[end] = end;
    for (let k = 0; k < queue.length && back[start] < 0; k++) {
      const i = queue[k], cx = i%cols, cy = Math.floor(i/cols);
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
        const nx = cx+dx, ny = cy+dy, n = ny*cols+nx;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || !grid[n] || back[n] >= 0) continue;
        back[n] = i; queue.push(n);
      }
    }
    if (back[start] < 0) return [to];
    const path = [];
    for (let i = start; i !== end; i = back[i]) path.push({x:(i%cols+.5)*cell,y:(Math.floor(i/cols)+.5)*cell});
    path.push(walkable(to.x,to.y) ? {x:to.x,y:to.y} : {x:(end%cols+.5)*cell,y:(Math.floor(end/cols)+.5)*cell});
    const clear = (a,b) => { const n = Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/8); for (let i = 1; i < n; i++) if (!walkable(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n)) return false; return true; };
    const short = []; let at = from, i = 0;
    while (i < path.length) {
      let j = path.length-1;
      while (j > i && !clear(at,path[j])) j--;
      short.push(at = path[j]); i = j+1;
    }
    return short;
  }

  const lamps = [[590,120,64],[530,108,40],[665,108,40],[880,465,46],[1068,488,56],[590,570,44],[262,208,0]];
  const strands = [[365,96,480,82,440,112],[760,84,880,70,815,104]];
  const river = [[20,60],[45,95],[12,140],[62,240],[80,275],[40,340],[18,410],[30,480],[60,590],[110,660],[70,640],[30,535],[90,690]];
  const {glow} = Scenery;
  const near = (a,b) => Math.hypot(a.x-b.x,(a.y-b.y)*1.25);

  // Host pins use the middle of the figure. Tara's coordinates are at her
  // feet. Keep a shared baseline, leaving room for a kite or a tray of sweets.
  function beside(me, host, people) {
    const gap = host.key === 'ox' ? 106 : 82;
    const options = [-1,1].map(dir => {
      const x = host.x+dir*gap, y = host.y+34;
      const occupied = people.some(p => p !== host && p.key && Math.abs(x-p.x)<67 && Math.abs(y-p.y-34)<70);
      const cost = near(me,{x,y}) + (occupied ? W : 0) + (walkable(x,y) ? 0 : 22);
      return {x,y,cost};
    });
    return options[0].cost < options[1].cost ? options[0] : options[1];
  }

  // config: hour, people, targets, start, art, decor, dark, follow, onStep
  function open(root, config) {
    root.innerHTML = '<div id="world" class="living" role="group" aria-label="Village map"><canvas aria-hidden="true"></canvas><div id="signs"></div><div class="compass" aria-hidden="true"></div></div>';
    const frame = root.firstElementChild, canvas = frame.querySelector('canvas'), c = canvas.getContext('2d');
    const signs = frame.querySelector('#signs'), compass = frame.querySelector('.compass');
    const veil = document.createElement('canvas'), v = veil.getContext('2d');
    const me = {x:config.start?.[0] ?? 580, y:config.start?.[1] ?? 372, flip:false, walking:false};
    const trail = [], held = new Set(), targets = [], sparks = [], puffs = [];
    const cam = {x:me.x, y:me.y};
    let baseScale = 1, partner = null;
    let path = [], after = null, w = 1, h = 1, scale = 1, dpr = 1, raf, last = 0, clock = 0, hour = config.hour ?? 9, goalHour = hour;
    let paused = false, over = false, stepAt = 0, focusOn = null, artImage = null, stuck = 0, shake = 0;
    const world = {
      me, targets, frame, trail, dark:config.dark || 0, lights:[], speed:config.pace || 1, hold:false,
      get hour() { return hour; }, get time() { return clock; },
      setHour(n, now = false) { goalHour = n; if (now || reduced) hour = n; },
      stop() { path = []; after = null; held.clear(); finger = null; me.walking = false; },
      pause(value) {
        paused = value;
        if (value) this.stop();
        else if (partner) {
          partner = focusOn = null;
          signs.style.visibility = '';
          me.talking = false;
        }
      },
      face(key) {
        const host = targets.find(t => t.key === key);
        if (!host) return;
        partner = host;
        const spot = beside(me,host,targets);
        me.x = spot.x; me.y = spot.y;
        me.flip = me.x > host.x;
        focusOn = {x:(me.x+host.x)/2, y:me.y};
        signs.style.visibility = 'hidden';
      },
      focus(point) { focusOn = point; },
      setArt(svg) { if (!svg) { artImage = null; return; } const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg width="420" height="420" ')); artImage = i; },
      walk, add, remove, burst:spray, screen, close, shake(n) { shake = reduced ? 0 : n; }, nearest
    };
    function screen(x,y) { return {x:(x-cam.x)*scale+w/2, y:(y-cam.y)*scale+h/2}; }
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = Math.max(1,frame.clientWidth); h = Math.max(1,frame.clientHeight);
      canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
      veil.width = Math.ceil(w/3); veil.height = Math.ceil(h/3);
      const cover = Math.max(w/W, h/H);
      scale = cover*(w > h ? 1.22 : 1.14);
      if (h < 480) scale = Math.max(cover, h/430);
      baseScale = scale;
    }
    const observer = new ResizeObserver(resize);
    observer.observe(frame); resize();

    function walk(x, y, then = null) {
      if (paused) return;
      path = reduced && !config.live ? [{x,y}] : route(me,{x,y});
      after = then; held.clear();
      if (reduced && !config.live) { me.x = path[0].x; me.y = path[0].y; path = []; after = null; then?.(); }
    }
    // A target is a person, a pickup or a place. It is always a real button.
    function add(t) {
      const b = document.createElement('button');
      b.className = 'worldPin '+(t.cls || '');
      b.innerHTML = t.html || '';
      b.setAttribute('aria-label', t.label);
      b.onclick = () => {
        if (paused) return;
        const spot = t.key ? beside(me,t,targets) : t;
        const at = t.at || [spot.x,spot.y];
        walk(at[0], at[1], () => { if (b.isConnected) t.action(t); });
        // A doorstep can be one step beyond the public path. Finish the
        // approach instead of snapping sideways when the conversation opens.
        const end = path.at(-1);
        if (t.key && !t.at && end && near(end,spot) > 3) path.push(spot);
      };
      t.el = b; targets.push(t); signs.append(b);
      return t;
    }
    function remove(t) { t.el.remove(); t.arrow?.remove(); const i = targets.indexOf(t); if (i >= 0) targets.splice(i,1); }
    function spray(x,y,n = 20,colours = ['#ffe885','#ff6397','#50fafa','#fff8cd']) {
      if (reduced) return;
      for (let i = 0; i < n; i++) { const a = Math.random()*Math.PI*2, s = 40+Math.random()*110; sparks.push({x,y:y-20,vx:Math.cos(a)*s,vy:Math.sin(a)*s-50,t:.5+Math.random()*.5,c:colours[i%colours.length]}); }
    }
    function nearest(limit = 92) {
      let best = limit, found = null;
      targets.forEach(t => { const d = near(me,{x:t.at?.[0] ?? t.x,y:t.at?.[1] ?? t.y}); if (d < best) { best = d; found = t; } });
      return found;
    }

    const dirs = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]};
    const blocked = () => paused || modal.open || over;
    const down = e => {
      if (blocked()) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (Object.hasOwn(dirs,key) && !e.target.closest?.('input')) {
        e.preventDefault(); path = []; after = null; held.add(key);
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      } else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('button')) { e.preventDefault(); nearest()?.el.click(); }
    };
    const up = e => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const blur = () => held.clear();
    addEventListener('keydown',down); addEventListener('keyup',up); addEventListener('blur',blur);
    // Hold to keep walking towards the finger, tap to walk to a point.
    let finger = null;
    const toMap = e => { const r = frame.getBoundingClientRect(); return {x:(e.clientX-r.left-w/2)/scale+cam.x, y:(e.clientY-r.top-h/2)/scale+cam.y}; };
    frame.onpointerdown = e => {
      if (blocked() || e.target.closest('button, .compass') || !e.isPrimary) return;
      finger = {id:e.pointerId, e, since:clock}; frame.setPointerCapture(e.pointerId);
      const p = toMap(e); walk(p.x,p.y); spray(p.x,p.y+18,5,['#fff3b8']);
    };
    frame.onpointermove = e => { if (finger?.id === e.pointerId) finger.e = e; };
    frame.onpointerup = frame.onpointercancel = e => { if (finger?.id === e.pointerId) finger = null; };

    function move(dt) {
      let dx = 0, dy = 0, done = null;
      if (!blocked() && !world.hold) {
        if (finger && clock-finger.since > .28) {
          const p = toMap(finger.e); dx = p.x-me.x; dy = p.y-me.y; path = []; after = null;
          if (Math.hypot(dx,dy) < 14) dx = dy = 0;
        } else if (path.length) {
          dx = path[0].x-me.x; dy = path[0].y-me.y;
          if (Math.hypot(dx,dy) < Math.max(3,dt*330)) { me.x = path[0].x; me.y = path[0].y; path.shift(); if (!path.length) { done = after; after = null; dx = dy = 0; } else { dx = path[0].x-me.x; dy = path[0].y-me.y; } }
        } else for (const k of held) { dx += dirs[k][0]; dy += dirs[k][1]; }
      }
      const len = Math.hypot(dx,dy);
      me.walking = len > 0 && !done;
      if (len && !done) {
        const step = (held.size || finger ? 200 : 290)*world.speed*dt;
        const nx = me.x+dx/len*step, ny = me.y+dy/len*step*.92;
        const ok = (x,y) => path.length || walkable(x,y) || !walkable(me.x,me.y);
        if (ok(nx,ny)) { me.x = nx; me.y = ny; }
        else if (ok(nx,me.y)) me.x = nx;
        else if (ok(me.x,ny)) me.y = ny;
        else stuck++;
        me.x = Math.max(60,Math.min(W-30,me.x)); me.y = Math.max(140,Math.min(H-10,me.y));
        // Keys give a unit direction. Only map and pointer targets need a dead zone.
        if (Math.abs(dx) > (held.size ? 0 : 3)) me.flip = dx < 0;
        if (clock > stepAt) { stepAt = clock+.27; Sound.step(); }
        trail.unshift({x:me.x,y:me.y}); if (trail.length > 700) trail.pop();
      }
      done?.();
    }

    function drawLight(d) {
      const night = Math.max(d.lamps, world.dark), s = scale/3;
      if (d.light[0] > 252 && !world.dark) return;
      const light = world.dark ? Daylight.mix(d.light,[22,22,58],world.dark) : d.light;
      v.globalCompositeOperation = 'source-over';
      v.fillStyle = Daylight.css(light); v.fillRect(0,0,veil.width,veil.height);
      v.globalCompositeOperation = 'lighter';
      const spot = (x,y,r,colour,a) => { const p = screen(x,y); glow(v,p.x/3,p.y/3,r*s,colour,a); };
      if (night > .1) {
        if (!world.dark) {
          lamps.forEach(([x,y,r]) => r && spot(x,y+20,r*2.6,[255,170,90],.85*night));
          strands.forEach(([a,b,e,f]) => { spot((a+e)/2,(b+f)/2+30,120,[255,190,110],.5*night); });
        }
        if (config.decor?.fire) spot(263,215,230+Math.sin(clock*9)*8,[255,140,60],night);
        if (!world.dark) spot(me.x,me.y-30,150,[255,190,130],.6*night);
      }
      world.lights.forEach(l => spot(l.x,l.y-26,l.r*(1+.03*Math.sin(clock*8+l.x)),l.colour || [255,190,110],l.a ?? 1));
      c.globalCompositeOperation = 'multiply';
      c.drawImage(veil,0,0,w,h);
      c.globalCompositeOperation = 'source-over';
    }
    function flame(x,y,size) {
      const p = screen(x,y), r = size*scale;
      glow(c,p.x,p.y-r*.3,r*2.6,[255,140,50],.42+.05*Math.sin(clock*11));
      [['#ff5a1f',1,0],['#ff9d2b',.72,1.7],['#ffe27a',.42,3.1]].forEach(([colour,k,o]) => {
        c.fillStyle = colour; c.beginPath(); c.moveTo(p.x-r*.36*k,p.y);
        for (let i = 0; i <= 8; i++) { const u = i/8, tip = i%2 ? .5+.42*Math.abs(Math.sin(clock*(7+i)+o)) : .22+.12*Math.sin(clock*9+i); c.lineTo(p.x-r*.36*k+r*.72*k*u, p.y-r*k*tip*Math.sin(Math.PI*(.12+.76*u))*1.25); }
        c.lineTo(p.x+r*.36*k,p.y); c.quadraticCurveTo(p.x,p.y+r*.16*k,p.x-r*.36*k,p.y); c.fill();
      });
      if (!reduced && Math.random() < .5) puffs.push({x:x+(Math.random()-.5)*size*.5,y:y-size*.6,vx:(Math.random()-.4)*14,vy:-40-Math.random()*50,t:1.4,spark:Math.random()<.55});
    }
    function draw(dt) {
      const d = Daylight.at(hour), art = [];
      c.setTransform(dpr,0,0,dpr,0,0);
      if (shake > .2) { c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake); shake *= .9; }
      const sx = (cam.x-w/2/scale)/W*1536, sy = (cam.y-h/2/scale)/H*1024;
      if (map.complete && map.naturalWidth) c.drawImage(map,sx,sy,w/scale/W*1536,h/scale/H*1024,0,0,w,h);
      else { c.fillStyle = '#926134'; c.fillRect(0,0,w,h); }
      // Cloud shadows and river glints
      if (!reduced && d.lamps < .5) for (let i = 0; i < 3; i++) { const p = screen(((clock*14+i*520)%1700)-260,180+i*210); c.fillStyle = 'rgba(40,30,70,.085)'; c.beginPath(); c.ellipse(p.x,p.y,170*scale,62*scale,-.12,0,Math.PI*2); c.ellipse(p.x+110*scale,p.y+26*scale,120*scale,50*scale,.1,0,Math.PI*2); c.fill(); }
      river.forEach(([x,y],i) => { const a = Math.max(0,Math.sin(clock*(1.1+i*.13)+i*2)); const p = screen(x+Math.sin(clock*.5+i)*5,y+((clock*7+i*9)%22)); c.strokeStyle = 'rgba(235,252,255,'+a*.75+')'; c.lineWidth = 1.6*scale; c.beginPath(); c.moveTo(p.x-9*scale*a,p.y); c.quadraticCurveTo(p.x,p.y-3*scale,p.x+9*scale*a,p.y); c.stroke(); });
      if (artImage?.complete && artImage.naturalWidth) { const p = screen(config.artAt?.[0] ?? 578,config.artAt?.[1] ?? 345), s = 172*scale; c.save(); c.translate(p.x,p.y); c.scale(1,.62); c.drawImage(artImage,-s/2,-s/2,s,s); c.restore(); }
      config.under?.(c,world);
      const light = d.light;
      function figure(key,x,y,height,pose) {
        const p = screen(x,y);
        if (pose.talking) glow(c,p.x,p.y-height*.57,height*.76,[255,201,97],.45);
        Puppet.draw(c,key,p.x,p.y,height,clock,{...pose,still:reduced});
        return p;
      }
      targets.forEach(t => {
        if (t.key) art.push([t.y+34,() => figure(t.key,t.x,t.y+34,(t.size || 92)*scale,{
          talking:t.talking, cheer:t.cheer, flip:t.flip ?? me.x < t.x-10,
          face:t === partner ? Math.sign(me.x-t.x) : 0
        })]);
        else if (t.paint) art.push([t.y,() => t.paint(c,screen(t.x,t.y),scale,clock)]);
      });
      (config.extras || []).forEach(a => { if (a.hidden) return; a.move?.(a,dt,world); art.push([a.y,() => { const p = screen(a.x,a.y); a.paint ? a.paint(c,p,scale,clock) : Puppet.draw(c,a.key,p.x,p.y,(a.size || 88)*scale,clock,a.pose || {}); }]); });
      art.push([me.y,() => {
        const p = figure('tara',me.x,me.y,84*scale,{walking:me.walking,flip:me.flip,
          talking:me.talking,face:partner ? Math.sign(partner.x-me.x) : 0});
        config.carry?.(c,p,scale,clock,me);
      }]);
      if (config.decor?.fire) art.push([222,() => flame(263,212,56*(config.decor.fire === true ? 1 : config.decor.fire))]);
      if (config.decor?.steam) for (let i = 0; i < 3 && !reduced; i++) if (Math.random() < .06) puffs.push({x:1068+(Math.random()-.5)*16,y:462,vx:4,vy:-22,t:1.7});
      art.sort((a,b) => a[0]-b[0]).forEach(a => a[1]());
      for (const p of puffs) { p.t -= dt; p.x += p.vx*dt; p.y += p.vy*dt; const q = screen(p.x,p.y); c.fillStyle = p.spark ? 'rgba(255,210,110,'+Math.max(0,p.t)+')' : 'rgba(236,226,236,'+Math.max(0,p.t*.16)+')'; c.beginPath(); c.arc(q.x,q.y,(p.spark ? 1.6 : 6+(1.6-p.t)*9)*scale,0,Math.PI*2); c.fill(); }
      for (let i = puffs.length-1; i >= 0; i--) if (puffs[i].t <= 0) puffs.splice(i,1);
      drawLight(d);
      // Emissive details sit above the darkness.
      if (!world.dark && d.lamps > .15) {
        lamps.forEach(([x,y,r]) => { if (!r) return; const p = screen(x,y); glow(c,p.x,p.y,r*scale*.8,[255,186,96],.5*d.lamps); });
        strands.forEach(([a,b,e,f,mx,my]) => { for (let i = 0; i <= 9; i++) { const u = i/9, q = 1-u, p = screen(q*q*a+2*q*u*mx+u*u*e,q*q*b+2*q*u*my+u*u*f); glow(c,p.x,p.y,11*scale,[255,216,130],.8*d.lamps*(.75+.25*Math.sin(clock*3+i))); } });
      }
      if (d.lamps > .4 || world.dark) for (let i = 0; i < 24; i++) { const n = Scenery.noise, p = screen(n(i)*W+Math.sin(clock*.3+i)*30,n(i+30)*H+Math.cos(clock*.4+i)*20); glow(c,p.x,p.y,8*scale,[222,240,110],.8*Math.max(0,Math.sin(clock*1.4+i*2))); }
      else for (let i = 0; i < 5; i++) { const p = screen([330,480,790,1080,700][i]+Math.sin(clock*.6+i*3)*36,[160,190,200,250,600][i]+Math.sin(clock*1.1+i)*18), f = Math.abs(Math.sin(clock*10+i))*4.6*scale; c.fillStyle = ['#ffe14d','#ff7bb0','#fff','#7fe0ff','#ffa53d'][i]; c.beginPath(); c.ellipse(p.x-f*.5,p.y,f*.6,3.6*scale,.5,0,Math.PI*2); c.ellipse(p.x+f*.5,p.y,f*.6,3.6*scale,-.5,0,Math.PI*2); c.fill(); }
      world.lights.forEach(l => { if (!l.core) return; const p = screen(l.x,l.y-26); glow(c,p.x,p.y,30*scale,[255,206,110],.85); });
      config.over?.(c,world,dt);
      for (const p of sparks) { p.t -= dt; p.vy += 190*dt; p.x += p.vx*dt; p.y += p.vy*dt; const q = screen(p.x,p.y); c.globalAlpha = Math.max(0,Math.min(1,p.t*2)); c.fillStyle = p.c; c.beginPath(); c.arc(q.x,q.y,2.6*scale,0,Math.PI*2); c.fill(); }
      c.globalAlpha = 1;
      for (let i = sparks.length-1; i >= 0; i--) if (sparks[i].t <= 0) sparks.splice(i,1);
    }
    function pins() {
      const pad = 34, bottom = h < 480 ? 54 : 96;
      targets.forEach(t => {
        const p = screen(t.x, t.key ? t.y+34 : t.y);
        t.el.style.transform = 'translate('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px) translate(-50%,'+(t.key ? '-14%' : '-50%')+')';
        const off = p.x < 10 || p.x > w-10 || p.y < 50 || p.y > h-20;
        if (t.quest && off && !paused) {
          if (!t.arrow) { t.arrow = document.createElement('i'); t.arrow.innerHTML = '<img alt="" src="'+(t.icon || Puppet.cast[t.key]?.src || 'assets/story/muggu-pin.svg')+'"><b></b>'; t.arrow.onclick = () => t.el.click(); compass.append(t.arrow); }
          const ax = Math.max(pad,Math.min(w-pad,p.x)), ay = Math.max(92,Math.min(h-bottom,p.y));
          t.arrow.hidden = false; t.arrow.style.transform = 'translate('+ax+'px,'+ay+'px)';
          t.arrow.lastElementChild.style.rotate = Math.atan2(p.y-ay,p.x-ax)+'rad';
        } else if (t.arrow) t.arrow.hidden = true;
      });
      const close = !paused && nearest(70);
      targets.forEach(t => t.el.classList.toggle('near',t === close));
    }
    function tick(ms) {
      if (over) return;
      // Retain real walking speed on slower devices. Small steps keep Tara from
      // skipping over a lamp or crossing a wall between rendered frames.
      const dt = Math.min(.35,(ms-(last || ms))/1000); last = ms;
      const steps = Math.max(1,Math.ceil(dt/.05)), delta = dt/steps;
      for (let i = 0; i < steps && !modal.open; i++) {
        clock += delta;
        if (hour !== goalHour) {
          const change = Math.sign(goalHour-hour)*delta*.55;
          hour = Math.abs(goalHour-hour) < Math.abs(change) ? goalHour : hour+change;
        }
        move(delta);
        if (over) return;
        config.onStep?.(world,delta);
        if (over) return;
      }
      const ease = reduced ? 1 : Math.min(1,dt*4.5);
      const closeUp = Math.max(baseScale,Math.min(w/191,h/325));
      scale += ((partner ? closeUp : baseScale)-scale)*ease;
      const f = focusOn || me, zx = w/2/scale, zy = h/2/scale;
      const offset = partner ? -h*(h<500 ? 0 : .065)/scale : focusOn ? h*.13/scale : 14;
      const tx = Math.max(zx,Math.min(W-zx,f.x)), ty = Math.max(zy,Math.min(H-zy,f.y+offset));
      cam.x += (tx-cam.x)*(last && clock > .1 ? ease : 1); cam.y += (ty-cam.y)*(clock > .1 ? ease : 1);
      if (zx*2 >= W) cam.x = W/2;
      if (zy*2 >= H) cam.y = H/2;
      draw(dt); pins();
      raf = requestAnimationFrame(tick);
    }
    function close() {
      over = true; cancelAnimationFrame(raf); observer.disconnect();
      removeEventListener('keydown',down); removeEventListener('keyup',up); removeEventListener('blur',blur);
    }
    if (config.art) world.setArt(config.art);
    (config.targets || []).forEach(add);
    raf = requestAnimationFrame(tick);
    return world;
  }
  return {open, route, walkable, near, beside, W, H};
})();
