// 把像素在纹素空间的两个偏导向量 dx、dy 组成的平行足迹分解为椭圆：
// 主轴方向是纹理被拉长的方向，短轴是横向宽度，angle 为主轴相对纹理 U 轴的弧度。
export function ellipseAxes(dx, dy) {
  const A = dx[0] * dx[0] + dx[1] * dx[1];
  const B = dx[0] * dy[0] + dx[1] * dy[1];
  const C = dy[0] * dy[0] + dy[1] * dy[1];
  const trace = A + C;
  const discriminant = Math.sqrt(Math.max(0, (A - C) * (A - C) + 4 * B * B));
  const lambdaMajor = (trace + discriminant) / 2;
  const lambdaMinor = Math.max(0, (trace - discriminant) / 2);
  return { major: Math.sqrt(lambdaMajor), minor: Math.sqrt(lambdaMinor), angle: majorAngle(A, B, C) };
}

// 主轴方向取最大特征值的特征向量 [(A-C)+√Δ, 2B]：无分支、无接近零的减法，
// 近退化时仍锁定拉长方向；Δ 为零（各向同性或零矩阵）时主轴无定义，回落到 U 轴且不产生 NaN。
function majorAngle(A, B, C) {
  const gap = A - C;
  const delta = Math.sqrt(Math.max(0, gap * gap + 4 * B * B));
  const u = gap + delta;
  const v = 2 * B;
  if (!Number.isFinite(u) || !Number.isFinite(v) || (u === 0 && v === 0)) return 0;
  return Math.atan2(v, u);
}
