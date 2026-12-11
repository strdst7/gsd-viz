const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'sample_themes');
const files = fs.readdirSync(dir);

for (const file of files) {
  if (!file.endsWith('.html') && !file.endsWith('.md')) continue;
  const content = fs.readFileSync(path.join(dir, file), 'utf8');
  console.log('====================================');
  console.log('FILE: ' + file);
  
  const googleFonts = content.match(/fonts\.googleapis\.com\/css2\?family=([^"']+)/);
  if (googleFonts) console.log('  Google Fonts:', decodeURIComponent(googleFonts[1]));

  const clipPaths = [...content.matchAll(/clip-path:\s*([^;]+);/g)].map(m => m[1].trim());
  if (clipPaths.length > 0) {
    console.log('  Clip-paths (' + clipPaths.length + '):', [...new Set(clipPaths)].slice(0, 5));
  }

  const borderRadii = [...content.matchAll(/border-radius:\s*([^;]+);/g)].map(m => m[1].trim());
  if (borderRadii.length > 0) {
    console.log('  Border Radii:', [...new Set(borderRadii)].slice(0, 5));
  }

  const traits = [];
  if (/scanline/i.test(content)) traits.push('scanlines');
  if (/crt/i.test(content)) traits.push('crt');
  if (/grid/i.test(content)) traits.push('grid');
  if (/crosshair|caliper/i.test(content)) traits.push('crosshair/calipers');
  if (/bevel|inset|outset/i.test(content)) traits.push('bevels/3d-borders');
  if (/knob|fader|vu-meter|meter/i.test(content)) traits.push('meters/knobs/faders');
  if (/led|phosphor/i.test(content)) traits.push('led/phosphor');
  if (/chamfer|cut-corner|notch|polygon/i.test(content)) traits.push('chamfer/polygons');
  if (/stamp|watermark/i.test(content)) traits.push('stamps');
  if (/tactile|toggle|switch/i.test(content)) traits.push('switches/toggles');
  console.log('  Traits:', traits.join(', '));
}
