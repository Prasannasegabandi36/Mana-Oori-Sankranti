// Turns the flat SVG family into soft canvas puppets. Each figure is drawn in
// thin slices so it can breathe, lean, hop and nod without separate limbs.
const Puppet = (() => {
  const cast = {
    tara:     {src:'assets/tara.svg',             name:'Tara',     voice:1.75, right:72},
    thatha:   {src:'assets/people/thatha.svg',    name:'Thatha',   voice:.72, role:'Grandfather'},
    amma:     {src:'assets/people/amma.svg',      name:'Amma',     voice:1.32, role:'Mother'},
    arjun:    {src:'assets/people/arjun.svg',     name:'Arjun',    voice:1.6, role:'Best friend'},
    ammamma:  {src:'assets/people/ammamma.svg',   name:'Ammamma',  voice:1.12, role:'Grandmother', glasses:true},
    meera:    {src:'assets/people/meera.svg',     name:'Meera',    voice:1.68, role:'Best friend'},
    nanna:    {src:'assets/people/nanna.svg',     name:'Nanna',    voice:.82, role:'Father'},
    raghu:    {src:'assets/people/raghu.svg',     name:'Raghu Thatha', voice:.66, role:'The ferryman', skin:'#d0905c'},
    haridasu: {src:'assets/story/haridasu.svg',   name:'Haridasu', voice:.95, role:'Festival singer', box:[0,-14,110,174]},
    ox:       {src:'assets/story/gangireddu.svg', name:'Gangireddu', voice:.4, role:'Festival bull', box:[-6,-30,194,184], tall:1.12, eyes:[[31,48],[58,45]], skin:'#fbf5e6'},
    siri:     {src:'assets/people/siri.svg',     name:'Siri',     voice:1.83, role:'Friend'},
    balu:     {src:'assets/people/balu.svg',     name:'Balu',     voice:1.54, role:'Friend'}
  };
  const detail = 340, tau = Math.PI*2;
  const order = Object.keys(cast);
  const ready = Promise.all(order.map(key => new Promise(done => {
    const c = cast[key], image = new Image();
    c.box ||= [0,0,110,160];
    image.onload = () => {
      const h = Math.round(detail*c.box[3]/160), w = Math.round(h*c.box[2]/c.box[3]);
      const art = document.createElement('canvas');
      art.width = w; art.height = h;
      art.getContext('2d').drawImage(image, 0, 0, w, h);
      c.art = art;
      done();
    };
    image.onerror = done;
    image.src = c.src;
  })));

  // Multiply the artwork by the scene's light. A few recent tints are cached.
  const tints = new Map();
  const shade = (hex, light) => !light ? hex : 'rgb('+[1,3,5].map((i,j) =>
    Math.round(parseInt(hex.slice(i,i+2),16)*Math.min(255,light[j]*.72+72)/255))+')';
  // The family shares an SVG face layout. In a three-quarter view the near
  // cheek broadens, the far cheek narrows and the shoulders turn under the
  // chin. Cache the rightward pose once and mirror it for the leftward pose.
  function profile(person) {
    if (person.side) return person.side;
    const source = person.art, side = document.createElement('canvas');
    side.width = source.width; side.height = source.height;
    const g = side.getContext('2d'), u = side.width / 110;
    const chin = Math.round((75-person.box[1])*u);
    const shoulder = Math.round((92-person.box[1])*u);
    const spans = [[0,0],[16,19],[37,53],[55,73],[73,85],[90,95],[110,105]];
    function band(y, height, blend) {
      // Blend at the neckline to keep collars, braids and held objects joined.
      let from = 0, to = Math.round(8*u*blend);
      for (const [x, sideX] of spans) {
        const end = Math.round(x*u);
        const projected = Math.round((sideX*(1-blend)+(8+x*94/110)*blend)*u);
        if (end>from) g.drawImage(source,from,y,end-from,height,to,y,projected-to,height);
        from = end; to = projected;
      }
    }
    band(0,chin,0);
    for (let y=chin; y<shoulder; y++) band(y,1,(y-chin)/(shoulder-chin));
    band(shoulder,source.height-shoulder,1);
    person.side = side;
    return side;
  }
  function lit(key, light, turned) {
    const art = turned ? profile(cast[key]) : cast[key].art;
    if (!light) return art;
    const q = light.map(v => Math.min(255, Math.round((v*.72+72)/12)*12));
    if (Math.min(...q) >= 252) return art;
    const id = key+(turned ? ':side:' : ':front:')+q;
    if (tints.has(id)) return tints.get(id);
    if (tints.size > 90) tints.clear();
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = art.width; c.height = art.height;
    x.drawImage(art,0,0); x.globalCompositeOperation = 'multiply';
    x.fillStyle = 'rgb('+q+')'; x.fillRect(0,0,c.width,c.height);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(art,0,0);
    tints.set(id,c);
    return c;
  }

  // x, y is the point between the feet. height is the figure's height in pixels.
  function draw(ctx, key, x, y, height, now = 0, pose = {}) {
    const c = cast[key];
    if (!c?.art) return;
    const turned = !!pose.face && key !== 'ox';
    const art = lit(key, pose.light, turned);
    const seed = order.indexOf(key)*1.73;
    const calm = pose.still ? 0 : 1;
    const size = height*(c.tall || 1)*c.box[3]/160*(key === 'ox' ? .82 : 1);
    const width = size*c.box[2]/c.box[3];
    const breathe = calm*Math.sin(now*2.1+seed)*.011;
    let lean = calm*Math.sin(now*.9+seed*2)*.018 + (pose.lean || 0), hop = 0, nod = 0, squash = breathe;
    if (pose.walking) {
      const stride = now*11;
      hop = Math.abs(Math.sin(stride))*height*.055;
      lean += Math.sin(stride)*.06;
      squash += Math.cos(stride*2)*.018;
    }
    if (pose.talking) { nod = Math.sin(now*12+seed)*height*.007; lean += Math.sin(now*4+seed)*.018; }
    if (pose.cheer) { hop += Math.max(0,Math.sin(now*5.2+seed))*height*.13; lean += Math.sin(now*5.2+seed)*.05; }
    if (pose.bow) lean += pose.bow*.42;
    if (turned) lean += pose.talking ? .069 : .035;
    ctx.save();
    ctx.translate(x, y);
    if (pose.shadow !== false) {
      ctx.fillStyle = 'rgba(38,14,30,'+(.34-Math.min(.18,hop/height))+')';
      ctx.beginPath(); ctx.ellipse(0, -height*.012, width*.42, height*.052, 0, 0, Math.PI*2); ctx.fill();
    }
    // Human profiles look right in local space. The bull's head is on its left.
    if (pose.face ? (turned ? pose.face < 0 : pose.face > 0) : pose.flip) ctx.scale(-1,1);
    ctx.translate(0, -hop);
    const slices = 20, top = -size*(1+squash)*(key === 'ox' ? .97 : .965), full = size*(1+squash);
    for (let i = 0; i < slices; i++) {
      const v = i/slices, up = 1-(v+.5/slices), bend = up*up*lean*size;
      const lift = v < .42 ? nod : nod*Math.max(0,1-(v-.42)*5);
      ctx.drawImage(art, 0, v*art.height, art.width, art.height/slices+1,
        -width/2+bend, top+v*full+lift, width, full/slices+1);
    }
    // Blink. Glasses keep Ammamma's eyes visible.
    const beat = (now*.31+seed*.37)%1;
    const blink = (calm && beat < .035) || pose.eyes === 'closed';
    if (turned) {
      const u = size/c.box[3];
      const at = y => top+(y-c.box[1])*u*(1+squash)+nod;
      const bendAt = y => (1-(y-c.box[1])/c.box[3])**2 * lean*size;
      // Aim both pupils towards the listener. The near eye is larger.
      for (const [cx,rx] of [[53,8],[85,4]]) {
        ctx.save();
        ctx.translate((cx-55)*u+bendAt(52),at(52));
        ctx.scale(rx/8*u,u);
        ctx.fillStyle = shade('#fff4de',pose.light);
        ctx.beginPath(); ctx.ellipse(0,0,8.15,7.4,0,0,tau); ctx.fill();
        if (blink) {
          ctx.fillStyle = shade(c.skin || '#e9a468',pose.light);
          ctx.fill();
          ctx.strokeStyle = '#481933'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(-7,0); ctx.quadraticCurveTo(0,5,7,0); ctx.stroke();
        } else {
          ctx.fillStyle = '#32162d';
          ctx.beginPath(); ctx.ellipse(3,0,5.3,6.75,0,0,tau); ctx.fill();
          ctx.fillStyle = 'white';
          ctx.beginPath(); ctx.arc(4.5,-2.6,1.7,0,tau); ctx.fill();
        }
        ctx.restore();
      }
      if (pose.talking && calm) {
        const y = ['nanna','raghu','thatha','haridasu'].includes(key) ? 70 : 66;
        ctx.fillStyle = '#741635';
        ctx.beginPath(); ctx.ellipse(18*u+bendAt(y),at(y),5.1*u,(2+1.7*Math.sin(now*18))*u,0,0,tau); ctx.fill();
      }
    } else if (blink && !c.glasses) {
      const u = size/c.box[3];
      (c.eyes || [[37,52],[c.right || 73,52]]).forEach(([ex,ey]) => {
        const up = 1-(ey-c.box[1])/c.box[3], px = (ex-c.box[0])*u-width/2+up*up*lean*size;
        const py = top+(ey-c.box[1])*u*(1+squash)+nod;
        ctx.fillStyle = shade(c.skin || '#e9a468', pose.light);
        ctx.beginPath(); ctx.ellipse(px, py, 6.6*u, 8*u, 0, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#481933'; ctx.lineWidth = 2.4*u; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(px-5.4*u,py+.5*u); ctx.quadraticCurveTo(px,py+4.4*u,px+5.4*u,py+.5*u); ctx.stroke();
      });
    }
    ctx.restore();
  }
  return {cast, ready, draw};
})();
