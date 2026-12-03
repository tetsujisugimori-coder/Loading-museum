import { cloneBitmap, createBitmap, transfer } from './bitblt.mjs';

export const screen = { width: 606, height: 808 };
export const startWindow = { x: 135, y: 208, width: 338, height: 304 };
export const titleHeight = 39;
export const initialSource = { x: 193, y: 302, width: 157, height: 88 };
export const initialTarget = { x: 268, y: 338 };

// Original 5×7 glyphs. Each number encodes one vertical column of dots.
const glyphs = {
  A:[126,9,9,9,126], B:[127,73,73,73,54], C:[62,65,65,65,34], D:[127,65,65,34,28],
  E:[127,73,73,73,65], F:[127,9,9,9,1], G:[62,65,73,73,122], H:[127,8,8,8,127],
  I:[65,65,127,65,65], J:[32,64,65,63,1], K:[127,8,20,34,65], L:[127,64,64,64,64],
  M:[127,2,12,2,127], N:[127,4,8,16,127], O:[62,65,65,65,62], P:[127,9,9,9,6],
  Q:[62,65,81,33,94], R:[127,9,25,41,70], S:[38,73,73,73,50], T:[1,1,127,1,1],
  U:[63,64,64,64,63], V:[31,32,64,32,31], W:[127,32,24,32,127], X:[99,20,8,20,99],
  Y:[7,8,112,8,7], Z:[97,81,73,69,67],
  '1':[0,66,127,64,0], '2':[98,81,73,73,70], '3':[34,65,73,73,54],
  '.':[0,96,96,0,0], '-':[8,8,8,8,8], '/':[96,16,8,4,3],
};

function fill(bitmap, x, y, width, height, bit = 1) {
  for (let row = y; row < y + height; row += 1) {
    bitmap.pixels.fill(bit, row * bitmap.width + x, row * bitmap.width + x + width);
  }
}

function label(bitmap, text, x, y, scale = 2, bit = 1) {
  for (const letter of text) {
    const columns = glyphs[letter] ?? [];
    columns.forEach((value, column) => {
      for (let row = 0; row < 7; row += 1) {
        if (value & (1 << row)) fill(bitmap, x + column * scale, y + row * scale, scale, scale, bit);
      }
    });
    x += 6 * scale;
  }
}

function border(bitmap, x, y, width, height) {
  fill(bitmap, x, y, width, 2);
  fill(bitmap, x, y + height - 2, width, 2);
  fill(bitmap, x, y, 2, height);
  fill(bitmap, x + width - 2, y, 2, height);
}

function windowBitmap(width, height, title, active = false) {
  const bitmap = createBitmap(width, height);
  border(bitmap, 0, 0, width, height);
  if (active) fill(bitmap, 0, 0, width, titleHeight);
  label(bitmap, title, 14, 12, 2, active ? 0 : 1);
  fill(bitmap, 0, titleHeight - 2, width, 2);
  return bitmap;
}

function place(frame, bitmap, x, y) {
  transfer(bitmap, frame, { x: 0, y: 0, width: bitmap.width, height: bitmap.height }, { x, y });
}

export function makeScene() {
  const background = createBitmap(screen.width, screen.height);
  for (let y = 0; y < screen.height; y += 4) {
    for (let x = (y % 8 ? 4 : 0); x + 1 < screen.width; x += 8) {
      fill(background, x, y, 2, 2);
    }
  }
  fill(background, 0, 0, screen.width, 56, 0);
  label(background, 'DISPLAY WORKSHOP', 27, 17, 3);
  fill(background, 0, 54, screen.width, 2);
  const notes = windowBitmap(437, 286, 'DISPLAY NOTES');
  label(notes, '1. MARK A REGION', 26, 69);
  label(notes, '2. PICK A POSITION', 26, 103);
  label(notes, '3. COPY THE BITS', 26, 137);
  fill(notes, 26, 183, 352, 2);
  label(notes, 'A FIELD OF BLACK AND WHITE.', 26, 212);
  place(background, notes, 43, 93);

  const grid = windowBitmap(429, 298, 'PATTERN SHEET');
  for (let y = 0; y < 6; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      if ((x + y) % 2 === 0) fill(grid, 41 + x * 21, 82 + y * 21, 21, 21);
    }
  }
  label(grid, 'CHECKER STUDY / 2', 41, 233);
  place(background, grid, 112, 444);

  const foreground = windowBitmap(startWindow.width, startWindow.height, 'BIT MAP STUDY', true);
  label(foreground, 'FIG. 1 / PAPER BIRD', 29, 59);
  border(foreground, 37, 83, 260, 143);
  // An original asymmetric line drawing makes a smeared overlap easy to spot.
  const points = [[66,147],[100,115],[138,123],[159,97],[181,130],[248,152],[192,160],[151,185],[137,146],[108,163],[66,147]];
  for (let index = 1; index < points.length; index += 1) {
    const [x1, y1] = points[index - 1];
    const [x2, y2] = points[index];
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let step = 0; step <= steps; step += 1) {
      const x = Math.round(x1 + (x2 - x1) * step / steps);
      const y = Math.round(y1 + (y2 - y1) * step / steps);
      fill(foreground, x, y, 3, 3);
    }
  }
  fill(foreground, 168, 123, 5, 5);
  label(foreground, 'STUDIES IN RECTANGLES', 29, 253);
  const frame = cloneBitmap(background);
  place(frame, foreground, startWindow.x, startWindow.y);
  return { frame, background };
}
