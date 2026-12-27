// The greeting is composed entirely on this device. Canvas text keeps the
// dedication separate from SVG markup. The family's photograph has no HUD.
async function preparePostcard(mugguSvg, reunited = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  // Local file URLs can taint a canvas. The bundle also supplies a fallback
  // if one of the hosted artwork requests fails.
  async function useBundle() {
    if (window.postcardSources) return;
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'assets/postcard-sources.js';
      script.onload = resolve;
      script.onerror = () => reject(new Error('Cannot load the offline postcard artwork.'));
      document.head.appendChild(script);
    });
  }
  if (location.protocol === 'file:') await useBundle();
  const source = path => window.postcardSources?.[path] || 'assets/' + path;
  function load(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('A postcard illustration could not be loaded.'));
      image.src = url;
    });
  }
  const muggu = mugguSvg && 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    mugguSvg.replace('<svg ', '<svg width="1000" height="1000" '));
  // Draw the adults first. The children stand one step closer to the camera.
  const group = [
    ['people/amma.svg', 406, 362, 177],
    ['people/nanna.svg', 573, 362, 180],
    ['people/thatha.svg', reunited ? 179 : 133, 383, 165],
    ['people/ammamma.svg', 835, 383, 165],
    ['people/arjun.svg', reunited ? 271 : 235, 402, 143],
    ['people/meera.svg', 733, 402, 143],
    ['people/siri.svg', reunited ? 345 : 323, 422, 119],
    ['people/balu.svg', 646, 422, 120],
    ['tara.svg', 485, 398, 151]
  ];
  if (reunited) group.unshift(['people/raghu.svg', 83, 395, 158]);
  function pictures() {
    return Promise.all([
      load(source('village.webp')),
      muggu ? load(muggu).catch(() => load(source('bloom.svg'))) : load(source('bloom.svg')),
      ...group.map(([path]) => load(source(path)))
    ]);
  }
  const [scene, art, ...family] = await pictures().catch(async error => {
    if (window.postcardSources) throw error;
    await useBundle();
    return pictures();
  });
  if (document.fonts) {
    await Promise.allSettled([document.fonts.load('700 74px Cormorant'), document.fonts.load('700 22px DM')]);
  }

  const gold = '#ffe4a4';
  function ellipse(x, y, rx, ry, colour) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
  }
  function glow(x, y, width, height, colour) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, height);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, colour);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ellipse(0, 0, 1, 1, g);
    ctx.restore();
  }
  function flower(x, y, radius, petalColour) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    for (let j = 0; j < 10; j++) {
      ctx.rotate(Math.PI / 5);
      ellipse(0, -.58, .22, .43, petalColour);
    }
    ellipse(0, 0, .4, .4, '#d95819');
    ellipse(0, 0, .26, .26, '#ffec87');
    ctx.restore();
  }
  ctx.drawImage(scene, 0, 0, 960, 540);
  glow(480, 102, 350, 164, '#170e42a8');
  glow(480, 451, 355, 103, '#ff711457');
  // Fireflies, concentrated in the open sky and beside the villagers.
  for (let i = 0; i < 54; i++) {
    const x = 52 + (i * 173) % 852;
    const y = 20 + (i * i * 47 + 31 * i) % 425;
    if (x > 188 && x < 772 && y < 190) continue;
    glow(x, y, 8, 8, '#ffa545b0');
    ellipse(x, y, 1.4, 1.4, '#ffec9b');
  }

  // Set a group of soft ground shadows before drawing the front row.
  for (const [, x, feet, height] of group) {
    glow(x, feet - height * .038, height * .43, height * .095, '#1d061cd9');
  }
  ctx.save();
  ctx.shadowColor = '#26042796';
  ctx.shadowOffsetY = 3;
  ctx.shadowBlur = 12;
  family.forEach((image, i) => {
    const [, x, feet, height] = group[i];
    const width = height * 110 / 160;
    ctx.drawImage(image, x - width / 2, feet - height, width, height);
  });
  ctx.restore();

  // Project the player's coloured muggu onto the earthen courtyard.
  ctx.save();
  ctx.translate(480, 452);
  ctx.scale(1, .40);
  ctx.shadowColor = '#ff8c3e96';
  ctx.shadowBlur = 18;
  ctx.drawImage(art, -154, -154, 308, 308);
  ctx.restore();
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = 480 + side * (179 + i * 24);
      const y = 458 + i * 3 - i * i * 1.35;
      flower(x, y, 8 + 4 * (i % 2), i % 2 ? '#ff5072' : '#ffb411');
    }
  }

  // Only the lettering changes. Cache the sky so typing never downloads
  // another set of illustrations or paints over an earlier greeting.
  const sky = ctx.getImageData(0,0,canvas.width,380);
  return function render(dedication = '') {
    ctx.putImageData(sky,0,0);
    // A gold flower crest with flourishes that frame the personal greeting.
    const note = Array.from(String(dedication || '').trim().replace(/\s+/g, ' ')).slice(0, 32).join('');
    ctx.save();
    ctx.translate(480, note ? 0 : 15);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#200a35';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    ctx.font = '700 74px Cormorant, Georgia, serif';
    const title = 'Happy Sankranti!';
    const fill = ctx.createLinearGradient(0, 66, 0, 125);
    fill.addColorStop(0, '#ffffdd');
    fill.addColorStop(.6, '#ffe396');
    fill.addColorStop(1, '#ffac40');
    ctx.fillStyle = '#913144';
    ctx.fillText(title, 0, 122, 566);
    ctx.fillStyle = fill;
    ctx.fillText(title, 0, 119, 566);
    ctx.font = '700 22px DM, sans-serif';
    ctx.fillStyle = '#fff8dc';
    if (note) ctx.fillText(note, 0, 166, 480);
    ctx.restore();

    const crestY = note ? 39 : 54;
    flower(480, crestY, 13, '#ffc347');
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(480, crestY);
      ctx.scale(side, 1);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.bezierCurveTo(41, -13, 53, 9, 81, 0);
      ctx.stroke();
      ellipse(89, 0, 2.3, 2.3, gold);
      ctx.restore();
    }
    ctx.strokeStyle = '#ffdf85c2';
    ctx.lineWidth = 1.35;
    ctx.strokeRect(13, 13, 934, 514);
    ctx.strokeStyle = '#fff7cc73';
    ctx.lineWidth = .65;
    ctx.strokeRect(17, 17, 926, 506);

    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode your Sankranti postcard.'));
      }, 'image/png');
    });
  };
}
