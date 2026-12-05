import { byId } from './dom.js';
import { notice, reportFailure } from './notice.js';
import { weave } from '../domain/weave.js';
import { pyramid } from '../domain/pyramid.js';
import { view } from '../domain/view.js';
import { render } from '../domain/render.js';
import { inspect } from '../domain/pick.js';
import { createAccumulator } from '../domain/accumulator.js';
import { paint } from './presentation.js';
import { importTexture } from './texture-file.js';
import { selectPixel } from './pixel-selector.js';
import { describe } from './pixel-detail.js';
import { describeAccumulation } from './accumulation-detail.js';
import { drawMarker } from './marker.js';
import { settings } from './settings.js';
import { exportPng } from './png-download.js';

const reference = byId('reference');
const current = byId('current');
const markerLayer = byId('mark');
const modeSelect = byId('sample-mode');
const roundInfo = byId('round-info');
const sampleKInput = byId('sample-k');
const sampleTotal = byId('sample-total');
const addButton = byId('add-round');
const resetButton = byId('reset-round');
const prevButton = byId('sample-prev');
const nextButton = byId('sample-next');
const browser = byId('sample-browser');

let levels = pyramid(weave());
let camera;
let referenceCamera;
let textureName = '合成织纹';
let generation = 0;

// 'accumulate'：逐轮确定性子像素累积；'single'：历史的像素中心单次采样。
let mode = modeSelect.value === 'single' ? 'single' : 'accumulate';
let accumulator = null;
let browseK = 1;

function selectedPixel() {
  return selection();
}

function refreshRoundInfo() {
  const round = accumulator ? accumulator.round : 0;
  roundInfo.textContent = round > 0
    ? `第 ${round} 轮 · 每像素 ${round} 次取样 · 当前画面为线性光平均`
    : '第 0 轮 · 每像素 0 次取样';
  sampleTotal.textContent = String(round);
  sampleKInput.max = String(Math.max(1, round));
  if (browseK > round) browseK = round;
  sampleKInput.value = String(Math.max(1, browseK));
  const active = mode === 'accumulate' && accumulator && round > 0;
  for (const control of [addButton, resetButton, sampleKInput, prevButton, nextButton]) {
    control.disabled = !active;
  }
  browser.classList.toggle('is-disabled', !active);
  modeSelect.disabled = false;
}

function refreshInspector() {
  const [x, y] = selectedPixel();
  byId('base-detail').textContent = describe(inspect(referenceCamera, levels, x, y));
  const detail = byId('active-detail');

  if (mode === 'single' || !accumulator || accumulator.round === 0) {
    detail.textContent = describe(inspect(camera, levels, x, y));
    drawMarker(markerLayer, { x, y, fx: 0.5, fy: 0.5, width: current.width, height: current.height });
    return;
  }

  browseK = Number(sampleKInput.value);
  if (!Number.isInteger(browseK) || browseK < 1) browseK = 1;
  if (browseK > accumulator.round) browseK = accumulator.round;
  sampleKInput.value = String(browseK);

  const average = accumulator.averageAt(x, y);
  const sample = accumulator.sampleAt(x, y, browseK);
  detail.textContent = describeAccumulation({
    x, y, round: accumulator.round, k: browseK, average, sample,
  });
  drawMarker(markerLayer, { x, y, fx: sample.fx, fy: sample.fy, width: current.width, height: current.height });
}

function paintCurrent() {
  if (mode === 'single') paint(current, render(camera, levels));
  else paint(current, accumulator.rgba);
}

// 提交一个新场景（应用设置、载入织纹或导入材质）。
// 镜头参数、过滤方式或材质数据任一变化都在这里丢弃旧累积，从第 1 轮重新开始。
function commitScene(nextLevels = levels, name = textureName) {
  const options = settings();
  camera = view(current.width, current.height, options);
  referenceCamera = view(reference.width, reference.height, { ...options, filter: 'nearest' });
  levels = nextLevels;
  textureName = name;

  accumulator = createAccumulator(camera, levels);
  accumulator.addRound();
  browseK = accumulator.round;

  paint(reference, render(referenceCamera, levels));
  paintCurrent();
  refreshRoundInfo();
  refreshInspector();
  notice(`${name} · ${levels[0].width} × ${levels[0].height} · ${levels.length} 个纹理层级 · 新场景已从第 1 轮开始`);
}

const selection = selectPixel([current, reference], () => {
  refreshInspector();
});

function advanceRound() {
  if (!accumulator) return;
  accumulator.addRound();
  browseK = accumulator.round;
  paint(current, accumulator.rgba);
  refreshRoundInfo();
  refreshInspector();
  notice(`已加样：完成第 ${accumulator.round} 轮，每像素 ${accumulator.round} 次线性光平均。`);
}

function restartAccumulation() {
  accumulator = createAccumulator(camera, levels);
  accumulator.addRound();
  browseK = 1;
  paint(current, accumulator.rgba);
  refreshRoundInfo();
  refreshInspector();
  notice('累积已从头开始：第 1 轮。同场景同设置重复此过程会得到相同图像。');
}

byId('apply').onclick = () => reportFailure(() => commitScene());
byId('demo').onclick = () => reportFailure(() => {
  generation++;
  commitScene(pyramid(weave()), '合成织纹');
});
byId('save').onclick = () => exportPng(current);

byId('import').onchange = event => reportFailure(async () => {
  const input = event.target;
  const file = input.files[0];
  const request = ++generation;
  input.value = '';
  if (!file) return;
  const imported = await importTexture(file);
  // 即使文件名与尺寸和旧材质完全相同，importTexture 也产生全新材质数据，
  // 因此这里一定是新场景、新累积。
  if (generation === request) commitScene(pyramid(imported), file.name);
});

modeSelect.onchange = () => reportFailure(() => {
  mode = modeSelect.value === 'single' ? 'single' : 'accumulate';
  paintCurrent();
  refreshRoundInfo();
  refreshInspector();
});

addButton.onclick = () => reportFailure(advanceRound);
resetButton.onclick = () => reportFailure(restartAccumulation);

sampleKInput.onchange = () => reportFailure(() => {
  browseK = Number(sampleKInput.value);
  refreshInspector();
});
prevButton.onclick = () => reportFailure(() => {
  if (!accumulator) return;
  browseK = Math.max(1, (Number(sampleKInput.value) || 1) - 1);
  sampleKInput.value = String(browseK);
  refreshInspector();
});
nextButton.onclick = () => reportFailure(() => {
  if (!accumulator) return;
  browseK = Math.min(accumulator.round, (Number(sampleKInput.value) || 1) + 1);
  sampleKInput.value = String(browseK);
  refreshInspector();
});

// 初始场景：内置织纹 + 默认设置，累积模式第 1 轮即像素中心采样。
commitScene();
