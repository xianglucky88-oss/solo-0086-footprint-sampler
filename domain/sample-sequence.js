// 像素内部的确定性取样偏移序列。
//
// 第 1 轮固定取像素中心 (0.5, 0.5)，因此第一轮累积结果与历史的
// 单次中心采样渲染完全一致；之后使用双基数 Halton 低差异序列，
// 逐轮把取样点铺到像素内部的不同分层位置。
//
// 序列只依赖轮次编号，不使用随机数、时间或像素坐标，所以同一
// 场景与取样设置下，从头做到同一轮必然得到完全相同的图。

function radicalInverse(base, index) {
  let result = 0;
  let scale = 1;
  while (index > 0) {
    scale /= base;
    result += (index % base) * scale;
    index = Math.floor(index / base);
  }
  return result;
}

export function sampleOffset(round) {
  if (!Number.isInteger(round) || round < 1) {
    throw new Error('取样轮次必须是不小于 1 的整数。');
  }
  if (round === 1) return Object.freeze({ fx: 0.5, fy: 0.5 });
  const index = round - 1;
  return Object.freeze({
    fx: radicalInverse(2, index),
    fy: radicalInverse(3, index),
  });
}

// 前若干轮的偏移，便于演示与测试核对覆盖顺序。
export function sampleSequence(count) {
  if (!Number.isInteger(count) || count < 0) throw new Error('取样数量必须是非负整数。');
  return Array.from({ length: count }, (_, i) => sampleOffset(i + 1));
}
