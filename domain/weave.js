import { texture } from './texture.js';

export function weave() {
  const side = 96;
  const rgba = new Uint8ClampedArray(side * side * 4);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const line = x % 24 <= 1 || y % 24 <= 1;
    const dark = (Math.floor(x / 3) + Math.floor(y / 3)) % 2;
    rgba.set(line ? [240,179,79,255] : dark ? [27,97,112,255] : [203,230,228,255], (y * side + x) * 4);
  }
  return texture(side, side, rgba);
}
