import { encodeLight } from '../domain/light-transfer.js';

const pair = tuple => tuple.map(value => value.toFixed(3)).join(', ');
const luminance = rgb => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];

export function describe(sample) {
  if (!sample.point) return `(${sample.x}, ${sample.y}) 属于背景。`;
  const { point, footprint, level, color, normal, albedo } = sample;
  const lines = [
    `UV (${pair([point.u, point.v])}) · RGB (${color.map(value => Math.round(encodeLight(value))).join(', ')})`,
    `线性亮度 ${luminance(color).toFixed(4)} · sRGB 亮度 ${Math.round(encodeLight(luminance(color)))}`,
    `足迹 X (${pair(footprint.dx)}) · Y (${pair(footprint.dy)})`,
    `面积 ${footprint.area.toFixed(2)} 纹素² · MIP ${level.lower} / ${level.upper} · 混合 ${level.fraction.toFixed(2)}`,
  ];
  if (normal) {
    lines.push(`斜率均值 (${pair(normal.mean)}) · 协方差 (${pair([normal.cov[0][0], normal.cov[1][1]])}, 交叉 ${normal.cov[0][1].toFixed(3)})`);
    lines.push(`漫反射 ${normal.diffuse.toFixed(4)} · 高光 ${normal.specular.toFixed(4)} · 原色亮度 ${luminance(albedo).toFixed(3)}`);
  }
  return lines.join('\n');
}
