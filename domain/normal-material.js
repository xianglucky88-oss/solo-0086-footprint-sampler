// 法线素材：法线贴图的 RGB 记录切线空间方向（线性数据，禁止按 sRGB 亮度解释）。
// 同一张铺纹平面上同时铺两种材料：
//   ridge —— 周期性左右相反的微小斜面（棱纹），铺满整幅，斜面各按自己朝向受光；
//   flat  —— 一条完全平坦的对照带，用来确认缩小后棱纹不会退化成与平坦面同一块。
// 颜色纹理（albedo）与法线方向分开生成、分开过滤，原色照常渲染。

export const RIDGE_TILE = 32;            // 一个棱纹周期（纹素）
export const SLOPE_DEGREES = 25;          // 斜面倾角
export const SLOPE = Math.tan(SLOPE_DEGREES * Math.PI / 180);
export const MATERIAL_SIDE = 96;          // 与内置织纹同级别的素材边长
export const FLAT_BAND = 0.12;            // 平坦对照带占 v 方向的宽度

function isFlat(v) {
  // 顶部一条水平平坦带；其余区域全部为棱纹，保证远处像素在棱纹区能罩住整组相反斜面。
  return v < FLAT_BAND;
}

// 切线空间法线：约定 n = normalize(-sx, 1, -sy)，(sx, sy) 为高度场斜率。
export function slopesAt(u, v) {
  if (isFlat(v)) return [0, 0];
  const phase = (u * MATERIAL_SIDE) % RIDGE_TILE;
  // 一个周期内左右各半：一半 +s 斜面、一半回到 0 的反向斜面，面积相等、方向相反。
  return phase < RIDGE_TILE / 2 ? [SLOPE, 0] : [-SLOPE, 0];
}

export function normalAt(u, v) {
  const [sx, sy] = slopesAt(u, v);
  const inv = 1 / Math.hypot(1, sx, sy);
  return [-sx * inv, inv, -sy * inv];
}

// 生成方向数据（归一化法线，逐分量线性存储）与原色 albedo（sRGB 字节经线性解码）。
export function normalMaterial() {
  const side = MATERIAL_SIDE;
  const normals = new Float32Array(side * side * 3);
  const rgba = new Uint8ClampedArray(side * side * 4);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const u = (x + 0.5) / side, v = (y + 0.5) / side;
    const [nx, ny, nz] = normalAt(u, v);
    const pi = (y * side + x) * 3;
    normals[pi] = nx; normals[pi + 1] = ny; normals[pi + 2] = nz;
    // 原色保持中性，只在平坦带边界与斜棱上做轻微标记，便于观察但不掩盖光照。
    const flat = isFlat(v);
    const bandEdge = Math.abs(v - FLAT_BAND) * side < 1;
    const ridgeLine = !flat && (x % RIDGE_TILE === 0);
    const base = flat ? [150, 158, 164] : [176, 188, 196];
    const color = bandEdge ? [236, 205, 120] : ridgeLine ? base.map(c => c - 28) : base;
    rgba.set([...color, 255], (y * side + x) * 4);
  }
  return { width: side, height: side, normals, rgba };
}
