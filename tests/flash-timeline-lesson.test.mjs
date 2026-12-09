import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describeFlashFrame } from "../app/components/flash-timeline-lesson.ts";

test("the two modes have matching endpoints but a distinct middle frame", () => {
  assert.deepEqual(describeFlashFrame(0,"interpolate"), {frame:1,x:20,origin:"端の指定コマ"});
  assert.deepEqual(describeFlashFrame(5,"interpolate"), {frame:6,x:47,origin:"両端から補間したコマ"});
  assert.deepEqual(describeFlashFrame(5,"authored"), {frame:6,x:56,origin:"個別に指定したコマ"});
  assert.deepEqual(describeFlashFrame(11,"authored"), {frame:12,x:80,origin:"端の指定コマ"});
  assert.deepEqual(describeFlashFrame(11,"interpolate"), {frame:12,x:80,origin:"端の指定コマ"});
});
test("bad frames and unknown authoring mode are rejected", () => {
  for (const i of [-1, 12, 4.5, NaN, Infinity, "5"]) assert.throws(() => describeFlashFrame(i,"interpolate"), RangeError);
  assert.throws(() => describeFlashFrame(5,"hold"), TypeError);
});
test("the existing timeline's frame is the only driver of the lesson position and label", () => {
  const source=readFileSync(new URL("../app/components/FlashVisuals.tsx",import.meta.url),"utf8");
  assert.match(source,/const lesson = describeFlashFrame\(currentFrame, lessonMode\)/);
  assert.match(source,/cx=\{lesson\.x\}/);
  assert.match(source,/data-flash-lesson-observation>第\{lesson\.frame\}コマ：\{lesson\.origin\}（横\{lesson\.x\}%）/);
});
