// A family assembly line. A full circle and three taps earn the same progress.
const Sweets = (() => {
  const toppings = ['Cashew','Pistachio','Raisin'];
  const helpers = [
    {cook:'Ammamma', action:'roasts the flour', guest:'Meera'},
    {cook:'Amma', action:'adds ghee', guest:'Arjun'},
    {cook:'Nanna', action:'mixes in sugar', guest:'Thatha'}
  ];
  const family = ['Nanna','Arjun','Amma','Tara','Ammamma','Meera','Thatha'];
  const turns = 3;

  function batch(random = Math.random) {
    const requests = toppings.slice();
    for (let i = requests.length - 1; i > 0; i--) {
      const j = Math.floor(random()*(i+1));
      [requests[i],requests[j]] = [requests[j],requests[i]];
    }
    let rolls = 0, missed = 0, served = 0, revealed = false;
    return {
      get step() { return served; },
      get done() { return served === helpers.length; },
      get order() { return requests[served]; },
      get rolls() { return rolls; },
      get ready() { return !this.done && rolls === turns; },
      get revealed() { return revealed; },
      get stars() { return this.done ? Math.max(1,3-missed) : 0; },
      roll() { if (!this.done && !this.ready) rolls++; },
      reveal() {
        if (this.ready && !revealed) { revealed = true; missed++; }
      },
      serve(choice) {
        if (!this.ready) return false;
        if (choice !== this.order) { this.reveal(); return false; }
        served++;
        rolls = 0;
        revealed = false;
        return true;
      }
    };
  }

  const svg = (body, box='0 0 100 100') =>
    '<svg viewBox="'+box+'" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>';
  const nut = {
    Cashew:'<path fill="#ffe7a1" stroke="#964613" stroke-width="5" d="M19 18C55 -13 106 26 79 76C67 99 33 91 44 69Q69 37 30 48C9 57 3 30 19 18Z"/><path d="M23 28Q53 8 72 39" stroke="#fffce1" stroke-width="8" fill="none"/>',
    Pistachio:'<path d="M17 80Q-2 15 80 9Q106 83 17 80" fill="#a9d035" stroke="#3f631c" stroke-width="6"/><path fill="#ebf97f" d="M15 69Q6 20 72 14Z"/><path fill="none" stroke="#6a9e23" stroke-width="6" d="M20 77L72 18"/>',
    Raisin:'<path d="M16 49Q-1 4 47 12Q94 11 83 51Q94 94 48 87Q13 94 16 49" fill="#662238" stroke="#391122" stroke-width="6"/><path fill="none" stroke="#ad5965" stroke-width="7" d="M28 46Q19 24 47 24M69 36L61 53M33 68L48 70"/>'
  };
  const ingredient = [
    '<path d="M9 51Q50 -25 91 51" fill="#ffc550"/><path d="M9 50H91Q87 85 50 90Q13 85 9 50Z" fill="#df3155" stroke="#822038" stroke-width="5"/><path d="M17 63Q50 82 83 63" stroke="#ffe085" fill="none" stroke-width="6"/>',
    '<path fill="#ffbd21" stroke="#9c4b1d" stroke-width="5" d="M50 7Q-8 76 49 92Q107 77 50 7Z"/><path fill="none" d="M40 42Q19 70 42 76" stroke="#fff9a7" stroke-width="8"/>',
    '<g fill="#fffefa" stroke="#678ab6" stroke-width="4"><path d="M16 27L44 15L65 33L37 47Z M16 27V53L37 74V47 M37 74L64 58L65 33"/><path d="M40 55L67 41L88 58L62 72Z M40 55V77L62 93V72 M62 93L88 80V58"/></g>'
  ];
  const grains = Array.from({length:86},(_,i) => {
    const r = Math.sqrt(i/86)*41;
    const x = Math.round(50+r*Math.cos(i*2.4)), y = Math.round(50+r*Math.sin(i*2.4));
    return '<circle cx="'+x+'" cy="'+y+'" r="'+(1.2+i%4*.48)+'" fill="'+['#ffe366','#e77613','#ffbf15','#fff0a4'][i%4]+'"/>';
  }).join('');
  function laddu(topping) {
    return svg('<circle cx="50" cy="50" r="46" fill="url(#sweetGold)" stroke="#75301a" stroke-width="3"/>'+
      grains+(topping ? '<g transform="translate(24 16) scale(.52)">'+nut[topping]+'</g>' : ''));
  }
  const bowl = svg(`
    <defs>
      <radialGradient id="sweetGold" cx=".34" cy=".24" r=".81">
        <stop stop-color="#fff389"/><stop offset=".42" stop-color="#ffbd22"/><stop offset=".75" stop-color="#f58b08"/><stop offset="1" stop-color="#c84a10"/>
      </radialGradient>
      <linearGradient id="sweetBrass" x2=".6" y2=".8">
        <stop stop-color="#ffec92"/><stop offset=".4" stop-color="#bc5213"/><stop offset=".62" stop-color="#ffbd36"/><stop offset=".85" stop-color="#fff7ac"/><stop offset="1" stop-color="#a4420d"/>
      </linearGradient>
    </defs>
    <circle cx="100" cy="100" r="93" fill="url(#sweetBrass)" stroke="#742911" stroke-width="4"/>
    <circle cx="100" cy="100" r="87" fill="none" stroke="#ffe5a0" stroke-width="3"/>
    <circle cx="100" cy="100" r="78" fill="#ac4b18" stroke="#7a3617" stroke-width="3"/>
    <circle cx="100" cy="100" r="69" fill="#793014" stroke="#ffcb56" stroke-width="3" stroke-dasharray="1 8"/>
    <path d="M62 48A64 64 0 0 1 158 73L150 69M158 73L161 64M138 152A64 64 0 0 1 42 127L39 137M42 127L53 130" stroke="#ffeb9b" fill="none" stroke-width="4"/>
    <circle class="sw-track" cx="100" cy="100" r="81" pathLength="100" transform="rotate(-90 100 100)" fill="none" stroke="#99ff9d" stroke-width="6"/>
  `,'0 0 200 200');
  const veins = Array.from({length:12},(_,i) => {
    const x = 46+23*i, h = Math.round(Math.sin((i+1)/13*Math.PI)*53+7);
    return '<path d="M'+x+' 79l26 -'+h+'M'+x+' 81l26 '+h+'" stroke="#b5e753" stroke-width="3" opacity=".55"/>';
  }).join('');
  const leaf = svg(`
    <path fill="#196033" stroke="#0e442a" stroke-width="5" d="M9 80Q74 -17 225 12L213 28L234 13Q289 18 352 75Q287 144 149 151L136 134L136 149Q56 139 9 80Z"/>
    <path fill="#64a627" d="M11 80Q74 -15 225 12L213 28L234 13Q289 18 350 75Z"/>${veins}
    <path d="M12 80Q202 70 348 77" stroke="#def584" stroke-width="6" fill="none"/>
  `,'0 0 360 160');

  function play(root,api) {
    const game = batch();
    const people = family.map(name => {
      const file = (name === 'Tara' ? '' : 'people/')+name.toLowerCase()+'.svg';
      return '<img src="assets/'+file+'" alt="'+name+'" draggable="false">';
    });
    root.innerHTML = `<div class="sw-kitchen">
      <div class="sw-family">${people.join('')}<span class="sw-source"></span><span class="sw-wish"></span></div>
      <div class="sw-table">
        <div class="sw-message" role="status"><strong></strong><span></span></div>
        <div class="sw-counter">
          <button type="button" class="sw-bowl" aria-label="Roll in the bowl">${bowl}
            <span class="sw-dough">${laddu()}</span>
          </button>
          <div class="sw-leaf" role="img">${leaf}<div class="sw-servings"><span></span><span></span><span></span></div></div>
        </div>
        <div class="sw-actions">
          <button type="button" class="sw-roll"></button>
          <div class="sw-pick" hidden>
            ${toppings.map(t => '<button type="button">'+svg(nut[t])+t+'</button>').join('')}
          </div>
        </div>
      </div>
    </div>`;
    const find = selector => root.querySelector('.sw-'+selector);
    const guests = [...root.querySelectorAll('.sw-family img')];
    const choices = [...root.querySelectorAll('.sw-pick button')];
    const servings = root.querySelectorAll('.sw-servings span');
    const bowlButton = find('bowl'), roll = find('roll'), dough = find('dough');
    const message = find('message'), track = find('track'), picks = find('pick');
    let drag = null, skipClick = false, disposed = false, timer;
    function render() {
      const helper = helpers[game.step];
      const active = game.done ? null : game.ready ? helper.guest : helper.cook;
      guests.forEach(img => {
        img.classList.toggle('sw-active',img.alt === active);
        img.classList.toggle('sw-cheer',game.done);
      });
      // Each helper announces the ingredient while the guest shows the garnish.
      // Hide both after rolling so the player has to recall that request.
      const source = find('source'), wish = find('wish');
      source.hidden = wish.hidden = game.done || game.ready;
      if (!game.done && !game.ready && game.rolls === 0) {
        const position = name => (10.25+family.indexOf(name)*13.25)+'%';
        source.style.left = position(helper.cook);
        source.innerHTML = svg(ingredient[game.step]);
        wish.style.left = position(helper.guest);
        wish.innerHTML = svg(nut[game.order]);
      }
      roll.hidden = game.ready || game.done;
      picks.hidden = !game.ready;
      bowlButton.disabled = roll.hidden;
      dough.hidden = game.done;
      roll.textContent = 'Roll laddu · '+game.rolls+' / '+turns;
      track.style.strokeDasharray = (game.done ? 0 : 100*game.rolls/turns)+' 100';
      dough.style.transform = 'rotate('+game.rolls*120+'deg) scale('+(1.08-game.rolls*.04)+','+(.57+game.rolls*.13)+')';
      find('leaf').setAttribute('aria-label',game.step+' of 3 laddus served');
      if (game.done) {
        message.firstElementChild.textContent = 'Three laddus ready!';
        message.lastElementChild.textContent = 'Thatha folds the leaf for the walk home.';
      } else if (game.ready) {
        message.firstElementChild.textContent = 'Which topping did '+helper.guest+' pick?';
        message.lastElementChild.textContent = game.revealed ? 'Try '+game.order.toLowerCase()+' for this one.' : 'Choose a topping to serve the laddu.';
        choices.forEach((el,i) => el.classList.toggle('sw-hint',game.revealed && toppings[i] === game.order));
      } else {
        message.firstElementChild.textContent = helper.cook+' '+helper.action+'. '+helper.guest+' wants '+game.order.toLowerCase()+'.';
        message.lastElementChild.textContent = 'Trace a circle in the bowl or tap Roll three times.';
      }
    }
    function press() {
      if (disposed || game.done || game.ready) return;
      game.roll();
      api.tone();
      render();
      if (game.ready) choices[0].focus({preventScroll:true});
    }
    roll.onclick = press;
    // Count actual angular travel in either direction, ignoring jitter at the centre.
    function angle(e) {
      const rect = bowlButton.getBoundingClientRect();
      const x = e.clientX-rect.left-rect.width/2, y = e.clientY-rect.top-rect.height/2;
      const r = Math.hypot(x,y)/rect.width;
      return r < .09 || r > .65 ? null : Math.atan2(y,x);
    }
    bowlButton.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      skipClick = false;
      drag = {id:e.pointerId, last:angle(e), travel:0};
      bowlButton.setPointerCapture(e.pointerId);
    };
    bowlButton.onpointermove = e => {
      if (!drag || drag.id !== e.pointerId || game.ready) return;
      const next = angle(e);
      if (next !== null && drag.last !== null) {
        const delta = next - drag.last;
        drag.travel += Math.atan2(Math.sin(delta), Math.cos(delta));
        if (Math.abs(drag.travel) >= 2*Math.PI/3-.04) {
          drag.travel -= Math.sign(drag.travel)*(2*Math.PI/3-.04);
          skipClick = true;
          press();
        }
      }
      drag.last = next;
    };
    bowlButton.onlostpointercapture = () => { drag = null; };
    bowlButton.onclick = e => { if (!e.detail || !skipClick) press(); };
    choices.forEach((el,i) => {
      el.onclick = () => {
        if (disposed || !game.ready) return;
        const topping = toppings[i];
        if (game.serve(topping)) {
          servings[game.step-1].innerHTML = laddu(topping);
          api.tone();
        }
        render();
        if (game.done) timer = setTimeout(() => { if (!disposed) api.win(game.stars); },1450);
        else if (!game.ready) roll.focus({preventScroll:true});
      };
    });
    render();
    return () => { disposed = true; clearTimeout(timer); };
  }
  return {play,batch};
})();
if (typeof module !== 'undefined') module.exports = Sweets;
