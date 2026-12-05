import { address } from './address.js';

// 统计量纹理每纹素 5 通道，沿用与颜色纹理相同的寻址语义（平铺/贴边）。
export function statsTexel(level, x, y, mode) {
  const col = address(x, level.width, mode);
  const row = address(y, level.height, mode);
  // 必须返回独立拷贝：lerp 会把结果再次参与插值，视图会在小级别寻址时自覆盖。
  return Float32Array.from(level.stats.subarray((row * level.width + col) * 5, (row * level.width + col) * 5 + 5));
}

function lerp(a, b, t) {
  const out = new Float32Array(5);
  for (let k = 0; k < 5; k++) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

export function statsBilinear(level, u, v, mode) {
  const x = u * level.width - 0.5, y = v * level.height - 0.5;
  const col = Math.floor(x), row = Math.floor(y), tx = x - col, ty = y - row;
  const upper = lerp(statsTexel(level, col, row, mode), statsTexel(level, col + 1, row, mode), tx);
  const lower = lerp(statsTexel(level, col, row + 1, mode), statsTexel(level, col + 1, row + 1, mode), tx);
  return lerp(upper, lower, ty);
}

export function statsTrilinear(levels, u, v, mode, choice) {
  const low = statsBilinear(levels[choice.lower], u, v, mode);
  if (!choice.fraction) return low;
  return lerp(low, statsBilinear(levels[choice.upper], u, v, mode), choice.fraction);
}

// 把 5 个原始矩还原为均值与协方差，并对协方差做半正定与基底粗糙度保护。
export function toMoments(raw, roughnessFloor) {
  const [mx, my, sxx, syy, sxy] = raw;
  let cxx = sxx - mx * mx, cyy = syy - my * my, cxy = sxy - mx * my;
  cxx = Math.max(roughnessFloor, cxx);
  cyy = Math.max(roughnessFloor, cyy);
  const limit = Math.sqrt(cxx * cyy);
  cxy = Math.min(limit, Math.max(-limit, cxy));
  return { mean: [mx, my], cov: [[cxx, cxy], [cxy, cyy]] };
}
