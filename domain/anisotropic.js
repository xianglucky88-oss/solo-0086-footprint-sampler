import { bilinear } from './bilinear.js';
import { mix } from './blend.js';
import { ellipseAxes } from './ellipse.js';

// 每像素取样工作量的明确上限：至多 16 个双线性取样点，足迹再长也不增加。
export const MAX_ANISOTROPY = 16;

// 依据足迹椭圆安排各向异性取样：
// 短轴（横向宽度）选出 MIP 级，沿拉长方向在主轴上排若干取样点。
export function planAniso(dx, dy, levelCount) {
  const last = levelCount - 1;
  const axes = ellipseAxes(dx, dy);
  const { major, minor, angle } = axes;
  // 放大或近正视时短轴不到一个纹素：退回第 0 级单点，与双线性近距离过滤相容。
  if (minor <= 1) {
    return { major, minor, angle, level: 0, samples: 1, span: 0 };
  }
  const level = Math.min(last, Math.max(0, Math.round(Math.log2(minor))));
  const scale = 2 ** -level;
  // 拉长比按本级纹素计，并钳到 [1, 上限]，避免退化足迹产生 NaN 或无限工作量。
  const samples = Math.max(1, Math.min(MAX_ANISOTROPY, Math.round(major / minor)));
  return { major, minor, angle, level, samples, span: Math.max(0, (major - minor) * scale) };
}

export function anisotropic(levels, u, v, mode, plan) {
  const texture = levels[plan.level];
  if (plan.samples === 1 || plan.span === 0) return bilinear(texture, u, v, mode);
  const cosine = Math.cos(plan.angle), sine = Math.sin(plan.angle);
  // 主轴方向换算到归一化 UV 空间的单位向量。
  const dirU = cosine / texture.width, dirV = sine / texture.height;
  let color = [0, 0, 0];
  for (let i = 0; i < plan.samples; i++) {
    const offset = plan.span * (i / (plan.samples - 1) - .5);
    const sample = bilinear(texture, u + dirU * offset, v + dirV * offset, mode);
    color = mix(color, sample, 1 / (i + 1));
  }
  return color;
}
