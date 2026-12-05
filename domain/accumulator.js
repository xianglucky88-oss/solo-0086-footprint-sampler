import { shade } from './shade.js';
import { encodeLight } from './light-transfer.js';
import { sampleOffset } from './sample-sequence.js';

// 逐轮累积采样器。
//
// 每一轮为每个像素在像素内部的确定性位置上取一次真实样本
// （位置由 sample-sequence 给出），样本颜色始终是线性光空间的值。
// 累积均值在线性光空间计算，只有写入输出图像时才做 sRGB 编码，
// 与项目“不在 sRGB 编码值上直接平均”的规则一致。
//
// 状态完全由 camera 与 levels 固定的场景决定；场景（镜头参数、
// 过滤方式、材质数据）改变时应丢弃本对象并重新创建。

function assertPixel(camera, x, y) {
  if (![x, y].every(Number.isInteger) || x < 0 || x >= camera.width || y < 0 || y >= camera.height) {
    throw new Error('像素坐标不在画布内。');
  }
}

export function createAccumulator(camera, levels) {
  const width = camera.width;
  const height = camera.height;
  const pixelCount = width * height;
  const sums = new Float64Array(pixelCount * 3);
  const rgba = new Uint8ClampedArray(pixelCount * 4);
  for (let i = 0; i < pixelCount; i++) rgba[i * 4 + 3] = 255;

  let round = 0;

  function compose() {
    for (let i = 0; i < pixelCount; i++) {
      const c = i * 3;
      const o = i * 4;
      rgba[o] = encodeLight(sums[c] / round);
      rgba[o + 1] = encodeLight(sums[c + 1] / round);
      rgba[o + 2] = encodeLight(sums[c + 2] / round);
      rgba[o + 3] = 255;
    }
  }

  // 增加一轮：每个像素在该轮的确定性子像素位置上取一次样并累加。
  function addRound() {
    round += 1;
    const offset = sampleOffset(round);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const color = shade(camera, levels, x + offset.fx, y + offset.fy).color;
        const c = (y * width + x) * 3;
        sums[c] += color[0];
        sums[c + 1] += color[1];
        sums[c + 2] += color[2];
      }
    }
    compose();
    return round;
  }

  // 当前轮次下某像素的线性光平均 RGB。
  function averageAt(x, y) {
    assertPixel(camera, x, y);
    if (round === 0) throw new Error('尚未完成任何取样轮次。');
    const c = (y * width + x) * 3;
    return [sums[c] / round, sums[c + 1] / round, sums[c + 2] / round];
  }

  // 取回某一轮在该像素上的那一次真实取样记录（位置、UV、足迹、颜色）。
  // 序列与场景均不可变，因此重算结果与当时累加进均值的样本逐值一致。
  function sampleAt(x, y, roundIndex) {
    assertPixel(camera, x, y);
    if (!Number.isInteger(roundIndex) || roundIndex < 1 || roundIndex > round) {
      throw new Error('取样编号不在已完成的轮次范围内。');
    }
    const offset = sampleOffset(roundIndex);
    const result = shade(camera, levels, x + offset.fx, y + offset.fy);
    return {
      round: roundIndex,
      x,
      y,
      fx: offset.fx,
      fy: offset.fy,
      sx: x + offset.fx,
      sy: y + offset.fy,
      ...result,
    };
  }

  function reset() {
    round = 0;
    sums.fill(0);
    for (let i = 0; i < pixelCount; i++) {
      const o = i * 4;
      rgba[o] = 0;
      rgba[o + 1] = 0;
      rgba[o + 2] = 0;
      rgba[o + 3] = 255;
    }
  }

  return {
    get round() { return round; },
    get width() { return width; },
    get height() { return height; },
    rgba,
    addRound,
    averageAt,
    sampleAt,
    reset,
  };
}
