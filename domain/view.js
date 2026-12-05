export const defaultSettings = Object.freeze({
  pitch: 27,
  scale: 0.8,
  address: 'repeat',
  filter: 'mip',
  lighting: 'lean',
  azimuth: 0,
  elevation: 45,
  specular: false,
  hardMip: false,
});

const LIGHTING_MODES = ['lean', 'mean', 'raw', 'srgb'];

export function view(width, height, settings) {
  const { pitch, scale, address, filter, lighting, azimuth, elevation, specular, hardMip } =
    { ...defaultSettings, ...settings };
  if (pitch < 8 || pitch > 65 || !Number.isFinite(pitch) || scale < 0.2 || scale > 4 || !Number.isFinite(scale)
      || !['repeat', 'clamp'].includes(address) || !['nearest', 'linear', 'mip'].includes(filter)
      || !LIGHTING_MODES.includes(lighting)
      || azimuth < -180 || azimuth > 180 || !Number.isFinite(azimuth)
      || elevation < 0 || elevation >= 90 || !Number.isFinite(elevation)
      || typeof specular !== 'boolean' || typeof hardMip !== 'boolean') {
    throw new Error('镜头、灯光或采样设置不在允许范围内。');
  }
  const angle = pitch * Math.PI / 180;
  return {
    width, height,
    sine: Math.sin(angle), cosine: Math.cos(angle),
    scale, address, filter, lighting, azimuth, elevation, specular, hardMip,
  };
}
