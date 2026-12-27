// The playable melika muggu. Tap the gates between dots until every loose line
// has become one. The finished line is then walked by a lamp that plays a note
// for each dot it passes, so every solution has its own tune.
const Muggu = (() => {
  const {css} = Daylight, {glow} = Scenery, tau = Math.PI*2;
  const inks = [[255,206,92],[255,92,140],[64,214,200],[150,226,92],[190,130,255],[255,140,64],[96,180,255],[255,240,214],[255,120,220],[120,236,170],[255,176,150],[176,196,255],[232,232,120]];
  const square = (w,h) => Array.from({length:w*h}, (_,i) => [i%w-(w-1)/2, Math.floor(i/w)-(h-1)/2]);
  const diamond = n => { const out = []; for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) if (Math.abs(x)+Math.abs(y) <= n) out.push([x,y]); return out; };
  const everyGate = dots => Melika.board(dots).gates.map(() => true);

  const boards = {
    door:   {dots:square(2,2), open:[false,false,false,false], echo:false, name:'The Doorstep', guide:true, text:'Tap the gold diamonds between faces. Join all four loops into one line.'},
    echo:   {dots:square(3,3), open:everyGate(square(3,3)), echo:true, name:'The Echo', text:'This muggu is balanced. Whatever you change on one side also changes on the other. Turn three lines into one.'},
    ratham: {dots:square(5,2), open:Array.from('1101001111001', n => n === '1'), echo:true, chariot:true, name:'The Chariot', text:'Tap the gold diamonds on the chariot. Each stroke turns the opposite gate too. Join all ten dots in one loop.'}
  };

  // The middle panel of the ratham is the live puzzle. Cache the surrounding
  // flour drawing at screen resolution so only its moving strands redraw.
  const chariotFrame = {centre:528, spacing:116};
  // Source rectangle around the playable panel in the 1000-unit drawing.
  // Apply the same projection to the artwork, strokes and pointer targets.
  function chariotView(size,closeUp) {
    const scale = size / (closeUp ? 640 : 1000);
    const height = closeUp ? 288*scale : size;
    const middle = closeUp ? height/2 : chariotFrame.centre*scale;
    const extent = 1000*scale;
    return {
      height, middle, unit:chariotFrame.spacing*scale, extent,
      left:(size-extent)/2, top:middle-chariotFrame.centre*scale
    };
  }
  function drawChariot(pixels) {
    const layer = document.createElement('canvas');
    layer.width = layer.height = pixels;
    const c = layer.getContext('2d');
    c.scale(pixels/1000,pixels/1000);
    c.lineJoin = c.lineCap = 'round';
    const flour = '#fff3d4', yellow = '#ffcc35', saffron = '#ff7621', red = '#eb194d';
    const lotus = '#f32a90', blue = '#2056a2', green = '#00b095', shade = '#341332';
    function shape(d, colour, width = 4, edge = flour) {
      const path = new Path2D(d);
      if (colour) { c.fillStyle = colour; c.fill(path); }
      if (width) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(path); }
    }
    function dot(x,y,r,colour = flour,edge = 0) {
      c.beginPath(); c.arc(x,y,r,0,tau);
      c.fillStyle = colour; c.fill();
      if (edge) { c.strokeStyle = flour; c.lineWidth = edge; c.stroke(); }
    }
    function radial(x,y,n,draw) {
      c.save(); c.translate(x,y);
      for (let i = 0; i < n; i++) { draw(i); c.rotate(tau/n); }
      c.restore();
    }
    function wheel(x) {
      dot(x,766,107,red,6);
      dot(x,766,91,yellow,4);
      dot(x,766,82,blue,4);
      radial(x,766,12,i => {
        dot(0,-99,4);
        shape('M0 -12 Q-29 -41 0 -77 Q29 -41 0 -12Z',i%2 ? green : '#189bd1',3);
        shape('M0 -12 L0 -65',null,5,yellow);
      });
      dot(x,766,28,red,5); dot(x,766,15,yellow); dot(x,766,6);
    }

    // A two-colour twisted rope runs beyond the axle to the next threshold.
    const rope = 'M818 649 C914 656 849 524 915 545 Q942 552 972 514';
    shape(rope,null,17); shape(rope,null,10,saffron);
    c.setLineDash([9,10]); shape(rope,null,7,red); c.setLineDash([]);
    shape('M547 667H453L500 742Z',green);
    dot(500,717,8); dot(500,760,11,yellow,3); dot(500,787,6);
    wheel(337); wheel(663);

    // Finial and flag, then tiers of red, turmeric and peacock blue.
    shape('M500 180V68',null,8,yellow);
    shape('M500 80 Q539 64 575 91 Q604 106 644 94 L596 138 Q553 112 500 124Z',red);
    dot(500,65,9,yellow,3); dot(543,101,9,yellow);
    shape('M500 132 Q547 165 520 182H480 Q453 165 500 132Z',saffron);
    dot(500,160,8,yellow);
    shape('M455 180H545 L610 228H390Z',lotus);
    shape('M500 180L534 228H466Z',yellow);
    shape('M373 226H627L647 244H353Z',green);
    shape('M365 244H635L726 314H274Z',saffron);
    shape('M415 244H585L642 314H358Z',red);
    shape('M467 244H533L558 314H442Z',blue);
    radial(500,279,8,() => shape('M0 0 Q-12 -16 0 -30 Q12 -16 0 0Z',yellow,2));
    dot(500,279,10,red,2);
    shape('M257 314H743L818 371H182Z',green);
    for (let i = -5; i <= 5; i++) {
      const x = 500+i*46;
      shape('M'+x+' 318l20 26 -20 24 -20 -24Z',i%2 ? blue : red,3);
      dot(x,344,6,yellow);
    }
    shape('M148 373H852L837 397H163Z',saffron,5);
    for (let i = -11; i <= 11; i++) dot(500+i*29,385,4.5);

    // Leave a quiet, dark floor around the ten interactive dot positions.
    shape('M196 400H804V656H196Z','#471936',6);
    for (const side of [1,-1]) {
      c.save(); c.translate(500,0); c.scale(side,1);
      shape('M293 398H330V656H293Z',green);
      for (let i = 0; i < 5; i++) {
        const y = 423+i*51;
        shape('M311 '+(y-22)+'l18 22 -18 22 -18 -22Z',lotus,3);
        dot(311,y,5);
      }
      shape('M353 374V472',null,5);
      for (let i = 0; i < 3; i++) dot(353,395+i*22,8,i%2 ? lotus : yellow,3);
      shape('M353 450Q357 476 377 489H329Q349 476 353 450Z',saffron);
      dot(353,501,6,yellow);
      for (let i = 0; i < 6; i++) dot(220+i*25,272+i*16,5);
      for (let i = 0; i < 5; i++) dot(132+i*21,190+i*13,4);
      c.restore();
    }
    shape('M153 656H847L824 686H176Z',red,6);
    for (let i = -11; i <= 11; i++) dot(500+i*28,671,7,yellow,2);
    // Fixed grain gives the powdered colours texture without flicker.
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i%2 ? 'rgba(255,244,204,.24)' : 'rgba(36,6,38,.18)';
      const x = Scenery.noise(i)*854+73, y = Scenery.noise(i+9000)*836+77;
      if (Math.hypot(x-500,y-500) < 455) c.fillRect(x,y,2,2);
    }
    return layer;
  }

  // An independent, two-part family puzzle. Any first-stage solution can
  // admit Meera, but its shape determines which stroke can mend the line.
  function welcome() {
    const dots = square(3,2), board = Melika.board(dots), outside = 5;
    const locked = board.sides[outside].filter(i => i >= 0);
    return {
      name:'Room for Meera', dots, outside, locked, guide:true, echo:false,
      faces:['ammamma','amma','arjun','thatha','tara','meera'],
      people:['Ammamma','Amma','Arjun','Thatha','Tara','Meera'],
      open:board.gates.map(() => false), goal:2,
      text:'Tap the gold diamonds to join five people in one loop. Meera is on her way.',
      stage(control) {
        control.unlock(locked,true,'Meera is here! Her two gates stay open. Change the line to bring all six together.');
      }
    };
  }

  // Practice boards grow with each win. The seed keeps a board stable on retry.
  function practice(level, seed) {
    const random = () => { seed = (seed*16807)%2147483647; return seed/2147483647; };
    const shapes = [[square(3,2),false],[square(3,3),false],[square(3,3),true],[diamond(2),true],[square(4,3),true]];
    const [dots, echo] = shapes[Math.min(shapes.length-1, Math.floor(level/2))];
    const b = Melika.board(dots), goal = Math.min(2+Math.floor(level/3),4);
    for (let tries = 0; tries < 400; tries++) {
      const open = b.gates.map(() => random() < .62);
      if (echo) Melika.pairs(b,true).forEach(p => p.forEach(i => { open[i] = open[p[0]]; }));
      const path = Melika.solve(b, open, {echo});
      if (path && path.length >= goal) return {dots, open, echo, name:'Doorstep '+(level+1), text:echo ? 'Both sides change together. Make one line.' : 'Join every loose line into one.'};
    }
    return {...boards.echo, name:'Doorstep '+(level+1)};
  }

  function play(root, spec, api) {
    const b = Melika.board(spec.dots), open = spec.open.slice();
    const locked = new Set(spec.locked || []), n = b.dots.length;
    let groups = Melika.pairs(b, spec.echo), goal = spec.goal || 1;
    const solveNow = () => goal === 1 ? Melika.solve(b, open, {echo:spec.echo, locked:[...locked]}) : partial();
    // With a locked-out dot the target keeps that dot's own loop.
    function partial() {
      const free = groups.map((g,i) => i).filter(i => groups[i][0] === i && !groups[i].some(j => locked.has(j)));
      let layer = [[open.slice(),[]]]; const seen = new Set([open.join()]);
      while (layer.length) {
        const next = [];
        for (const [state,moves] of layer) {
          if (Melika.count(b,state) === goal) return moves;
          for (const i of free) { const s = state.slice(); groups[i].forEach(j => { s[j] = !s[j]; }); if (!seen.has(s.join())) { seen.add(s.join()); next.push([s,[...moves,i]]); } }
        }
        layer = next;
      }
      return null;
    }
    // Opening Raghu's gates changes the board, so Undo stops at that boundary.
    // Both parts still count towards the same score and Restart retries both.
    const initialPar = solveNow()?.length ?? 3, moves = [];
    let par = initialPar, boundary = 0, instructions = spec.text, hints = 0, hint = -1;
    let done = false, raf, last = 0, clock = 0, traceAt = -1, finishTimer, solved = null, bloom = 0, heard = -1, traceDone = null, disposed = false;
    const ease = open.map(Number), xs = spec.dots.map(d => d[0]), ys = spec.dots.map(d => d[1]);
    const box = [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)], span = Math.max(box[1]-box[0],box[3]-box[2])+1.5;
    root.innerHTML = '<div class="rv-paint oneLine"><div class="lineBoard"><canvas aria-hidden="true"></canvas><div class="gates"></div></div>'+
      '<div class="artControls"><div class="eyebrow">'+(spec.chariot ? 'Ratham muggu' : 'Melika muggu')+'</div><h3></h3><p class="lineText"></p>'+
      '<div class="lineCount" role="status"></div><div class="tools"><button data-do="undo">Undo</button><button data-do="hint">Hint</button><button data-do="reset">Restart</button></div></div></div>';
    const panel = root.querySelector('.lineBoard'), canvas = panel.firstElementChild, c = canvas.getContext('2d'), holder = panel.lastElementChild;
    const text = root.querySelector('.lineText'), counter = root.querySelector('.lineCount');
    root.querySelector('h3').textContent = spec.name;
    const tool = name => root.querySelector('[data-do='+name+']');
    let size = 1, unit = 1, dpr = 1, chariot = null, view, closeUp = false;
    const px = (x,y) => [size/2+(x-(box[0]+box[1])/2)*unit, (view?.middle ?? size/2)+(y-(box[2]+box[3])/2)*unit];
    const zoom = spec.chariot ? document.createElement('button') : null;
    if (zoom) {
      zoom.className = 'chariotZoom';
      zoom.textContent = 'Zoom in';
      zoom.onclick = () => { if (!done) setZoom(!closeUp); };
      panel.append(zoom);
    }
    function setZoom(value) {
      closeUp = value;
      panel.classList.toggle('chariotDetail',closeUp);
      zoom.textContent = closeUp ? 'Zoom out' : 'Zoom in';
      resize();
    }
    const buttons = b.gates.map((g,i) => {
      const el = document.createElement('button');
      el.onclick = () => toggle(i);
      el.onpointerenter = el.onfocus = () => { hover = i; }; el.onpointerleave = el.onblur = () => { hover = -1; };
      holder.append(el); return el;
    });
    let hover = -1, lines = [];
    function resize() {
      size = panel.clientWidth;
      if (spec.chariot) view = chariotView(size,closeUp);
      unit = view?.unit ?? size/span*.96;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(size*dpr);
      canvas.height = Math.round((view?.height ?? size)*dpr);
      if (view && size) {
        const pixels = Math.round(view.extent*dpr);
        if (chariot?.width !== pixels) chariot = drawChariot(pixels);
      }
      // Diamond-shaped hit regions share edges on narrow phones, where a
      // fixed minimum diameter would let adjacent buttons cover each other.
      const hit = spec.chariot ? Math.min(unit,86) : Math.max(34,Math.min(Math.max(44,unit*.62),unit*.70,86));
      buttons.forEach((el,i) => { const p = Melika.gatePoint(b,i), [x,y] = px(p.x,p.y); el.style.cssText = 'left:'+x+'px;top:'+y+'px;width:'+hit+'px;height:'+hit+'px'; });
      if (spec.chariot) buttons.forEach(el => { el.style.clipPath = 'polygon(50% 0,100% 50%,50% 100%,0 50%)'; });
    }
    const observer = new ResizeObserver(resize); observer.observe(panel); resize();
    const colours = spec.colours || inks;
    function refresh() {
      const inviting = spec.outside != null && goal > 1;
      const stageTitle = spec.stage ? (inviting ? '1 of 2 · The family' : '2 of 2 · Everyone') : spec.name;
      root.querySelector('h3').textContent = stageTitle;
      text.textContent = hint >= 0 ? 'Try the glowing gate.' : instructions;
      lines = Melika.trace(b, open).map(l => { const home = Math.min(...l.map(a => a.dot)); return {arcs:l, home, ink:colours[home%colours.length]}; });
      // The guest has an isolated loop until the second stage.
      const left = lines.length - Number(inviting);
      counter.innerHTML = '<b>'+left+'</b> '+(left === 1 ? 'line' : 'lines')+' <span>·</span> '+moves.length+(moves.length === 1 ? ' stroke' : ' strokes')+' <span>· best '+par+'</span>';
      buttons.forEach((el,i) => {
        const g = b.gates[i], who = spec.people ? spec.people[g.a]+' and '+spec.people[g.b] : 'dots '+(g.a+1)+' and '+(g.b+1);
        el.setAttribute('aria-label',(open[i] ? 'Joined: ' : 'Apart: ')+who+(locked.has(i) ? (boundary ? ', fixed open' : ', cannot change yet') : ''));
        el.classList.toggle('gateCue',!!spec.guide && !moves.length && hint < 0 && !locked.has(i));
        el.disabled = done || locked.has(i); el.classList.toggle('open',open[i]);
      });
      tool('undo').disabled = done || moves.length <= boundary;
      tool('hint').disabled = done;
      tool('reset').disabled = done || (!moves.length && !hints);
    }
    function toggle(i, record = true) {
      if (done || locked.has(i)) return;
      const before = lines.length;
      groups[i].forEach(j => { open[j] = !open[j]; });
      if (record) moves.push(i);
      hint = -1; refresh(); Sound.flour();
      Sound.pluck(lines.length < before ? 5+Math.min(6,n-lines.length) : 1, .45);
      const p = Melika.gatePoint(b,i), [x,y] = px(p.x,p.y), r = panel.getBoundingClientRect();
      if (lines.length < before) burst(r.x+x,r.y+y,12,50);
      if (lines.length === goal) win();
    }
    tool('undo').onclick = () => {
      if (!done && moves.length > boundary) toggle(moves.pop(),false);
    };
    tool('reset').onclick = () => {
      if (done) return;
      spec.open.forEach((v,i) => { open[i] = v; });
      locked.clear();
      spec.locked?.forEach(i => locked.add(i));
      goal = spec.goal || 1;
      instructions = spec.text;
      par = initialPar;
      boundary = moves.length = hints = 0;
      hint = hover = -1;
      refresh();
    };
    tool('hint').onclick = () => {
      const path = solveNow();
      if (!path?.length) return;
      hints++;
      hint = path[0];
      refresh();
      buttons[hint].focus({preventScroll:true});
    };
    function win() {
      done = true; refresh(); hover = -1; api.tone?.();
      if (closeUp) setZoom(false);
      if (zoom) zoom.hidden = true;
      const next = !boundary && spec.stage;
      finishTimer = setTimeout(() => {
        if (next) { next(control); return; }
        walkLine(() => api.win(Melika.stars(moves.length,par,hints), {open:open.slice()}));
      }, reduced ? 250 : 650);
    }
    function walkLine(then) {
      const main = lines.reduce((a,l) => l.arcs.length > a.arcs.length ? l : a);
      solved = Melika.points(b, open, main.arcs); traceAt = 0; heard = -1; traceDone = then; Sound.hush(4.5);
    }
    const control = {
      unlock(gates, forceOpen, message) { // Let a locked dot in, then keep playing.
        gates.forEach(i => { locked.delete(i); if (forceOpen) open[i] = true; });
        if (forceOpen) gates.forEach(i => locked.add(i));
        goal = 1;
        done = false;
        boundary = moves.length;
        par += solveNow()?.length ?? 2;
        instructions = message;
        refresh();
        if (lines.length === 1) win();
      },
      get lines() { return lines.length; }, open, board:b
    };

    function stroke(points, close) { c.beginPath(); points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y)); if (close) c.closePath(); c.stroke(); }
    function curveOf(line) { // Same geometry as Melika.curve with the gates easing open.
      const out = [], half = .5, reach = .36, k2 = Math.SQRT1_2, dirs = [[0,-1],[1,0],[0,1],[-1,0]];
      for (const part of line.arcs) {
        const {dot, arc} = part, s2 = (arc+1)%4, ga = b.sides[dot][arc], gb = b.sides[dot][s2];
        const ea = ga >= 0 ? ease[ga] : 0, eb = gb >= 0 ? ease[gb] : 0, A = dirs[arc], B = dirs[s2];
        const ra = reach+(half-reach)*ea, rb = reach+(half-reach)*eb;
        const p = [A[0]*ra,A[1]*ra], q = [B[0]*rb,B[1]*rb], m = [(B[0]-A[0])*k2,(B[1]-A[1])*k2];
        const t0 = [B[0]+(m[0]-B[0])*ea,B[1]+(m[1]-B[1])*ea], t1 = [-A[0]+(m[0]+A[0])*eb,-A[1]+(m[1]+A[1])*eb], k = Math.hypot(p[0]-q[0],p[1]-q[1])*.391;
        let q4 = [p,[p[0]+t0[0]*k,p[1]+t0[1]*k],[q[0]-t1[0]*k,q[1]-t1[1]*k],q];
        if (!part.forward) q4.reverse();
        const [ox,oy] = b.dots[dot];
        for (let i = 0; i < 10; i++) { const t = i/10, u = 1-t, w = [u*u*u,3*u*u*t,3*u*t*t,t*t*t]; out.push(px(ox+w.reduce((s,v,j) => s+v*q4[j][0],0),oy+w.reduce((s,v,j) => s+v*q4[j][1],0))); }
      }
      return out;
    }
    function petals(x,y,r,ink,k) {
      for (let i = 0; i < 8; i++) { const a = i*tau/8+.39; c.save(); c.translate(x,y); c.rotate(a); c.fillStyle = css(ink,.78*k); c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(r*.34,-r*.5,0,-r*k); c.quadraticCurveTo(-r*.34,-r*.5,0,0); c.fill(); c.restore(); }
    }
    function draw(ms) {
      if (disposed) return;
      const dt = Math.min(.35,(ms-(last || ms))/1000); last = ms; clock += dt;
      ease.forEach((v,i) => { ease[i] += ((open[i] ? 1 : 0)-v)*(reduced ? 1 : Math.min(1,dt*13)); });
      c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,size,size);
      const g = c.createRadialGradient(size/2,size/2,0,size/2,size/2,size*.52);
      g.addColorStop(0,'#7a3a2a'); g.addColorStop(.75,'#55232a'); g.addColorStop(1,'#331233');
      c.fillStyle = g; c.beginPath(); c.arc(size/2,size/2,size*.497,0,tau); c.fill();
      for (let i = 0; i < 160; i++) { const a = Scenery.noise(i)*tau, r = Math.sqrt(Scenery.noise(i+200))*size*.485; c.fillStyle = i%3 ? 'rgba(255,190,140,.07)' : 'rgba(30,8,20,.16)'; c.fillRect(size/2+Math.cos(a)*r,size/2+Math.sin(a)*r,2,2); }
      c.strokeStyle = 'rgba(255,240,206,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(size/2,size/2,size*.478,0,tau); c.stroke();
      for (let i = 0; i < 48; i++) { const a = i*tau/48; c.fillStyle = i%2 ? '#fff2d2' : ['#ff4f7d','#ffc32b','#21c6b0'][i%3]; c.beginPath(); c.arc(size/2+Math.cos(a)*size*.462,size/2+Math.sin(a)*size*.462,i%2 ? 1.6 : 3.2,0,tau); c.fill(); }
      if (chariot) c.drawImage(chariot,view.left,view.top,view.extent,view.extent);
      if (done && traceAt >= 0) bloom = Math.min(1,bloom+dt*.42);
      b.dots.forEach(([x,y],i) => { const [X,Y] = px(x,y); glow(c,X,Y,unit*.5,colours[i%colours.length],.4+.25*bloom); if (bloom > 0) petals(X,Y,unit*.29,colours[i%colours.length],Math.min(1,bloom*2)); });
      // Lines: shadow, coloured powder, then white flour.
      const drawn = lines.map(l => [l,curveOf(l)]), w = Math.max(3,unit*.062);
      c.lineJoin = c.lineCap = 'round';
      drawn.forEach(([l,p]) => { c.strokeStyle = 'rgba(30,6,20,.4)'; c.lineWidth = w*2.6; stroke(p,true); });
      drawn.forEach(([l,p]) => { c.strokeStyle = css(lines.length === 1 ? [255,196,84] : l.ink,.95); c.lineWidth = w*2; stroke(p,true); });
      drawn.forEach(([l,p]) => { c.strokeStyle = '#fffaf0'; c.lineWidth = w*.85; stroke(p,true); });
      if (hover >= 0 || hint >= 0) (hint >= 0 ? groups[hint] : groups[hover]).forEach(i => { if (locked.has(i)) return; const p = Melika.gatePoint(b,i), [X,Y] = px(p.x,p.y), r = unit*(.19+.025*Math.sin(clock*6)); glow(c,X,Y,r*2.4,[255,226,130],hint >= 0 ? .95 : .55); c.strokeStyle = '#ffe9a8'; c.lineWidth = 2; c.beginPath(); c.arc(X,Y,r,0,tau); c.stroke(); });
      if (!done) b.gates.forEach((_,i) => {
        const p = Melika.gatePoint(b,i), [X,Y] = px(p.x,p.y);
        c.save(); c.translate(X,Y); c.rotate(Math.PI/4);
        if (spec.chariot) {
          const r = Math.max(3,unit*.085);
          c.fillStyle = '#702444'; c.fillRect(-1.35*r,-1.35*r,2.7*r,2.7*r);
          c.fillStyle = '#ffbf1e'; c.fillRect(-r,-r,r*2,r*2);
          c.strokeStyle = '#fff3c0'; c.lineWidth = Math.max(1,unit*.022);
          c.strokeRect(-r,-r,r*2,r*2);
        } else {
          c.fillStyle = locked.has(i) ? 'rgba(150,130,150,.6)' : 'rgba(255,216,120,'+(.72+.2*Math.sin(clock*3+i))+')';
          const r = unit*(open[i] ? .032 : .05);
          c.fillRect(-r,-r,r*2,r*2);
        }
        c.restore();
      });
      b.dots.forEach(([x,y],i) => {
        const [X,Y] = px(x,y), key = spec.faces?.[i], beat = heard === i && traceAt >= 0 ? 1.16 : 1;
        if (key) {
          const r = unit*.225*beat;
          c.save(); c.beginPath(); c.arc(X,Y,r,0,tau); c.fillStyle = css(colours[i%colours.length]); c.fill(); c.clip();
          Puppet.draw(c,key,X,Y+r*3.05,r*4.05,clock,{shadow:false,cheer:false,still:reduced});
          if (goal > 1 && spec.outside === i) { c.fillStyle = 'rgba(40,14,44,.5)'; c.fillRect(X-r,Y-r,r*2,r*2); }
          c.restore(); c.strokeStyle = '#fff3cf'; c.lineWidth = 2.4; c.beginPath(); c.arc(X,Y,r,0,tau); c.stroke();
        } else { c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(X,Y,Math.max(4,unit*(spec.faces ? .075 : .058))*beat,0,tau); c.fill(); }
      });
      if (traceAt >= 0 && solved) {
        const pace = solved.length/Math.min(6.4,2.4+n*.42);
        traceAt += dt*pace*(reduced ? 6 : 1);
        const upto = Math.min(solved.length,Math.floor(traceAt));
        c.strokeStyle = 'rgba(255,214,110,.95)'; c.lineWidth = w*1.15; c.shadowColor = '#ff9a2e'; c.shadowBlur = 16;
        stroke(solved.slice(0,upto).map(p => px(p.x,p.y)),upto === solved.length); c.shadowBlur = 0;
        for (let i = 0; i < upto; i += 12) { const [X,Y] = px(solved[i].x,solved[i].y); glow(c,X,Y,unit*.13,[255,180,70],.75); c.fillStyle = '#fff6c9'; c.beginPath(); c.arc(X,Y,unit*.022,0,tau); c.fill(); }
        const head = solved[Math.min(solved.length-1,upto)];
        if (head.dot !== heard) { heard = head.dot; Sound.pluck((spec.notes || [5,7,8,6,9,4,10,3,7,5,8,6,9])[heard%13],.6); }
        const [X,Y] = px(head.x,head.y); if (upto < solved.length) { glow(c,X,Y,unit*.42,[255,220,130],1); c.fillStyle = '#fff'; c.beginPath(); c.arc(X,Y,unit*.05,0,tau); c.fill(); }
        if (upto >= solved.length && traceDone) { const f = traceDone; traceDone = null; finishTimer = setTimeout(f, reduced ? 200 : 750); }
      }
      raf = requestAnimationFrame(draw);
    }
    refresh(); raf = requestAnimationFrame(draw);
    return () => { disposed = true; cancelAnimationFrame(raf); clearTimeout(finishTimer); observer.disconnect(); };
  }
  return {boards, welcome, practice, play, square, diamond, inks, chariotView};
})();
if (typeof module !== 'undefined') module.exports = Muggu;
