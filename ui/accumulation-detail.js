import { encodeLight } from '../domain/light-transfer.js';

const linear = value => value.toFixed(6);
const fixed2 = value => value.toFixed(2);

function colorLine(color) {
  const srgb = color.map(value => Math.round(encodeLight(value)));
  return `线性 RGB (${color.map(linear).join(', ')}) · sRGB (${srgb.join(', ')})`;
}

// 累积模式下点选像素后的证据文本：
// 先给当前轮次的线性光平均，再给用户正在查看的某一次真实取样。
export function describeAccumulation({ x, y, round, k, average, sample }) {
  const lines = [
    `像素 (${x}, ${y}) · 已完成 ${round} 轮，每像素 ${round} 次确定性取样`,
    `当前线性光平均 ${colorLine(average)}`,
    `取样 #${k}/${round} · 像素内位置 (${sample.fx.toFixed(3)}, ${sample.fy.toFixed(3)}) · 射线坐标 (${sample.sx.toFixed(3)}, ${sample.sy.toFixed(3)})`,
  ];
  if (sample.point) {
    const { point, footprint, level } = sample;
    const pair = tuple => tuple.map(fixed2).join(', ');
    lines.push(`该样 UV (${pair([point.u, point.v])}) · ${colorLine(sample.color)}`);
    lines.push(`足迹 X (${pair(footprint.dx)}) · Y (${pair(footprint.dy)})`);
    lines.push(`面积 ${footprint.area.toFixed(2)} 纹素² · MIP ${level.lower} / ${level.upper} · 混合 ${level.fraction.toFixed(2)}`);
  } else {
    lines.push(`该样未命中平面（天空）· ${colorLine(sample.color)}`);
  }
  return lines.join('\n');
}
