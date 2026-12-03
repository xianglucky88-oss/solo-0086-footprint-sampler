import { encodeLight } from '../domain/light-transfer.js';

export function describe(sample) {
  if (!sample.point) return `(${sample.x}, ${sample.y}) 属于背景。`;
  const { point, footprint, level, color } = sample;
  const pair = tuple => tuple.map(value => value.toFixed(2)).join(', ');
  return `UV (${pair([point.u, point.v])}) · RGB (${color.map(value => Math.round(encodeLight(value))).join(', ')})\n足迹 X (${pair(footprint.dx)}) · Y (${pair(footprint.dy)})\n面积 ${footprint.area.toFixed(2)} 纹素² · MIP ${level.lower} / ${level.upper} · 混合 ${level.fraction.toFixed(2)}`;
}
