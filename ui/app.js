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
import { normalMaterial } from '../domain/normal-material.js';
import { normalMaterialPack } from '../domain/normal-light.js';

const reference = byId('reference'), current = byId('current');
let camera, referenceCamera, generation = 0;
// 数据形态：颜色纹理 { levels, pack:null } 或法线材质 { levels:颜色金字塔, pack }。
let dataset = weaveDataset();
let textureName = '合成织纹';

function weaveDataset() {
  const levels = pyramid(weave());
  return { levels, pack: null };
}

function normalDataset() {
  const pack = normalMaterialPack(normalMaterial());
  return { levels: pack.colorLevels, pack };
}

function inspectBoth(x, y) {
  byId('active-detail').textContent = describe(inspect(camera, dataset.levels, x, y, dataset.pack));
  byId('base-detail').textContent = describe(inspect(referenceCamera, dataset.levels, x, y, dataset.pack));
}
const selection = selectPixel([current, reference], inspectBoth);

function draw(next = dataset, name = textureName) {
  const options = settings();
  camera = view(current.width, current.height, options);
  referenceCamera = view(reference.width, reference.height, { ...options, filter: 'nearest' });
  dataset = next;
  textureName = name;
  paint(current, render(camera, dataset.levels, dataset.pack));
  paint(reference, render(referenceCamera, dataset.levels, dataset.pack));
  inspectBoth(...selection());
  notice(`${name} · ${dataset.levels[0].width} × ${dataset.levels[0].height} · ${dataset.levels.length} 个纹理层级`);
}

byId('apply').onclick = () => reportFailure(() => draw());
byId('demo').onclick = () => reportFailure(() => { generation++; draw(weaveDataset(), '合成织纹'); });
byId('normal').onclick = () => reportFailure(() => { generation++; draw(normalDataset(), '法线铺纹（棱纹 / 平坦对照）'); });
byId('save').onclick = () => exportPng(current);
byId('import').onchange = event => reportFailure(async () => {
  const input = event.target;
  const file = input.files[0], request = ++generation;
  input.value = '';
  if (!file) return;
  const imported = await importTexture(file);
  if (generation === request) draw({ levels: pyramid(imported), pack: null }, file.name);
});
draw();
