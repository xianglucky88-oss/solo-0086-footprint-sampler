export function decodeLight(byte) {
  const value = byte / 255;
  return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
}

export function encodeLight(linear) {
  const value = Math.min(1, Math.max(0, linear));
  return 255 * (value <= .0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - .055);
}
