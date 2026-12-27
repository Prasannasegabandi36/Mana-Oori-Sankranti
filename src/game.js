'use strict';
const $ = id => document.getElementById(id);
const icons = {
  home:'M3 10L12 3L21 10V21H15V14H9V21H3Z',
  mute:'M3 9H7L12 5V19L7 15H3Z M16 10L21 15M16 15L21 10',
  sound:'M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M19 5Q25 12 19 19',
  full:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',
  shrink:'M9 4V9H4M15 4V9H20M20 15H15V20M4 15H9V20',
  pattern:'M7 2 12 7 7 12 2 7ZM17 2 22 7 17 12 12 7ZM7 12 12 17 7 22 2 17ZM17 12 22 17 17 22 12 17Z',
  book:'M2 5Q7 3 12 6Q17 3 22 5V20Q17 18 12 21Q7 18 2 20ZM12 6V21',
  help:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9A3 3 0 1 1 13 12Q12 12.5 12 14M12 17V17.4',
  pen:'M5 15L17 3Q18 2 19 3L21 5Q22 6 21 7L9 19L3 21ZM15 5L19 9M5 15L9 19',
  close:'M6 6L18 18M6 18L18 6',
  undo:'M9 5L3 11L9 17M3 11H14Q21 11 21 19',
  reset:'M3 10A9 9 0 1 1 5 18M3 4V10H9',
  bulb:'M8 16C8 13 5 13 5 9A7 7 0 1 1 19 9C19 13 16 13 16 16ZM9 19H15M11 22H13',
  flower:'M12 21Q0 21 2 9Q12 11 12 21Q12 11 22 9Q24 21 12 21ZM6 10Q7 6 12 2Q17 6 18 10',
  save:'M3 15V20H21V15M12 3V15M7 10L12 15L17 10',
  star:'M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z',
  lock:'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17'
};
const icon = key => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>';
function setIcon(id,key,label) {
  $(id).innerHTML=icon(key);
  $(id).setAttribute('aria-label',label);
  $(id).title=label;
}
document.querySelectorAll('[data-icon]').forEach(b=>{
  b.innerHTML=icon(b.dataset.icon)+b.textContent;
  if(b.ariaLabel) b.title=b.ariaLabel;
});
let noticeTimer;
function notify(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent=message;
  $('notice').hidden=false;
  noticeTimer=setTimeout(()=>$('notice').hidden=true,1800);
}
setupStudio(icon,notify,displayArt,openExport);
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
for(let i=0;!reduced && i<55;i++){
  const b=document.createElement('b');
  b.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*96+'%;width:'+ (1+Math.random()*3)+'px;aspect-ratio:1;animation-delay:-'+Math.random()*10+'s';
  $('fireflies').append(b);
}
function burst(x,y,n=18,range=85) {
  if(reduced) return;
  for(let i=0;i<n;i++) {
    const s=document.createElement('b');
    s.className='spark';
    const t=Math.random()*Math.PI*2, d=range*(.3+.7*Math.random());
    s.style.cssText='top:'+y+'px;left:'+x+'px;width:5px;height:5px;background:'+['#ffe885','#ff6397','#50fafa','#fff8cd'][i%4];
    (modal.open?modal:document.body).append(s);
    s.animate([{transform:'translate(0,0)',opacity:1},
      {transform:'translate('+Math.cos(t)*d+'px,'+Math.sin(t)*d+'px) scale(.2)',opacity:0}],
      {duration:500+Math.random()*650,easing:'ease-out'}).onfinish=()=>s.remove();
  }
}

// Local preferences are optional. The game still works when storage is denied.
const {levels,count,score}=Puzzles;
const storageKey='rangoli-verse-v1';
const data={best:levels.map(()=>0),runs:{},sound:true};
try {
  const saved=JSON.parse(localStorage.getItem(storageKey));
  if(Array.isArray(saved?.best) && saved.best.length===levels.length){
    data.best=saved.best.map(s=>[1,2,3].includes(s)?s:0);
    data.sound=saved.sound!==false;
    for(const l of levels){
      const run=saved.runs?.[l.id];
      if(Array.isArray(run?.actions) && run.actions.every(i=>Number.isInteger(i)&&l.moves[i])
        && Number.isInteger(run.hints) && run.hints>=0) data.runs[l.id]=run;
    }
  }
} catch { /* ephemeral session */ }
function saveData() {
  try {localStorage.setItem(storageKey, JSON.stringify(data));}
  catch {notify('Progress is available in this tab only.');}
}
const music=$('music');
music.volume=.32;
let audio;
function soundButton(){
  setIcon('sound',data.sound?'sound':'mute',data.sound?'Mute sound':'Turn sound on');
}
function startAudio(){
  if(!data.sound || document.hidden) return;
  if(music.paused && Sound.mood==='off') music.play().catch(()=>{});
  if(!audio && window.AudioContext) audio=new AudioContext();
  if(audio?.state==='suspended') audio.resume().catch(()=>{});
  Sound.attach(audio);
}
// Every success anywhere in the game is a plucked note from the same raga.
let chimeStep=0;
function chime(high=false) {
  if(!audio||!data.sound) return;
  if(high) {Sound.chord([5,7,8,10]);chimeStep=0;}
  else Sound.pluck(5+[0,2,3,1,4,5][chimeStep++%6],.45);
}
document.addEventListener('click',e=>{if(!e.target.closest('#sound')) startAudio();},true);
$('sound').onclick=()=>{
  data.sound=!data.sound;
  if(data.sound) startAudio(); else {music.pause();audio?.suspend();}
  soundButton();
  saveData();
};
soundButton();
document.onvisibilitychange=()=>{if(document.hidden) {music.pause();audio?.suspend();} else if(audio) startAudio();};
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{notify('Full screen unavailable in this window.');}
};
document.onfullscreenchange=()=>document.fullscreenElement ?
  setIcon('full','shrink','Exit full screen'):setIcon('full','full','Full screen');

let level,run,state,winning=false,guide=-1,finishTimer;
const modal=$('modal'), board=$('board');
function openExport(url,source='Free Draw'){
  openDialog('<div class="eyebrow">'+source+'</div><h2 id="modalTitle">Your muggu</h2>'+
    '<img id="exportImage" alt="Your finished rangoli">'+
    '<p class="small">Download the PNG or press and hold the image to save it.</p>'+
    '<a class="primary" id="download" download="My-Muggu.png">Download PNG</a>');
  $('exportImage').src=url;
  $('download').href=url;
  modal.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
}
const courtyard = document.querySelector('.hero-art');
const originalLabel = courtyard.getAttribute('aria-label');
const floorDesign = courtyard.querySelector('.floor-muggu');
const floorImage = floorDesign.querySelector('img');
const artSwitch = $('original');
let courtyardStorage;
try { courtyardStorage = window.localStorage; } catch { /* allow play without a save */ }
const titleArt = TitleArt.load(courtyardStorage);

function showCourtyard(personal) {
  titleArt.personal = Boolean(titleArt.url && personal);
  const mine = titleArt.personal;
  courtyard.classList.toggle('personal',mine);
  courtyard.setAttribute('aria-label',mine
    ? 'Your rangoli in the centre of a pink lotus and turquoise peacock-feather border, on the ground between family and friends.'
    : originalLabel);
  floorDesign.hidden = !mine;
  artSwitch.hidden = !titleArt.url;
  artSwitch.innerHTML = icon('flower') + (mine ? 'Festival rangoli' : 'My rangoli');
  if (mine && floorImage.getAttribute('src') !== titleArt.url) floorImage.src = titleArt.url;
}
// Quick Play exports a rectangular pattern inside its square canvas.
// Keep its corners inside the inner circle of the powdered lotus.
floorImage.onload = () => floorDesign.classList.toggle('wide-design',floorImage.naturalWidth === 960);
floorImage.onerror = () => {
  titleArt.url = '';
  showCourtyard(false);
  notify('The saved drawing could not be opened.');
};
function displayArt(url) {
  titleArt.url = url;
  showCourtyard(true);
  show('titlePage');
  try { TitleArt.place(courtyardStorage,url); }
  catch { notify('The artwork is available in this tab only.'); }
}
artSwitch.onclick = () => {
  showCourtyard(!titleArt.personal);
  try { TitleArt.select(courtyardStorage,titleArt.personal); }
  catch { notify('The view will only change in this tab.'); }
};
showCourtyard(titleArt.personal);

function show(page) {
  if (!$('adventure').hidden) leaveAdventure();
  clearTimeout(finishTimer);
  winning=false;
  modal.close();
  for(const id of ['titlePage','playPage','studioPage','adventure']) $(id).hidden=id!==page;
  document.body.classList.toggle('playing',page!=='titlePage');
  $('home').hidden=page==='titlePage';
  $('home').onclick=()=>show('titlePage');
  setIcon('home','home','Home');
  setIcon('help','help','How to play');
  $('help').onclick=instructions;
  $('help').hidden=page!=='playPage';
  if(page==='titlePage' && typeof Story!=='undefined') Story.label();
  if(page!=='adventure') {Sound.setMood('off');Sound.setAir({});}
  fit();
}
function fit(){
  const playing=!$('playPage').hidden;
  const page=playing?$('playPage'):$('studioPage');
  if(page.hidden) return;
  const surface=playing?board:$('sheet');
  if(matchMedia('(max-height:540px) and (orientation:landscape)').matches){
    surface.style.width='';
    return;
  }
  const css=getComputedStyle(page);
  const available=page.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom)
    -page.firstElementChild.offsetHeight-page.lastElementChild.offsetHeight-2*parseFloat(css.rowGap);
  surface.style.width=Math.floor(Math.min(available,innerWidth*.94,780))+'px';
}
window.addEventListener('resize',fit);
document.fonts.ready.then(fit);
function openDialog(content,kind=''){
  modal.className=kind;
  $('contents').innerHTML=content;
  $('close').hidden=kind==='result';
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
}
$('close').onclick=()=>modal.close();
modal.oncancel=e=>{if(modal.className==='result') e.preventDefault();};
modal.onclick=e=>{
  // An action inside the dialog can replace its contents before this click bubbles.
  if(e.target!==modal) return;
  const r=modal.getBoundingClientRect();
  if(modal.className!=='result' && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) modal.close();
};
function instructions(){
  openDialog('<div class="eyebrow">Mana Oori Sankranti</div><h2 id="modalTitle">How to Play</h2>'+
    '<p>For Sankranti, families decorate their doorsteps with colourful patterns called <strong>muggulu</strong> in Telugu. Bring nine of them to life.</p>'+
    '<div class="guide-list">'+
    '<div>'+icon('pen')+'<span><strong>Light every petal.</strong> Tap one or drag along it. You can also use Tab and Enter.</span></div>'+
    '<div>'+icon('flower')+'<span><strong>Watch the echo.</strong> Each stroke changes several petals. A lit petal turns off if hit again. Check the rule below the board.</span></div>'+
    '<div>'+icon('star')+'<span><strong>Earn three stars</strong> by matching the target without hints. Undo is free. A hint marks the best next stroke.</span></div></div>'+
    '<button id="gotIt" class="primary">Got it</button>');
  $('gotIt').onclick=()=>modal.close();
}
function stars(num){
  return '<div class="stars" aria-label="'+num+' of 3 stars">'+'★'.repeat(num)+'<span>'+'★'.repeat(3-num)+'</span></div>';
}
function book(){
  let html='<div class="eyebrow">'+data.best.reduce((a,b)=>a+b,0)+' / 27 stars</div><h2 id="modalTitle">Pattern Book</h2>';
  levels.forEach((l,i)=>{
    const unlocked=i===0 || data.best[i-1]>0;
    if(i%3===0) html+='<h3>'+l.day+'</h3><div class="cards">';
    html+='<button data-level="'+i+'" '+(unlocked?'':'disabled')+'>'+
      (unlocked?Petals.draw(l,l.goal):icon('lock'))+l.name+stars(data.best[i])+'</button>';
    if(i%3===2) html+='</div>';
  });
  openDialog(html,'book');
  modal.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>play(+b.dataset.level));
}
$('help').onclick=instructions;
$('openBook').onclick=book;

$('home').onclick=()=>show('titlePage');
$('draw').onclick=()=>show('studioPage');

function play(id,fresh=false){
  level=levels[id];
  run=(!fresh && data.runs[id]) || {actions:[],hints:0};
  state=run.actions.reduce((s,i)=>s^level.moves[i],level.start);
  guide=-1;
  $('chapter').textContent=level.day+' · '+(id+1)+' / 9';
  $('name').textContent=level.name;
  $('rule').textContent=level.rule;
  $('par').innerHTML='Target <b>'+level.par+'</b>';
  show('playPage');
  render();
}
function petal(i){return board.querySelector('[data-petal="'+i+'"]');}
function render(changed=0) {
  board.innerHTML=Petals.draw(level,state,true);
  $('lit').innerHTML='<b>'+count(state)+'/'+level.size+'</b> lit';
  $('moves').innerHTML='Moves <b>'+run.actions.length+'</b>';
  $('undo').disabled=winning||!run.actions.length;
  $('restart').disabled=winning||(!run.actions.length&&!run.hints);
  $('hint').disabled=winning||guide!==-1;
  $('feedback').textContent=winning?'Every petal is glowing!':guide>=0?'Follow the glowing line.':
    level.id===0&&!run.actions.length?'Tap a petal or drag along it to begin.':
    'Light every petal. Lit petals switch off when hit again.';
  for(let i=0;i<level.size;i++){
    if(changed & (1<<i)) petal(i).classList.add('changed');
    if(i===guide) petal(i).classList.add('guided');
  }
  fit();
}
function persist(){
  if(winning) delete data.runs[level.id];
  else data.runs[level.id]=run;
  saveData();
}
function stroke(i,keyboard=false) {
  if(winning || !level.moves[i]) return;
  const mask=level.moves[i];
  state^=mask;
  run.actions.push(i);
  guide=-1;
  winning=state===level.goal;
  if(winning) data.best[level.id]=Math.max(data.best[level.id],score(level,run.actions.length,run.hints));
  persist();
  render(mask);
  if(keyboard) petal(i).focus({preventScroll:true});
  chime(winning);
  for(let j=0;j<level.size;j++){
    if((state & mask) & (1<<j)){
      const r=petal(j).getBoundingClientRect();
      burst(r.x+r.width/2,r.y+r.height/2);
    }
  }
  if(winning) finishTimer=setTimeout(finish,800);
}
let contact=null;
function targetOf(el){return el?.closest('[data-petal]');}
function preview(i) {
  board.querySelectorAll('[data-petal]').forEach(g=>{
    g.classList.toggle('preview',!!(level.moves[i] & (1<<g.dataset.petal)));
  });
}
board.onpointerdown=e=>{
  if(e.button!==0 || !e.isPrimary || winning) return;
  const hit=targetOf(e.target);
  if(!hit) return;
  startAudio();
  contact={id:e.pointerId,i:+hit.dataset.petal};
  board.setPointerCapture(e.pointerId);
  preview(contact.i);
};
board.onpointermove=e=>{
  if(contact||winning) return;
  preview(targetOf(e.target)?.dataset.petal);
};
board.onpointerleave=()=>{if(!contact) preview();};
board.onlostpointercapture=()=>{contact=null;preview();};
board.onpointerup=e=>{
  if(!contact || contact.id!==e.pointerId) return;
  const i=contact.i;
  contact=null;
  const hit=targetOf(document.elementFromPoint(e.clientX,e.clientY));
  if(hit && +hit.dataset.petal===i) stroke(i);
  else preview();
};
board.onkeydown=e=>{
  const hit=targetOf(e.target);
  if(!hit) return;
  const i=+hit.dataset.petal;
  if(e.key==='Enter'||e.key===' '){
    e.preventDefault();
    if(!e.repeat){startAudio();stroke(i,true);}
  }else if(e.key.startsWith('Arrow')){
    e.preventDefault();
    const diff=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
    petal((i+diff+level.size)%level.size).focus();
  }
};
board.onclick=e=>{if(e.detail===0 && targetOf(e.target)) stroke(+targetOf(e.target).dataset.petal,true);};
$('undo').onclick=()=>{
  if(!run.actions.length||winning) return;
  state^=level.moves[run.actions.pop()];
  guide=-1;
  render(); persist();
};
$('restart').onclick=()=>{play(level.id,true);persist();};
$('hint').onclick=()=>{
  guide=level.hint(state);
  run.hints++;
  render(); persist();
  petal(guide).focus({preventScroll:true});
};
// A solved puzzle becomes a decoration for the title courtyard.
function placePattern(){
  const svg=Petals.draw(level,level.goal).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" ');
  placeCourtyardSvg(svg);
}
// Only game-generated vectors are rendered, and only PNG data is stored.
function placeCourtyardSvg(svg){
  const image = new Image();
  const current = $('contents').firstElementChild;
  const failed = () => notify('Could not place this design. Try again.');
  image.onload = () => {
    if (!modal.open || !current.isConnected) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 960;
      canvas.getContext('2d').drawImage(image,0,0,960,960);
      displayArt(canvas.toDataURL());
    } catch { failed(); }
  };
  image.onerror = failed;
  image.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
function finish(){
  const last=level.id===levels.length-1;
  const earned=score(level,run.actions.length,run.hints);
  openDialog('<div class="eyebrow">'+(last?'All nine complete':level.day+' · '+(level.id+1)+' / 9')+'</div>'+
    '<h2 id="modalTitle">'+(last?'Happy Sankranti!':level.name)+'</h2>'+
    '<div class="medal">'+(last?'<img src="assets/bloom.svg" alt="Festival bloom">':Petals.draw(level,level.goal))+'</div>'+
    stars(earned)+'<p class="small">'+run.actions.length+' moves · Target '+level.par+' · '+run.hints+' hints</p>'+
    '<p>'+level.story+'</p>'+
    '<button class="primary" id="next">'+(last?'Pattern Book':'Next Pattern')+'</button>'+
    '<div class="secondary"><button id="replay">Replay</button><button id="placeSeal">Place in courtyard</button><button id="leave">Home</button></div>','result');
  $('next').onclick=()=>last?showBookFromHome():play(level.id+1);
  $('replay').onclick=()=>play(level.id,true);
  $('placeSeal').onclick=placePattern;
  $('leave').onclick=()=>show('titlePage');
  if(last) {
    for(let i=0;i<12;i++) setTimeout(()=>{
      if(modal.open && modal.className==='result') burst(Math.random()*modal.clientWidth,Math.random()*modal.clientHeight,36,135);
    },i*240);
  }
}
function showBookFromHome(){show('titlePage');book();}
show('titlePage');
