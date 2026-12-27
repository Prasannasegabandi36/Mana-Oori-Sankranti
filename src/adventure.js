// All stops are open from the start. Saved best scores determine which
// decorations appear when the player returns to the village.
const stops = [
  {name:'Bhogi', title:'Bhogi Bonfire',x:22,y:35},
  {name:'Rangoli',title:'Rangoli Courtyard',x:51,y:30},
  {name:'Kites',title:'Kite Festival',x:83,y:28},
  {name:'Pongal',title:'Sweet Pongal',x:84,y:75},
  {name:'Kanuma',title:'Kanuma Trail',x:49,y:90},
  {name:'Harvest',title:'Paddy Harvest',x:18,y:76}
];
const saveKeys=['rangoliverse-village-v2','rangoliverse-together-v1'];
function readSlot(key){
  try{return Family.load(JSON.parse(localStorage.getItem(key)),Muggulu);}
  catch{return Family.load(null,Muggulu);}
}
const saves=saveKeys.map(readSlot);
let together=false,festival=saves[0];
// Optional nicknames last only until refresh. Render them only as plain text.
let nicknames=['',''];
const playerName=n=>nicknames[n-1]||'Player '+n;
function storeVisit(){
  if(!saves.includes(festival)) return; // Notebook preview uses a temporary village.
  try{localStorage.setItem(saveKeys[Number(together)],JSON.stringify(festival));}
  catch{notify('Progress is available in this tab only.');}
}
function startVisit(pair){
  campaign=null;
  together=pair;
  festival=saves[Number(pair)];
  village();
}
function portraits(members=Family.cast){
  return '<div class="relatives">'+members.map(p=>'<img src="'+p.src+'" alt="'+p.name+'">').join('')+'</div>';
}
function pairSetup(){
  const saved=saves[1], n=saved.order.length;
  openDialog('<div class="eyebrow">Two players · One device</div><h2 id="modalTitle">Play Together</h2>'+
    portraits([Family.cast[2],{src:'assets/tara.svg',name:'Tara'},Family.cast[4]])+
    '<p>Share one device. Take turns inviting guests and aim for 18 stars together.</p>'+
    '<div class="teamNames"><label>Player 1<input id="firstPlayer" maxlength="10" placeholder="Nickname" autocomplete="off"></label>'+
    '<label>Player 2<input id="secondPlayer" maxlength="10" placeholder="Nickname" autocomplete="off"></label></div>'+
    '<p class="small">Nicknames are optional. Your solo village stays separate.</p>'+
    '<button class="primary" id="pairGo">'+(n===6?'Visit the village':n?'Continue · '+n+'/6':'Start together')+'</button>'+
    (n?'<div class="secondary"><button id="freshPair">New two-player round</button></div>':''));
  const fields=[$('firstPlayer'),$('secondPlayer')];
  fields.forEach((field,i)=>field.value=nicknames[i]);
  function readNames(){
    nicknames=fields.map(field=>field.value.trim());
  }
  $('pairGo').onclick=()=>{readNames();startVisit(true);};
  if(n) $('freshPair').onclick=()=>{
    readNames();
    openDialog('<h2 id="modalTitle">Start again?</h2><p>This clears the two-player stars, feast score, invitations and muggu. Your solo progress stays safe.</p>'+
      '<button id="resetPair" class="primary">New round</button><div class="secondary"><button id="pairCancel">Keep playing</button></div>');
    $('resetPair').onclick=()=>{saves[1]=Family.load(null,Muggulu);startVisit(true);storeVisit();};
    $('pairCancel').onclick=pairSetup;
  };
}
function invitation(i, world){
  const p=Family.cast[i], invited=!!festival.stars[i];
  const key=hosts[i][0];
  if(world) {
    world.pause(true);
    world.face(key);
    modal.addEventListener('close',()=>world.pause(false),{once:true});
  }
  const label=together?'Player '+(invited?festival.order.indexOf(i)%2+1:Family.turn(festival))+' · ':'';
  openDialog('<div class="eyebrow">'+label+stops[i].name+'</div>'+
    '<h2 id="modalTitle">'+p.name+'</h2>'+
    '<div class="visitPortrait"><canvas width="600" height="320" role="img" aria-label="Tara talking to '+p.name+'"></canvas></div>'+
    '<div class="kinship">Tara’s '+p.role.toLowerCase()+'</div>'+
    '<p>“'+p.request+'”</p><button id="accept" class="primary">'+p.action+'</button>'+
    (invited?'<p class="small">Coming to the feast · '+'★'.repeat(festival.stars[i])+'</p>':''),'encounter');
  const portrait=$('contents').querySelector('.visitPortrait canvas');
  Puppet.ready.then(()=>{
    if(!portrait.isConnected || !modal.open) return;
    const c=portrait.getContext('2d');
    function draw(ms) {
      if(!portrait.isConnected || !modal.open) return;
      c.clearRect(0,0,600,320);
      Puppet.draw(c,'tara',178,295,250,ms/1000,{face:1,still:reduced});
      Puppet.draw(c,key,422,295,276,ms/1000,{face:-1,talking:true,still:reduced});
      if(!reduced) requestAnimationFrame(draw);
    }
    draw(0);
  });
  $('accept').onclick=()=>playStop(i);
}
function villageHelp(){
  openDialog('<div class="eyebrow">Sankranti together</div><h2 id="modalTitle">Tara’s story</h2>'+
    portraits()+
    '<p>Everyone is coming home for Sankranti. Tara needs to gather six guests for the evening fireworks. Her muggu will light up the village square.</p>'+
    '<p>Tap a villager to hear their request. You can also walk with the arrow keys and press Enter nearby. Finish a task to invite its host.</p>'+
    '<p class="small">Try the banana leaf feast whenever you like. Every guest you invite brings you closer to the fireworks.</p>'+
    '<button class="primary" id="mapOK">Let’s go</button>');
  $('mapOK').onclick=()=>modal.close();
}
const stage=$('stage');
let cleanup=null, epoch=0;
// The story borrows these activities. While it runs it decides where winning
// and the home button lead.
let campaign=null;
const completed=()=>festival.stars.filter(Boolean).length;
const totalStars=()=>festival.stars.reduce((a,b)=>a+b,0);
const painting=()=>festival.art?Muggulu[festival.art.id].draw(festival.art.fills):'';
function leaveAdventure(){
  epoch++;
  if(cleanup) cleanup();
  cleanup=null;
  stage.replaceChildren();
  $('adventure').querySelectorAll('.dayCard, .skipIntro, #page, .starToast, .talk').forEach(el=>el.remove());
}
function screen(label,title,mode){
  show('adventure');
  $('adventure').className=mode;
  $('missionLabel').textContent=label;
  $('missionTitle').textContent=title;
  $('villageFoot').hidden=mode!=='village' && mode!=='bhogi';
  if(!campaign&&mode!=='village') Sound.setMood('off');
  if(campaign){
    setIcon('home','home','Back to the village');
    $('home').onclick=campaign.home;
    $('help').hidden=true;
  }else if(mode!=='village'){
    setIcon('home','home','Village map');
    $('home').onclick=()=>village();
  }else{
    $('help').hidden=false;
    $('help').onclick=villageHelp;
  }
}
function playerLabel(id){
  if(!together) return 'With '+Family.cast[id].name;
  const place=festival.order.indexOf(id);
  return 'P'+(place===-1?Family.turn(festival):place%2+1)+' · '+Family.cast[id].name;
}
function playStop(id){
  const stop=stops[id];
  screen(playerLabel(id),id===0?'Gather firewood':stop.title,id===0?'bhogi':'activity');
  const token=epoch;
  let won=false;
  const api={
    tone:()=>chime(),
    place:(index,fills)=>{festival.art={id:index,fills};},
    win:s=>{
      if(token!==epoch||won) return;
      won=true;
      reward(id,s);
    }
  };
  const games=[woodQuest,rangoliGame,SkyGames.kite,SkyGames.pongal,FieldGames.cattle,FieldGames.harvest];
  cleanup=games[id](stage,api);
}
function reward(id,s){
  const first=!festival.stars[id],person=Family.cast[id];
  Family.award(festival,id,s);
  storeVisit();
  chime(true);
  const finished=completed()===6;
  const handoff=together&&!finished&&first;
  const message=finished?'Everyone is here!':handoff?'Pass to Player '+Family.turn(festival):person.name+' is coming!';
  openDialog('<div class="eyebrow">'+completed()+' / 6 guests invited</div><h2 id="modalTitle">'+message+'</h2>'+
    '<div class="guestPrize"><img src="'+person.src+'" alt="'+person.name+'">'+(id===1?painting():'')+'</div>'+
    stars(s)+'<p><strong>'+person.name+'</strong><br>“'+person.thanks+'”</p>'+
    '<button class="primary" id="returnToMap">'+(finished?'Grand Finale':'Village map')+'</button>'+
    '<div class="secondary"><button id="again">Replay</button><button id="alternate">'+(finished?'Family feast':'Next guest')+'</button></div>','result');
  if(handoff) $('modalTitle').textContent='Pass to '+playerName(Family.turn(festival));
  $('returnToMap').onclick=()=>finished?finale():village();
  $('again').onclick=()=>playStop(id);
  $('alternate').onclick=()=>{
    if(finished) return startFeast();
    for(let i=1;i<=6;i++){
      const next=(id+i)%6;
      if(!festival.stars[next]){village();invitation(next);return;}
    }
  };
  burst(modal.clientWidth/2,modal.clientHeight/2,42,180);
}
function startFeast(){
  screen('Family & friends','Banana Leaf Feast','activity feastActivity');
  const token=epoch;
  cleanup=Feast.play(stage,{
    cast:Family.cast,players:together?[playerName(1),playerName(2)]:null,tone:()=>chime(),win:s=>{
      if(token!==epoch) return;
      festival.feast=Math.max(festival.feast,s);
      storeVisit();chime(true);
      openDialog('<div class="eyebrow">Six happy guests</div><h2 id="modalTitle">One more laddu?</h2>'+
        portraits()+stars(s)+'<p>Everyone got their favourite dish. Ammamma saved the last sweet for Tara.</p>'+
        '<button id="afterFeast" class="primary">'+(completed()===6?'Grand Finale':'Village map')+'</button>'+
        '<div class="secondary"><button id="serveAgain">Serve again</button><button id="feastCard">Family photo</button></div>','result');
      $('afterFeast').onclick=()=>completed()===6?finale():village();
      $('serveAgain').onclick=startFeast;
      $('feastCard').onclick=()=>{
        // Wait for the result dialog to finish closing before the photo takes over.
        modal.addEventListener('close',postcardDialog,{once:true});
        village();
      };
    }
  });
}
function postcardDialog({tourPattern} = {}){
  const art = typeof tourPattern === 'string' ? tourPattern : painting();
  openDialog('<h2 id="modalTitle">Family photo</h2>'+
    '<div class="cardLayout"><div class="photoFrame">'+
    '<img id="photoPreview" hidden alt="Tara, friends and family around the Sankranti muggu">'+
    '<span id="photoWait">Preparing your photo…</span></div>'+
    '<div class="photoTools"><label for="message">Add a greeting (optional)</label>'+
    '<input type="text" id="message" placeholder="From our family to yours" maxlength="32" autocomplete="off">'+
    '<div class="photoActions"><a class="primary" id="savePhoto" aria-disabled="true" download="Sankranti-Family.png">Save PNG</a>'+
    '<button id="retryPhoto" class="primary" hidden>Try again</button></div>'+
    '<div class="photoOptions"><a id="openPhoto" target="_blank" rel="noopener" aria-disabled="true">Open full size</a>'+
    '<button id="sharePhoto" hidden>Share photo</button></div>'+
    '<p id="cardState" role="status" class="small"></p></div></div>','familyCard');

  const input=$('message'),pic=$('photoPreview'),link=$('savePhoto'),status=$('cardState');
  const view=$('openPhoto'),share=$('sharePhoto'),retry=$('retryPhoto'),wait=$('photoWait');
  const fallback=matchMedia('(pointer:coarse)').matches
    ? 'Press and hold the photo to save it.'
    : 'Right-click the photo and choose “Save image as…”.';
  let revision=0,timer,url,renderer,file;
  const current=n=>n===revision && modal.open && input.isConnected;
  function disableDownloads(){
    for(const el of [link,view]){
      el.removeAttribute('href');
      el.setAttribute('aria-disabled','true');
    }
    share.disabled=true;
    file=null;
  }
  function update(){
    const n=++revision;
    clearTimeout(timer);
    disableDownloads();
    retry.hidden=true;
    link.hidden=false;
    wait.hidden=!!url;
    wait.textContent='Preparing your photo…';
    status.textContent=url?'Updating your greeting…':'Preparing a 1920 × 1080 PNG…';
    timer=setTimeout(async()=>{
      try{
        renderer ||= preparePostcard(art,typeof Story!=='undefined' && Story.reunited());
        const render=await renderer;
        if(!current(n)) return;
        const blob=await render(input.value);
        if(!current(n)) return;
        const previous=url;
        url=URL.createObjectURL(blob);
        pic.src=url;
        pic.hidden=false;
        wait.hidden=true;
        for(const el of [link,view]){
          el.href=url;
          el.removeAttribute('aria-disabled');
        }
        if(previous) URL.revokeObjectURL(previous);
        status.textContent='1920 × 1080 · PNG';
        // A native file share is optional. A browser can expose the API and
        // still deny it inside an embedded player, so keep the links usable.
        share.hidden=true;
        try{
          if(navigator.share && navigator.canShare && typeof File!=='undefined'){
            file=new File([blob],link.download,{type:'image/png'});
            share.hidden=!navigator.canShare({files:[file]});
            share.disabled=false;
          }
        }catch{ file=null; }
      }catch{
        if(!current(n)) return;
        renderer=null;
        link.hidden=true;
        retry.hidden=false;
        pic.hidden=true;
        wait.hidden=false;
        wait.textContent='Preview unavailable';
        status.textContent='Could not prepare the photo. Your greeting is still here.';
      }
    },input.value?180:0);
  }
  // These are real links with a prepared file. Do not defer the browser's
  // download or new-tab action past the tap that requested it.
  link.onclick=()=>{
    if(link.hasAttribute('href')) status.textContent='Check Downloads. '+fallback;
  };
  view.onclick=()=>{ if(view.hasAttribute('href')) status.textContent=fallback; };
  share.onclick=async()=>{
    if(!file) return;
    const n=revision;
    try { await navigator.share({files:[file]}); }
    catch(error){ if(current(n)&&error.name!=='AbortError') status.textContent=fallback; }
  };
  retry.onclick=update;
  input.oninput=update;
  input.onkeydown=e=>{if(e.key==='Enter') input.blur();};
  function dispose(){
    if(modal.open && input.isConnected) return; // A queued close from an earlier dialog.
    modal.removeEventListener('close',dispose);
    revision++;
    clearTimeout(timer);
    if(url) URL.revokeObjectURL(url);
    renderer=file=null;
  }
  modal.addEventListener('close',dispose);
  update();
}
// Five bundles before sunrise. The sky itself is the clock.
function woodQuest(root,api){
  const foot=$('villageFoot');
  foot.hidden=false;
  foot.innerHTML='<span id="mapNote">Walk to all five glowing bundles.</span><strong id="bundleCount">0 / 5</strong>';
  let bundles=0,started=0,played=0,timer;
  const decor={fire:0};
  const world=World.open(root,{hour:5.05,start:[430,270],decor,live:true,
    extras:[{key:'thatha',x:196,y:262}],
    onStep(w,dt){
      if(started&&bundles<6) played+=dt;
      if(started) w.setHour(Math.min(6.6,5.05+played*.042),true);
      const pick=w.targets.find(t=>t.wood&&Math.hypot(t.x-w.me.x,(t.y-w.me.y)*1.2)<40);
      if(pick) collect(pick);
    }});
  function collect(t){
    started=1;
    world.remove(t);
    bundles++;
    chime();Sound.pluck(4+bundles,.5);
    world.burst(t.x,t.y,22);
    $('bundleCount').textContent=bundles+' / 5';
    if(bundles<5) return;
    $('mapNote').textContent='Take the wood to the fire pit. Tap Light fire.';
    world.add({x:263,y:236,at:[272,250],quest:true,cls:'ready actionPin',html:'<span>Light fire</span>',label:'Light fire',action(target){
      bundles=6;
      world.remove(target);
      decor.fire=1.25;
      world.burst(263,210,40,['#ffd35e','#ff7a2b','#fff3b0']);
      Sound.ignite();Sound.setAir({fire:1,birds:.6});
      foot.innerHTML='<strong>The Bhogi fire is burning!</strong>';
      timer=setTimeout(()=>api.win(played<=25?3:played<=45?2:1),1500);
    }});
  }
  [[395,250],[700,330],[812,262],[545,408],[470,345]].forEach(([x,y],i)=>
    world.add({x,y,wood:true,quest:true,icon:'assets/logs.svg',cls:'wood',html:'<img src="assets/logs.svg" alt="">',label:'Firewood '+(i+1),action:collect}));
  if(!campaign){Sound.setMood('dawn');}
  Sound.setAir({birds:.8,crickets:.5});
  return ()=>{clearTimeout(timer);world.close();Sound.setAir({});};
}
const hosts=[['thatha',330,232],['amma',590,206],['arjun',842,226],['ammamma',905,552],['meera',600,640],['nanna',398,486]];
const flying='<svg class="skyKite" viewBox="0 0 60 95"><path d="M30 56Q64 69 32 91" stroke="#ffdc44" stroke-width="4" fill="none"/><path d="M30 1L59 26L30 59L1 26Z" fill="#ff1760" stroke="#fff5bb" stroke-width="2"/><path d="M30 1V59L59 26Z" fill="#00cddb"/></svg>';
function village(){
  const turn=together&&completed()<6?playerName(Family.turn(festival))+' · ':'';
  screen(turn+'Sankranti Together','Tara’s Village','village');
  const foot=$('villageFoot'),done=festival.stars,scores=Family.scorecard(festival);
  const score=together?'P1 '+scores[0]+' ★ &nbsp; P2 '+scores[1]+' ★':totalStars()+' / 18 ★';
  foot.innerHTML='<div class="visitScore"><b>'+completed()+' / 6 invited</b> &nbsp; · &nbsp; '+score+'</div>'+
    '<div class="visitActions"><button id="table">'+icon('flower')+'Family feast'+(festival.feast?'  '+'★'.repeat(festival.feast):'')+'</button>'+
    (completed()===6?'<button class="primary" id="celebrate">Grand Finale</button>':'')+
    '<button id="groupPicture">'+icon('star')+'Family photo</button></div>';
  $('table').onclick=startFeast;
  $('groupPicture').onclick=postcardDialog;
  if(completed()===6) $('celebrate').onclick=finale;
  // Each invitation moves the festival clock on, from first light to lamplight.
  const hour=[6.5,8.2,10.5,13.5,16.2,17.7,19][completed()];
  const world=World.open(stage,{hour,start:[done[1]?690:580,390],art:painting(),
    decor:{fire:done[0]?.9:0,steam:!!done[3]},
    targets:hosts.map(([key,x,y],i)=>({key,x,y,size:92,cheer:false,quest:!done[i],cls:'host'+(done[i]?' ready':''),
      html:'<i></i><span>'+stops[i].name+(done[i]?'<small>'+'★'.repeat(done[i])+'</small>':'')+'</span>',
      label:stops[i].name+' with '+Family.cast[i].name,action:()=>invitation(i,world)}))});
  if(done[2]) world.frame.insertAdjacentHTML('beforeend',flying);
  Sound.setMood(Daylight.mood(hour));Sound.setAir({...Daylight.air(hour),fire:done[0]?.25:0,water:.25});
  cleanup=()=>{world.close();Sound.setAir({});Sound.setMood('off');};
}
function finale(){
  screen(typeof Story!=='undefined'&&Story.save.ended&&!together?'Nobody left outside':totalStars()+' / 18 stars','Happy Sankranti!','festivalNight');
  const lineup=['thatha','amma','siri','arjun','tara','meera','balu','nanna','ammamma'];
  if(typeof Story!=='undefined'&&Story.reunited()) lineup.splice(1,0,'raghu');
  stage.innerHTML='<div class="finalControls"><p>Everyone made it home. Tap the sky for fireworks.</p>'+
    '<div class="reunionActions"><button class="primary" id="tableAgain">Family feast</button><button id="photoAgain">Family photo</button></div></div>';
  $('tableAgain').onclick=startFeast;
  $('photoAgain').onclick=postcardDialog;
  Sound.setMood('joy');Sound.setAir({crickets:.4});
  const stop=Celebration.open(stage,{lineup,art:painting()||Muggulu[2].draw()});
  cleanup=()=>{stop();Sound.setMood('off');Sound.setAir({});};
}
$('start').onclick=()=>startVisit(false);
$('together').onclick=pairSetup;
$('colour').onclick=()=>{campaign=null;together=false;festival=saves[0];playStop(1);};
