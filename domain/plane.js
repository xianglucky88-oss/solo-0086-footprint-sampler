import { ray } from './camera-ray.js';
import { rotateUV } from './rotate-uv.js';

export function project(camera, x, y) {
  const [dx, dy, dz] = ray(camera, x, y);
  if (dy >= -1e-8) return null;
  const distance = -1.35 / dy;
  const depth = distance * dz;
  const [u, v] = rotateUV(.5 + distance * dx * camera.scale, depth * camera.scale, camera.rotation);
  return { u, v, depth };
}
