import assert from "node:assert/strict";
import test from "node:test";

import {
  rectanglesOverlap,
  selectSystemChoice,
  SYSTEM_1_TO_6_CHOICES,
  adjustMacWindow,
  createMacWindows,
  updateMacWindows,
} from "../app/components/macintosh-interaction-state.ts";

test("前面・背面と開閉の説明が表示順と一致し、両方閉じても復元できる", () => {
  const initial = createMacWindows();
  const front = updateMacWindows(initial, { type: "front", name: "Calculator" });
  assert.deepEqual(front.order, ["Read Me", "Calculator"]);
  assert.match(front.explanation, /Read Meは背面/);
  const closed = updateMacWindows(front, { type: "toggle", name: "Calculator" });
  assert.deepEqual(closed.order, ["Read Me"]);
  assert.match(closed.explanation, /Read Meが前面/);
  const empty = updateMacWindows(closed, { type: "toggle", name: "Read Me" });
  assert.deepEqual(empty.order, []);
  assert.equal(updateMacWindows(empty, { type: "front", name: "Read Me" }), empty);
  assert.equal(updateMacWindows(empty, { type: "geometry", name: "Calculator", mode: "grow", dx: 10, dy: 10 }), empty);
  const reopened = updateMacWindows(empty, { type: "toggle", name: "Calculator" });
  assert.deepEqual(reopened.order, ["Calculator"]);
  assert.deepEqual(reopened.rectangles, initial.rectangles);
  assert.deepEqual(updateMacWindows(reopened, { type: "reset" }).order, initial.order);
});

test("位置と寸法のプレビューを独立に計算し、取消は順序と確定矩形を保持する", () => {
  const initial = createMacWindows();
  const name = "Calculator";
  const original = initial.rectangles[name];
  assert.deepEqual(adjustMacWindow(original, "move", -500, 500), { ...original, x: 0, y: 107 });
  assert.deepEqual(adjustMacWindow(original, "grow", 500, -500), { ...original, width: 246, height: 82 });
  const cancelled = updateMacWindows(initial, { type: "cancel", name });
  assert.equal(cancelled.rectangles, initial.rectangles);
  assert.equal(cancelled.order, initial.order);
  const moved = updateMacWindows(initial, { type: "geometry", name, mode: "move", dx: 10, dy: -10 });
  assert.deepEqual(moved.rectangles[name], { ...original, x: 96, y: 62 });
  assert.equal(moved.order.at(-1), name);
  assert.match(moved.explanation, /移動しました/);
  const grown = updateMacWindows(moved, { type: "geometry", name, mode: "grow", dx: 12, dy: 12 });
  assert.deepEqual(grown.rectangles[name], { x: 96, y: 62, width: 202, height: 120 });
  assert.match(grown.explanation, /大きさを変えました/);
});

test("Read Meの実矩形はゴミ箱へ四方向から重なる", () => {
  const trash = { left: 100, right: 160, top: 100, bottom: 160 };
  const fileSize = 68;

  for (const file of [
    { left: 32, right: 32 + fileSize, top: 110, bottom: 110 + fileSize },
    { left: 160, right: 160 + fileSize, top: 110, bottom: 110 + fileSize },
    { left: 110, right: 110 + fileSize, top: 32, bottom: 32 + fileSize },
    { left: 110, right: 110 + fileSize, top: 160, bottom: 160 + fileSize },
  ]) {
    assert.equal(rectanglesOverlap(file, trash), true);
  }

  assert.equal(rectanglesOverlap({ left: 31, right: 99, top: 110, bottom: 178 }, trash), false);
});

test("System 1→5→6→1→6をクリック相当の操作で連続選択する", () => {
  let selected = 0;
  assert.deepEqual(SYSTEM_1_TO_6_CHOICES[selected], {
    label: "System 1",
    year: "1984",
    note: "Finderと単一アプリの直接操作",
    preview: "単一アプリ",
  });

  for (const requested of [4, 5, 0, 5]) {
    selected = selectSystemChoice(selected, requested, "click");
    assert.equal(selected, requested);
  }

  assert.deepEqual(SYSTEM_1_TO_6_CHOICES[selected], {
    label: "System 6",
    year: "1988",
    note: "安定した日常環境。System 5/6の詳細差は展示上簡略化しています。",
    preview: "安定した環境",
  });
});

test("System 5をEnter、System 6をSpace相当の操作で選択する", () => {
  const system5 = selectSystemChoice(0, 4, "enter");
  assert.equal(system5, 4);
  assert.equal(SYSTEM_1_TO_6_CHOICES[system5].label, "System 5");
  assert.equal(SYSTEM_1_TO_6_CHOICES[system5].year, "1987");
  assert.match(SYSTEM_1_TO_6_CHOICES[system5].note, /MultiFinder/);
  assert.equal(SYSTEM_1_TO_6_CHOICES[system5].preview, "MultiFinder");

  const system6 = selectSystemChoice(system5, 5, "space");
  assert.equal(system6, 5);
  assert.equal(SYSTEM_1_TO_6_CHOICES[system6].label, "System 6");
});
