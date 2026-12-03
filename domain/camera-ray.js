export function ray(camera, x, y) {
  const side = (x - camera.width / 2) / camera.height;
  const screenUp = (camera.height / 2 - y) / camera.height;
  return [side, -camera.sine + screenUp * camera.cosine, camera.cosine + screenUp * camera.sine];
}
