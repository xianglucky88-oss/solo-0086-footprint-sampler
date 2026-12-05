import assert from 'node:assert/strict';
import { weave } from '../domain/weave.js';
import { texture } from '../domain/texture.js';
import { pyramid } from '../domain/pyramid.js';
import { address } from '../domain/address.js';
import { bilinear } from '../domain/bilinear.js';
import { defaultSettings, view } from '../domain/view.js';
import { inspect } from '../domain/pick.js';
import { render } from '../domain/render.js';
import { normalMaterial } from '../domain/normal-material.js';
import { normalMaterialPack, lightDirection, diffuseFromMoments } from '../domain/normal-light.js';
import { statsLevel, statsPyramid, moments } from '../domain/normal-stats.js';

const levels = pyramid(weave());
const camera = (overrides = {}) => view(128, 80, { ...defaultSettings, ...overrides });

// 法线材质与它的颜色/统计量金字塔。
const material = normalMaterial();
const pack = normalMaterialPack(material);
const nCam = (overrides = {}) => camera({ azimuth: 90, elevation: 8, ...overrides });

const cases = {
  pyramid() { assert.deepEqual(levels.map(row => row.width), [96, 48, 24, 12, 6, 3, 1]); return levels.map(row => row.width); },
  odd() { const input = texture(3, 1, [0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255]); const value = pyramid(input).at(-1).pixels[0]; assert(Math.abs(value - 1 / 3) < 1e-6); return value; },
  address() { assert.equal(address(-1, 8, 'repeat'), 7); assert.equal(address(-1, 8, 'clamp'), 0); return address(8, 8, 'repeat'); },
  linear() { const input = texture(2, 1, [0, 0, 0, 255, 255, 255, 255, 255]); assert.equal(bilinear(input, .5, .5, 'clamp')[0], .5); return bilinear(input, 0, .5, 'repeat')[0]; },
  background() { const sample = inspect(camera({ pitch: 8 }), levels, 4, 1); assert.equal(sample.point, null); return sample.color; },
  footprint() { const close = inspect(camera(), levels, 64, 75), far = inspect(camera(), levels, 64, 20); assert(far.footprint.major > close.footprint.major); return [close.footprint.major, far.footprint.major]; },
  lod() { const sample = inspect(camera(), levels, 64, 27); assert(sample.level.lower >= 1); assert(sample.level.fraction > 0); return sample.level; },
  compare() { const coords = [39, 40]; const mip = inspect(camera(), levels, ...coords), nearest = inspect(camera({ filter: 'nearest' }), levels, ...coords); assert.notDeepEqual(mip.color, nearest.color); return [mip.color, nearest.color]; },
  render() { const result = render(camera(), levels); assert.equal(result.length, 128 * 80 * 4); assert.equal(result[3], 255); return result.length; },
  bounds() { assert.throws(() => inspect(camera(), levels, 128, 0)); assert.throws(() => camera({ pitch: 0 })); return '边界保护通过'; },

  // ---- 法线贴图缩小光照专项 ----
  // 方向是线性数据：统计量金字塔逐级生成，末端 1 纹素仍保留棱纹的二阶矩。
  normalPyramid() {
    const base = statsLevel(material.width, material.height, material.normals);
    const stats = statsPyramid(base);
    assert.deepEqual(stats.map(row => row.width), [96, 48, 24, 12, 6, 3, 1]);
    const far = moments(stats.at(-1), 0);
    assert(far.cov[0][0] > 0.05, '末端纹素必须保留斜面方差，不能退化为平坦');
    return far.cov[0][0];
  },
  // 近处相反斜面各按自己朝向受光：光从 +x 来时，朝 +x 的斜面最亮、反向斜面背光为 0，平坦居中。
  normalNear() {
    const light = lightDirection(90, 8);
    const tight = [[0.02, 0], [0, 0.02]];
    const lit = diffuseFromMoments([-0.466, 0], tight, light);
    const flat = diffuseFromMoments([0, 0], tight, light);
    const back = diffuseFromMoments([0.466, 0], tight, light);
    assert(lit > flat * 1.5, '朝向光的斜面应明显比平坦面亮');
    assert(back < flat * 0.05, '背向光的斜面应几乎不受光（仅余微表面溢散）');
    return { back, flat, lit };
  },
  // 远处不偏向任一侧、不冒亮线：扫描一整行远处棱纹像素，亮度标准差与峰值比都很小。
  normalNoBias() {
    const cam = nCam();
    const values = [];
    for (let x = 10; x < 118; x++) {
      const sample = inspect(cam, pack.colorLevels, x, 12, pack);
      if (sample.point) values.push(sample.normal.diffuse);
    }
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
    assert(sd / mean < 0.01, '左右斜面等权时不得偏向一侧');
    assert(Math.max(...values) / mean < 1.02, '不得凭空冒出亮线');
    return { mean, sd, peak: Math.max(...values) / mean };
  },
  // 灯移到侧面后，棱纹材料与完全平坦材料表现不同（中景足迹小于平坦带，可干净分离）。
  normalMaterialGap() {
    const cam = nCam({ elevation: 15 });
    const flat = inspect(cam, pack.colorLevels, 64, 68, pack);
    const ridge = inspect(cam, pack.colorLevels, 64, 52, pack);
    assert(flat.normal.cov[0][0] <= 0.021, '平坦带方差应只剩基底粗糙度');
    assert(ridge.normal.cov[0][0] > 0.05, '棱纹带应保留显著方差');
    assert(ridge.normal.diffuse > flat.normal.diffuse, '侧光下棱纹整体受光应强于平坦面');
    return { flat: flat.normal.diffuse, ridge: ridge.normal.diffuse };
  },
  // 平均法线丢弃二阶矩后，远处掠射侧光会把棱纹误判得更暗；LEAN 保留整体受光。
  normalLeanBeatsMean() {
    const lean = inspect(nCam(), pack.colorLevels, 30, 8, pack);
    const meanOnly = inspect(nCam({ lighting: 'mean' }), pack.colorLevels, 30, 8, pack);
    assert(lean.normal.cov[0][0] > 0.1, 'LEAN 远处保留协方差');
    assert(lean.normal.diffuse > meanOnly.normal.diffuse, 'LEAN 受光应强于退化为平均法线的结果');
    return { lean: lean.normal.diffuse, mean: meanOnly.normal.diffuse };
  },
  // 三线性在两级间平滑；硬切 MIP 在跨越级边界时出现可测的跳动。
  normalHardMip() {
    const gaps = [];
    for (let pitch = 20; pitch <= 40; pitch += 2) {
      const tri = inspect(nCam({ pitch }), pack.colorLevels, 64, 12, pack);
      const hard = inspect(nCam({ pitch, hardMip: true }), pack.colorLevels, 64, 12, pack);
      if (tri.point && hard.point) gaps.push(Math.abs(tri.normal.diffuse - hard.normal.diffuse));
    }
    assert(Math.max(...gaps) > 0.005, '硬切应在级边界产生跳动，三线性则平滑');
    return Math.max(...gaps);
  },
  // 把方向通道误当 sRGB 亮度会改变结果，证明通道语义必须按方向处理。
  normalNotColor() {
    const lean = inspect(nCam(), pack.colorLevels, 30, 8, pack);
    const wrong = inspect(nCam({ lighting: 'srgb' }), pack.colorLevels, 30, 8, pack);
    assert.notEqual(lean.normal.diffuse, wrong.normal.diffuse);
    return { lean: lean.normal.diffuse, srgbMisuse: wrong.normal.diffuse };
  },
  // 点选远处像素能读到最终线性亮度与 sRGB 亮暗，且原色仍照常参与渲染。
  normalPickReadout() {
    const sample = inspect(nCam(), pack.colorLevels, 64, 12, pack);
    assert(sample.albedo && sample.normal && sample.color.length === 3);
    const lum = 0.2126 * sample.color[0] + 0.7152 * sample.color[1] + 0.0722 * sample.color[2];
    assert(lum > 0 && lum < 1);
    return { rgb: sample.color, luminance: lum };
  },
};

const id = process.argv[2];
if (id && !(id in cases)) throw new Error('未知演示场景。');
const selected = id ? [id] : Object.keys(cases);
console.log(JSON.stringify(Object.fromEntries(selected.map(key => [key, cases[key]()]))));
