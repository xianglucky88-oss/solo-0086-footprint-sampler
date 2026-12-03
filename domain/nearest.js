import { texel } from './texel.js';

export function nearest(texture, u, v, mode) {
  return texel(texture, Math.floor(u * texture.width), Math.floor(v * texture.height), mode);
}
