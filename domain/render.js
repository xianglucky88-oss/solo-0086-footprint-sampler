import { shade } from './shade.js';
import { put } from './pixel-output.js';

export function render(camera, levels) {
  const rgba = new Uint8ClampedArray(camera.width * camera.height * 4);
  for (let y = 0; y < camera.height; y++) for (let x = 0; x < camera.width; x++) {
    put(rgba, y * camera.width + x, shade(camera, levels, x + .5, y + .5).color);
  }
  return rgba;
}
