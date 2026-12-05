import { encodeLight } from '../domain/light-transfer.js';

export function describe(sample) {
  if (!sample.point) return `(${sample.x}, ${sample.y}) 属于背景。`;
  const { point, footprint, level, plan, color } = sample;
  const pair = tuple => tuple.map(value => value.toFixed(2)).join(', ');
  const angle = Math.round(((footprint.ellipse.angle * 180 / Math.PI) % 180 + 180) % 180);
  const lines = [
    `UV (${pair([point.u, point.v])}) · RGB (${color.map(value => Math.round(encodeLight(value))).join(', ')})`,
    `足迹 X (${pair(footprint.dx)}) · Y (${pair(footprint.dy)})`,
    `椭圆主轴 ${footprint.ellipse.major.toFixed(2)} 纹素 · 短轴 ${footprint.ellipse.minor.toFixed(2)} 纹素 · 拉长方向 ${angle}° · 面积 ${footprint.area.toFixed(2)} 纹素²`,
  ];
  if (plan) {
    lines.push(`各向异性 · MIP ${plan.level} · 取样点 ${plan.samples} · 主轴跨度 ${plan.span.toFixed(2)} 本级纹素`);
  } else {
    lines.push(`MIP ${level.lower} / ${level.upper} · 混合 ${level.fraction.toFixed(2)}`);
  }
  return lines.join('\n');
}
