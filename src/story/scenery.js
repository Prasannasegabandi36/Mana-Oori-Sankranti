// Time of day and the painted-in-code landscapes used between village visits.
// Every colour is interpolated from the clock, so any scene can run from
// moonlight to noon without swapping artwork.
const Daylight = (() => {
  const keys = [
    // hour, sky top, middle, horizon, light on the ground, far hills, lamps, stars
    [0,   '#0a0c33','#1c1c58','#3a2f72', [58,64,132],   '#231f55', 1, 1],
    [4.4, '#10123f','#2c2867','#6a4482', [70,74,142],   '#2b2560', 1, .95],
    [5.5, '#22286a','#7d4f94','#f08a77', [128,108,160], '#4b3572', .8, .4],
    [6.6, '#4a7cc4','#f2a58c','#ffd98f', [238,196,176], '#8d6791', .2, 0],
    [8.5, '#3f97dc','#9ed6ee','#fff0c0', [255,246,228], '#7f9fb4', 0, 0],
    [13,  '#2f8fe0','#8fd1f3','#eaf8f2', [255,255,250], '#7fa9bd', 0, 0],
    [16.3,'#4a8fd0','#f3cd97','#ffd27a', [255,232,190], '#a4848e', 0, 0],
    [17.9,'#3b3a8a','#e5738a','#ffb25c', [255,176,136], '#7a4478', .45, .05],
    [18.8,'#1d1c5c','#7a3f8c','#f2766a', [150,108,158], '#4a2d6c', .95, .5],
    [20.3,'#0d0f3c','#262262','#4b377c', [66,68,138],   '#27215a', 1, 1],
    [24,  '#0a0c33','#1c1c58','#3a2f72', [58,64,132],   '#231f55', 1, 1]
  ];
  const hex = c => [1,3,5].map(i => parseInt(c.slice(i,i+2),16));
  const rgb = keys.map(k => [k[0], hex(k[1]), hex(k[2]), hex(k[3]), k[4], hex(k[5]), k[6], k[7]]);
  const mix = (a,b,t) => Array.isArray(a) ? a.map((v,i) => v+(b[i]-v)*t) : a+(b-a)*t;
  const css = (c, a = 1) => 'rgba('+c.map(v => Math.round(v)).join(',')+','+a+')';
  function at(hour) {
    const h = ((hour%24)+24)%24;
    let i = 1;
    while (rgb[i][0] < h) i++;
    const a = rgb[i-1], b = rgb[i], t = (h-a[0])/(b[0]-a[0]);
    const [ , top, middle, low, light, hills, lamps, stars] = a.map((v,j) => mix(v,b[j],t));
    // Sun travels from 5.4 to 18.6, moon owns the rest.
    const day = (h-5.4)/13.2, night = ((h-18.2+24)%24)/11.6;
    return {hour:h, top, middle, low, light, hills, lamps, stars, day, night};
  }
  const air = hour => {
    const h = ((hour%24)+24)%24;
    return {birds:h > 5 && h < 18.4 ? (h < 9 ? 1 : .5) : 0, crickets:h < 5.4 || h > 18.3 ? 1 : 0, wind:.35};
  };
  const mood = hour => { const h = ((hour%24)+24)%24; return h < 5 || h > 18.6 ? 'night' : h < 7.6 ? 'dawn' : 'day'; };
  return {at, css, mix, hex, air, mood};
})();

const Scenery = (() => {
  const tau = Math.PI*2, {css, mix} = Daylight;
  const noise = i => { const v = Math.sin(i*127.1+311.7)*43758.5453; return v-Math.floor(v); };
  const courtyard = new Image();
  courtyard.src = 'assets/village.webp';
  const glow = (c,x,y,r,colour,alpha = 1) => {
    if (r <= 0) return;
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0, css(colour,alpha)); g.addColorStop(.4, css(colour,alpha*.36)); g.addColorStop(1, css(colour,0));
    c.fillStyle = g; c.fillRect(x-r,y-r,r*2,r*2);
  };
  const shade = (base, light, k = 1) => base.map((v,i) => v*(1-k+k*light[i]/255));

  function sky(c, w, h, horizon, d, now) {
    const g = c.createLinearGradient(0,0,0,horizon);
    g.addColorStop(0, css(d.top)); g.addColorStop(.58, css(d.middle)); g.addColorStop(1, css(d.low));
    c.fillStyle = g; c.fillRect(0,0,w,h);
    if (d.stars > .02) for (let i = 0; i < 130; i++) {
      const x = noise(i)*w, y = noise(i+400)*horizon*.86;
      c.fillStyle = 'rgba(255,248,220,'+(d.stars*(.3+.7*Math.abs(Math.sin(now*(.5+noise(i+9))+i)))*(1-y/horizon*.7))+')';
      const r = i%17 === 0 ? 1.9 : .6+noise(i+70)*.8;
      c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
    }
    const m = Math.min(w,h);
    if (d.day > -.05 && d.day < 1.05) {
      const x = w*(.1+.8*d.day), y = horizon-Math.sin(d.day*Math.PI)*horizon*.76+m*.015;
      const lowSun = 1-Math.min(1,Math.sin(Math.max(0,d.day)*Math.PI)*1.9);
      const colour = mix([255,250,224],[255,176,92],lowSun);
      glow(c,x,y,m*.62,colour,.55); glow(c,x,y,m*.2,[255,246,210],.8);
      c.fillStyle = css(mix([255,254,240],[255,226,150],lowSun)); c.beginPath(); c.arc(x,y,m*(.036+.018*lowSun),0,tau); c.fill();
    }
    if (d.night > 0 && d.night < 1) {
      const x = w*(.14+.72*d.night), y = horizon-Math.sin(d.night*Math.PI)*horizon*.74, r = m*.036;
      glow(c,x,y,m*.34,[190,204,255],.34*d.lamps);
      c.fillStyle = css([255,250,226],Math.min(1,d.lamps+.1)); c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
      c.fillStyle = css([206,196,196],.35*d.lamps); [[-.3,-.2,.24],[.25,.2,.3],[.1,-.45,.14]].forEach(([a,b,s]) => { c.beginPath(); c.arc(x+a*r,y+b*r,r*s,0,tau); c.fill(); });
    }
    // Long, flat clouds catch the horizon colour underneath.
    for (let i = 0; i < 8; i++) {
      const cw = w*(.16+.18*noise(i+30)), x = ((noise(i+60)*1.4*w+now*(3+i%3*2))%(w+cw*2))-cw, y = horizon*(.2+.62*noise(i+90));
      const tint = mix(d.middle,d.low,y/horizon);
      c.fillStyle = css(mix(tint,[255,250,240],.32),.34);
      for (let j = 0; j < 5; j++) { c.beginPath(); c.ellipse(x+(j-2)*cw*.19, y+Math.sin(j*2.4+i)*cw*.02, cw*.2, cw*(.025+.022*noise(i*7+j)), 0, 0, tau); c.fill(); }
    }
  }
  function ridge(c, w, y, amp, seed, fill, bottom) {
    c.fillStyle = fill; c.beginPath(); c.moveTo(0,bottom);
    for (let x = 0; x <= w+12; x += 12) {
      const u = x/Math.max(w,700);
      c.lineTo(x, y-amp*(.5+.32*Math.sin(u*9+seed)+.2*Math.sin(u*23+seed*3)+.07*Math.sin(u*61+seed)));
    }
    c.lineTo(w,bottom); c.fill();
  }
  function palm(c, x, y, s, lean, fill, now, kind = 0) {
    const tx = x+lean*s, ty = y-s, sway = Math.sin(now*.8+x)*s*.018;
    c.strokeStyle = fill; c.lineCap = 'round'; c.lineWidth = s*.042;
    c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+lean*s*.1,y-s*.6,tx+sway,ty); c.stroke();
    c.fillStyle = fill;
    if (kind) {                      // Palmyra: a round fan crown
      for (let i = 0; i < 17; i++) { const a = -Math.PI*1.18+i/16*Math.PI*1.36, r = s*(.2+.035*noise(i)); c.beginPath(); c.moveTo(tx+sway,ty); c.lineTo(tx+sway+Math.cos(a-.09)*r,ty+Math.sin(a-.09)*r); c.lineTo(tx+sway+Math.cos(a+.09)*r,ty+Math.sin(a+.09)*r); c.fill(); }
      return;
    }
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI*1.12+i/8*Math.PI*1.24, r = s*(.33+.05*noise(i+x)), dx = Math.cos(a)*r, dy = Math.sin(a)*r*.55, wave = Math.sin(now*1.3+i+x)*s*.012;
      const ex = tx+sway+dx, ey = ty+dy+r*.36+wave, qx = tx+sway+dx*.55, qy = ty+dy-r*.18;
      c.beginPath(); c.moveTo(tx+sway,ty);
      c.quadraticCurveTo(qx,qy-r*.05,ex,ey); c.quadraticCurveTo(qx,qy+r*.2,tx+sway,ty+s*.012); c.fill();
    }
    [[-.02,.03],[.025,.035],[0,.055]].forEach(([a,b]) => { c.beginPath(); c.arc(tx+sway+a*s,ty+b*s,s*.022,0,tau); c.fill(); });
  }
  function hut(c, x, y, s, d, now, lit = 1) {
    const wall = shade([206,120,82],d.light,.94), roof = shade([128,84,44],d.light,.96), lamp = Math.max(d.lamps,0)*lit;
    c.fillStyle = css(wall); c.fillRect(x-s*.42,y-s*.4,s*.84,s*.4);
    c.fillStyle = css(shade([250,240,214],d.light,.9)); c.fillRect(x-s*.42,y-s*.09,s*.84,s*.025);
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x-s*.38+i*s*.095,y-s*.045,s*.016,0,tau); c.fill(); }
    c.fillStyle = lamp > .2 ? css([255,196,92],lamp) : css(shade([72,40,42],d.light)); c.fillRect(x-s*.09,y-s*.3,s*.18,s*.3); c.fillRect(x+s*.2,y-s*.28,s*.12,s*.12); c.fillRect(x-s*.32,y-s*.28,s*.12,s*.12);
    c.fillStyle = css(roof); c.beginPath(); c.moveTo(x-s*.58,y-s*.34); c.quadraticCurveTo(x-s*.2,y-s*.56,x,y-s*.86); c.quadraticCurveTo(x+s*.2,y-s*.56,x+s*.58,y-s*.34); c.quadraticCurveTo(x,y-s*.27,x-s*.58,y-s*.34); c.fill();
    c.strokeStyle = css(shade([196,146,74],d.light,.95)); c.lineWidth = Math.max(.6,s*.009);
    for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(x+i*s*.012,y-s*.8); c.quadraticCurveTo(x+i*s*.045,y-s*.55,x+i*s*.088,y-s*.33); c.stroke(); }
    if (lamp > .1) glow(c,x,y-s*.16,s*(1.15+.04*Math.sin(now*7)),[255,166,66],.62*lamp);
  }
  function lantern(c, x, y, s, now) {
    glow(c,x,y,s*7,[255,170,74],.5+.05*Math.sin(now*9));
    c.fillStyle = '#3b1d2c'; c.fillRect(x-s*.5,y-s*.85,s,s*.24); c.fillRect(x-s*.55,y+s*.6,s*1.1,s*.25);
    c.fillStyle = '#ffd56e'; c.beginPath(); c.ellipse(x,y,s*.42,s*.62,0,0,tau); c.fill();
    c.fillStyle = '#fffbe0'; c.beginPath(); c.ellipse(x,y+s*.12,s*.16,s*.32,0,0,tau); c.fill();
    c.strokeStyle = '#3b1d2c'; c.lineWidth = s*.12; c.beginPath(); c.arc(x,y-s*.8,s*.42,Math.PI,0); c.stroke();
  }
  function ground(c, w, h, top, d, base, now, tufts = true) {
    const g = c.createLinearGradient(0,top,0,h);
    g.addColorStop(0, css(shade(base,d.light,.95))); g.addColorStop(1, css(shade(base.map(v => v*.6),d.light,.95)));
    c.fillStyle = g; c.beginPath(); c.moveTo(0,h); c.lineTo(0,top+6);
    for (let x = 0; x <= w+20; x += 20) c.lineTo(x, top+Math.sin(x*.011)*5+Math.sin(x*.031)*2.5);
    c.lineTo(w,h); c.fill();
    if (!tufts) return;
    c.strokeStyle = css(shade([96,146,58],d.light)); c.lineWidth = 1.7;
    for (let i = 0; i < w/9; i++) {
      const x = noise(i+5)*w, y = top+4+Math.sin(x*.011)*5, l = 6+noise(i+77)*13, b = Math.sin(now*1.6+x*.02)*3+(noise(i)-.5)*9;
      c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x,y-l*.6,x+b,y-l); c.stroke();
    }
  }
  function flies(c, w, y0, y1, d, now) {
    if (d.lamps < .4) return;
    for (let i = 0; i < 26; i++) {
      const x = (noise(i)*w+Math.sin(now*.4+i)*26+w)%w, y = y0+noise(i+50)*(y1-y0)+Math.sin(now*.7+i*2)*12;
      glow(c,x,y,9,[255,214,90],.75*d.lamps*Math.max(0,Math.sin(now*1.3+i*1.9)));
    }
  }
  function birds(c, w, horizon, d, now) {
    if (d.lamps > .75) return;
    c.strokeStyle = css(shade([70,48,82],d.light,.5),.75); c.lineWidth = 1.7;
    for (let i = 0; i < 9; i++) {
      const row = Math.abs(i-4), x = ((now*26+w*.3)%(w+300))-150-row*19, y = horizon*.34+(i-4)*10+Math.sin(now*.6)*8, f = Math.sin(now*7+i)*4;
      c.beginPath(); c.moveTo(x-7,y-f); c.quadraticCurveTo(x-2,y-2,x,y+1); c.quadraticCurveTo(x+2,y-2,x+7,y-f); c.stroke();
    }
  }
  function frame(c, w, h, d, now) { // Dark leaves close to the camera
    const ink = css(mix(shade([24,54,40],d.light),[14,8,34],.35)), s = Math.min(w,h);
    [[0,-1],[w,1]].forEach(([x,side]) => { for (let i = 0; i < 5; i++) {
      const a = (side < 0 ? .12 : Math.PI-.12)+(side < 0 ? 1 : -1)*i*.27, l = s*(.42-.04*i), sway = Math.sin(now*.7+i)*.02;
      const ex = x+Math.cos(a+sway)*l, ey = -s*.03+Math.sin(a+sway)*l;
      c.fillStyle = ink; c.beginPath(); c.moveTo(x,-s*.05); c.quadraticCurveTo((x+ex)/2,ey*.32-s*.06,ex,ey); c.quadraticCurveTo((x+ex)/2,ey*.62+s*.02,x,-s*.01); c.fill();
    }});
  }

  // options: kind, hour, ground (0..1), extras such as bus, boat, homeLight.
  function draw(c, w, h, o, now) {
    const d = Daylight.at(o.hour), floor = h*(o.ground || .72), s = Math.min(w,h);
    if (o.kind === 'court') {
      const r = Math.max(w/1672, h/941), iw = 1672*r, ih = 941*r;
      if (courtyard.complete) c.drawImage(courtyard,w < h ? -iw*.012 : (w-iw)/2,(h-ih)*.6,iw,ih); // Portrait keeps one house in view
      if (o.dark) { c.fillStyle = 'rgba(12,8,44,'+.66*o.dark+')'; c.fillRect(0,0,w,h); }
      flies(c,w,h*.3,floor,d,now);
      return;
    }
    const horizon = floor-(o.kind === 'river' ? h*.2 : h*.15);
    sky(c,w,h,horizon,d,now);
    birds(c,w,horizon,d,now);
    ridge(c,w,horizon,h*.13,1.2,css(mix(d.hills,d.low,.42)),horizon+4);
    ridge(c,w,horizon,h*.065,4.1,css(mix(d.hills,d.low,.12)),horizon+4);
    const far = css(mix(d.hills,shade([44,74,52],d.light),.55));
    if (o.kind === 'river') {
      for (let i = 0; i < 9; i++) palm(c,w*(.02+i*.125+noise(i)*.05),horizon+3,s*(.13+.07*noise(i+3)),(noise(i+8)-.5)*.3,far,now,i%3 === 1);
      ridge(c,w,horizon+3,h*.016,2.2,far,horizon+6);
      const hx = w*(o.hutX || .76), hs = s*.15;
      hut(c,hx,horizon+3,hs,d,now,o.homeLight ?? 1);
      // Water mirrors the sky, lamp and either bright body above it.
      const g = c.createLinearGradient(0,horizon,0,floor);
      g.addColorStop(0, css(mix(d.low,[20,50,90],.32))); g.addColorStop(1, css(mix(d.top,[12,40,70],.4)));
      c.fillStyle = g; c.fillRect(0,horizon+4,w,floor-horizon+20);
      const shine = (x,colour,alpha,spread) => { for (let i = 0; i < 24; i++) {
        const v = i/24, y = horizon+7+v*v*(floor-horizon), half = spread*(.3+v)*(.5+.5*Math.abs(Math.sin(now*1.7+i*1.3)));
        c.fillStyle = css(colour,alpha*(1-v*.55)); c.fillRect(x-half+Math.sin(now+i)*4*v,y,half*2,1+v*2.4);
      }};
      if (d.day > 0 && d.day < 1) shine(w*(.1+.8*d.day),[255,232,170],.62,s*.09);
      else shine(w*(.14+.72*d.night),[220,226,255],.5,s*.06);
      if (d.lamps > .2) shine(hx,[255,176,84],.55*d.lamps*(o.homeLight ?? 1),s*.025);
      c.fillStyle = css(mix(d.low,[255,255,255],.35),.2);
      for (let i = 0; i < 46; i++) { const v = noise(i), y = horizon+8+v*(floor-horizon-6), l = (8+v*36); c.fillRect(((noise(i+20)*w+now*(6+v*12))%(w+60))-30,y,l,.8+v); }
      if (o.boat !== undefined) boat(c,w*o.boat,floor-h*.035,s*.3,d,now,o.rowers);
      ground(c,w,h,floor,d,[150,104,62],now);
      [.05,.13,.9,.97].forEach((x,i) => reeds(c,w*x,floor+8,s*(.14+.03*(i%2)),d,now+i));
    } else {
      for (let i = 0; i < 7; i++) palm(c,w*(.03+i*.158+noise(i+2)*.04),horizon+3,s*(.12+.09*noise(i+13)),(noise(i+4)-.5)*.35,far,now,i%2);
      temple(c,w*.27,horizon+3,s*.2,css(mix(d.hills,shade([210,150,110],d.light),.38)),d);
      // Paddy strips narrow towards the horizon.
      for (let i = 0; i < 9; i++) {
        const v = i/9, y = horizon+2+v*v*(floor-horizon), y2 = horizon+2+((i+1)/9)**2*(floor-horizon);
        c.fillStyle = css(shade(i%2 ? [198,176,62] : [128,166,62],d.light,.97)); c.fillRect(0,y,w,y2-y+1);
      }
      c.fillStyle = css(shade([204,150,92],d.light,.97)); // The road home
      c.beginPath(); c.moveTo(w*.585,horizon+2); c.lineTo(w*.6,horizon+2); c.quadraticCurveTo(w*.62,floor-h*.03,w*.86,floor+12); c.lineTo(w*.38,floor+12); c.quadraticCurveTo(w*.57,floor-h*.05,w*.585,horizon+2); c.fill();
      hut(c,w*.14,horizon+h*.06,s*.24,d,now); hut(c,w*.93,horizon+h*.045,s*.19,d,now);
      palm(c,w*.24,horizon+h*.075,s*.5,.12,css(shade([38,62,44],d.light,.9)),now);
      palm(c,w*.84,horizon+h*.06,s*.42,-.13,css(shade([38,62,44],d.light,.9)),now);
      if (o.bus !== undefined && o.bus < 1) bus(c,w*(.72-.125*o.bus),floor-(floor-horizon)*(.1+.85*o.bus),s*(.34*(1-o.bus)**1.6+.018),d,now);
      ground(c,w,h,floor,d,[176,120,74],now);
    }
    flies(c,w,horizon,h*.96,d,now);
    frame(c,w,h,d,now);
  }
  function reeds(c,x,y,s,d,now) {
    for (let i = 0; i < 7; i++) {
      const b = (i-3)*s*.09+Math.sin(now*1.1+i)*s*.03, l = s*(.7+.4*noise(i+x));
      c.strokeStyle = css(shade([70,110,58],d.light)); c.lineWidth = 2.4; c.beginPath(); c.moveTo(x+i*3,y); c.quadraticCurveTo(x+i*3,y-l*.6,x+i*3+b,y-l); c.stroke();
      c.strokeStyle = css(shade([140,84,46],d.light)); c.lineWidth = 5; c.beginPath(); c.moveTo(x+i*3+b,y-l); c.lineTo(x+i*3+b*1.05,y-l-s*.13); c.stroke();
    }
  }
  function temple(c,x,y,s,fill,d) {
    c.fillStyle = fill;
    for (let i = 0; i < 6; i++) { const w = s*(.4-.045*i); c.fillRect(x-w/2,y-s*(.16+.13*i)-s*.02,w,s*.14); c.fillRect(x-w/2-s*.015,y-s*(.16+.13*i)-s*.02,w+s*.03,s*.025); }
    c.fillRect(x-s*.21,y-s*.16,s*.42,s*.17);
    c.beginPath(); c.ellipse(x,y-s*.94,s*.1,s*.07,0,Math.PI,0); c.fill();
    [-.06,0,.06].forEach(v => c.fillRect(x+v*s-s*.006,y-s*1.06,s*.012,s*.1));
    if (d.lamps > .2) { c.fillStyle = css([255,200,100],d.lamps*.9); for (let i = 0; i < 5; i++) c.fillRect(x-s*.012,y-s*(.12+.13*i),s*.024,s*.045); }
  }
  function boat(c,x,y,s,d,now,rowers) {
    const bob = Math.sin(now*1.4)*s*.012;
    c.save(); c.translate(x,y+bob); c.rotate(Math.sin(now*1.1)*.012);
    rowers?.forEach(([key,dx,height,pose]) => Puppet.draw(c,key,dx*s,-s*.06,height*s,now,{shadow:false,...pose}));
    c.fillStyle = css(shade([112,62,38],d.light,.92)); c.beginPath(); c.moveTo(-s*.62,-s*.15); c.quadraticCurveTo(0,s*.02,s*.62,-s*.15); c.quadraticCurveTo(s*.42,s*.13,0,s*.13); c.quadraticCurveTo(-s*.42,s*.13,-s*.62,-s*.15); c.fill();
    c.strokeStyle = css(shade([214,150,78],d.light,.92)); c.lineWidth = s*.024; c.beginPath(); c.moveTo(-s*.62,-s*.15); c.quadraticCurveTo(0,s*.02,s*.62,-s*.15); c.stroke();
    c.lineWidth = s*.008; c.beginPath(); c.moveTo(-s*.5,-s*.03); c.quadraticCurveTo(0,s*.09,s*.5,-s*.03); c.stroke();
    lantern(c,s*.5,-s*.24,s*.045,now);
    c.restore();
  }
  function bus(c,x,y,s,d,now) {
    c.save(); c.translate(x,y+Math.sin(now*19)*s*.004);
    c.fillStyle = css(shade([196,42,46],mix(d.light,[255,255,255],.25))); c.beginPath(); c.roundRect(-s*.3,-s*.62,s*.6,s*.54,s*.05); c.fill();
    c.fillStyle = css(shade([250,226,180],mix(d.light,[255,255,255],.3))); c.fillRect(-s*.3,-s*.29,s*.6,s*.06);
    c.fillStyle = '#ffdf97'; c.fillRect(-s*.24,-s*.55,s*.48,s*.2);
    c.fillStyle = '#4b2338'; [-.13,-.01,.13].forEach(v => { c.beginPath(); c.arc(v*s,-s*.4,s*.045,0,tau); c.fill(); c.fillRect((v-.045)*s,-s*.39,s*.09,s*.05); });
    c.fillStyle = '#1f1226'; c.fillRect(-s*.26,-s*.09,s*.12,s*.1); c.fillRect(s*.14,-s*.09,s*.12,s*.1);
    [-1,1].forEach(v => { c.fillStyle = '#ff5a48'; c.fillRect(v*s*.24-s*.03,-s*.18,s*.06,s*.05); glow(c,v*s*.24,-s*.155,s*.22,[255,60,50],.6); });
    c.restore();
  }
  return {draw, glow, shade, lantern, palm, hut, noise, boat, sky};
})();
