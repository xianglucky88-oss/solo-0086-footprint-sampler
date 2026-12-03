import assert from 'node:assert/strict';
import { weave } from '../domain/weave.js';
import { texture } from '../domain/texture.js';
import { pyramid } from '../domain/pyramid.js';
import { address } from '../domain/address.js';
import { bilinear } from '../domain/bilinear.js';
import { defaultSettings, view } from '../domain/view.js';
import { inspect } from '../domain/pick.js';
import { render } from '../domain/render.js';

const levels = pyramid(weave());
const camera = (overrides = {}) => view(128, 80, { ...defaultSettings, ...overrides });
const cases = {
  pyramid() { assert.deepEqual(levels.map(row => row.width),[96,48,24,12,6,3,1]); return levels.map(row => row.width); },
  odd() { const input = texture(3,1,[0,0,0,255,0,0,0,255,255,255,255,255]); const value = pyramid(input).at(-1).pixels[0]; assert(Math.abs(value - 1/3) < 1e-6); return value; },
  address() { assert.equal(address(-1,8,'repeat'),7); assert.equal(address(-1,8,'clamp'),0); return address(8,8,'repeat'); },
  linear() { const input = texture(2,1,[0,0,0,255,255,255,255,255]); assert.equal(bilinear(input,.5,.5,'clamp')[0],.5); return bilinear(input,0,.5,'repeat')[0]; },
  background() { const sample = inspect(camera({pitch:8}),levels,4,1); assert.equal(sample.point,null); return sample.color; },
  footprint() { const close = inspect(camera(),levels,64,75), far = inspect(camera(),levels,64,20); assert(far.footprint.major > close.footprint.major); return [close.footprint.major,far.footprint.major]; },
  lod() { const sample = inspect(camera(),levels,64,27); assert(sample.level.lower >= 1); assert(sample.level.fraction > 0); return sample.level; },
  compare() { const coords=[39,40]; const mip=inspect(camera(),levels,...coords), nearest=inspect(camera({filter:'nearest'}),levels,...coords); assert.notDeepEqual(mip.color,nearest.color); return [mip.color,nearest.color]; },
  render() { const result=render(camera(),levels); assert.equal(result.length,128*80*4); assert.equal(result[3],255); return result.length; },
  bounds() { assert.throws(() => inspect(camera(),levels,128,0)); assert.throws(() => camera({pitch:0})); return '边界保护通过'; },
};
const id = process.argv[2];
if (id && !(id in cases)) throw new Error('未知演示场景。');
console.log(JSON.stringify(Object.fromEntries((id ? [id] : Object.keys(cases)).map(key => [key,cases[key]()]))));
