export function nextLevel(level) {
  const width = Math.max(1, Math.floor(level.width / 2));
  const height = Math.max(1, Math.floor(level.height / 2));
  const pixels = new Float32Array(width * height * 3);
  const sx = level.width / width, sy = level.height / height;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const left = x * sx, right = (x + 1) * sx;
    const top = y * sy, bottom = (y + 1) * sy;
    for (let row = Math.floor(top); row < Math.min(level.height, Math.ceil(bottom)); row++) {
      for (let col = Math.floor(left); col < Math.min(level.width, Math.ceil(right)); col++) {
        const weight = (Math.min(right, col + 1) - Math.max(left, col)) * (Math.min(bottom, row + 1) - Math.max(top, row)) / (sx * sy);
        const from = (row * level.width + col) * 3, to = (y * width + x) * 3;
        for (let c = 0; c < 3; c++) pixels[to + c] += level.pixels[from + c] * weight;
      }
    }
  }
  return { width, height, pixels };
}
