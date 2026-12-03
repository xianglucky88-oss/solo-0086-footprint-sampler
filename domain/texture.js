import { decodeLight } from './light-transfer.js';

export function texture(width, height, rgba) {
  if (![width, height].every(n => Number.isInteger(n) && n > 0 && n <= 256) || rgba.length !== width * height * 4) {
    throw new Error('纹理每边须为 1–256 像素。');
  }
  const pixels = new Float32Array(width * height * 3);
  for (let index = 0; index < width * height; index++) {
    const alpha = rgba[index * 4 + 3] / 255;
    for (let channel = 0; channel < 3; channel++) {
      pixels[index * 3 + channel] = decodeLight(rgba[index * 4 + channel]) * alpha + .03 * (1 - alpha);
    }
  }
  return { width, height, pixels };
}
