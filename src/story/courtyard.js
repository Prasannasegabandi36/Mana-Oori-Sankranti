// Keep the solved line in board coordinates. The same SVG can be projected
// onto the courtyard floor or printed at full size without camera distortion.
const Courtyard = (() => {
  const pink = '#fd197b', mango = '#ffbf16', teal = '#00c7ae', flour = '#fffdf1';
  const colours = [pink, mango, teal];
  const round = n => Math.round(n * 100) / 100;

  function flower(x, y, i, unit) {
    const base = colours[i % 3], heart = colours[(i + 1) % 3];
    const petals = Array.from({length:8}, (_, j) =>
      '<path transform="rotate('+j*45+')" d="M0 -16Q-43 -52 0 -88Q43 -52 0 -16Z"/>'
    ).join('');
    return '<g transform="translate('+x+' '+y+') scale('+unit/320+')">'+
      '<circle r="82" fill="#851347"/>'+
      '<g fill="'+base+'" stroke="'+flour+'" stroke-width="4">'+petals+'</g>'+
      '<circle r="34" fill="'+heart+'" stroke="#932547" stroke-width="6"/>'+
      '<circle r="15" fill="'+flour+'"/></g>';
  }

  // Lotus fans occupy the spare margin above and below the two rows.
  function lotus() {
    const half = '<path fill="'+teal+'" d="M0 0Q83 -81 193 -52Q135 7 0 0Z"/>'+
      '<path fill="'+mango+'" d="M0 0Q21 -86 116 -106Q108 -25 0 0Z"/>'+
      '<path fill="'+pink+'" d="M0 0Q91 -40 150 -17Q76 24 0 0Z"/>'+
      '<path fill="'+teal+'" d="M224 -60Q259 -119 338 -75Q290 -29 224 -60Z"/>'+
      '<circle cx="275" cy="-74" r="13" fill="'+mango+'"/>'+
      '<circle cx="367" cy="-75" r="7" fill="'+flour+'"/>';
    return '<g stroke="'+flour+'" stroke-width="5">'+half+'<g transform="scale(-1 1)">'+half+'</g>'+
      '<path fill="'+pink+'" d="M0 0Q-74 -82 0 -145Q74 -82 0 0Z"/>'+
      '<path fill="'+mango+'" d="M0 0Q-37 -38 0 -79Q37 -38 0 0Z"/></g>';
  }

  function draw(dots, open) {
    const board = Melika.board(dots);
    if (board.gates.length !== open.length) throw new RangeError('Gate count does not match the grid');
    const lines = Melika.trace(board, open);
    if (lines.length !== 1) throw new RangeError('Complete one line before placing the muggu');
    const xs = dots.map(d => d[0]), ys = dots.map(d => d[1]);
    const width = Math.max(...xs) - Math.min(...xs), height = Math.max(...ys) - Math.min(...ys);
    const unit = 960 / (Math.max(width, height) + 1);
    const x = v => round(480 + unit * (v - Math.min(...xs) - width/2));
    const y = v => round(480 + unit * (v - Math.min(...ys) - height/2));
    const path = 'M' + Melika.points(board, open, lines[0], 12)
      .map(p => x(p.x)+','+y(p.y)).join('L') + 'Z';
    const stroke = (colour, weight) =>
      '<path d="'+path+'" fill="none" stroke="'+colour+'" stroke-width="'+round(unit*weight)+'"/>';
    const trim = 480 - unit * (height/2 + .44) >= 170
      ? '<g transform="translate(480 164)">'+lotus()+'</g>'+
        '<g transform="translate(480 796) scale(1 -1)">'+lotus()+'</g>' : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960" viewBox="0 0 960 960" stroke-linejoin="round">'+
      trim + stroke('#8d1546', .135) + stroke(mango, .108) + stroke(flour, .064) +
      dots.map(([dx,dy], i) => flower(x(dx),y(dy),i,unit)).join('') + '</svg>';
  }
  return {draw};
})();
if (typeof module !== 'undefined') module.exports = Courtyard;
