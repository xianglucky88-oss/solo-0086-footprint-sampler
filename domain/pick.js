import { shade } from './shade.js';

export function inspect(camera, levels, x, y, pack = null) {
  if (![x, y].every(Number.isInteger) || x < 0 || x >= camera.width || y < 0 || y >= camera.height) {
    throw new Error('像素坐标不在画布内。');
  }
  return { x, y, ...shade(camera, levels, x + .5, y + .5, pack) };
}
