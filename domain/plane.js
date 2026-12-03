import { ray } from './camera-ray.js';

export function project(camera, x, y) {
  const [dx, dy, dz] = ray(camera, x, y);
  if (dy >= -1e-8) return null;
  const distance = -1.35 / dy;
  const depth = distance * dz;
  return { u: .5 + distance * dx * camera.scale, v: depth * camera.scale, depth };
}
