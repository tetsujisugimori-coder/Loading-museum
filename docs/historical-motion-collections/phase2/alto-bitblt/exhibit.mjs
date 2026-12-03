import { cloneBitmap, contains, restoreExposedBackground, transfer } from './bitblt.mjs';
import { initialSource, initialTarget, makeScene, screen, startWindow, titleHeight } from './scene.mjs';

const get = (id) => document.getElementById(id);
const canvas = get('bitmap');
const bitmapContext = canvas.getContext('2d');
const overlay = get('overlay').getContext('2d');
const image = bitmapContext.createImageData(screen.width, screen.height);
const display = get('display');
const handle = get('drag-handle');
const form = get('transfer');
const phase = get('phase');
const highlights = get('highlights');
const status = get('status');
const analysis = get('analysis');
const steps = {
  left: [-16, 0], up: [0, -16], down: [0, 16], right: [16, 0],
};
const ruleLabels = { replace: 'Replace', or: 'OR', xor: 'XOR' };
const undoLimit = 6;
let { frame, background } = makeScene();
let foreground = { ...startWindow };
let operation;
let undo = [];
let technical = false;
let editing = true;
let drag;
let cursor;

function writeForm() {
  for (const [name, value] of Object.entries({
    sx: initialSource.x, sy: initialSource.y, w: initialSource.width, h: initialSource.height,
    dx: initialTarget.x, dy: initialTarget.y,
  })) {
    form.elements.namedItem(name).value = value;
  }
  form.elements.namedItem('rule').value = 'replace';
}

function readForm() {
  const value = (name) => form.elements.namedItem(name).valueAsNumber;
  const from = { x: value('sx'), y: value('sy'), width: value('w'), height: value('h') };
  const destination = { x: value('dx'), y: value('dy') };
  return { from, destination, rule: form.elements.namedItem('rule').value };
}

function outline(rect, color, dashed = false) {
  if (!rect || rect.width <= 0 || rect.height <= 0 || !Number.isFinite(rect.x + rect.y)) return;
  overlay.strokeStyle = color;
  overlay.lineWidth = 3;
  overlay.setLineDash(dashed ? [10, 7] : []);
  overlay.strokeRect(rect.x, rect.y, rect.width, rect.height);
}

function render() {
  let bitmap = frame;
  if (technical && phase.value === 'before') bitmap = operation.before;
  if (technical && phase.value === 'transfer') bitmap = operation.intermediate;
  for (let index = 0; index < bitmap.pixels.length; index += 1) {
    const value = bitmap.pixels[index] ? 25 : 247;
    const offset = index * 4;
    image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = value;
    image.data[offset + 3] = 255;
  }
  bitmapContext.putImageData(image, 0, 0);
  handle.hidden = technical && phase.value !== 'final';
  handle.style.left = `${foreground.x / screen.width * 100}%`;
  handle.style.top = `${foreground.y / screen.height * 100}%`;
  handle.style.width = `${foreground.width / screen.width * 100}%`;
  handle.style.height = `${titleHeight / screen.height * 100}%`;
  renderOverlay();
}

function renderOverlay() {
  overlay.clearRect(0, 0, screen.width, screen.height);
  if (technical && !editing && operation) {
    if (highlights.checked) {
      overlay.fillStyle = 'rgba(189, 65, 23, .5)';
      for (const index of operation.result.changed) {
        overlay.fillRect(index % screen.width, Math.floor(index / screen.width), 1, 1);
      }
    }
    outline(operation.result.from, '#14588e', true);
    outline(operation.result.to, '#973d18');
  } else if (technical) {
    const { from, destination } = readForm();
    outline(from, '#14588e', true);
    outline({ ...from, ...destination }, '#973d18');
  }
  if (drag) outline(drag.target, '#383b35', true);
  if (!technical && cursor) {
    // An original pointer drawn within the Alto's 16 × 16 cursor field.
    for (let row = 0; row < 16; row += 1) {
      const width = row < 10 ? row + 1 : 4;
      const x = cursor.x + (row > 9 ? 3 : 0);
      overlay.fillStyle = '#f7f7f7';
      overlay.fillRect(x, cursor.y + row, width + 1, 1);
      overlay.fillStyle = '#191919';
      overlay.fillRect(x, cursor.y + row, width, 1);
    }
  }
}

function refresh() {
  get('undo').disabled = undo.length === 0;
  phase.disabled = !operation;
  phase.querySelector('option[value="transfer"]').hidden = !operation?.intermediate;
  if (!operation || (phase.value === 'transfer' && !operation.intermediate)) phase.value = 'final';
  if (editing || !operation) {
    analysis.textContent = '青の破線は転送元、茶の実線は転送先です。';
  } else {
    const { from, to, overlap, reverseRows, reverseColumns, changed } = operation.result;
    const direction = reverseRows ? '下の行から' : reverseColumns ? '行の右端から' : '上の行・左端から';
    const size = from.width && from.height ? `${from.width} × ${from.height}` : '0';
    const detail = operation.intermediate ? ` 背景の再描画で変わった画素は ${operation.restored.toLocaleString('ja-JP')} 個です。` : '';
    analysis.textContent = `${ruleLabels[operation.rule]}、実効領域 ${size}。元 (${from.x}, ${from.y}) → 先 (${to.x}, ${to.y})。${overlap ? '重なりあり' : '重なりなし'}。転送順は${direction}。転送で変わった画素は ${changed.length.toLocaleString('ja-JP')} 個。${detail}`;
  }
  render();
}

function remember() {
  undo.push({ frame: cloneBitmap(frame), background: cloneBitmap(background), foreground, operation, editing });
  if (undo.length > undoLimit) undo.shift();
  return undo.at(-1).frame;
}

function setMode(enabled) {
  technical = enabled;
  get('history').setAttribute('aria-pressed', String(!enabled));
  get('technical').setAttribute('aria-pressed', String(enabled));
  get('technical-panel').hidden = !enabled;
  display.classList.toggle('historical-pointer', !enabled);
  phase.value = 'final';
  refresh();
}

function boundedWindow(x, y) {
  return {
    ...foreground,
    x: Math.min(screen.width - foreground.width, Math.max(0, x)),
    y: Math.min(screen.height - foreground.height, Math.max(56, y)),
  };
}

function moveWindow(target) {
  if (target.x === foreground.x && target.y === foreground.y) return;
  const before = remember();
  const result = transfer(frame, frame, foreground, target);
  const intermediate = cloneBitmap(frame);
  const restored = restoreExposedBackground(background, frame, foreground, target);
  foreground = target;
  operation = { before, intermediate, result, restored, rule: 'replace' };
  editing = false;
  phase.value = 'final';
  status.textContent = `ウィンドウの位置は (${foreground.x}, ${foreground.y}) です。`;
  refresh();
}

function nudge(direction) {
  const [dx, dy] = steps[direction];
  moveWindow(boundedWindow(foreground.x + dx, foreground.y + dy));
}

function point(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.floor((event.clientX - rect.left) * screen.width / rect.width),
    y: Math.floor((event.clientY - rect.top) * screen.height / rect.height),
  };
}

get('history').addEventListener('click', () => setMode(false));
get('technical').addEventListener('click', () => setMode(true));
document.querySelectorAll('[data-move]').forEach((button) => {
  button.addEventListener('click', () => nudge(button.dataset.move));
});
display.addEventListener('keydown', (event) => {
  if (!event.key.startsWith('Arrow')) return;
  const direction = event.key.slice(5).toLowerCase();
  if (!Object.hasOwn(steps, direction)) return;
  event.preventDefault();
  nudge(direction);
});

handle.addEventListener('pointerdown', (event) => {
  const origin = point(event);
  if (!event.isPrimary || event.button !== 0) return;
  phase.value = 'final';
  display.focus({ preventScroll: true });
  handle.setPointerCapture(event.pointerId);
  handle.classList.add('dragging');
  drag = { id: event.pointerId, origin, target: foreground };
  render();
});
display.addEventListener('pointermove', (event) => {
  const current = point(event);
  if (event.pointerType === 'mouse') cursor = current;
  if (drag?.id === event.pointerId) {
    drag.target = boundedWindow(foreground.x + current.x - drag.origin.x, foreground.y + current.y - drag.origin.y);
  }
  renderOverlay();
});
handle.addEventListener('pointerup', (event) => {
  if (drag?.id !== event.pointerId) return;
  const current = point(event);
  const target = boundedWindow(foreground.x + current.x - drag.origin.x, foreground.y + current.y - drag.origin.y);
  drag = undefined;
  handle.classList.remove('dragging');
  if (target.x === foreground.x && target.y === foreground.y) renderOverlay();
  else moveWindow(target);
});
display.addEventListener('pointerleave', () => {
  cursor = undefined;
  renderOverlay();
});
handle.addEventListener('lostpointercapture', () => {
  if (!drag) return;
  drag = undefined;
  handle.classList.remove('dragging');
  render();
});

form.addEventListener('input', () => {
  editing = true;
  phase.value = 'final';
  refresh();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const { from, destination, rule } = readForm();
  const before = remember();
  const result = transfer(frame, frame, from, destination, rule);
  for (const index of result.changed) {
    if (!contains(foreground, index % screen.width, Math.floor(index / screen.width))) {
      background.pixels[index] = frame.pixels[index];
    }
  }
  operation = { before, result, rule };
  editing = false;
  phase.value = 'final';
  status.textContent = result.to.width && result.to.height ? '矩形転送を実行しました。' : '転送できる画素がありません。';
  refresh();
});
phase.addEventListener('change', () => {
  if (phase.value !== 'final') editing = false;
  refresh();
});
highlights.addEventListener('change', render);
get('undo').addEventListener('click', () => {
  const previous = undo.pop();
  ({ frame, background, foreground, operation, editing } = previous);
  phase.value = 'final';
  status.textContent = '直前の操作を取り消しました。';
  refresh();
});
get('reset').addEventListener('click', () => {
  ({ frame, background } = makeScene());
  foreground = { ...startWindow };
  undo = [];
  operation = undefined;
  editing = true;
  phase.value = 'final';
  status.textContent = '初期画面に戻しました。';
  writeForm();
  refresh();
});
writeForm();
setMode(false);
