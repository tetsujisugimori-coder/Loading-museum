export const FLASH_TIMELINE_FRAMES = 12;
export type FlashTimelineMode = "interpolate" | "authored";

export function describeFlashFrame(frameIndex: number, mode: FlashTimelineMode) {
  if (!Number.isInteger(frameIndex) || frameIndex < 0 || frameIndex >= FLASH_TIMELINE_FRAMES) throw new RangeError("Invalid Flash frame index");
  if (mode !== "interpolate" && mode !== "authored") throw new TypeError("Invalid Flash timeline mode");
  const endpoint = frameIndex === 0 || frameIndex === FLASH_TIMELINE_FRAMES - 1;
  const originalDrawings = [20, 24, 29, 40, 43, 56, 56, 58, 72, 70, 76, 80];
  return {
    frame: frameIndex + 1,
    x: mode === "interpolate" ? Math.round(20 + (60 * frameIndex) / (FLASH_TIMELINE_FRAMES - 1)) : originalDrawings[frameIndex],
    origin: (endpoint ? "端の指定コマ" : mode === "authored" ? "個別に指定したコマ" : "両端から補間したコマ"),
  };
}
