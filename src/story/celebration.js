// Fireworks over the painted courtyard with the whole family on one canvas.
const Celebration = (() => {
  const {glow} = Scenery, tau = Math.PI*2;
  function fireworks() {
    const rockets = [], dots = [];
    return {
      launch(x, y, floor) { rockets.push({x:x+(Math.random()-.5)*60, y:floor, tx:x, ty:y, t:0}); Sound.whoosh(.05); },
      pop(x, y, s, kind = Math.floor(Math.random()*4)) {
        const hue = Math.random()*360, n = kind === 3 ? 72 : 60;
        for (let i = 0; i < n; i++) {
          let a = i/n*tau, r = 1;
          if (kind === 0) r = i%2 ? 1 : .55;                               // two rings
          if (kind === 1) r = .55+.45*Math.abs(Math.cos(a*4));            // eight-petal muggu
          if (kind === 2) { a = Math.random()*tau; r = Math.sqrt(Math.random()); } // chrysanthemum
          if (kind === 3) r = .5+.5*Math.abs(Math.sin(a*3+.5));
          dots.push({x,y,vx:Math.cos(a)*r*s,vy:Math.sin(a)*r*s,t:1.5+Math.random()*.5,h:hue+(r < .7 ? 50 : 0),px:x,py:y});
        }
        Sound.boom();
      },
      step(c, dt) {
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        for (let i = rockets.length-1; i >= 0; i--) { const r = rockets[i]; r.t += dt*1.35; const u = 1-(1-Math.min(1,r.t))**2, x = r.x+(r.tx-r.x)*u, y = r.y+(r.ty-r.y)*u; glow(c,x,y,13,[255,214,130],.9); if (r.t >= 1) { rockets.splice(i,1); this.pop(r.tx,r.ty,this.size); } }
        for (let i = dots.length-1; i >= 0; i--) {
          const p = dots[i]; p.t -= dt; if (p.t <= 0) { dots.splice(i,1); continue; }
          const drag = 1-dt*1.7; p.vx *= drag; p.vy = p.vy*drag+58*dt; p.px += (p.x-p.px)*Math.min(1,dt*7); p.py += (p.y-p.py)*Math.min(1,dt*7); p.x += p.vx*dt; p.y += p.vy*dt;
          c.strokeStyle = 'hsla('+p.h+',100%,'+(54+16*Math.random())+'%,'+Math.min(1,p.t)+')'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(p.px,p.py); c.lineTo(p.x,p.y); c.stroke();
        }
        c.globalCompositeOperation = 'source-over';
      }, size:200
    };
  }
  function open(root, {lineup, art}) {
    const box = document.createElement('div'); box.className = 'celebration'; box.innerHTML = '<canvas aria-label="'+lineup.length+' family members and friends under the fireworks"></canvas>'; root.prepend(box);
    const canvas = box.firstElementChild, c = canvas.getContext('2d'), show = fireworks();
    let picture = null, w = 1, h = 1, raf, last = 0, clock = 0, next = .4;
    if (art) { picture = new Image(); picture.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art.replace('<svg ','<svg width="700" height="700" ')); }
    const resize = () => { const d = Math.min(devicePixelRatio || 1,2); w = Math.max(1,canvas.clientWidth); h = Math.max(1,canvas.clientHeight); canvas.width = w*d; canvas.height = h*d; c.setTransform(d,0,0,d,0,0); show.size = Math.min(w,h)*.42; };
    const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
    canvas.onpointerdown = e => { const r = canvas.getBoundingClientRect(); if (reduced) { Sound.chord(); return; } show.launch(e.clientX-r.left,Math.min(e.clientY-r.top,h*.45),h*.55); };
    function frame(ms) {
      const dt = Math.min(.05,(ms-(last || ms))/1000); last = ms; clock += dt;
      Scenery.draw(c,w,h,{kind:'court',hour:20,ground:.62},clock);
      if (!reduced && !modal.open && (next -= dt) < 0) { next = .55+Math.random()*.7; show.launch(w*(.12+.76*Math.random()),h*(.1+Math.random()*.24),h*.55); }
      show.step(c,modal.open ? 0 : dt);
      const tall = Math.min(h*.29,w/(lineup.length*.56)), floor = h*.63, gap = Math.min(tall*.66,w*.94/lineup.length);
      if (picture?.complete && picture.naturalWidth) { const s = Math.min(w*.56,h*.52); glow(c,w/2,h*.75,s*.7,[255,120,60],.35); c.save(); c.translate(w/2,h*.755); c.scale(1,.42); c.drawImage(picture,-s/2,-s/2,s,s); c.restore(); }
      lineup.forEach((key,i) => Puppet.draw(c,key,w/2+(i-(lineup.length-1)/2)*gap,floor-(i%2)*tall*.03,tall*(['siri','balu'].includes(key) ? .71 : ['tara','arjun','meera'].includes(key) ? .9 : 1),clock,{cheer:!reduced,still:reduced}));
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); };
  }
  return {open, fireworks};
})();
