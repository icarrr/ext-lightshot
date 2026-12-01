import assert from 'node:assert/strict';
import { cropBox } from './crop.js';
assert.deepEqual(cropBox({ x: 10, y: 20, w: 100, h: 50 }, 1000, 1000, 800), { x: 10, y: 20, w: 100, h: 50 });
assert.deepEqual(cropBox({ x: 10, y: 20, w: 100, h: 50 }, 1000, 2000, 1600), { x: 20, y: 40, w: 200, h: 100 }); // retina
assert.deepEqual(cropBox({ x: 950, y: 790, w: 100, h: 50 }, 1000, 1000, 800), { x: 950, y: 790, w: 50, h: 10 }); // clamped
console.log('crop ok');
