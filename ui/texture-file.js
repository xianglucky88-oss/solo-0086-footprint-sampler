import { texture } from '../domain/texture.js';

export async function importTexture(file) {
  if (file.size > 2_000_000 || !['image/png','image/jpeg'].includes(file.type)) throw new Error('请选择 2 MB 以内的 PNG 或 JPEG。');
  const image = await createImageBitmap(file, { imageOrientation: 'none' });
  try {
    if (image.width > 256 || image.height > 256) throw new Error('纹理每边最多 256 像素。');
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const context = canvas.getContext('2d');
    context.drawImage(image,0,0);
    return texture(image.width, image.height, context.getImageData(0,0,image.width,image.height).data);
  } finally { image.close(); }
}
