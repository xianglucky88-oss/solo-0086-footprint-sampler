export function mix(first, second, t) {
  return first.map((value, i) => value + (second[i] - value) * t);
}
