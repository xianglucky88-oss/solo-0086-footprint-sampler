import { encodeLight } from './light-transfer.js';

export function put(rgba, index, color) {
  for (let c = 0; c < 3; c++) rgba[4 * index + c] = encodeLight(color[c]);
  rgba[4 * index + 3] = 255;
}
