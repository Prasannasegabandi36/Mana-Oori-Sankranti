// Bits 0..n-1 run clockwise around the inner ring, then around the outer ring.
// Each legal stroke flips a fixed subset. Applying the same stroke twice undoes it.
const Puzzles = (() => {
  const days = ['Bhogi', 'Sankranti', 'Kanuma'];
  const rules = {
    mirror: 'Each stroke flips the opposite petal too.',
    pair: 'Each stroke also flips the next petal clockwise.',
    fan: 'Each stroke also flips both neighbours on its ring.',
    link: 'Flip a petal, its clockwise neighbour and its twin on the other ring.',
    sun: 'Flip a petal, both neighbours and its twin on the other ring.'
  };
  const designs = [
    [6,1,'mirror',[0,1,2],'First Light','A spark catches in the Bhogi fire. The courtyard glows again.'],
    [8,1,'pair',[0,2,4,6],'Marigold Chain','Marigolds spill from the eaves. Every strand starts with a pair.'],
    [8,1,'pair',[0,1,4,6],'Dancing Embers','Embers drift above the rooftops. Tomorrow the village wakes to colour.'],
    [8,1,'fan',[0,2,5],'Kite Dance','A kite rises over the fields, tugging two ribbons through the sky.'],
    [10,1,'fan',[1,2,4,7,9],'Harvest Sun','The sun warms the grain. The first pot of sweet pongal bubbles over.'],
    [8,2,'fan',[0,2,5,8,9,11,14],'Lotus Gate','Two rings of lotus petals fill the doorway. Neighbours stop to admire your muggu.'],
    [6,2,'link',[0,1,3,6,9],'Cattle Bells','On Kanuma, bells ring for the cattle that helped bring in the harvest.'],
    [8,2,'link',[0,3,4,6,9,10,13],'Paddy Fields','The fields shimmer. A breeze carries the scent of freshly cut rice.'],
    [8,2,'sun',[0,1,2,3,9,10,12,15],'Festival Bloom','Every doorstep shines. Your nine muggulu have brought the village together.']
  ];
  function effect(n, rule, index) {
    const base = index - index % n;
    const step = delta => 1 << (base + (index + n + delta) % n);
    let mask = step(0);
    if (rule === 'mirror') return mask | step(n / 2);
    mask |= step(1);
    if (rule === 'fan' || rule === 'sun') mask |= step(-1);
    if (rule === 'link' || rule === 'sun') mask |= 1 << ((index + n) % (2*n));
    return mask;
  }
  function count(bits) {
    let size = 0;
    while (bits) { bits &= bits-1; size++; }
    return size;
  }
  // Breadth-first search from the solved board. First arrival gives shortest
  // distance for every reachable board, even when move masks are dependent.
  function build([n, rings, rule, scramble, name, story], id) {
    const size = n*rings, goal = (1 << size) - 1;
    const moves = Array.from({length:size}, (_, i) => effect(n,rule,i));
    const start = scramble.reduce((s, i) => s ^ moves[i], goal);
    const distance = new Int8Array(goal + 1).fill(-1);
    const queue = [goal];
    distance[goal] = 0;
    for (let k=0; k<queue.length; k++) {
      const state = queue[k];
      for (const mask of moves) {
        const next = state ^ mask;
        if (distance[next] < 0) {
          distance[next] = distance[state]+1;
          queue.push(next);
        }
      }
    }
    const hint = state => moves.findIndex(m => distance[state ^ m] === distance[state]-1);
    return {id,n,rings,name,day:days[Math.floor(id/3)],story,rule:rules[rule],size,
      goal,start,moves,hint,distance,par:distance[start]};
  }
  function score(level, moves, hints) {
    if (!hints && moves === level.par) return 3;
    return moves <= level.par + 3 ? 2 : 1;
  }
  return {levels:designs.map(build), count, score};
})();
if (typeof module !== 'undefined') module.exports = Puzzles;
