// Retain points rather than pixels so undo works at any display density.
function setupStudio(icon, notify, displayArt, openExport) {
  const canvas=document.querySelector('#sheet');
  const ctx=canvas.getContext('2d');
  const palette=['#ff3972','#ff872c','#ffdf5b','#8cf76a','#31e8eb','#b08dff','#fff4cc'];
  const labels=['Rose','Tangerine','Turmeric','Leaf','Sky','Lilac','Rice flour'];
  const history=[];
  let colour=0, folds=8, pointer=null;
  function point(e) {
    const bounds=canvas.getBoundingClientRect();
    return [(e.clientX-bounds.left)*1440/bounds.width-720,
      (e.clientY-bounds.top)*1440/bounds.height-720];
  }
  function segment(stroke,a,b) {
    ctx.save();
    ctx.translate(720,720);
    ctx.lineCap='round';
    ctx.strokeStyle=palette[stroke.colour];
    ctx.lineWidth=12;
    ctx.beginPath();
    for(let i=0;i<stroke.folds;i++) {
      ctx.rotate(Math.PI*2/stroke.folds);
      ctx.moveTo(...a);
      ctx.lineTo(...b);
    }
    ctx.stroke();
    ctx.restore();
  }
  function redraw() {
    ctx.fillStyle='#201135';
    ctx.fillRect(0,0,1440,1440);
    ctx.save();
    ctx.translate(720,720);
    for(let i=0;i<48;i++){
      ctx.rotate(Math.PI/24);
      ctx.fillStyle='#ffcb7a';
      ctx.beginPath();
      ctx.arc(0,-681,i%3?4:9,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
    for (const s of history) {
      s.points.forEach((p,i)=>segment(s,s.points[i-1]||p,p));
    }
    controls();
  }
  function controls() {
    for (const id of ['back','clear','save','place']) document.getElementById(id).disabled=!history.length;
  }
  palette.forEach((ink,i)=>{
    const button=document.createElement('button');
    button.style.setProperty('--ink',ink);
    button.setAttribute('aria-label',labels[i]);
    button.setAttribute('aria-pressed',i===0);
    button.onclick=()=>{
      colour=i;
      document.querySelectorAll('#palette button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    };
    document.querySelector('#palette').append(button);
  });
  canvas.onpointerdown=e=>{
    if(pointer!==null || e.button!==0) return;
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    const p=point(e);
    const s={points:[p],colour,folds};
    history.push(s);
    segment(s,p,p);
    controls();
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==pointer || !history.length) return;
    const s=history.at(-1), p=point(e);
    segment(s,s.points.at(-1),p);
    s.points.push(p);
  };
  canvas.onlostpointercapture=()=>pointer=null;
  document.getElementById('back').onclick=()=>{history.pop();redraw();};
  document.getElementById('clear').onclick=()=>{
    if(confirm('Clear this drawing? Save it first if you want a copy.')) {
      history.length=0;
      redraw();
    }
  };
  document.getElementById('fold').onclick=e=>{
    folds=folds===8?12:folds===12?4:folds+2;
    e.currentTarget.innerHTML=icon('flower')+folds+'×';
    notify(folds+' copies per stroke');
  };
  // Export is independent of browser zoom. The courtyard version is transparent.
  document.getElementById('place').onclick=()=>{
    const small=document.createElement('canvas');
    small.width=small.height=720;
    const c=small.getContext('2d');
    c.scale(.5,.5);
    c.beginPath(); c.arc(720,720,720,0,Math.PI*2); c.clip();
    for(const s of history){
      c.save();
      c.translate(720,720);
      c.strokeStyle=palette[s.colour];
      c.lineCap=c.lineJoin='round';
      c.lineWidth=15;
      for(let i=0;i<s.folds;i++){
        c.rotate(Math.PI*2/s.folds);
        c.beginPath();
        c.moveTo(...s.points[0]);
        for(const p of s.points) c.lineTo(...p);
        c.stroke();
      }
      c.restore();
    }
    displayArt(small.toDataURL());
  };
  document.getElementById('save').onclick=()=>{
    const out=document.createElement('canvas');
    out.width=out.height=1440;
    const c=out.getContext('2d');
    c.fillStyle='#100923'; c.fillRect(0,0,1440,1440);
    c.beginPath(); c.arc(720,720,720,0,Math.PI*2); c.clip();
    c.drawImage(canvas,0,0);
    out.toBlob(blob=>{
      if(blob) openExport(URL.createObjectURL(blob));
      else notify('Please try saving once more.');
    },'image/png');
  };
  redraw();
}
