import { bilinear } from './bilinear.js';
import { mix } from './blend.js';

export function trilinear(levels, u, v, mode, level) {
  const low = bilinear(levels[level.lower], u, v, mode);
  if (!level.fraction) return low;
  return mix(low, bilinear(levels[level.upper], u, v, mode), level.fraction);
}
