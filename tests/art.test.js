const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');

const file = resolve(__dirname, '../src/designs.js');
const templates = runInNewContext(readFileSync(file, 'utf8')+'\nMuggulu');
test('three distinct standalone artworks', () => {
  assert.equal(new Set(templates.map(a => a.draw())).size, 3);
});
for (const art of templates) {
  test(art.name+' supports all eight independently recolourable zones', () => {
    const svg = art.draw();
    assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    assert.equal(new Set(art.colors).size, 8);
    for(let i=0; i<8; i++) {
      assert.ok(svg.includes('data-zone="'+i+'"'));
      const colors=art.colors.slice();
      colors[i]='#012345';
      assert.ok(art.draw(colors).includes('#012345'));
    }
    assert.equal(svg, art.draw());
  });
}
