export function rotateUV(u, v, degrees) {
  if (!degrees) return [u, v];
  const angle = degrees * Math.PI / 180;
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  const du = u - .5, dv = v - .5;
  return [.5 + cosine * du - sine * dv, .5 + sine * du + cosine * dv];
}
