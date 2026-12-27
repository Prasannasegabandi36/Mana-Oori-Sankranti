// Two field games. All geometry is local to the scene and scales with its container.
const FieldGames = (() => {
  const repeat = (n, render) => Array.from({ length: n }, (_, i) => render(i)).join('');
  const svg = (content, bounds = '0 0 100 100') =>
    '<svg aria-hidden="true" viewBox="' + bounds + '">' + content + '</svg>';

  // Tile artwork is drawn at 100 × 100. The calf is a separate moving overlay.
  const calf = svg(`
    <ellipse cx="50" cy="87" rx="31" ry="8" fill="#152c32" opacity=".35"/>
    <path fill="#d38e64" stroke="#713b38" stroke-width="3"
      d="M28 58L31 88H42L45 71H55L58 88H69L72 58Z"/>
    <path fill="#fff3cf" stroke="#873e40" stroke-width="3" d="M27 30Q13 24 2 36Q4 54 22 52L39 44H61L78 52Q96 54 98 36Q87 24 73 30Z"/>
    <path fill="#ff887a" d="M11 37Q26 32 28 43Q14 50 11 37M89 37Q74 32 72 43Q86 50 89 37"/>
    <path fill="#fa6170" stroke="#6d2142" stroke-width="3" d="M39 25Q24 8 17 8Q14 24 27 35M61 25Q76 8 83 8Q86 24 73 35"/>
    <path fill="#fffdf1" stroke="#774041" stroke-width="3" d="M24 37Q23 16 50 16Q77 16 76 37L70 60Q69 75 50 75Q31 75 30 60Z"/>
    <path fill="#af572e" d="M25 38Q27 17 45 19Q45 41 27 48Z"/>
    <path d="M25 28Q50 17 75 28" fill="none" stroke="#ff9c24" stroke-width="8" stroke-dasharray="6 1"/>
    <path fill="#d72953" d="M50 21L56 29L50 38L44 29Z"/>
    <path fill="#eeae8c" d="M31 59Q30 48 50 48Q70 48 69 59Q68 72 50 72Q32 72 31 59"/>
    <g fill="#3d2233"><circle cx="37" cy="42" r="4"/><circle cx="63" cy="42" r="4"/><circle cx="43" cy="57" r="2.7"/><circle cx="57" cy="57" r="2.7"/></g>
    <path d="M32 70Q50 80 68 70" stroke="#e0254b" stroke-width="7" fill="none"/>
    <circle cx="50" cy="79" r="6" fill="#ffca2e" stroke="#a1552c" stroke-width="2"/>`);
  const barn = svg(`
    <ellipse cx="50" cy="85" rx="45" ry="10" fill="#183c32" opacity=".4"/>
    <path d="M13 40L50 12L87 40V83H13Z" fill="#ffcf6e" stroke="#793744" stroke-width="3"/>
    <path d="M36 95V60Q37 42 50 42Q63 42 64 60V95" fill="#60283f"/>
    <path d="M41 99V61Q50 44 59 61V99" fill="#f1972f"/>
    <path d="M3 41L50 4L97 41L91 50L50 22L9 50Z" fill="#e64a36" stroke="#80383a" stroke-width="3"/>
    <path d="M7 40L50 7L93 40" fill="none" stroke="#ff9649" stroke-width="5"/>
    <path d="M15 45Q50 65 85 45" fill="none" stroke="#fff04a" stroke-width="7" stroke-dasharray="5 3"/>
    <path fill="#d84649" d="M16 63H30V77H16ZM70 63H84V77H70Z"/>
    <circle cx="50" cy="34" r="5" fill="#d23438"/>`);
  function foliage(pond) {
    if (pond) return svg(`
      <path d="M8 65Q0 22 38 16Q87 3 94 53Q94 91 50 90Q15 88 8 65" fill="#267968" stroke="#88b74a" stroke-width="5"/>
      <ellipse cx="51" cy="55" rx="39" ry="28" fill="#26a798"/>
      <path d="M20 52H39M30 68H67M55 44H80" stroke="#8be7cb" stroke-width="3"/>
      <ellipse cx="55" cy="56" rx="18" ry="7" fill="#b2e438"/>
      <path d="M55 54Q33 53 36 35L47 39L55 23L61 40L74 33Q75 53 55 54" fill="#ff7c95" stroke="#ffd5c4" stroke-width="2"/>`);
    return svg(repeat(4, j => {
      const x = 28 + 37*(j%2), y = 27 + Math.floor(j/2)*37;
      return `<g transform="translate(${x} ${y})">
        <ellipse rx="20" ry="14" cy="7" fill="#356b35"/>
        <circle r="17" fill="${['#70ad34','#699738','#8fbe37','#5a992c'][j]}"/>
        <path fill="#bcca49" d="M-15 -3Q-6 -25 12 -10Q-2 -11 -15 -3"/>
        <circle cx="-5" cy="2" r="6" fill="${j%2?'#ff704b':'#fff6b5'}"/><circle cx="-5" cy="2" r="3" fill="#ffc328"/>
      </g>`;
    }));
  }

  // Entry and exit directions are indexed clockwise, north first.
  const path = [10,11,6,1,2,7,8,13,18,19,14,9,4];
  const dir = (a,b) => [-5,1,5,-1].indexOf(b-a);
  function route() {
    return path.slice(1,-1).map((cell,i) => {
      const a = dir(cell,path[i]), b = dir(cell,path[i+2]);
      const straight = (a+2)%4 === b;
      const goal = straight ? a%2 : (a+1)%4 === b ? a : b;
      const turns = [1,0,1,2,0,1,0,1,1,0,1][i];
      return {cell, straight, goal, turn:goal-turns, modulo:straight?2:4};
    });
  }
  function trail(line) {
    return svg(`<g fill="none" stroke-linejoin="round" stroke-linecap="butt">
      <path d="${line}" stroke="#306041" stroke-width="47"/>
      <path d="${line}" stroke="#b57439" stroke-width="39"/>
      <path d="${line}" stroke="#ffc268" stroke-width="31"/>
      <path d="${line}" stroke="#fff0ac" stroke-width="19"/>
      <path d="${line}" class="fg-track" stroke="#c17a3f" stroke-width="7" stroke-dasharray="7 8"/>
    </g>`);
  }
  function cattle(root,api) {
    root.innerHTML = `<div class="fg-frame"><div class="fg-stage">
      <div class="fg-map" role="group" aria-label="Calf trail"></div>
      <div class="fg-note">
        <div class="fg-count" role="status"></div>
        <p>Tap a road to turn it. Link the calf to the red roof.</p>
        <div class="fg-controls"><button type="button" class="fg-help">Guide</button><button type="button" class="fg-reset">Restart</button></div>
      </div>
    </div></div>`;
    const map = root.querySelector('.fg-map');
    const count = root.querySelector('.fg-count');
    const help = root.querySelector('.fg-help');
    const reset = root.querySelector('.fg-reset');
    const tiles = route();
    let moves=0, hints=0, complete=false, timer;
    for(let i=0;i<20;i++) {
      const tile=tiles.find(t=>t.cell===i);
      const el=document.createElement(tile?'button':'div');
      el.className='fg-tile';
      map.append(el);
      if(tile) {
        tile.el=el;
        el.type='button';
        el.innerHTML=trail(tile.straight?'M50 0V100':'M50 0V16Q50 50 84 50H100');
        el.onclick=()=>rotate(tile);
      } else if(i===path[0]) {
        el.className='fg-tile fg-linked';
        el.innerHTML=trail('M40 50H100');
      }
      else if(i===path.at(-1)) el.innerHTML=barn;
      else el.innerHTML=foliage(i===12||i===0);
    }
    const cow=document.createElement('div');
    cow.className='fg-cow';
    cow.innerHTML=calf;
    map.append(cow);
    function position(index) {
      cow.style.left=(index%5)*20+'%';
      cow.style.top=Math.floor(index/5)*25+'%';
    }
    function walk(index) {
      if(index===path.length) {
        api.win(hints?1:moves<=10?3:2);
        return;
      }
      position(path[index]);
      timer=setTimeout(()=>walk(index+1), matchMedia('(prefers-reduced-motion:reduce)').matches?35:152);
    }
    function aligned(t) {return (t.turn-t.goal)%t.modulo===0;}
    function update() {
      let linked=true, ready=0;
      for (const t of tiles) {
        const side = ['north','east','south','west'];
        const angle=(t.turn%4+4)%4;
        const desc=side[angle]+' to '+side[(angle+(t.straight?2:1))%4];
        if(aligned(t)) ready++;
        else linked=false;
        t.el.classList.toggle('fg-linked',linked);
        t.el.firstChild.style.transform='rotate('+t.turn*90+'deg)';
        t.el.setAttribute('aria-label','Turn tile '+(t.cell+1)+', '+desc);
      }
      count.textContent=ready+' / '+tiles.length+' aligned · '+moves+(moves===1?' turn':' turns');
      if(ready===tiles.length){
        complete=true;
        count.textContent='The path is open!';
        help.disabled=reset.disabled=true;
        timer=setTimeout(()=>walk(1),220);
      }
    }
    function rotate(tile) {
      if(complete) return;
      tile.turn++;
      moves++;
      api.tone();
      update();
    }
    help.onclick=()=>{
      if(complete) return;
      const tile=tiles.find(t=>!aligned(t));
      hints++;
      while((tile.turn+1-tile.goal)%tile.modulo!==0) tile.turn++;
      tile.el.focus({preventScroll:true});
      rotate(tile);
    };
    reset.onclick=()=>{
      const fresh=route();
      tiles.forEach((tile,i)=>tile.turn=fresh[i].turn);
      moves=hints=0;
      update();
    };
    position(path[0]);
    update();
    return ()=>clearTimeout(timer);
  }

  // Ripening rice heads arch outwards above a flooded paddy.
  function plant() {
    const ear = `<path d="M0 0Q-1 -39 14 -46Q21 -49 25 -34" stroke="currentColor" stroke-width="2.4" fill="none"/>`+
      repeat(7,i=>`<ellipse cx="${3+i*3.45}" cy="${-35-11*Math.sin(i*Math.PI/6)}"
        rx="3.7" ry="6" transform="rotate(${i*20-62} ${3+i*3.45} ${-35-11*Math.sin(i*Math.PI/6)})" fill="currentColor" stroke="#713f2c" stroke-width=".7"/>`);
    return svg(`<ellipse cx="50" cy="89" rx="42" ry="8" fill="#315f51" opacity=".6"/>
      <path fill="#74912b" stroke="#456333" stroke-width="2" d="M42 87Q22 57 7 55Q22 50 38 60L29 23L48 57L61 11L62 58Q77 39 95 40Q74 59 63 86Z"/>
      <g class="fg-blades">
        <g transform="translate(52 84) scale(-1.18 1.24)">${ear}</g>
        <g transform="translate(48 83) scale(1.35 1.12)">${ear}</g>
        <g transform="translate(45 83) rotate(-12) scale(1.2 1.48)">${ear}</g>
        <path d="M46 86Q39 72 23 65Q33 62 44 70L40 40L53 67Q62 53 84 52Q66 65 59 85Z" fill="currentColor"/>
        <path d="M39 72Q50 76 63 71L57 80H44Z" class="fg-ribbon"/>
      </g>
      <g class="fg-glint" fill="#fffbb5">
        <path d="M82 3L85 14L94 17L85 20L82 31L79 20L70 17L79 14Z"/>
        <path d="M16 9L18 15L24 17L18 19L16 25L14 19L8 17L14 15Z"/>
      </g>`);
  }
  const stubble=svg(`<ellipse cx="50" cy="87" rx="34" ry="8" fill="#34705c"/>
    <path d="M39 86L32 68M49 86V65M60 86L68 67" stroke="#dbb34d" stroke-width="6"/>
    <path d="M40 47L48 55L62 36" fill="none" stroke="#fff3a2" stroke-width="6" stroke-linecap="round"/>`);
  const hills=svg(`<defs>
    <linearGradient id="fg-sky" x2="0" y2="1"><stop stop-color="#55508d"/><stop offset=".65" stop-color="#f8846b"/><stop offset="1" stop-color="#ffe498"/></linearGradient>
    </defs>
    <rect width="600" height="130" fill="url(#fg-sky)"/>
    <circle cx="300" cy="80" r="56" fill="#ffc348" opacity=".45"/>
    <circle cx="300" cy="80" r="40" fill="#fff2a8"/>
    <path d="M0 110L0 45Q73 15 167 70T320 88Q400 35 530 76L600 50V130H0" fill="#914a71"/>
    <path d="M0 55Q170 105 380 99Q488 104 600 28V130H0" fill="#365c61"/>
    <path d="M0 91Q240 113 600 77V130H0" fill="#68963e"/>
    <path d="M0 107Q350 88 600 100V130H0" fill="#b3b53d"/>
    ${[50,87,490,552].map((x,i)=>`<g fill="#253e48" transform="translate(${x} 100)scale(${i%2?-.74:1} ${i%2?.8:1})">
      <path d="M0 0Q4 -47 -10 -68Q11 -44 7 0Z"/>
      <path d="M-9 -64Q-49 -83 -52 -47Q-31 -62 -10 -61Q-39 -58 -36 -31Q-21 -53 -9 -60Q11 -39 16 -36Q13 -56 -3 -61Q14 -65 35 -50Q28 -79 -8 -65Q6 -83 19 -85Q-7 -88 -9 -64"/>
    </g>`).join('')}
    <path d="M188 34Q199 33 202 40Q207 30 217 29M375 46Q388 42 389 51Q392 42 405 43" stroke="#552b4b" stroke-width="3" fill="none"/>`,'0 0 600 130');

  function harvest(root,api) {
    root.innerHTML=`<div class="fg-frame"><div class="fg-stage">
      <div class="fg-paddy">
        <div class="fg-hills">${hills}</div>
        <div class="fg-crops" role="group" aria-label="Rice field"></div>
        <div class="fg-rain" hidden><p>Rain reached the fields!</p><button type="button">Try again</button></div>
      </div>
      <div class="fg-note">
        <div class="fg-count" role="status"></div>
        <p>Tap or sweep the gold rice. Leave green shoots to ripen.</p>
        <div class="fg-clock"><span></span></div>
        <div class="fg-tip"></div>
      </div>
    </div></div>`;
    const count=root.querySelector('.fg-count');
    const tip=root.querySelector('.fg-tip');
    const clock=root.querySelector('.fg-clock span');
    const field=root.querySelector('.fg-crops');
    const storm=root.querySelector('.fg-rain');
    const skyline=root.querySelector('.fg-hills');
    const wave=[0,2,1,0,1,0,2,1,0,1,0,2];
    const plants=wave.map((w,i)=>{
      const el=document.createElement('button');
      el.type='button';
      el.dataset.crop=i;
      field.append(el);
      el.onclick=e=>{if(!e.detail) pick(i);};
      return el;
    });
    let collected, penalties, time, last, running, ended, ticker, pointer, touched;
    const cut=new Set();
    const duration=22;
    const ripe=i=>time>=wave[i]*2.5;
    function render() {
      const left=Math.max(0,duration-time-penalties);
      count.textContent=collected+' / 12 bundles · '+Math.ceil(left)+'s';
      clock.style.width=100*left/duration+'%';
      skyline.style.filter='brightness('+(0.55+0.45*left/duration)+')';
      if(running) tip.textContent=left<5?'Rain is almost here!':'Green rice costs 1 second.';
      plants.forEach((el,i)=>{
        const kind=cut.has(i)?'cut':ripe(i)?'gold':'green';
        if(el.dataset.kind===kind) return;
        el.dataset.kind=kind;
        el.setAttribute('aria-label','Rice '+(i+1)+', '+kind);
        el.innerHTML=kind==='cut'?stubble:plant();
      });
      if(left<=0 && !ended) {
        ended=true;
        clearInterval(ticker);
        storm.hidden=false;
        storm.querySelector('button').focus({preventScroll:true});
        tip.textContent='Choose Try again for a clear sky.';
      }
    }
    function tick(){
      const now=performance.now();
      // Avoid draining time when the player is reading help or has left the tab.
      if(!document.hidden && !document.querySelector('dialog[open]')) time+=Math.min(.3,(now-last)/1000);
      last=now;
      render();
    }
    function pick(i) {
      if(ended||cut.has(i)) return;
      if(!ripe(i)) {
        if(running) penalties++;
        render();
        if(!ended) tip.textContent=running?'Still green! One second lost.':'Choose a sparkling gold bundle.';
        return;
      }
      if(!running) {
        running=true;
        last=performance.now();
        ticker=setInterval(tick,120);
      }
      cut.add(i);
      collected++;
      api.tone();
      render();
      if(collected===plants.length && !ended) {
        ended=true;
        clearInterval(ticker);
        api.win(time<12&&!penalties?3:time+penalties<17?2:1);
      }
    }
    function sweep(e) {
      const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-crop]');
      if(!target||!field.contains(target)) return;
      const i=Number(target.dataset.crop);
      // Charge once per sweep, but let the same finger return after ripening.
      if(touched.has(i) && !ripe(i)) return;
      touched.add(i);
      pick(i);
    }
    field.onpointerdown=e=>{
      if(ended || !e.isPrimary || e.button!==0) return;
      pointer=e.pointerId;
      touched=new Set();
      field.setPointerCapture(pointer);
      sweep(e);
    };
    field.onpointermove=e=>{if(e.pointerId===pointer) sweep(e);};
    field.onlostpointercapture=()=>pointer=null;
    function reset() {
      collected=penalties=time=0;
      running=ended=false;
      cut.clear();
      storm.hidden=true;
      tip.textContent='The first bundle starts the clock.';
      render();
    }
    storm.querySelector('button').onclick=reset;
    reset();
    return ()=>clearInterval(ticker);
  }
  return {cattle,harvest};
})();
