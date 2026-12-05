import { project } from './plane.js';
import { measure } from './footprint.js';
import { levelChoice } from './lod.js';
import { nearest } from './nearest.js';
import { bilinear } from './bilinear.js';
import { trilinear } from './trilinear.js';
import { lightDirection, shadeNormal } from './normal-light.js';

const SKY = [0.025, 0.043, 0.065];

// 普通颜色纹理：保持原有线性空间混色路径。
function shadeColor(camera, levels, u, v) {
  if (camera.filter === 'nearest') return nearest(levels[0], u, v, camera.address);
  if (camera.filter === 'linear') return bilinear(levels[0], u, v, camera.address);
  return trilinear(levels, u, v, camera.address, camera.level);
}

// 带法线的材质：原色照常过滤，方向走斜率矩，最后在材质原色上叠加受光。
function shadePack(camera, pack, point, view) {
  const light = lightDirection(camera.azimuth, camera.elevation);
  const albedo = shadeColor(camera, pack.colorLevels, point.u, point.v);
  const normal = shadeNormal(camera, pack, point, light, view);
  const color = albedo.map((base, c) => {
    const lit = base * (normal.diffuse + normal.specular);
    return c < 3 ? Math.min(1, lit) : base;
  });
  return { color, normal, light, albedo };
}

export function shade(camera, levels, x, y, pack = null) {
  const point = project(camera, x, y);
  if (!point || point.depth > 36) return { point: null, color: SKY };
  const { u, v } = point;
  const footprint = measure(camera, x, y, point, levels[0]);
  const chosen = levelChoice(footprint, levels.length - 1);
  // 硬切模式只取整级、不做级间混合，用来对照三线性如何消除两级间跳动。
  const level = camera.hardMip
    ? { lower: chosen.upper, upper: chosen.upper, fraction: 0 }
    : chosen;
  camera.level = level;
  if (!pack) return { point, footprint, level, color: shadeColor(camera, levels, u, v) };
  const result = shadePack(camera, pack, point, normalizeView(camera));
  return { point, footprint, level, ...result };
}

function normalizeView(camera) {
  const v = [0, camera.cosine, camera.sine];
  const l = Math.hypot(...v);
  return v.map(value => value / l);
}
