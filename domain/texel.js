import { address } from './address.js';

export function texel(texture, x, y, mode) {
  const column = address(x, texture.width, mode);
  const row = address(y, texture.height, mode);
  const i = (row * texture.width + column) * 3;
  return [texture.pixels[i], texture.pixels[i+1], texture.pixels[i+2]];
}
