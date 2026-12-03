export function levelChoice(footprint, last) {
  const lod = Math.min(last, Math.max(0, Math.log2(Math.max(footprint.major, 1e-12))));
  const lower = Math.floor(lod);
  return { lower, upper: Math.min(last, lower + 1), fraction: lod - lower };
}
