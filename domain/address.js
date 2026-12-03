export function address(index, size, mode) {
  if (mode === 'repeat') return ((index % size) + size) % size;
  return Math.min(size - 1, Math.max(0, index));
}
