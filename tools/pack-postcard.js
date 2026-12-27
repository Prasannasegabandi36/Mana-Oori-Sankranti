// Refresh the offline image bundle after editing the sprites or courtyard.
const fs = require('node:fs');
const paths = ['village.webp','bloom.svg','tara.svg',
  ...fs.readdirSync('assets/people').sort().filter(x=>x.endsWith('.svg')).map(x=>'people/'+x)
];
const images = Object.fromEntries(paths.map(path => {
  const mime=path.endsWith('.svg')?'svg+xml':'webp';
  return [path,'data:image/'+mime+';base64,'+fs.readFileSync('assets/'+path).toString('base64')];
}));
fs.writeFileSync('assets/postcard-sources.js','window.postcardSources='+JSON.stringify(images)+';\n');
