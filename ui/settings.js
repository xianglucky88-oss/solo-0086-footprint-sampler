import { byId } from './dom.js';

const value = id => byId(id).value;
const checked = id => byId(id).checked;

export function settings() {
  return {
    pitch: byId('pitch').valueAsNumber,
    scale: byId('scale').valueAsNumber,
    address: value('address'),
    filter: value('filter'),
    lighting: value('lighting'),
    azimuth: byId('azimuth').valueAsNumber,
    elevation: byId('elevation').valueAsNumber,
    specular: checked('specular'),
    hardMip: checked('hardMip'),
  };
}
