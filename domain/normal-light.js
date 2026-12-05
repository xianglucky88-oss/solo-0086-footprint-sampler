// 在斜率分布上积分光照。
// 切线空间约定：法线 n = normalize(-sx, 1, -sy)。
// 平面世界基采用右手 TBN：切线 t 指向世界 +x，副切线 b 指向世界 +z，几何法线 N 指向 +y。
// 因此世界法线 = t·nx + N·ny + b·nz = (nx, ny, nz)。
import { statsTexel, statsBilinear, statsTrilinear, toMoments } from './normal-sample.js';
import { texture } from './texture.js';
import { pyramid } from './pyramid.js';
import { statsLevel, statsPyramid } from './normal-stats.js';

const PI = Math.PI;
const SQRT2 = Math.SQRT2;
// 5 点 Gauss–Hermite（权函数 exp(-x²)），对二维高斯做 25 点确定性积分。
const GH = [
  [-2.020182870456086, 0.0199532420590459],
  [-0.958572464613819, 0.393619323152241],
  [0, 0.945308720482942],
  [0.958572464613819, 0.393619323152241],
  [2.020182870456086, 0.0199532420590459],
];
export const ROUGHNESS_FLOOR = 0.02; // 基底微表面粗糙度方差，远小于棱纹单周期方差（约 0.054），同时避免 NDF 尖峰在单像素内能量爆掉

export function lightDirection(azimuthDeg, elevationDeg) {
  const a = azimuthDeg * PI / 180, e = elevationDeg * PI / 180;
  const ce = Math.cos(e);
  return [Math.sin(a) * ce, Math.sin(e), Math.cos(a) * ce];
}

// 把切线斜率分布的协方差做特征分解，返回主轴方向与标准差，用于按主轴抽样。
function eig2(cov) {
  const [cxx, cxy] = [cov[0][0], cov[0][1]];
  const cyy = cov[1][1];
  const disc = Math.sqrt(Math.max(0, ((cxx - cyy) / 2) ** 2 + cxy ** 2));
  const l1 = Math.max(0, (cxx + cyy) / 2 + disc);
  const l2 = Math.max(0, (cxx + cyy) / 2 - disc);
  const angle = disc > 1e-12 ? 0.5 * Math.atan2(2 * cxy, cxx - cyy) : 0;
  return { ca: Math.cos(angle), sa: Math.sin(angle), s1: Math.sqrt(l1), s2: Math.sqrt(l2) };
}

// 积分漫反射 E[max(0, n·L)] / π。分布对称时结果与相位无关，因此远处不会偏向某一侧。
export function diffuseFromMoments(mean, cov, light) {
  const { ca, sa, s1, s2 } = eig2(cov);
  let sum = 0, weight = 0;
  for (const [z1, w1] of GH) for (const [z2, w2] of GH) {
    const sx = mean[0] + SQRT2 * s1 * (ca * z1 - sa * z2);
    const sy = mean[1] + SQRT2 * s2 * (sa * z1 + ca * z2);
    const inv = 1 / Math.sqrt(1 + sx * sx + sy * sy);
    const nx = -sx * inv, ny = inv, nz = -sy * inv;
    const ndl = Math.max(0, nx * light[0] + ny * light[1] + nz * light[2]);
    const w = w1 * w2;
    sum += w * ndl; weight += w;
  }
  return sum / (weight * PI);
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normalize = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

// LEAN 各向异性 Beckmann 高光：方差越大高光越散，平坦与棱纹材料在侧光下明显不同。
// 几何项采用与斜率分布自洽的 Smith 形式，并对整体反射率做保守约束，避免单像素能量爆掉。
export function specularFromMoments(mean, cov, light, view, f0 = 0.04) {
  const h = normalize(light.map((v, i) => v + view[i]));
  if (h[1] <= 1e-6) return 0;
  const hx = -h[0] / h[1], hy = -h[2] / h[1];
  const ex = hx - mean[0], ey = hy - mean[1];
  const sxx = cov[0][0], syy = cov[1][1], sxy = cov[0][1];
  const det = sxx * syy - sxy * sxy;
  if (det <= 1e-10) return 0;
  const q = (syy * ex * ex - 2 * sxy * ex * ey + sxx * ey * ey) / det;
  if (q > 80) return 0;
  const d = Math.exp(-0.5 * q) / (PI * det);
  const nInv = 1 / Math.sqrt(1 + mean[0] ** 2 + mean[1] ** 2);
  const meanNormal = [-mean[0] * nInv, nInv, -mean[1] * nInv];
  const ndl = Math.max(1e-4, dot(meanNormal, light));
  const ndv = Math.max(1e-4, dot(meanNormal, view));
  const vdh = Math.max(1e-4, dot(view, h));
  // Smith G：用协方差等效粗糙度（几何平均标准差），k=α²/2 为 GGX 直射重映射。
  const alpha = Math.sqrt(Math.sqrt(Math.max(det, 1e-8)));
  const k = alpha * alpha / 2;
  const g1 = nd => nd / (nd * (1 - k) + k);
  const g = g1(ndl) * g1(ndv);
  const f = f0 + (1 - f0) * (1 - vdh) ** 5;
  const brdf = (d * f * g) / (4 * ndv * ndl);
  // 反射辐照度 = BRDF·NdotL，物理上同 albedo 量级；限制到合理范围防止 NDF 尖峰白爆。
  return Math.min(1, brdf * ndl);
}

// 组装一份带法线的材质：颜色走原 sRGB 线性化管线，方向走独立的线性统计量金字塔。
export function normalMaterialPack(material) {
  const albedo = texture(material.width, material.height, material.rgba);
  const base = statsLevel(material.width, material.height, material.normals);
  return {
    width: material.width,
    height: material.height,
    colorLevels: pyramid(albedo),
    statsLevels: statsPyramid(base),
  };
}

function rawStats(camera, pack, u, v) {
  const { statsLevels, width, height } = pack;
  if (camera.filter === 'nearest') {
    const x = Math.floor(u * width), y = Math.floor(v * height);
    return statsTexel(statsLevels[0], x, y, camera.address);
  }
  if (camera.filter === 'linear') return statsBilinear(statsLevels[0], u, v, camera.address);
  return statsTrilinear(statsLevels, u, v, camera.address, camera.level);
}

// 依据灯光模型决定如何解释统计量。
//  lean  —— 正确做法：均值 + 协方差一起参与积分；
//  mean  —— 平均法线归一化（丢弃二阶矩），远处棱纹会退化成与平坦面同一块；
//  raw   —— 不做归一化的方向平均（错误基线，可能出现偏向/亮线）；
//  srgb —— 把方向通道误当 sRGB 亮度解码（错误基线，演示通道语义错误）。
export function shadeNormal(camera, pack, point, light, view) {
  const raw = rawStats(camera, pack, point.u, point.v);
  let mode = camera.lighting;
  let mean, cov;
  if (mode === 'raw') {
    const m = toMoments(raw, ROUGHNESS_FLOOR);
    mean = [raw[0], raw[1]];                 // 未还原的原始斜率平均，未按分布归一
    cov = m.cov;
  } else if (mode === 'srgb') {
    // 错误地对方向分量施加 sRGB 解码，模拟把法线当普通颜色亮度处理。
    const bent = Float32Array.from(raw, value => {
      const encoded = (Math.tanh(value) + 1) / 2;
      const linear = encoded <= 0.04045 ? encoded / 12.92 : ((encoded + 0.055) / 1.055) ** 2.4;
      return linear * 2 - 1;
    });
    ({ mean, cov } = toMoments(bent, ROUGHNESS_FLOOR));
  } else {
    const m = toMoments(raw, ROUGHNESS_FLOOR);
    mean = m.mean;
    cov = mode === 'mean' ? [[ROUGHNESS_FLOOR, 0], [0, ROUGHNESS_FLOOR]] : m.cov;
  }
  const diffuse = diffuseFromMoments(mean, cov, light);
  const specular = camera.specular ? specularFromMoments(mean, cov, light, view) : 0;
  return { mean, cov, diffuse, specular, raw: Array.from(raw) };
}
