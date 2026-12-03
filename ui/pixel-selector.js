import { byId } from './dom.js';

export function selectPixel(canvases, callback) {
  const [first] = canvases;
  const x = byId('x'), y = byId('y');
  x.max = first.width - 1;
  y.max = first.height - 1;
  let last = [Number(x.value), Number(y.value)];
  function choose(col, row) {
    if (!Number.isInteger(col) || col < 0 || col >= first.width || !Number.isInteger(row) || row < 0 || row >= first.height) {
      [x.value, y.value] = last;
      return;
    }
    last = [col, row];
    [x.value, y.value] = last;
    callback(col, row);
  }
  x.onchange = y.onchange = () => choose(x.valueAsNumber, y.valueAsNumber);
  for (const canvas of canvases) canvas.onclick = event => {
    const bounds = canvas.getBoundingClientRect();
    choose(Math.floor((event.clientX - bounds.left) / bounds.width * canvas.width), Math.floor((event.clientY - bounds.top) / bounds.height * canvas.height));
  };
  return () => last;
}
