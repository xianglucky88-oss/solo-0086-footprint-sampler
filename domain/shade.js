import { project } from './plane.js';
import { measure } from './footprint.js';
import { levelChoice } from './lod.js';
import { nearest } from './nearest.js';
import { bilinear } from './bilinear.js';
import { trilinear } from './trilinear.js';
import { anisotropic, planAniso } from './anisotropic.js';

export function shade(camera, levels, x, y) {
  const point = project(camera, x, y);
  if (!point || point.depth > 36) return { point: null, color: [.025, .043, .065] };
  const { u, v } = point;
  const footprint = measure(camera, x, y, point, levels[0]);
  const level = camera.filter === 'mip' ? levelChoice(footprint, levels.length - 1) : { lower: 0, upper: 0, fraction: 0 };
  let color, plan = null;
  if (camera.filter === 'nearest') color = nearest(levels[0], u, v, camera.address);
  else if (camera.filter === 'linear') color = bilinear(levels[0], u, v, camera.address);
  else if (camera.filter === 'mip') color = trilinear(levels, u, v, camera.address, level);
  else {
    plan = planAniso(footprint.dx, footprint.dy, levels.length);
    color = anisotropic(levels, u, v, camera.address, plan);
  }
  return { point, footprint, level, plan, color };
}
