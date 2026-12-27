// Three original challenges for the story. Each mounts into the stage, calls
// api.win once and returns a cleanup function, like the first six activities.
const Challenges = (() => {
  const {glow, noise} = Scenery, tau = Math.PI*2, clamp = (v,a,b) => Math.max(a,Math.min(b,v));

  function surface(root, html, label) {
    root.innerHTML = '<div class="challenge"><canvas tabindex="0" aria-label="'+label+'"></canvas>'+html+'</div>';
    const box = root.firstElementChild, canvas = box.firstElementChild, c = canvas.getContext('2d'), v = {box,canvas,c,w:1,h:1};
    const resize = () => { const d = Math.min(devicePixelRatio || 1,2); v.w = Math.max(1,canvas.clientWidth); v.h = Math.max(1,canvas.clientHeight); canvas.width = v.w*d; canvas.height = v.h*d; v.d = d; };
    v.observer = new ResizeObserver(resize); v.observer.observe(canvas); resize();
    return v;
  }
  function paintKite(c, x, y, r, tilt, colours, now, patched) {
    c.save(); c.translate(x,y); c.rotate(tilt);
    c.strokeStyle = colours[2]; c.lineWidth = r*.07; c.beginPath(); c.moveTo(0,r);
    for (let i = 1; i < 13; i++) c.lineTo(Math.sin(i*.6-now*6)*i*r*.035,r+i*r*.16); c.stroke();
    [4,8,12].forEach(i => { const X = Math.sin(i*.6-now*6)*i*r*.035, Y = r+i*r*.16; c.fillStyle = colours[i%8 ? 0 : 1]; c.beginPath(); c.moveTo(X-r*.2,Y-r*.12); c.lineTo(X+r*.2,Y+r*.12); c.lineTo(X+r*.2,Y-r*.12); c.lineTo(X-r*.2,Y+r*.12); c.fill(); });
    c.fillStyle = colours[0]; c.beginPath(); c.moveTo(0,-r); c.lineTo(r*.9,-r*.1); c.lineTo(0,r); c.lineTo(-r*.9,-r*.1); c.closePath(); c.fill();
    c.fillStyle = colours[1]; c.beginPath(); c.moveTo(0,-r); c.lineTo(r*.9,-r*.1); c.lineTo(0,r*.12); c.lineTo(-r*.9,-r*.1); c.fill();
    if (patched) { c.fillStyle = '#d9b46a'; c.beginPath(); c.rect(-r*.05,r*.18,r*.34,r*.3); c.fill(); c.strokeStyle = '#6a3b2c'; c.lineWidth = r*.03; c.setLineDash([r*.07,r*.05]); c.strokeRect(-r*.05,r*.18,r*.34,r*.3); c.setLineDash([]); }
    c.strokeStyle = colours[2]; c.lineWidth = r*.055; c.beginPath(); c.moveTo(0,-r); c.lineTo(0,r); c.moveTo(-r*.9,-r*.1); c.quadraticCurveTo(0,-r*.75,r*.9,-r*.1); c.stroke();
    c.beginPath(); c.moveTo(0,-r); c.lineTo(r*.9,-r*.1); c.lineTo(0,r); c.lineTo(-r*.9,-r*.1); c.closePath(); c.stroke();
    c.restore();
  }

  // The kite from across the stream. The game offers the winning cut, and the
  // story asks whether winning is the point.
  function sky(root, api) {
    const v = surface(root, '<div class="skyTalk"><div class="skyMeter"><span></span></div><p role="status"></p></div><div class="skyChoice" hidden><p></p><div><button class="primary" data-cut></button><button data-spare></button></div><i></i></div><div class="crowd" aria-hidden="true"></div>', 'Sky above the stream. Steer the pink kite with touch or arrow keys');
    const {box,canvas,c} = v, meter = box.querySelector('.skyMeter span'), tip = box.querySelector('.skyTalk p'), choice = box.querySelector('.skyChoice'), crowd = box.querySelector('.crowd');
    const me = {x:.3,y:.6,tx:.3,ty:.6,vx:0,vy:0}, him = {x:.72,y:.42}, keys = new Set(), ctrl = new AbortController(), {signal} = ctrl;
    let t = 0, last = 0, raf, together = 0, phase = 'follow', apart = 0, since = 0, gust = 0, windX = 0, falling = 0, over = false, best = 0, timer;
    const steer = e => { if (!e.isPrimary || phase !== 'follow' || (!e.buttons && e.pointerType !== 'touch')) return; const r = canvas.getBoundingClientRect(); me.tx = clamp((e.clientX-r.left)/r.width,.06,.94); me.ty = clamp((e.clientY-r.top)/r.height-.06,.1,.76); };
    canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); steer(e); }; canvas.onpointermove = steer;
    addEventListener('keydown',e => { if (!e.key.startsWith('Arrow') || modal.open || phase !== 'follow') return; e.preventDefault(); keys.add(e.key); },{signal});
    addEventListener('keyup',e => keys.delete(e.key),{signal}); addEventListener('blur',() => keys.clear(),{signal});
    const lines = ['He loops left. Stay beside him.','He’s copying you now. Keep close.','Two kites, one wind. A little longer.'];
    tip.textContent = 'An old white kite rises across the stream. Fly beside it.';
    function decide() {
      phase = 'choice'; since = 0; choice.hidden = false; Sound.setMood('tense');
      choice.querySelector('p').textContent = 'The strings cross. One sharp pull would cut him down, and the whole hill is shouting for it.';
      choice.querySelector('[data-cut]').textContent = 'Cut his string'; choice.querySelector('[data-spare]').textContent = 'Loosen mine';
      crowd.innerHTML = Array.from({length:9},(_,i) => '<b style="left:'+(6+i*10.5)+'%;animation-delay:-'+(i*.37)+'s">'+['Cut it!','Kata!','Pull!'][i%3]+'</b>').join('');
      choice.querySelector('[data-spare]').focus({preventScroll:true});
    }
    function answer(cut) {
      if (signal.aborted || phase !== 'choice') return;
      choice.hidden = true; crowd.innerHTML = ''; phase = cut ? 'cut' : 'spared'; since = 0;
      const score = best < 5 ? 3 : best < 11 ? 2 : 1;
      api.onChoice?.(score,cut);
      if (cut) { Sound.snap(); tip.textContent = 'The white kite turns over once and falls.'; Sound.hush(6); }
      else { Sound.chord([5,7,8,10]); Sound.setMood('day'); tip.textContent = 'Across the water, the white kite dips. A bow.'; }
      timer = setTimeout(() => { if (signal.aborted) return; over = true; api.win(score,{cut}); }, 3600);
    }
    choice.querySelector('[data-cut]').onclick = () => answer(true); choice.querySelector('[data-spare]').onclick = () => answer(false);
    function frame(ms) {
      if (signal.aborted) return;
      const dt = modal.open ? 0 : Math.min(.05,(ms-(last || ms))/1000); last = ms; t += dt; since += dt;
      const {w,h,d} = v, s = Math.min(w,h);
      if (phase === 'follow') {
        const k = .75*dt; me.tx = clamp(me.tx+k*(keys.has('ArrowRight')-keys.has('ArrowLeft')),.06,.94); me.ty = clamp(me.ty+k*(keys.has('ArrowDown')-keys.has('ArrowUp')),.1,.76);
        const p = t*.62; him.x = .5+.31*Math.sin(p)+.05*Math.sin(p*2.7); him.y = .38+.2*Math.sin(p*1.63+1)+.03*Math.sin(p*3.1);
        gust -= dt; if (gust < -2.6) { gust = 1.1; windX = (Math.random() < .5 ? -1 : 1)*.34; Sound.whoosh(.12); }
      } else if (phase === 'choice') { me.tx += (.43-me.tx)*dt*2; me.ty += (.4-me.ty)*dt*2; him.x += (.57-him.x)*dt*2; him.y += (.38-him.y)*dt*2; }
      else if (phase === 'spared') { him.y = .38+Math.sin(since*4)*.05*Math.max(0,1-since/3); him.x += (.62-him.x)*dt; me.ty = .4+Math.sin(since*4-1)*.04*Math.max(0,1-since/3); me.tx += (.36-me.tx)*dt; }
      else { falling += dt; him.x += dt*(.05+.12*Math.sin(falling*2)); him.y += dt*.19*Math.min(1,falling); }
      me.vx += ((me.tx-me.x)*62-13*me.vx+(gust > 0 && phase === 'follow' ? windX*3 : 0))*dt; me.vy += ((me.ty-me.y)*62-13*me.vy)*dt; me.x += me.vx*dt; me.y += me.vy*dt;
      const gap = Math.hypot((me.x-him.x)*w,(me.y-him.y)*h), reach = s*.235, close = gap < reach;
      if (phase === 'follow' && t > 1) {
        if (close) together += dt; else { apart += dt; together = Math.max(0,together-dt*.22); }
        best = apart; const u = clamp(together/9.5,0,1); meter.style.width = u*100+'%';
        const line = close ? lines[Math.min(2,Math.floor(u*3))] : 'Too far. Drift back beside the white kite.'; if (tip.textContent !== line && t > 3.4) tip.textContent = line;
        if (u >= 1) decide();
      }
      c.setTransform(d,0,0,d,0,0);
      Scenery.draw(c,w,h,{kind:'river',hour:16.9,ground:.9,hutX:.8,homeLight:0},reduced ? 3 : t);
      if (gust > 0 && phase === 'follow' && !reduced) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { const x = ((noise(i)*w+t*620*Math.sign(windX))%(w+200)+w+200)%(w+200)-100, y = h*(.12+.09*i); c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+45,y-9,x+92,y); c.stroke(); } }
      const mx = me.x*w, my = me.y*h, hx = him.x*w, hy = him.y*h, r = s*.062;
      c.lineWidth = 1.3; c.strokeStyle = 'rgba(255,248,220,.75)'; c.beginPath(); c.moveTo(mx,my+r*.2); c.quadraticCurveTo(w*.3,h*.7,w*.2,h*.86); c.stroke();
      if (phase !== 'cut') { c.beginPath(); c.moveTo(hx,hy+r*.2); c.quadraticCurveTo(w*.76,h*.55,w*.78,h*.69); c.stroke(); }
      else { c.beginPath(); c.moveTo(hx,hy+r); c.quadraticCurveTo(hx+20,hy+r*3,hx-8+Math.sin(t*5)*18,hy+r*5); c.stroke(); }
      if (phase === 'follow') { c.strokeStyle = close ? 'rgba(255,240,150,.9)' : 'rgba(255,255,255,.45)'; c.lineWidth = close ? 3 : 2; c.setLineDash([7,9]); c.lineDashOffset = -t*24; c.beginPath(); c.arc(hx,hy,reach,0,tau); c.stroke(); c.setLineDash([]); if (close) glow(c,(mx+hx)/2,(my+hy)/2,s*.18,[255,226,130],.35); }
      if (phase === 'choice') glow(c,w*.5,h*.45,s*(.16+.03*Math.sin(t*8)),[255,110,90],.6);
      paintKite(c,hx,hy,r,phase === 'cut' ? falling*2.4 : Math.sin(t*1.4)*.18,['#f7f1e2','#dcd6e4','#51365a'],t,true);
      paintKite(c,mx,my,r,clamp(me.vx*.6,-.6,.6)+Math.sin(t*2)*.05,['#ff3e78','#11b3ab','#fff0af'],t);
      const L = Daylight.at(16.9).light, foot = h*.955, ph = s*.23;
      Puppet.draw(c,'tara',w*.17,foot,ph,t,{light:L,cheer:phase === 'spared'}); Puppet.draw(c,'arjun',w*.17+ph*.62,foot,ph*1.04,t,{light:L,talking:phase === 'choice',cheer:phase === 'choice'});
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => { ctrl.abort(); cancelAnimationFrame(raf); v.observer.disconnect(); clearTimeout(timer); };
  }

  // Call and response with Gangireddu. The last round is led by the bull, who
  // moves without a drum, so the player reads his feet and head instead.
  function dance(root, api) {
    const v = surface(root, '<div class="danceTop"><div class="beats"></div><p role="status"></p></div><div class="drums"><button data-beat="0"><b>Dum</b><span>● Stamp</span></button><button data-beat="1"><b>Jhal</b><span>✦ Bells</span></button></div>', 'Gangireddu and the drummer');
    const {box,c} = v, row = box.querySelector('.beats'), tip = box.querySelector('p'), pads = [...box.querySelectorAll('[data-beat]')];
    const rounds = [{p:[0,1,0,1],s:1,m:'Listen to the drum, then answer it.'},{p:[0,0,1,0,1],s:.86,m:'He likes you. A quicker one.'},{p:[0,1,1,0,0,1],s:.86,quiet:true,m:'The drummer stops. Gangireddu wants to lead. Watch him.'}];
    let round = 0, i = 0, mode = 'wait', misses = 0, clock = 0, last = 0, raf, ox = {hop:0,shake:0,bow:0}, ctrl = new AbortController(), timers = [], joy = 0, petals = [];
    const later = (f,ms) => timers.push(setTimeout(() => { if (!ctrl.signal.aborted) f(); },ms));
    const show = lit => { row.innerHTML = rounds[round].p.map((b,k) => '<i class="'+(b ? 'jhal' : 'dum')+(k < lit ? ' on' : '')+(mode === 'answer' || k < lit ? '' : ' hush')+'">'+(k < lit ? (b ? '✦' : '●') : '')+'</i>').join(''); };
    function act(b, soft) { if (b) { ox.shake = 1; soft ? Sound.bell(.03) : Sound.bell(.2); } else { ox.hop = 1; if (!soft) Sound.drum('dum'); } }
    function call(retry = false) {
      mode = 'call';
      i = 0;
      const r = rounds[round], gap = retry ? 860 : 620*r.s;
      tip.textContent = retry ? 'Watch the slower pattern, then play it back.' : r.m;
      show(0);
      pads.forEach(p => { p.disabled = true; });
      r.p.forEach((b,k) => later(() => { act(b,r.quiet); row.children[k].className = (b ? 'jhal' : 'dum')+' on'; row.children[k].textContent = b ? '✦' : '●'; },900+k*gap));
      later(() => { mode = 'answer'; show(0); tip.textContent = 'Your turn.'; pads.forEach(p => { p.disabled = false; }); },1150+r.p.length*gap);
    }
    function answer(b) {
      if (mode !== 'answer') return;
      const r = rounds[round]; act(b); if (b === 0) Sound.pluck(3,.2);
      pads[b].animate?.([{transform:'scale(.9)'},{transform:'scale(1)'}],{duration:180});
      if (r.p[i] !== b) { misses++; mode = 'wait'; ox.shake = 1; tip.textContent = 'Gangireddu shakes his head. Once more, slowly.'; pads.forEach(p => { p.disabled = true; }); later(() => call(true),1300); return; }
      i++; show(i);
      if (i < r.p.length) return;
      mode = 'wait'; pads.forEach(p => { p.disabled = true; }); joy = 1; Sound.chord([5,7,8]);
      for (let k = 0; k < 26 && !reduced; k++) petals.push({x:v.w*(.3+.4*Math.random()),y:-20-Math.random()*90,vy:70+Math.random()*90,a:Math.random()*6,c:['#ffb01f','#f4531f','#ffe27a'][k%3]});
      round++;
      if (round === rounds.length) { tip.textContent = 'He bows, and his bell touches the ground.'; ox.bow = .01; later(() => api.win(misses === 0 ? 3 : misses < 3 ? 2 : 1),2600); }
      else later(call,1500);
    }
    pads.forEach((p,k) => { p.onpointerdown = e => { e.preventDefault(); answer(k); }; p.onclick = e => { if (!e.detail) answer(k); }; });
    addEventListener('keydown',e => { if (e.repeat || modal.open) return; if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') { e.preventDefault(); answer(0); } if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') { e.preventDefault(); answer(1); } },{signal:ctrl.signal});
    function frame(ms) {
      if (ctrl.signal.aborted) return;
      const dt = Math.min(.05,(ms-(last || ms))/1000); last = ms; clock += dt;
      const {w,h,d} = v, s = Math.min(w,h), hour = 15.8, L = Daylight.at(hour).light, floor = h*.62;
      c.setTransform(d,0,0,d,0,0); Scenery.draw(c,w,h,{kind:'road',hour,ground:.5},reduced ? 3 : clock);
      ox.hop = Math.max(0,ox.hop-dt*3.4); ox.shake = Math.max(0,ox.shake-dt*2.8); joy = Math.max(0,joy-dt*.6); if (ox.bow) ox.bow = Math.min(1,ox.bow+dt*.9);
      const fh = s*.3, group = [['meera',-.34],['balu',.36],['arjun',-.52],['nanna',.56]];
      group.forEach(([k,x]) => { if (Math.abs(x)*s*1.1 < w*.5) Puppet.draw(c,k,w/2+x*s*1.1,floor-s*.035,fh,clock,{light:L,cheer:joy > 0,flip:x > 0}); });
      glow(c,w/2,floor,s*.4,[255,214,130],.35);
      c.save(); c.translate(w/2,floor+s*.05-Math.sin(ox.hop*Math.PI)*s*.05); c.rotate(-ox.bow*.13);
      Puppet.draw(c,'ox',0,0,s*.4,clock,{light:L,lean:Math.sin(ox.shake*20)*.12*ox.shake,cheer:false}); c.restore();
      Puppet.draw(c,'tara',w/2-s*.29,floor+s*.075,fh*.94,clock,{light:L,cheer:joy > 0});
      petals = petals.filter(p => p.y < h); petals.forEach(p => { p.y += p.vy*dt; p.a += dt*2; c.save(); c.translate(p.x+Math.sin(p.a)*14,p.y); c.rotate(p.a); c.fillStyle = p.c; c.beginPath(); c.ellipse(0,0,6,3.4,0,0,tau); c.fill(); c.restore(); });
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame); later(call,500);
    return () => { ctrl.abort(); cancelAnimationFrame(raf); timers.forEach(clearTimeout); v.observer.disconnect(); };
  }

  // Power cut. Carry one flame through the dark village. Wind is the danger, and
  // the answer is to stop and cup your hands around the light.
  function lamps(root, api) {
    const homes = [['ammamma',930,560,'Ammamma'],['nanna',400,512,'Nanna'],['meera',660,690,'Meera'],['arjun',820,268,'Arjun'],['amma',590,250,'Amma'],['thatha',300,262,'Thatha']];
    const kindness = clamp(api.kindness ?? 3,0,6), state = {flame:1,gust:-6,warn:0,lit:0,falls:0,last:[985,590]}, following = [];
    root.innerHTML = '<div class="lampStage"></div><div class="lampHud"><p role="status"></p><div class="flameBar"><span></span></div><button class="shield" aria-keyshortcuts="Space">Shield flame</button></div><div class="gustSign" hidden><b>Wind!</b> Stop and shield the flame</div>';
    const stageBox = root.firstElementChild, tip = root.querySelector('.lampHud p'), bar = root.querySelector('.flameBar span'), sign = root.querySelector('.gustSign');
    let finished = false, timer;
    const shield = root.querySelector('.shield');
    const report = () => { tip.textContent = state.lit+' / '+homes.length+' lamps lit'+(state.lit ? '. They’re walking with you.' : '. Find Ammamma first, she’s close by.'); };
    const world = World.open(stageBox,{hour:20.5,pace:.62,dark:1,live:true,start:[1040,592],targets:[],
      carry(c,p,s,t) { const f = state.flame, y = p.y-34*s, x = p.x+15*s; glow(c,x,y,46*s*f,[255,190,90],.9); c.fillStyle = '#b5562c'; c.beginPath(); c.ellipse(x,y+7*s,9*s,4.4*s,0,0,Math.PI); c.fill(); if (f > .03) { const bend = state.gust > 0 ? Math.sin(t*24)*5*s+6*s : Math.sin(t*8)*1.4*s; c.fillStyle = '#ffb02e'; c.beginPath(); c.moveTo(x-4*s,y+5*s); c.quadraticCurveTo(x-3*s,y-4*s,x+bend,y-15*s*f); c.quadraticCurveTo(x+5*s,y-3*s,x+4*s,y+5*s); c.fill(); c.fillStyle = '#fff6c8'; c.beginPath(); c.ellipse(x,y+1*s,1.8*s,4.4*s*f,0,0,tau); c.fill(); } },
      over(c,w2,dt) { if (state.gust > 0 && !reduced) { const {clientWidth:w,clientHeight:h} = stageBox; c.strokeStyle = 'rgba(210,226,255,.4)'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { const x = ((noise(i)*w-w2.time*760)%(w+240)+w+240)%(w+240)-120, y = h*noise(i+9); c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+60,y-13,x+130,y); c.stroke(); } } },
      extras:following,
      onStep(w2,dt) {
        if (finished) return;
        const {me} = w2;
        if (me.walking && shield.textContent === 'Shielded') {
          shield.textContent = 'Shield flame'; report();
        }
        if (state.lit) state.gust += dt; // No wind until the first lamp is lit.
        const calm = -3.9+Math.min(1.2,state.lit*.24);
        const wasWarn = state.warn; state.warn = state.gust > -1.15 && state.gust <= 0 ? 1 : 0;
        if (state.warn && !wasWarn) { sign.hidden = false; sign.className = 'gustSign'; Sound.whoosh(.35); }
        if (state.gust > 0) { sign.className = 'gustSign now'; if (me.walking) state.flame -= dt*(1.02-.07*kindness); else state.flame = Math.min(1,state.flame+dt*.06); }
        else state.flame = Math.min(1,state.flame+dt*.13);
        if (state.gust > 1.75) { state.gust = calm-Math.random()*1.2; sign.hidden = true; }
        if(!sign.hidden) {
          const message = me.walking ? 'Wind! Tap Shield flame' : 'Flame safe · Wait for calm';
          if (sign.textContent !== message) sign.textContent = message;
        }
        bar.style.width = Math.max(0,state.flame)*100+'%'; bar.style.background = state.flame < .4 ? '#ff5a48' : '';
        w2.lights = [{x:me.x,y:me.y,r:(118+kindness*13)*(.35+.65*state.flame),a:.95},...homes.filter(q => q.lit).map(q => ({x:q[1],y:q[2],r:165,core:true})),...following.map(f => ({x:f.x,y:f.y,r:78,a:.8}))];
        following.forEach((f,i) => { const p = w2.trail[Math.min(w2.trail.length-1,(i+1)*12)]; if (p) { const d = Math.hypot(p.x-f.x,p.y-f.y); f.pose = {walking:d > 3}; f.x += (p.x-f.x)*Math.min(1,dt*7); f.y += (p.y-f.y)*Math.min(1,dt*7); } });
        if (state.flame <= 0) { state.flame = 1; state.falls++; state.gust = -4; sign.hidden = true; w2.stop(); me.x = state.last[0]; me.y = state.last[1]; Sound.outage(); tip.textContent = 'The flame went out. Light it again from the last lamp.'; }
        const near = homes.find(q => !q.lit && Math.hypot(q[1]-me.x,(q[2]-me.y)*1.2) < 44);
        if (near) light(near,w2);
      }
    });
    homes.forEach(q => { const t = world.add({x:q[1],y:q[2],at:[q[1],q[2]+4],label:'Light '+q[3]+'’s lamp',cls:'lampPin',quest:true,icon:Puppet.cast[q[0]].src,action(){},paint(c,p,s,time) { Puppet.draw(c,q[0],p.x+26*s,p.y,82*s,time,{}); c.fillStyle = '#a34e2a'; c.beginPath(); c.ellipse(p.x-10*s,p.y-3*s,11*s,5*s,0,0,Math.PI); c.fill(); }}); q.pin = t; });
    function light(q,w2) {
      q.lit = true; state.lit++; state.flame = 1; if (state.gust > -1.6) { state.gust = -2.4; sign.hidden = true; } else if (state.lit === 1) state.gust = -2.8; state.last = [q[1],q[2]+8];
      w2.remove(q.pin); w2.burst(q[1],q[2],26,['#ffe27a','#ff9d2b','#fff8cd']); Sound.ignite(); Sound.chord([3,5,7,8].map(n => n+state.lit-1));
      following.push({x:q[1]+20,y:q[2],key:q[0],size:80}); report();
      if (state.lit === homes.length) { finished = true; world.hold = true; tip.textContent = 'Six lamps. Every one of them walked with you.'; shield.hidden = true; sign.hidden = true; timer = setTimeout(() => api.win(state.falls === 0 ? 3 : state.falls < 3 ? 2 : 1),2600); }
    }
    // An explicit way to cancel a long walk on a phone when the wind rises.
    const shelter = () => {
      if (finished || modal.open) return;
      world.stop();
      shield.textContent = 'Shielded';
      tip.textContent = 'Standing still. Tap a lamp to move again.';
    };
    shield.onclick = shelter;
    const key = e => {
      if (e.key !== ' ' || modal.open || e.target.closest?.('header')) return;
      e.preventDefault(); e.stopPropagation(); shelter();
    };
    addEventListener('keydown',key,true);
    report();
    return () => { removeEventListener('keydown',key,true); world.close(); clearTimeout(timer); };
  }
  return {sky, dance, lamps, paintKite};
})();
