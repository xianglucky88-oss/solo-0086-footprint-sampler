import { project } from './plane.js';
import { ellipseAxes } from './ellipse.js';

export function measure(camera, x, y, center, texture) {
  const delta = (a,b) => [(a.u - b.u) * texture.width, (a.v - b.v) * texture.height];
  const axis = (x, y, backX, backY) => {
    const forward = project(camera, x, y);
    if (forward) return delta(forward, center);
    const back = project(camera, backX, backY);
    return back ? delta(center, back) : [texture.width, texture.height];
  };
  const dx = axis(x + 1, y, x - 1, y), dy = axis(x, y + 1, x, y - 1);
  const major = Math.max(Math.hypot(...dx), Math.hypot(...dy));
  const ellipse = ellipseAxes(dx, dy);
  return { dx, dy, major, area: Math.abs(dx[0] * dy[1] - dx[1] * dy[0]), ellipse };
}
