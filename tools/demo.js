import assert from 'node:assert/strict';
import { weave } from '../domain/weave.js';
import { texture } from '../domain/texture.js';
import { pyramid } from '../domain/pyramid.js';
import { address } from '../domain/address.js';
import { bilinear } from '../domain/bilinear.js';
import { shade } from '../domain/shade.js';
import { sampleOffset } from '../domain/sample-sequence.js';
import { createAccumulator } from '../domain/accumulator.js';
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
  sequence() {
    const first = sampleOffset(1);
    assert.deepEqual(first, { fx: .5, fy: .5 });
    const points = Array.from({ length: 32 }, (_, i) => sampleOffset(i + 1));
    assert(points.every(o => o.fx >= 0 && o.fx < 1 && o.fy >= 0 && o.fy < 1));
    assert.equal(new Set(points.map(o => `${o.fx},${o.fy}`)).size, 32);
    assert.throws(() => sampleOffset(0));
    return points.slice(0, 6).map(o => [Number(o.fx.toFixed(3)), Number(o.fy.toFixed(3))]);
  },
  accumulate() {
    const cam = camera();
    const rounds = 16, [x, y] = [64, 40];
    const acc = createAccumulator(cam, levels);
    for (let i = 0; i < rounds; i++) acc.addRound();
    // 同样场景与设置从头做到同一轮，图像逐像素相同。
    const replay = createAccumulator(cam, levels);
    for (let i = 0; i < rounds; i++) replay.addRound();
    assert.deepEqual(acc.rgba, replay.rgba);
    // 第一轮就是历史的像素中心单次渲染。
    const first = createAccumulator(cam, levels);
    first.addRound();
    assert.deepEqual(first.rgba, render(cam, levels));
    // 面板给出的线性光平均等于各轮真实样本在线性空间的均值。
    const manual = [0, 0, 0];
    for (let k = 1; k <= rounds; k++) {
      const o = sampleOffset(k);
      const color = shade(cam, levels, x + o.fx, y + o.fy).color;
      for (let c = 0; c < 3; c++) manual[c] += color[c] / rounds;
    }
    const average = acc.averageAt(x, y);
    average.forEach((value, c) => assert(Math.abs(value - manual[c]) < 1e-12));
    // 可复查其中一次真实取样的位置与颜色，且与累加所用样本一致。
    const sample = acc.sampleAt(x, y, 7);
    const offset = sampleOffset(7);
    assert.equal(sample.fx, offset.fx); assert.equal(sample.fy, offset.fy);
    assert.deepEqual(sample.color, shade(cam, levels, x + offset.fx, y + offset.fy).color);
    assert.throws(() => acc.sampleAt(x, y, rounds + 1));
    // 调镜头或换过滤方式属于新场景，新累积的首轮画面应当不同。
    const moved = createAccumulator(camera({ pitch: 45 }), levels); moved.addRound();
    const switched = createAccumulator(camera({ filter: 'nearest' }), levels); switched.addRound();
    assert(!Buffer.from(moved.rgba).equals(Buffer.from(first.rgba)));
    assert(!Buffer.from(switched.rgba).equals(Buffer.from(first.rgba)));
    return { rounds, pixel: [x, y], linearAverage: average.map(v => Number(v.toFixed(6))), sample7: { position: [Number(sample.fx.toFixed(4)), Number(sample.fy.toFixed(4))], linearRGB: sample.color.map(v => Number(v.toFixed(4))) }, deterministic: true };
  },
  bounds() { assert.throws(() => inspect(camera(),levels,128,0)); assert.throws(() => camera({pitch:0})); return '边界保护通过'; },
};
const id = process.argv[2];
if (id && !(id in cases)) throw new Error('未知演示场景。');
console.log(JSON.stringify(Object.fromEntries((id ? [id] : Object.keys(cases)).map(key => [key,cases[key]()]))));
