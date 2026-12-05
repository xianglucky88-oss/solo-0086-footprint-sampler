import { byId } from './dom.js';

export function settings() {
  return { pitch: byId('pitch').valueAsNumber, scale: byId('scale').valueAsNumber,
    address: byId('address').value, filter: byId('filter').value, rotation: byId('rotation').valueAsNumber };
}
