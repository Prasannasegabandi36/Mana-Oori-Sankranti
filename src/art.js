// Colour a complete family of linked motifs with each handful of powder.
function rangoliGame(root,api) {
  let art, active, fills, picked, panel, choices, parts;
  const names = [
    ['Turquoise','Blue','Yellow','Leaf green','Indigo','Violet','Orange','Rose'],
    ['Yellow','Purple','Leaf green','Cream','Vermilion','Teal','Rose','Orange'],
    ['Blue','Purple','Scarlet','Leaf green','Pink','Rose','Turquoise','Gold']
  ];
  let paintSet,pal;
  // Full-colour thumbnails remain available even before the first stroke.
  function gallery() {
    root.innerHTML = '<div class="rv-gallery"><p>Choose a muggu to colour</p><div>'+
      Muggulu.map((a,i)=>'<button class="designChoice" data-design="'+i+'">'+
        a.draw(a.colors)+'<span>'+a.name+'</span></button>').join('')+'</div></div>';
    root.querySelectorAll('.designChoice').forEach(button=>{
      button.onclick=()=>open(+button.dataset.design);
    });
  }
  function open(i) {
    active=i;
    art=Muggulu[i];
    paintSet=art.colors;
    pal=names[i];
    fills=art.colors.map(()=>null);
    picked=0;
    root.innerHTML='<div class="rv-paint"><div class="artwork" id="painting"></div>'+
      '<div class="artControls"><div class="eyebrow" id="zoneProgress"></div>'+
      '<h3>'+art.name+'</h3><p>Pick a powder and tap the picture. Use eight different colours for three stars.</p>'+
      '<div id="choices"></div><div id="zones" aria-label="Select an area by number"></div>'+
      '<div class="tools"><button id="different">Designs</button><button id="autoZone">Fill next</button></div>'+
      '<div id="artActions" hidden><button id="saveArt" class="round" aria-label="Save coloured muggu" title="Save PNG">'+icon('save')+'</button>'+
      '<button id="offer" class="primary">Place muggu</button></div></div>';
    panel=$('painting');
    choices=$('choices');
    parts=$('zones');
    paintSet.forEach((ink,n)=>{
      const b=document.createElement('button');
      b.style.setProperty('--ink',ink);
      b.setAttribute('aria-label',pal[n]);
      b.title=pal[n];
      b.onclick=()=>{picked=n;updateButtons();};
      choices.append(b);
    });
    fills.forEach((_,n)=>{
      const b=document.createElement('button');
      b.textContent=n+1;
      b.setAttribute('aria-label','Area '+(n+1));
      b.onpointerenter=b.onfocus=()=>highlight(n);
      b.onpointerleave=b.onblur=()=>highlight(-1);
      b.onclick=()=>paint(n);
      parts.append(b);
    });
    panel.onclick=e=>{
      const zone=e.target.closest('[data-zone]');
      if(zone) paint(+zone.dataset.zone);
      else notify('Tap a coloured area or pick its number.');
    };
    $('autoZone').onclick=()=>paint(fills.indexOf(null));
    $('different').onclick=gallery;
    $('saveArt').onclick=()=>{
      const image=new Image();
      image.onload=()=>{
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=1600;
        const c=canvas.getContext('2d');
        c.fillStyle='#231137';
        c.fillRect(0,0,1600,1600);
        c.drawImage(image,40,40,1520,1520);
        canvas.toBlob(blob=>{
          if(root.contains(panel) && blob) openExport(URL.createObjectURL(blob),'Rangoli Art');
          else if(!blob) notify('Please try saving once more.');
        });
      };
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
        art.draw(fills).replace('<svg ','<svg width="1520" height="1520" '));
    };
    $('offer').onclick=()=>{
      const unique=new Set(fills).size;
      api.place(active,fills.slice());
      api.win(unique>=8?3:unique>=6?2:1);
    };
    redraw();
  }
  function highlight(n) {
    panel.querySelectorAll('[data-zone]').forEach(g=>g.classList.toggle('radiant',Number(g.dataset.zone)===n));
  }
  function paint(n) {
    if(n<0 || n>=fills.length) return;
    fills[n]=paintSet[picked];
    const next=paintSet.findIndex(c=>!fills.includes(c));
    picked=next===-1?(picked+1)%paintSet.length:next;
    api.tone();
    redraw();
    const r=panel.getBoundingClientRect();
    burst(r.x+r.width/2,r.y+r.height/2,10,r.width*.35);
  }
  function updateButtons() {
    [...choices.children].forEach((b,n)=>{
      b.setAttribute('aria-pressed',n===picked);
      b.textContent=fills.includes(paintSet[n])?'✓':'';
    });
  }
  function redraw() {
    const filled=fills.filter(Boolean).length;
    panel.innerHTML=art.draw(fills.map((c,n)=>c||['#654276','#3a4775','#92618b','#585282'][n%4]));
    // Decorative flour strokes should not block the painted areas beneath.
    panel.querySelectorAll('path,circle,ellipse,rect,polygon').forEach(el=>{
      if(!el.closest('[data-zone]')) el.style.pointerEvents='none';
    });
    [...parts.children].forEach((b,n)=>{
      b.style.borderColor=fills[n]||'#ffda8780';
      b.style.background=fills[n]?fills[n]+'55':'#170f2e';
      b.textContent=fills[n]?'✓':n+1;
    });
    $('zoneProgress').textContent=filled+' / '+fills.length+' filled';
    $('artActions').hidden=filled<fills.length;
    $('autoZone').hidden=filled===fills.length;
    updateButtons();
  }
  gallery();
  return ()=>{};
}
