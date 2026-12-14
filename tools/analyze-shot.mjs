import fs from 'node:fs';
import { PNG } from 'pngjs';

const file = process.argv[2];
const png = PNG.sync.read(fs.readFileSync(file));
const { width: w, height: h, data } = png;

function px(x, y) {
  const i = (y * w + x) * 4;
  return [data[i], data[i + 1], data[i + 2]];
}
function hex(c) {
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

let sum = 0, n = 0;
const vals = [];
let woodN = 0, brightN = 0;
let minX = w, maxX = -1, minY = h, maxY = -1;
let wsum = [0, 0, 0, 0];
for (let y = 0; y < h; y += 2) {
  for (let x = 0; x < w; x += 2) {
    const c = px(x, y);
    const l = lum(c);
    sum += l; n++; vals.push(l);
    const mx = Math.max(...c), mn = Math.min(...c);
    const sat = mx === 0 ? 0 : (mx - mn) / mx;
    // warm wood-ish pixels: noticeable red dominance and mid brightness
    if (c[0] > 60 && c[0] - c[2] > 18 && sat > 0.18) {
      woodN++; wsum[0] += c[0]; wsum[1] += c[1]; wsum[2] += c[2];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    if (l > 200) brightN++;
  }
}
vals.sort((a, b) => a - b);
const q = (p) => vals[Math.floor(vals.length * p)].toFixed(0);

console.log('size', w + 'x' + h);
console.log('luma mean', (sum / n).toFixed(1), 'p5', q(0.05), 'p50', q(0.5), 'p95', q(0.95), 'bright>200', (100 * brightN / n).toFixed(2) + '%');
console.log('wood px', (100 * woodN / n).toFixed(1) + '%', 'mean', hex(wsum.slice(0, 3).map((v) => Math.round(v / Math.max(1, woodN)))));
if (maxX >= 0) {
  console.log('wood bbox x', (minX / w).toFixed(3) + '-' + (maxX / w).toFixed(3),
    'y', (minY / h).toFixed(3) + '-' + (maxY / h).toFixed(3));
} else {
  console.log('wood bbox: none');
}
const pts = {
  topLeft: [0.08, 0.08], topRight: [0.92, 0.08], center: [0.5, 0.5],
  leftOfGate: [0.28, 0.5], middleRight: [0.72, 0.5], bottom: [0.5, 0.92],
};
for (const [k, [fx, fy]] of Object.entries(pts)) {
  console.log('sample', k.padEnd(12), hex(px(Math.floor(fx * (w - 1)), Math.floor(fy * (h - 1)))));
}
