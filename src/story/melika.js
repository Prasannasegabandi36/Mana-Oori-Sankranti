// Melika muggu: one rice-flour line that loops around every dot.
//
// Each dot owns four quarter arcs, clockwise from north-east. Arc q joins side q
// to side q+1 (north 0, east 1, south 2, west 3). Between two neighbouring dots
// there is a gate. A closed gate turns the line back around its own dot. An open
// gate lets two strands cross into the neighbour's arcs. Toggling a gate can join
// lines, split them or do neither, which is where the puzzle comes from.
const Melika = (() => {
  const step = [[0,-1],[1,0],[0,1],[-1,0]];
  const mod4 = n => (n % 4 + 4) % 4;

  function board(dots) {
    const at = new Map(dots.map(([x,y],i) => [x+','+y,i]));
    const gates = [], sides = dots.map(() => [-1,-1,-1,-1]);
    const next = dots.map(([x,y]) => step.map(([dx,dy]) => at.get((x+dx)+','+(y+dy)) ?? -1));
    dots.forEach((_, i) => [1,2].forEach(s => {
      const j = next[i][s];
      if (j < 0) return;
      sides[i][s] = sides[j][s+2 & 3] = gates.length;
      gates.push({a:i, b:j, side:s});
    }));
    return {dots, gates, sides, next};
  }

  // Follow every arc once. Returns closed lines as ordered lists of arcs.
  function trace(b, open) {
    const seen = new Set(), lines = [];
    for (let dot = 0; dot < b.dots.length; dot++) for (let arc = 0; arc < 4; arc++) {
      if (seen.has(dot*4+arc)) continue;
      const line = [];
      let d = dot, q = arc, exit = mod4(arc+1);
      while (!seen.has(d*4+q)) {
        seen.add(d*4+q);
        line.push({dot:d, arc:q, forward:exit === mod4(q+1)});
        const gate = b.sides[d][exit];
        if (gate >= 0 && open[gate]) {
          d = b.next[d][exit];
          q = mod4(q+2);
          const entered = mod4(exit+2);
          exit = entered === q ? mod4(q+1) : q;
        } else {
          q = q === exit ? mod4(exit-1) : exit;
          exit = exit === q ? mod4(q+1) : q;
        }
      }
      lines.push(line);
    }
    return lines;
  }
  const count = (b, open) => trace(b, open).length;

  // Gates that mirror each other under a half turn move together. Without
  // symmetry every gate is its own pair.
  function pairs(b, echo) {
    const place = b.gates.map((_, i) => gatePoint(b, i));
    const xs = b.dots.map(d => d[0]), ys = b.dots.map(d => d[1]);
    const cx = Math.min(...xs) + Math.max(...xs), cy = Math.min(...ys) + Math.max(...ys);
    return b.gates.map((_, i) => {
      if (!echo) return [i];
      const twin = place.findIndex(p => p.x === cx - place[i].x && p.y === cy - place[i].y);
      return twin < 0 || twin === i ? [i] : [i, twin].sort((a, c) => a - c);
    });
  }

  // Fewest strokes that leave a single line. A stroke changes one gate and its
  // echo. Iterative deepening is quick at the sizes used here.
  function solve(b, open, {echo = false, locked = []} = {}) {
    const strokes = pairs(b, echo).filter((g, i) => g[0] === i && !g.some(j => locked.includes(j)));
    const state = open.slice();
    const flip = g => g.forEach(i => { state[i] = !state[i]; });
    function search(from, left) {
      if (!left) return count(b, state) === 1 ? [] : null;
      for (let k = from; k <= strokes.length - left; k++) {
        flip(strokes[k]);
        const rest = search(k+1, left-1);
        flip(strokes[k]);
        if (rest) return [strokes[k][0], ...rest];
      }
      return null;
    }
    for (let depth = 0; depth <= Math.min(strokes.length, 8); depth++) {
      const found = search(0, depth);
      if (found) return found;
    }
    return null;
  }
  const stars = (moves, par, hints) => !hints && moves <= par ? 3 : moves <= par + 4 ? 2 : 1;

  // Bezier for one arc in units of the dot spacing, centred on its dot.
  const reach = .36, half = .5, diagonal = Math.SQRT1_2;
  function curve(b, open, {dot, arc}) {
    const point = side => {
      const gate = b.sides[dot][side], crossing = gate >= 0 && open[gate];
      const [dx,dy] = step[side], r = crossing ? half : reach;
      return {x:dx*r, y:dy*r, crossing, side};
    };
    const p = point(arc), q = point(mod4(arc+1));
    const [ax,ay] = step[mod4(arc+1)], [bx,by] = step[arc];
    // Clockwise tangent: along the next side when turning, diagonal at a crossing.
    const t0 = p.crossing ? [(ax-bx)*diagonal,(ay-by)*diagonal] : [ax,ay];
    const t1 = q.crossing ? [(ax-bx)*diagonal,(ay-by)*diagonal] : [-bx,-by];
    const k = Math.hypot(p.x-q.x,p.y-q.y) * .391;
    return [[p.x,p.y],[p.x+t0[0]*k,p.y+t0[1]*k],[q.x-t1[0]*k,q.y-t1[1]*k],[q.x,q.y]];
  }
  // Sample a whole line as points in board units, in drawing order.
  function points(b, open, line, detail = 9) {
    const out = [];
    for (const part of line) {
      let c = curve(b, open, part);
      if (!part.forward) c = c.slice().reverse();
      const [ox,oy] = b.dots[part.dot];
      for (let i = 0; i < detail; i++) {
        const t = i/detail, u = 1-t;
        const w = [u*u*u,3*u*u*t,3*u*t*t,t*t*t];
        out.push({x:ox+w.reduce((s,v,j)=>s+v*c[j][0],0), y:oy+w.reduce((s,v,j)=>s+v*c[j][1],0), dot:part.dot});
      }
    }
    return out;
  }
  const gatePoint = (b, i) => {
    const {a,b:c} = b.gates[i];
    return {x:(b.dots[a][0]+b.dots[c][0])/2, y:(b.dots[a][1]+b.dots[c][1])/2};
  };
  return {board, trace, count, pairs, solve, stars, curve, points, gatePoint};
})();
if (typeof module !== 'undefined') module.exports = Melika;
