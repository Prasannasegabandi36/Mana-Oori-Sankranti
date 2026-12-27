// A banquet in three pairs. The same miniature is used in the request,
// on the serving tray and on the leaf, so reading the labels is optional.
const Feast = (() => {
  const svg = (body, box = '0 0 110 86') =>
    '<svg aria-hidden="true" viewBox="' + box +
      '" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  const repeat = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
  const shadow = '<ellipse cx="55" cy="73" rx="46" ry="10" fill="#42112d" opacity=".25"/>';
  const dots = (n, x, y, radius, colour) => repeat(n, i => {
    const angle = i * 2.4, r = radius * Math.sqrt((i+1)/n);
    return '<circle cx="' + (x+r*Math.cos(angle)).toFixed(1) + '" cy="' +
      (y+r*Math.sin(angle)).toFixed(1) + '" r="1.6" fill="' + colour + '"/>';
  });
  const laddu = (x,y) => '<g transform="translate(' + x + ' ' + y + ')">' +
    '<circle r="23.5" fill="#d87512" stroke="#78301c" stroke-width="3"/>' +
    '<circle cx="-2" cy="-3" r="21" fill="#ffb620"/>' +
    '<path d="M-18 -5Q-14 -20 2 -18" fill="none" stroke-width="6" stroke="#ffee75"/>' +
    dots(19,0,0,19,'#eb820f') + dots(14,-2,-2,18,'#ffe257') +
    '<path d="M-4 -3Q-8 -18 5 -13Q8 -6 -4 -3" fill="#6eae2d" stroke="#528114" stroke-width="2"/></g>';
  const garelu = '<g transform="translate(55 42) rotate(-14)">' +
    '<path fill="#ba5219" stroke="#752b27" stroke-width="3" fill-rule="evenodd" ' +
    'd="M-43 -1C-50 -32 -12 -42 7 -36Q46 -37 44 -1Q49 30 12 34Q-35 42 -43 -1ZM-12 0A12 9 0 1 0 12 0A12 9 0 1 0 -12 0Z"/>' +
    '<path fill="#f39b37" fill-rule="evenodd" ' +
    'd="M-42 -8Q-43 -32 -10 -36Q31 -41 40 -14Q51 20 8 24Q-38 31 -42 -8ZM-16 -4A16 13 0 1 0 16 -4A16 13 0 1 0 -16 -4Z"/>' +
    '<path d="M-33 -17Q-30 -30 -4 -29M7 -30L17 -28M-8 15Q9 20 16 11" ' +
    'fill="none" stroke="#ffcd61" stroke-width="5"/>' +
    repeat(14,i=>'<circle cx="'+(Math.cos(i*.45)*31).toFixed(1)+'" cy="'+
      (Math.sin(i*.45)*22-5).toFixed(1)+'" r="2.2" fill="'+['#76671f','#be571d','#ffe293'][i%3]+'"/>') +
    '<path d="M14 -18Q12 -30 24 -26Q25 -16 14 -18M-23 5Q-32 15 -36 1Z" fill="#527526"/></g>';
  const payasam = '<path d="M12 31Q16 67 39 70L37 75H73L71 70Q94 65 98 31Z" fill="#df3174" stroke="#762243" stroke-width="3"/>' +
    '<path d="M20 51Q55 73 90 51M37 73H73" fill="none" stroke="#ffdc6e" stroke-width="5"/>' +
    '<ellipse cx="55" cy="30" rx="44" ry="19" fill="#fffbea" stroke="#e9a436" stroke-width="5"/>' +
    '<ellipse cx="55" cy="32" rx="41" ry="14" fill="#ffeeb3"/>' +
    '<path d="M24 29Q32 13 41 24M57 37Q62 25 70 31M66 18Q75 25 80 18" stroke="#d9881b" stroke-width="5" fill="none"/>' +
    '<path d="M33 32L42 36M48 22L52 29M79 35L85 30" stroke="#8e4426" stroke-width="5"/>';
  const spiral = 'M56 41 C65 31 71 49 58 50 C39 54 32 28 53 24 C84 17 96 56 65 63 C23 74 9 28 41 14 C78 -4 111 33 95 57 Q86 72 68 75';
  const murukulu = '<g fill="none">' +
    [[14,'#85391c'],[10,'#ed8223'],[5,'#ffcf56']].map(([w,c]) =>
      '<path stroke="'+c+'" stroke-width="'+w+'" d="'+spiral+'"/>').join('') +
    '<path stroke="#fff29b" stroke-width="4" stroke-dasharray="1 7" d="'+spiral+'"/></g>';
  const dishes = [
    ['Laddu', laddu(32,54)+laddu(78,54)+laddu(55,26)],
    ['Garelu', garelu], ['Payasam', payasam], ['Murukulu', murukulu]
  ].map(([name,body])=>({name, art:svg(shadow+body)}));
  const leaf = svg(
    '<path fill="#24913e" stroke="#255521" stroke-width="2.5" d="M3 34Q9 0 76 4L105 8L104 15L114 8Q143 8 167 23Q145 53 75 53Q24 54 3 34Z"/>' +
    '<path d="M4 33Q10 0 76 5L104 9L103 16L115 9Q148 10 166 23Z" fill="#79c334"/>' +
    repeat(11, i=>'<path d="M'+(15+i*12)+' '+(32-i*.7)+'l6 -'+(10+8*Math.sin(.3*i)).toFixed(1)+
      'M'+(15+i*12)+' '+(33-i*.7)+'l8 '+(6+13*Math.sin(.3*i)).toFixed(1)+'" stroke="#bbde50" fill="none" opacity=".65" stroke-width="2"/>') +
    '<path d="M5 34Q71 25 167 23" stroke="#f4f493" fill="none" stroke-width="3"/>',
    '0 0 170 58');
  const heart = svg('<path fill="#ef2455" stroke="#fff8dc" stroke-width="5" '+
    'd="M55 78Q4 50 11 22Q23 -4 55 19Q83 -4 99 22Q106 50 55 78Z"/>' +
    '<path d="M22 29Q24 18 34 18" stroke="#ffa5bd" stroke-width="6" fill="none"/>');

  // Each dish appears, and no pair requests identical plates.
  function orders() {
    const deck = [0,1,2,3];
    for(let i=3;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    return [...deck,deck[0],deck[3]].map(i=>dishes[i]);
  }

  function play(root,api) {
    const list = orders();
    const guests = api.cast.slice(0,6);
    root.innerHTML = `
      <div class="rv-feast">
        <div class="ft-progress"><span></span><span></span></div>
        <div class="ft-guests">${guests.map((guest,i) =>
          '<div class="ft-seat"><div class="ft-setting">' +
          '<img alt="" class="ft-guest" draggable="false">' +
          '<div class="ft-wish" role="img"></div>' +
          '<div class="ft-mat">'+ leaf +'<div class="ft-dish">'+list[i].art+'</div></div>' +
          '<strong></strong></div></div>').join('')}</div>
        <div class="ft-controls">
          <div class="ft-caption"><p role="status"></p>
            <button type="button" class="ft-show">Show me</button></div>
          <button type="button" class="ft-ready">Serve this pair</button>
          <div class="ft-tray">${dishes.map(d=>'<button type="button" aria-label="'+d.name+'">'+d.art+
            '<span>'+d.name+'</span></button>').join('')}</div>
        </div>
      </div>`;
    const pane=root.querySelector('.rv-feast');
    const seats=Array.from(pane.querySelectorAll('.ft-seat'));
    const tray=pane.querySelector('.ft-tray');
    const ready=pane.querySelector('.ft-ready');
    const show=pane.querySelector('.ft-show');
    const caption=pane.querySelector('.ft-caption p');
    const [round,count]=pane.querySelectorAll('.ft-progress span');
    seats.forEach((seat,i)=>{
      seat.querySelector('img').src=guests[i].src;
      seat.querySelector('strong').textContent=guests[i].name;
    });
    let index=0, preview=true, assist=false, assists=0, disposed=false, winTimer;
    function render(){
      const done=index===6;
      round.textContent=done?'Feast ready':'Pair '+(1+Math.floor(index/2))+' of 3';
      count.textContent=index+' / 6 served';
      seats.forEach((seat,i)=>{
        const bubble=seat.querySelector('.ft-wish');
        const name=guests[i].name;
        const served=i<index;
        const active=i===index || (preview && i===index+1);
        const visible=active && (preview || assist);
        seat.classList.toggle('ft-active',active);
        seat.classList.toggle('ft-served',served);
        bubble.hidden=!active && !served;
        bubble.innerHTML=served? heart : visible? list[i].art : '?';
        bubble.setAttribute('aria-label',served?name+' is happy':visible?
          name+' wants '+list[i].name:'Serve '+name);
      });
      tray.hidden=preview||done;
      ready.hidden=!preview||done;
      show.hidden=preview||done||assist;
      if(done) {
        caption.textContent='Everyone has a plate!';
      }else if(preview) {
        caption.textContent=api.players
          ? api.players[0]+' remembers '+guests[index].name+' · '+api.players[1]+' remembers '+guests[index+1].name
          : 'Remember these two orders.';
      }else {
        const prompt=assist?guests[index].name+' would like '+list[index].name+'.':
          'What did '+guests[index].name+' want?';
        caption.textContent=(api.players?api.players[index%2]+' · ':'')+prompt;
      }
    }
    function reveal(){
      if(preview||assist||index===6||disposed) return;
      assists++;
      assist=true;
      render();
    }
    function serve(dish){
      if(preview||index===6||disposed) return;
      if(dish!==list[index]) {
        reveal();
        return;
      }
      api.tone();
      index++;
      assist=false;
      preview=index%2===0 && index<6;
      render();
      if(index===6) {
        winTimer=setTimeout(()=>{
          if(!disposed) api.win(assists===0?3:assists<=2?2:1);
        },950);
      }else if(preview) ready.focus({preventScroll:true});
    }
    show.onclick=reveal;
    ready.onclick=()=>{
      preview=false;
      render();
      tray.querySelector('button').focus({preventScroll:true});
    };
    Array.from(tray.querySelectorAll('button')).forEach((button,i)=>{
      button.onclick=()=>serve(dishes[i]);
    });
    render();
    return ()=>{
      disposed=true;
      clearTimeout(winTimer);
      pane.remove();
    };
  }
  return {play};
})();
