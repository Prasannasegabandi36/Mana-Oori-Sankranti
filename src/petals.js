// The same vector artwork powers the playable board, the book and the victory seal.
const Petals = (() => {
  const inks = ['#ff3877','#20e1dd','#ffb128','#b98aff','#98ea4f','#f36829'];
  const dark = ['#a70958','#075490','#e84710','#602190','#087662','#be1740'];
  function repeat(n, part, offset=0) {
    return Array.from({length:n}, (_,i) =>
      '<g transform="rotate('+(i*360/n+offset)+')">'+part+'</g>').join('');
  }
  const center = '<circle r="61" fill="#321242" stroke="#f7b353" stroke-width="3"/>'+
    repeat(10,'<path d="M0 -7Q-23 -34 0 -53Q23 -34 0 -7" fill="#e82364" stroke="#ffec98" stroke-width="2.4"/><circle cy="-36" r="4" fill="#ffdb50"/>')+
    '<circle r="21" fill="#ffad27" stroke="#fff3b5" stroke-width="4"/><circle r="10" fill="#fffada"/>';
  function draw(level, state, active=false) {
    const {n,rings,id}=level;
    let svg = '<svg viewBox="-320 -320 640 640" '+
      (active?'role="group" aria-label="Rangoli petals"':'aria-hidden="true"')+'>'+
      '<circle r="318" fill="#251135" stroke="#d59a65" stroke-width="3"/>'+
      '<circle r="308" stroke="#ffdb7d" stroke-width="2" stroke-dasharray="2 6" fill="none"/>'+
      '<circle r="298" stroke="#b87d6b" stroke-width="1.6" fill="#1a1134"/>'+
      repeat(n*4,'<path d="M0 -296L4 -289L0 -282L-4 -289Z" fill="#ffbc54"/><circle cy="-275" r="2" fill="#f7a444"/>')+
      repeat(n,'<path d="M0 -263Q-15 -252 0 -228Q15 -252 0 -263Z" fill="#12bcb3" stroke="#ffd47b" stroke-width="2"/><circle cy="-247" r="4" fill="#fff3b5"/><circle cy="-216" r="4" fill="#f5aa44"/>',180/n);
    for(let ring=0;ring<rings;ring++) {
      const start=rings===1?64:ring===0?61:166;
      const height=rings===1?210:ring===0?102:109;
      const width=(rings===1?94:ring===0?53:96)*8/n;
      const k=id%3;
      const path='M0 0 C'+(-width*.7)+' '+(-height*.24)+' '+(-width*(k===1?.48:.9))+' '+(-height*.58)+' 0 '+(-height)+' C'+(width*(k===1?.48:.9))+' '+(-height*.58)+' '+(width*.7)+' '+(-height*.24)+' 0 0Z';
      for(let j=0;j<n;j++) {
        const i=ring*n+j, on=!!(state & (1<<i));
        const c=(id+ring*2+j%2)%inks.length;
        const turn=j*360/n;
        const attrs=active?' role="button" tabindex="0" aria-label="'+
          (rings===1?'Petal':ring===0?'Inner':'Outer')+' '+(j+1)+'" aria-pressed="'+on+'" data-petal="'+i+'"':'';
        svg+='<g transform="rotate('+turn+') translate(0 -'+start+')"'+attrs+'>'+
          '<path d="'+path+'" fill="#392047" stroke="#c394b0" stroke-dasharray="7 7" stroke-width="2.6"/>';
        if(on) svg+='<g class="paint">'+
          '<path d="'+path+'" fill="'+dark[c]+'" stroke="#fff1af" stroke-width="4"/>'+
          '<path d="'+path+'" transform="translate(0 -'+height*.07+')scale(.8 .86)" fill="'+inks[c]+'" stroke="#ffdf94" stroke-width="2"/>'+
          '<path d="'+path+'" transform="translate(0 -'+height*.18+')scale(.55 .62)" fill="'+dark[(c+2)%6]+'" stroke="#fff0bc" stroke-width="4"/>'+
          '<path d="'+path+'" transform="translate(0 -'+height*.3+')scale(.32 .36)" fill="#ffbb2e" stroke="#fff5c7" stroke-width="5"/>'+
          '<circle cy="-'+height*.47+'" r="6" fill="#fff8bd"/>'+
          [-1,1].map(s=>'<circle cx="'+s*width*.4+'" cy="-'+height*.44+'" r="3.5" fill="#fff7d1"/>').join('')+
          '</g>';
        else svg+='<path d="M0 -14V-'+(height-14)+'" stroke="#e5b1c9" stroke-dasharray="2 9" stroke-linecap="round" stroke-width="3"/>';
        if(active) svg+='<path class="rim" d="'+path+'" fill="#ffe89225" stroke="#fff584" stroke-width="7"/>'+
          '<path class="guide" d="M0 -18V-'+(height-19)+'" stroke="#fffac2" stroke-width="5" stroke-dasharray="7 7"/>'+
          [7,height-7].map(y=>'<circle cy="-'+y+'" r="7.5" fill="'+(on?'#ffc252':'#fff3ca')+'" stroke="#5a224d" stroke-width="2.7"/>').join('')+
          '<path d="M0 -9V-'+(height-8)+'" stroke="transparent" stroke-width="35"/>';
        svg+='</g>';
      }
    }
    return svg+center+'</svg>';
  }
  return {draw};
})();
