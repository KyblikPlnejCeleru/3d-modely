import fs from 'node:fs';
import { PNG } from 'pngjs';

const glb = fs.readFileSync('assets/brana.glb');
const magic = glb.readUInt32LE(0);
const len = glb.readUInt32LE(8);
const jsonLen = glb.readUInt32LE(12);
const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8'));
console.log('magic', magic.toString(16), 'len', len, 'size', glb.length);
console.log('generator', json.asset.generator);
console.log('nodes', json.nodes.length, 'meshes', json.meshes.length,
  'materials', json.materials.length, 'images', (json.images || []).length,
  'textures', (json.textures || []).length);
console.log('materials:', json.materials.map(m => m.name).join(', '));
console.log('images:', json.images.map(i => i.mimeType + ' ' + i.bufferView));
const bv = json.bufferViews[json.images[0].bufferView];
console.log('image bytes', bv.byteLength);
const names = json.nodes.map(n => n.name);
console.log('node names sample', names.slice(0, 6).join(', '), '...');
let tris = 0;
for (const m of json.meshes) for (const p of m.primitives) {
  const acc = json.accessors[p.indices];
  tris += acc.count / 3;
}
console.log('triangles', tris);
const pos = json.meshes[0].primitives[0].attributes.POSITION;
console.log('attrs', Object.keys(json.meshes[0].primitives[0].attributes).join(','));
// overall bbox from accessor min/max
let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
for (const m of json.meshes) for (const p of m.primitives) {
  const a = json.accessors[p.attributes.POSITION];
  for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], a.min[i]); mx[i] = Math.max(mx[i], a.max[i]); }
}
console.log('bbox (gltf/Y-up, meters) min', mn.map(v => v.toFixed(2)), 'max', mx.map(v => v.toFixed(2)));

const png = PNG.sync.read(fs.readFileSync(process.env.TEMP + '/opencode/brana_atlas.png'));
let n = 0, r = 0, g = 0, b = 0, sat = 0, bright = 0;
for (let i = 0; i < png.data.length; i += 4) {
  const R = png.data[i], G = png.data[i + 1], B = png.data[i + 2];
  if (R === 89 && G === 71 && B === 54) continue; // generated_color fallback
  n++; r += R; g += G; b += B;
  const mx2 = Math.max(R, G, B), mn2 = Math.min(R, G, B);
  sat += (mx2 - mn2);
  if (mx2 > 90) bright++;
}
console.log(`atlas ${png.width}x${png.height} islands px ${n} mean rgb ${(r / n) | 0},${(g / n) | 0},${(b / n) | 0} sat ${(sat / n).toFixed(1)} bright ${(100 * bright / n).toFixed(1)}%`);
