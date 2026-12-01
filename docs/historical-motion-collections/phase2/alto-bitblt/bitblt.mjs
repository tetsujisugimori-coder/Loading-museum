// One byte per pixel in the teaching model: 0 is white, 1 is black.
export function createBitmap(width, height) {
  return { width, height, pixels: new Uint8Array(width * height) };
}

export function cloneBitmap(bitmap) {
  return { ...bitmap, pixels: bitmap.pixels.slice() };
}

export function contains(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

export function overlaps(a, b) {
  return a.width > 0 && a.height > 0 && b.width > 0 && b.height > 0 &&
    a.x < b.x + b.width && b.x < a.x + a.width &&
    a.y < b.y + b.height && b.y < a.y + a.height;
}

const rules = {
  replace: (source) => source,
  or: (source, target) => source | target,
  xor: (source, target) => source ^ target,
};

export function transfer(source, target, rect, destination, rule = 'replace') {
  if (!Object.hasOwn(rules, rule)) throw new RangeError('Unknown transfer rule');
  const coordinates = [rect.x, rect.y, rect.width, rect.height, destination.x, destination.y];
  if (!coordinates.every(Number.isSafeInteger)) throw new RangeError('Integer coordinates required');
  const left = Math.max(0, -rect.x, -destination.x);
  const top = Math.max(0, -rect.y, -destination.y);
  const right = Math.min(rect.width, source.width - rect.x, target.width - destination.x);
  const bottom = Math.min(rect.height, source.height - rect.y, target.height - destination.y);
  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);
  const from = { x: rect.x + left, y: rect.y + top, width, height };
  const to = { x: destination.x + left, y: destination.y + top, width, height };
  const sameBitmap = source.pixels === target.pixels;
  const overlap = sameBitmap && overlaps(from, to);
  const reverseRows = overlap && to.y > from.y;
  const reverseColumns = overlap && to.y === from.y && to.x > from.x;
  const changed = [];
  const combine = rules[rule];

  for (let row = 0; row < height; row += 1) {
    const y = reverseRows ? height - 1 - row : row;
    const sourceRow = (from.y + y) * source.width + from.x;
    const targetRow = (to.y + y) * target.width + to.x;
    for (let column = 0; column < width; column += 1) {
      const x = reverseColumns ? width - 1 - column : column;
      const targetIndex = targetRow + x;
      const previous = target.pixels[targetIndex];
      const next = combine(source.pixels[sourceRow + x], previous);
      if (previous !== next) {
        target.pixels[targetIndex] = next;
        changed.push(targetIndex);
      }
    }
  }
  return { from, to, overlap, reverseRows, reverseColumns, changed };
}

export function restoreExposedBackground(background, frame, oldRect, newRect) {
  let restored = 0;
  for (let y = oldRect.y; y < oldRect.y + oldRect.height; y += 1) {
    for (let x = oldRect.x; x < oldRect.x + oldRect.width; x += 1) {
      if (contains(newRect, x, y)) continue;
      const index = y * frame.width + x;
      if (frame.pixels[index] !== background.pixels[index]) {
        frame.pixels[index] = background.pixels[index];
        restored += 1;
      }
    }
  }
  return restored;
}
