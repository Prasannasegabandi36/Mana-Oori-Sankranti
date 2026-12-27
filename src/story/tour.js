// The three visits have their own scorecard. They can be completed in any
// order and never borrow a story checkpoint or the village's painted floor.
const FestivalTour = (() => {
  const stops = ['pallu','sweets','ratham'];
  const storageKey = 'rangoliverse-tour-v1';
  const dyes = [
    {name:'Lotus', inner:'#ff2780', middle:'#ff9614', edge:'#00cbb9', shade:'#1832a8'},
    {name:'Peacock', inner:'#00ddbc', middle:'#b161fa', edge:'#29c4ff', shade:'#271681'},
    {name:'Marigold', inner:'#ffd129', middle:'#ee285d', edge:'#ffa51b', shade:'#a31643'}
  ];
  function load(raw) {
    const best = {};
    for (const key of stops) {
      const n = raw?.best?.[key];
      best[key] = [1,2,3].includes(n) ? n : 0;
    }
    const dye = dyes.some(d => d.name === raw?.dye) ? raw.dye : dyes[0].name;
    return {best,dye};
  }
  function scorecard(storage) {
    function readSaved() {
      const raw = storage.getItem(storageKey);
      try { return load(JSON.parse(raw)); }
      catch { return load(); } // Repair invalid JSON on the next win.
    }
    let state, temporary = false;
    try { state = readSaved(); }
    catch { state = load(); temporary = true; }
    // Keep an in-memory scorecard if saving is unavailable. Re-read the
    // highest scores before a write so another tab's wins can count too.
    function commit() {
      try {
        const saved = readSaved();
        for (const k of stops) state.best[k] = Math.max(state.best[k],saved.best[k]);
        storage.setItem(storageKey,JSON.stringify(state));
        temporary = false;
      } catch { temporary = true; }
    }
    return {
      get best() { return {...state.best}; },
      get temporary() { return temporary; },
      get dye() { return state.dye; },
      get total() { return stops.reduce((n,k) => n + state.best[k],0); },
      get next() { return stops.find(k => !state.best[k]); },
      record(key,n) {
        if (!stops.includes(key) || ![1,2,3].includes(n)) return;
        state.best[key] = Math.max(n,state.best[key]);
        commit();
      },
      choose(name) {
        if (!dyes.some(d => d.name === name)) return;
        state.dye = name;
        commit();
      }
    };
  }

  // Build one repeat of each layer, then rotate it through eight positions.
  // Empty layers keep a faint flour guide. Each extra star earns finer detail.
  function pattern(scores, name) {
    const {inner,middle,edge,shade} = dyes.find(d => d.name === name) || dyes[0];
    const {pallu,sweets,ratham} = load({best:scores}).best;
    const flour = '#fff7db';
    const path = (d,fill='none',width=3) => '<path d="'+d+'" fill="'+fill+'" stroke-width="'+width+'"/>';
    const dot = (x,y,r,fill=flour,w=0) =>
      '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke-width="'+w+'"/>';
    const petal = (angle,n,parts) =>
      '<g opacity="'+(n ? 1 : .32)+'">'+Array.from({length:8},(_,i) =>
        '<g transform="rotate('+(i*45+angle)+')">'+parts+'</g>').join('')+'</g>';
    const wheel = path('M0 -155V-225M-35 -190H35M-25 -215L25 -165M-25 -165L25 -215','none',2.6);
    const wheels = petal(0,ratham,
      path('M0 -119C-61 -144 -66 -200 0 -246C66 -200 61 -144 0 -119Z',ratham ? edge : 'none',4)+
      dot(0,-190,35,ratham ? shade : 'none',3)+wheel+
      dot(0,-190,13,ratham ? middle : 'none',3)+
      (ratham>1 ? dot(0,-190,5)+dot(0,-234,4)+dot(0,-142,4) : '')+
      (ratham>2 ? path('M54 -163Q98 -177 91 -220Q52 -194 54 -163Z',inner)+dot(79,-191,6)+dot(86,-209,3) : ''));
    const offerings = petal(22.5,sweets,
      path('M0 -54C-56 -89 -51 -122 0 -176C51 -122 56 -89 0 -54Z',sweets ? middle : 'none',4)+
      path('M0 -88Q-45 -113 0 -155Q45 -113 0 -88Z',sweets ? inner : 'none',3)+
      dot(0,-121,14,sweets ? '#ffd736' : 'none',3)+
      (sweets>1 ? dot(0,-121,6)+dot(0,-164,3)+dot(0,-81,4) : '')+
      (sweets>2 ? path('M-27 -126Q-34 -107 -15 -91M27 -126Q34 -107 15 -91')+dot(-28,-132,3)+dot(28,-132,3) : ''));
    const bloom = petal(0,pallu,
      path('M0 -14C-40 -53 -30 -81 0 -111C30 -81 40 -53 0 -14Z',pallu ? inner : 'none',4)+
      path('M0 -34Q-32 -60 0 -90Q32 -60 0 -34Z',pallu ? shade : 'none')+
      dot(0,-62,10,pallu ? '#ffce22' : 'none',3)+
      (pallu>1 ? dot(0,-99,3.5)+dot(0,-62,4) : '')+
      (pallu>2 ? dot(0,-124,6,inner,3)+dot(0,-138,3) : ''));
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-256 -256 512 512" stroke="'+flour+'" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
      wheels+offerings+bloom+dot(0,0,29,'#ffcb31',4)+dot(0,0,19,inner,3)+dot(0,0,9)+'</svg>';
  }

  function create(visit,game) {
    let storage;
    try { storage = window.localStorage; } catch { /* Session play is still available. */ }
    const card = scorecard(storage);
    const cast = {pallu:'siri',sweets:'amma',ratham:'ammamma'};
    const layer = {pallu:'Lotus centre',sweets:'Sweet petals',ratham:'Chariot wheels'};
    const tips = {
      pallu:'For three stars, fill the tray without hints or kite items.',
      sweets:'For three stars, remember each topping before you roll.',
      ratham:'For three stars, join all ten dots in three strokes without hints.'
    };
    const art = () => pattern(card.best,card.dye);
    const back = () => { show('titlePage'); open(); };
    const start = key => visit(key,{back,finish});
    function portrait(key) {
      return '<span class="tourFace"><img alt="" src="assets/people/'+cast[key]+'.svg"></span>';
    }
    function stopButton(key) {
      const {title,day} = game(key), best = card.best[key];
      return '<button data-stop="'+key+'" aria-label="'+title+'" aria-describedby="best-'+key+'"'+
        (key===card.next ? ' class="upNext"' : '')+'>'+portrait(key)+
        '<span class="tourName"><small>'+day+'</small><b>'+title+'</b></span>'+
        '<span id="best-'+key+'" class="tourBest">'+(best ? stars(best) : (card.next===key ? 'Start' : 'Play'))+'</span></button>';
    }
    function preview() {
      return '<div class="tourRangoli" role="img" aria-label="'+card.dye+' rangoli with '+
        stops.filter(k=>card.best[k]).length+' of 3 layers">'+art()+'</div>';
    }
    function swatches() {
      return '<div class="tourDyes" role="group" aria-label="Rangoli colours">'+dyes.map(d =>
        '<button data-dye="'+d.name+'" aria-pressed="'+(card.dye===d.name)+'" style="--dye:linear-gradient(135deg,'+
        d.inner+' 35%,'+d.middle+' 35% 65%,'+d.edge+' 65%)">'+d.name+'</button>').join('')+'</div>';
    }
    function photo() {
      postcardDialog({tourPattern:art()});
      modal.addEventListener('close',() => {
        if (!modal.open && !$('titlePage').hidden) open();
      },{once:true});
    }
    function open() {
      const complete = !card.next;
      const guidance = complete ? 'Choose your colours and take a family photo.' :
        'Play each day to add a layer to your rangoli. Finish all three for a family photo.';
      openDialog('<div class="eyebrow">Sankranti</div><h2 id="modalTitle">Festival Tour</h2>'+
        '<p class="tourGuide">'+guidance+'</p>'+
        '<div class="tourBody"><div class="tourArt">'+preview()+
        '<strong>'+card.total+' / 9 stars</strong></div>'+
        '<div class="tourDays">'+stops.map(stopButton).join('')+'</div></div>'+
        (complete ? swatches()+'<button id="tourPhoto" class="primary">Family photo</button>' : '')+
        '<p class="tourFoot">'+(card.temporary ? 'Tour progress stays in this tab only.' :
        'Your story and village scores stay separate.')+'</p>','festivalTour');
      modal.querySelectorAll('[data-stop]').forEach(b => b.onclick = () => start(b.dataset.stop));
      modal.querySelectorAll('[data-dye]').forEach(b => {
        b.onclick = () => {
          card.choose(b.dataset.dye);
          modal.querySelector('.tourRangoli').outerHTML = preview();
          for (const other of modal.querySelectorAll('[data-dye]')) other.setAttribute('aria-pressed',other === b);
        };
      });
      if (complete) $('tourPhoto').onclick = photo;
      modal.querySelector(complete ? '#tourPhoto' : '.upNext').focus({preventScroll:true});
    }
    function finish(key,earned) {
      const old = card.best[key];
      card.record(key,earned);
      const next = card.next;
      const note = !old ? layer[key]+' added' : earned>old ? layer[key]+' upgraded' : 'Best score kept';
      const tip = card.best[key] < 3 ? '<p class="tourTip">'+tips[key]+'</p>' : '';
      // Leave the completed activity before opening its result so closing
      // any subsequent photo always returns to an interactive screen.
      show('titlePage');
      openDialog('<div class="eyebrow">'+game(key).title+'</div><h2 id="modalTitle">'+
        (next ? note : 'Your rangoli is ready!')+'</h2>'+preview()+stars(earned)+
        '<p>'+card.total+' / 9 tour stars'+(next ? '' : ' · All three days complete')+'</p>'+tip+
        '<button id="tourNext" class="primary">'+(next ? 'Next · '+game(next).title : 'Choose colours')+'</button>'+
        '<div class="secondary"><button id="tourAgain">Replay</button>'+
        (next ? '<button id="tourList">Festival Tour</button>' : '<button id="tourPhoto">Family photo</button>')+
        '<button id="tourHome">Home</button></div>','result');
      $('tourNext').onclick = next ? () => start(next) : open;
      $('tourAgain').onclick = () => start(key);
      $('tourHome').onclick = () => modal.close();
      if (next) $('tourList').onclick = open;
      else $('tourPhoto').onclick = photo;
      $('tourNext').focus({preventScroll:true});
    }
    return {open};
  }
  return {load,scorecard,pattern,create};
})();
if (typeof module !== 'undefined') module.exports = FestivalTour;
