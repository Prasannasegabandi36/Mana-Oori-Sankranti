// Family blessing for the two youngest neighbours. Only the tray puzzle is
// scored. The family chooses a time and the children can go in either order.
const Bhogi = (() => {
  const items = ['Regi pallu','Petals','Sugarcane','Coins','Kite','Spool'];
  const children = ['Siri','Balu'];
  function tray() {
    const basket = new Set(), blessed = new Set();
    let help = 0;
    return {
      get full() { return basket.size === 4; },
      get complete() { return blessed.size === children.length; },
      get count() { return basket.size; },
      get stars() { return this.complete ? Math.max(1,3-help) : 0; },
      hint() { if (!this.full) help++; },
      add(name) {
        if (!items.includes(name) || this.full || basket.has(name)) return false;
        if (items.indexOf(name) >= 4) { help++; return false; }
        basket.add(name);
        return true;
      },
      bless(name) {
        if (!this.full || blessed.has(name) || !children.includes(name)) return false;
        blessed.add(name);
        return true;
      }
    };
  }

  const berry = '<circle r="11" fill="#ce3a27" stroke="#7c1e26" stroke-width="2"/><ellipse cx="-3" cy="-5" rx="4" ry="2.7" fill="#ffbb80"/>';
  const pictures = [
    '<path d="M32 27Q6 28 6 10Q27 6 32 27M31 24Q32 3 54 7Q54 22 31 24" fill="#71ac39"/>'+
    [[21,29],[42,28],[31,41]].map(([x,y])=>'<g transform="translate('+x+' '+y+')">'+berry+'</g>').join(''),
    Array.from({length:12},(_,i)=>'<ellipse cx="32" cy="14" rx="6.4" ry="12" fill="'+(i%2?'#ffac15':'#ff547b')+'" transform="rotate('+i*30+' 32 29)"/>').join('')+'<circle cx="32" cy="29" r="10" fill="#ffe351"/>',
    [10,26,42].map((x,i)=>'<g transform="rotate('+(i?18:-20)+' '+x+' 33)"><rect x="'+x+'" y="11" width="14" height="40" rx="4" fill="#a2c74c" stroke="#618036" stroke-width="2"/><path d="M'+x+' 31h14" stroke="#56743a" stroke-width="4"/><ellipse cx="'+(x+7)+'" cy="11" rx="7" ry="4" fill="#fff19a"/></g>').join(''),
    [[39,19],[20,31],[40,38]].map(([x,y])=>'<g transform="translate('+x+' '+y+')"><circle r="15" fill="#ffbe18" stroke="#d57708" stroke-width="2"/><circle r="12" fill="none" stroke="#fff2a4" stroke-width="2"/><path d="M0 -8L2 -2L7 0L2 2L0 8L-2 2L-7 0L-2 -2Z" fill="#fff6bf"/></g>').join(''),
    '<path d="M31 38Q25 54 49 56" fill="none" stroke="#ffe299" stroke-width="3"/><path d="M32 2L57 21L32 43L6 21Z" fill="#42c6c7"/><path d="M32 2L32 43L6 21Z" fill="#f43976"/><path d="M32 2V44M6 21Q31 11 57 21" fill="none" stroke="#fff2a4" stroke-width="2"/>',
    '<g transform="rotate(-25 32 30)"><path d="M3 30H61" stroke="#db8743" stroke-width="7" stroke-linecap="round"/><rect x="16" y="14" width="32" height="32" fill="#ec438f"/><path d="M16 10V50M48 10V50" stroke="#ffd14f" stroke-width="6" stroke-linecap="round"/><path d="M23 15L25 44M31 15L33 44M39 15L41 44" stroke="#ffb1ce" stroke-width="3"/></g>'
  ];
  const art = i => '<svg viewBox="0 0 64 58" aria-hidden="true">'+pictures[i]+'</svg>';

  function play(root,api) {
    const mix = tray(), list = 'Regi pallu (jujubes), petals, sugarcane and coins';
    let timer, busy = false, closed = false;
    root.innerHTML = '<div class="pallu"><div class="palluPhoto"><div class="palluFrame">'+
      '<img draggable="false" src="assets/story/bhogi-pallu.webp" alt="Amma and Ammamma hold bowls beside Siri and Balu in their new clothes. Family and friends gather behind them.">'+
      '</div></div><div class="palluTable"><p role="status"></p><div class="palluTools"></div></div></div>';
    const box = root.firstElementChild, scene = box.querySelector('.palluFrame');
    const message = box.querySelector('p'), tools = box.querySelector('.palluTools');
    const later = (next,ms) => { timer=setTimeout(()=>{ if (!closed) next(); },ms); };
    const button = (text,action,style='') => {
      const b = document.createElement('button');
      b.innerHTML = text;
      b.className = style;
      b.onclick = () => { if (!busy && !closed) action(b); };
      tools.append(b);
      return b;
    };
    const speak = (label,detail) => {
      const head = document.createElement('strong');
      head.textContent = label;
      message.replaceChildren(head,document.createTextNode(detail));
    };
    function arrange(morning) {
      box.classList.toggle('morning',morning);
      tools.replaceChildren();
      speak(morning ? 'After the bath' : 'At sunset', 'Choose four for the tray. '+list+'.');
      const order = [0,1,2,3,4,5];
      for (let i=5; i>0; i--) {
        const j = Math.floor(Math.random()*(i+1));
        [order[i],order[j]] = [order[j],order[i]];
      }
      order.forEach(i => button(art(i)+items[i], b => {
        if (!mix.add(items[i])) {
          speak(mix.count+' of 4', 'That goes with the kites. Try another item.');
          return;
        }
        b.disabled = true;
        api.tone();
        if (mix.full) {
          busy = true;
          speak('The tray is ready', 'Amma mixes the fruit, flowers, sugarcane and coins.');
          later(blessings,reduced?200:950);
        } else {
          speak(mix.count+' of 4', 'What else goes in the tray?');
          const next = tools.querySelector('button:not(:disabled)');
          next?.focus({preventScroll:true});
        }
      },'palluItem'));
      button('Hint',()=>{mix.hint();speak(mix.count+' of 4',list+'.');},'palluHint');
      tools.firstElementChild.focus({preventScroll:true});
    }
    function shower(index) {
      const area = document.createElement('div');
      area.className = 'palluShower';
      area.style.left = index ? '61%' : '41%';
      area.setAttribute('aria-hidden','true');
      scene.append(area);
      for (let i=0; i<42; i++) {
        const piece = document.createElement('span');
        piece.className = ['berry','marigold','rose','rice','marigold','rose','coin'][i%7];
        piece.style.cssText = 'left:'+(10+Math.random()*80)+'%;--fall:'+(48+Math.random()*46)+'%;--spin:'+(260+Math.random()*500)+'deg;animation-delay:'+(i%14)*.062+'s';
        area.append(piece);
      }
    }
    function blessings() {
      busy = false;
      tools.replaceChildren();
      speak('Bhogi Pallu', 'Choose a child. Amma and Ammamma will shower them with blessings.');
      children.forEach((name,i)=>button('Bless '+name, () => {
        if (!mix.bless(name)) return;
        for (const child of tools.children) child.disabled = true;
        busy = true;
        shower(i);
        Sound.bell();
        speak(name+'’s blessing', i ? 'May you always have someone to play with!' : 'May you grow strong and laugh every day!');
        later(()=>{
          busy = false;
          if (mix.complete) return finish();
          const next=tools.children[1-i];
          next.disabled = false;
          next.focus({preventScroll:true});
          speak('One more blessing', 'Take another handful for '+children[1-i]+'.');
        },reduced?450:2050);
      },'primary'));
      tools.firstElementChild.focus({preventScroll:true});
    }
    function finish() {
      tools.replaceChildren();
      speak('Both children are smiling', 'Join the family for harathi, the closing lamp blessing.');
      button('Bless with the lamp', b => {
        busy = true;
        b.disabled = true;
        const lamp = document.createElement('div');
        lamp.className = 'palluLamp';
        lamp.innerHTML = '<img alt="" src="assets/flame.svg">';
        scene.append(lamp);
        speak('Happy Bhogi!', 'Siri and Balu clap as the family circles the lamp.');
        Sound.chord();
        later(()=>api.win(mix.stars),reduced?500:2500);
      },'primary').focus({preventScroll:true});
    }
    speak('Bhogi morning', 'After their oil bath, Siri and Balu put on new clothes. When will your family gather?');
    button('After the bath',()=>arrange(true),'primary');
    button('At sunset',()=>arrange(false),'primary');
    return () => { closed=true; clearTimeout(timer); };
  }
  return {play,tray};
})();
if (typeof module !== 'undefined') module.exports = Bhogi;
