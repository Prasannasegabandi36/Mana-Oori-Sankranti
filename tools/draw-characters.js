// Draws the new festival characters with the same 110 × 160 proportions, eye
// line and outline as the original family. Run from the project root.
const fs = require('node:fs');
const ink = '#481933';
const p = (d, fill = 'none', stroke = ink, w = 2.8) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const e = (cx, cy, rx, ry, fill, stroke = ink, w = 0) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const flip = body => `${body}<g transform="translate(110 0) scale(-1 1)">${body}</g>`;
const g = (t, body) => `<g transform="${t}">${body}</g>`;
const times = (n, fn) => Array.from({length: n}, (_, i) => fn(i)).join('');
const skin = ([a, b, c]) => `<radialGradient id="skin" cx=".41" cy=".32" r=".76"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const silk = (id, a, b, c) => `<linearGradient id="${id}"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
const wrap = (title, defs, body, box = '0 0 110 160') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">\n<title>${title}</title>\n<defs>${defs}</defs>\n<g stroke-linecap="round" stroke-linejoin="round">\n${body}\n</g>\n</svg>\n`;

const feet = fill => flip(p('M35 134H48L49 153H26C22 152 25 146 34 144Z', fill));
const face = brow => p('M20 41C6 34 5 58 20 57C26 89 84 89 90 57C105 58 104 34 90 41Q86 26 55 24Q24 26 20 41Z', 'url(#skin)') +
  flip(p('M30 42Q35 38 43 41', 'none', brow, 4) + e(37, 52, 5, 6.6, '#26132b') +
    e(38.5, 49, 1.9, 1.9, '#fff') + e(29, 61, 5.5, 2.8, '#ec795d'));
const flower = (x, y, r, a, b) => g(`translate(${x} ${y})`,
  times(6, i => g(`rotate(${i * 60})`, e(0, -r * .62, r * .42, r * .5, a, '#a9471d', .7))) + e(0, 0, r * .4, r * .4, b));

const raghu = wrap('Raghu Thatha, the ferryman across the stream',
  skin(['#f0bd85', '#cf8a55', '#8d4a30']) + silk('cloth', '#1c5c8f', '#3f93c9', '#1d5a94'),
  feet('#8d4a30') +
  // Checked lungi
  p('M30 103Q19 122 25 146Q55 153 85 146Q91 122 80 103Z', 'url(#cloth)') +
  p('M36 106L31 146M46 106L44 149M57 106V150M68 106L71 148M77 106L82 146', 'none', '#bfe3f7', 1.6) +
  p('M27 118Q55 125 83 118M25 131Q55 139 86 131', 'none', '#163f6d', 2.4) +
  p('M48 104Q60 122 50 148L62 149Q68 124 62 104Z', '#fff4d3', '#7aa9c9', 1.6) +
  // Worn cream shirt and a gamcha over one shoulder
  p('M37 73Q22 77 14 94L25 104L30 98L29 111H82L80 99L87 103L97 92Q89 75 73 72Z', '#f3e3c0') +
  p('M55 82V110', 'none', '#b99463', 2.4) + e(55, 89, 1.6, 1.6, '#8c6239') + e(55, 98, 1.6, 1.6, '#8c6239') +
  p('M66 72L80 75L84 121L70 123Z', '#d9414a', ink, 2) + p('M70 84L82 83M71 95L83 94M72 107L84 106M76 74L79 121', 'none', '#ffe4a0', 1.8) +
  p('M16 93Q9 111 35 117L38 109L25 98Z', 'url(#skin)') +
  p('M94 93Q95 112 76 113L70 103L84 98Z', 'url(#skin)') +
  // Hair at the sides, a lined forehead and a soft white beard
  p('M22 55Q10 36 25 19Q55 -2 85 19Q100 36 88 55Z', '#e6e2ea') +
  face('#f7f1e6') +
  p('M33 30Q55 25 77 30M38 35Q55 31 72 35', 'none', '#a86a44', 1.6) +
  p('M55 37V45', 'none', '#fff3d8', 2.4) +
  p('M23 60Q27 95 55 97Q83 95 87 60Q80 70 70 65Q55 58 40 65Q30 70 23 60Z', '#f2eff5', '#6b4a63', 2) +
  p('M36 78Q42 88 50 91M74 78Q68 88 60 91M55 82V92', 'none', '#bdb4c6', 1.8) +
  p('M48 70Q55 76 62 70', 'none', '#8e3b3b', 2.6) +
  // The bamboo pole that steers his boat
  g('rotate(5 22 90)', p('M19 28V152', 'none', ink, 7.5) + p('M19 28V152', 'none', '#d9a441', 4.4) +
    p('M16.5 50H21.5M16.5 76H21.5M16.5 102H21.5M16.5 128H21.5', 'none', '#7c5421', 1.8)) +
  p('M12 103Q10 118 22 119Q32 117 30 106Q24 99 12 103Z', 'url(#skin)', ink, 2.4) +
  p('M15 109L27 108M15 113L27 112', 'none', '#7b3d27', 1.4) +
  p('M66 107Q62 119 74 120Q85 117 82 107Q74 101 66 107Z', 'url(#skin)', ink, 2.4));

const haridasu = wrap('Haridasu, the singer who carries blessings from door to door',
  skin(['#ffd59a', '#e09a5c', '#9b5231']) + silk('robe', '#e58a12', '#ffc43a', '#ee8f17') +
  silk('brass', '#a8650f', '#ffe488', '#bd7a18'),
  feet('#b5683c') +
  p('M31 102Q17 118 27 145Q40 150 51 143L55 125L59 143Q70 150 83 145Q93 118 80 102Z', 'url(#robe)') +
  p('M48 103Q58 121 46 141M28 139Q39 144 48 139M63 139Q73 144 82 139', 'none', '#c4351f', 3) +
  p('M37 73Q22 77 14 94L25 104L30 98L29 111H82L80 99L87 103L97 92Q89 75 73 72Z', '#fff1cf') +
  p('M30 78Q50 96 80 111', 'none', '#e4451f', 8) + p('M30 78Q50 96 80 111', 'none', '#ffd25a', 2.4) +
  p('M16 93Q9 111 35 117L38 109L25 98Z', 'url(#skin)') +
  p('M94 93Q95 112 76 113L70 103L84 98Z', 'url(#skin)') +
  // Marigold garland
  times(9, i => { const a = Math.PI * (i + .5) / 9; return flower(55 - Math.cos(a) * 25, 74 + Math.sin(a) * 27, 5.4, i % 2 ? '#ffb11f' : '#f4531f', '#fff0a0'); }) +
  p('M21 50Q14 34 24 24H86Q96 34 89 50Z', '#2b1630') +
  face('#33182c') +
  // Three-line naamam
  p('M50 32V42Q55 47 60 42V32', 'none', '#fffbe8', 2.6) + p('M55 31V43', 'none', '#d8232c', 2.6) +
  p('M41 65Q48 59 55 63Q62 59 69 65Q62 69 55 66Q48 69 41 65Z', '#33182c', ink, 1) +
  p('M46 70Q55 80 64 70Q55 73 46 70Z', '#a12a34', ink, 1.8) +
  // Turban and the akshaya patra that is never empty
  p('M16 35Q9 18 28 16Q55 7 82 16Q101 18 94 35Q55 21 16 35Z', '#f0592a') +
  p('M18 30Q52 13 92 30M26 19Q58 14 88 22', 'none', '#ffc95a', 2.4) +
  p('M35 11Q29 -1 42 -5H68Q81 -1 75 11Q55 20 35 11Z', 'url(#brass)') +
  p('M38 -5Q55 -11 72 -5Q55 1 38 -5Z', '#fff7dd', ink, 2) + p('M35 5Q55 13 75 5', 'none', '#fff6b8', 2) +
  flower(43, 2, 4, '#f4531f', '#ffe27a') + flower(55, 5, 4, '#ff3d78', '#ffe27a') + flower(67, 2, 4, '#f4531f', '#ffe27a') +
  // Tambura in one hand, wooden clappers in the other
  g('rotate(16 84 100)', p('M83 38H88L89 104H82Z', '#8c4522', ink, 2) + e(85.5, 118, 13, 16, '#c96a2b', ink, 2.6) +
    e(85.5, 117, 8, 10, '#e69343') + e(85.5, 117, 3, 3, ink) + p('M84.5 44V126M87 44V126', 'none', '#fff2c2', .9)) +
  p('M76 100Q70 112 82 115Q91 112 88 102Z', 'url(#skin)', ink, 2.4) +
  g('rotate(-20 24 106)', p('M12 95H34V101H12ZM12 104H34V110H12Z', '#b0602a', ink, 2) + e(17, 98, 1.8, 1.8, '#ffe07a') + e(29, 98, 1.8, 1.8, '#ffe07a') + e(17, 107, 1.8, 1.8, '#ffe07a') + e(29, 107, 1.8, 1.8, '#ffe07a')) +
  p('M15 98Q12 114 24 115Q33 112 30 101Z', 'url(#skin)', ink, 2.4), '0 -14 110 174');

const bells = (n, x0, x1, y, dip) => times(n, i => { const t = i / (n - 1), x = x0 + (x1 - x0) * t;
  return e(x, y + dip * 4 * t * (1 - t), 3.6, 4, '#ffcf3d', '#8a4d13', 1.4); });
const ox = wrap('Gangireddu, the decorated festival bull',
  '<linearGradient id="hide" x2="0" y2="1"><stop offset="0" stop-color="#fffdf2"/><stop offset="1" stop-color="#d9c4b0"/></linearGradient>' +
  silk('cloth', '#b5124f', '#ff3b77', '#b5124f'),
  // Legs
  [[62, 118], [82, 121], [128, 121], [148, 118]].map(([x, y]) =>
    p(`M${x - 8} ${y - 14}L${x - 6} ${y + 27}H${x + 7}L${x + 9} ${y - 14}Z`, 'url(#hide)') +
    p(`M${x - 7} ${y + 21}H${x + 8}V${y + 30}H${x - 7}Z`, '#4a2b35', ink, 2) +
    p(`M${x - 6} ${y + 11}H${x + 7}`, 'none', '#ffcf3d', 4)).join('') +
  p('M160 66Q176 74 170 104Q168 112 173 119', 'none', ink, 8) + p('M160 66Q176 74 170 104Q168 112 173 119', 'none', '#f1e2cf', 4.4) +
  p('M168 112Q162 126 172 134Q182 124 174 111Z', '#4a2b35', ink, 2) +
  p('M48 72Q60 48 92 46Q106 30 120 48Q160 48 165 74Q170 110 150 122Q100 132 58 120Q40 104 48 72Z', 'url(#hide)') +
  // Patchwork cloth, mirrors and tassels
  p('M76 49Q92 42 100 43Q114 32 124 48Q138 48 146 52L151 108Q112 122 76 110Z', 'url(#cloth)') +
  p('M80 58Q114 48 146 60M78 98Q114 110 149 97', 'none', '#ffd84f', 4) +
  times(4, i => g(`translate(${88 + i * 17} ${78 + (i % 2) * 3})`, p('M0 -11L9 0L0 11L-9 0Z', i % 2 ? '#14b8a6' : '#ffb21f', '#fff2b0', 1.8) + e(0, 0, 3.4, 3.4, '#eafcff', '#8a4d13', 1))) +
  times(9, i => p(`M${80 + i * 8.6} ${110 + Math.sin(i / 8 * Math.PI) * 5}v8`, 'none', i % 2 ? '#ffd84f' : '#28c1ae', 4)) +
  // Head, painted horns and forehead ornament
  g('translate(-4 -6)', p('M38 32Q14 26 14 -8Q24 12 46 18ZM62 26Q82 10 76 -16Q72 4 52 16Z', '#e53a3f') +
    p('M16 6Q18 14 24 20M75 -2Q73 8 66 15', 'none', '#ffd84f', 4) + e(14, -9, 4, 4, '#ffd84f', ink, 2) + e(76, -17, 4, 4, '#ffd84f', ink, 2) +
    p('M22 46Q6 44 2 56Q16 64 28 56ZM74 38Q90 32 96 42Q84 54 71 50Z', '#f0d9c5') +
    p('M26 34Q46 14 70 28Q80 52 68 72Q62 92 48 94Q30 92 28 74Q18 54 26 34Z', 'url(#hide)') +
    p('M31 78Q48 70 64 76Q64 93 48 95Q32 94 31 78Z', '#eab79a') + e(41, 84, 2.6, 2.2, '#5a2b36') + e(55, 83, 2.6, 2.2, '#5a2b36') +
    p('M42 90Q48 93 54 89', 'none', '#8e4a48', 2) +
    e(35, 54, 4.8, 6, '#26132b') + e(62, 51, 4.8, 6, '#26132b') + e(36.4, 51.6, 1.8, 1.8, '#fff') + e(63.4, 48.6, 1.8, 1.8, '#fff') +
    p('M28 37Q48 24 70 32', 'none', '#e53a3f', 7) + bells(7, 29, 69, 40, 1) +
    p('M48 34L56 46L49 60L41 47Z', '#ffcf3d', '#8a4d13', 1.8) + e(48.6, 46, 4, 5, '#e01d58')) +
  p('M30 88Q46 112 76 92', 'none', '#e53a3f', 7) + bells(6, 32, 74, 93, 3.4) + e(51, 111, 7, 7.5, '#ffcf3d', '#8a4d13', 2) + p('M51 111V118', 'none', '#8a4d13', 2),
  '-6 -30 194 184');

fs.writeFileSync('assets/people/raghu.svg', raghu);
fs.writeFileSync('assets/story/haridasu.svg', haridasu);
fs.writeFileSync('assets/story/gangireddu.svg', ox);
