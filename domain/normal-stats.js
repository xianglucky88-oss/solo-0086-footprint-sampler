// LEAN 斜率统计量：把法线重新解释为高度场斜率 (sx, sy) 的分布，
// 记录一阶矩 E[s] 与二阶中心矩 Cov[s]，而不是把法线向量当颜色平均。
//
// 关键性质：
//   1. 一个远处像素罩住等量的左右相反斜面时，E[s] 对称抵消为 0，
//      但二阶矩保留 s²，因此既不会偏向任一侧，也不会凭空变平或冒出亮线；
//   2. 统计量是线性可加量，盒式降采样与三线性混合都在斜率矩空间进行；
//   3. 法线是方向数据，构造与过滤全程保持线性，绝不走 sRGB 编解码。

export function slopesFromNormal(nx, ny, nz) {
  // n = normalize(-sx, 1, -sy) => sx = -nx/ny, sy = -nz/ny。
  if (ny <= 1e-8) return [0, 0];
  return [-nx / ny, -nz / ny];
}

// 从一张线性法线纹素表构造第 0 级统计量，每纹素 5 个量：
// E[sx], E[sy], E[sx²], E[sy²], E[sx·sy]。
export function statsLevel(width, height, normals) {
  const stats = new Float32Array(width * height * 5);
  for (let p = 0; p < width * height; p++) {
    const [sx, sy] = slopesFromNormal(normals[p * 3], normals[p * 3 + 1], normals[p * 3 + 2]);
    const o = p * 5;
    stats[o] = sx; stats[o + 1] = sy;
    stats[o + 2] = sx * sx; stats[o + 3] = sy * sy; stats[o + 4] = sx * sy;
  }
  return { width, height, stats };
}

// 由原始矩还原一阶均值与协方差矩阵。
export function moments(level, index) {
  const o = index * 5;
  const sx = level.stats[o], sy = level.stats[o + 1];
  const sxx = level.stats[o + 2], syy = level.stats[o + 3], sxy = level.stats[o + 4];
  return {
    mean: [sx, sy],
    cov: [[sxx - sx * sx, sxy - sx * sy], [sxy - sx * sy, syy - sy * sy]],
  };
}

// 面积加权盒式降采样：线性统计量直接按覆盖面积累加，奇数边的末端纹素同样计入。
export function nextStatsLevel(level) {
  const width = Math.max(1, Math.floor(level.width / 2));
  const height = Math.max(1, Math.floor(level.height / 2));
  const stats = new Float32Array(width * height * 5);
  const fx = level.width / width, fy = level.height / height;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const left = x * fx, right = (x + 1) * fx, top = y * fy, bottom = (y + 1) * fy;
    let weightSum = 0;
    const acc = new Float32Array(5);
    for (let row = Math.floor(top); row < Math.min(level.height, Math.ceil(bottom)); row++) {
      for (let col = Math.floor(left); col < Math.min(level.width, Math.ceil(right)); col++) {
        const weight =
          (Math.min(right, col + 1) - Math.max(left, col)) *
          (Math.min(bottom, row + 1) - Math.max(top, row)) / (fx * fy);
        weightSum += weight;
        const from = (row * level.width + col) * 5;
        for (let k = 0; k < 5; k++) acc[k] += level.stats[from + k] * weight;
      }
    }
    const to = (y * width + x) * 5;
    for (let k = 0; k < 5; k++) stats[to + k] = acc[k] / weightSum;
  }
  return { width, height, stats };
}

export function statsPyramid(level) {
  const levels = [level];
  while (levels.at(-1).width > 1 || levels.at(-1).height > 1) levels.push(nextStatsLevel(levels.at(-1)));
  return levels;
}
