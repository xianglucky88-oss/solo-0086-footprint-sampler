// 在当前画布上方的 DOM 覆盖层里绘制选中像素框与被检查样本的子像素位置。
// 使用普通元素而非第二层 canvas：覆盖层不参与导出（导出只抓取当前画布本身），
// 不拦截鼠标点击，也避免无头浏览器中上下叠放两个 Canvas2D 层时
// 下层画布不参与合成的问题。
//
// marker: { x, y, fx, fy, width, height }
// 坐标以画布内部像素计；位置按百分比映射到与画布等大的覆盖层。
export function drawMarker(layer, marker) {
  if (!layer) return;
  const box = layer.querySelector('#pixel-box') || layer.firstElementChild;
  const dot = layer.querySelector('#sample-dot');
  if (!marker || !box || !dot) return;
  const { x, y, fx, fy, width, height } = marker;
  box.style.display = '';
  dot.style.display = '';
  box.style.left = `${(x / width) * 100}%`;
  box.style.top = `${(y / height) * 100}%`;
  box.style.width = `${(1 / width) * 100}%`;
  box.style.height = `${(1 / height) * 100}%`;
  dot.style.left = `${((x + fx) / width) * 100}%`;
  dot.style.top = `${((y + fy) / height) * 100}%`;
}

export function clearMarker(layer) {
  if (!layer) return;
  for (const child of layer.children) child.style.display = 'none';
}
