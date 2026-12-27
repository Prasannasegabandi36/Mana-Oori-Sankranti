// Two rituals with separate input and scoring rules. All animation loops and
// listeners belong to one visit and stop as soon as that visit ends.
const SkyGames = (() => {
  const tau = Math.PI * 2;
  const clamp = (v,lo,hi) => Math.max(lo, Math.min(hi,v));
  const stars = mistakes => mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;

  function mount(root, contents) {
    root.innerHTML = '<div class="rv-sky">' + contents + '</div>';
    return root.firstElementChild;
  }

  function kite(root, api) {
    const card = mount(root, `
      <canvas class="flight" tabindex="0" aria-label="Steer with the arrow keys or touch the sky"></canvas>
      <div class="flight-hud" role="status">
        <span>Marigolds <b>0 / 6</b></span>
        <span>Cloud hits <b>0</b></span>
      </div>
      <div class="flight-help">Tap the sky or use arrow keys. <strong>Catch flowers and dodge storms.</strong></div>`);
    const canvas = card.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const [flowers,hits] = card.querySelectorAll('.flight-hud b');
    const tip = card.querySelector('.flight-help');
    const ctrl = new AbortController();
    const {signal} = ctrl;
    const keys = new Set();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targets = [[.23,.35],[.74,.32],[.84,.65],[.45,.68],[.16,.61],[.50,.34]];
    const pos = {x:.42,y:.64};
    const aim = {...pos};
    let dx = 0, dy = 0, current = 0, mistakes = 0, flash = 0, sparks = [];
    let width, height, radius, frameId, elapsed = 0, then = 0, active = false;

    function resize() {
      const pixelRatio = Math.min(devicePixelRatio || 1, 2);
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      radius = clamp(Math.min(width,height)*.044, 13, 29);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    function steer(e) {
      if(!e.isPrimary || (!e.buttons && e.pointerType !== 'touch')) return;
      active = true;
      const bounds = canvas.getBoundingClientRect();
      aim.x = (e.clientX-bounds.left)/bounds.width;
      aim.y = (e.clientY-bounds.top)/bounds.height;
    }
    canvas.onpointerdown = e => {
      canvas.focus({preventScroll:true});
      canvas.setPointerCapture(e.pointerId);
      steer(e);
    };
    canvas.onpointermove = steer;
    window.addEventListener('keydown', e=>{
      if(!e.key.startsWith('Arrow') || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      keys.add(e.key);
      active = true;
    },{signal});
    window.addEventListener('keyup', e=>keys.delete(e.key), {signal});
    window.addEventListener('blur', ()=>keys.clear(), {signal});

    function disc(x,y,r,fill) {
      ctx.beginPath();
      ctx.arc(x,y,r,0,tau);
      ctx.fillStyle = fill;
      ctx.fill();
    }
    function shape(d,fill,stroke,w=1) {
      const path = new Path2D(d);
      if(fill){ctx.fillStyle = fill; ctx.fill(path);}
      if(stroke){ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(path);}
    }
    function cloud(x,y,storm) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(radius/25,radius/25);
      shape('M-26 15C-53 12 -42 -16 -24 -10 C-15 -31 12 -30 17 -14 C31 -19 34 -4 33 -3 C52 3 43 19 25 16Z',
        storm?'#392854':'#fff9da59',storm?'#dbbcf8':'#ffebd9b5',2);
      if(storm) {
        shape('M-3 -9L-12 7H-2L-7 25L12 2H3L9 -9Z','#ffdb4e','#fff1a8',1.5);
        shape('M-26 -4L-18 0M24 -4L17 0',null,'#dfb6fd',3);
      }
      ctx.restore();
    }
    function sky() {
      const g = ctx.createLinearGradient(0,0,0,height);
      for(const [offset, colour] of [[0,'#221858'],[.32,'#854f9b'],[.62,'#f27c88'],[.84,'#ffd588'],[1,'#d76167']])
        g.addColorStop(offset,colour);
      ctx.fillStyle = g;
      ctx.fillRect(0,0,width,height);
      const sunX = width*.69, sunY = height*.76;
      const glow = ctx.createRadialGradient(sunX,sunY,0,sunX,sunY,height*.42);
      glow.addColorStop(0,'#fff4acb0');
      glow.addColorStop(1,'#ffb57000');
      disc(sunX,sunY,height*.42,glow);
      disc(sunX,sunY,height*.097,'#fff3bb');
      for(let i=0;i<36;i++) {
        const x = (i*191.3)%width;
        const y = (i*i*53.8)%(height*.47);
        disc(x,y,1+i%3*.3,'#ffeace88');
      }
      const drift = reduced ? 0 : elapsed;
      for(let i=0;i<6;i++)
        cloud(((i+.7)*width*.21+drift*(i%3+2))%(width+64)-32,height*(.25+(i*3)%5*.12),false);
      // Overlapping ridges fade into the distant plains.
      ['#a6527e','#693768','#392553','#231936'].forEach((colour,i)=>{
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(0,height);
        for(let x=0;x<=width+8;x+=8) {
          const wave = Math.sin(x/70+i*4)*.045 + Math.sin(x/29+i*17)*.019;
          ctx.lineTo(x,height*(.79+.047*i+wave));
        }
        ctx.lineTo(width,height);
        ctx.fill();
      });
      for(let i=0;i<60;i++) disc((i*41.7)%width,height*(.9+(i*21)%8*.01),1.2,'#ffcc6c');
      if(!reduced) {
        for(let i=0;i<6;i++) {
          const x = ((i*width/5 + elapsed*62)%(width+150))-120;
          const y = (.2+(i*7)%6*.1)*height;
          ctx.save();
          ctx.translate(x,y);
          shape('M0 1Q45 -5 65 0T91 -1Q94 -8 88 -7',null,'#fff4cb66',1.7);
          ctx.restore();
        }
      }
    }
    function flower(x,y) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(radius/23,radius/23);
      if(!reduced) ctx.rotate(elapsed*.45);
      disc(0,0,33,'#ffd75e44');
      disc(0,0,27,'#ffdf6c80');
      for(let i=0;i<12;i++) {
        ctx.rotate(tau/12);
        shape('M0 0Q-14 -20 0 -24Q14 -20 0 0','#ff9d0f','#fff595',1.6);
      }
      disc(0,0,11,'#af3226');
      disc(0,0,8,'#ffe156');
      disc(-2,-3,3,'#fff8cb');
      ctx.restore();
    }
    function drawKite(x,y) {
      const tilt = clamp(dx*.65,-.63,.63)+.1*Math.sin(elapsed*3);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(radius/21,radius/21);
      ctx.rotate(tilt);
      if(flash>0) disc(0,0,34,'#ff747ead');
      ctx.beginPath();
      ctx.moveTo(0,30);
      for(let i=1;i<=14;i++) {
        const px = -i*1.9+Math.sin(i*.6-elapsed*6)*i*.65;
        const py = 30+i*4;
        ctx.lineTo(px,py);
        if(i%4===0) {
          ctx.save();
          ctx.translate(px,py);
          shape('M-7 -5L7 4V-5L-7 5Z',i===8?'#ffb928':'#ff3876','#fff3bc',1);
          ctx.restore();
        }
      }
      ctx.lineWidth=1.5;
      ctx.strokeStyle='#fff3ac';
      ctx.stroke();
      shape('M0 -32L28 -4L0 32L-28 -4Z','#00958c','#fff0af',3);
      shape('M0 -31L27 -4L0 -13L-27 -4L0 31Z','#ff3e78');
      shape('M0 -31V31M-27 -4Q0 -23 27 -4',null,'#ffe594',1.7);
      shape('M0 -13L12 -1L0 14L-12 -1Z','#ffbf30','#fff6ba',2);
      disc(0,0,5,'#a12054');
      ctx.restore();
    }
    function celebrate(x,y) {
      if(reduced) return;
      for(let i=0;i<16;i++) {
        const angle = i*tau/16;
        sparks.push({x,y,vx:Math.cos(angle)*100,vy:Math.sin(angle)*100,t:.55});
      }
    }
    function update(dt) {
      const speed = .64*dt;
      aim.x += speed*(keys.has('ArrowRight')-keys.has('ArrowLeft'));
      aim.y += speed*(keys.has('ArrowDown')-keys.has('ArrowUp'));
      aim.x = clamp(aim.x,.08,.92);
      aim.y = clamp(aim.y,.21,.79);
      // Damped string tension and a soft lateral gust.
      dx += ((aim.x-pos.x)*85-16*dx+.9*Math.sin(elapsed*2.7))*dt;
      dy += ((aim.y-pos.y)*85-16*dy+.65*Math.cos(elapsed*2))*dt;
      pos.x += dx*dt;
      pos.y += dy*dt;
    }
    function frame(now) {
      if(signal.aborted) return;
      const dt = Math.min(.05,(now-(then||now))/1000);
      then = now;
      if(document.querySelector('dialog[open]')) {
        frameId = requestAnimationFrame(frame);
        return;
      }
      elapsed += dt;
      flash = Math.max(0,flash-dt);
      update(dt);
      sky();
      const x = pos.x*width, y = pos.y*height;
      const [tx,ty] = targets[current];
      const storms = [
        [width*(.47+.09*Math.sin(elapsed*1.6)),height*.485],
        [width*(.65+.04*Math.sin(elapsed*1.2)),height*.59]
      ];
      for(const [cx,cy] of storms) {
        cloud(cx,cy,true);
        if(active && !flash && Math.hypot((x-cx)*.74,y-cy)<radius*1.35) {
          flash = 1.6;
          mistakes++;
          hits.textContent = mistakes;
          tip.textContent = 'A gust caught you! Keep flying.';
        }
      }
      if(!flash && mistakes) tip.textContent = 'Catch the marigolds. Steer clear of dark clouds.';
      flower(tx*width,ty*height);
      drawKite(x,y);
      for(const p of sparks) {
        p.x += p.vx*dt;
        p.y += p.vy*dt;
        p.t -= dt;
        if(p.t>0) disc(p.x,p.y,p.t*7,'#fff895');
      }
      sparks = sparks.filter(p=>p.t>0);
      if(Math.hypot(x-tx*width,y-ty*height) < radius*1.95) {
        api.tone();
        celebrate(tx*width,ty*height);
        current++;
        flowers.textContent = current+' / '+targets.length;
        if(current===targets.length) {
          cleanup();
          api.win(stars(mistakes));
          return;
        }
      }
      frameId = requestAnimationFrame(frame);
    }
    function cleanup() {
      ctrl.abort();
      observer.disconnect();
      cancelAnimationFrame(frameId);
      canvas.onpointerdown = canvas.onpointermove = null;
    }
    frameId = requestAnimationFrame(frame);
    return cleanup;
  }

  // Painted earthenware, cane stalks, a turmeric garland and a wood fire.
  function hearth() {
    const band = Array.from({length:7}, (_,i)=>`
      <g transform="translate(${i*23+91} 216)">
        <path d="M0 -13L10 0L0 13L-10 0Z" fill="${i%2?'#ee2170':'#179890'}" stroke="#ffe48a" stroke-width="2"/>
        <circle r="3" fill="ivory"/>
      </g>`).join('');
    const cane = `<g transform="translate(65 84) rotate(-9)">
      <path d="M0 0V177" stroke="#8d426a" stroke-width="17"/>
      <path d="M-3 0V177" stroke="#de9168" stroke-width="4"/>
      <path d="M-10 8H10M-10 41H10M-10 75H10M-10 109H10M-10 143H10" stroke="#ffda82" stroke-width="4"/>
      <path d="M0 10Q-5 -47 -37 -53Q0 -48 0 10Q4 -35 48 -40Q14 -21 0 10Q17 -47 2 -68Q-14 -29 0 10" fill="#96dc59" stroke="#adf288" stroke-width="3"/>
      <path d="M0 6Q-36 -35 -48 7Q-20 -12 0 6Q28 -21 52 6Q17 -5 0 6Z" fill="#30b578"/>
    </g>`;
    return `<svg aria-hidden="true" viewBox="0 0 320 340">
      <defs>
        <linearGradient id="rv-pot-g">
          <stop stop-color="#852351"/><stop offset=".25" stop-color="#da503a"/>
          <stop offset=".58" stop-color="#ef7433"/><stop offset="1" stop-color="#8c183c"/>
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="297" rx="140" ry="22" fill="#371535" opacity=".6"/>
      ${cane}<g transform="translate(320 0) scale(-1 1)">${cane}</g>
      <path d="M55 290L252 315M266 290L70 314" stroke="#803522" stroke-width="18" stroke-linecap="round"/>
      <g class="flame">
        <path d="M92 290Q71 257 91 237Q93 260 110 264Q124 239 132 225Q150 250 160 260Q172 229 190 231Q203 260 209 269Q230 256 229 236Q251 279 221 293Q160 319 92 290Z" fill="#ff660c"/>
        <path d="M104 289L128 256L143 280L177 248L189 276L218 268Q199 312 104 289" fill="#ffe260"/>
      </g>
      <path d="M104 135C117 156 60 161 68 217C72 253 112 273 160 273C208 273 248 253 252 217C260 161 203 156 216 135Z" fill="url(#rv-pot-g)" stroke="#ffc16e" stroke-width="3"/>
      <path d="M83 174Q160 205 237 174M75 192Q160 208 245 192M77 237Q160 253 243 237" fill="none" stroke="#ffe9a1" stroke-width="5"/>
      <path d="M69 205Q160 212 251 205L247 231Q160 237 73 231Z" fill="#741841"/>
      ${band}
      <path d="M100 136Q160 155 220 136" fill="none" stroke="#f4bc3d" stroke-width="17" stroke-linecap="round"/>
      <ellipse cx="160" cy="129" rx="71" ry="13" fill="#562037" stroke="#ffda8b" stroke-width="5"/>
      <g class="foam" opacity=".1">
        <path d="M100 129Q96 107 118 111Q119 91 143 96Q166 76 179 97Q199 95 206 114Q224 112 219 132L215 163Q205 172 201 160L199 137Q188 127 181 139Q173 153 166 133Z" fill="#fff4cb"/>
        <circle cx="206" cy="178" r="5" fill="#fff4cb"/>
      </g>
      <g fill="none" stroke="#fff2ce" stroke-linecap="round" stroke-width="6">
        <path class="steam" d="M133 94C111 61 155 57 129 32"/>
        <path class="steam two" d="M162 80C136 46 187 44 159 16"/>
        <path class="steam three" d="M190 95C170 74 211 66 191 46"/>
      </g>
    </svg>`;
  }

  function ingredient(name) {
    let filling = '';
    if(name==='Rice' || name==='Moong dal') {
      const rice = name==='Rice';
      for(let i=0;i<52;i++) {
        const x = 18+(i*13)%55;
        const y = 9+Math.abs(x-45)*.25+(i*17)%14;
        filling += `<ellipse cx="${x}" cy="${y}" rx="${rice?5:3.2}" ry="${rice?2:3}" transform="rotate(${i*17} ${x} ${y})" fill="${rice?'#fff7d7':'#ffd944'}" stroke="${rice?'#d7b478':'#c67824'}" stroke-width=".7"/>`;
      }
    } else if(name==='Chilli') {
      filling = '<path d="M22 13Q35 3 43 16Q53 26 78 11Q57 44 21 22Z" fill="#ff3c3c" stroke="#ffa155" stroke-width="2"/><path d="M12 3L27 16" stroke="#7bd247" stroke-width="6"/>';
    } else if(name==='Ghee') {
      filling = '<ellipse cx="45" cy="25" rx="32" ry="8" fill="#ffbb19"/><path d="M28 25Q21 18 36 12Q51 10 47 3Q79 30 28 25" fill="#ffed83"/>';
    } else {
      const jaggery = name==='Jaggery';
      filling = [[32,21],[45,14],[59,22]].map(([x,y])=> jaggery?
        `<rect x="${x-10}" y="${y-10}" width="20" height="19" rx="4" transform="rotate(15 ${x} ${y})" stroke="#ffc76a" stroke-width="2" fill="#b4581f"/>`:
        `<circle cx="${x}" cy="${y}" r="11" fill="#fd5736" stroke="#ff9a5a"/><path d="M${x-8} ${y-10}l8 2l7 -1l-7 5Z" fill="#85db3f"/>`).join('');
    }
    return `<svg aria-hidden="true" viewBox="0 0 90 62">
      <ellipse cx="45" cy="52" rx="30" ry="5" fill="#13042066"/>
      <ellipse cx="45" cy="26" rx="39" ry="9" fill="#743137" stroke="#ffcc7b" stroke-width="3"/>
      ${filling}
      <path d="M6 27Q45 41 84 27Q78 52 45 52Q12 52 6 27Z" fill="#a03b50" stroke="#ffcd78" stroke-width="2"/>
      <path d="M14 37Q45 50 76 37" fill="none" stroke="#ffa74e" stroke-width="4" stroke-dasharray="4 4"/>
    </svg>`;
  }

  function pongal(root,api) {
    const card = mount(root,`<div class="kitchen"><div class="hearth">${hearth()}</div>
      <div class="recipe">
        <div class="step"></div>
        <h3 aria-live="polite"></h3>
        <div class="trays"></div>
        <p class="hint">Pick ingredients in recipe order.</p>
      </div></div>`);
    const step = card.querySelector('.step');
    const heading = card.querySelector('h3');
    const hint = card.querySelector('.hint');
    const trays = card.querySelector('.trays');
    const recipe = ['Rice','Moong dal','Jaggery','Ghee'];
    const stock = ['Jaggery','Tomato','Rice','Moong dal','Ghee','Chilli'];
    let added = 0, mistakes = 0, stirs = 0, previous = 0, phase = 0;
    let frameId, stir, needle, needlePosition = 0;
    const ctrl = new AbortController();

    function nextIngredient() {
      step.textContent = 'Ingredients · '+added+' / 4';
      heading.textContent = 'Add '+recipe[added];
    }
    function heat(now) {
      if(ctrl.signal.aborted) return;
      if(!document.querySelector('dialog[open]')) {
        phase += Math.min(.05,(now-(previous||now))/1000)*(1+stirs*.13);
        needlePosition = 1-Math.abs(phase%2-1);
        needle.style.left = needlePosition*100+'%';
      }
      previous = now;
      frameId = requestAnimationFrame(heat);
    }
    function stirPot() {
      if(needlePosition < .3 || needlePosition > .7) {
        mistakes++;
        hint.textContent = 'Missed the green band. Try again!';
        return;
      }
      api.tone();
      stirs++;
      step.textContent = 'Good stirs · '+stirs+' / 3';
      card.querySelector('.foam').style.opacity = .65+stirs*.12;
      if(stirs===3) {
        cleanup();
        api.win(stars(mistakes));
        return;
      }
      phase = 0;
      needlePosition = 0;
      needle.style.left = '0%';
      hint.textContent = 'Good stir! Wait for green again.';
    }
    function startCooking() {
      step.textContent = 'Good stirs · 0 / 3';
      heading.textContent = 'Stir in the green band';
      hint.textContent = 'Tap Stir or press Space three times in rhythm.';
      trays.outerHTML = '<div class="stir-meter"><span></span><b></b></div><button class="stir-button">Stir</button>';
      needle = card.querySelector('.stir-meter b');
      stir = card.querySelector('.stir-button');
      stir.onclick = stirPot;
      frameId = requestAnimationFrame(heat);
    }
    const buttons = stock.map(name=>{
      const button = document.createElement('button');
      button.innerHTML = ingredient(name)+name;
      button.onclick = ()=>{
        if(name!==recipe[added]) {
          mistakes++;
          hint.textContent = 'Try '+recipe[added]+' for this step.';
          return;
        }
        api.tone();
        button.disabled = true;
        added++;
        card.querySelector('.foam').style.opacity = .15*added;
        hint.textContent = name+' added to the pot.';
        if(added===4) startCooking();
        else nextIngredient();
      };
      trays.append(button);
      return button;
    });
    nextIngredient();
    window.addEventListener('keydown',e=>{
      if(e.repeat || document.querySelector('dialog[open]')) return;
      if(stir && e.code==='Space') {
        e.preventDefault();
        stir.click();
      } else if(!stir && /^[1-6]$/.test(e.key)) buttons[Number(e.key)-1].click();
    },{signal:ctrl.signal});
    function cleanup() {
      ctrl.abort();
      cancelAnimationFrame(frameId);
      if(stir) stir.onclick = null;
      buttons.forEach(b=>b.onclick=null);
    }
    return cleanup;
  }
  return {kite,pongal};
})();
