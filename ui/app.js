import { byId } from './dom.js';
import { notice, reportFailure } from './notice.js';
import { weave } from '../domain/weave.js';
import { pyramid } from '../domain/pyramid.js';
import { view } from '../domain/view.js';
import { render } from '../domain/render.js';
import { inspect } from '../domain/pick.js';
import { paint } from './presentation.js';
import { importTexture } from './texture-file.js';
import { selectPixel } from './pixel-selector.js';
import { describe } from './pixel-detail.js';
import { settings } from './settings.js';
import { exportPng } from './png-download.js';

const reference = byId('reference'), current = byId('current');
let levels = pyramid(weave()), camera, referenceCamera, generation = 0;
let textureName = '合成织纹';

function inspectBoth(x,y) {
  byId('active-detail').textContent = describe(inspect(camera, levels, x, y));
  byId('base-detail').textContent = describe(inspect(referenceCamera, levels, x, y));
}
const selection = selectPixel([current,reference], inspectBoth);

function draw(textureLevels = levels, name = textureName) {
  const options = settings();
  camera = view(current.width, current.height, options);
  referenceCamera = view(reference.width, reference.height, { ...options, filter:'nearest' });
  levels = textureLevels;
  textureName = name;
  paint(current, render(camera, levels));
  paint(reference, render(referenceCamera, levels));
  inspectBoth(...selection());
  notice(`${name} · ${levels[0].width} × ${levels[0].height} · ${levels.length} 个纹理层级`);
}

byId('apply').onclick = () => reportFailure(() => draw());
byId('demo').onclick = () => reportFailure(() => { generation++; draw(pyramid(weave()), '合成织纹'); });
byId('save').onclick = () => exportPng(current);
byId('import').onchange = event => reportFailure(async () => {
  const input = event.target;
  const file = input.files[0], request = ++generation;
  input.value = '';
  if (!file) return;
  const imported = await importTexture(file);
  if (generation === request) draw(pyramid(imported), file.name);
});
draw();
