import { download } from './download.js';

export function exportPng(canvas) {
  canvas.toBlob(async blob => {
    if (blob) download('footprint-view.png', await blob.arrayBuffer(), 'image/png');
  }, 'image/png');
}
