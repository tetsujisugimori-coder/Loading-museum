import assert from 'node:assert/strict';
import test from 'node:test';
import { cloneBitmap, createBitmap, contains, restoreExposedBackground, transfer } from './bitblt.mjs';
import { makeScene, startWindow } from './scene.mjs';

function patterned(width, height, seed) {
  const bitmap = createBitmap(width, height);
  let state = seed;
  for (let index = 0; index < bitmap.pixels.length; index += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    bitmap.pixels[index] = state >>> 31;
  }
  return bitmap;
}

// Independent oracle: inspect each destination pixel using a frozen pre-transfer input.
function expected(source, target, rect, destination, rule) {
  const output = cloneBitmap(target);
  for (let y = 0; y < target.height; y += 1) {
    for (let x = 0; x < target.width; x += 1) {
      const dx = x - destination.x;
      const dy = y - destination.y;
      const sx = rect.x + dx;
      const sy = rect.y + dy;
      if (dx < 0 || dy < 0 || dx >= rect.width || dy >= rect.height ||
          sx < 0 || sy < 0 || sx >= source.width || sy >= source.height) continue;
      const index = y * target.width + x;
      const from = source.pixels[sy * source.width + sx] === 1;
      const to = target.pixels[index] === 1;
      output.pixels[index] = Number(rule === 'replace' ? from : rule === 'or' ? from || to : from !== to);
    }
  }
  return output.pixels;
}

test('overlap, disjoint transfer, and all screen edges agree with a snapshot oracle', () => {
  let cases = 0;
  for (const rule of ['replace', 'or', 'xor']) {
    for (const y of [-2, 0, 2]) for (const x of [-2, 0, 2]) {
      for (const height of [0, 1, 4]) for (const width of [0, 1, 5]) {
        for (let dy = -3; dy <= 8; dy += 1) for (let dx = -3; dx <= 8; dx += 1) {
          const rect = { x, y, width, height };
          const destination = { x: dx, y: dy };
          const bitmap = patterned(8, 7, 58);
          const before = bitmap.pixels.slice();
          const prediction = expected(bitmap, bitmap, rect, destination, rule);
          const result = transfer(bitmap, bitmap, rect, destination, rule);
          assert.deepEqual(bitmap.pixels, prediction, JSON.stringify({ rule, rect, destination }));
          const changed = new Set(result.changed);
          assert.equal(changed.size, result.changed.length);
          before.forEach((value, index) => assert.equal(changed.has(index), value !== prediction[index]));
          cases += 1;
        }
      }
    }
  }
  assert.equal(cases, 34_992);
});

test('rightward and downward overlapping copies read from the far edge', () => {
  const bitmap = createBitmap(5, 3);
  bitmap.pixels.set([1,0,1,0,0, 0,1,0,1,0, 0,0,0,0,0]);
  const horizontal = transfer(bitmap, bitmap, { x: 0, y: 0, width: 4, height: 1 }, { x: 1, y: 0 });
  assert.equal(horizontal.reverseColumns, true);
  assert.deepEqual([...bitmap.pixels.slice(0, 5)], [1,1,0,1,0]);
  const vertical = transfer(bitmap, bitmap, { x: 0, y: 0, width: 5, height: 2 }, { x: 0, y: 1 });
  assert.equal(vertical.reverseRows, true);
  assert.deepEqual([...bitmap.pixels.slice(5)], [1,1,0,1,0, 0,1,0,1,0]);
});

test('clipping keeps the source offset when the destination starts offscreen', () => {
  const source = patterned(9, 5, 1);
  const destination = patterned(6, 7, 2);
  const original = source.pixels.slice();
  const rectangle = { x: 1, y: -1, width: 8, height: 9 };
  const point = { x: -2, y: 3 };
  const result = expected(source, destination, rectangle, point, 'replace');
  transfer(source, destination, rectangle, point);
  assert.deepEqual(destination.pixels, result);
  assert.deepEqual(source.pixels, original);
});

test('XOR twice with the same source independent of the destination restores all bits', () => {
  const source = patterned(5, 4, 1);
  const target = patterned(8, 6, 2);
  const rect = { x: 0, y: 0, width: 5, height: 4 };
  const dest = { x: 2, y: 1 };
  const initial = target.pixels.slice();
  assert.ok(transfer(source, target, rect, dest, 'xor').changed.length > 0);
  transfer(source, target, rect, dest, 'xor');
  assert.deepEqual(target.pixels, initial);
});

test('window transfer leaves the old area for a separate background restoration step', () => {
  const { frame, background } = makeScene();
  const original = cloneBitmap(frame);
  const target = { ...startWindow, x: startWindow.x + 17, y: startWindow.y + 19 };
  const result = transfer(frame, frame, startWindow, target);
  assert.equal(result.overlap, true);
  assert.equal(result.reverseRows, true);
  assert.notDeepEqual(frame.pixels, background.pixels);
  assert.ok(restoreExposedBackground(background, frame, startWindow, target) > 0);
  for (let y = 0; y < frame.height; y += 1) {
    for (let x = 0; x < frame.width; x += 1) {
      const index = y * frame.width + x;
      const from = (startWindow.y + y - target.y) * frame.width + startWindow.x + x - target.x;
      const value = contains(target, x, y) ? original.pixels[from] : background.pixels[index];
      assert.equal(frame.pixels[index], value);
    }
  }
});

test('unknown operators and fractional coordinates are rejected without writing a pixel', () => {
  const frame = patterned(8, 8, 1);
  const before = frame.pixels.slice();
  const rect = { x: 1, y: 1, width: 4, height: 5 };
  assert.throws(() => transfer(frame, frame, rect, { x: 1.04, y: 2 }), RangeError);
  assert.throws(() => transfer(frame, frame, rect, { x: 1, y: 2 }, 'constructor'), RangeError);
  assert.deepEqual(frame.pixels, before);
});
