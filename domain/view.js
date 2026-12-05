export const defaultSettings = Object.freeze({ pitch: 27, scale: .8, address: 'repeat', filter: 'mip', rotation: 0 });

const filters = ['nearest', 'linear', 'mip', 'aniso'];

export function view(width, height, settings) {
  const { pitch, scale, address, filter, rotation = 0 } = settings;
  if (pitch < 8 || pitch > 65 || !Number.isFinite(pitch) || scale < .2 || scale > 4 || !Number.isFinite(scale)
      || !['repeat','clamp'].includes(address) || !filters.includes(filter)
      || rotation < 0 || rotation > 180 || !Number.isFinite(rotation)) {
    throw new Error('镜头俯角、纹理密度或采样设置不在允许范围内。');
  }
  const angle = pitch * Math.PI / 180;
  return { width, height, sine: Math.sin(angle), cosine: Math.cos(angle), scale, address, filter, rotation };
}
