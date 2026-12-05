import assert from 'node:assert/strict';
import { weave } from '../domain/weave.js';
import { texture } from '../domain/texture.js';
import { pyramid } from '../domain/pyramid.js';
import { address } from '../domain/address.js';
import { bilinear } from '../domain/bilinear.js';
import { defaultSettings, view } from '../domain/view.js';
import { inspect } from '../domain/pick.js';
import { render } from '../domain/render.js';
import { anisotropic, planAniso, MAX_ANISOTROPY } from '../domain/anisotropic.js';
import { encodeLight } from '../domain/light-transfer.js';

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
  aniso() {
    const sample = inspect(camera({ filter: 'aniso' }), levels, 64, 27);
    assert(sample.plan.samples >= 1 && sample.plan.samples <= MAX_ANISOTROPY);
    assert(sample.plan.level >= 0 && sample.plan.level < levels.length);
    assert(sample.color.every(channel => Number.isFinite(channel) && channel >= 0 && channel <= 1));
    const rgba = render(camera({ filter: 'aniso' }), levels);
    const index = (27 * 128 + 64) * 4;
    for (let c = 0; c < 3; c++) assert.equal(rgba[index + c], Math.round(encodeLight(sample.color[c])));
    const mip = inspect(camera({ filter: 'mip' }), levels, 64, 27);
    assert.notDeepEqual(sample.color, mip.color);
    return { samples: sample.plan.samples, level: sample.plan.level, angle: Math.round(sample.footprint.ellipse.angle * 180 / Math.PI) };
  },
  anisomag() {
    const sample = inspect(camera({ filter: 'aniso', pitch: 8, scale: .2 }), levels, 64, 79);
    assert(sample.footprint.ellipse.minor < 1);
    assert.equal(sample.plan.samples, 1);
    assert.equal(sample.plan.level, 0);
    const linear = inspect(camera({ filter: 'linear', pitch: 8, scale: .2 }), levels, 64, 79);
    assert.deepEqual(sample.color, linear.color);
    return { samples: sample.plan.samples, minor: sample.footprint.ellipse.minor };
  },
  anisorot() {
    const base = inspect(camera({ filter: 'aniso' }), levels, 64, 27);
    const turned = inspect(camera({ filter: 'aniso', rotation: 90 }), levels, 64, 27);
    // 纹理坐标旋转下 Gram 矩阵不变，故纹理空间椭圆角度相同；主轴在世界 UV 空间应随之转 90°。
    const worldDir = (sample, rotation) => {
      const angle = sample.footprint.ellipse.angle + rotation * Math.PI / 180;
      return [Math.cos(angle), Math.sin(angle)];
    };
    const d0 = worldDir(base, 0), d90 = worldDir(turned, 90);
    const error = Math.hypot(d90[0] + d0[1], d90[1] - d0[0]);
    assert(error < 1e-12);
    assert.notDeepEqual(turned.color, base.color);
    const degrees = vector => Math.round(((Math.atan2(vector[1], vector[0]) * 180 / Math.PI % 180) + 180) % 180);
    return { baseWorldAngle: degrees(d0), turnedWorldAngle: degrees(d90) };
  },
  anisostable() {
    const probes = [[[256, 0.5], [0.5, 256]], [[1e-9, 0], [0, 1e-9]], [[0, 0], [0, 0]], [[512, 511], [511, 512]]];
    for (const mode of ['repeat', 'clamp']) for (const [dx, dy] of probes) {
      const plan = planAniso(dx, dy, levels.length);
      assert(plan.samples >= 1 && plan.samples <= MAX_ANISOTROPY);
      assert(Number.isFinite(plan.span) && Number.isFinite(plan.angle) && plan.level >= 0 && plan.level < levels.length);
      const color = anisotropic(levels, .37, .61, mode, plan);
      assert(color.length === 3 && color.every(channel => Number.isFinite(channel) && channel >= 0 && channel <= 1));
    }
    return '极端足迹下无 NaN，工作量受限';
  },
};
const id = process.argv[2];
if (id && !(id in cases)) throw new Error('未知演示场景。');
console.log(JSON.stringify(Object.fromEntries((id ? [id] : Object.keys(cases)).map(key => [key,cases[key]()]))));
