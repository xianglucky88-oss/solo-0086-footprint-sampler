import { nextLevel } from './mip-downsample.js';

export function pyramid(texture) {
  const levels = [texture];
  while (levels.at(-1).width > 1 || levels.at(-1).height > 1) levels.push(nextLevel(levels.at(-1)));
  return levels;
}
