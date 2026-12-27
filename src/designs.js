// Original muggu templates. Each zone shares a pigment across several motifs.
// Coordinates use a 1000-unit artboard and centre the design at the origin.
const Muggulu = (() => {
  const flour = '#fff4c9', yellow = '#ffe064', ink = '#34154d';
  const group = (transform, body) => '<g transform="'+transform+'">'+body+'</g>';
  const turn = (angle, body) => group('rotate('+ angle +')', body);
  const at = (x,y,body) => group('translate('+ x +' '+ y +')',body);
  const times = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
  const radial = (n,body) => times(n, i=>turn(i*360/n,body));
  const mirror = body => body + group('scale(-1 1)',body);
  const path = (d,fill='none',width=5,stroke=flour,opacity=1) =>
    '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"'+
    (opacity===1?'':' opacity="'+opacity+'"')+'/>';
  const bead = (x,y,r,fill=flour) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
  const ring = (r,c,w) => '<circle r="'+r+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
  const dust = (d,w=6,c=flour) => '<path d="'+d+'" fill="none" stroke="'+c+
    '" stroke-width="'+w+'" stroke-dasharray="0.4 '+(w*2.5)+'"/>';
  const pigment = (i,body) => '<g data-zone="'+i+'">'+body+'</g>';
  const wrap = body => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-500 -500 1000 1000" '+
    'stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>';
  const petal = 'M0 0Q-61 -40 0 -110Q61 -40 0 0Z';

  function plumes(c) {
    // Two staggered fans surround the peacock's head and slender neck.
    const plume = i => {
      const color = i%2;
      const a = (i-6)*18.7;
      const length = 1-.17*(1-Math.cos(a*Math.PI/180));
      return turn(a,group('scale('+length.toFixed(3)+')',
        pigment(color,
          path('M0 1Q-16 -200 -64 -361Q-83 -426 0 -524Q83 -426 64 -361Q16 -200 0 1Z',c[color],6)+
          path('M0 -524Q83 -426 64 -361Q16 -200 0 1Q9 -204 48 -353Q76 -417 0 -524Z','#160842',0,flour,.22)+
          mirror(dust('M-44 -344Q-87 -407 -4 -499',5))+
          path('M0 -55V-392','none',4,yellow)+
          mirror(times(8,j=>path('M0 '+(-118-j*24)+'l'+(-9-j*4)+' '+(-30-j*3),'none',3,flour,.65))))+
        pigment(2,path('M0 -318C-73 -340 -59 -423 0 -473C59 -423 73 -340 0 -318Z',c[2],4)+
          path('M0 -334C-55 -359 -45 -409 0 -444C45 -409 55 -359 0 -334Z','#d43039',2,yellow)+
          path('M0 -348C-42 -364 -33 -398 0 -421C33 -398 42 -364 0 -348Z',ink,3)+
          bead(0,-382,15,'#219cfc')+bead(-6,-389,6))));
    };
    const small = pigment(3,
      path('M0 -60C-20 -164 -78 -211 0 -312C78 -211 20 -164 0 -60Z',c[3],5)+
      path('M0 -94Q-43 -212 0 -269Q43 -212 0 -94Z','#3b8641',3,yellow)+
      path('M0 -165Q-20 -223 0 -246Q20 -223 0 -165Z',yellow,0)+
      bead(0,-287,5)+bead(0,-143,5));

    const wing = pigment(5,
      path('M-22 88C-6 10 133 25 150 132Q163 189 239 242C43 272 -37 202 -22 88Z',c[5],7)+
      path('M0 95C13 34 108 64 123 128Q133 201 195 224Q-22 242 0 95Z','#9615ab',4,yellow)+
      path('M31 99C61 76 92 109 91 143Q95 178 132 203Q26 186 24 139Q19 114 31 99Z','#ff8322',4)+
      path('M56 116C82 117 63 164 96 177Q45 161 46 138Q44 121 56 116Z','#ee2464',4,yellow)+
      dust('M-5 148Q24 238 165 233',7)+bead(56,134,6));

    const bird = pigment(4,
      // Crown, beak, neck, eye and collar
      times(3,i=>at(-28,-129,turn((i-.5)*28,
        path('M0 0Q-9 -20 0 -72','none',5)+bead(0,-76,12,yellow)+bead(0,-76,7,c[4]))))+
      path('M-90 -105Q-139 -111 -149 -61L-84 -77Z','#ff8724',5)+
      path('M-96 -83C-105 -158 -39 -187 7 -134C66 -55 -23 10 104 70C215 120 121 260 9 256C-126 251 -163 148 -117 47Q-47 -47 -72 -70Q-83 -80 -96 -83Z',c[4],8)+
      path('M-97 -80C-68 -79 -51 -82 -48 -53Q-40 -19 -88 55Q-124 124 -76 187Q-157 119 -105 36Q-54 -36 -74 -69Z','#55ddff',0)+
      path('M-93 -106Q-77 -147 -23 -126Q-53 -84 -93 -106Z',flour,3)+
      bead(-66,-115,14,ink)+bead(-69,-120,5)+
      path('M-52 -89Q-13 -102 -8 -123','none',5,yellow)+
      path('M-78 6Q-25 30 20 -6M-88 26Q-23 58 32 12','none',5,yellow)+
      dust('M-84 16Q-26 44 26 4',8)+
      times(4,i=>at(-102+i%2*7,58+i*31,
        path('M0 0Q16 34 37 1Q55 34 70 2','none',4,'#83eaff'))));

    const scroll = pigment(6,
      path('M91 359C263 353 151 175 329 166C465 160 444 335 343 338C235 338 292 195 351 255C290 236 298 335 366 296C425 247 339 144 288 262Q257 409 91 359Z',c[6],6)+
      dust('M169 354Q235 331 246 263Q258 189 324 184Q409 177 411 255',8)+
      bead(359,259,17,yellow)+bead(359,259,9,'#fc3460'));
    const lotus = at(0,425,pigment(7,mirror(times(3,i=>turn(72-22*i,group('scale(1.37 1.88)',
      path(petal,c[7],3.5)+path('M0 -9Q-27 -43 0 -92Q27 -43 0 -9Z','#cc1451',2,yellow)+bead(0,-71,5)))))+
      group('scale(1.6 2.1)',path(petal,c[7],4)+path('M0 -13Q-29 -55 0 -90Q29 -55 0 -13Z','#ffbd23',2)+bead(0,-54,7))+
      path('M-137 -3Q0 75 137 -3Q0 -46 -137 -3Z','#0fb49d',5)+
      dust('M-103 -4Q0 33 103 -4',8)+bead(0,35,11,yellow)+bead(0,62,6)));

    return wrap(at(0,67,times(13,plume)+times(12,i=>turn((i-5.5)*18.7,small)))+
      mirror(scroll)+bird+wing+lotus);
  }
  function harvest(c) {
    const sun = at(0,-309,pigment(0,
      radial(16,path('M0 -87Q-41 -131 0 -179Q41 -131 0 -87Z',c[0],4)+
        path('M0 -113L-9 -137L0 -161L9 -137Z','#e04d20',0))+
      bead(0,0,117,c[0])+ring(118,flour,6)+ring(103,'#ee541c',6)+
      radial(20,bead(0,-91,4))+
      radial(8,group('scale(.78 .74)',path(petal,'#ff8031',4)))+
      bead(0,0,34,flour)+bead(0,0,25,'#ff9626')+bead(0,0,13,yellow)));

    const cane = at(337,-237, turn(6,pigment(1,
      times(7,j=>at(0,j*90,
        path('M-24 0Q-18 45 -24 92H24Q18 45 24 0Z',c[1],5)+
        path('M-10 12L-10 73','none',5,'#ff98cc')+
        path('M-24 2H24V11H-24Z',yellow,3))) )+
      pigment(2,
        [-1,1].map(side=>group('scale('+side+' 1)',
          path('M0 0C9 -125 92 -125 147 -97C87 -106 51 -52 0 0Z',c[2])+
          path('M0 0Q66 -80 99 -89','none',4,yellow)+
          path('M0 5Q129 -97 141 99Q105 20 0 5Z',c[2])+
          path('M0 5Q82 -16 116 43','none',4,yellow))).join('')+
        path('M0 17Q-77 -103 1 -190Q72 -121 0 17Z',c[2],6)+
        path('M0 5L0 -143','none',5,yellow))));

    const rice = pigment(3,
      path('M-155 0Q-217 -74 -128 -101Q-138 -165 -70 -159Q1 -248 68 -160Q140 -177 127 -112Q229 -95 162 13Z',c[3],7)+
      path('M-107 -95Q-79 -129 -47 -102Q-24 -171 34 -134Q64 -157 84 -123','none',6)+
      path('M-50 -67Q-43 -88 -21 -86Q-6 -110 26 -96Q53 -102 68 -74','none',6)+
      bead(-165,-137,13,c[3])+bead(160,-152,16,c[3])+bead(-201,-112,6)+bead(179,-184,7)+
      mirror(times(4,i=>turn(i*12,bead(80,-70-i*9,5,'#ff9b20')))));

    const pot = pigment(4,
      path('M-148 -21C-90 66 -255 58 -234 210Q-215 353 -65 365H65Q215 353 234 210C255 58 90 66 148 -21Z',c[4],9)+
      path('M157 57Q277 178 170 300Q121 349 19 359Q241 239 157 57Z','#75142e',0,flour,.36)+
      dust('M-188 110Q-145 67 -11 77Q145 68 188 110',9)+
      path('M-180 284Q0 388 180 284','none',7,yellow)+
      dust('M-147 323Q0 392 147 323',8)+
      path('M-165 -50Q0 -17 165 -50Q195 -30 171 0Q0 45 -171 0Q-195 -30 -165 -50Z',c[4],7)+
      dust('M-158 -24Q0 8 158 -24',8));
    const band = pigment(5,
      path('M-224 130Q0 72 224 130Q249 190 218 262Q0 341 -218 262Q-249 190 -224 130Z',c[5],7)+
      mirror(at(134,198,group('scale(.74 .76)',
        path('M0 -91L83 0L0 96L-83 0Z','#faad29',7)+
        path('M0 -65L59 0L0 65L-59 0Z','#fd3452',5)+
        bead(0,0,22,flour)+bead(0,0,13,'#9b2377'))))+
      mirror(dust('M208 158Q225 190 203 241',9))+
      mirror(path('M91 113L135 109L117 130Z',yellow,2)+path('M91 276L142 269L114 250Z',yellow,2)));
    const flower = at(0,198,pigment(6,
      radial(8,group('scale(.9 1.1)',path(petal,c[6],5)+
        path('M0 -18Q-30 -52 0 -88Q30 -52 0 -18Z','#ca085e',3,yellow)+
        bead(0,-70,5)))+
      bead(0,0,49,'#980854')+ring(49,flour,5)+
      radial(12,bead(0,-38,4))+bead(0,0,28,yellow)+bead(0,0,14,'#ff6d2d')));
    const lamp = at(373,228,pigment(7,
      path('M-109 18Q-21 -6 94 11Q78 100 -8 100Q-77 97 -109 18Z',c[7],7)+
      path('M-109 18Q-5 75 94 11Q-20 -14 -109 18Z','#bf1758',5)+
      path('M-8 21C-56 -3 -37 -37 6 -100C6 -58 61 -11 -8 21Z',c[7],5)+
      path('M-8 18Q-22 -1 -1 -32Q21 -6 -8 18Z',yellow,3)+
      dust('M-67 53Q0 106 59 51',7)+
      times(7,i=>turn(i*25-75,path('M0 -110L0 -128','none',6,yellow)))));
    const border = pigment(2,mirror(
      path('M0 437Q127 328 385 384Q214 461 0 437Z',c[2],6)+
      path('M0 437Q200 392 350 385','none',4,yellow)+
      times(6,i=>at(i*44,-i*6,path('M44 425L94 433','none',3))))+
      at(0,417,radial(8,group('scale(.46 .63)',path(petal,'#ff347d',6)))+bead(0,0,22,yellow)));
    const grains = at(313,-73,turn(9,pigment(0,
      path('M0 209Q-32 120 -8 -18','none',5,yellow)+
      times(6,i=>at(-9-Math.sin(i*.65)*9,25*i,
        group('scale(.36 .42)',turn(-45,path(petal,c[0],7))+turn(45,path(petal,c[0],7))))))));
    return wrap(sun+mirror(cane)+mirror(grains)+rice+pot+band+flower+mirror(lamp)+border);
  }
  function kites(c) {
    // Rice-flour loops weave through a square chukkalu grid, under the kite tails.
    const grid=times(13,i=>times(13,j=>{
      const x=60*(i-6),y=60*(j-6);
      return Math.hypot(x,y)<500?bead(x,y,5):'';
    }));
    const knots=radial(4,at(300,-300,
      path('M0 -147L147 0L0 147L-147 0Z','none',6)+
      path('M0 -128L128 0L0 128L-128 0Z','none',3,yellow)+
      times(4,i=>turn(i*90,
        path('M-93 -54Q-129 -90 -90 -115Q-53 -128 -54 -93V54Q-54 114 -113 83L-169 26Q-196 0 -169 -25L-100 -94Q-90 -105 -79 -94L-54 -69','none',6)))));
    const diamonds = radial(4,turn(45,pigment(6,
      path('M0 -317L112 -217L0 -102L-112 -217Z',c[6],6)+
      path('M0 -304L94 -217L0 -132L-94 -217Z','none',4,yellow)+
      at(0,-230,radial(4,group('scale(.48 .75)',path(petal,c[6],7)+bead(0,-70,11))))+
      bead(0,-230,21,flour)+bead(0,-230,12,'#fd482b'))));
    const strings = radial(4,
      path('M0 -310C123 -335 91 -240 29 -257C-87 -293 -69 -190 -14 -209C121 -256 63 -107 23 -111','none',7)+
      dust('M18 -330Q136 -326 78 -245',7,yellow)+
      at(-53,-244,turn(-20,path('M-32 -19L32 19V-19L-32 19Z','#ff4471',4)+bead(0,0,7,yellow))));
    const gliders=times(4,i=>turn(i*90,at(0,-378,
      pigment(i%2,path('M0 -108L123 0L0 101L-123 0Z',c[i%2],8)+
        path('M-123 0Q0 -118 123 0Q0 -36 -123 0Z','#fff2b4',4)+
        path('M-123 0L0 101L123 0L0 67Z','#ff7536',3)+
        path('M0 -108V101','none',5)+
        mirror(at(46,14,bead(0,0,16,flour)+bead(0,0,9,'#eb3069')))+
        mirror(dust('M15 59L78 11',6)))+
      pigment(2,path('M0 -46L49 -8L0 47L-49 -8Z',c[2],5)+bead(0,-5,9,flour)+
        path('M0 101L36 139Q0 126 -36 139Z',c[2],5)))));
    const corner=radial(4,at(300,-300,
      pigment(3,
        radial(4,group('scale(.85 1.06)',path(petal,c[3],6)+
          path('M0 -91Q-27 -54 0 -32Q27 -54 0 -91Z','#139655',3)+bead(0,-62,7,yellow))))+
      pigment(4,turn(45,radial(4,group('scale(.81 .84)',path(petal,c[4],6)+bead(0,-67,8))))+
        bead(0,0,39,c[4])+ring(39,flour,6)+bead(0,0,25,'#ff733f')+bead(0,0,14,yellow))));
    const centre=radial(8,pigment(5,
      group('scale(1.91 1.82)',path(petal,c[5],4)+
        path('M0 -16Q-34 -55 0 -97Q34 -55 0 -16Z','#a8124a',2,yellow)+
        path('M0 -38Q-15 -53 0 -77Q15 -53 0 -38Z',c[5],2)+bead(0,-85,3))))+
      turn(22.5,radial(8,pigment(7,group('scale(1.17 1.14)',
        path(petal,c[7],5)+path('M0 -21Q-24 -45 0 -85Q24 -45 0 -21Z','#ff7124',3)+bead(0,-54,7)))))+
      pigment(7,bead(0,0,62,'#b51856')+ring(62,flour,6)+radial(12,bead(0,-48,5))+bead(0,0,35,c[7])+bead(0,0,18,flour));
    return wrap(grid+knots+diamonds+strings+gliders+corner+centre);
  }

  return [
    {name:'Peacock Plumes', colors:['#00c698','#079ce6','#f9db26','#71cf21','#0746dc','#bf43f3','#f38115','#ff2067'],draw(fills=this.colors){return plumes(fills);}},
    {name:'Sweet Harvest', colors:['#ffd925','#bc42ee','#6fd32b','#ffda95','#fa5931','#00afb0','#ff1573','#ff9815'],draw(fills=this.colors){return harvest(fills);}},
    {name:'Kite Garden', colors:['#1274fe','#8c41f6','#ff472f','#6cdb30','#fc38b4','#ff1967','#00d2b6','#ffcf15'],draw(fills=this.colors){return kites(fills);}}
  ];
})();
