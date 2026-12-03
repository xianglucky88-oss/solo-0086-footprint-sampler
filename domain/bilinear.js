import { texel } from './texel.js';
import { mix } from './blend.js';

export function bilinear(texture, u, v, mode) {
  const x = u * texture.width - .5, y = v * texture.height - .5;
  const col = Math.floor(x), row = Math.floor(y);
  const upper = mix(texel(texture, col, row, mode), texel(texture, col+1, row, mode), x-col);
  const lower = mix(texel(texture, col, row+1, mode), texel(texture, col+1, row+1, mode), x-col);
  return mix(upper, lower, y-row);
}
